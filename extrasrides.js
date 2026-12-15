// Fun rides: roller coaster carts, go-karts, hot-air balloons, submarines, zip lines and the rocket ship, plus
// trampolines and water slides. Own riding code (pets.js is not touched). The rules are in extras.js.
// How it works: right click the item to climb on. The vehicle moves the player (like a minecart); Shift gets off and
// gives the item back. Rides are not saved: leaving the world or dying gets you off.
import * as THREE from 'three';
import { B, BLOCKS, isSolidId } from './blocks.js';
import { I } from './items.js';
import { getBlock, findBlocks, surfaceY, H } from './world.js';
import { fxBurst } from './fx.js';
import {
  nextTrack, startDir, coasterSpeed, zipTarget, zipHeight, groundStep, slideDir, bounceVelocity, nextPlanet, PLANET_NAMES, DIRS4,
} from './extras.js';

let ctx = null;                 // what main.js gives us (see init)
let ride = null;                // the vehicle you are on, or null
let prevSneak = false, clock = 0, cableT = 0;
const cables = new Map();       // "x,y,z>x,y,z" -> THREE.Line (zip line ropes between posts)

export function init(c) { ctx = c; }
export const riding = () => !!ride;
export const inSub = () => !!ride && ride.kind === 'sub';       // a submarine has air inside
export const rideKind = () => (ride ? ride.kind : null);

const solidAt = (x, y, z) => isSolidId(getBlock(x, y, z));
const liquidAt = (x, y, z) => !!BLOCKS[getBlock(x, y, z)].liquid;
const isTrack = (x, y, z) => getBlock(x, y, z) === B.COASTER_TRACK;
const isPost = (x, y, z) => getBlock(x, y, z) === B.ZIP_POST;
const isSlide = (x, y, z) => getBlock(x, y, z) === B.WATER_SLIDE;
const creative = () => ctx.gamemode() === 'creative';

// ---------- little meshes made from boxes ----------
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
function build(parts) {
  const g = new THREE.Group();
  for (const [w, h, d, x, y, z, color] of parts) {
    const m = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color }));
    m.scale.set(w, h, d); m.position.set(x, y, z);
    g.add(m);
  }
  return g;
}
function balloonMesh() {
  const g = new THREE.Group();
  const cols = [0xe04a4a, 0xffd23f, 0x3a9ae0, 0xf2f2f2];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8, (i * Math.PI) / 2, Math.PI / 2), new THREE.MeshLambertMaterial({ color: cols[i], side: THREE.DoubleSide }));
    m.position.y = 3.6;
    g.add(m);
  }
  g.add(build([[0.9, 0.5, 0.9, 0, 0.25, 0, 0x8a5a2a], [0.06, 1.8, 0.06, 0.4, 1.4, 0.4, 0x6a4a2a], [0.06, 1.8, 0.06, -0.4, 1.4, -0.4, 0x6a4a2a]]));
  return g;
}
const MESHES = {
  kart: () => build([[0.9, 0.25, 1.4, 0, 0.3, 0, 0x3a9ae0], [0.6, 0.3, 0.5, 0, 0.55, 0.1, 0x2a6ab0], [0.25, 0.25, 0.3, 0.5, 0.2, 0.5, 0x202020], [0.25, 0.25, 0.3, -0.5, 0.2, 0.5, 0x202020],
    [0.25, 0.25, 0.3, 0.5, 0.2, -0.5, 0x202020], [0.25, 0.25, 0.3, -0.5, 0.2, -0.5, 0x202020], [0.5, 0.1, 0.1, 0, 0.7, -0.35, 0xdddddd]]),
  coaster: () => build([[0.9, 0.08, 0.9, 0, 0.18, 0, 0x4a4a52], [0.9, 0.4, 0.08, 0, 0.4, 0.4, 0xd83a3a], [0.9, 0.4, 0.08, 0, 0.4, -0.4, 0xd83a3a],
    [0.08, 0.4, 0.8, 0.45, 0.4, 0, 0xd83a3a], [0.08, 0.4, 0.8, -0.45, 0.4, 0, 0xd83a3a]]),
  balloon: balloonMesh,
  sub: () => build([[1.5, 1.1, 2.4, 0, 0.6, 0, 0xf0c030], [0.8, 0.5, 0.8, 0, 1.4, 0, 0xf0c030], [0.1, 0.5, 0.1, 0, 1.9, 0, 0xa07a20], [1.2, 0.5, 0.05, 0, 0.8, 1.22, 0x9ae0ff],
    [0.9, 0.9, 0.1, 0, 0.6, -1.25, 0xa07a20]]),
};

