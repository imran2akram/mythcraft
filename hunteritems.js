// Items for Team Battle hunters: Void Armour (the best armour: 22 points, never blocks more than 85%) and the
// Light-Speed Bow (its arrows hit at once along your aim). Only the Hunter Loadout and /give hand them out.
// No imports, so tests can load it without Three.js. Ids follow on from the creatures items (see README, Ids).
export const FIRST_ITEM = 1224;
const N = FIRST_ITEM;
export const HI = { VOID_HELMET: N, VOID_CHESTPLATE: N + 1, VOID_LEGGINGS: N + 2, VOID_BOOTS: N + 3, LIGHT_BOW: N + 4 };
// Loadout extras, appended after the newest items of the other features (ids 1269 on): weapons, bows, the Radar Compass
// and three more armour sets (4 ids each: helmet, chestplate, leggings, boots).
export const FIRST_EXTRA = 1269;
const E = FIRST_EXTRA;
Object.assign(HI, {
  NETHERITE_BATTLE_AXE: E, SPEAR: E + 1, SCYTHE: E + 2, WAR_HAMMER: E + 3, TWIN_DAGGERS: E + 4,
  TRIPLE_BOW: E + 5, EXPLOSIVE_CROSSBOW: E + 6, ICE_BOW: E + 7, RADAR_COMPASS: E + 8,
  SHADOW_HELMET: E + 9, SHADOW_CHESTPLATE: E + 10, SHADOW_LEGGINGS: E + 11, SHADOW_BOOTS: E + 12,
  STORM_HELMET: E + 13, STORM_CHESTPLATE: E + 14, STORM_LEGGINGS: E + 15, STORM_BOOTS: E + 16,
  FROST_HELMET: E + 17, FROST_CHESTPLATE: E + 18, FROST_LEGGINGS: E + 19, FROST_BOOTS: E + 20,
});
export const VOID_COLOR = '#3b1659';
// Same shape as FIGHT_ITEMS in fightitems.js (the drawing comes from there).
export const HUNTER_ITEMS = {
  [HI.VOID_HELMET]: { name: 'Void Helmet', fight: 'helmet', color: VOID_COLOR },
  [HI.VOID_CHESTPLATE]: { name: 'Void Chestplate', fight: 'chestplate', color: VOID_COLOR },
  [HI.VOID_LEGGINGS]: { name: 'Void Leggings', fight: 'leggings', color: VOID_COLOR },
  [HI.VOID_BOOTS]: { name: 'Void Boots', fight: 'boots', color: VOID_COLOR },
  [HI.LIGHT_BOW]: { name: 'Light-Speed Bow', fight: 'bow', color: '#7fffff' },
  [HI.NETHERITE_BATTLE_AXE]: { name: 'Netherite Battle Axe', shape: 'axe', color: '#4a3f4a' },
  [HI.SPEAR]: { name: 'Spear', shape: 'sword', color: '#cfd8dc' },
  [HI.SCYTHE]: { name: 'Scythe', shape: 'hoe', color: '#6b6b7a' },
  [HI.WAR_HAMMER]: { name: 'War Hammer', shape: 'axe', color: '#8d8d99' },
  [HI.TWIN_DAGGERS]: { name: 'Twin Daggers', shape: 'sword', color: '#b0bec5' },
  [HI.TRIPLE_BOW]: { name: 'Triple-shot Bow', fight: 'bow', color: '#ffb347' },
  [HI.EXPLOSIVE_CROSSBOW]: { name: 'Explosive Crossbow', fight: 'bow', color: '#e04a2a' },
  [HI.ICE_BOW]: { name: 'Ice Bow', fight: 'bow', color: '#bfefff' },
  [HI.RADAR_COMPASS]: { name: 'Radar Compass', shape: 'blob', color: '#3ad17a' },
};
// The three extra armour sets: [name, colour, first id]
export const EXTRA_SETS = { shadow: ['Shadow', '#1a1a26', HI.SHADOW_HELMET], storm: ['Storm', '#4aa3ff', HI.STORM_HELMET], frost: ['Frost', '#bfe9ff', HI.FROST_HELMET] };
for (const [name, color, first] of Object.values(EXTRA_SETS)) {
  ['helmet', 'chestplate', 'leggings', 'boots'].forEach((piece, i) => {
    HUNTER_ITEMS[first + i] = { name: `${name} ${piece[0].toUpperCase() + piece.slice(1)}`, fight: piece, color };
  });
}
export const VOID_POINTS = [5, 9, 5, 3];            // 22 in all
export const VOID_MAX_REDUCTION = 0.85;
export const LIGHT_BOW = { range: 64, cooldown: 1.5, damage: 7 };
export const HIT_CAP = 9;                           // no single hit in Team Battle does more than 4.5 hearts
// Hunter bows shoot at once along your aim (like the Light-Speed Bow) and use no arrows. `rays` arrows fan out by `spread`
// radians; `blast` is the radius of the Explosive Crossbow's blast (it hurts players, never blocks); `slow` seconds of slowness.
export const HUNTER_BOWS = {
  [HI.LIGHT_BOW]: { name: 'Light-Speed Bow', range: LIGHT_BOW.range, cooldown: LIGHT_BOW.cooldown, damage: LIGHT_BOW.damage, rays: 1, spread: 0, color: 0x9fffff },
  [HI.TRIPLE_BOW]: { name: 'Triple-shot Bow', range: 40, cooldown: 1.2, damage: 4, rays: 3, spread: 0.1, color: 0xffb347 },
  [HI.EXPLOSIVE_CROSSBOW]: { name: 'Explosive Crossbow', range: 48, cooldown: 2.5, damage: 6, rays: 1, spread: 0, blast: 3, blastDamage: 4, color: 0xe04a2a },
  [HI.ICE_BOW]: { name: 'Ice Bow', range: 40, cooldown: 1, damage: 5, rays: 1, spread: 0, slow: 3, color: 0xbfefff },
};
// Armour specials, by the set's name (kitFor / fighting.js): Shadow hides your name tag and halves how visible you are,
// Storm is 15% faster and takes less knockback, Frost slows the players who hit you.
export const SPECIALS = {
  shadow: { hideTag: true, visible: 0.5 },
  storm: { speedMul: 1.15, knockMul: 0.5 },
  frost: { slowAttackers: 2 },
};
export const SLOW_MUL = 0.5;                        // walking speed while slowed (Frost armour, Ice Bow)
export const MAX_SLOW = 5;                          // seconds, whatever a message says
