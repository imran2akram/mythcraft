// Maps. Hold a Map and a 128 x 128 block picture of the ground around where you first used it appears in the
// corner of the screen. It fills in as you walk about, and each Map item remembers its own picture.
import { blockColor } from './blocks.js';

export const MAP_SIZE = 128;
const REVEAL = 16;                       // how far around you the picture fills in, in blocks
const SCALE = 2;                         // screen pixels per block
const maps = {};                         // map id -> { ox, oz, cells: Uint8Array } (cells: the top block's id, 0 = not seen yet)

export const getMap = id => maps[id] || null;                                                            // K10 map codes
export const putMap = (id, m) => { maps[id] = { ox: m.ox | 0, oz: m.oz | 0, cells: m.cells }; };
export const newMapId = () => `m${Math.random().toString(36).slice(2, 10)}`;

// Colours of the top blocks; grass and leaves are tinted in the game, so they get a fixed green here.
const FIXED = { 1: 0x5f9a3a, 6: 0x3f7f2a, 8: 0x3a6fd0, 9: 0xf4f8fb };
const colorCache = {};
function colorOf(id) {
  if (colorCache[id] === undefined) {
    let c = FIXED[id];
    if (c === undefined) { try { c = blockColor(id); } catch (e) { c = 0x808080; } }
    colorCache[id] = c;
  }
  return colorCache[id];
}

// ---------- saving ----------
const toText = cells => { let s = ''; for (let i = 0; i < cells.length; i += 4096) s += String.fromCharCode(...cells.subarray(i, i + 4096)); return btoa(s); };
const fromText = t => Uint8Array.from(atob(t), ch => ch.charCodeAt(0));

export function exportMaps() {
  const out = {};
  for (const [id, m] of Object.entries(maps)) out[id] = { ox: m.ox, oz: m.oz, cells: toText(m.cells) };
  return out;
}

export function importMaps(saved) {
  for (const k of Object.keys(maps)) delete maps[k];
  if (!saved) return;
  for (const [id, m] of Object.entries(saved)) {
    try { maps[id] = { ox: m.ox, oz: m.oz, cells: fromText(m.cells) }; } catch (e) { /* a broken map is just left blank */ }
  }
}

// ---------- filling in ----------
// Look at the blocks around the player. `topBlock(x, z)` gives the id of the highest block in a column.
function reveal(m, px, pz, topBlock, full) {
  const cx = Math.floor(px) - m.ox, cz = Math.floor(pz) - m.oz;
  for (let dz = -REVEAL; dz <= REVEAL; dz++) for (let dx = -REVEAL; dx <= REVEAL; dx++) {
    const lx = cx + dx, lz = cz + dz;
    if (lx < 0 || lz < 0 || lx >= MAP_SIZE || lz >= MAP_SIZE || dx * dx + dz * dz > REVEAL * REVEAL) continue;
    const i = lx + lz * MAP_SIZE;
    if (m.cells[i] === 0 || (full && dx * dx + dz * dz <= 36)) m.cells[i] = topBlock(m.ox + lx, m.oz + lz) || 1;
  }
}

// ---------- the picture ----------
let groupMarks = [];                     // group members on the map: [{ x, z }] (friends.js; set by main.js every frame)
export const setGroupMarks = list => { groupMarks = Array.isArray(list) ? list.slice(0, 8) : []; };
let canvas = null, g = null, image = null, shown = false, lastTick = 0;

function ensureCanvas() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.width = canvas.height = MAP_SIZE * SCALE;
  canvas.style.cssText = 'position:fixed;right:12px;top:12px;z-index:5;border:4px solid #7a5a2b;border-radius:4px;' +
    'box-shadow:0 2px 10px rgba(0,0,0,.5);image-rendering:pixelated;pointer-events:none;display:none;background:#d8c79a';
  document.body.appendChild(canvas);
  g = canvas.getContext('2d');
  image = g.createImageData(MAP_SIZE, MAP_SIZE);
}

function paint(m, p) {
  const px = image.data;
  for (let i = 0; i < m.cells.length; i++) {
    const id = m.cells[i];
    const c = id ? colorOf(id) : ((i % MAP_SIZE + (i / MAP_SIZE | 0)) % 2 ? 0xd8c79a : 0xcdbb8a);
    px[i * 4] = (c >> 16) & 255; px[i * 4 + 1] = (c >> 8) & 255; px[i * 4 + 2] = c & 255; px[i * 4 + 3] = 255;
  }
  const tmp = paint.tmp || (paint.tmp = Object.assign(document.createElement('canvas'), { width: MAP_SIZE, height: MAP_SIZE }));
  tmp.getContext('2d').putImageData(image, 0, 0);
  g.imageSmoothingEnabled = false;
  g.drawImage(tmp, 0, 0, MAP_SIZE * SCALE, MAP_SIZE * SCALE);
  // group members: pink dots with a white edge (only the ones on this map)
  for (const o of groupMarks) {
    if (!Number.isFinite(o.x) || !Number.isFinite(o.z)) continue;
    const mx = (o.x - m.ox) * SCALE, mz = (o.z - m.oz) * SCALE;
    if (mx < 0 || mz < 0 || mx > MAP_SIZE * SCALE || mz > MAP_SIZE * SCALE) continue;
    g.fillStyle = '#ff5fc8'; g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(mx, mz, 4, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  // the player's arrow, clamped to the edge if you walk off the map
  const ax = Math.max(4, Math.min(MAP_SIZE * SCALE - 4, (p.x - m.ox) * SCALE)), az = Math.max(4, Math.min(MAP_SIZE * SCALE - 4, (p.z - m.oz) * SCALE));
  g.save();
  g.translate(ax, az);
  g.rotate(-p.yaw);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#000000'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(0, 3); g.lineTo(-5, 6); g.closePath(); g.fill(); g.stroke();
  g.restore();
}

// Call every frame while a Map is held. `id` is the map item's id, `p` is { x, z, yaw }.
export function showMap(id, p, topBlock) {
  ensureCanvas();
  let m = maps[id];
  if (!m) m = maps[id] = { ox: Math.floor(p.x) - MAP_SIZE / 2, oz: Math.floor(p.z) - MAP_SIZE / 2, cells: new Uint8Array(MAP_SIZE * MAP_SIZE) };
  const now = performance.now();
  if (now - lastTick > 250 || !shown) {                // fill in and repaint four times a second
    lastTick = now;
    reveal(m, p.x, p.z, topBlock, true);
    paint(m, p);
  }
  if (!shown) { canvas.style.display = 'block'; shown = true; }
}

export function hideMap() {
  if (canvas && shown) { canvas.style.display = 'none'; shown = false; }
}

// For tests and the quick check: how much of a map has been seen.
export const mapSeen = id => (maps[id] ? maps[id].cells.reduce((n, v) => n + (v ? 1 : 0), 0) : 0);
