// K1 Building and blocks at play time (rules are in k1logic.js, ids and textures in k1blocks.js):
// lifts, escalators, belts, slides, moving platforms, bridges that build themselves, fountains, fireplaces, hot tubs,
// statues (Chisel), wallpaper, light switches, ceiling fans, sliding doors, secret doors and the redstone links.
// Everything is event driven or scanned a few times a second around the player, so it stays cheap.
import * as THREE from 'three';
import { B, BLOCKS, isSolidId, isOpaqueId } from './blocks.js';
import { getBlock, getData, dataEntries, collidesBox } from './world.js';
import { MOBS } from './mobs.js';
import * as R from './redstone.js';
import { K1_B, K1_I, REDSTONE_PAIRS, TOGGLE_PAIRS } from './k1blocks.js';
import { facingOf } from './buildblocks.js';
import * as L from './k1logic.js';

let c = null;                        // what main.js gives us (see init)
const solid = id => isSolidId(id);
const key = (x, y, z) => `${x},${y},${z}`;

// ---------- registration (runs when the file loads, before the Creative list is made) ----------
const HIDE = [K1_B.LIGHT_SWITCH_ON, K1_B.LANTERN_OFF, K1_B.ROOM_LAMP_ON, K1_B.SECRET_SHELF_OPEN, K1_B.TRAPDOOR_FLOOR_OPEN];
for (const id of HIDE) R.HIDDEN_BLOCKS.add(id);
R.extraDrops.set(K1_B.LIGHT_SWITCH_ON, K1_B.LIGHT_SWITCH);
R.extraDrops.set(K1_B.LANTERN_OFF, B.LANTERN);
R.extraDrops.set(K1_B.ROOM_LAMP_ON, K1_B.ROOM_LAMP);
R.extraDrops.set(K1_B.SECRET_SHELF_OPEN, K1_B.SECRET_SHELF);
R.extraDrops.set(K1_B.TRAPDOOR_FLOOR_OPEN, K1_B.TRAPDOOR_FLOOR);
R.extraDrops.set(K1_B.STATUE, B.COBBLE);                      // a broken statue is just rubble
R.extraPower.push((id) => (id === K1_B.LIGHT_SWITCH_ON ? 15 : 0));      // a switch that is on powers dust and lamps next to it
L.LAMP_PAIRS.push([K1_B.ROOM_LAMP, K1_B.ROOM_LAMP_ON], [K1_B.LANTERN_OFF, B.LANTERN], [B.CANDLE, B.CANDLE_LIT]);      // [off, on]

// Secret doors, trapdoor floors and room lamps follow redstone power: open on a new signal, close when it goes.
const wasPowered = new Set();
for (const [closed, open] of REDSTONE_PAIRS) {
  const handle = (x, y, z, id) => {
    const k = key(x, y, z), p = R.signalAt(x, y, z) > 0, was = wasPowered.has(k);
    if (p) wasPowered.add(k); else wasPowered.delete(k);
    if (p && !was && id === closed) R.hooks.set(x, y, z, open);
    else if (!p && was && id === open) R.hooks.set(x, y, z, closed);
  };
  R.machineHandlers.set(closed, handle);
  R.machineHandlers.set(open, handle);
}

// ---------- facing and details ----------
const FACING = new Set([K1_B.CONVEYOR, K1_B.MOVING_PLATFORM, K1_B.BRIDGE_STARTER, K1_B.FOUNTAIN, K1_B.BUNK_BED, K1_B.STATUE]);
export const isK1 = id => id >= K1_B.GLASS_DOOR && id <= K1_B.PANE_BLACK;
export const cleanData = (id, d) => L.cleanK1Data(id, d);
let statueKind = 0;                                   // the next carving
let wallStyle = 0;                                    // the wallpaper in your roll

// A block was just placed by the player (look is { x, z }).
export function placed(x, y, z, id, look) {
  if (!c) return;
  const f = facingOf(look.x, look.z);
  if (FACING.has(id)) c.setData(x, y, z, id === K1_B.STATUE ? { s: 1, k: statueKind, f } : { s: 1, f, t: 0, o: 0, u: 0 });
  else if (id === K1_B.CEILING_FAN) c.setData(x, y, z, { s: 1, o: 0 });
}

