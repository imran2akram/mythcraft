// Friends and groups: friend requests, the block list, parties (groups) and the kid-safety chat rules.
// Pure logic (no Three.js, no DOM). `storage` is a localStorage-like object (getItem/setItem); every read and write is in try/catch.
// Messages travel as `gm` kinds (see KINDS) and presence fields `fid` (device id) and `gc` (group code). Everything received is validated.

export const FRIENDS_KEY = 'blockRealms.friends2';
export const BLOCKED_KEY = 'blockRealms.blocked2';
export const DEVICE_KEY = 'blockRealms.deviceId';
export const GROUP_KEY = 'blockRealms.group';
export const MAX_FRIENDS = 100, MAX_BLOCKED = 100, MAX_GROUP = 8, MAX_INBOX = 20;
export const KINDS = ['frq', 'fra', 'frd', 'gin', 'gac', 'gch'];     // request, accepted, declined, group invite, group joined, group chat
export const CHAT_CHOICES = ['Everyone', 'Friends only', 'Nobody'];
export const JOIN_CHOICES = ['Any', 'Only with friends present'];
const REQ_COOLDOWN = 20000, REQ_PENDING = 300000, RECENT = 600000;
const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';                  // consonants only, so a code never spells a word

// ---------- validation ----------
export const cleanId = v => (typeof v === 'string' && /^[a-z0-9]{12}$/.test(v) ? v : '');
export const cleanName = v => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 16) : '');
export const cleanGroupName = v => (typeof v === 'string' ? v.replace(/[^A-Za-z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16) : '');
export const cleanCode = v => { const c = typeof v === 'string' ? v.toUpperCase() : ''; return /^[A-Z]{4}$/.test(c) ? c : ''; };
export const cleanText = v => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 120) : '');
export const makeId = rng => { let s = ''; for (let i = 0; i < 12; i++) s += 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(rng() * 36) % 36]; return s; };
export const makeCode = rng => { let s = ''; for (let i = 0; i < 4; i++) s += CODE_LETTERS[Math.floor(rng() * CODE_LETTERS.length) % CODE_LETTERS.length]; return s; };
const pick = (v, choices) => (choices.includes(v) ? v : choices[0]);
export const normSafety = s => ({ chat: pick(s && s.chat, CHAT_CHOICES), join: pick(s && s.join, JOIN_CHOICES) });

// Joining with the group code as the world name puts members in one world.
export function partyWorld(typed, groupCode) {
  const code = cleanCode(groupCode);
  return code && typeof typed === 'string' && typed.trim().toUpperCase() === code ? `party-${code.toLowerCase()}` : typed;
}

