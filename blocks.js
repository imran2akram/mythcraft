import * as THREE from 'three';

// Block types. Index = block id stored in the world.
export const B = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4, WOOD: 5, LEAVES: 6, PLANKS: 7,
  WATER: 8, SNOW: 9, CACTUS: 10, COAL: 11, IRON: 12, DIAMOND: 13, COBBLE: 14,
};

// hard = seconds-ish to mine (scaled in game). top/side/bottom/all name textures.
export const BLOCKS = [
  { name: 'Air', solid: false },
  { name: 'Grass', hard: 0.6, top: 'grass_top', side: 'grass_side', bottom: 'dirt', tintTop: true },
  { name: 'Dirt', hard: 0.5, all: 'dirt' },
  { name: 'Stone', hard: 1.5, all: 'stone' },
  { name: 'Sand', hard: 0.5, all: 'sand' },
  { name: 'Wood', hard: 2, top: 'wood_top', side: 'wood_side', bottom: 'wood_top' },
  { name: 'Leaves', hard: 0.2, all: 'leaves', tintAll: true },
  { name: 'Planks', hard: 2, all: 'planks' },
  { name: 'Water', solid: false, liquid: true, all: 'water' },
  { name: 'Snow', hard: 0.2, all: 'snow' },
  { name: 'Cactus', hard: 0.4, top: 'cactus_top', side: 'cactus_side', bottom: 'cactus_top' },
  { name: 'Coal Ore', hard: 3, all: 'coal' },
  { name: 'Iron Ore', hard: 3, all: 'iron' },
  { name: 'Diamond Ore', hard: 5, all: 'diamond' },
  { name: 'Cobblestone', hard: 2, all: 'cobble' },
];

export const isSolidId = id => BLOCKS[id].solid !== false && !BLOCKS[id].liquid && id !== 0;

// ---------- texture atlas (painted in code, 16px tiles, Minecraft-style) ----------
export const TILE_NAMES = [
  'grass_top', 'grass_side', 'dirt', 'stone', 'sand', 'wood_side', 'wood_top', 'leaves', 'planks',
  'water', 'snow', 'cactus_side', 'cactus_top', 'coal', 'iron', 'diamond', 'cobble',
];
const COLORS = {
  grass_top: '#c8c8c8', grass_side: '#7a5230', dirt: '#7a5230', stone: '#7f7f7f', sand: '#dccb8c',
  wood_side: '#6b4a2b', wood_top: '#b08d57', leaves: '#a0a0a0', planks: '#b58a4e', water: '#3a72d8',
  snow: '#f4f8fb', cactus_side: '#2f8a3a', cactus_top: '#3c9e47', coal: '#7f7f7f', iron: '#7f7f7f',
  diamond: '#7f7f7f', cobble: '#808080',
};
const NOISE = {
  grass_top: 0.1, grass_side: 0.12, dirt: 0.16, stone: 0.12, sand: 0.07, wood_side: 0.05, wood_top: 0.04,
  leaves: 0.3, planks: 0.05, water: 0.05, snow: 0.03, cactus_side: 0.06, cactus_top: 0.05,
  coal: 0.12, iron: 0.12, diamond: 0.12, cobble: 0.15,
};
const ORE = { coal: '#1a1a1a', iron: '#d8a880', diamond: '#5ee6e6' };

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function paintTile(ctx, ox, oy, name, r) {
  const rgb = hex(COLORS[name] || '#808080');
  const ore = ORE[name] ? hex(ORE[name]) : null;
  const stoneRgb = hex(COLORS.stone);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let base = rgb;
    if (ore) {
      base = stoneRgb;
      if (r() < 0.14) base = ore;
    }
    if (name === 'grass_side' && y < 4) base = hex('#5a9a3a');
    if (name === 'wood_side' && x % 4 === 0) base = base.map(v => v * 0.8);
    if (name === 'cactus_side' && x % 4 === 0) base = base.map(v => v * 0.8);
    if (name === 'planks' && (y % 4 === 0)) base = base.map(v => v * 0.8);
    if (name === 'wood_top') {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (Math.floor(d) % 2 === 0) base = base.map(v => v * 0.9);
    }
    if (name === 'cobble' && (x % 8 === 0 || y % 8 === 0)) base = base.map(v => v * 0.7);
    if (name === 'leaves' && r() < 0.25) base = base.map(v => v * 0.6);
    if (name === 'water' && r() < 0.12) base = base.map(v => Math.min(255, v * 1.4));
    const k = 1 + (r() - 0.5) * (NOISE[name] || 0.1) * 2;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
}

let atlasCanvas = null;

export function makeAtlas() {
  const canvas = document.createElement('canvas');
  atlasCanvas = canvas;
  canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  TILE_NAMES.forEach((name, i) => {
    paintTile(ctx, (i % 16) * 16, Math.floor(i / 16) * 16, name, seeded(1000 + i));
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

// UV origin (bottom-left) of a tile in the atlas.
export function tileUV(name) {
  const i = TILE_NAMES.indexOf(name);
  const col = i % 16, row = Math.floor(i / 16);
  return [col / 16, 1 - (row + 1) / 16];
}

// Colour used for a block in the player's hand.
export function blockColor(id) {
  const def = BLOCKS[id];
  return parseInt((COLORS[def.all || def.top || def.side]).slice(1), 16);
}

// Isometric cube icon for hotbar and inventory slots, drawn from the atlas.
const iconCache = {};
export function blockIcon(id) {
  if (iconCache[id]) return iconCache[id];
  const def = BLOCKS[id];
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const at = name => { const i = TILE_NAMES.indexOf(name); return [(i % 16) * 16, Math.floor(i / 16) * 16]; };
  const top = at(def.top || def.all), side = at(def.side || def.all);
  const face = (tile, O, A, Bv, shade) => {
    g.save();
    g.setTransform(A[0] / 16, A[1] / 16, Bv[0] / 16, Bv[1] / 16, O[0], O[1]);
    g.drawImage(atlasCanvas, tile[0], tile[1], 16, 16, 0, 0, 16, 16);
    g.restore();
    if (shade) {
      g.save();
      g.fillStyle = `rgba(0,0,0,${shade})`;
      g.beginPath();
      g.moveTo(O[0], O[1]);
      g.lineTo(O[0] + A[0], O[1] + A[1]);
      g.lineTo(O[0] + A[0] + Bv[0], O[1] + A[1] + Bv[1]);
      g.lineTo(O[0] + Bv[0], O[1] + Bv[1]);
      g.closePath();
      g.fill();
      g.restore();
    }
  };
  face(side, [0, 8], [16, 8], [0, 16], 0.2);     // left face
  face(side, [16, 16], [16, -8], [0, 16], 0.4);  // right face
  face(top, [0, 8], [16, -8], [16, 8], 0);       // top face
  iconCache[id] = c;
  return c;
}
