// Mythical places tests (Node only). world.js imports Three.js, so point THREE_MODULE at a local copy of
// three.module.js (version 0.160.0):  THREE_MODULE=/path/to/three.module.js node test/places.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('places tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const P = await import('../places.js');
const { B } = await import('../blocks.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const fingerprint = (x0, z0, n, y0 = 0, y1 = W.H) => {
  let h = 0;
  for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = y0; y < y1; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0;
  return h;
};

// ---- every place is found for some fixed seed, within a few thousand blocks ----
const SEEDS = [1, 2, 3, 12345, 777, 31337];
const found = {};
for (const id of P.PLACE_IDS) {
  for (const seed of SEEDS) {
    W.generateWorld(seed);
    const f = W.findPlace(id, 0, 0);
    if (f) { found[id] = { seed, f }; break; }
  }
  check(`${id} is found`, !!found[id], found[id] ? `(seed ${found[id].seed} at ${found[id].f.cx}, ${found[id].f.cz})` : '');
}

// ---- each place has its chest, a spot to stand, and generates the same twice ----
for (const id of P.PLACE_IDS) {
  const hit = found[id];
  if (!hit) continue;
  W.generateWorld(hit.seed);
  const f = W.findPlace(id, 0, 0);
  const p = W.placeOf(id, 0, 0);
  const c = P.chestPos(p);
  check(`${id} has a Mythic Chest`, W.getBlock(c.x, c.y, c.z) === B.MYTHIC_CHEST);
  check(`${id} has room to stand`, W.standableAt(f.x, f.y, f.z), `(${f.x}, ${f.y}, ${f.z})`);
  check(`${id} is announced when you arrive`, W.placeAround(f.x, f.z)?.id === id);
  const a = fingerprint(f.cx - 12, f.cz - 12, 24);
  W.generateWorld(hit.seed);
  check(`${id} is the same every time`, a === fingerprint(f.cx - 12, f.cz - 12, 24));
}

// ---- you can walk from outside to the chest (jumping up 1 block at a time) in every place you can walk to ----
{
  const key = (x, y, z) => `${x},${y},${z}`;
  for (const id of P.PLACE_IDS) {
    const kind = P.placeKind(id);
    if (!found[id] || kind === 'sea' || kind === 'island') continue;          // those two are reached by swimming
    W.generateWorld(found[id].seed);
    const p = W.placeOf(id, 0, 0), d = p.dir, chest = P.chestPos(p);
    // start outside: on the ramp's foot, at the stair's top for Xibalba, or just inside the edge of the ground
    const dist = kind === 'sky' ? P.placeReach(p) - 3 : kind === 'under' ? 22 : kind === 'peak' ? 24 : id === 'labyrinth' ? 21 : 17;
    const sx = p.x + (id === 'labyrinth' ? 0 : d[0] * dist), sz = p.z + (id === 'labyrinth' ? dist : d[1] * dist);
    let start = null;
    for (let y = 46; y >= 1 && !start; y--) if (W.standableAt(sx, y, sz)) start = [sx, y, sz];
    if (!start) { check(`${id} can be walked to the chest`, false, 'no start'); continue; }
    const seen = new Set([key(...start)]), todo = [start];
    const reach = P.placeReach(p) + 3, away = a => Math.abs(a[0] - chest.x) + Math.abs(a[2] - chest.z) + Math.abs(a[1] - chest.y);
    let goal = false, n = 0;
    while (todo.length && !goal && n++ < 60000) {
      todo.sort((a, b) => away(b) - away(a));                                  // closest to the chest last: tried first
      const [x, y, z] = todo.pop();
      if (Math.abs(x - chest.x) + Math.abs(z - chest.z) <= 2 && Math.abs(y - chest.y) <= 1) goal = true;
      for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + ax, nz = z + az;
        for (const ny of [y + 1, y, y - 1, y - 2, y - 3]) {
          const k = key(nx, ny, nz);
          if (seen.has(k) || Math.abs(nx - p.x) > reach || Math.abs(nz - p.z) > reach || !W.standableAt(nx, ny, nz)) continue;
          if (ny === y + 1 && W.isSolid(x, y + 2, z)) continue;                 // no room to jump
          seen.add(k); todo.push([nx, ny, nz]);
          break;
        }
      }
    }
    check(`${id} can be walked to the chest`, goal, `(${seen.size} spots tried)`);
  }
}

// ---- they are far apart, and off in Superflat or without structures ----
W.generateWorld(1);
const centres = P.PLACE_IDS.map(id => W.findPlace(id, 0, 0)).filter(Boolean);
let close = 0;
for (let i = 0; i < centres.length; i++) for (let j = i + 1; j < centres.length; j++) {
  if (Math.hypot(centres[i].cx - centres[j].cx, centres[i].cz - centres[j].cz) < 100) close++;
}
check('places keep apart', close === 0);
W.generateWorld(1, { type: 'flat' });
check('no places in Superflat', P.PLACE_IDS.every(id => W.findPlace(id, 0, 0) === null));
W.generateWorld(1, { structures: false });
check('no places without Generate Structures', P.PLACE_IDS.every(id => W.findPlace(id, 0, 0) === null));

// ---- the Labyrinth: the middle can be walked to from the entrance ----
{
  const hit = found.labyrinth;
  W.generateWorld(hit.seed);
  const p = W.placeOf('labyrinth', 0, 0);
  const open = (dx, dz) => {                         // can a player stand here: floor, then 2 air blocks above
    const x = p.x + dx, z = p.z + dz;
    const solid = W.isSolid, y = p.y + 1;
    return solid(x, y - 1, z) && !solid(x, y, z) && !solid(x, y + 1, z);
  };
  const start = [0, 20];                             // just outside the entrance
  const seen = new Set([start.join(',')]), todo = [start];
  while (todo.length) {
    const [dx, dz] = todo.pop();
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = dx + ax, nz = dz + az, k = `${nx},${nz}`;
      if (Math.abs(nx) > 21 || Math.abs(nz) > 21 || seen.has(k) || !open(nx, nz)) continue;
      seen.add(k); todo.push([nx, nz]);
    }
  }
  check('labyrinth middle is reachable from the entrance', seen.has('1,1') || seen.has('0,1') || seen.has('1,0'));
  let walls = 0;
  for (let dx = -20; dx < 20; dx++) for (let dz = -20; dz < 20; dz++) if (!open(dx, dz)) walls++;
  check('labyrinth is a real maze (many walls, many dead ends)', walls > 400 && seen.size > 200, `(${walls} wall blocks, ${seen.size} open)`);
}

// ---- generation stays cheap ----
{
  W.generateWorld(2);
  const t0 = Date.now();
  for (let cx = 0; cx < 12; cx++) for (let cz = 0; cz < 12; cz++) W.getBlock(cx * 16 + 5, 10, cz * 16 + 5);
  check('144 chunks generate quickly', Date.now() - t0 < 6000, `(${Date.now() - t0} ms)`);
}

console.log(failed ? `${failed} places test(s) FAILED` : 'all places tests passed');
process.exit(failed ? 1 : 0);
