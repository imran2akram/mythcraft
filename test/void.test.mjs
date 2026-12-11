// Void tests (Node only): the one Void Block in the Nether (deterministic, looks like netherrack, Bedrock Pickaxe only), the Void Compass,
// void damage and the Void/Nightmare armour rescue, the 1 -> 64 recipe, armour values and enchanting.
// THREE_MODULE=/path/to/three.module.js node test/void.test.mjs (skipped without it)
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const three = process.env.THREE_MODULE;
if (!three) { console.log('void tests skipped: set THREE_MODULE to a local three.module.js'); process.exit(0); }
const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
register('data:text/javascript,' + encodeURIComponent(hook));

const W = await import('../world.js');
const { B, BLOCKS, UNBREAKABLE } = await import('../blocks.js');
const { I, itemName } = await import('../items.js');
const { findRecipe } = await import('../recipes.js');
const F = await import('../fighting.js');
const MF = await import('../matforge.js');
const TL = await import('../tools.js');
const G = await import('../voidgen.js');
const V = await import('../voidlogic.js');
const { collectRecipes } = await import('../recipebook.js');

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- the one Void Block ----
const countVoid = (cx, cz) => {
  let n = 0;
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
    for (let x = (cx + dx) * 16; x < (cx + dx) * 16 + 16; x++) for (let z = (cz + dz) * 16; z < (cz + dz) * 16 + 16; z++) for (let y = 0; y < W.H; y++) if (W.getBlock(x, y, z) === B.VOID_BLOCK) n++;
  }
  return n;
};
const spot = G.voidSpot(7);
W.generateWorld(7); W.setDimension('nether');
check('exactly one Void Block near the spot, and it is where voidSpot says', W.getBlock(spot.x, spot.y, spot.z) === B.VOID_BLOCK && countVoid(spot.cx, spot.cz) === 1);
let shell = true;
for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) if ((dx || dy || dz) && W.getBlock(spot.x + dx, spot.y + dy, spot.z + dz) !== B.NETHERRACK) shell = false;
check('it is buried in netherrack', shell);
const d = Math.hypot(spot.x, spot.z);
check('it is 190-450 blocks from the Nether origin', d > 180 && d < 460, `(${d.toFixed(0)})`);
W.generateWorld(7); W.setDimension('nether');
check('deterministic from the seed', W.getBlock(spot.x, spot.y, spot.z) === B.VOID_BLOCK && JSON.stringify(G.voidSpot(7)) === JSON.stringify(spot));
check('another seed has another spot', JSON.stringify(G.voidSpot(8)) !== JSON.stringify(spot) && JSON.stringify(G.voidSpot(9)) !== JSON.stringify(G.voidSpot(8)));
W.generateWorld(7);
let overworld = 0;
for (let x = -64; x < 64; x += 2) for (let z = -64; z < 64; z += 2) for (let y = 0; y < 12; y++) if (W.getBlock(x, y, z) === B.VOID_BLOCK) overworld++;
check('no Void Block in the Overworld', overworld === 0);
check('looks exactly like netherrack', BLOCKS[B.VOID_BLOCK].all === BLOCKS[B.NETHERRACK].all && !BLOCKS[B.VOID_BLOCK].top && !BLOCKS[B.VOID_BLOCK].side && BLOCKS[B.VOID_BLOCK].name === 'Void Block');
check('it is unbreakable except for the Bedrock Pickaxe', UNBREAKABLE.has(B.VOID_BLOCK));
const bedrockPick = MF.toolOfStack({ id: MF.PIECE_IDS[5], count: 1, mat: B.BEDROCK });
const stonePick = MF.toolOfStack({ id: MF.PIECE_IDS[5], count: 1, mat: B.STONE });
const nethPick = { kind: 'pickaxe', tier: 5 };
check('Bedrock Pickaxe is tier 6 and breaks it', bedrockPick.tier === 6 && F.canBreakUnbreakable(B.VOID_BLOCK, bedrockPick));
check('other pickaxes (even Netherite) cannot', !F.canBreakUnbreakable(B.VOID_BLOCK, nethPick) && !F.canBreakUnbreakable(B.VOID_BLOCK, stonePick) && !F.canBreakUnbreakable(B.VOID_BLOCK, null) && !F.canBreakUnbreakable(B.VOID_BLOCK, { kind: 'sword', tier: 6, bedrock: true }));
check('Bedrock Pickaxe still breaks Bedrock; Netherite still breaks Bedrock', F.canBreakUnbreakable(B.BEDROCK, bedrockPick) && F.canBreakUnbreakable(B.BEDROCK, nethPick));
W.generateWorld(7); W.setDimension('nether');
check('not mined yet', !W.voidBlockMined());
W.setBlock(spot.x, spot.y, spot.z, 0);
check('mined once the block is gone', W.voidBlockMined());
W.generateWorld(7); W.setDimension('nether');
W.setBlock(spot.x, spot.y, spot.z, B.VOID_BLOCK);
check('a crafted Void Block put back there does not count as mined', !W.voidBlockMined());

