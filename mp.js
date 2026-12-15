// Multiplayer: everyone who types the same world name plays in the same world.
// Uses the page's `room` capability: players see each other, blocks placed or broken are shared,
// and chat goes to everyone in the world. Nothing is stored on a server, so a multiplayer world
// lasts while people are in it; someone joining later gets the changes from the players already there.
import { SINGLE_BIOMES, rulesFrom, changedRules } from './worldrules.js';
import * as THREE from 'three';
import { buildPlayer } from './playermodel.js';
import { decodeSkin, skinLook } from './extras.js';
import { lookFor, parseLook } from './characters.js';
import { sizeOfStage } from './upgrades.js';
import { makeFlag } from './flagmesh.js';
import { K9_MODE_IDS } from './k9modes.js';
import { readPresence } from './customchars.js';
import * as ZC from './zombiecurse.js';       // Zombie Curse: presence field zc:1 = a plain zombie, no name tag
import { cleanId, cleanCode } from './friends.js';       // friends and groups: presence fields fid (device id) and gc (group code)
import { cleanClassic } from './mclike.js';
import { readMixPresence } from './mixes.js';
import { unpackSquad } from './overmonlogic.js';
import { makeFollowers, updateFollowers } from './overmonmodel.js';
import { unpackPresence } from './companionlogic.js';
import { makeRemoteCompanions, updateRemoteCompanions } from './companionremote.js';
import { robotLook } from './trustsim.js';
import * as RS from './realsword.js';                  // Real Sword Fighting: body parts, lost limbs (realsword.js)
import { cleanJob } from './teamjobs.js';             // Team Battle jobs ride on presence field jb
import { popLimb } from './limbfx.js';        // Who Can You Trust?: everybody is a lightbulb robot

let room = null;            // the room capability, or null when this view cannot connect
let world = null;           // the named room for the world being played
let hooks = null;           // { scene, applyBlock(x, y, z, id), chat(text), notice(text), maxBlockId }
const edits = new Map();    // "dimension x,y,z" -> block id, every change made in this world (for late joiners)
const remotes = new Map();  // peer -> { model, tag, last }
let presenceT = 0;
let worldOpts = null;       // the world's settings (game mode, seed, ...), shared with anyone who joins later
let myDim = 'overworld';    // the dimension this player is in; other players' changes elsewhere don't show here
let myZc = false;           // am I cursed? (then other players' name tags are hidden)
let myTeam = '';            // this player's Team Battle team ('r' or 'b'), from the presence we send
let ready = false;          // false while the world is still being made: block changes wait in `pending`
const pending = [];

// Ask for the room once at startup. Resolves to true when multiplayer can work here.
export async function connect() {
  try {
    room = window.claude && window.claude.use ? await window.claude.use('room') : null;
  } catch (e) {
    room = null;
  }
  return !!room;
}

export const available = () => !!room;
export const active = () => !!world;

// Room names allow a-z, 0-9, '.', '_' and '-'. The same world name always gives the same room.
export function roomName(worldName) {
  const slug = worldName.toLowerCase().trim().replace(/[^a-z0-9_.-]+/g, '-').replace(/^-+|-+$/g, '');
  return `world-${slug || 'world'}`.slice(0, 48);
}

const isInt = v => Number.isInteger(v);
const DIMS = ['overworld', 'nether', 'end', 'moon', 'mars', 'upside', 'dream', 'crystal', 'bedrock'];
// A dimension name from another player. Pages from before the Nether don't send one: that means the Overworld.
const cleanDim = d => (DIMS.includes(d) ? d : 'overworld');

function applyRemote(d) {
  if (!d || !isInt(d.x) || !isInt(d.y) || !isInt(d.z) || !isInt(d.id)) return;
  if (d.id < 0 || d.id > hooks.maxBlockId) return;
  const dim = cleanDim(d.dm);
  edits.set(`${dim} ${d.x},${d.y},${d.z}`, d.id);
  if (ready) hooks.applyBlock(d.x, d.y, d.z, d.id, dim, d.d); else pending.push({ ...d, dm: dim });
}

