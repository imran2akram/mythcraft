// The game side of the structures: villagers and trading, golems, raiders, outposts, raids and Hero of the Village,
// guardians and Mining Fatigue, the Wandering Trader and her llamas, treasure maps, loot chests, vaults and trial keys,
// the temple traps. main.js calls `init`, `tick` and a few hooks; everything else lives here.
// Pure rules (trades, raid waves, loot, hints) are in structlogic.js; the world shapes are in structures.js.
import { B, UNBREAKABLE } from './blocks.js';
import { I, itemName } from './items.js';
import { getBlock, standableAt, surfaceY, findStructure, structuresNear, structureAround } from './world.js';
import { spawnMob, mobList, raycastMobs, hostilesWithin, setStructAI, hitMob } from './mobs.js';
import { spawnPet, petsOfKind, removePetNow } from './pets.js';
import { fxBurst, fxSpawn } from './fx.js';
import { FOODS } from './survival.js';
import { structAI, sxState } from './structmobs.js';
import { villagerKey } from './structmobdefs.js';
import { LOOT_CHESTS } from './structblocks.js';
import * as L from './structlogic.js';
import * as UI from './structui.js';
import * as MCU from './mcui.js';

// ---------- what main.js asks for ----------
// Pickaxe tier each new block needs (3 = iron pickaxe), what breaking gives, and XP.
export const NEEDS = { [B.EMERALD_ORE]: 3, [B.PRISM_BRICKS]: 1, [B.MOSSY_COBBLE]: 1, [B.IRON_BLOCK]: 2, [B.EMERALD_BLOCK]: 3, [B.ARROW_DISPENSER]: 1, [B.BELL]: 1 };
UNBREAKABLE.add(B.VAULT);                          // a vault only opens with a key
Object.assign(FOODS, { [I.GOLDEN_CARROT]: 6 });
export function dropOf(id) {
  if (LOOT_CHESTS.has(id)) return B.CHEST;
  switch (id) {
    case B.EMERALD_ORE: return I.EMERALD;
    case B.PATH: return B.DIRT;
    case B.COBWEB: return I.STRING;
    case B.VAULT: return 0;
    default: return undefined;
  }
}
export const xpFor = id => (id === B.EMERALD_ORE ? 4 : 0);
export const isOre = id => id === B.EMERALD_ORE;

// ---------- state ----------
let ctx = null;                       // what main.js gives us (see init)
const st = { omen: false, heroUntil: 0, vaults: [], cleared: [], won: 0 };      // saved
let shops = new Map();                // villager id -> shop (restocks each day; rebuilt each session)
let dead = new Set();                 // ids of structure mobs killed (for outposts, mansions, monuments)
let deadAt = new Map();               // villagers and golems: when they died, so they come back later
let raid = null;                      // the raid in progress
let trader = null;                    // { mob, llamas, left } while a Wandering Trader is around
let traderCd = 120, fastT = 0, slowT = 0, scanT = 0.5, spiderT = 5, llamaT = 0;
let trap = null, wireCd = 0, hideT = 0, clock = 0, dayNow = 0, arrived = '';
const siteIds = new Map();            // site key -> the ids of its defenders, for "cleared"
const known = new Set();              // villagers and golems that have been in the world (one that vanishes died: it returns later)

