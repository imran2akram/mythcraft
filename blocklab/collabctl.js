// Block Lab: "Code together" controller (the browser side of collab.js).
// Capabilities come from `await claude.use(...)`; when any is missing the button stays hidden and the app works alone.
// Shared project: db doc `blocklab/shared`. Live changes: room topic 'bl'. Who is where: room presence.
import { el } from './dom.js';
import {
  DOC_PATH, MAX_DOC_BYTES, MAX_MSG_BYTES, byteLength, pickHolder, togetherPeers, validateMsg, validateDoc, applyRemote, docFromProject,
  projectFromDoc, withRevs, hasWork, structKey, codeText, costumesKey, propsKey, propsOf, soundsKey, soundsForMessage, metaKey, STAGE_ID,
} from './collab.js';
import { shrinkSounds } from './projdata.js';

const WAIT_MS = 10000;
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const isStageT = (s) => s && s.id === STAGE_ID;
const keysOf = (s) => ({ code: codeText(s), costumes: costumesKey(s), props: isStageT(s) ? '' : propsKey(s), sounds: soundsKey(s.sounds) });
const allTargets = (p) => [...p.sprites, ...(p.stage ? [p.stage] : [])];
const initial = (name, fallback) => (Array.from(name || '')[0] || fallback).toUpperCase();
const withTimeout = (p, ms) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(Object.assign(new Error('timeout'), { timeout: true })), ms);
  Promise.resolve(p).then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
});

