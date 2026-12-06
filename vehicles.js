// Vehicles of the normal game: cars (4 colours), bus, truck, tractor, motorbike, train (on rails), plane and helicopter.
// They are rides in pets.js (group 'vehicle'), so riding, saving, picking up and /summon all come from there.
// Go-karts, submarines and hot-air balloons are made by the Section J feature, not here.
// Pure data, no Three.js: petlogic.js adds VEHICLE_KINDS to its list, pets.js draws VEHICLE_PARTS.
import { STORE_I } from './storeblocks.js';
import { K7_KINDS, K7_PARTS } from './k7data.js';          // 19 more rides (K7 Vehicles)

// ride: 'ground' (drives on land), 'rail' (only moves along rails), 'fly' (Space up, Shift down).
// speed is blocks per second (a horse is 9). rest: the vehicle settles on the ground when nobody drives it.
const V = (name, w, h, ride, speed, seat, item, extra = {}) =>
  ({ name, w, h, group: 'vehicle', ride, speed, jump: 0, seat, saddle: false, tame: 'auto', tameItems: {}, hp: 1, item, rest: true, ...extra });

export const VEHICLE_KINDS = {
  car_red: V('Red Car', 1.3, 1, 'ground', 14, 0.5, STORE_I.CAR_RED),
  car_blue: V('Blue Car', 1.3, 1, 'ground', 14, 0.5, STORE_I.CAR_BLUE),
  car_green: V('Green Car', 1.3, 1, 'ground', 14, 0.5, STORE_I.CAR_GREEN),
  car_yellow: V('Yellow Car', 1.3, 1, 'ground', 14, 0.5, STORE_I.CAR_YELLOW),
  bus: V('Bus', 1.8, 1.9, 'ground', 10, 0.6, STORE_I.BUS),
  truck: V('Truck', 1.6, 1.5, 'ground', 11, 0.7, STORE_I.TRUCK),
  tractor: V('Tractor', 1.3, 1.4, 'ground', 7, 0.9, STORE_I.TRACTOR),
  motorbike: V('Motorbike', 0.7, 1, 'ground', 16, 0.6, STORE_I.MOTORBIKE),
  train: V('Train', 1.4, 1.5, 'rail', 12, 0.5, STORE_I.TRAIN),
  plane: V('Plane', 2.2, 1, 'fly', 20, 0.6, STORE_I.PLANE, { vspeed: 7, noFall: true }),
  helicopter: V('Helicopter', 1.6, 1.4, 'fly', 11, 0.6, STORE_I.HELICOPTER, { vspeed: 9, noFall: true }),
  ...K7_KINDS,
};
export const VEHICLE_KEYS = Object.keys(VEHICLE_KINDS);

// item id -> vehicle kind (right-click with the item to put the vehicle down)
export const VEHICLE_OF_ITEM = Object.fromEntries(VEHICLE_KEYS.map(k => [VEHICLE_KINDS[k].item, k]));

