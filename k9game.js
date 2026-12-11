// K9 Games and fun at play time (rules and layouts are in k9logic.js, ids and textures in k9blocks.js):
// the Sports Kit and its arenas, balls you kick or hit, goals / hoops / holes / pins, the sled, skis, kite, paper planes,
// dance floors that flash to the music, the karaoke stage and the game modes (Football Match ... Talent Show).
// main.js gives us a ctx (see init); everything else is imported. The modes plug into modes.js with create() like minigames.js.
import * as THREE from 'three';
import { B, isSolidId } from './blocks.js';
import { I } from './items.js';
import { getBlock, setBlock } from './world.js';
import { K9_B, K9_I } from './k9blocks.js';
import * as L from './k9logic.js';
import { fxBurst } from './fx.js';
import { beatNow, playNote, bang } from './extrasaudio.js';

let c = null, scene = null;                         // what main.js gives us, and the scene
const state = { sport: 'football', arena: 'football', bests: {} };
const arenas = [];                                  // built arenas: { t, x, y, z, f, info, score, pins, pinMeshes, mode }
const balls = [];                                   // { ...ball, mesh, py }
const planes = [];
let sled = null, kite = null, karaoke = null, hudEl = null, lyricEl = null, hudText = '', lyricText = '';
let prevDown = false, golfHeld = 0, kickCd = 0, danceBeat = -1, boostT = 0, current = null, remoteBuilt = 0, noteQ = [];
const ballGeos = {};

export function init(ctx) {
  c = ctx; scene = ctx.scene;
  if (typeof document === 'undefined') return;
  const mk = (css) => { const e = document.createElement('div'); e.style.cssText = `position:fixed;left:50%;transform:translateX(-50%);z-index:9;pointer-events:none;text-align:center;font:600 16px sans-serif;color:#fff;text-shadow:0 2px 4px #000;display:none;${css}`; document.body.appendChild(e); return e; };
  hudEl = mk('top:92px;background:rgba(0,0,0,0.35);border-radius:10px;padding:4px 12px;white-space:pre;');
  lyricEl = mk('bottom:120px;font-size:26px;color:#ffe680;max-width:80vw;');
}
const bd = () => state.bests;
const isOver = () => c && c.dimension() === 'overworld';
const solidAt = (x, y, z) => isSolidId(getBlock(x, y, z));
const world = { solid: solidAt, water: (x, y, z) => getBlock(x, y, z) === B.WATER, floor: (x, y, z) => getBlock(x, y, z) };
const toast = (a, b) => { if (c) c.toast(a, b); };
const pos = () => c.player.body.pos;

// ---------- arenas ----------
function putBlocks(plan, put) {
  const info = plan.info, w = info.world;
  const top = info.height + 1;
  if (info.found) {                                                  // a foundation under the footprint so nothing floats
    const y0 = plan.blocks.length ? info.floorY - 1 : 0;
    for (let x = w.x0; x <= w.x1; x++) for (let z = w.z0; z <= w.z1; z++) {
      for (let y = y0; y > Math.max(1, y0 - 8); y--) { if (solidAt(x, y, z) && getBlock(x, y, z) !== B.LEAVES) break; put(x, y, z, B.DIRT); }
    }
  }
  if (!info.noClear) for (let x = w.x0; x <= w.x1; x++) for (let z = w.z0; z <= w.z1; z++) for (let y = info.floorY; y < info.floorY + top; y++) { if (getBlock(x, y, z) !== 0) put(x, y, z, 0); }
  for (const [x, y, z, id] of plan.blocks) put(x, y, z, id);
}
const quietPut = (x, y, z, id) => { if (y >= 0 && y < 48 && getBlock(x, y, z) !== id) setBlock(x, y, z, id); };

function makeArena(t, x, y, z, f, mode) {
  const plan = L.arenaPlan(t, { x, y, z }, f);
  const a = { t, x, y, z, f, info: plan.info, plan, mode: !!mode, score: { a: 0, b: 0, hoops: 0, strokes: 0, pins: 0, rally: 0 }, pins: null, pinMeshes: [], resetT: 0 };
  arenas.push(a);
  return a;
}
function removeArena(a) {
  for (const m of a.pinMeshes) scene.remove(m);
  a.pinMeshes = []; a.pins = null;
  const i = arenas.indexOf(a);
  if (i >= 0) arenas.splice(i, 1);
}
function setupPins(a) {
  if (!a.info.pins) return;
  for (const m of a.pinMeshes) scene.remove(m);
  a.pins = L.newPins(a.info.pins, a.info.floorY);
  a.pinMeshes = a.pins.map(() => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.6, 8), new THREE.MeshLambertMaterial({ color: 0xf4f4f4 }));
    scene.add(m); return m;
  });
  a.score.pins = 0;
}
function resetPins(a, keepDown = false) {
  if (!a.pins) return;
  for (let i = 0; i < a.pins.length; i++) {
    const s = a.info.pins[i], p = a.pins[i];
    if (keepDown && p.down) continue;
    p.x = s.x; p.z = s.z; p.down = false; p.vx = 0; p.vz = 0;
  }
}
function buildArenaNow(a) {
  putBlocks(a.plan, quietPut);
  setupPins(a);
  c.rebuild();
}
function placeBall(kind, p) {
  while (balls.length >= L.MAX_BALLS) removeBall(balls[0]);
  const b = L.newBall(kind, p.x, p.y, p.z);
  const S = L.SPORTS[kind];
  const geo = ballGeos[kind] || (ballGeos[kind] = kind === 'football' ? new THREE.IcosahedronGeometry(S.r, 1) : new THREE.SphereGeometry(S.r, 14, 10));
  b.mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: S.color, flatShading: kind === 'football' }));
  if (kind === 'basketball' || kind === 'bowling') {            // a stripe so you can see it roll
    const ring = new THREE.Mesh(new THREE.TorusGeometry(S.r * 1.003, S.r * 0.07, 6, 18), new THREE.MeshBasicMaterial({ color: S.accent }));
    b.mesh.add(ring);
  }
  b.mesh.position.set(b.x, b.y, b.z);
  scene.add(b.mesh);
  b.py = b.y;
  balls.push(b);
  return b;
}
function removeBall(b) {
  scene.remove(b.mesh);
  const i = balls.indexOf(b);
  if (i >= 0) balls.splice(i, 1);
}
const ballsOf = kind => balls.filter(b => b.kind === kind);

