// K2 Traps and redstone: the game side. What you see and hear (dust, flames, the laser beams, bell and rumble sounds), what the
// traps do to you and to mobs, the security monitor, snowball turrets, robot guards and the Maze Builder.
// The rules are in traplogic.js (no drawing there, so it is tested in Node); main.js only talks to this file.
import * as THREE from 'three';
import { B } from './blocks.js';
import { I } from './items.js';
import { getBlock, getData, isSolid, moveBody, dimension } from './world.js';
import { mobList, hitMob, hostilesWithin, mobsWithin } from './mobs.js';
import { shootArrow } from './arrows.js';
import { fxSpawn, fxBurst } from './fx.js';
import * as R from './redstone.js';
import * as TL from './traplogic.js';
import { MARKER_COLOR } from './machines.js';
import { FIRST_ID, LAST_ID } from './trapblocks.js';

export const isTrapBlock = TL.isTrapBlock;
export const cleanData = TL.cleanData;
let ctx = null;
let now = 0;                         // seconds since the world started
let rootT = 0;                       // seconds you are held by a net
let lastDim = '';

// ---------- sound (its own little AudioContext) ----------
let ac = null;
function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
function tone(type, f0, f1, len, vol = 0.2, delay = 0) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + len);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + len);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + len + 0.05);
}
const bellSound = () => { for (let i = 0; i < 4; i++) { tone('triangle', 1320, 1300, 0.5, 0.22, i * 0.22); tone('sine', 880, 870, 0.5, 0.12, i * 0.22); } };

// ---------- who is where ----------
const mobOk = m => m.hp > 0 && !m.boss && !(m.def && m.def.invulnerable);
function entities() {
  const p = ctx.player.body.pos;
  const out = [{ x: p.x, y: p.y, z: p.z, key: 'me', me: true }];
  for (const m of mobList()) if (mobOk(m)) out.push({ x: m.pos.x, y: m.pos.y, z: m.pos.z, key: m, mob: m });
  (ctx.remotePlayers ? ctx.remotePlayers() : []).forEach((r, i) => out.push({ x: r.x, y: r.y, z: r.z, key: 'p' + i, remote: true }));
  return out;
}
const hostiles = () => mobList().filter(m => mobOk(m) && !m.ally && !(m.def.animal || m.def.friendly)).map(m => ({ x: m.pos.x, y: m.pos.y, z: m.pos.z, key: m, mob: m }));
function enemyList() { return (ctx.enemies ? ctx.enemies() : []).filter(o => Number.isFinite(o.x)).map(o => ({ x: o.x, y: o.y, z: o.z, key: o.peer, peer: o.peer, enemy: true })); }
function lineClear(from, to) {
  const x0 = from.x + 0.5, y0 = from.y + 0.5, z0 = from.z + 0.5, x1 = to.x, y1 = to.y + 0.9, z1 = to.z;
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 0.5);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (isSolid(Math.floor(x0 + (x1 - x0) * t), Math.floor(y0 + (y1 - y0) * t), Math.floor(z0 + (z1 - z0) * t))) return false;
  }
  return true;
}

// ---------- effects ----------
const flames = new Map();            // "x,y,z" -> clock time it burns until
function burst(kind, x, y, z) {
  const cx = x + 0.5, cy = y + 0.5, cz = z + 0.5;
  switch (kind) {
    case 'shake': tone('sawtooth', 70, 45, 0.5, 0.18); fxBurst(cx, y + 1.05, cz, 6, 0x999999, 1, 0.6); break;
    case 'fall': tone('square', 110, 40, 0.3, 0.15); fxBurst(cx, cy, cz, 16, 0x8a8a8a, 2.2, 0.9); break;
    case 'flame': flames.set(`${x},${y},${z}`, now + 1); tone('sawtooth', 200, 90, 0.9, 0.12); break;
    case 'splash': tone('sine', 500, 150, 0.5, 0.15); fxBurst(cx, cy, cz, 24, 0x3a72d8, 3, 1.2); break;
    case 'net': tone('triangle', 300, 150, 0.3, 0.15); fxBurst(cx, cy, cz, 14, 0xd8c690, 1.5, 0.8); break;
    default: break;
  }
}
function updateFlames() {
  for (const [k, until] of flames) {
    if (now > until) { flames.delete(k); continue; }
    const [x, y, z] = k.split(',').map(Number);
    for (let i = 0; i < 3; i++) fxSpawn(x + 0.3 + Math.random() * 0.4, y + 0.2, z + 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6, 3.5 + Math.random() * 1.5, (Math.random() - 0.5) * 0.6, i ? 0xff7a1a : 0xffd24a, 0.55, -1);
  }
}

