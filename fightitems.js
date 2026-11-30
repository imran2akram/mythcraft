// Items for netherite, armour, bows, shields, potions and the Totem of Undying. No imports, so tests and other
// files can load it without Three.js. Ids continue after the rides and pets items (see README, Ids).
export const FI = {
  NETHERITE_SCRAP: 1094, NETHERITE_INGOT: 1095,
  NETHERITE_PICKAXE: 1096, NETHERITE_SWORD: 1097, NETHERITE_AXE: 1098, NETHERITE_SHOVEL: 1099, NETHERITE_HOE: 1100,
  // armour: leather, iron, diamond, netherite; each is helmet, chestplate, leggings, boots (4 ids in a row)
  LEATHER_HELMET: 1101, LEATHER_CHESTPLATE: 1102, LEATHER_LEGGINGS: 1103, LEATHER_BOOTS: 1104,
  IRON_HELMET: 1105, IRON_CHESTPLATE: 1106, IRON_LEGGINGS: 1107, IRON_BOOTS: 1108,
  DIAMOND_HELMET: 1109, DIAMOND_CHESTPLATE: 1110, DIAMOND_LEGGINGS: 1111, DIAMOND_BOOTS: 1112,
  NETHERITE_HELMET: 1113, NETHERITE_CHESTPLATE: 1114, NETHERITE_LEGGINGS: 1115, NETHERITE_BOOTS: 1116,
  BOW: 1117, BATTLE_SHIELD: 1118,
  GLASS_BOTTLE: 1119, WATER_BOTTLE: 1120, BOOK: 1121,
  POTION_HEALING: 1122, POTION_SWIFTNESS: 1123, POTION_STRENGTH: 1124, POTION_NIGHT_VISION: 1125,
  POTION_FIRE_RESISTANCE: 1126, POTION_WATER_BREATHING: 1127,
  TOTEM: 1128,
};

// The netherite tools (the drawing and the tier come from items.js).
export const NETHERITE_TOOLS = {
  [FI.NETHERITE_PICKAXE]: 'pickaxe', [FI.NETHERITE_SWORD]: 'sword', [FI.NETHERITE_AXE]: 'axe',
  [FI.NETHERITE_SHOVEL]: 'shovel', [FI.NETHERITE_HOE]: 'hoe',
};

export const MATERIAL_COLORS = { leather: '#a0643a', iron: '#dcdcdc', diamond: '#4fe3e3', netherite: '#4a3f4a' };
const PIECES = ['helmet', 'chestplate', 'leggings', 'boots'];
const PIECE_NAMES = ['Helmet', 'Chestplate', 'Leggings', 'Boots'];
const MATERIALS = ['leather', 'iron', 'diamond', 'netherite'];

export const FIGHT_ITEMS = {
  [FI.NETHERITE_SCRAP]: { name: 'Netherite Scrap', fight: 'scrap' },
  [FI.NETHERITE_INGOT]: { name: 'Netherite Ingot', fight: 'ingot' },
  [FI.BOW]: { name: 'Bow', fight: 'bow' },
  [FI.BATTLE_SHIELD]: { name: 'Battle Shield', fight: 'shield' },
  [FI.GLASS_BOTTLE]: { name: 'Glass Bottle', fight: 'bottle', color: '#cfe8f0' },
  [FI.WATER_BOTTLE]: { name: 'Water Bottle', fight: 'bottle', color: '#3a72d8', full: true },
  [FI.BOOK]: { name: 'Book', fight: 'book' },
  [FI.POTION_HEALING]: { name: 'Potion of Healing', fight: 'bottle', color: '#ff4a6a', full: true },
  [FI.POTION_SWIFTNESS]: { name: 'Potion of Swiftness', fight: 'bottle', color: '#7fd8ff', full: true },
  [FI.POTION_STRENGTH]: { name: 'Potion of Strength', fight: 'bottle', color: '#c43a2a', full: true },
  [FI.POTION_NIGHT_VISION]: { name: 'Potion of Night Vision', fight: 'bottle', color: '#3a3aa8', full: true },
  [FI.POTION_FIRE_RESISTANCE]: { name: 'Potion of Fire Resistance', fight: 'bottle', color: '#ff9a2a', full: true },
  [FI.POTION_WATER_BREATHING]: { name: 'Potion of Water Breathing', fight: 'bottle', color: '#2aa8a0', full: true },
  [FI.TOTEM]: { name: 'Totem of Undying', fight: 'totem' },
};
MATERIALS.forEach((m, mi) => PIECES.forEach((p, pi) => {
  FIGHT_ITEMS[FI.LEATHER_HELMET + mi * 4 + pi] = { name: `${m[0].toUpperCase() + m.slice(1)} ${PIECE_NAMES[pi]}`, fight: p, color: MATERIAL_COLORS[m] };
}));

