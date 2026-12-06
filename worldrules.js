// World settings like Minecraft: game modes, world types and Game Rules. No imports, so tests can load it alone.
// A world stores its choices as plain fields: `mode`, `difficulty`, `cheats`, `type`, `biome` (Single Biome), `structures`,
// `bonus` and `rules` ({ name: value } with only the rules that differ from the defaults).

export const GAME_MODES = ['survival', 'hardcore', 'creative', 'spectator'];
export const MODE_LABELS = { survival: 'Survival', hardcore: 'Hardcore', creative: 'Creative', spectator: 'Spectator' };
export const DIFFICULTIES = ['Peaceful', 'Easy', 'Normal', 'Hard'];

// ---------- world types ----------
export const WORLD_TYPES = ['default', 'flat', 'large', 'amplified', 'single'];
export const TYPE_LABELS = { default: 'Default', flat: 'Superflat', large: 'Large Biomes', amplified: 'Amplified', single: 'Single Biome' };
export const TYPE_INFO = {
  default: 'Hills, forests, deserts, snow, jungles, mountains and sea.',
  flat: 'Completely flat. Great for building.',
  large: 'The same land, but every biome is 4 times bigger.',
  amplified: 'Stronger hills and deeper valleys, still under the world ceiling.',
  single: 'The whole world is one biome that you pick.',
};
export const BIOME_SCALE = 70;                   // how many blocks one climate patch spans in a Default world
export const biomeScale = type => (type === 'large' ? BIOME_SCALE * 4 : BIOME_SCALE);
export const MIN_HEIGHT = 4;
export const SINGLE_BIOMES = ['Plains', 'Forest', 'Desert', 'Snowy Tundra', 'Jungle', 'Mountains', 'Ocean', 'Cherry Grove', 'Ice Spikes',
  'Badlands', 'Bamboo Jungle', 'Candy Land', 'Meadow', 'Mangrove Swamp', 'Dark Forest', 'Birch Forest', 'Taiga', 'Savanna', 'Pale Garden'];

// Column height from three noise values (each 0 to 1), for the world type. `H` is the world height. Always whole numbers
// between MIN_HEIGHT and H - 8, and the same inputs always give the same answer.
export function terrainHeight(type, n1, n2, n3, H = 48) {
  const top = H - 8;
  let h;
  if (type === 'amplified') {
    const low = (n1 * 12 + n2 * 4 - 8) * 1.9;                 // valleys go deeper and rises go higher than Default
    const peaks = Math.max(0, n3 - 0.5) * 2 * 20 * 1.5;       // mountains are 1.5 times taller
    h = Math.floor(19 + low + peaks);
  } else h = 15 + Math.floor(n1 * 12 + n2 * 4) + Math.floor(Math.max(0, n3 - 0.5) * 2 * 20);
  return Math.max(MIN_HEIGHT, Math.min(top, h));
}

// ---------- spawn near the world spawn ----------
// A spot within `radius` blocks of (cx, cz). `r` gives numbers from 0 to 1.
export function spawnSpot(cx, cz, radius, r = Math.random) {
  if (!(radius > 0)) return { x: cx, z: cz };
  const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius;
  return { x: Math.round(cx + Math.cos(a) * d), z: Math.round(cz + Math.sin(a) * d) };
}

// ---------- Game Rules ----------
// type 'bool' or 'int' (min..max). `hidden` rules are kept but not shown (doFireTick: there is no fire block yet).
export const GAME_RULES = {
  keepInventory:       { type: 'bool', def: true,  label: 'Keep inventory', info: 'You keep your things when you are defeated. Off: they drop where you fell.' },
  doDaylightCycle:     { type: 'bool', def: true,  label: 'Daylight cycle', info: 'Time passes. Off: the sun stays where it is.' },
  doMobSpawning:       { type: 'bool', def: true,  label: 'Mob spawning', info: 'Monsters and animals appear on their own.' },
  doFireTick:          { type: 'bool', def: true,  label: 'Fire spreads', info: 'Fire spreads and burns out.', hidden: true },
  doWeatherCycle:      { type: 'bool', def: true,  label: 'Weather cycle', info: 'Weather changes by itself. Off: the weather stays as it is.' },
  mobGriefing:         { type: 'bool', def: true,  label: 'Mob griefing', info: 'Creepers and TNT break blocks. Off: explosions leave blocks alone.' },
  naturalRegeneration: { type: 'bool', def: true,  label: 'Natural regeneration', info: 'You heal when you are fed. Off: only potions, food and Healing blocks heal you.' },
  doInsomnia:          { type: 'bool', def: true,  label: 'Phantoms (insomnia)', info: 'Phantoms come after nights without sleep.' },
  showCoordinates:     { type: 'bool', def: false, label: 'Show coordinates', info: 'Shows your XYZ on screen.' },
  fallDamage:          { type: 'bool', def: true,  label: 'Fall damage', info: 'Long falls hurt.' },
  drowningDamage:      { type: 'bool', def: true,  label: 'Drowning damage', info: 'You take damage with no air.' },
  fireDamage:          { type: 'bool', def: true,  label: 'Fire and lava damage', info: 'Fire and lava hurt you.' },
  announceAdvancements:{ type: 'bool', def: true,  label: 'Announce achievements', info: 'A message when you unlock a power.' },
  spawnRadius:         { type: 'int',  def: 10, min: 0, max: 32, label: 'Spawn radius', info: 'You appear within this many blocks of the world spawn (0 = exactly on it).' },
};
export const RULE_NAMES = Object.keys(GAME_RULES);
export const visibleRules = () => RULE_NAMES.filter(k => !GAME_RULES[k].hidden);
export const defaultRules = () => Object.fromEntries(RULE_NAMES.map(k => [k, GAME_RULES[k].def]));

