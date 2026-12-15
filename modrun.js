// modrun.js - runs mods made in Block Lab (see blocklabrun.js) inside Mythcraft.
// Pure logic, no DOM and no game imports: main.js passes in a `host` with the game's own functions.
//
// Coordinates: placeBlock and teleport are RELATIVE to the player's block position at the moment the
// mod started (the "origin"). placeBlock 0 2 3 puts a block 2 up and 3 along z from where you stood.
import { parseModCode, runMod } from './blocklabrun.js';

export const MOD_LIMITS = Object.freeze({
  actionsPerSec: 50,      // world-changing actions per second (everything except chat)
  chatPerSec: 5,
  maxBlocksPerRun: 2000,  // placeBlock calls per run
  maxGive: 64,            // items per giveItem action
  maxTeleport: 500,       // a teleport moves at most this far from the origin on x and z
  spriteActionsPerSec: 200, // Block Lab sprite actions (move, turn, say...) per second
  maxWorldXZ: 30000,      // never further than this from the world centre
  yMin: 1,
  yMax: 47,               // H is 48
});

const NAME_RE = /^[a-z][a-z0-9_]{0,39}$/;
// Names a mod may use. Only names the parser accepts are kept.
export function makeWhitelist({ blocks = [], items = [], mobs = [] } = {}) {
  const ok = list => [...new Set(list)].filter(n => typeof n === 'string' && NAME_RE.test(n));
  return { blocks: ok(blocks), items: ok(items), mobs: ok(mobs) };
}

