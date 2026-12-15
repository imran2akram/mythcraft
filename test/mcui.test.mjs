// Minecraft-style screens and world settings (Node only): Recipe Book panel filtering and auto-fill, Book enchanting,
// the Anvil (combine, repair, rename, cost, "Too expensive!", incompatible enchantments), world types, Game Rules and saves.
// THREE_MODULE=/path/to/three.module.js node test/mcui.test.mjs (skipped without it)
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';

const three = process.env.THREE_MODULE;
if (!three) { console.log('mcui tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { B } = await import('../blocks.js');
const { I, isValidId, itemName } = await import('../items.js');
const U = await import('../mcui.js');
const WR = await import('../worldrules.js');
const F = await import('../fighting.js');
const W = await import('../world.js');
const { findRecipe } = await import('../recipes.js');
const { UNSTACKABLE } = await import('../magic.js');
const { runCommand } = await import('../commands.js');
const { collectRecipes } = await import('../recipebook.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const slotsOf = (...stacks) => { const a = new Array(36).fill(null); stacks.forEach((s, i) => { a[i] = s; }); return a; };
const has = (list, id) => list.some(e => e.out[0] === id);

// ---- Recipe Book panel: per station and category ----
const hand = U.stationRecipes('hand'), table = U.stationRecipes('crafting'), smith = U.stationRecipes('smithing');
check('hand grid recipes are 2x2 only (planks yes, pickaxe no)', has(hand, B.PLANKS) && !has(hand, I.IRON_PICKAXE) && hand.every(e => (e.rows ? e.rows.length <= 2 && e.rows[0].length <= 2 : e.needs.reduce((n, x) => n + x.n, 0) <= 4)), `(${hand.length})`);
check('crafting table has the hand recipes and the 3x3 ones', has(table, B.PLANKS) && has(table, I.IRON_PICKAXE) && table.length > hand.length, `(${table.length})`);
check('smithing station shows only smithing recipes', smith.length > 0 && smith.every(e => e.station === 'smithing'), `(${smith.length})`);
check('info-only cards (smelting, anvil repairs) never show', ![...hand, ...table, ...smith].some(e => e.info));
check('a screen with no grid has no recipes', U.stationRecipes('furnace').length === 0 && U.stationRecipes('chest').length === 0);
const cats = U.CATEGORIES.map(c => c[0]);
check('tabs are All, Building, Tools & Weapons, Redstone, Food, Misc', cats.join() === 'all,building,tools,redstone,food,misc' && U.CATEGORIES[2][1] === 'Tools & Weapons');
const tabs = Object.fromEntries(cats.map(c => [c, U.panelRecipes('crafting', { cat: c })]));
check('every recipe is in exactly one non-All tab', tabs.building.length + tabs.tools.length + tabs.redstone.length + tabs.food.length + tabs.misc.length === tabs.all.length);
check('categories: pickaxe is a tool, planks are building, a piston is redstone', has(tabs.tools, I.IRON_PICKAXE) && has(tabs.building, B.PLANKS) && !has(tabs.building, I.IRON_PICKAXE) && tabs.redstone.some(e => /piston/i.test(e.name)));
check('food tab has food', tabs.food.length > 0 && tabs.food.every(e => U.categoryOf(e.out[0]) === 'food'));
check('search narrows the list and uses the Recipe Book search (nicknames)', U.panelRecipes('crafting', { query: 'workbench' }).some(e => e.out[0] === B.CRAFTING) && U.panelRecipes('crafting', { query: 'pickaxe', cat: 'tools' }).every(e => /pickaxe/i.test(e.name) || e.needs.some(n => n.ids.some(id => /pickaxe/i.test(itemName(id))))));
const inv1 = slotsOf({ id: B.WOOD, count: 3 });
const first = U.panelRecipes('hand', { inv: inv1 });
check('craftable recipes come first', has([first[0]], B.PLANKS) && first.length === hand.length);
const only = U.panelRecipes('hand', { inv: inv1, craftableOnly: true });
check('the Craftable toggle keeps only what you can make', only.length > 0 && only.length < hand.length && only.every(e => U.canCraftNow(e, { [B.WOOD]: 3 })) && has(only, B.PLANKS));
check('nothing is craftable from an empty inventory', U.panelRecipes('hand', { inv: slotsOf(), craftableOnly: true }).length === 0);

// ---- auto-fill ----
const pick = table.find(e => e.out[0] === I.IRON_PICKAXE);
let craft = new Array(9).fill(null), inv = slotsOf({ id: I.IRON_INGOT, count: 7 }, { id: I.STICK, count: 5 });
let r = U.autoFill(pick, 3, craft, inv, false);
check('auto-fill places one craft of the pickaxe', r.ok && r.reps === 1 && craft[0].id === I.IRON_INGOT && craft[1].id === I.IRON_INGOT && craft[2].id === I.IRON_INGOT && craft[4].id === I.STICK && craft[7].id === I.STICK && !craft[3] && !craft[8]);
check('the filled grid really crafts the pickaxe', findRecipe(craft.map(c => (c ? c.id : 0)), 3, 'crafting').out[0] === I.IRON_PICKAXE);
check('ingredients came out of the inventory', inv[0].count === 4 && inv[1].count === 3);
r = U.autoFill(pick, 3, craft, inv, true);
check('shift-click: as many crafts as the items allow (7 iron makes 2 pickaxes\' worth: 2)', r.ok && r.reps === 2 && craft[0].count === 2 && craft[4].count === 2 && inv[0].count === 1, `reps ${r.reps}`);
const planks = hand.find(e => e.out[0] === B.PLANKS);
craft = new Array(4).fill(null); inv = slotsOf({ id: B.WOOD, count: 200 });
r = U.autoFill(planks, 2, craft, inv, true);
check('shift-click caps a cell at one stack (64)', r.reps === 64 && craft[0].count === 64 && inv[0].count === 136);
craft = new Array(9).fill(null); inv = slotsOf({ id: I.IRON_INGOT, count: 1 });
r = U.autoFill(pick, 3, craft, inv, false);
check('lacking items: nothing is placed and a ghost shows where things go', !r.ok && craft.every(c => !c) && r.ghost.length === 9 && r.ghost[0] === I.IRON_INGOT && r.ghost[4] === I.STICK && inv[0].count === 1);
craft = new Array(9).fill(null); craft[8] = { id: B.DIRT, count: 5 }; inv = slotsOf({ id: I.IRON_INGOT, count: 3 }, { id: I.STICK, count: 2 });
U.autoFill(pick, 3, craft, inv, false);
check('the old grid contents go back to the inventory first', !craft[8] && inv.some(s => s && s.id === B.DIRT && s.count === 5));
const full = new Array(36).fill(null).map(() => ({ id: B.DIRT, count: 64 }));
craft = new Array(9).fill(null); craft[0] = { id: I.COAL, count: 1 };
r = U.autoFill(pick, 3, craft, full, false);
check('a full inventory leaves the grid as it was', r.noRoom && craft[0] && craft[0].id === I.COAL);
craft = new Array(4).fill(null);
const shapeless = hand.find(e => e.list && e.out[0] === B.PLANKS);
U.autoFill(shapeless, 2, craft, slotsOf({ id: B.WOOD, count: 1 }), false);
check('shapeless recipes fill the first cells', craft[0] && craft[0].id === B.WOOD);

// ---- Book enchanting ----
check('Book and Enchanted Book exist', isValidId(I.BOOK) && isValidId(I.ENCHANTED_BOOK) && itemName(I.ENCHANTED_BOOK) === 'Enchanted Book');
check('Enchanted Books never stack', UNSTACKABLE.has(I.ENCHANTED_BOOK));
const offers = U.bookOffers(5);
check('a Book gets 3 offers costing 1, 2, 3 levels', offers.length === 3 && offers.map(o => o.cost).join() === '1,2,3' && offers.every(o => F.ENCHANTS[o.key] && o.level >= 1 && o.level <= F.ENCHANTS[o.key].max));
check('book offers are the same for the same seed and change with it', JSON.stringify(U.bookOffers(5)) === JSON.stringify(offers) && JSON.stringify(U.bookOffers(6)) !== JSON.stringify(offers));
check('a Book can take any real enchantment, not block-only ones', U.bookPool().includes('sharpness') && U.bookPool().includes('mending') && !U.bookPool().includes('sturdy'));
const eb = U.enchantedBook('sharpness', 3);
check('Enchanted Book keeps its enchantment on the stack', eb.id === I.ENCHANTED_BOOK && eb.ench.sharpness === 3 && F.enchantLines(eb)[0] === 'Sharpness III');
const packed = F.unpackStack(JSON.parse(JSON.stringify(F.packStack(eb))), isValidId);
check('Enchanted Book survives a save', packed.ench.sharpness === 3 && packed.id === I.ENCHANTED_BOOK);
const lb = U.lootBook(n => 0.5);
check('chest books are Enchanted Books with a valid enchantment', lb[0] === I.ENCHANTED_BOOK && Object.keys(lb[2].ench).length === 1 && F.ENCHANTS[Object.keys(lb[2].ench)[0]] && U.BOOK_LOOT_CHANCE > 0 && U.BOOK_LOOT_CHANCE < 1);

// ---- Anvil ----
const sword = { id: I.IRON_SWORD, count: 1 };
let a = U.anvilResult(sword, U.enchantedBook('sharpness', 3));
check('item + enchanted book: the item gets the enchantment, cost shown', a.out && a.out.ench.sharpness === 3 && a.cost > 0 && !a.tooExpensive && a.use === 1 && a.out.id === I.IRON_SWORD);
check('the inputs are not changed', !sword.ench);
a = U.anvilResult(sword, U.enchantedBook('efficiency', 3));
check('an enchantment that does not fit the item is rejected (Efficiency on a sword)', !a.out && /fit|clash/i.test(a.error));
a = U.anvilResult({ id: I.IRON_PICKAXE, count: 1, ench: { fortune: 2 } }, U.enchantedBook('silk_touch', 1));
check('incompatible enchantments are rejected (Silk Touch with Fortune)', !a.out);
a = U.anvilResult({ id: I.DIAMOND_HELMET, count: 1, ench: { protection: 2 } }, U.enchantedBook('blast_protection', 3));
check('Protection and Blast Protection clash', !a.out && U.conflicts('protection', 'blast_protection') && !U.conflicts('protection', 'protection') && !U.conflicts('sharpness', 'protection'));
a = U.anvilResult({ id: I.DIAMOND_HELMET, count: 1, ench: { protection: 2 } }, U.enchantedBook('protection', 2));
check('equal levels combine to the next level', a.out && a.out.ench.protection === 3);
a = U.anvilResult({ id: I.DIAMOND_HELMET, count: 1, ench: { protection: 4 } }, U.enchantedBook('protection', 4));
check('already at the top level: nothing to add', !a.out);
a = U.anvilResult({ id: I.IRON_SWORD, count: 1, ench: { sharpness: 3 } }, { id: I.ENCHANTED_BOOK, count: 1, ench: { sharpness: 2, fire_aspect: 1, efficiency: 2 } });
check('a mixed book adds what fits and says what was left out', a.out && a.out.ench.sharpness === 3 && a.out.ench.fire_aspect === 1 && !a.out.ench.efficiency && /left out/.test(a.note));
a = U.anvilResult({ id: I.ENCHANTED_BOOK, count: 1, ench: { sharpness: 2 } }, U.enchantedBook('looting', 1));
check('book + book merges into one Enchanted Book', a.out && a.out.id === I.ENCHANTED_BOOK && a.out.ench.sharpness === 2 && a.out.ench.looting === 1);
const max = F.maxDurability(I.IRON_SWORD, { id: I.IRON_SWORD }) || F.maxDurability(I.BOW, { id: I.BOW });
const bow = { id: I.BOW, count: 1, dur: 20, ench: { power: 2 } }, bow2 = { id: I.BOW, count: 1, dur: 30, ench: { power: 2, flame: 1 } };
a = U.anvilResult(bow, bow2);
const bmax = F.maxDurability(I.BOW, bow);
check('two of the same item: repair and merge enchantments', a.out && a.out.dur === Math.min(bmax, 50 + Math.ceil(bmax * 0.12)) && a.out.ench.power === 3 && a.out.ench.flame === 1 && a.cost >= 2 && a.use === 1);
a = U.anvilResult({ id: I.BOW, count: 1, dur: 10 }, { id: I.STRING, count: 5 });
check('a material repairs a worn item, costing 1 level each', a.out && a.out.dur > 10 && a.cost === a.use && a.use >= 1);
a = U.anvilResult({ id: I.BOW, count: 1 }, { id: I.STRING, count: 5 });
check('a new item has nothing to repair', !a.out);
a = U.anvilResult(sword, { id: B.DIRT, count: 1 });
check('things that do not go together say so', !a.out && a.error.length > 0);
a = U.anvilResult({ id: I.IRON_SWORD, count: 1 }, null, 'Sparky');
check('rename: a name, 1 level, work counts up', a.out && a.out.name === 'Sparky' && a.cost === 1 && a.out.work === 1);
check('renaming to the same name or nothing makes no output', !U.anvilResult({ id: I.IRON_SWORD, count: 1, name: 'Sparky' }, null, 'Sparky').out && !U.anvilResult(sword, null, '').out && !U.anvilResult(null, null, 'x').out);
check('names are cleaned (no tags, 24 letters)', U.anvilResult(sword, null, '<b>' + 'x'.repeat(40)).out.name.length <= 24 && !/[<>]/.test(U.anvilResult(sword, null, '<b>hi').out.name));
const worked = { id: I.IRON_SWORD, count: 1, work: 6 };
a = U.anvilResult(worked, U.enchantedBook('sharpness', 5));
check('over 39 levels is "Too expensive!" and cannot be taken', a.cost >= 40 && a.tooExpensive && !U.canTake(a, 99));
a = U.anvilResult(worked, U.enchantedBook('sharpness', 5), '', true);
check('Creative is free and never too expensive', a.cost === 0 && a.free && !a.tooExpensive && U.canTake(a, 0) && a.out.ench.sharpness === 5);
a = U.anvilResult(sword, U.enchantedBook('sharpness', 5));
check('levels are checked: too few cannot take, enough can', a.cost > 1 && !U.canTake(a, 0) && U.canTake(a, a.cost));
const w1 = U.anvilResult({ id: I.IRON_SWORD, count: 1 }, U.enchantedBook('sharpness', 1));
const w2 = U.anvilResult(w1.out, U.enchantedBook('sharpness', 1));
check('each anvil use makes the next dearer (prior work)', w2.cost > U.anvilResult({ id: I.IRON_SWORD, count: 1 }, U.enchantedBook('sharpness', 1)).cost || w2.out.work === 2);
check('work and name survive a save', (() => { const p = F.unpackStack(JSON.parse(JSON.stringify(F.packStack({ id: I.IRON_SWORD, count: 1, work: 3, name: 'Zap', ench: { sharpness: 2 } }))), isValidId); return p.work === 3 && p.name === 'Zap' && p.ench.sharpness === 2; })());
check('a stack of items cannot be combined at once', !U.anvilResult({ id: I.IRON_SWORD, count: 2 }, U.enchantedBook('sharpness', 1)).out);

// ---- world types ----
check('world types and labels', WR.WORLD_TYPES.join() === 'default,flat,large,amplified,single' && WR.TYPE_LABELS.large === 'Large Biomes' && WR.TYPE_LABELS.single === 'Single Biome');
check('Large Biomes scale is 4 times Default', WR.biomeScale('large') === WR.biomeScale('default') * 4);
let lo = 99, hi = 0, dlo = 99, dhi = 0, ok = true;
for (let i = 0; i < 4000; i++) {
  const n1 = ((i * 7919) % 1000) / 1000, n2 = ((i * 104729) % 997) / 997, n3 = ((i * 15485863) % 991) / 991;
  const a1 = WR.terrainHeight('amplified', n1, n2, n3, 48), d1 = WR.terrainHeight('default', n1, n2, n3, 48);
  lo = Math.min(lo, a1); hi = Math.max(hi, a1); dlo = Math.min(dlo, d1); dhi = Math.max(dhi, d1);
  if (a1 !== WR.terrainHeight('amplified', n1, n2, n3, 48) || !Number.isInteger(a1) || a1 < 4 || a1 > 40) ok = false;
}
check('Amplified height is deterministic, whole and inside the world (4..40)', ok, `${lo}..${hi}`);
check('Amplified has deeper valleys and taller peaks than Default', lo < dlo && hi >= dhi, `amp ${lo}..${hi} default ${dlo}..${dhi}`);
check('Default height formula is unchanged', WR.terrainHeight('default', 0.5, 0.5, 0.5, 48) === 15 + Math.floor(0.5 * 12 + 0.5 * 4) + 0);
const fp = (type, biome) => { W.generateWorld(1234, { type, biome }); let h = 0; for (let x = 0; x < 40; x += 3) for (let z = 0; z < 40; z += 3) for (let y = 0; y < W.H; y += 2) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0; return h; };
const dflt = fp('default'), amp1 = fp('amplified'), amp2 = fp('amplified');
check('Amplified terrain is the same twice for one seed and differs from Default', amp1 === amp2 && amp1 !== dflt);
check('Large Biomes terrain is deterministic', fp('large') === fp('large'));
W.generateWorld(77, { type: 'single', biome: 'Desert' });
let allDesert = true, n = 0;
for (let x = -200; x < 200; x += 17) for (let z = -200; z < 200; z += 19) { n++; if (W.biomeAt(x, z) !== W.BIOME.DESERT) allDesert = false; }
check('Single Biome: every column is the picked biome', allDesert && n > 100);
const s1 = fp('single', 'Jungle'), s2 = fp('single', 'Jungle');
check('Single Biome terrain is deterministic and the biome matters', s1 === s2 && s1 !== fp('single', 'Desert'));
check('Single Biome list is real biomes', WR.SINGLE_BIOMES.every(b => W.BIOME_NAMES.includes(b)) && WR.SINGLE_BIOMES.length >= 10);
W.generateWorld(1, {});

// ---- game modes ----
check('Spectator: can fly and noclip, cannot interact', WR.canFly('spectator') && WR.noClip('spectator') && !WR.canInteract('spectator') && WR.canInteract('survival') && !WR.noClip('creative'));
check('/gamemode spectator parses', WR.parseGamemode('spectator') === 'spectator' && WR.parseGamemode('3') === 'spectator' && WR.parseGamemode('creative') === 'creative' && WR.parseGamemode('nope') === null);
let mode = '';
const cctx = { cheats: () => true, setMode: m => { mode = m; }, seed: () => 1 };
runCommand('/gamemode spectator', cctx);
check('the /gamemode command sets spectator', mode === 'spectator');
check('Create form: Hardcore means Hard and no commands; Spectator is a mode', WR.worldFromForm({ mode: 'hardcore', difficulty: 'Easy', cheats: true, type: 'default' }).difficulty === 'Hard' && !WR.worldFromForm({ mode: 'hardcore', cheats: true }).cheats && WR.worldFromForm({ mode: 'spectator', difficulty: 'Easy', cheats: true }).mode === 'spectator');

// ---- game rules ----
const names = WR.RULE_NAMES;
check('all the rules from the brief exist', ['keepInventory', 'doDaylightCycle', 'doMobSpawning', 'doFireTick', 'doWeatherCycle', 'mobGriefing', 'naturalRegeneration', 'doInsomnia', 'showCoordinates', 'fallDamage', 'drowningDamage', 'fireDamage', 'announceAdvancements', 'spawnRadius'].every(k => names.includes(k)));
check('doFireTick is hidden (there is no fire block yet)', !B.FIRE && !WR.visibleRules().includes('doFireTick') && WR.visibleRules().length === names.length - 1);
check('defaults: damage and cycles on, coordinates off', WR.defaultRules().fallDamage && WR.defaultRules().doDaylightCycle && !WR.defaultRules().showCoordinates && WR.defaultRules().spawnRadius === 10);
WR.setRules({});
check('a world with saved rules {} uses the defaults', WR.rule('spawnRadius') === 10 && WR.rule('naturalRegeneration') === true);
WR.setRules(undefined);
check('an old world (no saved rules) spawns exactly on the spawn and plays as before', WR.rule('spawnRadius') === 0 && WR.rule('keepInventory') === true && WR.rule('fallDamage') && WR.rule('mobGriefing'));
const main = readFileSync(new URL('../main.js', import.meta.url), 'utf8');
const machines = readFileSync(new URL('../machines.js', import.meta.url), 'utf8');
for (const k of WR.visibleRules()) {
  WR.setRules({ [k]: GAME_OFF(k) });
  check(`rule ${k}: toggling changes the live value`, WR.rule(k) === GAME_OFF(k) && WR.rule(k) !== WR.GAME_RULES[k].def);
  check(`rule ${k}: main.js reads it where the behaviour lives`, main.includes(`WR.rule('${k}')`));
}
function GAME_OFF(k) { const d = WR.GAME_RULES[k]; return d.type === 'bool' ? !d.def : d.def === 0 ? 5 : 0; }
check('TNT checks the Mob griefing hook too (machines.js)', machines.includes('ctx.grief()') && main.includes("grief: () => WR.rule('mobGriefing')"));
WR.setRules({});
check('/gamerule shows, sets and rejects', WR.gameruleCommand(['keepInventory'])[0].includes('true') && WR.gameruleCommand(['keepInventory', 'false'])[0].includes('false') && WR.rule('keepInventory') === false && WR.gameruleCommand(['fallDamage', 'maybe'])[0].includes('true or false') && WR.gameruleCommand(['spawnRadius', '99'])[0].includes('0 to 32') && WR.gameruleCommand(['nothing', '1'])[0].includes('Unknown') && WR.gameruleCommand(['doFireTick', 'false'])[0].includes('Unknown'));
check('rule names are not case sensitive and numbers work', WR.gameruleCommand(['SPAWNRADIUS', '4'])[0].includes('4') && WR.rule('spawnRadius') === 4);
const via = runCommand('/gamerule doDaylightCycle false', { ...cctx, cheats: () => true });
check('the /gamerule chat command works (and needs commands on)', via[0].includes('doDaylightCycle') && WR.rule('doDaylightCycle') === false && runCommand('/gamerule fallDamage false', { ...cctx, cheats: () => false })[0].includes('Cheats are off') && WR.rule('fallDamage') === true);
WR.setRules({});
const seq = [0.25, 0.5];
let k = 0;
const sp = WR.spawnSpot(100, 100, 10, () => seq[k++ % 2]);
check('spawn radius: a spot within the radius, 0 means exactly the spawn', Math.hypot(sp.x - 100, sp.z - 100) <= 10.5 && WR.spawnSpot(5, 6, 0).x === 5 && WR.spawnSpot(5, 6, 0).z === 6);
let within = true;
for (let i = 0; i < 200; i++) { const q = WR.spawnSpot(0, 0, 7, Math.random); if (Math.hypot(q.x, q.z) > 7.8) within = false; }
check('spawn radius 7: always inside', within);

// ---- save round trip ----
const meta = WR.worldFromForm({ mode: 'survival', difficulty: 'Hard', cheats: true, type: 'single', biome: 'Taiga', structures: false, bonus: true, rules: { ...WR.defaultRules(), keepInventory: false, spawnRadius: 3, showCoordinates: true } });
const back = JSON.parse(JSON.stringify(meta));
check('world settings round-trip through JSON', back.type === 'single' && back.biome === 'Taiga' && back.structures === false && back.bonus === true && back.cheats === true && back.difficulty === 'Hard');
const rules2 = WR.rulesFrom(back.rules);
check('only changed rules are saved, and they come back', Object.keys(back.rules).sort().join() === 'keepInventory,showCoordinates,spawnRadius' && rules2.keepInventory === false && rules2.spawnRadius === 3 && rules2.showCoordinates === true && rules2.fallDamage === true);
check('bad saved values are ignored', WR.rulesFrom({ fallDamage: 'x', spawnRadius: -4, nonsense: 1, keepInventory: false }).fallDamage === true && WR.rulesFrom({ spawnRadius: -4 }).spawnRadius === 10 && WR.rulesFrom({ keepInventory: false }).keepInventory === false);
check('a non-single world drops the biome', WR.worldFromForm({ mode: 'survival', difficulty: 'Normal', type: 'flat', biome: 'Taiga' }).biome === undefined && WR.worldFromForm({ mode: 'survival', type: 'bogus' }).type === 'default');
check('index.html has the new controls', (() => { const h = readFileSync(new URL('../index.html', import.meta.url), 'utf8'); return ['cwBiome', 'cwRules', 'rulesScreen', 'rulesDone', 'mpRules', 'mpBiome'].every(id => h.includes(`id="${id}"`)); })());
check('every recipe in the panel has an icon-able output', collectRecipes().every(e => isValidId(e.out[0])));

console.log(failed ? `${failed} mcui test(s) failed` : 'all mcui tests passed');
process.exit(failed ? 1 : 0);
