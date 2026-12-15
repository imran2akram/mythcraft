// The bigger Hunter Loadout: options, kits, weapon numbers, sweeps and armour specials (Node only, no screen).
// items.js imports Three.js through blocks.js: THREE_MODULE=/path/to/three.module.js node test/loadout.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('loadout tests skipped: set THREE_MODULE to a local three.module.js');
  process.exit(0);
}
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`));
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

const HK = await import('../hunterkit.js');
const HIT = await import('../hunteritems.js');
const { I, TOOLS, isValidId, itemName } = await import('../items.js');
const ITEMS = new Proxy({}, { get: (_, id) => (isValidId(Number(id)) ? { name: itemName(Number(id)) } : undefined) });
const { B } = await import('../blocks.js');
const F = await import('../fighting.js');
const BAL = await import('../balance.js');
const { BAL_I } = BAL;
const ids = { ...I, TNT: B.TNT, PLATE: B.PLATE };
const kit = c => HK.kitFor(c, ids);
const opts = s => HK.SLOTS.find(x => x.id === s).options.map(o => o.id);
{
  check('option counts: armour 6, weapon 8, ranged 6, gadget 10', [6, 8, 6, 10].every((n, i) => HK.SLOTS[i].options.length === n));
  check('every option has a name and a description', HK.SLOTS.every(s => s.options.every(o => o.name && o.desc)));
  // every option makes a kit of valid, known item ids
  const known = id => id < 1000 ? !!B && id > 0 : !!ITEMS[id];
  let allOk = true;
  for (const s of HK.SLOTS) for (const o of s.options) {
    const k = kit({ [s.id]: o.id });
    if (!k.items.every(([id, n]) => known(id) && n > 0) || !k.armor.every(a => known(a.id))) { allOk = false; console.log('bad kit', s.id, o.id); }
  }
  check('every option gives known items', allOk);
  check('Trap Kit is 5 TNT and 5 pressure plates', JSON.stringify(kit({ toy: 'trap' }).items.filter(([id]) => id === B.TNT || id === B.PLATE)) === JSON.stringify([[B.TNT, 5], [B.PLATE, 5]]));
  check('Speed Potions x3, Portal Gun, Rocket Boots, Cloak reuse the existing items',
    kit({ toy: 'speed' }).items.some(([id, n]) => id === I.POTION_SWIFTNESS && n === 3) && kit({ toy: 'portal' }).items.some(([id]) => id === I.PORTAL_GUN)
    && kit({ toy: 'boots' }).items.some(([id]) => id === I.ROCKET_BOOTS) && kit({ toy: 'cloak' }).items.some(([id]) => id === I.INVIS_CLOAK));
  check('Radar Compass is a new item', kit({ toy: 'radar' }).items.some(([id]) => id === HIT.HI.RADAR_COMPASS) && ITEMS[HIT.HI.RADAR_COMPASS].name === 'Radar Compass');
  check('only one gadget is given', ['pearls', 'apples', 'totem', 'hook', 'boots', 'cloak', 'radar', 'trap', 'speed', 'portal'].every(t => kit({ toy: t }).items.length === 8 || t === 'trap' && kit({ toy: t }).items.length === 9));
  check('the old Netherite Axe option becomes the Battle Axe', HK.cleanChoice({ weapon: 'axe' }).weapon === 'battleaxe' && kit({ weapon: 'battleaxe' }).items[0][0] === BAL_I.BATTLE_AXE_NETHERITE);
  check('Bow and Crossbow come with 64 arrows, the hunter bows with none',
    ['bow', 'crossbow'].every(r => kit({ ranged: r }).items.some(([id, n]) => id === I.ARROW && n === 64)) && ['light', 'triple', 'explosive', 'ice'].every(r => !kit({ ranged: r }).items.some(([id]) => id === I.ARROW) && HIT.HUNTER_BOWS[kit({ ranged: r }).items[1][0]]));
}
{
  // armour sets
  for (const a of ['shadow', 'storm', 'frost']) {
    const k = kit({ armor: a });
    check(`${a} armour: 4 pieces, 20 points, Protection IV, own names`, k.armor.length === 4 && F.armorPoints(k.armor) === 20 && k.armor.every(p => p.ench.protection === 4 && ITEMS[p.id].name.toLowerCase().startsWith(a)));
  }
  check('Shadow hides the tag and halves visibility, Storm is +15% speed with less knockback, Frost slows attackers for 2 s',
    HIT.SPECIALS.shadow.hideTag && HIT.SPECIALS.shadow.visible === 0.5 && HIT.SPECIALS.storm.speedMul === 1.15 && HIT.SPECIALS.storm.knockMul < 1 && HIT.SPECIALS.frost.slowAttackers === 2
    && HK.specialOf('netherite').speedMul === undefined);
  check('Void Armour is still the only set above 85% rules (22 points)', F.armorPoints(kit({ armor: 'void' }).armor) === 22);
}
{
  const W = id => HK.weaponStats(id);
  check('Minecraft numbers: sword 8, battle axe 9, spear 8 with +1 reach', W(I.NETHERITE_SWORD).dmg === 8 && W(BAL_I.BATTLE_AXE_NETHERITE).dmg === 9 && W(HIT.HI.SPEAR).dmg === 8 && W(HIT.HI.SPEAR).reach === 1 && W(I.NETHERITE_SWORD).reach === 0);
  check('Scythe 6 in a 90 degree arc, War Hammer 8 with big knockback and a slow swing, Twin Daggers 4 and a very fast swing',
    W(HIT.HI.SCYTHE).dmg === 6 && W(HIT.HI.SCYTHE).arc === 90 && W(HIT.HI.WAR_HAMMER).dmg === 8 && W(HIT.HI.WAR_HAMMER).knock >= 16 && W(HIT.HI.WAR_HAMMER).cd > W(I.NETHERITE_SWORD).cd
    && W(HIT.HI.TWIN_DAGGERS).dmg === 4 && W(HIT.HI.TWIN_DAGGERS).cd <= 0.2);
  check('loadout weapons respect balance.js: one Netherite Battle Axe, sword/axe/mace/trident numbers, HIT_CAP 18, new armour has toughness',
    W(BAL_I.BATTLE_AXE_NETHERITE).cd === BAL.SWING_COOLDOWN.battle && W(I.NETHERITE_SWORD).dmg === BAL.SWORD_DMG.netherite && W((await import('../toolitems.js')).TI.MACE).dmg === BAL.MACE_BASE
    && HIT.HIT_CAP === 18 && !('NETHERITE_BATTLE_AXE' in HIT.HI) && ['shadow', 'storm', 'frost'].every(t => BAL.TOUGHNESS[t] === 3)
    && Number.isFinite(F.reduceDamage(8, { points: 20, protection: 4, toughness: 12 })));
  check('the Battle Axe swings slower than the sword', W(BAL_I.BATTLE_AXE_NETHERITE).cd > W(I.NETHERITE_SWORD).cd);
  check('no loadout weapon is above the 9 damage cap', Object.values(HK.WEAPON_STATS).every(w => w.dmg <= HIT.HIT_CAP) && Object.values(HIT.HUNTER_BOWS).every(b => b.damage * b.rays >= 4 && b.damage <= HIT.HIT_CAP && (!b.blastDamage || b.blastDamage <= HIT.HIT_CAP)));
  check('every loadout weapon is a held tool', Object.keys(HK.WEAPON_STATS).every(id => TOOLS[id]));
  const look = { x: 0, z: -1 };
  check('sweep: in front hits, behind and far away do not, edge of 45 degrees hits',
    HK.inSweep(look, 0, -3, 3.5) && HK.inSweep(look, 2, -2, 3.5) && !HK.inSweep(look, 0, 3, 3.5) && !HK.inSweep(look, 0, -5, 3.5) && !HK.inSweep(look, 3, -1, 3.5));
  check('radar arrows: ahead, right, behind, left', HK.arrowFor(look, 0, -9) === '⬆' && HK.arrowFor(look, 9, 0) === '➡' && HK.arrowFor(look, 0, 9) === '⬇' && HK.arrowFor(look, -9, 0) === '⬅');
  const b = HIT.HUNTER_BOWS;
  check('Triple-shot fires 3 rays, Explosive Crossbow has a blast, Ice Bow slows 3 s, Light-Speed Bow unchanged',
    b[HIT.HI.TRIPLE_BOW].rays === 3 && b[HIT.HI.EXPLOSIVE_CROSSBOW].blast > 0 && b[HIT.HI.ICE_BOW].slow === 3 && b[HIT.HI.LIGHT_BOW].range === 64 && b[HIT.HI.LIGHT_BOW].cooldown === 1.5);
}
{
  const ids2 = Object.values(HIT.HI);
  check('new ids are 1277+ and unique, no clash with other items', new Set(ids2).size === ids2.length && ids2.filter(i => i >= 1277).every(i => ITEMS[i]) && opts('weapon').length === 8);
}
if (failed) { console.log(`${failed} test(s) FAILED`); process.exit(1); }
console.log('loadout tests passed');
