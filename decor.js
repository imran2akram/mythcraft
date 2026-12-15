// Decorations: banners, signs, item frames, paintings and birthday cakes.
// Each placed one has a small data object kept by world.js (getData/setData), saved with the world:
//   banner { f, r, c, p }   f = face index it sits on (0 +x, 1 -x, 2 up, 4 +z, 5 -z), r = turns (on the ground), c colour, p pattern
//   sign { f, r, t: [4 lines] }     frame { f, i: item id or 0 }     painting { f, k: picture }     cake { s: slices left }
// Only decorations near the player get a mesh, and meshes are rebuilt only when their data changes.
import * as THREE from 'three';
import { B, BLOCKS } from './blocks.js';
import { getBlock, dataEntries } from './world.js';
import { itemIcon } from './items.js';
import { isFurniture } from './storeblocks.js';
import { EXTRA_ENCHANTS as ENCHANTS } from './enchantx.js';
import { buildFurniture, CHANNELS } from './furniture.js';

export const BANNER_COLORS = ['#c83a3a', '#3a5ac8', '#3a9a4a', '#e8c030', '#f2f2f2', '#2a2a2a', '#8a3ac8', '#e87a20'];
export const COLOR_NAMES = ['Red', 'Blue', 'Green', 'Yellow', 'White', 'Black', 'Purple', 'Orange'];
export const PATTERNS = ['Stripes', 'Cross', 'Border', 'Half', 'Star', 'Sun', 'Moon'];
export const PAINTINGS = ['Sunset', 'Mountains', 'Dragon', 'Castle', 'Flower', 'Ocean', 'Rainbow', 'Cat'];
export const SIGN_LINES = 4, SIGN_CHARS = 15, CAKE_SLICES = 7;
const FACE_N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const faceIndex = (nx, ny, nz) => FACE_N.findIndex(n => n[0] === nx && n[1] === ny && n[2] === nz);

// Blocks that carry data and must always have some.
export const hasData = id => id === B.LADDER || !!(BLOCKS[id] && BLOCKS[id].deco);
const num = (v, max, d = 0) => (Number.isInteger(v) && v >= 0 && v < max ? v : d);

// Fresh data for a block just placed on a face with normal `n` (the player's yaw gives the turn on the ground).
export function initData(id, n, yaw = 0) {
  const f = faceIndex(n[0], n[1], n[2]);
  const d = { f: f < 0 ? 4 : f, r: ((Math.round(yaw / (Math.PI / 2)) % 4) + 4) % 4 };
  if (id === B.BANNER) { d.c = Math.floor(Math.random() * 8); d.p = 0; }
  if (id === B.SIGN) d.t = ['', '', '', ''];
  if (id === B.ITEM_FRAME) d.i = 0;
  if (id === B.PAINTING) d.k = Math.floor(Math.random() * PAINTINGS.length);
  if (id === B.BIRTHDAY_CAKE) d.s = CAKE_SLICES;
  if (id === B.TV) d.c = 0;                       // TV channel
  return d;
}

// Data from another player or a save is checked before use. Returns null if there is nothing usable.
export function cleanData(id, d) {
  if (!d || typeof d !== 'object') return null;
  const out = { f: num(d.f, 6, 4), r: num(d.r, 4) };
  if (id === B.BANNER) { out.c = num(d.c, 8); out.p = num(d.p, PATTERNS.length); }
  if (id === B.SIGN) out.t = Array.from({ length: SIGN_LINES }, (_, i) => String((d.t || [])[i] || '').slice(0, SIGN_CHARS));
  if (id === B.ITEM_FRAME) out.i = num(d.i, 5000);       // a block or item id (items start at 1000)
  if (id === B.PAINTING) out.k = num(d.k, PAINTINGS.length);
  if (id === B.BIRTHDAY_CAKE) out.s = Math.max(1, Math.min(CAKE_SLICES, Number(d.s) | 0 || CAKE_SLICES));
  if (id === B.TV) out.c = num(d.c, CHANNELS);
  if (d.g === 1) out.g = 1;
  if (d.ench && typeof d.ench === 'object') { const e = {}; for (const [k, l] of Object.entries(d.ench)) if (ENCHANTS[k] && Number.isInteger(l) && l > 0 && l <= ENCHANTS[k].max) e[k] = l; if (Object.keys(e).length) out.ench = e; }      // an enchanted block (enchantx.js)
  return out;
}

