// Items for the creatures feature: buckets, honey, pearls, the trident, ancient seeds and the sniffer egg.
// No Three.js imports, so tests can load it without it. Ids follow on from the rides-and-pets items (see README, Ids).
import { FI } from './fightitems.js';

export const FIRST_ITEM_ID = 1142;   // after the structure items (see README, Ids)
const N = FIRST_ITEM_ID;
export const CI = {
  BUCKET: N, WATER_BUCKET: N + 1, LAVA_BUCKET: N + 2,
  AXOLOTL_PINK: N + 3, AXOLOTL_BLUE: N + 4, AXOLOTL_GOLD: N + 5, AXOLOTL_CYAN: N + 6,
  COD_BUCKET: N + 7, SALMON_BUCKET: N + 8, TROPICAL_BUCKET: N + 9, TADPOLE_BUCKET: N + 10,
  HONEY_BOTTLE: N + 11, HONEYCOMB: N + 12,
  PEARL: N + 13, TRIDENT: N + 14, TORCHFLOWER_SEEDS: N + 15, PITCHER_POD: N + 16, SNIFFER_EGG: N + 17,
};
export const FIRST_ITEM = CI.BUCKET, LAST_ITEM = CI.SNIFFER_EGG;
CI.GLASS_BOTTLE = FI.GLASS_BOTTLE;     // one Glass Bottle for everyone: the fighting item (honey and water bottles both use it)

// `cr` names the little drawing used for the icon; `fill` is the colour of what is in it.
export const CREATURE_ITEMS = {
  [CI.BUCKET]: { name: 'Bucket', cr: 'bucket' },
  [CI.WATER_BUCKET]: { name: 'Water Bucket', cr: 'bucket', fill: '#3a72d8' },
  [CI.LAVA_BUCKET]: { name: 'Lava Bucket', cr: 'bucket', fill: '#ff7a1a' },
  [CI.AXOLOTL_PINK]: { name: 'Bucket of Axolotl (Pink)', cr: 'bucket', fill: '#3a72d8', crit: '#ff9cc8' },
  [CI.AXOLOTL_BLUE]: { name: 'Bucket of Axolotl (Blue)', cr: 'bucket', fill: '#3a72d8', crit: '#5a8cff' },
  [CI.AXOLOTL_GOLD]: { name: 'Bucket of Axolotl (Gold)', cr: 'bucket', fill: '#3a72d8', crit: '#f2c230' },
  [CI.AXOLOTL_CYAN]: { name: 'Bucket of Axolotl (Cyan)', cr: 'bucket', fill: '#3a72d8', crit: '#4fe0e0' },
  [CI.COD_BUCKET]: { name: 'Bucket of Cod', cr: 'bucket', fill: '#3a72d8', crit: '#c8a878' },
  [CI.SALMON_BUCKET]: { name: 'Bucket of Salmon', cr: 'bucket', fill: '#3a72d8', crit: '#e0705a' },
  [CI.TROPICAL_BUCKET]: { name: 'Bucket of Tropical Fish', cr: 'bucket', fill: '#3a72d8', crit: '#ff9a2a' },
  [CI.TADPOLE_BUCKET]: { name: 'Bucket of Tadpole', cr: 'bucket', fill: '#3a72d8', crit: '#2a2a22' },
  [CI.HONEY_BOTTLE]: { name: 'Honey Bottle', cr: 'bottle', fill: '#f0a820' },
  [CI.HONEYCOMB]: { name: 'Honeycomb', cr: 'comb' },
  [CI.PEARL]: { name: 'Sea Pearl', cr: 'pearl' },
  [CI.TRIDENT]: { name: 'Trident', cr: 'trident' },
  [CI.TORCHFLOWER_SEEDS]: { name: 'Torchflower Seeds', cr: 'seeds', fill: '#ff7a1a' },
  [CI.PITCHER_POD]: { name: 'Pitcher Pod', cr: 'pod' },
  [CI.SNIFFER_EGG]: { name: 'Sniffer Egg', cr: 'egg' },
};

// Draw a 32x32 icon on canvas context `g`.
export function drawCreatureItem(g, it) {
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  switch (it.cr) {
    case 'bucket':
      g.fillStyle = '#b8bec4';
      g.beginPath(); g.moveTo(6, 10); g.lineTo(26, 10); g.lineTo(22, 27); g.lineTo(10, 27); g.closePath(); g.fill();
      rect('#8a9298', 6, 10, 20, 2); rect('#8a9298', 10, 24, 12, 3);
      if (it.fill) rect(it.fill, 8, 12, 16, 4);
      if (it.crit) { rect(it.crit, 11, 15, 9, 5); rect(it.crit, 19, 16, 4, 3); rect('#202020', 12, 16, 1, 1); }
      g.strokeStyle = '#6d767d'; g.lineWidth = 2; g.beginPath(); g.arc(16, 10, 8, Math.PI, 0); g.stroke();
      break;
    case 'bottle':
      rect('rgba(200,230,240,.75)', 11, 12, 10, 15); rect('rgba(200,230,240,.75)', 14, 6, 4, 7); rect('#9a6a3a', 13, 4, 6, 3);
      if (it.fill) rect(it.fill, 12, 17, 8, 9);
      break;
    case 'comb':
      for (const [x, y] of [[11, 10], [21, 10], [16, 18], [11, 26], [21, 26]]) {
        g.fillStyle = '#f0b830';
        g.beginPath();
        for (let k = 0; k < 6; k++) g.lineTo(x + 6 * Math.cos(k * Math.PI / 3 + Math.PI / 6), y + 6 * Math.sin(k * Math.PI / 3 + Math.PI / 6));
        g.closePath(); g.fill();
      }
      break;
    case 'pearl':
      disc('#e8f4f8', 16, 16, 8); disc('rgba(255,255,255,.9)', 13, 13, 3); disc('rgba(150,200,230,.5)', 19, 19, 3);
      break;
    case 'trident':
      g.strokeStyle = '#2fb3a8'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(8, 26); g.lineTo(22, 12); g.stroke();
      g.beginPath(); g.moveTo(15, 8); g.lineTo(24, 17); g.stroke();
      g.beginPath(); g.moveTo(15, 8); g.lineTo(21, 6); g.moveTo(24, 17); g.lineTo(26, 11); g.moveTo(19, 13); g.lineTo(22, 7); g.stroke();
      break;
    case 'seeds':
      for (const [x, y] of [[10, 12], [18, 10], [14, 18], [22, 18], [11, 23]]) disc(it.fill, x, y, 3);
      break;
    case 'pod':
      disc('#3f9ad0', 16, 17, 8); disc('#8ad0f0', 14, 15, 3); rect('#3f7a2a', 15, 5, 2, 5);
      break;
    case 'egg':
      g.fillStyle = '#5a7a4a';
      g.beginPath(); g.ellipse(16, 17, 9, 11, 0, 0, Math.PI * 2); g.fill();
      for (const [x, y] of [[12, 12], [19, 16], [13, 21], [20, 10]]) disc('#d86a4a', x, y, 2.4);
      break;
    default:
      disc('#cccccc', 16, 16, 8);
  }
}
