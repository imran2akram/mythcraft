// The game side of the Legends update: waking the Ice Dragon, pirate crews and cannons, the goblin's gem shop,
// ghosts' jokes, the Giant Slime, the Moon (sky, Earth, low gravity) and the loot chests. main.js calls these.
// The rules live in legends.js, moon.js and legendmobs.js; this file only connects them to the running game.
import * as THREE from 'three';
import { B } from './blocks.js';
import { I, itemIcon, itemName } from './items.js';
import { findLegend, legendsWithin, legendChestAt, findMoonBaseNear, dimension, getBlock, mythChestAt } from './world.js';
import { mythLoot, MYTH_CHEST_TITLE } from './mythloot.js';
import { LEGEND_NAMES } from './legends.js';
import { MOON_GRAVITY } from './moon.js';
export { MOON_GRAVITY };
import { BREATH, ghostSay, GOBLIN_LINES, GEM_PRICES } from './legendmobs.js';
import { fxSpawn } from './fx.js';
import { launchFireball, spawnMob, bossStatus, raycastMobs, mobsOfKey } from './mobs.js';
import * as Modes from './modes.js';

const state = { done: [] };                 // beaten lairs and ships, saved with the world: "ice_dragon:12,34"
let ctx = null;
const fights = new Set();                   // boss fights started from a lair or ship this session
const woken = new Set();                    // sites already woken this session
const seen = new Set();                     // sites already announced this session
let frostSlowT = 0, frostHurtT = 0, frostWaterT = 0;
let checkT = 0, cannonT = 0, creakT = 0;
let earth = null;

// ctx: scene, player, toast, chat, addItem, countItem, takeItem, hurt(n), changeBlock, rebuild, lootMul, peaceful
export function init(c) { ctx = c; }
export const siteKey = (kind, s) => `${kind}:${s.x},${s.z}`;
export function exportState() { return { done: state.done.slice() }; }
export function importState(o) {
  state.done = o && Array.isArray(o.done) ? o.done.filter(k => typeof k === 'string').slice(0, 500) : [];
  resetSession();
}
export function resetSession() { fights.clear(); woken.clear(); frostSlowT = 0; }
const isDone = key => state.done.includes(key);
const markDone = key => { if (!isDone(key)) state.done.push(key); };

// While the Ice Dragon's breath has you, you walk slowly.
export const slowMul = () => (frostSlowT > 0 ? 0.45 : 1);

// ---------- what each loot chest holds ----------
const roll = (x, y, z, n) => { const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + n * 4.1) * 43758.5453; return h - Math.floor(h); };
function chestLoot(kind, x, y, z) {
  const r = n => roll(x, y, z, n);
  switch (kind) {
    case 'ice_dragon': return [[I.DIAMOND, 3 + Math.floor(r(1) * 4)], [I.IRON_INGOT, 4 + Math.floor(r(2) * 5)], [B.PACKED_ICE, 12], [I.ICE_WAND, 1]];
    case 'pirate_ship': return [[I.GOLD_INGOT, 8 + Math.floor(r(1) * 7)], [I.DIAMOND, 2 + Math.floor(r(2) * 3)], [B.GOLD_BLOCK, 2], [I.GOLDEN_APPLE, 1], [I.CRYSTAL, 1]];
    case 'haunted_house': return [[I.CRYSTAL, 2], [I.DIAMOND, 3], [I.AMETHYST_SHARD, 6], [I.BOOK_NIGHT, 1], [I.PHOENIX_FEATHER, 1]];
    case 'slime_arena': return [[I.SLIMEBALL, 12], [I.DIAMOND, 2], [B.SLIME_BLOCK, 2], [I.IRON_INGOT, 6]];
    default: return [[I.MOON_CHEESE, 6], [I.IRON_INGOT, 8], [I.DIAMOND, 2], [I.CRYSTAL, 1], [B.MOON_PANEL, 8]];     // the Moon Base
  }
}
const CHEST_TITLE = { ice_dragon: '🧰 The Ice Dragon\'s hoard!', pirate_ship: '🏴‍☠️ Pirate treasure!', haunted_house: '🔮 The secret room!', slime_arena: '🧰 Slime arena chest!', moon_base: '🌙 Moon Base supplies!' };