// Right-click on a banner: next pattern; after the last one the colour changes. A held "dye" picks the colour.
export const DYES = {};            // item id -> colour index, filled by main.js
export function cycleBanner(d, heldId) {
  if (DYES[heldId] !== undefined) d.c = DYES[heldId];
  else { d.p = (d.p + 1) % PATTERNS.length; if (d.p === 0) d.c = (d.c + 1) % BANNER_COLORS.length; }
  return d;
}
export const cyclePainting = d => { d.k = (d.k + 1) % PAINTINGS.length; return d; };

// ---------- textures, drawn in code ----------
const texCache = new Map();
function canvasTex(key, w, h, draw, smooth) {
  let t = texCache.get(key);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  t = new THREE.CanvasTexture(c);
  if (!smooth) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  texCache.set(key, t);
  return t;
}
const rect = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
const dot = (g, col, x, y, r) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const poly = (g, col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };

function drawBanner(g, c, p) {
  const main = BANNER_COLORS[c];
  rect(g, main, 0, 0, 16, 32);
  const lum = parseInt(main.slice(1, 3), 16) * 0.3 + parseInt(main.slice(3, 5), 16) * 0.59 + parseInt(main.slice(5, 7), 16) * 0.11;
  const ink = lum > 140 ? '#222222' : '#f4f4f4';
  if (p === 0) for (const y of [5, 14, 23]) rect(g, ink, 0, y, 16, 3);
  if (p === 1) { rect(g, ink, 6, 2, 4, 28); rect(g, ink, 1, 10, 14, 4); }
  if (p === 2) { g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(1, 1, 14, 30); }
  if (p === 3) rect(g, ink, 0, 0, 8, 32);
  if (p === 4) {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3 : 7; pts.push([8 + Math.cos(a) * r, 15 + Math.sin(a) * r]); }
    poly(g, ink, pts);
  }
  if (p === 5) {
    dot(g, ink, 8, 14, 4);
    g.strokeStyle = ink; g.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(8 + Math.cos(a) * 5.5, 14 + Math.sin(a) * 5.5); g.lineTo(8 + Math.cos(a) * 8, 14 + Math.sin(a) * 8); g.stroke(); }
  }
  if (p === 6) { dot(g, ink, 8, 15, 7); dot(g, main, 11, 13, 6); }
}

