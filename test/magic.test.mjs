// Magic tests (Node only): recipes, the Wizard Tower, jokes and blueprint shapes. world.js imports Three.js, so
// point THREE_MODULE at a local three.module.js (version 0.160.0):
//   THREE_MODULE=/path/to/three.module.js node test/magic.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('magic tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS } = await import('../blocks.js');
const { I } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const M = await import('../magic.js');
const BP = await import('../blueprint.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const fingerprint = (x0, z0, n) => {
  let h = 0;
  for (let x = x0; x < x0 + n; x++) for (let z = z0; z < z0 + n; z++) for (let y = 0; y < W.H; y++) h = (Math.imul(h, 31) + W.getBlock(x, y, z)) | 0;
  return h;
};

// ---- recipes ----
// grid rows: E C . / . S . / . S .
const grid = e => [e, I.CRYSTAL, 0, 0, I.STICK, 0, 0, I.STICK, 0];
check('fire wand recipe', findRecipe(grid(I.BLAZE_POWDER), 3, 'crafting')?.out[0] === I.FIRE_WAND);
check('ice wand recipe', findRecipe(grid(B.SNOW), 3, 'crafting')?.out[0] === I.ICE_WAND);
check('healing wand recipe', findRecipe(grid(B.GLOWSTONE), 3, 'crafting')?.out[0] === I.HEAL_WAND);
check('wand recipe needs the crystal', !findRecipe([B.SNOW, I.COAL, 0, 0, I.STICK, 0, 0, I.STICK, 0], 3, 'crafting'));
check('joke book recipe (hand)', findRecipe([B.BOOKSHELF, B.PLANKS, 0, 0], 2, 'hand')?.out[0] === I.JOKE_BOOK);
check('blueprint recipe (cartography)', findRecipe([I.COAL, B.PLANKS, B.PLANKS, 0, 0, 0, 0, 0, 0], 3, 'cartography')?.out[0] === I.BLUEPRINT);
check('items have names', [I.CRYSTAL, I.FIRE_WAND, I.BOOK_NIGHT, I.BLUEPRINT].every(id => typeof id === 'number'));
check('new block ids are in order', B.PURPLE_ROOF === B.CRYSTAL_ORE + 1 && B.WIZARD_CHEST === B.CRYSTAL_ORE + 2 && BLOCKS[B.WIZARD_CHEST].name === 'Wizard Chest');
check('wands do not stack', M.UNSTACKABLE.has(I.FIRE_WAND) && M.UNSTACKABLE.has(I.ICE_WAND) && M.UNSTACKABLE.has(I.HEAL_WAND));

// ---- tower loot ----
const loot = M.towerLoot(n => (n * 0.37) % 1);
check('tower loot: crystals, a wand and spell books', loot.some(l => l[0] === I.CRYSTAL && l[1] >= 3)
  && loot.some(l => M.WANDS[l[0]]) && loot.filter(l => M.SPELLS[l[0]]).length === 2);

// ---- jokes ----
{
  const next = M.makeJokeBag(Math.random);
  const first = Array.from({ length: M.JOKES.length }, next);
  check('at least 30 jokes', M.JOKES.length >= 30, `(${M.JOKES.length})`);
  check('jokes are all different', new Set(M.JOKES).size === M.JOKES.length);
  check('no repeats until every joke is used', new Set(first).size === M.JOKES.length);
  check('then it starts again', M.JOKES.includes(next()));
}