export function init(c) {
  ctx = c;
  sxState.scene = c.scene;
  sxState.onFatigue = () => c.toast('⛏️ Mining Fatigue!', `The Elder Guardian's curse: mining is slower for ${L.FATIGUE_SECONDS} seconds.`);
  setStructAI(structAI);
}
export function reset() {
  Object.assign(st, { omen: false, heroUntil: 0, vaults: [], cleared: [], won: 0 });
  shops = new Map(); dead = new Set(); deadAt = new Map(); raid = null; trader = null; siteIds.clear(); known.clear();
  traderCd = 120; trap = null; hideT = 0; sxState.fatigue = 0; sxState.raidOn = false; arrived = '';
  UI.setRaidBar(null); UI.setStatus([]);
}
export const exportState = () => ({ omen: st.omen, hero: st.heroUntil, vaults: st.vaults.slice(), cleared: st.cleared.slice(), won: st.won });
export function importState(s) {
  reset();
  if (!s || typeof s !== 'object') return;
  st.omen = !!s.omen;
  st.heroUntil = Number.isFinite(s.hero) ? s.hero : 0;
  st.vaults = Array.isArray(s.vaults) ? s.vaults.filter(v => typeof v === 'string') : [];
  st.cleared = Array.isArray(s.cleared) ? s.cleared.filter(v => typeof v === 'string') : [];
  st.won = Number.isInteger(s.won) ? s.won : 0;
}
export const stateOf = () => st;
export function giveOmen() { st.omen = true; }                 // /raid command (cheats)
export const mapExtra = (x, z) => makeMapExtra(x, z);

const heroNow = () => L.heroActive(st.heroUntil, dayNow);
export const mineMul = () => L.fatigueMul(sxState.fatigue);

// ---------- small helpers ----------
const rnd = Math.random;
const chestRoll = (x, y, z, n) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y + n, 668265263) ^ Math.imul(z, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const near2 = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) <= r;
const present = () => { const m = new Map(); for (const o of mobList()) if (o.sxId && o.hp > 0) m.set(o.sxId, o); return m; };
function surface(x, z) { const y = surfaceY(x, z); return getBlock(x, y + 1, z) === 0 ? y + 1 : -1; }
function spawnAt(key, x, y, z, id, extra = {}) {
  const m = spawnMob(ctx.scene, key, { x, y, z }, {});
  if (!m) return null;
  if (id) m.sxId = id;
  Object.assign(m, extra);
  return m;
}

// ---------- loot chests, vaults and the bell ----------
function makeMapExtra(x, z) {
  const t = findStructure('treasure', x, z);
  return t ? { mid: `t${t.cx},${t.cz}`, tx: t.cx, tz: t.cz } : null;
}
function giveLoot(loot, x, z) {
  for (const [id, n, extra] of loot) {
    if (extra && extra.map) {
      const e = makeMapExtra(x, z);
      if (e) ctx.addItem(id, e);
      continue;
    }
    for (let i = 0; i < n * Math.round(ctx.lootMul()); i++) ctx.addItem(id, extra && extra.ench ? { ench: { ...extra.ench } } : undefined);
  }
}
const describe = loot => loot.map(([id, n]) => `${n > 1 ? n + ' ' : ''}${itemName(id)}`).join(', ');
const CHEST_TITLE = {
  village: '🧰 Village chest!', ship: '🧰 Shipwreck treasure!', temple: '🧰 Temple treasure!', mansion: '🧰 Mansion chest!',
  mine: '🧰 Mineshaft chest!', outpost: '🧰 Outpost chest!', buried: '🏴‍☠️ Buried treasure!', monument: '🧰 Monument treasure!',
};

function openLoot(x, y, z, id) {
  const kind = L.chestKind(id);
  const loot = L.lootFor(kind, n => chestRoll(x, y, z, n));
  if (['temple', 'mansion', 'buried', 'ship'].includes(kind) && chestRoll(x, y, z, 10) < MCU.BOOK_LOOT_CHANCE) loot.push(MCU.lootBook(n => chestRoll(x, y, z, n)));      // an Enchanted Book, sometimes
  giveLoot(loot, x, z);
  ctx.changeBlock(x, y, z, B.CHEST);
  ctx.rebuildMesh();
  if (ctx.treasureFound) ctx.treasureFound(kind);
  ctx.toast(CHEST_TITLE[kind], 'Found ' + describe(loot) + '.');
  fxBurst(x + 0.5, y + 1, z + 0.5, 10, 0xffe060, 3, 0.8);
}

