// World-feature tests (Node only): new biomes, caves, volcano, Sky Kingdom, weather. world.js imports Three.js,
// so point THREE_MODULE at a local copy of three.module.js (version 0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/worldgen.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('worldgen tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS } = await import('../blocks.js');
const WB = await import('../worldblocks.js');
const Wx = await import('../weather.js');
const { findRecipe } = await import('../recipes.js');
const { I } = await import('../items.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const fingerprint = (x0, z0, n) => {
  let h = 0;
  for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = 0; y < W.H; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0;
  return h;
};
const census = (x0, z0, n, y0, y1) => {
  const c = {};
  for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = y0; y < y1; y++) { const b = W.getBlock(x, y, z); if (b) c[b] = (c[b] || 0) + 1; }
  return c;
};

// ---- blocks ----
check('new blocks line up with BLOCKS (Cloud and Rainbow are the Places blocks)', B.MYCELIUM === WB.FIRST_ID && BLOCKS[WB.LAST_ID] && BLOCKS[B.MYCELIUM].name === 'Mycelium' && BLOCKS[B.RAINBOW].name === 'Rainbow' && BLOCKS[B.CLOUD].see === true);
check('block ids stay below ITEM_BASE', WB.LAST_ID < 1000, `last id ${WB.LAST_ID}`);
check('copper has four stages', WB.COPPER_STAGES.length === 4 && WB.COPPER_STAGES[0] === B.COPPER_BLOCK && WB.COPPER_STAGES[3] === B.COPPER_OXIDIZED);
check('rainbow recipe works', !!findRecipe([B.TERRA_RED, B.TERRA_ORANGE, B.TERRA_YELLOW, B.CACTUS, B.PACKED_ICE, 0, 0, 0, 0], 3, 'crafting'));
check('raw copper smelts to an ingot', !!findRecipe([I.RAW_COPPER, I.COAL, 0, 0, 0, 0, 0, 0, 0], 3, 'smithing'));

// ---- every new biome turns up for some seed ----
const found = new Set();
for (let seed = 1; seed <= 12 && found.size < W.BIOME.NETHER_WASTES; seed++) {
  W.generateWorld(seed);
  for (let bi = 0; bi < W.BIOME.NETHER_WASTES; bi++) if (!found.has(bi) && W.findBiome(0, 0, bi, 1500)) found.add(bi);
}
W.generateWorld(1);
for (let bi = W.BIOME.NETHER_WASTES; bi < W.BIOME_NAMES.length; bi++) if (W.findNetherBiome(0, 0, bi)) found.add(bi);     // the Nether biomes (see mcplaces.test.mjs)
const missing = W.BIOME_NAMES.filter((n, i) => !found.has(i));
check('every biome is found for some seed', missing.length === 0, missing.join(', '));
check('the first 14 biomes keep their numbers, more follow', W.BIOME_NAMES.length >= 14 && W.BIOME.VOLCANO === 13 && W.BIOME_NAMES[13] === 'Volcano');

// ---- determinism and speed ----
W.generateWorld(7);
const a = fingerprint(-40, -40, 80);
W.generateWorld(7);
check('generation is deterministic', a === fingerprint(-40, -40, 80));
W.generateWorld(8);
check('another seed gives a different world', a !== fingerprint(-40, -40, 80));
W.generateWorld(3);
const t0 = Date.now();
for (let cx = 0; cx < 12; cx++) for (let cz = 0; cz < 12; cz++) W.getBlock(cx * 16, 5, cz * 16);
const ms = Date.now() - t0;
check('144 chunks generate quickly', ms < 4000, `${ms} ms`);

// ---- features ----
W.generateWorld(1);
const v = W.locateVolcano(0, 0);
check('a volcano is found, with lava in its crater and basalt around it', !!v && W.getBlock(v.x, v.y - 1, v.z) === B.LAVA && W.getBlock(v.x + 12, W.surfaceY(v.x + 12, v.z), v.z) === B.BASALT, JSON.stringify(v));
const k = W.locateSkyKingdom(0, 0);
const sky = k ? census(k.x - 45, k.z - 45, 90, 28, 48) : {};
check('a Sky Kingdom is found, with a castle, clouds and a rainbow bridge', !!k && sky[B.STONE_BRICKS] > 50 && sky[B.CLOUD] > 50 && sky[B.RAINBOW] > 10 && sky[B.GRASS] > 100,
  k ? `${k.x},${k.y},${k.z}` : 'none');
check('the castle island is high up (y 34 to 46)', !!k && k.y >= 34 && k.y <= 46);

const caves = new Set();
for (let seed = 1; seed <= 3; seed++) {
  W.generateWorld(seed);
  const c = census(-120, -120, 240, 3, 24);
  for (const id of [B.CRYSTAL_BLUE, B.AMETHYST_BLOCK, B.BUDDING_AMETHYST, B.MOSS, B.GLOW_BERRIES, B.STALAGMITE, B.STALACTITE, B.COPPER_ORE]) if (c[id]) caves.add(id);
}
check('crystal caves, geodes, lush and dripstone caves, and copper ore all generate', caves.size === 8, `${caves.size} of 8`);

// ---- weather ----
const kinds = new Set();
let same = true, differs = false;
for (let d = 0; d < 200; d += 0.25) {
  const w = Wx.scheduledWeather(5, d);
  kinds.add(w);
  if (w !== Wx.scheduledWeather(5, d)) same = false;
  if (w !== Wx.scheduledWeather(6, d)) differs = true;
}
check('weather schedule is deterministic', same && differs);
check('the schedule has clear, rain and thunder', kinds.has('clear') && kinds.has('rain') && kinds.has('thunder'), [...kinds].join(','));
check('weather changes only every few days', (() => { let changes = 0, prev = Wx.scheduledWeather(5, 0); for (let d = 0; d < 60; d += 0.1) { const w = Wx.scheduledWeather(5, d); if (w !== prev) changes++; prev = w; } return changes < 40; })());
check('setWeather takes the four kinds and nothing else', ['clear', 'rain', 'thunder', 'snow'].every(Wx.setWeather) && !Wx.setWeather('hail'));

check('surfaceY works with the decimal position of a mob (bats and parrots ask it every frame)', (() => { const r = [[10.5, 20.25], [-7.9, 3.1], [0.5, 0.5]]; return r.every(([x, z]) => W.surfaceY(x, z) === W.surfaceY(Math.floor(x), Math.floor(z)) && Number.isInteger(W.surfaceY(x, z))); })());

console.log(failed ? `${failed} FAILED` : 'all worldgen tests passed');
process.exit(failed ? 1 : 0);
