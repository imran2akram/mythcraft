// Block Lab interpreter. Walks the Blockly workspace JSON directly (no eval).
// Every script is a JS generator that yields once per frame, so a loop can never
// freeze the page: the scheduler gives each thread one step per frame.
import { makeAction } from './modcode.js';

export const STAGE_W = 480;
export const STAGE_H = 360;
export const SPRITE_PX = 64;
export const MAX_CLONES = 50;
const STEP_LIMIT = 20000; // block executions per frame before a thread is paused
const HATS = { bl_when_flag: 'flag', bl_when_key: 'key', bl_when_clicked: 'click', bl_when_receive: 'receive', bl_when_clone: 'clone' };
const GRAVITY_G = 0.5; // pixels per frame per frame, times the strength
const FALL_CAP = 12; // fastest fall, pixels per frame
const BEAT_SECS = 0.5;
const PEN_DEFAULT = '#2a6df4';

class Stop { } // thrown to end one script (delete this clone, stop all)

const num = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
const lim = (v, m) => Math.max(-m, Math.min(m, v));
const input = (b, name) => { const i = b && b.inputs && b.inputs[name]; return i ? (i.block || i.shadow || null) : null; };
const field = (b, name) => (b && b.fields ? b.fields[name] : undefined);
const nextOf = (b) => (b && b.next && b.next.block) || null;
export const topBlocks = (code) => (code && code.blocks && Array.isArray(code.blocks.blocks) ? code.blocks.blocks : []);

export class Interp {
  constructor(project, hooks = {}) {
    this.project = project;
    this.hooks = hooks;
    this.now = hooks.now || (() => performance.now() / 1000);
    this.rand = hooks.random || Math.random;
    this.mouse = { x: 0, y: 0, down: false };
    this.keys = new Set();
    this.reset();
  }

  makeSprite(def) {
    return {
      def, name: def.name, x: def.x || 0, y: def.y || 0,
      dir: Number.isFinite(def.dir) ? def.dir : 90, size: Number.isFinite(def.size) ? def.size : 100, visible: def.visible !== false,
      costume: 0, say: null, isClone: false,
      scripts: topBlocks(def.code).filter((b) => HATS[b.type]),
      pen: { down: false, color: PEN_DEFAULT, size: 2 },
      gravity: false, gStr: 1, vy: 0, solid: false,
    };
  }

  reset() {
    this.threads = [];
    this.cur = null;
    this.vars = new Map();
    this.monitors = new Set();
    this.varNames = new Map();
    for (const s of this.project.sprites) for (const v of (s.code && s.code.variables) || []) if (v && v.id) this.varNames.set(v.id, v.name);
    this.running = false;
    this.halted = false;
    this.steps = 0;
    this.sayId = 0;
    this.penSegs = 0;
    this.timerStart = this.now();
    this.answerVal = '';
    this.asking = null;
    this.volume = 30;
    this.sprites = this.project.sprites.map((s) => this.makeSprite(s));
  }

