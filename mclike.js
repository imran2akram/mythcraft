// For players who know real Minecraft: control presets, key rebinding and "Classic Minecraft rules" for battles.
// Pure data and rules (no Three.js, no DOM), tested by test/mclike.test.mjs.
//
// How keys work: every action has a "canonical" code (the key Mythcraft has always used for it). main.js turns the
// key you pressed into the canonical code of the action it is bound to, then runs the old code. So a preset or a
// rebind only changes the map from physical keys to actions.

export const PRESETS = ['Mythcraft', 'Minecraft'];

// id, name, group, canon (what the game code checks), myth (Mythcraft key), mc (Minecraft preset key)
const A = (id, name, group, canon, myth, mc) => ({ id, name, group, canon, myth, mc: mc || myth });
export const ACTIONS = [
  A('forward', 'Walk forward', 'Move', 'KeyW', 'KeyW'),
  A('left', 'Walk left', 'Move', 'KeyA', 'KeyA'),
  A('back', 'Walk back', 'Move', 'KeyS', 'KeyS'),
  A('right', 'Walk right', 'Move', 'KeyD', 'KeyD'),
  A('jump', 'Jump', 'Move', 'Space', 'Space'),
  A('sneak', 'Sneak', 'Move', 'ShiftLeft', 'ShiftLeft'),
  A('sprint', 'Sprint', 'Move', 'ControlLeft', 'ControlLeft'),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => A(`slot${n}`, `Hotbar slot ${n}`, 'Items', `Digit${n}`, `Digit${n}`)),
  A('inventory', 'Inventory', 'Items', 'KeyI', 'KeyI', 'KeyE'),
  A('drop', 'Drop held item (Ctrl: whole stack)', 'Items', 'Drop', 'Backspace', 'KeyQ'),
  A('offhand', 'Swap with off-hand', 'Items', 'OffHand', 'Backslash', 'KeyF'),
  A('book', 'Recipe Book', 'Items', 'KeyF', 'KeyF', 'KeyV'),
  A('view', 'Camera view (first / third person)', 'Items', 'KeyV', 'KeyV', 'F5'),
  A('power1', 'Power 1', 'Powers', 'KeyE', 'KeyE', 'KeyR'),
  A('power2', 'Power 2 (also starts a game round)', 'Powers', 'KeyQ', 'KeyQ', 'KeyG'),
  A('power3', 'Power 3 (also starts a round)', 'Powers', 'KeyR', 'KeyR', 'KeyZ'),
  A('power4', 'Power 4', 'Powers', 'KeyZ', 'KeyZ', 'KeyC'),
  A('power5', 'Power 5 (5-mix)', 'Powers', 'KeyN', 'KeyN'),
  A('roleCard', 'Who Can You Trust?: show my role card', 'Powers', 'WTRole', 'F9', 'Numpad0'),
  A('chat', 'Chat', 'Screen', 'KeyT', 'KeyT'),
  A('command', 'Command', 'Screen', 'Slash', 'Slash'),
  A('players', 'Player list (hold)', 'Screen', 'PlayerList', 'F6'),
  A('hideHud', 'Hide the HUD', 'Screen', 'F1', 'F1'),
  A('debug', 'Debug screen', 'Screen', 'F3', 'F3'),
  A('controlsBox', 'Show or hide the controls box', 'Screen', 'KeyC', 'KeyC', 'KeyH'),
  A('help', 'How to Play', 'Screen', 'KeyH', 'KeyH', 'F4'),
  A('sensDown', 'Mouse slower', 'Screen', 'BracketLeft', 'BracketLeft'),
  A('sensUp', 'Mouse faster', 'Screen', 'BracketRight', 'BracketRight'),
  A('shop', 'Shop', 'Extras', 'KeyB', 'KeyB'),
  A('upgrades', 'Upgrades (Team Battle)', 'Extras', 'KeyU', 'KeyU'),
  A('loadout', 'Hunter Loadout (Team Battle)', 'Extras', 'KeyL', 'F7'),
  A('overmonCall', 'Overmon squad: come here!', 'Extras', 'OvCall', 'KeyL'),
  A('overmon', 'Overmon', 'Extras', 'KeyO', 'KeyO'),
  A('companionBook', 'Companion Book', 'Extras', 'KeyJ', 'KeyJ'),
  A('companionOrders', 'Companion orders', 'Extras', 'KeyM', 'KeyM'),
  A('animalBook', 'Animal Book', 'Extras', 'KeyY', 'KeyY'),
  A('friends', 'Friends (multiplayer)', 'Extras', 'KeyK', 'KeyK'),
  A('k10Calendar', 'Calendar', 'Extras', 'K10Calendar', 'Backquote'),
  A('k10Clock', 'Clock on screen (on / off)', 'Extras', 'K10Clock', 'Digit0'),
  A('wave', 'Wave', 'Extras', 'KeyG', 'KeyG', 'Comma'),
  A('dance', 'Dance', 'Extras', 'KeyX', 'KeyX'),
  A('overmonOrder', 'Overmon squad order (Battle! / Mine! / Follow-Stay)', 'Extras', 'Period', 'Period'),
  A('carrySelect', 'Carry a build: Select', 'Extras', 'Semicolon', 'Semicolon'),
  A('carryChoose', 'Carry a build: Choose', 'Extras', 'Quote', 'Quote'),
  A('carryTurn', 'Carry a build: Turn the ghost', 'Extras', 'Comma', 'Comma', 'Minus'),
  A('callDoctor', 'Call Doctor (Real Sword Fighting, Team Battle)', 'Extras', 'RsCallDoctor', 'Minus', 'Backslash'),
  A('spyBurst', 'Spy: invisibility burst (Team Battle job)', 'Extras', 'RsSpy', 'F8'),
  A('k9cycle', 'Next arena / ball / stop the song (Sports Kit, Sports Ball)', 'Extras', 'K9Cycle', 'Equal'),
];
export const ACTION_IDS = ACTIONS.map(a => a.id);
const BY_ID = Object.fromEntries(ACTIONS.map(a => [a.id, a]));
export const actionById = id => BY_ID[id] || null;

