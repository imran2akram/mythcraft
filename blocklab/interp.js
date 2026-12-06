// Block Lab interpreter. Walks the Blockly workspace JSON directly (no eval).
// Every script is a JS generator that yields once per frame, so a loop can never
// freeze the page: the scheduler gives each thread one step per frame.
import { makeAction } from './modcode.js';

export const STAGE_W = 480;
export const STAGE_H = 360;
export const SPRITE_PX = 64;
const STEP_LIMIT = 20000; // block executions per frame before a thread is paused
const HATS = { bl_when_flag: 'flag', bl_when_key: 'key', bl_when_clicked: 'click' };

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
    this.reset();
  }

  reset() {
    this.threads = [];
    this.vars = new Map();
    this.running = false;
    this.steps = 0;
    this.sayId = 0;
    this.sprites = this.project.sprites.map((s) => ({
      def: s, name: s.name, x: s.x || 0, y: s.y || 0, dir: 90, size: 100, visible: true, costume: 0, say: null,
      scripts: topBlocks(s.code).filter((b) => HATS[b.type]),
    }));
  }

  start() {
    this.reset();
    this.running = true;
    for (const sp of this.sprites) for (const h of sp.scripts) if (h.type === 'bl_when_flag') this.spawn(sp, h);
  }
  stop() {
    this.threads = [];
    this.running = false;
    for (const sp of this.sprites) sp.say = null;
  }
  spawn(sp, hat) {
    const t = { sp, hat, gen: this.run(sp, nextOf(hat)) };
    const i = this.threads.findIndex((o) => o.hat === hat);
    if (i >= 0) this.threads[i] = t; else this.threads.push(t);
  }
  key(name) {
    if (!this.running) return;
    for (const sp of this.sprites) for (const h of sp.scripts) {
      if (h.type === 'bl_when_key' && field(h, 'KEY') === name) this.spawn(sp, h);
    }
  }
  // stage coordinates (centre origin, y up)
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
    const alive = [];
    for (const t of this.threads) {
      let r;
      try { r = t.gen.next(); } catch (e) { if (this.hooks.onError) this.hooks.onError(e); r = { done: true }; }
      if (!r.done) alive.push(t);
    }
    this.threads = alive;
  }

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
      case 'math_random_int': {
        let a = Math.floor(num(v('FROM'))); let c = Math.floor(num(v('TO')));
        if (a > c) [a, c] = [c, a];
        return a + Math.floor(Math.random() * (c - a + 1));
      }
      case 'variables_get': { const f = field(b, 'VAR'); const id = f && (f.id || f); return this.vars.has(id) ? this.vars.get(id) : 0; }
      case 'bl_touching_sprite': return this.touchingSprite(sp, field(b, 'NAME'));
      case 'bl_touching_edge': return this.touchingEdge(sp);
      case 'bl_xpos': return Math.round(sp.x);
      case 'bl_ypos': return Math.round(sp.y);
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

  setVar(b, value) { const f = field(b, 'VAR'); this.vars.set(f && (f.id || f), value); }

  * run(sp, b) {
    for (; b; b = nextOf(b)) yield* this.exec(sp, b);
  }
  * wait(secs) {
    const end = this.now() + Math.max(0, Math.min(secs, 3600));
    do { yield; } while (this.now() < end);
  }
  * exec(sp, b) {
    if (++this.steps > STEP_LIMIT) { yield; }
    const v = (n) => this.val(sp, input(b, n));
    switch (b.type) {
      case 'bl_move': {
        const r = (sp.dir * Math.PI) / 180; const s = lim(num(v('STEPS')), 2000);
        sp.x = lim(sp.x + s * Math.sin(r), 2000); sp.y = lim(sp.y + s * Math.cos(r), 2000);
        break;
      }
      case 'bl_turn': {
        const d = num(v('DEG')) * (field(b, 'DIR') === 'LEFT' ? -1 : 1);
        sp.dir = (((sp.dir + d) % 360) + 360) % 360;
        break;
      }
      case 'bl_goto': sp.x = lim(num(v('X')), 2000); sp.y = lim(num(v('Y')), 2000); break;
      case 'bl_glide': {
        const dur = num(v('SECS')); const tx = lim(num(v('X')), 2000); const ty = lim(num(v('Y')), 2000);
        const x0 = sp.x; const y0 = sp.y; const t0 = this.now();
        if (dur <= 0) { sp.x = tx; sp.y = ty; break; }
        for (;;) {
          const k = Math.min(1, (this.now() - t0) / Math.min(dur, 3600));
          sp.x = x0 + (tx - x0) * k; sp.y = y0 + (ty - y0) * k;
          if (k >= 1) break;
          yield;
        }
        break;
      }
      case 'bl_say': {
        const id = ++this.sayId;
        sp.say = { text: String(v('TEXT')).slice(0, 120), id };
        yield* this.wait(num(v('SECS')));
        if (sp.say && sp.say.id === id) sp.say = null;
        break;
      }
      case 'bl_costume': {
        const n = sp.def.costumes.length || 1;
        sp.costume = ((Math.round(num(v('NUM'))) - 1) % n + n) % n;
        break;
      }
      case 'bl_next_costume': sp.costume = (sp.costume + 1) % (sp.def.costumes.length || 1); break;
      case 'bl_size': sp.size = Math.max(10, Math.min(500, sp.size + num(v('CHANGE')))); break;
      case 'bl_show': sp.visible = true; break;
      case 'bl_hide': sp.visible = false; break;
      case 'bl_wait': yield* this.wait(num(v('SECS'))); break;
      case 'bl_forever':
        for (;;) { yield* this.run(sp, input(b, 'DO')); yield; }
      case 'controls_repeat_ext': {
        const n = Math.min(Math.floor(num(v('TIMES'))), 1000000);
        for (let i = 0; i < n; i++) { yield* this.run(sp, input(b, 'DO')); yield; }
        break;
      }
      case 'controls_if': {
        const inputs = b.inputs || {};
        for (let i = 0; i < 50 && (('IF' + i) in inputs || ('DO' + i) in inputs); i++) {
          if (this.val(sp, input(b, 'IF' + i))) { yield* this.run(sp, input(b, 'DO' + i)); return; }
        }
        if ('ELSE' in inputs) yield* this.run(sp, input(b, 'ELSE'));
        break;
      }
      case 'variables_set': this.setVar(b, v('VALUE')); break;
      case 'math_change': { const f = field(b, 'VAR'); const id = f && (f.id || f); this.vars.set(id, num(this.vars.get(id)) + num(v('DELTA'))); break; }
      default: {
        const a = this.mcAction(sp, b);
        if (a && this.hooks.onMc) this.hooks.onMc(a, sp);
      }
    }
  }
}
