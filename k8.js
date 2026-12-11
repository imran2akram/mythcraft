// K8 Magic and powers: the game side (casting, potions, the Spell Table, cauldrons, circles, the Crystal Ball, wishing wells, fairy rings,
// brooms, gravity, shape-shifting, summoned spirits, the Time Travel dimension's animals). Rules and numbers are in k8logic.js.
// main.js calls init(ctx) and the functions marked "called by main"; modes.js uses carpet(), kit() and setCastListener().
import * as THREE from 'three';
import { getBlock, dimension, surfaceY } from './world.js';
import { B, blockColor } from './blocks.js';
import { I } from './items.js';
import { hostilesWithin, hitMob } from './mobs.js';
import { POWER_CAPS } from './balance.js';
import { K8_B } from './k8blocks.js';
import { K8_I, ELEMENTS, scrollId, runeElementOf, ELEMENT_ICONS } from './k8items.js';
import * as L from './k8logic.js';

let ctx = null;
let st = L.cleanState(null);
let circles = [];                                     // [{ dim, x, y, z }] of the Teleport Circles you placed
let cd = 0, gravT = 0, broom = false, shapeT = 0, animal = null, spirit = null, aura = { speed: 1, regen: 0, jump: 1 }, auraT = 0;
let onCircleT = 0, circleLock = false, listener = null, ballIdx = 0, ballEl = null, ballT = 0, hudEl = null, broomMesh = null, shapeMesh = null;
let ancientPets = [];                                 // Long Ago animals we summoned (removed when you leave)
let lastDim = 'overworld';

const sneaking = () => !!ctx.sneaking();
const creative = () => ctx.gamemode() === 'creative';
const key = (x, y, z) => L.siteKey(dimension(), x, y, z);

export function init(c) { ctx = c; }
export const setCastListener = fn => { listener = fn; };

// ---------- save (called by main) ----------
export function exportState() { return { ...st, circles: circles.map(c => [c.dim, c.x, c.y, c.z]) }; }
export function importState(d) {
  clear();
  st = L.cleanState(d);
  if (d && Array.isArray(d.circles)) circles = d.circles.slice(0, 200).filter(a => Array.isArray(a) && typeof a[0] === 'string' && a.slice(1, 4).every(Number.isInteger)).map(a => ({ dim: a[0], x: a[1], y: a[2], z: a[3] }));
}
export function clear() {
  st = L.cleanState(null); circles = []; cd = 0; gravT = 0; broom = false; shapeT = 0; animal = null; spirit = removeMesh(spirit); listener = null;
  aura = { speed: 1, regen: 0, jump: 1 }; onCircleT = 0; circleLock = false; hideBall();
  broomMesh = removeMesh(broomMesh); shapeMesh = removeMesh(shapeMesh); ancientPets = []; lastDim = 'overworld';
}
function removeMesh(m) { if (m && m.parent) m.parent.remove(m); return null; }
export const saveBest = ms => { if (st.bestCarpet == null || ms < st.bestCarpet) st.bestCarpet = ms; };

// ---------- casting ----------
function castScroll({ element, shape }) {
  if (ctx.fx.emped()) { ctx.toast('⚡ EMP!', 'Your magic is switched off for a moment.'); return; }
  if (cd > 0) return;
  const level = L.schoolLevel(st.schools[element]);
  if (!ctx.fx.useList(L.spellParts(element, shape, level))) return;
  cd = Math.max(L.SPELL_COOLDOWN, POWER_CAPS.cd);
  const before = L.schoolLevel(st.schools[element]);
  st.schools[element]++;
  const after = L.schoolLevel(st.schools[element]);
  if (after > before) ctx.toast(`${ELEMENT_ICONS[element]} School of ${element}: level ${after}!`, `Your ${element} spells are a little stronger now${after >= L.SCHOOL_MAX ? ' (the top level!)' : ''}.`);
  if (listener) listener({ element, shape, level, eye: ctx.eyePos(), dir: ctx.lookDir() });
}