  start() {
    this.reset();
    this.running = true;
    if (this.hooks.onPen) this.hooks.onPen({ clear: true });
    for (const sp of this.sprites) for (const h of sp.scripts) if (h.type === 'bl_when_flag') this.spawn(sp, h);
  }
  stop() {
    this.threads = [];
    this.running = false;
    this.asking = null;
    for (const sp of this.sprites) sp.say = null;
  }
  spawn(sp, hat) {
    for (const list of [this.threads, this.cur || []]) for (const o of list) if (o.sp === sp && o.hat === hat) o.dead = true;
    this.threads.push({ sp, hat, dead: false, gen: this.run(sp, nextOf(hat)) });
  }
  hatsOf(type, test) {
    for (const sp of this.sprites.slice()) for (const h of sp.scripts) if (h.type === type && (!test || test(h))) this.spawn(sp, h);
  }
  keyDown(name) {
    if (!this.running) return;
    this.keys.add(name);
    this.hatsOf('bl_when_key', (h) => field(h, 'KEY') === name);
  }
  keyUp(name) { this.keys.delete(name); }
  key(name) { this.keyDown(name); }
  broadcast(msg) { this.hatsOf('bl_when_receive', (h) => String(field(h, 'MSG') || '') === msg); }
  submitAnswer(text) { this.answerVal = String(text == null ? '' : text).slice(0, 200); this.asking = null; }
  // stage coordinates (centre origin, y up)
  setMouse(x, y) { this.mouse.x = Math.max(-STAGE_W / 2, Math.min(STAGE_W / 2, x)); this.mouse.y = Math.max(-STAGE_H / 2, Math.min(STAGE_H / 2, y)); }
  click(x, y) {
    if (!this.running) return;
    for (let i = this.sprites.length - 1; i >= 0; i--) {
      const sp = this.sprites[i];
      if (!sp.visible) continue;
      const r = this.rect(sp);
      if (x >= r.l && x <= r.r && y >= r.b && y <= r.t) {
        for (const h of sp.scripts) if (h.type === 'bl_when_clicked') this.spawn(sp, h);
        return;
      }
    }
  }
  tick() {
    this.steps = 0;
    const cur = this.threads;
    this.threads = [];
    this.cur = cur;
    for (const t of cur) {
      if (t.dead) continue;
      let r;
      try { r = t.gen.next(); } catch (e) {
        if (!(e instanceof Stop) && this.hooks.onError) this.hooks.onError(e);
        r = { done: true };
      }
      if (this.halted) break;
      if (!r.done && !t.dead) this.threads.push(t);
    }
    this.cur = null;
    if (this.halted) {
      this.threads = []; this.running = false; this.halted = false; this.asking = null;
      for (const sp of this.sprites) sp.say = null;
      return;
    }
    this.physics();
  }

  // ----- geometry and gravity -----
  rect(sp) {
    const h = (SPRITE_PX * sp.size) / 200;
    return { l: sp.x - h, r: sp.x + h, b: sp.y - h, t: sp.y + h };
  }
  touchingSprite(sp, name) {
    const a = this.rect(sp);
    return this.sprites.some((o) => {
      if (o === sp || !o.visible || o.name !== name) return false;
      const b = this.rect(o);
      return a.l < b.r && a.r > b.l && a.b < b.t && a.t > b.b;
    });
  }
  touchingEdge(sp) {
    const a = this.rect(sp);
    return a.l <= -STAGE_W / 2 || a.r >= STAGE_W / 2 || a.b <= -STAGE_H / 2 || a.t >= STAGE_H / 2;
  }
  // the y a sprite would stand on at its x: the stage floor or the top of the highest solid sprite under it
  floorFor(sp, fromBottom) {
    const a = this.rect(sp);
    let floor = -STAGE_H / 2;
    for (const o of this.sprites) {
      if (o === sp || !o.solid) continue;
      const b = this.rect(o);
      if (a.l < b.r && a.r > b.l && b.t <= fromBottom + 0.01 && b.t > floor) floor = b.t;
    }
    return floor;
  }
  standing(sp) {
    const a = this.rect(sp);
    return a.b <= this.floorFor(sp, a.b) + 0.5;
  }
  physics() {
    for (const sp of this.sprites) {
      if (!sp.gravity) continue;
      const h = (SPRITE_PX * sp.size) / 200;
      const bottom = sp.y - h;
      sp.vy = Math.max(-FALL_CAP, sp.vy - GRAVITY_G * sp.gStr);
      let ny = sp.y + sp.vy;
      if (sp.vy <= 0) {
        const floor = this.floorFor(sp, bottom);
        if (ny - h <= floor) { ny = floor + h; sp.vy = 0; }
      }
      this.moveTo(sp, sp.x, ny);
    }
  }

