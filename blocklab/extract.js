// Block Lab: turn a project's Mythcraft blocks into a mod (see ../blocklabrun.js).
// Static walk, no eval. Conditions and maths are worked out with simple values.
import { Interp, topBlocks } from './interp.js';
import { MAX_ACTIONS, withDelay, clampSecs, makeSpriteAction, encodeMod } from './modcode.js';
import { resample } from './spritedata.js';
import { cleanLook } from './creatures.js';

const field = (b, n) => (b.fields ? b.fields[n] : undefined);
const input = (b, n) => { const i = b.inputs && b.inputs[n]; return i ? (i.block || i.shadow || null) : null; };
const nextOf = (b) => (b.next && b.next.block) || null;
const WORK_LIMIT = 50000;

// Blocks whose result is just a change to the sprite itself: they are run on the sprite while walking so that later blocks
// (and conditions like "if x position > 100") see where the sprite would be. None of them waits.
const STATIC = new Set(['bl_move', 'bl_move_dir', 'bl_turn', 'bl_turn_right', 'bl_turn_left', 'bl_point', 'bl_goto', 'bl_change_x', 'bl_set_x',
  'bl_change_y', 'bl_set_y', 'bl_bounce', 'bl_show', 'bl_hide', 'bl_size', 'bl_set_size', 'bl_costume', 'bl_costume_to', 'bl_next_costume']);
const SAVED = ['x', 'y', 'dir', 'size', 'visible', 'costume'];