// ---------- right-click with something in hand (called by main) ----------
export function useHeld(held) {
  const sc = L.scrollOf(held);
  if (sc) { castScroll(sc); return true; }
  const pot = L.K8_POTIONS[held];
  if (pot) { drink(held, pot); return true; }
  if (held === K8_I.BOOK_GRAVITY) {
    if (!creative()) ctx.consume();
    gravT = L.GRAVITY_SECONDS;
    ctx.toast('🪐 Gravity spell', `Low gravity for ${L.GRAVITY_SECONDS} seconds. Jump high!`);
    return true;
  }
  if (held === K8_I.BROOMSTICK) { toggleBroom(); return true; }
  return false;
}
export const isK8Item = id => id >= K8_I.SCROLL_FIRE_BOLT && id <= K8_I.BROOMSTICK;

function drink(id, pot) {
  if (!creative()) { ctx.consume(); ctx.addItem(I.GLASS_BOTTLE); }
  if (pot.key === 'invis') ctx.player.invisT = Math.max(ctx.player.invisT, pot.secs);
  else if (pot.key === 'shrink') ctx.setScale(0, pot.secs);
  else if (pot.key === 'growth') ctx.setScale(2, pot.secs);
  else if (pot.key === 'shape') {
    animal = L.pickAnimal(Math.random()); shapeT = pot.secs;
    shapeMesh = removeMesh(shapeMesh); shapeMesh = animalMesh(animal); ctx.scene.add(shapeMesh);
    ctx.toast(`🦊 You are a ${animal.name}!`, `${animal.text} (${pot.secs} seconds)`);
    return;
  }
  ctx.toast(`🧪 Potion of ${pot.name}`, pot.text);
}

// ---------- the Broomstick ----------
function toggleBroom() {
  broom = !broom;
  if (broom) {
    broomMesh = removeMesh(broomMesh);
    broomMesh = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.6), new THREE.MeshBasicMaterial({ color: 0x8a5a2a }));
    const brush = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.45), new THREE.MeshBasicMaterial({ color: 0xd8b04a }));
    brush.position.z = 0.95; broomMesh.add(stick, brush);
    ctx.scene.add(broomMesh);
    ctx.toast('🧹 Broomstick', 'You fly! Space goes up, Shift goes down. Right-click the broom again to land.');
  } else { broomMesh = removeMesh(broomMesh); ctx.toast('🧹 Landed', 'Welcome back down.'); }
}

// ---------- shape-shifting ----------
function animalMesh(a) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: a.color }), dark = new THREE.MeshBasicMaterial({ color: 0x222222 });
  const box = (w, h, d, x, y, z, m = mat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); };
  box(0.7, 0.5, 1.0, 0, 0.45, 0);                         // body
  box(0.5, 0.45, 0.5, 0, 0.7, -0.65);                     // head (the front is -z)
  box(0.1, 0.1, 0.05, -0.12, 0.78, -0.92, dark); box(0.1, 0.1, 0.05, 0.12, 0.78, -0.92, dark);
  if (a.ear > 0) { box(0.12, 0.2 + a.ear, 0.1, -0.15, 1.05 + a.ear / 2, -0.6); box(0.12, 0.2 + a.ear, 0.1, 0.15, 1.05 + a.ear / 2, -0.6); }
  box(0.15, 0.15, 0.4, 0, 0.55, 0.65);                    // tail
  for (const [x, z] of [[-0.25, -0.3], [0.25, -0.3], [-0.25, 0.3], [0.25, 0.3]]) box(0.15, 0.25, 0.15, x, 0.12, z);
  return g;
}

