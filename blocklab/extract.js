// Block Lab: turn a project's Mythcraft blocks into a mod (see ../blocklabrun.js).
// Static walk, no eval. Conditions and maths are worked out with simple values.
import { Interp, topBlocks } from './interp.js';
import { MAX_ACTIONS, withDelay, clampSecs } from './modcode.js';

const field = (b, n) => (b.fields ? b.fields[n] : undefined);
const input = (b, n) => { const i = b.inputs && b.inputs[n]; return i ? (i.block || i.shadow || null) : null; };
const nextOf = (b) => (b.next && b.next.block) || null;
const WORK_LIMIT = 50000;

export function extractMod(project) {
  const I = new Interp(project, { now: () => 0 });
  const notes = [];
  const triggers = [];
  let extras = [];
  let truncated = false;

  const walk = (sp, b, c, depth) => {
    for (; b && !c.stop; b = nextOf(b)) {
      if (++c.work > WORK_LIMIT) { c.stop = true; break; }
      if (c.a.length >= MAX_ACTIONS) { c.stop = true; truncated = true; break; }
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
            const sub = { a: [], t: 0, stop: false, work: c.work, allowForever: false };
            walk(sp, input(b, 'DO'), sub, 1);
            if (sub.a.length) {
              if (sub.t < 1) notes.push('A forever loop with less than 1 second of waiting is sent as "every 1 second".');
              const secs = clampSecs(sub.t);
              extras.push({ on: 'every', secs, a: sub.a });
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

  I.sprites.forEach((sp, i) => {
    for (const hat of topBlocks(project.sprites[i].code)) {
      let trig = null;
      if (hat.type === 'bl_when_flag') trig = { on: 'start' };
      else if (hat.type === 'bl_when_key') trig = { on: 'key', key: String(field(hat, 'KEY') || 'space') };
      else if (hat.type === 'bl_when_clicked') {
        if (walkHasMc(hat)) notes.push('"when sprite clicked" scripts are not sent to the game.');
        continue;
      } else continue;
      const c = { a: [], t: 0, stop: false, work: 0, allowForever: trig.on === 'start' };
      extras = [];
      walk(sp, nextOf(hat), c, 0);
      if (c.a.length) triggers.push({ ...trig, a: c.a });
      triggers.push(...extras);
    }
  });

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
  return { mod: { v: 1, t: out }, notes: [...new Set(notes)] };
}

function walkHasMc(b) {
  const stack = [b];
  while (stack.length) {
    const x = stack.pop();
    if (!x) continue;
    if (typeof x.type === 'string' && x.type.startsWith('mc_')) return true;
    if (x.next && x.next.block) stack.push(x.next.block);
    for (const k of Object.keys(x.inputs || {})) { const i = x.inputs[k]; if (i && i.block) stack.push(i.block); }
  }
  return false;
}
