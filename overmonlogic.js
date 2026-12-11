// Overmon: the rules (no Three.js, no world access, so Node tests can load it). The game side is overmon.js, the screens are
// overmonui.js, the models overmonmodel.js, the Orb Stops and Arenas overmonplaces.js.
// Overmon is the family's own game "Overmon Win": 13 Overmon, 5 elements in a ring, catching with an orb, levelling,
// a squad of 3, real-time arena battles and trainer powers.

// ---------- elements ----------
export const ELEMENTS = ['ember', 'bloom', 'stone', 'volt', 'tide'];
export const BEATS = { ember: 'bloom', bloom: 'stone', stone: 'volt', volt: 'tide', tide: 'ember' };   // each beats the next in the ring
export const ADVANTAGE = 1.4, DISADVANTAGE = 0.75;
export const EL_COLOR = { ember: '#ff7a45', tide: '#4db8ff', bloom: '#6fd66a', volt: '#ffd23f', stone: '#c2a583' };
// Damage multiplier of an `att` element hit on a `def` element.
export const elementMul = (att, def) => (BEATS[att] === def ? ADVANTAGE : BEATS[def] === att ? DISADVANTAGE : 1);

// ---------- species ----------
// hp, atk, spd (speed in arena units), rng (attack range: over 60 = ranged), rar (1 common, 2 uncommon, 3 rare),
// col / col2 (body and belly colours), w / h (body shape), top / tail (the extra parts of the look), wings (colour).
export const SPECIES = [
  { id: 'flarret', name: 'Flarret', el: 'ember', hp: 95, atk: 14, spd: 95, rng: 26, rar: 1, starter: 1, col: '#ff8a4c', col2: '#ffe0b0', w: 1.05, h: 0.85, top: 'point', tail: 'flame' },
  { id: 'puddlup', name: 'Puddlup', el: 'tide', hp: 105, atk: 12, spd: 80, rng: 150, rar: 1, starter: 1, col: '#57b6f2', col2: '#d6f1ff', w: 1, h: 0.95, top: 'fin', tail: 'drop' },
  { id: 'mossnib', name: 'Mossnib', el: 'bloom', hp: 125, atk: 12, spd: 75, rng: 26, rar: 1, starter: 1, col: '#74c96a', col2: '#e4f7c8', w: 1.1, h: 0.9, top: 'leaf', tail: 'none' },
  { id: 'zaplet', name: 'Zaplet', el: 'volt', hp: 78, atk: 13, spd: 110, rng: 160, rar: 1, col: '#ffd84a', col2: '#fff6c4', w: 0.85, h: 0.85, top: 'antenna', tail: 'bolt' },
  { id: 'pebblor', name: 'Pebblor', el: 'stone', hp: 155, atk: 10, spd: 60, rng: 26, rar: 1, col: '#b39a7c', col2: '#e6d8c2', w: 1.15, h: 0.95, top: 'spikes', tail: 'none' },
  { id: 'glimmoth', name: 'Glimmoth', el: 'volt', hp: 88, atk: 16, spd: 100, rng: 170, rar: 2, col: '#f2c84b', col2: '#ffffff', w: 0.8, h: 0.95, top: 'antenna', tail: 'none', wings: '#fff3a8' },
  { id: 'frostusk', name: 'Frostusk', el: 'tide', hp: 165, atk: 14, spd: 65, rng: 26, rar: 2, col: '#7fd3e8', col2: '#f2fdff', w: 1.2, h: 1, top: 'horn', tail: 'drop' },
  { id: 'thornox', name: 'Thornox', el: 'bloom', hp: 145, atk: 16, spd: 72, rng: 26, rar: 2, col: '#4fa85a', col2: '#c9eaa0', w: 1.15, h: 1, top: 'spikes', tail: 'leaf' },
  { id: 'magmaw', name: 'Magmaw', el: 'ember', hp: 130, atk: 18, spd: 70, rng: 140, rar: 2, col: '#d9482f', col2: '#ffb35c', w: 1.1, h: 1.05, top: 'horn', tail: 'flame' },
  { id: 'boulderam', name: 'Boulderam', el: 'stone', hp: 195, atk: 15, spd: 75, rng: 26, rar: 2, col: '#8f8478', col2: '#d9cfc2', w: 1.25, h: 1.05, top: 'round', tail: 'none' },
  { id: 'solarynx', name: 'Solarynx', el: 'ember', hp: 150, atk: 21, spd: 105, rng: 26, rar: 3, col: '#ffb02e', col2: '#fff0c2', w: 1.1, h: 1, top: 'crown', tail: 'flame' },
  { id: 'aurorak', name: 'Aurorak', el: 'volt', hp: 140, atk: 20, spd: 95, rng: 180, rar: 3, col: '#9a8cff', col2: '#e8e4ff', w: 1, h: 1.1, top: 'crown', tail: 'bolt', wings: '#b9f5ff' },
  { id: 'tidalune', name: 'Tidalune', el: 'tide', hp: 185, atk: 18, spd: 85, rng: 160, rar: 3, col: '#3f7fe0', col2: '#cfe6ff', w: 1.15, h: 1.1, top: 'fin', tail: 'drop', wings: '#a9d4ff' },
];
export const SP = Object.fromEntries(SPECIES.map(s => [s.id, s]));
export const OV_KEYS = SPECIES.map(s => s.id);
export const STARTERS = SPECIES.filter(s => s.starter);
export const isSpecies = id => Object.prototype.hasOwnProperty.call(SP, id);
export const isRanged = sp => sp.rng > 60;

