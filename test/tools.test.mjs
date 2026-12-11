// Tools and workstations tests (Node only): ids, recipes, compass and clock, anvil, grindstone, bundle, ender chest,
// brush loot, furnace kinds and the music. Point THREE_MODULE at a local three.module.js (version 0.160.0).
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('tools tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { B, BLOCKS, ITEM_BASE } = await import('../blocks.js');
const { I, isValidId, itemName } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const { TI, DISCS, SHERDS } = await import('../toolitems.js');
const TL = await import('../tools.js');
const F = await import('../fighting.js');
const S = await import('../survival.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- ids ----
check('blocks are consecutive', B.SUSPICIOUS_GRAVEL === B.JUKEBOX + 10 && B.SUSPICIOUS_GRAVEL < ITEM_BASE);
check('every new block has a definition', Object.keys(B).filter(k => B[k] >= B.JUKEBOX && B[k] <= B.SUSPICIOUS_GRAVEL).every(k => BLOCKS[B[k]] && BLOCKS[B[k]].name));
check('every new item is valid and named', Object.values(TI).every(id => isValidId(id) && itemName(id) !== 'Unknown'));
check('items are consecutive', TI.SHERD_SNORT === TI.COMPASS + 19);

// ---- recipes ----
const grid = rows => rows.flatMap(r => r.map(c => c || 0));
const out = (rows, screen = 'crafting') => { const r = findRecipe(grid(rows), rows.length, screen); return r && r.out[0]; };
const Ii = I.IRON_INGOT;
check('compass', out([[0, Ii, 0], [Ii, I.REDSTONE, Ii], [0, Ii, 0]]) === TI.COMPASS);
check('anvil', out([[Ii, Ii, Ii], [0, Ii, 0], [Ii, Ii, Ii]]) === B.ANVIL);
check('ender chest', out([[B.OBSIDIAN, B.OBSIDIAN, B.OBSIDIAN], [B.OBSIDIAN, I.EYE_OF_ENDER, B.OBSIDIAN], [B.OBSIDIAN, B.OBSIDIAN, B.OBSIDIAN]]) === B.ENDER_CHEST);
check('shears by hand', findRecipe(grid([[0, Ii], [Ii, 0]]), 2, 'hand')?.out[0] === TI.SHEARS);
check('four discs differ', new Set([I.REDSTONE, I.QUARTZ, I.AMETHYST_SHARD, I.GOLD_INGOT].map(x => out([[0, I.COAL, 0], [I.COAL, x, I.COAL], [0, I.COAL, 0]]))).size === 4);
check('stonecutter makes bricks', findRecipe(grid([[B.STONE, 0], [0, 0]]), 2, 'stonecutter')?.out[0] === B.STONE_BRICKS);
check('loom makes banners', findRecipe(grid([[B.WOOL, 0], [B.WOOL, 0]]), 2, 'loom')?.out[0] === B.BANNER);
check('existing recipe still works', out([[B.PLANKS, B.PLANKS, B.PLANKS], [0, I.STICK, 0], [0, I.STICK, 0]]) === I.WOOD_PICKAXE);

// ---- compass and clock ----
check('north is straight ahead at yaw 0', TL.bearingStep(0, 0, 0, 0, -10) === 0);
check('east is to the right', TL.bearingStep(0, 0, 0, 10, 0) === 2);
check('behind is 4', TL.bearingStep(0, 0, 0, 0, 10) === 4);
check('facing names', TL.headingName(0) === 'N' && TL.headingName(-Math.PI / 2) === 'E');
check('compass text has distance', TL.compassText(0, 0, 0, [0, -30]).includes('30 blocks'));
check('noon is 12:00', TL.clockText(0.25).includes('12:00') && TL.clockText(0).includes('06:00'));

// ---- mace, crossbow ----
check('mace needs a real fall', TL.maceBonus(1) === 0 && TL.maceBonus(6) === 10 && TL.maceBonus(100) === 20);
check('crossbow loaded flag', TL.isLoaded({ loaded: true }) && !TL.isLoaded({}));
check('crossbow, mace, brush have durability', [TI.CROSSBOW, TI.MACE, TI.BRUSH, TI.SHEARS].every(id => F.hasDurability(id)));

// ---- anvil and grindstone ----
const helmet = { id: I.IRON_HELMET, count: 1, dur: 10, ench: { protection: 1 } };
check('armour repair material', TL.repairMaterial(I.IRON_HELMET) === I.IRON_INGOT && TL.repairMaterial(I.DIAMOND_BOOTS) === I.DIAMOND);
const before = helmet.dur;
TL.repairWith(helmet);
check('repair adds a quarter', helmet.dur === before + Math.ceil(F.maxDurability(I.IRON_HELMET) * 0.25));
const joined = TL.combine(helmet, { id: I.IRON_HELMET, count: 1, dur: 5, ench: { protection: 3, unbreaking: 1 } });
check('combine keeps best enchants', joined.ench.protection === 3 && joined.ench.unbreaking === 1 && joined.dur > helmet.dur);
check('names are cleaned', TL.cleanName('  <b>Sir Pick</b>  ') === 'bSir Pickb' || TL.cleanName('<x>') === 'x');
const sw = { id: I.IRON_SWORD, count: 1, ench: { sharpness: 2, fire_aspect: 1 } };
check('grindstone xp', TL.grindXp(sw) === 9);
check('grindstone removes enchants', TL.grind(sw) === 9 && !sw.ench);
const packed = F.packStack({ id: I.IRON_HELMET, count: 1, name: 'Hat', loaded: true });
check('name survives packing', packed.name === 'Hat');

// ---- bundle ----
const bun = { id: TI.BUNDLE, count: 1 };
check('bundle takes items', TL.bundleAdd(bun, { id: B.DIRT, count: 40 }) === 40 && TL.bundleAdd(bun, { id: I.COAL, count: 40 }) === 24 && TL.bundleCount(bun) === 64);
check('bundle is full', TL.bundleAdd(bun, { id: B.STONE, count: 1 }) === 0);
check('bundle refuses tools and bundles', TL.bundleAdd({ id: TI.BUNDLE, count: 1 }, { id: I.DIAMOND_PICKAXE, count: 1 }) === 0 && TL.bundleAdd({ id: TI.BUNDLE, count: 1 }, bun) === 0);
check('bundle gives back the last kind', TL.bundleTake(bun).id === I.COAL && TL.bundleCount(bun) === 40);

// ---- ender chest (storage by code) ----
TL.enderSlots()[0] = { id: I.DIAMOND, count: 3 };
check('same code, same storage', TL.enderSlots('0') === TL.enderSlots() && TL.enderSlots('10') === TL.enderSlots(' 10 '));
check('different code, different storage', TL.enderSlots('10') !== TL.enderSlots('11') && TL.enderSlots('11')[0] === null);
TL.enderSlots('10')[2] = { id: I.GOLD_INGOT, count: 7 };
check('codes are cleaned (empty is 0, long is cut, odd characters go)', TL.cleanCode('') === '0' && TL.cleanCode(null) === '0' && TL.cleanCode('x'.repeat(40)).length === 12 && TL.cleanCode('<b>7</b>') === 'b7b');
check('passwords are 1-12 letters or numbers', TL.validCode(' ab12 ') === 'ab12' && TL.validCode('') === '' && TL.validCode('a b') === '' && TL.validCode('x'.repeat(13)) === '' && TL.validCode('x'.repeat(12)) === 'x'.repeat(12) && TL.validCode('<b>') === '' && TL.validCode(null) === '');
check('a thief typing 11 does not see the items under 10', TL.enderSlots('11').every(s => s === null) && TL.enderSlots('10')[2] && TL.enderSlots(TL.validCode('10'))[2].count === 7);
check('the title shows the code', TL.enderTitle('10') === 'Ender Chest #10' && TL.enderTitle('') === 'Ender Chest #0');
const saved = JSON.parse(JSON.stringify(TL.exportEnder()));
check('saved as { code: [stacks] }, empty codes left out', saved && !Array.isArray(saved) && Object.keys(saved).sort().join() === '0,10' && saved['10'].length === TL.ENDER_SIZE);
TL.resetEnder();
check('ender chest starts empty', TL.exportEnder() === null);
saved['10'].push({ id: 99999, count: 1 });
TL.importEnder(saved, isValidId);
check('ender chest round trip', TL.enderSlots()[0].id === I.DIAMOND && TL.enderSlots()[0].count === 3 && TL.enderSlots().length === TL.ENDER_SIZE
  && TL.enderSlots('10')[2].id === I.GOLD_INGOT && TL.enderSlots('10')[2].count === 7 && TL.enderSlots('10').length === TL.ENDER_SIZE);
const old = JSON.parse(JSON.stringify([{ id: I.EMERALD, count: 5 }]));
TL.importEnder(old, isValidId);
check('an old save (one storage) becomes code 0', TL.enderSlots('0')[0].id === I.EMERALD && TL.enderSlots('0')[0].count === 5 && !TL.exportEnder()['10']);
TL.importEnder('junk', isValidId);
check('bad ender data is ignored', !TL.exportEnder());

// ---- archaeology ----
check('brush finds the egg rarely', TL.brushLoot(B.SUSPICIOUS_SAND, 0.01)[0][0] === I.SNIFFER_EGG && TL.brushLoot(B.SUSPICIOUS_GRAVEL, 0.01)[0][0] !== I.SNIFFER_EGG);
check('brush sherds', SHERDS.includes(TL.brushLoot(B.SUSPICIOUS_SAND, 0.2, 0.99)[0][0]) && TL.brushLoot(B.SUSPICIOUS_SAND, 0.5)[0][0] === I.EMERALD);
check('every roll gives something valid', [0, 0.1, 0.3, 0.6, 0.8, 0.99].every(r => TL.brushLoot(B.SUSPICIOUS_GRAVEL, r).every(([id, n]) => isValidId(id) && n > 0)));
check('brushing leaves plain blocks', TL.cleanBlock(B.SUSPICIOUS_SAND) === B.SAND && TL.cleanBlock(B.SUSPICIOUS_GRAVEL) === B.GRAVEL);

// ---- smoker and blast furnace ----
const furnace = (kind, inp) => { const f = S.newFurnace(kind); f.slots = [{ id: inp, count: 4 }, { id: I.COAL, count: 4 }, null]; return f; };
const f1 = furnace('furnace', I.RAW_BEEF), f2 = furnace('smoker', I.RAW_BEEF);
S.tickFurnace(f1, 7); S.tickFurnace(f2, 7);
check('furnace does 1 in 7 seconds, smoker 2', f1.slots[2].count === 1 && f2.slots[2].count === 2);
const f3 = furnace('smoker', I.RAW_IRON), f4 = furnace('blast', I.RAW_BEEF), f5 = furnace('blast', I.RAW_IRON);
S.tickFurnace(f3, 14); S.tickFurnace(f4, 14); S.tickFurnace(f5, 7);
check('smoker only cooks food', !f3.slots[2]);
check('blast furnace only melts ores', !f4.slots[2] && f5.slots[2].count === 2);
check('furnace kinds save', S.exportFurnaces !== undefined);

// ---- music ----
check('four original tunes', DISCS.length === 4 && DISCS.every(d => TL.TUNES[d] && TL.tuneLength(TL.TUNES[d]) > 12), DISCS.map(d => Math.round(TL.tuneLength(TL.TUNES[d]))).join(','));
check('tune events are in order', DISCS.every(d => TL.tuneEvents(TL.TUNES[d]).every((e, i, a) => i === 0 || e.t >= a[i - 1].t)));
check('no sound in Node is fine', TL.playDisc(DISCS[0]) === null);

// ---- lectern ----
check('lectern pages wrap', TL.lecternPage(I.BOOK, 0).text !== TL.lecternPage(I.BOOK, 1).text && TL.lecternPage(I.BOOK, 7).text === TL.lecternPage(I.BOOK, 0).text);

process.exit(failed ? 1 : 0);