// keydown event.code -> the key name a mod uses ('a'..'z', '0'..'9', 'space', 'up'...), or ''.
export function keyName(code) {
  const c = String(code || '');
  let m = /^Key([A-Z])$/.exec(c);
  if (m) return m[1].toLowerCase();
  m = /^Digit([0-9])$/.exec(c);
  if (m) return m[1];
  return { Space: 'space', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[c] || '';
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// A refilling budget: `perSec` uses per second, starting full.
function bucket(perSec) {
  let tokens = perSec;
  return {
    refill(dt) { tokens = Math.min(perSec, tokens + perSec * dt); },
    take() { if (tokens >= 1) { tokens -= 1; return true; } return false; },
  };
}

// host = { whitelist(), origin() -> {x,y,z} whole numbers, playerPos() -> {x,y,z},
//          inBounds(x,y,z), setBlock(name,x,y,z) -> bool, give(name,n), summon(name), setTime('day'|'night'),
//          chat(text), tp(x,y,z), setGravity(on), jump(power), move(n,dir),
//          optional, for sprites: spriteStart(defs, {x,y,z,fx,fz}), spriteStop(), sprite(index, action), facing() -> {fx,fz} }
export function createModManager(host) {
  let handle = null, origin = null, clock = 0, placed = 0, warned = false;
  let acts = bucket(MOD_LIMITS.actionsPerSec), says = bucket(MOD_LIMITS.chatPerSec), sprs = bucket(MOD_LIMITS.spriteActionsPerSec);
  const stats = { blocks: 0, items: 0, mobs: 0, dropped: 0 };

  const overBudget = () => {
    stats.dropped++;
    if (!warned) { warned = true; host.chat('🧩 mod: too many things at once, slowing down.'); }
  };
  const world = fn => (...a) => { if (!acts.take()) { overBudget(); return; } fn(...a); };

  const api = {
    placeBlock: world((name, x, y, z) => {
      if (placed >= MOD_LIMITS.maxBlocksPerRun) { stats.dropped++; return; }
      const bx = origin.x + x, by = origin.y + y, bz = origin.z + z;
      if (Math.abs(bx) > MOD_LIMITS.maxWorldXZ || Math.abs(bz) > MOD_LIMITS.maxWorldXZ) return;
      if (by < MOD_LIMITS.yMin || !host.inBounds(bx, by, bz)) return;
      placed++;
      if (host.setBlock(name, bx, by, bz)) stats.blocks++;
    }),
    giveItem: world((name, n) => { host.give(name, clamp(Math.floor(n) || 1, 1, MOD_LIMITS.maxGive)); stats.items++; }),
    spawnMob: world(name => { host.summon(name); stats.mobs++; }),
    setTime: world(t => host.setTime(t === 'night' ? 'night' : 'day')),
    chat: text => { if (says.take()) host.chat(String(text).slice(0, 100)); },
    teleport: world((x, y, z) => {
      const L = MOD_LIMITS;
      const tx = clamp(origin.x + 0.5 + clamp(x, -L.maxTeleport, L.maxTeleport), -L.maxWorldXZ, L.maxWorldXZ);
      const tz = clamp(origin.z + 0.5 + clamp(z, -L.maxTeleport, L.maxTeleport), -L.maxWorldXZ, L.maxWorldXZ);
      host.tp(tx, clamp(origin.y + y, L.yMin, L.yMax), tz);
    }),
    setGravity: world(on => host.setGravity(!!on)),
    jump: world(power => host.jump(clamp(Number(power) || 0, 0, 20))),
    movePlayer: world((n, dir) => host.move(clamp(Number(n) || 0, -100, 100), dir)),
    // a sprite's own script moved, turned, resized or spoke: it only ever touches that sprite's entity
    sprite: (i, a) => { if (!sprs.take()) { stats.dropped++; return; } if (typeof host.sprite === 'function') host.sprite(i, a); },
  };

  let keys = [];
  const mgr = {
    // Runs a mod code. Stops the one running first. Returns { ok:true, actions } or { ok:false, error }.
    start(code) {
      mgr.stop();
      const r = parseModCode(code, host.whitelist());
      if (!r.ok) return r;
      origin = host.origin();
      clock = 0; placed = 0; warned = false;
      acts = bucket(MOD_LIMITS.actionsPerSec); says = bucket(MOD_LIMITS.chatPerSec); sprs = bucket(MOD_LIMITS.spriteActionsPerSec);
      if (r.mod.s && typeof host.spriteStart === 'function') {
        const f = typeof host.facing === 'function' ? host.facing() : { fx: 0, fz: -1 };
        host.spriteStart(r.mod.s, { ...origin, fx: f.fx, fz: f.fz });
      }
      stats.blocks = stats.items = stats.mobs = stats.dropped = 0;
      handle = runMod(r.mod, api);
      keys = [...new Set(r.mod.t.filter(t => t.on === 'key').map(t => t.key))].slice(0, 8);
      return { ok: true, actions: r.mod.t.reduce((n, t) => n + t.a.length, 0) };
    },
    stop() {
      if (!handle) return false;
      handle.stop();
      handle = null; keys = [];
      if (typeof host.spriteStop === 'function') host.spriteStop();
      host.setGravity(true);       // a mod that switched gravity off must not leave it off
      return true;
    },
    running: () => !!handle,
    tick(dt) {
      if (!handle || !(dt > 0)) return;
      clock += dt;
      acts.refill(dt); says.refill(dt); sprs.refill(dt);
      handle.tick(dt);
    },
    // the keys the running mod listens for ('up', 'a', 'space'...), for on-screen buttons
    keys: () => keys.slice(),
    // an on-screen key button was pressed
    press(k) { if (handle && keys.includes(k)) handle.onKey(k); },
    onKey(code) {
      const k = keyName(code);
      if (handle && k) handle.onKey(k);
    },
    // the player clicked sprite number i (a "when this sprite clicked" script)
    onSpriteClick(i) { if (handle && Number.isInteger(i)) handle.onClick(i); },
    stats: () => ({ ...stats, placed }),
    origin: () => (origin ? { ...origin } : null),
  };
  return mgr;
}

// ---------- Block Lab test launch ----------
export const TEST_HASH = '#blocklab';
export const TEST_STORAGE_KEY = 'mythcraft.blocklabMod';
export const TEST_WORLD_ID = 'blocklab-test';

// The mod code for a test launch, or '' when this is a normal page load.
export function testLaunchCode(hash, storage) {
  if (!/^#blocklab(?:$|[&?/=])/.test(String(hash || ''))) return '';
  try { return String((storage && storage.getItem(TEST_STORAGE_KEY)) || ''); } catch (e) { return ''; }
}

// The temporary world: creative, flat, cheats on, never saved, never multiplayer.
export function testWorldMeta(now = Date.now()) {
  return {
    id: TEST_WORLD_ID, name: 'Block Lab Test', mode: 'creative', difficulty: 'Peaceful', cheats: true,
    type: 'flat', rules: {}, structures: false, bonus: false, robot: false, goalDays: 100, role: 'player', play: 'normal', cm: 10,
    seed: 4242, charId: 'player', playerName: '', created: now, lastPlayed: now, temp: true,
  };
}

// Worlds with `temp` are never written to storage and never listed.
export const isTempWorld = w => !!(w && w.temp);

// Only messages from our own origin, shaped { type:'blocklab-mod', code } or { type:'blocklab-stop' }.
export function parseParentMessage(e, origin) {
  if (!e || e.origin !== origin) return null;
  const d = e.data;
  if (!d || typeof d !== 'object') return null;
  if (d.type === 'blocklab-mod' && typeof d.code === 'string') return { type: 'mod', code: d.code };
  if (d.type === 'blocklab-stop') return { type: 'stop' };
  return null;
}
