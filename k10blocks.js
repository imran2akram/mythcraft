// K10 Social and world (ideas 481-500): Mailbox, Shop Counter, Bank, Town Hall, Land Claim, Guild Hall and banners,
// Museum Plinth, Paper Lantern, plus the Newspaper and the Party Hat. Ids, block definitions, items and textures.
// No imports, so tests can load it alone. Ids follow on from K1 (README, Ids): change FIRST_ID / FIRST_ITEM only.
export const FIRST_ID = 505;
export const FIRST_ITEM = 1313;

const KEYS = [
  'MAILBOX', 'SHOP_COUNTER', 'BANK', 'TOWN_HALL', 'LAND_CLAIM', 'GUILD_HALL', 'MUSEUM_PLINTH', 'PAPER_LANTERN',
  'GUILD_BANNER_RED', 'GUILD_BANNER_BLUE', 'GUILD_BANNER_GREEN', 'GUILD_BANNER_GOLD',
];
export const K10_B = {};
KEYS.forEach((k, i) => { K10_B[k] = FIRST_ID + i; });
export const LAST_ID = FIRST_ID + KEYS.length - 1;
export const BANNER_IDS = ['RED', 'BLUE', 'GREEN', 'GOLD'].map(c => K10_B[`GUILD_BANNER_${c}`]);
export const BANNER_NAMES = ['Red', 'Blue', 'Green', 'Gold'];
export const isK10 = id => id >= FIRST_ID && id <= LAST_ID;

export const K10_I = { NEWSPAPER: FIRST_ITEM, PARTY_HAT: FIRST_ITEM + 1 };
export const K10_ITEMS = {
  [K10_I.NEWSPAPER]: { name: 'Newspaper', shape: 'scroll', color: '#e8e4d0' },
  [K10_I.PARTY_HAT]: { name: 'Party Hat', shape: 'crown', color: '#ff5fa8' },
};