// Build the selected arena in front of the player.
function buildKitArena(type, look) {
  const p = pos();
  const f = L.facingOfLook(look.x, look.z);
  const { F } = L.axes(f);
  const x = Math.floor(p.x) + F[0] * 3, z = Math.floor(p.z) + F[1] * 3, y = Math.floor(p.y - 0.05) - 1;
  const mine = arenas.filter(a => !a.mode);
  if (mine.length >= L.MAX_ARENAS) removeArena(mine[0]);
  const a = makeArena(type, x, y, z, f, false);
  buildArenaNow(a);
  for (const bp of a.info.balls.slice(0, 1)) if (a.info.type && L.ARENAS[type].sport) placeBall(L.ARENAS[type].sport, { x: bp.x, y: bp.y, z: bp.z });
  if (c.send) c.send({ k: 'k9b', t: type, x, y, z, f });
  toast(`${L.ARENAS[type].icon} ${L.ARENAS[type].name} built!`, tipFor(type));
  return a;
}
const TIPS = {
  football: 'Walk into the ball to kick it, or left-click it. Score in the nets!',
  basketball: 'Left-click the ball while looking up to throw it through the hoop.',
  tennis: 'Left-click the ball to hit it over the net.',
  golf: 'Hold the Golf Club and hold left-click to power up. Let go to hit! Sink it in the hole.',
  bowling: 'Walk into the ball or click it to roll it at the pins.',
  track: 'Run (or ride a Go-Kart) round the oval. Yellow pads give a boost! Try the Racing Track mode.',
  obstacle: 'Hurdles, stepping stones, ice and stairs. Try the Obstacle Course mode for a timer.',
  trampoline: 'Jump on the trampolines and dive into the foam pit!',
  water: 'Climb the tower and ride the slide into the pool.',
  ski: 'Hold Skis or ride a Sled from the top. Fast downhill!',
  rink: 'Put Ice Skates in your hotbar and glide!',
  dance: 'Play the music (Settings) and the floor flashes to the beat. Press X to dance!',
  karaoke: 'Right-click the Karaoke Stage block to sing the next silly song.',
  talent: 'Right-click the Talent Stage to do a trick. Try the Talent Show mode.',
  fireworks: 'Right-click the launchers to set up a show. Try the Fireworks Contest mode.',
  pond: 'Hold a Fishing Rod and cast into the water. Try the Fishing Tournament mode.',
  dive: 'Dive in and look for treasure at the bottom. Try the Treasure Dive mode.',
};
const tipFor = t => TIPS[t] || '';

// A friend built an arena (multiplayer): build the same one. Checked before use.
export function remote(d) {
  if (!c || !d || !L.ARENAS[d.t] || remoteBuilt >= 30) return;
  const v = [d.x, d.y, d.z, d.f].map(Number);
  if (!v.every(Number.isInteger) || Math.abs(v[0]) > 1e6 || Math.abs(v[2]) > 1e6 || v[1] < 1 || v[1] > 44 || v[3] < 0 || v[3] > 3) return;
  remoteBuilt++;
  const a = makeArena(d.t, v[0], v[1], v[2], v[3], false);
  buildArenaNow(a);
}

// ---------- save ----------
export function exportState() {
  return { arenas: arenas.filter(a => !a.mode).map(a => ({ t: a.t, x: a.x, y: a.y, z: a.z, f: a.f })), bests: L.cleanBests(state.bests), sport: state.sport, arena: state.arena };
}
export function importState(save) {
  reset();
  const s = save && typeof save === 'object' ? save : {};
  state.bests = L.cleanBests(s.bests);
  state.sport = L.SPORTS[s.sport] ? s.sport : 'football';
  state.arena = L.cleanArena(s.arena);
  for (const a of L.cleanArenas(s.arenas)) { const r = makeArena(a.t, a.x, a.y, a.z, a.f, false); setupPins(r); }
}
export function reset() {
  for (const b of [...balls]) removeBall(b);
  for (const a of [...arenas]) removeArena(a);
  for (const p of planes) scene && scene.remove(p.mesh);
  planes.length = 0;
  stopSled(); stopKite();
  karaoke = null; noteQ = []; remoteBuilt = 0; current = null; boostT = 0; golfHeld = 0;
  if (hudEl) hudEl.style.display = 'none';
  if (lyricEl) lyricEl.style.display = 'none';
  hudText = lyricText = '';
}

// ---------- right-click with a K9 item, or on a K9 block ----------
export function use(held, hit, look, sneak) {
  if (!c) return false;
  if (current && current.use && current.use(held, hit, look)) return true;
  if (held === K9_I.SPORTS_KIT) { buildKitArena(state.arena, look); return true; }
  if (held === K9_I.SPORTS_BALL || held === K9_I.GOLF_CLUB) {
    const kind = held === K9_I.GOLF_CLUB ? 'golf' : nearSportKind() || state.sport;
    const a = arenaNear(kind);
    const e = c.eye();
    const p = a && a.info.balls.length && Math.hypot(a.info.balls[0].x - e.x, a.info.balls[0].z - e.z) < 40 ? a.info.balls[0] : { x: e.x + look.x * 2, y: e.y - 0.3, z: e.z + look.z * 2 };
    const b = placeBall(kind, p);
    if (!a || p !== a.info.balls[0]) { b.vx = look.x * 2; b.vz = look.z * 2; b.vy = 1.5; }
    toast(`${L.SPORTS[kind].name} ready`, kind === 'golf' ? 'Hold left-click with the Golf Club to hit it.' : 'Walk into it or left-click it!');
    return true;
  }
  if (held === K9_I.SLED) { if (sled) stopSled(); else startSled(look); return true; }
  if (held === K9_I.KITE) { if (kite) stopKite(); else startKite(); return true; }
  if (held === K9_I.PAPER_PLANE) { throwPlane(look); return true; }
  if (held === K9_I.SKIS) { toast('⛷️ Skis', 'Hold them on snow or ice and go downhill. Fast!'); return true; }
  return false;
}
const nearSportKind = () => { const a = nearestArena(30, x => L.ARENAS[x.t].sport); return a ? L.ARENAS[a.t].sport : null; };
const arenaNear = kind => nearestArena(40, a => L.ARENAS[a.t].sport === kind);
function nearestArena(maxD, ok = () => true) {
  const p = pos();
  let best = null, bd2 = maxD;
  for (const a of arenas) {
    if (!ok(a)) continue;
    const w = a.info.world, d = Math.hypot((w.x0 + w.x1) / 2 - p.x, (w.z0 + w.z1) / 2 - p.z);
    if (d < bd2) { bd2 = d; best = a; }
  }
  return best;
}
export function useBlock(hit, id) {
  if (!c) return false;
  if (id === K9_B.KARAOKE_STAGE) { singNext(); return true; }
  if (id === K9_B.TALENT_STAGE) { if (current && current.trick && current.trick()) return true; trick(); return true; }
  return false;
}
const key = () => (c && c.keyLabel ? c.keyLabel() : '=');       // the cycle key's name (main.js passes the real, rebindable one)
// The cycle key (= in both key sets): the Sports Kit picks the next arena, the Sports Ball the next sport.
export function cycle(held, step = 1) {
  if (!c) return false;
  if (held === K9_I.SPORTS_KIT) { state.arena = L.nextArena(state.arena, step); toast(`${L.ARENAS[state.arena].icon} ${L.ARENAS[state.arena].name}`, 'Right-click to build it. Press ' + key() + ' for the next one.'); return true; }
  if (held === K9_I.SPORTS_BALL) { const i = L.SPORT_IDS.indexOf(state.sport); state.sport = L.SPORT_IDS[(i + 1) % L.SPORT_IDS.length]; toast(`${L.SPORTS[state.sport].name}`, 'Right-click to put one down. Press ' + key() + ' for the next ball.'); return true; }
  if (held === K9_I.PAPER_PLANE || held === K9_I.KITE) { toast('Tip', 'Right-click to launch it!'); return true; }
  if (karaoke) { karaoke = null; if (lyricEl) lyricEl.style.display = 'none'; return true; }
  return false;
}

