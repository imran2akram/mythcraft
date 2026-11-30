// Legends tests (Node only): Ice Dragon lair, pirate ship, goblin shop, haunted house, slime arena, the Moon and its portal.
// world.js imports Three.js, so point THREE_MODULE at a local copy of three.module.js (version 0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/legends.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('legends tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS } = await import('../blocks.js');
const { I, itemName } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const { LEGEND_IDS, rot } = await import('../legends.js');
const L = await import('../legendmobs.js');
const { MOON_BASE_R, MOON_GRAVITY } = await import('../moon.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const fingerprint = (x0, z0, n) => {
  let h = 0;
  for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = 0; y < W.H; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0;
  return h;
};
const count = (x0, z0, n, id) => {
  let c = 0;
  for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = 0; y < W.H; y++) if (W.getBlock(x, y, z) === id) c++;
  return c;
};

// ---- ids ----
check('Legends blocks follow the world-feature blocks (177 and up, one each)', B.MOON_ROCK === 177 && B.SHIP_CANNON === 186 && BLOCKS[B.SHIP_CANNON].name === 'Ship Cannon');
check('Legends items are 1098 to 1100', I.ICE_DRAGON_SCALE === 1098 && I.SLIME_CROWN === 1100 && itemName(I.MOON_CHEESE) === 'Moon Cheese');

// ---- placement is deterministic ----
const sites = seed => {
  W.generateWorld(seed);
  return Object.fromEntries(LEGEND_IDS.map(k => { const s = W.findLegend(k, 0, 0); return [k, s && `${s.x},${s.y},${s.z}`]; }));
};
const a = sites(1), b = sites(1);
check('same seed gives the same sites', JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a));
check('another seed gives other sites', JSON.stringify(a) !== JSON.stringify(sites(2)));
for (const k of LEGEND_IDS) {
  let found = null;
  for (let seed = 1; seed <= 12 && !found; seed++) { W.generateWorld(seed); found = W.findLegend(k, 0, 0); }
  check(`${k} exists for some seed`, !!found);
}
W.generateWorld(1, { structures: false });
check('no legends when Generate Structures is off', LEGEND_IDS.every(k => W.findLegend(k, 0, 0) === null));
W.generateWorld(1, { type: 'flat' });
check('no legends in Superflat', LEGEND_IDS.every(k => W.findLegend(k, 0, 0) === null));

// ---- each place is built, with its chest ----
function inSomeWorld(kind, fn) {
  for (let seed = 1; seed <= 8; seed++) {
    W.generateWorld(seed);
    const s = W.findLegend(kind, 0, 0);
    if (s) return fn(s, seed);
  }
  return false;
}
inSomeWorld('ice_dragon', s => {
  const c = s.chests[0];
  check('ice lair: Lair Chest on the plateau', W.getBlock(...c) === B.LAIR_CHEST && W.legendChestAt(...c).kind === 'ice_dragon');
  check('ice lair: made of ice and snow', count(s.x - 14, s.z - 14, 28, B.PACKED_ICE) > 100 && count(s.x - 14, s.z - 14, 28, B.ICE) > 10);
  check('ice lair: room for the dragon above', W.getBlock(s.x, s.ty + 6, s.z) === 0 && s.spawn.y < W.H - 1);
});
inSomeWorld('pirate_ship', s => {
  check('ship: 4 cannons', s.cannons.length === 4 && s.cannons.every(c => W.getBlock(c.x, c.y, c.z) === B.SHIP_CANNON));
  check('ship: treasure chest in the hold', W.getBlock(...s.chests[0]) === B.LAIR_CHEST && W.legendChestAt(...s.chests[0]).kind === 'pirate_ship');
  check('ship: black sail and dark planks', count(s.x - 12, s.z - 12, 25, B.BLACK_BLOCK) > 10 && count(s.x - 12, s.z - 12, 25, B.DARK_PLANKS) > 80);
  check('ship: the hold is dry (no water inside)', W.getBlock(s.chests[0][0], s.chests[0][1] + 1, s.chests[0][2]) === 0);
  check('ship: captain and crew stand on the deck', W.isSolid(s.captain.x, s.captain.y - 1, s.captain.z) && s.crew.every(c => W.isSolid(c.x, c.y - 1, c.z)));
  const t = W.findLegend('pirate_ship', s.x, s.z);
  check('ship: sits on open sea', t.x === s.x && W.biomeAt(s.x, s.z) === W.BIOME.OCEAN);
});
inSomeWorld('goblin_shop', s => {
  check('goblin shop: the goblin stands on a brick floor under a roof', W.getBlock(Math.floor(s.goblin.x), s.fy, Math.floor(s.goblin.z)) === B.STONE_BRICKS && W.getBlock(Math.floor(s.goblin.x), s.fy + 5, Math.floor(s.goblin.z)) === B.STONE_BRICKS);
  // walk down the stair: each step is one lower and has room above
  let ok = true;
  for (let i = 0; i < 8; i++) {
    const [dx, dz] = rot(s.dir, i, 0);
    if (!W.isSolid(s.x + dx, s.h - i, s.z + dz) || W.isSolid(s.x + dx, s.h - i + 1, s.z + dz) || W.isSolid(s.x + dx, s.h - i + 2, s.z + dz)) ok = false;
  }
  check('goblin shop: a walkable stair down from the hill', ok);
  check('goblin shop: gems on show', count(s.x - 25, s.z - 25, 50, B.CRYSTAL_BLUE) >= 2);
});
inSomeWorld('haunted_house', s => {
  const c = s.chests[0];
  check('haunted house: chest in the secret room', W.getBlock(...c) === B.MYTHIC_CHEST && W.legendChestAt(...c).kind === 'haunted_house');
  const [dx, dz] = rot(s.dir, 0, 5);
  check('haunted house: a bookshelf hides the secret room', W.getBlock(s.x + dx, s.y0 + 1, s.z + dz) === B.BOOKSHELF && W.getBlock(s.x + dx, s.y0 + 3, s.z + dz) === B.BOOKSHELF);
  const [rx, rz] = rot(s.dir, 0, 6);
  check('haunted house: empty room behind the shelf', W.getBlock(s.x + rx, s.y0 + 1, s.z + rz) === 0 && W.getBlock(s.x + rx, s.y0 + 2, s.z + rz) === 0);
  const [fx, fz] = rot(s.dir, 0, -5);
  check('haunted house: a doorway at the front', W.getBlock(s.x + fx, s.y0 + 1, s.z + fz) === 0 && W.getBlock(s.x + fx, s.y0 + 2, s.z + fz) === 0);
  check('haunted house: dark planks floor', W.getBlock(s.x, s.y0, s.z) === B.DARK_PLANKS && s.ghosts.length >= 3);
});
inSomeWorld('slime_arena', s => {
  check('slime arena: chest on the slope', W.getBlock(...s.chests[0]) === B.LAIR_CHEST && W.legendChestAt(...s.chests[0]).kind === 'slime_arena');
  check('slime arena: a mossy bowl with room for an 8 high slime', W.getBlock(s.x, s.fy, s.z) !== 0 && W.getBlock(s.x, s.fy + 8, s.z) === 0 && count(s.x - 14, s.z - 14, 28, B.MOSS) > 100);
});

