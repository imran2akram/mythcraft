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
