// The Void Block, Void Compass, Echo Shard and Nightmare Armour: ids, definitions, icons. No imports, so tests can load it alone.
// Ids start at block 640 and item 1500 (not at the next free ids), so they do not clash with the other features
// being built in parallel (README, Ids). The merge renumbers them. Blocks 616-639 stay empty (holes in BLOCKS).
export const FIRST_ID = 640;
export const FIRST_ITEM = 1500;

export const VOID_B = { VOID_BLOCK: FIRST_ID };
export const VOID_I = {
  VOID_COMPASS: FIRST_ITEM, ECHO_SHARD: FIRST_ITEM + 1,
  NIGHTMARE_HELMET: FIRST_ITEM + 2, NIGHTMARE_CHESTPLATE: FIRST_ITEM + 3, NIGHTMARE_LEGGINGS: FIRST_ITEM + 4, NIGHTMARE_BOOTS: FIRST_ITEM + 5,
};
// The Void Block looks exactly like Netherrack (same tile), so only the Void Compass gives it away.
export const VOID_BLOCKS = [{ name: 'Void Block', hard: 5, all: 'netherrack' }];
// Bedrock Pickaxe (a Material Forge pickaxe made of Bedrock, tier 6) is the only tool that breaks it.
export const VOID_NEEDS = { [VOID_B.VOID_BLOCK]: 6 };
export const NIGHTMARE_COLOR = '#4a0a14';
const PIECES = ['helmet', 'chestplate', 'leggings', 'boots'];
export const VOID_ITEMS = {
  [VOID_I.VOID_COMPASS]: { name: 'Void Compass', draw: drawVoidCompass },
  [VOID_I.ECHO_SHARD]: { name: 'Echo Shard', shape: 'gem', color: '#2f8f9f' },
};
PIECES.forEach((p, i) => {
  VOID_ITEMS[VOID_I.NIGHTMARE_HELMET + i] = { name: `Nightmare ${p[0].toUpperCase() + p.slice(1)}`, fight: p, color: NIGHTMARE_COLOR };
});

// A dark compass with a purple needle and a few stars.
function drawVoidCompass(g) {
  g.fillStyle = '#1a1030'; g.beginPath(); g.arc(16, 16, 12, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#7a3cd8'; g.lineWidth = 2; g.beginPath(); g.arc(16, 16, 12, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#c79bff'; g.beginPath(); g.moveTo(16, 6); g.lineTo(19, 17); g.lineTo(13, 17); g.closePath(); g.fill();
  g.fillStyle = '#6a4a9a'; g.beginPath(); g.moveTo(16, 26); g.lineTo(19, 17); g.lineTo(13, 17); g.closePath(); g.fill();
  g.fillStyle = '#ffffff';
  for (const [x, y] of [[9, 10], [23, 12], [21, 23], [10, 21]]) g.fillRect(x, y, 1, 1);
}

// Inventory icon of the block (the block itself is drawn as Netherrack): dark purple with star specks.
export function drawVoidBlockIcon(g) {
  const face = (pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); g.fill(); };
  face([[16, 3], [29, 10], [16, 17], [3, 10]], '#2a1a44');
  face([[3, 10], [16, 17], [16, 30], [3, 23]], '#150b24');
  face([[29, 10], [16, 17], [16, 30], [29, 23]], '#1e1034');
  g.fillStyle = '#ffffff';
  for (const [x, y] of [[8, 11], [20, 9], [12, 22], [22, 20], [17, 14], [6, 18]]) g.fillRect(x, y, 1, 1);
}
