// Gadgets at run time (section H): what each gadget does in the game. The rules and numbers are in gadgets.js.
// main.js gives us a ctx with what we need from the game; the rest we import.
import * as THREE from 'three';
import { BLOCKS, B, ITEM_BASE, isSolidId } from './blocks.js';
import { I, itemName } from './items.js';
import { GI } from './gadgetitems.js';
import * as G from './gadgets.js';
import { raycastMobs, mobsWithin } from './mobs.js';
import * as Pets from './pets.js';
import * as M from './machines.js';
import * as S from './survival.js';
import { flashSphere } from './magicfx.js';
import { fxBurst } from './fx.js';
import { UNSTACKABLE } from './magic.js';

let ctx = null, scene = null;
const state = {
  brushC: 0, paint: [],                         // paintbrush colour, painted blocks
  scaleLvl: 1, scaleT: 0,                       // player size level (1 = normal) and seconds left
  portals: [null, null], nextPortal: 0, armed: true, portalCd: 0,
  fuel: G.ROCKET_FUEL, xrayT: 0, bubbles: [], candies: [], candyT: 0, pendingPhoto: false,
  album: [], bigT: 0, cd: {},
};
let paintMesh = null, portalMeshes = [null, null], xrayMesh = null;
let hudEl = null, bigEl = null, flashEl = null, albumEl = null;
const tmpM = new THREE.Matrix4(), tmpC = new THREE.Color();

// ---------- setup ----------
export function init(scn, c) {
  scene = scn; ctx = c;
  for (const id of G.GADGET_IDS) if (!G.DISH_FOODS[id]) UNSTACKABLE.add(id);          // gadgets do not stack
  Object.assign(S.FOODS, G.DISH_FOODS);                                                // dishes can be eaten
  state.album = G.loadAlbum(safeStorage());
  paintMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.012, 1.012, 1.012),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }), G.PAINT_MAX);
  paintMesh.count = 0; paintMesh.frustumCulled = false;
  scene.add(paintMesh);
}
function safeStorage() { try { return window.localStorage; } catch { return { getItem: () => null, setItem: () => { throw new Error('no storage'); } }; } }

export function clear() {
  state.paint = []; state.scaleLvl = 1; state.scaleT = 0; state.portals = [null, null]; state.xrayT = 0;
  for (const b of state.bubbles) scene.remove(b.mesh);
  for (const c of state.candies) scene.remove(c.mesh);
  state.bubbles = []; state.candies = []; state.candyT = 0;
  hideX(); syncPaint(); syncPortals();
}
export const exportState = () => ({ paint: state.paint, brush: state.brushC });
export function importState(d) {
  clear();
  if (!d) return;
  state.paint = G.cleanPaint(d.paint);
  state.brushC = Number.isInteger(d.brush) ? d.brush % G.PAINT_COLORS.length : 0;
  syncPaint();
}

// ---------- small helpers ----------
const held = () => { const s = ctx.held(); return s ? s.id : 0; };
const hotbarHas = id => ctx.inv().slice(0, G.HOTBAR_SIZE).some(s => s && s.id === id);
const creative = () => ctx.gamemode() === 'creative';
function cooling(id) {
  const w = state.cd[id] || 0;
  if (w > 0) { ctx.toast(`⏳ ${itemName(id)} is recharging`, `Ready in ${Math.ceil(w)} second${Math.ceil(w) === 1 ? '' : 's'}.`); return true; }
  return false;
}
const startCd = id => { if (G.COOLDOWN[id]) state.cd[id] = creative() ? Math.min(G.COOLDOWN[id], 2) : G.COOLDOWN[id]; };
const aimBlock = range => ctx.raycast(ctx.eyePos(), ctx.lookDir(), range);

