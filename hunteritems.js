// Items for Team Battle hunters: Void Armour (the best armour: 22 points, never blocks more than 85%) and the
// Light-Speed Bow (its arrows hit at once along your aim). Only the Hunter Loadout and /give hand them out.
// No imports, so tests can load it without Three.js. Ids follow on from the creatures items (see README, Ids).
export const FIRST_ITEM = 1224;
const N = FIRST_ITEM;
export const HI = { VOID_HELMET: N, VOID_CHESTPLATE: N + 1, VOID_LEGGINGS: N + 2, VOID_BOOTS: N + 3, LIGHT_BOW: N + 4 };
export const VOID_COLOR = '#3b1659';
// Same shape as FIGHT_ITEMS in fightitems.js (the drawing comes from there).
export const HUNTER_ITEMS = {
  [HI.VOID_HELMET]: { name: 'Void Helmet', fight: 'helmet', color: VOID_COLOR },
  [HI.VOID_CHESTPLATE]: { name: 'Void Chestplate', fight: 'chestplate', color: VOID_COLOR },
  [HI.VOID_LEGGINGS]: { name: 'Void Leggings', fight: 'leggings', color: VOID_COLOR },
  [HI.VOID_BOOTS]: { name: 'Void Boots', fight: 'boots', color: VOID_COLOR },
  [HI.LIGHT_BOW]: { name: 'Light-Speed Bow', fight: 'bow', color: '#7fffff' },
};
export const VOID_POINTS = [5, 9, 5, 3];            // 22 in all
export const VOID_MAX_REDUCTION = 0.85;
export const LIGHT_BOW = { range: 64, cooldown: 1.5, damage: 7 };
export const HIT_CAP = 18;                          // no normal hit does more than 9 hearts (a Battle Axe crit); only a Legend's fist (20) is above it
