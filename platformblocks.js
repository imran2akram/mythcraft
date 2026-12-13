// The Platform World: blocks and item (ids, definitions, textures). No imports, so tests can load it alone.
// Ids: blocks 621-624, item 1480 (1481-1483 are kept for later). blocks.js and items.js add these.
export const FIRST_ID = 621;
export const FIRST_ITEM = 1480;

export const PLAT_B = { PLATFORM_FRAME: FIRST_ID, PLATFORM_PORTAL: FIRST_ID + 1, GOLD_COIN: FIRST_ID + 2, OOPS_BLOCK: FIRST_ID + 3 };
export const PLAT_I = { PLATFORM_STAR: FIRST_ITEM };

export const PLAT_BLOCKS = [
  { name: 'Platform Portal Frame', hard: 3, all: 'platform_frame' },
  { name: 'Platform Portal', solid: false, hard: 0, all: 'platform_portal', mesh: 'portal' },
  // a little glowing coin you walk into to collect it (platformgame.js)
  { name: 'Gold Coin', hard: 0.1, all: 'platform_coin', mesh: 'glow', solid: false, pick: true, shape: 'box', box: [[0.25, 0.25, 0.25, 0.75, 0.75, 0.75]] },
  // a low strip: touch it and you go back to the last checkpoint (no damage); jump over it (platformgame.js)
  { name: 'Oops Block', hard: 1, all: 'platform_oops', solid: false, pick: true, shape: 'box', box: [[0, 0, 0, 1, 0.45, 1]] },
];
export const PLAT_NEEDS = { [PLAT_B.PLATFORM_FRAME]: 1 };      // fast with a pickaxe, like the other portal frames
export const PLAT_ITEMS = { [PLAT_I.PLATFORM_STAR]: { name: 'Platform Star', shape: 'gem', color: '#ffd23a' } };

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const dist = (x, y) => Math.hypot(x - 7.5, y - 7.5);
const frame = (rim, mid, gem) => (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? rgb(rim) : dist(x, y) < 3.5 ? rgb(gem) : rgb(mid));
export const PLAT_TILES = {
  platform_frame: frame('#1e5ab4', '#ffcf3a', '#ff6aa0'),
  platform_portal: (x, y) => ((x + y) % 5 < 2 ? rgb('#7ae0ff') : rgb('#ff9ad0')),
  platform_coin: (x, y) => {
    const d = dist(x, y);
    if (d > 7) return rgb('#fff3b0');
    if (d > 5.6) return rgb('#b8860b');
    const star = Math.abs(x - 7.5) + Math.abs(y - 7.5) < 3.2 || (Math.abs(x - 7.5) < 0.9 && d < 4.6) || (Math.abs(y - 7.5) < 0.9 && d < 4.6);
    return star ? rgb('#fff6a0') : rgb('#ffd23a');
  },
  platform_oops: (x, y) => (x < 1 || y < 1 || x > 14 || y > 14 ? rgb('#7a1410') : (x + y) % 8 < 4 ? rgb('#ffffff') : rgb('#e0382f')),
};
export const PLAT_TILE_NAMES = Object.keys(PLAT_TILES);
export const PLAT_COLORS = { platform_frame: '#ffcf3a', platform_portal: '#b8b0e8', platform_coin: '#ffd23a', platform_oops: '#e0382f' };
export function paintPlatformTile(ctx, ox, oy, name, r) {
  const fn = PLAT_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    const k = 1 + (r() - 0.5) * 0.06;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
