// Overmon orb throwing, squad jumping and the "squad, come here!" spot (rules only: no Three.js, no world access, so Node tests can load it).
// The game side is overmon.js, which passes the world in as small callbacks.

// ---------- throwing an orb ----------
export const THROW_SPEED = 17, THROW_GRAVITY = 20, THROW_LIFE = 4;
// A thrown orb: starts at `eye`, flies along the unit vector `dir`.
export function newThrow(eye, dir, extra = {}) {
  return { x: eye.x + dir.x * 0.6, y: eye.y + dir.y * 0.6 - 0.15, z: eye.z + dir.z * 0.6, vx: dir.x * THROW_SPEED, vy: dir.y * THROW_SPEED + 1, vz: dir.z * THROW_SPEED, t: 0, ...extra };
}
// Fly one step. `solidAt(x, y, z)` says if the block cell is solid, `hitAt(x, y, z)` returns something (a wild Overmon) when the point is inside it.
// Returns { state: 'fly' | 'hit' | 'land' | 'lost', what, at }. For 'land' the orb stays at the last free point.
export function stepThrow(p, dt, solidAt, hitAt) {
  const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n;
  for (let i = 0; i < n; i++) {
    const ox = p.x, oy = p.y, oz = p.z;
    p.vy -= THROW_GRAVITY * h;
    p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; p.t += h;
    const what = hitAt(p.x, p.y, p.z);
    if (what) return { state: 'hit', what, at: { x: p.x, y: p.y, z: p.z } };
    if (solidAt(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) {
      p.x = ox; p.y = oy; p.z = oz; p.vx = p.vy = p.vz = 0;
      return { state: 'land', at: { x: ox, y: oy, z: oz } };
    }
    if (p.y < -10 || p.t > THROW_LIFE) return { state: 'lost', at: { x: p.x, y: p.y, z: p.z } };
  }
  return { state: 'fly' };
}

// ---------- jumping ----------
export const JUMP_GRAVITY = 26;
// An agile Overmon (wings, or a fast one) clears 2 blocks; the others 1.
export const jumpBlocks = sp => (sp && (sp.wings || sp.spd >= 100) ? 2 : 1);
// Takeoff speed to rise `blocks` blocks (and a little over).
export const jumpSpeed = blocks => Math.sqrt(2 * JUMP_GRAVITY * (blocks + 0.25));
// How high is the wall in front of a walker at (x, y, z) heading (wx, wz)? 0 = none, 1..max = a step it can jump, -1 = too tall (or no head room).
export function stepAhead(solidAt, x, y, z, wx, wz, max) {
  const ax = Math.floor(x + wx * 0.8), az = Math.floor(z + wz * 0.8), fy = Math.floor(y + 0.01);
  let h = 0;
  while (h <= max && solidAt(ax, fy + h, az)) h++;
  if (h === 0) return 0;
  if (h > max) return -1;
  for (let k = 0; k < 2; k++) if (solidAt(ax, fy + h + k, az) || solidAt(Math.floor(x), fy + h + k + 1, Math.floor(z))) return -1;   // room above the step, and above me to rise
  return h;
}

// ---------- stuck or far: pop to the player ----------
export const STUCK_SECONDS = 2.5, FAR_DIST = 24, FAR_SECONDS = 3;
export const newWatch = () => ({ stuck: 0, far: 0 });
// Call every frame for a follower. `moved` is how far it went this frame, `wantsMove` is true while it is trying to walk to you, `d` is the
// flat distance to you. Returns true when it should pop next to you (and resets).
export function watchTick(w, dt, moved, wantsMove, d) {
  w.stuck = wantsMove && moved < 0.4 * dt ? w.stuck + dt : 0;
  w.far = d > FAR_DIST ? w.far + dt : 0;
  if (w.stuck >= STUCK_SECONDS || w.far >= FAR_SECONDS) { w.stuck = 0; w.far = 0; return true; }
  return false;
}

// ---------- "squad, come here!" ----------
// Spots around the player to try for squad member i (nearest first, then wider rings).
export function callOffsets(i) {
  const out = [];
  for (const r of [1.6, 2.4, 3.2]) for (let k = 0; k < 8; k++) { const a = ((k + i * 2.7) / 8) * Math.PI * 2; out.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return out;
}
// The first safe standing spot: feet and head cells free, solid below. `y` is the player's feet; it also tries one block up or down.
export function safeSpot(solidAt, px, py, pz, i, height = 1.2) {
  const hc = Math.max(1, Math.ceil(height));
  for (const [dx, dz] of callOffsets(i)) {
    const x = px + dx, z = pz + dz, cx = Math.floor(x), cz = Math.floor(z);
    for (const dy of [0, 1, -1]) {
      const fy = Math.floor(py + 0.01) + dy;
      let free = !solidAt(cx, fy - 1, cz) ? false : true;
      for (let k = 0; k < hc && free; k++) if (solidAt(cx, fy + k, cz)) free = false;
      if (free) return { x: cx + 0.5, y: fy, z: cz + 0.5 };
    }
  }
  return { x: px, y: py, z: pz };
}
