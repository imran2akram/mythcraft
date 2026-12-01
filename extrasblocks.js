// Blocks for the fun extras: arcade machine, trampoline, water slide, coaster track, zip line post, firework
// launcher and the two red Mars blocks. Ids follow on from the creatures blocks (see README, Ids): change FIRST_ID only.
// blocks.js adds these to B, BLOCKS, TILE_NAMES and the texture painter. No imports, so tests can load it alone.

export const FIRST_ID = 224;

// [key, definition]: the order here is the order of the ids.
const LIST = [
  ['ARCADE',            { name: 'Arcade Machine', hard: 1.2, top: 'arcade_top', side: 'arcade_side', bottom: 'arcade_top' }],
  ['TRAMPOLINE',        { name: 'Trampoline', hard: 0.4, top: 'tramp_top', side: 'tramp_side', bottom: 'tramp_side' }],
  ['WATER_SLIDE',       { name: 'Water Slide', hard: 0.4, top: 'slide_top', side: 'slide_side', bottom: 'slide_side' }],
  ['COASTER_TRACK',     { name: 'Coaster Track', solid: false, flat: 0.1, target: true, hard: 0.5, all: 'coaster' }],
  ['ZIP_POST',          { name: 'Zip Line Post', hard: 0.8, top: 'zip_top', side: 'zip_side', bottom: 'zip_top' }],
  ['FIREWORK_LAUNCHER', { name: 'Firework Launcher', hard: 0.8, top: 'launch_top', side: 'launch_side', bottom: 'launch_top' }],
  ['MARS_DUST',         { name: 'Mars Dust', hard: 0.5, all: 'mars_dust' }],
  ['MARS_ROCK',         { name: 'Mars Rock', hard: 1.5, all: 'mars_rock' }],
];

export const EXTRA_B = {};
export const EXTRA_BLOCKS = [];
LIST.forEach(([key, def], i) => { EXTRA_B[key] = FIRST_ID + i; EXTRA_BLOCKS.push(def); });
export const LAST_ID = FIRST_ID + LIST.length - 1;

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rim = (x, y) => x === 0 || y === 0 || x === 15 || y === 15;

export const EXTRA_TILES = {
  arcade_top: (x, y, r) => (rim(x, y) ? rgb('#2a2a5a') : r() < 0.1 ? rgb('#4a4a9a') : rgb('#3a3a7a')),
  arcade_side: (x, y) => {
    if (x >= 2 && x <= 13 && y >= 2 && y <= 8) {                          // the screen: a tiny snake and an apple
      if (y === 5 && x >= 4 && x <= 9) return rgb('#40ff60');
      if (x === 9 && y >= 3 && y <= 5) return rgb('#40ff60');
      if (x === 11 && y === 6) return rgb('#ff4040');
      return rgb('#10301a');
    }
    if (y === 11 && (x === 4 || x === 11)) return rgb('#ff4040');           // buttons
    if (y === 11 && x === 8) return rgb('#ffe040');
    if (y >= 10 && y <= 12 && x >= 3 && x <= 12) return rgb('#22224a');
    return rim(x, y) ? rgb('#1a1a3a') : rgb('#3a3a7a');
  },
  tramp_top: (x, y) => (rim(x, y) || x === 1 || y === 1 || x === 14 || y === 14 ? rgb('#d83a3a') : (x + y) % 4 === 0 ? rgb('#2a4a9a') : rgb('#3a6ad0')),
  tramp_side: (x, y) => (y < 3 ? rgb('#d83a3a') : x % 5 === 2 ? rgb('#c0c0c8') : y > 11 ? rgb('#3a3a40') : null_(x, y)),
  slide_top: (x, y, r) => (rim(x, y) ? rgb('#e8f4ff') : (x + Math.floor(y / 3) * 2) % 8 < 3 ? rgb('#7ad0ff') : r() < 0.15 ? rgb('#c8f0ff') : rgb('#4ab0f0')),
  slide_side: (x, y) => (y < 2 ? rgb('#e8f4ff') : (x + y) % 6 === 0 ? rgb('#8adaff') : rgb('#3a9ae0')),
  coaster: (x, y) => {
    if (x === 3 || x === 12) return rgb('#d83a3a');                         // two red rails
    if (y % 4 === 1 && x >= 3 && x <= 12) return rgb('#8a5a2a');            // wooden ties
    return null;
  },
  zip_top: (x, y) => (rim(x, y) ? rgb('#5a3a1a') : rgb('#8a5a2a')),
  zip_side: (x, y, r) => (y === 3 || y === 4 ? rgb('#b0b0b8') : x % 4 === 0 ? rgb('#6a4420') : r() < 0.2 ? rgb('#9a6a34') : rgb('#8a5a2a')),
  launch_top: (x, y) => ((x - 7.5) ** 2 + (y - 7.5) ** 2 < 14 ? rgb('#101010') : rim(x, y) ? rgb('#7a2a2a') : rgb('#9a3a3a')),
  launch_side: (x, y) => (y < 3 ? rgb('#3a3a3a') : (x + y) % 5 === 0 ? rgb('#ffe040') : rgb('#b04040')),
  mars_dust: (x, y, r) => (r() < 0.2 ? rgb('#c0603a') : r() < 0.3 ? rgb('#9a4a2a') : rgb('#b4552e')),
  mars_rock: (x, y, r) => (r() < 0.18 ? rgb('#7a3a24') : (x * 3 + y * 5) % 11 === 0 ? rgb('#6a301c') : rgb('#8a4228')),
};
function null_() { return [138, 90, 42]; }
export const EXTRA_TILE_NAMES = Object.keys(EXTRA_TILES);

export const EXTRA_COLORS = {
  arcade_top: '#3a3a7a', arcade_side: '#3a3a7a', tramp_top: '#3a6ad0', tramp_side: '#8a5a2a', slide_top: '#4ab0f0',
  slide_side: '#3a9ae0', coaster: '#d83a3a', zip_top: '#8a5a2a', zip_side: '#8a5a2a', launch_top: '#9a3a3a',
  launch_side: '#b04040', mars_dust: '#b4552e', mars_rock: '#8a4228',
};

// Paint one tile if it is ours. Returns false for tiles that belong to other files.
export function paintExtraTile(ctx, ox, oy, name, r) {
  const fn = EXTRA_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    if (!base) continue;                         // a hole: see-through (coaster track)
    const k = 1 + (r() - 0.5) * 0.08;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
