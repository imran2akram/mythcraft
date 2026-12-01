// The Coin Store update in the running game: furniture you can use, the content packs (Mega Tools 3 x 3 mining, gems,
// Backpacks, Mini-map, Teleport Stones, Cooking Plus, Better Animals, Magic Pack wands, Biome Pack seeds, Tech Pack power)
// and the silly rule mods (chicken rain, rainbow trails, big heads, floaty items, screen filters, upside-down camera).
// main.js calls init(), refresh() when the mods change, update() each frame and the use...() hooks on right-click.
// The rules without Three.js are in modpacks.js.
import * as THREE from 'three';
import { B, BLOCKS, blockColor } from './blocks.js';
import { I } from './items.js';
import { setModGate, modOn } from './modgate.js';
import { PACK } from './modlist.js';
import * as MPK from './modpacks.js';
import { updateTvs, CHANNELS, seatHeight } from './furniture.js';
import { TV_CHANNELS, STORE_I } from './storeblocks.js';
import { droppedItems } from './machines.js';
import { mobList } from './mobs.js';
import { fxSpawn } from './fx.js';
import { setWeather, getWeather } from './weather.js';
import { getBlock, getData, dataEntries, surfaceY, chunkLoaded, SEA } from './world.js';

let c = null;                 // game hooks from main.js
let mods = null;              // the combined modifiers
let canvas = null;            // the game canvas (for the screen filters)
let sit = null;               // { x, y, z } while you sit on a chair
let timers = { map: 0, scan: 0, weather: 0, trail: 0, rain: 0, leap: 0, batt: 0 };
const cooldown = {};          // item id -> seconds until the wand works again
const batteries = new Map();  // "x,y,z" -> seconds of charge (not saved: batteries start empty when you load a world)
const powerCache = new Map(); // electric furnace "x,y,z" -> { t, src }
let clock = 0;

// `hooks`: { scene, canvas, toast, addItem, consume, heldStack, openContainer, changeBlock, rebuild, setDecor, tp, player,
//            camera, mobRay, hitMob, eye, look, isDay, dimension }
export function init(hooks) { c = hooks; canvas = hooks.canvas; }

// ---------- switching mods on and off ----------
export function refresh(combined, usable) {
  mods = combined;
  setModGate(id => usable.has(id));
  if (canvas) {
    const f = [];
    if (mods.filterGrey) f.push('grayscale(1)');
    if (mods.filterSepia) f.push('sepia(0.9)');
    if (mods.filterNeon) f.push('saturate(2.2) contrast(1.15)');
    if (mods.filterInvert) f.push('invert(1)');
    if (mods.filterBlur) f.push('blur(1.5px)');
    canvas.style.filter = f.join(' ');
    canvas.style.transform = mods.mirror ? 'scaleX(-1)' : '';
  }
  if (miniCanvas) miniCanvas.style.display = modOn(PACK.MINI_MAP) ? 'block' : 'none';
  if (!mods.bigHeads) resetHeads();
}

// Camera extras: upside down and dizzy. Called after the camera is placed each frame.
export function cameraFx(camera, t) {
  if (!mods) return;
  if (mods.upsideDown) camera.rotateZ(Math.PI);
  if (mods.dizzy) camera.rotateZ(Math.sin(t * 1.3) * 0.12);
}

// ---------- every frame ----------
export function update(dt, s) {         // s: { x, y, z, yaw, dim }
  if (!c || !mods) return;
  clock += dt;
  updateTvs(dt);
  for (const k of Object.keys(cooldown)) cooldown[k] = Math.max(0, cooldown[k] - dt);
  if (timers.leap > 0) { timers.leap -= dt; c.player.fallPeak = c.player.body.pos.y; }      // a soft landing after a Leap Wand
  if (modOn(PACK.MINI_MAP)) miniTick(dt, s);
  timers.scan -= dt;
  if (timers.scan <= 0) {
    timers.scan = 1;
    if (modOn(PACK.BETTER_ANIMALS)) decorateAnimals();
    if (mods.bigHeads) bigHeads();
    tickBatteries(1);
  }
  timers.weather -= dt;
  if (timers.weather <= 0) {
    timers.weather = 3;
    const want = mods.weatherStorm ? 'thunder' : mods.weatherRain ? 'rain' : mods.weatherSnow ? 'snow' : null;
    if (want && getWeather().kind !== want) setWeather(want);
  }
  if (mods.chickenRain) chickenRain(dt, s);
  else if (chickens.length) clearChickens();
  if (mods.rainbowTrail) rainbowTrail(dt, s);
  if (mods.floatyItems) for (const it of droppedItems()) it.body.vel.y = 28 * dt + (it.body.pos.y < (it.floatY ??= it.body.pos.y + 1.4) ? 1.2 : 0);   // cancels gravity, then drifts up
}

