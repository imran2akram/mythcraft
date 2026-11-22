import * as THREE from 'three';
import { CHARACTERS, POWERS, WORLDS, WORLD_KEYS, POWER_KEYS } from './characters.js';
import { BLOCKS, B, makeAtlas } from './blocks.js';
import {
  W, D, SEA, BIOME_NAMES, generateWorld, initRender, rebuildMesh, findSpawn, getBlock, isSolid,
  setBlock, inBounds, biomeAt, raycast, moveBody, collidesBox, explode,
} from './world.js';
import { spawnTick, updateMobs, raycastMobs, hitMob, clearMobs, blastMobs } from './mobs.js';

// ---------- config ----------
const REACH = 5;
const DAY_LENGTH = 240;              // seconds for a full day and night
const MINE_BASE = 0.6;               // seconds per hardness point
const GRAVITY = 28;
const JUMP = 9;
const WALK = 5.5;
const HALF = 0.3, PLAYER_H = 1.8, EYE = 1.6;
const NIGHT_SKY = new THREE.Color(0x060a1f);
const HOTBAR = [B.GRASS, B.DIRT, B.STONE, B.SAND, B.WOOD, B.LEAVES, B.PLANKS, B.SNOW, B.COBBLE];

// ---------- state ----------
const $ = id => document.getElementById(id);
const keys = {};
let mouseLeft = false, attackQueued = false;
let scene, camera, held, solidMat, waterMat, sun, ambient;
let char = null, worldBuilt = false;
let selectedSlot = 0;
let dayTime = 0.25;                  // 0.25 = noon, 0.75 = midnight
let mineKey = null, mineProgress = 0, attackCd = 0, lookTarget = '';

const player = {
  body: { pos: new THREE.Vector3(), vel: new THREE.Vector3(), half: HALF, height: PLAYER_H,
          onGround: false, bumpX: false, bumpZ: false },
  yaw: 0, pitch: 0,
  flying: false,
  dashT: 0, dashDir: new THREE.Vector3(),
  cd: { dash: 0, superJump: 0, blast: 0, tunnel: 0, blink: 0 },
  health: 20, invuln: 0, sinceHurt: 99, hurtFlash: 0,
  fallPeak: 0, wasOnGround: true, dead: false,
};

// ---------- movement helpers ----------
const forwardFlat = () => new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
const rightFlat = () => new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
function lookDir() {
  const cp = Math.cos(player.pitch);
  return new THREE.Vector3(-Math.sin(player.yaw) * cp, Math.sin(player.pitch), -Math.cos(player.yaw) * cp);
}
const inWater = () => {
  const p = player.body.pos;
  return getBlock(Math.floor(p.x), Math.floor(p.y + 0.9), Math.floor(p.z)) === B.WATER;
};

function respawn() {
  const s = findSpawn();
  player.body.pos.set(s.x + 0.5, s.y, s.z + 0.5);
  player.body.vel.set(0, 0, 0);
  player.flying = false;
  player.fallPeak = s.y;
}

// ---------- damage ----------
function damage(n) {
  if (player.dead || player.invuln > 0 || n <= 0) return;
  player.health = Math.max(0, player.health - n);
  player.invuln = 0.5;
  player.sinceHurt = 0;
  player.hurtFlash = 0.35;
  if (player.health <= 0) die();
}

function die() {
  player.dead = true;
  $('dead').style.display = 'flex';
  document.exitPointerLock();
}

function revive() {
  $('dead').style.display = 'none';
  player.health = 20;
  player.dead = false;
  player.cd = { dash: 0, superJump: 0, blast: 0, tunnel: 0, blink: 0 };
  clearMobs(scene);
  respawn();
}

