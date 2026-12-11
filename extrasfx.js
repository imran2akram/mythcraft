// The fun extras you can see: seasons, the birthday party, the winter holiday event, golden Easter eggs, firework
// launchers, photo mode, skins and the pause-screen buttons. The rules are in extras.js; rides are in extrasrides.js.
// main.js gives this file a small `ctx` (see init) and calls update(), use() and the save/load functions.
import * as THREE from 'three';
import { B, BLOCKS } from './blocks.js';
import { I } from './items.js';
import { getBlock, surfaceY, chunkLoaded, setSeasonName, findBlocks, H, SEA } from './world.js';
import { fxBurst, fxSpawn } from './fx.js';
import { directPower } from './redstone.js';
import * as X from './extras.js';
import * as UI from './extrasui.js';
import * as Rides from './extrasrides.js';
import { setMusic, updateMusic, bang } from './extrasaudio.js';

let ctx = null;
let st = freshState();
let skin = null;                          // the saved skin (extras.js cleanSkin) or null
let seasonShown = '';
let fxT = 0, scanT = 0, treeT = 0, eggT = 0, hintEl = null;
let forceEvent = null;                    // /extras winter: true or false while testing, null = look at the date
let seasonOverride = null;                // /extras season <name>: a name, null = follow the days

function freshState() { return { eggs: [], presents: [], party: false, launchers: {} }; }
const key3 = (x, y, z) => `${x},${y},${z}`;
const rnd = () => Math.random();

export function init(c) {
  ctx = c;
  skin = UI.loadSkin();
  hintEl = document.createElement('div');
  hintEl.id = 'xInfo';
  hintEl.style.cssText = 'position:fixed;top:44px;right:12px;z-index:30;font-size:9px;color:#fff;text-shadow:1px 1px 0 #000;text-align:right;pointer-events:none;line-height:1.7;';
  document.body.appendChild(hintEl);
  const css = document.createElement('style');
  css.textContent = 'body.hud-hidden #xInfo { visibility: hidden; }';
  document.head.appendChild(css);
  addPauseButtons();
  Rides.init(c);
}

// Skin and Party buttons on the pause screen (next to Options and Shop).
let partyBtn = null;
function addPauseButtons() {
  const rowEl = document.querySelector('#clickHint .row');
  if (!rowEl) return;
  const mk = (text, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text;
    b.addEventListener('click', e => { e.stopPropagation(); fn(); });
    rowEl.insertBefore(b, rowEl.querySelector('#pauseQuit'));
    return b;
  };
  mk('Skin and Cape', () => UI.openSkinEditor(s => { skin = s; ctx.refreshModel(); }));
  partyBtn = mk('Party Mode: OFF', () => setParty(!st.party));
  paintPartyButton();
}
function paintPartyButton() { if (partyBtn) partyBtn.textContent = `Party Mode: ${st.party ? 'ON' : 'OFF'}`; }

// ---------- saving ----------
export function exportState() {
  return { eggs: st.eggs.slice(), presents: st.presents.slice(-200), party: st.party, launchers: st.launchers };
}
export function importState(s) {
  reset();
  if (!s || typeof s !== 'object') { paintPartyButton(); return; }
  st.eggs = Array.isArray(s.eggs) ? s.eggs.filter(n => Number.isInteger(n) && n >= 0 && n < X.EGG_COUNT) : [];
  st.presents = Array.isArray(s.presents) ? s.presents.filter(k => typeof k === 'string').slice(-200) : [];
  st.party = !!s.party;
  if (s.launchers && typeof s.launchers === 'object') for (const [k, v] of Object.entries(s.launchers)) if (/^-?\d+,\d+,-?\d+$/.test(k)) st.launchers[k] = X.cleanLauncher(v);
  paintPartyButton();
  if (st.party) startParty();
}
// Forget everything (a new world, or back at the title).
export function reset() {
  stopParty();
  for (const m of eggMeshes.values()) ctx.scene.remove(m);
  eggMeshes.clear();
  for (const m of presentMeshes.values()) ctx.scene.remove(m);
  presentMeshes.clear();
  rockets.length = 0;
  Rides.reset();
  clearLights();
  seasonShown = '';
  st = freshState();
  if (photo.on) togglePhoto();
  paintPartyButton();
}