// ---------- using blocks ----------
const CARVABLE = new Set([B.STONE, B.COBBLE, B.STONE_BRICKS, B.SANDSTONE, B.DEEPSLATE, B.QUARTZ_BLOCK, B.TUFF, B.MOSSY_BRICKS].filter(Boolean));
const plain = id => id && isSolidId(id) && !BLOCKS[id].shape && !BLOCKS[id].deco && !BLOCKS[id].pick && !BLOCKS[id].liquid;
const kindName = k => (L.STATUE_KINDS[k] === 'player' ? 'a kid' : `a ${L.STATUE_KINDS[k]}`);

function toggleBlock(x, y, z, id) {
  const to = L.partnerOf(id);
  if (!to) return false;
  c.set(x, y, z, to);
  if (id === K1_B.LIGHT_SWITCH || id === K1_B.LIGHT_SWITCH_ON) flipLamps(x, y, z, id === K1_B.LIGHT_SWITCH);
  return true;
}

// A Light Switch flips every Room Lamp, Lantern and Candle close by. Redstone Lamps follow it through dust (it is a power source).
function flipLamps(x, y, z, turnOn) {
  const lamps = L.lampsAround(x, y, z, getBlock);
  for (const [lx, ly, lz, id] of lamps) {
    const to = L.lampSwapped(id, turnOn);
    if (to !== id) c.set(lx, ly, lz, to);
  }
  c.toast('💡 Light switch', lamps.length ? (turnOn ? 'Lights on!' : 'Lights off.') : 'Put Room Lamps, Lanterns or Candles close to the switch.');
}

function carve(x, y, z) {
  c.set(x, y, z, K1_B.STATUE, { s: 1, k: statueKind, f: facingOf(c.look().x, c.look().z) ^ 2 });
  c.toast('🗿 Statue', `You carved ${kindName(statueKind)}. Click it with the chisel to change it.`);
  c.burst(x + 0.5, y + 0.8, z + 0.5, 12, 0xbbbbbb, 2, 0.6);
}

function useChisel(hit, id) {
  if (id === K1_B.STATUE) {
    const d = getData(hit.x, hit.y, hit.z) || { s: 1, k: 0, f: 0 };
    statueKind = L.cycleStatue(d.k);
    c.setData(hit.x, hit.y, hit.z, { ...d, s: 1, k: statueKind });
    c.toast('🗿 Statue', `Now it is ${kindName(statueKind)}.`);
    return true;
  }
  if (!CARVABLE.has(id)) { c.toast('🗿 Chisel', 'Click a stone block to carve a statue.'); return true; }
  carve(hit.x, hit.y, hit.z);
  return true;
}

function useWallpaper(hit, id, sneak) {
  const styles = L.WALL_STYLES;
  if (sneak) { wallStyle = (wallStyle + 1) % styles; c.toast('🎨 Wallpaper', `${L.WALL_PATTERNS[Math.floor(wallStyle / L.WALL_COLORS.length)]} pattern ${wallStyle % L.WALL_COLORS.length + 1}`); return true; }
  if (!plain(id)) { c.toast('🎨 Wallpaper', 'Click the side of a plain block.'); return true; }
  const fk = L.faceKey(hit.nx, hit.ny, hit.nz), d = getData(hit.x, hit.y, hit.z);
  if (d && d.wp && d.wp[fk] === wallStyle) wallStyle = (wallStyle + 1) % styles;       // same again: try the next pattern
  c.setData(hit.x, hit.y, hit.z, L.paintFace(d, fk, wallStyle));
  c.toast('🎨 Wallpaper', `${L.WALL_PATTERNS[Math.floor(wallStyle / L.WALL_COLORS.length)]} pattern. Hold Shift and click to pick another.`);
  syncT = 0;
  return true;
}

