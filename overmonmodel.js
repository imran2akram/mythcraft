// Blocky 3D models for Overmon (overmon.js and mp.js build them). Parts come from overmonlogic.js (modelParts).
import * as THREE from 'three';
import { modelParts, modelHeight, SP } from './overmonlogic.js';

const mats = new Map();
const matFor = color => { if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color })); return mats.get(color); };
const geos = new Map();
const geoFor = (w, h, d) => { const k = `${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)}`; if (!geos.has(k)) geos.set(k, new THREE.BoxGeometry(w, h, d)); return geos.get(k); };

// A model of a species: a Group facing +z with its feet at the origin. userData: legs, wings, tails, tops, height.
export function buildOvermon(spId) {
  const group = new THREE.Group(), u = group.userData;
  u.legs = []; u.wings = []; u.tails = []; u.tops = [];
  u.height = modelHeight(spId);
  for (const [w, h, d, x, y, z, color, tag] of modelParts(spId)) {
    const mesh = new THREE.Mesh(geoFor(w, h, d), matFor(color));
    if (tag === 'leg') {                                    // a leg swings from its top
      const g = new THREE.Group(); g.position.set(x, y + h / 2, z); mesh.position.set(0, -h / 2, 0); g.add(mesh); group.add(g);
      u.legs.push({ g, phase: (x > 0 ? 1 : 0) + (z > 0 ? 1 : 0) });
    } else if (tag === 'wl' || tag === 'wr') {              // a wing flaps from its inner edge
      const g = new THREE.Group(), s = Math.sign(x);
      mesh.material = new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.7 });
      g.position.set(x - s * w / 2, y, z); mesh.position.set(s * w / 2, 0, 0); g.add(mesh); group.add(g);
      u.wings.push({ g, s });
    } else {
      mesh.position.set(x, y, z); group.add(mesh);
      if (tag === 'tail') u.tails.push(mesh);
      if (tag === 'top') u.tops.push(mesh);
    }
  }
  return group;
}
// Legs, tails, wings and a little bob. `t` is time, `moving` 0..1.
export function animateOvermon(group, t, moving) {
  const u = group.userData;
  for (const l of u.legs) l.g.rotation.x = Math.sin(t * 9 + l.phase * Math.PI) * 0.7 * moving;
  for (const w of u.wings) w.g.rotation.z = w.s * Math.sin(t * 14) * 0.6;
  for (const tl of u.tails) tl.rotation.y = Math.sin(t * 5) * (0.2 + 0.4 * moving);
  for (const tp of u.tops) tp.rotation.z = Math.sin(t * 3 + tp.position.x * 4) * 0.08;
}
// A little name tag that floats above (text like "Flarret Lv3").
export function nameTagSprite(text, color = '#ffffff') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 256; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 0, 256, 48);
  g.fillStyle = color; g.font = '26px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 26);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  sp.scale.set(1.5, 0.28, 1);
  return sp;
}
// A squad following another player (mp.js): up to 3 models trailing behind a position. `list` is [{ sp, lvl }].
export function makeFollowers(list) {
  const group = new THREE.Group(), out = [];
  for (const { sp, lvl } of list) {
    const model = buildOvermon(sp), tag = nameTagSprite(`${SP[sp].name} Lv${lvl}`);
    if (tag) { tag.position.y = model.userData.height + 0.35; model.add(tag); }
    group.add(model);
    out.push({ model, pos: new THREE.Vector3(), init: false, t: Math.random() * 9 });
  }
  return { group, out };
}
// Move the followers: each one trails the player's spot at its own offset and turns the way it walks.
export function updateFollowers(f, x, y, z, yaw, dt) {
  f.out.forEach((o, i) => {
    const side = (i - (f.out.length - 1) / 2) * 1.6;
    const tx = x + Math.sin(yaw) * 2.2 + Math.cos(yaw) * side, tz = z + Math.cos(yaw) * 2.2 - Math.sin(yaw) * side;      // behind you, spread out
    if (!o.init) { o.pos.set(tx, y, tz); o.init = true; }
    const dx = tx - o.pos.x, dz = tz - o.pos.z, d = Math.hypot(dx, dz);
    o.t += dt;
    if (d > 12) o.pos.set(tx, y, tz);
    else if (d > 0.6) { const k = Math.min(1, dt * 4); o.pos.x += dx * k; o.pos.z += dz * k; o.model.rotation.y = Math.atan2(dx, dz); }
    o.pos.y += (y - o.pos.y) * Math.min(1, dt * 8);
    o.model.position.copy(o.pos);
    animateOvermon(o.model, o.t, Math.min(1, d / 2));
  });
}
