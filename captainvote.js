// Team Battle Captain vote: pure counting rules plus a small state machine for one team (no DOM, no Three.js).
// Everybody on a team votes for a Captain. The most votes is the Captain and the second most is the Deputy. If nobody
// but the Captain got any votes there is a second, deputy-only vote among the others. A vote ends when every teammate
// has voted or after 30 seconds. The vote opens the moment you enter the world, also when you are alone on your team.
// Besides a teammate you can pick "Don't vote" (SKIP: you are done, but it counts for nobody) or "No Captain" (NONE: if
// that gets more votes than any player, the team has no Captain and no Deputy, and anyone on it may start the battle).
// Counting is the same on every computer: most votes, then the earliest vote, then the
// name. The player who joined first (the "arbiter") also sends the result, so a message that arrived late cannot make
// two screens disagree. The overlay is in captainvoteui.js; teambattle.js owns one of these per player.
//
// gm kinds (all carry t: the team, 'r' or 'b'):
//   cv  { t, n, f, at }          one vote: round n (1 = Captain, 2 = Deputy only), for player f, sent at time `at`
//   cr  { t, rv, ph, c, d, el }  the arbiter's state: ph 'v1' | 'v2' | 'done' | 'auto', Captain c (null: no Captain), Deputy d, el ms into the round
//   cq  { t }                    a new teammate asks how the vote stands (the arbiter answers with cr)
//   ch  { t, c, d }              the Captain hands the roles over (/captain, /deputy)
//   cp  { t, x, z }              the Captain pings the team (/ping)
// Presence field `cr` (1 = Captain, 2 = Deputy) tells everybody (also the other team) who has a role.

export const VOTE_MS = 30000;            // a vote lasts at most this long
export const WAIT_MS = 1500;             // a new player waits this long for the team to say how the vote stands
export const PING_MS = 15000;            // the Captain can ping this often
export const ICON_C = '👑', ICON_D = '🎖️';
export const SKIP = '~skip';             // a vote for nobody ("Don't vote")
export const NONE = '~none';             // a vote for "No Captain" (round 1 only)

const lc = s => String(s).toLowerCase();
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// Members in default order: who joined first, then name, then id. members: [{ peer, jt }].
export function joinOrder(members, nameOf) {
  return [...members].sort((a, b) => ((Number(a.jt) || 0) - (Number(b.jt) || 0)) || cmp(lc(nameOf(a.peer)), lc(nameOf(b.peer))) || cmp(String(a.peer), String(b.peer)));
}

// Count votes. votes: { voter: { f, at } }; voters and cands: lists of peers (a vote from a stranger, or for someone not in cands, is ignored).
// Returns [{ peer, n, first }] best first: more votes, then the earliest vote, then the name, then the id.
export function tally(votes, voters, cands, nameOf) {
  const vs = new Set(voters), cs = new Set(cands), by = new Map();
  for (const voter of Object.keys(votes || {})) {
    const v = votes[voter];
    if (!vs.has(voter) || !v || !cs.has(v.f)) continue;
    const at = Number.isFinite(v.at) ? v.at : 0;
    const e = by.get(v.f) || { peer: v.f, n: 0, first: Infinity };
    e.n++; e.first = Math.min(e.first, at);
    by.set(v.f, e);
  }
  return [...by.values()].sort((a, b) => (b.n - a.n) || (a.first - b.first) || cmp(lc(nameOf(a.peer)), lc(nameOf(b.peer))) || cmp(String(a.peer), String(b.peer)));
}

// Round 1: Captain = most votes, Deputy = second most (null when nobody else got a vote: then a deputy-only vote follows).
// With no votes at all the first player to join is Captain. More "No Captain" votes than any player has: nobody is Captain (none: true).
export function firstResult(votes, members, nameOf) {
  const peers = members.map(m => m.peer);
  const ranked = tally(votes, peers, peers, nameOf);
  const no = peers.filter(p => votes && votes[p] && votes[p].f === NONE).length;
  if (no > (ranked.length ? ranked[0].n : 0)) return { c: null, d: null, ranked, none: true };
  const c = ranked.length ? ranked[0].peer : (joinOrder(members, nameOf)[0] || {}).peer || null;
  return { c, d: ranked.length > 1 ? ranked[1].peer : null, ranked };
}
// Round 2 (deputy only): everybody votes, the Captain cannot be chosen. With no votes the first to join of the rest is Deputy.
export function deputyResult(votes, members, c, nameOf) {
  const peers = members.map(m => m.peer), rest = members.filter(m => m.peer !== c);
  const ranked = tally(votes, peers, rest.map(m => m.peer), nameOf);
  return { d: ranked.length ? ranked[0].peer : (joinOrder(rest, nameOf)[0] || {}).peer || null, ranked };
}

