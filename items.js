// Items are things you can hold that are not blocks. Block ids are 0-99, item ids start at 100.
import { BLOCKS, blockIcon } from './blocks.js';

export const I = {
  STICK: 100, COAL: 101, DIAMOND: 102, RAW_IRON: 103, IRON_INGOT: 104, ARROW: 105, MAP: 106, REDSTONE: 107,
  FLINT: 126, FLINT_STEEL: 127, QUARTZ: 128,
  ENDER_PEARL: 129, BLAZE_ROD: 130, BLAZE_POWDER: 131, EYE_OF_ENDER: 132,
  GLOW_PAINT: 133, GRAPPLING_HOOK: 134, LAVA_SURFBOARD: 135, WEATHER_WAND: 136,
  WOOD_PICKAXE: 110, STONE_PICKAXE: 111, IRON_PICKAXE: 112, DIAMOND_PICKAXE: 113,
  WOOD_SWORD: 114, STONE_SWORD: 115, IRON_SWORD: 116, DIAMOND_SWORD: 117,
  WOOD_AXE: 118, STONE_AXE: 119, IRON_AXE: 120, DIAMOND_AXE: 121,
  WOOD_SHOVEL: 122, STONE_SHOVEL: 123, IRON_SHOVEL: 124, DIAMOND_SHOVEL: 125,
};

// Tools: what kind they are and how good (tier 1 wood, 2 stone, 3 iron, 4 diamond).
const TIER_NAMES = ['', 'Wooden', 'Stone', 'Iron', 'Diamond'];
const TIER_COLORS = ['', '#a0743e', '#8a8a8a', '#e6e6e6', '#5ee6e6'];
const KIND_NAMES = { pickaxe: 'Pickaxe', sword: 'Sword', axe: 'Axe', shovel: 'Shovel' };
export const TOOLS = {};
['pickaxe', 'sword', 'axe', 'shovel'].forEach((kind, k) => {
  for (let tier = 1; tier <= 4; tier++) TOOLS[110 + k * 4 + tier - 1] = { kind, tier };
});
export const toolOf = id => TOOLS[id] || null;

const ITEMS = {
  [I.STICK]:      { name: 'Stick',       shape: 'stick' },
  [I.COAL]:       { name: 'Coal',        shape: 'blob', color: '#222222' },
  [I.DIAMOND]:    { name: 'Diamond',     shape: 'gem',  color: '#5ee6e6' },
  [I.RAW_IRON]:   { name: 'Raw Iron',    shape: 'blob', color: '#d8a880' },
  [I.IRON_INGOT]: { name: 'Iron Ingot',  shape: 'bar',  color: '#e0e0e0' },
  [I.ARROW]:      { name: 'Arrow',       shape: 'arrow' },
  [I.MAP]:        { name: 'Map',         shape: 'map' },
  [I.REDSTONE]:   { name: 'Redstone Dust', shape: 'blob', color: '#d0201f' },
  [I.FLINT]:      { name: 'Flint',       shape: 'flint' },
  [I.FLINT_STEEL]: { name: 'Flint and Steel', shape: 'flintsteel' },
  [I.QUARTZ]:     { name: 'Nether Quartz', shape: 'gem', color: '#f2ede4' },
  [I.ENDER_PEARL]: { name: 'Ender Pearl', shape: 'pearl', color: '#1f8f78' },
  [I.BLAZE_ROD]:  { name: 'Blaze Rod',   shape: 'rod' },
  [I.BLAZE_POWDER]: { name: 'Blaze Powder', shape: 'blob', color: '#f5b52a' },
  [I.EYE_OF_ENDER]: { name: 'Eye of Ender', shape: 'pearl', color: '#2fc99a', eye: true },
  [I.GLOW_PAINT]: { name: 'Glow Paint',  shape: 'paint' },
  [I.GRAPPLING_HOOK]: { name: 'Grappling Hook', shape: 'hook' },
  [I.LAVA_SURFBOARD]: { name: 'Lava Surfboard', shape: 'board' },
  [I.WEATHER_WAND]: { name: 'Weather Wand', shape: 'wand' },
};
for (const [id, t] of Object.entries(TOOLS)) {
  ITEMS[id] = { name: `${TIER_NAMES[t.tier]} ${KIND_NAMES[t.kind]}`, shape: t.kind, color: TIER_COLORS[t.tier] };
}

export function itemName(id) {
  return id < 100 ? BLOCKS[id].name : ITEMS[id].name;
}

