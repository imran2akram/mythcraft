// Block Lab interpreter. Walks the Blockly workspace JSON directly (no eval).
// Every script is a JS generator that yields once per frame, so a loop can never
// freeze the page: the scheduler gives each thread one step per frame.
import { makeAction } from './modcode.js';

export const STAGE_W = 480;
export const STAGE_H = 360;
export const SPRITE_PX = 64;
export const MAX_CLONES = 50;
const STEP_LIMIT = 20000; // block executions per frame before a thread is paused
const HATS = { bl_when_flag: 'flag', bl_when_key: 'key', bl_when_clicked: 'click', bl_when_receive: 'receive', bl_when_clone: 'clone', bl_when_backdrop: 'backdrop', bl_when_timer: 'timer', bl_when_loud: 'loud' };
const MAX_LIST = 2000;
const CALL_DEPTH = 40;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const newFx = () => ({ color: 0, ghost: 0, brightness: 0, fisheye: 0, whirl: 0, pixelate: 0, mosaic: 0 });
const fxClamp = (name, v) => (name === 'color' ? ((v % 200) + 200) % 200 : name === 'ghost' ? clamp(v, 0, 100) : clamp(v, -100, 100));
const soundByName = (def, v) => {
  const list = (def && def.sounds) || [];
  const s = String(v == null ? '' : v);
  let i = list.findIndex((x) => x.name === s);
  if (i < 0 && s !== '' && !isNaN(s)) i = Math.round(Number(s)) - 1;
  return list[i] || null;
};
const GRAVITY_G = 0.5; // pixels per frame per frame, times the strength
const FALL_CAP = 12; // fastest fall, pixels per frame
const BEAT_SECS = 0.5;
const PEN_DEFAULT = '#2a6df4';

