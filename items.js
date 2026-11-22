// Items are things you can hold that are not blocks. Block ids are 0-99, item ids start at 100.
import { BLOCKS, blockIcon } from './blocks.js';

export const I = {
  STICK: 100, COAL: 101, DIAMOND: 102, RAW_IRON: 103, IRON_INGOT: 104, ARROW: 105, MAP: 106, REDSTONE: 107,
};

const ITEMS = {
  [I.STICK]:      { name: 'Stick',       shape: 'stick' },
  [I.COAL]:       { name: 'Coal',        shape: 'blob', color: '#222222' },
  [I.DIAMOND]:    { name: 'Diamond',     shape: 'gem',  color: '#5ee6e6' },
  [I.RAW_IRON]:   { name: 'Raw Iron',    shape: 'blob', color: '#d8a880' },
  [I.IRON_INGOT]: { name: 'Iron Ingot',  shape: 'bar',  color: '#e0e0e0' },
  [I.ARROW]:      { name: 'Arrow',       shape: 'arrow' },
  [I.MAP]:        { name: 'Map',         shape: 'map' },
  [I.REDSTONE]:   { name: 'Redstone Dust', shape: 'blob', color: '#d0201f' },
};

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
