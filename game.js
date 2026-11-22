import * as THREE from 'three';
import { CHARACTERS, POWERS, WORLDS, WORLD_KEYS, POWER_KEYS } from './characters.js';

// ---------- config ----------
const W = 64, D = 64, H = 32;          // world size in blocks
const REACH = 6;                       // block reach in units
const MINE_TIME = 0.6;                 // seconds to break a block at normal speed
const GRAVITY = 28;
const JUMP = 9;
const WALK = 5.5;
const PLAYER_HALF = 0.3, PLAYER_H = 1.8, EYE = 1.6;

const BLOCKS = [
  null,
  { name: 'Grass',  color: 0x4f9a32 },
  { name: 'Dirt',   color: 0x8a5a33 },
  { name: 'Stone',  color: 0x7d7d7d },
  { name: 'Sand',   color: 0xdcc68a },
  { name: 'Wood',   color: 0x6b4a2b },
  { name: 'Leaves', color: 0x2f7d32 },
  { name: 'Planks', color: 0xb58a4e },
];
const GRASS = 1, DIRT = 2, STONE = 3, SAND = 4, WOOD = 5, LEAVES = 6, PLANKS = 7;

// ---------- world ----------
const world = new Uint8Array(W * H * D);
const idx = (x, y, z) => x + z * W + y * W * D;
const inBounds = (x, y, z) => x >= 0 && x < W && y >= 0 && y < H && z >= 0 && z < D;
const getBlock = (x, y, z) => (inBounds(x, y, z) ? world[idx(x, y, z)] : 0);
const isSolid = (x, y, z) => getBlock(x, y, z) !== 0;

function hash(x, z, s) {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise2(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi, s), b = hash(xi + 1, zi, s), c = hash(xi, zi + 1, s), d = hash(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const heights = new Array(W * D);
function generateWorld() {
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const h = 8 + Math.floor(noise2(x / 14, z / 14, 1) * 10 + noise2(x / 5, z / 5, 2) * 3);
    heights[x + z * W] = h;
    for (let y = 0; y <= h; y++) {
      let t = STONE;
      if (y === h) t = h < 11 ? SAND : GRASS;
      else if (y >= h - 3) t = h < 11 ? SAND : DIRT;
      world[idx(x, y, z)] = t;
    }
  }
  // trees
  for (let z = 3; z < D - 3; z++) for (let x = 3; x < W - 3; x++) {
    const h = heights[x + z * W];
    if (h < 11 || hash(x, z, 7) > 0.025) continue;
    if (world[idx(x, h, z)] !== GRASS) continue;
    for (let y = h + 1; y <= h + 4; y++) world[idx(x, y, z)] = WOOD;
    for (let dy = 3; dy <= 5; dy++) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      const r = Math.abs(dx) + Math.abs(dz);
      if (r === 4 && dy === 5) continue;
      if (r > 3) continue;
      const px = x + dx, py = h + dy, pz = z + dz;
      if (inBounds(px, py, pz) && world[idx(px, py, pz)] === 0) world[idx(px, py, pz)] = LEAVES;
    }
  }
}

function surfaceY(x, z) {
  for (let y = H - 1; y >= 0; y--) if (isSolid(x, y, z)) return y;
  return 0;
}

// ---------- mesh ----------
const FACES = [
  { n: [1, 0, 0],  shade: 0.8,  c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { n: [-1, 0, 0], shade: 0.8,  c: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
  { n: [0, 1, 0],  shade: 1.0,  c: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]] },
  { n: [0, -1, 0], shade: 0.55, c: [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]] },
  { n: [0, 0, 1],  shade: 0.7,  c: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]] },
  { n: [0, 0, -1], shade: 0.7,  c: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]] },
];

let scene, camera, worldMesh, mat;
const blockColors = BLOCKS.map(b => (b ? new THREE.Color(b.color) : null));

