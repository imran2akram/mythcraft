// blocklabrun.js - Block Lab "mod code" parser and runner for Mythcraft.
//
// A mod code is the text "MC1:" followed by base64url(UTF-8 JSON). The JSON is
//   { v:1, t:[ trigger, ... ] }
//   trigger = { on:"start" } | { on:"key", key:"e" } | { on:"every", secs:5 }, plus a:[ action, ... ]
//   action  = { do:"placeBlock", name, x, y, z, d? } | { do:"giveItem", name, n, d? }
//           | { do:"spawnMob", name, d? } | { do:"setTime", time:"day"|"night", d? }
//           | { do:"chat", text, d? } | { do:"teleport", x, y, z, d? }
//           | { do:"setGravity", on:true|false, d? }                      (added: world gravity on/off)
//           | { do:"jump", power:0..20, d? }                              (added: player jump, 5 = a normal jump)
//           | { do:"movePlayer", n:-100..100, dir:"forward"|"back"|"left"|"right", d? }   (added: n blocks, relative to where the player faces)
//   d = optional delay in seconds after the trigger fires.
//
// SPRITES (added; every older code still parses and runs the same):
//   { v:1, t:[...], s:[ sprite, ... ] }                        s is optional, at most 20 sprites
//   sprite  = { name, look, size?:10..500, x?, y?, dir?:0..360, shown? }       (x, y: Block Lab stage numbers, dir 90 = right)
//   look    = { kind:"mob", mob:"cow", color?:"#rrggbb" }                       the game's own model of that creature
//           | { kind:"pixels", px:[ "<256 hex digits>", ... up to 4 costumes ], color? }   a painted 16x16 costume, drawn as a blocky figure
//   trigger may also be { on:"click" } (the sprite was clicked) or { on:"msg", msg:"go" } (a broadcast), and any trigger may carry
//   sp:<index into s>: its actions then control THAT sprite's own entity. "every" may be as short as 0.1 s when it has sp.
//   sprite actions (only in a trigger with sp):
//     spGo{x?,y?}  spShift{dx,dy}  spMove{n}  spTurn{deg}  spPoint{dir}  spGlide{secs,x,y}  spBounce  spSay{text,secs?,think?}
//     spShow{on}  spSize{pct}  spGrow{by}  spCostume{n}  spNext
//   broadcast{msg} may be used by any trigger.
//
// Nothing here evals code; the mod is plain data that is validated strictly
// and then dispatched to the game-supplied api.

export const MOD_PREFIX = 'MC1:';

export const MOD_LIMITS = Object.freeze({
  maxCodeLength: 30000,
  maxActions: 200,
  maxTriggers: 50,
  coord: 10000,
  yMin: -100,
  yMax: 400,
  maxCount: 64,
  maxText: 100,
  maxDelay: 600,
  minSecs: 1,
  maxSecs: 3600,
  maxName: 40,
});

export const SPRITE_ACTIONS = Object.freeze(['spGo', 'spShift', 'spMove', 'spTurn', 'spPoint', 'spGlide', 'spBounce', 'spSay', 'spShow', 'spSize', 'spGrow', 'spCostume', 'spNext']);
export const MOD_ACTIONS = Object.freeze(['placeBlock', 'giveItem', 'spawnMob', 'setTime', 'chat', 'teleport', 'setGravity', 'jump', 'movePlayer', 'broadcast', ...SPRITE_ACTIONS]);
export const SPRITE_LIMITS = Object.freeze({ maxSprites: 20, maxFrames: 4, minEverySecs: 0.1, coord: 2000 });
export const MOVE_DIRS = Object.freeze(['forward', 'back', 'left', 'right']);

const NAME_RE = /^[a-z][a-z0-9_]{0,39}$/;
const KEY_RE = /^(?:space|up|down|left|right|[a-z0-9])$/;
const B64_RE = /^[A-Za-z0-9_-]+$/;
const CTRL_RE = /[\u0000-\u001f\u007f]/;

const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isPlain = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const inRange = (v, lo, hi) => isNum(v) && v >= lo && v <= hi;
const isInt = (v, lo, hi) => inRange(v, lo, hi) && Number.isInteger(v);

function toSet(x) {
  if (x instanceof Set) return x;
  if (Array.isArray(x)) return new Set(x);
  return new Set();
}

