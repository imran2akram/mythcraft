// Team Battle types besides Survive: Capture the Flag and Hide and Seek (teams). Both run on top of teambattle.js (teams,
// team chat, no friendly fire, the scoreboard). The pure rules come first (the tests use them); createCtf and
// createTeamSeek are one player's copy of a game, driven by room messages (topic "gm") like teambattle.js. No Three.js here.
//
// Capture the Flag: each team's flag stands on a small pedestal at its team spawn. Touch the enemy flag to carry it
// (10% slower), bring it to your own flag (which must be at home) to score. A defeated carrier drops the flag; a teammate
// who touches it sends it home. First to 3 captures, or the most captures when the time (5/10/15 minutes) runs out.
// Hide and Seek (teams): one team hides, the other seeks. 60 seconds to hide, then seekers tag hiders by hitting them;
// a tagged hider becomes a spectator. After round 1 the teams swap. The team with most tags wins.

import { isPos } from './peace.js';

export const BATTLE_TYPES = [
  { id: 'survive', name: 'Survive', desc: 'Hunters against Players for a number of days, in two rounds. Peace time first, then everyone who is defeated is out.' },
  { id: 'ctf', name: 'Capture the Flag', desc: 'Two teams, two flags. Take the enemy flag home to your own flag. First to 3 captures, or the most when the time is up.' },
  { id: 'hs', name: 'Hide and Seek (teams)', desc: 'One team hides for 60 seconds, the other seeks and tags. Tagged hiders are out. Then the teams swap. Most tags wins.' },
];
export const BT_IDS = BATTLE_TYPES.map(b => b.id);
export const validType = t => BT_IDS.includes(t);
export const TIME_CHOICES = [5, 10, 15];       // minutes: the Capture the Flag time limit, or the seek time of each Hide and Seek round
const validTeam = t => t === 'r' || t === 'b';
const other = t => (t === 'r' ? 'b' : 'r');
const TEAM_NAME = { r: 'Red', b: 'Blue' };

// ---------- Capture the Flag: pure rules ----------
export const CTF_CAPTURES = 3;
export const TOUCH_R = 2.4;          // how close you must come to a flag (flat distance) to take it, return it or score
export const CARRY_MUL = 0.9;        // a carrier is 10% slower
export const RESPAWN_S = 5;
export const SITE_HALF = 60;         // each flag is about this far (and a bit more) from the middle: the two are 120+ blocks apart