// ---- the Void Compass ----
const compassOut = collectRecipes().find(e => e.out[0] === I.VOID_COMPASS);
const needs = compassOut ? compassOut.needs.map(n => itemName(n.ids[0])).sort().join(',') : '';
check('Void Compass is made from Echo Shard, Recovery Compass and Compass', needs === ['Compass', 'Echo Shard', 'Recovery Compass'].sort().join(','), needs);
check('Echo Shard and Recovery Compass can be crafted', !!collectRecipes().find(e => e.out[0] === I.ECHO_SHARD) && !!collectRecipes().find(e => itemName(e.out[0]) === 'Recovery Compass'));
const near = V.compassLine(7, false, 'nether', spot.x - 30, spot.y, spot.z, 0);
check('within 100 blocks it shows the exact coordinates', near.includes(`Void Block at ${spot.x} ${spot.y} ${spot.z}`), near);
const far = V.compassLine(7, false, 'nether', spot.x - 300, spot.y, spot.z, 0);
check('far away: an arrow and a distance, no coordinates', /blocks to the/.test(far) && !far.includes(`${spot.x} ${spot.y}`) && /[⬆↗➡↘⬇↙⬅↖]/.test(far), far);
check('in other dimensions: the void is in the Nether', V.compassLine(7, false, 'overworld', 0, 30, 0, 0).includes('Nether') && V.compassLine(7, false, 'end', 0, 30, 0, 0).includes('Nether'));
check('after it is mined the compass says so', V.compassLine(7, true, 'nether', 0, 30, 0, 0).includes('taken'));
// the arrow turns with where you look: the target is due east of you (yaw 0 looks north), so the arrow is right; turn right and it points up
const east = V.compassLine(7, false, 'nether', spot.x - 50, spot.y, spot.z, 0), eastTurned = V.compassLine(7, false, 'nether', spot.x - 50, spot.y, spot.z, -Math.PI / 2);
check('the arrow follows where you look', east.includes('➡') && eastTurned.includes('⬆'), `${east} / ${eastTurned}`);

// ---- void damage and the armour rescue ----
const st = V.newVoidState();
check('no damage above the void', V.voidStep(st, 0.1, { y: 5, proof: false, active: true }).hurt === 0);
let total = 0, ticks = 0;
for (let t = 0; t < 2.0; t += 0.05) { const r = V.voidStep(st, 0.05, { y: -20, proof: false, active: true }); total += r.hurt; if (r.hurt) ticks++; }
check('in the void: 4 hp every half second', total === 16 && ticks === 4, `(${total} in ${ticks} hits)`);
check('Creative and flying take none', V.voidStep(V.newVoidState(), 0.6, { y: -20, proof: false, active: false }).hurt === 0);
const tier = s => (F.armorOfStack(s) || {}).tier;
const wear = ids => ids.map(id => ({ id, count: 1 }));
const voidSet = wear([I.VOID_HELMET, I.VOID_CHESTPLATE, I.VOID_LEGGINGS, I.VOID_BOOTS]);
const nightSet = wear([I.NIGHTMARE_HELMET, I.NIGHTMARE_CHESTPLATE, I.NIGHTMARE_LEGGINGS, I.NIGHTMARE_BOOTS]);
check('full Void and full Nightmare armour protect', V.voidProof(voidSet, tier) && V.voidProof(nightSet, tier));
check('three pieces, other armour or nothing do not', !V.voidProof([voidSet[0], voidSet[1], voidSet[2], null], tier) && !V.voidProof(wear([I.NETHERITE_HELMET, I.NETHERITE_CHESTPLATE, I.NETHERITE_LEGGINGS, I.NETHERITE_BOOTS]), tier) && !V.voidProof([null, null, null, null], tier));
const ps = V.newVoidState();
let hurt = 0, slow = 0, tele = 0;
for (let t = 0; t < 3.6; t += 0.05) { const r = V.voidStep(ps, 0.05, { y: -20, proof: true, active: true }); hurt += r.hurt; if (r.slowFall) slow++; if (r.teleport) tele++; }
check('protected: no damage, slow fall, one rescue after 3 s', hurt === 0 && slow > 50 && tele === 1);
check('the void ignores armour', F.reduceDamage(4, { points: 22, toughness: 12, protection: 16, src: 'void' }) === 4);
const sp = V.newVoidState(); V.noteSafe(sp, 0.6, { x: 3, y: 30, z: 4 }, true);
check('remembers the last safe spot', sp.safe && sp.safe.y === 30);