// ---------- powers ----------
function activatePower() {
  const k = char.power;
  if (POWERS[k].type !== 'active') return;
  const cd = player.cd;
  const body = player.body;
  switch (k) {
    case 'dash':
      if (cd.dash > 0) return;
      player.dashT = 0.2;
      player.dashDir.copy(forwardFlat());
      cd.dash = 1.2;
      break;
    case 'superJump':
      if (!body.onGround || cd.superJump > 0) return;
      body.vel.y = 18;
      cd.superJump = 1;
      break;
    case 'flight':
      player.flying = !player.flying;
      body.vel.set(0, 0, 0);
      break;
    case 'blast': {
      if (cd.blast > 0) return;
      const cx = Math.floor(body.pos.x), cy = Math.floor(body.pos.y + 1), cz = Math.floor(body.pos.z);
      explode(cx, cy, cz, 2.5);
      blastMobs(cx, cy, cz, 4, 10);
      rebuildMesh();
      cd.blast = 3;
      break;
    }
    case 'tunnel': {
      if (cd.tunnel > 0) return;
      const x = Math.floor(body.pos.x), z = Math.floor(body.pos.z), y = Math.floor(body.pos.y);
      for (const dy of [1, 2]) {
        if (getBlock(x, y - dy, z) !== 0 && getBlock(x, y - dy, z) !== B.WATER) setBlock(x, y - dy, z, 0);
      }
      rebuildMesh();
      cd.tunnel = 1;
      break;
    }
    case 'blink': {
      if (cd.blink > 0) return;
      const dir = lookDir();
      let best = null;
      for (let d = 0.5; d <= 8; d += 0.5) {
        const cx = body.pos.x + dir.x * d, cy = body.pos.y + dir.y * d, cz = body.pos.z + dir.z * d;
        if (collidesBox(cx, cy, cz, HALF, PLAYER_H)) break;
        best = [cx, cy, cz];
      }
      if (best) {
        body.pos.set(best[0], best[1], best[2]);
        body.vel.set(0, 0, 0);
        cd.blink = 2.5;
      }
      break;
    }
  }
}

// ---------- block placing and mining ----------
function placeBlock() {
  const hit = raycast(camera.position, lookDir(), REACH);
  if (!hit) return;
  const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
  if (!inBounds(x, y, z)) return;
  const cur = getBlock(x, y, z);
  if (cur !== 0 && cur !== B.WATER) return;
  if (overlapsPlayer(x, y, z)) return;
  setBlock(x, y, z, HOTBAR[selectedSlot]);
  rebuildMesh();
}

function overlapsPlayer(x, y, z) {
  const p = player.body.pos;
  return p.x + HALF > x && p.x - HALF < x + 1 &&
         p.y + PLAYER_H > y && p.y < y + 1 &&
         p.z + HALF > z && p.z - HALF < z + 1;
}

// ---------- update ----------
function updateLight() {
  const sunH = Math.sin(dayTime * Math.PI * 2);
  const L = Math.max(0, Math.min(1, (sunH + 0.15) / 0.4));
  const day = new THREE.Color(0x87bfff).lerp(new THREE.Color(WORLDS[char.world].sky), 0.35);
  scene.background = day.clone().lerp(NIGHT_SKY, 1 - L);
  scene.fog.color.copy(scene.background);
  ambient.intensity = 0.25 + 0.5 * L;
  sun.intensity = 0.05 + 0.6 * L;
  const a = dayTime * Math.PI * 2;
  sun.position.set(Math.cos(a) * 100, Math.sin(a) * 100, 30);
  return L;
}