// opts.sprites: 'auto' (send the sprites only when a script moves them or one is a Mythcraft creature) | 'always' (the Test button)
export function extractMod(project, opts = {}) {
  const I = new Interp(project, { now: () => 0 });
  const notes = [];
  const triggers = [];
  let extras = [];
  let truncated = false;

  // one sprite block as an action in the game (or null)
  const spriteAction = (sp, b) => {
    const v = (n) => Number(I.val(sp, input(b, n))) || 0;
    const t = (n) => String(I.val(sp, input(b, n)));
    switch (b.type) {
      case 'bl_move': return makeSpriteAction('spMove', { n: v('STEPS') });
      case 'bl_move_dir': { const s = v('STEPS'); const d = field(b, 'DIR'); return makeSpriteAction('spShift', { dx: d === 'RIGHT' ? s : d === 'LEFT' ? -s : 0, dy: d === 'UP' ? s : d === 'DOWN' ? -s : 0 }); }
      case 'bl_turn': return makeSpriteAction('spTurn', { deg: v('DEG') * (field(b, 'DIR') === 'LEFT' ? -1 : 1) });
      case 'bl_turn_right': return makeSpriteAction('spTurn', { deg: v('DEG') });
      case 'bl_turn_left': return makeSpriteAction('spTurn', { deg: -v('DEG') });
      case 'bl_point': return makeSpriteAction('spPoint', { dir: v('DIR') });
      case 'bl_goto': return makeSpriteAction('spGo', { x: v('X'), y: v('Y') });
      case 'bl_goto_target': { const o = I.findTarget(field(b, 'NAME')); return o && !o.isStage ? makeSpriteAction('spGo', { x: o.x, y: o.y }) : null; }
      case 'bl_change_x': return makeSpriteAction('spShift', { dx: v('DX'), dy: 0 });
      case 'bl_set_x': return makeSpriteAction('spGo', { x: v('X') });
      case 'bl_change_y': return makeSpriteAction('spShift', { dx: 0, dy: v('DY') });
      case 'bl_set_y': return makeSpriteAction('spGo', { y: v('Y') });
      case 'bl_glide': return makeSpriteAction('spGlide', { secs: v('SECS'), x: v('X'), y: v('Y') });
      case 'bl_glide_dir': { const s = v('STEPS'); const d = field(b, 'DIR'); return makeSpriteAction('spGlide', { secs: v('SECS'), x: sp.x + (d === 'RIGHT' ? s : d === 'LEFT' ? -s : 0), y: sp.y + (d === 'UP' ? s : d === 'DOWN' ? -s : 0) }); }
      case 'bl_bounce': return makeSpriteAction('spBounce', {});
      case 'bl_say': return makeSpriteAction('spSay', { text: t('TEXT'), secs: v('SECS') });
      case 'bl_say_now': return makeSpriteAction('spSay', { text: t('TEXT') });
      case 'bl_think_for': return makeSpriteAction('spSay', { text: t('TEXT'), secs: v('SECS'), think: true });
      case 'bl_think': return makeSpriteAction('spSay', { text: t('TEXT'), think: true });
      case 'bl_show': return makeSpriteAction('spShow', { on: true });
      case 'bl_hide': return makeSpriteAction('spShow', { on: false });
      case 'bl_size': return makeSpriteAction('spGrow', { by: v('CHANGE') });
      case 'bl_set_size': return makeSpriteAction('spSize', { pct: v('SIZE') });
      case 'bl_costume': return makeSpriteAction('spCostume', { n: Math.max(1, Math.round(v('NUM'))) });
      case 'bl_costume_to': {
        const w = String(field(b, 'COSTUME') == null ? '' : field(b, 'COSTUME'));
        let i = (sp.def.costumes || []).findIndex((x) => x.name === w);
        if (i < 0 && w !== '' && !isNaN(w)) i = Math.round(Number(w)) - 1;
        return i >= 0 ? makeSpriteAction('spCostume', { n: i + 1 }) : null;
      }
      case 'bl_next_costume': return makeSpriteAction('spNext', {});
      case 'bl_broadcast': case 'bl_broadcast_wait': return makeSpriteAction('broadcast', { msg: field(b, 'MSG') });
      default: return null;
    }
  };
  const runStatic = (sp, b) => { I.steps = 0; I.curThread = null; try { I.exec(sp, b).next(); } catch (e) { /* a block that cannot run here is just skipped */ } };

  const walk = (sp, b, c, depth) => {
    for (; b && !c.stop; b = nextOf(b)) {
      if (++c.work > WORK_LIMIT) { c.stop = true; break; }
      if (c.a.length >= MAX_ACTIONS) { c.stop = true; truncated = true; break; }
      const sa = spriteAction(sp, b);
      if (sa) {
        c.a.push(withDelay(sa, c.t)); if (sa.do !== 'broadcast') c.sprite = true;
        if (b.type === 'bl_say' || b.type === 'bl_think_for') c.t += Math.max(0, Number(I.val(sp, input(b, 'SECS'))) || 0);
        else if (b.type === 'bl_glide' || b.type === 'bl_glide_dir') c.t += Math.max(0, Number(I.val(sp, input(b, 'SECS'))) || 0);
        if (STATIC.has(b.type)) runStatic(sp, b);
        else if (b.type === 'bl_glide') { sp.x = Number(I.val(sp, input(b, 'X'))) || 0; sp.y = Number(I.val(sp, input(b, 'Y'))) || 0; }
        else if (b.type === 'bl_glide_dir') { sp.x = sa.x !== undefined ? sa.x : sp.x; sp.y = sa.y !== undefined ? sa.y : sp.y; }
        continue;
      }
      switch (b.type) {
        case 'bl_wait': c.t += Math.max(0, Number(I.val(sp, input(b, 'SECS'))) || 0); break;
        case 'bl_glide': c.t += Math.max(0, Number(I.val(sp, input(b, 'SECS'))) || 0); break;
        case 'bl_say': c.t += Math.max(0, Number(I.val(sp, input(b, 'SECS'))) || 0); break;
        case 'bl_call': {
          const d = sp.defs && sp.defs.get(String(b.extraState && b.extraState.name));
          if (d && depth < 12) walk(sp, nextOf(d.block), c, depth + 1);
          break;
        }
        case 'controls_repeat_ext': {
          const want = Math.floor(Number(I.val(sp, input(b, 'TIMES'))) || 0);
          if (want > 200) notes.push('A repeat of more than 200 times is sent as 200 times.');
          const n = Math.min(want, 200);
          for (let i = 0; i < n && !c.stop; i++) walk(sp, input(b, 'DO'), c, depth + 1);
          break;
        }
        case 'controls_if': {
          const inputs = b.inputs || {};
          let done = false;
          for (let i = 0; i < 50 && (('IF' + i) in inputs || ('DO' + i) in inputs) && !done; i++) {
            if (I.val(sp, input(b, 'IF' + i))) { walk(sp, input(b, 'DO' + i), c, depth + 1); done = true; }
          }
          if (!done && 'ELSE' in inputs) walk(sp, input(b, 'ELSE'), c, depth + 1);
          break;
        }
        case 'bl_forever':
          if (depth === 0 && c.allowForever) {
            const sub = { a: [], t: 0, stop: false, work: c.work, allowForever: false, sprite: false };
            walk(sp, input(b, 'DO'), sub, 1);
            if (sub.a.length) {
              const fast = sub.sprite || c.sprite; // a sprite's loop may run up to 10 times a second
              if (sub.t < (fast ? 0.1 : 1)) notes.push(fast ? 'A forever loop with less than 0.1 seconds of waiting is sent as "every 0.1 seconds".' : 'A forever loop with less than 1 second of waiting is sent as "every 1 second".');
              const secs = fast ? Math.round(Math.max(0.1, Math.min(3600, sub.t)) * 100) / 100 : clampSecs(sub.t);
              extras.push({ on: 'every', secs, a: sub.a, ...(fast ? { fast: true } : {}) });
            }
          } else {
            notes.push('A forever loop in this spot is only sent once.');
            walk(sp, input(b, 'DO'), c, depth + 1);
          }
          c.stop = true;
          break;
        default: {
          const a = I.mcAction(sp, b);
          if (a) c.a.push(withDelay(a, c.t));
        }
      }
    }
  };

  let anySprite = false;
  I.sprites.forEach((sp, i) => {
    const home = Object.fromEntries(SAVED.map((k) => [k, sp[k]]));
    for (const hat of topBlocks(project.sprites[i].code)) {
      let trig = null;
      if (hat.type === 'bl_when_flag') trig = { on: 'start' };
      else if (hat.type === 'bl_when_key') trig = { on: 'key', key: String(field(hat, 'KEY') || 'space') };
      else if (hat.type === 'bl_when_clicked') trig = { on: 'click' };
      else if (hat.type === 'bl_when_receive') trig = { on: 'msg', msg: String(field(hat, 'MSG') || 'go').slice(0, 40) };
      else continue;
      const c = { a: [], t: 0, stop: false, work: 0, allowForever: trig.on === 'start' || trig.on === 'msg', sprite: false };
      extras = [];
      Object.assign(sp, home);
      walk(sp, nextOf(hat), c, 0);
      Object.assign(sp, home);
      // a trigger that moves its sprite (or is a click or message of that sprite) belongs to that sprite's own entity
      const own = (c.sprite || trig.on === 'click' || trig.on === 'msg') ? { sp: i } : {};
      if (c.a.length) { triggers.push({ ...trig, ...own, a: c.a }); if (own.sp !== undefined) anySprite = true; }
      for (const x of extras) {
        const { fast, ...rest } = x;
        triggers.push({ ...rest, ...(fast || c.sprite ? { sp: i } : {}) });
        if (fast || c.sprite) anySprite = true;
      }
    }
  });
  const mobLook = project.sprites.some((d) => { const l = cleanLook(d.look); return l && l.kind === 'mob'; });
  const withSprites = opts.sprites === 'always' ? project.sprites.length > 0 : (anySprite || mobLook);
  let sprites = null;
  if (withSprites) {
    sprites = project.sprites.slice(0, 20).map((d) => spriteEntry(d, 4));
    if (!triggers.every((t) => t.sp === undefined || t.sp < sprites.length)) for (const t of triggers) if (t.sp >= sprites.length) delete t.sp;
  }

  // enforce the shared limits
  let total = 0;
  const out = [];
  for (const t of triggers.slice(0, 50)) {
    const room = MAX_ACTIONS - total;
    if (room <= 0) { truncated = true; break; }
    const a = t.a.slice(0, room);
    if (a.length < t.a.length) truncated = true;
    total += a.length;
    out.push({ ...t, a });
  }
  if (triggers.length > 50) truncated = true;
  if (truncated) notes.push(`Only the first ${MAX_ACTIONS} actions were kept.`);
  const mod = { v: 1, t: out };
  if (sprites) {
    mod.s = sprites;
    // the whole code has to stay under the game's size limit: fewer costume frames per sprite, then none
    for (const frames of [3, 2, 1]) {
      if (encodeMod(mod).length <= 28000) break;
      mod.s = project.sprites.slice(0, 20).map((d) => spriteEntry(d, frames));
    }
  }
  return { mod, notes: [...new Set(notes)] };
}