// ---------- karaoke ----------
let songIx = -1;
function singNext() {
  songIx = L.nextSong(songIx);
  karaoke = { song: L.SONGS[songIx], t: 0, lastLine: -1 };
  toast('🎤 Karaoke!', `"${karaoke.song.name}" (press ${key()} to stop)`);
}
const TRICKS = ['Cartwheel!', 'Moonwalk!', 'Magic sparkles!', 'Funny dance!', 'Big bow!', 'Juggling!', 'Silly spin!'];
let trickN = 0, trickCd = 0;
function trick() {
  if (trickCd > 0) return false;
  trickCd = 1.4;
  const p = pos();
  fxBurst(p.x, p.y + 1.2, p.z, 24, [0xffe040, 0xff60c0, 0x60d0ff, 0x80ff80][trickN % 4], 4, 1.2);
  c.player.body.vel.y = Math.max(c.player.body.vel.y, 6);
  toast('🌟 ' + TRICKS[trickN % TRICKS.length], 'The crowd claps!');
  trickN++;
  return true;
}

// ---------- sled, skis ----------
const hlook = look => { const h = Math.hypot(look.x, look.z) || 1; return { x: look.x / h, z: look.z / h }; };
function groundY(x, y, z) {
  for (let dy = 2; dy >= -7; dy--) if (solidAt(Math.floor(x), Math.floor(y) + dy, Math.floor(z))) return Math.floor(y) + dy + 1;
  return null;
}
const underId = () => { const p = pos(); return getBlock(Math.floor(p.x), Math.floor(p.y - 0.1), Math.floor(p.z)); };
function startSled(look) {
  const h = hlook(look);
  const m = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 1.6), new THREE.MeshLambertMaterial({ color: 0xa06a30 }));
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 1.5), new THREE.MeshLambertMaterial({ color: 0xd83a3a }));
  m.add(body, stripe);
  scene.add(m);
  sled = { hx: h.x, hz: h.z, speed: 2, mesh: m, slow: 0 };
  toast('🛷 Sled!', 'A and D steer, W pushes, S brakes, Shift gets off. Find a snowy hill!');
}
function stopSled() {
  if (sled) { scene.remove(sled.mesh); sled = null; }
}
// Called by main.js while moving: returns true when the sled carries the player (like the karts).
export function rideUpdate(dt, inp) {
  if (!sled || !c) return false;
  if (c.dead() || inp.sneak || c.held() !== K9_I.SLED) { stopSled(); return false; }
  const p = c.player, body = p.body;
  const a = -inp.steer * 1.9 * dt;                                           // D turns right
  const cs = Math.cos(a), sn = Math.sin(a);
  const hx = sled.hx * cs - sled.hz * sn, hz = sled.hx * sn + sled.hz * cs;
  sled.hx = hx; sled.hz = hz;
  const here = groundY(body.pos.x, body.pos.y, body.pos.z);
  if (here === null) { stopSled(); return false; }
  const ahead = groundY(body.pos.x + hx * 1.3, here, body.pos.z + hz * 1.3);
  const snowy = L.isSnowy(getBlock(Math.floor(body.pos.x), here - 1, Math.floor(body.pos.z)));
  sled.speed = L.sledSpeed(sled.speed, here, ahead === null ? here - 1 : ahead, snowy, dt, inp.thr > 0 ? 3.5 : inp.thr < 0 ? -6 : 0);
  const nx = body.pos.x + hx * sled.speed * dt, nz = body.pos.z + hz * sled.speed * dt;
  const g2 = groundY(nx, here, nz);
  if (g2 !== null && g2 - here <= 1 && !solidAt(Math.floor(nx), g2 + 1, Math.floor(nz)) && !solidAt(Math.floor(nx), g2, Math.floor(nz))) {
    body.pos.x = nx; body.pos.z = nz; body.pos.y = g2;
  } else { sled.speed *= 0.3; }
  if (!body.pos.y || g2 === null) body.pos.y = here;
  body.pos.y = Math.max(body.pos.y, here - 0.01);
  body.onGround = true; p.fallPeak = body.pos.y;
  sled.slow = sled.speed < 0.3 ? sled.slow + dt : 0;
  if (sled.slow > 1.2) { toast('🛷 Stopped', 'Right-click the Sled to push off again.'); stopSled(); return false; }
  sled.mesh.position.set(body.pos.x, body.pos.y + 0.08, body.pos.z);
  sled.mesh.rotation.y = Math.atan2(-hx, -hz);
  return true;
}
// Speed multiplier for walking: skis on snow or ice.
export function walkMul() {
  if (!c || c.held() !== K9_I.SKIS || !isOver()) return 1;
  return L.isSnowy(underId()) ? L.SKI_MUL : 1;
}
function skiSlide(dt) {
  if (!c || c.held() !== K9_I.SKIS || !isOver() || !L.isSnowy(underId()) || !c.player.body.onGround) return;
  const p = pos(), y = Math.floor(p.y);
  const h = (dx, dz) => groundY(p.x + dx, y, p.z + dz);
  const [e, w, s, n] = [h(1.2, 0), h(-1.2, 0), h(0, 1.2), h(0, -1.2)];
  if ([e, w, s, n].some(v => v === null)) return;
  const gx = (w - e) / 2.4, gz = (n - s) / 2.4;                       // the way downhill
  const push = L.skiPush(0, -Math.hypot(gx, gz) * 1.2);
  if (push <= 0.05) return;
  const m = Math.hypot(gx, gz);
  tryMove(gx / m * push * dt, gz / m * push * dt);
}
function tryMove(dx, dz) {
  const b = c.player.body.pos;
  const nx = b.x + dx, nz = b.z + dz;
  if (solidAt(Math.floor(nx), Math.floor(b.y + 0.1), Math.floor(nz)) || solidAt(Math.floor(nx), Math.floor(b.y + 1.1), Math.floor(nz))) return false;
  b.x = nx; b.z = nz;
  return true;
}

