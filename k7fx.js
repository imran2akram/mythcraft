// K7 Vehicles: what you see and do with the special ones (siren lights, the fire engine's water, the ice cream van's sales,
// the tank's snowballs, the UFO beam, the ship's wind and the shuttle). pets.js calls these from a few small hooks.
// The rules and numbers are in k7data.js (testable without Three.js).
import * as THREE from 'three';
import { getBlock, isSolid } from './world.js';
import { B } from './blocks.js';
import { mobsWithin } from './mobs.js';
import {
  K7_LAUNCHERS, TANK_SHOT, BEAM, AMBULANCE, ambulanceHeal, douse, tankHit, makeBeam, beamPick, beamTick, beamRelease, windMul, PATH_MUL,
} from './k7data.js';

let clock = 0, sceneRef = null, ctxRef = null;
const bits = [];                                  // water drops and snowballs: { mesh, v, t, kind }
const box = new THREE.BoxGeometry(1, 1, 1);
const PATHS = new Set([B.PATH, B.COBBLE, B.STONE_BRICKS, B.PLANKS]);

const state = p => p.k7 || (p.k7 = { sprayT: 0, sprayDir: null, cd: 0, beam: makeBeam(), cone: null, sellT: 0 });
const eyeOf = p => ({ x: p.pos.x, y: p.pos.y + p.def.seat + 0.6, z: p.pos.z });
function groundY(x, y, z) {
  for (let yy = Math.floor(y); yy > 0; yy--) if (isSolid(getBlock(Math.floor(x), yy, Math.floor(z)))) return yy + 1;
  return 1;
}
function addBit(pos, v, color, size, life, kind) {
  if (!sceneRef) return;
  const mesh = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color, transparent: true }));
  mesh.scale.setScalar(size);
  mesh.position.set(pos.x, pos.y, pos.z);
  sceneRef.add(mesh);
  bits.push({ mesh, v, t: life, life, kind, size });
}
function dropBit(i) { sceneRef.remove(bits[i].mesh); bits[i].mesh.material.dispose(); bits.splice(i, 1); }

// ---------- speed: wind for the ship, paths for the small ones ----------
export function speedMul(p) {
  const d = p.def;
  if (d.wind) return windMul(Math.sin(p.yaw), Math.cos(p.yaw), clock);
  if (d.path) return PATHS.has(getBlock(Math.floor(p.pos.x), Math.floor(p.pos.y - 0.2), Math.floor(p.pos.z))) ? PATH_MUL : 1;
  return 1;
}

// ---------- every frame, for each K7 vehicle ----------
export function update(dt, ctx) {
  clock += dt;
  sceneRef = ctx.scene; ctxRef = ctx;
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.t -= dt;
    if (b.t <= 0) { dropBit(i); continue; }
    if (b.kind === 'water') b.v.y -= 14 * dt;
    else b.v.y -= 3 * dt;
    b.mesh.position.x += b.v.x * dt; b.mesh.position.y += b.v.y * dt; b.mesh.position.z += b.v.z * dt;
    b.mesh.material.opacity = Math.min(1, b.t / b.life * 1.5);
    if (b.kind === 'snow') {                                         // a tank snowball: pushes a monster, never hurts, never digs
      const q = b.mesh.position;
      if (isSolid(getBlock(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z)))) { b.t = 0; continue; }
      const m = mobsWithin(q, 0.4)[0];
      if (m) { tankHit(m, b.from); b.t = 0; }
    }
  }
}
export function tick(p, dt, input, ctx) {
  sceneRef = ctx.scene; ctxRef = ctx;
  const d = p.def, s = state(p);
  s.cd = Math.max(0, s.cd - dt); s.sellT = Math.max(0, s.sellT - dt);
  if (d.siren) {                                                      // flashing red and blue lights
    const on = Math.floor(clock * 5) % 2 === 0, tg = p.group.userData.tagged;
    for (const t of tg.sirenA || []) t.mat.color.setHex(on ? 0xff2020 : 0x501010);
    for (const t of tg.sirenB || []) t.mat.color.setHex(on ? 0x102050 : 0x2060ff);
  }
  if (p.ridden && d.heals && ctx.player.health < AMBULANCE.cap) ctx.heal(ambulanceHeal(ctx.player.health, dt));
  if (p.ridden && d.glide) p.vel.y = Math.min(p.vel.y, -d.sink);       // a glider only sinks and glides
  if (s.sprayT > 0) sprayStep(p, dt, s);
  if (d.beam) beamStep(p, dt, s);
}