function buildMesh() {
  const pos = [], nor = [], col = [], ind = [];
  let vi = 0;
  for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const t = world[idx(x, y, z)];
    if (!t) continue;
    const c = blockColors[t];
    for (const f of FACES) {
      if (isSolid(x + f.n[0], y + f.n[1], z + f.n[2])) continue;
      for (const o of f.c) {
        pos.push(x + o[0], y + o[1], z + o[2]);
        nor.push(...f.n);
        col.push(c.r * f.shade, c.g * f.shade, c.b * f.shade);
      }
      ind.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
      vi += 4;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(ind);
  if (worldMesh) {
    worldMesh.geometry.dispose();
    worldMesh.geometry = geo;
  } else {
    worldMesh = new THREE.Mesh(geo, mat);
    scene.add(worldMesh);
  }
}

// ---------- player ----------
const player = {
  pos: new THREE.Vector3(),
  vel: new THREE.Vector3(),
  yaw: 0, pitch: 0,
  onGround: false,
  flying: false,
  dashT: 0, dashDir: new THREE.Vector3(),
  cd: { dash: 0, superJump: 0, blast: 0, tunnel: 0, blink: 0 },
};
let char = null;
let selectedBlock = GRASS;
const keys = {};
let mouseLeft = false;
let mineTarget = null, mineProgress = 0;

function collides(px, py, pz) {
  const x0 = Math.floor(px - PLAYER_HALF), x1 = Math.floor(px + PLAYER_HALF - 1e-4);
  const y0 = Math.floor(py), y1 = Math.floor(py + PLAYER_H - 1e-4);
  const z0 = Math.floor(pz - PLAYER_HALF), z1 = Math.floor(pz + PLAYER_HALF - 1e-4);
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    if (isSolid(x, y, z)) return true;
  }
  return false;
}

function forwardFlat() {
  return new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
}
function rightFlat() {
  return new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
}
function lookDir() {
  const cp = Math.cos(player.pitch);
  return new THREE.Vector3(-Math.sin(player.yaw) * cp, Math.sin(player.pitch), -Math.cos(player.yaw) * cp);
}

function moveBody(dt) {
  const v = player.vel, p = player.pos;
  const maxV = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
  const steps = Math.max(1, Math.ceil((maxV * dt) / 0.2));
  const h = dt / steps;
  player.onGround = false;
  for (let i = 0; i < steps; i++) {
    for (const ax of ['x', 'y', 'z']) {
      const d = v[ax] * h;
      if (d === 0) continue;
      const old = p[ax];
      p[ax] += d;
      if (collides(p.x, p.y, p.z)) {
        p[ax] = old;
        if (ax === 'y' && d < 0) player.onGround = true;
        v[ax] = 0;
      }
    }
  }
}

function respawn() {
  const cx = Math.floor(W / 2), cz = Math.floor(D / 2);
  player.pos.set(cx + 0.5, surfaceY(cx, cz) + 1, cz + 0.5);
  player.vel.set(0, 0, 0);
  player.flying = false;
}

// ---------- powers ----------
function blockAt(x, y, z) { return getBlock(x, y, z); }

function removeBlocks(list) {
  let changed = false;
  for (const [x, y, z] of list) {
    if (inBounds(x, y, z) && world[idx(x, y, z)]) { world[idx(x, y, z)] = 0; changed = true; }
  }
  if (changed) buildMesh();
}

function activatePower() {
  const k = char.power;
  if (POWERS[k].type !== 'active') return;
  const cd = player.cd;
  switch (k) {
    case 'dash':
      if (cd.dash > 0) return;
      player.dashT = 0.2;
      player.dashDir.copy(forwardFlat());
      cd.dash = 1.2;
      break;
    case 'superJump':
      if (!player.onGround || cd.superJump > 0) return;
      player.vel.y = 18;
      cd.superJump = 1;
      break;
    case 'flight':
      player.flying = !player.flying;
      player.vel.set(0, 0, 0);
      break;
    case 'blast': {
      if (cd.blast > 0) return;
      const cx = Math.floor(player.pos.x), cy = Math.floor(player.pos.y + 1), cz = Math.floor(player.pos.z);
      const list = [];
      const R = 2.5;
      for (let dy = -2; dy <= 2; dy++) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
        if (dx * dx + dy * dy + dz * dz <= R * R) list.push([cx + dx, cy + dy, cz + dz]);
      }
      removeBlocks(list);
      cd.blast = 3;
      break;
    }
    case 'tunnel': {
      if (cd.tunnel > 0) return;
      const x = Math.floor(player.pos.x), z = Math.floor(player.pos.z), y = Math.floor(player.pos.y);
      removeBlocks([[x, y - 1, z], [x, y - 2, z]]);
      cd.tunnel = 1;
      break;
    }
    case 'blink': {
      if (cd.blink > 0) return;
      const dir = lookDir();
      let best = null;
      for (let d = 0.5; d <= 8; d += 0.5) {
        const cx = player.pos.x + dir.x * d, cy = player.pos.y + dir.y * d, cz = player.pos.z + dir.z * d;
        if (collides(cx, cy, cz)) break;
        best = [cx, cy, cz];
      }
      if (best) {
        player.pos.set(best[0], best[1], best[2]);
        player.vel.set(0, 0, 0);
        cd.blink = 2.5;
      }
      break;
    }
  }
}

