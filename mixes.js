// Character Mixes: play as a mix of several characters (pure data and rules; the picker tab is in mixpicker.js).
// A mix is { id: 'mx-xxxxxx', name, role: 'player'|'hunter', members: [character ids], look, powers: [slotted power ids] }.
// - members: 1 to 3 characters (a Team Battle Captain can use up to 5). Hunters mix hunter characters, players player ones.
// - look: body colours of the first member, plus the look parts (wings, horns, ...) of all members, at most MAX_PARTS.
// - powers: the ones put on the power keys E Q R Z (and N for a 5-mix). Only powers of the members, only unlocked ones
//   (all in Creative or with cheats), no power twice. The power caps in balance.js apply when a power runs (powerfx.js).
// - cname: the hybrid's own creature name (blended from the members' names, e.g. Zeus + Phoenix = Zeunix; the player can rename it,
//   max 16 letters/numbers/spaces). `name` is the "Made from: Zeus + Phoenix" text. A hybrid also has the civilisation label
//   "Mythcraft Hybrids", a one-line story and one small passive bonus picked from its members (see bonusFor).
// Saved in localStorage `blockRealms.mixes` (max 30) and in the world save (`mix`); other players get `cl` and `cp` in presence.
import { parseLook, registerLook, lookFor } from './characters.js';
import { CHARACTERS } from './progress.js';
import { POWERS } from './powers.js';
import { PARTS, cleanLook, powerAllowed } from './customchars.js';

export const MIX_KEY = 'blockRealms.mixes';
export const MAX_MIXES = 30;
export const MIX_PREFIX = 'mx-';
export const MAX_MEMBERS = 3, CAPTAIN_MEMBERS = 5;       // normal players, Team Battle Captains
export const BASE_SLOTS = 4, MAX_SLOTS = 5;              // E Q R Z, and N for a 5-mix
export const MAX_PARTS = 6;                              // look parts on one mix model
export const MAX_NAME = 28;
export const MAX_CNAME = 16, MIN_BLEND = 3, MAX_BLEND = 14;
export const HYBRID_CIV = 'Mythcraft Hybrids';
export const BONUS_CAPS = { speed: 0.1, hp: 4 };          // at most +10% speed and +2 hearts (4 hp); water breathing and night vision are on/off
const ID_RE = /^mx-[a-z0-9]{4,10}$/;
export const isMixId = id => typeof id === 'string' && ID_RE.test(id);
export const newMixId = () => MIX_PREFIX + Math.floor(Math.random() * 36 ** 6).toString(36).padStart(6, '0');

export const memberLimit = captain => (captain ? CAPTAIN_MEMBERS : MAX_MEMBERS);
export const slotCount = nMembers => (nMembers >= CAPTAIN_MEMBERS ? MAX_SLOTS : BASE_SLOTS);

// A character that can be a member for this role (not a custom character or another mix).
export function isMemberOk(c, role) {
  if (!c || c.custom || c.mix || c.civ === 'custom') return false;
  return role === 'hunter' ? !!c.hunter && c.id !== 'player' : !c.hunter;
}
const byId = id => CHARACTERS.find(c => c.id === id);
export const memberList = role => CHARACTERS.filter(c => isMemberOk(c, role));

// ---- look ----
// A character's look as a string (classic characters only have a parsed look): "skin shirt pants part:hex ... scale:n".
const hex6 = n => Number(n).toString(16).padStart(6, '0');
export function lookText(c) {
  if (c && typeof c.look === 'string') return c.look;
  const p = (c && (c.parsedLook || lookFor(c.id))) || {};
  const out = [hex6(p.skin ?? 0xd9a477), hex6(p.shirt ?? 0x3cb4c8), hex6(p.pants ?? 0x3a3a8a)];
  for (const k of PARTS) if (k !== 'scale' && typeof p[k] === 'number') out.push(`${k}:${hex6(p[k])}`);
  if (p.scale && p.scale !== 1) out.push(`scale:${p.scale}`);
  return out.join(' ');
}
// Body colours from the first look; each part from the first member that has it; at most MAX_PARTS parts.
export function mergeLooks(looks) {
  const cleaned = looks.map(l => (typeof l === 'string' ? l : '').trim().toLowerCase().split(/\s+/).filter(Boolean));
  const first = cleaned[0] || [];
  const body = first.slice(0, 3);
  while (body.length < 3) body.push(['d9a477', '3cb4c8', '3a3a8a'][body.length]);
  const out = [...body], seen = new Set();
  let scale = null;
  for (const [i, toks] of cleaned.entries()) {
    for (const t of toks.slice(3)) {
      const [key, val] = t.split(':');
      if (key === 'scale') { if (i === 0 && scale === null) scale = Number(val); continue; }
      if (!PARTS.includes(key) || seen.has(key) || !/^[0-9a-f]{6}$/.test(val || '') || seen.size >= MAX_PARTS) continue;
      seen.add(key);
      out.push(`${key}:${val}`);
    }
  }
  if (scale >= 0.6 && scale <= 1.6 && scale !== 1) out.push(`scale:${Math.round(scale * 100) / 100}`);
  return cleanLook(out.join(' ')) || cleanLook(body.join(' '));
}