// Right click on a block. `sneak`: Shift held. Returns true when it did something (so no block is placed).
export function use(hit, id, held, sneak) {
  if (!c) return false;
  if (held === K1_I.WALLPAPER_ROLL && (sneak || !hit)) return useWallpaper(hit, id, true);
  if (!hit) return false;
  const { x, y, z } = hit;
  if (held === K1_I.CHISEL) return useChisel(hit, id);
  if (held === K1_I.WALLPAPER_ROLL) return useWallpaper(hit, id, sneak);
  switch (id) {
    case K1_B.LIGHT_SWITCH: case K1_B.LIGHT_SWITCH_ON: case K1_B.SECRET_SHELF: case K1_B.SECRET_SHELF_OPEN:
    case K1_B.TRAPDOOR_FLOOR: case K1_B.TRAPDOOR_FLOOR_OPEN: case K1_B.ROOM_LAMP: case K1_B.ROOM_LAMP_ON:
      return toggleBlock(x, y, z, id);
    case K1_B.CEILING_FAN: {
      const d = getData(x, y, z) || { s: 1, o: 0 };
      c.setData(x, y, z, { ...d, o: d.o ? 0 : 1 });
      return true;
    }
    case K1_B.BRIDGE_STARTER: startBridge(x, y, z); return true;
    case K1_B.MOVING_PLATFORM: togglePlatform(x, y, z); return true;
    case K1_B.ELEVATOR: c.toast('🛗 Elevator', 'Stand on the pad: jump to go up, sneak to go down.'); return true;
    case K1_B.BUNK_BED: c.useBed(x, y, z); return true;
    default: return false;
  }
}

// ---------- bridges ----------
const bridges = [];
function startBridge(x, y, z) {
  if (bridges.some(b => b.x === x && b.y === y && b.z === z)) return;
  if (bridges.length >= 6) { c.toast('🌉 Bridge', 'Wait for the other bridges to finish.'); return; }
  const d = getData(x, y, z);
  bridges.push({ x, y, z, f: d ? d.f : 0, n: 0, t: 0 });
  c.toast('🌉 Bridge', 'Here it comes!');
}
function updateBridges(dt) {
  for (let i = bridges.length - 1; i >= 0; i--) {
    const b = bridges[i];
    if (getBlock(b.x, b.y, b.z) !== K1_B.BRIDGE_STARTER) { bridges.splice(i, 1); continue; }
    b.t += dt;
    if (b.t < L.BRIDGE_STEP) continue;
    b.t = 0;
    const s = L.bridgeStep(b, getBlock, solid);
    if (s.done) {
      bridges.splice(i, 1);
      c.toast('🌉 Bridge', s.why === 'land' ? 'The bridge reached the other side!' : s.why === 'long' ? 'That is as long as a bridge can go.' : 'Something is in the way.');
    } else if (getBlock(...s.place) === 0 || getBlock(...s.place) === B.WATER || getBlock(...s.place) === B.LAVA) {
      c.set(s.place[0], s.place[1], s.place[2], B.PLANKS);
      b.n++;
      changed = true;
    } else b.n++;
  }
}

// ---------- moving platforms ----------
const platforms = [];
function togglePlatform(x, y, z) {
  const i = platforms.findIndex(p => p.x === x && p.y === y && p.z === z);
  if (i >= 0) { platforms.splice(i, 1); c.toast('🚋 Platform', 'Stopped.'); return; }
  if (platforms.length >= 6) return;
  const d = getData(x, y, z);
  platforms.push({ x, y, z, f: d ? d.f : 0, dir: 1, go: 0, t: 0 });
  c.toast('🚋 Platform', 'Hop on! Click it again to stop.');
}
function updatePlatforms(dt) {
  const body = c.player.body;
  for (let i = platforms.length - 1; i >= 0; i--) {
    const p = platforms[i];
    if (getBlock(p.x, p.y, p.z) !== K1_B.MOVING_PLATFORM) { platforms.splice(i, 1); continue; }
    p.t += dt;
    if (p.t < L.PLATFORM_STEP) continue;
    p.t = 0;
    if (p.go >= L.PLATFORM_RANGE && p.dir > 0) p.dir = -1;
    else if (p.go <= 0 && p.dir < 0) p.dir = 1;
    let next = L.platformNext(p, getBlock, solid);
    if (!next) { p.dir = -p.dir; next = L.platformNext(p, getBlock, solid); if (!next) { platforms.splice(i, 1); continue; } }
    const riding = Math.abs(body.pos.x - (p.x + 0.5)) < 0.8 && Math.abs(body.pos.z - (p.z + 0.5)) < 0.8 && Math.abs(body.pos.y - (p.y + 0.5)) < 0.4;
    const dx = next[0] - p.x, dz = next[2] - p.z;
    c.set(next[0], next[1], next[2], K1_B.MOVING_PLATFORM, { s: 1, f: p.f, t: 0, o: 0, u: 0 });
    c.set(p.x, p.y, p.z, 0);
    if (riding) { body.pos.x += dx; body.pos.z += dz; body.vel.y = 0; }
    p.x = next[0]; p.z = next[2]; p.go += p.dir;
    changed = true;
  }
}