function openVault(x, y, z) {
  const have = ctx.count(I.TRIAL_KEY) > 0;
  const r = L.tryVault(st.vaults, x, y, z, have);
  if (!r.ok) { ctx.toast('🔒 Vault', r.reason); return; }
  ctx.take(I.TRIAL_KEY, 1);
  st.vaults.push(r.key);
  if (ctx.treasureFound) ctx.treasureFound('vault');
  const loot = L.lootFor('vault', n => chestRoll(x, y, z, n));
  giveLoot(loot, x, z);
  ctx.toast('🗝️ Vault opened!', 'Found ' + describe(loot) + '.');
  fxBurst(x + 0.5, y + 1.2, z + 0.5, 16, 0xffe060, 4, 1);
}

function ringBell(x, y, z) {
  hideT = 25;
  ctx.toast('🔔 Ding dong!', 'The villagers hurry home. A raid starts if you carry a Bad Omen.');
  fxBurst(x + 0.5, y + 1, z + 0.5, 10, 0xffe060, 2, 1);
}

// Right click on a block. True if it was ours.
export function useBlock(hit) {
  const id = getBlock(hit.x, hit.y, hit.z);
  if (LOOT_CHESTS.has(id)) { openLoot(hit.x, hit.y, hit.z, id); return true; }
  if (id === B.VAULT) { openVault(hit.x, hit.y, hit.z); return true; }
  if (id === B.BELL) { ringBell(hit.x, hit.y, hit.z); return true; }
  return false;
}

// ---------- villagers and trading ----------
function shopOf(m) {
  let s = shops.get(m.sxId);
  if (!s) { s = L.newShop(m.def.job, m.sxId, Math.floor(dayNow)); shops.set(m.sxId, s); }
  L.restock(s, Math.floor(dayNow));
  return s;
}

// Right click aimed at a villager or the trader (nearer than the block you look at). True if the trade screen opened.
export function useEntity(eye, dir, blockT) {
  const h = raycastMobs(eye, dir, 4.5);
  if (!h || h.t >= blockT) return false;
  const m = h.mob;
  if (m.def.sx !== 'villager' && m.def.sx !== 'trader') return false;
  if (!m.sxId) m.sxId = `${m.key}@${Math.floor(m.pos.x)},${Math.floor(m.pos.z)}`;
  let shop;
  if (m.def.sx === 'trader') {
    if (!m.shopSeed) m.shopSeed = 1 + Math.floor(rnd() * 1e9);
    shop = shops.get(m.sxId) || L.traderShop(m.shopSeed);
    shops.set(m.sxId, shop);
  } else shop = shopOf(m);
  const hero = heroNow();
  const api = {
    hero, have: id => ctx.count(id), price: t => L.priceOf(t, hero),
    trade: i => {
      const offer = shop.offers[i];
      const c = L.canTrade(shop, i, ctx.count, hero);
      if (!c.ok) return c.reason;
      if (!ctx.hasRoom(offer.get[0])) return 'Your bag is full.';
      L.doTrade(shop, i, ctx.count, (id, n) => ctx.take(id, n), (id, n, o) => {
        for (let k = 0; k < n; k++) ctx.addItem(id, o.map ? makeMapExtra(m.pos.x, m.pos.z) || undefined : undefined);
      }, hero);
      return `Traded! You got ${offer.get[1] > 1 ? offer.get[1] + ' ' : ''}${itemName(offer.get[0])}.`;
    },
  };
  const name = m.def.sx === 'trader' ? 'Wandering Trader' : `${m.def.name} (villager)`;
  UI.openTrade(shop, name, api);
  return true;
}