  // ----- values -----
  varKey(f) { const id = f && (f.id || f); return this.varNames.get(id) || id; }
  getVar(f) { const k = this.varKey(f); return this.vars.has(k) ? this.vars.get(k) : 0; }
  val(sp, b) {
    if (!b) return 0;
    const v = (n) => this.val(sp, input(b, n));
    switch (b.type) {
      case 'math_number': return num(field(b, 'NUM'));
      case 'text': return String(field(b, 'TEXT') == null ? '' : field(b, 'TEXT'));
      case 'logic_boolean': return field(b, 'BOOL') === 'TRUE';
      case 'logic_negate': return !v('BOOL');
      case 'logic_operation': return field(b, 'OP') === 'OR' ? !!(v('A') || v('B')) : !!(v('A') && v('B'));
      case 'logic_compare': {
        const a = v('A'); const c = v('B'); const op = field(b, 'OP');
        const bothNum = (typeof a === 'number' || a !== '' && !isNaN(a)) && (typeof c === 'number' || c !== '' && !isNaN(c));
        const x = bothNum ? num(a) : String(a); const y = bothNum ? num(c) : String(c);
        switch (op) {
          case 'NEQ': return x !== y;
          case 'LT': return x < y;
          case 'LTE': return x <= y;
          case 'GT': return x > y;
          case 'GTE': return x >= y;
          default: return x === y;
        }
      }
      case 'math_arithmetic': {
        const a = num(v('A')); const c = num(v('B'));
        switch (field(b, 'OP')) {
          case 'MINUS': return a - c;
          case 'MULTIPLY': return lim(a * c, 1e9);
          case 'DIVIDE': return c === 0 ? 0 : a / c;
          case 'POWER': { const r = Math.pow(a, Math.min(Math.abs(c), 20) * Math.sign(c)); return Number.isFinite(r) ? lim(r, 1e9) : 0; }
          default: return a + c;
        }
      }
      case 'math_modulo': { const a = num(v('DIVIDEND')); const c = num(v('DIVISOR')); return c === 0 ? 0 : a % c; }
      case 'math_round': {
        const a = num(v('NUM')); const op = field(b, 'OP');
        return op === 'ROUNDUP' ? Math.ceil(a) : op === 'ROUNDDOWN' ? Math.floor(a) : Math.round(a);
      }
      case 'math_random_int': {
        let a = Math.floor(num(v('FROM'))); let c = Math.floor(num(v('TO')));
        if (a > c) [a, c] = [c, a];
        return a + Math.floor(this.rand() * (c - a + 1));
      }
      case 'bl_join': return (String(v('A')) + String(v('B'))).slice(0, 1000);
      case 'bl_letter_of': { const i = Math.floor(num(v('N'))); const s = String(v('TEXT')); return i >= 1 && i <= s.length ? s[i - 1] : ''; }
      case 'bl_length_of': return String(v('TEXT')).length;
      case 'variables_get': return this.getVar(field(b, 'VAR'));
      case 'bl_touching_sprite': return this.touchingSprite(sp, field(b, 'NAME'));
      case 'bl_touching_edge': return this.touchingEdge(sp);
      case 'bl_key_pressed': return this.keys.has(field(b, 'KEY'));
      case 'bl_mouse_x': return Math.round(this.mouse.x);
      case 'bl_mouse_y': return Math.round(this.mouse.y);
      case 'bl_mouse_down': return !!this.mouse.down;
      case 'bl_answer': return this.answerVal;
      case 'bl_timer': return Math.round((this.now() - this.timerStart) * 10) / 10;
      case 'bl_on_ground': return this.standing(sp);
      case 'bl_xpos': return Math.round(sp.x);
      case 'bl_ypos': return Math.round(sp.y);
      case 'bl_direction': return Math.round(sp.dir);
      case 'bl_costume_num': return sp.costume + 1;
      case 'bl_size_val': return Math.round(sp.size);
      default: return 0;
    }
  }

