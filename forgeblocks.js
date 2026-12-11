// Material Forge: the workstation that turns ANY block into armour or tools (see matforge.js for the rules).
// One block (id 464) and nine generic item ids (one per piece type); the material is stored on the stack as `mat`.
// No imports, so tests can load it alone. Ids follow on from the Coin Store (README, Ids): change FIRST_ID / FIRST_ITEM_ID only.

export const FIRST_ID = 464;
export const FIRST_ITEM_ID = 1299;       // 1298 is the Wireless Remote

export const FORGE_B = { MATERIAL_FORGE: FIRST_ID };
export const FORGE_BLOCKS = [
  { name: 'Material Forge', hard: 3, top: 'forge_top', side: 'forge_side', bottom: 'forge_top' },
];
export const FORGE_NEEDS = { [FORGE_B.MATERIAL_FORGE]: 1 };       // breaks fast with any pickaxe

// Helmet, chestplate, leggings and boots are four in a row (like the other armour); then the five weapons and tools.
const N = FIRST_ITEM_ID;
export const FORGE_I = {
  MAT_HELMET: N, MAT_CHESTPLATE: N + 1, MAT_LEGGINGS: N + 2, MAT_BOOTS: N + 3,
  MAT_SWORD: N + 4, MAT_PICKAXE: N + 5, MAT_AXE: N + 6, MAT_SHOVEL: N + 7, MAT_BATTLE_AXE: N + 8,
};
export const FORGE_LAST_ITEM = FORGE_I.MAT_BATTLE_AXE;

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const box = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
export const FORGE_TILES = {
  forge_top: (x, y) => (box(x, y, 4, 4, 11, 11) ? ((x + y) % 2 ? rgb('#ff9a2a') : rgb('#e0701a')) : box(x, y, 2, 2, 13, 13) ? rgb('#2a2a30') : rgb('#4a4a52')),
  forge_side: (x, y) => (box(x, y, 4, 7, 11, 12) ? rgb('#ffb43a') : box(x, y, 3, 6, 12, 13) ? rgb('#1c1c22') : y < 3 ? rgb('#6a6a74') : rgb('#4a4a52')),
};
export const FORGE_TILE_NAMES = Object.keys(FORGE_TILES);
export const FORGE_COLORS = { forge_top: '#e0701a', forge_side: '#4a4a52' };

export function paintForgeTile(ctx, ox, oy, name, r) {
  const fn = FORGE_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    const k = 1 + (r() - 0.5) * 0.08;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
