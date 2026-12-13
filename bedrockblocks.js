// The Bedrock Dimension: blocks, items and tile painters. No imports, so tests can load it alone.
// Ids: blocks 617-620, items 1472-1477 (1478-1479 are kept free). blocks.js, items.js and fighting.js add these.
export const FIRST_ID = 617;
export const FIRST_ITEM = 1472;

export const BED_B = { BEDROCK_FRAME: FIRST_ID, BEDROCK_PORTAL: FIRST_ID + 1, GLOWING_BEDROCK: FIRST_ID + 2, BEDROCK_BRICKS: FIRST_ID + 3 };
export const BED_BLOCKS = [
  { name: 'Bedrock Portal Frame', hard: 3, all: 'bedrock_frame' },
  { name: 'Bedrock Portal', solid: false, hard: 0, all: 'bedrock_portal', mesh: 'portal' },
  { name: 'Glowing Bedrock', hard: 60, all: 'bedrock_glow', mesh: 'glow' },
  { name: 'Bedrock Bricks', hard: 60, all: 'bedrock_bricks' },
];
// Glowing Bedrock and Bedrock Bricks are as tough as Bedrock itself (a Netherite Pickaxe breaks them); the frame is easy to pick.
export const BED_NEEDS = { [BED_B.BEDROCK_FRAME]: 1 };
export const BED_UNBREAKABLE = [BED_B.GLOWING_BEDROCK, BED_B.BEDROCK_BRICKS];

export const BED_I = {
  BEDROCK_SHARD: FIRST_ITEM, BEDROCK_HELMET: FIRST_ITEM + 1, BEDROCK_CHESTPLATE: FIRST_ITEM + 2, BEDROCK_LEGGINGS: FIRST_ITEM + 3, BEDROCK_BOOTS: FIRST_ITEM + 4, BEDROCK_SWORD: FIRST_ITEM + 5,
  TIME_SHARD: 1484, TIME_MACHINE: 1485,      // the coordinator's extra ids
};
const PIECES = ['helmet', 'chestplate', 'leggings', 'boots'];
export const BEDROCK_COLOR = 0x3a3a3e;
// Armour: better than netherite (3, 8, 6, 3). Never wears out. `set` is the tier name fighting.js uses.
export const BED_ARMOUR = {};
function drawTimeMachine(g) {
  g.fillStyle = '#2b2b30'; g.fillRect(4, 6, 24, 20); g.fillStyle = '#6ae0ff'; g.beginPath(); g.arc(16, 16, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#10222c'; g.fillRect(15, 10, 2, 7); g.fillRect(16, 15, 5, 2);
}
export const BED_ITEMS = {
  [BED_I.TIME_SHARD]: { name: 'Time Shard', shape: 'gem', color: '#6ae0ff' }, [BED_I.TIME_MACHINE]: { name: 'Time Machine', draw: drawTimeMachine }, [BED_I.BEDROCK_SHARD]: { name: 'Bedrock Shard', shape: 'gem', color: '#55555c' }, [BED_I.BEDROCK_SWORD]: { name: 'Bedrock Blade', shape: 'sword', color: '#3a3a3e' } };
PIECES.forEach((p, i) => {
  const id = BED_I.BEDROCK_HELMET + i;
  BED_ARMOUR[id] = { set: 'bedrock', slot: i, points: [4, 9, 7, 4][i], color: BEDROCK_COLOR, knock: 0.15, tough: 4 };
  BED_ITEMS[id] = { name: `Bedrock Armour ${p[0].toUpperCase() + p.slice(1)}`, fight: p, color: '#3a3a3e' };
});
// The Bedrock Blade is a sword of tier 6 (above netherite's 5) that never wears out.
export const BED_SWORD_TOOL = { kind: 'sword', tier: 6, mat: 'netherite', bedrock: true };

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hot = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r;
export const BED_TILES = {
  bedrock_frame: (x, y, r) => (x < 2 || y < 2 || x > 13 || y > 13 ? rgb('#26262a') : hot(x, y, 7.5, 7.5, 3.5) ? rgb('#9a9aa8') : r() < 0.3 ? rgb('#5a5a62') : rgb('#46464c')),
  bedrock_portal: (x, y) => ((x + y) % 5 < 2 ? rgb('#8a8a96') : rgb('#1c1c22')),
  bedrock_glow: (x, y, r) => (r() < 0.12 ? rgb('#ffe9a8') : (x + y * 2) % 6 === 0 ? rgb('#ffcf6a') : r() < 0.4 ? rgb('#d9a43a') : rgb('#b8842a')),
  bedrock_bricks: (x, y, r) => ((y % 8 === 0 || (x + (y >> 3) * 8) % 16 === 0) ? rgb('#1e1e22') : r() < 0.25 ? rgb('#4a4a50') : rgb('#38383d')),
};
export const BED_TILE_NAMES = Object.keys(BED_TILES);
export const BED_COLORS = { bedrock_frame: '#46464c', bedrock_portal: '#55555f', bedrock_glow: '#d9a43a', bedrock_bricks: '#38383d' };
export function paintBedrockTile(ctx, ox, oy, name, r) {
  const fn = BED_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r), k = 1 + (r() - 0.5) * 0.08;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
