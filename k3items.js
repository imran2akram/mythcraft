// K3 Weapons and armour: ten new weapons and the costume / suit armour sets. No imports, so tests and fighting.js can load it.
// Ids follow on from the Companions items (see README, Ids): 1311 to 1342.
export const FIRST_ITEM = 1311;
const N = FIRST_ITEM;
export const K3_I = {
  BOOMERANG: N, SLINGSHOT: N + 1, WATER_GUN: N + 2, SNOWBALL_CANNON: N + 3, NINJA_STAR: N + 4,
  WHIP: N + 5, LANCE: N + 6, SHOCKWAVE_HAMMER: N + 7, ICE_SWORD: N + 8, LIGHTNING_SPEAR: N + 9,
  INVIS_HOOD: N + 10, INVIS_COAT: N + 11, INVIS_TROUSERS: N + 12, INVIS_SHOES: N + 13,
  JETPACK_ARMOUR: N + 14,
  DIVING_HELMET: N + 15, DIVING_SUIT: N + 16, DIVING_FLIPPERS: N + 17,
  SPACE_HELMET: N + 18, SPACE_SUIT: N + 19, SPACE_BOOTS: N + 20,
  KNIGHT_HELMET: N + 21, KNIGHT_CHESTPLATE: N + 22, KNIGHT_LEGGINGS: N + 23, KNIGHT_BOOTS: N + 24,
  SAMURAI_HELMET: N + 25, SAMURAI_CHESTPLATE: N + 26, SAMURAI_LEGGINGS: N + 27, SAMURAI_BOOTS: N + 28,
  VIKING_HELMET: N + 29, PIRATE_HAT: N + 30, WIZARD_HAT: N + 31, WIZARD_ROBE: N + 32, SUPERHERO_CAPE: N + 33,
};
export const LAST_ITEM = K3_I.SUPERHERO_CAPE;

// ---------- weapons ----------
// dmg: melee hit (balance.js reads this; nothing is above the Netherite Sword's 8). cd: seconds between swings.
// dur: uses before it breaks. Ranged ones have no melee number (a fist).
export const K3_WEAPONS = {
  [K3_I.BOOMERANG]:        { name: 'Boomerang',        dur: 250 },
  [K3_I.SLINGSHOT]:        { name: 'Slingshot',        dur: 200 },
  [K3_I.WATER_GUN]:        { name: 'Water Gun',        dur: 0 },       // never wears out, 0 damage
  [K3_I.SNOWBALL_CANNON]:  { name: 'Snowball Cannon',  dur: 250 },
  [K3_I.NINJA_STAR]:       { name: 'Ninja Star',       dur: 0 },       // thrown and used up, stacks to 16
  [K3_I.WHIP]:             { name: 'Whip',             dmg: 4, cd: 0.5, dur: 250, reach: 0.5 },
  [K3_I.LANCE]:            { name: 'Lance',            dmg: 5, cd: 0.9, dur: 300 },
  [K3_I.SHOCKWAVE_HAMMER]: { name: 'Shockwave Hammer', dmg: 7, cd: 1.1, dur: 400 },
  [K3_I.ICE_SWORD]:        { name: 'Ice Sword',        dmg: 6, cd: 0.4, dur: 250 },
  [K3_I.LIGHTNING_SPEAR]:  { name: 'Lightning Spear',  dmg: 6, cd: 0.6, dur: 250 },
};
export const K3_DMG = {}, K3_CD = {}, K3_DUR = {};
for (const [id, w] of Object.entries(K3_WEAPONS)) {
  if (w.dmg !== undefined) { K3_DMG[id] = w.dmg; K3_CD[id] = w.cd; }
  if (w.dur) K3_DUR[id] = w.dur;
}
export const K3_MELEE = Object.keys(K3_DMG).map(Number);          // items.js makes these swords (Sharpness and so on work)
export const K3_STACKS = new Set([K3_I.NINJA_STAR]);              // everything else here is one to a slot
export const NINJA_STACK = 16;