// ---------- golems you build ----------
export function placed(x, y, z, id) {
  if (id !== B.CARVED_PUMPKIN || !ctx) return;
  const g = (a, b, c) => getBlock(x + a, y + b, z + c);
  const clear = cells => { for (const [a, b, c] of cells) ctx.changeBlock(x + a, y + b, z + c, 0); ctx.rebuildMesh(); };
  if (g(0, -1, 0) === B.SNOW && g(0, -2, 0) === B.SNOW) {
    clear([[0, 0, 0], [0, -1, 0], [0, -2, 0]]);
    spawnAt('snow_golem', x + 0.5, y - 2, z + 0.5);
    ctx.toast('⛄ A Snow Golem!', 'It throws snowballs at monsters.');
    return;
  }
  if (g(0, -1, 0) === B.IRON_BLOCK && g(0, -2, 0) === B.IRON_BLOCK) {
    for (const [ax, az] of [[1, 0], [0, 1]]) {
      if (g(-ax, -1, -az) === B.IRON_BLOCK && g(ax, -1, az) === B.IRON_BLOCK) {
        clear([[0, 0, 0], [0, -1, 0], [0, -2, 0], [-ax, -1, -az], [ax, -1, az]]);
        spawnAt('iron_golem', x + 0.5, y - 2, z + 0.5);
        ctx.toast('🤖 An Iron Golem!', 'It defends you and villagers from monsters.');
        return;
      }
    }
  }
}

// ---------- kills and drops ----------
function markDead(id) {
  dead.add(id);
  const site = id.split('#')[0];
  const siblings = siteIds.get(site);
  if (siblings && siblings.every(s => dead.has(s)) && !st.cleared.includes(site)) st.cleared.push(site);
}
export function onKill(key, m) {
  if (!ctx) return;
  const give = (id, n) => { for (let i = 0; i < n; i++) ctx.addItem(id); };
  if (key === 'pillager_captain' && !raid) {
    st.omen = true;
    ctx.toast('☠️ Bad Omen!', 'The captain is down. Walk into a village to start a raid... if you dare!');
  }
  if (m && m.sxId) markDead(m.sxId);
  if (key === 'evoker') { give(I.EMERALD, 2 + Math.floor(rnd() * 3)); give(I.TOTEM, 1); ctx.toast('💚 Totem of Undying', 'The Evoker dropped a Totem and emeralds.'); }
  else if (key === 'elder_guardian') { give(I.PRISMARINE_SHARD, 3 + Math.floor(rnd() * 4)); give(I.EMERALD, 1); ctx.toast('🏆 Elder Guardian beaten!', 'It dropped prismarine shards and an emerald.'); }
  else if (key === 'guardian') give(I.PRISMARINE_SHARD, Math.floor(rnd() * 3));
  else if ((key === 'pillager' || key === 'vindicator' || key === 'pillager_captain') && rnd() < 0.3) give(I.EMERALD, 1);
  else if (key === 'cave_spider') give(I.STRING, Math.floor(rnd() * 3));
}
// Friendly mobs the player defeated (mobs.js: onAnimalDeath). True if we handled the drops.
export function onAnimalDeath(key, pos, m) {
  if (!ctx || !m || !m.def || !m.def.sx) return false;
  if (m.sxId) deadAt.set(m.sxId, clock);
  const give = (id, n) => { for (let i = 0; i < n; i++) ctx.addItem(id); };
  if (m.def.sx === 'snowman') give(I.SNOWBALL, Math.floor(rnd() * 8));
  else if (m.def.sx === 'golem') give(I.IRON_INGOT, 3 + Math.floor(rnd() * 3));
  return true;
}
const isCleared = site => st.cleared.includes(site);

// A Trial was won: a Trial Key for the Vault.
export function onTrialWon() {
  if (ctx.addItem(I.TRIAL_KEY)) ctx.toast('🗝️ Trial Key!', 'It opens a Vault (look near Trial Spawners).');
}

// ---------- the treasure map hint ----------
export function heldHint(item, p) {
  if (!item || item.id !== I.TREASURE_MAP) return '';
  const m = /^t(-?\d+),(-?\d+)$/.exec(item.mid || '');
  if (!m) return 'This map is blank.';
  return L.treasureHint(p.x, p.z, Number(m[1]), Number(m[2])).text;
}

// ---------- the world around you ----------
const DEFENDED = ['village', 'outpost', 'monument', 'mansion'];