// ---------- settings ----------
export function applySettings(s) { setMusic(s.music, s.musicVolume); }

// ---------- skins ----------
export const lookWithSkin = (charId, base) => (charId === 'player' && skin ? { ...(base || {}), ...X.skinLook(skin) } : base);
export function presenceExtra(extra, charId) {
  if (charId === 'player' && skin) return { ...extra, sk: X.encodeSkin(skin) };
  return extra;
}

// ---------- seasons ----------
export function currentSeason(day) { return seasonOverride || X.seasonOf(day).name; }
const eventOn = () => (forceEvent === null ? X.isWinterEvent() : forceEvent);
let skyOpenT = 0, skyOpen = true;
function updateSeason(dt, info) {
  const name = currentSeason(info.day);
  if (name !== seasonShown) {
    const first = seasonShown === '';
    seasonShown = name;
    setSeasonName(name);
    if (!first) ctx.toast({ spring: '🌸 Spring is here!', summer: '☀️ Summer is here!', autumn: '🍂 Autumn is here!', winter: '❄️ Winter is here!' }[name], 'The grass and leaves change colour with the seasons.');
  }
  if (info.dim !== 'overworld') return;
  skyOpenT -= dt;
  if (skyOpenT <= 0) {                                        // is there open sky above the player? (no snow in caves)
    skyOpenT = 0.5;
    const p = ctx.player.body.pos;
    skyOpen = true;
    for (let y = Math.floor(p.y + 2); y < Math.min(H, Math.floor(p.y) + 14); y++) if (getBlock(Math.floor(p.x), y, Math.floor(p.z)) !== 0 && !BLOCKS[getBlock(Math.floor(p.x), y, Math.floor(p.z))].liquid) { skyOpen = false; break; }
  }
  if (!skyOpen) return;
  fxT -= dt;
  const snowy = name === 'winter' || eventOn();
  const rate = snowy ? 0.025 : name === 'autumn' ? 0.06 : name === 'spring' ? 0.08 : 1e9;
  while (fxT <= 0) {
    fxT += rate;
    const p = ctx.player.body.pos;
    const x = p.x + (rnd() - 0.5) * 22, z = p.z + (rnd() - 0.5) * 22, y = p.y + 5 + rnd() * 4;
    if (snowy) fxSpawn(x, y, z, (rnd() - 0.5) * 0.6, -2.2, (rnd() - 0.5) * 0.6, 0xffffff, 4, 0.3);
    else if (name === 'autumn') fxSpawn(x, y, z, (rnd() - 0.5) * 1.5, -1.2, (rnd() - 0.5) * 1.5, [0xd8742a, 0xc8502a, 0xe0a030][Math.floor(rnd() * 3)], 5, 0.3);
    else fxSpawn(x, y, z, (rnd() - 0.5) * 1.5, -1, (rnd() - 0.5) * 1.5, [0xffb8d8, 0xffe070, 0xffffff][Math.floor(rnd() * 3)], 5, 0.3);   // spring: petals and flowers
  }
}

