// Tools and workstations (rules and numbers; no screen, so tests can check them). main.js does the clicking and drawing.
// Compass and clock, crossbow, mace, spyglass, brush and suspicious blocks, music discs, the anvil, the grindstone,
// the ender chest, bundles and the lectern.
import { B } from './blocks.js';
import { I } from './items.js';
import { TI, DISCS, SHERDS } from './toolitems.js';
import * as F from './fighting.js';
import * as B2 from './balance.js';
import * as MF from './matforge.js';
import { sameKind } from './enchantx.js';

// ---------- compass and clock ----------
const CARDS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const ARROWS = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'];
// The game's yaw 0 looks toward -z (north); turning left (yaw up) turns toward -x (west).
export const headingName = yaw => CARDS[((Math.round(-yaw / (Math.PI / 4)) % 8) + 8) % 8];
// Which way to turn to face (tx, tz) from (px, pz): 0 = straight ahead, then 1 = 45 degrees to the right, and so on.
export function bearingStep(px, pz, yaw, tx, tz) {
  const dx = tx - px, dz = tz - pz;
  const want = Math.atan2(-dx, -dz);              // the yaw that looks at the target
  const diff = want - yaw;
  return ((Math.round(-diff / (Math.PI / 4)) % 8) + 8) % 8;
}
export function compassText(px, pz, yaw, target, label = 'Spawn') {
  if (!target) return `🧭 ${label}: nothing to point at`;
  const d = Math.round(Math.hypot(target[0] - px, target[1] - pz));
  if (d < 3) return `🧭 You are at ${label}!`;
  return `🧭 ${label} ${ARROWS[bearingStep(px, pz, yaw, target[0], target[1])]} ${d} blocks  (facing ${headingName(yaw)})`;
}
// dayTime is 0 to 1: 0 is sunrise (6:00), 0.25 noon, 0.5 sunset (18:00), 0.75 midnight.
export function clockHours(dayTime) {
  const h = ((6 + dayTime * 24) % 24 + 24) % 24;
  return { h: Math.floor(h), m: Math.floor((h % 1) * 60) };
}
export function clockText(dayTime, day) {
  const { h, m } = clockHours(dayTime);
  const word = h < 5 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 20 ? 'evening' : 'night';
  return `🕒 ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} (${word})${day ? `  Day ${day}` : ''}`;
}

// ---------- crossbow ----------
export const CROSS_LOAD = 1.1;            // seconds of holding right click to load
export const CROSS_SPEED = 32;
// 6 to 9 damage (`r` is a random number 0 to 1), more with Power.
export const CROSS_DAMAGE = 9;
export const crossDamage = (stack, r = 1) => B2.crossbowDamage(r) * F.powerMul(stack);
export const isLoaded = s => !!(s && s.loaded);

// ---------- mace ----------
// A smash after falling: +2 damage a block fallen past 1.5 blocks, at most +20. Fall damage is cancelled.
export const maceBonus = fall => (fall < 1.5 ? 0 : Math.min(20, Math.round((fall - 1) * 2)));

// ---------- shears ----------
export const SHEARABLE = new Set([B.LEAVES, B.COBWEB, B.WOOL]);
export const SHEEP_WOOL = [1, 3];
export const SHEAR_REGROW = 90;            // seconds before a sheep has wool again

// ---------- archaeology: the Brush and suspicious blocks ----------
export const BRUSH_TIME = 2;               // seconds of brushing
export const isSuspicious = id => id === B.SUSPICIOUS_SAND || id === B.SUSPICIOUS_GRAVEL;
export const cleanBlock = id => (id === B.SUSPICIOUS_SAND ? B.SAND : B.GRAVEL);
// What brushing gives: [[id, count]]. `r` is a random number 0 to 1 (a second one picks which sherd).
export function brushLoot(id, r, r2 = 0.5) {
  if (r < 0.04 && id === B.SUSPICIOUS_SAND) return [[I.SNIFFER_EGG, 1]];                 // rarely
  if (r < 0.40) return [[SHERDS[Math.min(SHERDS.length - 1, Math.floor(r2 * SHERDS.length))], 1]];
  if (r < 0.70) return [[I.EMERALD, 1 + (r2 > 0.8 ? 1 : 0)]];
  if (r < 0.85) return [[I.GOLD_INGOT, 1]];
  return [[I.STICK, 2]];                                                                  // a little something
}
// Spots for suspicious blocks in a structure: deterministic from the position (used by world generation).
export const suspiciousFor = (x, z) => (((x * 7 + z * 13) & 1) ? B.SUSPICIOUS_SAND : B.SUSPICIOUS_GRAVEL);