// ---------- use (right click) ----------
// Returns true if the click was used by a gadget.
export function use(id) {
  if (!G.GADGET_IDS.includes(id) || G.DISH_FOODS[id] || G.HOTBAR_ACTIVE.has(id) || id === GI.UMBRELLA) return false;
  if (cooling(id)) return true;
  let used = true;
  switch (id) {
    case GI.PAINTBRUSH: used = usePaintbrush(); break;
    case GI.SHRINK_RAY: zap(-1); break;
    case GI.GROW_RAY: zap(1); break;
    case GI.TIME_CLOCK: timeStop(); break;
    case GI.PET_WHISTLE: whistle(); break;
    case GI.MAGIC_MIRROR: mirror(); break;
    case GI.PORTAL_GUN: portalGun(); break;
    case GI.BUBBLE_WAND: bubbleWand(); break;
    case GI.CANDY_WAND: candyWand(); break;
    case GI.BUILDER_WAND: builderWand(); break;
    case GI.XRAY_GOGGLES: xray(); break;
    case GI.COOKING_POT: cook(); break;
    case GI.MEGAPHONE: ctx.openChat(G.BIG_PREFIX + ' '); break;
    case GI.CAMERA: state.pendingPhoto = true; break;
    case GI.PHOTO_ALBUM: openAlbum(); break;
    default: used = false;
  }
  if (used && id !== GI.PHOTO_ALBUM && id !== GI.MEGAPHONE) startCd(id);
  return used;
}

// ---------- paintbrush ----------
function usePaintbrush() {
  if (ctx.sneaking()) {
    state.brushC = (state.brushC + 1) % G.PAINT_COLORS.length;
    ctx.toast('🎨 Magic Paintbrush', `Colour: ${G.PAINT_NAMES[state.brushC]}. Right-click a block to paint it.`);
    return true;
  }
  const hit = aimBlock(ctx.reach());
  if (!hit) { ctx.toast('🎨 Magic Paintbrush', 'Aim at a block. Sneak and click to pick another colour.'); return false; }
  const id = ctx.getBlock(hit.x, hit.y, hit.z);
  if (id === B.BANNER) {                                           // banners already have colours: go to the next one
    const d = ctx.getData(hit.x, hit.y, hit.z);
    if (d) ctx.setDecor(hit.x, hit.y, hit.z, { ...d, c: ((d.c || 0) + 1) % 8 });
    return true;
  }
  if (id === B.WATER || !isSolidId(id) || BLOCKS[id].pick) { ctx.toast('🎨 Magic Paintbrush', 'Paint a solid block.'); return false; }
  const dim = ctx.dimension();
  const same = state.paint.find(p => p.x === hit.x && p.y === hit.y && p.z === hit.z && p.d === dim);
  if (same && same.c === state.brushC) {                           // painting the same colour again wipes it off
    state.paint = state.paint.filter(p => p !== same);
  } else G.addPaint(state.paint, hit.x, hit.y, hit.z, dim, state.brushC);
  syncPaint();
  fxBurst(hit.x + 0.5, hit.y + 1, hit.z + 0.5, 6, parseInt(G.PAINT_COLORS[state.brushC].slice(1), 16), 2, 0.5);
  return true;
}
function syncPaint() {
  if (!paintMesh) return;
  const dim = ctx ? ctx.dimension() : 'overworld';
  let n = 0;
  for (const p of state.paint) {
    if (p.d !== dim) continue;
    tmpM.makeTranslation(p.x + 0.5, p.y + 0.5, p.z + 0.5);
    paintMesh.setMatrixAt(n, tmpM);
    paintMesh.setColorAt(n, tmpC.set(G.PAINT_COLORS[p.c]));
    n++;
  }
  paintMesh.count = n;
  paintMesh.instanceMatrix.needsUpdate = true;
  if (paintMesh.instanceColor) paintMesh.instanceColor.needsUpdate = true;
}