// ---------- the player on lifts, belts, slides ----------
let jumpWas = false, sneakWas = false;
function elevatorUpdate() {
  const body = c.player.body, k = c.keys;
  const jump = !!k.Space, sneak = !!(k.ShiftLeft || k.ShiftRight);
  const jumpEdge = jump && !jumpWas, sneakEdge = sneak && !sneakWas;
  jumpWas = jump; sneakWas = sneak;
  if (!(jumpEdge || sneakEdge) || !body.onGround || c.player.flying) return;
  const x = Math.floor(body.pos.x), y = Math.floor(body.pos.y - 0.05), z = Math.floor(body.pos.z);
  if (getBlock(x, y, z) !== K1_B.ELEVATOR) return;
  const ty = L.elevatorTarget(x, y, z, jumpEdge ? 1 : -1, getBlock, solid);
  if (ty === null) { c.toast('🛗 Elevator', jumpEdge ? 'No pad above this one.' : 'No pad below this one.'); return; }
  c.burst(body.pos.x, body.pos.y + 0.3, body.pos.z, 10, 0xffe060, 2.5, 0.5);
  body.pos.y = ty + 1.001; body.vel.y = 0;
  c.burst(body.pos.x, body.pos.y + 0.3, body.pos.z, 10, 0xffe060, 2.5, 0.5);
}

// Slide the player along, stepping up a half block when a stair is in the way (escalators).
function pushPlayer(dt) {
  const body = c.player.body;
  if (c.player.flying) return;
  const id = [getBlock(Math.floor(body.pos.x), Math.floor(body.pos.y - 0.05), Math.floor(body.pos.z)), getBlock(Math.floor(body.pos.x), Math.floor(body.pos.y + 0.01), Math.floor(body.pos.z))]
    .find(b => b === K1_B.CONVEYOR || b === K1_B.ESCALATOR || b === K1_B.SLIDE);
  if (!id) return;
  const [bx, bz] = [Math.floor(body.pos.x), Math.floor(body.pos.z)];
  const by = getBlock(bx, Math.floor(body.pos.y - 0.05), bz) === id ? Math.floor(body.pos.y - 0.05) : Math.floor(body.pos.y + 0.01);
  const d = getData(bx, by, bz);
  const push = L.pushOf(id, d ? d.f : 0);
  if (!push) return;
  const nx = body.pos.x + push.x * dt, nz = body.pos.z + push.z * dt;
  const { half, height } = body;
  if (!collidesBox(nx, body.pos.y, nz, half, height)) { body.pos.x = nx; body.pos.z = nz; }
  else if (push.hop && !collidesBox(nx, body.pos.y + 0.55, nz, half, height)) { body.pos.x = nx; body.pos.z = nz; body.pos.y += 0.55; }
}

