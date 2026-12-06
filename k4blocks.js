// K4 Creatures: the Fish Bowl, a glass bowl block with a goldfish swimming round inside (k4.js draws the fish).
// Id follows on from the Material Forge (README, Ids): change FIRST_ID and nothing else. No imports, so tests can load it alone.

export const FIRST_ID = 465;

export const K4_B = { FISH_BOWL: FIRST_ID };
export const K4_BLOCKS = [
  { name: 'Fish Bowl', hard: 0.3, all: 'fish_bowl', clear: true },
];
export const K4_NEEDS = {};

// ---------- textures ----------
// Mostly see-through: a glass rim, a blue water line and a shine. Returning no colour leaves the pixel clear.
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const K4_TILES = {
  fish_bowl: (x, y) => {
    const edge = x === 0 || y === 0 || x === 15 || y === 15;
    if (edge) return rgb('#b4dcec');
    if (y >= 6 && x > 0 && x < 15) return (y === 6 ? rgb('#9ad0ff') : null);        // the water line (the rest stays clear so the fish shows)
    if ((x === y && x > 2 && x < 6)) return rgb('#ffffff');
    return null;
  },
};
export const K4_TILE_NAMES = Object.keys(K4_TILES);
export const K4_COLORS = { fish_bowl: '#9ad0ff' };

export function paintK4Tile(ctx, ox, oy, name, r) {
  const fn = K4_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const c = fn(x, y, r);
    if (!c) continue;
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