// A small deterministic number in [0, 1) for a seed and an index.
export function rand01(seed, i) {
  let h = (Math.imul(seed | 0, 374761393) + Math.imul(i | 0, 668265263) + 1442695040) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Where the two flags go. `center`: { x, z } (the world spawn); `probe(x, z)` -> { land, range } says whether the ground
// there is land (not sea) and how bumpy it is (highest minus lowest surface in a small square). Candidates are tried in a
// fixed order from the seed (red one way, blue the other way round the middle); the first flat pair wins, otherwise the best.
// Returns { r: { x, z }, b: { x, z } } with whole numbers (the pedestal's middle block).
export function pickSites(seed, center, probe, tries = 12) {
  let best = null;
  for (let i = 0; i < tries; i++) {
    const ang = rand01(seed, i) * Math.PI * 2, half = SITE_HALF + rand01(seed, i + 50) * 20;
    const a = { x: Math.round(center.x + Math.cos(ang) * half), z: Math.round(center.z + Math.sin(ang) * half) };
    const b = { x: Math.round(center.x - Math.cos(ang) * half), z: Math.round(center.z - Math.sin(ang) * half) };
    const pa = probe(a.x, a.z), pb = probe(b.x, b.z);
    const score = (pa.land ? 0 : 100) + (pb.land ? 0 : 100) + pa.range + pb.range;
    if (!best || score < best.score) best = { a, b, score };
    if (score <= 2) break;
  }
  return { r: best.a, b: best.b };
}

// The state of a game: each flag is at home or loose (dropped), or carried (`by` is the carrier's peer).
// `sites`: { r: { x, y, z }, b: { x, y, z } } where y is the standing level on top of the pedestal and x, z the middle.
export function newCtf(sites) {
  const f = t => ({ home: true, x: sites[t].x, y: sites[t].y, z: sites[t].z, by: null });
  return { sites, flags: { r: f('r'), b: f('b') }, caps: { r: 0, b: 0 } };
}
const goHome = (st, t) => { const f = st.flags[t]; f.home = true; f.by = null; f.x = st.sites[t].x; f.y = st.sites[t].y; f.z = st.sites[t].z; };

// Is `pos` ({ x, y, z }) close enough to the flag `f` to touch it?
export function nearFlag(pos, f, r = TOUCH_R) {
  if (!isPos(pos) || !f || !Number.isFinite(pos.y)) return false;
  const dy = pos.y - f.y;
  return Math.hypot(pos.x - f.x, pos.z - f.z) < r && dy > -2.5 && dy < 3.5;
}
// Which flag (team) does this peer carry, or null.
export const carriedBy = (st, peer) => (st.flags.r.by === peer ? 'r' : st.flags.b.by === peer ? 'b' : null);

// What happens when I (team `team`, carrying the flag of team `carrying` or null) stand at `pos`? Returns a message
// { k: 'fp' | 'fr' | 'fc', ... } or null.  fp: pick up the enemy flag; fr: return my own loose flag; fc: score.
export function ctfTouch(st, team, carrying, pos) {
  if (!validTeam(team)) return null;
  const mine = st.flags[team], theirs = st.flags[other(team)];
  if (carrying) {
    if (mine.home && nearFlag(pos, mine)) return { k: 'fc', t: team, f: carrying };
    if (!mine.home && !mine.by && nearFlag(pos, mine)) return { k: 'fr', t: team };
    return null;
  }
  if (!theirs.by && nearFlag(pos, theirs)) return { k: 'fp', t: other(team) };
  if (!mine.home && !mine.by && nearFlag(pos, mine)) return { k: 'fr', t: team };
  return null;
}

// Apply one message from `peer` (whose team is `team`) to the state. Returns true when it was valid and changed something.
//   fp { t }: peer (on the other team) takes the flag of team t    fd { t, x, y, z }: the carrier drops it there
//   fr { t }: a player of team t touches its loose flag: it goes home    fc { t, f }: peer of team t scores with the flag of f
export function ctfApply(st, ev, peer, team) {
  if (!ev || !validTeam(ev.t) || !validTeam(team)) return false;
  const f = st.flags[ev.t];
  switch (ev.k) {
    case 'fp':
      if (team === ev.t || f.by || carriedBy(st, peer)) return false;
      f.by = peer; f.home = false;
      return true;
    case 'fd':
      if (f.by !== peer || ![ev.x, ev.y, ev.z].every(Number.isFinite)) return false;
      f.by = null; f.home = false; f.x = ev.x; f.y = ev.y; f.z = ev.z;
      return true;
    case 'fr':
      if (team !== ev.t || f.home || f.by) return false;
      goHome(st, ev.t);
      return true;
    case 'fc': {
      if (team !== ev.t || ev.f !== other(ev.t) || st.flags[ev.f].by !== peer || !st.flags[ev.t].home) return false;
      st.caps[ev.t]++;
      goHome(st, ev.f);
      return true;
    }
    default: return false;
  }
}

// Who has won? 'r' or 'b' at 3 captures; at the time limit the team with more captures; a tie is a 'draw'; null = still going.
export function ctfWinner(st, elapsedMs, limitMs) {
  if (st.caps.r >= CTF_CAPTURES) return 'r';
  if (st.caps.b >= CTF_CAPTURES) return 'b';
  if (elapsedMs < limitMs) return null;
  return st.caps.r === st.caps.b ? 'draw' : st.caps.r > st.caps.b ? 'r' : 'b';
}

// Everybody's basic kit: what to add so that the bag holds an iron sword, a bow, 32 arrows and food. `count(id)` says how many we have.
export function basicKit(ids, count) {
  const want = [[ids.IRON_SWORD, 1], [ids.BOW, 1], [ids.ARROW, 32], [ids.COOKED_BEEF, 8]];
  return want.filter(([id]) => id !== undefined).map(([id, n]) => [id, Math.max(0, n - count(id))]).filter(([, n]) => n > 0);
}

const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------- Capture the Flag: one player's game ----------
// env.g: { sites() -> { r: {x, y, z}, b: {...} } (builds the pedestals), pos() -> { x, y, z }, dead(), tp(x, y, z), fx(state) (shows the flags),
//          groundY(x, z), topUp(list) (adds [id, n] pairs to the bag), count(id), ids() }
// ctl: what the battle gives us (see teambattle.js `ctl`).
export function createCtf(env, ctl) {
  const g = env.g, c = { st: null, carry: null, t0: null, checkT: 0, dirty: true };
  const me = () => env.me();
  const nameOf = peer => (peer === me() ? env.name() : (env.players().find(p => p.peer === peer) || {}).name || 'Someone');
  const api = {
    state: c,
    init() { c.st = newCtf(g.sites()); g.fx(c.st); },
    type: 'ctf',
    // Where a team's players appear: three blocks in front of their flag.
    spawnOf(t) { const s = c.st.sites[t]; return { x: s.x, y: s.y - 1 + 0.01, z: s.z + 3 }; },
    carrying: () => c.carry,
    speedMul: () => (c.carry ? CARRY_MUL : 1),
    respawnAt() { const t = ctl.team(); return ctl.started() && !ctl.over() && validTeam(t) ? api.spawnOf(t) : null; },
    begin(t0) {
      c.t0 = t0; c.carry = null;
      const t = ctl.team(), sp = api.spawnOf(t);
      g.tp(sp.x, sp.y, sp.z);
      api.topUp();
      env.toast('🚩 Capture the Flag!', `You are on the ${TEAM_NAME[t]} team. Take the ${TEAM_NAME[other(t)]} flag to your own flag. First to ${CTF_CAPTURES} wins!`);
      env.chat(`🚩 Capture the Flag has started! First to ${CTF_CAPTURES} captures, or the most captures in ${ctl.limitMs() / 60000} minutes.`);
    },
    // Add what is missing from the basic kit (at the start and after every respawn).
    topUp() { const k = basicKit(g.ids(), g.count); if (k.length) g.topUp(k); },
    // Apply a message (ours or somebody's) and say what happened.
    apply(ev, peer, team) {
      if (!c.st || !ctfApply(c.st, ev, peer, team)) return false;
      const mineT = ctl.team(), n = nameOf(peer);
      if (ev.k === 'fp') {
        if (peer === me()) { c.carry = ev.t; env.toast('🚩 You have the flag!', 'Run back to your own flag. You are a bit slower. Do not get defeated!'); }
        env.chat(`🚩 ${n} took the ${TEAM_NAME[ev.t]} flag!`);
      } else if (ev.k === 'fd') {
        if (peer === me()) c.carry = null;
        env.chat(`🚩 ${n} dropped the ${TEAM_NAME[ev.t]} flag! ${ev.t === mineT ? 'Touch it to send it home.' : 'Grab it!'}`);
      } else if (ev.k === 'fr') {
        env.chat(`🚩 ${n} sent the ${TEAM_NAME[ev.t]} flag home.`);
      } else if (ev.k === 'fc') {
        if (peer === me()) { c.carry = null; env.toast('🎉 Captured!', 'Your team scores a point!'); }
        env.chat(`🎉 ${n} captured the ${TEAM_NAME[ev.f]} flag! ${TEAM_NAME.r} ${c.st.caps.r} - ${c.st.caps.b} ${TEAM_NAME.b}`);
      }
      c.dirty = true;
      api.checkWin();
      return true;
    },
    handle(d, peer, team) {
      if (!d || !validTeam(team)) return;
      if (!['fp', 'fd', 'fr', 'fc'].includes(d.k)) return;
      api.apply(d, peer, team);
    },
    // We take an action: tell the others and apply it to ourselves.
    act(ev) { env.send(ev); api.apply(ev, me(), ctl.team()); },
    // We were defeated: a carried flag drops where we stand.
    died() {
      if (!c.carry || !c.st) return;
      const p = g.pos();
      api.act({ k: 'fd', t: c.carry, x: p.x, y: g.groundY(p.x, p.z), z: p.z });
    },
    checkWin() {
      if (ctl.over() || c.t0 === null) return;
      const w = ctfWinner(c.st, env.now() - c.t0, ctl.limitMs());
      if (w) ctl.finish(w, [`🚩 Captures: ${TEAM_NAME.r} ${c.st.caps.r}, ${TEAM_NAME.b} ${c.st.caps.b}.`]);
    },
    update(dt) {
      if (!c.st || c.t0 === null || ctl.over()) return;
      c.checkT -= dt;
      if (!g.dead() && !ctl.out()) {
        const ev = ctfTouch(c.st, ctl.team(), c.carry, g.pos());
        if (ev) api.act(ev);
      }
      if (c.checkT <= 0) {
        c.checkT = 0.5;
        const here = new Set(env.players().map(p => p.peer));
        for (const t of ['r', 'b']) {                                // a carrier who left: the flag goes home
          const by = c.st.flags[t].by;
          if (by && by !== me() && !here.has(by)) { goHome(c.st, t); c.dirty = true; env.chat(`🚩 The ${TEAM_NAME[t]} flag went home.`); }
        }
        api.checkWin();
      }
      if (c.dirty) { c.dirty = false; g.fx(c.st); }
    },
    // For late joiners.
    snapshot() {
      const f = t => { const x = c.st.flags[t]; return { h: x.home ? 1 : 0, x: x.x, y: x.y, z: x.z, by: x.by }; };
      return { fl: [f('r'), f('b')], cp: [c.st.caps.r, c.st.caps.b] };
    },
    load(s) {
      if (!s || !c.st) return;
      if (Array.isArray(s.cp) && s.cp.length === 2 && s.cp.every(Number.isFinite)) { c.st.caps.r = s.cp[0]; c.st.caps.b = s.cp[1]; }
      if (Array.isArray(s.fl)) s.fl.forEach((x, i) => {
        const t = i ? 'b' : 'r', f = c.st.flags[t];
        if (!x || x.h === 1) { goHome(c.st, t); return; }
        if ([x.x, x.y, x.z].every(Number.isFinite)) { f.home = false; f.x = x.x; f.y = x.y; f.z = x.z; f.by = typeof x.by === 'string' ? x.by : null; }
      });
      c.dirty = true;
    },
    hud() {
      if (!c.st) return [];
      const t = ctl.team();
      if (c.t0 === null) return ['🚩 Capture the Flag · press R to start'];
      const left = mmss(ctl.limitMs() - (env.now() - c.t0));
      const word = tt => { const f = c.st.flags[tt]; return f.home ? 'home' : f.by ? `carried by ${nameOf(f.by)}` : 'dropped'; };
      const lines = [`🚩 ${TEAM_NAME.r} ${c.st.caps.r} - ${c.st.caps.b} ${TEAM_NAME.b} · first to ${CTF_CAPTURES} · ⏱️ ${left}`];
      lines.push(c.carry ? `🚩 You carry the ${TEAM_NAME[c.carry]} flag! Bring it to your own flag${c.st.flags[t].home ? '' : ' (it must be at home first)'}.` : `Your flag: ${word(t)} · enemy flag: ${word(other(t))}`);
      return lines;
    },
    score() {
      if (!c.st) return [];
      const left = c.t0 === null ? 'not started' : ctl.over() ? 'over' : `${mmss(ctl.limitMs() - (env.now() - c.t0))} left`;
      return [`🚩 Captures: 🔴 ${c.st.caps.r}  🔵 ${c.st.caps.b} (first to ${CTF_CAPTURES}) · ⏱️ ${left}`];
    },
  };
  return api;
}

// ---------- Hide and Seek (teams): pure rules ----------
export const HIDE_MS = 60000;
// Where a round is: before it starts ('between'), the hiding time, or seeking. `t0` is when the hiding time starts.
export const seekStage = (now, t0, seekMs) => (now < t0 ? 'between' : now < t0 + HIDE_MS ? 'hide' : now < t0 + HIDE_MS + seekMs ? 'seek' : 'done');
// The team with more tags wins; equal is a draw.
export const seekWinner = tags => (tags.r === tags.b ? 'draw' : tags.r > tags.b ? 'r' : 'b');

// ---------- Hide and Seek (teams): one player's game ----------
// env.g: { } nothing from the world is needed. Uses env.eliminate / env.resetMe like the Survive battle does.
export function createTeamSeek(env, ctl) {
  const c = { round: 1, seekT: 'r', t0: null, caught: new Set(), tags: { r: 0, b: 0 }, total: { r: 0, b: 0 }, hn: 0, ended: false, checkT: 0, announceT: 0 };
  const me = () => env.me();
  const nameOf = peer => (peer === me() ? env.name() : (env.players().find(p => p.peer === peer) || {}).name || 'Someone');
  const hideT = () => other(c.seekT);
  const mine = () => ctl.team();
  const alive = () => env.players().filter(p => (p.isMe ? mine() === hideT() : p.tm === hideT()) && !c.caught.has(p.peer)).length;
  const stageNow = () => (c.t0 === null ? 'lobby' : seekStage(env.now(), c.t0, ctl.limitMs()));
  const api = {
    state: c,
    type: 'hs',
    init() { c.seekT = ctl.state.hf; },
    seeking: () => mine() === c.seekT,
    hiding: () => mine() === hideT() && !c.caught.has(me()) && c.t0 !== null && stageNow() !== 'between',
    frozen: () => c.t0 !== null && stageNow() === 'hide' && mine() === c.seekT,        // seekers wait while the others hide
    blindText: () => (api.frozen() ? `You are a seeker! The hiders are hiding... ${Math.max(0, Math.ceil((c.t0 + HIDE_MS - env.now()) / 1000))}` : ''),
    begin(t0) {
      c.t0 = t0; c.hn = env.players().filter(p => (p.isMe ? mine() === hideT() : p.tm === hideT())).length;
      api.announce();
    },
    announce() {
      const seek = mine() === c.seekT, tn = TEAM_NAME[c.seekT];
      env.chat(`🙈 Round ${c.round} of 2: the ${tn} team seeks and the ${TEAM_NAME[hideT()]} team hides. Hiders have 60 seconds.`);
      env.toast(seek ? '🔍 You are a seeker!' : '🙈 Hide!', seek ? 'Your screen is dark for 60 seconds while the others hide. Then hit hiders to tag them.' : 'You have 60 seconds to hide. Your name tag is hidden. Do not get tagged!');
    },
    // Can I tag this peer? Only a seeker, on a hider who is not out yet, in the seeking time.
    mayHit(peer) {
      const t = ctl.teamOf(peer);
      return !ctl.out() && stageNow() === 'seek' && mine() === c.seekT && t === hideT() && !c.caught.has(peer);
    },
    // A hit from `peer` reached me. Always true here (no damage in this game); it tags me when a seeker hit a hider in time.
    onHit(peer) {
      if (stageNow() !== 'seek' || mine() !== hideT() || ctl.out() || c.caught.has(me()) || ctl.teamOf(peer) !== c.seekT) return true;
      env.send({ k: 'hg', b: peer });
      api.caught(me(), peer);
      return true;
    },
    // `who` (a hider) was tagged by `by` (a seeker).
    caught(who, by) {
      if (c.caught.has(who)) return;
      c.caught.add(who);
      c.tags[c.seekT]++;
      env.chat(`🔍 ${nameOf(by)} found ${nameOf(who)}! ${alive()} hider${alive() === 1 ? '' : 's'} left.`);
      if (who === me()) { ctl.setOut(true); env.eliminate('You were found!'); }
    },
    handle(d, peer, team) {
      if (d.k === 'hg') {
        if (team === hideT() && typeof d.b === 'string' && ctl.teamOf(d.b) === c.seekT && stageNow() === 'seek') api.caught(peer, d.b);
      } else if (d.k === 'rn') {
        if (d.rd === c.round && !c.ended && Array.isArray(d.tg) && d.tg.length === 2 && d.tg.every(Number.isFinite)) {
          c.tags.r = d.tg[0]; c.tags.b = d.tg[1];
          api.endRound(Number.isFinite(d.t) ? d.t : env.now());
        }
      }
    },
    // The round is over: round 1 swaps the teams and starts round 2; round 2 decides the battle.
    endRound(t) {
      if (c.ended) return;
      c.ended = true;
      c.total.r += c.tags.r; c.total.b += c.tags.b;
      const said = `Round ${c.round} tags: Red ${c.tags.r}, Blue ${c.tags.b}.`;
      if (c.round === 1) {
        c.round = 2; c.seekT = hideT(); c.caught = new Set(); c.tags = { r: 0, b: 0 };
        c.t0 = t + 8000; c.ended = false;
        c.hn = env.players().filter(p => (p.isMe ? mine() === hideT() : p.tm === hideT())).length;
        ctl.setOut(false);
        env.resetMe();
        env.chat(`🙈 ${said} Round 2 in 8 seconds: the teams swap!`);
        env.toast('🙈 Round 2: swap!', `${said} ${mine() === c.seekT ? 'You seek now.' : 'You hide now.'}`);
        c.announceT = 8;
        return;
      }
      ctl.finish(seekWinner(c.total), [`${said} Total tags: Red ${c.total.r}, Blue ${c.total.b}.`]);
    },
    update(dt) {
      if (c.t0 === null || ctl.over()) return;
      if (c.announceT > 0) { c.announceT -= dt; if (c.announceT <= 0) { c.announceT = 0; api.announce(); } }
      c.checkT -= dt;
      if (c.checkT > 0) return;
      c.checkT = 0.5;
      const st = stageNow();
      if (c.ended || st === 'between' || st === 'lobby') return;
      if (st === 'done' || (st === 'seek' && c.hn > 0 && alive() === 0)) {
        env.send({ k: 'rn', rd: c.round, t: env.now(), tg: [c.tags.r, c.tags.b] });
        api.endRound(env.now());
      }
    },
    snapshot: () => ({ rd: c.round, sk: c.seekT, t0: c.t0, tg: [c.tags.r, c.tags.b], tt: [c.total.r, c.total.b], cg: [...c.caught], hn: c.hn }),
    load(s) {
      if (!s) return;
      if (s.rd === 2) c.round = 2;
      if (validTeam(s.sk)) c.seekT = s.sk;
      if (Number.isFinite(s.t0)) c.t0 = s.t0;
      if (Array.isArray(s.tg) && s.tg.length === 2 && s.tg.every(Number.isFinite)) { c.tags.r = s.tg[0]; c.tags.b = s.tg[1]; }
      if (Array.isArray(s.tt) && s.tt.length === 2 && s.tt.every(Number.isFinite)) { c.total.r = s.tt[0]; c.total.b = s.tt[1]; }
      if (Array.isArray(s.cg)) for (const p of s.cg) if (typeof p === 'string') c.caught.add(p);
      if (Number.isFinite(s.hn)) c.hn = s.hn;
    },
    hud() {
      const st = stageNow();
      if (c.t0 === null) return ['🙈 Hide and Seek · press R to start'];
      const role = mine() === c.seekT ? '🔍 Seekers' : '🙈 Hiders';
      const head = `🙈 Round ${c.round}/2 · ${TEAM_NAME[c.seekT]} seeks · you: ${role}`;
      const tags = `Tags: 🔴 ${c.total.r + c.tags.r}  🔵 ${c.total.b + c.tags.b} · hiders left ${alive()}`;
      if (st === 'between') return [`${head} · next round in ${Math.ceil((c.t0 - env.now()) / 1000)}s`, tags];
      if (st === 'hide') return [`${head} · ${mine() === c.seekT ? 'counting' : 'hide!'} ${Math.ceil((c.t0 + HIDE_MS - env.now()) / 1000)}s`, tags];
      return [`${head} · ${mmss(c.t0 + HIDE_MS + ctl.limitMs() - env.now())} left`, tags];
    },
    score() {
      const when = c.t0 === null ? 'not started' : ctl.over() ? 'over' : `round ${c.round} of 2`;
      return [`🙈 Tags: 🔴 ${c.total.r + c.tags.r}  🔵 ${c.total.b + c.tags.b} · hiders left ${alive()} · ${TEAM_NAME[c.seekT]} seeks · ${when}`];
    },
  };
  return api;
}