// The world has been made: apply the block changes that arrived while it was being made.
export function markReady() {
  ready = true;
  for (const d of pending) hooks.applyBlock(d.x, d.y, d.z, d.id, d.dm, d.d);
  pending.length = 0;
}

const MODES = ['survival', 'hardcore', 'creative', 'spectator'];
const DIFFICULTIES = ['Peaceful', 'Easy', 'Normal', 'Hard'];
const TYPES = ['default', 'flat', 'amplified', 'large', 'single'];
// Every game mode the multiplayer create screen can pick (must match modes.js PLAY_IDS: test/modes2.test.mjs checks).
export const PLAYS = ['normal', 'treasure', 'race', 'seek', 'contest', 'snow', 'team', 'trust', 'parkour', 'tntrun', 'spleef', 'koth', 'waves', 'bossrush', 'scavenger', 'story', 'cook', 'carpetrace', 'wizardduel', ...K9_MODE_IDS];
const GOALS = [1, 3, 5, 7, 10, 15, 20, 100];     // Team Battle length in days (same as the goal choices on the screens)
// Settings from another player are checked before use.
function cleanOpts(o) {
  if (!o || !MODES.includes(o.mode) || !DIFFICULTIES.includes(o.difficulty) || !TYPES.includes(o.type)) return null;
  if (!Number.isInteger(o.seed)) return null;
  const play = PLAYS.includes(o.play) ? o.play : 'normal';                  // game mode: Treasure Hunt, Race, ...
  const cm = [5, 10, 15].includes(o.cm) ? o.cm : 10;                         // Building Contest minutes
  const gd = GOALS.includes(o.gd) ? o.gd : 10;                                // Team Battle: days to play
  const hf = o.hf === 'b' ? 'b' : 'r';                                        // Team Battle: the team that hunts first
  const pd = [0, 1, 2, 3].includes(o.pd) ? o.pd : 2;                          // Team Battle: peace days
  const bt = ['survive', 'ctf', 'hs'].includes(o.bt) ? o.bt : 'survive';        // Team Battle type: Survive, Capture the Flag, Hide and Seek
  const tn = Number.isInteger(o.tn) && o.tn >= 4 && o.tn <= 15 ? o.tn : 8;                                  // Who Can You Trust?: players (robot AIs fill empty seats)
  const tf = Number.isInteger(o.tf) && o.tf >= 1 && o.tf <= 7 ? o.tf : 1;                                    // ... Foes
  const tr = typeof o.tr === 'string' ? [...new Set(o.tr.split(''))].filter(c => c === 'd' || c === 'e').join('') : 'de';   // ... special roles: d Death Stalker, e Deafling
  const tl = [0, 15, 30, 45, 60, 90].includes(o.tl) ? o.tl : 0;                  // party time limit in minutes (0 = off)
  const biome = o.type === 'single' && SINGLE_BIOMES.includes(o.biome) ? o.biome : undefined;       // Single Biome worlds
  const rules = changedRules(rulesFrom(o.rules));                                                        // Game Rules
  return { mode: o.mode, difficulty: o.difficulty, type: o.type, biome, rules, seed: o.seed, cheats: o.cheats === true, structures: o.structures !== false, play, cm, gd, pd, hf, bt, tn, tf, tr, tl, cl: cleanClassic(o.cl), rs: o.rs === true };
}

// Send every change made so far, in small pieces (each message must stay under 4 KiB).
// An entry is [x, y, z, id], plus the dimension's name when it is not the Overworld.
function sendSync() {
  const all = [...edits].map(([k, id]) => {
    const [dim, pos] = k.split(' ');
    const e = [...pos.split(',').map(Number), id];
    return dim === 'overworld' ? e : [...e, dim];
  });
  for (let i = 0; i < all.length; i += 50) {
    world.emit('sync', { e: all.slice(i, i + 50) }).catch(() => {});
  }
}

