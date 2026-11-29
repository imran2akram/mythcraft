// Multiplayer: everyone who types the same world name plays in the same world.
// Uses the page's `room` capability: players see each other, blocks placed or broken are shared,
// and chat goes to everyone in the world. Nothing is stored on a server, so a multiplayer world
// lasts while people are in it; someone joining later gets the changes from the players already there.
import * as THREE from 'three';
import { buildPlayer } from './playermodel.js';

let room = null;            // the room capability, or null when this view cannot connect
let world = null;           // the named room for the world being played
let hooks = null;           // { scene, applyBlock(x, y, z, id), chat(text), notice(text), maxBlockId }
const edits = new Map();    // "x,y,z" -> block id, every change made in this world (for late joiners)
const remotes = new Map();  // peer -> { model, tag, last }
let presenceT = 0;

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

function applyRemote(d) {
  if (!d || !isInt(d.x) || !isInt(d.y) || !isInt(d.z) || !isInt(d.id)) return;
  if (d.id < 0 || d.id > hooks.maxBlockId) return;
  edits.set(`${d.x},${d.y},${d.z}`, d.id);
  hooks.applyBlock(d.x, d.y, d.z, d.id);
}

// Send every change made so far, in small pieces (each message must stay under 4 KiB).
function sendSync() {
  const all = [...edits].map(([k, id]) => [...k.split(',').map(Number), id]);
  for (let i = 0; i < all.length; i += 150) {
    world.emit('sync', { e: all.slice(i, i + 150) }).catch(() => {});
  }
}

const nameOf = peer => {
  const n = peer && peer.presence && peer.presence.n;
  return typeof n === 'string' && n.trim() ? n.slice(0, 16) : 'Player';
};

// Join the world called `worldName`. Rejects if the room will not let us in.
export async function join(worldName, gameHooks) {
  hooks = gameHooks;
  edits.clear();
  world = await room.join(roomName(worldName));
  world.on('block', msg => { if (!msg.sameTab) applyRemote(msg.data); });
  world.on('hello', msg => { if (!msg.sameTab) sendSync(); });
  world.on('sync', msg => {
    if (msg.sameTab || !msg.data || !Array.isArray(msg.data.e)) return;
    for (const e of msg.data.e) if (Array.isArray(e)) applyRemote({ x: e[0], y: e[1], z: e[2], id: e[3] });
  });
  world.on('chat', msg => {
    if (msg.sameTab || !msg.data || typeof msg.data.t !== 'string') return;
    const peer = world.peers().find(p => p.peer === msg.peer);
    hooks.chat(`<${nameOf(peer)}> ${msg.data.t.slice(0, 120)}`);
  });
  world.onPeers(change => {
    for (const p of change.joined) if (!p.isMe) hooks.notice(`${nameOf(p)} joined the world`);
    for (const p of change.left) {
      if (!p.isMe) hooks.notice(`${nameOf(p)} left the world`);
      dropRemote(p.peer);
    }
  });
  world.emit('hello', {}).catch(() => {});
}

export async function leave() {
  for (const peer of [...remotes.keys()]) dropRemote(peer);
  const w = world;
  world = null;
  edits.clear();
  if (w) await w.leave().catch(() => {});
}

// A block this player changed: share it.
export function sendBlock(x, y, z, id) {
  if (!world) return;
  edits.set(`${x},${y},${z}`, id);
  world.emit('block', { x, y, z, id }).catch(() => {});
}

export function sendChat(text) {
  if (world) world.emit('chat', { t: text.slice(0, 120) }).catch(() => {});
}

export const playerCount = () => (world ? world.peers().length : 0);

function nameTag(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.45)';
  g.fillRect(0, 0, 256, 48);
  g.fillStyle = '#ffffff';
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
  remotes.delete(peer);
}

// Every frame: send where we are (a few times a second) and move the other players.
// `me`: { name, charId, x, y, z, yaw }
export function update(dt, me) {
  if (!world) return;
  presenceT -= dt;
  if (presenceT <= 0) {
    presenceT = 0.1;
    world.presence({
      n: me.name.slice(0, 16), c: me.charId,
      x: Math.round(me.x * 100) / 100, y: Math.round(me.y * 100) / 100, z: Math.round(me.z * 100) / 100,
      yw: Math.round(me.yaw * 100) / 100,
    }).catch(() => {});
  }
  const seen = new Set();
  for (const p of world.peers()) {
    if (p.isMe && p.sameTab) continue;
    const pr = p.presence || {};
    if (![pr.x, pr.y, pr.z].every(v => typeof v === 'number' && Number.isFinite(v))) continue;
    seen.add(p.peer);
    let r = remotes.get(p.peer);
    if (!r || r.name !== nameOf(p)) {
      dropRemote(p.peer);
      const model = buildPlayer();
      model.group.add(nameTag(nameOf(p)));
      hooks.scene.add(model.group);
      r = { model, name: nameOf(p) };
      remotes.set(p.peer, r);
      model.group.position.set(pr.x, pr.y, pr.z);
    }
    const g = r.model.group;
    const before = g.position.clone();
    g.position.lerp(new THREE.Vector3(pr.x, pr.y, pr.z), Math.min(1, dt * 10));
    if (typeof pr.yw === 'number') g.rotation.y = pr.yw + Math.PI;
    r.model.update(Math.hypot(g.position.x - before.x, g.position.z - before.z));
  }
  for (const peer of [...remotes.keys()]) if (!seen.has(peer)) dropRemote(peer);
}