function update(dt) {
  const p = player;
  const body = p.body;
  dayTime = (dayTime + dt / DAY_LENGTH) % 1;
  const light = updateLight();

  for (const k of Object.keys(p.cd)) p.cd[k] = Math.max(0, p.cd[k] - dt);
  attackCd = Math.max(0, attackCd - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  p.sinceHurt += dt;
  if (p.sinceHurt > 5 && p.health > 0 && p.health < 20) p.health = Math.min(20, p.health + dt * 0.5);

  // movement input
  const walkMul = char.power === 'speed' ? 1.5 : 1;
  const water = inWater();
  const f = forwardFlat(), r = rightFlat();
  let wx = 0, wz = 0;
  if (keys.KeyW) { wx += f.x; wz += f.z; }
  if (keys.KeyS) { wx -= f.x; wz -= f.z; }
  if (keys.KeyA) { wx -= r.x; wz -= r.z; }
  if (keys.KeyD) { wx += r.x; wz += r.z; }
  const wl = Math.hypot(wx, wz);
  if (wl > 0) { wx /= wl; wz /= wl; }
  const waterMul = water ? 0.6 : 1;

  if (p.dashT > 0) {
    p.dashT -= dt;
    body.vel.x = p.dashDir.x * 22;
    body.vel.z = p.dashDir.z * 22;
    if (!p.flying) body.vel.y = Math.max(body.vel.y - GRAVITY * dt, -30);
  } else if (p.flying) {
    const speed = WALK * 1.6;
    body.vel.x = wx * speed;
    body.vel.z = wz * speed;
    body.vel.y = (keys.Space ? 8 : 0) - (keys.ShiftLeft || keys.ShiftRight ? 8 : 0);
  } else {
    body.vel.x = wx * WALK * walkMul * waterMul;
    body.vel.z = wz * WALK * walkMul * waterMul;
    if (water) {
      body.vel.y = Math.max(body.vel.y - 8 * dt, -2);
      if (keys.Space) body.vel.y = 3;
    } else {
      body.vel.y -= GRAVITY * dt;
      if (char.power === 'glide' && keys.KeyE && body.vel.y < -3) body.vel.y = -3;
      if (keys.Space && body.onGround) body.vel.y = JUMP;
    }
  }

  moveBody(body, dt);
  if (body.pos.y < -10) respawn();

  // fall damage (not when flying, not into water)
  if (p.flying || water) p.fallPeak = body.pos.y;
  if (!body.onGround && body.vel.y < 0) p.fallPeak = Math.max(p.fallPeak, body.pos.y);
  if (body.onGround && !p.wasOnGround) {
    const fall = p.fallPeak - body.pos.y;
    if (fall > 3.5) damage(Math.floor(fall - 3));
    p.fallPeak = body.pos.y;
  }
  if (body.onGround) p.fallPeak = body.pos.y;
  p.wasOnGround = body.onGround;

  // camera first, so raycasts use this frame's view
  camera.position.set(body.pos.x, body.pos.y + EYE, body.pos.z);
  camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');

  // attack or mine
  const eye = camera.position, dir = lookDir();
  const blockHit = raycast(eye, dir, REACH);
  const mobHit = raycastMobs(eye, dir, REACH - 1);
  mineKey = null;
  lookTarget = '';
  if (mobHit && (!blockHit || mobHit.t <= blockHit.t)) {
    lookTarget = mobHit.mob.def.name;
    if (attackQueued && attackCd <= 0) {
      hitMob(mobHit.mob, 5, eye);
      attackCd = 0.4;
    }
    mineProgress = 0;
  } else if (mouseLeft && blockHit && document.pointerLockElement) {
    const id = getBlock(blockHit.x, blockHit.y, blockHit.z);
    lookTarget = BLOCKS[id].name;
    mineKey = `${blockHit.x},${blockHit.y},${blockHit.z}`;
    const key = mineKey;
    const time = (BLOCKS[id].hard || 1) * MINE_BASE * (char.power === 'fastMine' ? 0.25 : 1);
    if (key !== p.lastMineKey) mineProgress = 0;
    p.lastMineKey = key;
    mineProgress += dt / time;
    if (mineProgress >= 1) {
      setBlock(blockHit.x, blockHit.y, blockHit.z, 0);
      rebuildMesh();
      mineProgress = 0;
      p.lastMineKey = null;
    }
  } else {
    mineProgress = 0;
    p.lastMineKey = null;
  }
  attackQueued = false;

  // mobs
  spawnTick(scene, dt, body.pos, light < 0.4);
  updateMobs(scene, dt, body, {
    onHurt: n => damage(n),
    onBoom: (x, y, z) => {
      explode(x, y, z, 2);
      rebuildMesh();
      const d = Math.hypot(body.pos.x - (x + 0.5), body.pos.y - y, body.pos.z - (z + 0.5));
      if (d < 4) damage(Math.round(12 * (1 - d / 4)));
    },
  });

  updateHud();
}

// ---------- HUD ----------
function updateHud() {
  $('hudName').textContent = char.name;
  $('hudWorld').textContent = WORLDS[char.world].name + ' · ' + BIOME_NAMES[biomeAt(Math.floor(player.body.pos.x), Math.floor(player.body.pos.z))];
  const pw = POWERS[char.power];
  let line = pw.name;
  if (pw.type === 'active') {
    const cd = player.cd[char.power];
    line += cd > 0 ? ` (${cd.toFixed(1)}s)` : ' (ready)';
    if (char.power === 'flight') line += player.flying ? ' [flying]' : '';
  }
  $('hudPower').textContent = line;
  const full = Math.ceil(player.health / 2);
  $('hearts').textContent = '♥'.repeat(full) + '♡'.repeat(10 - full);
  $('hudMine').textContent = lookTarget ? `${lookTarget}${mineProgress > 0 ? ` ${Math.round(mineProgress * 100)}%` : ''}` : '';
  $('hurt').style.opacity = String(Math.min(0.45, player.hurtFlash));
  document.querySelectorAll('#hotbar span').forEach((el, i) => el.classList.toggle('sel', i === selectedSlot));
}

// ---------- input ----------
function setupInput() {
  const canvas = $('game');
  canvas.addEventListener('click', () => {
    if (!document.pointerLockElement && !player.dead) canvas.requestPointerLock();
  });
  document.addEventListener('pointerlockchange', () => {
    $('clickHint').style.display = document.pointerLockElement || player.dead ? 'none' : 'flex';
  });
  document.addEventListener('mousemove', e => {
    if (!document.pointerLockElement) return;
    player.yaw -= e.movementX * 0.002;
    player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch - e.movementY * 0.002));
  });
  document.addEventListener('mousedown', e => {
    if (!document.pointerLockElement) return;
    if (e.button === 0) { mouseLeft = true; attackQueued = true; }
    if (e.button === 2) placeBlock();
  });
  document.addEventListener('mouseup', e => { if (e.button === 0) mouseLeft = false; });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('keydown', e => {
    if (!char || !document.pointerLockElement) return;
    if (!e.repeat && e.code === 'KeyE') activatePower();
    const m = /^Digit([1-9])$/.exec(e.code);
    if (m && Number(m[1]) <= HOTBAR.length) selectedSlot = Number(m[1]) - 1;
    keys[e.code] = true;
    if (e.code === 'Space') e.preventDefault();
  });
  document.addEventListener('keyup', e => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseLeft = false; });
  $('respawn').addEventListener('click', revive);
}