// ---------- fireplaces, hot tubs, fountains: scanned around the player a few times a second ----------
let scanT = 0, near = { fire: [], tub: [], fountain: [], door: [] };
let fireT = 0, tubT = 0, fxT = 0, smokeT = 0;
function scan(px, py, pz) {
  const out = { fire: [], tub: [], fountain: [], door: [] };
  const R_ = 9;
  for (let dy = -4; dy <= 4; dy++) for (let dz = -R_; dz <= R_; dz++) for (let dx = -R_; dx <= R_; dx++) {
    const x = px + dx, y = py + dy, z = pz + dz, id = getBlock(x, y, z);
    if (id < K1_B.GLASS_DOOR || id > K1_B.PANE_BLACK) continue;
    if (id === K1_B.FIREPLACE) out.fire.push([x, y, z]);
    else if (id === K1_B.HOT_TUB) out.tub.push([x, y, z]);
    else if (id === K1_B.FOUNTAIN) out.fountain.push([x, y, z]);
    else if (id === K1_B.SLIDING_DOOR && dx * dx + dz * dz <= 16) out.door.push([x, y, z]);
  }
  return out;
}

function updateEffects(dt, gm) {
  const body = c.player.body, p = body.pos;
  fxT += dt; smokeT += dt;
  const flame = fxT >= 0.12, smoke = smokeT >= 0.7;
  if (flame) fxT = 0;
  if (smoke) smokeT = 0;
  let fireNear = false, tubIn = false;
  for (const [x, y, z] of near.fire.slice(0, 8)) {
    if (flame) c.burst(x + 0.5, y + 0.45, z + 0.5, 1, Math.random() < 0.5 ? 0xff9a2a : 0xffd040, 1.1, 0.45);
    if (smoke) c.smoke(x + 0.5, y + 1.05, z + 0.5);
    if (L.warmthDistance(x + 0.5 - p.x, y + 0.5 - p.y, z + 0.5 - p.z) < L.FIRE_RANGE) fireNear = true;
  }
  for (const [x, y, z] of near.tub.slice(0, 8)) {
    if (flame) c.burst(x + 0.3 + Math.random() * 0.4, y + 0.7, z + 0.3 + Math.random() * 0.4, 1, 0xe8f8ff, 0.7, 0.7);
    if (Math.abs(p.x - (x + 0.5)) < 1.3 && Math.abs(p.z - (z + 0.5)) < 1.3 && Math.abs(p.y - y) < 1.2) tubIn = true;
  }
  for (const [x, y, z] of near.fountain.slice(0, 8)) if (flame) c.burst(x + 0.5, y + 1.05, z + 0.5, 3, 0x7ac8ff, 2.4, 0.8);
  if (gm === 'creative' || c.player.dead) return;
  const hp = c.player.health;
  let r = L.healTick(fireT, dt, fireNear, hp, L.FIRE_HEAL_CAP, L.FIRE_HEAL_EVERY, 1);
  fireT = r.timer; if (r.heal) c.heal(r.heal);
  r = L.healTick(tubT, dt, tubIn, c.player.health, L.TUB_HEAL_CAP, L.TUB_HEAL_EVERY, 1);
  tubT = r.timer; if (r.heal) { c.heal(r.heal); c.burst(p.x, p.y + 1, p.z, 4, 0xff7a9a, 1.2, 0.6); }
}

// Sliding doors open when you walk up to them.
function updateDoors() {
  const p = c.player.body.pos;
  for (const [x, y, z] of near.door) {
    const d = getData(x, y, z);
    if (d && d.u) continue;                                   // handle the lower half; the upper follows
    const want = L.doorWantsOpen([x, y, z], p) ? 1 : 0;
    const cur = d || { s: 1, f: 0, t: 0, o: 0, u: 0 };
    if ((cur.o ? 1 : 0) === want) continue;
    c.setData(x, y, z, { ...cur, o: want });
    if (getBlock(x, y + 1, z) === K1_B.SLIDING_DOOR) c.setData(x, y + 1, z, { ...(getData(x, y + 1, z) || cur), o: want, u: 1 });
  }
}

// ---------- statues, fans and wallpaper: pictures drawn from block details ----------
let syncT = 0, changed = false;
const statues = new Map(), fans = new Map();
let wallMesh = null, wallSig = '', wallTex = null;
const STONE_GREY = new THREE.Color(0x9a9aa2);