// ---------- levels ----------
export const MAX_LEVEL = 99, SQUAD_MAX = 3, BOX_MAX = 60, STARTER_LEVEL = 2, START_ORBS = 10;
export const xpToNext = lvl => 30 * lvl;                                   // XP needed to leave level `lvl`
// A stat of a box entry { sp, lvl }: +12% of the base for each level above 1.
export const statOf = (m, k) => Math.round(SP[m.sp][k] * (1 + 0.12 * (m.lvl - 1)));
// Give XP; returns how many levels were gained.
export function addXp(m, n) {
  const before = m.lvl;
  m.xp += Math.max(0, n);
  while (m.xp >= xpToNext(m.lvl) && m.lvl < MAX_LEVEL) { m.xp -= xpToNext(m.lvl); m.lvl++; }
  if (m.lvl >= MAX_LEVEL) m.xp = 0;
  return m.lvl - before;
}
export const trainerLevel = txp => 1 + Math.floor(Math.sqrt(Math.max(0, txp) / 40));

// ---------- the player's state (the part that is saved) ----------
export function newState() {
  return { started: false, shards: 0, txp: 0, team: [], squad: [], powers: { spark: 1, mend: 1 }, wins: 0, uid: 1, stops: {}, trainer: null, gifts: 0, keepers: {} };
}
export const monOf = (st, uid) => st.team.find(m => m.uid === uid) || null;
export const squadMons = st => st.squad.map(u => monOf(st, u)).filter(Boolean);
export const topLevel = st => Math.max(1, ...st.team.map(m => m.lvl));       // the wild level scales to this
export const squadTopLevel = st => Math.max(1, ...squadMons(st).map(m => m.lvl));
// Add an Overmon to the box. It joins the squad when there is room. Returns the entry, or null when the box is full.
export function addMon(st, sp, lvl) {
  if (!isSpecies(sp) || st.team.length >= BOX_MAX) return null;
  const m = { uid: st.uid++, sp, lvl: Math.max(1, Math.min(MAX_LEVEL, Math.floor(lvl))), xp: 0 };
  st.team.push(m);
  if (st.squad.length < SQUAD_MAX) st.squad.push(m.uid);
  return m;
}
export function chooseStarter(st, sp) {
  if (st.started || !STARTERS.some(s => s.id === sp)) return null;
  st.started = true;
  return addMon(st, sp, STARTER_LEVEL);
}
// Put an Overmon in the squad or take it out. A squad holds 1 to 3. Returns { ok, reason }.
export function toggleSquad(st, uid) {
  const i = st.squad.indexOf(uid);
  if (i >= 0) {
    if (st.squad.length <= 1) return { ok: false, reason: 'Keep at least one Overmon in your squad.' };
    st.squad.splice(i, 1);
    return { ok: true };
  }
  if (!monOf(st, uid)) return { ok: false, reason: 'No such Overmon.' };
  if (st.squad.length >= SQUAD_MAX) return { ok: false, reason: 'Your squad is full (3). Rest one first.' };
  st.squad.push(uid);
  return { ok: true };
}

// ---------- the wild: where they live and how strong ----------
// Biome numbers (the same as BIOME in world.js; test/overmon.test.mjs checks them).
export const BIO = { PLAINS: 0, FOREST: 1, DESERT: 2, SNOW: 3, JUNGLE: 4, MOUNTAINS: 5, OCEAN: 6, CHERRY: 7, MUSHROOM: 8, ICE_SPIKES: 9, BADLANDS: 10,
  BAMBOO: 11, CANDY: 12, VOLCANO: 13, MEADOW: 14, MANGROVE: 15, DARK_FOREST: 16, BIRCH: 17, TAIGA: 18, SAVANNA: 19, ICEBERGS: 20, CORAL: 21, PEAKS: 22,
  PALE_GARDEN: 23, DEEP_DARK: 24, NETHER_WASTES: 25, CRIMSON: 26, WARPED: 27, SOUL_VALLEY: 28, BASALT_DELTAS: 29 };