function moonChestAt(x, y, z) {
  if (dimension() !== 'moon') return false;
  const b = findMoonBaseNear(x, z);
  return !!b && b.chest.x === x && b.chest.y === y && b.chest.z === z;
}

// Right click a chest: if it belongs to one of the Legends places, give its loot and return true.
export function useBlock(hit, id) {
  if (id !== B.LAIR_CHEST && id !== B.MYTHIC_CHEST) return false;
  const { x, y, z } = hit;
  let kind = null;
  if (dimension() === 'overworld') { const f = legendChestAt(x, y, z); kind = f && f.kind; }
  else if (moonChestAt(x, y, z)) kind = 'moon_base';
  const myth = kind ? null : mythChestAt(x, y, z);         // a Mythcraft place (mythplaces.js): its own loot and title
  if (!kind && !myth) return false;
  const loot = myth ? mythLoot(myth.kind, x, y, z) : chestLoot(kind, x, y, z);
  for (const [item, n] of loot) for (let i = 0; i < n * Math.round(ctx.lootMul()); i++) ctx.addItem(item);
  ctx.changeBlock(x, y, z, B.CHEST);
  ctx.rebuild();
  ctx.toast(myth ? MYTH_CHEST_TITLE[myth.kind] : CHEST_TITLE[kind], 'Found ' + loot.map(([item, n]) => `${n} ${itemName(item)}`).join(', ') + '.');
  return true;
}

// ---------- killing things ----------
const BOSS_LOOT = {
  ice_dragon: [[I.DIAMOND, 6], [I.IRON_INGOT, 6], [I.ICE_DRAGON_SCALE, 1]],
  pirate_captain: [[I.GOLD_INGOT, 10], [I.DIAMOND, 2]],
  giant_slime: [[I.SLIMEBALL, 14], [I.SLIME_CROWN, 1]],
};
const FIGHT_KEY = { ice_dragon: 'ice_dragon', pirate_captain: 'pirate_ship', giant_slime: 'slime_arena' };
const FIGHT_TEXT = { ice_dragon: '🏆 The Ice Dragon is defeated!', pirate_captain: '🏆 The Pirate Captain is defeated!', giant_slime: '🏆 The Giant Slime is defeated!' };
const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

// The kill listener calls this with the mob's key. Returns true if it was one of ours.
export function onKill(key) {
  const loot = BOSS_LOOT[key] ? BOSS_LOOT[key].map(([id, n]) => [id, n]) : [];
  if (key === 'giant_slime') loot[0][1] += randInt(0, 8);            // lots of slimeballs
  if (key === 'slime_medium') loot.push([I.SLIMEBALL, randInt(1, 3)]);
  if (key === 'slime_small') loot.push([I.SLIMEBALL, randInt(0, 2)]);
  if ((key === 'pirate_zombie' || key === 'pirate_skeleton') && Math.random() < 0.35) loot.push([I.GOLD_INGOT, 1]);
  if (key === 'alien' && Math.random() < 0.25) loot.push([I.MOON_CHEESE, 1]);
  if (!loot.length) return false;
  for (const [id, n] of loot) for (let i = 0; i < n; i++) ctx.addItem(id);
  if (BOSS_LOOT[key]) {
    const f = [...fights].find(k => k.startsWith(key + '@'));
    if (f) { fights.delete(f); markDone(f.split('@')[1]); ctx.save(); }
    ctx.toast(FIGHT_TEXT[key], 'Loot: ' + loot.map(([id, n]) => `${n} ${itemName(id)}`).join(', ') + '.');
  }
  return true;
}

