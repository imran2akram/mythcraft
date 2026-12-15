// Mouse and aiming rules (pure maths, no Three.js). Used by main.js for Free Mouse mode, camera smoothing,
// the sensitivity keys and aim assist. Vectors here are plain [x, y, z] arrays.

export const SENS_MIN = 10, SENS_MAX = 200, SENS_STEP = 10;
export const DRAG_MS = 150;          // a right button held longer than this turns the camera
export const DRAG_PX = 4;            // ...if the mouse moved at least this far
export const EDGE_ZONE = 0.08;       // the outer 8% of the screen turns the camera slowly
export const ARROW_TURN = 2.0;       // rad/s at 100% sensitivity
export const EDGE_TURN = 0.9;
export const SMOOTH_RATE = 30;       // higher = snappier smoothing
export const ASSIST_DEG = 4;         // aim assist reaches this many degrees off the line of sight

// [ and ] change sensitivity by 10% (dir is -1 or +1). Always lands on a multiple of 10.
export function stepSensitivity(cur, dir) {
  const c = Number(cur) || 60;
  const next = dir < 0 ? Math.ceil(c / SENS_STEP) * SENS_STEP - SENS_STEP : Math.floor(c / SENS_STEP) * SENS_STEP + SENS_STEP;
  return Math.max(SENS_MIN, Math.min(SENS_MAX, next));
}

// A right-button press: 'wait' (still deciding), 'tap' (quick click: place or use),
// 'drag' (held and moved: turn the camera) or 'hold' (held still: keep using, like eating or a shield).
export function rightAction(heldMs, movedPx, released) {
  if (heldMs < DRAG_MS) return released ? 'tap' : 'wait';
  return movedPx >= DRAG_PX ? 'drag' : 'hold';
}

// Pixel position to -1..1 (x right, y up).
export function cursorNdc(clientX, clientY, w, h) {
  return { x: (clientX / w) * 2 - 1, y: 1 - (clientY / h) * 2 };
}

const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

// The camera's forward, right and up for a yaw and pitch (same convention as the game's lookDir).
export function basisFromYawPitch(yaw, pitch) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const fwd = [-Math.sin(yaw) * cp, sp, -Math.cos(yaw) * cp];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const up = [Math.sin(yaw) * sp, cp, Math.cos(yaw) * sp];
  return { fwd, right, up };
}

// The direction a ray takes from the camera through a point on the screen.
export function cursorRayDir(ndcX, ndcY, fovDeg, aspect, basis) {
  const t = Math.tan((fovDeg * Math.PI) / 360);
  const { fwd, right, up } = basis;
  const sx = ndcX * t * aspect, sy = ndcY * t;
  return norm([0, 1, 2].map(i => fwd[i] + right[i] * sx + up[i] * sy));
}

// Camera smoothing: how much of the waiting turn to apply this frame.
export function smoothTake(pending, dt, rate = SMOOTH_RATE) {
  return pending * (1 - Math.exp(-Math.max(0, dt) * rate));
}

// Arrow keys as a turn: yaw +1 turns left, pitch +1 looks up.
export function arrowTurn(k) {
  return { yaw: (k.ArrowLeft ? 1 : 0) - (k.ArrowRight ? 1 : 0), pitch: (k.ArrowUp ? 1 : 0) - (k.ArrowDown ? 1 : 0) };
}

// Cursor near the edge of the screen: 0..1 how deep into the edge zone, with the turn direction.
export function edgeTurn(ndcX, ndcY, zone = EDGE_ZONE) {
  const w = zone * 2;
  const depth = n => Math.min(1, Math.max(0, (Math.abs(n) - (1 - w)) / w)) * Math.sign(n);
  return { yaw: -depth(ndcX), pitch: depth(ndcY) };
}

// Turn speed in rad/s for yaw and pitch, from the arrow keys and the screen edge. sens is the 10..200 setting.
export function freeTurnRates(keys, ndc, sens, edgeOn = true) {
  const a = arrowTurn(keys), e = edgeOn && ndc ? edgeTurn(ndc.x, ndc.y) : { yaw: 0, pitch: 0 };
  const s = sens / 100;
  return { yaw: (a.yaw * ARROW_TURN + e.yaw * EDGE_TURN) * s, pitch: (a.pitch * ARROW_TURN + e.pitch * EDGE_TURN) * s };
}

// Aim assist: ray directions tilted off `dir` by up to maxDeg, nearest tilt first (3 rings of 8).
export function assistDirs(dir, maxDeg = ASSIST_DEG) {
  const d = norm(dir);
  const ref = Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  const u = norm([d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const out = [];
  for (let ring = 1; ring <= 3; ring++) {
    const ang = (maxDeg * ring / 3) * Math.PI / 180, s = Math.sin(ang), c = Math.cos(ang);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      out.push(norm([0, 1, 2].map(j => d[j] * c + (u[j] * ca + v[j] * sa) * s)));
    }
  }
  return out;
}

// Try the straight line first; only if it hits nothing, try tilted ones. `cast(dir)` returns a hit or null.
export function assistedHit(cast, dir, maxDeg = ASSIST_DEG) {
  const hit = cast(dir);
  if (hit || !maxDeg) return hit;
  for (const d of assistDirs(dir, maxDeg)) {
    const h = cast(d);
    if (h) return h;
  }
  return null;
}
