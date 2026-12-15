// Block Lab: pixel drawing helpers for the costume editor. Pure functions on a flat pixel array (n x n, one palette index per cell).
const inb = (n, x, y) => x >= 0 && y >= 0 && x < n && y < n;
export const put = (px, n, x, y, c) => { if (inb(n, x, y)) px[y * n + x] = c; };

export function line(px, n, x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0); const dy = -Math.abs(y1 - y0); const sx = x0 < x1 ? 1 : -1; const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (let guard = 0; guard < 4096; guard++) {
    put(px, n, x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
export function rect(px, n, x0, y0, x1, y1, c, filled) {
  const [a, b] = [Math.min(x0, x1), Math.max(x0, x1)]; const [d, e] = [Math.min(y0, y1), Math.max(y0, y1)];
  for (let y = d; y <= e; y++) for (let x = a; x <= b; x++) if (filled || x === a || x === b || y === d || y === e) put(px, n, x, y, c);
}
// an ellipse that fits the box from (x0,y0) to (x1,y1): a circle when the box is square
export function ellipse(px, n, x0, y0, x1, y1, c, filled) {
  const [a, b] = [Math.min(x0, x1), Math.max(x0, x1)]; const [d, e] = [Math.min(y0, y1), Math.max(y0, y1)];
  const cx = (a + b) / 2; const cy = (d + e) / 2; const rx = (b - a) / 2 + 0.5; const ry = (e - d) / 2 + 0.5;
  const inside = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  for (let y = d; y <= e; y++) for (let x = a; x <= b; x++) {
    if (!inside(x, y)) continue;
    if (filled || !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) put(px, n, x, y, c);
  }
}
const whole = (n) => ({ x: 0, y: 0, w: n, h: n });
// flip the picture (or only the selected box) left-right or top-bottom
export function flip(px, n, horizontal, sel) {
  const r = sel || whole(n);
  const out = px.slice();
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const sx = horizontal ? r.w - 1 - x : x; const sy = horizontal ? y : r.h - 1 - y;
    out[(r.y + y) * n + r.x + x] = px[(r.y + sy) * n + r.x + sx];
  }
  return out;
}
// the pixels inside a box, row by row
export function copyBox(px, n, r) {
  const buf = [];
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) buf.push(px[(r.y + y) * n + r.x + x]);
  return buf;
}
export function clearBox(px, n, r) { for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) put(px, n, r.x + x, r.y + y, 0); }
// paste a box of pixels with its top-left at (x, y); empty cells do not cover what is underneath
export function pasteBox(px, n, buf, w, h, x, y) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = buf[j * w + i]; if (v) put(px, n, x + i, y + j, v); }
}
// bits: array of rows of 0/1 (from text drawn on a canvas); stamped in colour c with its top-left at (x, y)
export function stampBits(px, n, bits, x, y, c) {
  bits.forEach((row, j) => row.forEach((on, i) => { if (on) put(px, n, x + i, y + j, c); }));
}