// ---------- right click while riding ----------
export function rideUse(p, info, ctx) {
  const d = p.def, s = state(p);
  if (d.spray) { s.sprayT = 0.8; s.sprayDir = { x: info.dir.x, y: info.dir.y, z: info.dir.z }; return true; }
  if (d.beam) { toggleBeam(p, s, ctx); return true; }
  if (d.sell) { sellIceCream(p, s, ctx); return true; }
  return false;
}
// Left click while riding (the tank). Returns true when it used the click.
export function fire(p, eye, dir) {
  const d = p.def, s = state(p);
  if (!d.shoots) return false;
  if (s.cd > 0) return true;
  s.cd = TANK_SHOT.cooldown;
  const from = { x: eye.x + dir.x * 1.8, y: eye.y + dir.y * 1.8, z: eye.z + dir.z * 1.8 };
  addBit(from, { x: dir.x * TANK_SHOT.speed, y: dir.y * TANK_SHOT.speed + 1, z: dir.z * TANK_SHOT.speed }, 0xffffff, 0.3, 2, 'snow');
  const b = bits[bits.length - 1];
  if (b) b.from = { x: p.pos.x, y: p.pos.y, z: p.pos.z };
  return true;
}

// ---------- fire engine ----------
function sprayStep(p, dt, s) {
  s.sprayT -= dt;
  const dir = s.sprayDir || { x: Math.sin(p.yaw), y: 0.1, z: Math.cos(p.yaw) }, e = eyeOf(p);
  for (let i = 0; i < 4; i++) {
    const j = () => (Math.random() - 0.5) * 1.6;
    addBit(e, { x: dir.x * 13 + j(), y: dir.y * 13 + 2 + j(), z: dir.z * 13 + j() }, 0x7ac8ff, 0.14, 0.7, 'water');
  }
  const at = { x: e.x + dir.x * 5, y: e.y + dir.y * 5, z: e.z + dir.z * 5 };
  let out = 0;
  for (const m of mobsWithin(at, 4)) if (douse(m)) out++;
  if (out && ctxRef) ctxRef.toast('🚒 Fire out!', `The fire engine put out ${out === 1 ? 'a burning monster' : out + ' burning monsters'}.`);
}

// ---------- ice cream van ----------
function sellIceCream(p, s, ctx) {
  if (s.sellT > 0) return;
  const buyer = mobsWithin(p.pos, 8).find(m => m.def.animal || m.def.passive);
  if (!buyer) { ctx.toast('🍦 Ice cream!', 'Nobody to sell to. Drive up to an animal or a friend and right click.'); return; }
  s.sellT = 2.5;
  if (ctx.coins) { ctx.coins(2, 'selling ice cream'); ctx.toast('🍦 Sold one!', 'A happy customer. +2 coins.'); } else ctx.toast('🍦 Yum!', 'The customer loves it.');
  for (let i = 0; i < 6; i++) addBit({ x: buyer.pos.x, y: buyer.pos.y + buyer.height, z: buyer.pos.z }, { x: (Math.random() - 0.5) * 2, y: 2, z: (Math.random() - 0.5) * 2 }, 0xff7bc8, 0.15, 0.8, 'heart');
}

// ---------- UFO beam ----------
function beamCone(p, s, on) {
  if (!s.cone) {
    s.cone = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.6, BEAM.lift + 2, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfffd8, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
    s.cone.position.y = -(BEAM.lift + 2) / 2 + 0.2;
    p.group.add(s.cone);
  }
  s.cone.visible = on;
}
function toggleBeam(p, s, ctx) {
  const b = s.beam;
  if (b.held) { setDown(p, s); return; }
  const m = beamPick(b, mobsWithin({ x: p.pos.x, y: p.pos.y - 3, z: p.pos.z }, BEAM.range), p.pos);
  if (m) { beamCone(p, s, true); ctx.toast('🛸 Beam up!', 'Right click again to set it down. It is not hurt at all.'); } else ctx.toast('🛸 Tractor beam', 'Fly above an animal and right click to lift it for a moment.');
}
function setDown(p, s) {
  const b = s.beam, m = b.held;
  if (!m) return;
  beamRelease(b, groundY(m.pos.x, m.pos.y, m.pos.z));
  beamCone(p, s, false);
  if (ctxRef) ctxRef.toast('🛸 Set down', 'The animal is back on the ground, safe and sound.');
}
function beamStep(p, dt, s) {
  const b = s.beam;
  if (!b.held) return;
  if (b.held.hp <= 0 || beamTick(b, dt, p.pos) || !p.ridden) setDown(p, s);     // time up, or you got out: set it down
}

// ---------- space shuttle (blasts off like the Rocket Ship) ----------
export function useItem(id, ctx) {
  if (!K7_LAUNCHERS[id]) return false;
  if (ctx.rocket) ctx.rocket();
  else ctx.toast('🚀 Space Shuttle', 'It needs the Rocket Ship launcher, which is missing here.');
  return true;
}