// ---------- hooks for the rules ----------
function installHooks() {
  TL.setHooks({
    entities, targets: () => [...hostiles(), ...enemyList()],
    hurtMe: (n, from) => ctx.hurt(n, from),
    hurtMob: (e, n, from) => { if (e.mob && e.mob.hp > 0) hitMob(e.mob, n, from); },
    root: (e, s) => { if (e.me) rootT = Math.max(rootT, s); else if (e.mob) { e.mob.slowT = s; e.mob.slowMul = 0.05; } },
    shootArrow: (x, y, z, f) => {
      const d = R.DIRS[f];
      shootArrow(ctx.scene, { x: x + 0.5 + d[0] * 0.7, y: y + 0.5 + d[1] * 0.7, z: z + 0.5 + d[2] * 0.7 }, { x: d[0], y: d[1] + 0.05, z: d[2] }, { speed: 22, dmg: TL.CAPS.arrow.dmg, by: 'an arrow wall' });
    },
    shootSnow, burst,
    alarm: (x, y, z) => {
      bellSound();
      const p = ctx.player.body.pos;
      if (Math.hypot(p.x - x, p.y - y, p.z - z) <= 40) {              // everyone close by hears it and reads it (each player works the bell out alone)
        ctx.chat(`🔔 ALARM! The bell at ${x}, ${y}, ${z} is ringing!`);
        ctx.toast('🔔 Alarm!', 'Somebody set off an alarm bell nearby.');
      }
    },
    clear: lineClear,
    set: (x, y, z, id) => ctx.set(x, y, z, id),
  });
}

// ---------- snowballs from turrets ----------
const balls = [];
const ballGeo = new THREE.SphereGeometry(0.14, 8, 6), ballMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
function shootSnow(x, y, z, dir, target) {
  if (balls.length > 24) return;
  const mesh = new THREE.Mesh(ballGeo, ballMat);
  const pos = new THREE.Vector3(x + 0.5 + dir.x * 0.8, y + 0.5 + dir.y * 0.8, z + 0.5 + dir.z * 0.8);
  mesh.position.copy(pos);
  ctx.scene.add(mesh);
  balls.push({ mesh, pos, vel: new THREE.Vector3(dir.x, dir.y, dir.z).multiplyScalar(18), life: 2.5, from: { x: x + 0.5, z: z + 0.5 } });
  tone('square', 700, 300, 0.12, 0.08);
}
function updateBalls(dt) {
  const dmg = TL.snowDamage(ctx.snowFight && ctx.snowFight());
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.life -= dt;
    b.vel.y -= 6 * dt;
    b.pos.addScaledVector(b.vel, dt);
    b.mesh.position.copy(b.pos);
    let done = b.life <= 0 || isSolid(Math.floor(b.pos.x), Math.floor(b.pos.y), Math.floor(b.pos.z));
    if (!done) {
      const m = mobsWithin(b.pos, 0.6).find(o => mobOk(o) && Math.abs(b.pos.x - o.pos.x) < o.half + 0.2 && Math.abs(b.pos.z - o.pos.z) < o.half + 0.2 && b.pos.y > o.pos.y - 0.2 && b.pos.y < o.pos.y + o.height + 0.2);
      if (m) { hitMob(m, dmg, b.from); done = true; }       // knockback, and 0 damage unless it is a Snowball Fight
      else if (dmg > 0) {
        const e = enemyList().find(o => Math.abs(b.pos.x - o.x) < 0.5 && Math.abs(b.pos.z - o.z) < 0.5 && b.pos.y > o.y && b.pos.y < o.y + 1.9);
        if (e) { ctx.hitPlayer(e.peer, dmg); done = true; }
      }
    }
    if (done) { fxBurst(b.pos.x, b.pos.y, b.pos.z, 5, 0xffffff, 1.5, 0.4); ctx.scene.remove(b.mesh); balls.splice(i, 1); }
  }
}