  // The normalised game action for a Mythcraft block (or null).
  mcAction(sp, b) {
    const v = (n) => this.val(sp, input(b, n));
    switch (b.type) {
      case 'mc_place': return makeAction('placeBlock', { name: field(b, 'NAME'), x: v('X'), y: v('Y'), z: v('Z') });
      case 'mc_give': return makeAction('giveItem', { name: field(b, 'NAME'), n: v('COUNT') });
      case 'mc_spawn': return makeAction('spawnMob', { name: field(b, 'NAME') });
      case 'mc_time': return makeAction('setTime', { time: field(b, 'TIME') });
      case 'mc_chat': return makeAction('chat', { text: v('TEXT') });
      case 'mc_teleport': return makeAction('teleport', { x: v('X'), y: v('Y'), z: v('Z') });
      default: return undefined;
    }
  }

  setVar(b, value) { this.vars.set(this.varKey(field(b, 'VAR')), value); }

  // move a sprite, drawing a pen line if the pen is down
  moveTo(sp, nx, ny) {
    nx = lim(nx, 2000); ny = lim(ny, 2000);
    if (sp.pen.down && (nx !== sp.x || ny !== sp.y)) this.penLine(sp, sp.x, sp.y, nx, ny);
    sp.x = nx; sp.y = ny;
  }
  penLine(sp, x1, y1, x2, y2) {
    this.penSegs++;
    if (this.hooks.onPen) this.hooks.onPen({ x1, y1, x2, y2, color: sp.pen.color, size: sp.pen.size });
  }
  bounce(sp) {
    const h = (SPRITE_PX * sp.size) / 200;
    const r = (sp.dir * Math.PI) / 180;
    let dx = Math.sin(r); let dy = Math.cos(r);
    let hit = false;
    if (sp.x - h <= -STAGE_W / 2) { dx = Math.abs(dx); sp.x = -STAGE_W / 2 + h; hit = true; }
    if (sp.x + h >= STAGE_W / 2) { dx = -Math.abs(dx); sp.x = STAGE_W / 2 - h; hit = true; }
    if (sp.y - h <= -STAGE_H / 2) { dy = Math.abs(dy); sp.y = -STAGE_H / 2 + h; hit = true; }
    if (sp.y + h >= STAGE_H / 2) { dy = -Math.abs(dy); sp.y = STAGE_H / 2 - h; hit = true; }
    if (hit) sp.dir = (((Math.atan2(dx, dy) * 180) / Math.PI) % 360 + 360) % 360;
  }
  makeClone(sp) {
    if (this.sprites.filter((s) => s.isClone).length >= MAX_CLONES) return null;
    const c = { ...sp, pen: { ...sp.pen }, say: null, isClone: true };
    this.sprites.push(c);
    for (const h of c.scripts) if (h.type === 'bl_when_clone') this.spawn(c, h);
    return c;
  }
  killThreadsOf(sp) {
    for (const list of [this.threads, this.cur || []]) for (const t of list) if (t.sp === sp) t.dead = true;
  }

