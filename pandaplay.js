// K4: pandas that play. Besides munching bamboo and rolling (mobs.js), a panda now sneezes (a little jump back) and plays with a
// bamboo stick (it tosses it up and catches it). mobs.js pandaBehave calls pick, start and tick. Rules are in k4logic.js.
import * as THREE from 'three';
import * as K4 from './k4logic.js';

const stickGeo = new THREE.BoxGeometry(0.08, 0.5, 0.08);
const stickMat = new THREE.MeshLambertMaterial({ color: 0x6aa84a });

// What it does next: 'eat' | 'roll' | 'sneeze' | 'play' | ''.
export const pick = (r1, r2, hasBamboo) => K4.pickPandaAct(r1, r2, hasBamboo);

// Start a sneeze or a game with a bamboo stick. a is the panda's action record (a.kind, a.t).
export function start(m, a, kind) {
  a.kind = kind;
  if (kind === 'sneeze') { a.t = K4.PANDA.sneezeTime; a.t0 = a.t; return; }
  a.t = K4.PANDA.playTime; a.t0 = a.t;
  const stick = new THREE.Mesh(stickGeo, stickMat);
  m.group.add(stick);
  a.stick = stick;
}
function endPlay(m, a) {
  if (a.stick) { m.group.remove(a.stick); a.stick = null; }
  m.group.rotation.x = 0;
  a.kind = '';
}
// Runs the sneeze or the game for this frame. Returns true while one is going on (the panda stands still).
export function tick(m, a, dt) {
  if (a.kind !== 'sneeze' && a.kind !== 'play') return false;
  m.wanderDir.set(0, 0);
  a.t -= dt;
  const t = a.t0 - a.t;
  if (a.kind === 'sneeze') {
    m.group.rotation.x = K4.sneezeTilt(t);
    if (a.t <= 0) endPlay(m, a);
  } else {
    // sits back a little and tosses the stick up above its paws, over and over
    m.group.rotation.x = -0.25;
    if (a.stick) a.stick.position.set(0, 1.2 + K4.stickHeight(t), 0.7);
    if (a.stick) a.stick.rotation.x = t * 6;
    if (a.t <= 0) endPlay(m, a);
  }
  return true;
}