class Bad extends Error {}
const bad = (msg) => { throw new Bad(msg); };

function onlyKeys(o, allowed, where) {
  for (const k of Object.keys(o)) if (!allowed.includes(k)) bad(`${where}: unknown field "${k}"`);
}

function checkName(v, set, kind, where) {
  if (typeof v !== 'string' || !NAME_RE.test(v)) bad(`${where}: bad ${kind} name`);
  if (!set.has(v)) bad(`${where}: unknown ${kind} "${v}"`);
  return v;
}

const COLOR_RE = /^#[0-9a-f]{6}$/;
const PX_RE = /^[0-9a-f]{256}$/;
const MSG_RE = /^[^\u0000-\u001f\u007f]{1,40}$/;

function parseLook(l, where) {
  if (!isPlain(l)) bad(`${where}: look must be an object`);
  const out = {};
  if (l.kind === 'mob') {
    onlyKeys(l, ['kind', 'mob', 'color'], where);
    if (typeof l.mob !== 'string' || !NAME_RE.test(l.mob)) bad(`${where}: bad mob name`);
    out.kind = 'mob'; out.mob = l.mob;
  } else if (l.kind === 'pixels') {
    onlyKeys(l, ['kind', 'px', 'color'], where);
    if (!Array.isArray(l.px) || l.px.length < 1 || l.px.length > SPRITE_LIMITS.maxFrames || !l.px.every((p) => typeof p === 'string' && PX_RE.test(p))) bad(`${where}: bad costume pixels`);
    out.kind = 'pixels'; out.px = l.px.slice();
  } else bad(`${where}: unknown look`);
  if (hasOwn(l, 'color')) { if (typeof l.color !== 'string' || !COLOR_RE.test(l.color)) bad(`${where}: bad colour`); out.color = l.color; }
  return out;
}

function parseSprite(sp, where) {
  if (!isPlain(sp)) bad(`${where}: sprite must be an object`);
  onlyKeys(sp, ['name', 'look', 'size', 'x', 'y', 'dir', 'shown'], where);
  const C = SPRITE_LIMITS.coord;
  if (typeof sp.name !== 'string' || sp.name.length < 1 || sp.name.length > 24 || CTRL_RE.test(sp.name)) bad(`${where}: bad name`);
  const out = { name: sp.name, look: parseLook(sp.look, where) };
  if (hasOwn(sp, 'size')) { if (!inRange(sp.size, 10, 500)) bad(`${where}: bad size`); out.size = sp.size; }
  if (hasOwn(sp, 'x')) { if (!inRange(sp.x, -C, C)) bad(`${where}: bad x`); out.x = sp.x; }
  if (hasOwn(sp, 'y')) { if (!inRange(sp.y, -C, C)) bad(`${where}: bad y`); out.y = sp.y; }
  if (hasOwn(sp, 'dir')) { if (!inRange(sp.dir, 0, 360)) bad(`${where}: bad direction`); out.dir = sp.dir; }
  if (hasOwn(sp, 'shown')) { if (typeof sp.shown !== 'boolean') bad(`${where}: bad shown`); out.shown = sp.shown; }
  return out;
}

