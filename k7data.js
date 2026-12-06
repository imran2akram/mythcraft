// K7 Vehicles: 20 more rides as data (stats, seats, model parts, icons) plus the pure rules of their special powers
// (ambulance heal cap, tank snowballs, UFO beam, ship wind, step height). No Three.js and no imports, so tests load it alone.
// They are rides in pets.js (group 'vehicle'), added to vehicles.js; the things you see (water, sirens, beam) are in k7fx.js.
export const K7_FIRST_ITEM = 1364;
export const K7_KEYS = [
  'fire_engine', 'police_car', 'ambulance', 'ice_cream_van', 'school_bus', 'monster_truck', 'quad_bike', 'skateboard', 'scooter', 'bicycle',
  'sailing_ship', 'speedboat', 'jet_ski', 'hovercraft', 'blimp', 'glider', 'ufo', 'space_shuttle', 'hot_rod', 'tank',
];
export const K7_I = {};
K7_KEYS.forEach((k, i) => { K7_I[k.toUpperCase()] = K7_FIRST_ITEM + i; });
export const K7_LAST_ITEM = K7_FIRST_ITEM + K7_KEYS.length - 1;

// ---------- stats ----------
// ride: 'ground', 'fly', 'boat' (water only), 'hover' (land and water). speed: blocks per second (a horse is 9).
// seats: how many people it holds (only the driver is simulated). Special powers are flags read by k7fx.js.
const V = (key, name, w, h, ride, speed, seat, extra = {}) => [key, {
  name, w, h, group: 'vehicle', ride, speed, jump: 0, seat, saddle: false, tame: 'auto', tameItems: {}, hp: 1,
  item: K7_I[key.toUpperCase()], rest: true, k7: true, seats: 1, fuel: false, ...extra,
}];
export const K7_KINDS = Object.fromEntries([
  V('fire_engine', 'Fire Engine', 1.6, 1.6, 'ground', 10, 0.8, { spray: true, siren: true, seats: 2 }),
  V('police_car', 'Police Car', 1.3, 1, 'ground', 15, 0.5, { siren: true, seats: 2 }),
  V('ambulance', 'Ambulance', 1.5, 1.5, 'ground', 13, 0.7, { siren: true, heals: true, seats: 2 }),
  V('ice_cream_van', 'Ice Cream Van', 1.5, 1.6, 'ground', 9, 0.7, { sell: true, seats: 2 }),
  V('school_bus', 'School Bus', 1.8, 1.9, 'ground', 9, 0.6, { seats: 6 }),
  V('monster_truck', 'Monster Truck', 1.8, 1.9, 'ground', 8, 1.3, { jump: 12, stepV: 12, seats: 2 }),
  V('quad_bike', 'Quad Bike', 1, 0.9, 'ground', 12, 0.55, { jump: 9 }),
  V('skateboard', 'Skateboard', 0.5, 0.25, 'ground', 6, 0.2, { path: true }),
  V('scooter', 'Scooter', 0.45, 0.9, 'ground', 7, 0.3, { path: true }),
  V('bicycle', 'Bicycle', 0.5, 1, 'ground', 8, 0.5, { path: true }),
  V('sailing_ship', 'Sailing Ship', 2.2, 2.4, 'boat', 6, 0.6, { wind: true, seats: 4 }),
  V('speedboat', 'Speedboat', 1.2, 0.7, 'boat', 15, 0.45, { seats: 2 }),
  V('jet_ski', 'Jet Ski', 0.7, 0.6, 'boat', 12, 0.4),
  V('hovercraft', 'Hovercraft', 1.6, 0.8, 'hover', 10, 0.5, { seats: 2 }),
  V('blimp', 'Blimp', 1.6, 1.4, 'fly', 3.5, 0.6, { vspeed: 2.5, noFall: true, seats: 3 }),
  V('glider', 'Glider', 2.4, 0.6, 'fly', 13, 0.4, { vspeed: 6, noFall: true, glide: true, sink: 2.2 }),
  V('ufo', 'UFO', 1.8, 0.8, 'fly', 9, 0.4, { vspeed: 8, noFall: true, beam: true }),
  V('hot_rod', 'Hot-rod Car', 1.2, 0.8, 'ground', 18, 0.45),
  V('tank', 'Tank', 1.6, 1.3, 'ground', 5, 0.9, { shoots: true, seats: 2 }),
]);
// The Space Shuttle is not a ride on the ground: right click it in your hand to blast off, like the Rocket Ship.
export const K7_LAUNCHERS = { [K7_I.SPACE_SHUTTLE]: 'space_shuttle' };
export const K7_BOAT_OF_ITEM = Object.fromEntries(Object.entries(K7_KINDS).filter(([, d]) => d.ride === 'boat').map(([k, d]) => [d.item, k]));
export const K7_KEYS_RIDES = Object.keys(K7_KINDS);