// Eight small pixel-art pictures, 32 x 32.
const PICTURES = [
  g => { // sunset
    ['#3a2a6a', '#8a3a7a', '#d8506a', '#f08a4a', '#ffc060'].forEach((c, i) => rect(g, c, 0, i * 4, 32, 4));
    dot(g, '#fff0a0', 16, 20, 7); rect(g, '#1a2a5a', 0, 20, 32, 12); rect(g, '#f08a4a', 12, 22, 8, 1); rect(g, '#d8506a', 10, 25, 12, 1);
  },
  g => { // mountains
    rect(g, '#7fc4ff', 0, 0, 32, 32); dot(g, '#fff6b0', 25, 6, 3);
    poly(g, '#6a6a78', [[0, 26], [10, 8], [20, 26]]); poly(g, '#8a8a98', [[12, 26], [23, 5], [32, 26]]);
    poly(g, '#ffffff', [[10, 8], [7, 13], [13, 13]]); poly(g, '#ffffff', [[23, 5], [19, 12], [27, 12]]);
    rect(g, '#4a9a3a', 0, 26, 32, 6);
  },
  g => { // dragon
    rect(g, '#2a1a4a', 0, 0, 32, 32); dot(g, '#f8f0c0', 6, 6, 2);
    poly(g, '#2a9a4a', [[6, 22], [12, 14], [20, 14], [27, 18], [22, 24], [10, 26]]);
    poly(g, '#1a7a3a', [[12, 15], [16, 4], [22, 15]]); poly(g, '#2a9a4a', [[24, 16], [30, 10], [29, 18]]);
    rect(g, '#ffe040', 26, 15, 2, 2); poly(g, '#ff7a1a', [[29, 19], [32, 17], [32, 23]]);
    poly(g, '#2a9a4a', [[8, 24], [2, 29], [10, 27]]);
  },
  g => { // castle
    rect(g, '#9ad0ff', 0, 0, 32, 32); rect(g, '#4a9a3a', 0, 26, 32, 6);
    rect(g, '#9a9aa4', 6, 12, 20, 14); rect(g, '#8a8a94', 3, 8, 6, 18); rect(g, '#8a8a94', 23, 8, 6, 18);
    for (const x of [3, 6, 23, 26]) rect(g, '#8a8a94', x, 6, 2, 3);
    for (const x of [10, 14, 18, 22]) rect(g, '#9a9aa4', x, 10, 2, 3);
    rect(g, '#5a3a20', 13, 18, 6, 8); rect(g, '#ffe040', 4, 13, 2, 3); rect(g, '#ffe040', 26, 13, 2, 3);
    rect(g, '#d83a3a', 15, 3, 5, 3); rect(g, '#6b4a2b', 14, 3, 1, 9);
  },
  g => { // flower
    rect(g, '#bfe8ff', 0, 0, 32, 32); rect(g, '#5aa83a', 0, 26, 32, 6);
    rect(g, '#2a8a2a', 15, 15, 2, 12); poly(g, '#3aa83a', [[17, 22], [25, 18], [19, 25]]);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; dot(g, '#ff5a8a', 16 + Math.cos(a) * 6, 11 + Math.sin(a) * 6, 4); }
    dot(g, '#ffd030', 16, 11, 3.5);
  },
  g => { // ocean
    const sky = ['#9ad8ff', '#7ac0f0']; sky.forEach((c, i) => rect(g, c, 0, i * 6, 32, 6));
    ['#2a7ad8', '#2468c0', '#1e56a8', '#184690'].forEach((c, i) => rect(g, c, 0, 12 + i * 5, 32, 5));
    poly(g, '#ffffff', [[14, 4], [14, 15], [22, 15]]); rect(g, '#6b4a2b', 13, 15, 10, 2);
    for (const [x, y] of [[3, 18], [20, 23], [8, 28], [24, 17]]) rect(g, '#9ad0ff', x, y, 5, 1);
  },
  g => { // rainbow
    rect(g, '#8fd0ff', 0, 0, 32, 32);
    ['#e83a3a', '#f08a2a', '#f0e040', '#3ac84a', '#3a8ae8', '#8a3ac8'].forEach((c, i) => {
      g.strokeStyle = c; g.lineWidth = 2.2; g.beginPath(); g.arc(16, 28, 20 - i * 2.2, Math.PI, Math.PI * 2); g.stroke();
    });
    dot(g, '#ffffff', 5, 27, 4); dot(g, '#ffffff', 9, 28, 3); dot(g, '#ffffff', 27, 27, 4); dot(g, '#ffffff', 23, 28, 3);
    rect(g, '#5aa83a', 0, 29, 32, 3);
  },
  g => { // cat
    rect(g, '#ffe8b8', 0, 0, 32, 32);
    poly(g, '#e8923a', [[6, 14], [8, 3], [14, 9]]); poly(g, '#e8923a', [[26, 14], [24, 3], [18, 9]]);
    dot(g, '#e8923a', 16, 18, 11);
    dot(g, '#2a1a10', 12, 16, 2); dot(g, '#2a1a10', 20, 16, 2); dot(g, '#ffffff', 12.5, 15.5, 0.7); dot(g, '#ffffff', 20.5, 15.5, 0.7);
    poly(g, '#ff7a8a', [[14, 20], [18, 20], [16, 22]]);
    g.strokeStyle = '#2a1a10'; g.lineWidth = 0.8;
    for (const dy of [-1, 2]) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(16 + s * 4, 22 + dy * 0.5); g.lineTo(16 + s * 11, 21 + dy); g.stroke(); }
  },
];

function drawSign(g, lines, w, h) {
  rect(g, '#b58a4e', 0, 0, w, h);
  g.strokeStyle = '#7a5a2e'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  g.fillStyle = '#1a1208'; g.font = 'bold 10px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => g.fillText(t, w / 2, 11 + i * 12.5));
}

function drawFrame(g, itemId) {
  rect(g, '#e8d8b0', 0, 0, 32, 32);
  if (itemId) { g.imageSmoothingEnabled = false; g.drawImage(itemIcon(itemId), 2, 2, 28, 28); }
}