// ---------- kite and paper planes ----------
function startKite() {
  const m = new THREE.Group();
  const mat = (col) => new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
  const shape = (pts, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return new THREE.Mesh(g, mat(col)); };
  m.add(shape([0, 1, 0, 0.7, 0, 0, 0, 0, 0], 0xffd23f), shape([0, 1, 0, -0.7, 0, 0, 0, 0, 0], 0xe04a4a), shape([0, -1.3, 0, 0.7, 0, 0, 0, 0, 0], 0x3a8ae0), shape([0, -1.3, 0, -0.7, 0, 0, 0, 0, 0], 0x60d060));
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]), new THREE.LineBasicMaterial({ color: 0xffffff }));
  scene.add(m, line);
  const p = pos();
  kite = { mesh: m, line, x: p.x, y: p.y + 6, z: p.z, t: 0 };
  toast('🪁 Kite!', 'It flies in the wind above you. Right-click again to reel it in.');
}
function stopKite() { if (kite) { scene.remove(kite.mesh, kite.line); kite = null; } }
function updateKite(dt) {
  if (!kite) return;
  if (c.held() !== K9_I.KITE || !isOver()) { stopKite(); return; }
  kite.t += dt;
  const p = pos(), tg = L.kiteTarget(p.x, p.y, p.z, kite.t, L.kiteWind(c.day()));
  const k = 1 - Math.exp(-2.5 * dt);
  kite.x += (tg.x - kite.x) * k; kite.y += (tg.y - kite.y) * k; kite.z += (tg.z - kite.z) * k;
  kite.mesh.position.set(kite.x, kite.y, kite.z);
  kite.mesh.rotation.set(0.5 + Math.sin(kite.t * 2) * 0.15, Math.atan2(kite.x - p.x, kite.z - p.z), Math.sin(kite.t * 1.5) * 0.2);
  const arr = kite.line.geometry.attributes.position;
  arr.setXYZ(0, p.x, p.y + 1.3, p.z); arr.setXYZ(1, kite.x, kite.y - 1, kite.z); arr.needsUpdate = true;
  kite.line.geometry.computeBoundingSphere();
}
function throwPlane(look) {
  if (planes.length >= 6) return;
  const e = c.eye(), v = L.planeThrow(look, 1);
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 3), new THREE.MeshLambertMaterial({ color: 0xf4f4f4, flatShading: true }));
  mesh.rotation.order = 'YXZ';
  scene.add(mesh);
  planes.push({ x: e.x + look.x * 0.6, y: e.y - 0.1, z: e.z + look.z * 0.6, ...v, t: 0, x0: e.x, z0: e.z, mesh, landed: 0 });
  c.consume();
}
function updatePlanes(dt) {
  for (let i = planes.length - 1; i >= 0; i--) {
    const s = planes[i];
    if (!s.landed) {
      L.planeStep(s, dt);
      if (solidAt(Math.floor(s.x), Math.floor(s.y), Math.floor(s.z)) || s.t > 12) {
        s.landed = 0.01;
        const d = Math.round(Math.hypot(s.x - s.x0, s.z - s.z0));
        const best = bd().plane || 0;
        toast('✈️ The plane flew ' + d + ' blocks!', d > best ? 'A new best!' : `Your best is ${best}.`);
        if (d > best) state.bests.plane = d;
      }
    } else { s.landed += dt; if (s.landed > 3) { scene.remove(s.mesh); planes.splice(i, 1); continue; } }
    s.mesh.position.set(s.x, s.y, s.z);
    s.mesh.rotation.set(s.landed ? 0 : Math.PI / 2 - s.vy * 0.08, Math.atan2(s.vx, s.vz) + Math.PI, 0);
  }
}

// ---------- balls ----------
function hitNearest(look, power, kind) {
  const p = pos();
  let best = null, bdist = 99;
  for (const b of balls) {
    if (kind && b.kind !== kind) continue;
    if (!L.canHit(b, p, look)) continue;
    const d = Math.hypot(b.x - p.x, b.z - p.z);
    if (d < bdist) { bdist = d; best = b; }
  }
  if (!best) return null;
  L.hitBall(best, look, power);
  afterHit(best);
  return best;
}
function afterHit(b) {
  b.owner = 'me'; b.bounces = 0; b.scored = false; b.sunk = false;
  const a = arenaOfBall(b);
  if (a) { a.score.rally++; if (b.kind === 'golf') a.score.strokes++; }
  if (current && current.onHit) current.onHit(b);
  const p = pos();
  fxBurst(b.x, b.y, b.z, 5, 0xffffff, 2, 0.4);
  void p;
}
function arenaOfBall(b) {
  for (const a of arenas) {
    const w = a.info.world;
    if (b.x >= w.x0 - 2 && b.x <= w.x1 + 3 && b.z >= w.z0 - 2 && b.z <= w.z1 + 3 && b.y > a.info.floorY - 12 && b.y < a.info.floorY + 30 && L.ARENAS[a.t].sport === b.kind) return a;
  }
  return null;
}
function updateBalls(dt) {
  const p = pos();
  const look = c.look();
  const down = c.mouseLeft();
  const held = c.held();
  kickCd = Math.max(0, kickCd - dt);
  // clicks: golf charges while held; everything else hits on the click
  if (held === K9_I.GOLF_CLUB) {
    if (down) golfHeld += dt;
    if (!down && prevDown) { hitNearest(look, L.golfPower(golfHeld), 'golf'); golfHeld = 0; }
  } else { golfHeld = 0; if (down && !prevDown) hitNearest(look, 1); }
  prevDown = down;
  for (const b of balls) {
    if (Math.hypot(b.x - p.x, b.z - p.z) > 90) continue;
    b.py = b.y;
    if (kickCd <= 0 && b.kind !== 'golf' && L.touching(b, p)) {           // walking into a ball kicks it
      const sp = Math.hypot(c.player.body.vel.x, c.player.body.vel.z);
      if (sp > 0.8) { L.kickBall(b, p.x, p.z, sp); kickCd = 0.3; afterHit(b); }
    }
    const steps = Math.max(1, Math.ceil(dt / 0.02));
    for (let k = 0; k < steps; k++) L.stepBall(b, dt / steps, world);
    b.mesh.position.set(b.x, b.y, b.z);
    const r = L.SPORTS[b.kind].r;
    b.mesh.rotation.x += b.vz * dt / r; b.mesh.rotation.z -= b.vx * dt / r;
    if (b.ground && b.bounces >= 2 && b.kind === 'tennis') { const a = arenaOfBall(b); if (a) a.score.rally = 0; }
  }
}
// Goals, hoops, holes and pins for every arena (the same for the kit and for the game modes).
function updateArenas(dt, cb) {
  for (const a of arenas) {
    const sport = L.ARENAS[a.t].sport;
    if (!sport) continue;
    for (const b of ballsOf(sport)) {
      const w = a.info.world;
      if (b.x < w.x0 - 3 || b.x > w.x1 + 4 || b.z < w.z0 - 3 || b.z > w.z1 + 4) continue;
      if (sport === 'football' && !b.scored) for (const g of a.info.goals) if (L.inBox(b, g.box)) { b.scored = true; (a.cb || cb).goal(a, g.id, b); }
      if (sport === 'basketball') for (const h of a.info.hoops) if (L.hoopScore(b.py, b, h)) (a.cb || cb).hoop(a, h, b);
      if (sport === 'golf' && !b.sunk) for (const h of a.info.holes) if (L.golfSunk(b, h)) { b.sunk = true; (a.cb || cb).sunk(a, b); }
    }
    if (a.pins) {
      const ball = ballsOf('bowling').find(b => b.x >= a.info.world.x0 - 1 && b.x <= a.info.world.x1 + 1 && b.z >= a.info.world.z0 - 1 && b.z <= a.info.world.z1 + 1) || null;
      const n = L.bowlStep(a.pins, ball, dt);
      if (n !== a.score.pins) { a.score.pins = n; if (a.cb && a.cb.pins) a.cb.pins(a, n); }
      a.pins.forEach((pin, i) => {
        const m = a.pinMeshes[i];
        m.position.set(pin.x, pin.y + (pin.down ? 0.12 : 0.3), pin.z);
        m.rotation.set(pin.down ? Math.PI / 2 : 0, Math.atan2(pin.vx, pin.vz), 0);
      });
    }
  }
}
const kitCb = {
  goal(a, id, b) {
    if (id === 'A') a.score.b++; else a.score.a++;
    toast('⚽ GOAL!', `${a.score.a} - ${a.score.b}`);
    a.resetT = 1.6; a.resetBall = b;
  },
  hoop(a) { a.score.hoops++; toast('🏀 Swish!', `${a.score.hoops} basket${a.score.hoops === 1 ? '' : 's'}`); },
  sunk(a, b) {
    toast(`⛳ In the hole in ${Math.max(1, a.score.strokes)}!`, 'Great shot! It pops back to the start.');
    a.resetT = 1.6; a.resetBall = b; a.score.strokes = 0;
  },
};
function resetBalls(dt) {
  for (const a of arenas) {
    if (a.resetT > 0) {
      a.resetT -= dt;
      if (a.resetT <= 0 && a.resetBall && balls.includes(a.resetBall)) {
        const s = a.info.balls[0];
        if (s) { const b = a.resetBall; b.x = s.x; b.y = s.y; b.z = s.z; b.vx = b.vy = b.vz = 0; b.scored = false; b.sunk = false; }
        a.resetBall = null;
      }
    }
  }
}

