// Boss tests (Node only): hydra heads, and where the Kraken's Lair and Hydra Lair go in the world.
// world.js imports Three.js, so point THREE_MODULE at a local copy of three.module.js (version 0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/bosses.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('boss tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const Bo = await import('../bosses.js');
const W = await import('../world.js');
const { B } = await import('../blocks.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- hydra heads ----
{
  const h = Bo.newHydraHeads();
  check('hydra starts with 3 heads', h.heads.length === 3);
  check('a small hit does not cut a head', !Bo.hydraHit(h, 5) && h.heads.length === 3 && h.regrowT === 0);
  check('a big hit cuts the front head', Bo.hydraHit(h, 100) && h.heads.length === 2 && h.regrowT === 5);
  check('no regrowth before 5 s', Bo.hydraTick(h, 4.9) === 0 && h.heads.length === 2);
  check('two heads grow after 5 s', Bo.hydraTick(h, 0.2) === 2 && h.heads.length === 4 && h.regrowT === 0);
  Bo.hydraHit(h, 100);
  Bo.hydraTick(h, 3);
  Bo.hydraHit(h, 1);                                        // hit during the wait
  check('a hit cancels regrowth', h.regrowT === 0 && Bo.hydraTick(h, 10) === 0 && h.heads.length === 3);
  const g = { heads: [30, 30, 30, 30, 30, 30], regrowT: 0 };
  Bo.hydraHit(g, 100);
  Bo.hydraHit(g, 100); Bo.hydraTick(g, 6);
  check('never more than 7 heads', g.heads.length <= Bo.HYDRA.maxHeads, `(${g.heads.length})`);
  const full = { heads: Array(7).fill(30), regrowT: 0 };
  Bo.hydraHit(full, 100); Bo.hydraTick(full, 6);
  check('grows back to exactly 7', full.heads.length === 7);
  const e = { heads: [10], regrowT: 0 };
  check('last head cut: no heads, still safe to hit', Bo.hydraHit(e, 10) && e.heads.length === 0 && !Bo.hydraHit(e, 5));
  check('bite grows with heads, capped', Bo.hydraBite(3) < Bo.hydraBite(7) && Bo.hydraBite(100) <= 12);
}

// ---- lairs ----
const sig = x => x ? `${x.x},${x.y},${x.z}` : 'none';
let krakens = 0, hydras = 0;
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
  W.generateWorld(seed);
  const k = W.findKrakenLair(0, 0), hy = W.findHydraLair(0, 0);
  if (k) krakens++;
  if (hy) hydras++;
  W.generateWorld(seed);
  check(`seed ${seed}: lairs are deterministic`, sig(k) === sig(W.findKrakenLair(0, 0)) && sig(hy) === sig(W.findHydraLair(0, 0)), `(${sig(k)} | ${sig(hy)})`);
}
check('most seeds have a Kraken lair within reach', krakens >= 6, `(${krakens}/8)`);
check('most seeds have a Hydra lair within reach', hydras >= 6, `(${hydras}/8)`);

W.generateWorld(1);
const k = W.findKrakenLair(0, 0), hy = W.findHydraLair(0, 0);
if (k) {
  check('kraken lair chest is in the middle', W.getBlock(k.x, k.y, k.z) === B.LAIR_CHEST, `(${sig(k)})`);
  check('kraken lair has pillars', W.getBlock(k.x + 6, k.y, k.z) === B.PRISMARINE);
  check('kraken lair is under water', W.getBlock(k.x + 2, k.y + 1, k.z) === B.WATER && W.biomeAt(k.x, k.z) === W.BIOME.OCEAN);
  check('krakenLairWithin sees it', !!W.krakenLairWithin(k.x + 10, k.z, 16) && !W.krakenLairWithin(k.x + 40, k.z, 16));
}
if (hy) {
  check('hydra altar is in the middle', W.getBlock(hy.x, hy.y, hy.z) === B.HYDRA_ALTAR, `(${sig(hy)})`);
  check('hydra lair has a chest and mossy ring', W.getBlock(hy.x + 2, hy.y, hy.z) === B.LAIR_CHEST && W.getBlock(hy.x + 5, hy.y, hy.z) === B.MOSSY_BRICKS && W.getBlock(hy.x + 1, hy.y - 1, hy.z + 1) === B.MOSSY_BRICKS);
}
// Same blocks no matter which chunk is made first.
const fp = (x0, z0, n) => { let h = 0; for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = 0; y < W.H; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0; return h; };
if (k) {
  W.generateWorld(1); const a = fp(k.x - 8, k.z - 8, 17);
  W.generateWorld(1); fp(k.x + 40, k.z + 40, 5); const b = fp(k.x - 8, k.z - 8, 17);
  check('lair blocks do not depend on generation order', a === b);
}

console.log(failed ? `${failed} FAILED` : 'bosses tests OK');
process.exit(failed ? 1 : 0);