// ---------- blocks (called by main) ----------
// Right-click a block. Returns true when it was used.
export function useBlock(hit, id) {
  if (!hit) return false;
  if (id === K8_B.SPELL_TABLE) return useTable();
  if (id === K8_B.POTION_CAULDRON) return useCauldron(hit);
  if (id === K8_B.WISHING_WELL) return useWell(hit);
  if (id === K8_B.FAIRY_RING) return fairyGift(hit.x, hit.y, hit.z);
  if (id === K8_B.CRYSTAL_BALL) return useBall();
  if (id === K8_B.SUMMON_CIRCLE) return summon(hit);
  return false;
}
// A block was placed or broken (called by main's changeBlock): keep the list of Teleport Circles.
export function blockChanged(x, y, z, id) {
  const dim = dimension(), i = circles.findIndex(c => c.dim === dim && c.x === x && c.y === y && c.z === z);
  if (id === K8_B.TELEPORT_CIRCLE && i < 0) { circles.push({ dim, x, y, z }); if (circles.length > 200) circles.shift(); }
  else if (id !== K8_B.TELEPORT_CIRCLE && i >= 0) circles.splice(i, 1);
}

function useTable() {
  if (sneaking()) {
    st.shape = L.nextShape(st.shape);
    ctx.toast('📜 Spell Table', `Shape: ${st.shape}. Hold a rune and right-click to make a ${st.shape} scroll.`);
    return true;
  }
  const held = ctx.held(), e = held ? runeElementOf(held.id) : null;
  if (!e) { ctx.toast('📜 Spell Table', `Hold an element rune (fire, water, earth or air) and right-click. Shape: ${st.shape} (sneak + right-click to change). Each scroll needs a Magic Crystal too.`); return true; }
  if (!creative() && ctx.countItem(I.CRYSTAL) < L.TABLE_COST.crystal) { ctx.toast('📜 Spell Table', 'You need a Magic Crystal as well.'); return true; }
  if (!creative()) { ctx.consume(); ctx.takeItem(I.CRYSTAL); }
  if (!ctx.addItem(scrollId(e, st.shape))) { ctx.toast('📜 Spell Table', 'Your inventory is full.'); return true; }
  ctx.toast(`${ELEMENT_ICONS[e]} Spell Scroll`, `You made a ${L.spellName(e, st.shape)} scroll. Right-click it to cast!`);
  return true;
}

function useCauldron(hit) {
  const k = key(hit.x, hit.y, hit.z), c = st.brews[k], held = ctx.held();
  if (c) {
    if (!L.brewReady(c)) { ctx.toast('🧪 Potion Cauldron', `Bubbling... ${Math.ceil(c.t)} seconds to go.`); return true; }
    if (!ctx.addItem(c.out)) { ctx.toast('🧪 Potion Cauldron', 'Your inventory is full.'); return true; }
    delete st.brews[k];
    ctx.toast('🧪 Potion ready!', `You collected a ${L.BREWS.find(b => b.out === c.out).name} potion.`);
    return true;
  }
  const brew = held && L.brewFor(held.id);
  if (!brew) {
    ctx.toast('🧪 Potion Cauldron', `Hold an ingredient and right-click (you need a Glass Bottle): ${L.BREWS.map(b => `${b.name}`).join(', ')}. It takes ${L.BREW_SECONDS} seconds.`);
    return true;
  }
  if (!creative() && ctx.countItem(I.GLASS_BOTTLE) < 1) { ctx.toast('🧪 Potion Cauldron', 'You need a Glass Bottle too.'); return true; }
  if (!creative()) { ctx.consume(); ctx.takeItem(I.GLASS_BOTTLE); }
  st.brews[k] = { out: brew.out, t: L.BREW_SECONDS };
  ctx.toast('🧪 Brewing', `A ${brew.name} potion is bubbling. Come back in ${L.BREW_SECONDS} seconds.`);
  return true;
}

function useWell(hit) {
  const k = key(hit.x, hit.y, hit.z), day = ctx.day(), held = ctx.held();
  if (!held || held.id !== L.WELL_COIN) { ctx.toast('⛲ Wishing Well', 'Throw a Gold Ingot in (right-click with it) and make a wish. Once a day.'); return true; }
  if (!L.canUseToday(st.used, k, day)) { ctx.toast('⛲ Wishing Well', 'The well is quiet. Come back tomorrow for another wish.'); return true; }
  const [id, n] = L.wishPrize(day, hit.x, hit.y, hit.z);
  if (!creative()) ctx.consume();
  st.used = L.markUsed(st.used, k, day);
  for (let i = 0; i < n; i++) ctx.addItem(id);
  ctx.toast('⛲ Your wish came true!', `The well gave you ${n} ${ctx.itemName(id)}.`);
  return true;
}

