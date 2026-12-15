// K2 Traps and redstone: blocks, items and textures. No imports, so tests can load it alone.
// Ids follow on from the K1, K3 and the Enchanted Book (README, Ids): blocks 505 and up, items 1348 and up. Change FIRST_ID / FIRST_ITEM only.
//
// Hidden states: a lit laser / sensor / lock / door / latch / gate is a second id of the same block, the Counter and the Display
// have 16 ids each (one per number 0 to 15). The second ids are listed in TRAP_HIDDEN so the creative inventory skips them.

export const FIRST_ID = 505;
export const FIRST_ITEM = 1348;

const LIST = [
  ['TRAP_SPIKES',       { name: 'Spike Trap', solid: false, flat: 0.25, target: true, hard: 1, all: 'trap_spikes' }],
  ['FALLING_FLOOR',     { name: 'Falling Floor', hard: 1, all: 'trap_falling' }],
  ['NET_TRAP',          { name: 'Net Trap', solid: false, flat: 0.12, target: true, hard: 0.5, all: 'trap_net' }],
  ['ARROW_WALL',        { name: 'Arrow Wall', hard: 2, all: 'trap_arrow' }],
  ['FLAME_JET',         { name: 'Flame Jet', solid: false, flat: 0.2, target: true, hard: 1.5, all: 'trap_flame' }],
  ['WATER_TRAP',        { name: 'Water Trap', solid: false, flat: 0.12, target: true, hard: 1, all: 'trap_water' }],
  ['ALARM_BELL',        { name: 'Alarm Bell', hard: 1.5, all: 'trap_bell' }],
  ['LASER_EMITTER',     { name: 'Laser Emitter', hard: 2, all: 'trap_laser' }],
  ['LASER_EMITTER_ON',  { name: 'Laser Emitter (tripped)', hard: 2, all: 'trap_laser_on' }],
  ['SEC_CAMERA',        { name: 'Security Camera', hard: 1.5, all: 'trap_camera' }],
  ['MONITOR',           { name: 'Monitor', hard: 1.5, all: 'trap_monitor' }],
  ['MOTION_SENSOR',     { name: 'Motion Sensor', hard: 1, all: 'trap_motion' }],
  ['MOTION_SENSOR_ON',  { name: 'Motion Sensor (sees you)', hard: 1, all: 'trap_motion_on' }],
  ['KEYPAD_LOCK',       { name: 'Keypad Lock', hard: 2, all: 'trap_keypad' }],
  ['KEYPAD_LOCK_ON',    { name: 'Keypad Lock (open)', hard: 2, all: 'trap_keypad_on' }],
  ['FINGERPRINT_DOOR',  { name: 'Fingerprint Door', hard: 3, all: 'trap_finger' }],
  ['FINGERPRINT_DOOR_OPEN', { name: 'Fingerprint Door (open)', solid: false, hard: 3, all: 'trap_finger_open' }],
  ['AUTO_TURRET',       { name: 'Auto Turret', hard: 2, all: 'trap_turret' }],
  ['TRAP_CHEST',        { name: 'Teleport Trap Chest', hard: 1, all: 'trap_chest' }],
  ['FAKE_FLOOR',        { name: 'Fake Floor', solid: false, target: true, hard: 0.8, all: 'stone' }],
  ['MEMORY_CELL',       { name: 'Memory Cell', hard: 1.5, all: 'trap_memory' }],
  ['MEMORY_CELL_ON',    { name: 'Memory Cell (on)', hard: 1.5, all: 'trap_memory_on' }],
  ['GATE_AND',          { name: 'AND Gate', hard: 1.5, all: 'gate_and' }],
  ['GATE_AND_ON',       { name: 'AND Gate (on)', hard: 1.5, all: 'gate_and_on' }],
  ['GATE_OR',           { name: 'OR Gate', hard: 1.5, all: 'gate_or' }],
  ['GATE_OR_ON',        { name: 'OR Gate (on)', hard: 1.5, all: 'gate_or_on' }],
  ['GATE_NOT',          { name: 'NOT Gate', hard: 1.5, all: 'gate_not' }],
  ['GATE_NOT_ON',       { name: 'NOT Gate (on)', hard: 1.5, all: 'gate_not_on' }],
  ['GATE_XOR',          { name: 'XOR Gate', hard: 1.5, all: 'gate_xor' }],
  ['GATE_XOR_ON',       { name: 'XOR Gate (on)', hard: 1.5, all: 'gate_xor_on' }],
];
export const TRAP_B = {};
export const TRAP_BLOCKS = [];
LIST.forEach(([key, def], i) => { TRAP_B[key] = FIRST_ID + i; TRAP_BLOCKS.push(def); });