const BIOME_ELEMENT = {
  ember: [BIO.DESERT, BIO.BADLANDS, BIO.VOLCANO, BIO.SAVANNA],
  tide: [BIO.OCEAN, BIO.ICEBERGS, BIO.CORAL, BIO.MANGROVE, BIO.SNOW, BIO.ICE_SPIKES, BIO.TAIGA],
  bloom: [BIO.FOREST, BIO.JUNGLE, BIO.CHERRY, BIO.MEADOW, BIO.BAMBOO, BIO.BIRCH, BIO.DARK_FOREST, BIO.PLAINS, BIO.CANDY, BIO.MUSHROOM, BIO.PALE_GARDEN],
  volt: [BIO.MOUNTAINS, BIO.PEAKS],
  stone: [BIO.MOUNTAINS],
};
// The elements that live at a spot. c: { dim, biome, cave (under the ground), deep (deepslate depth), beach (low ground by the sea or a river),
// storm (thunder), peaceful }. Returns a list (empty when none live here).
export function elementsAt(c) {
  if (c.dim === 'nether') return ['ember'];
  if (c.dim !== 'overworld') return [];
  if (c.cave || c.deep) return ['stone'];
  const out = [];
  for (const el of ELEMENTS) if (BIOME_ELEMENT[el].includes(c.biome)) out.push(el);
  if (c.beach && !out.includes('tide')) out.push('tide');
  if (c.storm && !out.includes('volt')) out.push('volt');
  return out;
}
export const rarityRoll = r => (r < 0.07 ? 3 : r < 0.35 ? 2 : 1);           // 7% rare, 28% uncommon, 65% common
// A species of one of `els` (any element when empty), the rarity rolled first (falls back to any rarity of that element).
export function pickSpecies(els, rnd = Math.random) {
  const rar = rarityRoll(rnd());
  let pool = SPECIES.filter(s => s.rar === rar && (!els || !els.length || els.includes(s.el)));
  if (!pool.length) pool = SPECIES.filter(s => !els || !els.length || els.includes(s.el));
  return pool[Math.floor(rnd() * pool.length) % pool.length];
}
// The wild level: 1 up to one above your squad's top level.
export const wildLevel = (top, rnd = Math.random) => Math.max(1, Math.min(MAX_LEVEL, 1 + Math.floor(rnd() * (Math.max(1, top) + 1))));
export const WILD_CAP = 6, WILD_RANGE = 64;

// ---------- catching ----------
export const RING_MAX = 120, RING_MIN = 34, RING_SPEED = 62;
// The shrinking ring: radius at time t (it shrinks and starts again).
export const ringAt = t => RING_MAX - ((Math.max(0, t) * RING_SPEED) % (RING_MAX - RING_MIN));
export const ringQuality = ring => Math.max(0, Math.min(1, 1 - (ring - RING_MIN) / (RING_MAX - RING_MIN)));   // 1 = smallest ring
const BASE_CATCH = [0.5, 0.32, 0.18];
// The chance an orb holds: from the rarity, how small the ring was (0..1) and the wild level.
export const catchChance = (rar, q, lvl, bonus = 0) => Math.max(0.08, Math.min(0.96, BASE_CATCH[Math.max(1, Math.min(3, rar)) - 1] + 0.4 * q - 0.015 * lvl + bonus));
export const RUN_AWAY_CHANCE = 0.3;          // after a break-out the Overmon may run off
// One throw: 'caught', 'ran' (broke out and ran away) or 'again' (broke out, try again). r1 and r2 are random numbers 0..1.
export function throwResult(chance, r1, r2) {
  if (r1 < chance) return 'caught';
  return r2 < RUN_AWAY_CHANCE ? 'ran' : 'again';
}

// ---------- hits in the world (Overmon against mobs, mobs against Overmon) ----------
// No Overmon hit does more than 10 (the same cap as the powers in balance.js).
export const HIT_CAP = 10;
export const worldHit = atk => Math.max(1, Math.min(HIT_CAP, Math.round(atk * 0.4)));
export const MOB_HIT_PER_SECOND = 3;         // what a monster next to an Overmon does to it each second
export const FAINT_SECONDS = 25, RECOVER_FRACTION = 0.5, REST_HEAL_PER_SECOND = 0.02;
export const FOLLOW_DIST = 3, TELEPORT_DIST = 24, AGGRO_RANGE = 12;
// An Overmon in the world: { hp, max, faint } from a box entry.
export function newFighter(m) { const max = statOf(m, 'hp'); return { hp: max, max, faint: 0 }; }
// Hurt one (never below 0); it faints at 0. Returns true when it just fainted.
export function hurtFighter(f, dmg) {
  if (f.faint > 0 || dmg <= 0) return false;
  f.hp = Math.max(0, f.hp - dmg);
  if (f.hp <= 0) { f.faint = FAINT_SECONDS; return true; }
  return false;
}
// Time passes: a fainted one counts down and comes back at half health; the others slowly heal.
export function tickFighter(f, dt) {
  if (f.faint > 0) { f.faint -= dt; if (f.faint <= 0) { f.faint = 0; f.hp = Math.max(1, Math.round(f.max * RECOVER_FRACTION)); } return; }
  if (f.hp < f.max) f.hp = Math.min(f.max, f.hp + f.max * REST_HEAL_PER_SECOND * dt);
}