function fairyGift(x, y, z) {
  const k = key(x, y, z), day = ctx.day();
  if (!L.canUseToday(st.used, k, day)) { ctx.toast('🍄 Fairy Ring', 'The fairies already gave you a gift today. Come back tomorrow.'); return true; }
  const [id, n] = L.fairyGift(day, x, y, z);
  st.used = L.markUsed(st.used, k, day);
  for (let i = 0; i < n; i++) ctx.addItem(id);
  ctx.toast('🧚 A fairy gift!', `You found ${n} ${ctx.itemName(id)} in the ring.`);
  return true;
}

// ---------- the Crystal Ball: a top-down picture of a place ----------
function useBall() {
  if (sneaking()) { ballIdx = (ballIdx + 1) % L.BALL_PLACES.length; ctx.toast('🔮 Crystal Ball', `Looking for: ${L.BALL_PLACES[ballIdx][1]}. Right-click to look.`); return true; }
  const [kind, name] = L.BALL_PLACES[ballIdx];
  const r = ctx.locate(kind);
  if (!r) { ctx.toast('🔮 Crystal Ball', `It cannot see a ${name} nearby. Sneak + right-click picks another place.`); return true; }
  showBall(r, name);
  return true;
}
function showBall(r, name) {
  hideBall();
  const n = L.BALL_SIZE, px = 7, c = document.createElement('canvas');
  c.width = c.height = n * px;
  const g = c.getContext('2d');
  for (let dz = 0; dz < n; dz++) for (let dx = 0; dx < n; dx++) {
    const x = r.x - (n >> 1) + dx, z = r.z - (n >> 1) + dz;
    let id = 0, y = 47;
    for (; y > 0; y--) { id = getBlock(x, y, z); if (id) break; }
    const col = id ? blockColor(id) : 0x000000, sh = 0.75 + y / 120;
    g.fillStyle = `rgb(${Math.min(255, ((col >> 16) & 255) * sh) | 0},${Math.min(255, ((col >> 8) & 255) * sh) | 0},${Math.min(255, (col & 255) * sh) | 0})`;
    g.fillRect(dx * px, dz * px, px, px);
  }
  g.strokeStyle = '#ff2a2a'; g.lineWidth = 2; const m = (n >> 1) * px + px / 2;
  g.beginPath(); g.moveTo(m - 9, m); g.lineTo(m + 9, m); g.moveTo(m, m - 9); g.lineTo(m, m + 9); g.stroke();
  ballEl = document.createElement('div');
  ballEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;padding:12px;border-radius:50%;background:radial-gradient(#5a3ab8,#1a0a3a);box-shadow:0 0 30px #b080ff;text-align:center;color:#fff;font:700 15px system-ui,sans-serif;pointer-events:none';
  c.style.cssText = 'border-radius:50%;display:block;image-rendering:pixelated';
  const p = ctx.player.body.pos, d = Math.round(Math.hypot(r.x - p.x, r.z - p.z));
  const t = document.createElement('div'); t.textContent = `🔮 ${name}: ${r.x}, ${r.z} (${d} blocks away)`;
  ballEl.append(c, t); document.body.appendChild(ballEl);
  ballT = L.BALL_SECONDS;
}
function hideBall() { if (ballEl && ballEl.parentNode) ballEl.parentNode.removeChild(ballEl); ballEl = null; ballT = 0; }

// ---------- the Summoning Circle: a friendly spirit for 60 seconds ----------
function summon(hit) {
  spirit = removeMesh(spirit);
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.5), mat); body.position.y = 0.4;
  const eye = new THREE.MeshBasicMaterial({ color: 0x2a2a6a });
  for (const x of [-0.12, 0.12]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.05), eye); e.position.set(x, 0.55, -0.26); g.add(e); }
  g.add(body); g.position.set(hit.x + 0.5, hit.y + 1.2, hit.z + 0.5);
  ctx.scene.add(g);
  spirit = g; g.userData = { t: L.SUMMON_SECONDS, zap: 1.5 };
  ctx.toast('👻 A friendly spirit!', `It follows you and zaps monsters for ${L.SUMMON_SECONDS} seconds.`);
  return true;
}
function updateSpirit(dt) {
  if (!spirit) return;
  const u = spirit.userData, p = ctx.player.body.pos;
  u.t -= dt; u.zap -= dt;
  const tx = p.x + 1.2, ty = p.y + 1.6 + Math.sin(performance.now() / 400) * 0.2, tz = p.z + 1.2;
  spirit.position.x += (tx - spirit.position.x) * Math.min(1, dt * 3); spirit.position.y += (ty - spirit.position.y) * Math.min(1, dt * 3); spirit.position.z += (tz - spirit.position.z) * Math.min(1, dt * 3);
  if (u.zap <= 0) {
    u.zap = 2.5;
    const foes = hostilesWithin(spirit.position, L.SUMMON_RANGE).filter(m => m);
    if (foes.length) hitMob(foes[0], Math.min(POWER_CAPS.dmg, L.SUMMON_HIT), spirit.position);
  }
  if (u.t <= 0) { spirit = removeMesh(spirit); ctx.toast('👻 The spirit fades', 'It waves goodbye.'); }
}