// ---------- sitting ----------
// Called each frame with the walking keys. Returns true while you are sitting (the player stays put).
export function sitStep(body, input) {
  if (!sit) return false;
  if (getBlock(sit.x, sit.y, sit.z) === 0 || input.wx || input.wz || input.jump || input.sneak) { sit = null; return false; }
  body.pos.set(sit.x + 0.5, sit.y + 0.02, sit.z + 0.5);
  body.vel.set(0, 0, 0);
  return true;
}
export const isSitting = () => !!sit;

// ---------- right-click on a block: chairs, TVs, teleport stones ----------
// Returns true when the click was used.
export function useBlock(hit, id) {
  if (!c) return false;
  const { x, y, z } = hit;
  if (seatHeight(id) > 0) {
    sit = { x, y, z };
    c.toast('🪑 You sit down', 'Move, jump or press Shift to get up.');
    return true;
  }
  if (id === B.TV) {
    const d = { ...(getData(x, y, z) || { f: 2, r: 0, c: 0 }) };
    d.c = ((d.c | 0) + 1) % CHANNELS;
    c.setDecor(x, y, z, d);
    c.toast('📺 TV', `Channel ${d.c + 1}: ${TV_CHANNELS[d.c]}`);
    return true;
  }
  if (id === B.TELEPORT_STONE) {
    if (!modOn(PACK.TELEPORT_STONES)) { c.toast('🔮 Teleport Stone', 'It does nothing. The Teleport Stones mod is off.'); return true; }
    useTeleportStone(x, y, z);
    return true;
  }
  return false;
}

function useTeleportStone(x, y, z) {
  const here = `${x},${y},${z}`;
  const stones = dataEntries().filter(e => getBlock(e[0], e[1], e[2]) === B.TELEPORT_STONE).map(e => `${e[0]},${e[1]},${e[2]}`).sort();
  const next = MPK.nextStone(stones.indexOf(here), stones.length);
  if (next < 0) { c.toast('🔮 Teleport Stone', 'Place a second stone somewhere, then come back and right-click.'); return; }
  if (cooldown.tele > 0) return;
  cooldown.tele = 2;
  const [tx, ty, tz] = stones[next].split(',').map(Number);
  c.tp(tx + 0.5, ty + 1, tz + 0.5);
  c.toast('🔮 Whoosh!', `Stone ${next + 1} of ${stones.length}`);
}

// ---------- right-click with an item in hand ----------
// Returns true when the item did something.
export function useHeld(held, hit) {
  if (!c || !held) return false;
  const id = held.id;
  if (id === STORE_I.BACKPACK && modOn(PACK.BACKPACKS)) { openBackpack(held); return true; }
  if (MPK.BIOME_SEEDS[id] && modOn(PACK.BIOME_PACK)) return plantBiome(id, hit);
  if (modOn(PACK.MAGIC_PACK)) {
    if (id === STORE_I.LIGHTNING_WAND) return wand(held, 3, lightningWand);
    if (id === STORE_I.LEAP_WAND) return wand(held, 2, leapWand);
    if (id === STORE_I.SUN_WAND) return wand(held, 6, sunWand);
  }
  return false;
}

function openBackpack(stack) {
  if (stack.count > 1) { c.toast('🎒 One at a time', 'Put the other backpacks in different slots first.'); return; }
  if (!Array.isArray(stack.box) || stack.box.length !== 27) stack.box = new Array(27).fill(null);
  c.openContainer(stack.box, 'Backpack');
}

function plantBiome(id, hit) {
  if (!hit) { c.toast('🌱 Seeds', 'Aim at the ground and right-click.'); return true; }
  if (c.dimension() !== 'overworld') { c.toast('🌱 Seeds', 'They only grow in the Overworld.'); return true; }
  const b = MPK.BIOME_SEEDS[id];
  const changes = MPK.biomePatch(id, hit.x, hit.z, surfaceY, getBlock);
  if (!changes.length) { c.toast('🌱 Seeds', 'Nothing grows here. Try dry ground in the open.'); return true; }
  for (const [x, y, z, bid] of changes) c.changeBlock(x, y, z, bid);
  c.rebuild();
  c.consume();
  c.toast(`🌱 ${b.name}!`, 'A little patch of a new biome grew.');
  return true;
}

