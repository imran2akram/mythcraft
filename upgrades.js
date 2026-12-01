// Team Battle upgrades (pure rules, no Three.js). Players start every round as a Baby: 5 hearts, slow, small, no armour,
// weak hits, easy to push. They earn Upgrade Points (surviving days, defeating monsters, mining ores, finishing
// trials) and spend them on tracks of 4-5 levels each. Everything resets at the start of each round.
// Hunters don't use upgrades (they are Ultra Hunters from the start).

const SIZE = [0.6, 0.75, 0.88, 1, 1.12];
export const sizeOfStage = n => SIZE[n] ?? 1;
export const STAGES = ['Baby', 'Kid', 'Teen', 'Adult', 'Legend'];

// costs[i] is the price of reaching level i + 1, so the number of costs is the number of levels.
export const TRACKS = [
  { id: 'evo', name: 'Evolution', icon: '🌱', costs: [4, 8, 14, 30], desc: 'Baby, Kid, Teen, Adult, then LEGEND: 50 hearts and hits that almost defeat anyone in one blow. Very expensive.' },
  { id: 'combat', name: 'Combat', icon: '⚔️', costs: [3, 5, 8, 12, 18], desc: '+10% damage each level.' },
  { id: 'durab', name: 'Durability', icon: '🛡️', costs: [3, 5, 9, 14], desc: 'Takes less damage and unlocks an armour slot each level (boots, leggings, chestplate, helmet).' },
  { id: 'speed', name: 'Speed', icon: '💨', costs: [3, 5, 8, 12], desc: '+6% walking speed each level.' },
  { id: 'jump', name: 'Jump', icon: '🦘', costs: [2, 4, 6, 9], desc: '+8% jump power each level.' },
  { id: 'regen', name: 'Regeneration', icon: '💚', costs: [3, 5, 8, 12], desc: 'Heal faster, even right after a hit.' },
  { id: 'scholar', name: 'Scholar', icon: '📚', costs: [3, 6, 10, 15], desc: '+20% Upgrade Points from everything.' },
  { id: 'stealth', name: 'Stealth', icon: '🥷', costs: [3, 5, 8, 12], desc: 'Level 1 hides your name tag. Higher levels hide you from the hunters\' tracker unless they are close.' },
];
export const trackById = id => TRACKS.find(t => t.id === id);
export const maxLevel = id => trackById(id).costs.length;

// Hunter tracker range for each Stealth level (blocks; 0 = no limit).
export const STEALTH_RANGE = [0, 0, 60, 30, 12];

export const newUpgrades = () => ({ pts: 0, lv: Object.fromEntries(TRACKS.map(t => [t.id, 0])) });
export const levelOf = (u, id) => (u && u.lv && u.lv[id]) || 0;

// Price of the next level of a track, or null when it is at the top.
export function costOf(u, id) {
  const t = trackById(id);
  return t && levelOf(u, id) < t.costs.length ? t.costs[levelOf(u, id)] : null;
}

// Buy the next level. Returns { ok, reason }.
export function buy(u, id) {
  const c = costOf(u, id);
  if (!trackById(id)) return { ok: false, reason: 'No such upgrade.' };
  if (c === null) return { ok: false, reason: 'Already at the top level.' };
  if (u.pts < c) return { ok: false, reason: `You need ${Math.ceil(c - u.pts)} more point${Math.ceil(c - u.pts) === 1 ? '' : 's'}.` };
  u.pts -= c;
  u.lv[id] = levelOf(u, id) + 1;
  return { ok: true, reason: '' };
}

// ---------- what the levels do ----------
const MAX_HP = [10, 14, 17, 20, 100];                // half-hearts: 5 hearts as a Baby, 10 as an Adult, 50 as a Legend
const SLOW = [0.7, 0.85, 1, 1, 1];                   // Baby and Kid are slowed
const STAGE_HIT = [0.5, 0.7, 0.85, 1, 1.15];         // weaker hits while small
const STAGE_PUSH = [1.8, 1.4, 1.15, 1, 0.8];         // pushed further while small
const STAGE_TAKE = [1.3, 1.15, 1, 1, 0.9];           // takes more damage while small

export function effects(u) {
  const e = levelOf(u, 'evo'), c = levelOf(u, 'combat'), d = levelOf(u, 'durab'), s = levelOf(u, 'speed');
  return {
    stage: e, stageName: STAGES[e], baby: e === 0,
    maxHp: MAX_HP[e],
    size: SIZE[e],
    speedMul: SLOW[e] * (1 + 0.06 * s),
    canSprint: e >= 2,
    damageMul: STAGE_HIT[e] * (1 + 0.1 * c),
    knockMul: STAGE_PUSH[e],
    takeMul: STAGE_TAKE[e] * Math.pow(0.9, d),
    armorSlots: d,
    jumpMul: 1 + 0.08 * levelOf(u, 'jump'),
    regen: 0.15 * levelOf(u, 'regen'),               // extra half-hearts a second
    pointsMul: 1 + 0.2 * levelOf(u, 'scholar'),
    legend: e === 4,
    meleeDamage: e === 4 ? Math.min(25, LEGEND_HIT * (1 + 0.1 * c)) : null,
    stealth: levelOf(u, 'stealth'),
    hideTag: levelOf(u, 'stealth') >= 1,
  };
}

// ---------- where points come from ----------
// A Legend's fist: about 20 damage (one hit defeats an unarmoured player). It cuts through armour, see main.js (src 'legend').
export const LEGEND_HIT = 20;
export const POINTS = { day: 3, mob: 0.5, boss: 5, trial: 4, treasure: 2 };      // treasure: a structure's loot chest or a vault opened
const ORE_POINTS = { coal: 0.5, copper: 0.5, redstone: 1, iron: 1, gold: 1.5, quartz: 1, diamond: 3, debris: 4, crystal: 2 };
// Points for mining a block, given its name (lower case), or 0.
export function orePoints(blockName) {
  const n = String(blockName || '').toLowerCase();
  if (!/ore|debris/.test(n)) return 0;
  for (const [k, v] of Object.entries(ORE_POINTS)) if (n.includes(k)) return v;
  return 1;
}
// Add points (the Scholar track makes them worth more). Returns what was added.
export function earn(u, base) {
  const n = base * effects(u).pointsMul;
  u.pts += n;
  return n;
}
export const fmtPts = n => (Math.round(n * 10) / 10).toString();