// ---------- shrink and grow rays ----------
function zap(dir) {
  const eye = ctx.eyePos(), look = ctx.lookDir();
  const m = raycastMobs(eye, look, G.RAY_RANGE), b = ctx.raycast(eye, look, G.RAY_RANGE);
  const color = dir < 0 ? 0x5ad0ff : 0xff9a3a;
  if (m && (!b || m.t <= b.t)) {
    const mob = m.mob;
    if (mob.boss || mob.def.invulnerable) { ctx.toast(dir < 0 ? '🔬 Shrink Ray' : '🔭 Grow Ray', 'That one is too big and magic to change.'); return; }
    const lvl = G.stepLevel(mob.gLvl ?? 1, dir);
    if (lvl === (mob.gLvl ?? 1)) { ctx.toast(dir < 0 ? '🔬 Shrink Ray' : '🔭 Grow Ray', dir < 0 ? 'It is already as tiny as it goes.' : 'It is already as giant as it goes.'); return; }
    mob.gBase = mob.gBase ?? mob.baseScale ?? 1;
    const to = mob.gBase * G.SCALE_LEVELS[lvl], from = mob.baseScale ?? 1;
    mob.hp = G.scaledHp(mob.hp, from, to);
    mob.maxHp = G.scaledHp(mob.maxHp ?? mob.hp, from, to);
    mob.gLvl = lvl; mob.baseScale = to;
    mob.group.scale.setScalar(to);
    mob.half = mob.def.w * to / 2; mob.height = mob.def.h * to;
    flashSphere(scene, mob.pos.clone().setY(mob.pos.y + mob.height / 2), 1.2, color, 0.5);
    ctx.toast(dir < 0 ? '🔬 Shrink Ray' : '🔭 Grow Ray', dir < 0 ? 'Zap! It got smaller and weaker.' : 'Zap! It got bigger and tougher. Careful!');
    return;
  }
  const lvl = G.stepLevel(state.scaleLvl, dir);                      // nothing aimed at: the ray hits you
  if (lvl === 1) state.scaleT = 0; else state.scaleT = G.SCALE_SECONDS;
  state.scaleLvl = lvl;
  ctx.refreshSize();
  flashSphere(scene, ctx.eyePos(), 1.5, color, 0.5);
  ctx.toast(dir < 0 ? '🔬 Shrink Ray' : '🔭 Grow Ray', lvl === 1 ? 'You are your normal size again.' : lvl === 0 ? `You are Tiny for ${G.SCALE_SECONDS} seconds!` : `You are Giant for ${G.SCALE_SECONDS} seconds!`);
}
export const playerScale = () => G.SCALE_LEVELS[state.scaleLvl];
// Shrink and Growth potions (k8.js): set the size level (0 tiny, 1 normal, 2 giant) for some seconds.
export function setScale(lvl, secs) { state.scaleLvl = lvl; state.scaleT = lvl === 1 ? 0 : secs; ctx.refreshSize(); }

// ---------- time-stop clock, whistle, mirror ----------
function timeStop() {
  const p = ctx.body().pos;
  let n = 0;
  for (const m of mobsWithin(p, G.TIME_STOP_RADIUS)) if (!m.boss) { m.freezeT = Math.max(m.freezeT || 0, G.TIME_STOP_SECONDS); n++; }
  flashSphere(scene, new THREE.Vector3(p.x, p.y + 1, p.z), 6, 0xf5e08a, 0.8);
  ctx.toast('⏱️ Time stops!', n ? `${n} creature${n === 1 ? '' : 's'} frozen for ${G.TIME_STOP_SECONDS} seconds.` : 'Nothing is close enough to freeze.');
}
function whistle() {
  const p = ctx.body().pos;
  const n = Pets.callTamed(p);
  fxBurst(p.x, p.y + 1.5, p.z, 8, 0xffe08a, 2, 0.8);
  ctx.toast('🎵 Pet Whistle', n ? `${n} pet${n === 1 ? '' : 's'} came running.` : 'You have no tamed pets yet. Tame one first!');
}
function mirror() {
  const p = ctx.body().pos;
  flashSphere(scene, new THREE.Vector3(p.x, p.y + 1, p.z), 2, 0xbfe8ff, 0.6);
  ctx.goHome();
  const q = ctx.body().pos;
  flashSphere(scene, new THREE.Vector3(q.x, q.y + 1, q.z), 2, 0xbfe8ff, 0.6);
  ctx.toast('🪞 Magic Mirror', 'Poof! You are home.');
}

