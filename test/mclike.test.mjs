// Minecraft-player comfort: key presets, rebinding, the first-start flag, Classic Minecraft rules (Node only).
// The kit checks need items.js (Three.js): THREE_MODULE=/path/to/three.module.js node test/mclike.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const KM = await import('../mclike.js');

for (const preset of KM.PRESETS) {
  const map = KM.presetMap(preset);
  check(`${preset}: every action has an allowed key`, KM.ACTIONS.every(a => KM.keyAllowed(map[a.id])));
  check(`${preset}: no two actions share a key`, Object.keys(KM.conflicts(map)).length === 0, JSON.stringify(KM.conflicts(map)));
  check(`${preset}: no action uses a fixed key (Esc, F2, P, arrows)`, KM.ACTIONS.every(a => !KM.FIXED_KEYS.includes(map[a.id])));
}
const mc = KM.presetMap('Minecraft'), my = KM.presetMap('Mythcraft');
check('Mythcraft keys are the old ones (I, E Q R Z N, F, C, H, V, G, X)', my.inventory === 'KeyI' && ['KeyE', 'KeyQ', 'KeyR', 'KeyZ', 'KeyN'].every((k, i) => my[`power${i + 1}`] === k)
  && my.book === 'KeyF' && my.controlsBox === 'KeyC' && my.help === 'KeyH' && my.view === 'KeyV' && my.wave === 'KeyG' && my.dance === 'KeyX');
check('Minecraft: E inventory, Q drop, F off-hand, F5 camera, 1-9, T and /, F6, F1, F3, Space, Shift, Ctrl',
  mc.inventory === 'KeyE' && mc.drop === 'KeyQ' && mc.offhand === 'KeyF' && mc.view === 'F5' && mc.slot9 === 'Digit9' && mc.chat === 'KeyT' && mc.command === 'Slash'
  && mc.players === 'F6' && mc.hideHud === 'F1' && mc.debug === 'F3' && mc.jump === 'Space' && mc.sneak === 'ShiftLeft' && mc.sprint === 'ControlLeft');
check('Minecraft: powers on R G Z C, controls box on H', ['KeyR', 'KeyG', 'KeyZ', 'KeyC'].every((k, i) => mc[`power${i + 1}`] === k) && mc.controlsBox === 'KeyH');
check('presets: Minecraft locks the mouse at 100%, Mythcraft has Free Mouse at 60%',
  KM.presetSettings('Minecraft').freeMouse === false && KM.presetSettings('Minecraft').sensitivity === 100 && KM.presetSettings('Mythcraft').freeMouse === true && KM.presetSettings('Mythcraft').sensitivity === 60);
check('an unknown preset is Mythcraft', KM.cleanPreset('Bedrock') === 'Mythcraft' && KM.cleanPreset(undefined) === 'Mythcraft');

// canonical codes: the Minecraft keys reach the same game code as the Mythcraft ones
check('canon: Minecraft E becomes the inventory code (I)', KM.canon(mc, 'KeyE') === 'KeyI');
check('canon: Minecraft R is power 1 (E) and Z is power 3 (R, which also starts a round)', KM.canon(mc, 'KeyR') === 'KeyE' && KM.canon(mc, 'KeyZ') === 'KeyR');
check('canon: the old I key does nothing in the Minecraft keys', KM.canon(mc, 'KeyI') === '');
check('canon: Q drops in Minecraft and is power 2 in Mythcraft', KM.canon(mc, 'KeyQ') === 'Drop' && KM.canon(my, 'KeyQ') === 'KeyQ');
check('canon: Right Shift and the arrows pass through', KM.canon(mc, 'ShiftRight') === 'ShiftRight' && KM.canon(my, 'ArrowUp') === 'ArrowUp' && KM.canon(mc, 'Escape') === 'Escape');
check('canon: Mythcraft changes nothing for the old keys', ['KeyW', 'Space', 'KeyI', 'KeyE', 'KeyF', 'KeyC', 'Digit4', 'Tab', 'F3'].every(k => KM.canon(my, k) === k));

