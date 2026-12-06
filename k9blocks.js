// K9 Games and fun (ideas 461-480): ids, block definitions, items and textures for pitches, courts, tracks, dance floors, stages and sports gear.
// No imports, so tests can load it alone. Ids follow on from the K1 blocks (README, Ids): change FIRST_ID / FIRST_ITEM only.
export const FIRST_ID = 505;
export const FIRST_ITEM = 1313;

const KEYS = ['DANCE_RED', 'DANCE_BLUE', 'DANCE_GREEN', 'DANCE_YELLOW', 'KARAOKE_STAGE', 'TALENT_STAGE', 'TRACK_TILE', 'BOOST_PAD', 'GOAL_NET', 'TURF', 'COURT_WOOD', 'COURT_BLUE', 'LANE', 'HOOP'];
export const K9_B = {};
KEYS.forEach((k, i) => { K9_B[k] = FIRST_ID + i; });
export const LAST_ID = FIRST_ID + KEYS.length - 1;
export const DANCE_IDS = [K9_B.DANCE_RED, K9_B.DANCE_BLUE, K9_B.DANCE_GREEN, K9_B.DANCE_YELLOW];

export const K9_I = { SPORTS_KIT: FIRST_ITEM, SPORTS_BALL: FIRST_ITEM + 1, GOLF_CLUB: FIRST_ITEM + 2, SLED: FIRST_ITEM + 3, SKIS: FIRST_ITEM + 4, KITE: FIRST_ITEM + 5, PAPER_PLANE: FIRST_ITEM + 6 };
export const LAST_ITEM = K9_I.PAPER_PLANE;

const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const K9_ITEMS = {
  [K9_I.SPORTS_KIT]: { name: 'Sports Kit', draw: g => {
    box(g, '#2a6ab0', 4, 12, 24, 14); box(g, '#1c4a80', 4, 12, 24, 3); box(g, '#e8c050', 14, 16, 4, 3);
    disc(g, '#f4f4f4', 11, 8, 5); disc(g, '#e8761e', 21, 8, 4);
  } },
  [K9_I.SPORTS_BALL]: { name: 'Sports Ball', draw: g => {
    disc(g, '#f4f4f4', 16, 16, 11); g.strokeStyle = '#222'; g.lineWidth = 2; g.beginPath(); g.arc(16, 16, 11, 0, Math.PI * 2); g.stroke();
    disc(g, '#222', 16, 16, 4); box(g, '#222', 15, 5, 2, 5); box(g, '#222', 15, 22, 2, 5); box(g, '#222', 5, 15, 5, 2); box(g, '#222', 22, 15, 5, 2);
  } },
  [K9_I.GOLF_CLUB]: { name: 'Golf Club', draw: g => {
    g.strokeStyle = '#c8c8d0'; g.lineWidth = 2; g.beginPath(); g.moveTo(24, 4); g.lineTo(9, 24); g.stroke();
    box(g, '#6a6a74', 4, 24, 9, 4); disc(g, '#ffffff', 25, 26, 3);
  } },
  [K9_I.SLED]: { name: 'Sled', draw: g => {
    box(g, '#a06a30', 5, 12, 22, 7); box(g, '#d83a3a', 7, 14, 18, 2);
    g.strokeStyle = '#8a8a92'; g.lineWidth = 2; g.beginPath(); g.moveTo(3, 25); g.lineTo(27, 25); g.quadraticCurveTo(30, 25, 29, 20); g.stroke();
    box(g, '#6a4a2a', 8, 19, 2, 6); box(g, '#6a4a2a', 22, 19, 2, 6);
  } },
  [K9_I.SKIS]: { name: 'Skis', draw: g => {
    g.fillStyle = '#3a8ae0'; g.beginPath(); g.moveTo(3, 24); g.lineTo(28, 5); g.lineTo(30, 8); g.lineTo(6, 27); g.closePath(); g.fill();
    g.fillStyle = '#e04a4a'; g.beginPath(); g.moveTo(1, 18); g.lineTo(24, 2); g.lineTo(26, 5); g.lineTo(4, 21); g.closePath(); g.fill();
    box(g, '#222', 13, 14, 5, 3);
  } },
  [K9_I.KITE]: { name: 'Kite', draw: g => {
    g.fillStyle = '#e04a4a'; g.beginPath(); g.moveTo(16, 2); g.lineTo(26, 13); g.lineTo(16, 24); g.lineTo(6, 13); g.closePath(); g.fill();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(16, 2); g.lineTo(26, 13); g.lineTo(16, 13); g.closePath(); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(16, 2); g.lineTo(16, 24); g.moveTo(6, 13); g.lineTo(26, 13); g.stroke();
    g.strokeStyle = '#6a4a2a'; g.beginPath(); g.moveTo(16, 24); g.quadraticCurveTo(10, 28, 14, 31); g.stroke();
  } },
  [K9_I.PAPER_PLANE]: { name: 'Paper Plane', draw: g => {
    g.fillStyle = '#f4f4f4'; g.beginPath(); g.moveTo(2, 14); g.lineTo(30, 4); g.lineTo(22, 26); g.lineTo(15, 18); g.closePath(); g.fill();
    g.fillStyle = '#c8d4e0'; g.beginPath(); g.moveTo(15, 18); g.lineTo(30, 4); g.lineTo(17, 27); g.closePath(); g.fill();
    g.strokeStyle = '#8a98a8'; g.lineWidth = 1; g.beginPath(); g.moveTo(2, 14); g.lineTo(15, 18); g.stroke();
  } },
};