// ---------- portal gun ----------
// Right click makes a portal on the face you aim at: blue first, then orange, then blue again. Sneak to take them away.
function portalGun() {
  if (ctx.sneaking()) { state.portals = [null, null]; state.nextPortal = 0; syncPortals(); ctx.toast('🌀 Portal Gun', 'Both portals are gone.'); return; }
  const hit = aimBlock(G.PORTAL_RANGE);
  if (!hit || (!hit.nx && !hit.ny && !hit.nz)) { ctx.toast('🌀 Portal Gun', 'Aim at a block. Portals stick to block faces.'); return; }
  const k = state.nextPortal;
  state.portals[k] = { x: hit.x, y: hit.y, z: hit.z, nx: hit.nx || 0, ny: hit.ny || 0, nz: hit.nz || 0, dim: ctx.dimension() };
  state.nextPortal = 1 - k;
  state.armed = false;
  syncPortals();
  ctx.toast(k === 0 ? '🔵 Blue portal' : '🟠 Orange portal', state.portals[1 - k] ? 'Step into one to come out of the other!' : 'Now make the second portal.');
}
function portalMesh(k) {
  const g = new THREE.Group();
  const plane = new THREE.Mesh(new THREE.CircleGeometry(0.48, 24), new THREE.MeshBasicMaterial({ color: G.PORTAL_COLORS[k], transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  ring.position.z = 0.002;
  g.add(plane, ring);
  scene.add(g);
  return g;
}
function syncPortals() {
  if (!scene) return;
  for (let k = 0; k < 2; k++) {
    const p = state.portals[k];
    if (!p) { if (portalMeshes[k]) { scene.remove(portalMeshes[k]); portalMeshes[k] = null; } continue; }
    if (!portalMeshes[k]) portalMeshes[k] = portalMesh(k);
    const m = portalMeshes[k];
    m.position.set(p.x + 0.5 + p.nx * 0.51, p.y + 0.5 + p.ny * 0.51, p.z + 0.5 + p.nz * 0.51);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(p.nx, p.ny, p.nz));
    m.visible = p.dim === ctx.dimension();
  }
}
function updatePortals(dt, t) {
  state.portalCd = Math.max(0, state.portalCd - dt);
  const dim = ctx.dimension(), body = ctx.body();
  for (let k = 0; k < 2; k++) if (portalMeshes[k]) { portalMeshes[k].visible = state.portals[k].dim === dim; portalMeshes[k].scale.setScalar(1 + Math.sin(t * 4 + k) * 0.05); }
  const [a, b] = state.portals;
  if (!a || !b || a.dim !== dim || b.dim !== dim) return;
  let touching = -1;
  for (let k = 0; k < 2; k++) if (G.portalTouch(state.portals[k], body.pos, body.half, body.height)) touching = k;
  if (touching < 0) { state.armed = true; return; }
  if (!state.armed || state.portalCd > 0) return;
  const out = G.portalExit(G.otherPortal(state.portals, touching), body.height);
  body.pos.set(out.x, out.y, out.z);
  body.vel.set(out.vx, out.vy, out.vz);
  ctx.player().fallPeak = out.y;
  state.armed = false; state.portalCd = G.PORTAL_COOLDOWN;
  fxBurst(out.x, out.y + 1, out.z, 10, G.PORTAL_COLORS[1 - touching], 3, 0.6);
}

// ---------- bubble wand and candy-rain wand ----------
const bubbleGeo = new THREE.SphereGeometry(1, 12, 8);
const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.4, depthWrite: false });
function bubbleWand() {
  const eye = ctx.eyePos(), look = ctx.lookDir();
  for (let n = 0; n < 8; n++) {
    const mesh = new THREE.Mesh(bubbleGeo, bubbleMat);
    const r = 0.2 + Math.random() * 0.3;
    mesh.scale.setScalar(r);
    const pos = eye.clone().addScaledVector(look, 1);
    pos.x += (Math.random() - 0.5) * 0.6; pos.y += (Math.random() - 0.5) * 0.4; pos.z += (Math.random() - 0.5) * 0.6;
    mesh.position.copy(pos);
    scene.add(mesh);
    state.bubbles.push({ mesh, pos, vel: look.clone().multiplyScalar(3 + Math.random() * 2).add(new THREE.Vector3((Math.random() - 0.5), 0.3, (Math.random() - 0.5))), life: 4 + Math.random() * 2, r, ph: Math.random() * 6 });
  }
  while (state.bubbles.length > 60) { const b = state.bubbles.shift(); scene.remove(b.mesh); }
}
function popBubble(b) { fxBurst(b.pos.x, b.pos.y, b.pos.z, 5, 0xbfeaff, 1.5, 0.4); scene.remove(b.mesh); }
function updateBubbles(dt, t) {
  for (let i = state.bubbles.length - 1; i >= 0; i--) {
    const b = state.bubbles[i];
    b.life -= dt;
    b.vel.multiplyScalar(Math.exp(-0.8 * dt));
    b.vel.y += 0.6 * dt;
    b.pos.addScaledVector(b.vel, dt);
    b.pos.x += Math.sin(t * 2 + b.ph) * 0.4 * dt;
    b.mesh.position.copy(b.pos);
    let pop = b.life <= 0 || ctx.getBlock(Math.floor(b.pos.x), Math.floor(b.pos.y), Math.floor(b.pos.z)) !== 0 && ctx.getBlock(Math.floor(b.pos.x), Math.floor(b.pos.y), Math.floor(b.pos.z)) !== B.WATER;
    if (!pop) for (const m of mobsWithin(b.pos, b.r)) { m.slowT = 3; m.slowMul = 0.4; pop = true; break; }   // a bubble that touches a monster slows it down
    if (pop) { popBubble(b); state.bubbles.splice(i, 1); }
  }
}
const CANDY_COLORS = [0xff6ab8, 0x6ae0ff, 0xffe03a, 0x8aff6a, 0xff8a3a, 0xc06bff];
const candyGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
const candyMats = CANDY_COLORS.map(c => new THREE.MeshBasicMaterial({ color: c }));
function candyWand() { state.candyT = 6; ctx.toast('🍬 Candy rain!', 'Sweets fall around you. Catch them to feel better!'); }
function updateCandy(dt) {
  const body = ctx.body();
  if (state.candyT > 0) {
    state.candyT -= dt;
    for (let n = 0; n < 2 && state.candies.length < 70; n++) {
      const mesh = new THREE.Mesh(candyGeo, candyMats[Math.floor(Math.random() * candyMats.length)]);
      mesh.position.set(body.pos.x + (Math.random() - 0.5) * 12, body.pos.y + 9 + Math.random() * 2, body.pos.z + (Math.random() - 0.5) * 12);
      scene.add(mesh);
      state.candies.push({ mesh, spin: Math.random() * 5 });
    }
  }
  for (let i = state.candies.length - 1; i >= 0; i--) {
    const c = state.candies[i], p = c.mesh.position;
    p.y -= 6 * dt; c.mesh.rotation.x += c.spin * dt; c.mesh.rotation.y += c.spin * dt;
    const caught = Math.hypot(p.x - body.pos.x, p.z - body.pos.z) < 0.9 && p.y > body.pos.y - 0.2 && p.y < body.pos.y + body.height + 0.2;
    const landed = ctx.getBlock(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)) !== 0 || p.y < 0;
    if (caught) ctx.heal(0.5);
    if (caught || landed || p.y < body.pos.y - 14) { if (landed && !caught) fxBurst(p.x, p.y + 0.2, p.z, 2, CANDY_COLORS[i % CANDY_COLORS.length], 1, 0.4); scene.remove(c.mesh); state.candies.splice(i, 1); }
  }
}