// ---- wizard tower ----
W.generateWorld(1);
const t = W.findWizardTower(0, 0);
check('wizard tower found for seed 1', !!t, JSON.stringify(t));
if (t) {
  const door = W.towerDoorSpot(t), chest = W.towerChestSpot(t);
  const a = fingerprint(t.x - 8, t.z - 8, 17);
  W.generateWorld(1);
  check('same tower every time', JSON.stringify(W.findWizardTower(0, 0)) === JSON.stringify(t) && a === fingerprint(t.x - 8, t.z - 8, 17));
  check('tower fits in the world', t.h + 22 < W.H, `(top ${t.h + 22})`);
  check('chest is in the top room', W.getBlock(chest.x, chest.y, chest.z) === B.WIZARD_CHEST);
  check('purple roof and bookshelves', W.getBlock(t.x, t.h + 17, t.z) === B.PURPLE_ROOF && W.getBlock(t.x, t.h + 5, t.z) === B.BOOKSHELF);
  check('stone brick walls', W.getBlock(t.x + 4, t.h + 5, t.z + 1) !== B.AIR);
  check('the door is open', W.getBlock(door.x + 1, door.y, door.z) === B.AIR && W.getBlock(door.x + 1, door.y + 1, door.z) === B.AIR);

  // a walking route from outside the door to the chest's room: steps up of at most 1, down of at most 3
  const key = (x, y, z) => `${x},${y},${z}`;
  const start = [door.x, door.y, door.z];
  const seen = new Set([key(...start)]), todo = [start];
  let top = false;
  for (let i = 0; i < todo.length && !top; i++) {
    const [x, py, z] = todo[i];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let dy = 1; dy >= -3; dy--) {
        const ny = py + dy;
        if (!W.standableAt(x + dx, ny, z + dz) || seen.has(key(x + dx, ny, z + dz))) continue;
        seen.add(key(x + dx, ny, z + dz));
        todo.push([x + dx, ny, z + dz]);
        if (ny === chest.y && Math.abs(x + dx - chest.x) <= 1 && Math.abs(z + dz - chest.z) <= 1) top = true;
        break;
      }
    }
  }
  check('you can climb from the door to the chest', top, `(${seen.size} spots)`);
  // and by real physics: a player body that walks the stair ring, jumping when it bumps a step
  const { Vector3 } = await import('three');
  const body = { pos: new Vector3(t.x - 6.5, t.h + 3, t.z + 0.5), vel: new Vector3(), half: 0.3, height: 1.8, onGround: false, bumpX: false, bumpZ: false };
  const ring = W.TOWER_RING.slice(0, 12).map(([a, b]) => [t.x + a + 0.5, t.z + b + 0.5]);
  const path = [[t.x - 3.5, t.z + 0.5], [t.x - 2.5, t.z - 1.5], ...ring, [t.x - 2.5, t.z + 2.5]];
  let step = 0, time = 0;
  while (step < path.length && time < 60) {
    const dx = path[step][0] - body.pos.x, dz = path[step][1] - body.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.25) { step++; continue; }
    body.vel.x = dx / d * 5.5; body.vel.z = dz / d * 5.5;
    body.vel.y -= 28 / 60;
    if (body.onGround && (body.bumpX || body.bumpZ)) body.vel.y = 9;
    W.moveBody(body, 1 / 60);
    if (body.onGround && body.vel.y < 0) body.vel.y = 0;
    time += 1 / 60;
  }
  check('a walking player reaches the top room', step === path.length && body.pos.y >= t.h + 14, `(y ${body.pos.y.toFixed(1)}, ${time.toFixed(1)} s)`);
  W.generateWorld(2);
  check('another seed gives another tower', JSON.stringify(W.findWizardTower(0, 0)) !== JSON.stringify(t));
  W.generateWorld(1, { structures: false });
  check('no towers when structures are off', W.findWizardTower(0, 0) === null);
}

// ---- crystal ore ----
W.generateWorld(1);
let ore = 0, below = true;
for (let x = -64; x < 64; x++) for (let z = -64; z < 64; z++) for (let y = 0; y < W.H; y++) {
  if (W.getBlock(x, y, z) === B.CRYSTAL_ORE) { ore++; if (y >= 15) below = false; }
}
check('crystal ore is rare, and only low down', ore > 0 && ore < 1500 && below, `(${ore})`);

// ---- blueprints ----
BP.DESIGNS.forEach((d, i) => {
  const cells = BP.houseCells(i, [0, 0], 0, [0, 1]);
  const keys = new Set(cells.map(c => c.join(',')));
  const ys = cells.map(c => c[1]), us = cells.map(c => c[0]), vs = cells.map(c => c[2]);
  check(`${d.name}: no doubled cells, 90 to 150 blocks`, keys.size === cells.length && cells.length >= 90 && cells.length <= 150, `(${cells.length})`);
  check(`${d.name}: 5 high, at most 7 x 7`, Math.max(...ys) === 4 && Math.max(...us) - Math.min(...us) <= 6 && Math.max(...vs) - Math.min(...vs) <= 6);
  check(`${d.name}: door gap in front`, !keys.has('0,0,0') && !keys.has('0,1,0') && keys.has('0,2,0'));
  check(`${d.name}: a roof over the middle`, keys.has('0,4,3'));
});
{
  const f = BP.facingFromYaw(0);
  check('yaw 0 faces -z, and the door is nearest the player', f[0] === 0 && f[1] === -1);
  const cells = BP.houseCells(0, [10, 10], 5, f);
  check('house stands away from the player', cells.every(c => c[2] <= 10) && cells.some(c => c[2] === 4));
  const e = BP.facingFromYaw(-Math.PI / 2);
  check('facing east', e[0] === 1 && e[1] === 0);
}

console.log(failed ? `${failed} FAILED` : 'all magic tests passed');
process.exit(failed ? 1 : 0);
