// K8 Magic and powers tests (Node only): spells and caps, schools, the Spell Table, brewing, runes, daily gifts, circles, the carpet course,
// duels, the Long Ago land, the Enchanted Forest and the save. world.js imports Three.js, so point THREE_MODULE at a local
// three.module.js (version 0.160.0):  THREE_MODULE=/path/to/three.module.js node test/k8.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('k8 tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const { B, BLOCKS, ITEM_BASE } = await import('../blocks.js');
const { I, isValidId } = await import('../items.js');
const ITEMS = new Proxy({}, { get: (_, id) => (isValidId(Number(id)) ? true : undefined) });      // (items.js does not export its list)
const { findRecipe, RECIPES } = await import('../recipes.js');
const L = await import('../k8logic.js');
const D = await import('../k8dims.js');
const KI = await import('../k8items.js');
const KB = await import('../k8blocks.js');
const BAL = await import('../balance.js');
const MD = await import('../mythdims.js');
const MG = await import('../minigames.js');
const RB = await import('../recipebook.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- ids ----
check('blocks are below ITEM_BASE and in order', KB.K8_LAST_ID < ITEM_BASE && B.SPELL_TABLE === 465 && B.TIME_PORTAL === KB.K8_LAST_ID && BLOCKS.length === KB.K8_LAST_ID + 1);
check('items are items and have names', KI.K8_LAST_ITEM >= ITEM_BASE && Object.keys(KI.K8_ITEMS).length === KI.K8_LAST_ITEM - KI.FIRST_ITEM + 1 && I.BROOMSTICK === KI.K8_LAST_ITEM);
check('all K8 blocks have textures', KB.K8_BLOCKS.every(d => [d.all, d.top, d.side].filter(Boolean).every(t => KB.K8_TILE_NAMES.includes(t))));
check('scroll ids round-trip', L.allSpells().every(s => { const id = KI.scrollId(s.element, s.shape); const o = KI.scrollOf(id); return o && o.element === s.element && o.shape === s.shape && ITEMS[id]; }));

// ---- spells and caps ----
let capsOk = true;
for (const { element, shape } of L.allSpells()) for (let lvl = 0; lvl <= 8; lvl++) {
  for (const p of L.spellParts(element, shape, lvl)) {
    if (p.dmg > BAL.POWER_CAPS.dmg || p.r > BAL.POWER_CAPS.radius || (p.slow && p.slow[0] > BAL.POWER_CAPS.freeze) || (p.shield && p.shield < BAL.POWER_CAPS.shieldMin) || (p.speed && p.kind === 'buff' && p.speed > BAL.POWER_CAPS.buff)) capsOk = false;
    if (!['proj', 'area', 'buff'].includes(p.kind)) capsOk = false;
  }
}
check('every spell obeys the balance caps at every level', capsOk);
check('16 spells', L.allSpells().length === 16);
check('school level is capped and boost is small', L.schoolLevel(0) === 0 && L.schoolLevel(25) === 2 && L.schoolLevel(9999) === L.SCHOOL_MAX && L.schoolBoost(99) <= L.BOOST_CAP && L.schoolBoost(5) > L.schoolBoost(0));
check('a higher school hits a little harder', L.spellParts('fire', 'bolt', 5)[0].dmg > L.spellParts('fire', 'bolt', 0)[0].dmg && L.spellParts('fire', 'bolt', 5)[0].dmg <= BAL.POWER_CAPS.dmg);
check('shield gets stronger with level but never under the minimum', L.spellParts('earth', 'shield', 5)[0].shield === BAL.POWER_CAPS.shieldMin && L.spellParts('fire', 'shield', 5)[0].shield < L.spellParts('fire', 'shield', 0)[0].shield);
check('shapes cycle', L.nextShape('bolt') === 'ring' && L.nextShape('wave') === 'bolt' && L.cleanShape('x') === 'bolt');
check('cast cooldown honours the 3 s power cap', L.SPELL_COOLDOWN >= BAL.POWER_CAPS.cd);

// ---- recipes ----
check('Spell Table recipe', findRecipe([I.CRYSTAL, I.BOOK, I.CRYSTAL, B.PLANKS, B.PLANKS, B.PLANKS, 0, 0, 0], 3, 'crafting')?.out[0] === B.SPELL_TABLE);
check('every K8 recipe output exists', RECIPES.filter(r => r.out[0] >= KB.FIRST_ID && r.out[0] <= KB.K8_LAST_ID || (r.out[0] >= KI.FIRST_ITEM && r.out[0] <= KI.K8_LAST_ITEM)).length >= 17);
const book = RB.collectRecipes();
check('Recipe Book has the scrolls, potions and the portal', [KI.scrollId('fire', 'bolt'), I.POTION_SHRINK, B.TIME_PORTAL].every(id => book.some(e => e.out[0] === id)), `${book.filter(e => e.station === 'k8').length} magic cards`);
check('Recipe Book has the crafting recipes', [B.SPELL_TABLE, I.BROOMSTICK, B.WISHING_WELL, I.BOOK_GRAVITY].every(id => book.some(e => e.out[0] === id && e.station === 'crafting')));

// ---- brewing ----
check('every brew has an ingredient and a potion', L.BREWS.every(b => ITEMS[b.ingredient] && ITEMS[b.out] && L.K8_POTIONS[b.out]) && L.brewFor(I.SLIMEBALL).out === I.POTION_SHRINK && L.brewFor(1) === null);
check('brew timer', L.brewReady({ t: 0 }) && !L.brewReady({ t: 3 }) && !L.brewReady(null));
check('brews are cleaned on load', Object.keys(L.cleanBrews({ 'overworld:1,2,3': { out: I.POTION_GROWTH, t: 5 }, bad: { out: 1, t: 1 }, 'overworld:1,2,4': { out: 99999, t: 1 } })).join() === 'overworld:1,2,3');
check('potions last a minute', Object.values(L.K8_POTIONS).every(p => p.secs === 60));

// ---- shape-shifting, gravity, broom ----
check('animals have a trait', L.SHAPE_ANIMALS.every(a => L.TRAIT[a.trait] || a.trait === 'fall') && L.pickAnimal(0.99).name && L.pickAnimal(0));
check('gravity spell is 20 s and low', L.GRAVITY_SECONDS === 20 && L.GRAVITY_MUL < 1);

// ---- rune stones ----
const run = { x: 5, y: 10, z: 5 };
const get = (x, y, z) => (x === run.x && y === run.y && z === run.z ? B.RUNE_SPEED : 0);
check('rune aura: in range', L.auraAt(get, 7, 10, 7).speed === 1.15 && L.auraAt(get, 7, 10, 7).regen === 0);
check('rune aura: out of range', L.auraAt(get, 30, 10, 30).speed === 1);
const many = (x, y, z) => ((x + y + z) % 2 === 0 ? B.RUNE_SPEED : B.RUNE_JUMP);
check('rune auras never stack or pass the caps', L.auraAt(many, 0, 5, 0).speed <= L.RUNE_CAPS.speed && L.auraAt(many, 0, 5, 0).jump <= L.RUNE_CAPS.jump);

// ---- daily things ----
let used = {};
const k = L.siteKey('overworld', 1, 2, 3);
check('well and ring work once a day', L.canUseToday(used, k, 4) && (used = L.markUsed(used, k, 4)) && !L.canUseToday(used, k, 4) && L.canUseToday(used, k, 5));
check('prizes are real items and stable', ITEMS[L.wishPrize(3, 1, 2, 3)[0]] && L.wishPrize(3, 1, 2, 3)[0] === L.wishPrize(3, 1, 2, 3)[0] && L.WELL_PRIZES.every(([id]) => ITEMS[id] || BLOCKS[id]) && L.FAIRY_GIFTS.every(([id]) => ITEMS[id] || BLOCKS[id]));
check('daily record is trimmed to 300 and cleaned', Object.keys(Array.from({ length: 400 }, (_, i) => i).reduce((u, i) => L.markUsed(u, `overworld:${i},0,0`, 1), {})).length === 300 && Object.keys(L.cleanUsed({ 'a:1,2,3': 2, x: 1, 'a:1,2,4': 'no' })).length === 1);

// ---- teleport circles ----
const cs = [{ dim: 'overworld', x: 0, y: 30, z: 0 }, { dim: 'overworld', x: 50, y: 30, z: 0 }, { dim: 'overworld', x: 20, y: 30, z: 0 }, { dim: 'nether', x: 5, y: 30, z: 0 }];
check('circle leads to the nearest other one in the same world', L.circleTarget(cs, cs[0]).x === 20 && L.circleTarget(cs, cs[3]) === null && L.circleTarget([cs[0]], cs[0]) === null);
check('circle range', L.circleTarget([cs[0], { dim: 'overworld', x: 999, y: 30, z: 0 }], cs[0]) === null);

// ---- carpet course ----
const course = L.carpetCourse({ x: 100, y: 30, z: 100 });
check('carpet course has 8 gates in the sky, all different', course.length === 8 && new Set(course.map(g => `${g.x},${g.z}`)).size === 8 && course.every(g => g.y >= 40 && g.y < 48));
check('gate rings and reach', course.every((g, i) => L.gateRing(g, i).length >= 12) && L.gateReached(course[0], { x: course[0].x + 1, y: course[0].y, z: course[0].z }) && !L.gateReached(course[0], { x: course[0].x + 20, y: course[0].y, z: course[0].z }));
check('carpet race and duel are in the mode list', MG.MINI_IDS.includes('carpetrace') && MG.MINI_IDS.includes('wizardduel') && MG.MINI.find(m => m.id === 'wizardduel').mp === true && MG.MINI.find(m => m.id === 'carpetrace').mp === false);

// ---- wizard duel ----
let d = L.newDuel();
check('duel damage is capped and shields do none', L.duelDamage('fire', 'bolt', 5) <= BAL.POWER_CAPS.pdmg && L.duelDamage('fire', 'shield') === 0 && L.duelDamage('air', 'bolt') >= 1);
d = { ...d, shieldT: 5 };
check('a shield halves a hit', L.duelTake(d, 6).hp === L.DUEL_HP - 3 && L.duelTake({ ...d, shieldT: 0 }, 6).hp === L.DUEL_HP - 6);
check('round results', L.duelRoundResult({ ...d, hp: 0 }) === 'lose' && L.duelRoundResult({ ...d, foeHp: 0 }) === 'win' && L.duelRoundResult(d) === null);
let m = L.newDuel(); m = L.duelNext(m, 'win'); const mid = !m.over && m.round === 2; m = L.duelNext(m, 'win');
check('best of 3: two wins end the match', mid && m.over && m.wins === 2);
let m2 = L.duelNext(L.duelNext(L.duelNext(L.newDuel(), 'win'), 'lose'), 'lose');
check('best of 3: the other wizard can win', m2.over && m2.foeWins === 2 && m2.wins === 1);

// ---- Long Ago ----
check('Long Ago is a dimension with a portal kit, name and look', MD.MYTH_DIMS.includes('longago') && MD.MYTH_DIM_NAMES.longago && MD.MYTH_LOOK.longago && MD.MYTH_DIM_TEXT.longago);
const W = await import('../world.js');
check('world knows the dimension and its portal', W.DIMENSIONS.includes('longago') && W.DIM_KITS.longago.frame === B.TIME_FRAME && W.FRAME_DIMS.get(B.TIME_FRAME) === 'longago' && W.PORTAL_DIMS.get(B.TIME_PORTAL) === 'longago');
const grab = (seed, x0, z0) => { const cells = new Map(); D.longagoChunk(seed, x0, z0, 16, (x, y, z, id) => { if (x >= x0 && x < x0 + 16 && z >= z0 && z < z0 + 16) cells.set(`${x},${y},${z}`, id); }); return cells; };
const a = grab(7, 0, 0), b = grab(7, 0, 0), c2 = grab(8, 0, 0);
const fp = m => { let h = 0; for (const [k2, v] of m) h = (Math.imul(h, 31) + v + k2.length) | 0; return h; };
check('Long Ago is deterministic and depends on the seed', a.size > 800 && fp(a) === fp(b) && fp(a) !== fp(c2));
check('Long Ago has bedrock, grass and only block ids that exist', [...a.entries()].every(([k2, id]) => id >= 0 && id < BLOCKS.length) && [...a.values()].includes(B.BEDROCK) && [...a.values()].some(id => id === B.GRASS || id === B.SAND));
let hasLava = false, hasTree = false, volcano = null;
for (let cx = -3; cx < 3 && !volcano; cx++) for (let cz = -3; cz < 3; cz++) { const v = D.volcanoOf(7, cx, cz); if (v) { volcano = v; break; } }
if (volcano) hasLava = [...grab(7, Math.floor(volcano.x / 16) * 16, Math.floor(volcano.z / 16) * 16).values()].includes(B.LAVA);
for (let cx = 0; cx < 8 && !hasTree; cx++) for (let cz = 0; cz < 8; cz++) if ([...grab(7, cx * 16, cz * 16).values()].includes(B.WOOD)) hasTree = true;
check('Long Ago has jungle trees and volcano lava somewhere near', hasTree && hasLava);
check('heights stay inside the world', [0, 50, 200, 999].every(x => { const h = D.longagoHeight(7, x, x * 3); return h >= 1 && h <= 44; }));

// ---- Enchanted Forest ----
const col = () => ({ h: 25, top: B.GRASS });
let leaves = 0, rings = 0;
for (let cx = -3; cx < 9; cx++) for (let cz = -3; cz < 9; cz++) D.enchantedForestChunk(7, cx * 16, cz * 16, 16, (x, y, z, id) => { if (id === B.ENCHANTED_LEAVES) leaves++; if (id === B.FAIRY_RING) rings++; }, col);
check('Enchanted Forest patches have glowing leaves and a fairy ring', leaves > 50 && rings >= 1, `${leaves} leaves, ${rings} rings`);
let lakeLeaves = 0;
D.enchantedForestChunk(7, 0, 0, 16, (x, y, z, id) => { if (id === B.ENCHANTED_LEAVES) lakeLeaves++; }, () => ({ h: 18, top: B.SAND }));
check('no enchanted trees on sand or under water', lakeLeaves === 0);

// ---- the save ----
const s = L.cleanState({ schools: { fire: 25, water: -3, earth: 'x' }, shape: 'wave', used: { 'overworld:1,2,3': 4 }, brews: {}, bestCarpet: 12345, duelWins: 2 });
check('save is cleaned', s.schools.fire === 25 && s.schools.water === 0 && s.schools.earth === 0 && s.shape === 'wave' && s.bestCarpet === 12345 && s.duelWins === 2);
const e = L.cleanState('junk');
check('bad saves give a fresh state', e.shape === 'bolt' && e.schools.air === 0 && e.bestCarpet === null && Object.keys(e.used).length === 0);

process.exit(failed ? 1 : 0);
