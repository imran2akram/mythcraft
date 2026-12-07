import * as THREE from 'three';

// Weather: clear, rain, snow and thunderstorms (natural weather from the seed, plus the /weather command and the Weather Wand). What the sky does is worked out from the world's seed and the
// day, so everyone in the same world sees the same weather and nothing has to be sent over the network.
export const KINDS = ['clear', 'rain', 'thunder', 'snow'];
const EPOCH_DAYS = 3;            // the weather is planned in blocks of three in-game days

function hash(a, b, c) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// What the plan says at `day` (days since the world began, with a fraction): 'clear', 'rain' or 'thunder'.
// About half of the three-day blocks have a spell of bad weather, starting and ending part way through.
export function scheduledWeather(seed, day) {
  const epoch = Math.floor(day / EPOCH_DAYS), t = day - epoch * EPOCH_DAYS;
  const r = hash(seed, epoch, 1);
  if (r < 0.5) return 'clear';
  const start = hash(seed, epoch, 2) * 1.2, len = 0.6 + hash(seed, epoch, 3) * 1.2;
  if (t < start || t > start + len) return 'clear';
  return r > 0.85 ? 'thunder' : 'rain';
}

// ---------- what is happening now ----------
let override = null;             // { kind, planned }: a cheat, kept until the plan changes
let planned = 'clear';           // the plan for right now
let kind = 'clear';              // what the weather is now: clear, rain, thunder or snow
let intensity = 0;               // 0 to 1, fades in and out over a few seconds
let precip = null;               // 'rain', 'snow' or null: what is falling where the player stands
let flash = 0;                   // brightness of the last lightning flash, 1 to 0
let strikeT = 6;                 // seconds to the next lightning

export const getWeather = () => ({ kind, intensity, precip, planned });
export const weatherLook = () => ({ dim: intensity, flash, thunder: kind === 'thunder' });

// Make it clear, rain, thunder or snow until the plan changes. Returns false for anything else.
export function setWeather(k) {
  k = String(k).toLowerCase();
  if (!KINDS.includes(k)) return false;
  override = { kind: k, planned };
  kind = k;
  return true;
}

// The Weather Wand: clear, rain, snow, thunder, round and round. Returns the new kind.
export const WEATHER = ['clear', 'rain', 'snow', 'thunder'];
export function nextWeather() { setWeather(WEATHER[(WEATHER.indexOf(kind) + 1) % WEATHER.length]); return kind; }

// 0 (clear sky) to 1 (dark storm): how much the sky and light are dimmed by the kind of weather (the game dims
// the sky smoothly with weatherLook().dim). A brief white flash from lightning, 0-1.
export const weatherDarkness = () => ({ clear: 0, rain: 0.45, snow: 0.3, thunder: 0.7 })[kind];
export const lightningFlash = () => flash;

// ---------- drawing ----------
const RAIN = 350, SNOW = 300, BOX = 28, HEIGHT = 20;
let rain = null, snow = null, bolt = null, boltT = 0;
let rainPos, snowPos;

export function initWeather(scene) {
  rainPos = new Float32Array(RAIN * 6);
  snowPos = new Float32Array(SNOW * 3);
  for (let i = 0; i < RAIN; i++) seed3(rainPos, i * 6, 6);
  for (let i = 0; i < SNOW; i++) seed3(snowPos, i * 3, 3);
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xaec4ff, transparent: true, opacity: 0.55, fog: false }));
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, fog: false }));
  for (const o of [rain, snow]) { o.frustumCulled = false; o.visible = false; scene.add(o); }
  bolt = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf4f4ff, fog: false }));
  bolt.frustumCulled = false;
  bolt.visible = false;
  scene.add(bolt);
}

// Start a drop anywhere in the box (positions are relative until the first frame puts them round the player).
function seed3(arr, o, stride) {
  const x = (Math.random() - 0.5) * BOX, y = Math.random() * HEIGHT, z = (Math.random() - 0.5) * BOX;
  arr[o] = x; arr[o + 1] = y; arr[o + 2] = z;
  if (stride === 6) { arr[o + 3] = x + 0.15; arr[o + 4] = y + 0.7; arr[o + 5] = z; }
}

