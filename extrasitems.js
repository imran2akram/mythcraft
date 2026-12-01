// Items for the fun extras: vehicles and kits. Ids follow on from the creatures items (see README, Ids).
// No imports, so tests can load it without Three.js. `draw(g)` paints a 32 x 32 icon.
export const FIRST_ITEM = 1229;
export const EXTRA_I = {
  COASTER_CART: FIRST_ITEM, GO_KART: FIRST_ITEM + 1, HOT_AIR_BALLOON: FIRST_ITEM + 2, SUBMARINE: FIRST_ITEM + 3,
  ZIP_HANDLE: FIRST_ITEM + 4, ROCKET_SHIP: FIRST_ITEM + 5, TREEHOUSE_KIT: FIRST_ITEM + 6,
};
const E = EXTRA_I;
export const LAST_ITEM = E.TREEHOUSE_KIT;

const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

export const EXTRA_ITEMS = {
  [E.COASTER_CART]: { name: 'Coaster Cart', draw: g => {
    box(g, '#d83a3a', 5, 13, 22, 9); box(g, '#a02828', 5, 13, 22, 3);
    disc(g, '#303030', 10, 25, 3); disc(g, '#303030', 22, 25, 3); box(g, '#ffe040', 13, 9, 6, 4);
  } },
  [E.GO_KART]: { name: 'Go-kart', draw: g => {
    box(g, '#3a9ae0', 5, 14, 22, 7); box(g, '#2a6ab0', 9, 10, 10, 5); disc(g, '#202020', 9, 24, 4); disc(g, '#202020', 23, 24, 4);
    disc(g, '#ffe040', 25, 16, 2);
  } },
  [E.HOT_AIR_BALLOON]: { name: 'Hot-air Balloon', draw: g => {
    disc(g, '#e04a4a', 16, 11, 9); box(g, '#f2f2f2', 8, 8, 16, 3); box(g, '#ffd23f', 8, 11, 16, 3);
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(10, 18); g.lineTo(12, 25); g.moveTo(22, 18); g.lineTo(20, 25); g.stroke();
    box(g, '#8a5a2a', 11, 25, 10, 5);
  } },
  [E.SUBMARINE]: { name: 'Submarine', draw: g => {
    g.fillStyle = '#f0c030'; g.beginPath(); g.ellipse(16, 18, 12, 6, 0, 0, Math.PI * 2); g.fill();
    box(g, '#f0c030', 13, 8, 6, 6); disc(g, '#9ae0ff', 11, 18, 2); disc(g, '#9ae0ff', 17, 18, 2); disc(g, '#9ae0ff', 23, 18, 2);
    box(g, '#a07a20', 15, 5, 2, 4);
  } },
  [E.ZIP_HANDLE]: { name: 'Zip Line Handle', draw: g => {
    g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.moveTo(3, 8); g.lineTo(29, 8); g.stroke();
    box(g, '#b0b0b8', 13, 6, 6, 4); box(g, '#d83a3a', 15, 10, 2, 12); box(g, '#d83a3a', 8, 21, 16, 3);
  } },
  [E.ROCKET_SHIP]: { name: 'Rocket Ship', draw: g => {
    g.fillStyle = '#f2f2f2'; g.beginPath(); g.moveTo(16, 2); g.lineTo(22, 12); g.lineTo(22, 24); g.lineTo(10, 24); g.lineTo(10, 12); g.closePath(); g.fill();
    g.fillStyle = '#d83a3a'; g.beginPath(); g.moveTo(16, 2); g.lineTo(21, 10); g.lineTo(11, 10); g.closePath(); g.fill();
    disc(g, '#6ac8ff', 16, 15, 3); box(g, '#d83a3a', 6, 20, 5, 6); box(g, '#d83a3a', 21, 20, 5, 6);
    g.fillStyle = '#ffa030'; g.beginPath(); g.moveTo(12, 24); g.lineTo(20, 24); g.lineTo(16, 31); g.closePath(); g.fill();
  } },
  [E.TREEHOUSE_KIT]: { name: 'Treehouse Kit', draw: g => {
    box(g, '#6a4420', 14, 14, 5, 16); disc(g, '#3f8f2f', 16, 9, 9);
    box(g, '#b58a4e', 8, 12, 16, 8); box(g, '#8a5a2a', 7, 10, 18, 3); box(g, '#9ad0ff', 13, 14, 4, 4);
  } },
};