// Models: [width, height, depth, x, y, z, colour]. The front is +z.
const wheel = (x, z, r = 0.2) => [0.14, r * 2, r * 2, x, r, z, 0x222222];
const car = color => () => [
  [1.1, 0.35, 1.9, 0, 0.35, 0, color], [0.95, 0.3, 1, 0, 0.68, -0.1, color], [0.9, 0.25, 0.1, 0, 0.7, 0.4, 0xbfe4ff],
  [0.1, 0.22, 0.8, -0.46, 0.72, -0.1, 0xbfe4ff], [0.1, 0.22, 0.8, 0.46, 0.72, -0.1, 0xbfe4ff],
  wheel(-0.58, 0.6), wheel(0.58, 0.6), wheel(-0.58, -0.6), wheel(0.58, -0.6), [0.9, 0.1, 0.05, 0, 0.35, 0.96, 0xffee88],
];
export const VEHICLE_PARTS = {
  car_red: car(0xd83a3a), car_blue: car(0x3a6ad8), car_green: car(0x3aa84a), car_yellow: car(0xe8c42a),
  bus: () => [
    [1.5, 1.1, 3.4, 0, 0.8, 0, 0xf0b020], [1.52, 0.4, 3.0, 0, 1.0, -0.05, 0xbfe4ff], [1.4, 0.3, 0.1, 0, 1.0, 1.72, 0xbfe4ff],
    wheel(-0.78, 1.0, 0.28), wheel(0.78, 1.0, 0.28), wheel(-0.78, -1.0, 0.28), wheel(0.78, -1.0, 0.28),
  ],
  truck: () => [
    [1.4, 0.4, 3.0, 0, 0.55, -0.2, 0x555c66], [1.4, 1.0, 1.0, 0, 1.1, 1.1, 0xd83a3a], [1.3, 0.4, 0.1, 0, 1.3, 1.62, 0xbfe4ff],
    [1.4, 0.7, 1.8, 0, 1.05, -0.8, 0x7a8a9a],
    wheel(-0.7, 1.0, 0.28), wheel(0.7, 1.0, 0.28), wheel(-0.7, -0.4, 0.28), wheel(0.7, -0.4, 0.28), wheel(-0.7, -1.2, 0.28), wheel(0.7, -1.2, 0.28),
  ],
  tractor: () => [
    [0.9, 0.6, 1.6, 0, 0.8, 0.4, 0x3aa84a], [0.8, 0.9, 0.7, 0, 1.4, -0.3, 0x2a8a3a], [0.1, 0.5, 0.1, 0.25, 1.7, 0.5, 0x222222],
    [0.2, 0.9, 0.9, -0.55, 0.6, -0.6, 0x222222], [0.2, 0.9, 0.9, 0.55, 0.6, -0.6, 0x222222],
    [0.14, 0.5, 0.5, -0.5, 0.25, 0.9, 0x222222], [0.14, 0.5, 0.5, 0.5, 0.25, 0.9, 0x222222],
  ],
  motorbike: () => [
    [0.25, 0.3, 1.1, 0, 0.55, 0, 0xd83a3a], [0.3, 0.1, 0.5, 0, 0.75, -0.2, 0x333333], [0.7, 0.06, 0.06, 0, 0.95, 0.5, 0x555555],
    [0.12, 0.45, 0.45, 0, 0.22, 0.65, 0x222222], [0.12, 0.45, 0.45, 0, 0.22, -0.65, 0x222222], [0.1, 0.4, 0.1, 0, 0.6, 0.5, 0x777777],
  ],
  train: () => [
    [1.1, 0.9, 2.2, 0, 0.75, 0, 0x3a5a8a], [1.2, 0.2, 2.3, 0, 0.25, 0, 0x333333], [1.0, 0.5, 0.9, 0, 1.45, -0.55, 0xd83a3a],
    [0.3, 0.5, 0.3, 0, 1.4, 0.8, 0x222222], [0.9, 0.15, 0.1, 0, 0.7, 1.12, 0xffe14a], wheel(-0.62, 0.7), wheel(0.62, 0.7), wheel(-0.62, -0.7), wheel(0.62, -0.7),
  ],
  plane: () => [
    [0.6, 0.6, 2.8, 0, 0.7, 0, 0xf2f2f2], [3.6, 0.1, 0.8, 0, 0.7, 0.2, 0xcfd6dc], [1.4, 0.1, 0.5, 0, 0.8, -1.2, 0xcfd6dc],
    [0.1, 0.6, 0.5, 0, 1.1, -1.2, 0xd83a3a], [0.5, 0.25, 0.3, 0, 0.95, 0.5, 0x7ac0ff], [0.08, 0.9, 0.08, 0, 0.7, 1.45, 0x444444],
    [0.1, 0.4, 0.4, -0.5, 0.2, 0.3, 0x222222], [0.1, 0.4, 0.4, 0.5, 0.2, 0.3, 0x222222],
  ],
  helicopter: () => [
    [0.9, 0.8, 1.4, 0, 0.9, 0, 0xd83a3a], [0.7, 0.4, 0.1, 0, 1.0, 0.75, 0xbfe4ff], [0.25, 0.25, 1.6, 0, 1.0, -1.4, 0xd83a3a],
    [3.0, 0.06, 0.2, 0, 1.55, 0, 0x555555], [0.2, 0.06, 3.0, 0, 1.55, 0, 0x555555], [0.06, 0.2, 0.06, 0, 1.4, 0, 0x333333],
    [0.1, 0.1, 1.5, -0.4, 0.25, 0, 0x333333], [0.1, 0.1, 1.5, 0.4, 0.25, 0, 0x333333], [0.1, 0.4, 0.1, -0.4, 0.45, 0.4, 0x333333], [0.1, 0.4, 0.1, 0.4, 0.45, 0.4, 0x333333],
  ],
  ...K7_PARTS,
};