function humanParts() { return MOBS.zombie ? MOBS.zombie.parts.map(q => [...q.slice(0, 6), 0xd9a477]) : []; }
function statueModel(k, f) {
  const name = L.STATUE_KINDS[k] || 'player';
  const def = name === 'player' ? null : MOBS[name];
  const parts = def && def.parts ? def.parts : humanParts();
  const h = def ? def.h : 1.95;
  const s = Math.min(0.62, 0.8 / Math.max(0.5, h));
  const g = new THREE.Group();
  for (const [w, hh, d, x, y, z, col] of parts) {
    const color = new THREE.Color(col).lerp(STONE_GREY, 0.65);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z);
    g.add(m);
  }
  g.scale.setScalar(s);
  g.rotation.y = -f * Math.PI / 2 + Math.PI;
  return g;
}
function fanModel() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0xa07840 });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.14), mat);
    b.position.set(Math.cos(i * Math.PI / 2) * 0.36, 0, Math.sin(i * Math.PI / 2) * 0.36);
    b.rotation.y = -i * Math.PI / 2;
    g.add(b);
  }
  return g;
}

// A little picture for each of the 8 patterns in 6 colours.
function patternAtlas() {
  const cv = document.createElement('canvas');
  cv.width = 16 * L.WALL_PATTERNS.length; cv.height = 16 * L.WALL_COLORS.length;
  const g = cv.getContext('2d');
  L.WALL_COLORS.forEach((col, ci) => L.WALL_PATTERNS.forEach((pat, pi) => {
    const ox = pi * 16, oy = ci * 16;
    g.fillStyle = col; g.fillRect(ox, oy, 16, 16);
    g.fillStyle = 'rgba(60,40,60,0.38)';
    const dot = (x, y, w = 1, h = 1) => g.fillRect(ox + x, oy + y, w, h);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let on = false;
      switch (pat) {
        case 'stripes': on = x % 4 < 2; break;
        case 'checks': on = ((x >> 2) + (y >> 2)) % 2 === 0; break;
        case 'flowers': on = ((x % 8 === 3 || y % 8 === 3) && Math.abs(x % 8 - 3) + Math.abs(y % 8 - 3) <= 1); break;
        case 'stars': on = (x % 8 === 4 && Math.abs(y % 8 - 4) <= 2) || (y % 8 === 4 && Math.abs(x % 8 - 4) <= 2); break;
        case 'bricks': on = y % 4 === 0 || (x + (y >> 2) % 2 * 4) % 8 === 0; break;
        case 'waves': on = Math.abs(y - (8 + 3 * Math.sin(x / 2.5))) < 1.2 || Math.abs(y - (1 + 3 * Math.sin(x / 2.5))) < 1.2; break;
        case 'hearts': { const hx = (x % 8) - 3.5, hy = (y % 8) - 3; on = Math.abs(hx) + Math.abs(hy) < 2.6 && !(Math.abs(hx) < 0.6 && hy < -0.4); break; }
        default: on = x % 4 === 1 && y % 4 === 1;
      }
      if (on) dot(x, y);
    }
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
  }));
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  return t;
}

function rebuildWalls(list) {
  if (wallMesh) { c.scene.remove(wallMesh); wallMesh.geometry.dispose(); wallMesh = null; }
  if (!list.length) return;
  if (!wallTex) wallTex = patternAtlas();
  const pos = [], uv = [], nor = [], col = [], ind = [];
  const cols = L.WALL_PATTERNS.length, rows = L.WALL_COLORS.length;
  const shade = n => (n[1] > 0 ? 1 : n[1] < 0 ? 0.5 : n[0] ? 0.7 : 0.85);
  for (const [x, y, z, wp] of list) {
    for (const [fk, style] of Object.entries(wp)) {
      const n = L.FACE_NORMALS[fk];
      if (isOpaqueId(getBlock(x + n[0], y + n[1], z + n[2]))) continue;
      const axis = n[0] ? 0 : n[1] ? 1 : 2;
      const a = (axis + 1) % 3, b = (axis + 2) % 3, o = 0.004, base = [x, y, z];
      base[axis] += n[axis] > 0 ? 1 + o : -o;
      const pi = Math.floor(style / rows), ci = style % rows;
      const u0 = pi / cols, v0 = 1 - (ci + 1) / rows, du = 1 / cols, dv = 1 / rows;
      const vi = pos.length / 3;
      for (const [ua, ub] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const q = [...base]; q[a] += ua; q[b] += ub;
        pos.push(...q); nor.push(...n); const s = shade(n); col.push(s, s, s);
        uv.push(u0 + ua * du, v0 + ub * dv);
      }
      const flip = (n[axis] > 0) === (axis !== 1);       // wind the quad so it faces out
      if (flip) ind.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3); else ind.push(vi, vi + 2, vi + 1, vi, vi + 3, vi + 2);
    }
  }
  if (!pos.length) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(ind);
  wallMesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: wallTex, vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  c.scene.add(wallMesh);
}

