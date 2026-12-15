// Other players' active companions (multiplayer): up to 3 player-style models trailing behind a spot. mp.js calls these.
// `list` is [{ id, lvl }] from companionlogic.unpackPresence, which has already checked every field.
import * as THREE from 'three';
import { buildPlayer } from './playermodel.js';
import { lookFor } from './characters.js';
import { nameOf } from './companionlogic.js';

function tagSprite(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, 256, 48);
  g.fillStyle = '#ffd86b'; g.font = '24px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 26);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(1.6, 0.3, 1);
  s.position.y = 2.35;
  return s;
}
export function makeRemoteCompanions(list) {
  const group = new THREE.Group(), out = [];
  for (const { id, lvl } of list) {
    const model = buildPlayer(lookFor(id));
    model.group.add(tagSprite(`${nameOf(id)} Lv${lvl}`));
    group.add(model.group);
    out.push({ model, pos: new THREE.Vector3(), init: false });
  }
  return { group, out };
}
// Each one trails the player's spot at its own offset and turns the way it walks.
export function updateRemoteCompanions(f, x, y, z, yaw, dt) {
  f.out.forEach((o, i) => {
    const side = (i - (f.out.length - 1) / 2) * 1.8;
    const tx = x + Math.sin(yaw) * 2.6 + Math.cos(yaw) * side, tz = z + Math.cos(yaw) * 2.6 - Math.sin(yaw) * side;
    if (!o.init) { o.pos.set(tx, y, tz); o.init = true; }
    const dx = tx - o.pos.x, dz = tz - o.pos.z, d = Math.hypot(dx, dz);
    const ox = o.pos.x, oz = o.pos.z;
    if (d > 14) o.pos.set(tx, y, tz);
    else if (d > 0.7) { const k = Math.min(1, dt * 4); o.pos.x += dx * k; o.pos.z += dz * k; o.model.group.rotation.y = Math.atan2(dx, dz); }
    o.pos.y += (y - o.pos.y) * Math.min(1, dt * 8);
    o.model.group.position.copy(o.pos);
    o.model.update(Math.min(0.5, Math.hypot(o.pos.x - ox, o.pos.z - oz)));
  });
}
