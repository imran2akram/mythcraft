// Block Lab: sprite pixel data, palette, default sprites and costume rendering.
export const PALETTE = [
  null, '#2b2f36', '#ffffff', '#e5736a', '#f0a35e', '#f2d675', '#8fcf8a', '#4f9d69',
  '#7fc4d9', '#4f86c6', '#9b86d6', '#e69ac2', '#a9714f', '#d9b38c', '#9aa3ad', '#5a6370',
];
export const PALETTE_SIZE = PALETTE.length;

const art = (rows, map) => rows.join('').split('').map((ch) => map[ch] || 0);

const PERSON = art([
  '................',
  '......hhhh......',
  '.....hhhhhh.....',
  '.....ssssss.....',
  '.....sesses.....',
  '.....ssssss.....',
  '.....ssmmss.....',
  '......ssss......',
  '....bbbbbbbb....',
  '...sbbbbbbbbs...',
  '...sbbbbbbbbs...',
  '...sbbbbbbbbs...',
  '....bbbbbbbb....',
  '....pppppppp....',
  '....ppp..ppp....',
  '....ggg..ggg....',
], { h: 12, s: 13, e: 1, m: 3, b: 9, p: 15, g: 14 });

const CUBE = art([
  '................',
  '................',
  '................',
  '..llllllllllll..',
  '..llllllllllll..',
  '..lleelllleell..',
  '..lleelllleell..',
  '..llllllllllll..',
  '..llllmmmmllll..',
  '..llllllllllll..',
  '..dddddddddddd..',
  '..dddddddddddd..',
  '..dd........dd..',
  '................',
  '................',
  '................',
], { l: 6, d: 7, e: 1, m: 11 });

export function blankCostume(size, name) { return { name: name || 'costume', size, px: new Array(size * size).fill(0) }; }

// Backdrops are square pixel pictures stretched over the whole stage.
function scene(kind) {
  const n = 32; const px = new Array(n * n).fill(0);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let c = kind === 'sky' ? 8 : 15;
    if (kind === 'sky') {
      const hill = 21 + Math.round(2 * Math.sin(x / 4));
      if (y >= 27) c = 7; else if (y >= hill) c = 6;
      if ((x - 25) * (x - 25) + (y - 5) * (y - 5) <= 9) c = 5;
      if ((y === 9 && x > 3 && x < 10) || (y === 8 && x > 4 && x < 9) || (y === 10 && x > 4 && x < 8)) c = 2;
    } else {
      if (y >= 26) c = 14;
      if ((x * 7 + y * 13) % 41 === 0 && y < 20) c = 2;
      if ((x - 24) * (x - 24) + (y - 6) * (y - 6) <= 8) c = 5;
    }
    px[y * n + x] = c;
  }
  return { name: kind === 'sky' ? 'sunny day' : 'night', size: n, px };
}
export const blankBackdrop = (name) => ({ name: name || 'backdrop', size: 32, px: new Array(1024).fill(0) });
export function defaultBackdrops() { return [scene('sky'), scene('night')]; }
export function defaultStage() { return { id: 'stage', name: 'Stage', costumes: defaultBackdrops(), code: null, sounds: [] }; }

export function defaultSprites() {
  return [
    { name: 'Block Person', x: -90, y: 0, costumes: [{ name: 'costume 1', size: 16, px: PERSON.slice() }] },
    { name: 'Cube Pet', x: 90, y: -40, costumes: [{ name: 'costume 1', size: 16, px: CUBE.slice() }] },
  ];
}

export function resample(px, from, to) {
  if (from === to) return px.slice();
  const out = new Array(to * to).fill(0);
  for (let y = 0; y < to; y++) for (let x = 0; x < to; x++) {
    out[y * to + x] = px[Math.floor((y * from) / to) * from + Math.floor((x * from) / to)];
  }
  return out;
}

const rgb = PALETTE.map((c) => (c ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : null));
const cache = new WeakMap();
// A small canvas with the costume drawn 1 pixel per cell (cached until the costume changes).
export function costumeCanvas(c) {
  const key = c.size + ':' + (c.v || 0);
  const hit = cache.get(c);
  if (hit && hit.key === key) return hit.canvas;
  const cv = document.createElement('canvas');
  cv.width = cv.height = c.size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(c.size, c.size);
  for (let i = 0; i < c.px.length; i++) {
    const col = rgb[c.px[i]];
    if (col) { img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255; }
  }
  ctx.putImageData(img, 0, 0);
  cache.set(c, { key, canvas: cv });
  return cv;
}
export const touchCostume = (c) => { c.v = (c.v || 0) + 1; };