// Look through the block details (about once a second) and add, change or remove the pictures.
function syncPictures() {
  const seenS = new Set(), seenF = new Set(), walls = [];
  for (const [x, y, z, d] of dataEntries()) {
    const id = getBlock(x, y, z);
    const k = key(x, y, z);
    if (d && d.wp && plain(id)) walls.push([x, y, z, d.wp]);
    if (id === K1_B.STATUE) {
      seenS.add(k);
      const kind = Math.max(0, Number(d.k) | 0), f = Number(d.f) | 0;
      const cur = statues.get(k);
      if (!cur || cur.kind !== kind || cur.f !== f) {
        if (cur) c.scene.remove(cur.g);
        const g = statueModel(kind, f);
        g.position.set(x + 0.5, y + 0.15, z + 0.5);
        c.scene.add(g);
        statues.set(k, { g, kind, f });
      }
    } else if (id === K1_B.CEILING_FAN) {
      seenF.add(k);
      let cur = fans.get(k);
      if (!cur) { const g = fanModel(); g.position.set(x + 0.5, y + 0.46, z + 0.5); c.scene.add(g); cur = { g, on: true }; fans.set(k, cur); }
      cur.on = !(d && d.o);
    }
  }
  for (const [k, s] of statues) if (!seenS.has(k)) { c.scene.remove(s.g); statues.delete(k); }
  for (const [k, s] of fans) if (!seenF.has(k)) { c.scene.remove(s.g); fans.delete(k); }
  const sig = walls.map(w => `${w[0]},${w[1]},${w[2]}:${JSON.stringify(w[3])}`).join('|');
  if (sig !== wallSig) { wallSig = sig; rebuildWalls(walls); }
}

// ---------- the loop ----------
// Call every frame. `env` is { gamemode, dim }.
export function update(dt, env = {}) {
  if (!c) return;
  changed = false;
  syncT -= dt; scanT -= dt;
  const body = c.player.body;
  if (scanT <= 0) { scanT = 0.4; near = scan(Math.floor(body.pos.x), Math.floor(body.pos.y), Math.floor(body.pos.z)); updateDoors(); }
  if (syncT <= 0) { syncT = 1; syncPictures(); }
  for (const f of fans.values()) if (f.on) f.g.rotation.y += dt * 9;
  elevatorUpdate();
  pushPlayer(dt);
  updateEffects(dt, env.gamemode);
  updateBridges(dt);
  updatePlatforms(dt);
  if (changed) c.rebuild();
}

// Forget everything (a world is closed): the pictures, bridges and platforms.
export function reset() {
  bridges.length = 0; platforms.length = 0; wasPowered.clear();
  if (c) {
    for (const s of statues.values()) c.scene.remove(s.g);
    for (const s of fans.values()) c.scene.remove(s.g);
    if (wallMesh) { c.scene.remove(wallMesh); wallMesh.geometry.dispose(); wallMesh = null; }
  }
  statues.clear(); fans.clear(); wallSig = ''; syncT = 0; near = { fire: [], tub: [], fountain: [], door: [] };
}

// main.js gives us: scene, player, keys, toast, set(x,y,z,id,data), setData(x,y,z,d), burst(x,y,z,n,color,speed,life), smoke(x,y,z),
// heal(n), rebuild(), look() -> { x, z }, useBed(x,y,z)
export function init(ctx) { c = ctx; }
export const TOGGLES = TOGGLE_PAIRS;