// The Counter and the Display show a number 0 to 15: sixteen ids each, in order.
export const COUNTER_IDS = [], DISPLAY_IDS = [];
for (let n = 0; n < 16; n++) {
  COUNTER_IDS.push(FIRST_ID + TRAP_BLOCKS.length);
  TRAP_BLOCKS.push({ name: n ? `Counter (${n})` : 'Counter', hard: 1.5, all: `counter_${n}` });
}
for (let n = 0; n < 16; n++) {
  DISPLAY_IDS.push(FIRST_ID + TRAP_BLOCKS.length);
  TRAP_BLOCKS.push({ name: n ? `Number Display (${n})` : 'Number Display', hard: 1.5, all: `display_${n}` });
}
TRAP_B.COUNTER = COUNTER_IDS[0];
TRAP_B.DISPLAY = DISPLAY_IDS[0];
export const LAST_ID = FIRST_ID + TRAP_BLOCKS.length - 1;

// Every block that is only another state of a listed block.
export const TRAP_HIDDEN = new Set([
  TRAP_B.LASER_EMITTER_ON, TRAP_B.MOTION_SENSOR_ON, TRAP_B.KEYPAD_LOCK_ON, TRAP_B.FINGERPRINT_DOOR_OPEN, TRAP_B.MEMORY_CELL_ON,
  TRAP_B.GATE_AND_ON, TRAP_B.GATE_OR_ON, TRAP_B.GATE_NOT_ON, TRAP_B.GATE_XOR_ON,
  ...COUNTER_IDS.slice(1), ...DISPLAY_IDS.slice(1),
]);
// Breaking any state gives the base block.
export const TRAP_DROPS = new Map([
  [TRAP_B.LASER_EMITTER_ON, TRAP_B.LASER_EMITTER], [TRAP_B.MOTION_SENSOR_ON, TRAP_B.MOTION_SENSOR], [TRAP_B.KEYPAD_LOCK_ON, TRAP_B.KEYPAD_LOCK],
  [TRAP_B.FINGERPRINT_DOOR_OPEN, TRAP_B.FINGERPRINT_DOOR], [TRAP_B.MEMORY_CELL_ON, TRAP_B.MEMORY_CELL],
  [TRAP_B.GATE_AND_ON, TRAP_B.GATE_AND], [TRAP_B.GATE_OR_ON, TRAP_B.GATE_OR], [TRAP_B.GATE_NOT_ON, TRAP_B.GATE_NOT], [TRAP_B.GATE_XOR_ON, TRAP_B.GATE_XOR],
  ...COUNTER_IDS.slice(1).map(id => [id, COUNTER_IDS[0]]), ...DISPLAY_IDS.slice(1).map(id => [id, DISPLAY_IDS[0]]),
]);