// ---------- targeting ----------
function raycast(maxD) {
  const o = camera.position;
  const d = lookDir();
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const sx = d.x > 0 ? 1 : -1, sy = d.y > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
  const dx = Math.abs(1 / (d.x || 1e-9)), dy = Math.abs(1 / (d.y || 1e-9)), dz = Math.abs(1 / (d.z || 1e-9));
  let tx = (d.x > 0 ? x + 1 - o.x : o.x - x) * dx;
  let ty = (d.y > 0 ? y + 1 - o.y : o.y - y) * dy;
  let tz = (d.z > 0 ? z + 1 - o.z : o.z - z) * dz;
  let nx = 0, ny = 0, nz = 0, t = 0;
  while (t <= maxD) {
    if (isSolid(x, y, z)) return { x, y, z, nx, ny, nz };
    if (tx < ty && tx < tz) { t = tx; tx += dx; x += sx; nx = -sx; ny = 0; nz = 0; }
    else if (ty < tz) { t = ty; ty += dy; y += sy; ny = -sy; nx = 0; nz = 0; }
    else { t = tz; tz += dz; z += sz; nz = -sz; nx = 0; ny = 0; }
  }
  return null;
}

// ---------- update ----------
function update(dt) {
  const p = player;
  for (const k of Object.keys(p.cd)) p.cd[k] = Math.max(0, p.cd[k] - dt);

  const walkMul = char.power === 'speed' ? 1.5 : 1;
  const f = forwardFlat(), r = rightFlat();
  let wx = 0, wz = 0;
  if (keys.KeyW) { wx += f.x; wz += f.z; }
  if (keys.KeyS) { wx -= f.x; wz -= f.z; }
  if (keys.KeyA) { wx -= r.x; wz -= r.z; }
  if (keys.KeyD) { wx += r.x; wz += r.z; }
  const wl = Math.hypot(wx, wz);
  if (wl > 0) { wx /= wl; wz /= wl; }

  if (p.dashT > 0) {
    p.dashT -= dt;
    p.vel.x = p.dashDir.x * 22;
    p.vel.z = p.dashDir.z * 22;
    if (!p.flying) p.vel.y = Math.max(p.vel.y - GRAVITY * dt, -30);
  } else if (p.flying) {
    const speed = WALK * 1.6;
    p.vel.x = wx * speed;
    p.vel.z = wz * speed;
    p.vel.y = (keys.Space ? 8 : 0) - (keys.ShiftLeft || keys.ShiftRight ? 8 : 0);
  } else {
    p.vel.x = wx * WALK * walkMul;
    p.vel.z = wz * WALK * walkMul;
    p.vel.y -= GRAVITY * dt;
    if (char.power === 'glide' && keys.KeyE && p.vel.y < -3) p.vel.y = -3;
    if (keys.Space && p.onGround) p.vel.y = JUMP;
  }

  moveBody(dt);
  if (p.pos.y < -10) respawn();

  camera.position.set(p.pos.x, p.pos.y + EYE, p.pos.z);
  camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');

  // mining (hold left button)
  mineTarget = null;
  if (mouseLeft && document.pointerLockElement) {
    const hit = raycast(REACH);
    if (hit) {
      const key = `${hit.x},${hit.y},${hit.z}`;
      if (mineTarget !== key) { mineProgress = 0; }
      mineTarget = key;
      mineProgress += dt / (MINE_TIME / (char.power === 'fastMine' ? 4 : 1));
      if (mineProgress >= 1) {
        world[idx(hit.x, hit.y, hit.z)] = 0;
        buildMesh();
        mineProgress = 0;
        mineTarget = null;
      }
    }
  }
  if (!mineTarget) mineProgress = 0;

  updateHud();
}