// ---------- dance floors ----------
function danceUpdate() {
  if (!isOver()) return;
  const bt = beatNow();
  if (!bt) return;
  if (bt.beat === danceBeat) return;
  danceBeat = bt.beat;
  const p = pos(), px = Math.floor(p.x), pz = Math.floor(p.z), py = Math.floor(p.y);
  let n = 0;
  for (let x = px - 12; x <= px + 12; x++) for (let z = pz - 12; z <= pz + 12; z++) for (let y = py - 3; y <= py + 1; y++) {
    const id = getBlock(x, y, z);
    if (!L.isDanceId(id)) continue;
    setBlock(x, y, z, L.danceNext(id, bt.beat + x + z));
    n++;
  }
  if (n) c.rebuild();
}

// ---------- the HUD ----------
function showHud(lines) {
  const t = lines.filter(Boolean).join('\n');
  if (t !== hudText) { hudText = t; if (hudEl) { hudEl.textContent = t; hudEl.style.display = t ? 'block' : 'none'; } }
}
function sportsLines() {
  const lines = [];
  const a = nearestArena(26, x => L.ARENAS[x.t].sport && !x.mode);
  if (a) {
    const s = a.score, sp = L.ARENAS[a.t].sport;
    if (sp === 'football') lines.push(`⚽ ${s.a} - ${s.b}`);
    else if (sp === 'basketball') lines.push(`🏀 Baskets: ${s.hoops}`);
    else if (sp === 'tennis') lines.push(`🎾 Rally: ${s.rally}`);
    else if (sp === 'golf') lines.push(`⛳ Shots: ${s.strokes}${golfHeld > 0 ? '  Power ' + '█'.repeat(Math.round(L.golfPower(golfHeld) * 10)) : ''}`);
    else if (sp === 'bowling') lines.push(`🎳 Pins down: ${s.pins}`);
  } else if (golfHeld > 0) lines.push('⛳ Power ' + '█'.repeat(Math.round(L.golfPower(golfHeld) * 10)));
  return lines;
}

// ---------- every frame ----------
export function update(dt) {
  if (!c) return;
  const sc = scene; void sc;
  trickCd = Math.max(0, trickCd - dt);
  if (!isOver()) { if (sled) stopSled(); if (kite) stopKite(); }
  updateBalls(dt);
  updateArenas(dt, kitCb);
  resetBalls(dt);
  updatePlanes(dt);
  updateKite(dt);
  skiSlide(dt);
  danceUpdate();
  // boost pads
  if (isOver() && underId() === K9_B.BOOST_PAD) boostT = 1.4;
  if (boostT > 0) {
    boostT -= dt;
    const h = hlook(c.look());
    tryMove(h.x * L.BOOST_SPEED * Math.min(1, boostT) * dt, h.z * L.BOOST_SPEED * Math.min(1, boostT) * dt);
  }
  // karaoke
  if (karaoke) {
    karaoke.t += dt;
    const i = L.lyricAt(karaoke.song, karaoke.t);
    if (i < 0) { karaoke = null; lyricEl.style.display = 'none'; toast('🎤 Bravo!', 'What a song! Right-click the stage for another.'); }
    else {
      if (i !== karaoke.lastLine) { karaoke.lastLine = i; queueTune(songIx, i); }
      const t = `♪ ${karaoke.song.lines[i]} ♪`;
      if (t !== lyricText) { lyricText = t; lyricEl.textContent = t; lyricEl.style.display = 'block'; }
    }
  } else if (lyricText && lyricEl) { lyricText = ''; lyricEl.style.display = 'none'; }
  for (let i = noteQ.length - 1; i >= 0; i--) { noteQ[i].t -= dt; if (noteQ[i].t <= 0) { playNote(noteQ[i].m, 0.35); noteQ.splice(i, 1); } }
  // the HUD: a game mode's lines, or the nearest arena's score
  if (current) showHud([...current.hud()]);
  else showHud(sportsLines());
  if (current) current.update(dt);
}
// A little tune for a lyric line: 4 notes from a pentatonic scale (made up, not from any song).
function queueTune(song, line) {
  const scale = [0, 2, 4, 7, 9];
  for (let k = 0; k < 4; k++) noteQ.push({ t: k * 0.75, m: 60 + scale[(song * 3 + line * 2 + k * 3) % 5] + (k === 3 ? 12 : 0) });
}

// ---------- fishing events from main.js ----------
export function fished(item) { if (current && current.fished) current.fished(item); }

