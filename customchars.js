// Character Maker data: custom characters made by the player.
// A custom character is { id: 'cc-xxxxxx', name, role: 'player'|'hunter', look: 'skin shirt pants part:hex ...', powers: [key, key] }.
// Saved in localStorage `blockRealms.customChars` (max 30) and also inside each world that uses one, so the world
// still loads if the browser storage was cleared. Everything read from storage, a save or another player is validated.
import { parseLook, registerLook } from './characters.js';
import { CHARACTERS } from './progress.js';
import { POWERS } from './powers.js';

export const CUSTOM_KEY = 'blockRealms.customChars';
export const MAX_CUSTOM = 30;
export const MAX_NAME = 16;
export const CUSTOM_PREFIX = 'cc-';
export const PARTS = ['wings', 'horns', 'antlers', 'tail', 'ears', 'snout', 'beak', 'fin', 'cape', 'crown', 'halo', 'helmet', 'hat', 'scale'];
const COLOUR_PARTS = PARTS.filter(p => p !== 'scale');
const HEX = /^[0-9a-f]{6}$/;
const ID_RE = /^cc-[a-z0-9]{4,10}$/;
export const isCustomId = id => typeof id === 'string' && ID_RE.test(id);

// Check a look string. Returns a cleaned look string (3 colours, then each known part once) or null.
export function cleanLook(text) {
  if (typeof text !== 'string' || text.length > 220) return null;
  const toks = text.trim().toLowerCase().split(/\s+/);
  if (toks.length < 3 || toks.length > 3 + PARTS.length) return null;
  if (!toks.slice(0, 3).every(t => HEX.test(t))) return null;
  const out = toks.slice(0, 3), seen = new Set();
  for (const t of toks.slice(3)) {
    const [key, val, extra] = t.split(':');
    if (extra !== undefined || !PARTS.includes(key) || seen.has(key)) return null;
    if (key === 'scale') {
      const n = Number(val);
      if (!(n >= 0.6 && n <= 1.6)) return null;
      out.push(`scale:${Math.round(n * 100) / 100}`);
    } else {
      if (!HEX.test(val || '')) return null;
      out.push(`${key}:${val}`);
    }
    seen.add(key);
  }
  return out.join(' ');
}

// Build a look string from the maker's fields: { skin, shirt, pants } as 'rrggbb', parts as { wings: 'rrggbb' }, scale.
export function makeLook(skin, shirt, pants, parts = {}, scale = 1) {
  const out = [skin, shirt, pants];
  for (const p of COLOUR_PARTS) if (parts[p]) out.push(`${p}:${parts[p]}`);
  if (scale && scale !== 1) out.push(`scale:${scale}`);
  return out.join(' ');
}

// May this power be on a custom character of this role? Hunter powers are only for hunters.
export const powerAllowed = (key, role) => !!POWERS[key] && (role === 'hunter' || !POWERS[key].hunter);

// Check one custom character. Returns a clean copy or null.
export function validateDef(d) {
  if (!d || typeof d !== 'object' || !isCustomId(d.id)) return null;
  const name = typeof d.name === 'string' ? d.name.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, MAX_NAME) : '';
  const role = d.role === 'hunter' ? 'hunter' : d.role === 'player' ? 'player' : null;
  const look = cleanLook(d.look);
  if (!name || !role || !look || !Array.isArray(d.powers) || d.powers.length > 2) return null;
  const powers = [];
  for (const k of d.powers) {
    if (typeof k !== 'string' || powers.includes(k) || !powerAllowed(k, role)) return null;
    powers.push(k);
  }
  return { id: d.id, name, role, look, powers };
}

// The row used by the picker and the game, like a built-in character.
export function toCharacter(def) {
  const blurb = def.powers.length
    ? `Your own ${def.role === 'hunter' ? 'hunter' : 'character'}, made in the Character Maker.`
    : 'Your own character with no powers, made in the Character Maker.';
  return { id: def.id, name: def.name, kind: 'creature', civ: 'custom', hunter: def.role === 'hunter', powers: def.powers.slice(), look: def.look, blurb, lore: '', parsedLook: parseLook(def.look), custom: true };
}

// Add a custom character to the game's list (or replace it). Does not touch localStorage.
export function registerCustom(def) {
  const clean = validateDef(def);
  if (!clean) return null;
  const c = toCharacter(clean);
  const at = CHARACTERS.findIndex(x => x.id === c.id);
  if (at >= 0) { if (!CHARACTERS[at].custom) return null; CHARACTERS[at] = c; } else CHARACTERS.push(c);
  registerLook(c.id, c.parsedLook);
  return c;
}

// The definition of a character, if it is a custom one (to store in a world save).
export function defOf(c) {
  return c && c.custom ? { id: c.id, name: c.name, role: c.hunter ? 'hunter' : 'player', look: c.look, powers: c.powers.slice() } : null;
}

// ---- localStorage ----
export function loadCustom() {
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    const out = [], ids = new Set();
    for (const d of raw) {
      const c = validateDef(d);
      if (c && !ids.has(c.id)) { ids.add(c.id); out.push(c); }
      if (out.length >= MAX_CUSTOM) break;
    }
    return out;
  } catch (e) {
    return [];
  }
}

export function saveCustom(list) {
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(list.slice(0, MAX_CUSTOM)));
    return true;
  } catch (e) {
    return false;
  }
}

export const newCustomId = () => CUSTOM_PREFIX + Math.floor(Math.random() * 36 ** 6).toString(36).padStart(6, '0');

// Add or replace a character in the saved list. Returns 'full', 'failed' or 'ok' (and registers it with the game).
export function upsertCustom(def) {
  const clean = validateDef(def);
  if (!clean) return 'failed';
  const list = loadCustom();
  const at = list.findIndex(x => x.id === clean.id);
  if (at >= 0) list[at] = clean;
  else if (list.length >= MAX_CUSTOM) return 'full';
  else list.push(clean);
  if (!saveCustom(list)) return 'failed';
  registerCustom(clean);
  return 'ok';
}

export function deleteCustom(id) {
  saveCustom(loadCustom().filter(x => x.id !== id));
  const at = CHARACTERS.findIndex(x => x.id === id && x.custom);
  if (at >= 0) CHARACTERS.splice(at, 1);
}

// Put every saved custom character into the game's list (call once at start-up).
export function registerAllCustom() { for (const d of loadCustom()) registerCustom(d); }

// ---- multiplayer presence ----
// Extra fields so other players can see a custom character: `cl` (look string) and `cp` (power ids).
export function presenceFields(c) {
  return c && c.custom ? { cl: c.look, cp: c.powers.join(' ') } : {};
}
// Read them back from another player's presence. Returns { look (parsed), powers } or null if it is not valid.
export function readPresence(pr) {
  if (!pr || !isCustomId(pr.c) || typeof pr.cl !== 'string') return null;
  const look = cleanLook(pr.cl);
  if (!look) return null;
  const powers = typeof pr.cp === 'string' ? pr.cp.slice(0, 60).split(' ').filter(k => POWERS[k]).slice(0, 2) : [];
  return { look: parseLook(look), powers };
}
