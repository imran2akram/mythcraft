// Team Battle: red against blue, any team sizes (like 7 v 14). Peace time first so teams can build secret bases and
// traps; no friendly fire for direct hits. It is always hardcore: once the battle has started, a defeated player is out
// for good (a spectator who lost all their stuff). Each team votes for a Captain and a Deputy when you enter (captainvote.js); if the Captain is defeated the
// whole team is out except the Deputy, who loses everything but becomes the new Captain. When only one team has players
// left it wins; at the day limit the team with more players alive wins (a tie: more enemy defeats).
// The two teams are also Hunters and Players (like Manhunt). There are two rounds and the roles swap: the team that
// hunted in round 1 plays as Players in round 2. After round 1 everyone is alive again with empty bags, then peace
// time starts again. The team that wins more rounds wins the battle (1-1: most enemy defeats in total).
// The pure rules are at the top (also used by the tests); createTeamBattle(env) holds one player's copy of the game,
// driven by room messages (topic "gm") and the players' presence (field `tm`). No Three.js here.
// There are three battle types (teamgames.js): Survive (everything above), Capture the Flag and Hide and Seek (teams).
// Team chat, team colours, no friendly fire, the scoreboard and the Captain vote (captainvote.js) are the same in all three; peace time,
// Babies and Hunters only belong to Survive. The other two types are run by a game object (`s.game`) that this file calls.

import { canSee, followPush, isPos } from './peace.js';
import { validType, createCtf, createTeamSeek, TIME_CHOICES } from './teamgames.js';
import { createCaptainVote, ICON_C, ICON_D } from './captainvote.js';

export const DAY_MS = 240000;                    // a day is 4 minutes
export const GOAL_CHOICES = [1, 3, 5, 7, 10, 15, 20, 100];
export const PEACE_CHOICES = [0, 1, 2, 3];
export const TEAMS = {
  r: { name: 'Red', color: '#ff5555', icon: '🔴' },
  b: { name: 'Blue', color: '#5599ff', icon: '🔵' },
};
export const validTeam = t => t === 'r' || t === 'b';
export const ROUNDS = 2;
export const other = t => (t === 'r' ? 'b' : 'r');

const hashStr = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

// Which team a player who picked "Auto" joins: the smaller one. A tie is decided by the player's id, so two
// players who join at the same moment usually end up on different teams.
export function autoTeam(counts, id = '') {
  if (counts.r !== counts.b) return counts.r < counts.b ? 'r' : 'b';
  return hashStr(id) % 2 === 0 ? 'r' : 'b';
}

// Where the battle is: not started, in peace time, fighting or over. `elapsed` is ms since the start (null = not started).
export function phaseAt(elapsed, goalDays, peaceDays) {
  if (elapsed === null || elapsed === undefined) return 'lobby';
  if (elapsed >= goalDays * DAY_MS) return 'over';
  return elapsed < peaceDays * DAY_MS ? 'peace' : 'battle';
}
export function daysInfo(elapsed, goalDays, peaceDays) {
  const e = Math.max(0, elapsed || 0);
  return {
    day: Math.min(goalDays, Math.floor(e / DAY_MS) + 1),
    daysLeft: Math.max(0, Math.ceil((goalDays * DAY_MS - e) / DAY_MS)),
    peaceMs: Math.max(0, peaceDays * DAY_MS - e),
  };
}

// May `a` hit `b`? Only players on different teams, once peace time is over and before the battle ends.
export const pvpAllowed = (a, b, phase) => validTeam(a) && validTeam(b) && a !== b && phase === 'battle';

// Who has won? `c`: { phase, alive: {r, b}, kills: {r, b} }. Returns 'r', 'b', 'draw' or null (still going).
// When only one team has players left it wins at once; at the day limit the team with more players alive wins, a tie
// goes to the team that defeated more enemies.
export function winnerOf(c) {
  if (c.alive.r <= 0 && c.alive.b > 0) return 'b';
  if (c.alive.b <= 0 && c.alive.r > 0) return 'r';
  if (c.phase !== 'over') return null;
  if (c.alive.r !== c.alive.b) return c.alive.r > c.alive.b ? 'r' : 'b';
  return c.kills.r === c.kills.b ? 'draw' : c.kills.r > c.kills.b ? 'r' : 'b';
}