const def = (key, d) => ({ key, d });
const LIST = [
  def('DANCE_RED', { name: 'Dance Floor (red)', hard: 1, all: 'k9_dance_r', mesh: 'glow' }),
  def('DANCE_BLUE', { name: 'Dance Floor (blue)', hard: 1, all: 'k9_dance_b', mesh: 'glow' }),
  def('DANCE_GREEN', { name: 'Dance Floor (green)', hard: 1, all: 'k9_dance_g', mesh: 'glow' }),
  def('DANCE_YELLOW', { name: 'Dance Floor (yellow)', hard: 1, all: 'k9_dance_y', mesh: 'glow' }),
  def('KARAOKE_STAGE', { name: 'Karaoke Stage', hard: 1.5, top: 'k9_karaoke_top', side: 'k9_stage_side', bottom: 'k9_stage_side' }),
  def('TALENT_STAGE', { name: 'Talent Stage', hard: 1.5, top: 'k9_talent_top', side: 'k9_stage_side', bottom: 'k9_stage_side' }),
  def('TRACK_TILE', { name: 'Track Tile', hard: 1, all: 'k9_track' }),
  def('BOOST_PAD', { name: 'Boost Pad', hard: 1, all: 'k9_boost' }),
  def('GOAL_NET', { name: 'Goal Net', hard: 0.4, all: 'k9_net', clear: true }),
  def('TURF', { name: 'Turf', hard: 0.6, all: 'k9_turf' }),
  def('COURT_WOOD', { name: 'Wood Court', hard: 1, all: 'k9_court_wood' }),
  def('COURT_BLUE', { name: 'Tennis Court', hard: 1, all: 'k9_court_blue' }),
  def('LANE', { name: 'Bowling Lane', hard: 1, all: 'k9_lane' }),
  def('HOOP', {
    name: 'Basketball Hoop', hard: 0.6, solid: false, pick: true, all: 'k9_hoop', shape: 'box', clear: true,
    box: [[0.1, 0.8, 0.1, 0.9, 0.9, 0.16], [0.1, 0.8, 0.84, 0.9, 0.9, 0.9], [0.1, 0.8, 0.16, 0.16, 0.9, 0.84], [0.84, 0.8, 0.16, 0.9, 0.9, 0.84]],
  }),
];
export const K9_BLOCKS = LIST.map(e => e.d);

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const edge = (x, y, n = 1) => x < n || y < n || x > 15 - n || y > 15 - n;
const dance = (a, b) => (x, y) => (edge(x, y) ? rgb('#202028') : ((x >> 2) + (y >> 2)) % 2 ? rgb(a) : rgb(b));
const WOOD = rgb('#b58a4e'), WOOD_D = rgb('#8a6234');
const TILES = {
  k9_dance_r: dance('#ff3a5a', '#ff8a9a'), k9_dance_b: dance('#3a6aff', '#8ab0ff'), k9_dance_g: dance('#2ad060', '#8affb0'), k9_dance_y: dance('#ffd020', '#fff090'),
  k9_karaoke_top: (x, y) => (edge(x, y, 2) ? rgb('#7a2a8a') : (x > 6 && x < 9 && y > 3 && y < 9) ? rgb('#303038') : (x > 5 && x < 10 && y > 8 && y < 12) ? rgb('#c0c0c8') : WOOD),
  k9_talent_top: (x, y) => (edge(x, y, 2) ? rgb('#e8c050') : ((x - 7.5) * (x - 7.5) + (y - 7.5) * (y - 7.5) < 14 ? rgb('#ffe060') : rgb('#a01828'))),
  k9_stage_side: (x, y) => (y < 3 ? rgb('#e8c050') : x % 5 === 0 ? rgb('#7a1020') : rgb('#a01828')),
  k9_track: (x, y) => (edge(x, y) ? rgb('#34343a') : (y === 7 || y === 8) && x % 8 < 5 ? rgb('#f0f0f0') : (x * 5 + y * 3) % 7 === 0 ? rgb('#4a4a52') : rgb('#3c3c44')),
  k9_boost: (x, y) => {
    const a = Math.abs(x - 7.5), c = y - 3 - a * 0.6;
    if (edge(x, y)) return rgb('#34343a');
    return (c >= 0 && c < 3) || (c >= 5 && c < 8) ? rgb('#ffd020') : rgb('#3c3c44');
  },
  k9_net: (x, y) => (x % 4 === 0 || y % 4 === 0 ? rgb('#f0f0f0') : null),
  k9_turf: (x, y) => (((y >> 2) % 2) ? ((x * 3 + y * 5) % 6 === 0 ? rgb('#3a9a3a') : rgb('#3ea63e')) : ((x * 3 + y * 5) % 6 === 0 ? rgb('#46b046') : rgb('#4cba4c'))),
  k9_court_wood: (x, y) => (y % 4 === 0 ? WOOD_D : (x + (y >> 2) * 5) % 16 === 0 ? WOOD_D : rgb('#d8a860')),
  k9_court_blue: (x, y) => (edge(x, y) && (x === 0 || y === 0) ? rgb('#f4f4f4') : (x * 7 + y * 3) % 9 === 0 ? rgb('#3a7ac0') : rgb('#4a8ad0')),
  k9_lane: (x, y) => (x === 0 || x === 15 ? rgb('#5a3a1a') : (x + (y >> 3) * 3) % 5 === 0 ? rgb('#e0b878') : rgb('#ecc888')),
  k9_hoop: () => rgb('#ff6a1a'),
};
export const K9_TILE_NAMES = Object.keys(TILES);
export const K9_COLORS = {
  k9_dance_r: '#ff5a7a', k9_dance_b: '#5a8aff', k9_dance_g: '#4ae080', k9_dance_y: '#ffe050', k9_karaoke_top: '#b58a4e', k9_talent_top: '#a01828',
  k9_stage_side: '#a01828', k9_track: '#3c3c44', k9_boost: '#ffd020', k9_net: '#f0f0f0', k9_turf: '#46b046', k9_court_wood: '#d8a860', k9_court_blue: '#4a8ad0',
  k9_lane: '#ecc888', k9_hoop: '#ff6a1a',
};

// Paint one tile; transparent pixels (null) are left empty. Returns false for tiles that are not ours.
export function paintK9Tile(ctx, ox, oy, name, r) {
  const fn = TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y);
    if (!base) continue;
    const k = 1 + (r() - 0.5) * 0.06;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
