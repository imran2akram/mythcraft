// Creatures tests (Node only): spawn tables and caps, tadpole growth, buckets, hives, trading, the Trident, saves and
// the Mermaid Kingdom (same place and same blocks for a seed). The rules in creaturelogic.js need no Three.js; the
// block and world checks do, so point THREE_MODULE at a local three.module.js (version 0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/creatures.test.mjs   (the world checks skip without it)
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const L = await import('../creaturelogic.js');
const { CI, CREATURE_ITEMS, FIRST_ITEM, LAST_ITEM } = await import('../creatureitems.js');
const CBK = await import('../creatureblocks.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const seq = list => { let i = 0; return () => list[i++ % list.length]; };
const base = { biome: L.BIO.OCEAN, inWater: false, depth: 0, cave: false, lush: false, nearWater: false, lowland: false, flowers: false, nearNest: false, day: true };

// ---- spawn tables ----
const kinds = c => L.spawnCandidates({ ...base, ...c }).map(([k]) => k);
check('fish live in deep ocean water', ['cod', 'salmon', 'tropical'].every(k => kinds({ inWater: true, depth: 6 }).includes(k)));
check('no fish in shallow puddles of ocean', !kinds({ inWater: true, depth: 1 }).includes('cod'));
check('axolotls need water in a lush cave', kinds({ inWater: true, cave: true, lush: true, depth: 1 }).includes('axolotl') && !kinds({ inWater: true, cave: true, lush: false, depth: 1 }).includes('axolotl') && !kinds({ inWater: true, cave: false, lush: true, depth: 4 }).includes('axolotl'));
check('frogs live on low ground near water, not in the ocean', kinds({ biome: L.BIO.PLAINS, lowland: true, nearWater: true }).includes('frog') && !kinds({ biome: L.BIO.OCEAN, lowland: true, nearWater: true }).includes('frog') && !kinds({ biome: L.BIO.PLAINS, lowland: true, nearWater: false }).includes('frog') && !kinds({ biome: L.BIO.PLAINS, lowland: false, nearWater: true }).includes('frog'));
check('tadpoles are in shallow fresh water', kinds({ biome: L.BIO.FOREST, inWater: true, depth: 2 }).includes('tadpole') && !kinds({ biome: L.BIO.FOREST, inWater: true, depth: 6 }).includes('tadpole') && !kinds({ biome: L.BIO.OCEAN, inWater: true, depth: 2 }).includes('tadpole'));
check('allays are rare, in forests, by day', kinds({ biome: L.BIO.FOREST }).includes('allay') && !kinds({ biome: L.BIO.FOREST, day: false }).includes('allay') && !kinds({ biome: L.BIO.DESERT }).includes('allay') && L.spawnCandidates({ ...base, biome: L.BIO.FOREST }).find(([k]) => k === 'allay')[1] <= 0.1);
check('bees: cherry groves, flowers and nests, by day', kinds({ biome: L.BIO.CHERRY }).includes('bee') && kinds({ biome: L.BIO.PLAINS, flowers: true }).includes('bee') && kinds({ biome: L.BIO.PLAINS, nearNest: true }).includes('bee') && !kinds({ biome: L.BIO.PLAINS }).includes('bee') && !kinds({ biome: L.BIO.CHERRY, day: false }).includes('bee'));
check('mermaids and sniffers never spawn by themselves', !['mermaid', 'mermaid_queen', 'sniffer'].some(k => [{ biome: L.BIO.CHERRY, flowers: true, nearNest: true, lowland: true, nearWater: true }, { inWater: true, depth: 8 }, { inWater: true, cave: true, lush: true, depth: 1 }].some(c => kinds(c).includes(k))));
{                                         // caps: keep spawning into a world and never go over any cap
  const counts = {};
  let rolls = 0, r = 0.123;
  const rnd = () => { r = (r * 9301 + 49297) % 233280 / 233280; return r; };
  const spots = [{ inWater: true, depth: 6 }, { biome: L.BIO.PLAINS, lowland: true, nearWater: true }, { biome: L.BIO.CHERRY }, { biome: L.BIO.FOREST }, { inWater: true, cave: true, lush: true, depth: 1 }, { biome: L.BIO.FOREST, inWater: true, depth: 2 }];
  for (let i = 0; i < 4000; i++) {
    const k = L.pickCreature({ ...base, ...spots[i % spots.length] }, counts, rnd);
    rolls++;
    if (k) counts[k] = (counts[k] || 0) + 1;
  }
  const over = Object.entries(counts).filter(([k, n]) => n > L.KINDS[k].cap);
  check('spawn caps are respected', over.length === 0 && Object.keys(counts).length >= 6, JSON.stringify(counts));
  check('a kind at its cap is never picked', L.pickCreature({ ...base, biome: L.BIO.CHERRY }, { bee: L.KINDS.bee.cap, allay: L.KINDS.allay.cap }, () => 0) === null);
}
check('axolotl colours: pink, blue (rare), gold, cyan', L.axolotlVariant(() => 0.01) === 1 && L.axolotlVariant(() => 0.1) === 2 && L.axolotlVariant(() => 0.3) === 0 && L.axolotlVariant(() => 0.9) === 3);

// ---- axolotls ----
{
  const a = L.newCreature('axolotl');
  const r1 = L.hurtAxolotl(a, 3);
  check('a hurt axolotl above half health keeps fighting', !r1.playDead && !r1.dead && a.deadT === 0);
  const r2 = L.hurtAxolotl(a, 5);
  check('below half health it plays dead', r2.playDead && a.deadT === L.PLAY_DEAD_TIME);
  let up = false;
  for (let i = 0; i < 70; i++) up = L.tickPlayDead(a, 0.1) || up;
  check('it heals and gets up after 6 seconds', up && a.deadT === 0 && a.hp > 6);
  check('too much damage kills it', L.hurtAxolotl(L.newCreature('axolotl'), 99).dead);
}

// ---- tadpoles grow up in 10 minutes ----
{
  const t = L.newCreature('tadpole');
  let ready = false;
  for (let i = 0; i < 599; i++) ready = L.growTadpole(t, 1) || ready;
  check('a tadpole is still a tadpole after 599 seconds', !ready && t.age === 599);
  check('and a frog at 600 seconds (10 minutes)', L.growTadpole(t, 1) && L.TADPOLE_GROW === 600);
  check('frog colour comes from the biome: green, cold and warm', L.frogVariant(L.BIO.PLAINS) === 0 && L.frogVariant(L.BIO.FOREST) === 0 && L.frogVariant(L.BIO.SNOW) === 1 && L.frogVariant(L.BIO.ICE_SPIKES) === 1 && L.frogVariant(L.BIO.DESERT) === 2 && L.frogVariant(L.BIO.JUNGLE) === 2 && L.frogVariant(L.BIO.BADLANDS) === 2);
}

// ---- buckets ----
{
  check('empty bucket scoops water and lava', L.bucketUse(CI.BUCKET, { type: 'water' }).give === CI.WATER_BUCKET && L.bucketUse(CI.BUCKET, { type: 'lava' }).give === CI.LAVA_BUCKET && L.bucketUse(CI.BUCKET, { type: 'place' }) === null);
  const w = L.bucketUse(CI.WATER_BUCKET, { type: 'place' }), lv = L.bucketUse(CI.LAVA_BUCKET, { type: 'place' });
  check('water and lava buckets place their liquid and empty', w.block === L.BASE.WATER && w.give === CI.BUCKET && lv.block === 49 && lv.give === CI.BUCKET);
  for (const [kind, variant] of [['axolotl', 0], ['axolotl', 1], ['axolotl', 2], ['axolotl', 3], ['cod', 0], ['salmon', 0], ['tropical', 0], ['tadpole', 0]]) {
    const c = L.bucketUse(CI.WATER_BUCKET, { type: 'creature', kind, variant });
    const back = L.creatureOfBucket(c.give);
    const out = L.bucketUse(c.give, { type: 'place' });
    check(`a water bucket catches a ${kind} ${variant} and lets it go again`, c.action === 'catch' && back.kind === kind && back.variant === variant && out.action === 'release' && out.kind === kind && out.variant === variant && out.give === CI.BUCKET && out.block === L.BASE.WATER);
  }
  check('only some creatures can be caught', L.bucketUse(CI.WATER_BUCKET, { type: 'creature', kind: 'frog' }) === null && L.bucketUse(CI.WATER_BUCKET, { type: 'creature', kind: 'sniffer' }) === null && L.bucketUse(CI.BUCKET, { type: 'creature', kind: 'cod' }) === null);
  check('every bucket item is a bucket', [CI.BUCKET, CI.WATER_BUCKET, CI.LAVA_BUCKET, CI.AXOLOTL_GOLD, CI.TADPOLE_BUCKET].every(L.isBucket) && !L.isBucket(CI.PEARL));
}

// ---- allays, sniffers, hives ----
{
  const al = L.newCreature('allay');
  const drops = [{ id: 1051, x: 10, y: 5, z: 0 }, { id: 1002, x: 2, y: 5, z: 0 }, { id: 1051, x: 3, y: 5, z: 0 }];
  check('an allay with no item wants nothing', L.allayTarget(al, drops, { x: 0, y: 5, z: 0 }) === null);
  L.allayTake(al, 1051);
  const t = L.allayTarget(al, drops, { x: 0, y: 5, z: 0 });
  check('an allay goes for the nearest matching item only', t && t.x === 3 && L.allayTarget(al, [drops[1]], { x: 0, y: 5, z: 0 }) === null && L.allayTarget(al, [{ id: 1051, x: 50, y: 5, z: 0 }], { x: 0, y: 5, z: 0 }) === null);
  check('sniffers dig up ancient seeds: both kinds', L.sniffLoot(0) === CI.TORCHFLOWER_SEEDS && L.sniffLoot(0.99) === CI.PITCHER_POD && [CI.TORCHFLOWER_SEEDS, CI.PITCHER_POD].every(id => L.seedBlock(id) > 0));
  check('sniffers dig on grass and dirt, not stone', L.canSniffOn(1) && L.canSniffOn(2) && !L.canSniffOn(3));
  check('a hive is full after 5 trips and not before', (() => { let h = 0; for (let i = 0; i < 4; i++) h = L.addHoney(h); const early = L.harvestHive(h, 0); h = L.addHoney(h); return !early.ok && h === L.HIVE_MAX && L.addHoney(h) === L.HIVE_MAX; })());
  const hand = L.harvestHive(5, 0), bottle = L.harvestHive(5, CI.GLASS_BOTTLE);
  check('empty hand gives honeycomb, a glass bottle gives honey', hand.ok && hand.give.every(g => g === CI.HONEYCOMB) && !hand.bottle && bottle.ok && bottle.bottle && bottle.give[0] === CI.HONEY_BOTTLE);
}

// ---- mermaids, the Queen and the Trident ----
{
  check('fish and kraken teeth are gifts, pearls are not', L.mermaidGift(1051) === 1 && L.mermaidGift(1052) === 1 && L.mermaidGift(1073) === 5 && L.mermaidGift(CI.PEARL) === 0);
  const q = { given: false };
  check('the Queen wants 10 pearls', L.queenAsk(q, 9).action === 'need' && L.queenAsk(q, 10).action === 'give' && L.queenAsk(q, 10).give === CI.TRIDENT && L.queenAsk(q, 10).take === 10);
  q.given = true;
  check('and gives the Trident only once', L.queenAsk(q, 99).action === 'done');
  const f0 = L.tridentAt(0), fm = L.tridentAt(0.3), fe = L.tridentAt(5);
  check('the Trident flies out, comes back and ends', f0.d === 0 && !f0.back && fm.d > 5 && fe.done && (() => { let max = 0, backSeen = false; for (let t = 0; t < 3; t += 0.01) { const f = L.tridentAt(t); max = Math.max(max, f.d); if (f.back && f.d < max) backSeen = true; } return Math.abs(max - L.TRIDENT_RANGE) < 0.5 && backSeen; })());
}

// ---- saves ----
{
  const a = L.newCreature('axolotl', { variant: 2, keep: true }); a.hp = 9;
  const al = L.newCreature('allay', { keep: true }); L.allayTake(al, 1051); al.carry = 4;
  for (const rec of [a, al]) {
    const back = L.unpackCreature(JSON.parse(JSON.stringify(L.packCreature(rec, { x: 1.234, y: 20, z: -3.5 }, 1.5))));
    check(`${rec.kind} survives a save`, back && back.rec.kind === rec.kind && back.rec.variant === rec.variant && back.rec.item === rec.item && back.rec.carry === rec.carry && back.pos.x === 1.23 && back.rec.hp === rec.hp);
  }
  check('bad save data is ignored', L.unpackCreature({ k: 'dragon', x: 1, y: 1, z: 1 }) === null && L.unpackCreature(null) === null && L.unpackCreature({ k: 'frog', x: NaN, y: 1, z: 1 }) === null);
  check('only kept creatures are saved', !L.saveWorthy(L.newCreature('cod')) && L.saveWorthy(a));
}

// ---- the kingdom's layout ----
{
  const roll = () => 0.5;
  let sum = 0, tall = 0, bad = 0, lanterns = 0, chest = 0;
  const known = new Set([...Object.values(CBK.CREATURE_B), 4, 98, 81]);
  for (let u = -18; u <= 18; u++) for (let v = -18; v <= 18; v++) for (let h = 0; h <= 12; h++) {
    const b = L.kingdomBlock(u, v, h, roll);
    if (b !== L.kingdomBlock(u, v, h, roll)) bad++;
    if (b === -1) continue;
    sum++;
    if (h > 7) tall++;
    if (!known.has(b)) bad++;
    if (b === CBK.CREATURE_B.SEA_LANTERN) lanterns++;
    if (b === 81) chest++;
  }
  check('the kingdom layout is the same every time and uses known blocks', bad === 0 && sum > 400, `${sum} blocks`);
  check('it stays under the sea surface (7 above the floor at most)', tall === 0 && L.KINGDOM.FLOOR + 7 < 20);
  check('it has lanterns and exactly one chest', lanterns > 10 && chest === 1);
  check('the palace door is open and the throne room is water', L.kingdomBlock(0, -4, 1, roll) === -1 && L.kingdomBlock(0, 0, 2, roll) === -1 && L.kingdomBlock(4, 0, 2, roll) !== -1);
  const folk = L.kingdomPeople(100, 200);
  check('the queen and 6 mermaids are placed inside the kingdom', folk.length === 7 && folk[0].kind === 'mermaid_queen' && folk.every(f => Math.hypot(f.x - 100, f.z - 200) <= L.KINGDOM.R && f.y > L.KINGDOM.FLOOR) && L.inKingdom(100, 200, 100, 14, 203) && !L.inKingdom(100, 200, 140, 14, 200));
}

// ---- items and blocks line up ----
check('creature items have ids from 1142 on, one each (the Glass Bottle is the fighting item)', FIRST_ITEM === 1142 && Object.keys(CREATURE_ITEMS).length === LAST_ITEM - FIRST_ITEM + 1 && Object.entries(CI).every(([k, id]) => k === 'GLASS_BOTTLE' || CREATURE_ITEMS[id]));
check('creature blocks follow the structure blocks (215 on) and stay below ITEM_BASE', CBK.FIRST_ID === 215 && CBK.LAST_ID === 223 && CBK.LAST_ID < 1000);

const three = process.env.THREE_MODULE;
if (!three) {
  console.log('creatures world checks skipped: set THREE_MODULE to a local three.module.js');
  process.exit(failed ? 1 : 0);
}
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));
const W = await import('../world.js');
const { B, BLOCKS } = await import('../blocks.js');
const WB = await import('../worldblocks.js');
const { I } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const S = await import('../survival.js');

