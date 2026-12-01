// Items for the magic gadgets (section H): paintbrush, rays, boots, cloak, clock, whistle, mirror, portal gun,
// wands, goggles, magnet, cooking pot and its dishes, skates, umbrella, megaphone, camera and photo album.
// No Three.js imports, so tests can load it. Ids follow on from the creatures items (see README, Ids).
export const FIRST_ITEM_ID = 1160;
const N = FIRST_ITEM_ID;
export const GI = {
  PAINTBRUSH: N, SHRINK_RAY: N + 1, GROW_RAY: N + 2, GRAVITY_BOOTS: N + 3, INVIS_CLOAK: N + 4, TIME_CLOCK: N + 5,
  PET_WHISTLE: N + 6, MAGIC_MIRROR: N + 7, PORTAL_GUN: N + 8, ROCKET_BOOTS: N + 9, BUBBLE_WAND: N + 10,
  CANDY_WAND: N + 11, BUILDER_WAND: N + 12, XRAY_GOGGLES: N + 13, ITEM_MAGNET: N + 14, COOKING_POT: N + 15,
  ICE_SKATES: N + 16, UMBRELLA: N + 17, MEGAPHONE: N + 18, CAMERA: N + 19, PHOTO_ALBUM: N + 20,
  VEGGIE_SOUP: N + 21, FISH_CHOWDER: N + 22, MEAT_STEW: N + 23, APPLE_PIE: N + 24,
};
export const FIRST_ITEM = GI.PAINTBRUSH, LAST_ITEM = GI.APPLE_PIE;

// `gd` names the little drawing; `c` is its main colour.
export const GADGET_ITEMS = {
  [GI.PAINTBRUSH]: { name: 'Magic Paintbrush', gd: 'brush', c: '#ff5aa8' },
  [GI.SHRINK_RAY]: { name: 'Shrink Ray', gd: 'ray', c: '#5ad0ff', arrow: -1 },
  [GI.GROW_RAY]: { name: 'Grow Ray', gd: 'ray', c: '#ff9a3a', arrow: 1 },
  [GI.GRAVITY_BOOTS]: { name: 'Gravity Boots', gd: 'boots', c: '#8a5aff' },
  [GI.INVIS_CLOAK]: { name: 'Invisibility Cloak', gd: 'cloak', c: '#9ad8ff' },
  [GI.TIME_CLOCK]: { name: 'Time-Stop Clock', gd: 'clock', c: '#f5c518' },
  [GI.PET_WHISTLE]: { name: 'Pet Whistle', gd: 'whistle', c: '#d8d8e0' },
  [GI.MAGIC_MIRROR]: { name: 'Magic Mirror', gd: 'mirror', c: '#bfe8ff' },
  [GI.PORTAL_GUN]: { name: 'Portal Gun', gd: 'gun', c: '#3aa0ff' },
  [GI.ROCKET_BOOTS]: { name: 'Rocket Boots', gd: 'boots', c: '#e03a2a', flame: true },
  [GI.BUBBLE_WAND]: { name: 'Bubble Wand', gd: 'bubble', c: '#9fe8ff' },
  [GI.CANDY_WAND]: { name: 'Candy-Rain Wand', gd: 'candy', c: '#ff6ab8' },
  [GI.BUILDER_WAND]: { name: 'Builder Wand', gd: 'builder', c: '#ffcf3a' },
  [GI.XRAY_GOGGLES]: { name: 'X-Ray Goggles', gd: 'goggles', c: '#4af0a0' },
  [GI.ITEM_MAGNET]: { name: 'Item Magnet', gd: 'magnet', c: '#e03a3a' },
  [GI.COOKING_POT]: { name: 'Cooking Pot', gd: 'pot', c: '#4a4a52' },
  [GI.ICE_SKATES]: { name: 'Ice Skates', gd: 'skate', c: '#bfe8ff' },
  [GI.UMBRELLA]: { name: 'Umbrella', gd: 'umbrella', c: '#e0457b' },
  [GI.MEGAPHONE]: { name: 'Megaphone', gd: 'megaphone', c: '#f0a020' },
  [GI.CAMERA]: { name: 'Camera', gd: 'camera', c: '#3a3a44' },
  [GI.PHOTO_ALBUM]: { name: 'Photo Album', gd: 'album', c: '#3a7ad8' },
  [GI.VEGGIE_SOUP]: { name: 'Veggie Soup', gd: 'bowl', c: '#e0883a' },
  [GI.FISH_CHOWDER]: { name: 'Fish Chowder', gd: 'bowl', c: '#e8e0c0' },
  [GI.MEAT_STEW]: { name: 'Meat Stew', gd: 'bowl', c: '#8a4a28' },
  [GI.APPLE_PIE]: { name: 'Apple Pie', gd: 'pie', c: '#d8a050' },
};

