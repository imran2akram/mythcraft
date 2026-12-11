// Minecraft mobs part 2 tests (Node only): spawn tables and caps, the phantom night counter, the Creaking's freeze rule,
// drops. The rules live in mobs2.js, which needs no Three.js. The biome check compares with world.js when THREE_MODULE is set:
//   THREE_MODULE=/path/to/three.module.js node test/mobs2.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const M = await import('../mobs2.js');
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const base = { dim: 'overworld', biome: M.BIO.PLAINS, night: false, inWater: false, depth: 0, underground: false, zone: false, sleepless: 0 };
const kinds = c => M.spawnTable({ ...base, ...c }).map(([k]) => k);

// ---- spawn tables ----
check('goats in mountains by day', kinds({ biome: M.BIO.MOUNTAINS }).includes('goat') && !kinds({ biome: M.BIO.PLAINS }).includes('goat'));
check('polar bears in snow', kinds({ biome: M.BIO.SNOW }).includes('polar_bear') && !kinds({ biome: M.BIO.DESERT }).includes('polar_bear'));
check('parrots in jungles', kinds({ biome: M.BIO.JUNGLE }).includes('parrot') && !kinds({ biome: M.BIO.JUNGLE, night: true }).includes('parrot'));
check('mooshrooms on mushroom islands only', kinds({ biome: M.BIO.MUSHROOM }).includes('mooshroom') && !kinds({ biome: M.BIO.PLAINS }).includes('mooshroom'));
check('squid and dolphins in deep ocean water', ['squid', 'dolphin'].every(k => kinds({ biome: M.BIO.OCEAN, inWater: true, depth: 6 }).includes(k)) && !kinds({ biome: M.BIO.OCEAN, inWater: true, depth: 1 }).includes('squid'));
check('glow squid come out at night', kinds({ biome: M.BIO.OCEAN, inWater: true, depth: 6, night: true }).includes('glow_squid'));
check('drowned in the ocean at night, not by day', kinds({ biome: M.BIO.OCEAN, inWater: true, depth: 6, night: true }).includes('drowned') && !kinds({ biome: M.BIO.OCEAN, inWater: true, depth: 6 }).includes('drowned'));
check('husks in deserts, strays in snow, at night', kinds({ biome: M.BIO.DESERT, night: true }).includes('husk') && kinds({ biome: M.BIO.SNOW, night: true }).includes('stray') && !kinds({ biome: M.BIO.DESERT }).includes('husk'));
check('witches are rare', M.spawnTable({ ...base, biome: M.BIO.FOREST, night: true }).find(([k]) => k === 'witch')[1] <= 0.1);
check('bats underground, silverfish in mountain caves', kinds({ underground: true }).includes('bat') && kinds({ underground: true, biome: M.BIO.MOUNTAINS }).includes('silverfish') && !kinds({ underground: true }).includes('silverfish'));
check('hoglins in the Nether, endermites in the End', kinds({ dim: 'nether' }).join() === 'hoglin' && kinds({ dim: 'end' }).join() === 'endermite');
check('nothing spawns by the table on the Moon', kinds({ dim: 'moon' }).length === 0);
check('every table kind exists', ['overworld', 'nether', 'end'].every(d => [true, false].every(n => M.spawnTable({ ...base, dim: d, night: n, zone: true, sleepless: 9 }).every(([k]) => M.MOBS2[k] && M.CAPS[k]))));
{                                                       // caps: spawn into a world and never go over any cap
  const counts = {}; let r = 0.37;
  const rnd = () => { r = (r * 9301 + 49297) % 233280 / 233280; return r; };
  const cs = [{ biome: M.BIO.OCEAN, inWater: true, depth: 8, night: true }, { biome: M.BIO.FOREST, night: true, zone: true, sleepless: 9 }, { biome: M.BIO.MOUNTAINS }, { biome: M.BIO.SNOW, night: true }];
  for (let i = 0; i < 4000; i++) { const k = M.pickMob2({ ...base, ...cs[i % cs.length] }, counts, rnd); if (k) counts[k] = (counts[k] || 0) + 1; }
  check('caps are respected', Object.entries(counts).every(([k, n]) => n <= M.CAPS[k]), JSON.stringify(counts));
  check('and the caps are reached', Object.keys(counts).length >= 6);
}