// ---------- laser beams ----------
const beams = new Map();
let beamT = 0;
const beamGeo = new THREE.BoxGeometry(1, 1, 1);
function updateBeams(dt) {
  beamT -= dt;
  if (beamT > 0) return;
  beamT = 0.2;
  const seen = new Set();
  for (const b of TL.laserBeams()) {
    const k = `${b.x0},${b.y0},${b.z0}`;
    seen.add(k);
    let m = beams.get(k);
    if (!m) { m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xff2020, transparent: true, opacity: 0.75, depthWrite: false })); ctx.scene.add(m); beams.set(k, m); }
    m.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
    m.scale.set(Math.abs(b.x1 - b.x0) || 0.06, Math.abs(b.y1 - b.y0) || 0.06, Math.abs(b.z1 - b.z0) || 0.06);
    m.material.color.setHex(b.on ? 0xffffff : 0xff2020);
  }
  for (const [k, m] of [...beams]) if (!seen.has(k)) { ctx.scene.remove(m); m.material.dispose(); beams.delete(k); }
}

// ---------- security camera view ----------
let view = null, overlay = null;
function startView(x, y, z) {
  const cam = TL.findCamera(x, y, z);
  if (!cam) { ctx.toast('📺 No signal', 'Put a Security Camera within 48 blocks of the monitor.'); return; }
  view = { cam, t: 0, armed: false, hp: ctx.health() };
  overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:20;background:repeating-linear-gradient(0deg,rgba(0,0,0,0.12) 0 2px,transparent 2px 4px);box-shadow:inset 0 0 120px rgba(0,60,20,0.55);color:#ff4040;font:bold 20px monospace;padding:14px 20px';
  overlay.textContent = '● REC   CAMERA   (press any key to leave)';
  document.body.appendChild(overlay);
}
function endView() {
  view = null;
  if (overlay) { overlay.remove(); overlay = null; }
}
export const viewing = () => !!view;
// Called every frame after the camera was set up: show what the security camera sees (it sweeps slowly left and right).
export function cameraView(camera) {
  if (!view) return;
  const c = view.cam, d = R.DIRS[c.f] || [0, 0, 0];
  camera.position.set(c.x + 0.5 + d[0] * 0.6, c.y + 0.5 + d[1] * 0.6, c.z + 0.5 + d[2] * 0.6);
  camera.rotation.set(TL.facingPitch(c.f), TL.facingYaw(c.f) + Math.sin(view.t * 0.6) * 0.5, 0, 'YXZ');
}
function updateView(dt) {
  if (!view) return;
  view.t += dt;
  const input = ctx.anyInput();
  if (!input) view.armed = true;
  if ((view.armed && input) || view.t > 30 || getBlock(view.cam.x, view.cam.y, view.cam.z) !== B.SEC_CAMERA || ctx.health() < view.hp) endView();
  else view.hp = ctx.health();
}