// ---------- birthday party ----------
let balloons = null, confettiT = 0;
const BALLOON_COLORS = [0xff4040, 0xffa030, 0xffe040, 0x50e050, 0x40c8ff, 0x6a6aff, 0xd060ff, 0xff7ab8];
export function setParty(on) {
  st.party = !!on;
  paintPartyButton();
  if (st.party) { startParty(); ctx.toast('🎉 Party time!', 'Balloons and confetti! Here is a Birthday Cake to share. Turn it off on the pause screen.'); ctx.addItem(B.BIRTHDAY_CAKE); } else stopParty();
}
export const partyOn = () => st.party;
function startParty() {
  if (balloons || !ctx.scene) return;
  balloons = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.4, 10, 8);
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: BALLOON_COLORS[i % 8] }));
    m.scale.y = 1.25;
    m.userData = { a: (i / 16) * Math.PI * 2 + rnd(), r: 3 + rnd() * 5, h: 3 + rnd() * 3, sp: 0.15 + rnd() * 0.2 };
    const string = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.6, 0.02), new THREE.MeshBasicMaterial({ color: 0xeeeeee }));
    string.position.y = -1.1;
    m.add(string);
    balloons.add(m);
  }
  ctx.scene.add(balloons);
}
function stopParty() {
  if (!balloons) return;
  ctx.scene.remove(balloons);
  balloons.traverse(o => { if (o.material) o.material.dispose(); });
  balloons = null;
}
function updateParty(dt) {
  if (!balloons) return;
  const p = ctx.player.body.pos;
  for (const m of balloons.children) {
    const d = m.userData;
    d.a += d.sp * dt;
    m.position.set(p.x + Math.cos(d.a) * d.r, p.y + d.h + Math.sin(clock * 1.3 + d.a * 3) * 0.3, p.z + Math.sin(d.a) * d.r);
  }
  confettiT -= dt;
  while (confettiT <= 0) {
    confettiT += 0.05;
    fxSpawn(p.x + (rnd() - 0.5) * 14, p.y + 7, p.z + (rnd() - 0.5) * 14, (rnd() - 0.5), -1.5, (rnd() - 0.5), BALLOON_COLORS[Math.floor(rnd() * 8)], 4, 0.4);
  }
}

// ---------- winter holiday event: decorated trees and presents ----------
let lights = null;
const LIGHT_COLORS = [0xff4040, 0xffe040, 0x40e060, 0x40a0ff];
function clearLights() { if (lights) { ctx.scene.remove(lights); lights.geometry.dispose(); lights.material.dispose(); lights = null; } }
// Look for tree tops near the player and hang a few coloured lights on them (the same trees every time: chosen by position).
function decorateTrees() {
  const p = ctx.player.body.pos, px = Math.floor(p.x), pz = Math.floor(p.z);
  const spots = [];
  for (let dz = -16; dz <= 16 && spots.length < 90; dz++) for (let dx = -16; dx <= 16 && spots.length < 90; dx++) {
    const x = px + dx, z = pz + dz;
    if (X.extrasHash(x, z, 7, 91) > 0.1) continue;
    for (let y = H - 1; y > 0; y--) {
      const id = getBlock(x, y, z);
      if (id === 0) continue;
      if (id === B.LEAVES) spots.push([x, y + 1, z]);
      break;
    }
  }
  if (!lights) {
    lights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0xffffff }), 100);
    lights.frustumCulled = false;
    ctx.scene.add(lights);
  }
  const m = new THREE.Matrix4(), c = new THREE.Color();
  spots.forEach(([x, y, z], i) => {
    const h = Math.floor(X.extrasHash(x, y, z, 92) * 4);
    for (let k = 0; k < 1; k++) {
      m.makeTranslation(x + 0.5 + (h === 0 ? 0.3 : h === 1 ? -0.3 : 0), y - 0.15, z + 0.5 + (h === 2 ? 0.3 : h === 3 ? -0.3 : 0));
      lights.setMatrixAt(i, m);
      lights.setColorAt(i, c.setHex(LIGHT_COLORS[h]));
    }
  });
  lights.count = spots.length;
  lights.instanceMatrix.needsUpdate = true;
  if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
}