// ---------- trainer powers ----------
// cost: energy. cd: seconds before it works again. unlock: star shards to learn it (0 = known from the start).
export const POWERS = [
  { id: 'spark', name: 'Spark', cost: 2, cd: 0.35, unlock: 0, desc: 'Tap the arena to zap enemies at that spot.' },
  { id: 'mend', name: 'Mend', cost: 4, cd: 8, unlock: 0, desc: 'Heal your most hurt Overmon.' },
  { id: 'guard', name: 'Guard', cost: 4, cd: 12, unlock: 40, desc: 'Shield your whole squad for a few seconds.' },
  { id: 'rush', name: 'Rush', cost: 5, cd: 14, unlock: 80, desc: 'Your squad moves and attacks faster.' },
  { id: 'snare', name: 'Snare', cost: 6, cd: 18, unlock: 130, desc: 'Freeze every enemy in place.' },
  { id: 'wind', name: 'Second Wind', cost: 5, cd: 25, unlock: 160, desc: 'Bring knocked-out Overmon straight back.' },
  { id: 'starfall', name: 'Starfall', cost: 8, cd: 25, unlock: 220, desc: 'Stars hit every enemy and the enemy core.' },
];
export const PW = Object.fromEntries(POWERS.map(p => [p.id, p]));
export const POWER_MAX = 3;
export const powerLevel = (st, id) => (st.powers && st.powers[id]) || 0;
// Shards for the next step: learning a locked power costs its `unlock`, then each upgrade costs 50 a level (plus half the unlock). null at the top.
export function powerCost(st, id) {
  const p = PW[id], lvl = powerLevel(st, id);
  if (!p || lvl >= POWER_MAX) return null;
  return lvl ? 50 * lvl + Math.round(p.unlock / 2) : p.unlock;
}
// Buy the next step of a power with star shards. Returns { ok, reason }.
export function buyPower(st, id) {
  const cost = powerCost(st, id);
  if (cost === null) return { ok: false, reason: PW[id] ? 'Fully upgraded.' : 'No such power.' };
  if (st.shards < cost) return { ok: false, reason: `You need ${cost} star shards.` };
  st.shards -= cost;
  st.powers[id] = powerLevel(st, id) + 1;
  return { ok: true };
}
// Each power level adds 30% strength.
export const powerMul = (st, id) => 1 + 0.3 * (Math.max(1, powerLevel(st, id)) - 1);

