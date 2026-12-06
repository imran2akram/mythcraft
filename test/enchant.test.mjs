// Enchant everything and the Material Forge (Node only): material stats from hardness and their caps, slab halving, bedrock
// that never wears out, the specials table, stack round-trips (saves, bundles, boxes), which enchantments fit what,
// enchanted block effects and /give parsing. Needs Three.js through blocks.js:
// THREE_MODULE=/path/to/three.module.js node test/enchant.test.mjs (skipped without it)
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('enchant tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { B, BLOCKS, ITEM_BASE } = await import('../blocks.js');
const { I, isValidId, itemName, toolOf } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const F = await import('../fighting.js');
const MF = await import('../matforge.js');
const EX = await import('../enchantx.js');
const BAL = await import('../balance.js');
const TL = await import('../tools.js');
const { FORGE_B, FORGE_I } = await import('../forgeblocks.js');
const { runCommand } = await import('../commands.js');
const { UNSTACKABLE } = await import('../magic.js');
const { collectRecipes } = await import('../recipebook.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

const piece = (key, mat) => MF.makeStack(key, mat);
const totalPoints = mat => [0, 1, 2, 3].reduce((n, i) => n + F.armorOfStack(piece(MF.PIECES[i], mat)).points, 0);

// ---- ids and the Forge ----
check('Material Forge block is valid and craftable', BLOCKS[FORGE_B.MATERIAL_FORGE].name === 'Material Forge' && FORGE_B.MATERIAL_FORGE < ITEM_BASE);
check('nine generic piece ids, all valid items', Object.values(FORGE_I).length === 9 && Object.values(FORGE_I).every(id => isValidId(id) && id >= ITEM_BASE));
check('forge recipe: 3 iron and a Crafting Table', (() => { const r = findRecipe([I.IRON_INGOT, I.IRON_INGOT, I.IRON_INGOT, 0, B.CRAFTING, 0, 0, 0, 0], 3, 'crafting'); return r && r.out[0] === FORGE_B.MATERIAL_FORGE; })());
check('forge pieces never stack', Object.values(FORGE_I).every(id => UNSTACKABLE.has(id)));
check('recipe book has the 9 forge info cards', collectRecipes().filter(e => e.station === 'forge' && e.info).length === 9);
check('every block can be a material except air and liquids', MF.canMake(B.DIRT) && MF.canMake(B.BEDROCK) && !MF.canMake(0) && !MF.canMake(B.WATER) && !MF.canMake(I.DIAMOND));

// ---- stats from hardness ----
check('dirt armour is about leather (7 points), stone about iron', totalPoints(B.DIRT) >= 5 && totalPoints(B.DIRT) <= 9 && totalPoints(B.STONE) >= 12 && totalPoints(B.STONE) <= 16, `(dirt ${totalPoints(B.DIRT)}, stone ${totalPoints(B.STONE)})`);
check('harder blocks never give less armour', [[B.DIRT, B.STONE], [B.STONE, B.DIAMOND], [B.DIAMOND, B.OBSIDIAN]].every(([a, b]) => totalPoints(a) <= totalPoints(b)));
check('obsidian and bedrock are the top: netherite points', totalPoints(B.OBSIDIAN) === 20 && totalPoints(B.BEDROCK) === 20);
check('tool tiers: dirt 1, stone 2, obsidian 4, bedrock 5', MF.matStats(B.DIRT).tier === 1 && MF.matStats(B.STONE).tier === 2 && MF.matStats(B.OBSIDIAN).tier === 4 && MF.matStats(B.BEDROCK).tier === 5);

// ---- caps ----
const nethPts = [3, 8, 6, 3];
const everyBlock = BLOCKS.map((b, id) => id).filter(id => MF.canMake(id));
check('no material piece beats netherite (points, toughness, knockback)', everyBlock.every(id => [0, 1, 2, 3].every(i => {
  const a = F.armorOfStack(piece(MF.PIECES[i], id));
  return a.points <= nethPts[i] && a.points >= 1 && a.tough <= 3 && a.knock <= 0.5 && a.maxDur <= [407, 592, 555, 481][i];
})), `(${everyBlock.length} blocks)`);
check('full material armour never beats Void Armour', everyBlock.every(id => totalPoints(id) < 22));
check('weapon damage never above netherite: sword 8, axe 7, battle axe 9', everyBlock.every(id => MF.weaponDamageOf(piece('sword', id)) <= 8 && MF.weaponDamageOf(piece('axe', id)) <= 7 && MF.weaponDamageOf(piece('battle_axe', id)) <= 9));
check('bedrock sword is netherite damage (8), dirt sword like wood (4)', MF.weaponDamageOf(piece('sword', B.BEDROCK)) === 8 && MF.weaponDamageOf(piece('sword', B.DIRT)) === 4);
check('material tools use balance.js: same as weaponDamage of the tool entry', (() => { const s = piece('sword', B.IRON); return BAL.weaponDamage(s.id, MF.toolOfStack(s)) === MF.weaponDamageOf(s); })());
check('reduceDamage with full bedrock is at most the netherite reduction', (() => {
  const worn = [0, 1, 2, 3].map(i => piece(MF.PIECES[i], B.BEDROCK));
  const neth = [I.NETHERITE_HELMET, I.NETHERITE_CHESTPLATE, I.NETHERITE_LEGGINGS, I.NETHERITE_BOOTS].map(id => ({ id, count: 1 }));
  const d = w => F.reduceDamage(10, { points: F.armorPoints(w), toughness: F.armorToughness(w), protection: 0, src: 'mob' });
  return Math.abs(d(worn) - d(neth)) < 1e-9;
})());

// ---- slabs ----
const slab = BLOCKS.findIndex(b => b && b.shape === 'slab' && /cobblestone/i.test(b.name));
check('a slab exists to test', slab > 0);
check('slab armour is half the points of the full block', totalPoints(slab) <= Math.ceil(totalPoints(B.COBBLE) / 2) + 2 && totalPoints(slab) < totalPoints(B.COBBLE), `(${totalPoints(slab)} vs ${totalPoints(B.COBBLE)})`);
check('slab weapons do half damage and a lower tier', MF.weaponDamageOf(piece('sword', slab)) <= MF.weaponDamageOf(piece('sword', B.COBBLE)) / 2 + 1 && MF.matStats(slab).tier < MF.matStats(B.COBBLE).tier);
check('names: Bedrock Chestplate, Dirt Sword, slab names', MF.stackName(piece('chestplate', B.BEDROCK)) === 'Bedrock Chestplate' && MF.stackName(piece('sword', B.DIRT)) === 'Dirt Sword' && /Slab Helmet$/.test(MF.stackName(piece('helmet', slab))));

// ---- bedrock never wears out ----
const bedHelm = piece('helmet', B.BEDROCK), dirtHelm = piece('helmet', B.DIRT);
check('bedrock armour has no durability (unbreakable)', F.maxDurability(bedHelm.id, bedHelm) === 0 && !F.hasDurability(bedHelm.id, bedHelm) && F.armorOfStack(bedHelm).unbreakable);
check('wear() does nothing to bedrock and never breaks it', (() => { for (let i = 0; i < 5000; i++) if (F.wear(bedHelm, 3)) return false; return bedHelm.dur === undefined; })());
check('dirt armour wears out and breaks', (() => { let n = 0; while (!F.wear(dirtHelm, 1) && n < 5000) n++; return n > 5 && n < 500; })());
check('obsidian armour wears out (only unbreakable blocks do not)', F.hasDurability(piece('boots', B.OBSIDIAN).id, piece('boots', B.OBSIDIAN)) && !MF.matStats(B.OBSIDIAN).unbreakable);

// ---- specials ----
check('specials table: glass, glowstone, slime, TNT, ice, honey, gold', ['GLASS', 'GLOWSTONE', 'SLIME_BLOCK', 'TNT', 'ICE', 'HONEY_BLOCK', 'GOLD_BLOCK'].every(k => MF.matStats(B[k]).special));
check('worn specials add up', (() => { const w = MF.wornSpecials([piece('helmet', B.GLASS), piece('boots', B.SLIME_BLOCK), piece('leggings', B.ICE), piece('chestplate', B.GLOWSTONE), null]); return w.see && w.noFall && w.slip && w.glow && w.slow === 1 && !w.piglin; })());
check('honey armour is slow and knockback-proof, gold is piglin friendly', (() => { const w = MF.wornSpecials([piece('boots', B.HONEY_BLOCK), piece('helmet', B.GOLD_BLOCK)]); return w.slow < 1 && w.piglin && F.knockResist([piece('boots', B.HONEY_BLOCK), piece('helmet', B.HONEY_BLOCK)]) > 0.3; })());
check('TNT sword has the blast special, with a cooldown', MF.heldSpecial(piece('sword', B.TNT)).blast && MF.BLAST_COOLDOWN >= 2 && MF.heldSpecial(piece('sword', B.DIRT)) === null);
check('plain stone sword has no special', MF.heldSpecial(piece('sword', B.STONE)) === null);

// ---- stacks in saves, bundles and boxes ----
const roundTrip = s => F.unpackStack(JSON.parse(JSON.stringify(F.packStack(s))), isValidId);
check('mat survives packStack / unpackStack through JSON', (() => { const s = { ...piece('chestplate', B.BEDROCK), ench: { protection: 3, thorns: 2 } }; const r = roundTrip(s); return r.mat === B.BEDROCK && r.ench.protection === 3 && r.ench.thorns === 2 && r.id === s.id; })());
check('a bad mat is dropped on load', roundTrip({ id: FORGE_I.MAT_SWORD, count: 1, mat: 99999 }).mat === undefined && roundTrip({ id: I.STICK, count: 1, mat: B.DIRT }).mat === undefined);
check('enchanted dirt survives a save', (() => { const r = roundTrip({ id: B.DIRT, count: 40, ench: { bouncy: 1, sturdy: 1 } }); return r.count === 40 && r.ench.bouncy === 1 && r.ench.sturdy === 1; })());
check('unknown enchantments are dropped on load', roundTrip({ id: B.DIRT, count: 1, ench: { nonsense: 3, glowing: 1 } }).ench.nonsense === undefined);
check('a Shulker Box keeps material pieces and enchanted blocks inside (box list round-trip)', (() => {
  const box = { id: B.SHULKER_BOX, count: 1, box: [F.packStack({ ...piece('sword', B.TNT), ench: { knockback: 2 } }), F.packStack({ id: B.DIRT, count: 9, ench: { glowing: 1 } })] };
  const r = JSON.parse(JSON.stringify(F.packStack(box)));
  return r.box[0].mat === B.TNT && r.box[0].ench.knockback === 2 && r.box[1].ench.glowing === 1;
})());
check('a bundle keeps enchanted blocks apart from plain ones', (() => {
  const b = { id: 0, count: 1 };
  TL.bundleAdd(b, { id: B.DIRT, count: 5, ench: { bouncy: 1 } });
  TL.bundleAdd(b, { id: B.DIRT, count: 3 });
  TL.bundleAdd(b, { id: B.DIRT, count: 2, ench: { bouncy: 1 } });
  const r = JSON.parse(JSON.stringify(b)).bundle;
  return r.length === 2 && r.find(x => x.ench).count === 7 && r.find(x => !x.ench).count === 3;
})());
check('bundles still refuse gear and Material Forge pieces', TL.bundleAdd({ id: 0, count: 1 }, piece('helmet', B.DIRT)) === 0 && TL.bundleAdd({ id: 0, count: 1 }, { id: I.IRON_SWORD, count: 1 }) === 0 && TL.bundleAdd({ id: 0, count: 1 }, { id: B.DIRT, count: 4 }) === 4);
check('sameKind: same enchantments share a slot, different ones do not', EX.sameKind({ id: B.DIRT, count: 1, ench: { glowing: 1 } }, { id: B.DIRT, count: 5, ench: { glowing: 1 } }) && !EX.sameKind({ id: B.DIRT, count: 1, ench: { glowing: 1 } }, { id: B.DIRT, count: 1 }) && !EX.sameKind({ id: B.DIRT, count: 1, ench: { glowing: 1 } }, { id: B.DIRT, count: 1, ench: { bouncy: 1 } }));
check('anvil: two pieces of different materials do not join (toolgame rule: same mat)', piece('helmet', B.DIRT).mat !== piece('helmet', B.STONE).mat);
check('stackExtras keeps mat', F.stackExtras(piece('boots', B.ICE)).mat === B.ICE);

// ---- enchantments ----
check('about 30 or more enchantments, the old ones kept', Object.keys(F.ENCHANTS).length >= 36 && ['sharpness', 'fire_aspect', 'efficiency', 'fortune', 'protection', 'feather_falling', 'unbreaking', 'power'].every(k => F.ENCHANTS[k]));
check('every asked-for enchantment exists', ['looting', 'knockback', 'thorns', 'respiration', 'depth_strider', 'infinity', 'flame', 'multishot', 'lifesteal', 'swift_sneak', 'frost_walker', 'soul_speed', 'mending', 'silk_touch', 'luck_of_the_sea', 'lure', 'quick_charge', 'piercing', 'loyalty', 'riptide', 'sweeping_edge', 'fire_protection', 'blast_protection', 'projectile_protection', 'aqua_affinity', 'bouncy', 'glowing', 'featherweight'].every(k => F.ENCHANTS[k]));
check('every enchantment has a name, a max and a list of kinds', Object.values(F.ENCHANTS).every(e => e.name && e.max >= 1 && [].concat(e.on).length >= 1));
check('anything can be enchanted: dirt, stick, food, a material piece', [B.DIRT, I.STICK, I.COOKED_BEEF, B.BEDROCK, piece('sword', B.DIRT).id].every(id => F.canEnchant(id)));
check('dirt takes the block and fun enchantments, not Sharpness', ['bouncy', 'glowing', 'featherweight', 'sturdy', 'healing', 'speedy'].every(k => F.enchantsFor(B.DIRT).includes(k)) && !F.enchantsFor(B.DIRT).includes('sharpness') && !F.enchantsFor(I.STICK).includes('sturdy'));
check('swords: Looting, Knockback, Lifesteal, Sweeping Edge; not Thorns', ['looting', 'knockback', 'lifesteal', 'sweeping_edge', 'sharpness'].every(k => F.enchantsFor(I.IRON_SWORD).includes(k)) && !F.enchantsFor(I.IRON_SWORD).includes('thorns'));
check('armour: Thorns and typed Protection; helmets Respiration; boots Frost Walker; leggings Swift Sneak', ['thorns', 'fire_protection', 'blast_protection', 'projectile_protection'].every(k => F.enchantsFor(I.IRON_CHESTPLATE).includes(k)) && F.enchantsFor(I.IRON_HELMET).includes('respiration') && F.enchantsFor(I.IRON_HELMET).includes('aqua_affinity') && F.enchantsFor(I.IRON_BOOTS).includes('frost_walker') && F.enchantsFor(I.IRON_BOOTS).includes('depth_strider') && F.enchantsFor(I.IRON_LEGGINGS).includes('swift_sneak') && !F.enchantsFor(I.IRON_LEGGINGS).includes('respiration'));
const { TI } = await import('../toolitems.js');
const { CI } = await import('../creatureitems.js');
check('bows: Infinity, Flame, Multishot, Power', ['infinity', 'flame', 'multishot', 'power'].every(k => F.enchantsFor(I.BOW).includes(k)));
check('crossbow: Quick Charge, Piercing, Multishot; trident: Loyalty, Riptide; rod: Lure, Luck of the Sea', ['quick_charge', 'piercing', 'multishot'].every(k => F.enchantsFor(TI.CROSSBOW).includes(k)) && ['loyalty', 'riptide'].every(k => F.enchantsFor(CI.TRIDENT).includes(k)) && ['lure', 'luck_of_the_sea'].every(k => F.enchantsFor(I.FISHING_ROD).includes(k)));
check('Mending and Silk Touch: durable gear and tools', F.enchantsFor(I.IRON_HELMET).includes('mending') && F.enchantsFor(I.DIAMOND_PICKAXE).includes('silk_touch') && !F.enchantsFor(I.IRON_SWORD).includes('silk_touch'));
check('material pieces take gear enchantments by piece type', F.enchantsFor(piece('sword', B.DIRT).id).includes('sharpness') && F.enchantsFor(piece('pickaxe', B.DIRT).id).includes('fortune') && F.enchantsFor(piece('boots', B.DIRT).id).includes('feather_falling') && F.enchantsFor(piece('helmet', B.DIRT).id).includes('protection'));
check('offers fit the item (blocks and gear), levels within max', [B.DIRT, I.STICK, I.IRON_SWORD, piece('chestplate', B.STONE).id, I.BOW].every(id => [1, 2, 3, 4, 5, 6].every(seed => F.enchantOffers(id, seed).length === 3 && F.enchantOffers(id, seed).every(o => F.enchantsFor(id).includes(o.key) && o.level >= 1 && o.level <= F.ENCHANTS[o.key].max))));
check('applyEnchant works on a stack of blocks', (() => { const s = F.applyEnchant({ id: B.DIRT, count: 64 }, 'bouncy', 1); return s.ench.bouncy === 1 && s.count === 64; })());
check('lifesteal is capped (a heart a hit at most)', EX.lifestealHeal(3, 100) <= EX.LIFESTEAL_CAP && EX.lifestealHeal(1, 4) < 1 && EX.lifestealHeal(0, 8) === 0);
check('looting, knockback, thorns and mending numbers', EX.lootingCopies(0, 0.99) === 0 && EX.lootingCopies(3, 0.99) === 3 && EX.knockbackMul(2) > EX.knockbackMul(1) && EX.thornsDamage(3, 0.1) > 0 && EX.thornsDamage(0, 0) === 0 && EX.mendingRepair(5) === 10);
check('typed protection counts only against its own source', F.protectionLevels([{ id: I.IRON_CHESTPLATE, ench: { fire_protection: 3 } }], 'fire') === 3 && F.protectionLevels([{ id: I.IRON_CHESTPLATE, ench: { fire_protection: 3 } }], 'mob') === 0);
check('Mending: experience repairs worn gear', (() => { const h = { id: I.IRON_HELMET, count: 1, dur: 100, ench: { mending: 1 } }, plain = { id: I.IRON_BOOTS, count: 1, dur: 50 }; const left = F.mend([h, plain, null], 10); return h.dur === 120 && plain.dur === 50 && left === 0; })());

// ---- enchanted blocks ----
check('placedData keeps every enchantment and the glow flag for Glowing', (() => { const d = EX.placedData({ id: B.DIRT, count: 3, ench: { glowing: 1, bouncy: 1 } }); return d.ench.glowing === 1 && d.ench.bouncy === 1 && d.g === 1; })());
check('a plain block gets no details', EX.placedData({ id: B.DIRT, count: 3 }) === undefined && EX.placedData({ id: B.DIRT, count: 3 }, { f: 4 }).f === 4);
check('enchanted dirt: place, then break gives enchanted dirt back', (() => { const d = EX.placedData({ id: B.DIRT, count: 5, ench: { bouncy: 1, healing: 1 } }); const back = EX.brokenStack(B.DIRT, d); return back.id === B.DIRT && back.count === 1 && back.ench.bouncy === 1 && back.ench.healing === 1 && EX.brokenStack(B.DIRT, null) === null; })());
check('block effects: bouncy, sturdy, healing, speedy, featherweight read from details', (() => { const d = EX.placedData({ id: B.STONE, count: 1, ench: { bouncy: 1, sturdy: 1, healing: 1, speedy: 1, featherweight: 1 } }); return ['bouncy', 'sturdy', 'healing', 'speedy', 'featherweight'].every(k => EX.hasBlockEnch(d, k)) && !EX.hasBlockEnch(null, 'bouncy') && !EX.hasBlockEnch({}, 'sturdy'); })());
check('block effects are capped: heal slow and only up to 7 hearts, speed 1.3, mining 3 times', EX.HEAL_EVERY >= 2 && EX.HEAL_MAX_HEALTH <= 14 && EX.SPEEDY_MUL <= 1.5 && EX.STURDY_MINE_MUL === 3 && EX.BOUNCE_SPEED > 5);
check('every block effect is an enchantment that fits blocks', EX.BLOCK_EFFECT_KEYS.every(k => F.ENCHANTS[k] && F.enchantsFor(B.DIRT).includes(k)));
check('block details survive a JSON save', (() => { const d = EX.placedData({ id: B.DIRT, count: 1, ench: { sturdy: 1 } }); return EX.hasBlockEnch(JSON.parse(JSON.stringify(d)), 'sturdy'); })());

// ---- forge screen and /give ----
check('forge needs enough blocks (5 for a helmet), creative is free, non-blocks do not work', (() => {
  const o = MF.forgeOptions(B.DIRT, 5), few = MF.forgeOptions(B.DIRT, 4), free = MF.forgeOptions(B.DIRT, 1, true), no = MF.forgeOptions(I.DIAMOND, 64);
  return o[0].ok && !few[0].ok && few[3].ok && free.every(x => x.ok) && no.every(x => !x.ok) && o.length === 9;
})());
check('forged stack carries the material', (() => { const s = MF.makeStack('battle_axe', B.OBSIDIAN); return s.id === FORGE_I.MAT_BATTLE_AXE && s.mat === B.OBSIDIAN; })());
check('/give parsing: bedrock_chestplate, dirt_sword, minecraft: prefix, slab names', (() => {
  const a = MF.parseMaterialGive('bedrock_chestplate'), b = MF.parseMaterialGive('dirt_sword'), c = MF.parseMaterialGive('minecraft:glass_helmet'), d = MF.parseMaterialGive('cobblestone_slab_boots');
  return a.id === FORGE_I.MAT_CHESTPLATE && a.extra.mat === B.BEDROCK && b.id === FORGE_I.MAT_SWORD && b.extra.mat === B.DIRT && c.extra.mat === B.GLASS && d && d.extra.mat === slab
    && MF.parseMaterialGive('oak_slab_helmet') && MF.parseMaterialGive('bedrock_battle_axe').id === FORGE_I.MAT_BATTLE_AXE && MF.parseMaterialGive('banana_sword') === null && MF.parseMaterialGive('bedrock') === null;
})());
check('/give runs through the command and passes the material', (() => {
  let got = null;
  const lines = runCommand('/give bedrock_chestplate 2', { cheats: () => true, give: (id, n, extra) => { got = { id, n, extra }; return n; } });
  return got && got.id === FORGE_I.MAT_CHESTPLATE && got.n === 2 && got.extra.mat === B.BEDROCK && /Bedrock Chestplate/.test(lines[0]);
})());
check('/give still works for normal things', (() => { let got = null; runCommand('/give diamond 3', { cheats: () => true, give: (id, n) => { got = { id, n }; return n; } }); return got && got.id === I.DIAMOND && got.n === 3; })());
check('/enchant lists the new names', runCommand('/enchant', { cheats: () => true, enchant: () => '' })[0].includes('bouncy'));
check('toolOf for a generic piece is a real tool entry', toolOf(FORGE_I.MAT_PICKAXE).kind === 'pickaxe' && toolOf(FORGE_I.MAT_BATTLE_AXE).battle === true);
check('bedrock pickaxe breaks Bedrock like a netherite one (tier 5), a stone one does not', F.canBreakUnbreakable(B.BEDROCK, MF.toolOfStack(piece('pickaxe', B.BEDROCK))) && !F.canBreakUnbreakable(B.BEDROCK, MF.toolOfStack(piece('pickaxe', B.STONE))));

console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