// ---------- starting and stopping ----------
function start(kind, x, y, z, item, extra = {}) {
  if (ride) return false;
  const mesh = MESHES[kind] ? MESHES[kind]() : null;
  if (mesh) ctx.scene.add(mesh);
  ride = { kind, mesh, x, y, z, yaw: ctx.player.yaw, speed: 0, vy: 0, item, t: 0, ...extra };
  if (item && !extra.keepItem && !creative()) ctx.takeItem(item);
  ctx.changed();
  return true;
}
// Get off. `quiet` skips the nice landing (used when something else moves the player).
export function dismount(quiet = false) {
  if (!ride) return;
  const r = ride;
  ride = null;
  if (r.mesh) { ctx.scene.remove(r.mesh); r.mesh.traverse(o => { if (o.material) o.material.dispose(); }); }
  if (!quiet) {
    const b = ctx.player.body;
    b.pos.set(r.x, r.y + (r.kind === 'sub' ? 0.2 : 0.7), r.z);
    b.vel.set(0, 0, 0);
    ctx.player.fallPeak = b.pos.y;
  }
  if (r.item && !r.keepItem && !creative()) ctx.addItem(r.item);
  ctx.changed();
}

// Right click with a vehicle item (or on a zip post with the handle). Returns true if the click was used.
export function use(held, hit, look) {
  if (ride) return false;
  const P = ctx.player.body.pos;
  if (held === I.COASTER_CART) {
    if (!hit || getBlock(hit.x, hit.y, hit.z) !== B.COASTER_TRACK) { ctx.toast('🎢 Coaster Cart', 'Aim at a Coaster Track and right click to climb in.'); return true; }
    const d = startDir(isTrack, hit.x, hit.y, hit.z, look.x, look.z);
    if (!d) { ctx.toast('🎢 Needs more track', 'Put a second Coaster Track next to this one (up, down or flat).'); return true; }
    start('coaster', hit.x + 0.5, hit.y, hit.z + 0.5, held, { cx: hit.x, cy: hit.y, cz: hit.z, dir: d, next: nextTrack(isTrack, hit.x, hit.y, hit.z, d), speed: 3.5, frac: 0 });
    ctx.toast('🎢 Hold on!', 'The cart goes up with a chain lift and rushes down the hills. S slows down, Shift gets off.');
    return true;
  }
  if (held === I.GO_KART || held === I.HOT_AIR_BALLOON) {
    if (!hit || hit.ny !== 1) { ctx.toast('Put it on the ground', 'Aim at the ground and right click.'); return true; }
    const x = hit.x + 0.5, z = hit.z + 0.5, y = hit.y + 1;
    if (held === I.GO_KART) { start('kart', x, y, z, held); ctx.toast('🏎️ Go-kart!', 'W goes, S brakes, A and D steer. Shift gets off.'); } else {
      start('balloon', x, y, z, held, { vx: 0, vz: 0 });
      ctx.toast('🎈 Hot-air balloon!', 'Space goes up, S goes down, W A D drift. Land low, then Shift gets off.');
    }
    return true;
  }
  if (held === I.SUBMARINE) {
    if (!hit || !liquidAt(hit.x, hit.y, hit.z)) { ctx.toast('🚢 Submarine', 'Aim at deep water and right click.'); return true; }
    start('sub', hit.x + 0.5, hit.y, hit.z + 0.5, held);
    ctx.toast('🚢 Submarine!', 'W goes where you look, S backs up, Space rises, Ctrl dives. Shift gets off.');
    return true;
  }
  if (held === I.ZIP_HANDLE) {
    if (!hit || getBlock(hit.x, hit.y, hit.z) !== B.ZIP_POST) { ctx.toast('🪢 Zip Line Handle', 'Put two Zip Line Posts in a row (up to 40 blocks apart), aim at one and right click.'); return true; }
    startZip(hit, look, held);
    return true;
  }
  if (held === I.ROCKET_SHIP) {
    start('rocket', P.x, P.y, P.z, held, { keepItem: true, phase: 'count', to: nextPlanet(ctx.dimension()) });
    ctx.toast('🚀 Rocket ship!', `Counting down to ${PLANET_NAMES[ride.to]}...`);
    return true;
  }
  return false;
}