function parseAction(a, wl, where, hasSprite) {
  if (!isPlain(a)) bad(`${where}: action must be an object`);
  if (typeof a.do !== 'string' || !MOD_ACTIONS.includes(a.do)) bad(`${where}: unknown action`);
  const L = MOD_LIMITS;
  const out = { do: a.do };
  const need = (k, ok, label) => { if (!hasOwn(a, k) || !ok(a[k])) bad(`${where}: bad ${label || k}`); out[k] = a[k]; };
  const opt = (k, ok, label) => { if (hasOwn(a, k)) { if (!ok(a[k])) bad(`${where}: bad ${label || k}`); out[k] = a[k]; } };
  const SC = SPRITE_LIMITS.coord;
  if (SPRITE_ACTIONS.includes(a.do) && !hasSprite) bad(`${where}: sprite action needs a sprite`);
  switch (a.do) {
    case 'placeBlock':
      onlyKeys(a, ['do', 'name', 'x', 'y', 'z', 'd'], where);
      out.name = checkName(a.name, wl.blocks, 'block', where);
      need('x', (v) => isInt(v, -L.coord, L.coord));
      need('y', (v) => isInt(v, L.yMin, L.yMax));
      need('z', (v) => isInt(v, -L.coord, L.coord));
      break;
    case 'giveItem':
      onlyKeys(a, ['do', 'name', 'n', 'd'], where);
      out.name = checkName(a.name, wl.items, 'item', where);
      need('n', (v) => isInt(v, 1, L.maxCount), 'count');
      break;
    case 'spawnMob':
      onlyKeys(a, ['do', 'name', 'd'], where);
      out.name = checkName(a.name, wl.mobs, 'mob', where);
      break;
    case 'setTime':
      onlyKeys(a, ['do', 'time', 'd'], where);
      need('time', (v) => v === 'day' || v === 'night');
      break;
    case 'chat':
      onlyKeys(a, ['do', 'text', 'd'], where);
      need('text', (v) => typeof v === 'string' && v.length >= 1 && v.length <= L.maxText && !CTRL_RE.test(v));
      break;
    case 'teleport':
      onlyKeys(a, ['do', 'x', 'y', 'z', 'd'], where);
      need('x', (v) => inRange(v, -L.coord, L.coord));
      need('y', (v) => inRange(v, L.yMin, L.yMax));
      need('z', (v) => inRange(v, -L.coord, L.coord));
      break;
    case 'setGravity':
      onlyKeys(a, ['do', 'on', 'd'], where);
      need('on', (v) => typeof v === 'boolean');
      break;
    case 'jump':
      onlyKeys(a, ['do', 'power', 'd'], where);
      need('power', (v) => inRange(v, 0, 20));
      break;
    case 'movePlayer':
      onlyKeys(a, ['do', 'n', 'dir', 'd'], where);
      need('n', (v) => inRange(v, -100, 100), 'steps');
      need('dir', (v) => MOVE_DIRS.includes(v));
      break;
    case 'broadcast':
      onlyKeys(a, ['do', 'msg', 'd'], where);
      need('msg', (v) => typeof v === 'string' && MSG_RE.test(v), 'message');
      break;
    case 'spGo':
      onlyKeys(a, ['do', 'x', 'y', 'd'], where);
      opt('x', (v) => inRange(v, -SC, SC)); opt('y', (v) => inRange(v, -SC, SC));
      break;
    case 'spShift':
      onlyKeys(a, ['do', 'dx', 'dy', 'd'], where);
      need('dx', (v) => inRange(v, -SC, SC)); need('dy', (v) => inRange(v, -SC, SC));
      break;
    case 'spMove':
      onlyKeys(a, ['do', 'n', 'd'], where);
      need('n', (v) => inRange(v, -SC, SC), 'steps');
      break;
    case 'spTurn':
      onlyKeys(a, ['do', 'deg', 'd'], where);
      need('deg', (v) => inRange(v, -3600, 3600), 'degrees');
      break;
    case 'spPoint':
      onlyKeys(a, ['do', 'dir', 'd'], where);
      need('dir', (v) => inRange(v, 0, 360), 'direction');
      break;
    case 'spGlide':
      onlyKeys(a, ['do', 'secs', 'x', 'y', 'd'], where);
      need('secs', (v) => inRange(v, 0, 60)); need('x', (v) => inRange(v, -SC, SC)); need('y', (v) => inRange(v, -SC, SC));
      break;
    case 'spBounce': case 'spNext':
      onlyKeys(a, ['do', 'd'], where);
      break;
    case 'spSay':
      onlyKeys(a, ['do', 'text', 'secs', 'think', 'd'], where);
      need('text', (v) => typeof v === 'string' && v.length >= 1 && v.length <= L.maxText && !CTRL_RE.test(v));
      opt('secs', (v) => inRange(v, 0, 60)); opt('think', (v) => typeof v === 'boolean');
      break;
    case 'spShow':
      onlyKeys(a, ['do', 'on', 'd'], where);
      need('on', (v) => typeof v === 'boolean');
      break;
    case 'spSize':
      onlyKeys(a, ['do', 'pct', 'd'], where);
      need('pct', (v) => inRange(v, 10, 500), 'size');
      break;
    case 'spGrow':
      onlyKeys(a, ['do', 'by', 'd'], where);
      need('by', (v) => inRange(v, -500, 500));
      break;
    case 'spCostume':
      onlyKeys(a, ['do', 'n', 'd'], where);
      need('n', (v) => isInt(v, 1, 100), 'costume');
      break;
  }
  if (hasOwn(a, 'd')) {
    if (!inRange(a.d, 0, L.maxDelay)) bad(`${where}: bad delay`);
    if (a.d > 0) out.d = a.d;
  }
  return out;
}

