// Items for the tools and workstations feature: compass, clock, spyglass, lead, name tag, shears, crossbow, mace,
// brush, goat horn, recovery compass, bundle, music discs and pottery sherds.
// No Three.js imports, so tests can load it alone. Ids follow on from the creature items (see README, Ids).

export const FIRST_ITEM_ID = 1160;
const N = FIRST_ITEM_ID;
export const TI = {
  COMPASS: N, CLOCK: N + 1, SPYGLASS: N + 2, LEAD: N + 3, NAME_TAG: N + 4, SHEARS: N + 5, CROSSBOW: N + 6, MACE: N + 7,
  BRUSH: N + 8, GOAT_HORN: N + 9, RECOVERY_COMPASS: N + 10, BUNDLE: N + 11,
  DISC_MEADOW: N + 12, DISC_CAVE: N + 13, DISC_STARS: N + 14, DISC_DANCE: N + 15,
  SHERD_ARROW: N + 16, SHERD_HEART: N + 17, SHERD_SUN: N + 18, SHERD_SNORT: N + 19,
};
export const FIRST_ITEM = TI.COMPASS, LAST_ITEM = TI.SHERD_SNORT;

export const DISCS = [TI.DISC_MEADOW, TI.DISC_CAVE, TI.DISC_STARS, TI.DISC_DANCE];
export const SHERDS = [TI.SHERD_ARROW, TI.SHERD_HEART, TI.SHERD_SUN, TI.SHERD_SNORT];

// How many uses before they break (fighting.js maxDurability), and the ones that never share a stack.
export const TOOL_DURABILITY = { [TI.CROSSBOW]: 465, [TI.MACE]: 500, [TI.SHEARS]: 238, [TI.BRUSH]: 64, [TI.SPYGLASS]: 0 };
export const TOOL_UNSTACKABLE = [TI.CROSSBOW, TI.MACE, TI.SHEARS, TI.BRUSH, TI.SPYGLASS, TI.GOAT_HORN, TI.BUNDLE, TI.RECOVERY_COMPASS];

// `tl` names the little drawing used for the icon (drawToolItem); `color` tints it.
export const TOOL_ITEMS = {
  [TI.COMPASS]: { name: 'Compass', tl: 'compass', color: '#d33' },
  [TI.CLOCK]: { name: 'Clock', tl: 'clock' },
  [TI.SPYGLASS]: { name: 'Spyglass', tl: 'spyglass' },
  [TI.LEAD]: { name: 'Lead', tl: 'lead' },
  [TI.NAME_TAG]: { name: 'Name Tag', tl: 'tag' },
  [TI.SHEARS]: { name: 'Shears', tl: 'shears' },
  [TI.CROSSBOW]: { name: 'Crossbow', tl: 'crossbow' },
  [TI.MACE]: { name: 'Mace', tl: 'mace' },
  [TI.BRUSH]: { name: 'Brush', tl: 'brush' },
  [TI.GOAT_HORN]: { name: 'Goat Horn', tl: 'horn' },
  [TI.RECOVERY_COMPASS]: { name: 'Recovery Compass', tl: 'compass', color: '#7a3cd8' },
  [TI.BUNDLE]: { name: 'Bundle', tl: 'bundle' },
  [TI.DISC_MEADOW]: { name: 'Music Disc: Meadow', tl: 'disc', color: '#4caf50' },
  [TI.DISC_CAVE]: { name: 'Music Disc: Deep Cave', tl: 'disc', color: '#5a5a9a' },
  [TI.DISC_STARS]: { name: 'Music Disc: Starlight', tl: 'disc', color: '#e8c030' },
  [TI.DISC_DANCE]: { name: 'Music Disc: Dance Party', tl: 'disc', color: '#e0457b' },
  [TI.SHERD_ARROW]: { name: 'Arrow Pottery Sherd', tl: 'sherd', color: '#c8683a', mark: 'arrow' },
  [TI.SHERD_HEART]: { name: 'Heart Pottery Sherd', tl: 'sherd', color: '#c8683a', mark: 'heart' },
  [TI.SHERD_SUN]: { name: 'Sun Pottery Sherd', tl: 'sherd', color: '#c8683a', mark: 'sun' },
  [TI.SHERD_SNORT]: { name: 'Snort Pottery Sherd', tl: 'sherd', color: '#c8683a', mark: 'snort' },
};
// itemIcon (items.js) calls `draw` when an item has one.
for (const it of Object.values(TOOL_ITEMS)) it.draw = g => drawToolItem(g, it);