// Keys that always do the same thing and can not be given to an action.
export const FIXED_KEYS = ['Escape', 'F2', 'Tab', 'KeyP', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'];
const KEY_OK = /^(Key[A-Z]|Digit[0-9]|F([1-9]|1[0-2])|Space|Tab|ShiftLeft|ControlLeft|AltLeft|Slash|Backslash|BracketLeft|BracketRight|Comma|Period|Semicolon|Quote|Backquote|Minus|Equal|Backspace|Numpad[0-9])$/;
export const keyAllowed = code => typeof code === 'string' && KEY_OK.test(code) && !FIXED_KEYS.includes(code);

export const cleanPreset = p => (PRESETS.includes(p) ? p : 'Mythcraft');

// The key for every action in a preset.
export function presetMap(preset) {
  const mc = cleanPreset(preset) === 'Minecraft';
  const out = {};
  for (const a of ACTIONS) out[a.id] = mc ? a.mc : a.myth;
  return out;
}

// What a preset changes in the other settings: Minecraft has a locked mouse at 100%; Mythcraft has Free Mouse at 60%.
export const presetSettings = preset => (cleanPreset(preset) === 'Minecraft' ? { freeMouse: false, sensitivity: 100 } : { freeMouse: true, sensitivity: 60 });

// Saved rebinds: only known actions and allowed keys survive.
export function cleanBinds(b) {
  const out = {};
  if (b && typeof b === 'object') for (const id of Object.keys(b)) if (BY_ID[id] && keyAllowed(b[id])) out[id] = b[id];
  return out;
}

// The keys in use: the preset with the player's own changes on top.
export const effectiveMap = (preset, binds) => ({ ...presetMap(preset), ...cleanBinds(binds) });

// Keys given to more than one action: { code: [action ids] }. Empty when all is well.
export function conflicts(map) {
  const by = {};
  for (const a of ACTIONS) (by[map[a.id]] = by[map[a.id]] || []).push(a.id);
  const out = {};
  for (const code of Object.keys(by)) if (by[code].length > 1) out[code] = by[code];
  return out;
}

// Rebind one action. Returns the new binds (a change that equals the preset's key is dropped) and the other
// actions that now share the key.
export function rebind(binds, preset, action, code) {
  if (!BY_ID[action] || !keyAllowed(code)) return { binds: cleanBinds(binds), clash: [], ok: false };
  const next = cleanBinds(binds);
  if (presetMap(preset)[action] === code) delete next[action]; else next[action] = code;
  const map = effectiveMap(preset, next);
  return { binds: next, clash: ACTIONS.filter(a => a.id !== action && map[a.id] === code).map(a => a.id), ok: true };
}
export const resetBinds = () => ({});

// Which action a physical key does (the first one in the list when two share a key), or null.
const reverseCache = new WeakMap();
function reverse(map) {
  let r = reverseCache.get(map);
  if (!r) { r = {}; for (const a of ACTIONS) if (r[map[a.id]] === undefined) r[map[a.id]] = a.id; reverseCache.set(map, r); }
  return r;
}
export const actionOf = (map, code) => reverse(map)[code] || null;

// Turn a physical key into the code the game code knows. A key that is bound to nothing but is the canonical code
// of some action does nothing (so E in the Minecraft preset is not also the old "power 1" key).
const CANON_USED = new Set(ACTIONS.map(a => a.canon));
export function canon(map, code) {
  const id = reverse(map)[code];
  if (id) return BY_ID[id].canon;
  return CANON_USED.has(code) ? '' : code;
}
export const canonOf = id => (BY_ID[id] ? BY_ID[id].canon : '');

// Short names for keys.
export function keyName(code) {
  if (!code) return '-';
  let m = /^Key([A-Z])$/.exec(code); if (m) return m[1];
  m = /^Digit(\d)$/.exec(code); if (m) return m[1];
  m = /^Numpad(\d)$/.exec(code); if (m) return `Num${m[1]}`;
  const names = { ShiftLeft: 'Shift', ControlLeft: 'Ctrl', AltLeft: 'Alt', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Comma: ',', Period: '.', Semicolon: ';', Quote: "'", Backquote: '`', Minus: '-', Equal: '=', Backspace: 'Backspace' };
  return names[code] || code;
}
export const keyOf = (map, id) => keyName(map[id]);

// The controls box (bottom left): every control for a key map and a preset, as groups of lines.
// `extra` is a list of 'Key| what it does' lines the current game mode owns (Who Can You Trust?).
export function controlGroups(map, preset, extra) {
  const k = id => keyName(map[id]);
  const mc = cleanPreset(preset) === 'Minecraft';
  const g = [
    ['Move', [`<b>${k('forward')}${k('left')}${k('back')}${k('right')}</b> walk (or the arrows)`, `<b>${k('jump')}</b> jump, swim up, fly up`, `<b>${k('sneak')}</b> sneak, fly down`, `<b>${k('sprint')}</b> or double-tap <b>${k('forward')}</b> sprint`, '<b>2x Space</b> fly (Creative)']],
    ['Mouse', ['<b>Left</b> hold: mine or hit', '<b>Right</b> place, use, open; hold to eat or block',
      mc ? '<b>Move mouse</b> look (locked mouse)' : '<b>Right-drag, arrows, screen edge</b> look',
      ...(mc ? ['<b>Wheel</b> choose hotbar slot'] : []), `<b>${k('sensDown')} ${k('sensUp')}</b> mouse slower / faster`, '<b>Esc</b> pause']],
    ['Items', [`<b>1-9</b> hotbar slot`, `<b>${k('inventory')}</b> inventory and crafting`, `<b>${k('book')}</b> Recipe Book`, `<b>${k('drop')}</b> drop (Ctrl: all)`, `<b>${k('offhand')}</b> swap with off-hand`, `<b>${k('view')}</b> camera view (1st / 3rd person)`]],
    ['Powers', [`<b>${k('power1')}</b> <b>${k('power2')}</b> <b>${k('power3')}</b> <b>${k('power4')}</b> powers 1 to 4`, `<b>${k('power2')}</b> or <b>${k('power3')}</b> also starts a round (on a tablet: the Q button)`, `<b>${k('power5')}</b> 5th power (5-mix)`]],
    ['Building', ['<b>Right</b> place the held block', '<b>Left</b> hold: break it', `<b>${k('shop')}</b> next blueprint (holding one)`]],
    ['Chat', [`<b>${k('chat')}</b> chat`, `<b>${k('command')}</b> chat with a command`, '<b>/g</b> group chat, <b>/t</b> team chat', `<b>${k('players')}</b> hold: player list`]],
    ['Screens', [`<b>${k('shop')}</b> shop`, `<b>${k('overmon')}</b> Overmon, <b>${k('companionBook')}</b> Companion Book, <b>${k('animalBook')}</b> Animal Book`,
      `<b>${k('companionOrders')}</b> orders for your companions`, `<b>${k('overmonOrder')}</b> Overmon squad order`, `<b>${k('carrySelect')}</b> <b>${k('carryChoose')}</b> <b>${k('carryTurn')}</b> carry a build: select, choose, turn`, `<b>${k('friends')}</b> Friends (multiplayer)`, `<b>${k('k10Calendar')}</b> Calendar, <b>${k('k10Clock')}</b> clock on screen`, `<b>${k('upgrades')}</b> Upgrades, <b>${k('loadout')}</b> Hunter Loadout (Team Battle)`, `<b>${k('help')}</b> How to Play`]],
    ['Extras', [`<b>${k('wave')}</b> wave, <b>${k('dance')}</b> dance, <b>${k('k9cycle')}</b> next sports arena or ball`, '<b>F2</b> photo mode, <b>P</b> save a photo', `<b>${k('hideHud')}</b> hide the HUD`, `<b>${k('debug')}</b> debug screen`, `<b>${k('controlsBox')}</b> hide this box`]],
  ];
  if (extra && extra.length) g.push(['Who Can You Trust?', extra.map(l => { const [key, what] = l.split('|'); return `<b>${key.trim()}</b>${what}`; })]);
  return g;
}
export function controlsHtml(map, preset, extra) {
  const title = `<div class="cb-title">Controls (${cleanPreset(preset)}) <span>(${keyName(map.controlsBox)} hides)</span></div>`;
  return title + controlGroups(map, preset, extra).map(([g, lines]) => `<div class="cb-g"><u>${g}</u>${lines.map(l => `<div>${l}</div>`).join('')}</div>`).join('');
}

// How to Play: both key maps as tables (the current preset's table shows the player's own changes).
export function helpKeysHtml(preset, binds) {
  const cur = cleanPreset(preset);
  const table = name => {
    const map = name === cur ? effectiveMap(name, binds) : presetMap(name);
    const rows = ACTIONS.filter(a => !/^slot[2-9]$/.test(a.id)).map(a => `<tr><td>${a.id === 'slot1' ? 'Hotbar slots 1-9' : a.name}</td><td>${a.id === 'slot1' ? '1 to 9' : keyName(map[a.id])}</td></tr>`).join('');
    return `<div class="panel"><h3>${name} keys${name === cur ? ' (yours now)' : ''}</h3><table>${rows}</table></div>`;
  };
  return PRESETS.map(table).join('');
}

// ---------- Classic Minecraft rules (a battle option the host picks) ----------
// No character powers, no mods, gadgets or upgrades, and a loadout with only Minecraft things.
export const cleanClassic = v => v === true;
// Everyone plays the plain Player (or their skin): no powers.
export const classicPowers = () => [];
export const CLASSIC_ARMOR = ['leather', 'iron', 'diamond', 'netherite'];

export const CLASSIC_SLOTS = [
  { id: 'armor', name: 'Armour', options: [
    { id: 'leather', name: 'Leather', desc: 'Leather armour: 7 armour points.' },
    { id: 'iron', name: 'Iron', desc: 'Iron armour: 15 armour points.' },
    { id: 'diamond', name: 'Diamond', desc: 'Diamond armour: 20 armour points.' },
    { id: 'netherite', name: 'Netherite', desc: 'Netherite armour: 20 points and a little knockback resistance.' },
  ] },
  { id: 'weapon', name: 'Weapon', options: [
    { id: 'iron_sword', name: 'Iron Sword', desc: '6 damage, fast.' },
    { id: 'diamond_sword', name: 'Diamond Sword', desc: '7 damage, fast.' },
    { id: 'sword', name: 'Netherite Sword', desc: '8 damage, fast.' },
    { id: 'axe', name: 'Netherite Axe', desc: '7 damage, a bit slower.' },
    { id: 'trident', name: 'Trident', desc: '9 damage up close, and you can throw it.' },
  ] },
  { id: 'ranged', name: 'Ranged', options: [
    { id: 'bow', name: 'Bow + 64 arrows', desc: 'Draw and shoot.' },
    { id: 'crossbow', name: 'Crossbow + 64 arrows', desc: 'Hold right-click to load, then shoot. Hits hard.' },
  ] },
  { id: 'toy', name: 'Extra', options: [
    { id: 'shield', name: 'Shield', desc: 'Hold right-click to block hits.' },
    { id: 'apples', name: 'Golden Apples x8', desc: 'Heal when hurt.' },
    { id: 'potions', name: 'Potions', desc: '3 Healing, 2 Swiftness and 1 Strength potion.' },
    { id: 'pearls', name: 'Ender Pearls x16', desc: 'Throw to teleport.' },
  ] },
];
export const defaultClassicChoice = () => ({ armor: 'netherite', weapon: 'sword', ranged: 'bow', toy: 'apples' });
// Anything not on the classic list becomes the default for its slot.
export function cleanClassicChoice(c) {
  const out = defaultClassicChoice();
  if (c && typeof c === 'object') for (const s of CLASSIC_SLOTS) if (s.options.some(o => o.id === c[s.id])) out[s.id] = c[s.id];
  return out;
}
// Is this loadout pick allowed under the classic rules?
export const classicOptionOk = (slot, id) => CLASSIC_SLOTS.some(s => s.id === slot && s.options.some(o => o.id === id));

// The gear. `ids` holds the item ids by name (main.js passes the `I` table plus TNT and PLATE).
// Returns { armor: [4 stacks], items: [[id, count]], fireImmune: false }, like hunterkit.kitFor.
export function classicKit(choice, ids) {
  const c = cleanClassicChoice(choice);
  const P = c.armor.toUpperCase();
  const armor = ['HELMET', 'CHESTPLATE', 'LEGGINGS', 'BOOTS'].map(p => ({ id: ids[`${P}_${p}`], count: 1, ...(c.armor === 'leather' ? {} : { ench: { protection: c.armor === 'netherite' ? 4 : 3 } }) }));
  const weapon = { iron_sword: ids.IRON_SWORD, diamond_sword: ids.DIAMOND_SWORD, sword: ids.NETHERITE_SWORD, axe: ids.NETHERITE_AXE, trident: ids.TRIDENT }[c.weapon];
  const items = [[weapon, 1], [c.ranged === 'crossbow' ? ids.CROSSBOW : ids.BOW, 1], [ids.ARROW, 64]];
  items.push([ids.NETHERITE_PICKAXE, 1], [ids.NETHERITE_SHOVEL, 1]);
  if (c.toy === 'shield') items.push([ids.BATTLE_SHIELD, 1]);
  else if (c.toy === 'potions') items.push([ids.POTION_HEALING, 3], [ids.POTION_SWIFTNESS, 2], [ids.POTION_STRENGTH, 1]);
  else if (c.toy === 'pearls') items.push([ids.ENDER_PEARL, 16]);
  else items.push([ids.GOLDEN_APPLE, 8]);
  items.push([ids.COOKED_BEEF, 16]);
  return { armor, items, fireImmune: false };
}
// Swing numbers for the classic weapons, from the balance.js tables (`bal` is that module's exports). Anything else is a fist.
export function classicWeaponStats(id, ids, bal) {
  if (id === ids.IRON_SWORD) return { dmg: bal.SWORD_DMG.iron, reach: 0, cd: bal.SWING_COOLDOWN.sword };
  if (id === ids.DIAMOND_SWORD) return { dmg: bal.SWORD_DMG.diamond, reach: 0, cd: bal.SWING_COOLDOWN.sword };
  if (id === ids.NETHERITE_SWORD) return { dmg: bal.SWORD_DMG.netherite, reach: 0, cd: bal.SWING_COOLDOWN.sword };
  if (id === ids.NETHERITE_AXE) return { dmg: bal.AXE_DMG.netherite, reach: 0, cd: bal.SWING_COOLDOWN.axe };
  if (id === ids.TRIDENT) return { dmg: bal.TRIDENT_MELEE, reach: 0, cd: 0.5 };
  return null;
}
