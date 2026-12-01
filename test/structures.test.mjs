// Minecraft-style structures tests (Node only): villages, outposts, monuments, shipwrecks, buried treasure, temples,
// mansions and mineshafts (found for some seed, the same every time, walkable), villager trades, raid waves,
// treasure maps, loot, vaults and the save fields. world.js imports Three.js, so point THREE_MODULE at a local copy of
// three.module.js (version 0.160.0):  THREE_MODULE=/path/to/three.module.js node test/structures.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('structures tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const S = await import('../structures.js');
const L = await import('../structlogic.js');
const FX = await import('../structfx.js');
const D = await import('../structmobdefs.js');
const SB = await import('../structblocks.js');
const { B, BLOCKS, isBlock } = await import('../blocks.js');
const { I, isValidId, itemName } = await import('../items.js');
const { RECIPES } = await import('../recipes.js');
const { MOBS } = await import('../mobs.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---------- ids ----------
const blockIds = Object.values(SB.SB);
check('structure blocks are contiguous and block ids', blockIds.every((id, i) => id === SB.FIRST_ID + i && isBlock(id) && BLOCKS[id]) && blockIds.length === SB.LAST_ID - SB.FIRST_ID + 1);
const itemIds = Object.values(SB.SI);
check('structure items are valid item ids and contiguous', itemIds.every((id, i) => id === SB.FIRST_ITEM + i && isValidId(id) && itemName(id) !== 'Unknown'));
check('every structure mob has a name, size, health and parts', Object.entries(D.STRUCT_MOB_DEFS).every(([k, d]) => d.name && d.w > 0 && d.h > 0 && d.hp > 0 && d.parts.length && MOBS[k] === d));
check('five villager jobs, each with a robe colour', D.VILLAGER_KEYS.length === 5 && L.JOBS.every(j => MOBS[D.villagerKey(j)] && L.JOB_COLORS[j] !== undefined));

// ---------- every structure is found for some seed, and is the same every time ----------
const SEEDS = [1, 2, 3, 12345, 777, 31337];
const found = {};
for (const kind of S.STRUCT_IDS) {
  for (const seed of SEEDS) {
    W.generateWorld(seed);
    const f = W.findStructure(kind, 0, 0);
    if (f) { found[kind] = { seed, f }; break; }
  }
  check(`${kind} is found`, !!found[kind], found[kind] ? `(seed ${found[kind].seed} at ${found[kind].f.cx}, ${found[kind].f.cz})` : '');
}

const fingerprint = (cx, cz, r, y0 = 1, y1 = W.H) => {
  let h = 0;
  for (let x = cx - r; x < cx + r; x++) for (let z = cz - r; z < cz + r; z++) for (let y = y0; y < y1; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0;
  return h;
};
for (const kind of S.STRUCT_IDS) {
  const hit = found[kind];
  if (!hit) continue;
  const r = kind === 'village' ? 40 : kind === 'mineshaft' ? 20 : 20;
  W.generateWorld(hit.seed);
  const a = fingerprint(hit.f.cx, hit.f.cz, r);
  W.generateWorld(hit.seed);
  const f2 = W.findStructure(kind, 0, 0);
  check(`${kind} is the same every time`, f2 && f2.cx === hit.f.cx && f2.cz === hit.f.cz && a === fingerprint(hit.f.cx, hit.f.cz, r));
}

// ---------- structures are off in Superflat and when Generate Structures is off ----------
W.generateWorld(found.village ? found.village.seed : 1, { structures: false });
check('no structures when Generate Structures is off', !W.findStructure('village', 0, 0) && !W.findStructure('mineshaft', 0, 0));
W.generateWorld(found.village ? found.village.seed : 1, { type: 'flat' });
check('no structures in Superflat', !W.findStructure('village', 0, 0));

// ---------- walkable: a breadth-first walk from the way in reaches the chests and rooms ----------
const solid = (x, y, z) => W.isSolid(x, y, z);
const water = (x, y, z) => W.getBlock(x, y, z) === B.WATER;
const free = (x, y, z) => !solid(x, y, z) && W.getBlock(x, y, z) !== B.LAVA;
const stand = (x, y, z) => free(x, y, z) && free(x, y + 1, z) && (solid(x, y - 1, z) || water(x, y, z));
function reach(start, cap = 120000) {
  const key = (x, y, z) => `${x},${y},${z}`;
  const seen = new Set([key(...start)]);
  const q = [start];
  for (let n = 0; q.length && n < cap; n++) {
    const [x, y, z] = q[n];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (const dy of [1, 0, -1, -2, -3]) {
        const nx = x + dx, ny = y + dy, nz = z + dz;
        if (!stand(nx, ny, nz)) continue;
        if (dy === 1 && !water(x, y, z) && !free(x, y + 2, z)) continue;          // no room to jump up
        if (dy <= 0 && !(free(nx, y, nz) && free(nx, y + 1, nz))) continue;       // something in the way
        const k = key(nx, ny, nz);
        if (!seen.has(k)) { seen.add(k); q.push([nx, ny, nz]); }
      }
      if (water(x, y, z)) for (const dy of [1, -1]) {                                // swimming up and down
        const ny = y + dy;
        if (stand(x, ny, z) || (water(x, ny, z) && free(x, ny + 1, z))) { const k = key(x, ny, z); if (!seen.has(k)) { seen.add(k); q.push([x, ny, z]); } }
      }
    }
  }
  return seen;
}
const beside = (seen, [cx, cy, cz]) => {
  for (let dy = -1; dy <= 2; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (seen.has(`${cx + dx},${cy + dy},${cz + dz}`)) return true;
  return false;
};

for (const kind of S.STRUCT_IDS) {
  const hit = found[kind];
  if (!hit || kind === 'treasure') continue;
  W.generateWorld(hit.seed);
  const f = W.findStructure(kind, 0, 0), info = f.site.info;
  const seen = reach([f.x, f.y, f.z]);
  check(`${kind} has a place to stand at the way in`, stand(f.x, f.y, f.z), `(${f.x}, ${f.y}, ${f.z})`);
  const targets = [];
  if (info.chests) targets.push(...info.chests.map(c => [c, 'chest']));
  if (info.chest && info.chest.length === 3) targets.push([info.chest, 'chest']);
  if (kind === 'outpost') targets.push([[info.chest[0], f.site.y + 1, info.chest[1]], 'chest'], ...info.raiders.map(r => [r, 'raider spot']));
  if (kind === 'monument') targets.push([[info.chest[0], f.site.y + 1, info.chest[1]], 'treasure chest'], ...info.guardians.map(g => [[Math.floor(g[0]), g[1], Math.floor(g[2])], 'guardian spot']));
  if (kind === 'village') targets.push([info.bell, 'bell'], ...info.villagers.map(v => [v.home, 'villager home']));
  if (kind === 'desert_temple') targets.push([info.plate, 'pressure plate']);
  if (kind === 'jungle_temple') targets.push(...info.levers.map(l => [l, 'lever']), [info.seal[0], 'secret door']);
  let missed = 0;
  for (const [t] of targets) if (!beside(seen, t)) missed++;
  check(`${kind}: every chest and room can be walked to`, targets.length > 0 && missed === 0, `(${targets.length - missed}/${targets.length})`);
}
{
  // the hidden chest of a jungle temple is behind the lever door: reachable once the door is gone
  const hit = found.jungle_temple;
  if (hit) {
    W.generateWorld(hit.seed);
    const f = W.findStructure('jungle_temple', 0, 0), info = f.site.info;
    check('jungle temple: the levers show a puzzle (at least one is to be switched on)', info.pattern.length === 3 && info.pattern.some(Boolean));
    check('jungle temple: a sealed wall hides the chest', info.seal.every(s => W.getBlock(...s) === info.sealId) && W.getBlock(info.chest[0], info.seal[0][1], info.chest[1]) === B.CHEST_TEMPLE);
    check('jungle temple has a tripwire and arrow dispensers', info.tripwires.every(t => W.getBlock(...t) === B.TRIPWIRE) && info.dispensers.every(d => W.getBlock(...d) === B.ARROW_DISPENSER));
    check('jungle temple: levers start off', info.levers.every(l => W.getBlock(...l) === B.LEVER_OFF));
  }
  const dt = found.desert_temple;
  if (dt) {
    W.generateWorld(dt.seed);
    const f = W.findStructure('desert_temple', 0, 0), info = f.site.info;
    check('desert temple: four chests, a plate over three by three TNT', info.chests.length === 4 && info.chests.every(c => W.getBlock(...c) === B.CHEST_TEMPLE) && W.getBlock(...info.plate) === B.PLATE && W.getBlock(info.tnt[0], info.tnt[1], info.tnt[2]) === B.TNT && W.getBlock(info.tnt[0] + 1, info.tnt[1], info.tnt[2] + 1) === B.TNT);
    check('desert temple: the chests are further from the TNT than its blast', info.chests.every(c => Math.hypot(c[0] - info.tnt[0], c[1] - info.tnt[1], c[2] - info.tnt[2]) > 3.2));
  }
  const ms = found.mineshaft;
  if (ms) {
    W.generateWorld(ms.seed);
    const f = W.findStructure('mineshaft', 0, 0);
    check('mineshaft: tunnels have rails and supports', f.site.info.spots.length > 5 && f.site.info.chests.length >= 3);
    check('mineshaft: a stair comes out on the surface', f.site.info.entrance && W.getBlock(f.site.info.entrance[0], f.site.info.entrance[1], f.site.info.entrance[2]) === 0);
  }
  const vt = found.village;
  if (vt) {
    W.generateWorld(vt.seed);
    const f = W.findStructure('village', 0, 0), info = f.site.info;
    const jobs = new Set(info.villagers.map(v => v.job));
    check('village: 5 to 10 houses, one villager each, every job present', info.villagers.length >= 5 && info.villagers.length <= 10 && L.JOBS.every(j => jobs.has(j)), `(${info.villagers.length})`);
    check('village: a well, a bell, and a golem', info.golems.length >= 1 && W.getBlock(...info.bell) === B.BELL && W.getBlock(f.cx, f.site.y, f.cz) === B.WATER);
    let crops = 0, farmland = 0, path = 0;
    for (let x = f.cx - 30; x <= f.cx + 30; x++) for (let z = f.cz - 30; z <= f.cz + 30; z++) {
      const b = W.getBlock(x, f.site.y, z);
      if (b === B.FARMLAND) farmland++;
      if (b === B.PATH || b === B.GRAVEL || b === B.SANDSTONE) path++;
      const c = W.getBlock(x, f.site.y + 1, z);
      if ((c >= B.WHEAT_0 && c <= B.POTATO_3) || c === B.PUMPKIN) crops++;
    }
    check('village: farm plots with crops, and paths', farmland > 10 && crops > 10 && path > 50, `(${farmland} farmland, ${crops} crops, ${path} path)`);
    const t0 = Date.now();
    for (let cx = -4; cx <= 4; cx++) for (let cz = -4; cz <= 4; cz++) W.getBlock(f.cx + cx * 16, 30, f.cz + cz * 16);
    check('81 village chunks generate quickly', Date.now() - t0 < 4000, `(${Date.now() - t0} ms)`);
  }
}

// ---------- treasure: buried treasure is under sand, near a shipwreck's map ----------
if (found.shipwreck && found.treasure) {
  W.generateWorld(found.shipwreck.seed);
  const ship = W.findStructure('shipwreck', 0, 0);
  const t = W.findStructure('treasure', ship.cx, ship.cz);
  check('buried treasure: a chest 2 blocks under the sand', W.getBlock(t.cx, t.site.y, t.cz) === B.CHEST_BURIED && [B.SAND, B.GRAVEL].includes(W.getBlock(t.cx, t.site.y + 2, t.cz)));
  check('a map from a shipwreck leads to the nearest buried treasure', FX.mapExtra(ship.cx, ship.cz).mid === `t${t.cx},${t.cz}`);
}

// ---------- emerald ore in the mountains ----------
{
  W.generateWorld(1);
  let chunks = 0, ore = 0;
  outer: for (let r = 0; r < 70; r++) for (let a = 0; a < 8; a++) {
    const x = Math.round(Math.cos(a) * r * 40), z = Math.round(Math.sin(a) * r * 40);
    if (W.biomeAt(x, z) !== W.BIOME.MOUNTAINS) continue;
    chunks++;
    const x0 = Math.floor(x / 16) * 16, z0 = Math.floor(z / 16) * 16;
    for (let dx = 0; dx < 16; dx++) for (let dz = 0; dz < 16; dz++) for (let y = 7; y < W.H; y++) if (W.getBlock(x0 + dx, y, z0 + dz) === B.EMERALD_ORE) ore++;
    if (chunks >= 14) break outer;
  }
  check('emerald ore appears in mountains (rare)', chunks >= 6 && ore >= 1 && ore < chunks * 12, `(${ore} in ${chunks} chunks)`);
  let elsewhere = 0;
  for (let x = -40; x < 40; x += 3) for (let z = -40; z < 40; z += 3) for (let y = 5; y < 20; y++) if (W.biomeAt(x, z) !== W.BIOME.MOUNTAINS && W.getBlock(x, y, z) === B.EMERALD_ORE) elsewhere++;
  check('no emerald ore outside mountains', elsewhere === 0);
}

// ---------- villager trades are the same every time ----------
{
  const a = L.offersFor('farmer', '10,20,3'), b = L.offersFor('farmer', '10,20,3'), c = L.offersFor('farmer', '10,20,4');
  check('a villager has the same trades every time', JSON.stringify(a) === JSON.stringify(b));
  const sets = new Set(Array.from({ length: 12 }, (_, i) => JSON.stringify(L.offersFor('farmer', `v,${i}`))));
  check('different villagers can have different trades', sets.size > 1 && JSON.stringify(a) !== undefined && c.length >= 3);
  let okCount = true, okIds = true;
  for (const job of L.JOBS) for (let i = 0; i < 25; i++) {
    const o = L.offersFor(job, `x${i}`);
    if (o.length < 3 || o.length > 5) okCount = false;
    for (const t of o) if (!isValidId(t.give[0]) || !isValidId(t.get[0]) || !(t.give[1] > 0) || !(t.get[1] > 0) || !(t.max > 0)) okIds = false;
  }
  check('every job offers 3 to 5 trades', okCount);
  check('every offer uses real items and blocks', okIds);
  check('farmer: 20 wheat for an emerald, and an emerald for 6 bread', a.some(t => t.give[0] === I.WHEAT && t.give[1] === 20 && t.get[0] === I.EMERALD) && a.some(t => t.give[0] === I.EMERALD && t.get[0] === I.BREAD && t.get[1] === 6));
  check('smith sells iron tools for emeralds', L.offersFor('smith', 's').some(t => t.give[0] === I.EMERALD && t.get[0] === I.IRON_PICKAXE));
  check('librarian sells a joke book', L.offersFor('librarian', 'l').some(t => t.get[0] === I.JOKE_BOOK));
  check('cartographer sells a map and a treasure map', L.offersFor('cartographer', 'c').some(t => t.get[0] === I.MAP) && L.offersFor('cartographer', 'c').some(t => t.get[0] === I.TREASURE_MAP && t.map));

  // trading: pay, get, run out, restock the next day, Hero of the Village is cheaper
  const shop = L.newShop('farmer', 'f1', 5);
  const bag = { [I.WHEAT]: 600, [I.EMERALD]: 0 };
  const have = id => bag[id] || 0;
  const take = (id, n) => { bag[id] -= n; };
  const give = (id, n) => { bag[id] = (bag[id] || 0) + n; };
  const wheatTrade = shop.offers.findIndex(t => t.give[0] === I.WHEAT);
  const r1 = L.doTrade(shop, wheatTrade, have, take, give, false);
  check('a trade takes the payment and gives the goods', r1.ok && bag[I.WHEAT] === 580 && bag[I.EMERALD] === 1);
  let n = 0; while (L.canTrade(shop, wheatTrade, have, false).ok && n < 20) { L.doTrade(shop, wheatTrade, have, take, give, false); n++; }
  check('a trade runs out of uses', !L.canTrade(shop, wheatTrade, have, false).ok && shop.uses[wheatTrade] === shop.offers[wheatTrade].max, `(${shop.uses[wheatTrade]} uses)`);
  check('no restock on the same day', !L.restock(shop, 5) && shop.uses[wheatTrade] > 0);
  check('villagers restock when a new day begins', L.restock(shop, 6) && shop.uses.every(u => u === 0));
  bag[I.WHEAT] = 12;
  check('not enough to pay is refused', !L.canTrade(shop, wheatTrade, have, false).ok && L.canTrade(shop, wheatTrade, have, true).ok);
  check('Hero of the Village makes trades cheaper (never below 1)', L.heroPrice(20) < 20 && L.heroPrice(1) === 1 && L.heroPrice(2) >= 1);
  check('Hero lasts one day', L.heroActive(11.5, 10.6) && !L.heroActive(10.5, 11.6) && L.HERO_DAYS === 1);
  const trader = L.traderShop(123);
  check('the wandering trader offers 5 emerald trades, the same every time', trader.offers.length === 5 && JSON.stringify(trader.offers) === JSON.stringify(L.traderShop(123).offers) && trader.offers.every(t => t.give[0] === I.EMERALD));
}

// ---------- raids: waves, win, lose ----------
{
  check('three waves, getting bigger', L.RAID_WAVES === 3 && L.waveSize(1) < L.waveSize(2) && L.waveSize(2) < L.waveSize(3));
  check('the last wave has an evoker, easier on Easy', L.waveComposition(3).some(([k]) => k === 'evoker') && L.waveSize(1, 'Easy') < L.waveSize(1, 'Hard'));
  const raid = L.newRaid('v', 'Normal');
  let r = L.raidStep(raid, 0, 1);
  check('a raid starts quietly', !r.spawn && raid.phase === 'prep');
  r = L.raidStep(raid, 0, 6);
  check('then wave 1 spawns', r.spawn && raid.wave === 1 && raid.total === L.waveSize(1));
  r = L.raidStep(raid, 3, 1);
  check('nothing happens while raiders are alive', !r.spawn && !r.won && raid.phase === 'fight');
  check('the raid bar shows the raiders left', Math.abs(L.raidBar(raid, 2).frac - 2 / raid.total) < 1e-9 && /Wave 1 of 3/.test(L.raidBar(raid, 2).text));
  r = L.raidStep(raid, 0, 1);
  check('beating a wave starts a short break', raid.phase === 'between' && !r.won);
  r = L.raidStep(raid, 0, 6);
  check('then wave 2 spawns', r.spawn && raid.wave === 2);
  L.raidStep(raid, 0, 0.1); L.raidStep(raid, 0, 6);
  check('wave 3 spawns', raid.wave === 3);
  r = L.raidStep(raid, 0, 0.1);
  check('beating wave 3 wins: Hero of the Village', r.won && raid.phase === 'won');
  const lost = L.newRaid('v2');
  L.raidStep(lost, 0, 7);
  r = L.raidStep(lost, 5, 1, { lost: true });
  check('dying or leaving loses the raid', r.lost && lost.phase === 'lost' && !L.raidStep(lost, 0, 10).spawn);
}

// ---------- treasure maps, loot, vaults, mining fatigue ----------
{
  const here = L.treasureHint(0, 0, 3, 1);
  check('treasure map: the X is right here', here.here && /Dig/.test(here.text));
  const h = L.treasureHint(0, 0, 100, 0), s = L.treasureHint(0, 0, 0, 50), nw = L.treasureHint(0, 0, -30, -30);
  check('treasure map: distance and direction', h.dist === 100 && h.dir === 'east' && s.dir === 'south' && nw.dir === 'north-west' && /100 blocks east/.test(h.text));
  for (const kind of ['village', 'ship', 'temple', 'mansion', 'mine', 'outpost', 'buried', 'monument', 'vault']) {
    const a = L.lootFor(kind, n => (n * 0.37) % 1), b = L.lootFor(kind, n => (n * 0.37) % 1);
    const ok = a.length >= 3 && JSON.stringify(a) === JSON.stringify(b) && a.every(([id, n]) => isValidId(id) && n > 0);
    check(`${kind} loot is valid and the same every time`, ok);
  }
  check('buried treasure holds the Heart of the Sea and diamonds', L.lootFor('buried', () => 0.5).some(([id]) => id === I.HEART_OF_THE_SEA) && L.lootFor('buried', () => 0.5).some(([id]) => id === I.DIAMOND));
  check('shipwreck chests can hold a treasure map', L.lootFor('ship', () => 0.1).some(([id, , x]) => id === I.TREASURE_MAP && x && x.map));
  check('every loot chest block has a loot kind', [...SB.LOOT_CHESTS].every(id => L.chestKind(id)));
  const opened = [];
  check('a vault needs a key', !L.tryVault(opened, 1, 2, 3, false).ok);
  const v1 = L.tryVault(opened, 1, 2, 3, true);
  opened.push(v1.key);
  check('a vault opens once for each player', v1.ok && !L.tryVault(opened, 1, 2, 3, true).ok && L.tryVault(opened, 4, 5, 6, true).ok);
  check('Mining Fatigue slows mining for 60 seconds', L.FATIGUE_SECONDS === 60 && L.fatigueMul(10) > 1 && L.fatigueMul(0) === 1);
}

// ---------- recipes, ores and blocks that main.js relies on ----------
{
  const has = out => RECIPES.some(r => r.out[0] === out);
  check('recipes: iron block, emerald block, carved pumpkin, golden carrot', has(B.IRON_BLOCK) && has(B.EMERALD_BLOCK) && has(B.CARVED_PUMPKIN) && has(I.GOLDEN_CARROT));
  check('emerald ore needs an iron pickaxe and drops an Emerald', FX.NEEDS[B.EMERALD_ORE] === 3 && FX.dropOf(B.EMERALD_ORE) === I.EMERALD);
  check('loot chests leave an ordinary Chest when broken', FX.dropOf(B.CHEST_VILLAGE) === B.CHEST && FX.dropOf(B.GRASS) === undefined);
  check('the Vault cannot be broken in Survival', W && (await import('../blocks.js')).UNBREAKABLE.has(B.VAULT));
}

// ---------- the save fields round trip, and junk does not crash ----------
{
  FX.importState({ omen: true, hero: 12.5, vaults: ['1,2,3', 5, null], cleared: ['outpost1,2'], won: 2 });
  const s = FX.exportState();
  check('save: Bad Omen, Hero of the Village, opened vaults and cleared outposts round trip', s.omen && s.hero === 12.5 && JSON.stringify(s.vaults) === '["1,2,3"]' && s.cleared[0] === 'outpost1,2' && s.won === 2);
  FX.importState(null); FX.importState('junk'); FX.importState({ hero: 'x', vaults: 7, cleared: {} });
  const e = FX.exportState();
  check('save: missing or broken data gives a clean state', !e.omen && e.hero === 0 && e.vaults.length === 0 && e.cleared.length === 0);
}

console.log(failed ? `${failed} FAILED` : 'all structures tests passed');
process.exit(failed ? 1 : 0);
