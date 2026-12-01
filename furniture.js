// Furniture models: chairs, tables, sofas, lamps, shelves, TVs and the natural-material pieces. They are decoration
// blocks (see decor.js): each one has a little data object { f, r, c } kept by world.js, where r is the turn (facing)
// and c is the TV channel. decor.js asks buildFurniture() for the mesh. The front of a model is +z.
import * as THREE from 'three';
import { BLOCKS } from './blocks.js';
import { TV_CHANNELS } from './storeblocks.js';

// ---------- the TV screen: a small canvas that is drawn again a few times a second ----------
const SW = 64, SH = 40;
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
export const CHANNEL_DRAW = [
  (g, t) => {                                                       // 0 Color Bars: bars that slide sideways
    const cols = ['#e83a3a', '#f08a2a', '#f0e040', '#3ac84a', '#3a8ae8', '#8a3ac8'];
    const off = (t * 12) % SW;
    for (let i = 0; i < 12; i++) rect(g, cols[i % 6], ((i * 11 - off) % (SW + 11) + SW + 11) % (SW + 11) - 11, 0, 11, SH);
  },
  (g, t) => {                                                       // 1 Dragon Flight: a green dragon crosses a purple sky
    rect(g, '#2a1a4a', 0, 0, SW, SH);
    for (const [x, y] of [[5, 5], [20, 12], [40, 6], [55, 15], [30, 3]]) rect(g, '#f8f0c0', x, y, 1, 1);
    const x = (t * 14) % (SW + 30) - 15, y = 16 + Math.sin(t * 3) * 5, flap = Math.sin(t * 12) * 5;
    rect(g, '#2a9a4a', x, y, 14, 5); rect(g, '#2a9a4a', x + 12, y - 2, 5, 4); rect(g, '#ffe040', x + 15, y - 1, 1, 1);
    rect(g, '#1a7a3a', x + 3, y - 2 - flap, 8, 3); rect(g, '#2a9a4a', x - 6, y + 2, 7, 2);
  },
  (g, t) => {                                                       // 2 Bouncing Slime: a green slime hops across the floor
    rect(g, '#bfe4ff', 0, 0, SW, SH); rect(g, '#5aa83a', 0, 31, SW, 9);
    const k = Math.abs(Math.sin(t * 4)), x = (t * 10) % (SW + 12) - 6, y = 30 - k * 18, sq = 1 + (1 - k) * 0.3;
    rect(g, '#6fdc4a', x - 5 * sq, y - 8 / sq, 10 * sq, 8 / sq); rect(g, '#1a3a1a', x - 3, y - 6, 2, 2); rect(g, '#1a3a1a', x + 1, y - 6, 2, 2);
  },
  (g, t) => {                                                       // 3 Night Sky: twinkling stars and a moon
    rect(g, '#0a1030', 0, 0, SW, SH);
    for (let i = 0; i < 22; i++) { const on = Math.sin(t * 3 + i * 1.7) > -0.2; if (on) rect(g, '#ffffff', (i * 37) % SW, (i * 23) % 30, 1, 1); }
    disc(g, '#f8f4d0', 48, 10, 6); disc(g, '#0a1030', 51, 8, 5); rect(g, '#1a2a1a', 0, 34, SW, 6);
  },
  (g, t) => {                                                       // 4 Soup Bubbles: a pot with bubbles rising
    rect(g, '#3a2a20', 0, 0, SW, SH); rect(g, '#555', 14, 20, 36, 16); rect(g, '#c8742a', 16, 20, 32, 5);
    for (let i = 0; i < 6; i++) { const p = (t * 0.6 + i / 6) % 1; disc(g, '#f0c070', 20 + i * 5, 20 - p * 16, 1.5 + (i % 2)); }
    rect(g, '#888', 10, 24, 4, 3); rect(g, '#888', 50, 24, 4, 3);
  },
  (g, t) => {                                                       // 5 Snowy Screen: noise (the TV has no signal)
    for (let y = 0; y < SH; y += 2) for (let x = 0; x < SW; x += 2) { const v = 80 + Math.floor(((Math.sin(x * 12.9 + y * 78.2 + Math.floor(t * 20) * 3.1) * 43758.5) % 1 + 1) % 1 * 150); rect(g, `rgb(${v},${v},${v})`, x, y, 2, 2); }
  },
];
export const CHANNELS = TV_CHANNELS.length;