// rebinding
{
  let r = KM.rebind({}, 'Minecraft', 'jump', 'KeyV');
  check('rebind: jump to J', r.ok && r.binds.jump === 'KeyV' && KM.effectiveMap('Minecraft', r.binds).jump === 'KeyV' && r.clash.includes('book'));
  check('rebind: the conflict is detected (jump and Recipe Book share J)', JSON.stringify(KM.conflicts(KM.effectiveMap('Minecraft', r.binds))) === JSON.stringify({ KeyV: ['jump', 'book'] }));
  r = KM.rebind(r.binds, 'Minecraft', 'book', 'KeyK');
  r = KM.rebind(r.binds, 'Minecraft', 'friends', 'KeyP');
  check('rebind: fixed keys (P, Esc, arrows) are refused', !r.ok && !KM.keyAllowed('Escape') && !KM.keyAllowed('ArrowLeft') && !KM.keyAllowed('F2'));
  r = KM.rebind({ jump: 'KeyJ' }, 'Minecraft', 'jump', 'Space');
  check('rebind: back to the preset key drops the change', Object.keys(r.binds).length === 0);
  check('rebind: reset to preset', Object.keys(KM.resetBinds()).length === 0 && KM.effectiveMap('Minecraft', KM.resetBinds()).jump === 'Space');
  const own = KM.effectiveMap('Mythcraft', { forward: 'KeyI' });
  check('rebind: the new key is the old action, the old key does nothing', KM.canon(own, 'KeyI') === 'KeyW' && KM.canon(own, 'KeyW') === '');
  check('cleanBinds drops unknown actions and bad keys', JSON.stringify(KM.cleanBinds({ jump: 'KeyJ', nope: 'KeyA', sneak: 'Escape', chat: 5, x: null })) === '{"jump":"KeyJ"}' && JSON.stringify(KM.cleanBinds('x')) === '{}');
}
check('key names are short', KM.keyName('KeyE') === 'E' && KM.keyName('Digit3') === '3' && KM.keyName('ShiftLeft') === 'Shift' && KM.keyName('Slash') === '/' && KM.keyName('F5') === 'F5');
{
  const html = KM.controlsHtml(mc, 'Minecraft');
  check('controls box lists the Minecraft keys', html.includes('<b>E</b> inventory') && html.includes('<b>Q</b> drop') && html.includes('<b>F</b> swap with off-hand') && html.includes('<b>R</b> <b>G</b> <b>Z</b> <b>C</b>') && html.includes('(H hides)') && html.includes('<b>Wheel</b>'));
  check('controls box lists every action key for both presets', KM.PRESETS.every(pr => { const m = KM.presetMap(pr), h = KM.controlsHtml(m, pr); return ['inventory', 'drop', 'offhand', 'book', 'view', 'power1', 'power5', 'shop', 'overmon', 'companionBook', 'companionOrders', 'animalBook', 'friends', 'upgrades', 'loadout', 'players', 'hideHud', 'debug', 'help', 'wave', 'dance', 'sensDown', 'chat', 'overmonOrder', 'carrySelect', 'carryChoose', 'carryTurn', 'k9cycle', 'k10Calendar', 'k10Clock'].every(id => h.includes(`<b>${KM.keyName(m[id])}`) || h.includes(`${KM.keyName(m[id])}</b>`)); }));
  check('controls box follows a rebind and shows Who Can You Trust? keys', KM.controlsHtml(KM.effectiveMap('Minecraft', { jump: 'KeyJ' }), 'Minecraft').includes('<b>J</b> jump') && KM.controlsHtml(mc, 'Minecraft', ['Q| kill']).includes('<b>Q</b> kill'));
  const help = KM.helpKeysHtml('Minecraft', {});
  check('How to Play shows both maps', help.includes('Mythcraft keys') && help.includes('Minecraft keys (yours now)'));
}

// first-start flag: a hidden setting, off until answered (settings.js has no DOM use at import time)
{
  const src = readFileSync(new URL('../settings.js', import.meta.url), 'utf8');
  check('settings: mcAsked is off to begin with, preset is Mythcraft, keyBinds are empty', /id: 'mcAsked'[^}]*def: false/.test(src) && /id: 'controlPreset'[^}]*def: 'Mythcraft'/.test(src) && /id: 'keyBinds'[^}]*def: \{\}/.test(src));
  const store = {};
  globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  const S = await import('../settings.js');
  const s = S.loadSettings();
  check('settings: loads with the new keys', s.mcAsked === false && s.controlPreset === 'Mythcraft' && typeof s.keyBinds === 'object');
  S.saveSettings({ ...s, mcAsked: true, controlPreset: 'Minecraft', keyBinds: { jump: 'KeyJ' } });
  const t = S.loadSettings();
  check('settings: the answer, preset and rebinds are remembered', t.mcAsked === true && t.controlPreset === 'Minecraft' && t.keyBinds.jump === 'KeyJ');
}