const presentMeshes = new Map();       // "year:cx,cz" -> mesh
function presentMesh(colorA, colorB) {
  const g = new THREE.Group();
  const part = (w, h, d, color) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.y = h / 2;
    g.add(m);
  };
  part(0.6, 0.5, 0.6, colorA);                 // the box, then two ribbons across it
  part(0.1, 0.52, 0.62, colorB);
  part(0.62, 0.52, 0.1, colorB);
  return g;
}
const LOOT_ITEM = { apple: I.APPLE, snowball: I.SNOWBALL, bread: I.BREAD, coal: I.COAL, candy: I.HONEYCOMB, planks: B.PLANKS, cookie: I.CARROT };
function updatePresents(dt, info) {
  const year = X.eventYear();
  const p = ctx.player.body.pos;
  const cx0 = Math.floor(p.x / 16), cz0 = Math.floor(p.z / 16);
  for (let cz = cz0 - 3; cz <= cz0 + 3; cz++) for (let cx = cx0 - 3; cx <= cx0 + 3; cx++) {
    const k = `${year}:${cx},${cz}`;
    if (presentMeshes.has(k) || st.presents.includes(k)) continue;
    const spot = X.presentIn(info.seed, year, cx, cz);
    if (!spot) continue;
    const x = cx * 16 + spot.lx, z = cz * 16 + spot.lz;
    if (!chunkLoaded(x, z)) continue;
    const y = surfaceY(x, z);
    if (getBlock(x, y, z) === B.WATER || y < SEA) { presentMeshes.set(k, null); continue; }          // not under water
    const h = X.extrasHash(cx, cz, 5, 93);
    const m = presentMesh([0xd83a3a, 0x3a9a4a, 0x3a5ac8, 0xe8c030][Math.floor(h * 4)], 0xf4f4f4);
    m.position.set(x + 0.5, y + 1, z + 0.5);
    ctx.scene.add(m);
    presentMeshes.set(k, m);
  }
  for (const [k, m] of presentMeshes) {
    if (!m) continue;
    const dx = m.position.x - p.x, dz = m.position.z - p.z;
    if (Math.abs(dx) > 70 || Math.abs(dz) > 70) { ctx.scene.remove(m); presentMeshes.delete(k); continue; }
    m.rotation.y += dt;
    if (Math.hypot(dx, dz) < 1.8 && Math.abs(p.y - m.position.y) < 2.5) openPresent(k, m, info);
  }
}
function openPresent(k, m, info) {
  const [, c] = k.split(':'), [cx, cz] = c.split(',').map(Number);
  const [what, n] = X.presentLoot(info.seed, cx, cz);
  st.presents.push(k);
  ctx.scene.remove(m);
  presentMeshes.delete(k);
  fxBurst(m.position.x, m.position.y + 0.5, m.position.z, 24, 0xffe040, 4, 1);
  if (what === 'coins') { ctx.coins(n, 'a present!'); ctx.toast('🎁 A present!', `Inside: ${n} coins!`); return; }
  const id = LOOT_ITEM[what] || I.APPLE;
  for (let i = 0; i < n; i++) ctx.addItem(id);
  ctx.toast('🎁 A present!', `Inside: ${n} x ${ctx.itemName(id)}. Happy holidays!`);
}