const cache = {};
// Canvas icon for any id: blocks use the isometric cube, items get a small drawing.
export function itemIcon(id) {
  if (id < 100) return blockIcon(id);
  if (cache[id]) return cache[id];
  const it = ITEMS[id];
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  g.lineCap = 'round';
  switch (it.shape) {
    case 'stick':
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(8, 26); g.lineTo(25, 7); g.stroke();
      break;
    case 'blob':
      g.fillStyle = it.color;
      g.beginPath(); g.ellipse(16, 17, 9, 7, 0.3, 0, Math.PI * 2); g.fill();
      break;
    case 'gem':
      g.fillStyle = it.color;
      g.beginPath(); g.moveTo(16, 5); g.lineTo(27, 14); g.lineTo(16, 27); g.lineTo(5, 14); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.5)';
      g.beginPath(); g.moveTo(16, 5); g.lineTo(21, 12); g.lineTo(11, 12); g.closePath(); g.fill();
      break;
    case 'bar':
      g.fillStyle = it.color;
      g.beginPath(); g.moveTo(6, 22); g.lineTo(10, 10); g.lineTo(26, 10); g.lineTo(22, 22); g.closePath(); g.fill();
      g.fillStyle = '#888888';
      g.fillRect(10, 20, 12, 2);
      break;
    case 'arrow':
      g.strokeStyle = '#6b4a2b'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(6, 26); g.lineTo(24, 8); g.stroke();
      g.fillStyle = '#cfcfcf';
      g.beginPath(); g.moveTo(26, 6); g.lineTo(18, 7); g.lineTo(25, 14); g.closePath(); g.fill();
      break;
    case 'pickaxe':
    case 'sword':
    case 'axe':
    case 'shovel': {
      // a brown handle from bottom-left to top-right, and the tool's head in its material colour
      g.strokeStyle = '#7a5230'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(7, 26); g.lineTo(it.shape === 'sword' ? 12 : 22, it.shape === 'sword' ? 21 : 10); g.stroke();
      g.fillStyle = it.color; g.strokeStyle = it.color; g.lineWidth = 4;
      if (it.shape === 'pickaxe') { g.beginPath(); g.moveTo(9, 8); g.quadraticCurveTo(20, 2, 27, 15); g.stroke(); }
      if (it.shape === 'axe') { g.beginPath(); g.moveTo(16, 6); g.lineTo(26, 6); g.lineTo(27, 16); g.lineTo(20, 13); g.closePath(); g.fill(); }
      if (it.shape === 'shovel') { g.beginPath(); g.ellipse(23, 8, 5, 6, 0.8, 0, Math.PI * 2); g.fill(); }
      if (it.shape === 'sword') {
        g.beginPath(); g.moveTo(12, 20); g.lineTo(27, 5); g.stroke();
        g.strokeStyle = '#5a3a20'; g.lineWidth = 3; g.beginPath(); g.moveTo(9, 17); g.lineTo(15, 23); g.stroke();
      }
      break;
    }
    case 'flint':
      g.fillStyle = '#3a3a40';
      g.beginPath(); g.moveTo(8, 22); g.lineTo(13, 8); g.lineTo(23, 12); g.lineTo(25, 22); g.lineTo(16, 26); g.closePath(); g.fill();
      g.fillStyle = '#6a6a74';
      g.beginPath(); g.moveTo(13, 8); g.lineTo(23, 12); g.lineTo(16, 16); g.closePath(); g.fill();
      break;
    case 'flintsteel':
      g.fillStyle = '#d8d8dc';
      g.fillRect(5, 17, 14, 8);
      g.fillStyle = '#3a3a40';
      g.fillRect(8, 20, 8, 2);
      g.beginPath(); g.moveTo(17, 6); g.lineTo(24, 8); g.lineTo(26, 16); g.lineTo(19, 18); g.closePath(); g.fill();
      g.fillStyle = '#ff9a2a';
      g.beginPath(); g.arc(25, 7, 3, 0, Math.PI * 2); g.fill();
      break;
    case 'pearl':
      g.fillStyle = it.color;
      g.beginPath(); g.arc(16, 16, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.arc(12, 12, 3, 0, Math.PI * 2); g.fill();
      if (it.eye) {                       // the Eye of Ender: a dark pupil with a green iris
        g.fillStyle = '#0b3a2c'; g.beginPath(); g.arc(17, 17, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#c8ff9a'; g.beginPath(); g.arc(17, 17, 2, 0, Math.PI * 2); g.fill();
      }
      break;
    case 'rod':
      g.strokeStyle = '#e08a1e'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(8, 26); g.lineTo(25, 7); g.stroke();
      g.strokeStyle = '#ffd24a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(8, 26); g.lineTo(25, 7); g.stroke();
      break;
    case 'paint':
      g.fillStyle = '#6b4a2b'; g.fillRect(9, 12, 14, 14);
      g.fillStyle = '#ffe85a'; g.fillRect(11, 8, 10, 6);
      g.fillStyle = '#fff8b0'; g.fillRect(13, 10, 4, 2);
      break;
    case 'hook':
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(5, 27); g.lineTo(16, 16); g.stroke();
      g.strokeStyle = '#e0e0e0'; g.lineWidth = 3;
      g.beginPath(); g.arc(21, 11, 7, Math.PI * 0.9, Math.PI * 2.1); g.stroke();
      break;
    case 'board':
      g.fillStyle = '#2a1840'; g.beginPath(); g.ellipse(16, 17, 13, 6, -0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ff7a1a'; g.beginPath(); g.ellipse(16, 17, 8, 2.5, -0.3, 0, Math.PI * 2); g.fill();
      break;
    case 'wand':
      g.strokeStyle = '#5a3a20'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(6, 27); g.lineTo(21, 12); g.stroke();
      g.fillStyle = '#9ad8ff'; g.beginPath(); g.arc(23, 10, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(21, 8, 2, 2);
      break;
    case 'map':
      g.fillStyle = '#e8d49a';
      g.fillRect(6, 5, 20, 22);
      g.strokeStyle = '#7a5a2b'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(6, 12); g.lineTo(26, 12); g.moveTo(6, 20); g.lineTo(26, 20); g.stroke();
      break;
  }
  cache[id] = c;
  return c;
}
