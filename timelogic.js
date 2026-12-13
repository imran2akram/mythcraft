// The Time Machine rules (no Three.js, no screen): the rewind snapshot buffer and the power cooldowns.
export const FREEZE_RADIUS = 32, FREEZE_SECONDS = 10;
export const POWERS = {
  rewind: { name: 'Rewind', icon: '⏪', cooldown: 10, text: 'Go back to any time from 1 second to 5 minutes ago, and fix your base too.' },
  freeze: { name: 'Freeze Time', icon: '🧊', cooldown: 90, text: 'Monsters within 32 blocks freeze for 10 seconds.' },
  skip: { name: 'Skip Time', icon: '🌗', cooldown: 30, text: 'Switch between day and night.' },
  longago: { name: 'Travel to Long Ago', icon: '🦕', cooldown: 30, text: 'Visit Long Ago. Use it again there to come back.' },
};
export const POWER_KEYS = Object.keys(POWERS);

// One snapshot a second, the last REWIND_MAX + 1 of them, for the current dimension only.
export const REWIND_MIN = 1, REWIND_MAX = 300, REWIND_QUICK = [1, 5, 30, 60, 300], UNDO_RADIUS = 48, LOG_CAP = 20000;
export const clampBack = s => Math.max(REWIND_MIN, Math.min(REWIND_MAX, Math.round(Number(s) || REWIND_MIN)));
export function newHistory() { return { snaps: [], acc: 0, dim: '' }; }
export function recordSnap(h, dt, snap) {
  if (h.dim !== snap.dim) { h.snaps = []; h.acc = 1; h.dim = snap.dim; }      // a new dimension: start again
  h.acc += dt;
  if (h.acc < 1) return;
  h.acc -= 1;
  if (h.acc > 1) h.acc = 0;
  h.snaps.push({ x: snap.x, y: snap.y, z: snap.z, yaw: snap.yaw || 0, pitch: snap.pitch || 0, health: snap.health, food: snap.food, bonus: snap.bonus || 0 });
  while (h.snaps.length > REWIND_MAX + 1) h.snaps.shift();
}
// The snapshot from `secs` seconds ago: { snap, secs (how far back it really is), short (true when there was not that much history) }, or null.
export function rewindTarget(h, secs = REWIND_MAX) {
  const n = h.snaps.length;
  if (!n) return null;
  const want = clampBack(secs), idx = n - 1 - want;
  if (idx < 0) return { snap: h.snaps[0], secs: n - 1, short: true };
  return { snap: h.snaps[idx], secs: want, short: false };
}
export function clearHistory(h) { h.snaps = []; h.acc = 0; }
// How long the Rewind power then has to rest: 10 s plus a fifth of how far back you went, never more than 70 s.
export const rewindCooldown = secs => Math.min(70, 10 + clampBack(secs) / 5);
export function timeText(s) {
  s = Math.round(s);
  if (s < 60) return `${s} second${s === 1 ? '' : 's'}`;
  const m = Math.floor(s / 60), r = s % 60;
  return `${m} minute${m === 1 ? '' : 's'}${r ? ` ${r} second${r === 1 ? '' : 's'}` : ''}`;
}

// The block change log: { t (game seconds), dim, x, y, z, old, id }, the newest LOG_CAP changes.
export function newLog() { return { list: [], now: 0 }; }
export function logChange(log, dim, x, y, z, old, id) {
  if (old === id) return;
  log.list.push({ t: log.now, dim, x, y, z, old, id });
  if (log.list.length > LOG_CAP * 1.25) log.list.splice(0, log.list.length - LOG_CAP);   // trim in batches, not on every change
}
// What to undo to go back `secs` seconds: every change since then within `radius` blocks of (px, pz) in `dim`, newest first.
// A block changed twice comes up twice, so it ends at its oldest old value.
export function undoList(log, secs, dim, px, pz, radius = UNDO_RADIUS) {
  const from = log.now - clampBack(secs), out = [];
  const list = log.list.length > LOG_CAP ? log.list.slice(-LOG_CAP) : log.list;
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i];
    if (e.t < from) break;                                   // the log is in time order
    if (e.dim === dim && Math.abs(e.x - px) <= radius && Math.abs(e.z - pz) <= radius) out.push(e);
  }
  return out;
}
// After an undo: forget the changes that were undone.
export function dropUndone(log, undone) { const s = new Set(undone); log.list = log.list.filter(e => !s.has(e)); }

export function newCooldowns() { return Object.fromEntries(POWER_KEYS.map(k => [k, 0])); }
export function tickCooldowns(cd, dt) { for (const k of POWER_KEYS) cd[k] = Math.max(0, cd[k] - dt); }
export const ready = (cd, key) => cd[key] <= 0;
export function startCooldown(cd, key) { cd[key] = POWERS[key].cooldown; }
export const waitText = (cd, key) => `${Math.ceil(cd[key])} second${Math.ceil(cd[key]) === 1 ? '' : 's'}`;