// ---------- the store ----------
export function createFriends(storage, rng = Math.random, nowFn = () => Date.now()) {
  const read = (key, def) => { try { const v = JSON.parse(storage.getItem(key)); return v === null || v === undefined ? def : v; } catch (e) { return def; } };
  const write = (key, v) => { try { storage.setItem(key, JSON.stringify(v)); } catch (e) { /* storage blocked: lasts this visit */ } };
  const people = (raw, max) => {       // [{ id, name, seen }], valid, no repeats
    const out = [], ids = new Set();
    for (const f of Array.isArray(raw) ? raw : []) {
      const id = f && cleanId(f.id), name = f && cleanName(f.name);
      if (!id || !name || ids.has(id)) continue;
      ids.add(id);
      out.push({ id, name, seen: Number.isFinite(f.seen) ? f.seen : 0 });
      if (out.length >= max) break;
    }
    return out;
  };
  let friends = people(read(FRIENDS_KEY, []), MAX_FRIENDS);
  let blocked = people(read(BLOCKED_KEY, []), MAX_BLOCKED);
  let group = (g => { const code = g && cleanCode(g.code), name = g && cleanGroupName(g.name); return code && name ? { code, name } : null; })(read(GROUP_KEY, null));
  let myId = cleanId(read(DEVICE_KEY, ''));
  if (!myId) { myId = makeId(rng); write(DEVICE_KEY, myId); }
  let myName = 'Player';
  const requests = [], invites = [];          // received: [{ id, name, t, (code, gname) }]
  const outgoing = new Map();                 // id -> time we asked
  const saveF = () => write(FRIENDS_KEY, friends), saveB = () => write(BLOCKED_KEY, blocked);
  const isFriend = id => friends.some(f => f.id === id);
  const isBlocked = id => blocked.some(f => f.id === id);
  const drop = (arr, id) => { const i = arr.findIndex(r => r.id === id); if (i >= 0) arr.splice(i, 1); };
  const push = (arr, item) => { drop(arr, item.id); arr.unshift(item); arr.length = Math.min(arr.length, MAX_INBOX); };
  const msg = (k, to, extra = {}) => ({ k, to, f: myId, ...extra });

  function addFriend(id, name, t = nowFn()) {
    id = cleanId(id); name = cleanName(name);
    if (!id || !name || id === myId || isBlocked(id)) return false;
    const old = friends.find(f => f.id === id);
    if (old) { old.name = name; old.seen = t; saveF(); return true; }
    if (friends.length >= MAX_FRIENDS) return false;
    friends.unshift({ id, name, seen: t });
    saveF();
    return true;
  }
  function removeFriend(id) { const n = friends.length; friends = friends.filter(f => f.id !== id); if (friends.length !== n) saveF(); return friends.length !== n; }
  function block(id, name) {
    id = cleanId(id); name = cleanName(name) || 'Player';
    if (!id || id === myId) return false;
    removeFriend(id); drop(requests, id); drop(invites, id); outgoing.delete(id);
    if (isBlocked(id)) return true;
    if (blocked.length >= MAX_BLOCKED) return false;
    blocked.unshift({ id, name, seen: nowFn() });
    saveB();
    return true;
  }
  function unblock(id) { const n = blocked.length; blocked = blocked.filter(f => f.id !== id); if (blocked.length !== n) saveB(); }

  // Ask a player to be friends. Returns { msg } to send, or { error }.
  function request(id, name) {
    id = cleanId(id);
    if (!id || id === myId) return { error: 'bad' };
    if (isBlocked(id)) return { error: 'blocked' };
    if (isFriend(id)) return { error: 'already' };
    if (friends.length >= MAX_FRIENDS) return { error: 'full' };
    const t = nowFn();
    if (outgoing.has(id) && t - outgoing.get(id) < REQ_COOLDOWN) return { error: 'wait' };
    outgoing.set(id, t);
    return { msg: msg('frq', id, { n: cleanName(myName) || 'Player' }), name: cleanName(name) };
  }
  function accept(id) {
    const r = requests.find(x => x.id === id);
    if (!r) return { error: 'none' };
    drop(requests, id);
    if (!addFriend(r.id, r.name)) return { error: 'full' };
    return { msg: msg('fra', id, { n: cleanName(myName) || 'Player' }), name: r.name };
  }
  function decline(id) { drop(requests, id); return { msg: msg('frd', id) }; }

  // Groups
  function createGroup(name) {
    const n = cleanGroupName(name);
    if (!n) return { error: 'name' };
    group = { code: makeCode(rng), name: n };
    write(GROUP_KEY, group);
    return { group };
  }
  function setGroup(code, name) { const c = cleanCode(code), n = cleanGroupName(name); if (!c || !n) return false; group = { code: c, name: n }; write(GROUP_KEY, group); return true; }
  function leaveGroup() { group = null; write(GROUP_KEY, null); }
  function invite(id, membersHere = 1) {
    id = cleanId(id);
    if (!group) return { error: 'nogroup' };
    if (!id || !isFriend(id)) return { error: 'notfriend' };
    if (membersHere >= MAX_GROUP) return { error: 'full' };
    return { msg: msg('gin', id, { c: group.code, g: group.name }) };
  }
  function acceptInvite(id) {
    const r = invites.find(x => x.id === id);
    if (!r) return { error: 'none' };
    drop(invites, id);
    setGroup(r.code, r.gname);
    return { msg: msg('gac', id, { c: r.code }), group };
  }
  const declineInvite = id => drop(invites, id);
  function groupChat(text) {
    const t = cleanText(text);
    return group && t ? { k: 'gch', c: group.code, t } : null;
  }

  // The safety rules. `safety` is { chat, join } from the Grown-up settings (PIN).
  function chatAllowed(safety, senderId, senderGroup = '', friendsOnly = false) {
    const s = normSafety(safety);
    if (senderId && isBlocked(senderId)) return false;
    if (s.chat === 'Nobody') return false;
    const known = !!senderId && (isFriend(senderId) || (!!group && senderGroup === group.code));
    if (s.chat === 'Friends only' && !known) return false;
    if (friendsOnly && !known) return false;                 // the sender chose "friends only" themselves
    return true;
  }
  function joinAllowed(safety, presentIds, host = false) {
    return normSafety(safety).join === 'Any' || host || presentIds.some(isFriend);
  }
  function sendAllowed(safety) { return normSafety(safety).chat !== 'Nobody'; }

  // A gm message arrived from a player whose presence says `senderId` (and group `senderGroup`). Returns an event or null.
  function onMessage(d, senderId, senderName = '', senderGroup = '') {
    if (!d || typeof d !== 'object' || !KINDS.includes(d.k)) return null;
    senderId = cleanId(senderId);
    if (!senderId || senderId === myId || isBlocked(senderId)) return null;
    const name = cleanName(senderName) || 'Player';
    if (d.k === 'gch') {
      const code = cleanCode(d.c), text = cleanText(d.t);
      if (!group || !text || code !== group.code || senderGroup !== group.code) return null;
      return { type: 'gchat', id: senderId, name, text };
    }
    if (cleanId(d.to) !== myId || cleanId(d.f) !== senderId) return null;       // not for me, or not from who it says
    const t = nowFn();
    switch (d.k) {
      case 'frq': {
        if (isFriend(senderId)) return null;
        const nm = cleanName(d.n) || name;
        if (outgoing.has(senderId) && t - outgoing.get(senderId) < REQ_PENDING) {   // we both asked: that is a yes
          outgoing.delete(senderId);
          return addFriend(senderId, nm) ? { type: 'friends', id: senderId, name: nm, msg: msg('fra', senderId, { n: cleanName(myName) || 'Player' }) } : null;
        }
        push(requests, { id: senderId, name: nm, t });
        return { type: 'request', id: senderId, name: nm };
      }
      case 'fra': {
        if (!outgoing.has(senderId)) return null;
        outgoing.delete(senderId);
        const nm = cleanName(d.n) || name;
        return addFriend(senderId, nm) ? { type: 'accepted', id: senderId, name: nm } : null;
      }
      case 'frd':
        if (!outgoing.has(senderId)) return null;
        outgoing.delete(senderId);
        return { type: 'declined', id: senderId, name };
      case 'gin': {
        const code = cleanCode(d.c), gname = cleanGroupName(d.g);
        if (!isFriend(senderId) || !code || !gname) return null;
        push(invites, { id: senderId, name, t, code, gname });
        return { type: 'invite', id: senderId, name, code, gname };
      }
      case 'gac':
        return group && cleanCode(d.c) === group.code && isFriend(senderId) ? { type: 'joinedgroup', id: senderId, name } : null;
      default: return null;
    }
  }

  // Presence seen now: refresh the "last seen" of friends who are here. `players` is [{ fid, name }].
  function seen(players, t = nowFn()) {
    let changed = false;
    for (const p of players) {
      const f = friends.find(x => x.id === p.fid);
      if (f) { f.seen = t; const n = cleanName(p.name); if (n && n !== f.name) f.name = n; changed = true; }
    }
    if (changed) saveF();
  }
  // 'now' (here), 'recent' (here in the last 10 minutes) or 'away'
  function status(id, presentIds, t = nowFn()) {
    if (presentIds.includes(id)) return 'now';
    const f = friends.find(x => x.id === id);
    return f && t - f.seen < RECENT ? 'recent' : 'away';
  }

  return {
    get id() { return myId; },
    setName: n => { myName = cleanName(n) || 'Player'; },
    list: () => friends.slice(), blockedList: () => blocked.slice(), requests: () => requests.slice(), invites: () => invites.slice(),
    group: () => (group ? { ...group } : null),
    isFriend, isBlocked, addFriend, removeFriend, block, unblock, request, accept, decline,
    createGroup, leaveGroup, invite, acceptInvite, declineInvite, groupChat,
    chatAllowed, joinAllowed, sendAllowed, onMessage, seen, status,
    presenceExtra: () => ({ fid: myId, ...(group ? { gc: group.code } : {}) }),
  };
}