// ---- slimes split ----
check('giant slime splits into 2 medium slimes', JSON.stringify(L.splitKinds('giant_slime')) === JSON.stringify(['slime_medium', 'slime_medium']));
check('medium slimes split into 2 small slimes', JSON.stringify(L.splitKinds('slime_medium')) === JSON.stringify(['slime_small', 'slime_small']));
check('small slimes do not split', L.splitKinds('slime_small').length === 0);
check('1 giant + 2 medium + 4 small = 7 slimes in all', L.slimeFamilySize() === 7);
const M = L.LEGEND_MOBS;
check('the slime sizes are 8, 4 and 2 blocks', M.giant_slime.w === 8 && M.giant_slime.h === 8 && M.slime_medium.w === 4 && M.slime_small.w === 2);
check('only the giant slime has a boss bar', M.giant_slime.boss && !M.slime_medium.boss && !M.slime_small.boss);
check('ice dragon: 400 health boss that flies', M.ice_dragon.hp === 400 && M.ice_dragon.boss && M.ice_dragon.fly);
check('friendly mobs cannot be hurt', ['goblin', 'ghost', 'moon_bunny'].every(k => M[k].friendly && M[k].invulnerable));
check('ghosts tell jokes and riddles in turn', L.ghostSay(0).title.includes('joke') && !!L.ghostSay(1).answer);

// ---- the Moon ----
W.generateWorld(7);
W.setDimension('moon');
const m1 = fingerprint(-40, -40, 80);
W.generateWorld(7);
W.setDimension('moon');
check('moon is deterministic', m1 === fingerprint(-40, -40, 80));
W.generateWorld(8);
W.setDimension('moon');
check('another seed gives another moon', m1 !== fingerprint(-40, -40, 80));
W.generateWorld(7);
W.setDimension('moon');
const seen = new Set();
for (let x = -48; x < 48; x++) for (let z = -48; z < 48; z++) for (let y = 0; y < W.H; y++) seen.add(W.getBlock(x, y, z));
check('moon has dust, rock, cheese ore and bedrock', [B.MOON_DUST, B.MOON_ROCK, B.MOON_CHEESE_ORE, B.BEDROCK].every(id => seen.has(id)));
check('moon has no water, grass or trees', !seen.has(B.WATER) && !seen.has(B.GRASS) && !seen.has(B.LEAVES));
let hmin = 99, hmax = 0;
for (let x = -60; x < 60; x += 2) for (let z = -60; z < 60; z += 2) { const y = W.surfaceY(x, z); hmin = Math.min(hmin, y); hmax = Math.max(hmax, y); }
check('moon ground is cratered (heights vary)', hmax - hmin >= 5, `${hmin}..${hmax}`);
const base = W.findMoonBaseNear(0, 0);
check('a Moon Base is found', !!base);
if (base) {
  check('moon base: glass dome and panel floor', count(base.x - 9, base.z - 9, 19, B.GLASS) > 60 && W.getBlock(base.x + 2, base.y, base.z + 1) === B.MOON_PANEL);
  check('moon base: chest inside', W.getBlock(base.chest.x, base.chest.y, base.chest.z) === B.LAIR_CHEST);
  check('moon base: you can walk in through the airlock', [0, 1, 2].every(dy => W.getBlock(base.x + MOON_BASE_R, base.y + 1 + dy % 2, base.z) === 0));
}
check('moon: low gravity is 0.3 times', MOON_GRAVITY === 0.3);
W.setBlockIn('moon', 5, 30, 5, B.MOON_PANEL);
W.generateWorld(7);
W.importBlocks([[5, 30, 5, B.MOON_PANEL]], 'moon');
W.setDimension('moon');
check('moon edits save and load (dimBlocks)', W.getBlock(5, 30, 5) === B.MOON_PANEL && (W.setBlock(6, 30, 6, B.MOON_PANEL), !!W.exportOtherBlocks().moon));