// ---------- models: [width, height, depth, x, y, z, colour, tag]. The front is +z. ----------
const wheel = (x, z, r = 0.2) => [0.14, r * 2, r * 2, x, r, z, 0x222222];
const sirenBar = (y, z) => [[0.2, 0.12, 0.2, -0.18, y, z, 0xff2020, 'sirenA'], [0.2, 0.12, 0.2, 0.18, y, z, 0x2060ff, 'sirenB']];
const win = (w, h, d, x, y, z) => [w, h, d, x, y, z, 0xbfe4ff];
const van = (body, roof, len = 2.4) => [
  [1.3, 0.8, len, 0, 0.7, 0, body], [1.2, 0.35, 0.9, 0, 1.28, len * 0.28, roof], win(1.1, 0.3, 0.1, 0, 1.3, len * 0.28 + 0.46),
  wheel(-0.68, len * 0.32, 0.26), wheel(0.68, len * 0.32, 0.26), wheel(-0.68, -len * 0.32, 0.26), wheel(0.68, -len * 0.32, 0.26),
];
export const K7_PARTS = {
  fire_engine: () => [...van(0xd82a2a, 0xd82a2a, 3.0), [0.5, 0.1, 2.0, 0, 1.2, -0.4, 0xdddddd], [0.08, 0.08, 1.4, 0, 1.4, -0.3, 0xc0c0c0],
    [0.2, 0.2, 0.9, 0, 1.0, 1.5, 0x9a9a9a], ...sirenBar(1.55, 0.9)],
  police_car: () => [
    [1.1, 0.35, 1.9, 0, 0.35, 0, 0x2a3a8a], [0.95, 0.3, 1, 0, 0.68, -0.1, 0xf2f2f2], win(0.9, 0.25, 0.1, 0, 0.7, 0.4),
    wheel(-0.58, 0.6), wheel(0.58, 0.6), wheel(-0.58, -0.6), wheel(0.58, -0.6), ...sirenBar(0.9, -0.1)],
  ambulance: () => [...van(0xf4f4f4, 0xf4f4f4), [0.9, 0.12, 0.9, 0, 1.0, -0.2, 0xd82a2a], [0.2, 0.5, 0.05, 0, 0.8, -1.22, 0xd82a2a], ...sirenBar(1.5, 0.7)],
  ice_cream_van: () => [...van(0xf7c6dd, 0xffffff), [0.9, 0.5, 0.05, 0, 0.9, -0.2, 0xfff3b0], [0.35, 0.35, 0.35, 0, 1.6, -0.3, 0xffe9c8], [0.3, 0.3, 0.3, 0, 1.9, -0.3, 0xff7bc8]],
  school_bus: () => [
    [1.5, 1.1, 3.4, 0, 0.8, 0, 0xf2b81a], [1.52, 0.4, 3.0, 0, 1.05, -0.05, 0xbfe4ff], [1.4, 0.3, 0.1, 0, 1.0, 1.72, 0xbfe4ff],
    [1.52, 0.08, 3.4, 0, 0.7, 0, 0x222222], [0.5, 0.15, 0.05, 0, 1.45, 1.72, 0xffffff],
    wheel(-0.78, 1.0, 0.28), wheel(0.78, 1.0, 0.28), wheel(-0.78, -1.0, 0.28), wheel(0.78, -1.0, 0.28)],
  monster_truck: () => [
    [1.3, 0.5, 2.2, 0, 1.2, 0, 0x3aa84a], [1.1, 0.45, 1.0, 0, 1.65, -0.2, 0x2a8a3a], win(0.95, 0.3, 0.1, 0, 1.68, 0.32),
    [1.0, 0.1, 0.1, 0, 1.0, 1.1, 0x222222],
    ...[[-0.95, 0.7], [0.95, 0.7], [-0.95, -0.7], [0.95, -0.7]].map(([x, z]) => [0.45, 1.1, 1.1, x, 0.55, z, 0x222222])],
  quad_bike: () => [
    [0.6, 0.3, 1.2, 0, 0.55, 0, 0xe86a1a], [0.35, 0.12, 0.45, 0, 0.78, -0.2, 0x222222], [0.8, 0.06, 0.06, 0, 0.95, 0.4, 0x555555],
    ...[[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.45], [0.5, -0.45]].map(([x, z]) => [0.25, 0.4, 0.4, x, 0.2, z, 0x222222])],
  skateboard: () => [[0.4, 0.06, 1.1, 0, 0.14, 0, 0x8a5a2a], [0.4, 0.02, 0.2, 0, 0.18, 0.5, 0xd83a3a], wheel(-0.16, 0.4, 0.07), wheel(0.16, 0.4, 0.07), wheel(-0.16, -0.4, 0.07), wheel(0.16, -0.4, 0.07)],
  scooter: () => [[0.3, 0.06, 0.9, 0, 0.18, 0, 0x3a9ae0], [0.06, 0.9, 0.06, 0, 0.6, 0.4, 0x777777], [0.4, 0.06, 0.06, 0, 1.05, 0.4, 0x333333], wheel(0, 0.4, 0.1), wheel(0, -0.38, 0.1)],
  bicycle: () => [[0.06, 0.06, 0.9, 0, 0.55, 0, 0xd83a3a], [0.06, 0.5, 0.06, 0, 0.55, -0.3, 0xd83a3a], [0.06, 0.55, 0.06, 0, 0.7, 0.4, 0x777777],
    [0.4, 0.06, 0.06, 0, 0.98, 0.4, 0x333333], [0.2, 0.06, 0.3, 0, 0.85, -0.35, 0x222222], wheel(0, 0.5, 0.3), wheel(0, -0.5, 0.3)],
  sailing_ship: () => [
    [1.6, 0.6, 3.4, 0, 0.35, 0, 0x8a5a2a], [1.2, 0.3, 1.0, 0, 0.8, 1.5, 0x7a4a1a], [1.4, 0.4, 0.8, 0, 0.8, -1.4, 0x7a4a1a],
    [0.1, 3.0, 0.1, 0, 2.0, 0.2, 0x6a4a2a], [0.05, 2.0, 1.8, 0, 2.3, -0.2, 0xf2f2f2], [0.05, 1.2, 1.0, 0, 2.0, 0.9, 0xe8e0d0], [0.05, 0.3, 0.4, 0, 3.6, 0.2, 0xd83a3a]],
  speedboat: () => [[0.9, 0.35, 2.4, 0, 0.25, 0, 0xf2f2f2], [0.9, 0.12, 0.8, 0, 0.5, 1.0, 0xd83a3a], win(0.7, 0.3, 0.1, 0, 0.62, 0.25), [0.9, 0.2, 0.4, 0, 0.35, -1.2, 0x555555], [0.1, 0.4, 0.2, 0, 0.3, -1.45, 0x333333]],
  jet_ski: () => [[0.5, 0.3, 1.5, 0, 0.25, 0, 0xffd23f], [0.4, 0.1, 0.5, 0, 0.5, -0.3, 0x222222], [0.4, 0.08, 0.06, 0, 0.75, 0.3, 0x333333], [0.06, 0.3, 0.06, 0, 0.6, 0.3, 0x555555], [0.6, 0.1, 0.4, 0, 0.2, -0.7, 0x2a6ab0]],
  hovercraft: () => [[1.5, 0.3, 2.2, 0, 0.3, 0, 0x3a6ad8], [1.7, 0.18, 2.4, 0, 0.12, 0, 0x2a2a30], [1.0, 0.4, 0.9, 0, 0.7, 0.2, 0xf2f2f2], win(0.8, 0.2, 0.1, 0, 0.75, 0.66),
    [0.08, 0.9, 0.08, 0, 0.9, -0.9, 0x555555], [0.8, 0.5, 0.06, 0, 1.2, -0.95, 0x222222]],
  blimp: () => [[1.3, 1.1, 3.6, 0, 1.4, 0, 0xc8d4e0], [1.0, 0.9, 3.0, 0, 1.4, 0, 0xe8eef4], [0.8, 0.3, 1.0, 0, 0.55, 0, 0x8a5a2a], [1.1, 0.06, 0.6, 0, 1.4, -1.8, 0xd83a3a], [0.06, 1.1, 0.6, 0, 1.4, -1.8, 0xd83a3a]],
  glider: () => [[0.3, 0.25, 1.2, 0, 0.55, 0, 0xf2f2f2], [4.2, 0.05, 0.8, 0, 0.8, 0.1, 0xe8602a], [1.2, 0.05, 0.4, 0, 0.7, -0.7, 0xe8602a], [0.05, 0.4, 0.3, 0, 0.9, -0.7, 0xd83a3a]],
  ufo: () => [[1.8, 0.25, 1.8, 0, 0.35, 0, 0x9aa4b0], [1.2, 0.2, 1.2, 0, 0.18, 0, 0x6a747f], [0.8, 0.4, 0.8, 0, 0.65, 0, 0x7ae0b0], [0.15, 0.12, 0.15, -0.7, 0.3, 0.7, 0xffe14a], [0.15, 0.12, 0.15, 0.7, 0.3, 0.7, 0xffe14a], [0.15, 0.12, 0.15, 0, 0.3, -0.9, 0xffe14a]],
  hot_rod: () => [
    [1.0, 0.3, 2.2, 0, 0.4, 0, 0xe8601a], [0.7, 0.25, 0.8, 0, 0.7, -0.2, 0xe8601a], win(0.65, 0.2, 0.08, 0, 0.72, 0.22), [0.3, 0.3, 0.6, 0, 0.7, 0.8, 0xc0c0c0],
    [0.9, 0.1, 0.9, 0, 0.65, -0.9, 0xffd23f], wheel(-0.58, 0.7, 0.26), wheel(0.58, 0.7, 0.26), wheel(-0.62, -0.7, 0.32), wheel(0.62, -0.7, 0.32)],
  tank: () => [
    [1.3, 0.5, 2.2, 0, 0.55, 0, 0x5a6a3a], [0.5, 0.35, 2.4, -0.75, 0.3, 0, 0x2a2a2a], [0.5, 0.35, 2.4, 0.75, 0.3, 0, 0x2a2a2a],
    [0.9, 0.35, 1.0, 0, 1.0, -0.1, 0x4a5a2a], [0.18, 0.18, 1.5, 0, 1.05, 1.0, 0x3a3a3a, 'barrel'], [0.2, 0.1, 0.2, 0, 1.25, -0.2, 0x333333]],
};

