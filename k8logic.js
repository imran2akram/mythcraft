// K8 Magic and powers: the rules (plain data and small pure helpers, no Three.js and no screen). Tested by test/k8.test.mjs.
import { K8_I, ELEMENTS, SHAPES, scrollOf, runeElementOf } from './k8items.js';
import { K8_B } from './k8blocks.js';
import { I } from './items.js';
import { capFx, POWER_CAPS } from './balance.js';

// ---------- the four Magic Schools ----------
export const CASTS_PER_LEVEL = 10, SCHOOL_MAX = 5, BOOST_PER_LEVEL = 0.04, BOOST_CAP = 1.2;
export const schoolLevel = casts => Math.max(0, Math.min(SCHOOL_MAX, Math.floor((casts || 0) / CASTS_PER_LEVEL)));
export const schoolBoost = level => Math.min(BOOST_CAP, 1 + BOOST_PER_LEVEL * Math.max(0, Math.min(SCHOOL_MAX, level)));
export const cleanSchools = d => Object.fromEntries(ELEMENTS.map(e => [e, d && Number.isFinite(d[e]) ? Math.max(0, Math.min(9999, Math.floor(d[e]))) : 0]));

// ---------- spells: element x shape -> powerfx parts (always capped by balance.js) ----------
export const SPELL_COOLDOWN = 3.5;
const r1 = n => Math.round(n * 10) / 10;
// The parts of a spell for a school level. kinds: proj, area, buff (see powerfx.js).
export function spellParts(element, shape, level = 0) {
  const b = schoolBoost(level), c = ELEMENT_FX_COLORS[element];
  let parts;
  if (shape === 'bolt') {
    parts = { fire: { kind: 'proj', dmg: 8, speed: 26, size: 0.35 }, water: { kind: 'proj', dmg: 5, speed: 24, size: 0.35, slow: [3, 0.5] },
      earth: { kind: 'proj', dmg: 7, speed: 18, size: 0.5 }, air: { kind: 'proj', dmg: 4, speed: 36, size: 0.3, pierce: true } }[element];
    parts = [{ ...parts, color: c, life: 1.5 }];
  } else if (shape === 'wave') {
    const w = { fire: { dmg: 5 }, water: { dmg: 3, slow: [3, 0.5] }, earth: { dmg: 5 }, air: { dmg: 3 } }[element];
    parts = [{ kind: 'proj', speed: 20, size: 1.1, life: 0.9, pierce: true, color: c, ...w }];
  } else if (shape === 'ring') {
    const w = { fire: { dmg: 6 }, water: { dmg: 3, slow: [3, 0.4] }, earth: { dmg: 4, push: 6 }, air: { dmg: 2, push: 10 } }[element];
    parts = [{ kind: 'area', r: 4, always: true, ...w }];
  } else {
    const w = { fire: { shield: 0.6, str: 1.3 }, water: { shield: 0.7, regen: 0.5 }, earth: { shield: 0.5 }, air: { shield: 0.8, speed: 1.4 } }[element];
    parts = [{ kind: 'buff', secs: element === 'earth' ? 10 : 8, ...w }];
  }
  return parts.map(p => {
    const q = { ...p };
    if (q.dmg) q.dmg = r1(q.dmg * b);
    if (q.shield) q.shield = r1(q.shield / b);
    if (q.regen) q.regen = r1(q.regen * b);
    if (q.speed && q.kind === 'buff') q.speed = r1(q.speed * b);
    if (q.str) q.str = r1(q.str * b);
    return capFx(q);
  });
}
export const ELEMENT_FX_COLORS = { fire: 0xff6a2a, water: 0x3aa8ff, earth: 0x8a6a3a, air: 0xd8f0ff };
export const spellName = (element, shape) => `${element[0].toUpperCase()}${element.slice(1)} ${shape}`;
export const allSpells = () => ELEMENTS.flatMap(e => SHAPES.map(s => ({ element: e, shape: s })));

// The Spell Table: a rune of an element + a shape (the table remembers the shape you picked) + paper-like cost -> a scroll.
export const TABLE_COST = { rune: 1, crystal: 1 };
export const nextShape = s => SHAPES[(SHAPES.indexOf(s) + 1) % SHAPES.length];
export const cleanShape = s => (SHAPES.includes(s) ? s : 'bolt');