// ---------- armour ----------
// set, slot (0 helmet, 1 chestplate, 2 leggings, 3 boots), points (iron-ish or less: iron is 15 for a set), dur, colour, knock (0.1 = 10%).
const piece = (set, slot, name, points, dur, color, knock = 0, draw = null) => ({ set, slot, name, points, dur, color, knock, draw });
export const K3_ARMOUR = {
  [K3_I.INVIS_HOOD]: piece('invis', 0, 'Invisibility Hood', 1, 90, 0xbfe3f2),
  [K3_I.INVIS_COAT]: piece('invis', 1, 'Invisibility Coat', 3, 130, 0xbfe3f2),
  [K3_I.INVIS_TROUSERS]: piece('invis', 2, 'Invisibility Trousers', 2, 120, 0xbfe3f2),
  [K3_I.INVIS_SHOES]: piece('invis', 3, 'Invisibility Shoes', 1, 100, 0xbfe3f2),
  [K3_I.JETPACK_ARMOUR]: piece('jetpack', 1, 'Jetpack Armour', 5, 240, 0xc0392b),
  [K3_I.DIVING_HELMET]: piece('diving', 0, 'Diving Helmet', 2, 160, 0xd9a441),
  [K3_I.DIVING_SUIT]: piece('diving', 1, 'Diving Suit', 4, 220, 0xd9a441),
  [K3_I.DIVING_FLIPPERS]: piece('diving', 3, 'Diving Flippers', 1, 120, 0x2f8fd0),
  [K3_I.SPACE_HELMET]: piece('space', 0, 'Space Helmet', 2, 170, 0xf2f2f2),
  [K3_I.SPACE_SUIT]: piece('space', 1, 'Space Suit', 5, 240, 0xf2f2f2),
  [K3_I.SPACE_BOOTS]: piece('space', 3, 'Space Boots', 1, 130, 0xf2f2f2),
  [K3_I.KNIGHT_HELMET]: piece('knight', 0, 'Knight Helmet', 2, 150, 0xc9ced6, 0.08),
  [K3_I.KNIGHT_CHESTPLATE]: piece('knight', 1, 'Knight Chestplate', 5, 220, 0xc9ced6, 0.08),
  [K3_I.KNIGHT_LEGGINGS]: piece('knight', 2, 'Knight Leggings', 4, 200, 0xc9ced6, 0.08),
  [K3_I.KNIGHT_BOOTS]: piece('knight', 3, 'Knight Boots', 2, 175, 0xc9ced6, 0.08),
  [K3_I.SAMURAI_HELMET]: piece('samurai', 0, 'Samurai Helmet', 2, 150, 0xb3262e),
  [K3_I.SAMURAI_CHESTPLATE]: piece('samurai', 1, 'Samurai Chestplate', 5, 220, 0xb3262e),
  [K3_I.SAMURAI_LEGGINGS]: piece('samurai', 2, 'Samurai Leggings', 4, 200, 0xb3262e),
  [K3_I.SAMURAI_BOOTS]: piece('samurai', 3, 'Samurai Boots', 2, 175, 0xb3262e),
  [K3_I.VIKING_HELMET]: piece('viking', 0, 'Viking Helmet', 2, 160, 0x9a9a9a),
  [K3_I.PIRATE_HAT]: piece('pirate', 0, 'Pirate Hat', 1, 90, 0x222222),
  [K3_I.WIZARD_HAT]: piece('wizard', 0, 'Wizard Hat', 1, 90, 0x5b3fa8),
  [K3_I.WIZARD_ROBE]: piece('wizard', 1, 'Wizard Robe', 3, 130, 0x5b3fa8),
  [K3_I.SUPERHERO_CAPE]: piece('cape', 1, 'Superhero Cape', 1, 110, 0xd0201f),
};
// How many pieces each set has (a bonus can scale with how many you wear).
export const SET_SIZE = { invis: 4, jetpack: 1, diving: 3, space: 3, knight: 4, samurai: 4, viking: 1, pirate: 1, wizard: 2, cape: 1 };
export const SET_NAMES = { invis: 'Invisibility', jetpack: 'Jetpack', diving: 'Diving suit', space: 'Space suit', knight: 'Knight', samurai: 'Samurai', viking: 'Viking', pirate: 'Pirate', wizard: 'Wizard', cape: 'Superhero' };
export const K3_ARMOUR_IDS = Object.keys(K3_ARMOUR).map(Number);