  * run(sp, b) {
    for (; b; b = nextOf(b)) yield* this.exec(sp, b);
  }
  * wait(secs) {
    const end = this.now() + Math.max(0, Math.min(secs, 3600));
    do { yield; } while (this.now() < end);
  }
  * sayFor(sp, text, think, secs) {
    const id = ++this.sayId;
    sp.say = { text: String(text).slice(0, 120), id, think };
    yield* this.wait(secs);
    if (sp.say && sp.say.id === id) sp.say = null;
  }
  * exec(sp, b) {
    if (++this.steps > STEP_LIMIT) { yield; }
    const v = (n) => this.val(sp, input(b, n));
    switch (b.type) {
      case 'bl_move': case 'bl_move_dir': {
        const s = lim(num(v('STEPS')), 2000);
        if (b.type === 'bl_move_dir') {
          const d = field(b, 'DIR');
          this.moveTo(sp, sp.x + (d === 'RIGHT' ? s : d === 'LEFT' ? -s : 0), sp.y + (d === 'UP' ? s : d === 'DOWN' ? -s : 0));
        } else {
          const r = (sp.dir * Math.PI) / 180;
          this.moveTo(sp, sp.x + s * Math.sin(r), sp.y + s * Math.cos(r));
        }
        break;
      }
      case 'bl_turn': case 'bl_turn_right': case 'bl_turn_left': {
        const left = b.type === 'bl_turn_left' || (b.type === 'bl_turn' && field(b, 'DIR') === 'LEFT');
        const d = num(v('DEG')) * (left ? -1 : 1);
        sp.dir = (((sp.dir + d) % 360) + 360) % 360;
        break;
      }
      case 'bl_point': sp.dir = ((num(v('DIR')) % 360) + 360) % 360; break;
      case 'bl_goto': this.moveTo(sp, num(v('X')), num(v('Y'))); break;
      case 'bl_goto_random': this.moveTo(sp, Math.round((this.rand() - 0.5) * STAGE_W * 0.9), Math.round((this.rand() - 0.5) * STAGE_H * 0.9)); break;
      case 'bl_change_x': this.moveTo(sp, sp.x + num(v('DX')), sp.y); break;
      case 'bl_set_x': this.moveTo(sp, num(v('X')), sp.y); break;
      case 'bl_change_y': this.moveTo(sp, sp.x, sp.y + num(v('DY'))); break;
      case 'bl_set_y': this.moveTo(sp, sp.x, num(v('Y'))); break;
      case 'bl_bounce': this.bounce(sp); break;
      case 'bl_gravity': sp.gravity = field(b, 'ON') !== 'OFF'; if (!sp.gravity) sp.vy = 0; break;
      case 'bl_set_gravity': sp.gStr = Math.max(0, Math.min(10, num(v('STR')))); break;
      case 'bl_jump': if (this.standing(sp)) sp.vy = Math.max(0, Math.min(40, num(v('POWER')))); break;
      case 'bl_set_solid': sp.solid = field(b, 'SOLID') !== 'NOT'; break;
      case 'bl_glide': {
        const dur = num(v('SECS')); const tx = lim(num(v('X')), 2000); const ty = lim(num(v('Y')), 2000);
        const x0 = sp.x; const y0 = sp.y; const t0 = this.now();
        if (dur <= 0) { this.moveTo(sp, tx, ty); break; }
        for (;;) {
          const k = Math.min(1, (this.now() - t0) / Math.min(dur, 3600));
          this.moveTo(sp, x0 + (tx - x0) * k, y0 + (ty - y0) * k);
          if (k >= 1) break;
          yield;
        }
        break;
      }
      case 'bl_say': yield* this.sayFor(sp, v('TEXT'), false, num(v('SECS'))); break;
      case 'bl_think_for': yield* this.sayFor(sp, v('TEXT'), true, num(v('SECS'))); break;
      case 'bl_say_now': sp.say = { text: String(v('TEXT')).slice(0, 120), id: ++this.sayId, think: false }; break;
      case 'bl_think': sp.say = { text: String(v('TEXT')).slice(0, 120), id: ++this.sayId, think: true }; break;
      case 'bl_costume': {
        const n = sp.def.costumes.length || 1;
        sp.costume = ((Math.round(num(v('NUM'))) - 1) % n + n) % n;
        break;
      }
      case 'bl_next_costume': sp.costume = (sp.costume + 1) % (sp.def.costumes.length || 1); break;
      case 'bl_size': sp.size = Math.max(10, Math.min(500, sp.size + num(v('CHANGE')))); break;
      case 'bl_set_size': sp.size = Math.max(10, Math.min(500, num(v('SIZE')))); break;
      case 'bl_show': sp.visible = true; break;
      case 'bl_hide': sp.visible = false; break;
      case 'bl_front': { const i = this.sprites.indexOf(sp); if (i >= 0) { this.sprites.splice(i, 1); this.sprites.push(sp); } break; }
      case 'bl_note': {
        const note = Math.max(0, Math.min(127, num(v('NOTE')))); const secs = Math.max(0, Math.min(num(v('BEATS')), 16)) * BEAT_SECS;
        if (this.hooks.onNote) this.hooks.onNote(note, secs, this.volume / 100);
        yield* this.wait(secs);
        break;
      }
      case 'bl_volume': this.volume = Math.max(0, Math.min(100, this.volume + num(v('CHANGE')))); break;
      case 'bl_broadcast': this.broadcast(String(field(b, 'MSG') || '')); break;
      case 'bl_wait': yield* this.wait(num(v('SECS'))); break;
      case 'bl_wait_until': while (!this.val(sp, input(b, 'COND'))) yield; break;
      case 'bl_forever':
        for (;;) { yield* this.run(sp, input(b, 'DO')); yield; }
      case 'controls_repeat_ext': {
        const n = Math.min(Math.floor(num(v('TIMES'))), 1000000);
        for (let i = 0; i < n; i++) { yield* this.run(sp, input(b, 'DO')); yield; }
        break;
      }
      case 'bl_repeat_until':
        while (!this.val(sp, input(b, 'COND'))) { yield* this.run(sp, input(b, 'DO')); yield; }
        break;
      case 'bl_stop_all': this.halted = true; throw new Stop();
      case 'bl_clone': this.makeClone(sp); break;
      case 'bl_delete_clone':
        if (sp.isClone) {
          this.killThreadsOf(sp);
          const i = this.sprites.indexOf(sp); if (i >= 0) this.sprites.splice(i, 1);
          throw new Stop();
        }
        break;
      case 'controls_if': {
        const inputs = b.inputs || {};
        for (let i = 0; i < 50 && (('IF' + i) in inputs || ('DO' + i) in inputs); i++) {
          if (this.val(sp, input(b, 'IF' + i))) { yield* this.run(sp, input(b, 'DO' + i)); return; }
        }
        if ('ELSE' in inputs) yield* this.run(sp, input(b, 'ELSE'));
        break;
      }
      case 'bl_ask': {
        const q = String(v('TEXT')).slice(0, 120);
        if (!this.hooks.onAsk) { this.answerVal = ''; break; }
        while (this.asking) yield;
        this.asking = { q };
        this.hooks.onAsk(q);
        while (this.asking) yield;
        break;
      }
      case 'bl_reset_timer': this.timerStart = this.now(); break;
      case 'bl_pen_down': sp.pen.down = true; this.penLine(sp, sp.x, sp.y, sp.x, sp.y); break;
      case 'bl_pen_up': sp.pen.down = false; break;
      case 'bl_pen_color': { const c = String(field(b, 'COLOR') || ''); sp.pen.color = /^#[0-9a-fA-F]{6}$/.test(c) ? c : PEN_DEFAULT; break; }
      case 'bl_pen_size': sp.pen.size = Math.max(1, Math.min(50, num(v('SIZE')))); break;
      case 'bl_pen_clear': if (this.hooks.onPen) this.hooks.onPen({ clear: true }); break;
      case 'variables_set': this.setVar(b, v('VALUE')); break;
      case 'math_change': this.vars.set(this.varKey(field(b, 'VAR')), num(this.getVar(field(b, 'VAR'))) + num(v('DELTA'))); break;
      case 'bl_show_var': this.monitors.add(this.varKey(field(b, 'VAR'))); break;
      case 'bl_hide_var': this.monitors.delete(this.varKey(field(b, 'VAR'))); break;
      case 'mc_world_gravity': if (this.hooks.onWorld) this.hooks.onWorld({ do: 'gravity', on: field(b, 'ON') !== 'OFF' }); break;
      case 'mc_player_jump': if (this.hooks.onWorld) this.hooks.onWorld({ do: 'jump', power: Math.max(0, Math.min(20, num(v('POWER')))) }); break;
      case 'mc_player_move': if (this.hooks.onWorld) this.hooks.onWorld({ do: 'move', n: lim(num(v('STEPS')), 100), dir: String(field(b, 'DIR') || 'FORWARD') }); break;
      default: {
        const a = this.mcAction(sp, b);
        if (a && this.hooks.onMc) this.hooks.onMc(a, sp);
      }
    }
  }
}
