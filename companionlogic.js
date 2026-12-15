// Mythic Companions rules (no Three.js, so the tests can run them): which wild myths spawn where, what each kind wants as an
// offering, the taming bar, companion records (level, health, commands), their one capped power, riding, the save format and
// the presence string. companions.js does the models, movement and screens; companionsui.js the Companion Book.
import { CHARACTERS, characterById } from './progress.js';
import { lookFor } from './characters.js';
import { POWERS } from './powers.js';
import { POWER_CAPS, capFx } from './balance.js';
import { CP_I } from './companionitems.js';
import { MEAT } from './petitems.js';

// ---------- limits ----------
export const MAX_WILD = 4;            // wild myths loaded at once
export const MAX_ACTIVE = 3;          // companions that follow you
export const MAX_OWNED = 40;          // the Companion Book holds this many
export const MAX_LEVEL = 10;
export const MIN_COOLDOWN = 4;        // seconds between a companion's powers
export const SPAWN_EVERY = 6;         // seconds between wild spawn tries
export const SPAWN_CHANCE = 0.12;     // chance a try makes one (rare)
export const WILD_HITS_TO_FLEE = 3;   // hit a wild myth this many times and it flies off

// ---------- who is eligible ----------
// Every playable character except the plain player (hunters too). Custom characters never match.
export const ELIGIBLE = CHARACTERS.filter(c => c.id !== 'player');
const BY_ID = new Map(ELIGIBLE.map(c => [c.id, c]));
export const isCompanionId = id => typeof id === 'string' && BY_ID.has(id);
export const charOf = id => BY_ID.get(id) || null;

// ---------- biomes (the numbers are world.js BIOME; the test checks them) ----------
export const BIO = { PLAINS: 0, FOREST: 1, DESERT: 2, SNOW: 3, JUNGLE: 4, MOUNTAINS: 5, OCEAN: 6, CHERRY: 7, MUSHROOM: 8, ICE_SPIKES: 9,
  BADLANDS: 10, BAMBOO: 11, CANDY: 12, VOLCANO: 13, MEADOW: 14, MANGROVE: 15, DARK_FOREST: 16, BIRCH: 17, TAIGA: 18, SAVANNA: 19,
  ICEBERGS: 20, CORAL: 21, PEAKS: 22 };
const b = BIO;
export const SEA_BIOMES = [b.OCEAN, b.ICEBERGS, b.CORAL];

// Where each civilisation's wild ones live on land.
export const CIV_LAND = {
  classic: [b.PLAINS, b.FOREST, b.MOUNTAINS, b.MEADOW], greek: [b.MOUNTAINS, b.MEADOW, b.PLAINS, b.PEAKS], roman: [b.PLAINS, b.MEADOW, b.MOUNTAINS],
  egyptian: [b.DESERT, b.SAVANNA, b.BADLANDS], norse: [b.TAIGA, b.SNOW, b.ICE_SPIKES, b.PEAKS], celtic: [b.FOREST, b.BIRCH, b.MEADOW, b.DARK_FOREST],
  mesopotamian: [b.DESERT, b.BADLANDS, b.SAVANNA], persian: [b.DESERT, b.BADLANDS, b.MOUNTAINS], hindu: [b.JUNGLE, b.SAVANNA, b.BAMBOO],
  chinese: [b.BAMBOO, b.MOUNTAINS, b.CHERRY, b.PEAKS], japanese: [b.CHERRY, b.BAMBOO, b.FOREST], korean: [b.MOUNTAINS, b.CHERRY, b.FOREST, b.BIRCH],
  maya: [b.JUNGLE, b.MANGROVE], aztec: [b.JUNGLE, b.BADLANDS, b.DESERT], inca: [b.MOUNTAINS, b.PEAKS], african: [b.SAVANNA, b.JUNGLE, b.MANGROVE],
  polynesian: [b.JUNGLE, b.VOLCANO, b.MANGROVE], aboriginal: [b.DESERT, b.BADLANDS, b.SAVANNA], native: [b.FOREST, b.PLAINS, b.MOUNTAINS, b.TAIGA],
  slavic: [b.TAIGA, b.DARK_FOREST, b.BIRCH, b.SNOW], arabian: [b.DESERT, b.BADLANDS], legend: [b.PLAINS, b.FOREST, b.MEADOW, b.BIRCH],
  mythcraft: [b.MEADOW, b.MUSHROOM, b.CANDY, b.ICE_SPIKES, b.VOLCANO], hunter: [b.PLAINS, b.FOREST, b.SAVANNA, b.MOUNTAINS],
};
// Hunters are animals and machines: their own homes.
const HUNTER_LAND = {
  wolf: [b.FOREST, b.TAIGA, b.SNOW], eagle: [b.MOUNTAINS, b.PEAKS], owl: [b.FOREST, b.DARK_FOREST, b.BIRCH], bear: [b.FOREST, b.TAIGA],
  cheetah: [b.SAVANNA], lion: [b.SAVANNA], tiger: [b.JUNGLE, b.BAMBOO], crocodile: [b.MANGROVE, b.JUNGLE], hawk: [b.MOUNTAINS, b.PLAINS],
  falcon: [b.MOUNTAINS, b.PLAINS], fox: [b.FOREST, b.TAIGA], viper: [b.DESERT, b.BADLANDS], bat: [b.DARK_FOREST], gorilla: [b.JUNGLE],
  panther: [b.JUNGLE, b.DARK_FOREST],
};
// Characters that live in the sea (they float on the surface of an ocean).
export const SEA_IDS = new Set(['siren', 'kraken', 'mermaid', 'marid', 'taniwha', 'marakihau', 'ogopogo', 'mamacocha', 'shark', 'orca', 'submarine',
  'poseidon', 'neptune', 'manannan', 'chalchiuhtlicue']);