// ---- phantoms: nights without sleeping ----
{
  const s = M.newInsomnia();
  check('no phantoms at the start', M.phantomCap(s) === 0 && !kinds({ night: true, sleepless: s.nights }).includes('phantom'));
  M.endNight(s, false); M.endNight(s, false);
  check('two sleepless nights: still none', M.phantomCap(s) === 0);
  M.endNight(s, false);
  check('three sleepless nights: phantoms', M.phantomCap(s) === 1 && kinds({ night: true, sleepless: s.nights }).includes('phantom') && !kinds({ night: false, sleepless: s.nights }).includes('phantom'));
  for (let i = 0; i < 10; i++) M.endNight(s, false);
  check('phantom cap tops out at 4', M.phantomCap(s) === 4);
  M.sleepNow(s);
  check('sleeping in a bed resets the count', s.nights === 0 && M.phantomCap(s) === 0);
  M.endNight(s, false); M.endNight(s, true);
  check('a slept night starts again at 0', s.nights === 0);
  check('phantoms keep away from mushroom islands', !kinds({ night: true, sleepless: 9, biome: M.BIO.MUSHROOM }).includes('phantom'));
}

// ---- the Creaking ----
{
  const look = { x: 0, z: 1 };                          // looking along +z
  check('creaking in front of you is frozen', !M.creakingMoves(look, 0, -8));          // dx, dz = player - mob: mob is at +z
  check('creaking behind you moves', M.creakingMoves(look, 0, 8));
  check('creaking far off to the side moves', M.creakingMoves(look, -10, 0));
  check('creaking at the edge of view is frozen', !M.creakingMoves(look, -3, -6));
  check('creaking beyond 40 blocks is not watched', M.creakingMoves(look, 0, -50));
  check('it only spawns in its patch of dark forest', kinds({ night: true, zone: true }).includes('creaking') && !kinds({ night: true }).includes('creaking') && !kinds({ zone: true }).includes('creaking'));
  check('zone: forests only, deterministic, a patch (not all, not none)', (() => {
    let n = 0, total = 0;
    for (let x = 0; x < 600; x += 28) for (let z = 0; z < 600; z += 28) { total++; if (M.creakingZone(M.BIO.FOREST, x, z)) n++; if (M.creakingZone(M.BIO.FOREST, x, z) !== M.creakingZone(M.BIO.FOREST, x, z)) return false; if (M.creakingZone(M.BIO.DESERT, x, z)) return false; }
    return n > 0 && n < total;
  })());
  check('a Pale Garden biome works when it exists, and a missing one is fine', M.creakingZone(14, 0, 0, 14) && !M.creakingZone(14, 0, 0, undefined) && !M.creakingZone(M.BIO.PLAINS, 0, 0, null));
}

// ---- parrots and drops ----
M.noteHeard(10, 5, 10, 100);
check('parrots dance near a note block for a few seconds', M.partyNear(12, 5, 10, 103) && !M.partyNear(12, 5, 10, 120) && !M.partyNear(60, 5, 10, 103));
check('drowned can drop a Trident', M.rollDrops2('drowned', () => 0).some(([n]) => n === 'TRIDENT') && !M.rollDrops2('drowned', () => 0.99).some(([n]) => n === 'TRIDENT'));
check('every drop list names real mobs', Object.keys(M.DROPS2).every(k => M.MOBS2[k]));

// ---- the mob list and the biome numbers (needs Three.js) ----
const three = process.env.THREE_MODULE;
if (three) {
  register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`));
  const W = await import('../world.js');
  check('biome numbers match world.js', Object.entries(M.BIO).every(([k, v]) => W.BIOME[k] === v));
  const { MOBS } = await import('../mobs.js');
  check('all part 2 mobs are in the game (for /summon)', M.KEYS2.every(k => MOBS[k]));
  const L = await import('../petlogic.js');
  check('fox, ocelot, strider are pets; the strider walks on lava', ['fox', 'ocelot', 'strider'].every(k => L.KINDS[k]) && L.KINDS.strider.lava && L.KINDS.strider.ride === 'ground');
} else console.log('skip world checks: set THREE_MODULE');
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