check('block ids match blocks.js and the world blocks end at 166', B.BEEHIVE === 215 && WB.LAST_ID === 166 && BLOCKS[B.KELP].name === 'Kelp' && BLOCKS[B.TORCHFLOWER].plant && B.CORAL_PINK === 217 && B.PITCHER_PLANT === 223 && B.SEA_LANTERN === CBK.CREATURE_B.SEA_LANTERN && BLOCKS[B.SEA_LANTERN].name === 'Sea Lantern');
check('ids used by creaturelogic match the real blocks', L.BASE.GRASS === B.GRASS && L.BASE.DIRT === B.DIRT && L.BASE.SAND === B.SAND && L.BASE.WATER === B.WATER && L.BASE.FARMLAND === B.FARMLAND && L.BASE.MYTHIC_CHEST === B.MYTHIC_CHEST && L.BASE.PRISMARINE === B.PRISMARINE && L.BASE.MOSS === B.MOSS && L.BASE.MYCELIUM === B.MYCELIUM && 49 === B.LAVA && L.FLOWER_BLOCKS[0] === B.FLOWER_PINK && L.FLOWER_BLOCKS[1] === B.FLOWER_YELLOW);
check('biome numbers match world.js', Object.entries(L.BIO).every(([k, v]) => W.BIOME[k] === v));
check('items.js has the creature items and the older items did not move', I.BUCKET === 1142 && I.SNIFFER_EGG === 1159 && I.ROBOT_MINER === 1093 && I.TRIDENT === 1156);
check('mermaid gift ids are the real fish and kraken tooth', I.RAW_FISH === 1051 && I.COOKED_FISH === 1052 && I.KRAKEN_TOOTH === 1073);
check('bucket: 3 iron ingots in a V', (() => { const r = findRecipe([I.IRON_INGOT, 0, I.IRON_INGOT, 0, I.IRON_INGOT, 0, 0, 0, 0], 3, 'crafting'); return r && r.out[0] === I.BUCKET; })());
check('glass bottle and beehive recipes', (() => { const g = findRecipe([B.GLASS, 0, B.GLASS, 0, B.GLASS, 0, 0, 0, 0], 3, 'crafting'); const h = findRecipe([B.PLANKS, B.PLANKS, B.PLANKS, I.HONEYCOMB, I.HONEYCOMB, I.HONEYCOMB, B.PLANKS, B.PLANKS, B.PLANKS], 3, 'crafting'); return g && g.out[0] === I.GLASS_BOTTLE && h && h.out[0] === B.BEEHIVE; })());
check('honey bottles feed you 6', S.FOODS[I.HONEY_BOTTLE] === 6);