// ---------- smoker and blast furnace ----------
export const SMOKER_SPEED = 2, BLAST_SPEED = 2;

// ---------- music discs and the jukebox ----------
// Notes are [semitones above middle C, or null for a rest, beats]. All four tunes are original.
const DANCE = [
    [0, 0.5], [0, 0.5], [7, 0.5], [0, 0.5], [10, 0.5], [7, 0.5], [3, 0.5], [7, 0.5],
    [0, 0.5], [0, 0.5], [7, 0.5], [0, 0.5], [12, 0.5], [10, 0.5], [7, 0.5], [3, 0.5],
    [5, 0.5], [5, 0.5], [12, 0.5], [5, 0.5], [15, 0.5], [12, 0.5], [8, 0.5], [12, 0.5],
    [7, 0.5], [10, 0.5], [14, 0.5], [10, 0.5], [7, 1], [null, 1]];
export const TUNES = {
  [TI.DISC_MEADOW]: { name: 'Meadow', bpm: 104, wave: 'triangle', notes: [
    [0, 1], [4, 0.5], [7, 0.5], [9, 1], [7, 1], [4, 1], [2, 0.5], [4, 0.5], [5, 1], [2, 1],
    [0, 1], [4, 0.5], [7, 0.5], [12, 1.5], [9, 0.5], [7, 1], [5, 1], [4, 0.5], [2, 0.5], [0, 2], [null, 1],
    [9, 1], [11, 0.5], [12, 0.5], [14, 1], [12, 1], [9, 1.5], [7, 0.5], [4, 1], [7, 1], [4, 0.5], [2, 0.5], [0, 2] ] },
  [TI.DISC_CAVE]: { name: 'Deep Cave', bpm: 70, wave: 'sine', notes: [
    [-12, 2], [-9, 1], [-5, 1], [-7, 2], [-12, 2], [-9, 1], [-4, 1], [-5, 3], [null, 1],
    [-12, 1], [-10, 1], [-7, 2], [-3, 1], [-5, 1], [-9, 2], [-12, 3], [null, 1],
    [-5, 1], [-2, 1], [-4, 2], [-9, 2], [-12, 4] ] },
  [TI.DISC_STARS]: { name: 'Starlight', bpm: 90, wave: 'sine', notes: [
    [12, 0.5], [16, 0.5], [19, 0.5], [24, 1.5], [19, 0.5], [16, 0.5], [14, 1], [12, 1], [null, 0.5],
    [14, 0.5], [17, 0.5], [21, 0.5], [26, 1.5], [21, 0.5], [17, 0.5], [16, 1], [19, 1.5], [null, 0.5],
    [24, 0.5], [21, 0.5], [19, 0.5], [16, 0.5], [14, 1], [12, 3] ] },
  [TI.DISC_DANCE]: { name: 'Dance Party', bpm: 138, wave: 'square', notes: [...DANCE, ...DANCE.map(([n, b]) => [n === null ? n : n + 5, b]), ...DANCE] },
};
export const isDisc = id => DISCS.includes(id);
// The notes as times: [{ t, dur, freq }] (freq 0 for a rest). Middle C is 261.63 Hz.
export function tuneEvents(tune) {
  const beat = 60 / tune.bpm;
  let t = 0;
  return tune.notes.map(([semi, beats]) => {
    const e = { t, dur: beats * beat, freq: semi === null ? 0 : 261.63 * Math.pow(2, semi / 12) };
    t += beats * beat;
    return e;
  });
}
export const tuneLength = tune => tuneEvents(tune).reduce((s, e) => Math.max(s, e.t + e.dur), 0);