// Items: the Robot Guard (put it down and it patrols) and the Maze Builder.
export const TRAP_I = { ROBOT_GUARD: FIRST_ITEM, MAZE_BUILDER: FIRST_ITEM + 1 };
export const TRAP_ITEMS = {
  [TRAP_I.ROBOT_GUARD]: { name: 'Robot Guard', draw(g) {
    g.fillStyle = '#7a7a84'; g.fillRect(15, 2, 2, 5);                       // antenna
    g.fillStyle = '#ff5050'; g.fillRect(14, 1, 4, 3);
    g.fillStyle = '#b0b4bc'; g.fillRect(8, 7, 16, 11);                      // head
    g.fillStyle = '#4a4a54'; g.fillRect(10, 10, 4, 4); g.fillRect(18, 10, 4, 4);
    g.fillStyle = '#5ee6a8'; g.fillRect(11, 11, 2, 2); g.fillRect(19, 11, 2, 2);
    g.fillStyle = '#4a4a54'; g.fillRect(11, 15, 10, 2);
    g.fillStyle = '#8a8e98'; g.fillRect(10, 19, 12, 9);                     // body
    g.fillStyle = '#4a4a54'; g.fillRect(13, 21, 6, 4);
  } },
  [TRAP_I.MAZE_BUILDER]: { name: 'Maze Builder', draw(g) {
    g.fillStyle = '#2f7a3a'; g.fillRect(4, 4, 24, 24);
    g.fillStyle = '#9ad86a';
    for (const [x, y, w, h] of [[6, 6, 20, 2], [6, 6, 2, 12], [10, 10, 2, 14], [14, 10, 10, 2], [20, 14, 2, 10], [14, 18, 2, 8], [6, 24, 14, 2], [24, 6, 2, 18]]) g.fillRect(x, y, w, h);
  } },
};

// ---------- textures ----------
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const box = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const disc = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) <= r;
const frame = (x, y, c) => (x === 0 || y === 0 || x === 15 || y === 15 ? rgb(c) : null);

// 3 x 5 letters and numbers (rows of 3 bits) for the gate, counter and display faces.
const FONT = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'], A: ['010', '101', '111', '101', '101'], O: ['111', '101', '101', '101', '111'],
  N: ['101', '111', '111', '101', '101'], X: ['101', '101', '010', '101', '101'],
};
// Is pixel (x, y) part of `text` drawn at scale s from (x0, y0)?
function glyph(x, y, text, s, x0, y0) {
  const gx = x - x0, gy = y - y0;
  if (gx < 0 || gy < 0 || gy >= 5 * s) return false;
  const i = Math.floor(gx / (4 * s)), gi = gx - i * 4 * s;
  if (i >= text.length || gi >= 3 * s) return false;
  const rows = FONT[text[i]];
  return !!rows && rows[Math.floor(gy / s)][Math.floor(gi / s)] === '1';
}
const numberFace = (n, body, panel, ink) => (x, y) => {
  const text = String(n), s = text.length > 1 ? 2 : 3;
  const w = text.length * 4 * s - s, x0 = Math.floor((16 - w) / 2), y0 = Math.floor((16 - 5 * s) / 2);
  const edge = frame(x, y, body); if (edge) return edge;
  return glyph(x, y, text, s, x0, y0) ? rgb(ink) : rgb(panel);
};
const gateFace = (letter, base, lit) => (x, y) => {
  const edge = frame(x, y, lit ? '#ffe070' : '#1c1c22'); if (edge) return edge;
  if (glyph(x, y, letter, 3, 3, 4)) return rgb(lit ? '#ffffff' : '#d8d8e0');
  if (box(x, y, 2, 12, 13, 13)) return rgb(lit ? '#ffe070' : '#2a2a30');     // a little bar under the letter: the signal line
  return rgb(base);
};
const lens = (cx, cy, r, c, body) => (x, y) => (disc(x, y, cx, cy, r) ? rgb(c) : disc(x, y, cx, cy, r + 2) ? rgb('#1c1c22') : rgb(body));