// ---- name ----
// "Zeus + Phoenix + Mermaid"; when it is too long each name is shortened.
export function mixName(names, max = MAX_NAME) {
  const full = names.join(' + ');
  if (full.length <= max || names.length < 2) return full.slice(0, max);
  const each = Math.max(2, Math.floor((max - 3 * (names.length - 1)) / names.length));
  return names.map(n => n.slice(0, each)).join(' + ').slice(0, max);
}

// ---- creature name, story and bonus ----
const lettersOf = n => String(n || '').replace(/[^A-Za-z]/g, '');
const cap = w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
// Blend the names: the start of the first, a syllable of each middle one, the end of the last (3 to 14 letters, capitalised).
// Always the same for the same names. Zeus + Phoenix = Zeunix.
export function blendName(names) {
  const ws = (names || []).map(lettersOf).filter(Boolean);
  if (!ws.length) return 'Hybrid';
  const first = ws[0], last = ws[ws.length - 1];
  let out = first.slice(0, Math.min(4, Math.ceil(first.length * 0.6)));
  if (ws.length > 1) {
    for (const m of ws.slice(1, -1)) out += (m.toLowerCase().match(/^[^aeiou]*[aeiou]+/) || [m.slice(0, 2)])[0].slice(0, 2);
    out += last.slice(-Math.min(4, Math.max(2, Math.floor(last.length / 2))));
  }
  if (out.length < MIN_BLEND) out = (out + first + last).slice(0, MIN_BLEND);
  return cap(out.slice(0, MAX_BLEND));
}
// A player-typed creature name: letters, numbers and spaces only, max 16. '' when nothing valid is left.
export function cleanCname(s) {
  if (typeof s !== 'string') return '';
  return s.replace(/[^A-Za-z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_CNAME).trim();
}
// What a member is like, from its kind, name, blurb and look parts.
export function traitsOf(c) {
  const t = new Set();
  if (!c) return t;
  const text = `${c.id} ${c.name} ${c.blurb || ''}`.toLowerCase();
  if (/\bwings?\b|winged|\bfl(y|ies|ew|ying)\b|\bbird|eagle|falcon|phoenix|\bsky\b|\bwind/.test(text) || /wings:/.test(lookText(c))) t.add('fly');
  if (/\bfast|swift|outrun|gallop|\bruns?\b|running|speed|sprint/.test(text)) t.add('run');
  if (c.kind === 'god' || /giant|gigantic|towering|huge|\bbig\b|strongest/.test(text)) t.add('big');
  if (/\bsea\b|ocean|water|river|\bfish|nile|\blake|loch|crocodile|kraken|mermaid|\bwaves?\b/.test(text)) t.add('sea');
  if (/night|\bmoon|\bdark|vampire|\bbat\b|\bowl\b|underworld|shadow/.test(text)) t.add('night');
  return t;
}
// One bonus per hybrid, the first rule that fits any member. Capped by BONUS_CAPS.
export function bonusFor(memberIds) {
  const all = new Set();
  for (const id of memberIds || []) for (const t of traitsOf(byId(id))) all.add(t);
  const b = all.has('big') ? { id: 'giant', name: 'Giant Heart', text: '+2 hearts', hp: 4 }
    : all.has('fly') || all.has('run') ? { id: 'swift', name: 'Swift Feet', text: '+10% speed', speed: 0.1 }
    : all.has('sea') ? { id: 'gills', name: 'Water Breathing', text: 'Breathe underwater', water: true }
    : all.has('night') ? { id: 'owl', name: 'Night Vision', text: 'See in the dark', night: true }
    : { id: 'lucky', name: 'Lucky Spark', text: '+5% speed', speed: 0.05 };
  if (b.speed) b.speed = Math.min(b.speed, BONUS_CAPS.speed);
  if (b.hp) b.hp = Math.min(b.hp, BONUS_CAPS.hp);
  return b;
}
const ELEMENTS = [[/phoenix|dragon|fire|burn|\bsun\b|flame|forge/, 'fire'], [/thunder|lightning|storm|zeus|thor|jupiter/, 'lightning'],
  [/\bsea\b|ocean|water|river|mermaid|kraken/, 'the sea'], [/night|\bmoon|vampire|underworld|shadow/, 'moonlight'],
  [/ice|snow|frost|winter|yeti/, 'ice'], [/stone|golem|mountain/, 'stone'], [/wing|\bfl(y|ies)\b|\bsky\b|wind|bird|eagle/, 'wind']];
const elementOf = c => {
  const text = `${c.id} ${c.name} ${c.blurb || ''}`.toLowerCase();
  const hit = ELEMENTS.find(([re]) => re.test(text));
  return hit ? hit[1] : c.kind === 'god' ? 'starlight' : c.kind === 'hero' ? 'courage' : 'wild magic';
};
const joinNames = ns => (ns.length < 2 ? ns.join('') : `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`);
// One line: "A rare hybrid of Zeus and Phoenix, born when lightning met fire."
export function storyFor(memberIds) {
  const cs = (memberIds || []).map(byId).filter(Boolean);
  if (!cs.length) return '';
  const els = [...new Set(cs.map(elementOf))];
  const born = els.length < 2 ? `born from pure ${els[0]}` : `born when ${els[0]} met ${joinNames(els.slice(1))}`;
  return `A rare hybrid of ${joinNames(cs.map(c => c.name))}, ${born}.`;
}

// ---- powers ----
// All the powers of the members, each once, in member order (only those allowed for the role).
export function poolOf(memberIds, role) {
  const out = [];
  for (const id of memberIds) {
    const c = byId(id);
    for (const k of (c ? c.powers : [])) if (POWERS[k] && powerAllowed(k, role) && !out.includes(k)) out.push(k);
  }
  return out;
}
// Choose the slotted powers: keep the wanted ones that are in the pool, unlocked (or `all`), not repeated, up to the slot count.
export function pickSlots(wanted, memberIds, role, unlocked, all = false) {
  const pool = poolOf(memberIds, role), out = [];
  for (const k of wanted || []) {
    if (out.length >= slotCount(memberIds.length)) break;
    if (typeof k === 'string' && pool.includes(k) && (all || (unlocked && unlocked.has(k))) && !out.includes(k)) out.push(k);
  }
  return out;
}

// The slotted powers for a mix: keep the wanted ones that are in the member pool, then fill the empty keys from the pool
// in member order (each once), up to the slot count. No unlock filter: a mix has its members' powers like a plain character does.
export function fillSlots(wanted, memberIds, role) {
  const keep = pickSlots(wanted, memberIds, role, null, true), n = slotCount(memberIds.length);
  // Take turns between the members (first power of each, then second of each...), so every member brings a power.
  const lists = memberIds.map(id => poolOf([id], role));
  const out = keep.slice();
  for (let i = 0; out.length < n && lists.some(l => i < l.length); i++)
    for (const l of lists) if (out.length < n && i < l.length && !out.includes(l[i])) out.push(l[i]);
  return out;
}
// An old saved mix with empty or partial powers gets its empty keys filled (null stays null).
export function autofillMix(def) {
  const clean = validateMix(def);
  return clean ? validateMix({ ...clean, powers: fillSlots(clean.powers, clean.members, clean.role) }) : null;
}

// ---- definitions ----
// Check one mix. Returns a clean copy or null. `members` must exist in the game and fit the role (up to 5; the limit by
// role in the game is applied by fitToLimit). Power ids are checked against the members' pool.
export function validateMix(d) {
  if (!d || typeof d !== 'object' || !isMixId(d.id) || !Array.isArray(d.members)) return null;
  const role = d.role === 'hunter' ? 'hunter' : d.role === 'player' ? 'player' : null;
  if (!role || d.members.length < 1 || d.members.length > CAPTAIN_MEMBERS) return null;
  const members = [];
  for (const m of d.members) {
    if (typeof m !== 'string' || members.includes(m) || !isMemberOk(byId(m), role)) return null;
    members.push(m);
  }
  const pool = poolOf(members, role);
  if (!Array.isArray(d.powers) || d.powers.length > slotCount(members.length)) return null;
  const powers = [];
  for (const k of d.powers) {
    if (typeof k !== 'string' || powers.includes(k) || !pool.includes(k)) return null;
    powers.push(k);
  }
  const names = members.map(m => byId(m).name);
  return { id: d.id, name: mixName(names), cname: cleanCname(d.cname) || blendName(names), role, members, look: mergeLooks(members.map(m => lookText(byId(m)))), powers };
}

// Make a definition from the picker's choices (null if it is not valid).
export const makeMix = (id, role, members, powers, cname) => validateMix({ id: id || newMixId(), role, members, powers, cname });
// Give a mix its own name (null when the typed name has nothing valid in it).
export function renameMix(def, text) {
  const cname = cleanCname(text);
  return def && cname ? validateMix({ ...def, cname }) : null;
}

// Trim a mix to a member limit (3 when you are not a Captain). Returns { def, dropped } where dropped is the number of members removed.
export function fitToLimit(def, limit) {
  if (!def || def.members.length <= limit) return { def, dropped: 0 };
  const members = def.members.slice(0, limit);
  const powers = fillSlots(def.powers, members, def.role);
  return { def: validateMix({ ...def, members, powers }), dropped: def.members.length - limit };
}

// The row used by the game, like a built-in character.
export function toCharacter(def) {
  const story = storyFor(def.members);
  return { id: def.id, name: def.cname, kind: 'creature', civ: 'custom', civLabel: HYBRID_CIV, hunter: def.role === 'hunter', powers: def.powers.slice(), look: def.look,
    blurb: story, lore: '', parsedLook: parseLook(def.look), mix: true, members: def.members.slice(), madeFrom: def.name, story, bonus: bonusFor(def.members) };
}
export function registerMix(def) {
  const clean = validateMix(def);
  if (!clean) return null;
  const c = toCharacter(clean);
  const at = CHARACTERS.findIndex(x => x.id === c.id);
  if (at >= 0) { if (!CHARACTERS[at].mix) return null; CHARACTERS[at] = c; } else CHARACTERS.push(c);
  registerLook(c.id, c.parsedLook);
  return c;
}
// The definition of a character if it is a mix (to put in a world save).
export const mixDefOf = c => (c && c.mix ? { id: c.id, cname: c.name, role: c.hunter ? 'hunter' : 'player', members: c.members.slice(), look: c.look, powers: c.powers.slice() } : null);

// ---- localStorage ----
export function loadMixes() {
  try {
    const raw = JSON.parse(localStorage.getItem(MIX_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    const out = [], ids = new Set();
    for (const d of raw) {
      const m = autofillMix(d);
      if (m && !ids.has(m.id)) { ids.add(m.id); out.push(m); }
      if (out.length >= MAX_MIXES) break;
    }
    return out;
  } catch (e) { return []; }
}
export function saveMixes(list) {
  try { localStorage.setItem(MIX_KEY, JSON.stringify(list.slice(0, MAX_MIXES))); return true; } catch (e) { return false; }
}
// Add or replace a saved mix. Returns 'full', 'failed' or 'ok' (and registers it with the game).
export function upsertMix(def) {
  const clean = validateMix(def);
  if (!clean) return 'failed';
  const list = loadMixes();
  const at = list.findIndex(x => x.id === clean.id);
  if (at >= 0) list[at] = clean;
  else if (list.length >= MAX_MIXES) return 'full';
  else list.push(clean);
  if (!saveMixes(list)) return 'failed';
  registerMix(clean);
  return 'ok';
}
export function deleteMix(id) {
  saveMixes(loadMixes().filter(x => x.id !== id));
  const at = CHARACTERS.findIndex(x => x.id === id && x.mix);
  if (at >= 0) CHARACTERS.splice(at, 1);
}
export function registerAllMixes() { for (const d of loadMixes()) registerMix(d); }

// ---- multiplayer presence ----
// Same fields as a custom character: `cl` (look string) and `cp` (slotted power ids, up to 5), plus `cn` (the creature name, max 16).
export const presenceFields = c => (c && c.mix ? { cl: c.look, cp: c.powers.join(' '), cn: c.name.slice(0, MAX_CNAME) } : {});
// Read them back from another player's presence: { look (parsed), powers } or null when it is not valid.
export function readMixPresence(pr) {
  if (!pr || !isMixId(pr.c) || typeof pr.cl !== 'string') return null;
  const look = cleanLook(pr.cl);
  if (!look) return null;
  const powers = [];
  if (typeof pr.cp === 'string') for (const k of pr.cp.slice(0, 80).split(' ')) if (POWERS[k] && !powers.includes(k) && powers.length < MAX_SLOTS) powers.push(k);
  return { look: parseLook(look), powers, cname: cleanCname(pr.cn) };
}