// Draw a 32x32 icon on canvas context `g`.
export function drawGadgetItem(g, it) {
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const line = (c, w, x1, y1, x2, y2) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const c = it.c;
  switch (it.gd) {
    case 'brush': line('#8a5a2b', 3, 7, 26, 20, 12); rect('#b8bec4', 18, 8, 5, 5); disc(c, 25, 6, 5); break;
    case 'ray':
      rect('#555a64', 4, 14, 14, 8); rect('#555a64', 8, 20, 4, 8); rect(c, 18, 12, 8, 12);
      line(c, 2, 26, 18, 30, 18); line(c, 2, 26, 14, 29, 11); line(c, 2, 26, 22, 29, 25);
      line('#ffffff', 2, 8, 8, 8, 8 + it.arrow * -4); break;
    case 'boots':
      rect(c, 8, 6, 9, 14); rect(c, 8, 18, 18, 8); rect('#222', 8, 26, 18, 2);
      if (it.flame) { rect('#ffd23a', 10, 28, 5, 3); rect('#ff7a1a', 11, 30, 3, 2); } break;
    case 'cloak':
      g.fillStyle = c; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(16, 4); g.lineTo(28, 28); g.lineTo(4, 28); g.closePath(); g.fill(); g.globalAlpha = 1;
      rect('#ffffff', 13, 8, 6, 3); break;
    case 'clock':
      disc(c, 16, 16, 12); disc('#fffbe8', 16, 16, 9); line('#222', 2, 16, 16, 16, 9); line('#222', 2, 16, 16, 21, 18); break;
    case 'whistle': rect(c, 6, 13, 16, 8); disc(c, 24, 17, 5); rect('#333', 12, 12, 5, 2); rect('#ffcf3a', 4, 8, 3, 6); break;
    case 'mirror': disc('#c8a050', 16, 13, 10); disc(c, 16, 13, 8); line('#fff', 2, 11, 9, 15, 6); rect('#8a5a2b', 14, 22, 4, 8); break;
    case 'gun':
      rect('#555a64', 4, 12, 18, 9); rect('#555a64', 8, 20, 5, 9); rect('#ff8a1a', 20, 11, 4, 11); rect(c, 24, 11, 4, 11);
      disc(c, 28, 16, 3); break;
    case 'bubble': line('#8a5a2b', 3, 7, 28, 18, 16); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(21, 11, 8, 0, 7); g.stroke(); disc('rgba(255,255,255,.5)', 24, 6, 2); break;
    case 'candy': line('#8a5a2b', 3, 8, 28, 22, 8); disc('#ff6ab8', 10, 8, 3); disc('#6ae0ff', 18, 4, 3); disc('#ffe03a', 26, 10, 3); disc('#8aff6a', 6, 16, 3); break;
    case 'builder': line('#8a5a2b', 3, 8, 28, 22, 8); rect(c, 18, 3, 5, 5); rect('#ff8a2a', 23, 3, 5, 5); rect(c, 28 - 1, 3, 3, 5); break;
    case 'goggles': rect('#6a4a2a', 3, 12, 26, 3); disc('#222', 10, 16, 7); disc('#222', 22, 16, 7); disc(c, 10, 16, 5); disc(c, 22, 16, 5); break;
    case 'magnet':
      g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.arc(16, 15, 9, Math.PI, 0); g.lineTo(25, 26); g.moveTo(7, 15); g.lineTo(7, 26); g.stroke();
      rect('#eee', 4, 24, 6, 4); rect('#eee', 22, 24, 6, 4); break;
    case 'pot': rect(c, 5, 12, 22, 14); rect('#6a6a72', 3, 10, 26, 3); rect('#8a5a2b', 27, 14, 4, 3); rect('#ff7a1a', 8, 27, 4, 3); rect('#ff7a1a', 20, 27, 4, 3); break;
    case 'skate': rect('#6a3a1a', 8, 6, 8, 16); rect('#6a3a1a', 8, 18, 16, 6); rect(c, 6, 26, 22, 2); rect(c, 6, 24, 2, 3); break;
    case 'umbrella':
      g.fillStyle = c; g.beginPath(); g.arc(16, 14, 13, Math.PI, 0); g.fill(); rect('#fff', 14, 4, 4, 10);
      line('#333', 2, 16, 14, 16, 27); line('#333', 2, 16, 27, 20, 28); break;
    case 'megaphone': g.fillStyle = c; g.beginPath(); g.moveTo(6, 12); g.lineTo(26, 4); g.lineTo(26, 28); g.lineTo(6, 20); g.closePath(); g.fill(); rect('#555a64', 3, 12, 6, 8); rect('#555a64', 8, 20, 4, 6); break;
    case 'camera': rect(c, 4, 10, 24, 16); rect('#555a64', 10, 6, 8, 5); disc('#9ad8ff', 16, 18, 6); disc('#fff', 16, 18, 2); rect('#ff3a3a', 23, 12, 3, 2); break;
    case 'album': rect(c, 5, 4, 22, 24); rect('#f5f0e0', 9, 8, 14, 7); rect('#f5f0e0', 9, 17, 14, 7); rect('#5ac86a', 11, 10, 10, 3); rect('#f2a030', 11, 19, 10, 3); break;
    case 'bowl': rect('#9a6a3a', 5, 16, 22, 4); rect('#9a6a3a', 8, 20, 16, 5); rect(c, 7, 13, 18, 4); disc('#fff', 12, 11, 1); disc('#fff', 20, 9, 1); break;
    case 'pie': disc('#9a6a3a', 16, 17, 12); disc(c, 16, 16, 10); line('#9a6a3a', 2, 8, 12, 24, 20); line('#9a6a3a', 2, 8, 20, 24, 12); break;
    default: rect(c || '#888', 8, 8, 16, 16);
  }
}