// ---------- robot guards ----------
const guards = [];
function makeGuardMesh() {
  const g = new THREE.Group();
  const add = (w, h, d, x, y, z, color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color })); m.position.set(x, y, z); g.add(m); return m; };
  add(0.55, 0.7, 0.3, 0, 0.95, 0, 0xb0b4bc);                     // body
  add(0.4, 0.4, 0.4, 0, 1.55, 0, 0xc9ccd4);                       // head
  add(0.08, 0.08, 0.02, -0.1, 1.58, 0.21, 0xff3030); add(0.08, 0.08, 0.02, 0.1, 1.58, 0.21, 0xff3030);   // eyes
  add(0.04, 0.25, 0.04, 0, 1.88, 0, 0x7a7a84); add(0.1, 0.1, 0.1, 0, 2.05, 0, 0xff5050);                 // antenna
  g.userData.armL = add(0.15, 0.55, 0.15, -0.37, 0.95, 0, 0x8a8e98);
  g.userData.armR = add(0.15, 0.55, 0.15, 0.37, 0.95, 0, 0x8a8e98);
  g.userData.legL = add(0.2, 0.6, 0.2, -0.14, 0.3, 0, 0x6a6e78);
  g.userData.legR = add(0.2, 0.6, 0.2, 0.14, 0.3, 0, 0x6a6e78);
  return g;
}
function addGuard(x, y, z, dim) {
  const mesh = makeGuardMesh();
  mesh.position.set(x, y, z);
  ctx.scene.add(mesh);
  guards.push({ post: { x, y, z }, dim, body: { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 }, half: 0.3, height: 1.7, onGround: false }, mesh, patrol: 0, goal: null, atk: 0, walk: 0 });
}
function removeGuard(i) { ctx.scene.remove(guards[i].mesh); guards.splice(i, 1); }
const guardLimiter = TL.makeLimiter();
function updateGuards(dt) {
  const me = ctx.player.body.pos, here = ctx.dim();
  for (const g of guards) {
    g.mesh.visible = g.dim === here;
    if (g.dim !== here) continue;
    const b = g.body, p = b.pos;
    if (Math.hypot(p.x - me.x, p.z - me.z) > 48) continue;                // far away: it stands still (its chunks may not be loaded)
    const t = TL.guardTarget(p, hostilesWithin(p, TL.GUARD_RANGE).filter(mobOk).map(m => ({ x: m.pos.x, y: m.pos.y, z: m.pos.z, mob: m })), enemyList());
    let gx, gz, speed = 1.4;
    if (t) { gx = t.ref.x; gz = t.ref.z; speed = 3.2; }                  // enemy players and hostile mobs only: never you or your team
    else {
      if (!g.goal || Math.hypot(g.goal.x - p.x, g.goal.z - p.z) < 0.8) g.goal = TL.patrolPoint(g.post, g.patrol++);
      gx = g.goal.x; gz = g.goal.z;
    }
    const dx = gx - p.x, dz = gz - p.z, l = Math.hypot(dx, dz) || 1;
    const stop = t && t.dist < 1.6;
    b.vel.x = stop ? 0 : dx / l * speed; b.vel.z = stop ? 0 : dz / l * speed;
    b.vel.y -= 28 * dt;
    moveBody(b, dt);
    if ((b.bumpX || b.bumpZ) && b.onGround) b.vel.y = 7.5;                 // hop over a step
    if (p.y < -10) { p.x = g.post.x; p.y = g.post.y; p.z = g.post.z; b.vel.y = 0; }
    if (t && t.dist < 2.2 && (g.atk -= dt) <= 0) {
      const dmg = guardLimiter.take('guard', g, now);
      if (dmg) { g.atk = TL.CAPS.guard.every; if (t.kind === 'mob') hitMob(t.ref.mob, dmg, p); else ctx.hitPlayer(t.ref.peer, dmg); }
    }
    g.walk += (Math.hypot(b.vel.x, b.vel.z) > 0.1 ? dt * 8 : 0);
    g.mesh.position.set(p.x, p.y, p.z);
    g.mesh.rotation.y = Math.atan2(dx, dz);
    const s = Math.sin(g.walk) * 0.7, u = g.mesh.userData;
    u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s; u.armR.rotation.x = s;
  }
}
// A guard in front of you (picked up with a right click).
function guardInSight() {
  const e = ctx.eye(), d = ctx.look();
  let best = null, bt = 4.5;
  for (const g of guards) {
    if (g.dim !== ctx.dim()) continue;
    const c = { x: g.body.pos.x, y: g.body.pos.y + 0.9, z: g.body.pos.z };
    const t = (c.x - e.x) * d.x + (c.y - e.y) * d.y + (c.z - e.z) * d.z;
    if (t < 0 || t > bt) continue;
    if (Math.hypot(e.x + d.x * t - c.x, e.y + d.y * t - c.y, e.z + d.z * t - c.z) < 0.9) { bt = t; best = g; }
  }
  return best;
}