// Draw a 32x32 icon on canvas context `g`.
export function drawFightItem(g, it) {
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const shade = (c, a) => { g.fillStyle = `rgba(0,0,0,${a})`; return c; };
  const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const c = it.color;
  switch (it.fight) {
    case 'helmet':
      poly(c, [[6, 24], [6, 13], [10, 7], [22, 7], [26, 13], [26, 24], [21, 24], [21, 17], [11, 17], [11, 24]]);
      rect('rgba(255,255,255,.3)', 10, 9, 8, 2);
      rect('rgba(0,0,0,.25)', 6, 22, 5, 2); rect('rgba(0,0,0,.25)', 21, 22, 5, 2);
      break;
    case 'chestplate':
      poly(c, [[4, 9], [11, 6], [14, 9], [18, 9], [21, 6], [28, 9], [28, 16], [24, 16], [24, 27], [8, 27], [8, 16], [4, 16]]);
      rect('rgba(255,255,255,.28)', 11, 10, 3, 14);
      rect('rgba(0,0,0,.22)', 8, 24, 16, 3);
      break;
    case 'leggings':
      poly(c, [[7, 6], [25, 6], [26, 27], [18, 27], [16, 14], [14, 27], [6, 27]]);
      rect('rgba(0,0,0,.25)', 7, 6, 18, 3);
      rect('rgba(255,255,255,.25)', 9, 11, 2, 12);
      break;
    case 'boots':
      poly(c, [[6, 8], [14, 8], [14, 20], [20, 22], [20, 26], [6, 26]]);
      poly(c, [[18, 12], [26, 12], [26, 20], [28, 24], [28, 26], [18, 26]]);
      rect('rgba(0,0,0,.28)', 6, 24, 14, 2); rect('rgba(0,0,0,.28)', 18, 24, 10, 2);
      break;
    case 'scrap':
      poly('#6a4a40', [[8, 12], [18, 7], [26, 13], [23, 23], [12, 25], [6, 19]]);
      poly('#8a6a5a', [[8, 12], [18, 7], [20, 13], [12, 16]]);
      rect('#3a2a28', 15, 17, 4, 3);
      break;
    case 'ingot':
      poly('#4a3f4a', [[5, 22], [9, 10], [27, 10], [23, 22]]);
      poly('#6a5a6a', [[9, 10], [27, 10], [26, 13], [8, 13]]);
      rect('#b0804a', 10, 19, 12, 2);                     // a gold stripe: made with gold
      break;
    case 'bow':
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(10, 4); g.quadraticCurveTo(28, 16, 10, 28); g.stroke();
      g.strokeStyle = '#eeeeee'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(10, 4); g.lineTo(10, 28); g.stroke();
      break;
    case 'shield':
      poly('#7a5230', [[5, 5], [27, 5], [27, 17], [16, 28], [5, 17]]);
      poly('#b8bcc4', [[8, 8], [24, 8], [24, 16], [16, 24], [8, 16]]);
      rect('#7a5230', 15, 8, 2, 15); rect('#7a5230', 8, 13, 16, 2);
      break;
    case 'bottle':
      rect('#8a5a2b', 13, 4, 6, 3);                       // the cork
      rect('rgba(220,235,245,.9)', 14, 7, 4, 4);
      g.fillStyle = 'rgba(220,235,245,.85)';
      g.beginPath(); g.ellipse(16, 20, 9, 8, 0, 0, Math.PI * 2); g.fill();
      if (it.full) { g.fillStyle = c; g.beginPath(); g.ellipse(16, 21, 7, 6, 0, 0, Math.PI * 2); g.fill(); }
      rect('rgba(255,255,255,.55)', 10, 16, 3, 5);
      break;
    case 'book':
      rect('#7a3a2a', 7, 5, 18, 22); rect('#f3ead0', 9, 7, 15, 18); rect('#7a3a2a', 9, 7, 4, 18);
      rect('#b09060', 15, 11, 7, 2); rect('#b09060', 15, 15, 7, 2);
      break;
    case 'totem':
      poly('#e8c030', [[10, 4], [22, 4], [24, 10], [22, 22], [16, 28], [10, 22], [8, 10]]);
      rect('#2a8a4a', 11, 10, 4, 3); rect('#2a8a4a', 17, 10, 4, 3);       // green eyes
      rect('#3a2a10', 13, 16, 6, 2);
      rect('rgba(255,255,255,.35)', 11, 5, 5, 2);
      break;
    default:
      shade('#888', 0);
      rect('#888888', 8, 8, 16, 16);
  }
}