let ac = null;
function audio() {
  if (ac) return ac;
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
  return ac;
}
// Play a disc. Returns { stop, length } or null when there is no sound on this device.
export function playDisc(discId, vol = 0.18) {
  const tune = TUNES[discId], a = typeof window === 'undefined' ? null : audio();
  if (!tune || !a) return null;
  if (a.state === 'suspended') a.resume().catch(() => {});
  const master = a.createGain();
  master.gain.value = vol;
  master.connect(a.destination);
  const t0 = a.currentTime + 0.05;
  for (const e of tuneEvents(tune)) {
    if (!e.freq) continue;
    const o = a.createOscillator(), g = a.createGain();
    o.type = tune.wave; o.frequency.value = e.freq;
    g.gain.setValueAtTime(0, t0 + e.t);
    g.gain.linearRampToValueAtTime(1, t0 + e.t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + e.t + e.dur * 0.95);
    o.connect(g); g.connect(master);
    o.start(t0 + e.t); o.stop(t0 + e.t + e.dur);
  }
  return { length: tuneLength(tune), stop: () => { try { master.gain.value = 0; master.disconnect(); } catch (e) { /* already gone */ } } };
}
// A loud horn for the Goat Horn: two notes.
export function playHorn() {
  const a = typeof window === 'undefined' ? null : audio();
  if (!a) return;
  if (a.state === 'suspended') a.resume().catch(() => {});
  [[196, 0], [261.63, 0.45]].forEach(([f, d]) => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sawtooth'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, a.currentTime + d);
    g.gain.linearRampToValueAtTime(0.22, a.currentTime + d + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + d + 1.2);
    o.connect(g); g.connect(a.destination); o.start(a.currentTime + d); o.stop(a.currentTime + d + 1.25);
  });
}

// ---------- anvil ----------
// What repairs an item, or 0 if it can't be repaired with a material.
export function repairMaterial(id) {
  const a = F.armorOf(id);
  if (a) return { leather: I.LEATHER, iron: I.IRON_INGOT, diamond: I.DIAMOND, netherite: I.NETHERITE_INGOT, void: B.VOID_BLOCK, nightmare: B.MAGMA_BLOCK }[a.tier] || I.IRON_INGOT;
  if (id === I.BOW) return I.STRING;
  if (id === I.BATTLE_SHIELD) return B.PLANKS;
  if (id === TI.CROSSBOW || id === TI.SHEARS) return I.IRON_INGOT;
  if (id === TI.MACE) return I.DIAMOND;
  if (id === TI.BRUSH) return I.FEATHER;
  return 0;
}
export const REPAIR_FRACTION = 0.25;       // of the full life, for each material
export const ANVIL_COST = 1;               // levels
// Repair with one material. Returns the new durability (the stack is changed), or -1 if it is not damaged.
export function repairWith(stack) {
  const max = F.maxDurability(stack.id, stack), cur = F.durOf(stack);
  if (!max || cur >= max) return -1;
  stack.dur = Math.min(max, cur + Math.ceil(max * REPAIR_FRACTION));
  return stack.dur;
}
// Combine two of the same item: the life adds up (plus a bonus) and the enchantments merge (the higher level wins).
export function combine(a, b) {
  const max = F.maxDurability(a.id, a);
  const out = { ...a };
  if (max) out.dur = Math.min(max, F.durOf(a) + F.durOf(b) + Math.ceil(max * 0.12));
  const ench = { ...(a.ench || {}) };
  for (const [k, l] of Object.entries(b.ench || {})) ench[k] = Math.max(ench[k] || 0, l);
  if (Object.keys(ench).length) out.ench = ench; else delete out.ench;
  return out;
}
export const cleanName = s => String(s || '').replace(/[<>]/g, '').trim().slice(0, 24);
export const displayName = (stack, base) => (stack && stack.name ? stack.name : base);

// ---------- grindstone ----------
export const enchantCount = stack => (stack && stack.ench ? Object.keys(stack.ench).length : 0);
// Experience points for taking the enchantments off: 3 for each level.
export const grindXp = stack => Object.values((stack && stack.ench) || {}).reduce((s, l) => s + 3 * l, 0);
export function grind(stack) {
  const xp = grindXp(stack);
  delete stack.ench;
  return xp;
}