// True if this villager or golem is here already, or died a moment ago (they come back after 2.5 minutes).
function gone(id, have) {
  if (have.has(id)) return true;
  if (known.has(id) && !deadAt.has(id)) deadAt.set(id, clock);               // it was here and now it is not: it was killed
  if (deadAt.has(id) && clock - deadAt.get(id) < 150) return true;
  deadAt.delete(id);
  return false;
}
function spawnVillage(p) {
  const day = !L.villagerShouldBeHome(sxState.dayTime, false);
  const have = present();
  const vkey = `v${p.x},${p.z}`;
  p.info.villagers.forEach(v => {
    const id = `${vkey}#${v.id}`;
    if (gone(id, have)) return;
    const [x, y, z] = day ? v.work : v.home;
    if (!standableAt(x, y, z)) return;
    known.add(id);
    spawnAt(villagerKey(v.job), x + 0.5, y, z + 0.5, id, { homePos: { x: v.home[0] + 0.5, z: v.home[2] + 0.5 }, workPos: { x: v.work[0] + 0.5, z: v.work[2] + 0.5 } });
  });
  p.info.golems.forEach((g, i) => {
    const id = `${vkey}#golem${i}`;
    if (gone(id, have)) return;
    if (!standableAt(g[0], g[1], g[2])) return;
    known.add(id);
    spawnAt('iron_golem', g[0] + 0.5, g[1], g[2] + 0.5, id, { homePos: { x: g[0] + 0.5, z: g[2] + 0.5 } });
  });
}

// Put one defender at each spot (fractional spots are already centred in the block).
function spawnDefenders(spots, keyOf, siteKey) {
  const ids = spots.map((_, i) => `${siteKey}#${i}`);
  siteIds.set(siteKey, ids);
  if (isCleared(siteKey) || ctx.peaceful()) return;
  const have = present();
  spots.forEach((s, i) => {
    if (have.has(ids[i]) || dead.has(ids[i])) return;
    const cx = Number.isInteger(s[0]) ? s[0] + 0.5 : s[0], cz = Number.isInteger(s[2]) ? s[2] + 0.5 : s[2];
    spawnAt(keyOf(i), cx, s[1], cz, ids[i]);
  });
}

function scanStructures(px, pz) {
  for (const p of structuresNear(px, pz, 60, DEFENDED)) {
    const key = `${p.kind}${p.x},${p.z}`;
    if (p.kind === 'village' && near2(p, px, pz, 70)) spawnVillage(p);
    else if (p.kind === 'outpost' && near2(p, px, pz, 48)) spawnDefenders(p.info.raiders, i => (i === 0 ? 'pillager_captain' : 'pillager'), key);
    else if (p.kind === 'monument' && near2(p, px, pz, 44)) {
      const n = p.info.guardians.length;
      spawnDefenders([...p.info.guardians, p.info.elder], i => (i === n ? 'elder_guardian' : 'guardian'), key);
    } else if (p.kind === 'mansion' && near2(p, px, pz, 40)) {
      const ne = p.info.evokers.length;
      spawnDefenders([...p.info.evokers, ...p.info.vindicators], i => (i < ne ? 'evoker' : 'vindicator'), key);
    }
  }
}