// ---- recipes ----
const one = findRecipe([B.VOID_BLOCK, 0, 0, 0], 2, 'hand');
check('1 Void Block makes 64', !!one && one.out[0] === B.VOID_BLOCK && one.out[1] === 64);
check('64 fits one stack; a craft with no room is refused (no item lost)', V.hasRoomFor([{ id: B.VOID_BLOCK, count: 64 }], B.VOID_BLOCK, 64, 64) === false && V.hasRoomFor([null], B.VOID_BLOCK, 64, 64) === true && V.hasRoomFor([{ id: B.VOID_BLOCK, count: 1 }, null], B.VOID_BLOCK, 64, 64));
const ver = collectRecipes().find(e => e.out[0] === B.VOID_BLOCK && e.out[1] === 64);
let made = 0;
const R = await import('../recipebook.js');
const inv = [{ id: B.VOID_BLOCK, count: 1 }, ...Array(35).fill(null)];
const addItem = id => { const s = inv.find(x => x && x.id === id && x.count < 64); if (s) { s.count++; return true; } const e = inv.findIndex(x => !x); if (e < 0) return false; inv[e] = { id, count: 1 }; return true; };
made = R.craftAll(ver, inv, addItem);
const tot = inv.reduce((n, s) => n + (s ? s.count : 0), 0);
check('Recipe Book 1 -> 64 loop stops when the inventory is full and loses nothing', made > 1 && made <= 999 && tot === 1 + 63 * made && tot <= 36 * 64 && inv.every(s => !s || s.count <= 64), `(${made} crafts, ${tot} blocks)`);
check('Void Block is in the Recipe Book', !!ver);
for (const [name, set, mat] of [['Void', voidSet, B.VOID_BLOCK], ['Nightmare', nightSet, B.MAGMA_BLOCK]]) {
  const shapes = [['MMM', 'M.M'], ['M.M', 'MMM', 'MMM'], ['MMM', 'M.M', 'M.M'], ['M.M', 'M.M']];
  const ok = set.every((s, i) => {
    const grid = Array(9).fill(0);
    shapes[i].forEach((row, r) => row.split('').forEach((c, k) => { if (c === 'M') grid[r * 3 + k] = mat; }));
    const rec = findRecipe(grid, 3, 'crafting');
    return rec && rec.out[0] === s.id;
  });
  check(`${name} armour is crafted in the usual shapes`, ok);
}

// ---- armour values and the caps ----
const pts = ids => F.armorPoints(wear(ids)), tough = ids => F.armorToughness(wear(ids));
const nether = [I.NETHERITE_HELMET, I.NETHERITE_CHESTPLATE, I.NETHERITE_LEGGINGS, I.NETHERITE_BOOTS];
const vids = voidSet.map(s => s.id), nids = nightSet.map(s => s.id);
check('Void armour is stronger than netherite (22 vs 20 points)', pts(vids) > pts(nether), `(${pts(vids)} vs ${pts(nether)})`);
check('Nightmare armour is as strong as netherite', pts(nids) === pts(nether) && tough(nids) === tough(nether));
const worst = ids => F.reduceDamage(100, { points: pts(ids), toughness: tough(ids), protection: 16 });
check('Nightmare and netherite never block more than 80%', worst(nids) >= 20 - 1e-9 && worst(nether) >= 20 - 1e-9);
check('Void armour never blocks more than its 85% cap (the Team Battle exception)', worst(vids) >= 15 - 1e-9 && worst(vids) < worst(nids) + 1e-9);
check('armour has a dark colour and wears out', F.armorOf(I.VOID_HELMET).color === 0x3b1659 && F.armorOf(I.NIGHTMARE_HELMET).color === 0x4a0a14 && F.armorOf(I.NIGHTMARE_BOOTS).maxDur > 0);
// ---- enchanting and the anvil ----
for (const id of [...vids, ...nids]) {
  const e = F.enchantsFor(id);
  if (!e.includes('protection') || !e.includes('unbreaking')) check(`${itemName(id)} can be enchanted`, false, e.join(','));
}
check('Void and Nightmare armour can be enchanted (Protection, Unbreaking)', [...vids, ...nids].every(id => { const e = F.enchantsFor(id); return e.includes('protection') && e.includes('unbreaking'); }));
check('boots get Feather Falling', F.enchantsFor(I.VOID_BOOTS).includes('feather_falling') && F.enchantsFor(I.NIGHTMARE_BOOTS).includes('feather_falling'));
check('the Anvil repairs Void with Void Blocks and Nightmare with Magma Blocks', TL.repairMaterial(I.VOID_HELMET) === B.VOID_BLOCK && TL.repairMaterial(I.NIGHTMARE_CHESTPLATE) === B.MAGMA_BLOCK);
const ench = { id: I.VOID_CHESTPLATE, count: 1, ench: { protection: 3 } };
check('an enchanted piece keeps its enchantment through the stack rules', F.enchLevel(ench, 'protection') === 3 && F.armorOfStack(ench).slot === 1);

console.log(failed ? `\n${failed} failed` : '\nall void tests passed');
process.exit(failed ? 1 : 0);