// ---------- what main.js calls ----------
// ctx: { scene, player, eye(), look(), dim(), set(x,y,z,id), rebuild(), toast(t,s), chat(text), addItem(id), consume(), gamemode(), sneaking(),
//        hurt(n, from), teleport(x,y,z), enemies(), hitPlayer(peer,dmg), remotePlayers(), myId(), myTeam(), isFriend(id), snowFight(),
//        anyInput(), health(), share(x,y,z,id) }
export function init(c) {
  ctx = c;
  for (const id of [...R.FACING]) if (id >= FIRST_ID && id <= LAST_ID && !MARKER_COLOR[id]) MARKER_COLOR[id] = id === B.LASER_EMITTER || id === B.LASER_EMITTER_ON ? 0xff5050 : id === B.SEC_CAMERA ? 0x5ac8ff : id === B.ARROW_WALL ? 0xff5a40 : id === B.AUTO_TURRET ? 0xffffff : 0x5ee6a8;
  installHooks();
}
export function reset() {
  for (let i = guards.length - 1; i >= 0; i--) removeGuard(i);
  for (const b of balls) ctx.scene.remove(b.mesh);
  balls.length = 0;
  for (const m of beams.values()) { ctx.scene.remove(m); m.material.dispose(); }
  beams.clear(); flames.clear();
  endView();
  rootT = 0; now = 0; lastDim = '';
}
export function update(dt) {
  now += dt;
  if (dimension() !== lastDim) {                        // the traps of one dimension do not follow you to the next
    lastDim = dimension();
    TL.rescan();
    for (const m of beams.values()) { ctx.scene.remove(m); m.material.dispose(); }
    beams.clear(); flames.clear();
    endView();
  }
  TL.update(dt);
  if (rootT > 0) rootT = Math.max(0, rootT - dt);
  updateFlames(); updateBalls(dt); updateBeams(dt); updateView(dt); updateGuards(dt);
}
export const moveMul = () => (rootT > 0 ? 0.05 : 1);       // a net holds you
export const rooted = () => rootT > 0;

const me = () => ({ id: ctx.myId(), team: ctx.myTeam(), isFriend: id => ctx.isFriend(id) });
// A block was placed: facing, who owns it, the keypad code, which camera a monitor shows.
export function placed(x, y, z, id, look) {
  if (!TL.isTrapBlock(id)) return;
  const d = TL.placed(x, y, z, id, look, me());
  if (d && (id === B.FINGERPRINT_DOOR || id === B.TRAP_CHEST)) ctx.share(x, y, z, id);        // other players need to know whose it is
}
export const lookText = hit => (hit && TL.isTrapBlock(getBlock(hit.x, hit.y, hit.z)) ? TL.describe(getBlock(hit.x, hit.y, hit.z), hit.x, hit.y, hit.z) : '');