const tvs = [];          // screens near the player: { canvas, tex, ch, mesh }
let tvClock = 0, tvTimer = 0;
function makeScreen(ch) {
  const canvas = document.createElement('canvas');
  canvas.width = SW; canvas.height = SH;
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  const s = { canvas, tex, ch, mesh: null };
  paintScreen(s);
  return s;
}
function paintScreen(s) {
  const g = s.canvas.getContext('2d');
  CHANNEL_DRAW[s.ch % CHANNEL_DRAW.length](g, tvClock);
  s.tex.needsUpdate = true;
}
// Call every frame: the TV pictures move about 8 times a second. Screens whose mesh was removed are forgotten.
export function updateTvs(dt) {
  tvClock += dt; tvTimer -= dt;
  if (tvTimer > 0) return;
  tvTimer = 0.12;
  for (let i = tvs.length - 1; i >= 0; i--) {
    const s = tvs[i];
    if (!attached(s.mesh)) { s.tex.dispose(); tvs.splice(i, 1); continue; }
    paintScreen(s);
  }
}
// Is this mesh still part of the scene? (A removed group keeps its children, so look up to the top.)
function attached(o) {
  if (!o) return false;
  while (o.parent) o = o.parent;
  return !!o.isScene;
}
export const tvCount = () => tvs.length;

// ---------- models ----------
// A part: [width, height, depth, x, y, z, colour, glows]. The block is 1 x 1 x 1 and the floor is at y = -0.5.
const F = -0.5;
const OAK = 0xa8693a, DARK = 0x6b4a2b, BARK = 0x6b4a2b;
const legs = (w, d, h, t, color, y0 = F) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [t, h, t, sx * (w / 2 - t / 2), y0 + h / 2, sz * (d / 2 - t / 2), color]);

const MODELS = {
  chair: () => [...legs(0.6, 0.6, 0.45, 0.1, DARK), [0.7, 0.1, 0.7, 0, F + 0.5, 0, OAK], [0.7, 0.55, 0.1, 0, F + 0.82, -0.3, OAK]],
  table: () => [...legs(0.9, 0.9, 0.75, 0.12, DARK), [1, 0.12, 1, 0, F + 0.81, 0, OAK]],
  sofa: (c = 0xc83a3a, a = 0xa82a2a) => [[1, 0.35, 0.85, 0, F + 0.2, 0.05, c], [1, 0.6, 0.18, 0, F + 0.5, -0.4, a], [0.18, 0.5, 0.85, -0.45, F + 0.3, 0.05, a], [0.18, 0.5, 0.85, 0.45, F + 0.3, 0.05, a]],
  sofa_blue: () => MODELS.sofa(0x3a5ac8, 0x2a4aa8),
  lamp: () => [[0.35, 0.06, 0.35, 0, F + 0.03, 0, 0x555555], [0.06, 0.7, 0.06, 0, F + 0.4, 0, 0x777777], [0.46, 0.34, 0.46, 0, F + 0.85, 0, 0xffe580, true]],
  shelf: () => [[0.06, 1, 0.4, -0.47, 0, -0.28, DARK], [0.06, 1, 0.4, 0.47, 0, -0.28, DARK], [0.9, 0.06, 0.4, 0, F + 0.03, -0.28, OAK], [0.9, 0.06, 0.4, 0, F + 0.35, -0.28, OAK], [0.9, 0.06, 0.4, 0, F + 0.67, -0.28, OAK], [0.9, 0.06, 0.4, 0, F + 0.97, -0.28, OAK],
    [0.1, 0.24, 0.2, -0.3, F + 0.5, -0.28, 0xd83a3a], [0.1, 0.22, 0.2, -0.18, F + 0.49, -0.28, 0x3a6ad8], [0.1, 0.26, 0.2, 0.1, F + 0.51, -0.28, 0x3aa84a], [0.2, 0.18, 0.2, 0.3, F + 0.47, -0.28, 0xe8c42a], [0.2, 0.2, 0.2, -0.2, F + 0.8, -0.28, 0x8a3ac8]],
  tv: () => [[0.95, 0.62, 0.22, 0, F + 0.72, 0, 0x2a2a30], [0.3, 0.3, 0.1, 0, F + 0.3, 0, 0x444444], [0.6, 0.05, 0.4, 0, F + 0.04, 0, 0x444444]],
  log_chair: () => [[0.7, 0.5, 0.7, 0, F + 0.25, 0.05, BARK], [0.64, 0.04, 0.64, 0, F + 0.51, 0.05, 0xb08d57], [0.7, 0.7, 0.2, 0, F + 0.7, -0.35, BARK]],
  stone_table: () => [[0.5, 0.65, 0.5, 0, F + 0.325, 0, 0x7a7a7a], [1, 0.2, 1, 0, F + 0.75, 0, 0x9a9a9a], [0.9, 0.04, 0.9, 0, F + 0.86, 0, 0xb8b8b8]],
  stool: () => [[0.3, 0.38, 0.3, 0, F + 0.19, 0, 0xf0e4c8], [0.8, 0.14, 0.8, 0, F + 0.45, 0, 0xd83a3a], [0.55, 0.12, 0.55, 0, F + 0.56, 0, 0xd83a3a], [0.12, 0.04, 0.12, 0.2, F + 0.6, 0.1, 0xf8f8f8], [0.12, 0.04, 0.12, -0.15, F + 0.6, -0.15, 0xf8f8f8]],
  shell_lamp: () => [[0.5, 0.1, 0.3, 0, F + 0.05, 0, 0xe8d8c0], [0.7, 0.6, 0.2, 0, F + 0.42, 0, 0xf0a0c0], [0.5, 0.2, 0.16, 0, F + 0.78, 0, 0xd878a0], [0.3, 0.3, 0.12, 0, F + 0.4, 0.14, 0xfff4b0, true]],
  bamboo_chair: () => [...legs(0.6, 0.6, 0.45, 0.08, 0x7ab648), [0.7, 0.08, 0.7, 0, F + 0.49, 0, 0x9ad060], [0.08, 0.6, 0.08, -0.3, F + 0.8, -0.3, 0x7ab648], [0.08, 0.6, 0.08, 0.3, F + 0.8, -0.3, 0x7ab648], [0.7, 0.08, 0.08, 0, F + 0.9, -0.3, 0x7ab648], [0.7, 0.08, 0.08, 0, F + 0.65, -0.3, 0x7ab648]],
  bamboo_table: () => [...legs(0.9, 0.9, 0.75, 0.09, 0x7ab648), [1, 0.08, 1, 0, F + 0.79, 0, 0x9ad060]],
  vase: () => [[0.32, 0.4, 0.32, 0, F + 0.2, 0, 0x3a7ad8], [0.2, 0.08, 0.2, 0, F + 0.44, 0, 0x5a9af0], [0.04, 0.35, 0.04, 0, F + 0.65, 0, 0x3aa84a], [0.04, 0.3, 0.04, -0.08, F + 0.62, 0, 0x3aa84a], [0.04, 0.3, 0.04, 0.08, F + 0.62, 0, 0x3aa84a],
    [0.16, 0.16, 0.16, 0, F + 0.88, 0, 0xff5a8a], [0.14, 0.14, 0.14, -0.12, F + 0.8, 0, 0xffd030], [0.14, 0.14, 0.14, 0.12, F + 0.8, 0, 0xf8f8f8]],
  bush: () => [[0.8, 0.5, 0.8, 0, F + 0.25, 0, 0x3a8a2a], [0.6, 0.35, 0.6, 0, F + 0.65, 0, 0x4aa83a], [0.12, 0.12, 0.12, 0.3, F + 0.55, 0.38, 0xff5a8a], [0.12, 0.12, 0.12, -0.3, F + 0.4, 0.38, 0xffd030], [0.12, 0.12, 0.12, 0.2, F + 0.9, 0.1, 0xf8f8f8]],
  tele: () => [[0.7, 0.2, 0.7, 0, F + 0.1, 0, 0x4a3a6a], [0.5, 0.85, 0.5, 0, F + 0.6, 0, 0x5a4a7a], [0.3, 0.3, 0.1, 0, F + 0.62, 0.28, 0xc06bff, true], [0.5, 0.08, 0.5, 0, F + 1.0, 0, 0x7a6aa0]],
};

