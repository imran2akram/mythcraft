// The Animal Book screen (key J, or the Animals button on touch screens): every animal you have seen, with a picture, where it lives
// and one real fact. Animals you have not met yet show as dark shapes. DOM and 2D canvas only (no Three.js); animals.js keeps the seen list.
//   ui = { seen() -> Set of kinds, pause() -> function that carries on again }
import { BOOK_KEYS, BOOK, KINDS } from './animallogic.js';
import { animalParts } from './animalmodels.js';
import { ANIMAL_PET_KINDS } from './animalpets.js';

const FONT = "'Press Start 2P', monospace";
let root = null, resume = null, keyHandler = null;

export const nameOf = kind => (KINDS[kind] || ANIMAL_PET_KINDS[kind] || { name: kind }).name;
const hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// A side picture of an animal drawn from its model: the head (front, +z) on the right. `dark` draws a plain silhouette.
export function drawAnimal(g, kind, W, H, dark = false) {
  const parts = animalParts(kind);
  g.clearRect(0, 0, W, H);
  if (!parts) return;
  let zmin = 1e9, zmax = -1e9, ymax = 0;
  for (const [, h, d, , y, z] of parts) { zmin = Math.min(zmin, z - d / 2); zmax = Math.max(zmax, z + d / 2); ymax = Math.max(ymax, y + h / 2); }
  const scale = Math.min((W - 12) / Math.max(0.1, zmax - zmin), (H - 12) / Math.max(0.1, ymax));
  const ox = (W - (zmax - zmin) * scale) / 2 - zmin * scale, oy = H - 6;
  const order = [...parts].sort((a, b) => a[3] - b[3]);          // far side first, near side on top
  for (const [, h, d, , y, z, color] of order) {
    g.fillStyle = dark ? '#0b0a14' : hex(color);
    g.fillRect(Math.round(ox + (z - d / 2) * scale), Math.round(oy - (y + h / 2) * scale), Math.max(1, Math.round(d * scale)), Math.max(1, Math.round(h * scale)));
  }
}

function style() {
  if (document.getElementById('abStyle')) return;
  const st = document.createElement('style');
  st.id = 'abStyle';
  st.textContent = `
  #abRoot { position: fixed; inset: 0; z-index: 49; background: rgba(16,30,22,.95); overflow: auto; display: flex; justify-content: center; padding: 12px; font-family: ${FONT}; color: #eef8ee; font-size: 10px; }
  #abRoot .box { width: min(980px, 100%); display: flex; flex-direction: column; gap: 10px; }
  #abRoot h2 { font-size: 16px; margin: 4px 0; color: #ffd166; text-align: center; line-height: 1.4; }
  #abRoot .sub { text-align: center; color: #a8c8b0; line-height: 1.6; }
  #abRoot .bar { height: 8px; background: #0c1a12; border: 2px solid #35604a; } #abRoot .bar i { display: block; height: 100%; background: #6fe08a; }
  #abRoot .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 8px; }
  #abRoot .card { background: #1d3a2b; border: 2px solid #35604a; padding: 8px; display: flex; gap: 8px; align-items: center; }
  #abRoot .card.no { opacity: .75; border-style: dashed; }
  #abRoot .card canvas { background: #2a5a40; flex: none; width: 112px; height: 84px; image-rendering: pixelated; }
  #abRoot .card.no canvas { background: #1a2c22; }
  #abRoot .info { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1; line-height: 1.5; }
  #abRoot .nm { color: #ffd166; font-size: 11px; } #abRoot .hab { color: #8ad0ff; font-size: 8px; } #abRoot .fact { font-size: 8px; color: #dff0e0; line-height: 1.7; }
  #abRoot button { font: inherit; width: auto; margin: 0 auto; border: 2px solid #35604a; background: #2c5a42; color: #eef8ee; padding: 8px 14px; cursor: pointer; }
  #abRoot button:hover { background: #3a7457; } #abRoot button:focus-visible { outline: 3px solid #fff; }
  `;
  document.head.appendChild(st);
}

export function close() {
  if (keyHandler) window.removeEventListener('keydown', keyHandler, true);
  keyHandler = null;
  if (root) { root.remove(); root = null; }
  if (resume) { const r = resume; resume = null; r(); }
}
export const isOpen = () => !!root;
export function toggle(ui) { if (root) close(); else open(ui); }

export function open(ui) {
  style();
  close();
  const seen = ui.seen();
  root = document.createElement('div');
  root.id = 'abRoot';
  const n = BOOK_KEYS.filter(k => seen.has(k)).length;
  root.innerHTML = `<div class="box"><h2>🐾 Animal Book</h2><div class="sub">You have seen ${n} of ${BOOK_KEYS.length} animals. Walk around the world to find the rest!<br>Right-click an animal to read a fact about it. Press J or Esc to close.</div>
    <div class="bar"><i style="width:${Math.round(n / BOOK_KEYS.length * 100)}%"></i></div><div class="grid"></div><button type="button">Close</button></div>`;
  const grid = root.querySelector('.grid');
  for (const kind of BOOK_KEYS) {
    const got = seen.has(kind), b = BOOK[kind];
    const card = document.createElement('div');
    card.className = 'card' + (got ? '' : ' no');
    const cv = document.createElement('canvas');
    cv.width = 112; cv.height = 84;
    drawAnimal(cv.getContext('2d'), kind, 112, 84, !got);
    const info = document.createElement('div');
    info.className = 'info';
    info.innerHTML = got
      ? `<div class="nm">${esc(nameOf(kind))}</div><div class="hab">Lives in: ${esc(b.habitat)}</div><div class="fact">${esc(b.fact)}</div>`
      : `<div class="nm">???</div><div class="hab">Lives in: ???</div><div class="fact">You have not met this animal yet. Keep exploring!</div>`;
    card.append(cv, info);
    grid.appendChild(card);
  }
  root.querySelector('button').addEventListener('click', e => { e.stopPropagation(); close(); });
  document.body.appendChild(root);
  resume = ui.pause ? ui.pause() : null;
  keyHandler = e => { if (e.code === 'Escape' || e.code === 'KeyY') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) close(); } };
  window.addEventListener('keydown', keyHandler, true);
}