function startZip(hit, look, item) {
  let best = null, bv = -9;
  for (const d of DIRS4) {
    const t = zipTarget(isPost, hit.x, hit.y, hit.z, d);
    if (!t) continue;
    const v = d[0] * look.x + d[1] * look.z;
    if (v > bv) { bv = v; best = t; }
  }
  if (!best) { ctx.toast('🪢 No other post', 'Put another Zip Line Post in a straight line (up to 40 blocks away).'); return; }
  start('zip', hit.x + 0.5, hit.y + 1.3, hit.z + 0.5, item, { from: [hit.x + 0.5, hit.y + 1.3, hit.z + 0.5], to: [best.x + 0.5, best.y + 1.3, best.z + 0.5], len: best.len, speed: 2, frac: 0 });
  ctx.toast('🪢 Zip!', 'Hold on. Shift lets go.');
}

// ---------- each ride, every frame ----------
function moveRider(r, lift = 0) {
  const b = ctx.player.body;
  b.pos.set(r.x, r.y + lift, r.z);
  b.vel.set(0, 0, 0);
  b.onGround = true;
  ctx.player.fallPeak = b.pos.y;
  if (r.mesh) { r.mesh.position.set(r.x, r.y, r.z); r.mesh.rotation.y = r.yaw; }
}

function updateKart(r, dt, inp) {
  const top = 14;
  if (inp.thr > 0) r.speed = Math.min(top, r.speed + 12 * dt);
  else if (inp.thr < 0) r.speed = Math.max(-4, r.speed - 18 * dt);
  else r.speed *= Math.max(0, 1 - 1.2 * dt);
  if (liquidAt(Math.floor(r.x), Math.floor(r.y), Math.floor(r.z))) r.speed = Math.min(r.speed, 3);
  r.yaw -= inp.steer * 2.2 * dt * Math.min(1, Math.abs(r.speed) / 3) * (r.speed < 0 ? -1 : 1);
  const nx = r.x - Math.sin(r.yaw) * r.speed * dt, nz = r.z - Math.cos(r.yaw) * r.speed * dt;
  const ny = groundStep(solidAt, Math.floor(nx), r.y, Math.floor(nz), 1, 4);
  if (ny === null) r.speed *= -0.3;                           // a wall: bounce back
  else { r.x = nx; r.z = nz; r.y = ny > r.y ? Math.min(ny, r.y + 8 * dt) : Math.max(ny, r.y - 14 * dt); }
  moveRider(r, 0.35);
  if (Math.abs(r.speed) > 6 && Math.random() < 0.3) fxBurst(r.x - Math.sin(r.yaw) * -0.7, r.y + 0.1, r.z - Math.cos(r.yaw) * -0.7, 1, 0xcccccc, 1, 0.4);
}

function updateBalloon(r, dt, inp) {
  const hold = ctx.keys.Space ? 3.2 : (ctx.keys.KeyS || ctx.keys.ArrowDown) ? -2.5 : 0;
  r.vy += (hold - r.vy) * Math.min(1, dt * 3);
  r.vx += (inp.wx * 3 - r.vx) * Math.min(1, dt * 1.5);      // drifts slowly
  r.vz += (inp.wz * 3 - r.vz) * Math.min(1, dt * 1.5);
  if (ctx.keys.KeyS || ctx.keys.ArrowDown) { r.vx *= 0.9; r.vz *= 0.9; }    // S is "down", not backwards
  const nx = r.x + r.vx * dt, nz = r.z + r.vz * dt;
  if (!solidAt(Math.floor(nx), Math.floor(r.y + 1), Math.floor(nz)) && !solidAt(Math.floor(nx), Math.floor(r.y + 3), Math.floor(nz))) { r.x = nx; r.z = nz; } else { r.vx = r.vz = 0; }
  let ny = r.y + r.vy * dt;
  if (ny > H - 4) ny = H - 4;
  if (solidAt(Math.floor(r.x), Math.floor(ny), Math.floor(r.z))) { ny = r.y; r.vy = 0; }
  r.y = ny;
  moveRider(r, 0.5);
  r.mesh.rotation.y += dt * 0.1;
}

function updateSub(r, dt, inp) {
  const look = ctx.look();
  const k = ctx.keys;
  let vx = 0, vy = 0, vz = 0;
  if (k.KeyW || k.ArrowUp || inp.thr > 0) { vx = look.x * 5; vy = look.y * 5; vz = look.z * 5; }
  if (k.KeyS || k.ArrowDown || inp.thr < 0) { vx = -look.x * 3; vy = -look.y * 3; vz = -look.z * 3; }
  if (k.Space) vy = 3;
  if (k.ControlLeft || k.ControlRight) vy = -3;
  const to = (x, y, z) => liquidAt(Math.floor(x), Math.floor(y + 0.6), Math.floor(z)) && !solidAt(Math.floor(x), Math.floor(y + 0.6), Math.floor(z));
  if (to(r.x + vx * dt, r.y, r.z)) r.x += vx * dt;
  if (to(r.x, r.y, r.z + vz * dt)) r.z += vz * dt;
  if (to(r.x, r.y + vy * dt, r.z)) r.y += vy * dt;
  if (Math.hypot(vx, vz) > 0.5) r.yaw = Math.atan2(-vx, -vz);
  moveRider(r, 0.05);
  if (Math.random() < 0.2) fxBurst(r.x, r.y + 1.5, r.z, 1, 0xcff4ff, 0.6, 0.8);
}