// ---------- raids ----------
function startRaid(p) {
  raid = L.newRaid(`${p.x},${p.z}`, ctx.difficulty());
  raid.site = p;
  st.omen = false;
  ctx.toast('⚔️ Raid!', 'Pillagers are coming to the village! Defend it for 3 waves.');
}
function spawnWave(comp, p) {
  for (const [key, n] of comp) {
    for (let i = 0; i < n; i++) {
      for (let tries = 0; tries < 10; tries++) {
        const a = rnd() * Math.PI * 2, d = 34 + rnd() * 10;
        const x = Math.floor(p.x + Math.cos(a) * d), z = Math.floor(p.z + Math.sin(a) * d);
        const y = surface(x, z);
        if (y < 0 || getBlock(x, y - 1, z) === B.WATER || !standableAt(x, y, z)) continue;
        if (spawnAt(key, x + 0.5, y, z + 0.5, undefined, { raid: true, keep: true })) break;
      }
    }
  }
}
function tickRaid(dt, px, pz) {
  const raiders = mobList().filter(m => m.raid && m.hp > 0);
  if (!raid) { sxState.raidOn = hideT > 0; return; }
  sxState.raidOn = true;
  const p = raid.site;
  const far = Math.hypot(p.x - px, p.z - pz) > 150;
  const r = L.raidStep(raid, raiders.length, dt, { lost: ctx.dead() || far || ctx.peaceful() });
  if (r.spawn) {
    spawnWave(r.spawn, p);
    ctx.toast(`⚔️ Wave ${raid.wave} of ${L.RAID_WAVES}`, `${raid.total} raiders are attacking!`);
  }
  if (r.won) {
    st.heroUntil = dayNow + L.HERO_DAYS;
    st.won++;
    for (let i = 0; i < 4; i++) ctx.addItem(I.EMERALD);
    ctx.addXp(60);
    ctx.toast('🏅 Hero of the Village!', 'You beat the raid! Villagers give you cheaper trades for one day.');
    for (const s of shops.values()) s.uses = s.uses.map(() => 0);
    fxBurst(px, ctx.player.pos.y + 2, pz, 30, 0xffe060, 5, 1.5);
    raid = null;
  } else if (r.lost) {
    for (const m of raiders) m.hp = 0;
    ctx.toast('💨 The raid is over', ctx.dead() ? 'You were defeated. The raiders left.' : 'The raiders left.');
    raid = null;
  }
  UI.setRaidBar(raid ? L.raidBar(raid, raiders.length) : null);
}
export const raidActive = () => !!raid;
export const raidInfo = () => (raid ? { wave: raid.wave, phase: raid.phase } : null);

// ---------- temples: the TNT trap, the arrow tripwire and the lever puzzle ----------
function templeStuff(dt, px, py, pz) {
  const bx = Math.floor(px), by = Math.floor(py + 0.1), bz = Math.floor(pz);
  const under = getBlock(bx, by, bz);
  wireCd = Math.max(0, wireCd - dt);
  for (const t of structuresNear(px, pz, 24, ['desert_temple', 'jungle_temple'])) {
    if (t.kind === 'desert_temple') {
      if (!trap && under === B.PLATE && near2(t, bx, bz, 15)) {
        ctx.changeBlock(bx, by, bz, 0);
        ctx.rebuildMesh();
        trap = { t: 2.4, at: t.info.tnt };
        ctx.toast('💥 Click!', 'You stepped on a pressure plate. Run! (the blast is small)');
      }
    } else {
      if (under === B.TRIPWIRE && wireCd <= 0) {
        wireCd = 2.5;
        const ds = t.info.dispensers.slice().sort((a, b) => Math.hypot(a[0] - px, a[2] - pz) - Math.hypot(b[0] - px, b[2] - pz)).slice(0, 2);
        for (const d of ds) {
          for (let i = 0; i <= 8; i++) {
            const k = i / 8;
            fxSpawn(d[0] + 0.5 + (px - d[0] - 0.5) * k, d[1] + 0.5 + (py + 1 - d[1] - 0.5) * k, d[2] + 0.5 + (pz - d[2] - 0.5) * k, 0, 0, 0, 0xd8d0c0, 0.4, 0);
          }
          ctx.hurt(2);
        }
        ctx.toast('🏹 Tripwire!', 'Arrows shot out of the walls. Watch the floor!');
      }
      const lv = t.info.levers.map(l => getBlock(l[0], l[1], l[2]) === B.LEVER_ON);
      if (lv.every((v, i) => v === t.info.pattern[i]) && getBlock(...t.info.seal[0]) === t.info.sealId) {
        for (const s of t.info.seal) ctx.changeBlock(s[0], s[1], s[2], 0);
        ctx.rebuildMesh();
        ctx.toast('🗝️ A hidden door opens!', 'The levers match the colours. A chest is behind the wall.');
      }
    }
  }
  if (trap) {
    trap.t -= dt;
    if (trap.t <= 0) {
      const [x, y, z] = trap.at;
      fxBurst(x + 0.5, y + 2.5, z + 0.5, 40, 0xff8a1a, 6, 1.2);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) ctx.changeBlock(x + dx, y, z + dz, 0);   // only the TNT goes: the floor and chests stay
      ctx.rebuildMesh();
      const d = Math.hypot(px - (x + 0.5), py - (y + 2), pz - (z + 0.5));
      if (d < 6) ctx.hurt(Math.round(8 * (1 - d / 6)) + 1);
      ctx.shake(0.6);
      trap = null;
    }
  }
}