// ---- the Moon portal: 4 x 5 frame of Moon Portal Frames ----
W.generateWorld(1);
const F = B.MOON_PORTAL_FRAME;
const frame = (x, y, z, id, axis = 'x', skip = []) => {
  for (let u = 0; u < 4; u++) for (let v = 0; v < 5; v++) {
    const edge = u === 0 || u === 3 || v === 0 || v === 4;
    const corner = (u === 0 || u === 3) && (v === 0 || v === 4);
    if (!edge || corner || skip.includes(`${u},${v}`)) continue;
    axis === 'x' ? W.setBlock(x + u, y + v, z, id) : W.setBlock(x, y + v, z + u, id);
  }
};
for (let u = -2; u < 8; u++) for (let v = 0; v < 8; v++) for (let w = -2; w < 3; w++) { W.setBlock(100 + u, 30 + v, 100 + w, 0); W.setBlock(100, 30 + v, 100 + u, 0); }
frame(100, 30, 100, F);
const found = W.findPortalFrame(100, 31, 100, F);
check('moon frame: 4 x 5 of Moon Portal Frames is a portal', !!found && found.w === 2 && found.h === 3 && found.cells.length === 6);
check('moon frame: obsidian detection ignores it', W.findPortalFrame(100, 31, 100) === null);
for (let u = 0; u < 4; u++) for (let v = 0; v < 5; v++) W.setBlock(100 + u, 30 + v, 100, 0);
frame(100, 30, 100, F, 'x', ['1,0']);
check('moon frame: a missing block means no portal', W.findPortalFrame(100, 31, 100, F) === null || W.findPortalFrame(102, 31, 100, F) === null);
for (let u = 0; u < 4; u++) for (let v = 0; v < 5; v++) W.setBlock(100 + u, 30 + v, 100, 0);
frame(100, 30, 100, B.OBSIDIAN);
check('moon frame: an obsidian frame is not a moon portal', W.findPortalFrame(101, 30, 100, F) === null && !!W.findPortalFrame(101, 30, 100));
for (let u = 0; u < 4; u++) for (let v = 0; v < 5; v++) W.setBlock(100 + u, 30 + v, 100, 0);
frame(200, 30, 100, F, 'z');
const fz = W.findPortalFrame(200, 30, 101, F);
check('moon frame: works standing the other way round too', !!fz && fz.axis === 'z');
W.buildPortalAt(300, 30, 300, 'x', W.MOON_KIT);
check('moon portal built for arrival: frame, platform and lit inside', W.getBlock(300, 30, 300) === B.MOON_PANEL && W.getBlock(300, 31, 300) === F && W.getBlock(301, 31, 300) === B.MOON_PORTAL);
const pn = W.portalBlocksNear(301, 31, 300, B.MOON_PORTAL);
check('moon portal blocks are found (and the nether ones ignored)', pn.length === 6 && W.portalBlocksNear(301, 31, 300).length === 0);
check('nearest moon portal is found', !!W.findPortalNear(300, 300, 10, B.MOON_PORTAL) && W.findPortalNear(300, 300, 10) === null);

// ---- recipes ----
const frameRecipe = findRecipe([I.IRON_INGOT, I.IRON_INGOT, I.IRON_INGOT, I.AMETHYST_SHARD, I.REDSTONE, I.AMETHYST_SHARD, I.IRON_INGOT, I.IRON_INGOT, I.IRON_INGOT], 3, 'crafting');
check('recipe: iron + amethyst + redstone makes 4 Moon Portal Frames', !!frameRecipe && frameRecipe.out[0] === F && frameRecipe.out[1] === 4);
const crystalRecipe = findRecipe([I.IRON_INGOT, I.IRON_INGOT, I.IRON_INGOT, I.CRYSTAL, I.REDSTONE, I.CRYSTAL, I.IRON_INGOT, I.IRON_INGOT, I.IRON_INGOT], 3, 'crafting');
check('recipe: a Magic Crystal works too', !!crystalRecipe && crystalRecipe.out[0] === F);

console.log(failed ? `${failed} FAILED` : 'all legends tests passed');
process.exit(failed ? 1 : 0);
