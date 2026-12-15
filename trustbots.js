// Robot AI brains for Who Can You Trust? (a simpler port of foes-and-allies: src/bots.js). They fill the empty seats.
// They play through the same act()/setInput() doors as real players, so they cannot cheat.
// Walk to jobs and do them; Foes hunt alone robots; in meetings they vote by suspicion.

import { TILE, CFG, findPath, isFloorTile, nearestFloor, roomNameAt, act, botSay, byId, isKiller, setInput } from './trustsim.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const ALIBIS = [
  room => `I was in the ${room} doing my jobs 🔧`, room => `Not me! I was busy in the ${room} 🙋`,
  () => "I didn't see anything... my bulb was flickering 💡", () => 'Beep boop. I am innocent. Beep. 🤖',
  () => 'Whoever did it... NOT cool 😤',
];

function newBrain(state, p) {
  return {
    sus: {}, saw: null, goal: null, path: [], waitUntil: 0, repathAt: 0,
    seenBodies: new Set(state.bodies.map(b => b.id)), reportAt: 0, lastRoom: 'hallway', dawdle: false, readySince: null,
    stuckCheckAt: state.time + 2, stuckX: p.x, stuckY: p.y,
    dsSwitchAt: state.time + 60 + state.rng() * 50, dsBackAt: 0, dsTypeAt: 0, dsCheckAt: state.time + 20,
    meetingN: 0, sayAt: 0, voteAt: 0, said: false, susIndex: 0,
  };
}

export function createBots(state) {
  const brains = new Map();
  for (const p of state.players) if (p.isBot) brains.set(p.id, newBrain(state, p));
  return { brains };
}

/** A real player left, so a robot AI takes over their robot. */
export function addBot(state, bots, p) {
  p.isBot = true;
  state.outbox.delete(p.id);
  bots.brains.set(p.id, newBrain(state, p));
}

/** Let every robot AI think once. Call this right before step(). */
export function stepBots(state, bots) {
  noticeKills(state, bots);
  if (state.phase === 'ended') return;
  for (const [id, b] of bots.brains) {
    const p = byId(state, id);
    if (state.phase === 'meeting') meetingThink(state, bots, p, b);
    else { if (b.meetingN) afterMeeting(b); playThink(state, p, b); }
  }
}

// ---------------------------------------------------------------- seeing things
function noticeKills(state, bots) {
  for (const k of state.witnessLog) {
    if (k.remote) continue;                         // nobody can see who typed a name
    for (const [id, b] of bots.brains) {
      const p = byId(state, id);
      if (!p.alive || p.halfDead || p.foeTeam || id === k.killer || id === k.victim) continue;
      if (dist(p, k) > TILE * 5.5) continue;
      b.sus[k.killer] = 100;
      b.saw = { killer: k.killer, victim: k.victim };
    }
  }
  state.witnessLog.length = 0;
}

function lookForBodies(state, p, b) {
  for (const body of state.bodies) {
    if (b.seenBodies.has(body.id)) continue;
    const d = dist(p, body), sameRoom = roomNameAt(state.ship, body.x, body.y) === b.lastRoom;
    if (d > TILE * 4 || (!sameRoom && d > TILE * 2)) continue;
    b.seenBodies.add(body.id);
    const chance = body.killerId === p.id ? 0.15 : p.foeTeam ? 0.3 : 1;
    if (state.rng() < chance) {
      b.goal = { type: 'report', bodyId: body.id };
      b.reportAt = state.time + 0.4 + state.rng();
      goTo(state, p, b, body.x, body.y);
    }
  }
}

// ---------------------------------------------------------------- walking
function goTo(state, p, b, x, y) {
  let tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE);
  if (!isFloorTile(state.ship, tx, ty)) ({ tx, ty } = nearestFloor(state.ship, p.x, p.y));
  b.path = findPath(state.ship, tx, ty, Math.floor(x / TILE), Math.floor(y / TILE));
}

function follow(state, p, b) {
  while (b.path.length && dist(p, b.path[0]) < 0.4) b.path.shift();
  if (!b.path.length) { setInput(state, p.id, 0, 0); return; }
  const wp = b.path[0], d = dist(p, wp);
  setInput(state, p.id, (wp.x - p.x) / d, (wp.y - p.y) / d);
  if (state.time >= b.stuckCheckAt) {                // barely moved for a while: give up and pick a new plan
    if (Math.hypot(p.x - b.stuckX, p.y - b.stuckY) < 0.5) { b.goal = null; b.path = []; }
    b.stuckCheckAt = state.time + 2; b.stuckX = p.x; b.stuckY = p.y;
  }
}

function wanderToRandomRoom(state, p, b, wait) {
  const room = pick(state.ship.rooms, state.rng);
  const x = (room.x + 1 + Math.floor(state.rng() * (room.w - 2)) + 0.5) * TILE;
  const y = (room.y + 1 + Math.floor(state.rng() * (room.h - 2)) + 0.5) * TILE;
  b.goal = { type: 'go', wait }; b.waitUntil = 0;
  goTo(state, p, b, x, y);
}

