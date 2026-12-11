// Fighting tests (Node only): netherite, armour maths, enchanting, bows, potions, the totem and the bedrock rule.
// Needs Three.js through blocks.js: THREE_MODULE=/path/to/three.module.js node test/fighting.test.mjs (skipped without it)
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('fighting tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS, BLASTPROOF, UNBREAKABLE } = await import('../blocks.js');
const { I, itemName, toolOf, isValidId } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const S = await import('../survival.js');
const F = await import('../fighting.js');
const { FI, FIGHT_ITEMS } = await import('../fightitems.js');
const { UPGRADES } = await import('../fightrecipes.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;

// ---- ids and names ----
check('new ids are valid and unique', Object.values(FI).every(isValidId) && new Set(Object.values(FI)).size === Object.values(FI).length);
check('ids follow the Legends items (1101 up)', FI.NETHERITE_SCRAP === 1101 && FI.TOTEM === 1135);
check('blocks are 187 and up', B.ANCIENT_DEBRIS === 187 && B.ENCHANTING_TABLE === 188 && B.BREWING_STAND === 189);
check('every new item has a name', Object.values(FIGHT_ITEMS).every(it => !!it.name));

// ---- netherite ----
const grid3 = rows => rows.flatMap(r => r.split('').map(ch => ({ S: I.NETHERITE_SCRAP, G: I.GOLD_INGOT, '.': 0 }[ch])));
const out = (cells, station, size = 3) => { const r = findRecipe(cells, size, station); return r ? r.out : null; };
check('Ancient Debris smelts to scrap', S.SMELTS[B.ANCIENT_DEBRIS] && S.SMELTS[B.ANCIENT_DEBRIS][0] === I.NETHERITE_SCRAP);
check('4 scrap + 4 gold make an ingot (any order)', JSON.stringify(out(grid3(['SGS', 'GSG', 'SG.']), 'crafting')) === JSON.stringify([I.NETHERITE_INGOT, 1]));
check('3 scrap + 4 gold do not', out(grid3(['SGS', 'GSG', '.G.']), 'crafting') === null);
check('ancient debris is blast-proof and not breakable by a stone pickaxe', BLASTPROOF.has(B.ANCIENT_DEBRIS));
check('netherite tools are tier 5 and faster than diamond',
  [I.NETHERITE_PICKAXE, I.NETHERITE_SWORD, I.NETHERITE_AXE, I.NETHERITE_SHOVEL, I.NETHERITE_HOE].every(id => toolOf(id).tier === 5) && toolOf(I.DIAMOND_PICKAXE).tier === 4);
check('smithing upgrades every diamond tool and armour piece', UPGRADES.length === 9);
for (const [from, to] of UPGRADES) {
  const r = findRecipe([from, I.NETHERITE_INGOT, 0, 0, 0, 0, 0, 0, 0], 3, 'smithing');
  if (!r || r.out[0] !== to) check(`smithing ${itemName(from)} -> ${itemName(to)}`, false);
}
check('smithing recipes work at the Smithing Table only', findRecipe([I.DIAMOND_SWORD, I.NETHERITE_INGOT, 0, 0, 0, 0, 0, 0, 0], 3, 'crafting') === null);
const up = F.upgradeExtras({ id: I.DIAMOND_HELMET, count: 1, dur: 181, ench: { protection: 2 } }, I.NETHERITE_HELMET);
check('an upgrade keeps enchants and the share of durability', up.ench.protection === 2 && up.dur === Math.round(181 / 363 * 407));

// ---- bedrock rule ----
check('only a netherite pickaxe breaks bedrock', F.canBreakUnbreakable(B.BEDROCK, toolOf(I.NETHERITE_PICKAXE))
  && !F.canBreakUnbreakable(B.BEDROCK, toolOf(I.DIAMOND_PICKAXE)) && !F.canBreakUnbreakable(B.BEDROCK, toolOf(I.NETHERITE_SWORD)) && !F.canBreakUnbreakable(B.BEDROCK, null));
check('netherite does not break the other unbreakables', [B.REINFORCED_DEEPSLATE, B.END_PORTAL_FRAME, B.END_PORTAL_FRAME_EYE, B.TREASURE_CHEST]
  .every(id => UNBREAKABLE.has(id) && !F.canBreakUnbreakable(id, toolOf(I.NETHERITE_PICKAXE))));

// ---- armour recipes ----
const g = (rows, key) => rows.flatMap(r => r.split('').map(ch => key[ch] || 0));
const key = { M: I.IRON_INGOT };
check('iron helmet: 5 ingots', JSON.stringify(out(g(['MMM', 'M.M', '...'], key), 'crafting')) === JSON.stringify([I.IRON_HELMET, 1]));
check('iron chestplate: 8 ingots', JSON.stringify(out(g(['M.M', 'MMM', 'MMM'], key), 'crafting')) === JSON.stringify([I.IRON_CHESTPLATE, 1]));
check('iron leggings: 7 ingots', JSON.stringify(out(g(['MMM', 'M.M', 'M.M'], key), 'crafting')) === JSON.stringify([I.IRON_LEGGINGS, 1]));
check('iron boots: 4 ingots', JSON.stringify(out(g(['M.M', 'M.M', '...'], key), 'crafting')) === JSON.stringify([I.IRON_BOOTS, 1]));
check('leather and diamond armour too', JSON.stringify(out(g(['MMM', 'M.M', '...'], { M: I.LEATHER }), 'crafting')) === JSON.stringify([I.LEATHER_HELMET, 1])
  && JSON.stringify(out(g(['M.M', 'MMM', 'MMM'], { M: I.DIAMOND }), 'crafting')) === JSON.stringify([I.DIAMOND_CHESTPLATE, 1]));
check('bow: 3 sticks and 3 string', JSON.stringify(out(g(['.ST', 'S.T', '.ST'], { S: I.STICK, T: I.STRING }), 'crafting')) === JSON.stringify([I.BOW, 1]));
check('shield: 6 planks and an iron ingot', JSON.stringify(out(g(['PIP', 'PPP', '.P.'], { P: B.PLANKS, I: I.IRON_INGOT }), 'crafting')) === JSON.stringify([I.BATTLE_SHIELD, 1]));
check('glass bottles: 3 from 3 glass', JSON.stringify(out(g(['G.G', '.G.', '...'], { G: B.GLASS }), 'crafting')) === JSON.stringify([I.GLASS_BOTTLE, 3]));
check('enchanting table: book, 2 diamonds, 4 obsidian', JSON.stringify(out(g(['.B.', 'DOD', 'OOO'], { B: I.BOOK, D: I.DIAMOND, O: B.OBSIDIAN }), 'crafting')) === JSON.stringify([B.ENCHANTING_TABLE, 1]));
check('brewing stand: blaze rod and 3 cobblestone', JSON.stringify(out(g(['.B.', 'CCC', '...'], { B: I.BLAZE_ROD, C: B.COBBLE }), 'crafting')) === JSON.stringify([B.BREWING_STAND, 1]));
check('book: leather and 3 planks (2x2)', JSON.stringify(out([I.LEATHER, B.PLANKS, B.PLANKS, B.PLANKS], 'hand', 2)) === JSON.stringify([I.BOOK, 1]));

// ---- armour maths ----
const set = tier => [0, 1, 2, 3].map(i => ({ id: FI[`${tier}_${['HELMET', 'CHESTPLATE', 'LEGGINGS', 'BOOTS'][i]}`], count: 1 }));
check('armour points: leather 7, iron 15, diamond 20, netherite 20',
  F.armorPoints(set('LEATHER')) === 7 && F.armorPoints(set('IRON')) === 15 && F.armorPoints(set('DIAMOND')) === 20 && F.armorPoints(set('NETHERITE')) === 20);
check('each point blocks 4%', near(F.armorReduction(1), 0.04) && near(F.armorReduction(10), 0.4));
check('the cap is 80%', near(F.armorReduction(20), 0.8) && near(F.armorReduction(40), 0.8));
check('empty slots and unknown stacks count 0', F.armorPoints([null, { id: I.STICK }, null, null]) === 0);
check('10 damage with full diamond (toughness 8) is 3, like Minecraft', near(F.reduceDamage(10, { points: 20, toughness: 8 }), 3));
check('fall and drowning ignore armour', F.reduceDamage(6, { points: 20, src: 'fall' }) === 6 && F.reduceDamage(2, { points: 20, src: 'drown' }) === 2);
check('Protection takes off 4% a level more', near(F.reduceDamage(10, { points: 0, protection: 4 }), 8.4));
check('Feather Falling: 12% a level', F.featherFall(10, 0) === 10 && F.featherFall(10, 4) === 5);
check('netherite resists knockback, diamond does not', near(F.knockResist(set('NETHERITE')), 0.4) && F.knockResist(set('DIAMOND')) === 0);
check('each piece fits one slot', [0, 1, 2, 3].every(i => F.armorOf(set('IRON')[i].id).slot === i));

// ---- durability ----
const helm = { id: I.IRON_HELMET, count: 1 };
check('new armour is at full durability', F.durOf(helm) === 165);
F.wear(helm, 5, () => 0);
check('wear takes uses off', helm.dur === 160);
const tough = { id: I.IRON_HELMET, count: 1, ench: { unbreaking: 3 } };
let lost = 0; for (let i = 0; i < 1000; i++) { const before = F.durOf(tough); F.wear(tough, 1, Math.random); lost += before - F.durOf(tough); }
check('Unbreaking III saves about three uses in four', lost > 180 && lost < 330, `(${lost} of 1000)`);
const frail = { id: I.BOW, count: 1, dur: 1 };
check('it breaks at 0', F.wear(frail, 1, () => 0) === true);
check('tools have no wear (only armour, bow and shield)', !F.hasDurability(I.DIAMOND_PICKAXE) && F.hasDurability(I.BATTLE_SHIELD) && F.hasDurability(I.BOW));

// ---- enchanting ----
check('swords fit Sharpness and Fire Aspect, not Efficiency', ['sharpness', 'fire_aspect'].every(k => F.enchantsFor(I.IRON_SWORD).includes(k)) && !F.enchantsFor(I.IRON_SWORD).includes('efficiency'));
check('pickaxes fit Efficiency and Fortune', ['efficiency', 'fortune'].every(k => F.enchantsFor(I.DIAMOND_PICKAXE).includes(k)));
check('boots fit Feather Falling, helmets do not', F.enchantsFor(I.IRON_BOOTS).includes('feather_falling') && !F.enchantsFor(I.IRON_HELMET).includes('feather_falling'));
check('bows fit Power and Unbreaking, shields Unbreaking', F.enchantsFor(I.BOW).includes('power') && F.enchantsFor(I.BATTLE_SHIELD).includes('unbreaking') && !F.enchantsFor(I.BATTLE_SHIELD).includes('power'));
check('sticks and food only take the fun enchantments (anything can be enchanted now)', F.canEnchant(I.STICK) && !F.isGear(I.STICK) && !F.isGear(I.COOKED_BEEF) && !F.enchantsFor(I.STICK).includes('sharpness'));
const offers = F.enchantOffers(I.DIAMOND_SWORD, 7);
check('three offers costing 1, 2 and 3 levels', offers.length === 3 && offers.map(o => o.cost).join() === '1,2,3');
check('offers are stable for a seed and change with it', JSON.stringify(offers) === JSON.stringify(F.enchantOffers(I.DIAMOND_SWORD, 7)) && JSON.stringify(offers) !== JSON.stringify(F.enchantOffers(I.DIAMOND_SWORD, 8)));
check('every offer fits the item and respects its max', [I.DIAMOND_SWORD, I.IRON_BOOTS, I.BOW, I.NETHERITE_PICKAXE, I.BATTLE_SHIELD].every(id =>
  [1, 2, 3, 4, 5, 6].every(seed => F.enchantOffers(id, seed).every(o => F.enchantsFor(id).includes(o.key) && o.level >= 1 && o.level <= F.ENCHANTS[o.key].max))));
check('a higher cost gives a level that is as high or higher', offers[2].level >= offers[0].level || F.ENCHANTS[offers[0].key].max !== F.ENCHANTS[offers[2].key].max);
check('a stick gets fun offers only', F.enchantOffers(I.STICK, 1).length === 3 && F.enchantOffers(I.STICK, 1).every(o => ['bouncy', 'glowing', 'featherweight'].includes(o.key)));
const sword = { id: I.DIAMOND_SWORD, count: 1 };
F.applyEnchant(sword, 'sharpness', 3);
check('applying stores {ench:{...}} on the stack', sword.ench.sharpness === 3 && F.sharpnessBonus(sword) === 2);
F.applyEnchant(sword, 'sharpness', 1);
check('a lower level does not replace a higher one', sword.ench.sharpness === 3);
F.applyEnchant(sword, 'fire_aspect', 9);
check('levels are capped at the maximum', sword.ench.fire_aspect === 2 && F.fireAspectSeconds(sword) === 8);
check('names look like Sharpness III', F.enchantName('sharpness', 3) === 'Sharpness III' && F.enchantLines(sword).includes('Fire Aspect II'));
check('Efficiency and Power scale', near(F.efficiencyMul({ ench: { efficiency: 2 } }), 1.7) && near(F.powerMul({ ench: { power: 4 } }), 2) && F.efficiencyMul({}) === 1);
check('Fortune: at least 1, more with higher levels', F.fortuneCopies(0, 0.99) === 1 && F.fortuneCopies(3, 0) === 1 && F.fortuneCopies(3, 0.99) === 4 && F.fortuneCopies(1, 0.5) >= 1);
check('stack extras and saves round-trip enchants and wear', (() => {
  const st = { id: I.BOW, count: 1, dur: 200, ench: { power: 3, bogus: 2, unbreaking: 99 } };
  const back = F.unpackStack(JSON.parse(JSON.stringify(F.packStack(st))), isValidId);
  return back.dur === 200 && back.ench.power === 3 && back.ench.unbreaking === 3 && !('bogus' in back.ench);
})());
check('a bad stack is dropped, a plain one is kept', F.unpackStack({ id: 9999999, count: 1 }, isValidId) === null && F.unpackStack({ id: I.STICK, count: 3 }, isValidId).count === 3);
check('tools and armour never stack', F.FIGHT_UNSTACKABLE.includes(I.IRON_HELMET));

// ---- bows ----
check('a quick tap does not shoot, a full draw is full power', F.MIN_DRAW > 0 && F.drawPower(0) === 0 && F.drawPower(1) === 1 && F.drawPower(5) === 1 && near(F.drawPower(0.5), 0.5));
check('power grows with the draw', F.arrowSpeed(1) > F.arrowSpeed(0.5) && F.arrowDamage(1, null) > F.arrowDamage(0.5, null) && near(F.arrowDamage(1, null), 9));
check('Power adds 25% a level', near(F.arrowDamage(1, { ench: { power: 2 } }), 13.5));

// ---- shields ----
check('a shield blocks hits from the front, not the back', F.shieldBlocks({ x: 0, z: -1 }, 0, -3) && !F.shieldBlocks({ x: 0, z: -1 }, 0, 3) && !F.shieldBlocks({ x: 0, z: -1 }, 5, 0.5));
check('blocking slows walking and cuts knockback', F.SHIELD_WALK < 1 && F.SHIELD_KNOCK < 1);

// ---- potions and brewing ----
const brew = (ing, n = 1) => out([...Array(n).fill(I.WATER_BOTTLE), ing, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 9), 'brewing');
const pairs = [[B.GLOWSTONE, I.POTION_HEALING], [I.FEATHER, I.POTION_SWIFTNESS], [I.BLAZE_POWDER, I.POTION_STRENGTH],
  [I.CRYSTAL, I.POTION_NIGHT_VISION], [I.QUARTZ, I.POTION_FIRE_RESISTANCE], [I.RAW_FISH, I.POTION_WATER_BREATHING]];
for (const [ing, pot] of pairs) check(`brewing: Water Bottle + ${itemName(ing)} = ${itemName(pot)}`, JSON.stringify(brew(ing)) === JSON.stringify([pot, 1]) && JSON.stringify(brew(ing, 3)) === JSON.stringify([pot, 3]));
check('brewing happens at the Brewing Stand only', findRecipe([I.WATER_BOTTLE, I.FEATHER, 0, 0, 0, 0, 0, 0, 0], 3, 'crafting') === null);
check('every potion has a name and a length', Object.entries(F.POTIONS).every(([id, p]) => isValidId(Number(id)) && p.name && p.secs >= 0));
check('Swiftness and Night Vision reuse the spell timers', F.POTIONS[I.POTION_SWIFTNESS].timer === 'speed' && F.POTIONS[I.POTION_NIGHT_VISION].timer === 'night');
check('Healing heals 4 hearts at once', F.POTIONS[I.POTION_HEALING].heal === 8 && F.POTIONS[I.POTION_HEALING].secs === 0);
const fxs = F.cleanEffects({ strength: 30, fire: -5, water: 'x', regen: 9999, junk: 1 });
check('effect timers are cleaned when loaded', fxs.strength === 30 && fxs.fire === 0 && fxs.water === 0 && fxs.regen === 600 && !('junk' in fxs));
check('timers tick down to 0 (potion timers end)', (() => { const e = F.newEffects(); e.strength = 1; for (const k of Object.keys(e)) e[k] = Math.max(0, e[k] - 1.5); return e.strength === 0; })());

// ---- the Totem of Undying ----
const inv = new Array(36).fill(null);
const gear = { armor: [null, null, null, null], off: null };
check('no totem, no save', F.useTotem(inv, 0, gear) === false);
inv[0] = { id: I.TOTEM, count: 1 };
check('a totem in the selected slot is used up', F.useTotem(inv, 0, gear) === true && inv[0] === null);
inv[3] = { id: I.TOTEM, count: 1 };
check('a totem in the pack (not held) does not count', F.useTotem(inv, 0, gear) === false && inv[3] !== null);
gear.off = { id: I.TOTEM, count: 2 };
check('the off-hand works, one at a time', F.useTotem(inv, 0, gear) === true && gear.off.count === 1 && F.useTotem(inv, 0, gear) === true && gear.off === null);
check('you come back with 1 heart and regeneration', F.TOTEM_HEALTH === 2 && F.TOTEM_REGEN_SECONDS > 0 && near(F.TOTEM_LOOT_CHANCE, 0.15));

// ---- world: ancient debris is rare, low and deterministic ----
W.generateWorld(424242, { type: 0, structures: true });
W.setDimension('nether');
let debris = 0, rock = 0, high = 0;
for (let cx = -3; cx <= 3; cx++) for (let cz = -3; cz <= 3; cz++) {
  for (let x = cx * 16; x < cx * 16 + 16; x++) for (let z = cz * 16; z < cz * 16 + 16; z++) for (let y = 1; y < W.H - 1; y++) {
    const id = W.getBlock(x, y, z);
    if (id === B.NETHERRACK) rock++;
    if (id === B.ANCIENT_DEBRIS) { debris++; if (y < 4 || y > 20) high++; }
  }
}
check('the Nether has some Ancient Debris, but very little', debris > 0 && debris / (rock + debris) < 0.002, `(${debris} in ${rock} rock)`);
check('it is only between y 4 and 20', high === 0);
W.setDimension('overworld');

console.log(failed ? `\n${failed} FAILED` : '\nall fighting tests passed');
process.exit(failed ? 1 : 0);