// ---------- builder wand ----------
function builderWand() {
  const hit = aimBlock(ctx.reach());
  if (!hit) { ctx.toast('🧱 Builder Wand', 'Aim at a block. It builds a row of the same block.'); return; }
  const id = ctx.getBlock(hit.x, hit.y, hit.z);
  if (id >= ITEM_BASE || !BLOCKS[id] || BLOCKS[id].pick || BLOCKS[id].deco || !isSolidId(id)) { ctx.toast('🧱 Builder Wand', 'It only copies plain solid blocks.'); return; }
  const r = ctx.rightFlat();
  const body = ctx.body();
  let placed = 0, missing = false;
  for (const [x, y, z] of G.rowCells(hit, r.x, r.z)) {
    const here = ctx.getBlock(x, y, z);
    if (here !== 0 && here !== B.WATER) continue;
    if (ctx.collides(body.pos.x, body.pos.y, body.pos.z, x, y, z)) continue;       // not inside the player
    if (!creative() && !ctx.takeItem(id)) { missing = true; break; }
    ctx.changeBlock(x, y, z, id);
    placed++;
  }
  if (placed) ctx.rebuild();
  ctx.toast('🧱 Builder Wand', missing ? `Placed ${placed}. You ran out of ${BLOCKS[id].name}.` : placed ? `Placed a row of ${placed}.` : 'No room for a row there.');
}