const bannerTex = (c, p) => canvasTex(`b${c}.${p}`, 16, 32, g => drawBanner(g, c, p));
const paintingTex = k => canvasTex(`p${k}`, 32, 32, g => { PICTURES[k](g); g.strokeStyle = '#5a3a20'; g.lineWidth = 2; g.strokeRect(1, 1, 30, 30); });
const signTex = lines => canvasTex(`s${lines.join('|')}`, 96, 56, (g, w, h) => drawSign(g, lines, w, h), true);
const frameTex = i => canvasTex(`f${i}`, 32, 32, g => drawFrame(g, i));

// ---------- meshes ----------
const WOOD = 0x6b4a2b;
const mat = col => new THREE.MeshLambertMaterial({ color: col });
const texMat = t => new THREE.MeshLambertMaterial({ map: t });

// A box at (x, y, z); `faces` is one material for every side, or [side, front/back] with a texture on +z and -z.
function box(w, h, d, x, y, z, material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
}
const texBox = (w, h, d, x, y, z, tex, back = true) => {
  const side = mat(0xc8b090), front = texMat(tex);
  return box(w, h, d, x, y, z, [side, side, side, side, front, back ? front : side]);
};

function buildDeco(id, d) {
  if (isFurniture(id)) return buildFurniture(id, d);        // furniture: furniture.js
  const g = new THREE.Group();
  const wall = d.f !== 2;
  if (id === B.BANNER) {
    const tex = bannerTex(d.c, d.p);
    if (wall) { g.add(box(0.9, 0.07, 0.1, 0, 0.44, -0.45, mat(WOOD))); g.add(texBox(0.7, 0.9, 0.04, 0, -0.04, -0.43, tex, false)); }
    else { g.add(box(0.07, 1, 0.07, 0, 0, 0, mat(WOOD))); g.add(box(0.8, 0.06, 0.06, 0, 0.47, 0, mat(WOOD))); g.add(texBox(0.7, 0.85, 0.04, 0, 0.03, 0, tex)); }
  } else if (id === B.SIGN) {
    const tex = signTex(d.t || ['', '', '', '']);
    if (wall) g.add(texBox(0.9, 0.52, 0.06, 0, 0, -0.47, tex, false));
    else { g.add(box(0.08, 0.5, 0.08, 0, -0.25, 0, mat(WOOD))); g.add(texBox(0.9, 0.52, 0.06, 0, 0.2, 0, tex)); }
  } else if (id === B.ITEM_FRAME) {
    g.add(box(0.84, 0.84, 0.05, 0, 0, -0.475, mat(0x7a5230)));
    g.add(texBox(0.66, 0.66, 0.02, 0, 0, -0.44, frameTex(d.i || 0), false));
  } else if (id === B.PAINTING) {
    g.add(texBox(0.94, 0.94, 0.04, 0, 0, -0.48, paintingTex(d.k), false));
  } else if (id === B.BIRTHDAY_CAKE) {
    const s = d.s || CAKE_SLICES, w = 0.875 * s / CAKE_SLICES;
    g.add(box(w, 0.4, 0.875, -0.4375 + w / 2, -0.3, 0, mat(0xe8b0c8)));
    g.add(box(w, 0.1, 0.875, -0.4375 + w / 2, -0.05, 0, mat(0xfff4f8)));
    g.add(box(0.1, 0.1, 0.1, -0.4375 + w / 2, 0.05, 0, mat(0xff4a4a)));
    return g;
  }
  g.rotation.y = wall ? Math.atan2(FACE_N[d.f][0], FACE_N[d.f][2]) : (d.r || 0) * Math.PI / 2;
  return g;
}

let sceneRef = null, lastDim = null, timer = 0;
const live = new Map();           // "x,y,z" -> { mesh, sig }
export function initDecor(scene) { sceneRef = scene; }

function drop(m) {
  sceneRef.remove(m.mesh);
  m.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(x => x.dispose()); });
}
export function clearDecor() { for (const m of live.values()) drop(m); live.clear(); timer = 0; }
export const decorCount = () => live.size;