// Captain and Deputy of a team. `members`: [{ peer, jt }] for the team; `ov`: the roles somebody set or an event
// changed ({ c, d }, either may be null for "nobody"), or undefined. By default the first two players to join the team
// (by join time, then id) are Captain and Deputy. (In the game the vote in captainvote.js decides; this is the plain default.)
export function rolesOf(members, ov) {
  if (ov) return { c: ov.c || null, d: ov.d || null };
  const sorted = [...members].sort((a, b) => (a.jt - b.jt) || String(a.peer).localeCompare(String(b.peer)));
  return { c: sorted[0] ? sorted[0].peer : null, d: sorted[1] ? sorted[1].peer : null };
}

// ---------- one player's game ----------
// env: { now(), me() -> peer, name(), players() -> [{ peer, name, isMe, tm, jt, ot }], send(msg), chat(text),
//        toast(title, text), onWin(team), setRole('hunter' | 'player'), resetMe() (alive again, bag emptied, back at spawn), roleSetup() (the Ultra Hunter kit for hunters), clearItems() (take away everything this player has),
//        eliminate(why) (this player is out: spectator), voteUi: { render(model) } (the vote screen, optional), pos() -> { x, z } (for the Captain's ping, optional),
//        g: the world side of Capture the Flag (see teamgames.js) }
export function createTeamBattle(env) {
  const s = {
    team: null, gd: 10, pd: 2, t0: null, jt: 0, kills: { r: 0, b: 0 }, cv: null,
    round: 1, hunters: 'r', hf: 'r', wins: { r: 0, b: 0 }, total: { r: 0, b: 0 }, results: [],
    meOut: false, over: null, checkT: 0, everBoth: false,
    noteT: 0,                                    // a cooldown for the "No following" message
    type: 'survive', min: 10, game: null,        // the battle type, minutes (Capture the Flag time limit, Hide and Seek seek time), the game object
  };
  const nameOf = t => TEAMS[t].name;
  const find = peer => env.players().find(x => x.peer === peer);
  const peerName = peer => (peer === env.me() ? env.name() : (find(peer) || {}).name || 'Someone');
  const peerTeam = peer => { const p = find(peer); return p && validTeam(p.tm) ? p.tm : null; };
  const members = t => env.players().filter(p => p.tm === t || (p.isMe && s.team === t)).map(p => ({ peer: p.peer, jt: p.isMe ? s.jt : (Number(p.jt) || 0) }));

  const api = {
    state: s,
    // The settings: battle type, goal days, peace days, minutes, and which team this player asked for ('r', 'b' or 'auto').
    start(opts) {
      s.type = validType(opts.bt) ? opts.bt : 'survive';
      s.min = TIME_CHOICES.includes(opts.min) ? opts.min : 10;
      s.gd = GOAL_CHOICES.includes(opts.gd) ? opts.gd : 10;
      s.pd = s.type === 'survive' && PEACE_CHOICES.includes(opts.pd) ? opts.pd : (s.type === 'survive' ? 2 : 0);
      s.hf = validTeam(opts.hf) ? opts.hf : 'r';                 // the team that hunts (or seeks) in round 1
      s.hunters = s.type === 'survive' ? s.hf : null;
      s.team = validTeam(opts.want) ? opts.want : autoTeam(api.counts(false), String(env.me()));
      s.jt = env.now();                                          // join time: the vote's last tie-break
      env.setRole(api.role());
      if (s.type === 'ctf') s.game = createCtf(env, api.ctl());
      else if (s.type === 'hs') s.game = createTeamSeek(env, api.ctl());
      if (s.game) s.game.init();
      s.cv = createCaptainVote({                                 // the Captain vote: alone you are the Captain, else the team votes
        team: s.team, now: env.now, me: env.me, nameOf: peerName, members: () => members(s.team), started: () => s.t0 !== null,
        send: env.send, chat: env.chat, toast: env.toast, ui: env.voteUi || null, pos: env.pos || null,
      });
      s.cv.start();
      env.send({ k: 'tq' });                                    // ask the others how the battle stands (late joiners)
    },
    // 'hunter' or 'player': this round's role of a team (default: ours).
    role: (t = s.team) => (s.type === 'survive' && t === s.hunters ? 'hunter' : 'player'),
    type: () => s.type,
    game: () => s.game,
    // What a game object may ask of the battle.
    ctl: () => ({
      team: () => s.team, state: s, started: () => s.t0 !== null, over: () => !!s.over, limitMs: () => s.min * 60000,
      t0: () => s.t0, teamOf: peer => (peer === env.me() ? s.team : peerTeam(peer)), out: () => s.meOut, setOut: v => { s.meOut = v; },
      finish: (w, lines) => api.finishGame(w, lines),
    }),
    // Capture the Flag or Hide and Seek is over: `w` is 'r', 'b' or 'draw'.
    finishGame(w, lines = []) {
      if (s.over) return;
      s.over = w;
      for (const l of lines) env.chat(l);
      env.chat(w === 'draw' ? '⚔️ The battle is a draw!' : `🏆 The ${nameOf(w)} team wins!`);
      env.toast(w === 'draw' ? '🤝 A draw!' : `🏆 ${nameOf(w)} team wins!`, lines[0] || '');
      env.onWin(w);
    },
    round: () => s.round,
    // Round 1 is over (`w` won it: 'r', 'b' or 'draw'): remember it, then start round 2 with the roles swapped.
    // Everybody is alive again with empty bags, and peace time starts again.
    finishRound(w, t) {
      if (s.round !== 1) return;
      if (validTeam(w)) s.wins[w]++;
      s.total.r += s.kills.r; s.total.b += s.kills.b; s.kills = { r: 0, b: 0 };
      s.results.push(w);
      const said = w === 'draw' ? 'Round 1 is a draw.' : `Round 1: the ${nameOf(w)} team wins!`;
      s.round = 2;
      s.hunters = other(s.hunters);
      s.t0 = Number.isFinite(t) ? t : env.now();
      s.meOut = false; s.everBoth = false; s.checkT = 2;
      env.resetMe();
      env.setRole(api.role());
      env.roleSetup();
      const peace = s.pd ? ` Peace time again: ${s.pd} day${s.pd === 1 ? '' : 's'}. You can pick a new character.` : '';
      env.chat(`⚔️ ${said} Round 2: the roles are swapped. ${nameOf(s.hunters)} are the Hunters now.${peace}`);
      env.toast(`⚔️ Round 2: you are a ${api.role() === 'hunter' ? 'Hunter' : 'Player'}!`, `${said}${peace}`);
    },
    // ----- peace time rules (peace.js, Survive only) -----
    // Is the player `peer` hidden from us right now (peace time, other team)? Used for models, name tags and tracking.
    peaceHides(peer) {
      const p = find(peer);
      if (!p || !s.team) return false;
      return !canSee(s.team, validTeam(p.tm) ? p.tm : null, api.phase(), s.meOut, !!p.ot);
    },
    // Peace time movement rules for me. `prev`/`now`: my position last frame and now ({ x, z }), `dim`: my dimension.
    // Returns { x, z, why } where (x, z) is the nudge to add to my position, or null.
    peaceMove(prev, now, dim) {
      if (!s.team || s.meOut || api.phase() !== 'peace') return null;
      let sx = 0, sz = 0;
      for (const o of env.players()) {
        if (o.isMe || o.ot || !validTeam(o.tm) || o.tm === s.team || !isPos(o) || (dim && o.dim && o.dim !== dim)) continue;
        const v = followPush(prev, now, o);
        if (v) { sx += v.x; sz += v.z; }
      }
      if (!sx && !sz) return null;
      if (s.noteT <= 0) { s.noteT = 3; env.toast('🕊️ No following!', 'Enemies keep their distance in peace time.'); }
      return { x: sx, z: sz, why: 'follow' };
    },

    // Players on each team. `withMe`: count this player on their own team too.
    counts(withMe = true) {
      const c = { r: 0, b: 0 };
      for (const p of env.players()) if (!p.isMe && validTeam(p.tm)) c[p.tm]++;
      if (withMe && validTeam(s.team)) c[s.team]++;
      return c;
    },
    alive(t) {
      let n = 0;
      for (const p of env.players()) if (!p.isMe && p.tm === t && !p.ot) n++;
      if (s.team === t && !s.meOut) n++;
      return n;
    },
    team: () => s.team,
    joinedAt: () => s.jt,
    isOut: () => s.meOut,
    elapsed: () => (s.t0 === null ? null : env.now() - s.t0),
    phase: () => (s.over ? 'over' : s.type === 'survive' ? phaseAt(api.elapsed(), s.gd, s.pd) : s.t0 === null ? 'lobby' : 'battle'),
    started: () => s.t0 !== null,
    // Am I the Captain of my team (any battle type)? Captains can mix 5 characters (mixes.js) and start the battle.
    isCaptain: () => !!s.team && !!s.cv && s.cv.isCaptain(),
    // May I start the battle? Only the Captain (alone you are the Captain). Others are told who can.
    mayStart: () => !s.team || !s.cv || s.cv.isCaptain(),
    // My vote screen is up (or we are asking the team how the vote stands): nothing else may happen.
    voteBlocking: () => !!s.cv && s.cv.blocking(),
    vote: peer => !!s.cv && s.cv.vote(peer),
    ackCaptain: () => { if (s.cv) s.cv.ack(); },
    ping: () => (s.cv ? s.cv.ping() : 'You are not on a team.'),
    // Roles of a team: my own team comes from the vote, the other team from what its players say in their presence (`cr`).
    roles(t) {
      if (t === s.team && s.cv) return s.cv.roles();
      let c = null, d = null;
      for (const p of env.players()) if (p.tm === t && !p.isMe) { if (p.cr === 1) c = p.peer; else if (p.cr === 2) d = p.peer; }
      return { c, d };
    },
    // Presence field `cr`: 1 Captain, 2 Deputy, 0 none.
    roleCode: () => (s.cv ? s.cv.code() : 0),
    // 👑 for the Captain, 🎖️ for the Deputy.
    tagPrefix(peer) {
      const t = peer === env.me() ? s.team : peerTeam(peer);
      if (!t) return '';
      const r = api.roles(t);
      return r.c === peer ? `${ICON_C} ` : r.d === peer ? `${ICON_D} ` : '';
    },
    // Everybody starts the battle clock at the same moment (a message with the start time).
    begin(t) {
      if (s.t0 !== null || !Number.isFinite(t)) return;
      s.t0 = t;
      if (s.game) { s.game.begin(t); return; }
      env.roleSetup();                                           // Hunters get their Ultra Hunter kit
      const peace = s.pd ? ` Peace time: ${s.pd} day${s.pd === 1 ? '' : 's'} with no fighting. Build your base!` : ' No peace time: fight!';
      env.toast('⚔️ Team Battle!', `You are on the ${nameOf(s.team)} team, a ${api.role() === 'hunter' ? 'Hunter' : 'Player'} in round 1. Defeat means you are out!${peace}`);
      env.chat(`⚔️ The Team Battle has started: 2 rounds of ${s.gd} day${s.gd === 1 ? '' : 's'}, roles swap after round 1. ${nameOf(s.hunters)} are the Hunters first. Defeated players are out for the round.${peace}`);
    },
    startBattle() {
      if (s.t0 !== null) return;
      if (!api.mayStart()) { const r = api.roles(s.team); env.toast(`${ICON_C} Captain starts the battle`, r.c ? `Ask ${peerName(r.c)} to press Start.` : 'The vote is not finished yet.'); return; }
      const t = env.now(); env.send({ k: 'tb', t }); api.begin(t);
    },

    // We hit `peer`. Returns true when the hit may go ahead; says why when not (a friend, or peace time).
    mayHit(peer) {
      const t = peerTeam(peer);
      if (!t || !s.team || s.meOut) return false;
      const p = find(peer);
      if (p && p.ot) return false;                              // spectators can't be hit
      if (t === s.team) { env.toast('🤝 Same team', 'No friendly fire!'); return false; }
      const ph = api.phase();
      if (s.game && s.game.mayHit) return s.game.mayHit(peer);    // Hide and Seek: only seekers tag hiders
      if (!pvpAllowed(s.team, t, ph)) {
        env.toast('🕊️ No fighting yet', ph === 'lobby' ? 'Press Q to start the battle.' : ph === 'over' ? 'The battle is over.' : 'Peace time: build your base and traps!');
        return false;
      }
      return true;
    },
    // Someone hit us. True when the hit must be ignored (a teammate, peace time, not started, a spectator).
    blocksHit(peer) {
      const t = peerTeam(peer), p = find(peer);
      return s.meOut || !(t && s.team && !(p && p.ot) && pvpAllowed(t, s.team, api.phase()));
    },
    // We defeated `victimPeer`: a point for our team if they were on the other team.
    kill(victimPeer) {
      const vt = peerTeam(victimPeer);
      if (s.type !== 'survive' || !s.team || !vt || vt === s.team || api.phase() !== 'battle') return;
      s.kills[s.team]++;
      env.send({ k: 'tk', t: s.team });
    },

    // We were defeated. True when that makes us a spectator (the battle has started; before it, dying is normal).
    // The Captain going down takes the team with them; the Deputy going down leaves the team without a Deputy.
    died() {
      if (s.game) { if (s.game.died) s.game.died(); return false; }    // Capture the Flag: you come back after 5 seconds
      if (!s.team || s.t0 === null || s.meOut || api.phase() === 'over') return false;
      const me = env.me(), r = api.roles(s.team);
      s.meOut = true;
      env.chat(`☠️ ${env.name()} is out of the battle.`);
      if (r.c === me) {
        s.cv.setRoles(r.d, null);
        env.send({ k: 'cd', t: s.team });
        env.chat(`👑 The ${nameOf(s.team)} Captain was defeated! The team is out, except the Deputy.`);
      } else if (r.d === me) {
        s.cv.setRoles(r.c, null);
        env.send({ k: 'dd', t: s.team });
      }
      return true;
    },

    // The Captain hands the Captain or Deputy job to a teammate by name (/captain, /deputy). Returns a line to show the player.
    setRole(role, name) {
      if (!s.team || !s.cv) return 'You are not on a team.';
      if (!s.cv.isCaptain()) return `Only the ${ICON_C} Captain can hand out jobs. Vote for a new Captain next time!`;
      const want = String(name || '').trim().toLowerCase();
      const cands = env.players().filter(p => (p.isMe ? !!s.team : p.tm === s.team) && String(p.name).toLowerCase() === want);
      if (!want || cands.length !== 1) return want ? `No teammate called "${name}".` : `Use /${role} <name>.`;
      const target = cands[0].peer, r = api.roles(s.team);
      let c = r.c, d = r.d;
      if (role === 'captain') { c = target; d = d === target ? r.c : d; }
      else { d = target; c = c === target ? r.d : c; }
      s.cv.handover(c, d);
      return `${cands[0].name} is now the ${role} of the ${nameOf(s.team)} team.`;
    },

    // The Captain banishes a teammate by name (/banish): that player is out of the battle for this round (a spectator).
    banish(name) {
      if (!s.team || !s.cv) return 'You are not on a team.';
      if (!s.cv.isCaptain()) return `Only the ${ICON_C} Captain can banish a teammate.`;
      const want = String(name || '').trim().toLowerCase();
      if (!want) return 'Use /banish <name>.';
      const cands = env.players().filter(p => !p.isMe && p.tm === s.team && String(p.name).toLowerCase() === want);
      if (cands.length !== 1) return String(env.name()).toLowerCase() === want ? "You can't banish yourself!" : `No teammate called "${name}".`;
      if (cands[0].ot) return `${cands[0].name} is already out.`;
      env.send({ k: 'bx', t: s.team, f: cands[0].peer });
      return `💀 You banished ${cands[0].name} from the ${nameOf(s.team)} team for this round.`;
    },

    // Messages from other players.
    handle(d, peer) {
      if (!d || typeof d.k !== 'string') return;
      const t = peerTeam(peer);
      if (d.k === 'bx') {                                        // my Captain banished me
        if (validTeam(d.t) && t === d.t && s.team === d.t && s.cv && d.f === env.me() && !s.meOut && api.roles(d.t).c === peer) {
          const r = api.roles(d.t);
          s.meOut = true;
          if (r.d === env.me()) { s.cv.setRoles(r.c, null); env.send({ k: 'dd', t: s.team }); }
          env.chat(`💀 ${peerName(peer)} banished ${env.name()} from the ${nameOf(s.team)} team.`);
          env.eliminate('Your Captain banished you from the team for this round.');
        }
        return;
      }
      if (['cv', 'cr', 'cq', 'ch', 'cp'].includes(d.k)) { if (s.cv && validTeam(d.t) && d.t === s.team && t === s.team) s.cv.handle(d, peer); return; }     // the Captain vote
      if (s.game && !['tb', 'tq', 'ts'].includes(d.k)) { s.game.handle(d, peer, t); return; }
      switch (d.k) {
        case 'tb': api.begin(Number(d.t)); break;
        case 'tk': if (validTeam(d.t) && t === d.t) s.kills[d.t]++; break;
        case 'rn': if (s.t0 !== null && s.round === 1 && (validTeam(d.w) || d.w === 'draw')) api.finishRound(d.w, Number(d.t)); break;
        case 'dd':                                               // the Deputy was defeated: no Deputy now
          if (validTeam(d.t) && t === d.t && s.team === d.t && s.cv && api.roles(d.t).d === peer) s.cv.setRoles(api.roles(d.t).c, null);
          break;
        case 'cd':                                               // the Captain was defeated
          if (validTeam(d.t) && t === d.t && s.team === d.t && s.cv && api.roles(d.t).c === peer) {
            const r = api.roles(d.t);
            s.cv.setRoles(r.d, null);                            // the Deputy is the Captain now
            if (s.team === d.t && !s.meOut) {
              if (r.d === env.me()) {
                env.clearItems();
                env.toast('👑 You are the Captain now!', 'The Captain was defeated and you lost everything you carried.');
              } else {
                s.meOut = true;
                env.eliminate('Your Captain was defeated.');
              }
            }
          }
          break;
        case 'tq':                                               // a new player asks: tell them what we know
          if (s.t0 !== null) env.send({ k: 'ts', t0: s.t0, kl: [s.kills.r, s.kills.b], rd: s.round, hu: s.hunters, wn: [s.wins.r, s.wins.b], tt: [s.total.r, s.total.b], ...(s.game ? { gs: s.game.snapshot() } : {}) });
          break;
        case 'ts':
          if (s.t0 === null && Number.isFinite(d.t0)) {
            s.t0 = d.t0;
            if (Array.isArray(d.kl) && d.kl.length === 2 && d.kl.every(Number.isFinite)) { s.kills.r = d.kl[0]; s.kills.b = d.kl[1]; }
            if (d.rd === 2) s.round = 2;
            if (validTeam(d.hu)) s.hunters = d.hu;
            if (Array.isArray(d.wn) && d.wn.length === 2 && d.wn.every(Number.isFinite)) { s.wins.r = d.wn[0]; s.wins.b = d.wn[1]; }
            if (Array.isArray(d.tt) && d.tt.length === 2 && d.tt.every(Number.isFinite)) { s.total.r = d.tt[0]; s.total.b = d.tt[1]; }
            if (s.game) s.game.load(d.gs);
            env.setRole(api.role());
            env.toast('⚔️ Team Battle in progress', `You are on the ${nameOf(s.team)} team.`);
          }
          break;
        default: break;
      }
    },

    // Every frame: is the battle won?
    update(dt) {
      s.noteT = Math.max(0, s.noteT - dt);
      if (s.cv) s.cv.update(dt);
      if (s.t0 === null || s.over) return;
      if (s.game) { s.game.update(dt); return; }
      s.checkT -= dt;
      if (s.checkT > 0) return;
      s.checkT = 0.5;
      const alive = { r: api.alive('r'), b: api.alive('b') };
      if (alive.r > 0 && alive.b > 0) s.everBoth = true;
      const w = winnerOf({ phase: api.phase(), alive: s.everBoth || api.phase() === 'over' ? alive : { r: 1, b: 1 }, kills: s.kills });
      if (!w) return;
      if (s.round === 1) {                                       // round 1 is over: swap the roles and go again
        const t = env.now();
        env.send({ k: 'rn', t, w });
        api.finishRound(w, t);
        return;
      }
      if (validTeam(w)) s.wins[w]++;
      const tr = s.total.r + s.kills.r, tb = s.total.b + s.kills.b;
      const fin = s.wins.r !== s.wins.b ? (s.wins.r > s.wins.b ? 'r' : 'b') : tr !== tb ? (tr > tb ? 'r' : 'b') : 'draw';
      s.over = fin;
      env.chat(`⚔️ Round 2: ${w === 'draw' ? 'a draw' : `the ${nameOf(w)} team won`}. Rounds won: Red ${s.wins.r}, Blue ${s.wins.b}.`);
      env.chat(fin === 'draw' ? '⚔️ The Team Battle is a draw!' : `🏆 The ${nameOf(fin)} team wins the Team Battle!`);
      env.toast(fin === 'draw' ? '🤝 A draw!' : `🏆 ${nameOf(fin)} team wins!`, `Rounds won: Red ${s.wins.r}, Blue ${s.wins.b}.`);
      env.onWin(fin);
    },

    // Text for the screen.
    hud() {
      if (!s.team) return [];
      const me = env.me(), r = api.roles(s.team);
      const job = r.c === me ? ` ${ICON_C} Captain` : r.d === me ? ` ${ICON_D} Deputy` : '';
      if (s.game) return [`⚔️ ${TEAMS[s.team].icon} ${TEAMS[s.team].name} team${job} (${api.counts()[s.team]} v ${api.counts()[other(s.team)]})${s.meOut ? ' · 👻 out' : ''}`, ...s.game.hud(s.t0 === null)];
      const c = api.counts(), ph = api.phase(), t = TEAMS[s.team];
      const head = `⚔️ ${t.icon} ${t.name} ${api.role() === 'hunter' ? 'Hunters 🎯' : 'Players'}${job} (${c[s.team]} v ${c[other(s.team)]}) · Round ${s.round}/${ROUNDS}`;
      const out = s.meOut ? ["👻 You're out! Fly around and watch the battle."] : [];
      if (ph === 'lobby') return [`${head} · ${api.mayStart() ? 'press Q to start the battle' : r.c ? `waiting for ${ICON_C} ${peerName(r.c)} to start` : 'vote for your Captain'}`, ...out];
      const di = daysInfo(api.elapsed(), s.gd, s.pd);
      const state = ph === 'peace' ? `🕊️ peace ${Math.ceil(di.peaceMs / 60000)} min` : ph === 'over' ? 'over' : `${di.daysLeft} day${di.daysLeft === 1 ? '' : 's'} left`;
      return [`${head} · Day ${di.day}/${s.gd} · ${state}`, `Alive: 🔴 ${api.alive('r')}  🔵 ${api.alive('b')} · defeats 🔴 ${s.kills.r}  🔵 ${s.kills.b}`, ...out];
    },
    // Lines for the scoreboard (Tab): each team with its Captain and Deputy.
    scoreLines() {
      if (!s.team) return [];
      const rl = t => { const r = api.roles(t); const n = p => (p === env.me() ? env.name() : (find(p) || {}).name || '-'); return `${TEAMS[t].icon} ${ICON_C} ${r.c ? n(r.c) : '-'} ${ICON_D} ${r.d ? n(r.d) : '-'}`; };
      if (s.game) return [`${TEAMS.r.icon} Red ${api.counts().r} players · ${TEAMS.b.icon} Blue ${api.counts().b} players`, `${rl('r')} · ${rl('b')}`, ...s.game.score()];
      const ph = api.phase();
      const di = daysInfo(api.elapsed(), s.gd, s.pd);
      const left = `${di.daysLeft} day${di.daysLeft === 1 ? '' : 's'} left`;
      const when = ph === 'lobby' ? 'not started' : ph === 'over' ? 'battle over' : ph === 'peace' ? `peace time, then ${left}` : left;
      const nm = peer => (peer === env.me() ? env.name() : (find(peer) || {}).name || '-');
      const line = t => {
        const r = api.roles(t);
        return `${TEAMS[t].icon} ${nameOf(t)} ${api.role(t) === 'hunter' ? '🎯 Hunters' : 'Players'}: ${api.alive(t)} alive of ${api.counts()[t]} · defeats ${s.kills[t]} · ${ICON_C} ${r.c ? nm(r.c) : '-'} ${ICON_D} ${r.d ? nm(r.d) : '-'}`;
      };
      return [line('r'), line('b'), `Round ${s.round} of ${ROUNDS} · rounds won: Red ${s.wins.r}, Blue ${s.wins.b} · ⏱️ ${when}`];
    },
  };
  return api;
}
