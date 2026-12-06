// Building blocks at play time (buildblocks.js has the data): placing stairs, slabs and doors the right way round,
// opening doors, trapdoors and gates, lighting candles, cooking on a campfire, concrete powder that hardens in water.
// main.js passes a `ctx` of small helpers so this file does not need the game itself:
//   getBlock, setBlock(x, y, z, id), getData, setData(x, y, z, data), spawnItem(id, x, y, z), toast(title, text),
//   smoke(x, y, z), editedBlocksOf(ids), playerPos() -> {x, y, z}
import { B, BLOCKS } from './blocks.js';
import { I } from './items.js';
import { SMELTS, FOODS } from './survival.js';
import { facingOf, POWDER_TO_CONCRETE } from './buildblocks.js';

const COOK_TIME = 6;                 // seconds for one item on a campfire
const POWDERS = Object.keys(POWDER_TO_CONCRETE).map(Number);
const cooking = [];                  // { x, y, z, out, t }
export const clear = () => { cooking.length = 0; };

// Raw food (and potatoes) can be cooked on a campfire.
export const cookResult = id => (id >= 1000 && SMELTS[id] && FOODS[SMELTS[id][0]] ? SMELTS[id][0] : 0);

const NEIGHBOURS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const doorIds = new Set(BLOCKS.map((d, i) => (d && d.shape === 'door' ? i : 0)).filter(Boolean));      // every door block (the Wooden, Glass and Sliding Doors)

// Is there room for this block? (A door needs two free blocks above one another.)
export function canPlace(ctx, x, y, z, id) {
  if (id === B.DOOR) return ctx.getBlock(x, y + 1, z) === 0;
  return true;
}

// Concrete powder next to water turns into concrete. Returns true if it did.
export function hardenAt(ctx, x, y, z) {
  const id = ctx.getBlock(x, y, z);
  const concrete = POWDER_TO_CONCRETE[id];
  if (!concrete) return false;
  for (const [dx, dy, dz] of NEIGHBOURS) {
    if (ctx.getBlock(x + dx, y + dy, z + dz) === B.WATER) { ctx.setBlock(x, y, z, concrete); return true; }
  }
  return false;
}

// A block was just placed by the player. info: { look: {x, z}, top } (top: aimed at the upper half of a block).
export function placed(ctx, x, y, z, id, info) {
  const def = BLOCKS[id];
  if (POWDER_TO_CONCRETE[id]) { hardenAt(ctx, x, y, z); return; }
  if (!def || !def.shape) return;
  const f = facingOf(info.look.x, info.look.z), t = info.top ? 1 : 0;
  switch (def.shape) {
    case 'slab': case 'stairs': ctx.setData(x, y, z, { s: 1, f, t, o: 0, u: 0 }); break;
    case 'trapdoor': ctx.setData(x, y, z, { s: 1, f, t, o: 0, u: 0 }); break;
    case 'gate': ctx.setData(x, y, z, { s: 1, f, t: 0, o: 0, u: 0 }); break;
    case 'door':
      ctx.setData(x, y, z, { s: 1, f, t: 0, o: 0, u: 0 });
      ctx.setBlock(x, y + 1, z, id);
      ctx.setData(x, y + 1, z, { s: 1, f, t: 0, o: 0, u: 1 });
      break;
    default: break;
  }
}

// Open or close a door (both halves), trapdoor or gate.
function toggle(ctx, x, y, z, id) {
  const def = BLOCKS[id];
  const d = ctx.getData(x, y, z) || { s: 1, f: 0, t: 0, o: 0, u: 0 };
  const o = d.o ? 0 : 1;
  ctx.setData(x, y, z, { ...d, o });
  if (def.shape === 'door') {
    const py = d.u ? y - 1 : y + 1;
    if (ctx.getBlock(x, py, z) === id) ctx.setData(x, py, z, { ...(ctx.getData(x, py, z) || d), o });
  }
}

// Right click on a block. Returns true if it did something (so no block is placed).
export function use(ctx, x, y, z, id, held) {
  const def = BLOCKS[id];
  if (def && (def.shape === 'door' || def.shape === 'trapdoor' || def.shape === 'gate')) { toggle(ctx, x, y, z, id); return true; }
  if (id === B.CANDLE && held === I.FLINT_STEEL) { ctx.setBlock(x, y, z, B.CANDLE_LIT); return true; }
  if (id === B.CANDLE_LIT) { ctx.setBlock(x, y, z, B.CANDLE); return true; }     // blow it out
  if (id === B.CAMPFIRE && cookResult(held)) {
    if (cooking.filter(c => c.x === x && c.y === y && c.z === z).length >= 4) { ctx.toast('🔥 Campfire full', 'Wait for the food to cook.'); return true; }
    cooking.push({ x, y, z, out: cookResult(held), t: COOK_TIME });
    ctx.consume();
    ctx.toast('🔥 Cooking', 'It will pop out in a few seconds.');
    return true;
  }
  return false;
}

// A block was broken: the other half of a door goes too (without a second drop).
export function broken(ctx, id, x, y, z) {
  if (!doorIds.has(id)) return;
  for (const dy of [1, -1]) {
    if (ctx.getBlock(x, y + dy, z) !== id) continue;
    const d = ctx.getData(x, y + dy, z);
    if ((dy === 1 && d && d.u === 1) || (dy === -1 && d && d.u !== 1)) ctx.setBlock(x, y + dy, z, 0);
  }
}

// What a lit or "on" block gives back when broken (undefined: nothing special).
export function dropOf(id) {
  if (id === B.REDSTONE_LAMP_ON) return B.REDSTONE_LAMP;
  if (id === B.COPPER_BULB_ON) return B.COPPER_BULB;
  if (id === B.CANDLE_LIT) return B.CANDLE;
  return undefined;
}

let smokeT = 0, powderT = 0;
export function tick(ctx, dt) {
  for (let i = cooking.length - 1; i >= 0; i--) {
    const c = cooking[i];
    c.t -= dt;
    if (c.t > 0) continue;
    cooking.splice(i, 1);
    if (ctx.getBlock(c.x, c.y, c.z) === B.CAMPFIRE) ctx.spawnItem(c.out, c.x + 0.5, c.y + 0.7, c.z + 0.5);
  }
  smokeT += dt;
  if (smokeT >= 0.4) {
    smokeT = 0;
    const p = ctx.playerPos();
    for (const [x, y, z] of ctx.editedBlocksOf([B.CAMPFIRE])) {
      if (Math.abs(x - p.x) < 24 && Math.abs(z - p.z) < 24) ctx.smoke(x + 0.5, y + 0.5, z + 0.5);
    }
  }
  powderT += dt;
  if (powderT >= 1) {
    powderT = 0;
    for (const [x, y, z] of ctx.editedBlocksOf(POWDERS)) hardenAt(ctx, x, y, z);
  }
}