// ---------- golden Easter eggs ----------
const eggMeshes = new Map();           // egg number -> mesh
function eggMesh() {
  const g = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
  g.scale.y = 1.35;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.04, 6, 14), new THREE.MeshBasicMaterial({ color: 0xff7ab8 }));
  band.rotation.x = Math.PI / 2;
  g.add(band);
  return g;
}
function updateEggs(dt, info) {
  if (info.dim !== 'overworld') { for (const m of eggMeshes.values()) m.visible = false; return; }
  const p = ctx.player.body.pos;
  for (const e of X.eggSpots(info.seed)) {
    if (st.eggs.includes(e.i)) continue;
    const near = Math.abs(e.x - p.x) < 70 && Math.abs(e.z - p.z) < 70;
    let m = eggMeshes.get(e.i);
    if (!near) { if (m) m.visible = false; continue; }
    if (!m) {
      if (!chunkLoaded(e.x, e.z)) continue;
      m = eggMesh();
      m.position.set(e.x + 0.5, surfaceY(e.x, e.z) + 1.6, e.z + 0.5);
      ctx.scene.add(m);
      eggMeshes.set(e.i, m);
    }
    m.visible = true;
    m.rotation.y += dt * 1.5;
    m.position.y += Math.sin(clock * 2 + e.i) * dt * 0.15;
    if (rnd() < dt * 3) fxSpawn(m.position.x + (rnd() - 0.5), m.position.y + (rnd() - 0.3), m.position.z + (rnd() - 0.5), 0, 0.8, 0, 0xffe870, 1.2, 0);
    if (Math.hypot(m.position.x - p.x, m.position.z - p.z) < 1.8 && Math.abs(m.position.y - (p.y + 0.9)) < 2.6) findEgg(e, info);
  }
}
function findEgg(e, info) {
  st.eggs.push(e.i);
  const m = eggMeshes.get(e.i);
  if (m) { fxBurst(m.position.x, m.position.y, m.position.z, 30, 0xffd23f, 5, 1.2); ctx.scene.remove(m); eggMeshes.delete(e.i); }
  const n = st.eggs.length;
  ctx.coins(2, 'a golden egg');
  if (n >= X.EGG_COUNT) {
    ctx.trophy('easter');
    ctx.coins(25, 'all 10 golden eggs');
    ctx.toast('🏆 All 10 Golden Eggs!', 'You found every egg. A trophy is waiting in the Trophies screen!');
    const p = ctx.player.body.pos;
    for (let i = 0; i < 6; i++) fxBurst(p.x + (rnd() - 0.5) * 6, p.y + 3 + rnd() * 4, p.z + (rnd() - 0.5) * 6, 30, BALLOON_COLORS[i], 6, 1.6);
    return;
  }
  const next = X.nearestEgg(info.seed, st.eggs, ctx.player.body.pos.x, ctx.player.body.pos.z);
  ctx.toast(`🥚 Golden Egg ${n} of ${X.EGG_COUNT}!`, next ? `The next one is about ${Math.round(next.dist / 10) * 10} blocks to the ${next.dir}.` : '');
}

// ---------- firework launchers ----------
const rockets = [];             // flying rockets: { x, y, z, top, vy, color, shape }
const pending = [];             // waiting to fire: { t, key }
const wasPowered = new Map();
function launch(x, y, z, cfg) {
  rockets.push({ x: x + 0.5, y: y + 1, z: z + 0.5, top: y + 1 + cfg.h, vy: 14, color: X.FIREWORK_COLORS[cfg.c], shape: cfg.shape });
}
function updateLaunchers(dt) {
  for (const w of pending) w.t -= dt;
  for (let i = pending.length - 1; i >= 0; i--) {
    if (pending[i].t > 0) continue;
    const [x, y, z] = pending[i].key.split(',').map(Number);
    if (getBlock(x, y, z) === B.FIREWORK_LAUNCHER) launch(x, y, z, st.launchers[pending[i].key] || X.cleanLauncher({}));
    pending.splice(i, 1);
  }
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i];
    r.y += r.vy * dt;
    fxSpawn(r.x, r.y - 0.3, r.z, (rnd() - 0.5) * 0.5, -1, (rnd() - 0.5) * 0.5, 0xffc040, 0.5, 2);
    if (r.y >= r.top) {
      const cfg = X.burstDirs(r.shape);
      for (const [dx, dy, dz] of cfg) fxSpawn(r.x, r.y, r.z, dx * 6, dy * 6 + (r.shape === 1 ? 0 : 0), dz * 6, r.color, 1.8, 3);
      for (let k = 0; k < 10; k++) fxSpawn(r.x, r.y, r.z, (rnd() - 0.5) * 3, (rnd() - 0.5) * 3, (rnd() - 0.5) * 3, 0xffffff, 1.2, 4);
      const pp = ctx.player.body.pos;
      bang(1 - Math.min(1, Math.hypot(r.x - pp.x, r.y - pp.y, r.z - pp.z) / 70));
      rockets.splice(i, 1);
    }
  }
}
// Look at the redstone around each launcher a few times a second: power coming on fires it.
let pollT = 0;
function pollLaunchers(dt) {
  pollT -= dt;
  if (pollT > 0) return;
  pollT = 0.1;
  for (const k of Object.keys(st.launchers)) {
    const [x, y, z] = k.split(',').map(Number);
    if (!chunkLoaded(x, z)) continue;
    if (getBlock(x, y, z) !== B.FIREWORK_LAUNCHER) { delete st.launchers[k]; wasPowered.delete(k); continue; }
    const on = directPower(x, y, z);
    if (on && !wasPowered.get(k)) pending.push({ t: st.launchers[k].delay * 0.5, key: k });
    wasPowered.set(k, on);
  }
}