// Classic Minecraft rules
check('classic flag: only true counts', KM.cleanClassic(true) === true && [false, 1, 'true', null, undefined, {}].every(v => KM.cleanClassic(v) === false));
check('classic: no powers', KM.classicPowers().length === 0);
{
  const mp = readFileSync(new URL('../mp.js', import.meta.url), 'utf8');
  check('world opts: cl is validated in mp.js (cleanOpts)', /cl: cleanClassic\(o\.cl\)/.test(mp) && /import \{ cleanClassic \} from '\.\/mclike\.js'/.test(mp));
}
check('classic loadout: armour leather to netherite, Minecraft weapons only',
  JSON.stringify(KM.CLASSIC_SLOTS[0].options.map(o => o.id)) === '["leather","iron","diamond","netherite"]' && KM.classicOptionOk('weapon', 'trident') && !KM.classicOptionOk('weapon', 'scythe')
  && !KM.classicOptionOk('weapon', 'battleaxe') && !KM.classicOptionOk('armor', 'void') && !KM.classicOptionOk('ranged', 'light') && !KM.classicOptionOk('toy', 'portal') && !KM.classicOptionOk('toy', 'hook'));
check('classic loadout: Mythcraft picks become the default', JSON.stringify(KM.cleanClassicChoice({ armor: 'void', weapon: 'hammer', ranged: 'ice', toy: 'trap' })) === JSON.stringify(KM.defaultClassicChoice()));
check('classic loadout: valid picks stay', KM.cleanClassicChoice({ armor: 'leather', weapon: 'axe', ranged: 'crossbow', toy: 'potions' }).toy === 'potions');

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('mclike kit tests skipped: set THREE_MODULE to a local three.module.js');
} else {
  register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`));
  const { I, isValidId } = await import('../items.js');
  const BAL = await import('../balance.js');
  const MP = KM.CLASSIC_SLOTS;
  const MC_ONLY = new Set(['LEATHER', 'IRON', 'DIAMOND', 'NETHERITE', 'IRON_SWORD', 'DIAMOND_SWORD', 'NETHERITE_SWORD', 'NETHERITE_AXE', 'TRIDENT', 'BOW', 'CROSSBOW', 'ARROW', 'NETHERITE_PICKAXE', 'NETHERITE_SHOVEL', 'BATTLE_SHIELD', 'POTION_HEALING', 'POTION_SWIFTNESS', 'POTION_STRENGTH', 'ENDER_PEARL', 'GOLDEN_APPLE', 'COOKED_BEEF']);
  const nameOf = id => Object.keys(I).find(k => I[k] === id);
  let allValid = true, allMc = true;
  for (const s of MP) for (const o of s.options) {
    const k = KM.classicKit({ [s.id]: o.id }, I);
    const ids = [...k.armor.map(a => a.id), ...k.items.map(([id]) => id)];
    if (!ids.every(id => isValidId(id) && id > 0)) { allValid = false; console.log('bad kit', s.id, o.id); }
    if (!ids.every(id => { const n = nameOf(id); return MC_ONLY.has(n) || /^(LEATHER|IRON|DIAMOND|NETHERITE)_(HELMET|CHESTPLATE|LEGGINGS|BOOTS)$/.test(n); })) { allMc = false; console.log('not Minecraft', s.id, o.id, ids.map(nameOf)); }
  }
  check('classic kits: every option gives valid items', allValid);
  check('classic kits: only Minecraft items (no hunter, gadget or void gear)', allMc);
  const k = KM.classicKit({ armor: 'leather', toy: 'shield' }, I);
  check('classic kit: leather armour, a shield and no enchantments on leather', k.armor.length === 4 && k.armor.every(a => !a.ench) && k.items.some(([id]) => id === I.BATTLE_SHIELD));
  check('classic kit: potions are 3 healing, 2 swiftness, 1 strength', JSON.stringify(KM.classicKit({ toy: 'potions' }, I).items.filter(([id]) => id === I.POTION_HEALING || id === I.POTION_SWIFTNESS || id === I.POTION_STRENGTH)) === JSON.stringify([[I.POTION_HEALING, 3], [I.POTION_SWIFTNESS, 2], [I.POTION_STRENGTH, 1]]));
  check('classic weapon numbers come from balance.js', KM.classicWeaponStats(I.IRON_SWORD, I, BAL).dmg === BAL.SWORD_DMG.iron && KM.classicWeaponStats(I.NETHERITE_AXE, I, BAL).dmg === BAL.AXE_DMG.netherite
    && KM.classicWeaponStats(I.TRIDENT, I, BAL).dmg === BAL.TRIDENT_MELEE && KM.classicWeaponStats(I.BOW, I, BAL) === null);
}

// Actions added by merged features: each is bound in both presets, none clashes, none uses a fixed key
{
  const NEW = ['overmonOrder', 'carrySelect', 'carryChoose', 'carryTurn', 'k9cycle', 'k10Calendar', 'k10Clock'];
  check('feature actions exist and are bound in both presets', NEW.every(id => KM.actionById(id) && KM.keyAllowed(my[id]) && KM.keyAllowed(mc[id])));
  check('feature keys map to their action in both presets', NEW.every(id => KM.canon(my, my[id]) === KM.actionById(id).canon && KM.canon(mc, mc[id]) === KM.actionById(id).canon));
  check('Minecraft Wave keeps the comma, Turn moved off it', mc.wave === 'Comma' && mc.carryTurn !== 'Comma' && my.carryTurn === 'Comma');
  check('P is not used for the Overmon order', my.overmonOrder !== 'KeyP' && mc.overmonOrder !== 'KeyP');
}

{
  // k9 and k10 moved off the Period / Quote keys the Overmon order and carry Choose already use
  const K = ['k9cycle', 'k10Calendar', 'k10Clock'];
  check('k9 / k10 actions are bound in both presets to allowed, non-fixed keys', K.every(id => KM.actionById(id) && [my[id], mc[id]].every(c => KM.keyAllowed(c) && !KM.FIXED_KEYS.includes(c))));
  check('k9 / k10 actions share no key with any other action in either preset', [my, mc].every(m => K.every(id => KM.ACTIONS.filter(a => m[a.id] === m[id]).length === 1)));
  check('Period stays the Overmon order, Quote stays carry Choose', my.overmonOrder === 'Period' && mc.overmonOrder === 'Period' && my.carryChoose === 'Quote' && mc.carryChoose === 'Quote');
  check('k9 / k10 actions have their own game codes (no clash with a real key)', K.every(id => !/^(Key|Digit|Period|Quote|Comma|Semicolon)/.test(KM.actionById(id).canon)) && new Set(KM.ACTIONS.map(a => a.canon)).size === KM.ACTIONS.length);
  check('every action has a different key in each preset', [my, mc].every(m => new Set(KM.ACTION_IDS.map(id => m[id])).size === KM.ACTION_IDS.length));
  check('the new keys are named for the controls box', KM.keyName('Equal') === '=' && KM.keyName('Backquote') === '`' && KM.keyName('Digit0') === '0');
}
{
  // Tab is always the Inventory; the player list, loadout and squad call have their own keys
  check('Tab is a fixed key: no action may use it', KM.FIXED_KEYS.includes('Tab') && KM.ACTIONS.every(a => my[a.id] !== 'Tab' && mc[a.id] !== 'Tab') && !KM.keyAllowed('Tab'));
  check('Tab does nothing in the key map (the game opens the Inventory itself)', KM.canon(my, 'Tab') === 'Tab' && KM.canon(mc, 'Tab') === 'Tab');
  check('player list F6, loadout F7, squad call L in both presets', [my, mc].every(m => m.players === 'F6' && m.loadout === 'F7' && m.overmonCall === 'KeyL'));
  check('F6 is the player list, L calls the squad (game codes)', KM.canon(my, 'F6') === 'PlayerList' && KM.canon(my, 'KeyL') === 'OvCall' && KM.canon(mc, 'F7') === 'KeyL');
}

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