// ---------- x-ray goggles ----------
function xray() {
  const p = ctx.body().pos;
  const ores = G.findOres(ctx.getBlock, id => ctx.isOre(id) || G.isOreName(BLOCKS[id].name), p.x, p.y + 1, p.z);
  if (!ores.length) { ctx.toast('🥽 X-Ray Goggles', 'No ores close by. Try somewhere deeper.'); state.cd[GI.XRAY_GOGGLES] = 3; return; }
  hideX();
  xrayMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, fog: false }), ores.length);
  ores.forEach((o, i) => {
    tmpM.makeTranslation(o.x + 0.5, o.y + 0.5, o.z + 0.5);
    xrayMesh.setMatrixAt(i, tmpM);
    xrayMesh.setColorAt(i, tmpC.setHex(G.ORE_COLORS[BLOCKS[o.id].name] ?? 0xffffff));
  });
  xrayMesh.renderOrder = 999; xrayMesh.frustumCulled = false;
  scene.add(xrayMesh);
  state.xrayT = G.XRAY_SECONDS;
  ctx.toast('🥽 X-Ray Goggles', `You can see ${ores.length} ore${ores.length === 1 ? '' : 's'} through the rock for ${G.XRAY_SECONDS} seconds!`);
}
function hideX() { if (xrayMesh) { scene.remove(xrayMesh); xrayMesh.geometry.dispose(); xrayMesh.material.dispose(); xrayMesh = null; } state.xrayT = 0; }

// ---------- cooking pot ----------
const FOOD_GROUPS = () => ({
  meat: [I.RAW_BEEF, I.RAW_PORK, I.RAW_CHICKEN, I.RAW_MUTTON, I.COOKED_BEEF, I.COOKED_PORK, I.COOKED_CHICKEN, I.COOKED_MUTTON],
  fish: [I.RAW_FISH, I.COOKED_FISH], potato: [I.POTATO], carrot: [I.CARROT], apple: [I.APPLE], wheat: [I.WHEAT],
});
function cook() {
  const groups = FOOD_GROUPS(), have = {};
  for (const ids of Object.values(groups)) for (const id of ids) have[id] = ctx.countItem(id);
  const found = G.findCook(groups, have);
  if (!found) { ctx.toast('🍲 Cooking Pot', 'Recipes: ' + G.COOK_RECIPES.map(r => `${r.name} (${G.recipeText(r)})`).join(', ') + '.'); return; }
  for (const [id, n] of Object.entries(found.take)) for (let k = 0; k < n; k++) ctx.takeItem(Number(id));
  ctx.addItem(found.recipe.out);
  const p = ctx.body().pos;
  fxBurst(p.x, p.y + 1.2, p.z, 8, 0xffd9a0, 2, 0.8);
  ctx.toast('🍲 Cooking Pot', `You cooked ${found.recipe.name}!`);
}