// ui: { setProject(project, id), saveLocal(copyName?), leave(localId), syncCode(), setReadOnly(bool), renderSpriteBar(), remoteApplied(info), note(msg), showDialog(d), closeDialog(d) }
export function createCollab(app, ui) {
  const $ = (s) => document.querySelector(s);
  const st = {
    room: null, db: null, user: null, myId: null, ref: null, available: false,
    active: false, busy: false, token: 0, localId: null,
    unsubs: [], last: new Map(), struct: '', pendingStruct: false, deleted: new Set(), stamps: new Set(), lastDoc: null,
    names: {}, colors: {}, ro: false, holder: null, since: 0, presSprite: null,
    t400: 0, tw: 0, writing: false, again: false, dirty: false, failures: 0, noWrite: false, loadTimer: 0, writeP: null, renderTok: 0, warned: {},
  };
  const nameOf = (id) => st.names[id] || 'Someone';

  // ---------- who holds what ----------
  const selected = () => (app.project ? app.target() || null : null);
  const heldSprite = () => (st.active && !st.ro ? selected() : null);
  function computeLock() {
    const sel = selected();
    if (!st.active || !sel) return { ro: false, holder: null };
    const h = pickHolder(st.room.peers(), sel.id, st.myId);
    return { ro: h !== null && h !== st.myId, holder: h };
  }
  function applyLock() {
    const next = computeLock();
    if (next.ro && !st.ro) flushNow(); // sending our last state before somebody else takes over
    const wasRo = st.ro;
    st.ro = next.ro; st.holder = next.holder;
    ui.setReadOnly(next.ro);
    renderBanner();
    if (next.ro && !wasRo && st.lastDoc) applyIncoming({ t: 'doc', doc: st.lastDoc }); // catch up on what we may have missed
    if (!next.ro && wasRo) normalizeHeld();
  }
  function renderBanner() {
    const b = $('#roBanner');
    if (!b) return;
    const sel = selected();
    const show = st.active && st.ro && sel;
    b.hidden = !show;
    b.textContent = show ? `${nameOf(st.holder)} is coding ${sel.name}, pick another sprite or wait` : '';
  }
  // Blockly may save the same blocks a little differently than they came in: take that as the starting point, not as a change.
  function normalizeHeld() {
    const s = heldSprite();
    if (!s) return;
    ui.syncCode();
    st.last.set(s.id, keysOf(s));
  }

  // ---------- presence and the people shown ----------
  function sendPresence(sprite) {
    if (!st.active) return;
    const sel = selected();
    const id = sel ? sel.id : null;
    if (st.presSprite !== id || sprite) { st.presSprite = id; st.since = Date.now(); }
    st.room.presence({ together: true, sprite: id, tab: app.tab === 'sprites' ? 'sprites' : 'code', since: st.since }).catch(() => {});
  }
  async function renderPeers() {
    if (!st.active) return;
    const tok = ++st.renderTok;
    const list = togetherPeers(st.room.peers()).sort((a, b) => (b.isMe ? 1 : 0) - (a.isMe ? 1 : 0) || (a.id < b.id ? -1 : 1));
    const ids = list.map((p) => p.id);
    let profs = {};
    try { profs = (await st.user.profiles(ids)) || {}; } catch (e) { profs = {}; }
    if (!st.active || tok !== st.renderTok) return;
    for (const id of ids) {
      const p = profs[id];
      st.names[id] = p && typeof p.name === 'string' ? p.name : '';
      st.colors[id] = p && typeof p.color === 'string' && COLOR_RE.test(p.color) ? p.color : '';
    }
    const box = $('#peers');
    box.textContent = '';
    for (const p of list) {
      const real = st.names[p.id];
      const label = p.isMe ? (real ? real + ' (you)' : 'You') : nameOf(p.id);
      box.append(el('span', { class: 'peer-chip', title: label }, dot(p.id, p.isMe ? 'Y' : 'S'), el('span', { class: 'peer-name', text: label })));
    }
    renderBanner();
    ui.renderSpriteBar();
  }
  function dot(id, fallback) {
    const real = st.names[id];
    const d = el('span', { class: 'peer-dot', 'aria-hidden': 'true', text: initial(real, fallback) });
    const c = st.colors[id];
    if (c) {
      const n = parseInt(c.slice(1), 16);
      const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
      d.style.background = c; d.style.color = lum > 0.6 ? '#1b1f24' : '#ffffff';
    }
    return d;
  }
  // a small badge for a sprite thumbnail when somebody else is on it
  function badge(spriteId) {
    if (!st.active) return null;
    const h = pickHolder(st.room.peers(), spriteId, st.myId);
    if (h === null || h === st.myId) return null;
    const b = dot(h, 'S');
    b.className = 'peer-dot who';
    b.title = nameOf(h) + ' is coding';
    return b;
  }

  // ---------- hearing others ----------
  function applyIncoming(msg) {
    const prev = app.project;
    const selId = selected() ? selected().id : null;
    const res = applyRemote(prev, msg, heldSprite() ? heldSprite().id : null, { deleted: st.deleted });
    if (res.project === prev) return;
    app.project = res.project;
    let idx = res.project.sprites.findIndex((s) => s.id === selId);
    const selGone = app.stageSel ? false : idx < 0;
    if (selGone) idx = Math.min(app.selected, res.project.sprites.length - 1);
    if (!app.stageSel) app.selected = Math.max(0, idx);
    for (const id of [...res.changed, ...res.added]) { const s = allTargets(res.project).find((x) => x.id === id); if (s) st.last.set(id, keysOf(s)); }
    st.meta = metaKey(res.project);
    for (const id of res.removed) st.last.delete(id);
    if (!st.pendingStruct) st.struct = structKey(res.project);
    const selChanged = selGone || res.changed.includes(selId);
    ui.remoteApplied({ selGone, selChanged });
    if (selGone) { sendPresence(true); applyLock(); }
  }
  function onMsg(m) {
    if (!st.active || !m || m.sameTab || m.kind === 'agent' || typeof m.by !== 'string') return;
    const data = validateMsg(m.data);
    if (data) applyIncoming(data);
  }
  function onSnap(snap) {
    if (!st.active || !snap) return;
    if (snap.metadata && !snap.metadata.fromCache) clearLoading();
    if (snap.metadata && snap.metadata.hasPendingWrites) return;
    if (!snap.exists) return;
    const doc = validateDoc(snap.data());
    if (!doc) { if (!st.warned.bad) { st.warned.bad = true; ui.note('The shared project looks odd, so I am ignoring that update.'); } return; }
    if (doc.updatedBy === st.myId && st.stamps.has(doc.updatedAt)) { return; } // that is our own write coming back
    st.lastDoc = doc;
    applyIncoming({ t: 'doc', doc });
  }
  function clearLoading() { clearTimeout(st.loadTimer); st.loadTimer = 0; }

  // ---------- sending ours ----------
  // Called after every local edit (the app's scheduleSave): look again in a moment.
  function changed() {
    if (!st.active) return;
    clearTimeout(st.t400);
    st.t400 = setTimeout(flushNow, 400);
  }
  function flushNow() {
    clearTimeout(st.t400); st.t400 = 0;
    if (!st.active) return;
    ui.syncCode();
    let fast = false;
    const s = heldSprite();
    if (s) {
      const k = keysOf(s); const o = st.last.get(s.id);
      if (!o || k.code !== o.code || k.costumes !== o.costumes || k.props !== o.props || k.sounds !== o.sounds) {
        s.rev = Math.max((Number.isFinite(s.rev) ? s.rev : 0) + 1, Date.now());
        const msg = { t: 'sprite', sprite: s.id, v: s.rev };
        if (!o || k.code !== o.code) msg.code = codeText(s);
        if (!o || k.costumes !== o.costumes) msg.costumes = s.costumes.map((c) => ({ name: c.name, size: c.size, px: c.px.map((n) => n.toString(16)).join('') }));
        if ((!o || k.props !== o.props) && !isStageT(s)) msg.props = propsOf(s);
        if (k.sounds !== (o ? o.sounds : soundsKey([]))) msg.sounds = soundsForMessage(s.sounds); // recorded sounds: names only, their data goes in the db write
        if (byteLength(JSON.stringify(msg)) <= MAX_MSG_BYTES) st.room.emit('bl', msg).catch(() => {});
        else fast = true; // too big for the room: the db carries it, a little sooner
        st.last.set(s.id, k); st.dirty = true;
      }
    }
    const sk = structKey(app.project);
    if (sk !== st.struct) { st.struct = sk; st.pendingStruct = true; st.dirty = true; fast = true; }
    const mk = metaKey(app.project); // lists, variables and monitor settings travel with the doc
    if (mk !== st.meta) { st.meta = mk; st.dirty = true; }
    if (st.dirty) scheduleWrite(fast ? 450 : 2000);
  }
  function scheduleWrite(ms) {
    const at = Date.now() + ms;
    if (st.tw && st.twAt <= at) return;
    clearTimeout(st.tw); st.twAt = at;
    st.tw = setTimeout(() => { st.tw = 0; st.writeP = write(); }, ms);
  }
  async function write() {
    if (!st.active || !st.dirty || st.noWrite) return;
    if (st.writing) { st.again = true; return; }
    st.writing = true;
    try {
      ui.syncCode();
      st.dirty = false; st.pendingStruct = false;
      const stamp = Math.max(Date.now(), (st.lastStamp || 0) + 1); st.lastStamp = stamp;
      let doc = docFromProject(app.project, st.myId, stamp);
      if (byteLength(JSON.stringify(doc)) > MAX_DOC_BYTES) {
        // recordings are the biggest part: keep the biggest ones on this device only, and say so
        const targets = [...doc.sprites, ...(doc.stage ? [doc.stage] : [])].map((t) => ({ ...t, sounds: (t.sounds || []).map((x) => ({ ...x })) }));
        const dropped = shrinkSounds(targets, () => byteLength(JSON.stringify({ ...doc, sprites: targets.slice(0, doc.sprites.length), stage: targets[doc.sprites.length] })) <= MAX_DOC_BYTES);
        if (dropped.length) {
          doc = { ...doc, sprites: targets.slice(0, doc.sprites.length), ...(doc.stage ? { stage: targets[doc.sprites.length] } : {}) };
          if (!st.warned.snd) { st.warned.snd = true; ui.note('The recording "' + dropped[0] + '" is too big to share, so it stays on this computer.'); }
        }
      }
      if (byteLength(JSON.stringify(doc)) > MAX_DOC_BYTES) {
        if (!st.warned.big) { st.warned.big = true; ui.note('This project is too big to share. Try fewer or smaller costumes.'); }
        return;
      }
      st.stamps.add(stamp); if (st.stamps.size > 30) st.stamps.delete(st.stamps.values().next().value);
      await st.ref.set(doc);
      st.failures = 0;
    } catch (e) {
      const code = e && e.code;
      if (code === 'invalid_argument') {
        st.noWrite = true;
        ui.note('You can look at this project but not change it for everyone, so your changes stay on this screen.');
      } else {
        st.dirty = true; st.failures++;
        if (st.failures === 3) ui.note('I am having trouble saving for everyone. I will keep trying.');
        if (st.failures <= 8) scheduleWrite(2500 + Math.random() * 2500);
      }
    } finally {
      st.writing = false;
      if (st.again) { st.again = false; scheduleWrite(300); }
    }
  }

  // ---------- going in and out ----------
  function onSelect() {
    if (!st.active) return;
    sendPresence(false);
    applyLock();
    if (!st.ro) normalizeHeld();
    ui.renderSpriteBar();
  }
  function onTab() { if (st.active) sendPresence(false); }
  function beforeSelect() { if (st.active) flushNow(); }
  function spriteDeleted(id) { st.deleted.add(id); st.last.delete(id); }

  function enter(project) {
    st.localId = app.projectId;
    st.active = true; app.collabOn = true;
    st.noWrite = false; st.failures = 0; st.dirty = false; st.pendingStruct = false; st.lastDoc = null; st.ro = false; st.holder = null;
    st.deleted = new Set(); st.stamps = new Set(); st.warned = {}; st.presSprite = null;
    ui.setProject(project, 'shared');
    st.last = new Map(allTargets(project).map((s) => [s.id, keysOf(s)]));
    st.struct = structKey(project);
    st.meta = metaKey(project);
    const bad = () => ui.note('I lost touch with the shared project. Your work stays here and I will keep trying.');
    st.unsubs = [
      st.ref.onSnapshot(onSnap, bad),
      st.room.onPeers((c) => { if (!st.active) return; applyLock(); renderPeers(); ui.renderSpriteBar(); }, () => {}),
      st.room.on('bl', onMsg, () => {}),
    ];
    clearLoading();
    st.loadTimer = setTimeout(() => ui.note('Still waiting for the shared project. You can keep coding, I will catch up when it answers.'), WAIT_MS);
    sendPresence(true);
    applyLock();
    normalizeHeld();
    renderPeers();
    const btn = $('#collabBtn');
    btn.setAttribute('aria-pressed', 'true');
  }

  async function stop() {
    if (!st.active) return;
    flushNow();
    clearTimeout(st.tw); st.tw = 0;
    try { await withTimeout(st.writing ? st.writeP : write(), 3000); } catch (e) { /* leaving anyway */ }
    for (const u of st.unsubs) { try { u(); } catch (e) { /* ignore */ } }
    st.unsubs = [];
    clearTimeout(st.t400); clearTimeout(st.tw); clearLoading(); st.tw = 0;
    st.active = false; app.collabOn = false; st.ro = false; st.holder = null;
    try { st.room.presence({ together: null, sprite: null, tab: null, since: null }).catch(() => {}); } catch (e) { /* ignore */ }
    ui.setReadOnly(false);
    $('#peers').textContent = ''; renderBanner();
    $('#collabBtn').setAttribute('aria-pressed', 'false');
    ui.leave(st.localId);
    ui.note('Code together is off. You are back in your own project.');
  }

  // ---------- the dialog ----------
  const dlg = () => $('#collabDlg');
  function ask(text, buttons) {
    $('#collabText').textContent = text;
    const row = $('#collabBtns');
    row.textContent = '';
    for (const b of buttons) row.append(el('button', { class: 'btn' + (b.primary ? ' primary' : ''), type: 'button', onclick: b.onclick }, b.label));
    ui.showDialog(dlg());
  }
  const close = () => ui.closeDialog(dlg());
  const notNow = { label: 'Not now', onclick: close };

  async function begin() {
    if (st.busy) return;
    st.busy = true;
    const token = ++st.token;
    ask('Looking for the shared project…', [notNow]);
    try {
      const snap = await withTimeout(st.ref.get(), WAIT_MS);
      if (token !== st.token) return;
      const raw = snap && snap.exists ? snap.data() : null;
      const doc = raw ? validateDoc(raw) : null;
      if (!doc) {
        ask(raw ? 'The shared project could not be read. You can start a fresh shared project with yours.' : 'Nobody has shared a project yet. Share yours and your friends can join you.',
          [{ label: 'Share my project', primary: true, onclick: share }, notNow]);
        return;
      }
      let who = '';
      if (doc.updatedBy) { try { const ps = await st.user.profiles([doc.updatedBy]); who = (ps[doc.updatedBy] && ps[doc.updatedBy].name) || ''; } catch (e) { who = ''; } }
      if (token !== st.token) return;
      ask(`${who || 'Someone'} is working on "${doc.name}". Join and code it together!`, [{ label: 'Join the shared project', primary: true, onclick: () => join(doc) }, notNow]);
    } catch (e) {
      if (token !== st.token) return;
      ask(e && e.timeout ? 'I cannot reach the shared project yet. Check your internet, then try again.' : 'Code together is not working right now. You can keep coding on your own.',
        [{ label: 'Try again', primary: true, onclick: begin }, { label: 'Close', onclick: close }]);
    } finally { st.busy = false; }
  }
  async function share() {
    ui.saveLocal();
    const project = withRevs(app.project, Date.now());
    ask('Sharing your project…', []);
    try {
      await withTimeout(st.ref.set(docFromProject(project, st.myId, Date.now())), WAIT_MS);
    } catch (e) {
      const ro = e && e.code === 'invalid_argument';
      ask(ro ? 'You can look at this page but not change it, so I cannot share your project.' : 'I could not share your project right now. Try again in a moment.',
        ro ? [{ label: 'Close', onclick: close }] : [{ label: 'Try again', primary: true, onclick: share }, { label: 'Close', onclick: close }]);
      return;
    }
    close();
    enter(project);
  }
  function join(doc, confirmed) {
    if (!confirmed && hasWork(app.project)) {
      ask('Your own project will be saved as "My project (before sharing)" so nothing is lost. Join the shared project now?',
        [{ label: 'Yes, join', primary: true, onclick: () => join(doc, true) }, { label: 'Go back', onclick: close }]);
      return;
    }
    ui.saveLocal('My project (before sharing)');
    close();
    enter(projectFromDoc(doc));
  }

  // ---------- start ----------
  async function init() {
    const c = window.claude;
    if (!c || typeof c.use !== 'function') return; // not on the platform: Code together stays hidden
    const get = async (n) => { try { return await c.use(n); } catch (e) { return null; } };
    const [room, db, user] = await Promise.all([get('room'), get('db'), get('user')]);
    if (!room || !db || !user) return;
    let myId = null;
    try { myId = await user.id(); } catch (e) { myId = null; }
    if (typeof myId !== 'string' || !myId) return;
    try { st.ref = db.doc(DOC_PATH); } catch (e) { return; }
    Object.assign(st, { room, db, user, myId, available: true });
    const btn = $('#collabBtn');
    btn.hidden = false;
    btn.addEventListener('click', () => { if (st.active) stop(); else begin(); });
    dlg().addEventListener('close', () => { st.token++; });
  }

  return {
    init, changed, onSelect, onTab, beforeSelect, spriteDeleted, badge, flush: flushNow,
    get active() { return st.active; },
    get available() { return st.available; },
  };
}
