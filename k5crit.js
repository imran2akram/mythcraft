import * as Animals from './animals.js';
import { k5Loot, K5_CHEST_TITLE } from './k5places.js';

// K5 places in the game: real animals in the zoo and aquarium pens, and the loot chests. The pens' animals are not saved or kept:
// they are put back each time you come near (the pen box makes them stay inside, see penStep in k5places.js).
let timer = 0;
export function k5Tick(dt, scene, dim, ppos, pensNear) {
  timer -= dt;
  if (timer > 0 || dim !== 'overworld') return;
  timer = 1.5;
  const have = new Set();
  for (const a of Animals.allAnimals()) if (a.rec.pen) have.add(a.rec.pen.id);
  for (const s of pensNear(ppos.x, ppos.z, 60)) {
    for (const c of s.critters) {
      const id = `${s.id}#${c.i}`;
      if (have.has(id)) continue;
      const a = Animals.spawnAnimal(scene, c.kind, { x: c.x, y: c.y, z: c.z });
      a.rec.pen = { ...c.box, water: c.water, id };
    }
  }
}
export { k5Loot, K5_CHEST_TITLE };