// ---------- camera and photo album ----------
// Called right after the frame is drawn, so the canvas still holds the picture.
export function afterRender(canvas) {
  if (!state.pendingPhoto) return;
  state.pendingPhoto = false;
  try {
    const c = document.createElement('canvas');
    c.width = G.PHOTO_W; c.height = G.PHOTO_H;
    c.getContext('2d').drawImage(canvas, 0, 0, G.PHOTO_W, G.PHOTO_H);
    state.album = G.saveAlbum(safeStorage(), G.addPhoto(state.album, c.toDataURL('image/jpeg', 0.6)));
    flash();
    ctx.toast('📷 Click!', `Photo saved (${state.album.length} of ${G.ALBUM_MAX}). Open it with the Photo Album.`);
  } catch { ctx.toast('📷 Oops', 'The photo did not work this time.'); }
}
function flash() {
  if (!flashEl) {
    flashEl = document.createElement('div');
    flashEl.style.cssText = 'position:fixed;inset:0;background:#fff;pointer-events:none;z-index:60;opacity:0;transition:opacity .3s';
    document.body.appendChild(flashEl);
  }
  flashEl.style.transition = 'none'; flashEl.style.opacity = '0.9';
  requestAnimationFrame(() => requestAnimationFrame(() => { flashEl.style.transition = 'opacity .4s'; flashEl.style.opacity = '0'; }));
}
function openAlbum() {
  if (!state.album.length) { ctx.toast('📖 Photo Album', 'It is empty. Take pictures with the Camera!'); return; }
  const resume = ctx.pauseFor();
  albumEl = document.createElement('div');
  albumEl.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(10,12,20,.92);color:#fff;overflow:auto;padding:16px;font-family:system-ui,sans-serif';
  const close = () => { document.removeEventListener('keydown', onKey, true); albumEl.remove(); albumEl = null; resume(); };
  const onKey = e => { if (e.key === 'Escape' || e.key === 'e' || e.key === 'E') { e.preventDefault(); e.stopPropagation(); close(); } };
  document.addEventListener('keydown', onKey, true);
  const draw = big => {
    albumEl.innerHTML = '';
    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:12px;align-items:center;margin-bottom:12px';
    bar.innerHTML = `<b style="font-size:20px">📖 Photo Album (${state.album.length}/${G.ALBUM_MAX})</b>`;
    const btn = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'font-size:16px;padding:6px 12px;border-radius:8px;border:0;cursor:pointer'; b.onclick = fn; bar.appendChild(b); };
    if (big !== null) btn('Delete this photo', () => { state.album.splice(big, 1); state.album = G.saveAlbum(safeStorage(), state.album); if (state.album.length) draw(null); else close(); });
    if (big !== null) btn('Back', () => draw(null));
    btn('Close', close);
    albumEl.appendChild(bar);
    const grid = document.createElement('div');
    grid.style.cssText = big === null ? 'display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px' : 'display:block';
    (big === null ? state.album.map((u, i) => [u, i]) : [[state.album[big], big]]).forEach(([u, i]) => {
      const img = document.createElement('img');
      img.src = u; img.style.cssText = big === null ? 'width:100%;border-radius:6px;cursor:pointer;image-rendering:auto' : 'max-width:100%;max-height:80vh;border-radius:6px';
      if (big === null) img.onclick = () => draw(i);
      grid.appendChild(img);
    });
    albumEl.appendChild(grid);
  };
  draw(null);
  document.body.appendChild(albumEl);
}

// ---------- megaphone: big chat text ----------
export function bigLine(line) {
  const text = G.bigText(line);
  if (!text) return;
  if (!bigEl) {
    bigEl = document.createElement('div');
    bigEl.style.cssText = 'position:fixed;left:0;right:0;top:18%;text-align:center;z-index:55;pointer-events:none;font:900 clamp(28px,7vw,72px)/1.1 system-ui,sans-serif;color:#fff;text-shadow:0 0 6px #000,3px 3px 0 #e0457b,-3px -3px 0 #3ab8ff;padding:0 16px;transition:opacity .5s';
    document.body.appendChild(bigEl);
  }
  const who = /^<([^>]+)>/.exec(line);
  bigEl.textContent = (who ? who[1] + ': ' : '') + text;
  bigEl.style.opacity = '1';
  state.bigT = G.BIG_SECONDS;
}

// ---------- boots, umbrella, skates, cloak, magnet (they work on their own) ----------
export const gravityMul = () => (hotbarHas(GI.GRAVITY_BOOTS) ? G.LOW_GRAVITY : 1);
export const jumpMul = () => (hotbarHas(GI.GRAVITY_BOOTS) ? G.GRAVITY_JUMP : 1);
export function walkMul() {
  if (!hotbarHas(GI.ICE_SKATES)) return 1;
  const b = ctx.body();
  const under = ctx.getBlock(Math.floor(b.pos.x), Math.floor(b.pos.y - 0.1), Math.floor(b.pos.z));
  return under === B.ICE || under === B.SNOW ? G.SKATE_ICE : G.SKATE_OTHER;
}
// No fall damage with the umbrella in hand, or in boots that float or fly.
export const noFall = () => held() === GI.UMBRELLA || hotbarHas(GI.GRAVITY_BOOTS) || hotbarHas(GI.ROCKET_BOOTS);
// After gravity is applied each frame: low gravity, rocket thrust and the umbrella's slow fall.
export function move(dt, gravity, space) {
  const body = ctx.body();
  if (ctx.player().flying) return;
  if (!body.onGround && hotbarHas(GI.GRAVITY_BOOTS)) body.vel.y += gravity * (1 - G.LOW_GRAVITY) * dt;
  if (hotbarHas(GI.ROCKET_BOOTS)) {
    const r = G.rocketStep(state.fuel, space, body.onGround, dt);
    state.fuel = r.fuel;
    if (r.vy !== null) { body.vel.y = r.vy; fxBurst(body.pos.x, body.pos.y, body.pos.z, 2, 0xff9a2a, 2, 0.4); }
  }
  if (held() === GI.UMBRELLA && !body.onGround && body.vel.y < G.UMBRELLA_FALL) body.vel.y = G.UMBRELLA_FALL;
}

