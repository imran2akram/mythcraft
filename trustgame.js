// Who Can You Trust?: one player's copy of the game. modes.js gives it an `env` of hooks (see create) and calls
// `handle` for room messages (topic "gm", kind "wt"), `update` every frame and `key` for key presses.
// The player who presses R in the lobby is the HOST: their window runs the referee (trustsim.js) and the robot AIs
// (trustbots.js) and tells everybody else what happened. Everyone else sends what they do ("act") and gets back the
// public state (who is a ghost, bodies, the meeting), their own secret state (role, jobs) and messages for them.
// Real players move with Mythcraft's own physics: the host reads their positions from the room's presence.
// Messages are small (each must stay under 1000 characters). Secrets (roles) are only sent to the player they belong to.
import * as THREE from 'three';
import * as SIM from './trustsim.js';
import * as BOTS from './trustbots.js';
import * as W from './trustworld.js';
import { createUI } from './trustui.js';
import * as CARD from './trustcard.js';
import { buildPlayer } from './playermodel.js';
import { parseLook } from './characters.js';

export const KEY_LINES = [
  'Q| kill (Foes)', 'R| report a body', 'E / right-click| use: jobs, meeting table', 'T| transform (Death Stalker)',
  'Z| type-kill', 'V| revive', 'H| half-dead', '-| my role card',
];
const SEND_EVERY = 0.5, BOT_EVERY = 0.2, GONE_SECONDS = 5;
const ROUND_KEYS = new Set(['KeyQ', 'KeyR', 'KeyE', 'KeyT', 'KeyZ', 'KeyV', 'KeyH', 'WTRole']);