const nameOf = peer => {
  const n = peer && peer.presence && peer.presence.n;
  return typeof n === 'string' && n.trim() ? n.slice(0, 16) : 'Player';
};

// Join the world called `worldName`. Rejects if the room will not let us in.
// `myOpts` are the settings this player picked. If someone is already playing there, their world's
// settings win (everyone must share one world); otherwise this player's settings start the world.
// Resolves { opts, host } where `host` is true when this player started the world.
export async function join(worldName, gameHooks, myOpts) {
  hooks = gameHooks;
  edits.clear();
  ready = false;
  pending.length = 0;
  worldOpts = null;
  myDim = 'overworld';
  world = await room.join(roomName(worldName));
  let gotOpts;
  const optsArrived = new Promise(resolve => { gotOpts = resolve; });
  world.on('opts', msg => {
    if (msg.sameTab || worldOpts) return;
    const o = cleanOpts(msg.data);
    if (o) gotOpts(o);
  });
  world.on('block', msg => { if (!msg.sameTab) applyRemote(msg.data); });
  world.on('hello', msg => {
    if (msg.sameTab) return;
    if (worldOpts) world.emit('opts', worldOpts).catch(() => {});
    sendSync();
  });
  world.on('sync', msg => {
    if (msg.sameTab || !msg.data || !Array.isArray(msg.data.e)) return;
    for (const e of msg.data.e) if (Array.isArray(e)) applyRemote({ x: e[0], y: e[1], z: e[2], id: e[3], dm: e[4] });
  });
  // another player hit someone; only the player who was hit takes the damage
  world.on('hit', msg => {
    if (msg.sameTab || !msg.data || msg.data.target !== myPeer()) return;
    const dmg = Number(msg.data.dmg);
    if (!(dmg > 0 && dmg <= 25)) return;
    const from = world.peers().find(p => p.peer === msg.peer);
    const pr = (from && from.presence) || {};
    if (cleanDim(pr.dm) !== myDim) return;                  // can't be hit from another dimension
    const w = typeof msg.data.w === 'string' ? msg.data.w.replace(/[^\p{L}\p{N} '\-]/gu, '').slice(0, 32) : '';     // what they hit you with
    const part = RS.cleanPart(msg.data.p);                  // Real Sword Fighting: the body part ('ll', 'rl', 'la', 'ra', 'h', 'b'), or '' when off
    hooks.onHit(dmg, { x: Number(pr.x) || 0, z: Number(pr.z) || 0 }, nameOf(from), msg.peer, w, part);
  });
  // game mode messages (topic "gm"): small { k: kind, ... } objects, handled in modes.js
  world.on('gm', msg => {
    if (msg.sameTab || !msg.data || typeof msg.data !== 'object' || !hooks.game) return;
    hooks.game(msg.data, msg.peer);
  });
  world.on('died', msg => {
    if (msg.sameTab || !msg.data) return;
    const who = nameOf(world.peers().find(p => p.peer === msg.peer));
    const by = typeof msg.data.by === 'string' ? msg.data.by.slice(0, 16) : '';
    hooks.chat(by ? `${who} was defeated by ${by}` : `${who} was defeated`);
    if (hooks.onDied) hooks.onDied(by, msg.peer);
  });
  // a hunter's EMP: switches off powers for a few seconds (only if the sender is a hunter)
  world.on('emp', msg => {
    if (msg.sameTab || !msg.data) return;
    const from = world.peers().find(p => p.peer === msg.peer);
    const secs = Number(msg.data.secs);
    if (from && from.presence && from.presence.r === 'hunter' && secs > 0 && secs <= 10 && hooks.onEmp) hooks.onEmp(secs);
  });
  world.on('chat', msg => {
    if (msg.sameTab || !msg.data || typeof msg.data.t !== 'string') return;
    const peer = world.peers().find(p => p.peer === msg.peer);
    const cpr = (peer && peer.presence) || {};
    if (hooks.allowChat && !hooks.allowChat(cleanId(cpr.fid), cleanCode(cpr.gc), msg.data.fo === 1)) return;     // Safety: blocked players, chat with friends only / nobody
    if (msg.data.tc === 1) {                                 // team chat: only the sender's team sees it (never from spectators)
      const pr = (peer && peer.presence) || {};
      if (!myTeam || pr.tm !== myTeam || pr.ot === 1) return;
      hooks.chat(`<${nameOf(peer)}> [team] ${msg.data.t.slice(0, 120)}`);
      return;
    }
    hooks.chat(`<${nameOf(peer)}> ${msg.data.t.slice(0, 120)}`);
  });
  // people already here when we arrive show up as "joined" for a moment; only announce later arrivals
  const joinedAt = Date.now();
  world.onPeers(change => {
    if (Date.now() - joinedAt > 2500) for (const p of change.joined) if (!p.isMe) hooks.notice(`${nameOf(p)} joined the world`);
    for (const p of change.left) {
      if (!p.isMe) hooks.notice(`${nameOf(p)} left the world`);
      dropRemote(p.peer);
    }
  });
  world.emit('hello', {}).catch(() => {});
  // wait a moment for players already here to say what this world is
  const theirs = await Promise.race([optsArrived, new Promise(r => setTimeout(() => r(null), 1500))]);
  worldOpts = theirs || cleanOpts(myOpts) || myOpts;
  return { opts: worldOpts, host: !theirs };
}

export async function leave() {
  for (const peer of [...remotes.keys()]) dropRemote(peer);
  const w = world;
  world = null;
  worldOpts = null;
  ready = false;
  pending.length = 0;
  edits.clear();
  if (w) await w.leave().catch(() => {});
}

// A block this player changed: share it.
// `data` is the block's details (banner colour, sign text...), if it has any. Late joiners get the blocks but not the details.
export function sendBlock(x, y, z, id, dim = 'overworld', data = null) {
  if (!world) return;
  edits.set(`${dim} ${x},${y},${z}`, id);
  world.emit('block', data ? { x, y, z, id, dm: dim, d: data } : { x, y, z, id, dm: dim }).catch(() => {});
}

// A hunter's EMP pulse: tell everyone to switch their powers off for `secs` seconds.
export function sendEmp(secs) {
  if (world) world.emit('emp', { secs }).catch(() => {});
}

// This page's own peer label in the world, once the room has answered.
export function myPeer() {
  if (!world) return null;
  const me = world.peers().find(p => p.isMe && p.sameTab);
  return me ? me.peer : null;
}

// Everyone in the world for the player list: { peer, name, role, hp, isMe, x, y, z }.
export function players() {
  if (!world) return [];
  return world.peers().map(p => {
    const pr = p.presence || {};
    return {
      peer: p.peer, name: nameOf(p), isMe: p.isMe && p.sameTab,
      role: pr.r === 'hunter' ? 'hunter' : 'player',
      hp: typeof pr.hp === 'number' ? Math.max(0, Math.min(100, pr.hp)) : 20,
      tm: pr.tm === 'r' || pr.tm === 'b' ? pr.tm : '', hd: pr.hd === 1, su: Number(pr.su) || 0, sg: Number.isInteger(pr.sg) ? pr.sg : -1, jt: Number(pr.jt) || 0, cr: pr.cr === 1 || pr.cr === 2 ? pr.cr : 0, ot: pr.ot === 1, cf: pr.cf === 'r' || pr.cf === 'b' ? pr.cf : '',        // snowball team, name tag hidden (Hide and Seek)
      x: Number(pr.x), y: Number(pr.y), z: Number(pr.z), dim: cleanDim(pr.dm), sleeping: pr.sl === 1,
      fid: cleanId(pr.fid), gc: cleanCode(pr.gc), yw: Number(pr.yw) || 0, jb: cleanJob(pr.jb), lp: RS.parseLost(pr.lp),
    };
  });
}

// The main colour of a player's look (their shirt) as '#rrggbb', for the Captain vote buttons. Not for the player themself (main.js knows that look).
export function lookColor(peer) {
  const p = world && world.peers().find(x => x.peer === peer);
  const pr = (p && p.presence) || {};
  const cp = readPresence(pr) || readMixPresence(pr);
  const look = cp ? cp.look : lookFor(typeof pr.c === 'string' ? pr.c.slice(0, 24) : '');
  const v = look && Number.isFinite(look.shirt) ? look.shirt : parseLook('').shirt;
  return v === null ? '' : `#${v.toString(16).padStart(6, '0')}`;
}

// Is anyone else here playing as a hunter?
export const humanHunterHere = () => players().some(p => !p.isMe && p.role === 'hunter');

// The other player a ray from `o` along `d` hits first, within `maxD`: { peer, role, name, hp, t } or null.
export function raycastPlayers(o, d, maxD) {
  let best = null;
  for (const p of players()) {
    if (p.isMe || p.ot || p.dim !== myDim || (hooks.peaceHides && hooks.peaceHides(p.peer)) || ![p.x, p.y, p.z].every(Number.isFinite)) continue;
    const min = [p.x - 0.35, p.y, p.z - 0.35], max = [p.x + 0.35, p.y + 1.85, p.z + 0.35];
    const oa = [o.x, o.y, o.z], da = [d.x, d.y, d.z];
    let t0 = 0, t1 = maxD, ok = true;
    for (let k = 0; k < 3 && ok; k++) {
      if (Math.abs(da[k]) < 1e-9) { if (oa[k] < min[k] || oa[k] > max[k]) ok = false; continue; }
      let a = (min[k] - oa[k]) / da[k], b = (max[k] - oa[k]) / da[k];
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      if (t0 > t1) ok = false;
    }
    if (ok && (!best || t0 < best.t)) {
      const hx = o.x + d.x * t0, hy = o.y + d.y * t0, hz = o.z + d.z * t0;        // where it hit: Real Sword Fighting picks the body part from it
      best = { peer: p.peer, role: p.role, name: p.name, hp: p.hp, t: t0, fy: (hy - p.y) / 1.85, lat: RS.sideOf(hx, hz, p.x, p.z, p.yw + Math.PI, 0.35) };
    }
  }
  return best;
}

export function sendHit(peer, dmg, weapon = '', part = '') {
  if (!world) return;
  const p = RS.cleanPart(part);
  world.emit('hit', { target: peer, dmg, w: String(weapon).slice(0, 32), ...(p ? { p } : {}) }).catch(() => {});
  const r = remotes.get(peer);
  if (r) r.flashT = 0.3;                // show the hit straight away
}

export function sendDied(byName) {
  if (world) world.emit('died', { by: byName || '' }).catch(() => {});
}

// A game mode message to everyone (kept small: each message must stay under 4 KiB).
export function sendGame(obj) {
  if (!world) return;
  if (JSON.stringify(obj).length > 1000) return;
  world.emit('gm', obj).catch(() => {});
}

export function sendChat(text, team = false, friendsOnly = false) {
  if (world) world.emit('chat', team ? { t: text.slice(0, 120), tc: 1 } : { t: text.slice(0, 120), ...(friendsOnly ? { fo: 1 } : {}) }).catch(() => {});
}

export const playerCount = () => (world ? world.peers().length : 0);

function nameTag(text, color = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.45)';
  g.fillRect(0, 0, 256, 48);
  g.fillStyle = color;
  g.font = '28px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 26);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  sprite.scale.set(1.6, 0.3, 1);
  sprite.position.y = 2.35;
  return sprite;
}

function dropRemote(peer) {
  const r = remotes.get(peer);
  if (!r) return;
  hooks.scene.remove(r.model.group);
  if (r.ov) hooks.scene.remove(r.ov.group);          // their Overmon squad
  if (r.mc) hooks.scene.remove(r.mc.group);          // their Mythic Companions
  remotes.delete(peer);
}

// Every frame: send where we are (a few times a second) and move the other players.
// `me`: { name, charId, custom (look and powers of a custom character), role, sleeping, hp, x, y, z, yaw, dim }
export function update(dt, me) {
  if (!world) return;
  myDim = cleanDim(me.dim);
  myZc = ZC.readPresence(me.extra);
  myTeam = me.extra && (me.extra.tm === 'r' || me.extra.tm === 'b') ? me.extra.tm : '';
  presenceT -= dt;
  if (presenceT <= 0) {
    presenceT = 0.1;
    world.presence({
      n: me.name.slice(0, 16), c: me.charId, r: me.role || 'player', hp: Math.round(me.hp ?? 20),
      x: Math.round(me.x * 100) / 100, y: Math.round(me.y * 100) / 100, z: Math.round(me.z * 100) / 100,
      yw: Math.round(me.yaw * 100) / 100, dm: myDim, sl: me.sleeping ? 1 : 0, ...(me.custom || {}), ...(me.extra || {}),
    }).catch(() => {});
  }
  const seen = new Set();
  for (const p of world.peers()) {
    if (p.isMe && p.sameTab) continue;
    const pr = p.presence || {};
    if (![pr.x, pr.y, pr.z].every(v => typeof v === 'number' && Number.isFinite(v))) continue;
    if (cleanDim(pr.dm) !== myDim) continue;                // in another dimension: hidden (dropped below)
    seen.add(p.peer);
    let r = remotes.get(p.peer);
    const charId = typeof pr.c === 'string' ? pr.c.slice(0, 24) : '';
    if (pr.ot === 1) { dropRemote(p.peer); continue; }                              // a spectator (out of a Team Battle): not shown
    const tmNow = pr.tm === 'r' || pr.tm === 'b' ? pr.tm : '';
    const cp = readPresence(pr) || readMixPresence(pr);                            // a custom character sends its look (validated)
    const label = `${hooks.tagPrefix ? hooks.tagPrefix(p.peer) : ''}${(cp && cp.cname) || nameOf(p)}`;       // 👑 Captain, ⭐ Deputy; a hybrid shows its creature name
    const lookKey = cp ? pr.cl : '';
    const sk = !cp && charId === 'player' && typeof pr.sk === 'string' ? pr.sk.slice(0, 33) : '';     // skin and cape (extras.js)
    const zc = ZC.readPresence(pr);                                                  // a cursed player looks like a plain zombie
    const rb = typeof pr.rb === 'string' && /^[0-9a-f]{6}$/.test(pr.rb) ? pr.rb : '';                  // Who Can You Trust?: a lightbulb robot in this colour
    if (!r || r.name !== label || r.charId !== charId || r.tm !== tmNow || r.zc !== zc || r.sk !== sk || r.lookKey !== lookKey || r.rb !== rb) {
      dropRemote(p.peer);
      const skin = decodeSkin(sk);
      const model = buildPlayer(zc ? ZC.ZOMBIE_LOOK : rb ? parseLook(robotLook(rb)) : cp ? cp.look : skin ? { ...lookFor(charId), ...skinLook(skin) } : lookFor(charId));
      const tag = nameTag(label, tmNow === 'r' ? '#ff7070' : tmNow === 'b' ? '#70a8ff' : '#ffffff');   // team-coloured name tag
      model.group.add(tag);
      hooks.scene.add(model.group);
      r = { zc, model, name: label, charId, tag, tm: tmNow, sk, rb, lookKey, powers: cp ? cp.powers : [], lp: '?' };
      remotes.set(p.peer, r);
      model.group.position.set(pr.x, pr.y, pr.z);
    }
    const g = r.model.group;
    // flash red when hit
    r.flashT = Math.max(0, (r.flashT || 0) - dt);
    const red = r.flashT > 0;
    const hid = !!(hooks.peaceHides && hooks.peaceHides(p.peer));       // Team Battle peace time: enemies can't see each other
    g.visible = !hid;
    const spy = !!(hooks.spySees && hooks.spySees()) && pr.tm && pr.tm !== myTeam;    // a Spy sees enemy name tags for a few seconds
    r.tag.visible = (pr.hd !== 1 || spy) && !hid && !zc && !myZc;                    // hiders in Hide and Seek have no name tag
    if ((pr.qt === 1) !== !!r.faded) {                      // Shadow armour: half as easy to see
      r.faded = pr.qt === 1;
      g.traverse(o => { if (o.material && o.material !== r.tag.material) { o.material.transparent = r.faded; o.material.opacity = r.faded ? 0.5 : 1; o.material.needsUpdate = true; } });
    }
    const glow = red ? 0xaa0000 : pr.tm === 'r' ? 0x771111 : pr.tm === 'b' ? 0x112288 : 0x000000;   // flash red, or tint by team
    if (glow !== r.glow) {
      r.glow = glow;
      g.traverse(o => { if (o.material && o.material.emissive) o.material.emissive.setHex(glow); });
    }
    if (r.base === undefined) r.base = g.scale.x;                 // Team Battle: Babies are small, Legends big
    const sz = r.base * sizeOfStage(Number.isInteger(pr.sg) ? pr.sg : 3);
    if (Math.abs(g.scale.x - sz) > 0.001) g.scale.setScalar(sz);
    const cf = pr.cf === 'r' || pr.cf === 'b' ? pr.cf : '';              // Capture the Flag: the flag on a carrier's back
    if (cf !== (r.cf || '')) {
      if (r.flag) { g.remove(r.flag); r.flag = null; }
      if (cf) { r.flag = makeFlag(cf, 0.5); r.flag.position.set(0, 0.7, -0.3); g.add(r.flag); }
      r.cf = cf;
    }
    const ovKey = typeof pr.ov === 'string' ? pr.ov.slice(0, 80) : '';             // their Overmon squad (overmon.js): up to 3 followers
    if (ovKey !== (r.ovKey || '')) {
      if (r.ov) { hooks.scene.remove(r.ov.group); r.ov = null; }
      const list = unpackSquad(ovKey);
      if (list.length) { r.ov = makeFollowers(list); hooks.scene.add(r.ov.group); }
      r.ovKey = ovKey;
    }
    const mcKey = typeof pr.mc === 'string' ? pr.mc.slice(0, 90) : '';             // their active Mythic Companions (companions.js): up to 3, validated
    if (mcKey !== (r.mcKey || '')) {
      if (r.mc) { hooks.scene.remove(r.mc.group); r.mc = null; }
      const mine = unpackPresence(mcKey);
      if (mine.length) { r.mc = makeRemoteCompanions(mine); hooks.scene.add(r.mc.group); }
      r.mcKey = mcKey;
    }
    const lp = RS.parseLost(pr.lp), lpKey = lp.join('');                   // lost limbs: hide them, with a poof when one just came off
    if (lpKey !== r.lp) {
      for (const part of lp) if (r.lp !== '?' && !r.lp.includes(part)) popLimb(hooks.scene, g.position.x, g.position.y + (part[1] === 'a' ? 1.1 : 0.4), g.position.z, r.model.limbColors[part], 0.22, g.position.y);
      r.lp = lpKey; r.model.setLost(lp);
    }
    r.model.setEmote(pr.em === 'w' || pr.em === 'd' ? pr.em : null);
    const before = g.position.clone();
    g.position.lerp(new THREE.Vector3(pr.x, pr.y, pr.z), Math.min(1, dt * 10));
    if (typeof pr.yw === 'number') g.rotation.y = pr.yw + Math.PI;
    r.model.update(Math.hypot(g.position.x - before.x, g.position.z - before.z));
    if (r.mc) updateRemoteCompanions(r.mc, g.position.x, g.position.y, g.position.z, typeof pr.yw === 'number' ? pr.yw : 0, dt);
    if (r.ov) updateFollowers(r.ov, g.position.x, g.position.y, g.position.z, typeof pr.yw === 'number' ? pr.yw : 0, dt);
  }
  for (const peer of [...remotes.keys()]) if (!seen.has(peer)) dropRemote(peer);
}