export const TRAP_TILES = {
  trap_spikes: (x, y) => ((x % 4 === 1 || x % 4 === 2) && (y % 4 === 1 || y % 4 === 2) ? rgb(y % 4 === 1 ? '#f0f0f6' : '#b8b8c2') : rgb('#4a4a52')),
  trap_falling: (x, y) => ((x * 3 + y * 5) % 17 === 0 || (x - y + 16) % 11 === 0 ? rgb('#5a5a5a') : rgb('#7c7c7c')),
  trap_net: (x, y) => (x % 4 === 0 || y % 4 === 0 ? rgb('#d8c690') : rgb('#4a3a24')),
  trap_arrow: (x, y) => (box(x, y, 3, 7, 12, 8) ? rgb('#16161c') : box(x, y, 2, 6, 13, 9) ? rgb('#4a4a50') : rgb('#7f7f7f')),
  trap_flame: (x, y) => (disc(x, y, 7.5, 7.5, 3) ? rgb(y < 8 ? '#ffd24a' : '#ff7a1a') : disc(x, y, 7.5, 7.5, 5.5) ? rgb('#2a2a30') : rgb('#5a5a62')),
  trap_water: (x, y) => (box(x, y, 6, 6, 9, 9) ? rgb('#101830') : (x + y) % 4 < 2 ? rgb('#3a72d8') : rgb('#5a92f0')),
  trap_bell: (x, y) => (box(x, y, 7, 2, 8, 3) ? rgb('#8a6a20') : disc(x, y, 7.5, 8, 5) && y < 12 ? rgb('#f0c030') : box(x, y, 3, 11, 12, 12) ? rgb('#d8a820') : disc(x, y, 7.5, 13, 1.5) ? rgb('#5a3a10') : rgb('#6a4a28')),
  trap_laser: lens(7.5, 7.5, 2.5, '#8a1a1a', '#3a3a44'),
  trap_laser_on: lens(7.5, 7.5, 3, '#ff3030', '#5a2a2a'),
  trap_camera: (x, y) => (disc(x, y, 7.5, 7.5, 3) ? rgb('#5ac8ff') : disc(x, y, 7.5, 7.5, 5) ? rgb('#16161c') : box(x, y, 0, 0, 15, 2) ? rgb('#8a8e98') : rgb('#b0b4bc')),
  trap_monitor: (x, y) => frame(x, y, '#2a2a30') || (box(x, y, 2, 2, 13, 13) ? (y % 3 === 0 ? rgb('#2a8a4a') : rgb('#3ad870')) : rgb('#16161c')),
  trap_motion: (x, y) => (disc(x, y, 7.5, 12, 1.5) ? rgb('#2a2a30') : Math.abs(Math.hypot(x - 7.5, y - 12) - 4) < 0.8 || Math.abs(Math.hypot(x - 7.5, y - 12) - 8) < 0.8 ? rgb('#7a7a84') : rgb('#e8e8ee')),
  trap_motion_on: (x, y) => (disc(x, y, 7.5, 12, 1.5) ? rgb('#16161c') : Math.abs(Math.hypot(x - 7.5, y - 12) - 4) < 0.8 || Math.abs(Math.hypot(x - 7.5, y - 12) - 8) < 0.8 ? rgb('#ff5050') : rgb('#ffd0d0')),
  trap_keypad: (x, y) => frame(x, y, '#2a2a30') || (box(x, y, 3, 2, 12, 3) ? rgb('#3ad870') : (x % 4 !== 3 && y % 4 !== 1 && box(x, y, 3, 5, 12, 13)) ? rgb('#e0e0e8') : rgb('#6a6a74')),
  trap_keypad_on: (x, y) => frame(x, y, '#2a2a30') || (box(x, y, 3, 2, 12, 3) ? rgb('#ffffff') : (x % 4 !== 3 && y % 4 !== 1 && box(x, y, 3, 5, 12, 13)) ? rgb('#7aff9a') : rgb('#3a8a54')),
  trap_finger: (x, y) => (Math.abs(Math.hypot((x - 7.5) / 1, (y - 8) / 1.3) % 2.2) < 0.7 && Math.hypot(x - 7.5, (y - 8) / 1.3) < 6.5 ? rgb('#5ac8ff') : frame(x, y, '#2a2a30') || rgb('#9aa0aa')),
  trap_finger_open: (x, y) => (Math.abs(Math.hypot((x - 7.5) / 1, (y - 8) / 1.3) % 2.2) < 0.7 && Math.hypot(x - 7.5, (y - 8) / 1.3) < 6.5 ? rgb('#7aff9a') : frame(x, y, '#3a5a44') || rgb('#6a8a74')),
  trap_turret: (x, y) => (box(x, y, 6, 6, 9, 9) ? rgb('#16161c') : disc(x, y, 7.5, 7.5, 5.5) ? rgb('#4a4a54') : (x + y) % 8 === 0 ? rgb('#3a5a3a') : rgb('#5a7a5a')),
  trap_chest: (x, y) => (box(x, y, 6, 6, 9, 9) ? rgb('#d03030') : y === 5 || y === 10 ? rgb('#3a3a40') : (x + y * 2) % 7 === 0 ? rgb('#8a5a28') : rgb('#a57b3f')),
  trap_memory: (x, y) => frame(x, y, '#1c1c22') || (disc(x, y, 7.5, 7.5, 3.5) && !disc(x, y, 7.5, 7.5, 1.5) ? rgb('#8a8ae0') : rgb('#3a3a6a')),
  trap_memory_on: (x, y) => frame(x, y, '#ffe070') || (disc(x, y, 7.5, 7.5, 3.5) ? rgb('#ffffff') : rgb('#6a6ad0')),
  gate_and: gateFace('A', '#2a6a4a', false), gate_and_on: gateFace('A', '#3aa070', true),
  gate_or: gateFace('O', '#2a4a8a', false), gate_or_on: gateFace('O', '#3a70d0', true),
  gate_not: gateFace('N', '#8a3a3a', false), gate_not_on: gateFace('N', '#d05a5a', true),
  gate_xor: gateFace('X', '#7a3a8a', false), gate_xor_on: gateFace('X', '#b05ad0', true),
};
for (let n = 0; n < 16; n++) {
  TRAP_TILES[`counter_${n}`] = numberFace(n, '#2a2a32', '#16161c', '#ff9a2a');
  TRAP_TILES[`display_${n}`] = numberFace(n, '#1c1c22', '#06100a', '#5aff8a');
}
export const TRAP_TILE_NAMES = Object.keys(TRAP_TILES);
export const TRAP_COLORS = {
  trap_spikes: '#8a8a94', trap_falling: '#707070', trap_net: '#a89868', trap_arrow: '#6a6a6a', trap_flame: '#e0701a', trap_water: '#3a72d8',
  trap_bell: '#d8a820', trap_laser: '#5a3a3a', trap_laser_on: '#ff3030', trap_camera: '#9aa0aa', trap_monitor: '#2a8a4a', trap_motion: '#d8d8e0',
  trap_motion_on: '#ff5050', trap_keypad: '#8a8a94', trap_keypad_on: '#3ad870', trap_finger: '#9aa0aa', trap_finger_open: '#6a8a74',
  trap_turret: '#5a7a5a', trap_chest: '#a57b3f', trap_memory: '#3a3a6a', trap_memory_on: '#6a6ad0',
  gate_and: '#2a6a4a', gate_and_on: '#3aa070', gate_or: '#2a4a8a', gate_or_on: '#3a70d0', gate_not: '#8a3a3a', gate_not_on: '#d05a5a',
  gate_xor: '#7a3a8a', gate_xor_on: '#b05ad0',
};
for (let n = 0; n < 16; n++) { TRAP_COLORS[`counter_${n}`] = '#4a4a52'; TRAP_COLORS[`display_${n}`] = '#1c3a28'; }

export function paintTrapTile(ctx, ox, oy, name, r) {
  const fn = TRAP_TILES[name];
  if (!fn) return false;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const base = fn(x, y, r);
    const k = 1 + (r() - 0.5) * 0.06;
    const c = base.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }
  return true;
}
