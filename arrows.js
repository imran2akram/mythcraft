// Arrows: shot by the player's bow and by skeletons. They fly in an arc, hurt what they hit, and the player's
// arrows can be picked up again where they land. Drawing only; the numbers (damage, speed) live in fighting.js.
import * as THREE from 'three';
import { isSolid } from './world.js';
import { mobsWithin, hitMob, igniteMob } from './mobs.js';
import { fxSpawn } from './fx.js';

const GRAVITY = 14;
const STUCK_SECONDS = 60;
const PICKUP_RANGE = 1.5;
const arrows = [];

let geo = null, bodyMat = null, tipMat = null;
function makeMesh() {
  if (!geo) {
    geo = new THREE.BoxGeometry(0.05, 0.05, 0.55);
    bodyMat = new THREE.MeshBasicMaterial({ color: 0x8a5a2b });
    tipMat = new THREE.MeshBasicMaterial({ color: 0xcfcfcf });
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, bodyMat));
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.1), tipMat);
  tip.position.z = 0.3;
  g.add(tip);
  return g;
}

// Shoot an arrow from `from` along `dir` (any length). opts: { speed, dmg, mob (a monster's arrow), fire (seconds of
// fire on what it hits), by (what to call the shooter) }.
export function shootArrow(scene, from, dir, opts = {}) {
  const d = new THREE.Vector3(dir.x, dir.y, dir.z).normalize();
  const mesh = makeMesh();
  mesh.position.set(from.x, from.y, from.z);
  scene.add(mesh);
  arrows.push({
    mesh, pos: new THREE.Vector3(from.x, from.y, from.z), vel: d.multiplyScalar(opts.speed || 20),
    dmg: opts.dmg || 4, mob: !!opts.mob, fire: opts.fire || 0, stuck: false, life: opts.mob ? 6 : STUCK_SECONDS, owner: opts.owner || null,
  });
}

export function clearArrows(scene) {
  for (const a of arrows) scene.remove(a.mesh);
  arrows.length = 0;
}
export const arrowCount = () => arrows.length;

const hitsBox = (p, m) => Math.abs(p.x - m.pos.x) < m.half + 0.15 && Math.abs(p.z - m.pos.z) < m.half + 0.15
  && p.y > m.pos.y - 0.15 && p.y < m.pos.y + m.height + 0.15;

// Move every arrow. `ctx`: { player: {x, y, z} feet position, hurtPlayer(dmg, fromPos) for a monster's arrow,
// enemies() the other players an arrow may hit (manhunt) as [{ peer, x, y, z }], hitPeer(peer, dmg), pickUp() gives the
// player an arrow back (return false if there is no room), canPickUp() }.
export function updateArrows(scene, dt, ctx) {
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    if (a.stuck) {
      a.life -= dt;
      const p = ctx.player;
      const near = !a.mob && Math.hypot(a.pos.x - p.x, a.pos.y - (p.y + 0.9), a.pos.z - p.z) < PICKUP_RANGE;
      if (a.life <= 0 || (near && ctx.canPickUp() && ctx.pickUp())) { scene.remove(a.mesh); arrows.splice(i, 1); }
      continue;
    }
    // two small steps a frame, so a fast arrow can't skip through a thin wall or a monster
    let done = false;
    for (let s = 0; s < 2 && !done; s++) {
      a.vel.y -= GRAVITY * dt / 2;
      a.pos.addScaledVector(a.vel, dt / 2);
      if (isSolid(Math.floor(a.pos.x), Math.floor(a.pos.y), Math.floor(a.pos.z))) {
        if (ctx.stuckAt) ctx.stuckAt(Math.floor(a.pos.x), Math.floor(a.pos.y), Math.floor(a.pos.z));
        a.stuck = true;
        a.pos.addScaledVector(a.vel, -dt / 2 * 0.5);          // sit just in front of the block
        done = true;
      } else if (a.mob) {
        const p = ctx.player;
        if (Math.abs(a.pos.x - p.x) < 0.5 && Math.abs(a.pos.z - p.z) < 0.5 && a.pos.y > p.y && a.pos.y < p.y + 1.9) {
          ctx.hurtPlayer(a.dmg, { x: a.pos.x - a.vel.x * 0.1, z: a.pos.z - a.vel.z * 0.1 }, a.pos);
          a.remove = true; done = true;
        }
      } else {
        const m = mobsWithin(a.pos, 1).find(o => hitsBox(a.pos, o));
        if (m) {
          hitMob(m, a.dmg, { x: a.pos.x - a.vel.x * 0.2, z: a.pos.z - a.vel.z * 0.2 }, a.pos);      // a.pos: where it hit (Real Sword Fighting picks a body part)
          if (a.fire > 0) igniteMob(m, a.fire);
          a.remove = true; done = true;
        } else {
          const e = (ctx.enemies ? ctx.enemies() : []).find(o => Math.abs(a.pos.x - o.x) < 0.45 && Math.abs(a.pos.z - o.z) < 0.45 && a.pos.y > o.y && a.pos.y < o.y + 1.9);
          if (e) { ctx.hitPeer(e.peer, a.dmg, a.pos, e); a.remove = true; done = true; }
        }
      }
    }
    if (a.remove || a.pos.y < -20 || a.pos.length() > 1e5) {
      if (a.remove) fxSpawn(a.pos.x, a.pos.y, a.pos.z, 0, 1, 0, 0xcfcfcf, 0.4, 3);
      scene.remove(a.mesh); arrows.splice(i, 1);
      continue;
    }
    a.mesh.position.copy(a.pos);
    if (a.stuck) a.vel.set(0, 0, 0);
    else a.mesh.lookAt(a.pos.x + a.vel.x, a.pos.y + a.vel.y, a.pos.z + a.vel.z);
    if (!a.stuck && a.fire > 0 && Math.random() < 0.5) fxSpawn(a.pos.x, a.pos.y, a.pos.z, 0, 0.3, 0, 0xff7a1a, 0.4, 4);
  }
}
