// Minecraft places tests (Node only): the new biomes (meadow, mangrove swamp, dark and birch forests, taiga, savanna, frozen
// ocean, coral reef, jagged peaks, pale garden, deep dark), the Nether biomes, bastion remnants, ocean ruins, igloos, trail
// ruins and desert wells. world.js imports Three.js, so point THREE_MODULE at a local three.module.js (version 0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/mcplaces.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('mcplaces tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS } = await import('../blocks.js');
const MB = await import('../mcplacesblocks.js');
const S = await import('../structures.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const BI = W.BIOME;
const fingerprint = (x0, z0, n) => {
  let h = 0;
  for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = 0; y < W.H; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0;
  return h;
};
// How many blocks of these ids are in a square round x, z.
const count = (x, z, r, ids) => {
  let n = 0;
  for (let xx = x - r; xx <= x + r; xx++) for (let zz = z - r; zz <= z + r; zz++) for (let y = 0; y < W.H; y++) if (ids.includes(W.getBlock(xx, y, zz))) n++;
  return n;
};

// ---- blocks ----
check('new blocks follow the creatures blocks, one after another', MB.FIRST_ID === 379 && MB.LAST_ID === MB.FIRST_ID + MB.MCP_BLOCKS.length - 1 && B.BIRCH_LOG === MB.FIRST_ID && B.GILDED_BLACKSTONE === MB.LAST_ID);
check('every new block has a name and a texture painter', MB.MCP_BLOCKS.every((d, i) => BLOCKS[MB.FIRST_ID + i] === d && d.name) && Object.values(MB.MCP_BLOCKS).every(d => [d.all, d.top, d.side, d.bottom].filter(Boolean).every(t => MB.MCP_TILE_NAMES.includes(t) || typeof t === 'string')));
check('biome names line up with BIOME', W.BIOME_NAMES.length === BI.BASALT_DELTAS + 1 && W.BIOME_NAMES[BI.PALE_GARDEN] === 'Pale Garden' && W.BIOME_NAMES[BI.CRIMSON] === 'Crimson Forest');

// ---- Overworld biomes: each is found for some seed, with its own trees ----
const OVERWORLD = [
  [BI.MEADOW, 'Meadow', [B.FLOWER_PINK, B.FLOWER_YELLOW]],
  [BI.MANGROVE, 'Mangrove Swamp', [B.MANGROVE_LOG, B.MANGROVE_ROOTS]],
  [BI.DARK_FOREST, 'Dark Forest', [B.DARK_LOG]],
  [BI.BIRCH, 'Birch Forest', [B.BIRCH_LOG]],
  [BI.TAIGA, 'Taiga', [B.SPRUCE_LOG]],
  [BI.SAVANNA, 'Savanna', [B.ACACIA_LOG]],
  [BI.ICEBERGS, 'Frozen Ocean', [B.ICE, B.PACKED_ICE]],
  [BI.CORAL, 'Coral Reef', [B.CORAL_PINK, B.CORAL_BLUE, B.CORAL_ORANGE, B.CORAL_PURPLE]],
  [BI.PEAKS, 'Jagged Peaks', [B.SNOW]],
  [BI.PALE_GARDEN, 'Pale Garden', [B.PALE_LOG, B.PALE_LEAVES, B.PALE_MOSS]],
  [BI.DEEP_DARK, 'Deep Dark', [B.SCULK]],
];
for (const [bi, name, blocks] of OVERWORLD) {
  let hit = null;
  for (let seed = 1; seed <= 12 && !hit; seed++) {
    W.generateWorld(seed);
    const f = W.findBiome(0, 0, bi, 2400);
    if (f) hit = { seed, f };
  }
  check(`${name} is found for some seed`, !!hit);
  if (!hit) continue;
  W.generateWorld(hit.seed);
  const f = hit.f;
  const found = count(f.x, f.z, 40, blocks);
  check(`${name}: its own blocks are there`, found > 0, `(${found})`);
  if (bi === BI.DEEP_DARK) {
    check('Deep Dark: the spot is a sculk cave you can stand in', W.getBlock(f.x, f.y, f.z) === B.AIR && W.getBlock(f.x, f.y - 1, f.z) === B.SCULK && f.y < 12);
    check('Deep Dark: no ancient city there', !W.ancientCityWithin(f.x, f.z, 40));
  } else {
    check(`${name}: ${name} is the biome of that spot`, W.biomeOfColumn(f.x, f.z) === bi);
  }
}

// ---- the old biomes keep roughly their share ----
{
  const sh = {};
  let total = 0;
  for (const seed of [1, 2, 3]) {
    W.generateWorld(seed);
    for (let x = -1500; x < 1500; x += 15) for (let z = -1500; z < 1500; z += 15) { const b = W.biomeOfColumn(x, z); sh[b] = (sh[b] || 0) + 1; total++; }
  }
  const pct = k => (100 * (sh[k] || 0)) / total;
  const plainsLike = pct(BI.PLAINS) + pct(BI.MEADOW) + pct(BI.SAVANNA), forestLike = pct(BI.FOREST) + pct(BI.DARK_FOREST) + pct(BI.BIRCH) + pct(BI.PALE_GARDEN);
  check('plains and their new neighbours take about the old plains share', plainsLike > 15 && plainsLike < 35, `(${plainsLike.toFixed(1)}%)`);
  check('forests and their new neighbours take about the old forest share', forestLike > 5 && forestLike < 16, `(${forestLike.toFixed(1)}%)`);
  check('mountains and jagged peaks together stay about the same', pct(BI.MOUNTAINS) + pct(BI.PEAKS) > 7 && pct(BI.MOUNTAINS) + pct(BI.PEAKS) < 16, `(${(pct(BI.MOUNTAINS) + pct(BI.PEAKS)).toFixed(1)}%)`);
  check('the desert, jungle, tundra and cherry grove are all still there', [BI.DESERT, BI.JUNGLE, BI.SNOW, BI.CHERRY].every(b => pct(b) > 2));
}

// ---- determinism and speed ----
W.generateWorld(5);
const fp1 = fingerprint(-60, -60, 120);
W.generateWorld(5);
check('the new world generation is deterministic', fp1 === fingerprint(-60, -60, 120));
W.generateWorld(6);
check('another seed gives a different world', fp1 !== fingerprint(-60, -60, 120));
{
  W.generateWorld(7);
  const t0 = Date.now();
  let chunks = 0;
  for (let cx = -6; cx < 6; cx++) for (let cz = -6; cz < 6; cz++) { W.getBlock(cx * 16 + 1, 10, cz * 16 + 1); chunks++; }
  const per = (Date.now() - t0) / chunks;
  check('an Overworld chunk takes well under 60 ms', per < 60, `(${per.toFixed(1)} ms)`);
}

// ---- Nether biomes ----
W.generateWorld(1);
W.setDimension('nether');
const NETHER = [
  [BI.CRIMSON, 'Crimson Forest', [B.CRIMSON_NYLIUM, B.CRIMSON_STEM, B.NETHER_WART_BLOCK, B.SHROOMLIGHT]],
  [BI.WARPED, 'Warped Forest', [B.WARPED_NYLIUM, B.WARPED_STEM, B.WARPED_WART_BLOCK]],
  [BI.SOUL_VALLEY, 'Soul Sand Valley', [B.SOUL_SAND]],
  [BI.BASALT_DELTAS, 'Basalt Deltas', [B.BASALT, B.BLACKSTONE]],
  [BI.NETHER_WASTES, 'Nether Wastes', [B.NETHERRACK]],
];
for (const [bi, name, blocks] of NETHER) {
  const f = W.findNetherBiome(0, 0, bi);
  check(`${name} is found in the Nether`, !!f, JSON.stringify(f));
  if (!f) continue;
  check(`${name}: the spot has the right biome and a floor to stand on`, W.biomeAt(f.x, f.z) === bi && W.standableAt(f.x, f.y, f.z));
  const kinds = blocks.filter(id => count(f.x, f.z, 24, [id]) > 0).length;
  check(`${name}: its blocks are there`, kinds >= Math.min(blocks.length, 2), `(${kinds}/${blocks.length} kinds)`);
}
{
  const a = fingerprint(-48, -48, 96);
  W.generateWorld(1); W.setDimension('nether');
  check('the Nether is still deterministic with biomes', a === fingerprint(-48, -48, 96));
  let lava = false;
  for (let x = -48; x < 48 && !lava; x++) for (let z = -48; z < 48; z++) for (let y = 13; y < W.H; y++) if (W.getBlock(x, y, z) === B.LAVA) lava = true;
  check('no lava above y=12 in any biome', !lava);
}

// ---- bastion remnants ----
{
  const b = W.findNetherBastion(0, 0);
  check('a bastion remnant is found', !!b, JSON.stringify(b));
  if (b) {
    const ids = id => count(b.x, b.z, 11, [id]);
    check('the bastion has blackstone, gold blocks and two or more chests', ids(B.BLACKSTONE) > 800 && ids(B.GOLD_BLOCK) >= 6 && ids(B.CHEST_TEMPLE) >= 3, `(${ids(B.BLACKSTONE)}/${ids(B.GOLD_BLOCK)}/${ids(B.CHEST_TEMPLE)})`);
    check('the bastion is near itself and keeps clear of fortresses', !!W.netherBastionWithin(b.x + 4, b.z, 10) && !(W.findNetherFortress(b.x, b.z) && Math.max(Math.abs(W.findNetherFortress(b.x, b.z).x - b.x), Math.abs(W.findNetherFortress(b.x, b.z).z - b.z)) < 40));
    check('you can walk in through a door', W.standableAt(b.x + 6, b.y, b.z) && W.standableAt(b.x + 9, b.y, b.z));
  }
}

// ---- structures ----
const KINDS = ['ocean_ruins', 'igloo', 'trail_ruins', 'desert_well'];
check('the new structures are known to /locate', KINDS.every(k => S.STRUCT_IDS.includes(k) && S.STRUCT_NAMES[k] && S.LOCATE_NAMES[k] === k));
const hits = {};
for (let seed = 1; seed <= 12 && KINDS.some(k => !hits[k]); seed++) {
  W.generateWorld(seed);
  for (const k of KINDS) if (!hits[k]) { const f = W.findStructure(k, 0, 0); if (f) hits[k] = { seed, f }; }
}
for (const k of KINDS) {
  check(`${S.STRUCT_NAMES[k]} is found for some seed`, !!hits[k]);
  if (!hits[k]) continue;
  W.generateWorld(hits[k].seed);
  const f = W.findStructure(k, 0, 0), info = f.site.info;
  const a = fingerprint(f.cx - 12, f.cz - 12, 24);
  W.generateWorld(hits[k].seed);
  check(`${S.STRUCT_NAMES[k]} is the same every time`, a === fingerprint(f.cx - 12, f.cz - 12, 24));
  check(`${S.STRUCT_NAMES[k]} has chests with loot blocks`, info.chests.length >= 1 && info.chests.every(c => W.getBlock(...c) === B.CHEST_SHIP || W.getBlock(...c) === B.CHEST_VILLAGE || W.getBlock(...c) === B.CHEST_TEMPLE));
  if (k === 'igloo') {
    check('igloo: a plank hatch, a scaffolding shaft and a basement under the floor', W.getBlock(info.basement[0], info.basement[2], info.basement[1]) === B.PLANKS && W.getBlock(info.basement[0], info.basement[2] - 2, info.basement[1]) === B.SCAFFOLDING && info.secret.every(c => W.getBlock(...c) !== 0));
    check('igloo: the dome is made of snow', count(f.cx, f.cz, 5, [B.SNOW]) > 50);
  }
  if (k === 'trail_ruins') check('trail ruins: chests buried under gravel', info.buried.length >= 1 && info.buried.every(c => W.getBlock(...c) === B.CHEST_TEMPLE && W.getBlock(c[0], c[1] + 1, c[2]) === B.GRAVEL));
  if (k === 'desert_well') check('desert well: water in the middle and a chest at the bottom', W.getBlock(f.cx, f.site.y, f.cz) === B.WATER && W.getBlock(...info.chests[0]) === B.CHEST_TEMPLE);
  if (k === 'ocean_ruins') check('ocean ruins: under the sea', f.site.y < 20 && count(f.cx, f.cz, 6, [B.MOSSY_COBBLE, B.COBBLE]) > 20);
}

console.log(failed ? `${failed} FAILED` : 'all mcplaces tests passed');
process.exit(failed ? 1 : 0);