// ---------- wizard duels: spells only, 10 duel health each, best of 3 ----------
export const DUEL_HP = 10, DUEL_WINS = 2, DUEL_ROUNDS = 3, DUEL_SHIELD_SECONDS = 8;
// Duel damage of a spell: from its first damaging part, never more than the player-hit cap of balance.js (0 for a shield).
export function duelDamage(element, shape, level = 0) {
  const p = spellParts(element, shape, level).find(x => x.dmg > 0);
  return p ? Math.max(1, Math.min(POWER_CAPS.pdmg, Math.ceil(p.dmg * 0.6))) : 0;
}
export const newDuel = () => ({ hp: DUEL_HP, foeHp: DUEL_HP, wins: 0, foeWins: 0, round: 1, shieldT: 0, over: false });
// I take a hit of `dmg` (a shield halves it). Returns the new state.
export function duelTake(d, dmg) {
  const real = d.shieldT > 0 ? Math.ceil(dmg / 2) : dmg;
  return { ...d, hp: Math.max(0, d.hp - real) };
}
// Is the round over? Returns 'win', 'lose' or null.
export const duelRoundResult = d => (d.hp <= 0 ? 'lose' : d.foeHp <= 0 ? 'win' : null);
// Next round after a result; the match is over when somebody has DUEL_WINS (or all rounds are played).
export function duelNext(d, result) {
  const wins = d.wins + (result === 'win' ? 1 : 0), foeWins = d.foeWins + (result === 'lose' ? 1 : 0);
  const over = wins >= DUEL_WINS || foeWins >= DUEL_WINS || d.round >= DUEL_ROUNDS;
  return { ...newDuel(), wins, foeWins, round: over ? d.round : d.round + 1, over };
}

// ---------- potions and the Potion Cauldron ----------
export const BREW_SECONDS = 20, POTION_SECONDS = 60;
export const K8_POTIONS = {
  [K8_I.POTION_INVISIBILITY]: { key: 'invis', name: 'Invisibility', secs: POTION_SECONDS, text: 'Monsters cannot see you for 60 seconds.' },
  [K8_I.POTION_SHRINK]: { key: 'shrink', name: 'Shrinking', secs: POTION_SECONDS, text: 'You are tiny for 60 seconds.' },
  [K8_I.POTION_GROWTH]: { key: 'growth', name: 'Growth', secs: POTION_SECONDS, text: 'You are a giant for 60 seconds.' },
  [K8_I.POTION_SHAPESHIFT]: { key: 'shape', name: 'Shape-shifting', secs: POTION_SECONDS, text: 'You look like an animal for 60 seconds.' },
};
// One ingredient + a Glass Bottle brews one potion in 20 seconds.
export const BREWS = [
  { ingredient: I.ENDER_PEARL, out: K8_I.POTION_INVISIBILITY, name: 'Invisibility' },
  { ingredient: I.SLIMEBALL, out: K8_I.POTION_SHRINK, name: 'Shrinking' },
  { ingredient: I.GOLDEN_CARROT, out: K8_I.POTION_GROWTH, name: 'Growth' },
  { ingredient: I.AMETHYST_SHARD, out: K8_I.POTION_SHAPESHIFT, name: 'Shape-shifting' },
];
export const brewFor = id => BREWS.find(b => b.ingredient === id) || null;
// Cauldron state: { out, t } (seconds left). A cauldron is ready when t <= 0.
export const brewReady = c => !!c && c.t <= 0;
export function cleanBrews(d) {
  const out = {};
  if (!d || typeof d !== 'object') return out;
  for (const [k, v] of Object.entries(d).slice(0, 200)) {
    if (/^[a-z]+:-?\d+,-?\d+,-?\d+$/.test(k) && v && BREWS.some(b => b.out === v.out) && Number.isFinite(v.t)) out[k] = { out: v.out, t: Math.max(0, Math.min(BREW_SECONDS, v.t)) };
  }
  return out;
}

// ---------- shape-shifting: a random animal for 60 s (cosmetic + one small trait) ----------
export const SHAPE_ANIMALS = [
  { name: 'Rabbit', color: 0xe8e0d0, ear: 0.5, trait: 'jump', text: 'You jump higher.' },
  { name: 'Fox', color: 0xe8803a, ear: 0.3, trait: 'speed', text: 'You run a little faster.' },
  { name: 'Frog', color: 0x4aa83a, ear: 0, trait: 'jump', text: 'You jump higher.' },
  { name: 'Parrot', color: 0xd03a3a, ear: 0.1, trait: 'fall', text: 'You never take fall damage.' },
  { name: 'Cat', color: 0x6a6a72, ear: 0.3, trait: 'speed', text: 'You run a little faster.' },
  { name: 'Pig', color: 0xf0a0a0, ear: 0.15, trait: 'fall', text: 'You never take fall damage.' },
];
export const TRAIT = { speed: 1.15, jump: 1.25 };
export const pickAnimal = r => SHAPE_ANIMALS[Math.min(SHAPE_ANIMALS.length - 1, Math.floor(r * SHAPE_ANIMALS.length))];