const rad = (d) => (d * Math.PI) / 180;
export const MATH_OPS = {
  abs: (x) => Math.abs(x), floor: (x) => Math.floor(x), ceiling: (x) => Math.ceil(x), sqrt: (x) => (x < 0 ? 0 : Math.sqrt(x)),
  sin: (x) => Math.round(Math.sin(rad(x)) * 1e10) / 1e10, cos: (x) => Math.round(Math.cos(rad(x)) * 1e10) / 1e10,
  tan: (x) => { const m = ((x % 360) + 360) % 360; return m === 90 ? 1e9 : m === 270 ? -1e9 : Math.round(Math.tan(rad(x)) * 1e10) / 1e10; },
  asin: (x) => (Math.abs(x) > 1 ? 0 : (Math.asin(x) * 180) / Math.PI), acos: (x) => (Math.abs(x) > 1 ? 0 : (Math.acos(x) * 180) / Math.PI),
  atan: (x) => (Math.atan(x) * 180) / Math.PI, ln: (x) => (x <= 0 ? 0 : Math.log(x)), log: (x) => (x <= 0 ? 0 : Math.log10(x)),
  exp: (x) => Math.exp(Math.min(x, 700)), pow10: (x) => Math.pow(10, Math.min(x, 300)),
};
const clean = (n) => (Number.isFinite(n) ? n : 0);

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

  // my blocks: the define hats at the top of a target's code
  defsOf(def) {
    const defs = new Map();
    for (const b of topBlocks(def.code)) {
      if (b.type !== 'bl_define' || !b.extraState || !b.extraState.name) continue;
      defs.set(String(b.extraState.name), { block: b, params: Array.isArray(b.extraState.params) ? b.extraState.params.filter((p) => p && p.name) : [] });
    }
    return defs;
  }
  makeSprite(def) {
    return {
      def, name: def.name, x: def.x || 0, y: def.y || 0,
      dir: Number.isFinite(def.dir) ? def.dir : 90, size: Number.isFinite(def.size) ? def.size : 100, visible: def.visible !== false,
      costume: 0, say: null, isClone: false,
      scripts: topBlocks(def.code).filter((b) => HATS[b.type]),
      pen: { down: false, color: PEN_DEFAULT, size: 2 },
      gravity: false, gStr: 1, vy: 0, solid: false,
      fx: newFx(), pitch: 0, isStage: false, rot: 'all', drag: false, defs: this.defsOf(def),
    };
  }

  reset() {
    this.threads = [];
    this.cur = null;
    this.vars = new Map();
    this.monitors = new Map();
    for (const m of this.project.monitors || []) if (m && m.name) this.setMonitor(m.k === 'list' ? 'list' : 'var', m.name, true, m.mode, m.min, m.max);
    this.lists = new Map();
    this.hatWas = new Map();
    this.curThread = null;
    this.varNames = new Map();
    const stageDef = this.project.stage || { name: 'Stage', costumes: [], sounds: [], code: null };
    for (const s of [...this.project.sprites, stageDef]) for (const v of (s.code && s.code.variables) || []) if (v && v.id) this.varNames.set(v.id, v.name);
    for (const v of this.project.variables || []) if (v && v.id) this.varNames.set(v.id, v.name);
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
    this.stage = this.makeSprite({ ...stageDef, x: 0, y: 0, dir: 90, size: 100, visible: false });
    this.stage.isStage = true; this.stage.name = 'Stage';
  }
  targets() { return [...this.sprites, this.stage]; }
  // the blocks were edited while a run is going: scripts that start LATER (a key, a click, a message, a clone) use the new blocks
  refreshScripts() {
    for (const sp of this.targets()) {
      sp.scripts = topBlocks(sp.def.code).filter((b) => HATS[b.type]);
      sp.defs = this.defsOf(sp.def);
    }
  }
  setMonitor(k, name, on, mode, min, max) {
    const key = k + ':' + name;
    if (!on) { this.monitors.delete(key); return; }
    const old = this.monitors.get(key);
    const m = ['normal', 'large', 'slider'].includes(mode) ? mode : (old && old.mode) || 'normal';
    this.monitors.set(key, { k, name, mode: k === 'list' ? 'normal' : m, min: Number.isFinite(min) ? min : (old ? old.min : 0), max: Number.isFinite(max) ? max : (old ? old.max : 100) });
  }
  setVarValue(name, v) { this.vars.set(name, v); }
  // ----- backdrops -----
  backdropName() { const c = this.stage.def.costumes || []; const x = c[this.stage.costume]; return x ? x.name : ''; }
  setBackdrop(i) {
    const n = (this.stage.def.costumes || []).length || 1;
    this.stage.costume = ((Math.round(i) % n) + n) % n;
    const name = this.backdropName();
    this.hatsOf('bl_when_backdrop', (h) => { const w = String(field(h, 'BACKDROP') == null ? '' : field(h, 'BACKDROP')); return w === name || (w !== '' && !isNaN(w) && Math.round(Number(w)) - 1 === this.stage.costume); });
  }
  findTarget(name) {
    if (name === 'Stage') return this.stage;
    return this.sprites.find((s) => s.name === name && !s.isClone) || null;
  }

  start() {
    this.reset();
    this.running = true;
    if (this.hooks.onPen) this.hooks.onPen({ clear: true });
    for (const sp of this.targets()) for (const h of sp.scripts) if (h.type === 'bl_when_flag') this.spawn(sp, h);
  }
  stop() {
    this.threads = [];
    this.running = false;
    this.asking = null;
    for (const sp of this.sprites) sp.say = null;
  }
  // click-to-run: start one stack (from its top block; a hat block starts with the block under it)
  runStack(sp, top) {
    if (!sp || !top) return;
    this.running = true;
    const first = HATS[top.type] ? nextOf(top) : top;
    for (const o of this.threads) if (o.hat === top) o.dead = true;
    this.threads.push({ sp, hat: top, dead: false, done: false, gen: this.run(sp, first) });
  }
  spawn(sp, hat) {
    for (const list of [this.threads, this.cur || []]) for (const o of list) if (o.sp === sp && o.hat === hat) o.dead = true;
    const t = { sp, hat, dead: false, done: false, gen: this.run(sp, nextOf(hat)) };
    this.threads.push(t);
    return t;
  }
  hatsOf(type, test) {
    const out = [];
    for (const sp of this.targets()) for (const h of sp.scripts) if (h.type === type && (!test || test(h))) out.push(this.spawn(sp, h));
    return out;
  }
  warping() { const t = this.curThread; return !!(t && t.warp > 0); }
  // where a "go to / point towards / glide to" menu points: the mouse, a random spot or another sprite
  targetXY(sp, name) {
    if (name === '_mouse_') return { x: this.mouse.x, y: this.mouse.y };
    if (name === '_random_') return { x: Math.round((this.rand() - 0.5) * STAGE_W * 0.9), y: Math.round((this.rand() - 0.5) * STAGE_H * 0.9) };
    const o = this.findTarget(name);
    return o && !o.isStage ? { x: o.x, y: o.y } : null;
  }
  keyDown(name) {
    if (!this.running) return;
    this.keys.add(name);
    this.hatsOf('bl_when_key', (h) => field(h, 'KEY') === name || field(h, 'KEY') === 'any');
  }
  keyUp(name) { this.keys.delete(name); }
  key(name) { this.keyDown(name); }
  broadcast(msg) { return this.hatsOf('bl_when_receive', (h) => String(field(h, 'MSG') || '') === msg); }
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
    for (const h of this.stage.scripts) if (h.type === 'bl_when_clicked') this.spawn(this.stage, h); // "when stage clicked"
  }
  tick() {
    this.steps = 0;
    for (const sp of this.targets()) {
      for (const h of sp.scripts) {
        if (h.type !== 'bl_when_timer' && h.type !== 'bl_when_loud') continue;
        const on = h.type === 'bl_when_loud' ? this.val(sp, { type: 'bl_loudness' }) > num(this.val(sp, input(h, 'LOUD')))
          : this.val(sp, { type: 'bl_timer' }) > num(this.val(sp, input(h, 'SECS')));
        if (on && !this.hatWas.get(h)) this.spawn(sp, h);
        this.hatWas.set(h, on);
      }
    }
    const cur = this.threads;
    this.threads = [];
    this.cur = cur;
    for (const t of cur) {
      if (t.dead) continue;
      let r;
      this.curThread = t;
      try { r = t.gen.next(); } catch (e) {
        if (!(e instanceof Stop) && this.hooks.onError) this.hooks.onError(e);
        r = { done: true };
      }
      this.curThread = null;
      if (this.halted) break;
      if (r.done) t.done = true;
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
      case 'bl_touching_sprite': {
        const n = field(b, 'NAME');
        if (n === '_edge_') return this.touchingEdge(sp);
        if (n === '_mouse_') { const r = this.rect(sp); return sp.visible && this.mouse.x >= r.l && this.mouse.x <= r.r && this.mouse.y >= r.b && this.mouse.y <= r.t; }
        return this.touchingSprite(sp, n);
      }
      case 'bl_touching_edge': return this.touchingEdge(sp);
      case 'bl_key_pressed': return field(b, 'KEY') === 'any' ? this.keys.size > 0 : this.keys.has(field(b, 'KEY'));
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
      case 'bl_costume_name': { const c = (sp.def.costumes || [])[sp.costume]; return c ? c.name : ''; }
      case 'bl_loudness': return Math.round(clamp(num(this.hooks.loudness ? this.hooks.loudness() : 0), 0, 100));
      case 'bl_current': {
        const d = this.hooks.date ? this.hooks.date() : new Date();
        switch (field(b, 'UNIT')) {
          case 'YEAR': return d.getFullYear();
          case 'MONTH': return d.getMonth() + 1;
          case 'DATE': return d.getDate();
          case 'DAYOFWEEK': return d.getDay() + 1;
          case 'HOUR': return d.getHours();
          case 'MINUTE': return d.getMinutes();
          default: return d.getSeconds();
        }
      }
      case 'bl_days2000': {
        const d = this.hooks.date ? this.hooks.date() : new Date();
        return (d.getTime() - d.getTimezoneOffset() * 60000 - Date.UTC(2000, 0, 1)) / 86400000;
      }
      case 'bl_username': return String(this.hooks.username ? this.hooks.username() : 'Player');
      case 'bl_mathop': { const f = MATH_OPS[field(b, 'OP')]; return f ? clean(f(num(v('NUM')))) : 0; }
      case 'bl_contains': return String(v('A')).toLowerCase().includes(String(v('B')).toLowerCase());
      case 'bl_list_index': { const w = String(v('ITEM')).toLowerCase(); return this.listOf(b).findIndex((x) => String(x).toLowerCase() === w) + 1; }
      case 'bl_size_val': return Math.round(sp.size);
      case 'bl_backdrop_num': return this.stage.costume + 1;
      case 'bl_backdrop_name': return this.backdropName();
      case 'bl_volume_val': return Math.round(this.volume);
      case 'bl_arg': case 'bl_arg_bool': { const t = this.curThread; const n = field(b, 'NAME'); return t && t.scope && n in t.scope ? t.scope[n] : 0; }
      case 'bl_touching_color': return !!(this.hooks.touchingColor && this.hooks.touchingColor(sp, String(field(b, 'COLOR') || '')));
      case 'bl_distance': {
        const n = field(b, 'NAME');
        let tx = this.mouse.x; let ty = this.mouse.y;
        if (n !== '_mouse_') { const o = this.findTarget(n); if (!o || o.isStage) return 0; tx = o.x; ty = o.y; }
        return Math.round(Math.hypot(tx - sp.x, ty - sp.y));
      }
      case 'bl_of': {
        const o = this.findTarget(field(b, 'OBJ'));
        if (!o) return 0;
        switch (field(b, 'PROP')) {
          case 'X': return o.isStage ? 0 : Math.round(o.x);
          case 'Y': return o.isStage ? 0 : Math.round(o.y);
          case 'DIR': return o.isStage ? 90 : Math.round(o.dir);
          case 'COSTUME': return o.isStage ? this.stage.costume + 1 : o.costume + 1;
          case 'SIZE': return o.isStage ? 100 : Math.round(o.size);
          case 'BACKDROP': return this.stage.costume + 1;
          default: return 0;
        }
      }
      case 'bl_list_get': return this.listOf(b).map((x) => String(x)).join(' ');
      case 'bl_list_length': return this.listOf(b).length;
      case 'bl_list_item': { const l = this.listOf(b); const i = Math.floor(num(v('INDEX'))); return i >= 1 && i <= l.length ? l[i - 1] : ''; }
      case 'bl_list_contains': { const w = String(v('ITEM')).toLowerCase(); return this.listOf(b).some((x) => String(x).toLowerCase() === w); }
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
      case 'mc_world_gravity': return makeAction('setGravity', { on: field(b, 'ON') !== 'OFF' });
      case 'mc_player_jump': return makeAction('jump', { power: v('POWER') });
      case 'mc_player_move': return makeAction('movePlayer', { n: v('STEPS'), dir: String(field(b, 'DIR') || 'FORWARD').toLowerCase() });
      default: return undefined;
    }
  }

  listOf(b) {
    const k = this.varKey(field(b, 'LIST'));
    if (!this.lists.has(k)) this.lists.set(k, []);
    return this.lists.get(k);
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
    const c = { ...sp, pen: { ...sp.pen }, fx: { ...sp.fx }, say: null, isClone: true };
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
      case 'bl_glide': case 'bl_glide_dir': {
        let tx, ty;
        if (b.type === 'bl_glide_dir') {
          const d = field(b, 'DIR'); const s = lim(num(v('STEPS')), 2000);
          tx = lim(sp.x + (d === 'RIGHT' ? s : d === 'LEFT' ? -s : 0), 2000); ty = lim(sp.y + (d === 'UP' ? s : d === 'DOWN' ? -s : 0), 2000);
        } else { tx = lim(num(v('X')), 2000); ty = lim(num(v('Y')), 2000); }
        const dur = num(v('SECS'));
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
      case 'bl_backdrop': {
        const w = String(field(b, 'BACKDROP') == null ? '' : field(b, 'BACKDROP'));
        const list = this.stage.def.costumes || [];
        let i = list.findIndex((x) => x.name === w);
        if (i < 0 && w !== '' && !isNaN(w)) i = Math.round(Number(w)) - 1;
        if (i >= 0 && i < list.length) this.setBackdrop(i);
        break;
      }
      case 'bl_next_backdrop': this.setBackdrop(this.stage.costume + 1); break;
      case 'bl_fx_change': { const n = String(field(b, 'FX')).toLowerCase(); if (n in sp.fx) sp.fx[n] = fxClamp(n, sp.fx[n] + num(v('VALUE'))); break; }
      case 'bl_fx_set': { const n = String(field(b, 'FX')).toLowerCase(); if (n in sp.fx) sp.fx[n] = fxClamp(n, num(v('VALUE'))); break; }
      case 'bl_fx_clear': sp.fx = newFx(); break;
      case 'bl_forward_layers': case 'bl_backward_layers': {
        const i = this.sprites.indexOf(sp);
        if (i >= 0) {
          const n = Math.floor(num(v('N'))) * (b.type === 'bl_forward_layers' ? 1 : -1);
          const j = clamp(i + n, 0, this.sprites.length - 1);
          this.sprites.splice(i, 1); this.sprites.splice(j, 0, sp);
        }
        break;
      }
      case 'bl_sound_play': case 'bl_sound_start': {
        const snd = soundByName(sp.def, field(b, 'SOUND'));
        if (!snd || !this.hooks.onSound) break;
        const secs = num(this.hooks.onSound({ sp, sound: snd, volume: this.volume / 100, pitch: sp.pitch }));
        if (b.type === 'bl_sound_play' && secs > 0) yield* this.wait(Math.min(secs, 60));
        break;
      }
      case 'bl_sound_stop_all': if (this.hooks.onStopSounds) this.hooks.onStopSounds(); break;
      case 'bl_set_volume': this.volume = clamp(num(v('VOL')), 0, 100); break;
      case 'bl_pitch_change': sp.pitch = clamp(sp.pitch + num(v('VALUE')), -360, 360); break;
      case 'bl_pitch_set': sp.pitch = clamp(num(v('VALUE')), -360, 360); break;
      case 'bl_list_add': { const l = this.listOf(b); if (l.length < MAX_LIST) l.push(v('ITEM')); break; }
      case 'bl_list_clear': this.listOf(b).length = 0; break;
      case 'bl_list_delete': { const l = this.listOf(b); const i = Math.floor(num(v('INDEX'))); if (i >= 1 && i <= l.length) l.splice(i - 1, 1); break; }
      case 'bl_list_insert': { const l = this.listOf(b); const i = Math.floor(num(v('INDEX'))); if (i >= 1 && i <= l.length + 1 && l.length < MAX_LIST) l.splice(i - 1, 0, v('ITEM')); break; }
      case 'bl_list_replace': { const l = this.listOf(b); const i = Math.floor(num(v('INDEX'))); if (i >= 1 && i <= l.length) l[i - 1] = v('ITEM'); break; }
      case 'bl_show_list': this.setMonitor('list', this.varKey(field(b, 'LIST')), true); break;
      case 'bl_hide_list': this.setMonitor('list', this.varKey(field(b, 'LIST')), false); break;
      case 'bl_define': break;
      case 'bl_call': {
        const name = b.extraState && b.extraState.name;
        const d = sp.defs && sp.defs.get(String(name));
        const t = this.curThread;
        if (!d || !t || (t.depth || 0) >= CALL_DEPTH) break;
        const args = {};
        d.params.forEach((p, i) => { const x = v('A' + i); args[p.name] = p.type === 'text' ? String(x).slice(0, 1000) : p.type === 'bool' ? (x === true || x === 'true') : num(x); });
        const saved = t.scope; const warp = !!(b.extraState && b.extraState.warp) || !!(d.block.extraState && d.block.extraState.warp);
        t.scope = args; t.depth = (t.depth || 0) + 1; if (warp) t.warp = (t.warp || 0) + 1;
        try { yield* this.run(sp, nextOf(d.block)); } finally { t.scope = saved; t.depth -= 1; if (warp) t.warp -= 1; }
        break;
      }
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
        for (;;) { yield* this.run(sp, input(b, 'DO')); if (!this.warping()) yield; else if (++this.steps > STEP_LIMIT) yield; }
      case 'controls_repeat_ext': {
        const n = Math.min(Math.floor(num(v('TIMES'))), 1000000);
        for (let i = 0; i < n; i++) { yield* this.run(sp, input(b, 'DO')); if (!this.warping()) yield; else if (++this.steps > STEP_LIMIT) yield; }
        break;
      }
      case 'bl_repeat_until':
        while (!this.val(sp, input(b, 'COND'))) { yield* this.run(sp, input(b, 'DO')); if (!this.warping()) yield; else if (++this.steps > STEP_LIMIT) yield; }
        break;
      case 'bl_stop': {
        const m = field(b, 'STOP');
        if (m === 'ALL') { this.halted = true; throw new Stop(); }
        if (m === 'THIS') throw new Stop();
        for (const list of [this.threads, this.cur || []]) for (const t of list) if (t.sp === sp && t !== this.curThread) t.dead = true;
        break;
      }
      case 'bl_broadcast_wait': {
        const ts = this.broadcast(String(field(b, 'MSG') || ''));
        while (ts.some((t) => !t.done && !t.dead)) yield;
        break;
      }
      case 'bl_clone_of': {
        const n = field(b, 'NAME');
        const o = n === '_myself_' ? sp : this.findTarget(n);
        if (o && !o.isStage) this.makeClone(o);
        break;
      }
      case 'bl_stop_all': this.halted = true; throw new Stop();
      case 'bl_clone': this.makeClone(sp); break;
      case 'bl_drag_mode': sp.drag = field(b, 'DRAG') !== 'NO'; break;
      case 'bl_pen_stamp': if (this.hooks.onPen) this.hooks.onPen({ stamp: sp }); break;
      case 'bl_rotation_style': { const m = field(b, 'STYLE'); sp.rot = m === 'LR' ? 'lr' : m === 'NONE' ? 'none' : 'all'; break; }
      case 'bl_point_towards': {
        const t = this.targetXY(sp, field(b, 'NAME'));
        if (t) { const dx = t.x - sp.x; const dy = t.y - sp.y; if (dx || dy) sp.dir = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360; }
        break;
      }
      case 'bl_goto_target': { const t = this.targetXY(sp, field(b, 'NAME')); if (t) this.moveTo(sp, t.x, t.y); break; }
      case 'bl_glide_target': {
        const dur = num(v('SECS')); const t = this.targetXY(sp, field(b, 'NAME'));
        if (!t) break;
        const x0 = sp.x; const y0 = sp.y; const t0 = this.now();
        if (dur <= 0) { this.moveTo(sp, t.x, t.y); break; }
        for (;;) {
          const k = Math.min(1, (this.now() - t0) / Math.min(dur, 3600));
          this.moveTo(sp, x0 + (t.x - x0) * k, y0 + (t.y - y0) * k);
          if (k >= 1) break;
          yield;
        }
        break;
      }
      case 'bl_costume_to': {
        const w = String(field(b, 'COSTUME') == null ? '' : field(b, 'COSTUME'));
        const list = sp.def.costumes || [];
        let i = list.findIndex((x) => x.name === w);
        if (i < 0 && w !== '' && !isNaN(w)) i = Math.round(Number(w)) - 1;
        if (i >= 0 && i < list.length) sp.costume = i;
        break;
      }
      case 'bl_back': { const i = this.sprites.indexOf(sp); if (i >= 0) { this.sprites.splice(i, 1); this.sprites.unshift(sp); } break; }
      case 'bl_sound_fx_clear': sp.pitch = 0; break;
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
      case 'bl_decrease': this.vars.set(this.varKey(field(b, 'VAR')), num(this.getVar(field(b, 'VAR'))) - num(v('DELTA'))); break;
      case 'bl_increase':
      case 'math_change': this.vars.set(this.varKey(field(b, 'VAR')), num(this.getVar(field(b, 'VAR'))) + num(v('DELTA'))); break;
      case 'bl_show_var': this.setMonitor('var', this.varKey(field(b, 'VAR')), true); break;
      case 'bl_hide_var': this.setMonitor('var', this.varKey(field(b, 'VAR')), false); break;
      default: {
        const a = this.mcAction(sp, b);
        if (a && this.hooks.onMc) this.hooks.onMc(a, sp);
      }
    }
  }
}