// ---------- one player's copy of a team's vote ----------
// env: { team, now(), me(), nameOf(peer), members() -> [{ peer, jt }] (everybody on the team, me included), started() (the battle began),
//        send(msg), chat(text), toast(title, text), ui: { render(model|null) } or null, pos() -> { x, z } or null }
export function createCaptainVote(env) {
  const s = { ph: 'idle', rv: 0, c: null, d: null, n: 1, t0: 0, waitEnd: 0, votes: { 1: {}, 2: {} }, mine: { 1: null, 2: null }, pingAt: -1e12, known: null, uiT: 0, flash: 0, n0: 0 };
  const me = () => env.me();
  const mem = () => env.members();
  const peers = () => mem().map(m => m.peer);
  const nm = p => (p ? env.nameOf(p) : '-');
  const arbiter = (skip) => (joinOrder(mem().filter(m => m.peer !== skip), env.nameOf)[0] || {}).peer || null;
  const sendT = m => env.send({ ...m, t: env.team });
  const voting = () => s.ph === 'v1' || s.ph === 'v2';
  const elapsed = () => env.now() - s.t0;

  function show() {
    if (!env.ui) return;
    if (s.ph === 'wait') { env.ui.render({ blocking: true, wait: true }); return; }
    if (voting()) {
      const cands = mem().filter(m => s.n === 1 || m.peer !== s.c).map(m => ({ peer: m.peer, name: nm(m.peer), isMe: m.peer === me() }));
      const done = peers().filter(p => s.votes[s.n][p]).length;
      env.ui.render({ blocking: !s.mine[s.n], round: s.n, captain: s.c, captainName: nm(s.c), cands, secs: Math.max(0, Math.ceil((VOTE_MS - elapsed()) / 1000)), voted: done, total: peers().length, mine: s.mine[s.n] === SKIP ? SKIP : s.mine[s.n] === NONE ? NONE : s.mine[s.n] ? nm(s.mine[s.n]) : '' });
      return;
    }
    env.ui.render(s.flash > env.now() ? { blocking: false, result: { c: s.c ? nm(s.c) : '', d: s.d ? nm(s.d) : '' } } : null);
  }

  // Did every teammate vote in this round?
  const complete = () => { const p = peers(); return p.length > 0 && p.every(x => s.votes[s.n][x]); };

  function beginRound(n, announce = true) {
    s.ph = n === 1 ? 'v1' : 'v2'; s.n = n; s.t0 = env.now(); s.votes[n] = {}; s.mine[n] = null; s.n0 = peers().length;
    if (announce) {
      if (n === 1) { env.chat('🗳️ Vote for your team Captain! The most votes is Captain, the second most is Deputy.'); env.toast('🗳️ Vote!', 'Pick your team Captain.'); }
      else { env.chat(`🗳️ Now vote for the ${ICON_D} Deputy! ${nm(s.c)} is the Captain.`); env.toast(`🗳️ ${ICON_D} Deputy vote`, `${nm(s.c)} is the Captain. Who is the Deputy?`); }
    }
    show();
  }

  function finalize(why) {
    const was = s.ph;
    s.ph = 'done'; s.rv++; s.flash = env.now() + 6000;
    if (was !== 'done' || why !== 'quiet') {
      if (!s.c) { env.chat('🗳️ Your team has no Captain. Anyone on the team can start the battle.'); env.toast('🚫 No Captain', 'Anyone on the team can start the battle.'); }
      else {
        env.chat(`🗳️ ${ICON_C} ${nm(s.c)} is the Captain${s.d ? ` and ${ICON_D} ${nm(s.d)} is the Deputy` : ''}!${why && why !== 'quiet' ? ` (${why})` : ''}`);
        env.toast(`${ICON_C} ${nm(s.c)} is Captain`, s.d ? `${ICON_D} ${nm(s.d)} is the Deputy.` : 'Nobody is Deputy yet.');
      }
    }
    if (me() === arbiter()) sendT({ k: 'cr', rv: s.rv, ph: 'done', c: s.c, d: s.d });
    show();
  }

  // The deputy is the only open job (the Captain is set): none left, one choice, or a vote.
  function deputyStep(why) {
    const rest = mem().filter(m => m.peer !== s.c);
    if (!rest.length) { s.d = null; finalize(why); return; }
    if (rest.length === 1) { s.d = rest[0].peer; finalize(why || 'the only one left'); return; }
    if (env.started()) { s.d = joinOrder(rest, env.nameOf)[0].peer; finalize(why); return; }       // no blocking vote in the middle of a battle
    s.d = null;
    beginRound(2);
    if (me() === arbiter()) sendT({ k: 'cr', rv: s.rv + 1, ph: 'v2', c: s.c, d: null, el: 0 });
  }

  function endRound() {
    const members = mem();
    if (s.n === 1) {
      const r = firstResult(s.votes[1], members, env.nameOf);
      s.c = r.c;
      if (r.none) { s.d = null; finalize(); if (members.length <= 1) s.ph = 'auto'; return; }      // "No Captain" won
      if (members.length <= 1) {                                   // voted alone: a teammate who joins before the battle gets a new vote ('auto')
        s.d = null; finalize(r.ranked.length ? '' : 'nobody voted'); s.ph = 'auto';
        return;
      }
      if (r.d) { s.d = r.d; finalize(); return; }
      if (!r.ranked.length) {                                      // nobody voted at all: the first two to join
        const o = joinOrder(members, env.nameOf);
        s.d = o[1] ? o[1].peer : null;
        finalize('nobody voted');
        return;
      }
      env.chat(`${ICON_C} ${nm(s.c)} is the Captain!`);
      deputyStep();
      return;
    }
    s.d = deputyResult(s.votes[2], members, s.c, env.nameOf).d;
    finalize();
  }

  // A vote (mine or a teammate's) arrived: end the round when everybody voted.
  function check() { if (voting() && complete()) endRound(); }

  // Somebody on the team left: the Deputy takes over, and a new Deputy is chosen.
  function watchLeavers() {
    const here = new Set(peers());
    if (s.ph === 'done' && s.c && !here.has(s.c)) {
      const gone = nm(s.c);
      if (s.d && here.has(s.d)) {
        s.c = s.d; s.d = null;
        env.chat(`${ICON_C} Captain ${gone} left. ${nm(s.c)} is the Captain now!`);
        env.toast(`${ICON_C} New Captain`, `${nm(s.c)} took over.`);
        deputyStep('new Deputy');
      } else if (here.size >= 2 && !env.started()) { s.c = null; s.d = null; env.chat(`${ICON_C} Captain ${gone} left. Vote again!`); beginRound(1); }
      else if (here.size >= 1) {
        const o = joinOrder(mem(), env.nameOf); s.c = o[0].peer; s.d = o[1] ? o[1].peer : null;
        finalize(`${gone} left`);
      }
    } else if (s.ph === 'done' && s.d && !here.has(s.d)) {
      env.chat(`${ICON_D} Deputy ${nm(s.d)} left.`);
      s.d = null;
      deputyStep('new Deputy');
    } else if (voting() && here.size <= 1 && s.n0 > 1) {
      s.c = me(); s.d = null; s.ph = 'done'; s.rv++;
      env.chat(`${ICON_C} Everybody else left, so you are the Captain!`);
      show();
    } else if (voting() && s.n === 2 && s.c && !here.has(s.c)) {                // the Captain left in the middle of the deputy vote
      const gone = nm(s.c);
      if (env.started()) {
        const o = joinOrder(mem(), env.nameOf); s.c = o[0].peer; s.d = o[1] ? o[1].peer : null;
        finalize(`${gone} left`);
      } else { s.c = null; env.chat(`${ICON_C} Captain ${gone} left. Vote again!`); beginRound(1); }
    }
  }

  const api = {
    state: s,
    roles: () => ({ c: s.ph === 'wait' || s.ph === 'idle' || s.ph === 'v1' ? null : s.c, d: s.ph === 'done' || s.ph === 'auto' ? s.d : null }),
    phase: () => s.ph,
    isCaptain: () => (s.ph === 'done' || s.ph === 'auto' || s.ph === 'v2') && s.c === me(),
    // Nothing else may happen while the vote screen is up (or the team is being asked how the vote stands).
    blocking: () => s.ph === 'wait' || (voting() && !s.mine[s.n]),
    // The team voted for "No Captain": then anyone on it may start the battle.
    noCaptain: () => (s.ph === 'done' || s.ph === 'auto') && !s.c,
    // A code for presence: 1 Captain, 2 Deputy, 0 nobody.
    code: () => (api.isCaptain() ? 1 : s.d === me() && (s.ph === 'done' || s.ph === 'auto') ? 2 : 0),

    // Enter the team: alone the vote opens at once (but never in the middle of a battle), with teammates ask them how the vote stands first.
    start() {
      s.known = new Set(peers());
      if (peers().length <= 1) {
        if (!env.started()) { beginRound(1); return; }
        s.ph = 'auto'; s.c = me(); s.d = null; s.rv++;               // alone in a battle that is already running: no vote in the middle of it
        env.chat(`${ICON_C} You are the Captain of your team!`);
        show();
        return;
      }
      s.ph = 'wait'; s.waitEnd = env.now() + WAIT_MS;
      sendT({ k: 'cq' });
      show();
    },
    // My vote: a teammate, SKIP ("Don't vote") or, in the Captain round, NONE ("No Captain").
    vote(peer) {
      if (!voting() || s.mine[s.n]) return false;
      const ok = peer === SKIP || (peer === NONE && s.n === 1) || mem().some(m => m.peer === peer && (s.n === 1 || peer !== s.c));
      if (!ok) return false;
      const at = env.now();
      s.mine[s.n] = peer; s.votes[s.n][me()] = { f: peer, at };
      sendT({ k: 'cv', n: s.n, f: peer, at });
      show();
      check();
      return true;
    },
    // The Captain hands the roles to teammates by name (the /captain and /deputy commands).
    handover(c, d) {
      if (!api.isCaptain() || !(s.ph === 'done' || s.ph === 'auto')) return false;
      s.c = c; s.d = d; s.rv++;
      sendT({ k: 'ch', c, d });
      return true;
    },
    // Ping: the Captain tells the team where to go.
    ping() {
      if (!api.isCaptain()) return `Only the ${ICON_C} Captain can ping the team.`;
      if (env.now() - s.pingAt < PING_MS) return 'Pinged a moment ago. Wait a little.';
      const p = env.pos && env.pos();
      if (!p) return 'No position to ping.';
      s.pingAt = env.now();
      sendT({ k: 'cp', x: Math.round(p.x), z: Math.round(p.z) });
      return `📍 You pinged your team at ${Math.round(p.x)}, ${Math.round(p.z)}.`;
    },
    // Roles changed by the battle itself (the Captain was defeated: the Deputy leads).
    setRoles(c, d) { s.c = c; s.d = d; if (s.ph === 'auto') s.ph = 'done'; s.rv++; show(); },

    handle(d, peer) {
      if (!d || typeof d.k !== 'string' || !peers().includes(peer)) return;
      switch (d.k) {
        case 'cv': {
          const n = d.n === 2 ? 2 : d.n === 1 ? 1 : 0;
          if (n && typeof d.f === 'string') s.votes[n][peer] = { f: d.f, at: Number.isFinite(d.at) ? d.at : 0 };
          check();
          break;
        }
        case 'cq': {                                              // a new teammate asks
          if (peer === me()) break;
          if (s.ph === 'wait' || s.ph === 'idle') break;
          if (me() === arbiter(peer)) sendT({ k: 'cr', rv: s.rv, ph: s.ph === 'auto' ? 'auto' : s.ph, c: s.c, d: s.d, el: voting() ? elapsed() : 0 });
          if (voting() && s.mine[s.n]) sendT({ k: 'cv', n: s.n, f: s.mine[s.n], at: s.votes[s.n][me()].at });     // say my vote again for the new player
          if (s.ph === 'auto' && !env.started()) { /* update() starts the vote as soon as the new player shows up */ }
          break;
        }
        case 'cr': {
          if (peer === me()) break;
          const fromArb = peer === arbiter();
          if (d.ph === 'auto') {                                  // the team has an automatic Captain (he was alone)
            if (s.ph !== 'wait') break;
            if (env.started()) { s.c = typeof d.c === 'string' ? d.c : null; s.d = typeof d.d === 'string' ? d.d : null; s.ph = 'done'; s.rv = Number.isFinite(d.rv) ? d.rv : 1; show(); }
            else beginRound(1);
            break;
          }
          if ((d.ph === 'v1' || d.ph === 'v2') && Number.isFinite(d.el)) {
            const n = d.ph === 'v2' ? 2 : 1;
            if (s.ph === 'wait' || (s.ph === 'v1' && n === 2) || (s.ph === 'done' && d.rv > s.rv)) {
              if (typeof d.c === 'string' || n === 1) s.c = typeof d.c === 'string' ? d.c : null;
              beginRound(n, s.ph === 'wait' ? n === 1 : false);
              s.t0 = env.now() - Math.max(0, Math.min(VOTE_MS, d.el));
              if (s.ph === 'v2') env.chat(`${ICON_C} ${nm(s.c)} is the Captain. Now vote for the ${ICON_D} Deputy!`);
              show();
            }
            break;
          }
          if (d.ph === 'done' && (typeof d.c === 'string' || d.c === null) && Number.isFinite(d.rv)) {
            const changed = s.c !== d.c || s.d !== (typeof d.d === 'string' ? d.d : null);
            if (d.rv > s.rv || (d.rv === s.rv && fromArb && (changed || s.ph !== 'done'))) {
              const first = s.ph !== 'done' && s.ph !== 'auto';
              s.c = d.c; s.d = typeof d.d === 'string' ? d.d : null; s.ph = 'done'; s.rv = d.rv; s.flash = env.now() + (first ? 6000 : 0);
              if (!s.c) { if (changed || first) { env.chat('🗳️ Your team has no Captain. Anyone on the team can start the battle.'); if (first) env.toast('🚫 No Captain', 'Anyone on the team can start the battle.'); } }
              else if (changed || first) {
                env.chat(`🗳️ ${ICON_C} ${nm(s.c)} is the Captain${s.d ? ` and ${ICON_D} ${nm(s.d)} is the Deputy` : ''}!`);
                if (first) env.toast(`${ICON_C} ${nm(s.c)} is Captain`, s.d ? `${ICON_D} ${nm(s.d)} is the Deputy.` : '');
              }
              show();
            }
          }
          break;
        }
        case 'ch': {                                              // the Captain handed the roles over
          if (peer !== s.c || !(s.ph === 'done' || s.ph === 'auto')) break;
          if (typeof d.c === 'string' && peers().includes(d.c)) {
            s.c = d.c; s.d = typeof d.d === 'string' && peers().includes(d.d) && d.d !== d.c ? d.d : null; s.rv++;
            env.chat(`${ICON_C} ${nm(s.c)} is the Captain now${s.d ? `, ${ICON_D} ${nm(s.d)} is the Deputy` : ''}.`);
          }
          break;
        }
        case 'cp': {
          if (peer !== s.c || peer === me() || !Number.isFinite(d.x) || !Number.isFinite(d.z)) break;
          const p = env.pos && env.pos();
          const dist = p ? ` · ${Math.round(Math.hypot(d.x - p.x, d.z - p.z))} blocks away` : '';
          env.chat(`📍 ${nm(peer)} (Captain) pings: ${Math.round(d.x)}, ${Math.round(d.z)}${dist}`);
          env.toast(`📍 ${ICON_C} ${nm(peer)} pings`, `Go to ${Math.round(d.x)}, ${Math.round(d.z)}${dist}`);
          break;
        }
        default: break;
      }
    },

    // Every frame.
    update(dt) {
      s.uiT -= dt;
      const t = env.now();
      if (s.ph === 'wait' && t >= s.waitEnd) beginRound(1);
      else if (voting()) {
        if (elapsed() >= VOTE_MS) endRound(); else check();
      }
      // a new teammate while the team's Captain was picked automatically (alone): vote now, before the battle starts
      if (s.ph === 'auto' && peers().length >= 2 && !env.started()) { s.c = null; beginRound(1); }
      watchLeavers();
      if (s.uiT <= 0) { s.uiT = 0.25; show(); }
    },
  };
  return api;
}
