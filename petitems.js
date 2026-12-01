// Items for rides and pets. No imports, so tests can load it without Three.js.
// Ids continue after the other features' items (see README, Ids).
export const PET_I = {
  BONE: 1084, SADDLE: 1085, APPLE: 1072, GOLDEN_APPLE: 1086, SLIMEBALL: 1087, SCUTE: 1088,
  WOLF_ARMOR: 1089, PHOENIX_FEATHER: 1090, BOAT: 1091, MAGIC_CARPET: 1092, ROBOT_MINER: 1093,
};
// APPLE is the one Apple of the game modes (items.js defines it). Raw Meat is gone: pets take the survival meats
// instead (raw and cooked beef, porkchop, chicken and mutton). test/pets.test.mjs checks these ids against items.js.
export const MEAT = [1039, 1040, 1041, 1042, 1043, 1044, 1045, 1046];
const P = PET_I;

// `pet` names the little drawing used for the icon.
export const PET_ITEMS = {
  [P.BONE]: { name: 'Bone', pet: 'bone' },
  [P.SADDLE]: { name: 'Saddle', pet: 'saddle' },
  [P.GOLDEN_APPLE]: { name: 'Golden Apple', pet: 'apple', color: '#f2c230' },
  [P.SLIMEBALL]: { name: 'Slimeball', pet: 'ball', color: '#6fdc4a' },
  [P.SCUTE]: { name: 'Scute', pet: 'scute' },
  [P.WOLF_ARMOR]: { name: 'Wolf Armor', pet: 'armor' },
  [P.PHOENIX_FEATHER]: { name: 'Phoenix Feather', pet: 'feather' },
  [P.BOAT]: { name: 'Boat', pet: 'boat' },
  [P.MAGIC_CARPET]: { name: 'Magic Carpet', pet: 'carpet' },
  [P.ROBOT_MINER]: { name: 'Robot Miner', pet: 'robot' },
};

// Draw a 32x32 icon on canvas context `g`.
export function drawPetItem(g, it) {
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  switch (it.pet) {
    case 'bone':
      g.strokeStyle = '#f0ead8'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(9, 23); g.lineTo(23, 9); g.stroke();
      disc('#f0ead8', 7, 21, 3); disc('#f0ead8', 11, 25, 3); disc('#f0ead8', 21, 7, 3); disc('#f0ead8', 25, 11, 3);
      break;
    case 'saddle':
      rect('#7a4a24', 5, 12, 22, 9); rect('#a8693a', 8, 9, 16, 4); rect('#c8c8c8', 6, 21, 4, 5); rect('#c8c8c8', 22, 21, 4, 5);
      break;
    case 'meat':
      disc('#c2453f', 15, 16, 9); disc('#e88a80', 12, 13, 3); rect('#f0ead8', 21, 21, 7, 3);
      break;
    case 'apple':
      disc(it.color, 16, 18, 9); rect('#6b4a2b', 15, 5, 2, 6); rect('#5cb85c', 17, 6, 5, 3);
      if (it.color === '#f2c230') { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(11, 13, 4, 4); }
      break;
    case 'ball':
      disc(it.color, 16, 16, 9); disc('rgba(255,255,255,.4)', 12, 12, 3);
      break;
    case 'scute':
      g.fillStyle = '#9a8b6a';
      g.beginPath(); g.moveTo(16, 5); g.lineTo(26, 12); g.lineTo(22, 26); g.lineTo(10, 26); g.lineTo(6, 12); g.closePath(); g.fill();
      rect('#c9bb94', 13, 12, 6, 8);
      break;
    case 'armor':
      rect('#9aa4ad', 5, 12, 22, 10); rect('#c4ccd2', 8, 9, 16, 4); rect('#6d767d', 5, 20, 22, 3);
      break;
    case 'feather':
      g.fillStyle = '#ff8a1a';
      g.beginPath(); g.moveTo(8, 26); g.quadraticCurveTo(10, 6, 26, 5); g.quadraticCurveTo(25, 20, 8, 26); g.fill();
      g.strokeStyle = '#ffd24a'; g.lineWidth = 2; g.beginPath(); g.moveTo(8, 26); g.lineTo(23, 8); g.stroke();
      break;
    case 'boat':
      g.fillStyle = '#a0743e';
      g.beginPath(); g.moveTo(3, 14); g.lineTo(29, 14); g.lineTo(24, 25); g.lineTo(8, 25); g.closePath(); g.fill();
      rect('#7a5230', 6, 12, 20, 3); rect('#6b4a2b', 15, 4, 2, 9);
      break;
    case 'carpet':
      rect('#b03ad6', 4, 12, 24, 10); rect('#ffd24a', 4, 12, 24, 2); rect('#ffd24a', 4, 20, 24, 2); rect('#ff7be8', 9, 15, 14, 4);
      break;
    case 'robot':
      rect('#b8c0c8', 8, 10, 16, 14); rect('#ff3b2f', 11, 14, 4, 4); rect('#ff3b2f', 17, 14, 4, 4);
      rect('#6d767d', 10, 6, 2, 4); rect('#6d767d', 20, 6, 2, 4); rect('#6d767d', 9, 24, 5, 4); rect('#6d767d', 18, 24, 5, 4);
      break;
    case 'robotdog':
      rect('#b8c0c8', 6, 14, 18, 8); rect('#b8c0c8', 20, 8, 8, 8); rect('#4fd6ff', 24, 10, 2, 2); rect('#e03030', 18, 13, 3, 2);
      rect('#6d767d', 7, 22, 3, 5); rect('#6d767d', 19, 22, 3, 5); rect('#6d767d', 3, 12, 4, 2);
      break;
    default:
      disc('#cccccc', 16, 16, 8);
  }
}