// ---------- photo mode ----------
const photo = { on: false, pos: null, hudWas: false, shotName: 0 };
export const photoActive = () => photo.on;
export function togglePhoto() {
  if (!photo.on) {
    photo.on = true;
    photo.pos = ctx.camera.position.clone();
    photo.hudWas = document.body.classList.contains('hud-hidden');
    document.body.classList.add('hud-hidden');
    ctx.toast('📸 Photo mode', 'WASD and Space/Shift fly the camera, Ctrl is faster, P saves a picture, F2 goes back. The game is paused.');
  } else {
    photo.on = false;
    if (!photo.hudWas) document.body.classList.remove('hud-hidden');
    const t = document.getElementById('toast'); if (t) t.style.display = 'none';
  }
}
// While photo mode is on, main.js calls this instead of the normal update.
export function photoUpdate(dt) {
  const k = ctx.keys, p = ctx.player, cam = ctx.camera;
  const sp = (k.ControlLeft || k.ControlRight ? 24 : 9) * dt;
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
  const cp = Math.cos(p.pitch), sp2 = Math.sin(p.pitch);
  const pos = photo.pos;
  if (k.KeyW || k.ArrowUp) { pos.x += fx * cp * sp; pos.z += fz * cp * sp; pos.y += sp2 * sp; }
  if (k.KeyS || k.ArrowDown) { pos.x -= fx * cp * sp; pos.z -= fz * cp * sp; pos.y -= sp2 * sp; }
  if (k.KeyA || k.ArrowLeft) { pos.x -= rx * sp; pos.z -= rz * sp; }
  if (k.KeyD || k.ArrowRight) { pos.x += rx * sp; pos.z += rz * sp; }
  if (k.Space) pos.y += sp;
  if (k.ShiftLeft || k.ShiftRight) pos.y -= sp;
  pos.y = Math.max(1, Math.min(H + 60, pos.y));
  cam.position.copy(pos);
  cam.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
  ctx.playerModel().group.visible = false;
  updateParty(dt);
  fxT = 0;
}
export function savePhoto() {
  const url = ctx.snapshot();
  if (!url) return;
  const a = document.createElement('a');
  a.href = url;
  a.download = `mythcraft-photo-${++photo.shotName}.png`;
  document.body.appendChild(a); a.click(); a.remove();
  const flash = document.createElement('div');
  flash.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:70;opacity:.8;transition:opacity .4s;pointer-events:none;';
  document.body.appendChild(flash);
  requestAnimationFrame(() => { flash.style.opacity = '0'; setTimeout(() => flash.remove(), 500); });
}
// Key presses for these extras. Returns true when the key was used.
export function keyDown(e) {
  if (e.code === 'F2') { e.preventDefault(); togglePhoto(); return true; }
  if (photo.on && e.code === 'KeyP') { savePhoto(); return true; }
  return false;
}