// ---------- drawing ----------
const hex = c => `#${c.toString(16).padStart(6, '0')}`;
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const line = (g, c, w, x1, y1, x2, y2) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };

const WEAPON_DRAW = {
  [K3_I.BOOMERANG]: g => { line(g, '#c98a2b', 5, 6, 8, 6, 24); line(g, '#c98a2b', 5, 6, 24, 24, 24); line(g, '#f2c230', 1.5, 6, 8, 6, 24); },
  [K3_I.SLINGSHOT]: g => { line(g, '#7a4a24', 4, 16, 28, 16, 17); line(g, '#7a4a24', 3, 16, 17, 8, 6); line(g, '#7a4a24', 3, 16, 17, 24, 6); line(g, '#d0201f', 1.5, 8, 6, 24, 6); disc(g, '#8a8a8a', 16, 6, 2.5); },
  [K3_I.WATER_GUN]: g => { rect(g, '#2f8fd0', 5, 11, 20, 8); rect(g, '#7fd8ff', 7, 13, 12, 3); rect(g, '#2f8fd0', 10, 19, 5, 8); rect(g, '#1b5f90', 25, 13, 4, 4); disc(g, '#bfeaff', 30, 15, 1.6); },
  [K3_I.SNOWBALL_CANNON]: g => { rect(g, '#6b7480', 5, 12, 20, 9); rect(g, '#4a525c', 22, 10, 5, 13); rect(g, '#dfe9f0', 7, 14, 6, 5); disc(g, '#ffffff', 29, 16, 2.4); disc(g, '#8a5a2b', 9, 25, 3); disc(g, '#8a5a2b', 19, 25, 3); },
  [K3_I.NINJA_STAR]: g => { poly(g, '#3b3f48', [[16, 3], [19, 13], [29, 16], [19, 19], [16, 29], [13, 19], [3, 16], [13, 13]]); disc(g, '#c9ced6', 16, 16, 3.5); disc(g, '#3b3f48', 16, 16, 1.4); },
  [K3_I.WHIP]: g => { rect(g, '#7a4a24', 5, 22, 5, 6); g.strokeStyle = '#a0643a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(9, 22); g.bezierCurveTo(8, 6, 22, 4, 21, 14); g.bezierCurveTo(20, 20, 27, 20, 28, 9); g.stroke(); },
  [K3_I.LANCE]: g => { line(g, '#8a5a2b', 3, 4, 28, 24, 8); poly(g, '#cfd8dc', [[28, 4], [22, 6], [26, 10]]); rect(g, '#d0201f', 8, 22, 4, 4); line(g, '#f2c230', 2, 11, 21, 15, 25); },
  [K3_I.SHOCKWAVE_HAMMER]: g => { line(g, '#7a4a24', 3, 7, 28, 19, 14); rect(g, '#6b6b7a', 15, 4, 14, 10); rect(g, '#f5b52a', 15, 8, 14, 2); rect(g, '#fff2a8', 17, 5, 3, 2); },
  [K3_I.ICE_SWORD]: g => { poly(g, '#9fe3ff', [[26, 3], [29, 6], [12, 22], [9, 19]]); poly(g, '#dff6ff', [[26, 3], [28, 5], [12, 20]]); rect(g, '#3f8fb5', 6, 19, 8, 3); line(g, '#7a4a24', 3, 6, 26, 10, 22); },
  [K3_I.LIGHTNING_SPEAR]: g => { line(g, '#8a5a2b', 3, 4, 28, 24, 8); poly(g, '#ffe14a', [[18, 2], [11, 14], [16, 14], [12, 26], [24, 11], [18, 11], [22, 2]]); poly(g, '#ffffff', [[19, 4], [15, 12], [18, 12], [16, 18], [21, 11], [18, 11]]); },
  [K3_I.VIKING_HELMET]: g => { poly(g, '#9a9a9a', [[6, 24], [6, 14], [10, 8], [22, 8], [26, 14], [26, 24], [21, 24], [21, 18], [11, 18], [11, 24]]); poly(g, '#f2ede4', [[6, 14], [2, 7], [7, 9], [9, 13]]); poly(g, '#f2ede4', [[26, 14], [30, 7], [25, 9], [23, 13]]); rect(g, '#6a6a6a', 15, 18, 2, 6); },
  [K3_I.PIRATE_HAT]: g => { poly(g, '#222222', [[2, 20], [8, 8], [16, 5], [24, 8], [30, 20], [16, 16]]); rect(g, '#f2c230', 3, 19, 26, 2); disc(g, '#ffffff', 16, 12, 2.6); rect(g, '#222222', 15, 13, 2, 3); rect(g, '#222222', 13, 11, 1.4, 1.4); rect(g, '#222222', 17.6, 11, 1.4, 1.4); },
  [K3_I.WIZARD_HAT]: g => { poly(g, '#5b3fa8', [[16, 2], [23, 22], [9, 22]]); poly(g, '#5b3fa8', [[3, 24], [29, 24], [26, 21], [6, 21]]); rect(g, '#f2c230', 10, 17, 12, 2); disc(g, '#ffe14a', 15, 11, 1.6); },
  [K3_I.WIZARD_ROBE]: g => { poly(g, '#5b3fa8', [[4, 9], [11, 6], [14, 9], [18, 9], [21, 6], [28, 9], [28, 16], [24, 16], [26, 28], [6, 28], [8, 16], [4, 16]]); disc(g, '#ffe14a', 13, 18, 1.6); disc(g, '#ffe14a', 19, 14, 1.3); disc(g, '#ffe14a', 17, 23, 1.5); },
  [K3_I.SUPERHERO_CAPE]: g => { rect(g, '#f2c230', 10, 4, 12, 3); poly(g, '#d0201f', [[10, 7], [22, 7], [28, 27], [4, 27]]); poly(g, 'rgba(0,0,0,.2)', [[16, 7], [22, 7], [28, 27], [18, 27]]); disc(g, '#f2c230', 16, 15, 3); },
  [K3_I.JETPACK_ARMOUR]: g => { poly(g, '#c0392b', [[4, 9], [11, 6], [14, 9], [18, 9], [21, 6], [28, 9], [28, 16], [24, 16], [24, 27], [8, 27], [8, 16], [4, 16]]); rect(g, '#8a8a99', 2, 12, 5, 13); rect(g, '#8a8a99', 25, 12, 5, 13); rect(g, '#ff9a1a', 3, 25, 3, 4); rect(g, '#ff9a1a', 26, 25, 3, 4); },
  [K3_I.DIVING_HELMET]: g => { disc(g, '#d9a441', 16, 16, 11); disc(g, '#7fd8ff', 16, 15, 6.5); disc(g, 'rgba(255,255,255,.6)', 14, 13, 2); rect(g, '#a67c2c', 9, 24, 14, 3); },
  [K3_I.DIVING_FLIPPERS]: g => { poly(g, '#2f8fd0', [[8, 6], [16, 6], [16, 18], [24, 28], [4, 28], [8, 18]]); rect(g, '#1b5f90', 8, 6, 8, 3); },
  [K3_I.SPACE_HELMET]: g => { disc(g, '#f2f2f2', 16, 16, 12); disc(g, '#2a3a5a', 16, 16, 8); disc(g, 'rgba(160,210,255,.5)', 13, 13, 3); rect(g, '#cfcfcf', 8, 26, 16, 3); },
};
// Icon entries for items.js. Pieces without their own drawing use the standard armour drawing (`fight`).
const PIECE_KIND = ['helmet', 'chestplate', 'leggings', 'boots'];
export const K3_ITEMS = {};
for (const [id, w] of Object.entries(K3_WEAPONS)) {
  const d = WEAPON_DRAW[id];
  K3_ITEMS[id] = { name: w.name, draw: d };
}
for (const [id, a] of Object.entries(K3_ARMOUR)) {
  const d = WEAPON_DRAW[id];
  K3_ITEMS[id] = d ? { name: a.name, draw: d } : { name: a.name, fight: PIECE_KIND[a.slot], color: hex(a.color) };
}