// ---------- icons (32 x 32) ----------
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const wheels = (g, xs, y, r = 3.2) => { for (const x of xs) { disc(g, '#222', x, y, r); disc(g, '#aaa', x, y, r * 0.4); } };
const vanIcon = (body, extra) => g => { rect(g, body, 3, 9, 26, 13); rect(g, '#bfe4ff', 20, 11, 7, 5); wheels(g, [9, 23], 23); if (extra) extra(g); };
const boatIcon = (hull, extra) => g => { g.fillStyle = hull; g.beginPath(); g.moveTo(3, 18); g.lineTo(29, 18); g.lineTo(24, 26); g.lineTo(8, 26); g.closePath(); g.fill(); if (extra) extra(g); };
export const K7_ICON_DRAW = {
  fire_engine: vanIcon('#d82a2a', g => { rect(g, '#ddd', 6, 6, 14, 3); rect(g, '#2060ff', 22, 6, 3, 3); }),
  police_car: vanIcon('#2a3a8a', g => { rect(g, '#f2f2f2', 8, 13, 10, 4); rect(g, '#ff2020', 12, 6, 3, 3); rect(g, '#2060ff', 16, 6, 3, 3); }),
  ambulance: vanIcon('#f4f4f4', g => { rect(g, '#d82a2a', 8, 12, 8, 3); rect(g, '#d82a2a', 10.5, 9.5, 3, 8); rect(g, '#ff2020', 20, 6, 3, 3); }),
  ice_cream_van: vanIcon('#f7c6dd', g => { rect(g, '#fff3b0', 6, 12, 8, 5); disc(g, '#ff7bc8', 16, 6, 3); rect(g, '#ffe9c8', 14.5, 8, 3, 3); }),
  school_bus: g => { rect(g, '#f2b81a', 2, 10, 28, 12); for (const x of [5, 11, 17, 23]) rect(g, '#bfe4ff', x, 12, 4, 4); rect(g, '#222', 2, 19, 28, 2); wheels(g, [8, 24], 23); },
  monster_truck: g => { rect(g, '#3aa84a', 6, 8, 20, 9); rect(g, '#bfe4ff', 17, 9, 6, 4); disc(g, '#222', 9, 22, 6.5); disc(g, '#222', 23, 22, 6.5); disc(g, '#aaa', 9, 22, 2.5); disc(g, '#aaa', 23, 22, 2.5); },
  quad_bike: g => { rect(g, '#e86a1a', 8, 12, 16, 6); rect(g, '#222', 12, 9, 7, 3); rect(g, '#555', 20, 7, 6, 2); wheels(g, [7, 25], 22, 4); wheels(g, [10, 22], 22, 3.5); },
  skateboard: g => { rect(g, '#8a5a2a', 3, 17, 26, 4); rect(g, '#d83a3a', 24, 15, 5, 3); wheels(g, [8, 24], 24, 2.5); },
  scooter: g => { rect(g, '#3a9ae0', 5, 21, 22, 3); rect(g, '#777', 24, 6, 2, 16); rect(g, '#333', 20, 5, 9, 2); wheels(g, [8, 25], 26, 3); },
  bicycle: g => { wheels(g, [8, 24], 21, 6); rect(g, '#d83a3a', 9, 12, 14, 2); rect(g, '#d83a3a', 9, 12, 2, 9); rect(g, '#777', 22, 8, 2, 12); rect(g, '#333', 20, 7, 7, 2); },
  sailing_ship: boatIcon('#8a5a2a', g => { rect(g, '#6a4a2a', 15, 3, 2, 16); g.fillStyle = '#f2f2f2'; g.beginPath(); g.moveTo(14, 4); g.lineTo(5, 17); g.lineTo(14, 17); g.fill(); g.beginPath(); g.moveTo(18, 6); g.lineTo(27, 17); g.lineTo(18, 17); g.fill(); }),
  speedboat: boatIcon('#f2f2f2', g => { rect(g, '#d83a3a', 8, 14, 10, 4); rect(g, '#bfe4ff', 18, 14, 5, 4); }),
  jet_ski: boatIcon('#ffd23f', g => { rect(g, '#222', 9, 14, 8, 4); rect(g, '#555', 19, 8, 2, 10); rect(g, '#333', 17, 7, 7, 2); }),
  hovercraft: g => { rect(g, '#2a2a30', 3, 20, 26, 4); rect(g, '#3a6ad8', 5, 14, 22, 7); rect(g, '#f2f2f2', 10, 9, 10, 6); rect(g, '#222', 5, 6, 2, 9); rect(g, '#555', 3, 6, 6, 3); },
  blimp: g => { g.fillStyle = '#c8d4e0'; g.beginPath(); g.ellipse(16, 13, 14, 7, 0, 0, Math.PI * 2); g.fill(); rect(g, '#d83a3a', 1, 11, 4, 4); rect(g, '#8a5a2a', 12, 21, 8, 4); },
  glider: g => { g.fillStyle = '#e8602a'; g.beginPath(); g.moveTo(2, 14); g.lineTo(16, 8); g.lineTo(30, 14); g.lineTo(16, 12); g.closePath(); g.fill(); rect(g, '#f2f2f2', 14, 14, 4, 8); },
  ufo: g => { g.fillStyle = '#9aa4b0'; g.beginPath(); g.ellipse(16, 17, 14, 5, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#7ae0b0'; g.beginPath(); g.ellipse(16, 13, 6, 5, 0, Math.PI, 0); g.fill(); for (const x of [8, 16, 24]) disc(g, '#ffe14a', x, 19, 1.6); },
  space_shuttle: g => { g.fillStyle = '#f2f2f2'; g.beginPath(); g.moveTo(16, 2); g.lineTo(21, 10); g.lineTo(21, 24); g.lineTo(11, 24); g.lineTo(11, 10); g.closePath(); g.fill(); rect(g, '#222', 11, 11, 10, 3); g.fillStyle = '#2a3a5a'; g.beginPath(); g.moveTo(11, 16); g.lineTo(3, 26); g.lineTo(11, 24); g.fill(); g.beginPath(); g.moveTo(21, 16); g.lineTo(29, 26); g.lineTo(21, 24); g.fill(); rect(g, '#ff8a1a', 13, 24, 6, 4); },
  hot_rod: g => { rect(g, '#e8601a', 3, 15, 26, 6); rect(g, '#e8601a', 10, 10, 9, 6); rect(g, '#bfe4ff', 12, 11, 4, 4); rect(g, '#ffd23f', 3, 12, 5, 3); wheels(g, [9, 23], 23); disc(g, '#222', 7, 23, 4.2); },
  tank: g => { rect(g, '#2a2a2a', 3, 18, 26, 7); wheels(g, [7, 12, 17, 22, 26], 22, 2.2); rect(g, '#5a6a3a', 6, 13, 20, 6); rect(g, '#4a5a2a', 10, 8, 10, 6); rect(g, '#3a3a3a', 19, 10, 11, 2.5); },
};
export const K7_ITEMS = {};
for (const k of K7_KEYS) K7_ITEMS[K7_I[k.toUpperCase()]] = { name: k === 'ufo' ? 'UFO' : k.split('_').map(w => w[0].toUpperCase() + w.slice(1)).join(' ').replace('Hot Rod', 'Hot-rod Car').replace('Space Shuttle', 'Space Shuttle'), draw: K7_ICON_DRAW[k] };

// ---------- rules (pure) ----------
const GRAVITY = 28;
// How high a hop of up speed v lifts a vehicle (gravity 28). A normal hop is 1.1 blocks; the monster truck clears 2.
export const stepHeight = v => (v * v) / (2 * GRAVITY);
export const STEP_V_DEFAULT = 8.5;
export const hopSpeed = def => Math.min(def.stepV || STEP_V_DEFAULT, def.jump || 8);

// The ambulance heals its driver slowly and never above the cap (7 hearts): it helps, it does not make you invincible.
export const AMBULANCE = { rate: 0.25, cap: 14 };
export const ambulanceHeal = (health, dt) => Math.max(0, Math.min(AMBULANCE.rate * dt, AMBULANCE.cap - health));

// Fire engine: water puts out a burning monster (returns true when it did).
export function douse(mob) {
  if (!mob || !(mob.burnT > 0)) return false;
  mob.burnT = 0;
  return true;
}

// Tank: a snowball. No damage and no block damage, just a push away from the shot.
export const TANK_SHOT = { damage: 0, knock: 7, blockDamage: 0, speed: 26, cooldown: 0.6 };
export function tankHit(mob, from) {
  if (!mob || !mob.pos) return TANK_SHOT.damage;
  const dx = mob.pos.x - from.x, dz = mob.pos.z - from.z, l = Math.hypot(dx, dz) || 1;
  mob.kx = dx / l * TANK_SHOT.knock; mob.kz = dz / l * TANK_SHOT.knock; mob.knockT = 0.3;
  return TANK_SHOT.damage;                     // (hp is never touched)
}

// UFO beam: lifts one animal up for a moment, then sets it down on the ground, unharmed.
export const BEAM = { range: 7, hold: 6, lift: 2.6 };
export const makeBeam = () => ({ held: null, t: 0 });
export function beamPick(beam, candidates, ufo) {
  if (beam.held) return null;
  let best = null, bd = BEAM.range;
  for (const m of candidates) {
    if (!m || !m.def || m.hp <= 0 || m.def.boss || !(m.def.animal || m.def.passive)) continue;
    if (m.pos.y > ufo.y) continue;                            // below the UFO only
    const d = Math.hypot(m.pos.x - ufo.x, m.pos.z - ufo.z) + (ufo.y - m.pos.y) * 0.3;
    if (d < bd) { bd = d; best = m; }
  }
  if (best) { beam.held = best; beam.t = 0; }
  return best;
}
// Keep the held animal under the UFO. Returns true when the time ran out (the caller then sets it down).
export function beamTick(beam, dt, ufo) {
  const m = beam.held;
  if (!m) return false;
  beam.t += dt;
  m.pos.x = ufo.x; m.pos.z = ufo.z; m.pos.y = Math.max(m.pos.y, ufo.y - BEAM.lift);
  if (m.vel) { m.vel.x = 0; m.vel.y = 0; m.vel.z = 0; }
  return beam.t >= BEAM.hold;
}
// Set the animal down on the ground below (no fall, no damage). Returns it, or null.
export function beamRelease(beam, groundY) {
  const m = beam.held;
  if (!m) return null;
  m.pos.y = groundY;
  if (m.vel) { m.vel.x = 0; m.vel.y = 0; m.vel.z = 0; }
  m.fallPeak = groundY;
  beam.held = null; beam.t = 0;
  return m;
}

// Sailing ship: a wind that slowly turns. With the wind behind you it is fast, into the wind it is slow.
export const windAngle = t => t * 0.07 + 1.2 * Math.sin(t * 0.013);
export function windMul(hx, hz, t) {
  const l = Math.hypot(hx, hz);
  if (l < 1e-6) return 1;
  const a = windAngle(t), cos = (hx * Math.sin(a) + hz * Math.cos(a)) / l;
  return 0.55 + 0.9 * (1 + cos) / 2;            // 0.55 against the wind, 1.45 with it
}
export const PATH_MUL = 1.8;                     // skateboard, scooter and bicycle on a path