// Gods appear only near a matching mythical place (places.js ids) ...
export const GOD_PLACES = {
  greek: ['olympus', 'labyrinth'], roman: ['olympus'], norse: ['asgard', 'vanaheim', 'folkvangr', 'valhalla'], egyptian: ['pyramid_of_ra'],
  celtic: ['avalon', 'camelot'], mesopotamian: ['babylon'], maya: ['xibalba'], aztec: ['el_dorado'], inca: ['el_dorado'],
};
const SEA_GOD_PLACES = ['atlantis'];             // ... sea gods near Atlantis
export const SKY_GODS = new Set(['zeus', 'jupiter', 'thor', 'ra', 'horus', 'perun', 'inti', 'quetzalcoatl', 'kukulkan']);   // ... or in a Sky Kingdom

// ---------- kinds: flyers, offerings ----------
const FLY_POWERS = ['glide', 'flight', 'wingLeap', 'rocketBoost'];
export function isFlyer(c) {
  const look = lookFor(c.id) || {};
  return !!look.wings || c.powers.some(p => FLY_POWERS.includes(p));
}
const ANIMAL_PARTS = ['wings', 'horns', 'tail', 'snout', 'ears', 'beak', 'antlers', 'fin'];
const hasAnimalParts = c => { const l = lookFor(c.id) || {}; return ANIMAL_PARTS.some(k => l[k]); };

// 'god', 'hero', 'beast' (dragons and animals: raw meat) or 'creature' (humanoid and odd myths: Myth Treat).
export function tameKind(idOrChar) {
  const c = typeof idOrChar === 'string' ? charOf(idOrChar) : idOrChar;
  if (!c) return 'creature';
  if (c.kind === 'god') return 'god';
  if (c.kind === 'hero') return 'hero';
  return hasAnimalParts(c) ? 'beast' : 'creature';
}
// What each kind wants and how much of the taming bar one gift fills (1 is tame). Gods are the hardest.
export const OFFERINGS = {
  creature: { name: 'Myth Treat', items: [CP_I.MYTH_TREAT], per: 1 / 3, gifts: 3 },
  beast: { name: 'Raw Meat', items: MEAT, per: 1 / 5, gifts: 5 },
  god: { name: 'Golden Offering', items: [CP_I.GOLDEN_OFFERING], per: 1 / 6, gifts: 6 },
  hero: { name: "Hero's Banner", items: [CP_I.HERO_BANNER], per: 1 / 3, gifts: 3 },
};
export const offeringFor = id => OFFERINGS[tameKind(id)];
// Flyers that are not gods or heroes can be ridden once tamed.
export const canRide = id => { const c = charOf(id); return !!c && c.kind === 'creature' && isFlyer(c); };