// ---------- the Wandering Trader ----------
function traderTick(px, pz, daylight) {
  if (trader) {
    trader.left -= 10;
    if (trader.left <= 0 || trader.mob.hp <= 0) {
      trader.mob.hp = 0;
      for (const l of trader.llamas) if (!l.rec.tamed) removePetNow(l);
      trader = null; traderCd = L.TRADER_COOLDOWN;
    }
    return;
  }
  traderCd -= 10;
  if (traderCd > 0 || !daylight || rnd() > L.TRADER_CHANCE * 10) return;
  spawnTrader(px, pz);
}
export function spawnTrader(px, pz) {
  if (trader) return false;
  for (let tries = 0; tries < 8; tries++) {
    const a = rnd() * Math.PI * 2, d = 12 + rnd() * 10;
    const x = Math.floor(px + Math.cos(a) * d), z = Math.floor(pz + Math.sin(a) * d);
    const y = surface(x, z);
    if (y < 0 || getBlock(x, y - 1, z) === B.WATER || !standableAt(x, y, z)) continue;
    const m = spawnAt('wandering_trader', x + 0.5, y, z + 0.5, `trader${Math.floor(clock)}`, { homePos: { x: x + 0.5, z: z + 0.5 }, shopSeed: 1 + Math.floor(rnd() * 1e9) });
    if (!m) continue;
    const llamas = [];
    for (const s of [-2, 2]) if (standableAt(Math.floor(x + s), y, z)) llamas.push(spawnPet(ctx.scene, 'llama', { x: x + 0.5 + s, y, z: z + 0.5 }));
    trader = { mob: m, llamas: llamas.filter(Boolean), left: L.TRADER_STAY };
    ctx.toast('🧳 A Wandering Trader!', 'Right-click the trader to trade for emeralds. Her llamas can be tamed with apples.');
    return true;
  }
  return false;
}

// ---------- arrival messages ----------
const NAMES = { village: 'Village', outpost: 'Pillager Outpost', monument: 'Ocean Monument', desert_temple: 'Desert Temple', jungle_temple: 'Jungle Temple', mansion: 'Woodland Mansion', mineshaft: 'Mineshaft', shipwreck: 'Shipwreck',
  ocean_ruins: 'Ocean Ruins', igloo: 'Igloo', trail_ruins: 'Trail Ruins', desert_well: 'Desert Well' };
const ICON = { village: '🏘️', outpost: '🏴', monument: '🔱', desert_temple: '🏜️', jungle_temple: '🌴', mansion: '🏚️', mineshaft: '⛏️', shipwreck: '🚢', ocean_ruins: '🏛️', igloo: '🛖', trail_ruins: '🏺', desert_well: '⛲' };
const HINT = {
  village: 'Right-click a villager to trade. Ring the bell if you like.', outpost: 'Pillagers live here. Beat the captain to get a Bad Omen.',
  monument: 'Guardians shoot beams. The Elder Guardian slows your mining.', desert_temple: 'Watch out for the pressure plate in the secret room!',
  jungle_temple: 'Mind the tripwire. The coloured blocks show the lever puzzle.', mansion: 'Evokers and vindicators live here.',
  mineshaft: 'Cave spiders lurk in the dark tunnels.', shipwreck: 'Two chests! One may hold a treasure map.',
  ocean_ruins: 'Look for the chest in the middle of the old stones.', igloo: 'Something looks odd about the plank block in the floor...',
  trail_ruins: 'Dig into the gravel: the loot is buried!', desert_well: 'Swim down to find a chest at the bottom.',
};