// ---------- the Ice Dragon's frost breath ----------
export function onFrost(o, dir, range, dt) {
  const p = ctx.player.body.pos;
  for (let k = 0; k < 6; k++) {            // a cone of icy specks
    const t = 1 + Math.random() * (range - 1), sp = t * 0.16;
    fxSpawn(o.x + dir.x * t + (Math.random() - 0.5) * sp, o.y + dir.y * t + (Math.random() - 0.5) * sp, o.z + dir.z * t + (Math.random() - 0.5) * sp,
      dir.x * 5, dir.y * 5, dir.z * 5, [0xffffff, 0xcfeaff, 0x8fe0ff][k % 3], 0.5, 0);
  }
  const dx = p.x - o.x, dy = p.y + 0.9 - o.y, dz = p.z - o.z, d = Math.hypot(dx, dy, dz) || 1;
  if (d < range && (dx * dir.x + dy * dir.y + dz * dir.z) / d >= BREATH.cos) {
    frostSlowT = 2.5;
    frostHurtT -= dt;
    if (frostHurtT <= 0) { frostHurtT = 0.5; ctx.hurt(2); }
  }
  frostWaterT -= dt;                       // water in the cone freezes into ice
  if (frostWaterT <= 0) {
    frostWaterT = 0.2;
    let changed = false;
    for (let t = 2; t <= range; t += 2) {
      const cx = Math.floor(o.x + dir.x * t), cy = Math.floor(o.y + dir.y * t), cz = Math.floor(o.z + dir.z * t);
      for (let ax = -1; ax <= 1; ax++) for (let ay = -1; ay <= 0; ay++) for (let az = -1; az <= 1; az++) {
        if (getBlock(cx + ax, cy + ay, cz + az) === B.WATER) { ctx.changeBlock(cx + ax, cy + ay, cz + az, B.ICE); changed = true; }
      }
    }
    if (changed) ctx.rebuild();
  }
}

// A cannonball lands: a small puff and no broken blocks.
export function onBallLand(pos) {
  for (let k = 0; k < 14; k++) {
    const a = Math.random() * Math.PI * 2, s = Math.random() * 3;
    fxSpawn(pos.x, pos.y, pos.z, Math.cos(a) * s, 1 + Math.random() * 2, Math.sin(a) * s, k % 2 ? 0x888890 : 0xff9a2a, 0.6, 6);
  }
}

// ---------- friendly mobs: right click ----------
const ghostAsked = new WeakMap();           // mob -> how many times it was asked
const riddleAnswers = new WeakMap();        // mob -> { answer, until }
let goblinSay = 0;
// Right click while looking at a goblin or a ghost (and nothing is in the way). Returns true if it did something.
export function useMob(eye, dir, blockT) {
  const hit = raycastMobs(eye, dir, 5);
  if (!hit || hit.t > blockT || !hit.mob.def.talk) return false;
  const m = hit.mob;
  if (m.def.talk === 'goblin') { openGoblinShop(); return true; }
  const pending = riddleAnswers.get(m);
  if (pending && performance.now() < pending.until) {
    riddleAnswers.delete(m);
    ctx.toast('👻 The answer is...', pending.answer);
    return true;
  }
  const n = ghostAsked.get(m) || 0;
  ghostAsked.set(m, n + 1);
  const say = ghostSay(n);
  ctx.toast(say.title, say.answer ? say.text + ' (Right click me again for the answer!)' : say.text);
  if (say.answer) riddleAnswers.set(m, { answer: say.answer, until: performance.now() + 15000 });
  return true;
}

// ---------- the goblin's gem shop ----------
const gemId = key => (I[key] !== undefined ? I[key] : B[key]);        // DIAMOND is both an item and the ore block: the item is the gem
const el = id => document.getElementById(id);
const iconOf = id => itemIcon(id).toDataURL();