// Wands: 20 spells each, then they crumble (like the other wands). `cast` returns false when it did nothing.
function wand(stack, cd, cast) {
  if (cooldown[stack.id] > 0) { c.toast('⏳ Recharging', `Ready in ${Math.ceil(cooldown[stack.id])} second${Math.ceil(cooldown[stack.id]) === 1 ? '' : 's'}.`); return true; }
  if (cast() === false) return true;
  cooldown[stack.id] = cd;
  if (c.creative()) return true;
  stack.left = (stack.left ?? 20) - 1;
  if (stack.left <= 0) { c.breakHeld(); c.toast('✨ Your wand crumbles', 'It had 20 spells in it.'); }
  return true;
}
function lightningWand() {
  const eye = c.eye(), dir = c.look();
  const m = c.mobRay(eye, dir, 30);
  const at = m ? eye.clone().addScaledVector(dir, m.t) : eye.clone().addScaledVector(dir, 12);
  for (const mob of mobList()) {
    if (mob.hp > 0 && !mob.ally && Math.hypot(mob.pos.x - at.x, mob.pos.y - at.y, mob.pos.z - at.z) < 4) c.hitMob(mob, 14, eye);
  }
  for (let i = 0; i < 40; i++) fxSpawn(at.x, at.y + (i % 12) * 0.6, at.z, (Math.random() - 0.5) * 2, 1, (Math.random() - 0.5) * 2, i % 2 ? 0xffe14a : 0xffffff, 0.6, 2);
  c.toast('⚡ Lightning Wand', m ? 'Zap!' : 'Aim at a monster for a bigger zap.');
}
function leapWand() {
  const b = c.player.body, dir = c.look();
  b.vel.set(dir.x * 14, 15, dir.z * 14);
  timers.leap = 5;
  for (let i = 0; i < 20; i++) fxSpawn(b.pos.x, b.pos.y + 0.2, b.pos.z, (Math.random() - 0.5) * 3, -1, (Math.random() - 0.5) * 3, 0x4bd16a, 0.7, 4);
  c.toast('🦘 Leap!', 'Up and away. You land softly.');
}
function sunWand() {
  setWeather('clear');
  c.toast('☀️ Sun Wand', 'The sky clears up.');
}

// ---------- mining ----------
// More blocks to break with the Mega Hammer or the Excavator (the Mega Tools mod). `hit` = { x, y, z, nx, ny, nz }.
export function extraBreaks(heldId, hit) {
  if (!modOn(PACK.MEGA_TOOLS)) return [];
  return MPK.extraBreaks(heldId, hit, getBlock);
}
// Gems that fall out of stone (the More Ores mod).
export function extraDrops(blockId) {
  return modOn(PACK.MORE_ORES) ? MPK.gemDrops(blockId) : [];
}

// ---------- Tech Pack: power for the Electric Furnace ----------
// survival.js asks this for every Electric Furnace that is smelting. `dt` is drained from a Battery that powers it.
export function furnacePowered(x, y, z, dt) {
  if (!modOn(PACK.TECH_PACK) || getBlock(x, y, z) !== B.ELECTRIC_FURNACE) return false;
  const k = `${x},${y},${z}`;
  let e = powerCache.get(k);
  if (!e || e.t < clock) {
    e = { t: clock + 0.5, src: MPK.powerNear(x, y, z, getBlock, c.isDay(), batteries) };
    powerCache.set(k, e);
  }
  if (!e.src) return false;
  if (e.src.source === 'battery') {
    const v = batteries.get(e.src.key) || 0;
    if (v <= 0) { powerCache.delete(k); return false; }
    batteries.set(e.src.key, Math.max(0, v - dt * MPK.BATTERY_USE));
  }
  return true;
}
// Batteries next to a Solar Panel charge up in daylight. Batteries are found by looking round the player once a second.
function tickBatteries(dt) {
  if (!modOn(PACK.TECH_PACK)) return;
  const p = c.player.body.pos, r = 10;
  const px = Math.floor(p.x), py = Math.floor(p.y), pz = Math.floor(p.z);
  for (let dx = -r; dx <= r; dx++) for (let dy = -4; dy <= 4; dy++) for (let dz = -r; dz <= r; dz++) {
    if (getBlock(px + dx, py + dy, pz + dz) !== B.BATTERY) continue;
    const k = `${px + dx},${py + dy},${pz + dz}`;
    let sunny = false;
    if (c.isDay()) for (let a = -3; a <= 3 && !sunny; a++) for (let b = -3; b <= 3 && !sunny; b++) for (let e = -3; e <= 3; e++) {
      if (getBlock(px + dx + a, py + dy + e, pz + dz + b) === B.SOLAR_PANEL) { sunny = true; break; }
    }
    MPK.chargeBattery(batteries, k, dt, sunny);
  }
}
export const batteryCharge = (x, y, z) => batteries.get(`${x},${y},${z}`) || 0;

