// K8 Magic and powers: blocks (Spell Table, Potion Cauldron, Teleport/Summoning circles, Crystal Ball, Wishing Well,
// Fairy Ring, Rune Stones, Enchanted Leaves and the Time Travel portal). Ids follow on from the Material Forge (README, Ids):
// change FIRST_ID only. No imports, so tests can load it alone. blocks.js adds these to B, BLOCKS, TILE_NAMES and the painter.

export const FIRST_ID = 465;
const FLAT = { solid: false, pick: true, shape: 'box', box: [[0, 0, 0, 1, 0.0625, 1]] };
const LIST = [
  ['SPELL_TABLE', { name: 'Spell Table', hard: 2, top: 'k8_spell_top', side: 'k8_spell_side', bottom: 'k8_spell_side' }],
  ['POTION_CAULDRON', { name: 'Potion Cauldron', hard: 2, top: 'k8_cauldron_top', side: 'k8_cauldron_side', bottom: 'k8_cauldron_side' }],
  ['TELEPORT_CIRCLE', { name: 'Teleport Circle', hard: 0.5, all: 'k8_tele', mesh: 'glow', ...FLAT }],
  ['SUMMON_CIRCLE', { name: 'Summoning Circle', hard: 0.5, all: 'k8_summon', mesh: 'glow', ...FLAT }],
  ['CRYSTAL_BALL', { name: 'Crystal Ball', hard: 0.5, all: 'k8_ball', mesh: 'glow', solid: false, pick: true, shape: 'box', box: [[0.25, 0, 0.25, 0.75, 0.5, 0.75]] }],
  ['WISHING_WELL', { name: 'Wishing Well', hard: 2, top: 'k8_well_top', side: 'k8_well_side', bottom: 'k8_well_side' }],
  ['FAIRY_RING', { name: 'Fairy Ring', hard: 0.2, all: 'k8_fairy', ...FLAT }],
  ['RUNE_SPEED', { name: 'Speed Rune Stone', hard: 1.5, all: 'k8_rune_speed', mesh: 'glow' }],
  ['RUNE_REGEN', { name: 'Healing Rune Stone', hard: 1.5, all: 'k8_rune_regen', mesh: 'glow' }],
  ['RUNE_JUMP', { name: 'Jump Rune Stone', hard: 1.5, all: 'k8_rune_jump', mesh: 'glow' }],
  ['ENCHANTED_LEAVES', { name: 'Enchanted Leaves', hard: 0.2, all: 'k8_ench_leaves', mesh: 'glow' }],
  ['TIME_FRAME', { name: 'Time Portal Frame', hard: 3, all: 'k8_time_frame' }],
  ['TIME_PORTAL', { name: 'Time Portal', solid: false, hard: 0, all: 'k8_time_portal', mesh: 'portal' }],
];
export const K8_B = {};
export const K8_BLOCKS = [];
LIST.forEach(([key, def], i) => { K8_B[key] = FIRST_ID + i; K8_BLOCKS.push(def); });
export const K8_LAST_ID = FIRST_ID + LIST.length - 1;
export const K8_NEEDS = { [K8_B.SPELL_TABLE]: 1, [K8_B.POTION_CAULDRON]: 1, [K8_B.WISHING_WELL]: 1, [K8_B.TIME_FRAME]: 1 };   // fast with a pickaxe

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hot = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r;
const ringAt = (x, y, r0, r1) => { const d = Math.hypot(x - 7.5, y - 7.5); return d >= r0 && d <= r1; };
const frame = (rim, mid, gem) => (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? rgb(rim) : hot(x, y, 7.5, 7.5, 3.5) ? rgb(gem) : rgb(mid));
const swirl = (a, b) => (x, y) => ((x + y) % 5 < 2 ? rgb(a) : rgb(b));
// A stone block with a glowing glyph (a plus, a heart-ish diamond or an arrow).
const rune = (glow, glyph) => (x, y, r) => {
  const on = glyph === 'plus' ? (Math.abs(x - 7.5) < 1.6 && Math.abs(y - 7.5) < 5) || (Math.abs(y - 7.5) < 1.6 && Math.abs(x - 7.5) < 5)
    : glyph === 'arrow' ? (Math.abs(x - 7.5) < 1.5 && y > 4 && y < 12) || (y >= 3 && y <= 7 && Math.abs(x - 7.5) < 8 - y)
    : Math.abs(x - 7.5) + Math.abs(y - 7.5) < 5 && Math.abs(x - 7.5) + Math.abs(y - 7.5) > 2.5;
  return on ? rgb(glow) : r() < 0.2 ? rgb('#6a6a78') : rgb('#52525e');
};
export const K8_TILES = {
  k8_spell_top: (x, y) => (ringAt(x, y, 4.5, 6) ? rgb('#ffd24a') : hot(x, y, 7.5, 7.5, 2) ? rgb('#c9a0ff') : (x < 2 || y < 2 || x > 13 || y > 13) ? rgb('#3a1e5a') : rgb('#5a2e8a')),
  k8_spell_side: (x, y, r) => (y < 3 ? rgb('#7a50b8') : r() < 0.08 ? rgb('#ffe9a0') : rgb('#3a1e5a')),
  k8_cauldron_top: (x, y) => (hot(x, y, 7.5, 7.5, 5.5) ? ((x * 3 + y) % 5 === 0 ? rgb('#b8ff80') : rgb('#5acf4a')) : rgb('#25252c')),
  k8_cauldron_side: (x, y, r) => (y < 3 ? rgb('#3a3a44') : r() < 0.1 ? rgb('#4a4a56') : rgb('#25252c')),
  k8_tele: (x, y) => (ringAt(x, y, 5.5, 7) ? rgb('#8fd8ff') : ringAt(x, y, 2.5, 3.5) ? rgb('#c9a0ff') : hot(x, y, 7.5, 7.5, 1.2) ? rgb('#ffffff') : rgb('#3a3a6a')),
  k8_summon: (x, y) => (ringAt(x, y, 5.5, 7) ? rgb('#ff7a3a') : (Math.abs(x - 7.5) < 0.9 || Math.abs(y - 7.5) < 0.9 || Math.abs(x - y) < 0.9) && hot(x, y, 7.5, 7.5, 5.5) ? rgb('#ffd24a') : rgb('#3a1e1e')),
  k8_ball: (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d > 7 ? rgb('#3a2a5a') : (x < 6 && y < 6 && d > 2) ? rgb('#ffffff') : d < 4 ? rgb('#c08aff') : rgb('#7a5ae0'); },
  k8_well_top: (x, y) => (x < 3 || y < 3 || x > 12 || y > 12 ? rgb('#8a8a92') : (x + y) % 4 === 0 ? rgb('#8fd8ff') : rgb('#3a7ae0')),
  k8_well_side: (x, y, r) => ((x + (y >> 2) * 4) % 8 === 0 || y % 4 === 3 ? rgb('#6a6a72') : r() < 0.15 ? rgb('#5a8a4a') : rgb('#8a8a92')),
  k8_fairy: (x, y, r) => {
    const a = Math.atan2(y - 7.5, x - 7.5), d = Math.hypot(x - 7.5, y - 7.5);
    const spot = d > 5 && d < 7.6 && Math.abs(((a / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) < 0.22;     // eight mushrooms on a circle
    return spot ? (d < 6.2 ? rgb('#ffffff') : rgb('#d0302a')) : r() < 0.2 ? rgb('#4aa83a') : rgb('#5cc04a');
  },
  k8_rune_speed: rune('#5ee6ff', 'arrow'),
  k8_rune_regen: rune('#ff6ab8', 'plus'),
  k8_rune_jump: rune('#7aff5a', 'diamond'),
  k8_ench_leaves: (x, y, r) => (r() < 0.12 ? rgb('#fff6a0') : (x + y * 2) % 7 === 0 ? rgb('#b080ff') : r() < 0.5 ? rgb('#3ac8a8') : rgb('#2aa890')),
  k8_time_frame: frame('#4a3a1e', '#b88a3a', '#e8ffd0'),
  k8_time_portal: swirl('#ffe9a0', '#5a9a3a'),
};
export const K8_TILE_NAMES = Object.keys(K8_TILES);
export const K8_COLORS = {
  k8_spell_top: '#5a2e8a', k8_spell_side: '#3a1e5a', k8_cauldron_top: '#5acf4a', k8_cauldron_side: '#25252c', k8_tele: '#8fd8ff', k8_summon: '#ff7a3a',
  k8_ball: '#7a5ae0', k8_well_top: '#3a7ae0', k8_well_side: '#8a8a92', k8_fairy: '#5cc04a', k8_rune_speed: '#52525e', k8_rune_regen: '#52525e',
  k8_rune_jump: '#52525e', k8_ench_leaves: '#2aa890', k8_time_frame: '#b88a3a', k8_time_portal: '#b8c070',
};
export function paintK8Tile(ctx, ox, oy, name, r) {
  const fn = K8_TILES[name];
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