// ---------- every frame (called by main) ----------
export function update(dt) {
  if (!ctx) return;
  cd = Math.max(0, cd - dt);
  for (const b of Object.values(st.brews)) b.t = Math.max(0, b.t - dt);
  const p = ctx.player.body.pos, dim = dimension();
  if (gravT > 0 && (gravT -= dt) <= 0) ctx.toast('🪐 Gravity back', 'Your feet are heavy again.');
  if (shapeT > 0 && (shapeT -= dt) <= 0) { shapeMesh = removeMesh(shapeMesh); animal = null; ctx.toast('🦊 Back to you', 'You look like yourself again.'); }
  if (ctx.player.dead && broom) toggleBroom();
  if (ballT > 0 && (ballT -= dt) <= 0) hideBall();
  if (dim !== lastDim) { onDimension(lastDim, dim); lastDim = dim; }
  // rune stones: an aura, checked a few times a second
  auraT -= dt;
  if (auraT <= 0) { auraT = 0.4; aura = L.auraAt(getBlock, p.x, p.y, p.z); }
  if (aura.regen > 0) ctx.heal(aura.regen * dt);
  // fairy rings you step on, and teleport circles
  const feet = getBlock(Math.floor(p.x), Math.floor(p.y + 0.01), Math.floor(p.z));
  if (feet === K8_B.FAIRY_RING) { const x = Math.floor(p.x), y = Math.floor(p.y + 0.01), z = Math.floor(p.z); if (L.canUseToday(st.used, key(x, y, z), ctx.day())) fairyGift(x, y, z); }
  updateCircle(dt, feet, p);
  updateSpirit(dt);
  if (broomMesh) { broomMesh.position.set(p.x, p.y - 0.15, p.z); broomMesh.rotation.y = ctx.player.yaw; }
  if (shapeMesh) { shapeMesh.position.set(p.x, p.y, p.z); shapeMesh.rotation.y = ctx.player.yaw; }
  hud();
}
function updateCircle(dt, feet, p) {
  if (feet !== K8_B.TELEPORT_CIRCLE) { onCircleT = 0; circleLock = false; return; }
  if (circleLock) return;
  onCircleT += dt;
  if (onCircleT < L.CIRCLE_WAIT) return;
  const here = { dim: dimension(), x: Math.floor(p.x), y: Math.floor(p.y + 0.01), z: Math.floor(p.z) };
  circles = circles.filter(c => c.dim !== here.dim || getBlock(c.x, c.y, c.z) === K8_B.TELEPORT_CIRCLE);      // forget circles that were broken
  const to = L.circleTarget(circles, here);
  circleLock = true;
  if (!to) { ctx.toast('🌀 Teleport Circle', 'Place a second circle somewhere else, then stand on this one again.'); return; }
  ctx.tp(to.x + 0.5, to.y + 0.1, to.z + 0.5);
  ctx.toast('🌀 Whoosh!', 'You went through the magic circle.');
}
// Long Ago: friendly dinosaurs (the T-Rex and Triceratops pets, if the game has them); they go away when you leave.
function onDimension(from, to) {
  for (const pet of ancientPets) ctx.removePet(pet);
  ancientPets = [];
  if (to !== 'longago') return;
  const p = ctx.player.body.pos;
  L.LONGAGO_ANIMALS.forEach((kind, i) => {
    if (!ctx.hasPet(kind)) return;
    const x = Math.floor(p.x) + 6 + i * 4, z = Math.floor(p.z) + 4 - i * 6, pet = ctx.summonPet(kind, x + 0.5, surfaceY(x, z) + 1, z + 0.5);
    if (pet) ancientPets.push(pet);
  });
}