const matCache = new Map();
function material(color, glow) {
  const k = `${color}${glow ? 'g' : ''}`;
  let m = matCache.get(k);
  if (!m) { m = glow ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color }); matCache.set(k, m); }
  return m;
}
const geoCache = new Map();
function geometry(w, h, d) {
  const k = `${w},${h},${d}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.BoxGeometry(w, h, d); geoCache.set(k, g); }
  return g;
}

// The mesh for a furniture block. `d` is its data { r, c }. Geometries are shared (disposing one in decor.js is
// harmless: it is uploaded again when needed); every mesh gets its own copy of the material.
export function buildFurniture(id, d) {
  const kind = BLOCKS[id].fur;
  const g = new THREE.Group();
  for (const [w, h, dp, x, y, z, color, glow] of MODELS[kind]()) {
    const m = new THREE.Mesh(geometry(w, h, dp), material(color, glow).clone());
    m.position.set(x, y, z);
    g.add(m);
  }
  if (kind === 'tv') {
    const s = makeScreen(Math.max(0, Math.min(CHANNELS - 1, d.c | 0)));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ map: s.tex }));
    screen.position.set(0, F + 0.72, 0.115);
    g.add(screen);
    s.mesh = screen;
    tvs.push(s);
  }
  g.rotation.y = (d.r || 0) * Math.PI / 2;
  return g;
}

// Where you sit on a chair-like block: the middle of the seat, `seat` blocks above the floor of the block.
export const seatHeight = id => (BLOCKS[id] && BLOCKS[id].sit) || 0;
export const isSeat = id => seatHeight(id) > 0;