// ---------- Better Animals ----------
function decorateAnimals() {
  for (const m of mobList()) {
    if (!m.def.animal || m.def.sx || m.variant !== undefined) continue;
    m.variant = MPK.pickVariant();
    if (m.variant < 0) continue;
    const [name, tint] = MPK.VARIANTS[m.variant];
    const mats = m.group.userData.mats || [];
    mats.forEach((mat, i) => {
      if (tint === null) mat.color.setHSL((i / Math.max(1, mats.length)) % 1, 0.75, 0.6);
      else if (name === 'Spotted') { if (i % 2) mat.color.offsetHSL(0, 0, -0.3); }
      else mat.color.multiply(new THREE.Color(tint));
    });
    m.variantName = name;
  }
}
export const animalVariantName = m => (m && m.variantName ? `${m.variantName} ${m.def.name}` : null);

// ---------- Big Heads ----------
// The top part of a mob's model (the head, mostly) grows. Undone when the mod is switched off.
function bigHeads() {
  for (const m of mobList()) {
    if (m.bigHead || !m.group) continue;
    const top = topMesh(m.group);
    if (!top) continue;
    top.userData.baseScale = top.scale.clone();
    top.userData.baseY = top.position.y;
    top.scale.multiplyScalar(1.8);
    top.position.y += 0.22;
    m.bigHead = top;
  }
}
function resetHeads() {
  for (const m of mobList()) {
    const t = m.bigHead;
    if (!t) continue;
    t.scale.copy(t.userData.baseScale); t.position.y = t.userData.baseY;
    m.bigHead = null;
  }
}
function topMesh(group) {
  let best = null, by = -Infinity;
  for (const o of group.children) {
    if (!o.isMesh) continue;
    const y = o.position.y + (o.geometry.parameters ? o.geometry.parameters.height / 2 : 0);
    if (y > by) { by = y; best = o; }
  }
  return best;
}