// Draw a 32x32 icon on canvas context `g`.
export function drawToolItem(g, it) {
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const line = (c, w, x0, y0, x1, y1) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  switch (it.tl) {
    case 'compass':
      disc('#8a8a8a', 16, 16, 12); disc('#e8e8e8', 16, 16, 10);
      g.fillStyle = it.color; g.beginPath(); g.moveTo(16, 6); g.lineTo(20, 16); g.lineTo(12, 16); g.closePath(); g.fill();
      g.fillStyle = '#444'; g.beginPath(); g.moveTo(16, 26); g.lineTo(20, 16); g.lineTo(12, 16); g.closePath(); g.fill();
      break;
    case 'clock':
      disc('#b8860b', 16, 16, 12); disc('#f8f0d0', 16, 16, 10);
      line('#333', 2, 16, 16, 16, 8); line('#333', 2, 16, 16, 22, 19);
      break;
    case 'spyglass':
      line('#b8860b', 7, 7, 25, 17, 15); line('#8a5a2b', 9, 16, 16, 25, 7); rect('#6ad0f0', 24, 4, 2, 2);
      break;
    case 'lead':
      g.strokeStyle = '#c8a060'; g.lineWidth = 3; g.beginPath(); g.arc(11, 11, 6, 0, Math.PI * 2); g.stroke();
      line('#c8a060', 3, 15, 15, 24, 24); rect('#888', 22, 22, 6, 6);
      break;
    case 'tag':
      g.fillStyle = '#e8dcb8'; g.beginPath(); g.moveTo(6, 10); g.lineTo(22, 10); g.lineTo(27, 16); g.lineTo(22, 22); g.lineTo(6, 22); g.closePath(); g.fill();
      disc('#555', 10, 16, 2); rect('#777', 14, 14, 8, 2); rect('#777', 14, 18, 6, 2);
      break;
    case 'shears':
      line('#cfcfcf', 3, 8, 6, 22, 20); line('#cfcfcf', 3, 22, 6, 8, 20);
      disc('#d33', 8, 24, 4); disc('#d33', 24, 24, 4);
      break;
    case 'crossbow':
      line('#7a4a24', 4, 6, 24, 24, 24); line('#7a4a24', 3, 16, 24, 16, 8);
      g.strokeStyle = '#aaa'; g.lineWidth = 2; g.beginPath(); g.arc(16, 22, 12, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      line('#ddd', 2, 16, 8, 16, 24);
      break;
    case 'mace':
      line('#7a4a24', 4, 8, 26, 20, 14); disc('#6a6a72', 22, 10, 7); disc('#9a9aa2', 20, 8, 3);
      for (const [x, y] of [[22, 2], [29, 10], [22, 18], [15, 10]]) rect('#6a6a72', x - 1, y - 1, 3, 3);
      break;
    case 'brush':
      line('#8a5a2b', 3, 6, 26, 20, 12); rect('#c8a060', 18, 6, 8, 8); rect('#e8d8a0', 20, 4, 6, 3);
      break;
    case 'horn':
      g.fillStyle = '#e8dcb8'; g.beginPath(); g.moveTo(6, 22); g.quadraticCurveTo(8, 6, 26, 8); g.lineTo(26, 14); g.quadraticCurveTo(14, 14, 12, 24); g.closePath(); g.fill();
      rect('#8a8a8a', 6, 22, 7, 3);
      break;
    case 'bundle':
      g.fillStyle = '#a8703a'; g.beginPath(); g.ellipse(16, 19, 10, 9, 0, 0, Math.PI * 2); g.fill();
      rect('#7a4a24', 11, 6, 10, 6); rect('#c8a060', 13, 4, 6, 3); rect('#e8c070', 14, 15, 4, 4);
      break;
    case 'disc':
      disc('#1a1a1a', 16, 16, 12); disc(it.color, 16, 16, 5); disc('#333', 16, 16, 1.5);
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.beginPath(); g.arc(16, 16, 9, 0.3, 1.6); g.stroke();
      break;
    case 'sherd': {
      g.fillStyle = it.color; g.beginPath(); g.moveTo(6, 8); g.lineTo(24, 5); g.lineTo(27, 16); g.lineTo(20, 26); g.lineTo(8, 22); g.closePath(); g.fill();
      g.fillStyle = '#f0d8b0';
      if (it.mark === 'arrow') { line('#f0d8b0', 2, 10, 20, 22, 10); rect('#f0d8b0', 19, 8, 5, 3); }
      else if (it.mark === 'heart') { disc('#f0d8b0', 13, 12, 3); disc('#f0d8b0', 19, 12, 3); g.beginPath(); g.moveTo(10, 14); g.lineTo(22, 14); g.lineTo(16, 22); g.closePath(); g.fill(); }
      else if (it.mark === 'sun') { disc('#f0d8b0', 16, 15, 4); for (let k = 0; k < 8; k++) rect('#f0d8b0', 16 + Math.cos(k * Math.PI / 4) * 8 - 1, 15 + Math.sin(k * Math.PI / 4) * 8 - 1, 2, 2); }
      else { rect('#f0d8b0', 11, 13, 10, 6); rect('#7a3a1a', 13, 15, 2, 2); rect('#7a3a1a', 17, 15, 2, 2); }
      break;
    }
    default: disc('#888', 16, 16, 8);
  }
}