// ---------------------------------------------------------------- playing
function playThink(state, p, b) {
  b.lastRoom = roomNameAt(state.ship, p.x, p.y) || b.lastRoom;
  if (p.alive && !p.halfDead && b.goal?.type !== 'report') lookForBodies(state, p, b);
  if (p.role === 'deathstalker' && p.alive) stalkerThink(state, p, b);
  if (b.goal?.type === 'report') reportThink(state, p, b);
  else if (isKiller(p) && state.time >= p.killReadyAt) { b.readySince ??= state.time; huntThink(state, p, b); }
  else { b.readySince = null; if (b.goal?.type === 'hunt') b.goal = null; routineThink(state, p, b); }
  follow(state, p, b);
}

function reportThink(state, p, b) {
  const body = state.bodies.find(x => x.id === b.goal.bodyId);
  if (!body || !p.alive) { b.goal = null; return; }
  if (dist(p, body) < CFG.REPORT_RANGE * 0.85 && state.time >= b.reportAt) { act(state, p.id, { type: 'report' }); b.goal = null; }
  else if (!b.path.length) goTo(state, p, b, body.x, body.y);
}

/** Normal robot life: walk to a job, do it, repeat. Foes just pretend. Ghosts keep doing jobs too. */
function routineThink(state, p, b) {
  if (!b.goal) {
    const todo = p.jobs.filter(j => !j.done);
    if (todo.length && !p.halfDead && !b.dawdle) {       // robots are easily distracted: sometimes they wander off instead
      const station = state.ship.stations[pick(todo, state.rng).station];
      b.goal = { type: 'job', station: station.id }; b.waitUntil = 0; b.dawdle = state.rng() < 0.85;
      goTo(state, p, b, station.x, station.y);
    } else if (state.rng() < 0.6) {
      const station = pick(state.ship.stations, state.rng);
      b.goal = { type: 'go', wait: 3 + state.rng() * 5 }; b.waitUntil = 0; b.dawdle = false;
      goTo(state, p, b, station.x, station.y);
    } else { b.dawdle = false; wanderToRandomRoom(state, p, b, 3 + state.rng() * 4); }
    return;
  }
  if (b.path.length) return;
  if (!b.waitUntil) { b.waitUntil = state.time + (b.goal.type === 'job' ? 4 + state.rng() * 3 : b.goal.wait ?? 1); return; }
  if (state.time < b.waitUntil) return;
  if (b.goal.type === 'job') act(state, p.id, { type: 'job', station: b.goal.station });
  b.goal = null;
}

/** A Foe whose KILL is ready goes looking for somebody who is alone. */
function huntThink(state, p, b) {
  const okTarget = t => t && t.id !== p.id && t.alive && !t.halfDead && !(p.foeTeam && t.foeTeam);
  let target = b.goal?.type === 'hunt' ? byId(state, b.goal.targetId) : null;
  if (!okTarget(target) || dist(p, target) > TILE * 12) {
    target = null;
    let bestD = TILE * 9;
    for (const t of state.players) {
      if (!okTarget(t)) continue;
      const d = dist(p, t);
      if (d < bestD) { bestD = d; target = t; }
    }
    if (!target) { if (!b.goal || b.goal.type === 'hunt' || !b.path.length) wanderToRandomRoom(state, p, b, 0); return; }
    b.goal = { type: 'hunt', targetId: target.id };
    b.repathAt = 0;
  }
  if (state.time >= b.repathAt) { goTo(state, p, b, target.x, target.y); b.repathAt = state.time + 0.5; }
  if (dist(p, target) < CFG.KILL_RANGE * 0.85) {
    const witnesses = state.players.filter(w => w.alive && !w.halfDead && !w.foeTeam && w.id !== p.id && w.id !== target.id && dist(w, p) < TILE * 5).length;
    const waited = state.time - b.readySince, brave = waited > 75 ? 2 : waited > 40 ? 1 : 0;
    if (witnesses <= brave) { act(state, p.id, { type: 'kill' }); wanderToRandomRoom(state, p, b, 2); }     // act casual somewhere else
  }
}

function stalkerThink(state, p, b) {
  const { rng } = state;
  if (p.form === 'ally') {
    if (state.time >= b.dsSwitchAt) {
      if (rng() < 0.4) {
        act(state, p.id, { type: 'transform' });
        b.dsBackAt = state.time + 12 + rng() * 15;
        b.dsTypeAt = p.typeKillsLeft > 0 && rng() < 0.3 ? state.time + 2 + rng() * 4 : 0;
      } else b.dsSwitchAt = state.time + 20 + rng() * 30;
    }
    if (state.time >= b.dsCheckAt) {
      b.dsCheckAt = state.time + 6;
      const ghosts = state.players.filter(t => !t.alive);
      if (p.saveLeft > 0 && ghosts.length && rng() < 0.2) act(state, p.id, { type: 'revive', name: pick(ghosts, rng).name });
    }
    return;
  }
  if (b.dsTypeAt && state.time >= b.dsTypeAt) {
    b.dsTypeAt = 0;
    const others = state.players.filter(t => t.alive && t.id !== p.id);
    if (others.length) act(state, p.id, { type: 'typeKill', name: pick(others, rng).name });
  }
  if (state.time >= b.dsBackAt) { act(state, p.id, { type: 'transform' }); b.dsSwitchAt = state.time + 30 + rng() * 40; }
}