// Move one drop down; when it falls below the player's range or out of the box sideways, put it back round the player.
function fall(arr, o, stride, speed, wind, dt, p) {
  arr[o + 1] += -speed * dt;
  arr[o] += wind * dt;
  const x = arr[o] - p.x, y = arr[o + 1] - (p.y - 8), z = arr[o + 2] - p.z;
  if (y < 0 || y > HEIGHT || Math.abs(x) > BOX / 2 || Math.abs(z) > BOX / 2) {
    arr[o] = p.x + (Math.random() - 0.5) * BOX;
    arr[o + 1] = p.y - 8 + HEIGHT * (y < 0 ? 0.6 + Math.random() * 0.4 : Math.random());
    arr[o + 2] = p.z + (Math.random() - 0.5) * BOX;
  }
  if (stride === 6) { arr[o + 3] = arr[o] + 0.15; arr[o + 4] = arr[o + 1] + 0.7; arr[o + 5] = arr[o + 2]; }
}

// A jagged line from the sky down to (x, y, z).
function showBolt(x, y, z) {
  const pts = [];
  const top = 80;
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    pts.push(new THREE.Vector3(x + (i === 14 ? 0 : (Math.random() - 0.5) * 4), top + (y - top) * t, z + (i === 14 ? 0 : (Math.random() - 0.5) * 4)));
  }
  bolt.geometry.dispose();
  bolt.geometry = new THREE.BufferGeometry().setFromPoints(pts);
  bolt.visible = true;
  boltT = 0.25;
}

// Every frame. ctx: { seed, day, active, pos, cold, covered, groundY(x, z), onStrike(x, y, z) }.
// Returns the new weather kind when it changed (so the game can say so), otherwise null.
export function updateWeather(dt, ctx) {
  const before = kind;
  planned = scheduledWeather(ctx.seed, ctx.day);
  if (override && override.planned !== planned) override = null;      // the plan moved on
  kind = override ? override.kind : planned;
  const target = ctx.active && kind !== 'clear' ? 1 : 0;
  intensity += Math.max(-dt / 5, Math.min(dt / 8, target - intensity));
  precip = intensity <= 0.02 ? null : kind === 'snow' || ctx.cold ? 'snow' : 'rain';

  const p = ctx.pos;
  rain.visible = precip === 'rain';
  snow.visible = precip === 'snow';
  if (rain.visible) {
    const n = Math.floor(RAIN * intensity * (ctx.covered ? 0.2 : 1));
    for (let i = 0; i < RAIN; i++) fall(rainPos, i * 6, 6, 24, 3, dt, p);
    rain.geometry.setDrawRange(0, n * 2);
    rain.geometry.attributes.position.needsUpdate = true;
  }
  if (snow.visible) {
    const n = Math.floor(SNOW * intensity * (ctx.covered ? 0.2 : 1));
    for (let i = 0; i < SNOW; i++) fall(snowPos, i * 3, 3, 2.2, Math.sin(i + performance.now() / 700) * 0.8, dt, p);
    snow.geometry.setDrawRange(0, n);
    snow.geometry.attributes.position.needsUpdate = true;
  }

  flash = Math.max(0, flash - dt * 3);
  if (boltT > 0) { boltT -= dt; if (boltT <= 0) bolt.visible = false; }
  if (ctx.active && kind === 'thunder' && intensity > 0.6) {
    strikeT -= dt;
    if (strikeT <= 0) {
      strikeT = 5 + Math.random() * 9;
      const a = Math.random() * Math.PI * 2, d = !ctx.covered && Math.random() < 0.12 ? 0 : 25 + Math.random() * 45;      // (now and then a bolt lands right on an uncovered player: Zombie Curse)
      const x = Math.floor(p.x + Math.cos(a) * d), z = Math.floor(p.z + Math.sin(a) * d);
      const y = ctx.groundY(x, z);
      showBolt(x + 0.5, y + 1, z + 0.5);
      flash = 1;
      if (ctx.onStrike) ctx.onStrike(x, y, z);
    }
  }
  return kind !== before && ctx.active ? kind : null;
}

export function hideWeather() {
  if (!rain) return;
  rain.visible = snow.visible = bolt.visible = false;
  intensity = 0;
  flash = 0;
}

// Forget cheats and fades when another world is loaded.
export function resetWeather() {
  override = null;
  kind = 'clear';
  intensity = 0;
  flash = 0;
  strikeT = 6;
  hideWeather();
}