// ---------- the arena battle ----------
// A real-time auto-battle in a 800 x 600 box: your squad against a foe squad, a core each, wisps every 8 seconds, 150 seconds.
export const ARENA_W = 800, BATTLE_SECONDS = 150, WISP_EVERY = 8, RESPAWN_SECONDS = 6;
export const TIERS = [
  { tier: 1, name: 'Mossgate Arena', foes: 1, minLevel: 1, bonus: -1 },
  { tier: 2, name: 'Cinder Ring', foes: 2, minLevel: 4, bonus: 0 },
  { tier: 3, name: 'Storm Crown', foes: 3, minLevel: 8, bonus: 0 },
];
export const tierOf = t => TIERS[Math.max(0, Math.min(2, (t | 0) - 1))];
export const foeLevel = (avg, tier) => Math.max(tierOf(tier).minLevel, avg + (tier - 1) * 2 + tierOf(tier).bonus);
export const foeCoreHp = tier => 450 + 250 * tier;
export const MY_CORE_HP = 600;
export const shardsFor = (tier, win) => (win ? 30 * tier : 8);              // star shards
export const xpFor = (tier, win) => (win ? 25 * tier : 8);                  // XP for each squad Overmon
export const ORBS_FOR_WIN = 2;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function mkMon(side, m, rnd) {
  const sp = SP[m.sp], hp = statOf(m, 'hp'), ranged = isRanged(sp);
  return { side, kind: 'mon', sp, el: sp.el, lvl: m.lvl, x: side ? 660 : 140, y: 300 + (rnd() - 0.5) * 180, hp, max: hp,
    atk: statOf(m, 'atk') * (ranged ? 0.85 : 1), spd: sp.spd, rng: sp.rng, as: ranged ? 1.1 : 0.9, cd: rnd() * 0.5, dead: false, resp: 0, frozen: 0, shield: 0, ph: rnd() * 9, dir: side ? -1 : 1 };
}
function mkWisp(side, k, rnd) {
  return { side, kind: 'wisp', x: side ? 700 : 100, y: 300 + (rnd() - 0.5) * 220, hp: 38 * k, max: 38 * k, atk: 4 * k, spd: 72, rng: 20, as: 1, cd: 0, dead: false, frozen: 0, shield: 0, ph: rnd() * 9, dir: side ? -1 : 1 };
}
// Start a battle at an arena of `tier` for the state `st`. Returns the battle, or null when there is no squad.
export function newBattle(st, tier, rnd = Math.random) {
  const sq = squadMons(st);
  if (!sq.length) return null;
  const avg = Math.round(sq.reduce((s, m) => s + m.lvl, 0) / sq.length), el = foeLevel(avg, tier);
  const B = { tier, t: BATTLE_SECONDS, units: [], fx: [], cores: [{ x: 70, y: 300, hp: MY_CORE_HP, max: MY_CORE_HP, zap: 0 }, { x: 730, y: 300, hp: foeCoreHp(tier), max: foeCoreHp(tier), zap: 0 }],
    en: 5, enMax: 10 + Math.min(6, trainerLevel(st.txp) - 1), cds: {}, rush: 0, wisp: 3, wk: 1 + (el - 1) * 0.1, over: false, win: false, foeLevel: el, tlvl: trainerLevel(st.txp), pow: { ...st.powers }, rnd };
  sq.forEach(m => B.units.push(mkMon(0, m, rnd)));
  for (let i = 0; i < tierOf(tier).foes; i++) B.units.push(mkMon(1, { sp: pickSpecies(null, rnd).id, lvl: el }, rnd));
  return B;
}
const bPow = (B, id) => (B.pow[id] || 0);
const bMul = (B, id) => 1 + 0.3 * (Math.max(1, bPow(B, id)) - 1);
function fxText(B, x, y, s, col) { B.fx.push({ k: 'text', x, y, s, col, life: 0.8, max: 0.8 }); }
function hurt(B, u, amt) {
  if (u.shield > 0) amt *= 0.15;
  u.hp -= amt; u.hit = 0.15;
  if (u.hp <= 0 && !u.dead) { u.dead = true; u.hp = 0; u.resp = RESPAWN_SECONDS; B.fx.push({ k: 'ring', x: u.x, y: u.y, r: 36, col: '#ffffff', life: 0.4, max: 0.4 }); }
}
// Use a trainer power. `pt` is where Spark was tapped. Returns true if it worked.
export function castPower(B, id, pt) {
  if (!B || B.over || !bPow(B, id)) return false;
  const p = PW[id], m = bMul(B, id);
  if (B.en < p.cost || (B.cds[id] || 0) > 0) return false;
  const mine = B.units.filter(u => u.side === 0 && !u.dead), foes = B.units.filter(u => u.side === 1 && !u.dead);
  if (id === 'spark') {
    if (!pt) return false;
    const d = (16 + 4 * B.tlvl) * m;
    for (const u of foes) if (Math.hypot(u.x - pt.x, u.y - pt.y) < 62) { hurt(B, u, d); fxText(B, u.x, u.y - 30, Math.round(d), '#ffe27a'); }
    if (Math.hypot(730 - pt.x, 300 - pt.y) < 70) B.cores[1].hp -= d * 0.5;
    B.fx.push({ k: 'ring', x: pt.x, y: pt.y, r: 62, col: '#ffe27a', life: 0.3, max: 0.3 }, { k: 'bolt', x: pt.x, y: pt.y, life: 0.18, max: 0.18 });
  } else if (id === 'mend') {
    const t = mine.filter(u => u.kind === 'mon').sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
    if (!t || t.hp >= t.max) return false;
    const h = t.max * 0.4 * m; t.hp = Math.min(t.max, t.hp + h);
    fxText(B, t.x, t.y - 34, '+' + Math.round(h), '#6fe08a'); B.fx.push({ k: 'ring', x: t.x, y: t.y, r: 44, col: '#6fe08a', life: 0.5, max: 0.5 });
  } else if (id === 'guard') mine.forEach(u => { u.shield = 4 * m; });
  else if (id === 'rush') B.rush = 6 * m;
  else if (id === 'snare') foes.forEach(u => { u.frozen = 3 * m; });
  else if (id === 'wind') {
    const down = B.units.filter(u => u.side === 0 && u.dead && u.kind === 'mon');
    if (!down.length) return false;
    down.forEach(u => { u.dead = false; u.hp = u.max * Math.min(1, 0.6 * m); u.x = 130; u.y = 300 + (B.rnd() - 0.5) * 120; B.fx.push({ k: 'ring', x: u.x, y: u.y, r: 50, col: '#b9f5ff', life: 0.6, max: 0.6 }); });
  } else if (id === 'starfall') {
    const d = 45 * m + 5 * B.tlvl;
    foes.forEach(u => { hurt(B, u, d); fxText(B, u.x, u.y - 30, Math.round(d), '#ffe27a'); B.fx.push({ k: 'star', x: u.x, y: u.y, life: 0.5, max: 0.5 }); });
    B.cores[1].hp -= 60 * m; B.fx.push({ k: 'star', x: 730, y: 300, life: 0.5, max: 0.5 });
  }
  B.en -= p.cost; B.cds[id] = p.cd;
  return true;
}
// Does the battle end now? Sets B.over and B.win. Time up: the side with more core left wins.
function finish(B) {
  if (B.over) return;
  if (B.cores[1].hp <= 0) { B.over = true; B.win = true; }
  else if (B.cores[0].hp <= 0) { B.over = true; B.win = false; }
  else if (B.t <= 0) { B.over = true; B.win = B.cores[0].hp / B.cores[0].max > B.cores[1].hp / B.cores[1].max; }
}
export function giveUp(B) { if (!B.over) { B.over = true; B.win = false; } }
// One step of the battle (dt seconds).
export function stepBattle(B, dt) {
  if (B.over) return;
  const rnd = B.rnd;
  B.t -= dt; B.en = Math.min(B.enMax, B.en + 1.2 * dt); B.rush = Math.max(0, B.rush - dt);
  for (const k in B.cds) B.cds[k] = Math.max(0, B.cds[k] - dt);
  B.wisp -= dt;
  if (B.wisp <= 0) { B.wisp = WISP_EVERY; for (let i = 0; i < 2; i++) { B.units.push(mkWisp(0, B.wk, rnd)); B.units.push(mkWisp(1, B.wk * (1 + 0.1 * (B.tier - 1)), rnd)); } }
  B.units = B.units.filter(u => !(u.dead && u.kind === 'wisp'));
  for (const u of B.units) {
    u.hit = Math.max(0, (u.hit || 0) - dt); u.shield = Math.max(0, u.shield - dt);
    if (u.dead) { u.resp -= dt; if (u.resp <= 0) { u.dead = false; u.hp = u.max; u.x = u.side ? 670 : 130; u.y = 300 + (rnd() - 0.5) * 140; } continue; }
    if (u.frozen > 0) { u.frozen -= dt; continue; }
    const fast = u.side === 0 && B.rush > 0;
    u.cd -= dt * (fast ? 1.6 : 1);
    let tg = null, bd = 290;
    for (const o of B.units) if (o.side !== u.side && !o.dead) { const d = dist(u, o); if (d < bd) { bd = d; tg = o; } }
    const core = B.cores[1 - u.side], isCore = !tg;
    if (isCore) { tg = core; bd = dist(u, core); }
    const reach = u.rng + (isCore ? 34 : 16);
    if (bd > reach) {
      const sp = u.spd * (fast ? 1.5 : 1) * dt;
      u.x += (tg.x - u.x) / bd * sp; u.y += (tg.y - u.y) / bd * sp; u.dir = tg.x > u.x ? 1 : -1;
    } else if (u.cd <= 0) {
      u.cd = u.as;
      let d = u.atk;
      if (!isCore && u.el && tg.el) d *= elementMul(u.el, tg.el);
      if (isCore) tg.hp -= d; else hurt(B, tg, d);
      u.dir = tg.x > u.x ? 1 : -1; u.lunge = 0.15;
      if (u.rng > 60) B.fx.push({ k: 'shot', x: u.x, y: u.y - 6, x2: tg.x, y2: tg.y, col: u.el ? EL_COLOR[u.el] : '#ffffff', life: 0.15, max: 0.15 });
    }
    u.lunge = Math.max(0, (u.lunge || 0) - dt);
  }
  for (let i = 0; i < B.units.length; i++) for (let j = i + 1; j < B.units.length; j++) {
    const a = B.units[i], b = B.units[j];
    if (a.dead || b.dead) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    if (d < 26) { const p = (26 - d) / 2; a.x -= dx / d * p; a.y -= dy / d * p; b.x += dx / d * p; b.y += dy / d * p; }
  }
  for (const u of B.units) { u.x = clamp(u.x, 30, 770); u.y = clamp(u.y, 150, 450); }
  B.cores.forEach((k, side) => {
    k.zap -= dt;
    if (k.zap > 0) return;
    let tg = null, bd = 135;
    for (const o of B.units) if (o.side !== side && !o.dead) { const d = dist(k, o); if (d < bd) { bd = d; tg = o; } }
    if (tg) { k.zap = 0.6; hurt(B, tg, side ? 5 + 2 * B.tier : 7); B.fx.push({ k: 'shot', x: k.x, y: k.y - 30, x2: tg.x, y2: tg.y, col: side ? '#ff6b6b' : '#63d3ff', life: 0.15, max: 0.15 }); }
  });
  B.fx = B.fx.filter(f => (f.life -= dt) > 0);
  finish(B);
}
// Pay out a finished battle on the state. Returns { win, shards, xp, orbs, levelUps: ['Flarret reached level 3'] }.
export function settleBattle(st, B) {
  const win = B.win, tier = B.tier, shards = shardsFor(tier, win), xp = xpFor(tier, win), orbs = win ? ORBS_FOR_WIN : 0;
  st.shards += shards;
  st.txp += win ? 20 * tier : 5;
  if (win) st.wins++;
  const levelUps = [];
  for (const m of squadMons(st)) { const was = m.lvl; addXp(m, xp); if (m.lvl > was) levelUps.push(`${SP[m.sp].name} reached level ${m.lvl}`); }
  return { win, shards, xp, orbs, levelUps };
}

