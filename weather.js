// A small weather system: clear, rain, snow or thunder. Only the Weather Wand uses it for now.
// A later World group can call setWeather(kind) too (for natural weather).
import * as THREE from 'three';

export const WEATHER = ['clear', 'rain', 'snow', 'thunder'];
const COUNT = 700, BOX = 18, TOP = 14;        // particles, half-width of the box around the camera, height of the box
let kind = 'clear';
let rain = null, snow = null;                 // THREE objects, made on first use
let flash = 0, nextFlash = 3;                 // lightning flash strength (0-1) and the time until the next one
const drops = [];                             // x, y, z of every particle, relative to the box

export const getWeather = () => kind;
export function setWeather(k) { if (WEATHER.includes(k)) { kind = k; flash = 0; nextFlash = 2 + Math.random() * 4; } }
export function nextWeather() { setWeather(WEATHER[(WEATHER.indexOf(kind) + 1) % WEATHER.length]); return kind; }

// 0 (clear sky) to 1 (dark storm): how much the sky and light are dimmed.
export const weatherDarkness = () => ({ clear: 0, rain: 0.45, snow: 0.3, thunder: 0.7 })[kind];
// A brief white flash from lightning, 0-1.
export const lightningFlash = () => flash;

function makeParticles(scene) {
  for (let i = 0; i < COUNT; i++) drops.push([Math.random() * BOX * 2 - BOX, Math.random() * TOP, Math.random() * BOX * 2 - BOX]);
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(COUNT * 6), 3));
  rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x9fbfff, transparent: true, opacity: 0.6 }));
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(COUNT * 3), 3));
  snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12 }));
  for (const o of [rain, snow]) { o.frustumCulled = false; o.visible = false; scene.add(o); }
}

// Every frame: move the particles around the camera and flash the lightning. `dim` is the current dimension.
export function updateWeather(dt, scene, cam, dim) {
  const on = kind !== 'clear' && dim === 'overworld';
  if (!rain) { if (!on) return; makeParticles(scene); }
  rain.visible = on && kind !== 'snow';
  snow.visible = on && kind === 'snow';
  if (kind === 'thunder' && on) {
    nextFlash -= dt;
    if (nextFlash <= 0) { flash = 1; nextFlash = 4 + Math.random() * 8; }
  }
  flash = Math.max(0, flash - dt * 2.5);
  if (!on) return;
  const fall = kind === 'snow' ? 1.6 : 16;
  const rp = rain.geometry.attributes.position, sp = snow.geometry.attributes.position;
  for (let i = 0; i < COUNT; i++) {
    const d = drops[i];
    d[1] -= fall * dt;
    if (d[1] < -2) { d[1] += TOP + 4; d[0] = Math.random() * BOX * 2 - BOX; d[2] = Math.random() * BOX * 2 - BOX; }
    const x = cam.x + d[0], y = cam.y + d[1], z = cam.z + d[2];
    if (kind === 'snow') sp.setXYZ(i, x + Math.sin(d[1] + i) * 0.2, y, z);
    else { rp.setXYZ(i * 2, x, y, z); rp.setXYZ(i * 2 + 1, x, y + 0.6, z); }
  }
  (kind === 'snow' ? sp : rp).needsUpdate = true;
}