// ---------- every frame ----------
let clock = 0, paintT = 0, lastDim = '';
export function update(dt) {
  clock += dt;
  for (const k of Object.keys(state.cd)) state.cd[k] = Math.max(0, state.cd[k] - dt);
  const body = ctx.body();
  if (hotbarHas(GI.INVIS_CLOAK)) ctx.player().invisT = Math.max(ctx.player().invisT, 0.3);
  if (hotbarHas(GI.ITEM_MAGNET)) pullItems(dt, body);
  if (state.scaleT > 0 && (state.scaleT -= dt) <= 0) { state.scaleLvl = 1; ctx.refreshSize(); ctx.toast('📏 Back to normal', 'You are your usual size again.'); }
  if (state.xrayT > 0) { state.xrayT -= dt; if (xrayMesh) xrayMesh.material.opacity = Math.min(0.9, state.xrayT * 1.5); if (state.xrayT <= 0) hideX(); }
  if (state.bigT > 0 && (state.bigT -= dt) <= 0 && bigEl) bigEl.style.opacity = '0';
  updateBubbles(dt, clock); updateCandy(dt); updatePortals(dt, clock);
  const dim = ctx.dimension();
  paintT += dt;
  if (dim !== lastDim) { lastDim = dim; syncPaint(); syncPortals(); }
  else if (paintT > 1) { paintT = 0; pruneAir(dim); }
  hud();
}
// Paint on a block that was broken goes away with it.
function pruneAir(dim) {
  const n = state.paint.length;
  state.paint = state.paint.filter(p => p.d !== dim || ctx.getBlock(p.x, p.y, p.z) !== 0);
  if (state.paint.length !== n) syncPaint();
}
function pullItems(dt, body) {
  for (const it of M.droppedItems()) {
    const b = it.body, dx = body.pos.x - b.pos.x, dy = body.pos.y + 0.6 - b.pos.y, dz = body.pos.z - b.pos.z;
    const d = Math.hypot(dx, dy, dz);
    if (d > G.MAGNET_RANGE || d < 0.3) continue;
    const k = G.MAGNET_SPEED / d;
    b.vel.set(dx * k, dy * k, dz * k);
  }
}
// A little line of status at the bottom: rocket fuel, portals, size.
function hud() {
  const bits = [];
  if (hotbarHas(GI.ROCKET_BOOTS) && state.fuel < G.ROCKET_FUEL - 0.05) bits.push(`🚀 ${Math.round(state.fuel / G.ROCKET_FUEL * 100)}%`);
  if (state.scaleT > 0) bits.push(`📏 ${state.scaleLvl === 0 ? 'Tiny' : 'Giant'} ${Math.ceil(state.scaleT)}s`);
  if (state.xrayT > 0) bits.push(`🥽 ${Math.ceil(state.xrayT)}s`);
  if (held() === GI.PAINTBRUSH) bits.push(`🎨 ${G.PAINT_NAMES[state.brushC]}`);
  if (!bits.length && !hudEl) return;
  if (!hudEl) {
    hudEl = document.createElement('div');
    hudEl.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:40;pointer-events:none;color:#fff;font:700 15px system-ui,sans-serif;text-shadow:0 0 4px #000,0 0 4px #000';
    document.body.appendChild(hudEl);
  }
  const text = bits.join('   ');
  if (hudEl.textContent !== text) hudEl.textContent = text;
}