const def = (key, d) => ({ key, d });
const banner = (c, tile) => def(`GUILD_BANNER_${c}`, {
  name: `Guild Banner (${c[0] + c.slice(1).toLowerCase()})`, hard: 0.5, solid: false, pick: true, all: tile, shape: 'box',
  box: [[0.45, 0, 0.45, 0.55, 1, 0.55, 'k10_pole'], [0.55, 0.45, 0.47, 0.95, 0.95, 0.53, tile]],
});
const LIST = [
  def('MAILBOX', { name: 'Mailbox', hard: 1.5, top: 'k10_mail_top', side: 'k10_mail_side', bottom: 'k10_mail_top' }),
  def('SHOP_COUNTER', { name: 'Shop Counter', hard: 1.5, top: 'k10_shop_top', side: 'k10_shop_side', bottom: 'k10_shop_top' }),
  def('BANK', { name: 'Bank', hard: 3, top: 'k10_bank_top', side: 'k10_bank_side', bottom: 'k10_bank_top' }),
  def('TOWN_HALL', { name: 'Town Hall', hard: 3, top: 'k10_hall_top', side: 'k10_hall_side', bottom: 'k10_hall_top' }),
  def('LAND_CLAIM', { name: 'Land Claim', hard: 1.5, top: 'k10_claim_top', side: 'k10_claim_side', bottom: 'k10_claim_side' }),
  def('GUILD_HALL', { name: 'Guild Hall', hard: 3, top: 'k10_guild_top', side: 'k10_guild_side', bottom: 'k10_guild_top' }),
  def('MUSEUM_PLINTH', { name: 'Museum Plinth', hard: 2, top: 'k10_plinth_top', side: 'k10_plinth_side', bottom: 'k10_plinth_side' }),
  def('PAPER_LANTERN', {
    name: 'Paper Lantern', hard: 0.4, solid: false, pick: true, all: 'k10_lantern', shape: 'box', mesh: 'glow',
    box: [[0.25, 0.1, 0.25, 0.75, 0.8, 0.75], [0.45, 0.8, 0.45, 0.55, 1, 0.55, 'k10_pole']],
  }),
  banner('RED', 'k10_flag_red'), banner('BLUE', 'k10_flag_blue'), banner('GREEN', 'k10_flag_green'), banner('GOLD', 'k10_flag_gold'),
];
export const K10_BLOCKS = LIST.map(e => e.d);
export const K10_NEEDS = {};         // stone-like blocks want a pickaxe
for (const k of ['BANK', 'TOWN_HALL', 'GUILD_HALL', 'MUSEUM_PLINTH']) K10_NEEDS[K10_B[k]] = 1;

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const box = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const edge = (x, y, n = 1) => x < n || y < n || x > 15 - n || y > 15 - n;
const WOOD = rgb('#b58a4e'), WOOD_D = rgb('#8a6234'), STONE = rgb('#9a9aa2'), STONE_D = rgb('#62626a'), GOLD = rgb('#e8c050');
const flag = c => (x, y) => (y < 1 || y > 14 ? rgb(c.d) : x % 4 === 0 && y % 4 < 2 ? rgb('#fff6d0') : rgb(c.l));
const TILES = {
  k10_mail_top: (x, y) => (edge(x, y) ? rgb('#8a2020') : rgb('#c43a3a')),
  k10_mail_side: (x, y) => (box(x, y, 3, 4, 12, 6) ? rgb('#1c1c20') : box(x, y, 10, 9, 13, 12) ? GOLD : edge(x, y) ? rgb('#8a2020') : rgb('#c43a3a')),
  k10_shop_top: (x, y) => (x % 8 < 4 ? rgb('#f4f4f4') : rgb('#d83a3a')),
  k10_shop_side: (x, y) => (y < 5 ? (x % 8 < 4 ? rgb('#f4f4f4') : rgb('#d83a3a')) : box(x, y, 4, 8, 11, 10) ? GOLD : (y % 5 === 0 ? WOOD_D : WOOD)),
  k10_bank_top: (x, y) => (edge(x, y, 2) ? GOLD : rgb('#4a6a58')),
  k10_bank_side: (x, y) => (y < 3 || y > 12 ? GOLD : box(x, y, 5, 5, 10, 11) ? (Math.abs(x - 7.5) + Math.abs(y - 8) < 3.5 ? GOLD : STONE_D) : (x % 5 === 0 ? STONE_D : STONE)),
  k10_hall_top: (x, y) => (edge(x, y) ? rgb('#5a2a2a') : (x + y) % 6 < 3 ? rgb('#8a3a3a') : rgb('#7a3030')),
  k10_hall_side: (x, y) => (y < 2 ? rgb('#5a2a2a') : box(x, y, 6, 7, 9, 15) ? rgb('#4a2a1a') : box(x, y, 3, 4, 4, 6) || box(x, y, 11, 4, 12, 6) ? GOLD : (y % 4 === 3 ? rgb('#b8a890') : rgb('#d8c8a8'))),
  k10_claim_top: (x, y) => (edge(x, y) ? rgb('#3a7a30') : rgb('#5fb04a')),
  k10_claim_side: (x, y) => (box(x, y, 7, 0, 8, 9) ? WOOD_D : box(x, y, 2, 2, 13, 7) ? rgb('#f0e4b8') : x < 2 || x > 13 ? rgb('#5fb04a') : rgb('#7a5a34')),
  k10_guild_top: (x, y) => (edge(x, y, 2) ? rgb('#3a2a5a') : rgb('#6a4aa0')),
  k10_guild_side: (x, y) => (y < 3 ? rgb('#3a2a5a') : box(x, y, 5, 4, 10, 12) ? (Math.abs(x - 7.5) < 3 - Math.abs(y - 8) * 0.4 ? GOLD : rgb('#3a2a5a')) : (y % 4 === 3 ? rgb('#5a3a90') : rgb('#6a4aa0'))),
  k10_plinth_top: (x, y) => (edge(x, y, 2) ? rgb('#d0d0d8') : (x + y) % 8 < 4 ? rgb('#f0f0f4') : rgb('#e4e4ea')),
  k10_plinth_side: (x, y) => (y < 2 || y > 13 ? rgb('#c0c0c8') : x % 6 === 0 ? rgb('#cfcfd6') : rgb('#ececf0')),
  k10_lantern: (x, y) => (x % 5 === 0 ? rgb('#d8341c') : (x + y) % 6 === 0 ? rgb('#ffe890') : rgb('#ff6a3a')),
  k10_pole: () => WOOD_D,
  k10_flag_red: flag({ d: '#7a1818', l: '#d83a3a' }), k10_flag_blue: flag({ d: '#1a2f7a', l: '#3a6ae0' }),
  k10_flag_green: flag({ d: '#1a5a24', l: '#3ab04a' }), k10_flag_gold: flag({ d: '#8a6a10', l: '#f0c030' }),
};
export const K10_TILE_NAMES = Object.keys(TILES);
export const K10_COLORS = {};
for (const n of K10_TILE_NAMES) K10_COLORS[n] = '#9a9aa4';
Object.assign(K10_COLORS, {
  k10_mail_top: '#c43a3a', k10_mail_side: '#c43a3a', k10_shop_top: '#d83a3a', k10_shop_side: '#b58a4e', k10_bank_top: '#4a6a58', k10_bank_side: '#9a9aa2',
  k10_hall_top: '#8a3a3a', k10_hall_side: '#d8c8a8', k10_claim_top: '#5fb04a', k10_claim_side: '#7a5a34', k10_guild_top: '#6a4aa0', k10_guild_side: '#6a4aa0',
  k10_plinth_top: '#f0f0f4', k10_plinth_side: '#ececf0', k10_lantern: '#ff6a3a', k10_pole: '#8a6234',
  k10_flag_red: '#d83a3a', k10_flag_blue: '#3a6ae0', k10_flag_green: '#3ab04a', k10_flag_gold: '#f0c030',
});

// Paint one tile; transparent pixels (null) are left empty. Returns false for tiles that are not ours.
export function paintK10Tile(ctx, ox, oy, name, r) {
  const fn = TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y);
    if (!base) continue;
    const k = 1 + (r() - 0.5) * 0.08;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