// ---------- ender chests: storage by code ----------
// Opening ANY Ender Chest asks for a password (a code). The storage shown is the one for that password: the same
// password is the same 27 slots from every chest, a different password is a different storage (a thief who types
// the wrong one finds it empty). Saved with the world as { code: [stacks] }.
export const ENDER_SIZE = 27;
export const DEFAULT_ENDER_CODE = '0';
let enders = new Map();                                   // code -> 27 slots
// A password is 1 to 12 letters or numbers (`validCode` gives it back trimmed, or '' when it is not one).
export const validCode = text => { const t = String(text == null ? '' : text).trim(); return /^[A-Za-z0-9]{1,12}$/.test(t) ? t : ''; };
// Lenient cleaning for saved data: odd characters go, up to 12 are kept, "0" when nothing is left.
export const cleanCode = text => String(text == null ? '' : text).replace(/[^A-Za-z0-9]/g, '').slice(0, 12) || DEFAULT_ENDER_CODE;
export const enderSlots = (code = DEFAULT_ENDER_CODE) => {
  const k = cleanCode(code);
  if (!enders.has(k)) enders.set(k, Array(ENDER_SIZE).fill(null));
  return enders.get(k);
};
export const enderTitle = code => `Ender Chest #${cleanCode(code)}`;
export const resetEnder = () => { enders = new Map(); };
export function exportEnder() {
  const out = {};
  for (const [k, slots] of enders) if (slots.some(Boolean)) out[k] = slots.map(F.packStack);
  return Object.keys(out).length ? out : null;
}
// `data` is { code: [stacks] }; an old save had one list for all chests, which becomes code "0".
export function importEnder(data, valid) {
  resetEnder();
  const lists = Array.isArray(data) ? { [DEFAULT_ENDER_CODE]: data } : data && typeof data === 'object' ? data : null;
  if (!lists) return;
  for (const [code, list] of Object.entries(lists).slice(0, 200)) {
    if (!Array.isArray(list)) continue;
    const slots = enderSlots(code);
    list.slice(0, ENDER_SIZE).forEach((s, i) => { slots[i] = F.unpackStack(s, valid); });
  }
}

// ---------- bundle: mixed items in one slot, up to 64 in all ----------
export const BUNDLE_MAX = 64;
export const bundleCount = b => (b && Array.isArray(b.bundle) ? b.bundle.reduce((s, x) => s + x.count, 0) : 0);
// Put a stack (id, count) in. Returns how many went in. Things with extras (tools, bundles) are refused.
export function bundleAdd(b, st) {
  if (!st || st.id === TI.BUNDLE || F.hasDurability(st.id, st) || F.isGear(st.id) || MF.isMatItem(st.id) || st.mid || st.box || st.om) return 0;
  const room = BUNDLE_MAX - bundleCount(b);
  const n = Math.min(room, st.count);
  if (n <= 0) return 0;
  b.bundle = b.bundle || [];
  const extra = st.ench ? { ench: { ...st.ench } } : {};             // an enchanted block keeps its enchantments in the bundle
  const same = b.bundle.find(x => sameKind(x, { ...st, ...extra }));
  if (same) same.count += n; else b.bundle.push({ id: st.id, count: n, ...extra });
  return n;
}
// Take the last kind out. Returns { id, count } or null.
export function bundleTake(b) {
  if (!b || !b.bundle || !b.bundle.length) return null;
  const out = b.bundle.pop();
  if (!b.bundle.length) delete b.bundle;
  return out;
}

// ---------- lectern ----------
export const BOOK_ITEMS = [I.BOOK, I.JOKE_BOOK, I.BOOK_LEVITATE, I.BOOK_NIGHT, I.BOOK_SPEED];
export const isBook = id => BOOK_ITEMS.includes(id);
const TIPS = [
  'Right-click a Jukebox with a Music Disc to play it.',
  'A Compass points to where you started. A Recovery Compass points to where you last fell.',
  'Brush Suspicious Sand and Gravel for 2 seconds to find treasure.',
  'Every Ender Chest asks for a password: the same password shows the same storage from any Ender Chest, another password shows another one.',
  'A Smoker cooks food and a Blast Furnace melts ore twice as fast as a Furnace.',
  'Hold right click with a Spyglass to see far away.',
  'Fall on a monster with the Mace for a big smash.',
];
// The text on page `n` of a book on the Lectern (it wraps around).
export function lecternPage(bookId, n, joke) {
  if (bookId === I.JOKE_BOOK) return { text: joke || 'Why did the creeper cross the road? To get to the other ssssside!', pages: 99 };
  if (bookId === I.BOOK) return { text: `Tip ${(n % TIPS.length) + 1} of ${TIPS.length}: ${TIPS[n % TIPS.length]}`, pages: TIPS.length };
  return { text: 'A spell book. Take it off the lectern and right-click it to cast.', pages: 1 };
}

// ---------- what each block does when right-clicked ----------
export const FURNACE_KIND = { [B.FURNACE]: 'furnace', [B.FURNACE_LIT]: 'furnace', [B.SMOKER]: 'smoker', [B.BLAST_FURNACE]: 'blast' };
export const isAnyFurnace = id => !!FURNACE_KIND[id];