// ---------- HUD ----------
const $ = id => document.getElementById(id);
function updateHud() {
  $('hudName').textContent = char.name;
  $('hudWorld').textContent = WORLDS[char.world].name;
  const pw = POWERS[char.power];
  let line = pw.name;
  if (pw.type === 'active') {
    const cd = player.cd[char.power];
    line += cd > 0 ? ` (${cd.toFixed(1)}s)` : ' (ready)';
    if (char.power === 'flight') line += player.flying ? ' [flying]' : '';
  }
  $('hudPower').textContent = line;
  $('hudMine').textContent = mineTarget && mineProgress > 0 ? `Mining ${Math.round(mineProgress * 100)}%` : '';
  $('hudBlock').textContent = `Block: ${BLOCKS[selectedBlock].name}`;
  document.querySelectorAll('#hotbar span').forEach((el, i) => {
    el.classList.toggle('sel', i + 1 === selectedBlock);
  });
}

// ---------- input ----------
function setupInput() {
  const canvas = $('game');
  canvas.addEventListener('click', () => {
    if (!document.pointerLockElement) canvas.requestPointerLock();
  });
  document.addEventListener('pointerlockchange', () => {
    $('clickHint').style.display = document.pointerLockElement ? 'none' : 'flex';
  });
  document.addEventListener('mousemove', e => {
    if (!document.pointerLockElement) return;
    player.yaw -= e.movementX * 0.002;
    player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch - e.movementY * 0.002));
  });
  document.addEventListener('mousedown', e => {
    if (!document.pointerLockElement) return;
    if (e.button === 0) mouseLeft = true;
    if (e.button === 2) placeBlock();
  });
  document.addEventListener('mouseup', e => { if (e.button === 0) mouseLeft = false; });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('keydown', e => {
    if (!char || !document.pointerLockElement) return;
    if (!e.repeat && e.code === 'KeyE') activatePower();
    if (!e.repeat && /^Digit[1-7]$/.test(e.code)) selectedBlock = Number(e.code.slice(5));
    keys[e.code] = true;
    if (e.code === 'Space') e.preventDefault();
  });
  document.addEventListener('keyup', e => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseLeft = false; });
}

function placeBlock() {
  const hit = raycast(REACH);
  if (!hit) return;
  const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
  if (!inBounds(x, y, z) || isSolid(x, y, z)) return;
  if (boxOverlapsCell(x, y, z)) return;
  world[idx(x, y, z)] = selectedBlock;
  buildMesh();
}

function boxOverlapsCell(x, y, z) {
  const p = player.pos;
  return p.x + PLAYER_HALF > x && p.x - PLAYER_HALF < x + 1 &&
         p.y + PLAYER_H > y && p.y < y + 1 &&
         p.z + PLAYER_HALF > z && p.z - PLAYER_HALF < z + 1;
}

// ---------- start ----------
let started = false;
function startGame(c) {
  char = c;
  $('select').style.display = 'none';
  $('hud').style.display = 'block';
  $('clickHint').style.display = 'flex';
  $('clickHint').querySelector('p').textContent = `Playing as ${c.name}. Click to start.`;

  scene.background = new THREE.Color(WORLDS[c.world].sky);
  scene.fog = new THREE.Fog(WORLDS[c.world].sky, 40, 90);
  held.material.color.set(c.color);

  if (!started) {
    generateWorld();
    buildMesh();
    started = true;
  }
  respawn();
  player.cd = { dash: 0, superJump: 0, blast: 0, tunnel: 0, blink: 0 };
  $('clickHint').querySelector('p').textContent = `Playing as ${c.name}. Click to start.`;
}

let held;
function initThree() {
  const canvas = $('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 200);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.position.set(1, 2, 1);
  scene.add(sun);

  mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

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
    if (char) {
      update(dt);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ---------- character select ----------
function powerLabel(c) { return POWERS[c.power].name; }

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
    el.innerHTML = `<i style="background:#${c.color.toString(16).padStart(6, '0')}"></i>
      <b></b><small></small>`;
    el.querySelector('b').textContent = c.name;
    el.querySelector('small').textContent = `${c.group} · ${WORLDS[c.world].name} · ${powerLabel(c)}`;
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

let picked = null;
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
  BLOCKS.forEach((b, i) => {
    if (!b) return;
    const s = document.createElement('span');
    s.textContent = `${i} ${b.name}`;
    hot.appendChild(s);
  });
  renderList();
  $('play').disabled = true;
  $('power-legend').textContent = POWER_KEYS.map(k => `${POWERS[k].name}: ${POWERS[k].desc}`).join('\n');
}

setupSelect();
initThree();
setupInput();