// ---------- wild spawning ----------
// env: { biome (number), sea (the spot is open water), place (id of the mythical place you are in or null), sky (a Sky Kingdom is near), dim }
// Returns [{ id, w }] of everything that may spawn here.
export function candidates(env) {
  if (env.dim && env.dim !== 'overworld') return [];
  const out = [];
  for (const c of ELIGIBLE) {
    const w = weightFor(c, env);
    if (w > 0) out.push({ id: c.id, w });
  }
  return out;
}
export function weightFor(c, env) {
  const sea = SEA_IDS.has(c.id);
  if (c.kind === 'god') {
    if (sea) return env.place && SEA_GOD_PLACES.includes(env.place) ? 0.5 : 0;
    if (env.place && (GOD_PLACES[c.civ] || []).includes(env.place)) return 0.5;
    if (env.sky && (SKY_GODS.has(c.id) || !GOD_PLACES[c.civ])) return 0.15;     // gods with no place of their own (Slavic) live in the sky
    return 0;
  }
  if (sea) return env.sea && SEA_BIOMES.includes(env.biome) ? 1 : 0;
  if (env.sea) return 0;                                   // land myths do not spawn on the water
  const flyer = isFlyer(c);
  if (env.sky) return flyer ? 1.5 : 0;
  const land = c.civ === 'hunter' && HUNTER_LAND[c.id] ? HUNTER_LAND[c.id] : CIV_LAND[c.civ] || [];
  let w = land.includes(env.biome) ? 1 : 0;
  if (flyer && (env.biome === b.MOUNTAINS || env.biome === b.PEAKS)) w += 0.5;     // sky beings like the mountains
  if (c.kind === 'hero') w *= 0.6;
  if (c.civ === 'hunter') w *= 0.5;
  return w;
}
// Pick one (or null). `have` is the ids already loaded (never twice), `owned` the ids you already tamed (skipped).
export function pickWild(env, rnd, have = [], owned = [], cap = MAX_WILD) {
  if (have.length >= cap) return null;
  const skip = new Set([...have, ...owned]);
  const list = candidates(env).filter(c => !skip.has(c.id));
  const total = list.reduce((n, c) => n + c.w, 0);
  if (!total) return null;
  let r = rnd() * total;
  for (const c of list) { r -= c.w; if (r <= 0) return c.id; }
  return list[list.length - 1].id;
}
// One spawn try: rarely makes one. A small seeded generator keeps it deterministic-ish for a world.
export const tryWild = (env, rnd, have, owned) => (rnd() < SPAWN_CHANCE ? pickWild(env, rnd, have, owned) : null);
export function seededRnd(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- taming ----------
// A wild myth is { id, tame: 0..1 }. A gift of the right item fills the bar. Returns { used, wrong, progress, tamed }.
export function offer(w, itemId) {
  const o = offeringFor(w.id);
  if (!o.items.includes(itemId)) return { used: false, wrong: true, progress: w.tame, tamed: false, need: o.name };
  w.tame = Math.min(1, (w.tame || 0) + o.per);
  return { used: true, wrong: false, progress: w.tame, tamed: w.tame >= 0.999, need: o.name };
}
// A hit scares it: the bar starts again.
export function scare(w) { w.tame = 0; w.hits = (w.hits || 0) + 1; return w.hits >= WILD_HITS_TO_FLEE; }

// ---------- companions ----------
export const STATES = ['follow', 'stay', 'guard', 'mine', 'fight'];
export const STATE_LABEL = { follow: 'Follow', stay: 'Stay', guard: 'Guard here', mine: 'Help mine', fight: 'Fight with me' };
export const STATE_CODE = { follow: 'f', stay: 's', guard: 'g', mine: 'm', fight: 'x' };
const CODE_STATE = Object.fromEntries(Object.entries(STATE_CODE).map(([k, v]) => [v, k]));
// How far a companion looks for a monster to use its power on, by command.
export const ATTACK_RANGE = { follow: 8, stay: 4, guard: 10, mine: 6, fight: 16 };
export const nextState = s => STATES[(STATES.indexOf(s) + 1) % STATES.length];

export const cleanName = (s, fallback = 'Friend') => {
  const t = typeof s === 'string' ? s.replace(/[^\p{L}\p{N} '\-]/gu, '').trim().slice(0, 16) : '';
  return t || fallback;
};
export const xpForLevel = lvl => 5 * lvl * (lvl - 1);                 // level 2 at 10 xp, 3 at 30 ... 10 at 450
export function levelOf(xp) { let l = 1; while (l < MAX_LEVEL && xp >= xpForLevel(l + 1)) l++; return l; }
export const maxHp = lvl => 20 + 4 * (lvl - 1);
export function newCompanion(id, name) {
  const c = charOf(id);
  const rec = { id, name: cleanName(name, c ? c.name : 'Friend'), xp: 0, hp: maxHp(1), active: false, state: 'follow', gx: 0, gy: 0, gz: 0 };
  return rec;
}
export const levelRec = rec => levelOf(rec.xp);
// Add xp. Returns true when the companion went up a level (it also heals a little).
export function addXp(rec, n) {
  const before = levelOf(rec.xp);
  rec.xp = Math.min(xpForLevel(MAX_LEVEL) + 50, rec.xp + Math.max(0, n));
  const after = levelOf(rec.xp);
  if (after > before) rec.hp = maxHp(after);
  return after > before;
}
export const activeOf = list => list.filter(r => r.active);
// Bring one out of the book to follow you. Never more than 3 at a time. Returns 'ok', 'full' or 'already'.
export function summon(list, rec) {
  if (rec.active) return 'already';
  if (activeOf(list).length >= MAX_ACTIVE) return 'full';
  rec.active = true;
  if (rec.hp < maxHp(levelOf(rec.xp)) / 2) rec.hp = Math.ceil(maxHp(levelOf(rec.xp)) / 2);   // rested in the book
  return 'ok';
}
export function sendHome(rec) { rec.active = false; }
export function setState(rec, state, pos) {
  if (!STATES.includes(state)) return false;
  rec.state = state;
  if (state === 'guard' && pos) { rec.gx = pos.x; rec.gy = pos.y; rec.gz = pos.z; }
  return true;
}
// A hurt companion at 0 health faints and goes home to rest.
export function hurt(rec, n) {
  rec.hp = Math.max(0, rec.hp - n);
  if (rec.hp <= 0) { rec.active = false; return true; }
  return false;
}
export function addCompanion(list, id, name) {
  if (!isCompanionId(id) || list.length >= MAX_OWNED || list.some(r => r.id === id)) return null;
  const rec = newCompanion(id, name);
  list.push(rec);
  return rec;
}

// ---------- powers ----------
// Powers from before powers had effect lists (they live in main.js): what a companion does with them.
export const LEGACY_FX = {
  fireBreath: [{ kind: 'area', r: 5, dmg: 5, color: 0xff7a1a }],
  lightning: [{ kind: 'area', r: 6, nearest: true, dmg: 8, color: 0xfff27a }],
  lifeDrain: [{ kind: 'area', r: 6, nearest: true, dmg: 4, drain: true, color: 0x9a1a4a }],
  earthquake: [{ kind: 'area', r: 6, dmg: 4, push: 6, color: 0x8a6a3a }],
  gust: [{ kind: 'area', r: 6, dmg: 1, push: 9, color: 0xd8f0ff }],
  howl: [{ kind: 'area', r: 6, fear: 3, color: 0xb0b0c0 }],
  frostNova: [{ kind: 'area', r: 6, dmg: 2, slow: [3, 0.3], color: 0x9ad8ff }],
};
const fxList = key => (POWERS[key] && POWERS[key].fx) || LEGACY_FX[key] || null;
const usable = p => (p.kind === 'proj' || p.kind === 'area') && (p.dmg > 0 || p.fear || p.slow || p.push);
// The ONE power a companion uses: the first of its character's powers that damages or controls monsters (projectile or area);
// else a healing power (heals you); else a plain strike. Returns { key, kind, fx, cd, name, heal }.
export function pickPower(id) {
  const c = charOf(id);
  const keys = c ? c.powers : [];
  for (const key of keys) {
    const list = fxList(key);
    const p = list && list.find(usable);
    if (p) return { key, kind: p.kind, fx: capFx({ ...p }), cd: Math.max(MIN_COOLDOWN, POWERS[key].cd || 0, POWER_CAPS.cd), name: (POWERS[key] || {}).name || key, heal: false };
  }
  for (const key of keys) {
    const list = fxList(key);
    const isHeal = key === 'healingLight' || (list && list.some(p => p.kind === 'heal'));
    if (isHeal) return { key, kind: 'heal', fx: { kind: 'heal', amount: 4 }, cd: 8, name: (POWERS[key] || {}).name || key, heal: true };
  }
  return { ...STRIKE, fx: { ...STRIKE.fx } };
}
// The plain strike: what a companion (or a wild myth) with no attack power uses.
export const STRIKE = { key: 'strike', kind: 'area', fx: { kind: 'area', r: 2.5, dmg: 3 }, cd: MIN_COOLDOWN, name: 'Strike', heal: false };
// A companion's damage grows a little with level, and never passes the caps.
export function powerDamage(fx, lvl) {
  const base = fx.dmg || 0;
  if (!base) return 0;
  return Math.min(POWER_CAPS.dmg, Math.round(base * (0.8 + 0.04 * (lvl - 1)) * 10) / 10);
}
export const powerRadius = fx => Math.min(POWER_CAPS.radius, fx.r || 4);
export const cooldownOf = pw => Math.max(MIN_COOLDOWN, pw.cd);
// Players a companion may hit: only people on the other side, never teammates and never its owner. `enemies` comes from the
// game (empty outside Team Battle and manhunt); `myTeam` is the owner's team ('' when none). Returns the allowed ones.
export function targetablePlayers(enemies, myTeam = '', ownerPeer = null) {
  return (enemies || []).filter(o => o && o.peer !== ownerPeer && !(myTeam && o.tm === myTeam));
}
// What a companion's power does to a player: capped like players' own powers.
export const playerDamage = fx => Math.max(1, Math.min(POWER_CAPS.pdmg, fx.pdmg ?? Math.ceil((fx.dmg || 2) / 2)));

// ---------- saving ----------
const r2 = n => Math.round(n * 100) / 100;
export function packCompanion(rec) {
  return { c: rec.id, n: rec.name, xp: Math.round(rec.xp), hp: Math.round(rec.hp), a: rec.active ? 1 : 0, s: STATE_CODE[rec.state] || 'f',
    gx: r2(rec.gx), gy: r2(rec.gy), gz: r2(rec.gz) };
}
export function unpackCompanion(o) {
  if (!o || !isCompanionId(o.c)) return null;
  const xp = Number.isFinite(o.xp) ? Math.max(0, Math.min(5000, o.xp)) : 0;
  const rec = newCompanion(o.c, o.n);
  rec.xp = xp;
  rec.hp = Number.isFinite(o.hp) ? Math.max(1, Math.min(maxHp(levelOf(xp)), o.hp)) : maxHp(levelOf(xp));
  rec.active = o.a === 1;
  rec.state = CODE_STATE[o.s] || 'follow';
  for (const k of ['gx', 'gy', 'gz']) rec[k] = Number.isFinite(o[k]) ? o[k] : 0;
  return rec;
}
export function packAll(list) { return { list: list.slice(0, MAX_OWNED).map(packCompanion) }; }
// Read the saved field: unknown or repeated characters are dropped, and no more than 3 stay active.
export function unpackAll(data) {
  const out = [];
  if (!data || !Array.isArray(data.list)) return out;
  for (const o of data.list.slice(0, MAX_OWNED)) {
    const rec = unpackCompanion(o);
    if (rec && !out.some(r => r.id === rec.id)) out.push(rec);
  }
  let n = 0;
  for (const r of out) if (r.active && ++n > MAX_ACTIVE) r.active = false;
  return out;
}

// ---------- multiplayer presence ----------
// "dragon:3,pegasus:1": up to 3 active companions with their level. Others validate it before drawing anything.
export function packPresence(list) { return activeOf(list).slice(0, MAX_ACTIVE).map(r => `${r.id}:${levelOf(r.xp)}`).join(','); }
export function unpackPresence(s) {
  if (typeof s !== 'string' || s.length > 90) return [];
  const out = [];
  for (const part of s.split(',').slice(0, MAX_ACTIVE)) {
    const [id, l] = part.split(':'), lvl = Number(l);
    if (isCompanionId(id) && Number.isInteger(lvl) && lvl >= 1 && lvl <= MAX_LEVEL && !out.some(o => o.id === id)) out.push({ id, lvl });
  }
  return out;
}
export const nameOf = id => (charOf(id) ? charOf(id).name : id);
export { characterById };