function parseTrigger(t, wl, where, nSprites) {
  if (!isPlain(t)) bad(`${where}: trigger must be an object`);
  const L = MOD_LIMITS;
  const out = {};
  const hasSp = hasOwn(t, 'sp');
  if (hasSp && !(isInt(t.sp, 0, SPRITE_LIMITS.maxSprites - 1) && t.sp < nSprites)) bad(`${where}: bad sprite`);
  if (t.on === 'start') {
    onlyKeys(t, ['on', 'a', 'sp'], where);
    out.on = 'start';
  } else if (t.on === 'key') {
    onlyKeys(t, ['on', 'key', 'a', 'sp'], where);
    if (typeof t.key !== 'string' || !KEY_RE.test(t.key)) bad(`${where}: bad key`);
    out.on = 'key';
    out.key = t.key;
  } else if (t.on === 'every') {
    onlyKeys(t, ['on', 'secs', 'a', 'sp'], where);
    if (!inRange(t.secs, hasSp ? SPRITE_LIMITS.minEverySecs : L.minSecs, L.maxSecs)) bad(`${where}: bad seconds`);
    out.on = 'every';
    out.secs = t.secs;
  } else if (t.on === 'click') {
    onlyKeys(t, ['on', 'a', 'sp'], where);
    if (!hasSp) bad(`${where}: click needs a sprite`);
    out.on = 'click';
  } else if (t.on === 'msg') {
    onlyKeys(t, ['on', 'msg', 'a', 'sp'], where);
    if (typeof t.msg !== 'string' || !MSG_RE.test(t.msg)) bad(`${where}: bad message`);
    out.on = 'msg';
    out.msg = t.msg;
  } else {
    bad(`${where}: unknown trigger`);
  }
  if (hasSp) out.sp = t.sp;
  if (!Array.isArray(t.a)) bad(`${where}: missing action list`);
  out.a = t.a.map((a, i) => parseAction(a, wl, `${where} action ${i + 1}`, hasSp));
  return out;
}