// Cave spiders come out in the dark tunnels of a mineshaft.
function mineshaftSpiders(p) {
  spiderT -= 1.5;
  if (spiderT > 0 || p.y > 18 || ctx.peaceful()) return;
  const sites = structuresNear(p.x, p.z, 8, ['mineshaft']);
  if (!sites.length) return;
  const spots = sites[0].info.spots.filter(s => Math.hypot(s[0] - p.x, s[2] - p.z) < 14 && Math.hypot(s[0] - p.x, s[2] - p.z) > 5);
  if (!spots.length || mobList().filter(m => m.key === 'cave_spider').length >= 4) return;
  spiderT = 6 + rnd() * 6;
  const s = spots[Math.floor(rnd() * spots.length)];
  if (standableAt(s[0], s[1], s[2])) spawnAt('cave_spider', s[0] + 0.5, s[1], s[2] + 0.5);
}

// Llamas spit at monsters that come close.
function llamas(dt) {
  llamaT -= dt;
  if (llamaT > 0) return;
  llamaT = 1.6;
  for (const l of petsOfKind('llama')) {
    const t = hostilesWithin(l.pos, 8)[0];
    if (!t) continue;
    for (let i = 0; i < 6; i++) {
      const k = i / 6;
      fxSpawn(l.pos.x + (t.pos.x - l.pos.x) * k, l.pos.y + 1.8 + (t.pos.y + 1 - l.pos.y - 1.8) * k, l.pos.z + (t.pos.z - l.pos.z) * k, 0, 0, 0, 0xd8f0c0, 0.3, 0);
    }
    hitMob(t, 2, l.pos);
  }
}

// ---------- the update every frame ----------
// env: { day (whole days gone), dayTime, light }
export function tick(dt, env) {
  if (!ctx) return;
  clock += dt;
  dayNow = env.day + env.dayTime;
  sxState.dayTime = env.dayTime;
  hideT = Math.max(0, hideT - dt);
  sxState.fatigue = Math.max(0, sxState.fatigue - dt);
  const p = ctx.player.pos;
  if (ctx.dimension() !== 'overworld') {
    if (raid) { raid = null; UI.setRaidBar(null); }
    sxState.raidOn = false;
    return;
  }
  fastT -= dt; slowT -= dt; scanT -= dt;
  tickRaid(dt, p.x, p.z);
  if (fastT <= 0) {
    fastT = 0.2;
    templeStuff(0.2, p.x, p.y, p.z);
    llamas(0.2);
  }
  if (scanT <= 0) {
    scanT = 1.5;
    scanStructures(p.x, p.z);
    mineshaftSpiders(p);
    if (!raid && st.omen && !ctx.peaceful()) {
      const v = structuresNear(p.x, p.z, 30, ['village']).find(s => near2(s, p.x, p.z, L.RAID_RADIUS));
      if (v) startRaid(v);
    }
  }
  if (slowT <= 0) {
    slowT = 10;
    traderTick(p.x, p.z, env.light >= 0.5);
    const a = structureAround(p.x, p.z);
    if (a && a.kind !== arrived) { arrived = a.kind; ctx.toast(`${ICON[a.kind] || ''} ${NAMES[a.kind]}`, HINT[a.kind] || ''); }
    else if (!a) arrived = '';
  }
  const status = [];
  if (sxState.fatigue > 0) status.push(`⛏️ Mining Fatigue ${Math.ceil(sxState.fatigue)}s`);
  if (st.omen) status.push('☠️ Bad Omen');
  if (heroNow()) status.push('🏅 Hero of the Village');
  UI.setStatus(status);
}

