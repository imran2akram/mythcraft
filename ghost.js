// The blueprint ghost: see-through blocks drawn over the spots of a house that are still empty.
// It is only a picture (an instanced mesh and some line segments). It is never put in the world data, so it can't be
// walked into, mined or saved, and it is not part of the voxel raycast.
import * as THREE from 'three';
import { getBlock } from './world.js';

const MAX_CELLS = 300;

// Create the ghost in `scene`. Returns { set(cells), update(), clear(), active(), status() }.
export function createGhost(scene) {
  const geo = new THREE.BoxGeometry(1.002, 1.002, 1.002);
  const fill = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({
    color: 0x66ccff, transparent: true, opacity: 0.14, depthWrite: false, fog: false }), MAX_CELLS);
  // the outlines: one set of line segments, rebuilt only when a block is built
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({
    color: 0xcfeaff, transparent: true, opacity: 0.7, depthWrite: false, fog: false }));
  for (const m of [fill, lines]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
  fill.count = 0;
  const edges = new THREE.EdgesGeometry(geo).getAttribute('position');

  let cells = [], total = 0, shown = -1;
  const matrix = new THREE.Matrix4();

  // Start showing a house. Cells that are already filled (hills, trees) are left out and not counted.
  function set(list) {
    cells = list.filter(([x, y, z]) => getBlock(x, y, z) === 0).slice(0, MAX_CELLS);
    total = cells.length;
    shown = -1;
    update();
  }

  // Hide the cells that now hold a block. Returns how many are still empty.
  function update() {
    if (!cells.length) return 0;
    const empty = cells.filter(([x, y, z]) => getBlock(x, y, z) === 0);
    if (empty.length !== shown) {
      shown = empty.length;
      empty.forEach(([x, y, z], i) => {
        matrix.makeTranslation(x + 0.5, y + 0.5, z + 0.5);
        fill.setMatrixAt(i, matrix);
      });
      fill.count = empty.length;
      fill.instanceMatrix.needsUpdate = true;
      lines.geometry.dispose();
      lines.geometry = outline(empty);
      fill.visible = lines.visible = empty.length > 0;
    }
    return shown;
  }

  // Edges of every empty cell, as one list of line segments.
  function outline(list) {
    const pos = new Float32Array(list.length * edges.count * 3);
    list.forEach(([x, y, z], i) => {
      for (let k = 0; k < edges.count; k++) {
        pos[(i * edges.count + k) * 3] = x + 0.5 + edges.getX(k);
        pos[(i * edges.count + k) * 3 + 1] = y + 0.5 + edges.getY(k);
        pos[(i * edges.count + k) * 3 + 2] = z + 0.5 + edges.getZ(k);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }

  function clear() {
    cells = []; total = 0; shown = -1;
    fill.visible = lines.visible = false;
    fill.count = 0;
  }

  return {
    set, update, clear,
    active: () => total > 0,
    status: () => ({ filled: total - (shown < 0 ? total : shown), total }),
  };
}