// ---------- gravity spell and the Broomstick ----------
export const GRAVITY_SECONDS = 20, GRAVITY_MUL = 0.4, GRAVITY_JUMP = 1.3;
export const BROOM = { speed: 1.8, up: 5, down: -5 };

// ---------- rune stones: a small aura, capped ----------
export const RUNE_RADIUS = 5, RUNE_CAPS = { speed: 1.2, regen: 0.4, jump: 1.25 };
export const RUNE_BLOCKS = { [K8_B.RUNE_SPEED]: { kind: 'speed', val: 1.15 }, [K8_B.RUNE_REGEN]: { kind: 'regen', val: 0.3 }, [K8_B.RUNE_JUMP]: { kind: 'jump', val: 1.2 } };
// The aura at a point: the strongest rune of each kind in range (they never stack), under the caps.
export function auraAt(getBlock, px, py, pz, r = RUNE_RADIUS) {
  const out = { speed: 1, regen: 0, jump: 1 };
  const x0 = Math.floor(px), y0 = Math.floor(py), z0 = Math.floor(pz);
  for (let y = y0 - 2; y <= y0 + 2; y++) for (let x = x0 - r; x <= x0 + r; x++) for (let z = z0 - r; z <= z0 + r; z++) {
    const def = RUNE_BLOCKS[getBlock(x, y, z)];
    if (!def || (x - px) ** 2 + (z - pz) ** 2 > r * r) continue;
    out[def.kind] = Math.max(out[def.kind], def.val);
  }
  out.speed = Math.min(RUNE_CAPS.speed, out.speed); out.regen = Math.min(RUNE_CAPS.regen, out.regen); out.jump = Math.min(RUNE_CAPS.jump, out.jump);
  return out;
}

// ---------- once-a-day things: fairy rings and wishing wells ----------
export const siteKey = (dim, x, y, z) => `${dim}:${x},${y},${z}`;
export const canUseToday = (used, key, day) => !(used && used[key] === day);
export function markUsed(used, key, day) {
  const out = { ...used, [key]: day };
  const keys = Object.keys(out);
  if (keys.length > 300) for (const k of keys.slice(0, keys.length - 300)) delete out[k];       // forget the oldest
  return out;
}
export function cleanUsed(d) {
  const out = {};
  if (d && typeof d === 'object') for (const [k, v] of Object.entries(d).slice(0, 300)) if (/^[a-z]+:-?\d+,-?\d+,-?\d+$/.test(k) && Number.isInteger(v)) out[k] = v;
  return out;
}
const hash = (...n) => { let h = 2166136261; for (const v of n) { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 13; } return (h >>> 0) / 4294967296; };
export const WELL_COIN = I.GOLD_INGOT;
export const WELL_PRIZES = [[I.COAL, 3], [I.IRON_INGOT, 2], [I.APPLE, 2], [I.BREAD, 2], [I.ARROW, 6], [I.CRYSTAL, 1], [I.EMERALD, 1], [I.CARROT, 3]];
export const FAIRY_GIFTS = [[I.APPLE, 1], [I.CARROT, 2], [I.CRYSTAL, 1], [I.HONEY_BOTTLE, 1], [K8_B.ENCHANTED_LEAVES, 2], [I.AMETHYST_SHARD, 1], [I.GLOW_PAINT, 1]];
const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];
export const wishPrize = (day, x, y, z) => pick(WELL_PRIZES, hash(day, x, y, z, 1));
export const fairyGift = (day, x, y, z) => pick(FAIRY_GIFTS, hash(day, x, y, z, 2));