// ---------- Orb Stops ----------
export const STOP_ORBS = 3, STOP_SECONDS = 45;
// Can this stop (ready at `readyAt`, in seconds) give orbs at time `now`?
export const stopReady = (readyAt, now) => !(readyAt > now);
export const stopWait = (readyAt, now) => Math.max(0, Math.ceil(readyAt - now));

// ---------- presence (other players see your squad) ----------
// "flarret:4,puddlup:3" (up to 3 species with levels).
export function packSquad(st) { return squadMons(st).slice(0, SQUAD_MAX).map(m => `${m.sp}:${m.lvl}`).join(','); }
export function unpackSquad(s) {
  if (typeof s !== 'string' || s.length > 80) return [];
  const out = [];
  for (const part of s.split(',').slice(0, SQUAD_MAX)) {
    const [sp, l] = part.split(':'), lvl = Number(l);
    if (isSpecies(sp) && Number.isInteger(lvl) && lvl >= 1 && lvl <= MAX_LEVEL) out.push({ sp, lvl });
  }
  return out;
}

// ---------- saves ----------
const int = (v, lo, hi, d = 0) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : d);
export function exportState(st) {
  return { started: st.started, shards: st.shards, txp: st.txp, wins: st.wins, uid: st.uid, powers: { ...st.powers }, squad: [...st.squad],
    team: st.team.map(m => ({ uid: m.uid, sp: m.sp, lvl: m.lvl, xp: Math.floor(m.xp), ...(m.orb === 0 || m.orb === 1 ? { orb: m.orb } : {}) })), stops: { ...st.stops } };
}
// Read a save (anything may be wrong in it). Always returns a good state.
export function importState(raw) {
  const st = newState();
  if (!raw || typeof raw !== 'object') return st;
  st.started = raw.started === true;
  st.shards = int(raw.shards, 0, 1e6); st.txp = int(raw.txp, 0, 1e7); st.wins = int(raw.wins, 0, 1e6);
  const seen = new Set();
  for (const m of Array.isArray(raw.team) ? raw.team.slice(0, BOX_MAX) : []) {
    if (!m || !isSpecies(m.sp) || seen.has(m.uid) || !Number.isInteger(m.uid) || m.uid < 1) continue;
    seen.add(m.uid);
    const lvl = int(m.lvl, 1, MAX_LEVEL, 1);
    st.team.push({ uid: m.uid, sp: m.sp, lvl, xp: lvl >= MAX_LEVEL ? 0 : int(m.xp, 0, xpToNext(lvl) - 1), ...(m.orb === 0 || m.orb === 1 ? { orb: m.orb } : {}) });       // orb: 1 carried as an item, 0 in the box, missing = not decided yet (old saves, new catches)
  }
  st.uid = Math.max(int(raw.uid, 1, 1e9, 1), ...st.team.map(m => m.uid + 1), 1);
  for (const u of Array.isArray(raw.squad) ? raw.squad : []) if (seen.has(u) && !st.squad.includes(u) && st.squad.length < SQUAD_MAX) st.squad.push(u);
  if (!st.squad.length && st.team.length) st.squad.push(st.team[0].uid);
  if (st.team.length) st.started = true;
  if (raw.powers && typeof raw.powers === 'object') for (const p of POWERS) { const l = int(raw.powers[p.id], 0, POWER_MAX); if (l) st.powers[p.id] = l; }
  if (raw.stops && typeof raw.stops === 'object') for (const k of Object.keys(raw.stops).slice(0, 400)) if (/^-?\d+,-?\d+$/.test(k)) st.stops[k] = Number(raw.stops[k]) || 0;
  return st;
}