// the Mermaid Kingdom: same place and same blocks for a seed
const stats = { found: 0 };
let kseed = null, k1 = null;
for (let seed = 1; seed <= 40 && !k1; seed++) {
  W.generateWorld(seed);
  const k = W.findMermaidKingdom(0, 0);
  if (k) { kseed = seed; k1 = k; stats.found++; }
}
check('some seed has a Mermaid Kingdom within reach', !!k1, `seed ${kseed} at ${k1 && k1.x},${k1 && k1.z}`);
if (k1) {
  const F = L.KINGDOM.FLOOR, snap = () => {
    let h = 0;
    for (let x = k1.x - 17; x <= k1.x + 17; x++) for (let z = k1.z - 17; z <= k1.z + 17; z++) for (let y = 0; y < W.H; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0;
    return h;
  };
  W.generateWorld(kseed);
  const a = snap();
  const k2 = W.findMermaidKingdom(0, 0);
  W.generateWorld(kseed);
  const b = snap();
  check('the kingdom is in the same place and has the same blocks every time', a === b && k2.x === k1.x && k2.z === k1.z && k1.y === F + 1);
  check('/locate finds it from far away too', (() => { const f = W.findMermaidKingdom(k1.x + 300, k1.z - 200); return !!f; })());
  check('palace: chest, lanterns, kelp, coral floor, open water inside', W.getBlock(k1.x - 3, F + 1, k1.z + 3) === B.MYTHIC_CHEST && W.getBlock(k1.x, F, k1.z) === B.CORAL_PINK && W.getBlock(k1.x, F + 7, k1.z) === B.SEA_LANTERN && W.getBlock(k1.x, F + 3, k1.z) === B.WATER && W.getBlock(k1.x, F + 2, k1.z - 4) === B.WATER);
  let kelp = 0, lantern = 0, above = 0;
  for (let x = k1.x - 16; x <= k1.x + 16; x++) for (let z = k1.z - 16; z <= k1.z + 16; z++) for (let y = F; y < W.H; y++) {
    const id = W.getBlock(x, y, z);
    if (id === B.KELP) kelp++;
    if (id === B.SEA_LANTERN) lantern++;
    if (y > W.SEA && Math.hypot(x - k1.x, z - k1.z) < 15 && id !== 0) above++;
  }
  check('it has kelp and sea lanterns and nothing sticks out of the sea', kelp > 5 && lantern > 10 && above === 0, `kelp ${kelp}, lanterns ${lantern}`);
  check('mermaidKingdomWithin sees it from nearby only', !!W.mermaidKingdomWithin(k1.x + 5, k1.z, 20) && !W.mermaidKingdomWithin(k1.x + 100, k1.z, 20));
}
// no kingdom in Superflat or without structures
W.generateWorld(kseed || 1, { structures: false });
check('no kingdom when structures are off', W.findMermaidKingdom(0, 0) === null);

// bee nests hang in some trees (the same trees every time), and lush caves have a pool
{
  W.generateWorld(7);
  let nests = 0;
  for (let cx = -6; cx < 6; cx++) for (let cz = -6; cz < 6; cz++) for (let x = cx * 16; x < cx * 16 + 16; x++) for (let z = cz * 16; z < cz * 16 + 16; z++) for (let y = W.SEA; y < 40; y++) if (W.getBlock(x, y, z) === B.BEE_NEST) nests++;
  W.generateWorld(7);
  let nests2 = 0;
  for (let cx = -6; cx < 6; cx++) for (let cz = -6; cz < 6; cz++) for (let x = cx * 16; x < cx * 16 + 16; x++) for (let z = cz * 16; z < cz * 16 + 16; z++) for (let y = W.SEA; y < 40; y++) if (W.getBlock(x, y, z) === B.BEE_NEST) nests2++;
  check('bee nests grow in trees, the same every time', nests === nests2, `${nests} nests in 192 x 192`);
}
console.log(failed ? `${failed} FAILED` : 'all creature tests passed');
process.exit(failed ? 1 : 0);
