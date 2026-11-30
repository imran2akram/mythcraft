// Items are things you can hold that are not blocks. Block ids are 0-99, item ids start at 100.
import { BLOCKS, blockIcon } from './blocks.js';

export const I = {
  STICK: 100, COAL: 101, DIAMOND: 102, RAW_IRON: 103, IRON_INGOT: 104, ARROW: 105, MAP: 106, REDSTONE: 107,
  FLINT: 126, FLINT_STEEL: 127, QUARTZ: 128,
  ENDER_PEARL: 129, BLAZE_ROD: 130, BLAZE_POWDER: 131, EYE_OF_ENDER: 132,
  // survival: farming, food, animals, fishing, smelting (ids 133 and up were added after the End)
  WHEAT_SEEDS: 133, WHEAT: 134, CARROT: 135, POTATO: 136, BAKED_POTATO: 137, BREAD: 138,
  RAW_BEEF: 139, COOKED_BEEF: 140, RAW_PORK: 141, COOKED_PORK: 142, RAW_CHICKEN: 143, COOKED_CHICKEN: 144,
  RAW_MUTTON: 145, COOKED_MUTTON: 146, LEATHER: 147, FEATHER: 148, STRING: 149, FISHING_ROD: 150,
  RAW_FISH: 151, COOKED_FISH: 152, RAW_GOLD: 153, GOLD_INGOT: 154, CHARCOAL: 155, NETHER_BRICK: 156,
  WOOD_HOE: 157, STONE_HOE: 158, IRON_HOE: 159, DIAMOND_HOE: 160,
  WOOD_PICKAXE: 110, STONE_PICKAXE: 111, IRON_PICKAXE: 112, DIAMOND_PICKAXE: 113,
  WOOD_SWORD: 114, STONE_SWORD: 115, IRON_SWORD: 116, DIAMOND_SWORD: 117,
  WOOD_AXE: 118, STONE_AXE: 119, IRON_AXE: 120, DIAMOND_AXE: 121,
  WOOD_SHOVEL: 122, STONE_SHOVEL: 123, IRON_SHOVEL: 124, DIAMOND_SHOVEL: 125,
};