function updateCoaster(r, dt) {
  const nxt = r.next;
  if (!nxt) {                                                 // end of the line: roll to a stop, then get off
    r.speed = Math.max(0, r.speed - 6 * dt);
    r.frac = Math.min(0.5, r.frac + r.speed * dt);
    if (r.speed <= 0.1) { r.t += dt; if (r.t > 0.6) { dismount(); return; } }
  } else {
    const dy = nxt.y - r.cy;
    r.speed = coasterSpeed(r.speed, dy, dt);
    if (ctx.keys.KeyS || ctx.keys.ArrowDown) r.speed = Math.max(1, r.speed - 12 * dt);
    r.frac += r.speed * dt;
    while (r.frac >= 1 && r.next) {                           // arrive at the next track block
      r.frac -= 1;
      r.cx = r.next.x; r.cy = r.next.y; r.cz = r.next.z; r.dir = r.next.dir;
      r.next = nextTrack(isTrack, r.cx, r.cy, r.cz, r.dir);
    }
    if (!r.next && r.frac > 0.5) r.frac = 0.5;
  }
  const t = r.next ? r.frac : Math.min(0.5, r.frac);
  const to = r.next || { x: r.cx + r.dir[0], y: r.cy, z: r.cz + r.dir[1] };
  const ease = t;                                             // a straight line between the two cells
  r.x = r.cx + 0.5 + (to.x - r.cx) * ease;
  r.z = r.cz + 0.5 + (to.z - r.cz) * ease;
  r.y = r.cy + 0.12 + (to.y - r.cy) * ease;
  r.yaw = Math.atan2(-r.dir[0], -r.dir[1]);
  moveRider(r, 0.25);
}

function updateZip(r, dt) {
  const dy = r.to[1] - r.from[1];
  r.speed = dy < 0 ? Math.min(14, r.speed + 6 * dt) : Math.max(3, Math.min(5, r.speed + 1 * dt));
  r.frac = Math.min(1, r.frac + (r.speed * dt) / Math.hypot(r.len, dy));
  const x = r.from[0] + (r.to[0] - r.from[0]) * r.frac, z = r.from[2] + (r.to[2] - r.from[2]) * r.frac;
  r.x = x; r.z = z; r.y = zipHeight(r.from[1], r.to[1], r.frac, r.len) - 2.0;          // hang under the rope
  moveRider(r);
  if (r.frac >= 1) {                                          // landed on top of the far post
    r.x = r.to[0]; r.z = r.to[2]; r.y = r.to[1] - 0.3;
    dismount();
  }
}

// The rocket: 3 seconds of countdown shaking, then it climbs with flames and flies to the next planet.
function updateRocket(r, dt) {
  const b = ctx.player.body;
  r.t += dt;
  if (r.phase === 'count') {
    ctx.shake(0.02 + r.t * 0.02);
    const left = Math.ceil(3 - r.t);
    if (left !== r.last && left > 0) { r.last = left; ctx.toast(`🚀 ${left}...`, 'Hold on tight!'); }
    if (r.t >= 3) { r.phase = 'fly'; r.t = 0; r.speed = 4; ctx.toast('🚀 Blast off!', `Next stop: ${PLANET_NAMES[r.to]}.`); }
  } else {
    r.speed = Math.min(48, r.speed + 22 * dt);
    ctx.shake(0.04);
    if (r.t > 4.2) {                                          // out in space: arrive
      const to = r.to;
      ride = null;
      ctx.travel(to);                                         // (the Rocket Ship item never leaves your inventory)
      return;
    }
  }
  r.y += (r.phase === 'fly' ? r.speed * dt : 0);
  b.pos.set(r.x, r.y, r.z);
  b.vel.set(0, 0, 0);
  b.onGround = true;
  ctx.player.fallPeak = b.pos.y;
  if (r.phase === 'fly' || r.t > 1.5) for (let i = 0; i < 3; i++) fxBurst(r.x + (Math.random() - 0.5) * 0.6, r.y - 0.4, r.z + (Math.random() - 0.5) * 0.6, 1, Math.random() < 0.5 ? 0xff8a1a : 0xffd24a, 3, 0.6);
}

