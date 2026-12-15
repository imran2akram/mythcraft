// Overmon Orbs: Overmon you carry in your bag (rules only, no Three.js). Every Overmon of yours is in `st.team` (the box).
// One with `orb: 1` is carried as an Overmon Orb item (overmonitems.js) whose stack holds { uid, sp, lvl, xp }; `orb: 0` stays in the box;
// no `orb` yet (an old save or a new catch) means "give it an orb if there is room". Right-click an orb to send it out (it joins the squad,
// max 3) or recall it. An orb that is not in your bag (a chest, an ender chest, the floor) keeps its Overmon out of the squad.
import * as L from './overmonlogic.js';
import { ORB_IDS, isOrbId } from './overmonitems.js';

export const orbName = m => `${L.SP[m.sp].name} Lv ${m.lvl}`;
export const isOrbStack = s => !!(s && isOrbId(s.id) && s.om && Number.isInteger(s.om.uid));
// The stack for one box entry. It never stacks (count 1, `om` data).
export const orbStack = m => ({ id: ORB_IDS[m.sp], count: 1, name: orbName(m), om: { uid: m.uid, sp: m.sp, lvl: m.lvl, xp: Math.floor(m.xp) } });
// Overmon uids whose orb is in these stacks (null slots are fine).
export const uidsIn = stacks => new Set(stacks.filter(isOrbStack).map(s => s.om.uid));
// Keep the orbs in the bag in step with the Overmon (level, XP, "out" in the name), hand out orbs to new Overmon, and bring home
// any Overmon whose orb has left the bag. `bag` is the list of stacks you carry (a dragged stack included), `give(stack)` puts a stack in the bag
// and returns false when it is full. Returns true when the squad changed.
export function reconcile(st, bag, give) {
  for (const m of st.team) if (m.orb === undefined) m.orb = give(orbStack(m)) ? 1 : 0;
  const inBag = uidsIn(bag);
  let changed = false;
  for (const s of bag) {
    if (!isOrbStack(s)) continue;
    const m = L.monOf(st, s.om.uid);
    if (!m) continue;
    const name = orbName(m) + (st.squad.includes(m.uid) ? ' (out)' : '');
    if (s.name !== name || s.om.lvl !== m.lvl || s.om.xp !== Math.floor(m.xp) || s.om.sp !== m.sp) { s.name = name; s.om = { uid: m.uid, sp: m.sp, lvl: m.lvl, xp: Math.floor(m.xp) }; }
  }
  st.squad = st.squad.filter(u => { const m = L.monOf(st, u), keep = !m || m.orb !== 1 || inBag.has(u); if (!keep) changed = true; return keep; });
  return changed;
}
// Right-click an orb. Returns { ok, action: 'out' | 'recall' | 'stale', text }.
export function useOrb(st, stack) {
  const m = isOrbStack(stack) ? L.monOf(st, stack.om.uid) : null;
  if (!m) return { ok: false, action: 'stale', text: 'This orb is empty.' };
  m.orb = 1;                                                    // it was in the box: this orb is its home again
  const i = st.squad.indexOf(m.uid);
  if (i >= 0) { st.squad.splice(i, 1); return { ok: true, action: 'recall', text: `${L.SP[m.sp].name} went back into its orb.` }; }
  if (st.squad.length >= L.SQUAD_MAX) return { ok: false, action: 'out', text: 'Your squad is full (3). Recall one first.' };
  st.squad.push(m.uid);
  return { ok: true, action: 'out', text: `Go, ${L.SP[m.sp].name}!` };
}
// These stacks are gone from your bag for good (Team Battle: you are out): their Overmon go to the box so they are never lost.
export function lostOrbs(st, stacks) {
  let n = 0;
  for (const u of uidsIn(stacks)) { const m = L.monOf(st, u); if (m && m.orb === 1) { m.orb = 0; n++; } }
  return n;
}
// The Overmon screen: put an Overmon in the box (its orb is somewhere else), or make a new orb for a boxed one.
export function callBack(st, uid) { const m = L.monOf(st, uid); if (!m) return false; m.orb = 0; return true; }
export function makeOrb(st, uid, give) { const m = L.monOf(st, uid); if (!m || !give(orbStack(m))) return false; m.orb = 1; return true; }