// Tools: what kind they are and how good (tier 1 wood, 2 stone, 3 iron, 4 diamond).
const TIER_NAMES = ['', 'Wooden', 'Stone', 'Iron', 'Diamond'];
const TIER_COLORS = ['', '#a0743e', '#8a8a8a', '#e6e6e6', '#5ee6e6'];
const KIND_NAMES = { pickaxe: 'Pickaxe', sword: 'Sword', axe: 'Axe', shovel: 'Shovel', hoe: 'Hoe' };
export const TOOLS = {};
['pickaxe', 'sword', 'axe', 'shovel'].forEach((kind, k) => {
  for (let tier = 1; tier <= 4; tier++) TOOLS[110 + k * 4 + tier - 1] = { kind, tier };
});
for (let tier = 1; tier <= 4; tier++) TOOLS[156 + tier] = { kind: 'hoe', tier };      // hoes: 157-160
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
  [I.WHEAT_SEEDS]: { name: 'Wheat Seeds', shape: 'seeds' },
  [I.WHEAT]:      { name: 'Wheat',        shape: 'wheat' },
  [I.CARROT]:     { name: 'Carrot',       shape: 'carrot' },
  [I.POTATO]:     { name: 'Potato',       shape: 'blob', color: '#d2b068' },
  [I.BAKED_POTATO]: { name: 'Baked Potato', shape: 'blob', color: '#b07a30' },
  [I.BREAD]:      { name: 'Bread',        shape: 'bread' },
  [I.RAW_BEEF]:   { name: 'Raw Beef',     shape: 'meat', color: '#c0392b' },
  [I.COOKED_BEEF]: { name: 'Steak',       shape: 'meat', color: '#7a4020' },
  [I.RAW_PORK]:   { name: 'Raw Porkchop', shape: 'meat', color: '#f09aa0' },
  [I.COOKED_PORK]: { name: 'Cooked Porkchop', shape: 'meat', color: '#c07a4a' },
  [I.RAW_CHICKEN]: { name: 'Raw Chicken', shape: 'meat', color: '#f2c0a0' },
  [I.COOKED_CHICKEN]: { name: 'Cooked Chicken', shape: 'meat', color: '#d08a30' },
  [I.RAW_MUTTON]: { name: 'Raw Mutton',   shape: 'meat', color: '#c8605a' },
  [I.COOKED_MUTTON]: { name: 'Cooked Mutton', shape: 'meat', color: '#8a4a28' },
  [I.LEATHER]:    { name: 'Leather',      shape: 'leather' },
  [I.FEATHER]:    { name: 'Feather',      shape: 'feather' },
  [I.STRING]:     { name: 'String',       shape: 'string' },
  [I.FISHING_ROD]: { name: 'Fishing Rod', shape: 'fishingrod' },
  [I.RAW_FISH]:   { name: 'Raw Fish',     shape: 'fish', color: '#7aa6c8' },
  [I.COOKED_FISH]: { name: 'Cooked Fish', shape: 'fish', color: '#c08a50' },
  [I.RAW_GOLD]:   { name: 'Raw Gold',     shape: 'blob', color: '#e8c860' },
  [I.GOLD_INGOT]: { name: 'Gold Ingot',   shape: 'bar',  color: '#f5c518' },
  [I.CHARCOAL]:   { name: 'Charcoal',     shape: 'blob', color: '#3a3a3a' },
  [I.NETHER_BRICK]: { name: 'Nether Brick', shape: 'bar', color: '#5a2a30' },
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
    case 'seeds':
      g.fillStyle = '#7a9a2a';
      for (const [x, y] of [[10, 12], [18, 9], [14, 19], [21, 17], [8, 21]]) { g.beginPath(); g.ellipse(x, y, 3, 2, 0.6, 0, Math.PI * 2); g.fill(); }
      break;
    case 'wheat':
      g.strokeStyle = '#c9a63a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(8, 27); g.lineTo(22, 6); g.moveTo(14, 27); g.lineTo(24, 12); g.stroke();
      g.fillStyle = '#e8c850';
      for (const [x, y] of [[22, 6], [20, 9], [18, 12], [24, 12], [22, 15]]) { g.beginPath(); g.ellipse(x, y, 3, 1.6, -0.8, 0, Math.PI * 2); g.fill(); }
      break;
    case 'carrot':
      g.fillStyle = '#f08a1e';
      g.beginPath(); g.moveTo(8, 26); g.lineTo(11, 12); g.lineTo(20, 18); g.closePath(); g.fill();
      g.fillStyle = '#3fae46';
      g.beginPath(); g.ellipse(21, 11, 5, 2.5, -0.6, 0, Math.PI * 2); g.fill();
      break;
    case 'bread':
      g.fillStyle = '#c98a3e';
      g.beginPath(); g.ellipse(16, 17, 12, 7, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#8a5a20'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(10, 13); g.lineTo(12, 20); g.moveTo(16, 11); g.lineTo(17, 23); g.moveTo(22, 13); g.lineTo(21, 20); g.stroke();
      break;
    case 'meat':
      g.fillStyle = '#f0e6d2';                       // the bone
      g.fillRect(19, 20, 9, 3);
      g.beginPath(); g.arc(28, 20, 2, 0, Math.PI * 2); g.arc(28, 24, 2, 0, Math.PI * 2); g.fill();
      g.fillStyle = it.color;
      g.beginPath(); g.ellipse(14, 14, 9, 7, 0.7, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.25)';
      g.beginPath(); g.ellipse(11, 11, 3, 2, 0.7, 0, Math.PI * 2); g.fill();
      break;
    case 'leather':
      g.fillStyle = '#a0643a';
      g.beginPath(); g.moveTo(6, 8); g.lineTo(26, 8); g.lineTo(24, 14); g.lineTo(26, 26); g.lineTo(6, 26); g.lineTo(8, 14); g.closePath(); g.fill();
      break;
    case 'feather':
      g.fillStyle = '#f4f4f4';
      g.beginPath(); g.moveTo(7, 26); g.quadraticCurveTo(10, 6, 26, 5); g.quadraticCurveTo(24, 20, 7, 26); g.fill();
      g.strokeStyle = '#bdbdbd'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(7, 26); g.lineTo(23, 8); g.stroke();
      break;
    case 'string':
      g.strokeStyle = '#eeeeee'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(6, 24); g.bezierCurveTo(12, 4, 18, 28, 26, 8); g.stroke();
      break;
    case 'fishingrod':
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(6, 27); g.lineTo(24, 7); g.stroke();
      g.strokeStyle = '#eeeeee'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(24, 7); g.lineTo(27, 24); g.stroke();
      g.fillStyle = '#d62b2b';
      g.beginPath(); g.arc(27, 25, 2.5, 0, Math.PI * 2); g.fill();
      break;
    case 'fish':
      g.fillStyle = it.color;
      g.beginPath(); g.ellipse(14, 16, 10, 6, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(23, 16); g.lineTo(29, 9); g.lineTo(29, 23); g.closePath(); g.fill();
      g.fillStyle = '#111111';
      g.beginPath(); g.arc(9, 14, 1.4, 0, Math.PI * 2); g.fill();
      break;
    case 'pickaxe':
    case 'hoe':
    case 'sword':
    case 'axe':
    case 'shovel': {
      // a brown handle from bottom-left to top-right, and the tool's head in its material colour
      g.strokeStyle = '#7a5230'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(7, 26); g.lineTo(it.shape === 'sword' ? 12 : 22, it.shape === 'sword' ? 21 : 10); g.stroke();
      g.fillStyle = it.color; g.strokeStyle = it.color; g.lineWidth = 4;
      if (it.shape === 'pickaxe') { g.beginPath(); g.moveTo(9, 8); g.quadraticCurveTo(20, 2, 27, 15); g.stroke(); }
      if (it.shape === 'axe') { g.beginPath(); g.moveTo(16, 6); g.lineTo(26, 6); g.lineTo(27, 16); g.lineTo(20, 13); g.closePath(); g.fill(); }
      if (it.shape === 'hoe') { g.beginPath(); g.moveTo(12, 8); g.lineTo(26, 8); g.stroke(); g.beginPath(); g.moveTo(24, 8); g.lineTo(24, 14); g.stroke(); }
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
