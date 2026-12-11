// K5 places tests (Node only): the 20 towns and landmarks (theme park, zoo ... haunted mansion): each is found for some seed,
// whole, with its loot chest, the same every time, inside H = 48 and walkable to the chest; the zoo and aquarium have animal pens.
// world.js imports Three.js, so point THREE_MODULE at a local three.module.js (version 0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/k5.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('k5 tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const K = await import('../k5places.js');
const { mythId } = await import('../mythplaces.js');
const { B } = await import('../blocks.js');
const { KINDS } = await import('../animallogic.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const fingerprint = (x0, z0, n) => { let h = 0; for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = 0; y < W.H; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0; return h; };

check('there are 20 places', K.K5_IDS.length === 20 && new Set(K.K5_IDS).size === 20);
check('/locate words find each place and do not steal Mythcraft words', K.K5_IDS.every(id => K.k5Id(id) === id && K.k5Id(id.replace(/_/g, '')) === id && K.K5_WORDS[id].every(w => K.k5Id(w) === id && !mythId(w))));
check('loot is real items for every place', K.K5_IDS.every(id => K.k5Loot(id, 1, 2, 3).length >= 6 && K.k5Loot(id, 1, 2, 3).every(([it, n]) => Number.isInteger(it) && it > 0 && n > 0)) && K.K5_IDS.every(id => !!K.K5_CHEST_TITLE[id]));

// Can you walk from the /locate spot to the chest (jump up 1, drop up to 3)? Another structure can land on a place now and then.
const walks = (s) => {
  const key = (x, y, z) => `${x},${y},${z}`, [cx, cy, cz] = s.chests[0], reach = K.k5Reach(s.kind) + 4;
  const start = [s.loc.x, s.loc.y, s.loc.z], seen = new Set([key(...start)]), todo = [start];
  const away = c => Math.abs(c[0] - cx) + Math.abs(c[2] - cz) + Math.abs(c[1] - cy);
  let n = 0;
  while (todo.length && n++ < 150000) {
    todo.sort((a, b) => away(b) - away(a));
    const [x, y, z] = todo.pop();
    if (Math.abs(x - cx) + Math.abs(z - cz) <= 2 && Math.abs(y - cy) <= 1) return true;
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const ny of [y + 1, y, y - 1, y - 2, y - 3]) {
      const nx = x + ax, nz = z + az;
      if (Math.abs(nx - s.x) > reach + 2 || Math.abs(nz - s.z) > reach + 2) continue;
      if (ny === y + 1 && W.isSolid(x, y + 2, z)) continue;
      if (W.standableAt(nx, ny, nz)) { const k = key(nx, ny, nz); if (!seen.has(k) && ny < W.H - 2) { seen.add(k); todo.push([nx, ny, nz]); } break; }
    }
  }
  return false;
};

const SEEDS = [1, 2, 3, 12345, 777, 31337, 99, 4242, 5, 6];
const found = {};
for (const kind of K.K5_IDS) {
  for (const seed of SEEDS) {
    W.generateWorld(seed);
    const s = W.findK5(kind, 0, 0);
    if (s && W.getBlock(...s.chests[0]) === B.LAIR_CHEST && W.standableAt(s.loc.x, s.loc.y, s.loc.z) && walks(s)) { found[kind] = { seed, s }; break; }
  }
  check(`${kind} is found whole, with a walkable way to its chest`, !!found[kind], found[kind] ? `(seed ${found[kind].seed} at ${found[kind].s.x}, ${found[kind].s.z})` : '');
}

for (const kind of K.K5_IDS) {
  const hit = found[kind];
  if (!hit) continue;
  const enter = () => { W.generateWorld(hit.seed); return W.findK5(kind, 0, 0); };
  const s = enter(), [cx, cy, cz] = s.chests[0];
  check(`${kind} chest is found by the game`, W.k5ChestAt(cx, cy, cz)?.kind === kind);
  const R = K.k5Reach(kind) + 2, a = fingerprint(s.x - R, s.z - R, 2 * R), b = (enter(), fingerprint(s.x - R, s.z - R, 2 * R));
  check(`${kind} is the same every time`, a === b);
  let top = 0;
  for (let x = s.x - R; x <= s.x + R; x += 2) for (let z = s.z - R; z <= s.z + R; z += 2) for (let y = W.H - 1; y > top && y > 30; y--) if (W.getBlock(x, y, z) !== 0) { top = y; break; }
  check(`${kind} stays inside the height limit`, top < W.H, `(highest ${top})`);
  let solid = 0;
  for (let x = s.x - 8; x <= s.x + 8; x++) for (let z = s.z - 8; z <= s.z + 8; z++) for (let y = s.y - 12; y <= s.y + 12; y++) if (W.getBlock(x, y, z) !== 0) solid++;
  check(`${kind} is a real building`, solid > 400, `(${solid} blocks)`);
}

// pens: real animals, inside their boxes, with water animals in water
for (const kind of ['zoo', 'aquarium']) {
  const hit = found[kind];
  if (!hit) continue;
  W.generateWorld(hit.seed);
  const s = W.findK5(kind, 0, 0);
  check(`${kind} has animals in pens`, s.critters.length >= 8 && s.critters.every(c => KINDS[c.kind] && c.x >= c.box.x0 && c.x <= c.box.x1 && c.z >= c.box.z0 && c.z <= c.box.z1));
  check(`${kind} pen sites are listed near the player`, W.k5PensNear(s.x, s.z, 30).some(t => t.id === s.id));
  const c = s.critters.find(k => k.water);
  if (kind === 'aquarium') check('aquarium animals swim in tank water', s.critters.every(k => KINDS[k.kind].water) && s.critters.filter(k => W.getBlock(Math.floor(k.x), Math.floor(k.y), Math.floor(k.z)) === B.WATER).length >= s.critters.length * 0.75);
  else check('zoo animals stand on the pen floor', s.critters.every(k => W.isSolid(Math.floor(k.x), Math.floor(k.y) - 1, Math.floor(k.z)) && !W.isSolid(Math.floor(k.x), Math.floor(k.y), Math.floor(k.z))) && !c);
}
{
  const c = { rec: { pen: { x0: 0, x1: 4, z0: 0, z1: 4, y0: 1, y1: 3, water: true } }, def: { speed: 2 }, half: 0.3, wanderT: 0, wx: 0, wz: 0, wy: 0, yaw: 0, speedNow: 0,
    pos: { x: 2, y: 2, z: 2 }, vel: { set() {} } };
  for (let i = 0; i < 3000; i++) K.penStep(c, 0.1);
  check('penned animals stay in their box', c.pos.x >= 0 && c.pos.x <= 4 && c.pos.z >= 0 && c.pos.z <= 4 && c.pos.y >= 1 && c.pos.y <= 3);
}

if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('k5 tests passed');