// ---------- teleport circles: pairs of magic pads ----------
export const CIRCLE_RANGE = 256, CIRCLE_WAIT = 1.2;
// The circle a circle at `from` leads to: the nearest other one in the same dimension within range ({ x, y, z, dim } list).
export function circleTarget(circles, from, range = CIRCLE_RANGE) {
  let best = null, bd = Infinity;
  for (const c of circles) {
    if (c.dim !== from.dim || (c.x === from.x && c.y === from.y && c.z === from.z)) continue;
    const d = Math.hypot(c.x - from.x, c.z - from.z);
    if (d <= range && d < bd) { best = c; bd = d; }
  }
  return best;
}

// ---------- summoning circle ----------
export const SUMMON_SECONDS = 60, SUMMON_HIT = 3, SUMMON_RANGE = 8, SUMMON_COOLDOWN = 120;

// ---------- crystal ball ----------
export const BALL_PLACES = [['village', 'Village'], ['mineshaft', 'Mineshaft'], ['shipwreck', 'Shipwreck'], ['monument', 'Ocean Monument'], ['mansion', 'Mansion'], ['outpost', 'Outpost'], ['desert_temple', 'Desert Temple']];
export const BALL_SECONDS = 8, BALL_SIZE = 33;

// ---------- magic carpet race (modes.js): a loop of golden rings in the sky ----------
export const CARPET_GATES = 8, CARPET_RADIUS = 30, CARPET_LAPS = 1;
// Gate positions around a centre north of spawn. y is each gate's centre height.
export function carpetCourse(spawn) {
  const cx = spawn.x, cz = spawn.z - CARPET_RADIUS - 6, out = [];
  for (let i = 0; i < CARPET_GATES; i++) {
    const a = Math.PI / 2 + (i / CARPET_GATES) * Math.PI * 2;     // the first gate is the start (south of the centre)
    out.push({ x: Math.round(cx + Math.cos(a) * CARPET_RADIUS), y: spawn.y + 10 + (i % 3) * 3, z: Math.round(cz + Math.sin(a) * CARPET_RADIUS) });
  }
  return out;
}
// Cells of a ring (radius 3, in the x-y plane for even gates and the z-y plane for odd ones) around a gate centre.
export function gateRing(g, i, r = 3) {
  const cells = [], seen = new Set();
  for (let t = 0; t < 24; t++) {
    const a = (t / 24) * Math.PI * 2, u = Math.round(Math.cos(a) * r), v = Math.round(Math.sin(a) * r);
    const k = `${u},${v}`;
    if (seen.has(k)) continue;
    seen.add(k);
    cells.push(i % 2 === 0 ? [g.x + u, g.y + v, g.z] : [g.x, g.y + v, g.z + u]);
  }
  return cells;
}
export const gateReached = (g, p) => Math.hypot(p.x - g.x, p.y - g.y, p.z - g.z) < 4.5;

// ---------- Long Ago: what the Time Travel portal opens (the land is k8dims.js) ----------
export const LONGAGO_ANIMALS = ['trex', 'triceratops'];       // pets.js ones; nothing else is spawned if they do not exist

// ---------- the save ----------
export function cleanState(d) {
  d = d && typeof d === 'object' ? d : {};
  return { schools: cleanSchools(d.schools), shape: cleanShape(d.shape), used: cleanUsed(d.used), brews: cleanBrews(d.brews), bestCarpet: Number.isFinite(d.bestCarpet) ? d.bestCarpet : null, duelWins: Number.isInteger(d.duelWins) ? Math.max(0, d.duelWins) : 0 };
}

// Recipe Book cards for everything that is not a crafting recipe (the book shows them as info with a note).
export const BOOK_INFO = [
  ...ELEMENTS.flatMap(e => SHAPES.map(sh => ({ out: K8_I[`SCROLL_${e.toUpperCase()}_${sh.toUpperCase()}`], note: `Spell Table: a ${e} rune + a Magic Crystal, shape ${sh} (sneak + right-click the table to pick the shape)`, needs: [K8_I[`RUNE_${e.toUpperCase()}`], I.CRYSTAL] }))),
  ...BREWS.map(b => ({ out: b.out, note: `Potion Cauldron: right-click with a Glass Bottle, then with the ingredient. Wait ${BREW_SECONDS} s, right-click again`, needs: [I.GLASS_BOTTLE, b.ingredient] })),
  { out: K8_B.TIME_PORTAL, note: 'Time Travel: make a rectangle of Time Portal Frames (like a Nether portal) and light it with Flint and Steel. It leads to Long Ago', needs: [K8_B.TIME_FRAME, I.FLINT_STEEL] },
];
export { scrollOf, runeElementOf };