// env: { scene, me(), name(), players(), send(msg), toast(a, b), chat(t), tp(x, y, z), pos(), spawn,
//        put(x,y,z,id), flatten(x0,z0,x1,z1,y), rebuild(), rightHeld(), setSelfLook(look|null), rng(), keyOf(canon) (the key's name) }
export function create(env, setupIn) {
  const g = {
    setup: SIM.cleanSetup(setupIn), phase: 'lobby',               // 'lobby' | 'play' | 'meeting' | 'ended'
    roster: [], host: null, round: 0, origin: W.shipOrigin(env.spawn), built: false,
    pub: null, priv: null, privAt: 0, spectator: false,
    sim: null, bots: null, sendT: 0, botT: 0, lastPub: '', gone: new Map(), toldEnd: false,
    view: new Map(),                                                   // roster id -> { model, tag, x, y, st } (robots we draw)
    bodies: new Map(), cardRound: 0, holdT: 0, eHeld: false, taskOpen: false, msg: '', msgT: 0, nameAsk: false,
  };
  const me = () => env.me();
  const send = m => env.send({ k: 'wt', ...m });
  const ui = createUI(env);
  const myIdx = () => g.roster.findIndex(r => r.id === me());
  const isHost = () => g.host === me();
  const say = (t, secs = 5) => { g.msg = t; g.msgT = secs; };
  const myAlive = () => (g.spectator ? 0 : g.pub ? g.pub.al[myIdx()] : 1);        // 1 alive, 2 half-dead, 0 ghost
  const ship = SIM.getShip();

  // ---------------------------------------------------------------- starting a round (host)
  function startRound() {
    if (g.phase === 'play' || g.phase === 'meeting') { say('A round is already going. Press R to report a body.'); return; }
    const humans = env.players().filter(p => !p.ot && Number.isFinite(p.x) && p.dim === 'overworld');
    const ids = humans.map(p => (p.isMe ? me() : p.peer));
    if (!ids.includes(me())) { ids.unshift(me()); humans.unshift({ isMe: true, name: env.name() }); }
    const setup = SIM.cleanSetup({ ...g.setup, n: Math.max(g.setup.n, Math.min(ids.length, SIM.MAX_PLAYERS)) });
    const humanList = humans.slice(0, SIM.MAX_PLAYERS).map(p => ({ id: p.isMe ? me() : p.peer, name: p.isMe ? env.name() : p.name, bot: 0 }));
    const botCount = Math.max(0, setup.n - humanList.length);
    const all = [...humanList];
    for (let i = 0; i < botCount; i++) all.push({ id: `b${i}`, name: SIM.BOT_NAMES[i % SIM.BOT_NAMES.length], bot: 1 });
    const names = SIM.uniqueNames(all.map(r => r.name));
    const colours = SIM.shuffle([...SIM.COLORS], env.rng);
    const roster = all.map((r, i) => ({ id: r.id, name: names[i], color: colours[i % colours.length], bot: r.bot }));
    const rid = 1 + Math.floor(env.rng() * 1e9);                    // the round's number: messages from older rounds are ignored
    beginRound(roster, me(), setup, true, rid);
    send({ t: 'go', n: rid, h: me(), s: setup, ro: roster.map(r => [r.id, r.name, r.color, r.bot]) });
  }

  // Everybody (the host too) starts a round: build the ship, forget the last round.
  function beginRound(roster, host, setup, iAmHost, rid) {
    g.roster = roster; g.host = host; g.setup = setup; g.round = rid;
    g.phase = 'play'; g.pub = null; g.priv = null; g.toldEnd = false; g.gone.clear(); g.lastPub = '';
    g.spectator = !roster.some(r => r.id === me());
    clearViews();
    ui.hideEnd(); ui.hideMeeting(); ui.closeTask(); ui.hideCard();
    W.buildShip(env, g.origin);
    env.setSelfLook(g.spectator ? null : SIM.robotLook(roster.find(r => r.id === me()).color));
    if (iAmHost) {
      g.sim = SIM.createGame({ players: roster.map(r => ({ id: r.id, name: r.name, color: r.color, isBot: !!r.bot })), setup, rng: env.rng });
      g.bots = BOTS.createBots(g.sim);
      g.sendT = 0; g.botT = 0;
      flushEvents();
      sendPrivate(true); sendPublic(true);
    } else { g.sim = null; g.bots = null; }
    if (g.spectator) { env.toast('👀 Round started', 'This round is full, so you can watch as a ghost.'); return; }
    env.toast('💡 Who Can You Trust?', 'The round has started! Your role card is coming up. Your role is secret.');
  }

  // ---------------------------------------------------------------- the host's referee
  function humanPositions() {
    if (!g.sim) return;
    const mine = env.pos(), peers = env.players();
    for (const p of g.sim.players) {
      if (p.isBot) continue;
      let wx, wz;
      if (p.id === me()) { wx = mine.x; wz = mine.z; } else {
        const o = peers.find(q => q.peer === p.id);
        if (!o || !Number.isFinite(o.x)) { markGone(p.id, true); continue; }
        wx = o.x; wz = o.z; markGone(p.id, false);
      }
      const s = W.toShip(g.origin, wx, wz);
      SIM.setPos(g.sim, p.id, s.x, s.y);
    }
  }
  // A real player who leaves is replaced by a robot AI after a few seconds.
  function markGone(id, gone) {
    if (!gone) { g.gone.delete(id); return; }
    const since = g.gone.get(id) ?? env.now();
    g.gone.set(id, since);
    if (env.now() - since > GONE_SECONDS * 1000) {
      const p = SIM.byId(g.sim, id);
      if (p && !p.isBot) { BOTS.addBot(g.sim, g.bots, p); const r = g.roster.find(x => x.id === id); if (r) r.bot = 1; env.chat(`🤖 ${p.name} left, so a robot AI took over.`); }
    }
  }

  function hostStep(dt) {
    humanPositions();
    let left = dt;
    while (left > 1e-6) {                                   // small steps so the robots walk smoothly
      const h = Math.min(0.1, left);
      BOTS.stepBots(g.sim, g.bots);
      SIM.step(g.sim, h);
      left -= h;
    }
    flushEvents();
    g.phase = g.sim.phase;
    g.sendT -= dt; g.botT -= dt;
    if (g.botT <= 0) { g.botT = BOT_EVERY; sendBots(); }
    const pubNow = JSON.stringify({ ...SIM.publicState(g.sim), meet: g.sim.meeting ? g.sim.meeting.phase + g.sim.meeting.chat.length + Object.keys(g.sim.meeting.votes).length : 0 });
    if (g.sendT <= 0 || pubNow !== g.lastPub) {
      const important = pubNow !== g.lastPub;
      g.lastPub = pubNow;
      if (g.sendT <= 0) g.sendT = SEND_EVERY;
      sendPublic(true);
      if (important || g.sendT === SEND_EVERY) sendPrivate(true);
    }
  }

  // Events for real players: toasts and teleports are sent to the player they are for.
  function flushEvents() {
    for (const p of g.sim.players) {
      if (p.isBot) continue;
      const evs = SIM.drainEvents(g.sim, p.id).filter(e => e.type === 'toast' || e.type === 'tp');
      if (!evs.length) continue;
      if (p.id === me()) { for (const e of evs) onEvent(e); continue; }
      let batch = [];
      for (const e of evs) {
        const wire = e.type === 'tp' ? ['p', Math.round(e.x * 10) / 10, Math.round(e.y * 10) / 10] : ['t', String(e.text).slice(0, 200), e.sfx || '', e.big ? 1 : 0];
        if (JSON.stringify(batch.concat([wire])).length > 800) { send({ t: 'ev', to: p.id, e: batch }); batch = []; }
        batch.push(wire);
      }
      if (batch.length) send({ t: 'ev', to: p.id, e: batch });
    }
  }
  function sendPublic() {
    const s = SIM.publicState(g.sim);
    g.pub = s; g.phase = s.ph;
    send({ t: 'pub', r: g.round, s });
    onPublic();
  }
  function sendPrivate() {
    for (const p of g.sim.players) {
      if (p.isBot) continue;
      const s = SIM.privateFor(g.sim, p.id);
      if (p.id === me()) { g.priv = s; g.privAt = env.now(); } else send({ t: 'prv', to: p.id, r: g.round, s });
    }
  }
  function sendBots() {
    const list = [];
    g.sim.players.forEach((p, i) => { if (p.isBot) list.push([i, Math.round(p.x * 10), Math.round(p.y * 10), p.moving ? 1 : 0, p.facing > 0 ? 1 : 0]); });
    for (let i = 0; i < list.length; i += 12) send({ t: 'bt', r: g.round, b: list.slice(i, i + 12) });
    applyBots(list);
  }

  // ---------------------------------------------------------------- what a player does
  function doAct(action) {
    if (g.phase !== 'play' && g.phase !== 'meeting') return;
    if (isHost()) { SIM.act(g.sim, me(), action); sendPublic(); sendPrivate(); flushEvents(); }
    else send({ t: 'act', r: g.round, a: action });
  }
  function onAct(a, peer) {
    if (!isHost() || !g.sim || !a || typeof a.type !== 'string') return;
    const ok = { kill: 1, report: 1, emergency: 1, job: 1, transform: 1, halfDead: 1, typeKill: 1, revive: 1, vote: 1, sus: 1, say: 1 };
    if (!ok[a.type]) return;
    const clean = { type: a.type };
    if (a.station !== undefined) clean.station = Number(a.station);
    if (a.name !== undefined) clean.name = String(a.name).slice(0, 10);
    if (a.target !== undefined) clean.target = String(a.target).slice(0, 64);
    if (a.i !== undefined) clean.i = Number(a.i);
    SIM.act(g.sim, peer, clean);
  }

  // ---------------------------------------------------------------- messages
  function handle(d, peer) {
    switch (d.t) {
      case 'go': if (Array.isArray(d.ro) && typeof d.h === 'string') onGo(d, peer); break;
      case 'pub': if (d.r === g.round && !isHost() && d.s && Array.isArray(d.s.al) && peer === g.host) { g.pub = d.s; g.phase = d.s.ph; onPublic(); } break;
      case 'prv': if (d.to === me() && d.r === g.round && peer === g.host && d.s) { g.priv = d.s; g.privAt = env.now(); } break;
      case 'ev': if (d.to === me() && peer === g.host && Array.isArray(d.e)) for (const e of d.e) onEvent(Array.isArray(e) && e[0] === 'p' ? { type: 'tp', x: Number(e[1]), y: Number(e[2]) } : { type: 'toast', text: String(e[1] || '').slice(0, 200), sfx: e[2], big: e[3] ? 1 : 0 }); break;
      case 'bt': if (d.r === g.round && peer === g.host && !isHost() && Array.isArray(d.b)) applyBots(d.b); break;
      case 'act': onAct(d.a, peer); break;
      case 'q': if (isHost() && g.sim && g.phase !== 'ended') {          // a late joiner asks what is going on: tell them (they can watch)
        send({ t: 'go', n: g.round, h: me(), s: g.setup, late: peer, ro: g.roster.map(r => [r.id, r.name, r.color, r.bot]) });
      } break;
      default:
    }
  }

  function onGo(d, peer) {
    if (d.late && d.late !== me()) return;
    if (isHost() && g.sim && g.phase !== 'ended' && !d.late) {          // two players started at once: the lower id wins
      if (String(me()) < String(peer)) return;
      g.sim = null; g.bots = null;
    }
    const roster = d.ro.slice(0, SIM.MAX_PLAYERS).map(r => ({ id: String(r[0]), name: SIM.cleanName(r[1]), color: /^[0-9a-f]{6}$/.test(r[2]) ? r[2] : 'ffffff', bot: r[3] ? 1 : 0 }));
    if (d.late && g.round === d.n && g.host === peer && g.phase !== 'lobby') return;     // already know this round
    beginRound(roster, peer, SIM.cleanSetup(d.s), false, Number(d.n) || 1);
    if (d.late) g.spectator = !roster.some(r => r.id === me());
  }

  // Our own events: a message, or "go to this spot on the ship".
  function onEvent(e) {
    if (e.type === 'toast') { env.toast('💡', String(e.text)); if (e.big) ui.showAlert(String(e.text), /SAVED|shielded|bounced/.test(String(e.text))); }
    else if (e.type === 'tp' && Number.isFinite(e.x) && Number.isFinite(e.y)) {
      const w = W.toWorld(g.origin, e.x, e.y);
      env.tp(w.x, g.origin.y0 + 1.2, w.z);
    }
  }

  // Something about the round changed (new public state).
  function onPublic() {
    const p = g.pub;
    if (!p) return;
    if (p.ph === 'meeting' && p.meet) {
      meetView();
    } else ui.hideMeeting();
    if (p.ph === 'meeting') ui.hideCard();
    if (p.ph === 'ended' && p.winner && !g.toldEnd) {
      g.toldEnd = true;
      ui.showEnd(p.winner);
      env.setSelfLook(null);
    }
    drawBodies();
  }
  const meetView = () => ui.showMeeting({
    pub: g.pub, roster: g.roster, me: myIdx(), meId: me(), alive: myAlive() === 1, myVote: g.priv ? g.priv.vote : '',
    send: a => { doAct(a); if (a.type === 'vote' && g.priv) g.priv.vote = a.target; meetView(); },
  });

  // ---------------------------------------------------------------- drawing the robots
  const look = colour => parseLook(SIM.robotLook(colour));
  function nameTag(text) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 48;
    const x = c.getContext('2d');
    x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(0, 0, 256, 48);
    x.fillStyle = '#ffffff'; x.font = '28px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 26);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
    s.scale.set(1.6, 0.3, 1); s.position.y = 2.35;
    return s;
  }
  function clearViews() {
    for (const v of g.view.values()) env.scene.remove(v.model.group);
    for (const v of g.bodies.values()) env.scene.remove(v.model.group);
    g.view.clear(); g.bodies.clear();
  }
  const viewOf = (r, i) => {
    let v = g.view.get(r.id);
    if (!v) {
      const model = buildPlayer(look(r.color));
      model.group.add(nameTag(r.name));
      v = { model, x: 0, y: 0, tx: 0, ty: 0, i, moving: 0, face: 1, init: false };
      g.view.set(r.id, v);
      env.scene.add(model.group);
    }
    return v;
  };
  // Positions of the robot AIs from the host (blocks x10 on the ship plane).
  function applyBots(list) {
    for (const [i, x, y, moving, face] of list) {
      const r = g.roster[i];
      if (!r || !Number.isFinite(x) || !Number.isFinite(y)) continue;
      const v = viewOf(r, i);
      v.tx = x / 10; v.ty = y / 10; v.moving = moving; v.face = face ? 1 : -1; v.i = i;
      if (!v.init) { v.init = true; v.x = v.tx; v.y = v.ty; }
    }
  }
  // Who do I see? The living see the living; ghosts and half-dead robots see everybody.
  const iSee = idx => {
    const mine = myAlive();
    if (mine !== 1) return true;
    return !g.pub || g.pub.al[idx] === 1 || g.phase === 'ended';
  };
  function updateViews(dt) {
    for (const [id, v] of g.view) {
      const r = g.roster.find(x => x.id === id);
      if (!r || !g.pub) { v.model.group.visible = false; continue; }
      const st = g.pub.al[v.i];
      v.model.group.visible = iSee(v.i) && g.phase !== 'meeting';
      const k = Math.min(1, dt * 8), bx = v.x, by = v.y;
      v.x += (v.tx - v.x) * k; v.y += (v.ty - v.y) * k;
      const w = W.toWorld(g.origin, v.x, v.y);
      v.model.group.position.set(w.x, g.origin.y0 + 1 + (st === 1 ? 0 : 0.6), w.z);
      if (Math.hypot(v.x - bx, v.y - by) > 0.002) v.model.group.rotation.y = Math.atan2(v.x - bx, v.y - by);       // face the way it walks
      v.model.update(Math.hypot(v.x - bx, v.y - by));
      setFade(v.model.group, st !== 1);
    }
    for (const v of g.bodies.values()) v.model.group.visible = g.phase !== 'meeting';
  }
  function setFade(group, faded) {
    if (group.userData.faded === faded) return;
    group.userData.faded = faded;
    group.traverse(o => { if (o.material && !o.material.map) { o.material.transparent = faded; o.material.opacity = faded ? 0.45 : 1; o.material.needsUpdate = true; } });
  }
  // Bodies: a robot lying on the floor with its bulb out.
  function drawBodies() {
    if (!g.pub) return;
    const ids = new Set(g.pub.bodies.map(b => b[0]));
    for (const [id, v] of g.bodies) if (!ids.has(id)) { env.scene.remove(v.model.group); g.bodies.delete(id); }
    for (const [id, x, y, idx] of g.pub.bodies) {
      if (g.bodies.has(id)) continue;
      const r = g.roster[idx];
      if (!r) continue;
      const model = buildPlayer(look('555555'));
      model.group.rotation.x = -Math.PI / 2;
      const w = W.toWorld(g.origin, x, y);
      model.group.position.set(w.x, g.origin.y0 + 1.25, w.z);
      env.scene.add(model.group);
      g.bodies.set(id, { model, x, y });
    }
  }

  // ---------------------------------------------------------------- the keys
  const myPos = () => { const p = env.pos(), s = W.toShip(g.origin, p.x, p.z); return { x: s.x, y: s.y }; };
  const nearStation = (job, extra = 0) => { const s = ship.stations[job[0]]; const p = myPos(); return Math.hypot(p.x - s.x, p.y - s.y) <= SIM.CFG.USE_RANGE + extra; };
  const nextJob = () => (g.priv ? g.priv.jobs.filter(j => !j[1]).find(j => nearStation(j)) : null);
  const inRound = () => (g.phase === 'play' || g.phase === 'meeting') && !g.spectator;

  // Returns true when the mode used the key. R always belongs to the mode here.
  function key(code) {
    if (code === 'KeyR' && (g.phase === 'lobby' || g.phase === 'ended')) { startRound(); return true; }
    if (!ROUND_KEYS.has(code)) return false;
    if (g.phase === 'lobby') return false;
    if (code === 'WTRole') { if (inRound() && g.priv) showCard(); return true; }
    if (!inRound() || g.phase !== 'play' || g.taskOpen || g.nameAsk) return true;
    const form = g.priv ? g.priv.form : 'ally', role = g.priv ? g.priv.role : 'ally';
    if (code === 'KeyR') doAct({ type: 'report' });
    else if (code === 'KeyQ') doAct({ type: 'kill' });
    else if (code === 'KeyE') { g.eHeld = true; use(); }
    else if (code === 'KeyT') doAct({ type: 'transform' });
    else if (code === 'KeyH') doAct({ type: 'halfDead' });
    else if (code === 'KeyZ' && role === 'deathstalker' && form === 'foe') askName('💀 Pick a robot to take out (you have ' + (g.priv.tk) + ' left)', livingNames(), 'typeKill');
    else if (code === 'KeyV' && role === 'deathstalker') askName('💀 Type a ghost\'s name to bring back (1 save)', g.priv.ghosts, 'revive');
    return true;
  }
  function askName(title, names, type) {
    g.nameAsk = true;
    ui.askName(title, names, name => { g.nameAsk = false; doAct({ type, name }); });
    const watch = setInterval(() => { const p = typeof document !== 'undefined' && document.getElementById('wtNamePanel'); if (!p || p.hidden) { g.nameAsk = false; clearInterval(watch); } }, 300);
  }
  const livingNames = () => g.roster.filter((r, i) => i !== myIdx() && g.pub && g.pub.al[i] === 1).map(r => r.name);
  const keyUp = code => { if (code === 'KeyE') g.eHeld = false; };

  // E or right-click: use what is near: a job, or the meeting table.
  function use() {
    if (!inRound() || g.phase !== 'play' || g.taskOpen || g.nameAsk) return;
    const job = nextJob();
    if (job) {
      const st = ship.stations[job[0]];
      if (st.task === 'hold') return;                                       // hold right-click (or E): see update()
      g.taskOpen = true;
      const finish = () => { g.taskOpen = false; doAct({ type: 'job', station: job[0] }); };
      const cancel = () => { g.taskOpen = false; };
      if (st.task === 'levers') ui.taskLevers(SIM.leverOrder(env.rng), SIM.flipLever, finish, cancel);
      else ui.taskWires(SIM.wirePuzzle(env.rng), finish, cancel);
      return;
    }
    const p = myPos();
    if (Math.hypot(p.x - ship.button.x, p.y - ship.button.y) <= SIM.CFG.USE_RANGE + 1) { doAct({ type: 'emergency' }); return; }
    say('Nothing to use here. Walk to a job station (a pillar with a coloured top).', 3);
  }
  // Right-click was pressed (main.js asks first). True: the mode used it.
  function rightClick() {
    if (g.phase === 'lobby') return false;
    use();
    return true;
  }

  // ---------------------------------------------------------------- the role card and the touch buttons
  const keyOf = c => (env.keyOf ? env.keyOf(c) : c.replace(/^Key/, ''));
  function showCard() {
    if (!g.priv) return;
    ui.showCard(CARD.roleCard(g.priv.role, SIM.ROLE_INFO[g.priv.role] || SIM.ROLE_INFO.ally, keyOf, keyOf('WTRole')));
  }
  // Which touch buttons the player needs right now (null: none).
  function touchItems() {
    const T = CARD.TOUCH, it = id => ({ id, label: T[id].label, code: T[id].code });
    if (g.phase === 'lobby' || g.phase === 'ended') return [it('start')];
    if (!inRound() || g.phase !== 'play' || !g.priv) return null;
    const role = g.priv.role, ds = role === 'deathstalker', foeForm = g.priv.form === 'foe';
    const out = [];
    if (role === 'foe') out.push(it('kill'));
    if (role === 'deafling') out.push(it('recruit'));
    if (ds) { out.push(it('transform')); if (foeForm) out.push(it('kill'), it('typeKill')); out.push(it('revive'), it('half')); }
    out.push(it('report'), it('use'), it('role'));
    return out;
  }
  function paintExtras() {
    const inR = g.phase !== 'lobby' && inRound() && !!g.priv;
    ui.roleButton(inR, showCard);
    if (inR && g.cardRound !== g.round && g.phase === 'play') { g.cardRound = g.round; showCard(); }
    ui.paintTouch(touchItems(), code => key(code), code => keyUp(code), inRound() && g.phase !== 'lobby');
  }

  // ---------------------------------------------------------------- every frame
  function update(dt) {
    g.msgT = Math.max(0, g.msgT - dt);
    paintExtras();
    if (g.phase === 'lobby') { ui.hold(null); return; }
    if (isHost() && g.sim && g.phase !== 'ended') hostStep(dt);
    updateViews(dt);
    if (g.phase === 'meeting' && g.pub) meetView();
    // client: the host left? the round ends
    if (!isHost() && g.host && g.phase !== 'ended' && !env.players().some(p => p.peer === g.host)) {
      g.gone.set(g.host, g.gone.get(g.host) ?? env.now());
      if (env.now() - g.gone.get(g.host) > GONE_SECONDS * 1000) { endRound('The host left, so the round ended.'); }
    } else if (g.gone.has(g.host)) g.gone.delete(g.host);
    holdJob(dt);
  }
  function endRound(why) {
    g.phase = 'lobby'; g.host = null; g.sim = null; g.bots = null; g.pub = null; g.priv = null;
    clearViews(); ui.hideMeeting(); ui.closeTask(); ui.hold(null); env.setSelfLook(null);
    env.chat(`💡 ${why} Press Q to start a new round.`);
  }
  // Hold right-click (or E) next to a "hold" job for 3 seconds.
  function holdJob(dt) {
    const job = inRound() && g.phase === 'play' && !g.taskOpen && !g.nameAsk && g.priv && g.priv.alive !== undefined ? nextJob() : null;
    const holding = job && ship.stations[job[0]].task === 'hold' && (env.rightHeld() || g.eHeld);
    if (!holding) { if (g.holdT > 0) { g.holdT = 0; ui.hold(null); } return; }
    g.holdT += dt;
    ui.hold(g.holdT / SIM.HOLD_SECONDS);
    if (g.holdT >= SIM.HOLD_SECONDS) { g.holdT = 0; ui.hold(null); doAct({ type: 'job', station: job[0] }); }
  }

  // ---------------------------------------------------------------- text and presence
  const left = t => Math.max(0, Math.round(t - (env.now() - g.privAt) / 1000));
  function hud() {
    const lines = [];
    if (g.phase === 'lobby') {
      lines.push(`💡 Who Can You Trust? · press Q to start a round (${g.setup.n} players, ${g.setup.foes} Foe${g.setup.foes === 1 ? '' : 's'}; robot AIs fill empty seats)`);
    } else if (g.spectator) {
      lines.push('👀 Watching this round as a ghost');
    } else if (g.priv && g.pub) {
      const p = g.priv, info = SIM.ROLE_INFO[p.role] || SIM.ROLE_INFO.ally;
      const team = p.foe ? 'Foe team' : 'Ally team';
      lines.push(`${info.emoji} You are ${/^[AEIOU]/.test(info.name) ? 'an' : 'a'} ${info.name} (${team})${p.role === 'deathstalker' ? ` · form: ${p.form === 'foe' ? '😈 Foe' : '😇 Ally'}` : ''}${p.alive ? '' : ' · 👻 GHOST'}${p.half ? ' · 🌫️ half-dead' : ''}`);
      lines.push(`🔑 ${CARD.reminder(p.role, p.form, keyOf)} · 🪪 My role button`);
      if (p.mates.length) lines.push(`😈 Your team: ${p.mates.join(', ')}`);
      if (p.foe || (p.role === 'deathstalker' && p.form === 'foe')) lines.push(left(p.kill) > 0 ? `🔪 ${p.role === 'deafling' ? 'Recruit' : 'Kill'} ready in ${left(p.kill)} s` : `🔪 ${p.role === 'deafling' ? 'Recruit' : 'Kill'} ready! (Q)`);
      if (p.role === 'deathstalker') lines.push(`💀 type-kills left ${p.tk} · save ${p.sv ? 'ready (V)' : 'used'} · half-dead ${p.half ? `${left(p.hf)} s left` : left(p.hf) > 0 ? `in ${left(p.hf)} s` : 'ready (H)'}`);
      const todo = p.jobs.filter(j => !j[1]);
      if (todo.length) {
        const nxt = todo.map(j => ship.stations[j[0]]).sort((a, b) => Math.hypot(a.x - myPos().x, a.y - myPos().y) - Math.hypot(b.x - myPos().x, b.y - myPos().y))[0];
        lines.push(`🔧 Jobs ${p.jobs.length - todo.length}/${p.jobs.length} · next: ${nxt.name} (${ship.rooms[nxt.room].name}, ${nxt.task === 'hold' ? 'hold right-click 3 s' : nxt.task === 'levers' ? 'levers' : 'wires'})`);
      } else if (p.jobs.length) lines.push('🔧 All your jobs are done!');
      lines.push(`🚢 Ship jobs ${g.pub.jobs.done}/${g.pub.jobs.total} · ${g.pub.al.filter(a => a).length} robots alive${g.pub.bodies.length ? ' · 🚨 a body! press R next to it' : ''}`);
    } else lines.push('💡 Waiting for the host...');
    if (g.msgT > 0) lines.push(g.msg);
    return lines;
  }
  const keyLines = () => KEY_LINES;
  // Fields for the presence the room sends: robot colour (so others draw a lightbulb robot) and whether we are hidden.
  function presence() {
    const out = {};
    if (g.phase === 'lobby') return out;
    const r = g.roster[myIdx()];
    if (r) out.rb = r.color;
    if (g.spectator) out.ot = 1;
    return out;
  }
  // Should this other player be hidden from me? (ghosts and half-dead robots are invisible to the living; spectators always)
  function hides(peer) {
    if (g.phase === 'lobby') return false;
    const i = g.roster.findIndex(r => r.id === peer);
    if (i < 0) return true;
    return !iSee(i) || g.phase === 'meeting';
  }

  const api = {
    g, startRound, handle, update, key, keyUp, rightClick, hud, keyLines, presence, hides, ui,
    active: () => g.phase !== 'lobby',
    frozen: () => g.phase === 'meeting' && !g.spectator,
    // Ghosts and half-dead robots fly; through walls too.
    flies: () => inRound() ? myAlive() !== 1 : g.spectator && g.phase !== 'lobby',
    noclip: () => (inRound() ? myAlive() !== 1 : g.spectator && g.phase !== 'lobby'),
    canEdit: () => g.phase === 'lobby',
    needsStart: () => g.phase === 'lobby' || g.phase === 'ended',
    askHost: () => { if (g.phase === 'lobby') send({ t: 'q' }); },
    destroy() { clearViews(); ui.paintTouch(null, null, null); ui.destroy(); env.setSelfLook(null); },
  };
  return api;
}