// Every so often: make meshes for the decorations within RANGE of (px, pz), rebuild changed ones, drop the rest.
const RANGE = 30;
export function updateDecor(dt, px, pz, dim, force = false) {
  if (!sceneRef) return;
  if (dim !== lastDim) { clearDecor(); lastDim = dim; }
  timer -= dt;
  if (timer > 0 && !force) return;
  timer = 0.4;
  const seen = new Set();
  for (const [x, y, z, d] of dataEntries()) {
    if (Math.abs(x - px) > RANGE || Math.abs(z - pz) > RANGE) continue;
    const id = getBlock(x, y, z);
    if (!BLOCKS[id].deco) continue;
    const k = `${x},${y},${z}`, sig = id + JSON.stringify(d);
    seen.add(k);
    const old = live.get(k);
    if (old && old.sig === sig) continue;
    if (old) drop(old);
    const mesh = buildDeco(id, d);
    mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
    sceneRef.add(mesh);
    live.set(k, { mesh, sig });
  }
  for (const [k, m] of live) if (!seen.has(k)) { drop(m); live.delete(k); }
}

// ---------- fireworks and sound ----------
const bursts = [];
export function burst(x, y, z) {
  if (!sceneRef) return;
  const n = 40, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), vel = [];
  const hue = Math.random(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    pos.set([x, y, z], i * 3);
    c.setHSL((hue + (i % 3) * 0.12) % 1, 1, 0.6);
    col.set([c.r, c.g, c.b], i * 3);
    const a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1), s = 2 + Math.random() * 2.5;
    vel.push([Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s + 2, Math.sin(b) * Math.sin(a) * s]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, depthWrite: false }));
  pts.frustumCulled = false;
  sceneRef.add(pts);
  bursts.push({ pts, vel, life: 1.4 });
  pop();
}

export function updateBursts(dt) {
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i], p = b.pts.geometry.attributes.position;
    b.life -= dt;
    b.vel.forEach((v, j) => { v[1] -= 6 * dt; p.setXYZ(j, p.getX(j) + v[0] * dt, p.getY(j) + v[1] * dt, p.getZ(j) + v[2] * dt); });
    p.needsUpdate = true;
    b.pts.material.opacity = Math.max(0, Math.min(1, b.life));
    if (b.life <= 0) { sceneRef.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); bursts.splice(i, 1); }
  }
}

let audio = null;
// A short "pop": a burst of fading noise. Silent if the browser has no audio.
export function pop() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const n = audio.sampleRate * 0.15, buf = audio.createBuffer(1, n, audio.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const src = audio.createBufferSource(), gain = audio.createGain();
    src.buffer = buf; gain.gain.value = 0.25;
    src.connect(gain); gain.connect(audio.destination); src.start();
  } catch (e) { /* no sound is fine */ }
}

// ---------- sign editor ----------
// A small box with four lines of up to 15 letters. `done(lines)` is called with the text when it is closed.
export function openSignEditor(lines, done) {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.5)';
  const panel = document.createElement('div');
  panel.style.cssText = 'background:#b58a4e;border:4px solid #7a5a2e;padding:14px;width:min(320px,90vw);font-family:monospace;color:#1a1208';
  const title = document.createElement('div');
  title.textContent = 'Write on the sign';
  title.style.cssText = 'margin-bottom:8px;font-weight:bold';
  panel.appendChild(title);
  const inputs = [];
  for (let i = 0; i < SIGN_LINES; i++) {
    const inp = document.createElement('input');
    inp.maxLength = SIGN_CHARS; inp.value = lines[i] || ''; inp.autocomplete = 'off';
    inp.style.cssText = 'display:block;width:100%;box-sizing:border-box;margin-bottom:6px;padding:8px;font:bold 16px monospace;text-align:center;background:#e8d8b0;color:#1a1208;border:2px solid #7a5a2e';
    inp.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); if (e.key === 'Enter' && i < SIGN_LINES - 1) inputs[i + 1].focus(); else finish(); }
    });
    inputs.push(inp);
    panel.appendChild(inp);
  }
  const btn = document.createElement('button');
  btn.type = 'button'; btn.textContent = 'Done';
  btn.style.cssText = 'width:100%;padding:8px;font:bold 16px monospace;cursor:pointer';
  btn.addEventListener('click', () => finish());
  panel.appendChild(btn);
  wrap.appendChild(panel);
  document.body.appendChild(wrap);
  inputs[0].focus();
  let closed = false;
  function finish() {
    if (closed) return;
    closed = true;
    const text = inputs.map(i => i.value.slice(0, SIGN_CHARS));
    wrap.remove();
    done(text);
  }
  return { finish, inputs };
}
