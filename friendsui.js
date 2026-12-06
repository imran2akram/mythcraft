// The Friends screen (title, pause, or key K in a multiplayer world), friend request pop-ups and group chat.
// Logic is in friends.js; this file draws the screen and talks to multiplayer through `ctx`:
//   { players() (mp.js), send(obj) (a gm message), active(), dimension(), toast(a, b), chat(text), name(), safety() -> { chat, join } }
import { createFriends, cleanId, cleanName, partyWorld } from './friends.js';

let F = null, ctx = null, panel = null, popup = null, open = false;

const el = (tag, text, css) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (css) e.style.cssText = css; return e; };
const btn = (label, fn, css = '') => { const b = el('button', label, `font:inherit;font-size:9px;padding:4px 8px;margin:2px;cursor:pointer;${css}`); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); fn(); }); return b; };
const safeStore = () => { try { return window.localStorage; } catch (e) { return { getItem: () => null, setItem: () => {} }; } };

export function init(context) {
  ctx = context;
  F = createFriends(safeStore());
  panel = el('div', undefined, 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.72);overflow:auto;display:none;color:#fff;font-size:10px;line-height:1.8;padding:16px;');
  panel.id = 'friendsPanel';
  popup = el('div', undefined, 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:61;background:rgba(20,20,30,.92);border:2px solid #ffe27a;padding:8px 12px;color:#fff;font-size:10px;display:none;text-align:center;');
  popup.id = 'friendPopup';
  document.body.append(panel, popup);
  for (const [id, fn] of [['toFriends', openScreen], ['pauseFriends', openScreen]]) {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', e => { e.stopPropagation(); fn(); });
  }
}

// ---------- helpers for main.js ----------
export const myId = () => F.id;
export const isFriend = fid => !!(F && fid && F.isFriend(fid));
export const presenceExtra = () => (F ? F.presenceExtra() : {});
export const worldFor = typed => (F ? partyWorld(typed, F.group() && F.group().code) : typed);
export const group = () => (F ? F.group() : null);
export const friendList = () => (F ? F.list() : []);          // K10 mail: friends, who is a friend, who is blocked
export const isBlocked = id => !!F && F.isBlocked(id);
export function setName(n) { if (F) F.setName(n); }

// Called every ~5 seconds in a multiplayer world.
export function tick() { if (F) { F.seen(ctx.players().filter(p => !p.isMe && p.fid).map(p => ({ fid: p.fid, name: p.name }))); if (open) render(); } }

// Filter used by mp.js for chat from others.
export const allowChat = (fid, gc, friendsOnly) => (F ? F.chatAllowed(ctx.safety(), fid, gc, friendsOnly) : true);
// 👫 tag in front of group mates (friends in the same group) over their heads.
export function tagPrefix(peer) {
  const g = F && F.group();
  if (!g) return '';
  const p = ctx.players().find(o => o.peer === peer);
  return p && !p.isMe && p.gc === g.code ? '👫 ' : '';
}
// Group mates on this dimension for the map: [{ x, z }]
export function mapMarks() {
  const g = F && F.group();
  if (!g) return [];
  return ctx.players().filter(p => !p.isMe && p.gc === g.code && p.dim === ctx.dimension()).map(p => ({ x: p.x, z: p.z }));
}

// After joining a world: ok to stay? (the "only with friends present" rule; the first player in a world is always ok)
export async function joinOk(host) {
  if (!F || ctx.safety().join === 'Any' || host) return true;
  await new Promise(r => setTimeout(r, 1500));            // let the others' presence arrive
  return F.joinAllowed(ctx.safety(), ctx.players().filter(p => !p.isMe).map(p => p.fid), host);
}

// Chat commands: /g <message> (group chat). Returns lines to show, or null if not ours.
export function chatCommand(text) {
  const m = /^\/(g|group)\b\s*(.*)$/i.exec(text);
  if (!m) return null;
  if (!F.group()) return ['You are not in a group. Make one in the Friends screen (K).'];
  if (!ctx.active()) return ['Group chat works in a multiplayer world.'];
  if (!F.sendAllowed(ctx.safety())) return ['Chat is turned off in the Grown-up settings 🔒 (Safety).'];
  const out = F.groupChat(m[2]);
  if (!out) return ['Use /g <message> to talk to your group only.'];
  ctx.send(out);
  return [`<${ctx.name()}> [group] ${out.t}`];
}
// Normal chat is blocked when Safety says Nobody.
export const canSendChat = () => !F || F.sendAllowed(ctx.safety());
export const chatFlag = () => !!F && ctx.safety().chat === 'Friends only';      // my messages go to friends only

// A gm message from another player. Returns true when it was ours.
export function onGame(d, peer) {
  if (!F || !d || typeof d.k !== 'string' || !['frq', 'fra', 'frd', 'gin', 'gac', 'gch'].includes(d.k)) return false;
  const p = ctx.players().find(o => o.peer === peer);
  if (!p || p.isMe || !p.fid) return true;
  const ev = F.onMessage(d, p.fid, p.name, p.gc);
  if (!ev) return true;
  if (ev.type === 'gchat') { if (ctx.safety().chat !== 'Nobody') ctx.chat(`<${ev.name}> [group] ${ev.text}`); return true; }
  if (ev.type === 'request') ctx.toast('👫 Friend request', `${ev.name} wants to be friends.`);
  else if (ev.type === 'invite') ctx.toast('👫 Group invite', `${ev.name} invited you to "${ev.gname}".`);
  else if (ev.type === 'accepted') ctx.chat(`✅ ${ev.name} is now your friend!`);
  else if (ev.type === 'declined') ctx.chat(`${ev.name} is busy right now.`);
  else if (ev.type === 'joinedgroup') ctx.chat(`👫 ${ev.name} joined your group.`);
  else if (ev.type === 'friends') { ctx.send(ev.msg); ctx.chat(`✅ You and ${ev.name} are friends!`); }
  paintPopup();
  if (open) render();
  return true;
}

// ---------- the pop-up for the newest request or invite ----------
function paintPopup() {
  const r = F.requests()[0], i = F.invites()[0];
  popup.innerHTML = '';
  if (!r && !i) { popup.style.display = 'none'; return; }
  const item = i || r;
  popup.append(el('div', i ? `👫 ${i.name} invites you to the group "${i.gname}" (${i.code})` : `👫 ${r.name} wants to be your friend`));
  popup.append(btn('Accept ✅', () => { i ? doAcceptInvite(item.id) : doAccept(item.id); }, 'background:#2e8b3a;color:#fff;'));
  popup.append(btn('Decline ❌', () => { i ? doDeclineInvite(item.id) : doDecline(item.id); }, 'background:#a33;color:#fff;'));
  popup.style.display = 'block';
}
function doAccept(id) { const r = F.accept(id); if (r.msg) { ctx.send(r.msg); ctx.chat(`✅ ${r.name} is now your friend!`); } else ctx.chat('Friends list is full (100).'); after(); }
function doDecline(id) { ctx.send(F.decline(id).msg); after(); }
function doAcceptInvite(id) { const r = F.acceptInvite(id); if (r.msg) { ctx.send(r.msg); ctx.chat(`👫 You joined "${r.group.name}". Group code ${r.group.code}: type it as the world name to play together. Chat with /g.`); } after(); }
function doDeclineInvite(id) { F.declineInvite(id); after(); }
const after = () => { paintPopup(); if (open) render(); };

// ---------- the screen ----------
export function openScreen() {
  if (!F) return;
  open = true;
  if (document.pointerLockElement) document.exitPointerLock();
  panel.style.display = 'block';
  render();
}
export function closeScreen() { open = false; if (panel) panel.style.display = 'none'; }
export const toggle = () => (open ? closeScreen() : openScreen());
export const isOpen = () => open;

const section = (title, note) => { const d = el('div', undefined, 'background:rgba(0,0,0,.45);padding:8px;margin:8px auto;max-width:560px;'); d.append(el('div', title, 'font-size:11px;color:#ffe27a;')); if (note) d.append(el('div', note, 'font-size:8px;color:#bbb;')); return d; };
const row = (text, ...buttons) => { const r = el('div', undefined, 'display:flex;align-items:center;gap:4px;flex-wrap:wrap;'); r.append(el('span', text, 'flex:1;min-width:120px;')); r.append(...buttons); return r; };

function render() {
  panel.innerHTML = '';
  const live = ctx.active();
  const here = live ? ctx.players().filter(p => !p.isMe) : [];
  const hereIds = here.map(p => p.fid).filter(Boolean);
  const head = el('div', undefined, 'max-width:560px;margin:0 auto;display:flex;justify-content:space-between;align-items:center;');
  head.append(el('h2', 'Friends 👫', 'margin:0;font-size:14px;'), btn('Done', closeScreen));
  panel.append(head);

  // requests and invites
  const reqs = F.requests(), invs = F.invites();
  if (reqs.length || invs.length) {
    const s = section('Waiting for you');
    for (const r of reqs) s.append(row(`${r.name} wants to be friends`, btn('✅', () => doAccept(r.id)), btn('❌', () => doDecline(r.id))));
    for (const i of invs) s.append(row(`${i.name} invites you to "${i.gname}"`, btn('✅', () => doAcceptInvite(i.id)), btn('❌', () => doDeclineInvite(i.id))));
    panel.append(s);
  }

  // friends
  const fl = F.list();
  const s = section(`My friends (${fl.length}/100)`, 'Friends are saved on this device. Names cannot be checked, so only friend people you know.');
  if (!fl.length) s.append(el('div', 'No friends yet. In a multiplayer world press K and pick a player.'));
  for (const f of fl) {
    const st = F.status(f.id, hereIds);
    s.append(row(`${st === 'now' ? '🟢' : st === 'recent' ? '🟡' : '⚪'} ${f.name}${st === 'now' ? ' (here now)' : st === 'recent' ? ' (seen lately)' : ''}`,
      ...(F.group() && st === 'now' ? [btn('Invite 👫', () => invite(f.id))] : []),
      btn('Remove', () => { F.removeFriend(f.id); render(); })));
  }
  panel.append(s);

  // players here
  const ps = section('Players here', live ? 'Look at a player first and they show at the top.' : 'Join a multiplayer world to see players.');
  const lookedAt = ctx.lookedAt ? ctx.lookedAt() : null;
  const list = here.slice().sort((a, b) => (b.peer === lookedAt) - (a.peer === lookedAt));
  for (const p of list) {
    const label = `${p.peer === lookedAt ? '👀 ' : ''}${p.name}${p.gc && F.group() && p.gc === F.group().code ? ' 👫' : ''}`;
    if (!p.fid) { ps.append(row(`${label} (old version, cannot be added)`)); continue; }
    const bs = [];
    if (F.isBlocked(p.fid)) bs.push(btn('Unblock', () => { F.unblock(p.fid); render(); }));
    else {
      if (!F.isFriend(p.fid)) bs.push(btn('Add friend ➕', () => sendRequest(p)));
      else if (F.group()) bs.push(btn('Invite 👫', () => invite(p.fid)));
      bs.push(btn('Block 🚫', () => { F.block(p.fid, p.name); ctx.chat(`🚫 ${p.name} is blocked. You will not see their chat.`); render(); }));
    }
    ps.append(row(label + (F.isFriend(p.fid) ? ' ⭐' : '') + (F.isBlocked(p.fid) ? ' (blocked)' : ''), ...bs));
  }
  panel.append(ps);

  // group
  const g = F.group();
  const gs = section('My group', 'A group is a party. Members share a 4-letter code.');
  if (!g) {
    const input = el('input', undefined, 'font:inherit;font-size:10px;padding:4px;width:170px;');
    input.maxLength = 16; input.placeholder = 'Group name'; input.autocomplete = 'off';
    input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') make(); });
    const make = () => { const r = F.createGroup(input.value); if (r.error) { input.placeholder = 'Type a name (letters, numbers)'; input.value = ''; } else render(); };
    gs.append(row('', input, btn('Make group', make)));
  } else {
    const mates = here.filter(p => p.gc === g.code).map(p => p.name);
    gs.append(el('div', `${g.name}   Code: ${g.code}`, 'font-size:12px;color:#ff9be0;'));
    gs.append(el('div', `Here now: ${[ctx.name(), ...mates].join(', ')}`));
    gs.append(el('div', `Play together: type ${g.code} as the World name in Multiplayer. Group chat: /g hello`, 'font-size:8px;color:#bbb;'));
    gs.append(btn('Leave group', () => { F.leaveGroup(); render(); }));
  }
  panel.append(gs);

  // blocked
  const bl = F.blockedList();
  if (bl.length) {
    const bs = section(`Blocked (${bl.length})`, 'Blocked players cannot send you requests and you do not see their chat.');
    for (const b of bl) bs.append(row(b.name, btn('Unblock', () => { F.unblock(b.id); render(); })));
    panel.append(bs);
  }
}

function sendRequest(p) {
  const r = F.request(p.fid, p.name);
  if (r.msg) { ctx.send(r.msg); ctx.chat(`👫 Friend request sent to ${p.name}.`); }
  else ctx.chat({ wait: 'Wait a moment before asking again.', blocked: 'Unblock them first.', already: 'Already friends.', full: 'Friends list is full (100).' }[r.error] || 'Cannot send that.');
  render();
}
function invite(id) {
  const g = F.group();
  const here = g ? ctx.players().filter(p => p.gc === g.code).length : 0;
  const r = F.invite(id, here);
  if (r.msg) { ctx.send(r.msg); ctx.chat('👫 Group invite sent.'); }
  else ctx.chat({ nogroup: 'Make a group first.', notfriend: 'Only friends can be invited.', full: 'The group is full (8).' }[r.error] || 'Cannot invite.');
  render();
}
export { cleanId, cleanName };
