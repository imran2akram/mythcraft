// Character Mixes: play as a mix of several characters (pure data and rules; the picker tab is in mixpicker.js).
// A mix is { id: 'mx-xxxxxx', name, role: 'player'|'hunter', members: [character ids], look, powers: [slotted power ids] }.
// - members: 1 to 3 characters (a Team Battle Captain can use up to 5). Hunters mix hunter characters, players player ones.
// - look: body colours of the first member, plus the look parts (wings, horns, ...) of all members, at most MAX_PARTS.
// - powers: the ones put on the power keys E Q R Z (and N for a 5-mix). Only powers of the members, only unlocked ones
//   (all in Creative or with cheats), no power twice. The power caps in balance.js apply when a power runs (powerfx.js).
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
  return { id: d.id, name: mixName(members.map(m => byId(m).name)), role, members, look: mergeLooks(members.map(m => lookText(byId(m)))), powers };
}

// Make a definition from the picker's choices (null if it is not valid).
export const makeMix = (id, role, members, powers) => validateMix({ id: id || newMixId(), role, members, powers });

// Trim a mix to a member limit (3 when you are not a Captain). Returns { def, dropped } where dropped is the number of members removed.
export function fitToLimit(def, limit) {
  if (!def || def.members.length <= limit) return { def, dropped: 0 };
  const members = def.members.slice(0, limit);
  const powers = def.powers.filter(k => poolOf(members, def.role).includes(k)).slice(0, slotCount(limit));
  return { def: validateMix({ ...def, members, powers }), dropped: def.members.length - limit };
}

// The row used by the game, like a built-in character.
export function toCharacter(def) {
  const parts = def.members.map(m => byId(m).name).join(', ');
  return { id: def.id, name: def.name, kind: 'creature', civ: 'custom', hunter: def.role === 'hunter', powers: def.powers.slice(), look: def.look,
    blurb: `A mix of ${parts}.`, lore: '', parsedLook: parseLook(def.look), mix: true, members: def.members.slice() };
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
export const mixDefOf = c => (c && c.mix ? { id: c.id, name: c.name, role: c.hunter ? 'hunter' : 'player', members: c.members.slice(), look: c.look, powers: c.powers.slice() } : null);

// ---- localStorage ----
export function loadMixes() {
  try {
    const raw = JSON.parse(localStorage.getItem(MIX_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    const out = [], ids = new Set();
    for (const d of raw) {
      const m = validateMix(d);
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
// Same fields as a custom character: `cl` (look string) and `cp` (slotted power ids, up to 5).
export const presenceFields = c => (c && c.mix ? { cl: c.look, cp: c.powers.join(' ') } : {});
// Read them back from another player's presence: { look (parsed), powers } or null when it is not valid.
export function readMixPresence(pr) {
  if (!pr || !isMixId(pr.c) || typeof pr.cl !== 'string') return null;
  const look = cleanLook(pr.cl);
  if (!look) return null;
  const powers = [];
  if (typeof pr.cp === 'string') for (const k of pr.cp.slice(0, 80).split(' ')) if (POWERS[k] && !powers.includes(k) && powers.length < MAX_SLOTS) powers.push(k);
  return { look: parseLook(look), powers };
}
