// Recipes of the K7 vehicles (added to the list in recipes.js, so they are in the Recipe Book too).
// Most are a vehicle you already have plus a few things (hand grid works too); the small ones are made from scratch.
import { B } from './blocks.js';
import { I } from './items.js';

const P = B.PLANKS, S = I.STICK, IR = I.IRON_INGOT, R = I.REDSTONE, C = I.COAL;
const h = (shapeless, out) => ({ station: 'hand', shapeless, out: [out, 1] });
const c = (pattern, key, out) => ({ station: 'crafting', pattern, key, out: [out, 1] });

export const K7_RECIPES = [
  h([I.TRUCK, I.WATER_BUCKET, R], I.FIRE_ENGINE),
  h([I.CAR_BLUE, R, IR], I.POLICE_CAR),
  h([I.CAR_RED, B.WOOL, I.APPLE], I.AMBULANCE),
  h([I.TRUCK, I.SNOWBALL, I.HONEYCOMB], I.ICE_CREAM_VAN),
  h([I.BUS, I.GOLD_INGOT, C], I.SCHOOL_BUS),
  h([I.TRUCK, IR, IR, IR], I.MONSTER_TRUCK),
  h([I.MOTORBIKE, IR, IR], I.QUAD_BIKE),
  c(['PPP', 'C.C'], { P, C }, I.SKATEBOARD),
  c(['.S.', '.S.', 'CPC'], { S, P, C }, I.SCOOTER),
  c(['.S.', 'CIC', 'C.C'], { S, I: IR, C }, I.BICYCLE),
  h([I.BOAT, B.WOOL, B.WOOL, S], I.SAILING_SHIP),
  h([I.BOAT, IR, R], I.SPEEDBOAT),
  h([I.BOAT, R, R], I.JET_SKI),
  h([I.BOAT, IR, IR, R], I.HOVERCRAFT),
  h([I.HOT_AIR_BALLOON, IR, R], I.BLIMP),
  c(['FFF', '.S.', '.S.'], { F: I.FEATHER, S }, I.GLIDER),
  h([I.PLANE, I.ENDER_PEARL, I.CRYSTAL], I.UFO),
  h([I.ROCKET_SHIP, I.PLANE, IR], I.SPACE_SHUTTLE),
  h([I.CAR_RED, R, I.GOLD_INGOT], I.HOT_ROD),
  h([I.TRUCK, IR, IR, I.SNOWBALL], I.TANK),
];
