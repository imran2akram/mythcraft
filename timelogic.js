// The Time Machine rules (no Three.js, no screen): the rewind snapshot buffer and the power cooldowns.
export const REWIND_SECONDS = 30;
export const FREEZE_RADIUS = 32, FREEZE_SECONDS = 10;
export const POWERS = {
  rewind: { name: 'Rewind', icon: '⏪', cooldown: 60, text: 'Go back to where you were 30 seconds ago, with the health and food you had.' },
  freeze: { name: 'Freeze Time', icon: '🧊', cooldown: 90, text: 'Monsters within 32 blocks freeze for 10 seconds.' },
  skip: { name: 'Skip Time', icon: '🌗', cooldown: 30, text: 'Switch between day and night.' },
  longago: { name: 'Travel to Long Ago', icon: '🦕', cooldown: 30, text: 'Visit Long Ago. Use it again there to come back.' },
};
export const POWER_KEYS = Object.keys(POWERS);

// One snapshot a second, the last REWIND_SECONDS + 1 of them, for the current dimension only.
export function newHistory() { return { snaps: [], acc: 0, dim: '' }; }
export function recordSnap(h, dt, snap) {
  if (h.dim !== snap.dim) { h.snaps = []; h.acc = 1; h.dim = snap.dim; }      // a new dimension: start again
  h.acc += dt;
  if (h.acc < 1) return;
  h.acc -= 1;
  if (h.acc > 1) h.acc = 0;
  h.snaps.push({ x: snap.x, y: snap.y, z: snap.z, health: snap.health, food: snap.food });
  while (h.snaps.length > REWIND_SECONDS + 1) h.snaps.shift();
}
// The snapshot from 30 seconds ago (or the oldest one there is), or null when there is none.
export const rewindTarget = h => (h.snaps.length ? h.snaps[0] : null);
export function clearHistory(h) { h.snaps = []; h.acc = 0; }

export function newCooldowns() { return Object.fromEntries(POWER_KEYS.map(k => [k, 0])); }
export function tickCooldowns(cd, dt) { for (const k of POWER_KEYS) cd[k] = Math.max(0, cd[k] - dt); }
export const ready = (cd, key) => cd[key] <= 0;
export function startCooldown(cd, key) { cd[key] = POWERS[key].cooldown; }
export const waitText = (cd, key) => `${Math.ceil(cd[key])} second${Math.ceil(cd[key]) === 1 ? '' : 's'}`;
