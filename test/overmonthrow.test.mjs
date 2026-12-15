// Orb throwing, squad jumping, stuck watch and the "come here" spot (Node only, no Three.js): node test/overmonthrow.test.mjs
const T = await import('../overmonthrow.js');
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const none = () => false, floor0 = (x, y) => y < 0;      // ground is y < 0, feet at y = 0

// a thrown orb flies forward, arcs down and lands on the ground
{
  const p = T.newThrow({ x: 0, y: 1.6, z: 0 }, { x: 0, y: 0, z: 1 });
  let r = { state: 'fly' }, n = 0;
  while (r.state === 'fly' && n++ < 400) r = T.stepThrow(p, 1 / 60, floor0, none);
  check('a thrown orb lands on the ground', r.state === 'land' && r.at.y >= 0 && r.at.y < 1, JSON.stringify(r.at));
  check('it flew forward in z, not sideways', r.at.z > 5 && Math.abs(r.at.x) < 1e-6, `z=${r.at.z}`);
}
{
  const mon = { id: 'wild' }, p = T.newThrow({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 });
  let r = { state: 'fly' }, n = 0;
  while (r.state === 'fly' && n++ < 400) r = T.stepThrow(p, 1 / 60, floor0, (x, y, z) => (Math.abs(z - 6) < 0.5 && y > 0 && y < 2 ? mon : null));
  check('it hits a wild Overmon in its way', r.state === 'hit' && r.what === mon);
}
{
  const p = T.newThrow({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 });
  let r = { state: 'fly' }, n = 0;
  while (r.state === 'fly' && n++ < 400) r = T.stepThrow(p, 1 / 60, (x, y, z) => z >= 4 || y < 0, none);
  check('it stops at a wall and lands before it', r.state === 'land' && r.at.z < 4);
  const q = T.newThrow({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 });
  r = T.stepThrow(q, 1, none, none);
  check('a long step is split so a thin wall is not skipped', (() => { const w = T.newThrow({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }); return T.stepThrow(w, 0.5, (x, y, z) => z === 5, none).state === 'land'; })());
  check('an orb that falls into the void is lost, not stuck', (() => { const w = T.newThrow({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }); let s = { state: 'fly' }, k = 0; while (s.state === 'fly' && k++ < 1000) s = T.stepThrow(w, 1 / 30, none, none); return s.state === 'lost'; })());
}

// jumping: agile species clear 2 blocks
{
  check('wings or speed 100+ means 2 blocks, others 1', T.jumpBlocks({ spd: 60 }) === 1 && T.jumpBlocks({ spd: 100 }) === 2 && T.jumpBlocks({ spd: 70, wings: '#fff' }) === 2);
  const rise = b => (T.jumpSpeed(b) ** 2) / (2 * T.JUMP_GRAVITY);
  check('the jump speed clears the step', rise(1) > 1.1 && rise(2) > 2.1 && rise(1) < 2, `${rise(1).toFixed(2)} ${rise(2).toFixed(2)}`);
  const wall = n => (x, y, z) => y < 0 || (x === 1 && y >= 0 && y < n);          // a wall n high at x = 1
  check('no wall: no jump', T.stepAhead(none, 0.5, 0, 0.5, 1, 0, 2) === 0);
  check('a 1-high step is 1', T.stepAhead(wall(1), 0.5, 0, 0.5, 1, 0, 2) === 1);
  check('a 2-high step is 2 for an agile one, too tall for the rest', T.stepAhead(wall(2), 0.5, 0, 0.5, 1, 0, 2) === 2 && T.stepAhead(wall(2), 0.5, 0, 0.5, 1, 0, 1) === -1);
  check('3 high is too tall', T.stepAhead(wall(3), 0.5, 0, 0.5, 1, 0, 2) === -1);
  check('a low ceiling over the step blocks the jump', T.stepAhead((x, y, z) => wall(1)(x, y, z) || (x === 1 && y === 2), 0.5, 0, 0.5, 1, 0, 2) === -1);
}

// stuck or far: pop to the player
{
  const w = T.newWatch();
  let pop = false;
  for (let t = 0; t < 2.4; t += 0.1) pop = pop || T.watchTick(w, 0.1, 0, true, 6);
  check('stuck for under 2.5 s does not pop', !pop);
  for (let t = 0; t < 0.3; t += 0.1) pop = pop || T.watchTick(w, 0.1, 0, true, 6);
  check('stuck for 2.5 s pops', pop);
  const w2 = T.newWatch(); let p2 = false;
  for (let t = 0; t < 2.9; t += 0.1) p2 = p2 || T.watchTick(w2, 0.1, 1, true, 30);
  check('far away for under 3 s does not pop', !p2);
  p2 = p2 || T.watchTick(w2, 0.2, 1, true, 30);
  check('far away for 3 s pops', p2);
  const w3 = T.newWatch(); let p3 = false;
  for (let t = 0; t < 10; t += 0.1) p3 = p3 || T.watchTick(w3, 0.1, 0, false, 2);
  check('standing still next to you (not trying to walk) never pops', !p3);
  const w4 = T.newWatch(); let p4 = false;
  for (let t = 0; t < 10; t += 0.1) p4 = p4 || T.watchTick(w4, 0.1, 0.1, true, 8);
  check('walking normally never pops', !p4);
}

// "come here": a free spot on the ground next to the player
{
  const g = floor0;
  const s0 = T.safeSpot(g, 10.5, 0, 10.5, 0), s1 = T.safeSpot(g, 10.5, 0, 10.5, 1);
  check('on flat ground it stands next to you at ground level', s0.y === 0 && Math.hypot(s0.x - 10.5, s0.z - 10.5) < 3.5 && s0.x !== 10.5);
  check('two members get different spots', s0.x !== s1.x || s0.z !== s1.z);
  const walled = (x, y, z) => floor0(x, y, z) || (y >= 0 && y < 3 && Math.hypot(x - 10, z - 10) > 1.5 && Math.hypot(x - 10, z - 10) < 4.6);
  const s2 = T.safeSpot(walled, 10.5, 0, 10.5, 0);
  check('it never puts one inside a block', !walled(Math.floor(s2.x), s2.y, Math.floor(s2.z)) && !walled(Math.floor(s2.x), s2.y + 1, Math.floor(s2.z)) && walled(Math.floor(s2.x), s2.y - 1, Math.floor(s2.z)));
  check('with no room at all it falls back to your own spot', (() => { const s = T.safeSpot(() => true, 5, 0, 5, 0); return s.x === 5 && s.z === 5; })());
}
console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