// ---------- blocks and items ----------
// Right click on a block with nothing special in hand. Returns true if the click was used.
export function useBlock(hit, id) {
  if (id === B.ARCADE) {
    ctx.pause(true);
    UI.openArcade((coins, mid) => { if (mid) ctx.coins(coins, 'the arcade'); else ctx.pause(false); });
    return true;
  }
  if (id === B.FIREWORK_LAUNCHER) {
    const k = key3(hit.x, hit.y, hit.z);
    const data = st.launchers[k] || (st.launchers[k] = X.cleanLauncher({}));
    ctx.pause(true);
    UI.openLauncher(data, d => { st.launchers[k] = X.cleanLauncher(d); }, () => launch(hit.x, hit.y, hit.z, st.launchers[k]), () => ctx.pause(false));
    return true;
  }
  return false;
}
// Right click with an item in hand (vehicles, kits). `look` is the look direction.
export function useItem(held, hit, look) { return Rides.use(held, hit, look); }
export function blockChanged(x, y, z, old, id) {
  const k = key3(x, y, z);
  if (id === B.FIREWORK_LAUNCHER && !st.launchers[k]) st.launchers[k] = X.cleanLauncher({});
  if (old === B.FIREWORK_LAUNCHER && id !== B.FIREWORK_LAUNCHER) { delete st.launchers[k]; wasPowered.delete(k); }
  Rides.blockChanged(old, id);
}

// ---------- the big update ----------
let clock = 0;
// info = { dim, night, day, seed }
export function update(dt, info) {
  clock += dt;
  updateSeason(dt, info);
  updateParty(dt);
  updateEggs(dt, info);
  updateLaunchers(dt);
  pollLaunchers(dt);
  updateMusic(info.dim, info.night);
  if (eventOn() && info.dim === 'overworld') {
    treeT -= dt;
    if (treeT <= 0) { treeT = 4; decorateTrees(); }
    updatePresents(dt, info);
  } else if (lights) clearLights();
  scanT -= dt;
  if (scanT <= 0) {                                           // launchers placed by friends or before this was loaded
    scanT = 3;
    for (const [x, y, z] of findBlocks([B.FIREWORK_LAUNCHER])) { const k = key3(x, y, z); if (!st.launchers[k]) st.launchers[k] = X.cleanLauncher({}); }
  }
  eggT -= dt;
  if (eggT <= 0) {
    eggT = 0.5;
    const n = st.eggs.length;
    const season = X.SEASON_NAMES[currentSeason(info.day)];
    hintEl.textContent = `${n > 0 && n < X.EGG_COUNT ? `🥚 ${n}/${X.EGG_COUNT}\n` : n >= X.EGG_COUNT ? '🏆 All eggs\n' : ''}${info.dim === 'overworld' ? season : ''}${eventOn() && info.dim === 'overworld' ? ' · 🎄' : ''}`;
    hintEl.style.whiteSpace = 'pre';
  }
}

// ---------- commands (cheats): /extras party|winter|season <name>|eggs|photo ----------
export function command(sub, arg, info) {
  switch ((sub || '').toLowerCase()) {
    case 'party': setParty(!st.party); return [`Party mode ${st.party ? 'on' : 'off'}`];
    case 'winter': forceEvent = forceEvent === null ? !X.isWinterEvent() : !forceEvent; return [`The winter holiday event is ${eventOn() ? 'on' : 'off'}`];
    case 'season': {
      const a = (arg || '').toLowerCase();
      if (a === 'auto') { seasonOverride = null; return ['The season follows the days again'];}
      if (!X.SEASONS.includes(a)) return ['Usage: /extras season spring|summer|autumn|winter|auto'];
      seasonOverride = a; return [`It is ${a}`];
    }
    case 'eggs': {
      const next = X.nearestEgg(info.seed, st.eggs, ctx.player.body.pos.x, ctx.player.body.pos.z);
      return [`Golden eggs found: ${st.eggs.length} of ${X.EGG_COUNT}.`, next ? `The nearest one is at ${next.x}, ${next.z} (${next.dir}).` : 'You found them all!'];
    }
    case 'photo': togglePhoto(); return [`Photo mode ${photo.on ? 'on' : 'off'}`];
    default: return ['Usage: /extras party|winter|season <name>|eggs|photo'];
  }
}
export { Rides };