const hexOf = (px) => px.map((v) => (v & 15).toString(16)).join('');
// one sprite as the game gets it: its name, look (a creature or the painted costumes), size, place and direction
function spriteEntry(d, frames) {
  const look = cleanLook(d.look);
  const e = { name: String(d.name || 'sprite').slice(0, 24) || 'sprite' };
  if (look && look.kind === 'mob') e.look = { kind: 'mob', mob: look.mob, ...(look.color ? { color: look.color } : {}) };
  else {
    const px = (d.costumes || []).slice(0, frames).map((c) => hexOf(resample(c.px || [], c.size || 16, 16)));
    e.look = { kind: 'pixels', px: px.length ? px : ['0'.repeat(256)], ...(look && look.color ? { color: look.color } : {}) };
  }
  if (Number.isFinite(d.size) && d.size !== 100) e.size = Math.max(10, Math.min(500, d.size));
  if (Number.isFinite(d.x) && d.x) e.x = Math.max(-2000, Math.min(2000, Math.round(d.x)));
  if (Number.isFinite(d.y) && d.y) e.y = Math.max(-2000, Math.min(2000, Math.round(d.y)));
  if (Number.isFinite(d.dir) && d.dir !== 90) e.dir = Math.max(0, Math.min(360, d.dir));
  if (d.visible === false) e.shown = false;
  return e;
}