// Clean a value for a rule: a boolean or an integer in range, or undefined if it makes no sense.
export function cleanRule(name, value) {
  const d = GAME_RULES[name];
  if (!d) return undefined;
  if (d.type === 'bool') {
    if (typeof value === 'boolean') return value;
    const s = String(value).toLowerCase();
    return s === 'true' || s === 'on' || s === '1' ? true : s === 'false' || s === 'off' || s === '0' ? false : undefined;
  }
  const n = Number(value);
  return Number.isInteger(n) && n >= d.min && n <= d.max ? n : undefined;
}

// The rules of a world: the defaults plus whatever its save changed. Unknown or bad values are ignored, so a world
// with no `rules` plays exactly like before.
export const LEGACY_RULES = { spawnRadius: 0 };         // worlds made before Game Rules spawn exactly on the spawn, like they did
export function rulesFrom(saved, legacy = false) {
  const out = { ...defaultRules(), ...(legacy ? LEGACY_RULES : {}) };
  if (saved && typeof saved === 'object') for (const [k, v] of Object.entries(saved)) { const c = cleanRule(k, v); if (c !== undefined) out[k] = c; }
  return out;
}
// Only the rules that differ from the defaults (what goes in the save).
export function changedRules(rules) {
  const out = {};
  for (const k of RULE_NAMES) if (rules && rules[k] !== undefined && rules[k] !== GAME_RULES[k].def) out[k] = rules[k];
  return out;
}

// The live rules of the world being played (main.js sets them when a world starts).
let live = defaultRules();
export const rules = () => live;
// A world with no saved `rules` at all is an old world: it plays exactly as before.
export const setRules = saved => { live = rulesFrom(saved, !saved || typeof saved !== 'object'); return live; };
export const rule = name => live[name];
// /gamerule <name> [value]: returns the chat lines. Changing needs cheats (the command checks that).
export function gameruleCommand(args) {
  const name = RULE_NAMES.find(k => k.toLowerCase() === String(args[0] || '').toLowerCase());
  if (!args[0]) return ['Usage: /gamerule <rule> [value]. Rules: ' + visibleRules().join(', ')];
  if (!name || GAME_RULES[name].hidden) return [`Unknown game rule: ${args[0]}. Rules: ${visibleRules().join(', ')}`];
  if (args[1] === undefined) return [`${name} is currently: ${live[name]}`];
  const v = cleanRule(name, args[1]);
  if (v === undefined) return [GAME_RULES[name].type === 'bool' ? `${name} is true or false.` : `${name} is a number from ${GAME_RULES[name].min} to ${GAME_RULES[name].max}.`];
  live[name] = v;
  return [`Game rule ${name} is now: ${v}`];
}

// ---------- game modes ----------
// Spectator: fly through blocks, touch nothing, nobody touches you.
export const isSpectator = mode => mode === 'spectator';
export const canInteract = mode => mode !== 'spectator';
export const canFly = mode => mode === 'creative' || mode === 'spectator';
export const noClip = mode => mode === 'spectator';
// "/gamemode" words to a mode ('hardcore' is a world setting, not a command).
export const parseGamemode = w => ({ survival: 'survival', s: 'survival', 0: 'survival', creative: 'creative', c: 'creative', 1: 'creative', spectator: 'spectator', sp: 'spectator', 3: 'spectator' })[String(w || '').toLowerCase()] || null;

// The create-world form: what each choice turns into when the world is made.
export function worldFromForm(f) {
  const hardcore = f.mode === 'hardcore';
  return {
    mode: hardcore ? 'hardcore' : f.mode,
    difficulty: hardcore ? 'Hard' : f.difficulty,
    cheats: hardcore ? false : !!f.cheats,
    type: WORLD_TYPES.includes(f.type) ? f.type : 'default',
    biome: f.type === 'single' && SINGLE_BIOMES.includes(f.biome) ? f.biome : undefined,
    structures: f.structures !== false,
    bonus: !!f.bonus,
    rules: changedRules(f.rules),
  };
}