// ---------- start ----------
function startGame(c) {
  char = c;
  $('select').style.display = 'none';
  $('hud').style.display = 'block';
  $('hotbar').style.display = 'flex';
  $('crosshair').style.display = 'block';
  $('clickHint').querySelector('p').textContent = `Playing as ${c.name}. Click to start.`;
  $('clickHint').style.display = 'flex';
  held.material.color.set(c.color);

  if (!worldBuilt) {
    generateWorld(7);
    rebuildMesh();
    worldBuilt = true;
  }
  player.cd = { dash: 0, superJump: 0, blast: 0, tunnel: 0, blink: 0 };
  player.health = 20;
  player.dead = false;
  clearMobs(scene);
  respawn();
}

function initThree() {
  const canvas = $('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x87bfff, 50, 110);
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 220);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  ambient = new THREE.AmbientLight(0xffffff, 0.7);
  scene.add(ambient);
  sun = new THREE.DirectionalLight(0xffffff, 0.6);
  scene.add(sun);

  const atlas = makeAtlas();
  solidMat = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true });
  waterMat = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false });
  initRender(scene, solidMat, waterMat);

  held = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  held.position.set(0.35, -0.3, -0.5);
  camera.add(held);

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (char && !player.dead) update(dt);
    if (char) renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ---------- character select ----------
let picked = null;

function renderList() {
  const q = $('search').value.trim().toLowerCase();
  const wf = $('worldFilter').value;
  const matches = CHARACTERS.filter(c =>
    (!q || c.name.toLowerCase().includes(q) || POWERS[c.power].name.toLowerCase().includes(q)) &&
    (!wf || c.world === wf));
  $('count').textContent = `${matches.length} of ${CHARACTERS.length} characters`;
  const shown = matches.slice(0, 200);
  const list = $('list');
  list.innerHTML = '';
  for (const c of shown) {
    const el = document.createElement('button');
    el.className = 'card';
    el.innerHTML = '<i></i><b></b><small></small>';
    el.querySelector('i').style.background = '#' + c.color.toString(16).padStart(6, '0');
    el.querySelector('b').textContent = c.name;
    el.querySelector('small').textContent = `${c.group} · ${WORLDS[c.world].name} · ${POWERS[c.power].name}`;
    el.addEventListener('click', () => showDetail(c));
    list.appendChild(el);
  }
  if (matches.length > shown.length) {
    const more = document.createElement('p');
    more.className = 'muted';
    more.textContent = `Showing the first ${shown.length}. Narrow the search to see more.`;
    list.appendChild(more);
  }
}

function showDetail(c) {
  picked = c;
  const pw = POWERS[c.power];
  $('detailName').textContent = c.name;
  $('detailMeta').textContent = `${c.group} · ${WORLDS[c.world].name}`;
  $('detailPower').textContent = `${pw.name} (${pw.type})`;
  $('detailDesc').textContent = pw.desc;
  $('play').disabled = false;
}

function setupSelect() {
  const wf = $('worldFilter');
  for (const k of WORLD_KEYS) {
    const o = document.createElement('option');
    o.value = k; o.textContent = WORLDS[k].name;
    wf.appendChild(o);
  }
  $('search').addEventListener('input', renderList);
  wf.addEventListener('change', renderList);
  $('play').addEventListener('click', () => picked && startGame(picked));
  $('random').addEventListener('click', () => {
    const c = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
    showDetail(c);
    startGame(c);
  });

  const hot = $('hotbar');
  HOTBAR.forEach((id, i) => {
    const s = document.createElement('span');
    s.textContent = `${i + 1} ${BLOCKS[id].name}`;
    hot.appendChild(s);
  });
  renderList();
  $('play').disabled = true;
  $('power-legend').textContent = POWER_KEYS.map(k => `${POWERS[k].name}: ${POWERS[k].desc}`).join('\n');
}

setupSelect();
initThree();
setupInput();