// Right click on a block (or a guard). Returns true if it used the click. Sneaking lets you place blocks against these instead.
export function use(hit) {
  const g = guardInSight();
  if (g) {
    const i = guards.indexOf(g);
    removeGuard(i);
    if (ctx.gamemode() !== 'creative') ctx.addItem(I.ROBOT_GUARD);
    ctx.toast('🤖 Robot Guard', 'You picked your guard up again.');
    return true;
  }
  if (!hit || ctx.sneaking()) return false;
  const { x, y, z } = hit, id = getBlock(x, y, z);
  switch (id) {
    case B.KEYPAD_LOCK:
      R.hooks.prompt('🔢 Keypad', 'Type the code.', '', text => {
        if (TL.keypadTry(x, y, z, text)) ctx.toast('🔓 Code accepted', 'The lock gives power for 3 seconds.');
        else ctx.toast('🔒 Wrong code', 'Try again.');
      });
      return true;
    case B.KEYPAD_LOCK_ON: return true;
    case B.MONITOR: startView(x, y, z); return true;
    case B.FINGERPRINT_DOOR:
      if (TL.fingerprintTry(x, y, z, me())) ctx.toast('🖐️ Fingerprint accepted', 'The door opens for 3 seconds.');
      else ctx.toast('🔒 Fingerprint not recognised', 'Only the placer, their friends and their team can open it.');
      return true;
    case B.FINGERPRINT_DOOR_OPEN: return true;
    case B.TRAP_CHEST: {
      const spot = TL.chestThrow(x, y, z, me());
      if (!spot) return false;                          // the placer or their team: the chest opens as usual
      ctx.teleport(spot[0], spot[1], spot[2]);
      ctx.toast('🌀 Whoosh!', 'It was a trap chest! You were thrown 20 blocks away.');
      return true;
    }
    case B.ALARM_BELL: TL.ringBell(x, y, z); return true;
    case B.SEC_CAMERA: ctx.toast('📹 Security Camera', 'Right click a Monitor near it to look through it.'); return true;
    default: return false;
  }
}

const AXES = [[1, 0], [-1, 0], [0, 0], [0, 0], [0, 1], [0, -1]];
// Right click holding the Robot Guard (put it down on a block) or the Maze Builder (builds a maze in front of you).
export function useItem(held, hit, look) {
  if (held === I.ROBOT_GUARD) {
    if (!hit) return true;
    if (guards.length >= TL.MAX_GUARDS) { ctx.toast('🤖 Robot Guards', `You can have ${TL.MAX_GUARDS} guards at a time. Pick one up with a right click.`); return true; }
    addGuard(hit.x + hit.nx + 0.5, hit.y + hit.ny, hit.z + hit.nz + 0.5, ctx.dim());
    if (ctx.gamemode() !== 'creative') ctx.consume();
    ctx.toast('🤖 Robot Guard', 'It patrols here. It goes for hostile mobs and enemy players, never your team.');
    return true;
  }
  if (held === I.MAZE_BUILDER) {
    const p = ctx.player.body.pos, f = TL.facingOfLook(look.x, look.z), [dx, dz] = AXES[f];
    const wall = ctx.sneaking() ? B.STONE_BRICKS : B.LEAVES;
    const px = Math.floor(p.x), py = Math.floor(p.y + 0.05), pz = Math.floor(p.z);
    let n = 0;
    for (const [x, y, z] of TL.mazeBlocks(px, py, pz, dx, dz)) {
      if (getBlock(x, y, z) !== 0 || !isSolid(x, py - 1, z) || y > 45) continue;
      ctx.set(x, y, z, wall);
      n++;
    }
    ctx.rebuild();
    if (n && ctx.gamemode() !== 'creative') ctx.consume();
    ctx.toast(n ? (wall === B.LEAVES ? '🌿 Hedge maze!' : '🧱 Stone maze!') : '🌿 No room', n ? 'The way in is in front of you. Hold Shift for a stone maze.' : 'Stand on flat, open ground and try again.');
    return true;
  }
  return false;
}

// ---------- saves ----------
// World save field `traps`: { v: 1, logic: { restore: [[x,y,z,id]], flood: [[x,y,z]] }, guards: [[x, y, z, dimension]] }.
// The lock owners, codes, counter values and facings are in the normal block data (`blockData`).
export function exportState() {
  return { v: 1, logic: TL.exportState(), guards: guards.map(g => [g.post.x, g.post.y, g.post.z, g.dim]) };
}
export function importState(s) {
  if (!s || typeof s !== 'object') return;
  TL.importState(s.logic);
  for (const g of (Array.isArray(s.guards) ? s.guards : []).slice(0, TL.MAX_GUARDS)) {
    if (Array.isArray(g) && g.slice(0, 3).every(Number.isFinite) && typeof g[3] === 'string' && g[3].length < 20) addGuard(g[0], g[1], g[2], g[3]);
  }
}