// Coins if the coin system is there, otherwise diamonds (a diamond is worth 25 coins).
const money = {
  coins: () => Modes.hasCoins(),
  have: () => (Modes.hasCoins() ? Modes.coins() : ctx.countItem(I.DIAMOND)),
  label: () => (Modes.hasCoins() ? '🪙' : '💎'),
  price: c => (Modes.hasCoins() ? c : Math.max(1, Math.round(c / 25))),
  pay: n => { if (Modes.hasCoins()) return Modes.spendCoins(n); if (ctx.countItem(I.DIAMOND) < n) return false; for (let i = 0; i < n; i++) ctx.takeItem(I.DIAMOND); return true; },
  earn: n => { if (Modes.hasCoins()) Modes.giveCoins(n); else for (let i = 0; i < n; i++) ctx.addItem(I.DIAMOND); },
};

export function sellGem(key) {
  const row = GEM_PRICES.find(g => g.key === key), id = row && gemId(key);
  if (!row || !ctx.takeItem(id)) return `You have no ${row ? itemName(id) : 'gem'} to sell.`;
  money.earn(money.price(row.sell));
  return `Sold 1 ${itemName(id)} for ${money.price(row.sell)} ${money.label()}!`;
}
export function buyGem(key) {
  const row = GEM_PRICES.find(g => g.key === key), id = row && gemId(key);
  if (!row || !row.buy) return 'The goblin does not sell that.';
  if (!money.pay(money.price(row.buy))) return `You need ${money.price(row.buy)} ${money.label()}.`;
  if (!ctx.addItem(id)) { money.earn(money.price(row.buy)); return 'Your bag is full.'; }
  return `Bought 1 ${itemName(id)}!`;
}

function renderGoblin(msg) {
  const panel = el('shopPanel');
  panel.querySelector('h2').textContent = '💎 Goblin Gem Shop';
  el('shopCoins').textContent = money.coins() ? `🪙 ${money.have()} coins` : `💎 ${money.have()} diamonds (no coins in this world)`;
  el('shopMsg').textContent = msg || GOBLIN_LINES[goblinSay++ % GOBLIN_LINES.length];
  const list = el('shopList');
  list.innerHTML = '';
  const addRow = (id, text, btnText, enabled, action) => {
    const row = document.createElement('div');
    row.className = 'shop-row';
    row.innerHTML = '<img alt=""><span></span><button type="button"></button>';
    row.children[0].src = iconOf(id);
    row.children[1].textContent = text;
    const btn = row.children[2];
    btn.textContent = btnText;
    btn.disabled = !enabled;
    btn.addEventListener('click', e => { e.stopPropagation(); renderGoblin(action()); });
    list.appendChild(row);
  };
  for (const g of GEM_PRICES) {
    const id = gemId(g.key), have = ctx.countItem(id);
    addRow(id, `Sell ${itemName(id)} (you have ${have})`, `+${money.price(g.sell)} ${money.label()}`, have > 0, () => sellGem(g.key));
  }
  for (const g of GEM_PRICES) {
    if (!g.buy) continue;
    const id = gemId(g.key);
    addRow(id, `Buy ${itemName(id)}`, `${money.price(g.buy)} ${money.label()}`, money.have() >= money.price(g.buy), () => buyGem(g.key));
  }
  panel.hidden = false;
}
export function openGoblinShop() {
  try { document.exitPointerLock(); } catch (e) { /* not locked */ }
  renderGoblin('');
}

// ---------- waking things up ----------
const posOf = o => ({ x: o.x + 0.5, y: o.y, z: o.z + 0.5 });
function spawnCrew(ship) {
  const key = siteKey('pirate_ship', ship);
  woken.add(key);
  ship.crew.forEach((c, i) => spawnMob(ctx.scene, i % 2 ? 'pirate_skeleton' : 'pirate_zombie', posOf(c)));
  if (!isDone(key)) {
    spawnMob(ctx.scene, 'pirate_captain', posOf(ship.captain));
    fights.add(`pirate_captain@${key}`);
  }
  ctx.toast('🏴‍☠️ Pirates!', 'A pirate ship! Beat the captain and look for treasure in the hold (the hatch is in the deck). Watch out for the cannons!');
}