// ---------- Chicken Rain ----------
const chickens = [];       // falling chickens: { mesh, vy, spin }
let chickenGeo = null, chickenMats = null;
function makeChicken() {
  if (!chickenGeo) {
    chickenGeo = [new THREE.BoxGeometry(0.4, 0.4, 0.5), new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.BoxGeometry(0.1, 0.08, 0.14), new THREE.BoxGeometry(0.06, 0.12, 0.2)];
    chickenMats = [0xf5f5f5, 0xf5f5f5, 0xffb020, 0xd83a3a].map(col => new THREE.MeshLambertMaterial({ color: col }));
  }
  const g = new THREE.Group();
  const parts = [[0, 0, 0, 0], [1, 0, 0.3, 0.3], [2, 0, 0.28, 0.5], [3, 0, 0.5, 0.3]];
  for (const [gi, x, y, z] of parts) { const m = new THREE.Mesh(chickenGeo[gi], chickenMats[gi]); m.position.set(x, gi === 0 ? 0 : y, gi === 0 ? 0 : z); g.add(m); }
  g.children[1].position.set(0, 0.3, 0.3); g.children[2].position.set(0, 0.28, 0.45); g.children[3].position.set(0, 0.45, 0.3);
  return g;
}
function chickenRain(dt, s) {
  timers.rain -= dt;
  if (timers.rain <= 0 && chickens.length < 14) {
    timers.rain = 0.3;
    const mesh = makeChicken();
    mesh.position.set(s.x + (Math.random() - 0.5) * 20, s.y + 16 + Math.random() * 4, s.z + (Math.random() - 0.5) * 20);
    c.scene.add(mesh);
    chickens.push({ mesh, vy: 0, spin: (Math.random() - 0.5) * 4 });
  }
  for (let i = chickens.length - 1; i >= 0; i--) {
    const ch = chickens[i], p = ch.mesh.position;
    ch.vy = Math.max(-6, ch.vy - 8 * dt);                    // flapping slows the fall: a gentle drop
    p.y += ch.vy * dt;
    ch.mesh.rotation.y += ch.spin * dt;
    const near = Math.hypot(p.x - s.x, p.z - s.z) < 1.2 && p.y - s.y > -0.5 && p.y - s.y < 2.2;
    const x = Math.floor(p.x), z = Math.floor(p.z);
    const ground = chunkLoaded(x, z) ? surfaceY(x, z) + 1 : -99;
    if (near || p.y < ground) {
      if (near) { c.addItem(I.FEATHER); if (Math.random() < 0.3) c.addItem(I.RAW_CHICKEN); c.toast('🐔 Caught a chicken!', 'It left a Feather.'); }
      for (let k = 0; k < 8; k++) fxSpawn(p.x, p.y, p.z, (Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 3, 0xffffff, 0.8, 6);
      c.scene.remove(ch.mesh);
      chickens.splice(i, 1);
    }
  }
}
function clearChickens() { for (const ch of chickens) c.scene.remove(ch.mesh); chickens.length = 0; }

// ---------- Rainbow Trails ----------
const RAINBOW = [0xff3b3b, 0xff9a2a, 0xffe14a, 0x4bd16a, 0x4aa8ff, 0xa66bff];
function rainbowTrail(dt, s) {
  timers.trail -= dt;
  if (timers.trail > 0) return;
  timers.trail = 0.05;
  fxSpawn(s.x + (Math.random() - 0.5) * 0.3, s.y + 0.15, s.z + (Math.random() - 0.5) * 0.3, 0, 0.2, 0, RAINBOW[Math.floor(clock * 14) % 6], 1.4, 0);
}

// ---------- Mini-map ----------
let miniCanvas = null;
const MAP_PX = 96, MAP_STEP = 2, MAP_HALF = 24;
function ensureMini() {
  if (miniCanvas || typeof document === 'undefined') return;
  miniCanvas = document.createElement('canvas');
  miniCanvas.width = MAP_PX; miniCanvas.height = MAP_PX;
  miniCanvas.style.cssText = 'position:fixed;top:70px;right:10px;width:128px;height:128px;image-rendering:pixelated;border:3px solid #222;background:#000;z-index:20;pointer-events:none;display:none';
  document.body.appendChild(miniCanvas);
  miniCanvas.style.display = modOn(PACK.MINI_MAP) ? 'block' : 'none';
}
function miniTick(dt, s) {
  ensureMini();
  if (!miniCanvas) return;
  miniCanvas.style.display = 'block';
  timers.map -= dt;
  if (timers.map > 0) return;
  timers.map = 0.5;
  const g = miniCanvas.getContext('2d');
  const px = Math.floor(s.x), pz = Math.floor(s.z), cell = MAP_PX / (MAP_HALF * 2 / MAP_STEP);
  for (let i = 0; i < MAP_HALF * 2 / MAP_STEP; i++) for (let j = 0; j < MAP_HALF * 2 / MAP_STEP; j++) {
    const x = px - MAP_HALF + i * MAP_STEP, z = pz - MAP_HALF + j * MAP_STEP;
    if (!chunkLoaded(x, z)) { g.fillStyle = '#111'; g.fillRect(i * cell, j * cell, cell, cell); continue; }
    const y = surfaceY(x, z), id = getBlock(x, y, z);
    const water = getBlock(x, SEA, z) === B.WATER && y < SEA;
    let col = water ? 0x3a72d8 : blockColor(id);
    const shade = water ? 1 : 0.75 + Math.min(0.5, y / 80);
    const r = Math.min(255, ((col >> 16) & 255) * shade), gg = Math.min(255, ((col >> 8) & 255) * shade), b = Math.min(255, (col & 255) * shade);
    g.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`;
    g.fillRect(i * cell, j * cell, cell, cell);
  }
  const mx = MAP_PX / 2, my = MAP_PX / 2;                        // you: a red dot with a line where you look
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx - Math.sin(s.yaw) * 14, my - Math.cos(s.yaw) * 14); g.stroke();
  g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(mx, my, 3.5, 0, Math.PI * 2); g.fill();
}
export function hideMini() { if (miniCanvas) miniCanvas.style.display = 'none'; }

// Leaving a world: forget the little things drawn in it.
export function reset() {
  sit = null;
  clearChickens();
  batteries.clear(); powerCache.clear();
  if (miniCanvas) miniCanvas.style.display = 'none';
}