// ---------- movement multipliers (called by main) ----------
export const walkMul = () => (broom ? L.BROOM.speed : 1) * aura.speed * (animal && animal.trait === 'speed' ? L.TRAIT.speed : 1);
export const jumpMul = () => (gravT > 0 ? L.GRAVITY_JUMP : 1) * aura.jump * (animal && animal.trait === 'jump' ? L.TRAIT.jump : 1);
export const gravityMul = () => (gravT > 0 ? L.GRAVITY_MUL : 1);
export const noFall = () => broom || (animal && animal.trait === 'fall') || gravT > 0;
// On a broom you fly: Space goes up, Shift goes down, otherwise you hover.
export function move(dt, up, down) {
  if (!broom) return;
  ctx.player.body.vel.y = up ? L.BROOM.up : down ? L.BROOM.down : 0;
}

// ---------- the little status line ----------
function hud() {
  const bits = [];
  if (gravT > 0) bits.push(`🪐 ${Math.ceil(gravT)}s`);
  if (shapeT > 0 && animal) bits.push(`🦊 ${animal.name} ${Math.ceil(shapeT)}s`);
  if (broom) bits.push('🧹 flying');
  if (spirit) bits.push(`👻 ${Math.ceil(spirit.userData.t)}s`);
  if (aura.speed > 1 || aura.regen > 0 || aura.jump > 1) bits.push(`${aura.speed > 1 ? '💨' : ''}${aura.regen > 0 ? '💗' : ''}${aura.jump > 1 ? '🦘' : ''} rune`);
  const h = ctx.held();
  const sc = h && L.scrollOf(h.id);
  if (sc) bits.push(`${ELEMENT_ICONS[sc.element]} school ${L.schoolLevel(st.schools[sc.element])}${cd > 0 ? ` · ${cd.toFixed(1)}s` : ''}`);
  if (!bits.length && !hudEl) return;
  if (!hudEl) {
    hudEl = document.createElement('div');
    hudEl.style.cssText = 'position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:40;pointer-events:none;color:#fff;font:700 15px system-ui,sans-serif;text-shadow:0 0 4px #000,0 0 4px #000';
    document.body.appendChild(hudEl);
  }
  hudEl.textContent = bits.join('  ');
}

// ---------- for modes.js ----------
export function carpet() {
  const p = ctx.player.body.pos;
  ctx.summonPet('magic_carpet', p.x + 1.5, p.y + 0.5, p.z);
}
// Four scrolls for a Wizard Duel (one of each shape; the duel gives them for free).
export function duelKit() {
  const want = [scrollId('fire', 'bolt'), scrollId('water', 'wave'), scrollId('earth', 'ring'), scrollId('air', 'shield')];
  for (const id of want) if (ctx.countItem(id) < 1) ctx.addItem(id);
}
export const schoolsState = () => ({ ...st.schools });
export const _test = { get st() { return st; } };
export { ELEMENTS };