// ---------------------------------------------------------------- meetings
function meetingThink(state, bots, p, b) {
  const m = state.meeting, { rng } = state;
  if (b.meetingN !== m.n) {
    b.meetingN = m.n;
    b.sayAt = m.startedAt + 1 + rng() * 4;
    b.voteAt = m.startedAt + 5 + rng() * 5;
    b.said = false; b.susIndex = 0; b.goal = null; b.path = [];
    if (m.callerId === p.id) for (const id of m.nearBody) b.sus[id] = (b.sus[id] ?? 0) + 30;
    else if (!p.foeTeam) for (const id of m.nearBody) if (id !== p.id) b.sus[id] = (b.sus[id] ?? 0) + 12;       // everybody is wary of whoever was near the body
  }
  while (b.susIndex < m.susCalls.length) {           // listen to real players pressing the SUS button
    const call = m.susCalls[b.susIndex++];
    if (!p.foeTeam && call.target !== p.id) b.sus[call.target] = (b.sus[call.target] ?? 0) + 20;
  }
  if (!p.alive) return;
  if (!b.said && state.time >= b.sayAt) { b.said = true; speak(state, bots, p, b); }
  if (m.phase === 'vote' && m.votes[p.id] === undefined && state.time >= b.voteAt) act(state, p.id, { type: 'vote', target: chooseVote(state, p, b) });
}

/** Say something out loud, which makes the other honest robots more suspicious too. */
function accuse(state, bots, speaker, targetId, amount) {
  const m = state.meeting;
  m.accuse[targetId] = (m.accuse[targetId] ?? 0) + amount;
  for (const [id, other] of bots.brains) {
    const op = byId(state, id);
    if (id === speaker.id || id === targetId || op.foeTeam) continue;
    other.sus[targetId] = (other.sus[targetId] ?? 0) + amount;
  }
}

function topSuspect(state, p, b) {
  let best = null, bestSus = 0;
  for (const t of state.players) {
    if (!t.alive || t.id === p.id) continue;
    const s = b.sus[t.id] ?? 0;
    if (s > bestSus) { bestSus = s; best = t; }
  }
  return { suspect: best, level: bestSus };
}

function speak(state, bots, p, b) {
  const { rng } = state, sawKiller = b.saw && byId(state, b.saw.killer);
  if (sawKiller?.alive && !p.foeTeam) {
    botSay(state, p, `I SAW ${sawKiller.name} GET ${byId(state, b.saw.victim).name}!! 😱`);
    accuse(state, bots, p, sawKiller.id, 50);
    return;
  }
  if (p.foeTeam) {
    const innocents = state.players.filter(t => t.alive && !t.foeTeam && t.id !== p.id);
    if (innocents.length && rng() < 0.5) {
      const t = pick(innocents, rng);
      botSay(state, p, `It was ${t.name}! Trust me, I am a very honest robot 🤖✨`);
      accuse(state, bots, p, t.id, 12);
      return;
    }
  } else {
    const { suspect, level } = topSuspect(state, p, b);
    if (suspect && level >= 30 && level < 100) {
      botSay(state, p, `${suspect.name} was hanging around right there... 🤨`);
      accuse(state, bots, p, suspect.id, 15);
      return;
    }
  }
  botSay(state, p, pick(ALIBIS, rng)(b.lastRoom));
}

function chooseVote(state, p, b) {
  const { rng } = state, m = state.meeting;
  if (p.foeTeam) {                                   // Foes pile on whoever the room already suspects, as long as it is not a teammate
    const innocents = state.players.filter(t => t.alive && !t.foeTeam);
    const blamed = innocents.filter(t => (m.accuse[t.id] ?? 0) >= 30).sort((x, y) => m.accuse[y.id] - m.accuse[x.id])[0];
    if (blamed) return blamed.id;
    if (innocents.length && rng() < 0.5) return pick(innocents, rng).id;
    return 'skip';
  }
  const { suspect, level } = topSuspect(state, p, b);
  if (suspect && (level >= 25 || (level >= 10 && rng() < 0.6))) return suspect.id;                          // somebody looks suspicious: vote for them
  if (state.meeting.kind === 'body' && rng() < 0.5) {                      // a body: guess among the robots that were near it
    const near = m.nearBody.map(id => byId(state, id)).filter(t => t && t.alive && t.id !== p.id);
    if (near.length) return pick(near, rng).id;
  }
  if (rng() < 0.35) {                                                      // sometimes a hunch; the rest skip
    const others = state.players.filter(t => t.alive && t.id !== p.id);
    if (others.length) return pick(others, rng).id;
  }
  return 'skip';
}

function afterMeeting(b) {
  b.meetingN = 0; b.saw = null; b.goal = null; b.path = []; b.readySince = null;
  for (const id of Object.keys(b.sus)) b.sus[id] *= 0.5;
}