function nearbyChecks(dt) {
  checkT -= dt;
  if (checkT > 0) return;
  checkT = 1;
  const p = ctx.player.body.pos, peaceful = ctx.peaceful();
  for (const [kind, r] of [['ice_dragon', 30], ['pirate_ship', 45], ['goblin_shop', 32], ['haunted_house', 36], ['slime_arena', 20]]) {
    for (const s of legendsWithin(kind, p.x, p.z, r)) {
      const key = siteKey(kind, s);
      if (!seen.has(key) && Math.hypot(s.x - p.x, s.z - p.z) < 18) { seen.add(key); ctx.toast(`✨ ${LEGEND_NAMES[kind]}`, 'You found something legendary!'); }
      if (kind === 'ice_dragon' && !woken.has(key) && !isDone(key) && !peaceful && !bossStatus()) {
        woken.add(key); fights.add(`ice_dragon@${key}`);
        spawnMob(ctx.scene, 'ice_dragon', s.spawn);
        ctx.toast('🐉 The Ice Dragon!', 'It has 400 health and breathes freezing frost that slows you down. Stay on the move!');
      } else if (kind === 'pirate_ship' && !woken.has(key) && !peaceful) spawnCrew(s);
      else if (kind === 'slime_arena' && !woken.has(key) && !isDone(key) && !peaceful && !bossStatus() && Math.hypot(s.x - p.x, s.z - p.z) < 18) {
        woken.add(key); fights.add(`giant_slime@${key}`);
        spawnMob(ctx.scene, 'giant_slime', s.boss);
        ctx.toast('🟢 The Giant Slime!', 'It is huge (240 health) and splits in two every time it dies, down to small slimes.');
      } else if (kind === 'goblin_shop' && !mobsOfKey('goblin').some(m => Math.hypot(m.pos.x - s.goblin.x, m.pos.z - s.goblin.z) < 8)) {
        spawnMob(ctx.scene, 'goblin', posOf(s.goblin));
      } else if (kind === 'haunted_house') {
        const have = mobsOfKey('ghost').filter(m => Math.hypot(m.pos.x - s.x, m.pos.z - s.z) < 16).length;
        for (let i = have; i < Math.min(3, s.ghosts.length); i++) spawnMob(ctx.scene, 'ghost', s.ghosts[i]);
      }
    }
  }
}

// Cannons shoot at the player from up to 32 blocks away, every few seconds, and only while the cannon block is still there.
function cannons(dt) {
  cannonT -= dt;
  if (cannonT > 0) return;
  cannonT = 0.5;
  if (ctx.peaceful()) return;
  const p = ctx.player.body.pos;
  for (const ship of legendsWithin('pirate_ship', p.x, p.z, 34)) {
    const live = ship.cannons.filter(c => getBlock(c.x, c.y, c.z) === B.SHIP_CANNON && Math.hypot(c.x - p.x, c.z - p.z) < 32 && Math.hypot(c.x - p.x, c.z - p.z) > 3);
    if (!live.length) continue;
    live.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    const c = live[0];
    const from = new THREE.Vector3(c.x + 0.5 + c.out[0] * 1.2, c.y + 0.6, c.z + 0.5 + c.out[1] * 1.2);
    const speed = 17, g = 9;
    const dx = p.x - from.x, dy = p.y + 0.9 - from.y, dz = p.z - from.z, flat = Math.hypot(dx, dz) || 1, t = flat / speed;
    const vel = new THREE.Vector3(dx / t, dy / t + 0.5 * g * t, dz / t);
    launchFireball(ctx.scene, from, vel, { size: 0.5, dmg: 4, g, ball: true });
    onBallLand(from);                       // the muzzle puff
    cannonT = 3.5;
    return;
  }
  cannonT = 1;
}

