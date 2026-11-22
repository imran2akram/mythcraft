// A blocky player character in the Minecraft style. The skin is painted here, not copied from the game.
import * as THREE from 'three';

function paintFace() {
  // One 8x8 face for the front of the head. The other sides are plain skin.
  const c = document.createElement('canvas');
  c.width = 8; c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = '#d9a477';
  g.fillRect(0, 0, 8, 8);
  g.fillStyle = '#4a2f1d';
  g.fillRect(0, 0, 8, 2);
  g.fillStyle = '#ffffff'; g.fillRect(1, 3, 2, 2); g.fillRect(5, 3, 2, 2);
  g.fillStyle = '#2b5fa6'; g.fillRect(2, 3, 1, 2); g.fillRect(5, 3, 1, 2);
  g.fillStyle = '#7a3e2a'; g.fillRect(2, 6, 4, 1);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

// Build the player. Returns { group, update(dt, walkedDistance) }.
export function buildPlayer() {
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xd9a477 });
  const faceMat = new THREE.MeshLambertMaterial({ map: paintFace() });
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x4a2f1d });
  const shirt = new THREE.MeshLambertMaterial({ color: 0x3cb4c8 });
  const pants = new THREE.MeshLambertMaterial({ color: 0x3a3a8a });
  const shoes = new THREE.MeshLambertMaterial({ color: 0x2b2b2b });

  const group = new THREE.Group();
  const add = (parent, geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // head: 0.5 blocks, face on +z
  const head = new THREE.Group();
  head.position.set(0, 1.5, 0);
  // BoxGeometry face order: +x, -x, +y, -y, +z (front), -z
  const headMats = [skinMat, skinMat, hairMat, skinMat, faceMat, skinMat];
  add(head, new THREE.BoxGeometry(0.5, 0.5, 0.5), headMats, 0, 0.25, 0);
  group.add(head);

  // body
  add(group, new THREE.BoxGeometry(0.5, 0.75, 0.25), shirt, 0, 1.125, 0);

  // arms pivot at the shoulder
  const armGeo = new THREE.BoxGeometry(0.22, 0.75, 0.22);
  const armL = new THREE.Group(); armL.position.set(-0.375, 1.5, 0);
  const armR = new THREE.Group(); armR.position.set(0.375, 1.5, 0);
  add(armL, armGeo, shirt, 0, -0.375, 0);
  add(armR, armGeo, shirt, 0, -0.375, 0);
  group.add(armL, armR);

  // legs pivot at the hip
  const legGeo = new THREE.BoxGeometry(0.24, 0.75, 0.24);
  const legL = new THREE.Group(); legL.position.set(-0.125, 0.75, 0);
  const legR = new THREE.Group(); legR.position.set(0.125, 0.75, 0);
  add(legL, legGeo, pants, 0, -0.375, 0);
  add(legR, legGeo, pants, 0, -0.375, 0);
  add(legL, new THREE.BoxGeometry(0.26, 0.1, 0.3), shoes, 0, -0.75, 0.03);
  add(legR, new THREE.BoxGeometry(0.26, 0.1, 0.3), shoes, 0, -0.75, 0.03);
  group.add(legL, legR);

  let phase = 0;
  return {
    group,
    // Swing the limbs while walking. `walked` is how far the player moved this frame.
    update(walked) {
      phase += walked * 2.2;
      const swing = Math.sin(phase) * 0.7 * Math.min(1, walked * 20);
      legL.rotation.x = swing;
      legR.rotation.x = -swing;
      armL.rotation.x = -swing;
      armR.rotation.x = swing;
    },
  };
}