function decodeBase64Url(b64) {
  let s = b64.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

// whitelist = { blocks: [...names], items: [...names], mobs: [...names] } (arrays or Sets).
// Returns { ok:true, mod } or { ok:false, error }.
export function parseModCode(str, whitelist) {
  try {
    if (typeof str !== 'string') bad('code must be text');
    const s = str.trim();
    if (!s.startsWith(MOD_PREFIX)) bad('code must start with MC1:');
    const b64 = s.slice(MOD_PREFIX.length);
    if (!b64 || b64.length > MOD_LIMITS.maxCodeLength || !B64_RE.test(b64)) bad('code is not valid');
    const wl = {
      blocks: toSet(whitelist && whitelist.blocks),
      items: toSet(whitelist && whitelist.items),
      mobs: toSet(whitelist && whitelist.mobs),
    };
    let data;
    try { data = JSON.parse(decodeBase64Url(b64)); } catch (e) { bad('code could not be read'); }
    if (!isPlain(data)) bad('code has the wrong shape');
    onlyKeys(data, ['v', 't', 's'], 'mod');
    if (data.v !== 1) bad('unsupported mod version');
    if (!Array.isArray(data.t)) bad('mod has no triggers');
    if (data.t.length > MOD_LIMITS.maxTriggers) bad('too many triggers');
    let sprites;
    if (hasOwn(data, 's')) {
      if (!Array.isArray(data.s) || data.s.length > SPRITE_LIMITS.maxSprites) bad('bad sprite list');
      sprites = data.s.map((x, i) => parseSprite(x, `sprite ${i + 1}`));
    }
    const t = data.t.map((x, i) => parseTrigger(x, wl, `trigger ${i + 1}`, sprites ? sprites.length : 0));
    const total = t.reduce((n, x) => n + x.a.length, 0);
    if (total > MOD_LIMITS.maxActions) bad(`too many actions (max ${MOD_LIMITS.maxActions})`);
    return { ok: true, mod: sprites ? { v: 1, t, s: sprites } : { v: 1, t } };
  } catch (e) {
    if (e instanceof Bad) return { ok: false, error: e.message };
    return { ok: false, error: 'code could not be read' };
  }
}

function dispatch(api, a, sp) {
  try {
    if (SPRITE_ACTIONS.includes(a.do)) { if (typeof api.sprite === 'function' && Number.isInteger(sp)) api.sprite(sp, a); return; }
    switch (a.do) {
      case 'placeBlock': if (typeof api.placeBlock === 'function') api.placeBlock(a.name, a.x, a.y, a.z); break;
      case 'giveItem': if (typeof api.giveItem === 'function') api.giveItem(a.name, a.n); break;
      case 'spawnMob': if (typeof api.spawnMob === 'function') api.spawnMob(a.name); break;
      case 'setTime': if (typeof api.setTime === 'function') api.setTime(a.time); break;
      case 'chat': if (typeof api.chat === 'function') api.chat(a.text); break;
      case 'teleport': if (typeof api.teleport === 'function') api.teleport(a.x, a.y, a.z); break;
      case 'setGravity': if (typeof api.setGravity === 'function') api.setGravity(a.on); break;
      case 'jump': if (typeof api.jump === 'function') api.jump(a.power); break;
      case 'movePlayer': if (typeof api.movePlayer === 'function') api.movePlayer(a.n, a.dir); break;
      case 'broadcast': if (typeof api.broadcast === 'function') api.broadcast(a.msg); break;
      default: break; // unknown actions are ignored
    }
  } catch (e) {
    // one failing action must never stop the rest of the mod
  }
}

const MAX_QUEUE = 1000;

// Runs a mod that parseModCode accepted. "start" actions run now; the game then
// calls handle.tick(dtSeconds) every frame and handle.onKey(keyName) on key presses.
// No timers are created, so handle.stop() is all the cleanup there is.
export function runMod(mod, api) {
  const triggers = mod && Array.isArray(mod.t) ? mod.t : [];
  let clock = 0;
  let stopped = false;
  let queue = []; // { at, a }
  const every = triggers.filter((t) => t.on === 'every').map((t) => ({ t, next: t.secs }));

  const schedule = (t, base) => {
    for (const a of t.a || []) {
      if (queue.length >= MAX_QUEUE) return;
      queue.push({ at: base + (typeof a.d === 'number' ? a.d : 0), a, sp: t.sp });
    }
  };
  const message = (msg) => { for (const t of triggers) if (t.on === 'msg' && t.msg === msg) schedule(t, clock); };
  const callApi = api && typeof api === 'object' ? { ...api, broadcast: (m) => { message(m); if (typeof api.broadcast === 'function') api.broadcast(m); } } : api;
  const flush = () => {
    if (!queue.length) return;
    const due = queue.filter((q) => q.at <= clock).sort((p, q) => p.at - q.at);
    if (!due.length) return;
    queue = queue.filter((q) => q.at > clock);
    for (const q of due) { if (stopped) return; dispatch(callApi, q.a, q.sp); }
  };

  for (const t of triggers) if (t.on === 'start') schedule(t, 0);
  flush();

  return {
    tick(dt) {
      if (stopped || !isNum(dt) || dt <= 0) return;
      clock += Math.min(dt, 5);
      for (const e of every) {
        let guard = 0;
        while (e.next <= clock && guard++ < 5) { schedule(e.t, e.next); e.next += e.t.secs; }
        if (e.next <= clock) e.next = clock + e.t.secs; // long stall: skip, do not replay
      }
      flush();
    },
    onKey(key) {
      if (stopped) return;
      for (const t of triggers) if (t.on === 'key' && t.key === key) schedule(t, clock);
      flush();
    },
    onClick(sp) {
      if (stopped) return;
      for (const t of triggers) if (t.on === 'click' && t.sp === sp) schedule(t, clock);
      flush();
    },
    onMessage(msg) {
      if (stopped) return;
      message(String(msg));
      flush();
    },
    stop() { stopped = true; queue = []; },
    get stopped() { return stopped; },
  };
}
