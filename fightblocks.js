// Blocks for netherite and fighting: Ancient Debris, the Enchanting Table and the Brewing Stand. No imports.
// Ids come after the world-feature blocks (see README, Ids): change FIRST_ID and nothing else.
export const FIRST_ID = 187;

const LIST = [
  ['ANCIENT_DEBRIS',    { name: 'Ancient Debris', hard: 20, all: 'debris' }],
  ['ENCHANTING_TABLE',  { name: 'Enchanting Table', hard: 4, top: 'ench_top', side: 'ench_side', bottom: 'obsidian' }],
  ['BREWING_STAND',     { name: 'Brewing Stand', hard: 2, top: 'brew_top', side: 'brew_side', bottom: 'brew_top' }],
];
export const FB = {};
export const FIGHT_BLOCKS = [];
LIST.forEach(([key, def], i) => { FB[key] = FIRST_ID + i; FIGHT_BLOCKS.push(def); });

const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const FIGHT_TILES = {
  debris: (x, y, r) => {
    const seam = (x + y * 2) % 9 === 0;
    if (seam) return rgb('#3a2620');
    return r() < 0.18 ? rgb('#8a6a58') : (x >> 2) % 2 === (y >> 2) % 2 ? rgb('#6a4a40') : rgb('#5a3e36');
  },
  ench_top: (x, y) => {
    const border = x < 2 || x > 13 || y < 2 || y > 13;
    if (border) return rgb('#2a1a3a');
    const d = Math.hypot(x - 7.5, y - 7.5);
    return d < 2 ? rgb('#e8d8ff') : d < 5 ? rgb('#a0302a') : rgb('#7a1f1f');         // a red book-cloth top with a glowing middle
  },
  ench_side: (x, y) => {
    if (y < 4) return rgb('#a0302a');
    if (y < 6) return rgb('#2a1a3a');
    if (y > 12) return rgb('#16101e');
    return (x + y) % 5 === 0 ? rgb('#6a4acf') : rgb('#1f1530');                       // obsidian with purple glints
  },
  brew_top: (x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5);
    return d < 3 ? rgb('#e08a1e') : d < 5 ? rgb('#8a8a90') : rgb('#5a5a60');
  },
  brew_side: (x, y) => {
    if (x > 6 && x < 9) return rgb('#e8a030');                                         // the blaze rod
    if (y > 12) return rgb('#7f7f7f');
    return (x === 3 || x === 12) && y > 3 ? rgb('#cfe8f0') : rgb('#4a4a50');          // two glass bottles on a dark stand
  },
};
export const FIGHT_TILE_NAMES = Object.keys(FIGHT_TILES);
export const FIGHT_COLORS = {
  debris: '#6a4a40', ench_top: '#7a1f1f', ench_side: '#1f1530', brew_top: '#6a6a70', brew_side: '#8a8a90',
};

// Paint one tile if it is ours. Returns false for tiles that belong to blocks.js.
export function paintFightTile(ctx, ox, oy, name, r) {
  const fn = FIGHT_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    if (!base) continue;
    const k = 1 + (r() - 0.5) * 0.12;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