// ---------- game modes (called by modes.js, same shape as minigames.js create) ----------
const ARENA_OF = { football: 'football', basket: 'basketball', golf: 'golf', bowling: 'bowling', obstacle: 'obstacle', track: 'track', fishing: 'pond', dive: 'dive', fireworks: 'fireworks', talent: 'talent' };
const MS = ms => `${(ms / 1000).toFixed(1)}s`;
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function create(play, env) {
  const kind = play.slice(2);
  const g = { play, state: 'idle', t0: 0, msg: '', msgT: 0, extra: {} };
  const say = t => { g.msg = t; g.msgT = 6; };
  const best = (k, v, lowerBetter = false) => { const k9 = env.st.k9 || (env.st.k9 = {}); if (k9[k] == null || (lowerBetter ? v < k9[k] : v > k9[k])) { k9[k] = v; return true; } return false; };
  const bestOf = k => (env.st.k9 && env.st.k9[k]) || null;
  let arena = null, startPos = null;
  const spawnAt = (info, v = 0) => ({ x: info.spawn.x, y: info.floorY + (info.spawnDy || 0) + v, z: info.spawn.z });
  const goHome = () => env.tp(startPos.x, startPos.y, startPos.z);
  const isMe = peer => peer === env.me();
  const peers = () => [env.me(), ...env.players().map(p => p.peer)];
  const nameOf = peer => (peer === env.me() ? 'You' : (env.players().find(p => p.peer === peer) || {}).name || 'Someone');
  const team = () => (env.mp && peers().sort().indexOf(env.me()) % 2 ? 'blue' : 'red');

  const api = {
    g,
    needsStart: () => !['golf'].includes(kind) && g.state === 'idle',

    start() {
      reset();
      const sp = env.spawn;
      const o = { x: sp.x + 14, y: sp.y - 1, z: sp.z - 10 };
      const t = ARENA_OF[kind];
      arena = makeArena(t, o.x, o.y, o.z, 0, true);
      const w = arena.info.world;
      env.flatten(w.x0 - 2, w.z0 - 2, w.x1 + 2, w.z1 + 2, o.y);
      arena.info.noClear = true;
      putBlocks(arena.plan, env.put);
      setupPins(arena);
      arena.cb = cb;
      current = api;
      startPos = spawnAt(arena.info, 0);
      const sportKind = L.ARENAS[t].sport;
      if (sportKind && arena.info.balls[0]) { const b0 = arena.info.balls[0]; g.extra.ball = placeBall(sportKind, { x: b0.x, y: b0.y, z: b0.z }); }
      if (kind === 'dive') {
        g.extra.spots = L.diveSpots(arena.info, env.hash01, env.seed).map(s => ({ ...s, got: false }));
        for (const s of g.extra.spots) env.put(s.x, s.y, s.z, B.GOLD_BLOCK);
      }
      g.extra.score = { a: 0, b: 0, n: 0 };
      env.tp(startPos.x, startPos.y, startPos.z);
      env.toast(`${MODE_ICON[kind]} ${modeName()}`, g.state === 'idle' && api.needsStart() ? 'Press Q to start.' : 'Have fun!');
    },

    startRound(fromNet = false, t = env.now()) {
      if (!api.needsStart()) return;
      g.t0 = t; g.state = 'play'; g.extra.score = { a: 0, b: 0, n: 0 };
      const e = g.extra;
      if (kind === 'football') {
        e.team = team(); e.scores = {};
        if (!fromNet && env.mp) env.send({ k: 'mg', g: play, t });
        const f0 = arena.info.floorY;
        const here = env.pos();
        void here;
        const v = e.team === 'red' ? 5 : 25;
        const at = arena.info.at(0, v);
        env.tp(at.x, f0, at.z);
        resetBall(e.ball);
        say(env.mp ? `You are on the ${e.team} team! ${e.team === 'red' ? 'Score in the far goal.' : 'Score in the near goal.'}` : 'Kick the ball into the far goal!');
      } else if (kind === 'basket') { say('Throw the ball through the hoops!'); resetBall(e.ball); }
      else if (kind === 'bowling') { e.b = { rack: 1, roll: 1, total: 0, last: 0 }; e.wait = 0; e.rolled = false; resetPins(arena); resetBall(e.ball); say('Roll the ball at the pins!'); }
      else if (kind === 'obstacle' || kind === 'track') {
        e.course = { checkpoints: arena.info.checkpoints, laps: kind === 'track' ? arena.info.laps : 0 };
        e.cs = { i: 0, lap: 0 }; e.cpAt = startPos;
        if (kind === 'track') { e.cs = { i: 0, lap: 0 }; }
        env.tp(startPos.x, startPos.y, startPos.z);
        say(kind === 'track' ? 'Go! Round the oval, through every checkpoint. Yellow pads boost you!' : 'Go! Jump over the hurdles!');
      } else if (kind === 'fishing') {
        e.pts = 0; e.others = {};
        if (env.countItem(I.FISHING_ROD) < 1) c.addItem(I.FISHING_ROD);
        if (!fromNet && env.mp) env.send({ k: 'mg', g: play, t });
        say('Fish! A fish is 1 point, treasure is 3.');
      } else if (kind === 'dive') {
        e.found = 0; env.tp(arena.info.spawn.x, arena.info.floorY, arena.info.spawn.z);
        for (const s of e.spots) { s.got = false; env.put(s.x, s.y, s.z, B.GOLD_BLOCK); }
        say('Dive and grab the 6 gold treasures!');
      } else if (kind === 'fireworks' || kind === 'talent') {
        e.acts = 0; e.votes = {}; e.stageT = 0; e.phase = 'show'; e.cd = 0;
        if (kind === 'fireworks') { for (let k = env.countItem(I.FIREWORK_ROCKET); k < 8; k++) c.addItem(I.FIREWORK_ROCKET); }
        if (!fromNet && env.mp) env.send({ k: 'mg', g: play, t });
        say(kind === 'fireworks' ? 'Show time! Right-click with a Firework Rocket to launch it.' : 'Show time! Right-click the Talent Stage for tricks, dance with X!');
      }
    },

    // ---- messages (kind "mg") ----
    handle(d, peer) {
      if (d.g !== play) return;
      const e = g.extra;
      if (d.sub === 'ball' && kind === 'football' && e.ball && [d.x, d.y, d.z, d.vx, d.vy, d.vz].every(Number.isFinite)) {
        Object.assign(e.ball, { x: d.x, y: d.y, z: d.z, vx: d.vx, vy: d.vy, vz: d.vz, owner: peer, scored: false });
      } else if (d.sub === 'goal' && kind === 'football' && (d.id === 'A' || d.id === 'B')) {
        if (d.id === 'A') e.score.b++; else e.score.a++;
        g.msg = `Goal! Red ${e.score.a} - ${e.score.b} Blue`; g.msgT = 4; resetBall(e.ball);
      } else if (d.sub === 'score' && kind === 'fishing' && Number.isFinite(d.s)) e.others[peer] = Math.max(0, Math.min(999, d.s));
      else if (d.sub === 'vote' && e.votes && typeof d.to === 'string') e.votes[peer] = d.to;
      else if (!d.sub && Number.isFinite(d.t) && api.needsStart()) api.startRound(true, d.t);
    },
    onKill() {}, onStat() {},
    digit(n) {
      const e = g.extra;
      if (!['fireworks', 'talent'].includes(kind) || e.phase !== 'vote' || !env.mp) return false;
      const list = peers().filter(p => !isMe(p));
      const to = list[n - 1];
      if (!to) return false;
      e.votes[env.me()] = to;
      env.send({ k: 'mg', g: play, sub: 'vote', to });
      env.chat(`You voted for ${nameOf(to)}.`);
      return true;
    },
    use(held, hit, look) {
      if (kind === 'fireworks' && g.state === 'play' && g.extra.phase === 'show' && held === I.FIREWORK_ROCKET) { launchRocket(look); return true; }
      return false;
    },
    trick() {
      if (kind !== 'talent' || g.state !== 'play' || g.extra.phase !== 'show') return false;
      if (trick()) g.extra.acts++;
      return true;
    },
    onHit(b) {
      const e = g.extra;
      if (kind === 'football' && env.mp && g.state === 'play') env.send({ k: 'mg', g: play, sub: 'ball', x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz });
      if (kind === 'golf' && b.kind === 'golf') { e.strokes = (e.strokes || 0) + 1; }
      if (kind === 'bowling') e.rolled = true;
    },
    fished(item) {
      if (kind !== 'fishing' || g.state !== 'play') return;
      const pts = L.fishPoints(item === I.RAW_FISH);
      g.extra.pts += pts;
      say(`+${pts} point${pts === 1 ? '' : 's'}!`);
      if (env.mp) env.send({ k: 'mg', g: play, sub: 'score', s: g.extra.pts });
    },

    update(dt) {
      g.msgT = Math.max(0, g.msgT - dt);
      const e = g.extra, p = env.pos(), now = env.now();
      if ((kind === 'football' || kind === 'golf') && e.reset > 0) { e.reset -= dt; if (e.reset <= 0) resetBall(e.ball); }
      if (kind === 'golf' || g.state !== 'play') return;
      const ms = now - g.t0;
      if (kind === 'football') {
        if (ms >= 120000) endFootball();
      } else if (kind === 'basket') {
        if (ms >= 60000) {
          g.state = 'idle'; const n = e.score.n;
          const nb = best('basket', n);
          env.chat(`🏀 Time! ${n} basket${n === 1 ? '' : 's'}${nb ? ' (a new best!)' : ''}.`);
          env.giveCoins(Math.min(20, n * 2), 'basketball');
          if (n >= 5) env.trophy('k9basket');
        }
      } else if (kind === 'bowling') bowlingUpdate(dt);
      else if (kind === 'obstacle' || kind === 'track') courseUpdate(p, ms);
      else if (kind === 'fishing') {
        if (ms >= L.FISH_MS) endFishing();
      } else if (kind === 'dive') {
        for (const s of e.spots) if (!s.got && Math.hypot(p.x - (s.x + 0.5), p.z - (s.z + 0.5)) < 1.4 && Math.abs(p.y + 0.8 - (s.y + 0.5)) < 2.2) {
          s.got = true; e.found++; env.put(s.x, s.y, s.z, 0); env.rebuild(); say(`Treasure ${e.found} of 6!`);
        }
        if (e.found >= 6) { g.state = 'idle'; const nb = best('dive', ms, true); env.chat(`🤿 You found all 6 in ${MS(ms)}${nb ? ' (a new best!)' : ''}`); env.giveCoins(20, 'treasure dive'); env.trophy('k9dive'); goHome(); }
        else if (ms >= L.DIVE_MS) { g.state = 'idle'; env.chat(`🤿 Time is up! You found ${e.found} of 6.`); env.giveCoins(e.found * 2, 'treasure dive'); goHome(); }
      } else if (kind === 'fireworks' || kind === 'talent') showUpdate(dt, p, ms);
    },
    hud() {
      const e = g.extra, out = [];
      const ms = env.now() - g.t0;
      const idle = g.state === 'idle';
      if (kind === 'football') out.push(idle ? '⚽ Football Match: press Q to start' : `⚽ Red ${e.score.a} - ${e.score.b} Blue${env.mp ? ' · you: ' + e.team : ''} · ${mmss(120000 - ms)}`);
      else if (kind === 'basket') out.push(idle ? '🏀 Basketball Shootout: press Q to start' + (bestOf('basket') ? ` · best ${bestOf('basket')}` : '') : `🏀 Baskets ${e.score.n} · ${mmss(60000 - ms)}`);
      else if (kind === 'golf') out.push(`⛳ Mini Golf: ${e.strokes || 0} shots · par ${arena ? arena.info.par : 5}${bestOf('golf') ? ` · best ${bestOf('golf')}` : ''}${golfHeld > 0 ? ' · power ' + '█'.repeat(Math.round(L.golfPower(golfHeld) * 10)) : ''}`);
      else if (kind === 'bowling') out.push(idle ? '🎳 Bowling: press Q to start' : `🎳 Rack ${Math.min(3, e.b.rack)}/3 · roll ${e.b.roll} · score ${e.b.total}`);
      else if (kind === 'obstacle') out.push(idle ? '🧗 Obstacle Course: press Q to start' + (bestOf('obstacle') ? ` · best ${MS(bestOf('obstacle'))}` : '') : `🧗 ${MS(ms)} · checkpoint ${Math.min(e.cs.i + 1, e.course.checkpoints.length)}/${e.course.checkpoints.length}`);
      else if (kind === 'track') out.push(idle ? '🏁 Racing Track: press Q to start' + (bestOf('track') ? ` · best ${MS(bestOf('track'))}` : '') : `🏁 Lap ${e.cs.lap + 1}/3 · ${MS(ms)}`);
      else if (kind === 'fishing') out.push(idle ? '🎣 Fishing Tournament: press Q to start' : `🎣 ${e.pts} points${env.mp ? others() : ''} · ${mmss(L.FISH_MS - ms)}`);
      else if (kind === 'dive') out.push(idle ? '🤿 Treasure Dive: press Q to start' : `🤿 ${e.found}/6 treasures · ${mmss(L.DIVE_MS - ms)}`);
      else if (kind === 'fireworks' || kind === 'talent') {
        const nm = kind === 'fireworks' ? '🎆 Fireworks Contest' : '🌟 Talent Show';
        if (idle) out.push(`${nm}: press Q to start`);
        else if (e.phase === 'show') out.push(`${nm} · ${mmss(L.SHOW_MS - ms)} · ${kind === 'fireworks' ? 'shows' : 'tricks'}: ${e.acts}`);
        else out.push(`${nm}: ${env.mp ? 'vote! ' + peers().filter(p => !isMe(p)).map((p, i) => `${i + 1} ${nameOf(p)}`).join('  ') : 'the judges are voting...'}`);
      }
      if (g.msgT > 0) out.push(g.msg);
      return out;
    },
    questRows() { return []; },
    stop() { if (current === api) current = null; },
  };
  const others = () => { const v = Object.values(g.extra.others || {}); return v.length ? ` · best other ${Math.max(...v)}` : ''; };
  const modeName = () => (require_mode(play));
  const resetBall = b => { const s = arena && arena.info.balls[0]; if (b && s) { b.x = s.x; b.y = s.y; b.z = s.z; b.vx = b.vy = b.vz = 0; b.scored = false; b.sunk = false; } };

  // Callbacks from updateArenas for this mode's arena.
  const cb = {
    goal(a, id, b) {
      const e = g.extra;
      if (g.state !== 'play') { resetBall(b); return; }
      if (env.mp) {
        if (b.owner !== 'me') return;                       // the kicker's computer counts it
        if (id === 'A') e.score.b++; else e.score.a++;
        env.send({ k: 'mg', g: play, sub: 'goal', id });
      } else if (id === 'B') e.score.a++; else { say('Own goal! Kick it the other way.'); resetBall(b); return; }
      say(`GOAL! Red ${e.score.a} - ${e.score.b} Blue`);
      bang(0.3);
      fxBurst(b.x, b.y + 1, b.z, 30, id === 'B' ? 0xff4040 : 0x4060ff, 5, 1.2);
      e.reset = 1.4;
    },
    hoop(a, h, b) {
      if (g.state !== 'play') return;
      g.extra.score.n++; say(`Swish! ${g.extra.score.n} basket${g.extra.score.n === 1 ? '' : 's'}`);
      fxBurst(h.x + 0.5, h.y + 0.5, h.z + 0.5, 14, 0xff9030, 3, 0.8);
      void b;
    },
    sunk(a, b) {
      const e = g.extra, n = Math.max(1, e.strokes || 1);
      const nb = best('golf', n, true);
      env.chat(`⛳ In the hole in ${n} shot${n === 1 ? '' : 's'}${n <= (arena.info.par || 5) ? ' - par or better!' : ''}${nb ? ' (a new best!)' : ''}`);
      if (n <= 5) { env.giveCoins(Math.max(2, 12 - n * 2), 'mini golf'); env.trophy('k9golf'); }
      e.strokes = 0; e.reset = 1.6;
      void a; void b;
    },
    pins() {},
  };
  function endFootball() {
    const e = g.extra;
    g.state = 'idle';
    const { a, b } = e.score;
    if (!env.mp) {
      const nb = best('football', a);
      env.chat(`⚽ Full time! You scored ${a} goal${a === 1 ? '' : 's'}${nb ? ' (a new best!)' : ''}.`);
      env.giveCoins(Math.min(20, a * 4), 'football');
      if (a >= 3) env.trophy('k9football');
    } else {
      env.chat(`⚽ Full time! Red ${a} - ${b} Blue`);
      const win = a === b ? null : a > b ? 'red' : 'blue';
      if (win && win === e.team) { env.giveCoins(20, 'your team won the match'); env.trophy('k9football'); }
      else if (!win) env.giveCoins(8, 'a draw');
    }
    startPos = spawnAt(arena.info, 0); goHome();
  }
  function bowlingUpdate(dt) {
    const e = g.extra, ball = e.ball;
    if (e.reset > 0) { e.reset -= dt; if (e.reset <= 0) { resetBall(ball); e.rolled = false; e.wait = 0; } return; }
    if (e.rolled) {
      e.wait += dt;
      const stopped = L.speedOf(ball) < 0.25 && ball.ground;
      const past = arena.info.at(0, 19.5);
      const beyond = Math.hypot(ball.x - past.x, ball.z - past.z) < 1.2;
      if ((stopped && e.wait > 1.5) || beyond && e.wait > 2.5 || e.wait > 9) {
        const down = L.pinsDown(arena.pins);
        const first = e.b.roll === 1;
        const r = L.bowlNext(e.b, down);
        e.b = r.s;
        say(down >= 10 ? (first ? 'STRIKE!' : 'Spare!') : `${down} pin${down === 1 ? '' : 's'} down`);
        if (r.over) {
          g.state = 'idle';
          const nb = best('bowling', e.b.total);
          env.chat(`🎳 Game over! You knocked down ${e.b.total}${nb ? ' (a new best!)' : ''}.`);
          env.giveCoins(Math.min(20, e.b.total), 'bowling');
          if (e.b.total >= 15) env.trophy('k9bowling');
          return;
        }
        if (r.reset) resetPins(arena); else resetPins(arena, true);
        // pins that stay down vanish for the second roll
        if (!r.reset) arena.pins.forEach((p, i) => { if (p.down) { arena.pinMeshes[i].visible = false; p.x = -99999; p.z = -99999; } });
        else arena.pinMeshes.forEach(m => { m.visible = true; });
        e.reset = 1.2;
      }
    }
  }
  function courseUpdate(p, ms) {
    const e = g.extra;
    const r = L.courseStep(e.course, e.cs, p);
    e.cs = r.s;
    if (r.event === 'checkpoint') { e.cpAt = { x: p.x, y: p.y, z: p.z }; say('Checkpoint!'); }
    else if (r.event === 'lap') { e.cpAt = { x: p.x, y: p.y, z: p.z }; say(L.raceMessage(r.s.lap, e.course.laps)); }
    else if (r.event === 'finish') {
      g.state = 'idle';
      const key = kind;
      const nb = best(key, ms, true);
      env.chat(`${kind === 'track' ? '🏁 Race' : '🧗 Course'} done in ${MS(ms)}${nb ? ' (a new best!)' : ''}`);
      env.giveCoins(L.courseCoins(ms, kind === 'track' ? 22 : 20, kind === 'track' ? 40 : 25), kind === 'track' ? 'racing' : 'the obstacle course');
      env.trophy(play);
      fxBurst(p.x, p.y + 1, p.z, 30, 0xffd040, 5, 1.2);
      return;
    }
    if (kind === 'obstacle' && L.fell(p.y, e.cpAt.y)) { env.tp(e.cpAt.x, e.cpAt.y + 0.5, e.cpAt.z); say('Oops! Back to the checkpoint.'); }
    if (kind === 'track' && p.y < arena.info.floorY - 4) { env.tp(e.cpAt.x, e.cpAt.y + 0.5, e.cpAt.z); }
  }
  function endFishing() {
    const e = g.extra;
    g.state = 'idle';
    const mine = e.pts;
    const top = Math.max(0, ...Object.values(e.others));
    const nb = best('fishing', mine);
    env.chat(`🎣 Time is up! You scored ${mine} point${mine === 1 ? '' : 's'}${env.mp && top ? `, the best other player ${top}` : ''}${nb ? ' (a new best!)' : ''}.`);
    env.giveCoins(Math.min(20, mine * 2), 'fishing');
    if ((env.mp ? mine > top && mine > 0 : mine >= 8) || mine >= 8) env.trophy('k9fishing');
  }
  function launchRocket(look) {
    const e = g.extra;
    if (e.cd > 0) return;
    e.cd = 0.8; e.acts++;
    c.consume();
    const eye = c.eye();
    const x = eye.x + look.x * 14, y = eye.y + 10 + Math.max(0, look.y) * 8, z = eye.z + look.z * 14;
    const cols = [0xff4040, 0xffa030, 0xffe040, 0x50e050, 0x40c8ff, 0xd060ff];
    fxBurst(x, y, z, 40, cols[e.acts % cols.length], 7, 1.6);
    fxBurst(x, y, z, 20, 0xffffff, 4, 1.2);
    bang(0.35);
  }
  function showUpdate(dt, p, ms) {
    const e = g.extra;
    e.cd = Math.max(0, (e.cd || 0) - dt);
    if (e.phase === 'show') {
      const st = arena.info.stage;
      if (st && Math.hypot(p.x - st.x, p.z - st.z) < 12) e.stageT += dt;
      if (ms >= L.SHOW_MS) { e.phase = 'vote'; e.voteAt = env.now(); env.chat(env.mp ? '🗳️ The show is over! Press a number key to vote for another player.' : '🗳️ The show is over! The judges are voting...'); }
    } else if (e.phase === 'vote' && env.now() - e.voteAt >= (env.mp ? L.VOTE_MS : 4000)) endShow();
  }
  function endShow() {
    const e = g.extra;
    g.state = 'idle'; e.phase = 'done';
    const effort = L.effortOf(kind === 'talent' ? e.acts * 5 + e.stageT : e.acts * 8 + e.stageT * 0.5, 60);
    if (!env.mp) {
      const stars = L.judgeStars(effort, env.hash01, env.seed + Math.floor(env.now() / 1000));
      L.JUDGES.forEach((j, i) => env.chat(`${j}: ${'⭐'.repeat(stars[i])}`));
      const total = stars.reduce((a, b) => a + b, 0);
      env.chat(`You scored ${total} out of 15!`);
      env.giveCoins(Math.min(25, total * 2), kind === 'fireworks' ? 'the fireworks show' : 'the talent show');
      if (total >= 10) env.trophy(play);
    } else {
      const ids = peers();
      const rows = L.tally(e.votes, ids);
      env.chat('🏆 Results:');
      rows.forEach((r, i) => env.chat(`${i + 1}. ${nameOf(r.id)}: ${r.n} vote${r.n === 1 ? '' : 's'}`));
      const win = L.winners(rows);
      if (win.includes(env.me())) { env.giveCoins(40, 'you won the contest'); env.trophy(play); }
    }
    startPos = spawnAt(arena.info, 0); goHome();
  }
  return api;
}
const MODE_ICON = { football: '⚽', basket: '🏀', golf: '⛳', bowling: '🎳', obstacle: '🧗', track: '🏁', fishing: '🎣', dive: '🤿', fireworks: '🎆', talent: '🌟' };
const NAMES = { k9football: 'Football Match', k9basket: 'Basketball Shootout', k9golf: 'Mini Golf', k9bowling: 'Bowling', k9obstacle: 'Obstacle Course', k9track: 'Racing Track', k9fishing: 'Fishing Tournament', k9dive: 'Treasure Dive', k9fireworks: 'Fireworks Contest', k9talent: 'Talent Show' };
function require_mode(play) { return NAMES[play] || 'K9 game'; }
export const ballCount = () => balls.length;
export const arenaCount = () => arenas.length;