// Every frame while playing. `inp` = { thr, steer, wx, wz, sneak }.
export function update(dt, inp) {
  clock += dt;
  cableT -= dt;
  if (cableT <= 0) { cableT = 3; rebuildCables(); }
  if (!ride) { prevSneak = inp.sneak; return false; }
  const r = ride;
  if (ctx.player.dead) { dismount(true); return false; }
  if (inp.sneak && !prevSneak && r.kind !== 'rocket') {
    if (r.kind === 'balloon' && !groundNear(r.x, r.y, r.z, 3)) ctx.toast('🎈 Too high!', 'Come down closer to the ground first (S goes down).');
    else { prevSneak = inp.sneak; dismount(); return false; }
  }
  prevSneak = inp.sneak;
  if (r.kind === 'kart') updateKart(r, dt, inp);
  else if (r.kind === 'balloon') updateBalloon(r, dt, inp);
  else if (r.kind === 'sub') updateSub(r, dt, inp);
  else if (r.kind === 'coaster') updateCoaster(r, dt);
  else if (r.kind === 'zip') updateZip(r, dt);
  else if (r.kind === 'rocket') updateRocket(r, dt);
  return !!ride;
}
const groundNear = (x, y, z, n) => { for (let d = 0; d <= n; d++) if (solidAt(Math.floor(x), Math.floor(y - d), Math.floor(z))) return true; return false; };

// ---------- trampolines and water slides (you walk on them) ----------
let slideSpeed = 0, slideCd = 0;
// Called every frame the player is walking. Pushes along water slides. Returns true if a slide has hold of you.
export function slide(dt, body) {
  const x = Math.floor(body.pos.x), y = Math.floor(body.pos.y - 0.05), z = Math.floor(body.pos.z);     // the block under your feet
  if (!body.onGround || !isSlide(x, y, z)) { slideSpeed = Math.max(0, slideSpeed - 6 * dt); return false; }
  const d = slideDir(isSlide, x, y, z, body.vel.x, body.vel.z);
  if (!d) { slideSpeed = Math.max(0, slideSpeed - 8 * dt); return false; }
  slideSpeed = Math.min(9, slideSpeed + 12 * dt);
  body.vel.x += (d[0] * slideSpeed - body.vel.x) * Math.min(1, dt * 8);
  body.vel.z += (d[1] * slideSpeed - body.vel.z) * Math.min(1, dt * 8);
  if (Math.random() < 0.3) fxBurst(body.pos.x, body.pos.y + 0.1, body.pos.z, 1, 0x9ae0ff, 1.5, 0.5);
  return true;
}
// Landing on a trampoline: the new upward speed (0 if you are not on one). The caller skips the fall damage.
export function bounce(under, vyBefore, jumpHeld) {
  if (under !== B.TRAMPOLINE) return 0;
  return bounceVelocity(vyBefore, jumpHeld);
}

// ---------- zip line ropes ----------
function rebuildCables() {
  if (!ctx || !ctx.scene) return;
  const posts = findBlocks([B.ZIP_POST]);
  const want = new Map();
  for (const [x, y, z] of posts) {
    for (const d of [[1, 0], [0, 1]]) {
      const t = zipTarget(isPost, x, y, z, d);
      if (t) want.set(`${x},${y},${z}>${t.x},${t.y},${t.z}`, [[x + 0.5, y + 1.3, z + 0.5], [t.x + 0.5, t.y + 1.3, t.z + 0.5], t.len]);
    }
  }
  for (const [k, line] of cables) if (!want.has(k)) { ctx.scene.remove(line); line.geometry.dispose(); cables.delete(k); }
  for (const [k, [a, b, len]] of want) {
    if (cables.has(k)) continue;
    const pts = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, zipHeight(a[1], b[1], t, len), a[2] + (b[2] - a[2]) * t)); }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x3a3a3a }));
    ctx.scene.add(line);
    cables.set(k, line);
  }
}
// Forget everything (a new world, or back at the title).
export function reset() {
  dismount(true);
  for (const line of cables.values()) { if (ctx && ctx.scene) ctx.scene.remove(line); line.geometry.dispose(); }
  cables.clear();
  slideSpeed = 0;
}
// A zip post was placed or broken: redraw the ropes soon.
export function blockChanged(old, id) { if (old === B.ZIP_POST || id === B.ZIP_POST) cableT = 0.05; }
export const surfaceBelow = surfaceY;