// A creaky floor: walking on dark planks sometimes creaks (and plays a little sound).
let audio = null;
function creak() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(140 + Math.random() * 40, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.25);
    g.gain.setValueAtTime(0.04, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t + 0.3);
  } catch (e) { /* no sound: fine */ }
}
function floors(dt) {
  creakT -= dt;
  const p = ctx.player.body.pos;
  if (creakT > 0 || !ctx.player.body.onGround || !(ctx.player.frameWalk > 0)) return;
  if (getBlock(Math.floor(p.x), Math.floor(p.y - 0.1), Math.floor(p.z)) !== B.DARK_PLANKS) return;
  creakT = 0.5 + Math.random() * 0.6;
  if (Math.random() < 0.55) creak();
}

// ---------- the Slime Crown: a cosmetic worn in third person while it is in your bag ----------
function syncCrown() {
  const head = ctx.playerModel() && ctx.playerModel().group.children[0];
  if (!head) return;
  const has = ctx.countItem(I.SLIME_CROWN) > 0;
  if (has && !head.userData.slimeCrown) {
    const g = new THREE.Group();
    const m = new THREE.MeshLambertMaterial({ color: 0x7ed957 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.56), m); base.position.y = 0.55;
    g.add(base);
    for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.1), new THREE.MeshLambertMaterial({ color: 0xffe566 }));
      tip.position.set(x, 0.67, z); g.add(tip);
    }
    head.add(g);
    head.userData.slimeCrown = g;
  } else if (!has && head.userData.slimeCrown) {
    head.remove(head.userData.slimeCrown);
    head.userData.slimeCrown = null;
  }
}

// ---------- the Moon's sky: stars and the Earth ----------
function makeEarth() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#2a6fd8'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#3fae5a';
  for (const [x, y, w, h] of [[10, 14, 26, 16], [24, 34, 14, 20], [56, 10, 30, 14], [66, 30, 18, 22], [96, 38, 22, 12], [100, 12, 14, 10]]) g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,.8)';
  for (const [x, y, w] of [[4, 8, 30], [40, 26, 26], [72, 4, 28], [90, 44, 30], [14, 50, 24], [108, 22, 18]]) g.fillRect(x, y, w, 4);
  g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, 128, 5); g.fillRect(0, 59, 128, 5);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
}
export function initSky(scene) { earth = makeEarth(); scene.add(earth); }
const EARTH_DIR = new THREE.Vector3(-0.55, 0.5, -0.67).normalize();
// Call every frame: shows the big blue-green Earth in the Moon's sky (and hides it everywhere else).
export function updateSky(camera, dt) {
  if (!earth) return;
  const on = dimension() === 'moon';
  earth.visible = on;
  if (!on) return;
  const dist = camera.far * 0.8;
  earth.position.copy(camera.position).addScaledVector(EARTH_DIR, dist);
  earth.scale.setScalar(dist * 0.14);
  earth.rotation.y += dt * 0.05;
}

// ---------- every frame ----------
export function update(dt) {
  frostSlowT = Math.max(0, frostSlowT - dt);
  if (ctx.player.dead) return;
  syncCrown();
  if (dimension() !== 'overworld') return;
  nearbyChecks(dt);
  cannons(dt);
  floors(dt);
}

// ---------- /locate ----------
// A place to /tp to for a legend kind (or the Moon Base). `dim` is the dimension you are in.
export function locate(kind, x, z) {
  if (kind === 'moon_base') {
    const b = findMoonBaseNear(x, z);
    return b ? { x: b.x, y: b.y + 1, z: b.z } : null;
  }
  const s = findLegend(kind, x, z);
  return s ? { x: s.loc.x, y: s.loc.y, z: s.loc.z } : null;
}