// ---------- models ----------
// Blocky parts for the 3D model: [w, h, d, x, y, z, color, tag]. Faces +z, origin at the feet, (x, y, z) is the part's centre.
// Tags: leg (swings), tail (wags), wl / wr (wings flap), top (the head ornament).
const MODEL_SCALE = 0.62;                                          // blocks: a common one is about 0.9 tall, a rare one 1.4
const hexNum = c => parseInt(c.slice(1), 16);
export function modelParts(spId) {
  const sp = SP[spId], body = hexNum(sp.col), belly = hexNum(sp.col2), el = hexNum(EL_COLOR[sp.el]);
  const s = 0.55 + 0.12 * sp.rar;                                 // bigger for rarer ones
  const bw = 0.62 * sp.w * s * 1.6, bh = 0.5 * sp.h * s * 1.6, bd = 0.78 * s * 1.5, ly = 0.28 * s * 1.5;
  const by = ly + bh / 2, hs = 0.46 * s * 1.5, hy = ly + bh + hs * 0.1;
  const p = [];
  const lw = bw * 0.28;
  for (const [x, z] of [[-bw * 0.3, bd * 0.3], [bw * 0.3, bd * 0.3], [-bw * 0.3, -bd * 0.3], [bw * 0.3, -bd * 0.3]]) p.push([lw, ly, lw, x, ly / 2, z, body, 'leg']);
  p.push([bw, bh, bd, 0, by, 0, body], [bw * 0.7, bh * 0.5, bd * 0.7, 0, by - bh * 0.22, 0.04, belly]);
  const hz = bd / 2 + hs * 0.35;                                  // the head sits at the front
  p.push([hs * 1.2, hs, hs, 0, hy + hs / 2 - 0.02, hz, body], [hs * 0.7, hs * 0.35, 0.05, 0, hy + hs * 0.25, hz + hs / 2 + 0.01, belly]);
  p.push([hs * 0.22, hs * 0.22, 0.05, -hs * 0.3, hy + hs * 0.62, hz + hs / 2 + 0.01, 0xffffff], [hs * 0.22, hs * 0.22, 0.05, hs * 0.3, hy + hs * 0.62, hz + hs / 2 + 0.01, 0xffffff]);
  p.push([hs * 0.11, hs * 0.14, 0.06, -hs * 0.3, hy + hs * 0.6, hz + hs / 2 + 0.03, 0x1c1433], [hs * 0.11, hs * 0.14, 0.06, hs * 0.3, hy + hs * 0.6, hz + hs / 2 + 0.03, 0x1c1433]);
  const topY = hy + hs - 0.02;
  switch (sp.top) {
    case 'point': p.push([hs * 0.28, hs * 0.5, hs * 0.2, -hs * 0.38, topY + hs * 0.2, hz, body, 'top'], [hs * 0.28, hs * 0.5, hs * 0.2, hs * 0.38, topY + hs * 0.2, hz, body, 'top']); break;
    case 'fin': p.push([0.06, hs * 0.7, hs * 0.8, 0, topY + hs * 0.25, hz - hs * 0.1, el, 'top']); break;
    case 'leaf': p.push([hs * 0.1, hs * 0.5, hs * 0.1, 0, topY + hs * 0.15, hz, 0x3d8f3a, 'top'], [hs * 0.55, 0.05, hs * 0.3, hs * 0.28, topY + hs * 0.4, hz, 0x9be36f, 'top']); break;
    case 'antenna': for (const k of [-1, 1]) p.push([0.05, hs * 0.7, 0.05, k * hs * 0.3, topY + hs * 0.3, hz, body, 'top'], [0.1, 0.1, 0.1, k * hs * 0.3, topY + hs * 0.7, hz, 0xfff7c0, 'top']); break;
    case 'spikes': for (const k of [-1, 0, 1]) p.push([hs * 0.2, hs * 0.45, hs * 0.2, k * hs * 0.35, topY + hs * 0.15, hz, belly, 'top']); break;
    case 'horn': p.push([hs * 0.2, hs * 0.65, hs * 0.2, 0, topY + hs * 0.25, hz + hs * 0.25, belly, 'top']); break;
    case 'round': p.push([hs * 0.4, hs * 0.4, hs * 0.3, -hs * 0.5, topY + hs * 0.05, hz, body, 'top'], [hs * 0.4, hs * 0.4, hs * 0.3, hs * 0.5, topY + hs * 0.05, hz, body, 'top']); break;
    case 'crown': for (const k of [-1, 0, 1]) p.push([hs * 0.22, hs * (k ? 0.45 : 0.7), hs * 0.22, k * hs * 0.38, topY + hs * (k ? 0.12 : 0.25), hz, 0xfff2a6, 'top']); break;
    default: break;
  }
  const tz = -bd / 2 - 0.12;
  switch (sp.tail) {
    case 'flame': p.push([bw * 0.28, bh * 0.5, 0.2, 0, by + bh * 0.1, tz, 0xff9a3c, 'tail'], [bw * 0.14, bh * 0.3, 0.12, 0, by + bh * 0.12, tz - 0.1, 0xffe27a, 'tail']); break;
    case 'drop': p.push([bw * 0.25, bh * 0.4, 0.22, 0, by, tz, el, 'tail']); break;
    case 'bolt': p.push([0.08, bh * 0.9, 0.12, 0, by + bh * 0.2, tz, 0xffe14a, 'tail'], [0.08, bh * 0.4, 0.12, 0, by + bh * 0.55, tz - 0.12, 0xffe14a, 'tail']); break;
    case 'leaf': p.push([bw * 0.2, 0.06, bd * 0.4, 0, by + bh * 0.2, tz - 0.05, 0x8ee06a, 'tail']); break;
    default: break;
  }
  if (sp.wings) {
    const wc = hexNum(sp.wings);
    p.push([bw * 0.7, bh * 0.15, bd * 0.7, -bw * 0.75, by + bh * 0.35, 0, wc, 'wl'], [bw * 0.7, bh * 0.15, bd * 0.7, bw * 0.75, by + bh * 0.35, 0, wc, 'wr']);
  }
  return p.map(q => [q[0] * MODEL_SCALE, q[1] * MODEL_SCALE, q[2] * MODEL_SCALE, q[3] * MODEL_SCALE, q[4] * MODEL_SCALE, q[5] * MODEL_SCALE, q[6], q[7]]);
}
// How tall the model is (for the click box and the name tag).
export function modelHeight(spId) {
  let top = 0;
  for (const part of modelParts(spId)) top = Math.max(top, part[4] + part[1] / 2);
  return top;
}
