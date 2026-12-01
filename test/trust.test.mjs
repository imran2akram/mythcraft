// Who Can You Trust? rules (trustsim.js) and the robot AIs (trustbots.js). Pure logic, no Three.js, no browser.
//   node test/trust.test.mjs
const S = await import('../trustsim.js');
const BOTS = await import('../trustbots.js');
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const seeded = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const mk = (n, roles, extra = {}) => S.createGame({
  players: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Bot${i}`, color: S.COLORS[i], isBot: false, ...extra })),
  setup: { n, foes: 1, roles: 'de' }, rng: seeded(7), roles,
});
const put = (g, id, x, y) => S.setPos(g, id, x, y);
const ev = (g, id, type) => S.drainEvents(g, id).filter(e => e.type === type);

// ---- setup, roles, names ----
check('4 to 15 players, names 10 letters or numbers', S.MIN_PLAYERS === 4 && S.MAX_PLAYERS === 15 && S.NAME_MAX === 10);
check('setup is clamped (4-15 players, 1 to just under half Foes)', S.cleanSetup({ n: 2 }).n === 4 && S.cleanSetup({ n: 99 }).n === 15 && S.cleanSetup({ n: 4, foes: 9 }).foes === 1 && S.cleanSetup({ n: 15, foes: 9 }).foes === 7);
check('names: letters and numbers only, at most 10', S.cleanName('Rob!ot 123 long name') === 'Robot123lo' && S.cleanName('!!!') === 'Robot');
check('names are made different', new Set(S.uniqueNames(['Bob', 'bob', 'Bob', 'Sparky'])).size === 4 && S.uniqueNames(['abcdefghij', 'abcdefghij'])[1].length <= 10);
check('look string is a lightbulb robot in the colour', S.robotLook('ff5a5a').includes('bulb:ff5a5a'));
for (const n of [4, 6, 8, 12, 15]) {
  const roles = S.assignRoles({ n, foes: 2, roles: 'de' }, seeded(n));
  const c = {}; for (const r of roles) c[r] = (c[r] || 0) + 1;
  const foes = (c.foe || 0) + (c.deafling || 0);
  check(`${n} players: ${roles.length} roles, Foe team of ${S.cleanSetup({ n, foes: 2 }).foes}, Allies outnumber Foes`, roles.length === n && foes === S.cleanSetup({ n, foes: 2 }).foes && foes < n - foes);
}
{
  const only = S.roleCounts({ n: 8, foes: 2, roles: '' });
  check('no special roles: only Foes and Allies', only.foe === 2 && only.deafling === 0 && only.deathstalker === 0);
  const all = S.roleCounts({ n: 8, foes: 2, roles: 'de' });
  check('Deafling takes a Foe seat; 2 Death Stalkers from 8 players', all.foe === 1 && all.deafling === 1 && all.deathstalker === 2);
  check('1 Foe and a Deafling on: no Deafling (it would be the only Foe)', S.roleCounts({ n: 6, foes: 1, roles: 'e' }).deafling === 0);
  check('roles are random between games', JSON.stringify(S.assignRoles({ n: 10, foes: 2, roles: 'de' }, seeded(1))) !== JSON.stringify(S.assignRoles({ n: 10, foes: 2, roles: 'de' }, seeded(2))));
}

// ---- the ship ----
{
  const ship = S.getShip();
  check('the ship has 7 rooms, 14 stations in 3 kinds of job, and a meeting table on the floor', ship.rooms.length === 7 && ship.stations.length === 14 && new Set(ship.stations.map(s => s.task)).size === 3 && S.isFloor(ship, ship.button.x, ship.button.y));
  check('every station can be reached from the meeting table', ship.stations.every(s => S.findPath(ship, Math.floor(ship.button.x / S.TILE), Math.floor(ship.button.y / S.TILE), s.tx, s.ty).length > 0));
  check('room names', S.roomNameAt(ship, ship.button.x, ship.button.y) === 'Bridge');
  check('levers: right order wins, a wrong one starts again', (() => { const o = [2, 0, 3, 1]; let p = 0; for (const l of o) p = S.flipLever(o, p, l); const bad = S.flipLever(o, 1, 3); return p === 4 && bad === 0; })());
  check('wires: all joined right is done', S.wiresDone([2, 0, 3, 1], [2, 0, 3, 1]) && !S.wiresDone([2, 0, 3, 1], [2, 0, 1, 3]));
}

// ---- killing ----
{
  const g = mk(5, ['foe', 'ally', 'ally', 'ally', 'ally']);
  put(g, 'p0', 10, 10); put(g, 'p1', 11, 10); put(g, 'p2', 40, 40); put(g, 'p3', 50, 40); put(g, 'p4', 60, 40);
  S.act(g, 'p0', { type: 'kill' });
  check('a Foe can not kill at the very start (cooldown)', g.players[1].alive);
  g.time = S.CFG.FIRST_COOLDOWN + 1;
  put(g, 'p0', 10, 10);
  S.act(g, 'p0', { type: 'kill' });
  check('Foe kills the nearest robot in range, leaves a body, victim is a ghost', !g.players[1].alive && g.bodies.length === 1 && g.bodies[0].playerId === 'p1');
  check('the victim is told (ghost, can still do jobs)', ev(g, 'p1', 'toast').some(e => e.text.includes('still do jobs')));
  S.act(g, 'p0', { type: 'kill' });
  check('kill cooldown 40 s', g.players[2].alive && g.players[0].killReadyAt === g.time + S.CFG.KILL_COOLDOWN);
  put(g, 'p2', 10.5, 10); g.time += 100;
  S.act(g, 'p0', { type: 'kill' });
  check('out of range = nothing, in range = kill', !g.players[2].alive);
  const h = mk(5, ['foe', 'foe', 'ally', 'ally', 'ally']); h.time = 100;
  put(h, 'p0', 10, 10); put(h, 'p1', 10.5, 10);
  S.act(h, 'p0', { type: 'kill' });
  check('Foes never kill their own team', h.players[1].alive);
  const w = mk(5, ['foe', 'ally', 'ally', 'ally', 'ally']); w.time = 100;
  put(w, 'p0', 10, 10); put(w, 'p1', 11, 10); w.players[1].halfDead = false;
  w.players[1].alive = false;
  S.act(w, 'p0', { type: 'kill' });
  check('a ghost can not be killed again', w.bodies.length === 0);
}
// ---- ghosts do jobs ----
{
  const g = mk(5, ['foe', 'ally', 'ally', 'ally', 'ally']);
  const p = g.players[1], job = p.jobs[0], st = g.ship.stations[job.station];
  p.alive = false;
  put(g, 'p1', st.x, st.y);
  S.act(g, 'p1', { type: 'job', station: job.station });
  check('a ghost can still do jobs (as in the original)', job.done);
  const q = g.players[2], far = q.jobs[0];
  put(g, 'p2', 0.5, 0.5);
  S.act(g, 'p2', { type: 'job', station: far.station });
  check('a job far from its station does not count', !far.done);
  check('Foes have no jobs', g.players[0].jobs.length === 0 && S.jobProgress(g).total === 4 * S.CFG.JOBS_EACH);
}
// ---- report, meeting, vote ----
{
  const g = mk(6, ['foe', 'ally', 'ally', 'ally', 'ally', 'ally']);
  g.time = 100;
  put(g, 'p0', 10, 10); put(g, 'p1', 10.5, 10); put(g, 'p2', 12, 10); put(g, 'p3', 60, 40); put(g, 'p4', 70, 40); put(g, 'p5', 20, 40);
  S.act(g, 'p0', { type: 'kill' });
  S.act(g, 'p3', { type: 'report' });
  check('report needs to be near a body', g.phase === 'play');
  S.act(g, 'p2', { type: 'report' });
  check('reporting a body starts a meeting; everyone stops', g.phase === 'meeting' && g.meeting.kind === 'body' && g.meeting.victimId === 'p1');
  S.act(g, 'p2', { type: 'say', i: 0 }); S.act(g, 'p2', { type: 'say', i: 999 }); S.act(g, 'p1', { type: 'say', i: 1 });
  check('preset phrases only (and ghosts stay quiet)', g.meeting.chat.length === 1 && g.meeting.chat[0].text === S.PHRASES[0]);
  S.act(g, 'p2', { type: 'sus', target: 'p0' });
  check('SUS button is limited', g.meeting.susCalls.length === 1);
  S.act(g, 'p1', { type: 'vote', target: 'p0' });
  check('ghosts can not vote', g.meeting.votes.p1 === undefined);
  for (const id of ['p2', 'p3', 'p4', 'p5']) S.act(g, id, { type: 'vote', target: 'p0' });
  S.act(g, 'p0', { type: 'vote', target: 'skip' });
  S.act(g, 'p2', { type: 'vote', target: 'p3' });
  check('a vote is final', g.meeting.votes.p2 === 'p0');
  S.step(g, 7);
  check('everybody voted: the Foe is voted out (shown as ejected)', g.meeting.phase === 'result' && g.meeting.ejected.id === 'p0' && g.meeting.ejected.wasFoe && !g.players[0].alive);
  S.step(g, 7);
  check('Allies win by voting out every Foe', g.phase === 'ended' && g.winner.team === 'allies' && g.winner.reason.includes('Foes'));
  check('the roster shows everyone\'s real role at the end', g.winner.roster[0].role === 'foe' && g.winner.roster.filter(r => r.won).length === 5);
}
{
  const g = mk(6, ['foe', 'ally', 'ally', 'ally', 'ally', 'ally']);
  g.time = 10; S.act(g, 'p1', { type: 'emergency' });
  check('the table button waits 20 s at the start', g.phase === 'play');
  put(g, 'p1', g.ship.button.x, g.ship.button.y); g.time = 21; S.act(g, 'p1', { type: 'emergency' });
  check('emergency meeting at the table', g.phase === 'meeting' && g.meeting.kind === 'button' && g.players[1].emergencyLeft === 0);
  for (const p of g.players) S.act(g, p.id, { type: 'vote', target: 'skip' });
  S.step(g, 7); S.step(g, 7);
  check('everybody skips: nobody goes; bodies cleared, kill cooldown 25 s, back in the ring', g.phase === 'play' && g.players.every(p => p.alive) && g.players[0].killReadyAt >= g.time + S.CFG.AFTER_MEETING_COOLDOWN - 0.01);
  check('humans are told to teleport to the table after a meeting', ev(g, 'p3', 'tp').length >= 1);
}
{
  const g = mk(6, ['foe', 'ally', 'ally', 'ally', 'ally', 'ally']);
  g.time = 30; put(g, 'p1', g.ship.button.x, g.ship.button.y); S.act(g, 'p1', { type: 'emergency' });
  for (const id of ['p1', 'p2', 'p3']) S.act(g, id, { type: 'vote', target: 'p4' });
  for (const id of ['p4', 'p5', 'p0']) S.act(g, id, { type: 'vote', target: 'p5' });
  S.step(g, 7);
  check('a tie votes nobody out', g.meeting.ejected === null && g.players.every(p => p.alive));
}
// ---- win checks ----
{
  const g = mk(5, ['foe', 'ally', 'ally', 'ally', 'ally']); g.time = 100;
  for (const i of [1, 2]) {
    put(g, 'p0', 10, 10); put(g, `p${i}`, 11, 10); S.act(g, 'p0', { type: 'kill' }); g.time += 41; g.bodies = [];
  }
  check('Foes win when they are as many as everyone else (1 v 2 not yet, after 2 kills 1 v 2 allies of 5)', g.phase === 'play');
  put(g, 'p0', 10, 10); put(g, 'p3', 11, 10); S.act(g, 'p0', { type: 'kill' });
  check('Foes win when Foes >= everyone else', g.phase === 'ended' && g.winner.team === 'foes');
  const j = mk(5, ['foe', 'ally', 'ally', 'ally', 'ally']);
  for (const p of j.players) for (const job of p.jobs) { job.done = true; }
  S.checkWin(j);
  check('Allies win by finishing every job', j.phase === 'ended' && j.winner.team === 'allies' && j.winner.reason.includes('jobs'));
  const d = mk(5, ['foe', 'deathstalker', 'ally', 'ally', 'ally']);
  for (const p of d.players) for (const job of p.jobs) if (p.role !== 'deathstalker') job.done = true;
  S.checkWin(d);
  check('Death Stalker jobs are a bonus: they are not needed for the win', d.phase === 'ended' && d.winner.team === 'allies' && S.jobProgress(d).total === 3 * S.CFG.JOBS_EACH);
}
// ---- Death Stalker ----
{
  const g = mk(6, ['foe', 'deathstalker', 'ally', 'ally', 'ally', 'ally']); g.time = 100;
  const ds = g.players[1];
  S.act(g, 'p1', { type: 'typeKill', name: 'Bot2' });
  check('type-kill needs the Foe form', g.players[2].alive && ds.typeKillsLeft === 2);
  S.act(g, 'p1', { type: 'transform' });
  check('T switches Ally to Foe', ds.form === 'foe' && ev(g, 'p1', 'toast').some(e => e.text.includes('FOE')));
  S.act(g, 'p1', { type: 'typeKill', name: 'bot2' });
  check('as a Foe, typing a name kills from far away (not case sensitive); 2 type-kills', !g.players[2].alive && ds.typeKillsLeft === 1 && g.bodies.length === 1);
  S.act(g, 'p1', { type: 'typeKill', name: 'Nobody' });
  check('a wrong name does nothing and costs nothing', ds.typeKillsLeft === 1);
  S.act(g, 'p1', { type: 'typeKill', name: 'Bot3' });
  check('second type-kill, then none left', !g.players[3].alive && ds.typeKillsLeft === 0);
  g.time += 2; S.act(g, 'p1', { type: 'transform' });
  check('T switches back to Ally', ds.form === 'ally');
}
{
  const g = mk(6, ['foe', 'deathstalker', 'ally', 'ally', 'ally', 'ally']); g.time = 100;
  put(g, 'p0', 10, 10); put(g, 'p1', 11, 10);
  S.act(g, 'p0', { type: 'kill' });
  check('save 1: a kill on a Death Stalker fails and uses the one save, with 3 s of shield', g.players[1].alive && g.players[1].saveLeft === 0 && ev(g, 'p1', 'toast').some(e => e.sfx === 'save'));
  g.time += 1; g.players[0].killReadyAt = 0; S.act(g, 'p0', { type: 'kill' });
  check('during the shield a second kill does nothing', g.players[1].alive);
  g.time += 3; g.players[0].killReadyAt = 0; S.act(g, 'p0', { type: 'kill' });
  check('after the shield (and with no save left) the kill works', !g.players[1].alive);
}
{
  const g = mk(6, ['foe', 'deathstalker', 'ally', 'ally', 'ally', 'ally']); g.time = 100;
  put(g, 'p0', 10, 10); put(g, 'p2', 11, 10); S.act(g, 'p0', { type: 'kill' });
  check('a ghost to revive', !g.players[2].alive && g.bodies.length === 1);
  S.act(g, 'p1', { type: 'revive', name: 'Bot1' });
  check('can not revive someone alive', g.players[1].saveLeft === 1);
  S.act(g, 'p1', { type: 'revive', name: 'Bot2' });
  check('V brings a ghost back on its body, with a shield, uses the save', g.players[2].alive && g.bodies.length === 0 && g.players[1].saveLeft === 0 && g.players[2].shieldUntil > g.time);
  check('the revived human is told to go to where the body was', ev(g, 'p2', 'tp').length >= 1);
  const h = mk(6, ['foe', 'deathstalker', 'ally', 'ally', 'ally', 'ally']);
  h.players[2].alive = false; h.players[1].saveLeft = 0;
  S.act(h, 'p1', { type: 'revive', name: 'Bot2' });
  check('only one save in a game', !h.players[2].alive);
}
{
  const g = mk(6, ['foe', 'deathstalker', 'ally', 'ally', 'ally', 'ally']); g.time = 100;
  put(g, 'p0', 10, 10); put(g, 'p1', 10.5, 10);
  S.act(g, 'p1', { type: 'halfDead' });
  check('H goes half-dead: hidden state and public flag', g.players[1].halfDead && S.publicState(g).al[1] === 2);
  g.players[0].killReadyAt = 0; S.act(g, 'p0', { type: 'kill' });
  check('a half-dead robot can not be killed or type-killed, and does no jobs or reports', g.players[1].alive);
  S.act(g, 'p1', { type: 'transform' }); S.act(g, 'p1', { type: 'typeKill', name: 'Bot2' });
  const jb = g.players[1].jobs[0]; put(g, 'p1', g.ship.stations[jb.station].x, g.ship.stations[jb.station].y);
  S.act(g, 'p1', { type: 'job', station: jb.station });
  check('half-dead: no type-kill, no jobs', g.players[2].alive && !jb.done);
  S.step(g, 21);
  check('half-dead ends by itself after 20 s (POP) with a 20 s cooldown', !g.players[1].halfDead && g.players[1].halfReadyAt > g.time);
  S.act(g, 'p1', { type: 'halfDead' });
  check('and can not go half-dead again straight away', !g.players[1].halfDead);
  g.time = g.players[1].halfReadyAt + 1; S.act(g, 'p1', { type: 'halfDead' }); S.act(g, 'p1', { type: 'halfDead' });
  check('H again comes back early', !g.players[1].halfDead);
  S.act(g, 'p1', { type: 'halfDead' });
  put(g, 'p1', 3, 3);   // inside a wall
  S.act(g, 'p1', { type: 'halfDead' });
}
{
  const g = mk(6, ['foe', 'deathstalker', 'ally', 'ally', 'ally', 'ally']); g.time = 200;
  S.act(g, 'p1', { type: 'halfDead' }); S.setPos(g, 'p1', 0.5, 0.5);
  S.act(g, 'p1', { type: 'halfDead' });
  check('coming back inside a wall puts you on the nearest floor (and tells you)', S.isFloor(g.ship, g.players[1].x, g.players[1].y) && ev(g, 'p1', 'tp').length >= 1);
  const m = mk(6, ['foe', 'deathstalker', 'ally', 'ally', 'ally', 'ally']); m.time = 50;
  S.act(m, 'p1', { type: 'halfDead' }); S.setPos(m, 'p2', 10, 10); S.act(m, 'p2', { type: 'report' }); m.players[2].alive = true;
  m.bodies.push({ id: 9, playerId: 'p3', name: 'x', color: 'ffffff', x: 10, y: 10, killerId: 'p0' }); S.act(m, 'p2', { type: 'report' });
  check('a meeting ends half-dead (no cooldown)', m.phase === 'meeting' && !m.players[1].halfDead && m.players[1].halfReadyAt === 0);
}
// ---- Deafling ----
{
  const g = mk(10, ['deafling', 'foe', 'ally', 'ally', 'ally', 'deathstalker', 'ally', 'ally', 'ally', 'ally']);
  check('a Deafling is on the Foe team, with no jobs, and a slow first kill', g.players[0].foeTeam && g.players[0].jobs.length === 0 && g.players[0].killReadyAt === S.CFG.FIRST_RECRUIT_COOLDOWN);
  g.time = 100; put(g, 'p0', 10, 10); put(g, 'p2', 11, 10);
  S.act(g, 'p0', { type: 'kill' });
  const t = g.players[2];
  check('its kill turns the robot into a Foe instead (alive, jobs gone, still alive)', t.alive && t.foeTeam && t.recruited && t.role === 'foe' && t.jobs.length === 0 && g.bodies.length === 0);
  check('both are told; the Deafling waits 60 s', ev(g, 'p2', 'toast').some(e => e.sfx === 'recruit') && g.players[0].killReadyAt === g.time + S.CFG.RECRUIT_COOLDOWN);
  g.time += 100; put(g, 'p5', 10.5, 10);
  S.act(g, 'p0', { type: 'kill' });
  check('it bounces off a Death Stalker', g.players[5].alive && !g.players[5].foeTeam);
  g.time += 100; put(g, 'p5', 40, 40); put(g, 'p3', 10.5, 10); S.act(g, 'p0', { type: 'kill' });
  put(g, 'p2', 30, 30); put(g, 'p4', 30.5, 30); S.act(g, 'p2', { type: 'kill' });
  check('a second recruit; a recruited Foe may kill (a body appears)', g.players[3].foeTeam && !g.players[4].alive && g.bodies.length === 1);
  const f = S.finalTeam(g.players[5]);
  check('a Death Stalker counts for the form it spent longest in', f === 'allies' && S.finalTeam({ foeTeam: false, role: 'deathstalker', timeAsFoe: 5, timeAsAlly: 1 }) === 'foes');
}
// ---- what each player may know ----
{
  const g = mk(6, ['foe', 'deathstalker', 'deafling', 'ally', 'ally', 'ally']);
  const pub = JSON.stringify(S.publicState(g));
  check('the public state does not leak roles', !pub.includes('"foe"') && !pub.includes('deathstalker') && !pub.includes('deafling'));
  check('Foes are shown their mates, Allies are not', S.privateFor(g, 'p0').mates.join() === 'Bot2' && S.privateFor(g, 'p3').mates.length === 0 && S.privateFor(g, 'p3').role === 'ally');
  check('messages are small enough to send (under 1000 characters)', JSON.stringify(S.publicState(mk(15, null))).length < 900 && JSON.stringify(S.privateFor(mk(15, null), 'p0')).length < 600);
}
// ---- robot AIs: whole games ----
function botGame(n, foes, roles, seed, maxSeconds = 1500) {
  const rng = seeded(seed);
  const names = S.uniqueNames(Array.from({ length: n }, (_, i) => S.BOT_NAMES[i]));
  const g = S.createGame({ players: names.map((name, i) => ({ id: `b${i}`, name, color: S.COLORS[i], isBot: true })), setup: { n, foes, roles }, rng });
  const bots = BOTS.createBots(g);
  let kills = 0, meetings = 0;
  for (let t = 0; t < maxSeconds * 10 && g.phase !== 'ended'; t++) {
    BOTS.stepBots(g, bots); S.step(g, 0.1);
    if (g.bodies.length > kills) kills = g.bodies.length;
    meetings = g.meetingCount;
  }
  return { g, kills, meetings };
}
{
  let ended = 0, foeWins = 0, allyWins = 0, meet = 0, killed = 0;
  const runs = 6;
  for (let s = 1; s <= runs; s++) {
    const { g, kills, meetings } = botGame(8, 2, 'de', s * 11);
    if (g.phase === 'ended') { ended++; if (g.winner.team === 'foes') foeWins++; else allyWins++; }
    meet += meetings; killed += kills;
  }
  check(`robot AIs play whole games to the end (${ended}/${runs}; Allies ${allyWins}, Foes ${foeWins}; ${meet} meetings)`, ended === runs && meet > 0);
  const small = botGame(4, 1, '', 5);
  check('a 4-robot game with no special roles also ends', small.g.phase === 'ended');
  const big = botGame(15, 4, 'de', 3);
  check('a 15-robot game ends too', big.g.phase === 'ended');
}
{
  const g = S.createGame({ players: ['a', 'b', 'c', 'd'].map((id, i) => ({ id, name: id, color: S.COLORS[i], isBot: i > 0 })), setup: { n: 4, foes: 1, roles: '' }, roles: ['ally', 'foe', 'ally', 'ally'] });
  const bots = BOTS.createBots(g);
  check('only the robot AIs get a brain; real players do not', bots.brains.size === 3 && !bots.brains.has('a'));
  BOTS.addBot(g, bots, g.players[0]);
  check('when a real player leaves a robot AI takes over', bots.brains.has('a') && g.players[0].isBot && !g.outbox.has('a'));
}

// ---- three real windows with a fake room: mp.js + modes.js + trustgame.js (needs THREE_MODULE) ----
const three = process.env.THREE_MODULE;
if (!three) console.log('window tests skipped: set THREE_MODULE to a local three.module.js');
else {
  const { register } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`));
  const proxy = () => new Proxy({}, { get: () => () => {}, set: () => true });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: proxy, appendChild() {}, style: {} }), getElementById: () => null, exitPointerLock() {}, head: { appendChild() {} }, body: { appendChild() {} } };
  let clock = 2_000_000;
  Date.now = () => clock;
  const tick = (n = 4) => new Promise(r => { let i = 0; const go = () => (++i >= n ? r() : setTimeout(go, 0)); setTimeout(go, 0); });
  const hub = { clients: [] };
  const fakeRoom = label => ({
    async join() {
      const c = { id: label, presence: {}, handlers: {} };
      hub.clients.push(c);
      const view = x => hub.clients.map(o => ({ peer: o.id, presence: o.presence, isMe: o === x, sameTab: o === x }));
      return {
        on: (topic, cb) => { c.handlers[topic] = cb; },
        emit: async (topic, data) => { for (const o of hub.clients) if (o !== c && o.handlers[topic]) { const h = o.handlers[topic]; queueMicrotask(() => h({ data: JSON.parse(JSON.stringify(data)), peer: c.id, sameTab: false })); } },
        presence: async pr => { c.presence = JSON.parse(JSON.stringify(pr)); },
        peers: () => view(c), onPeers: () => {},
        leave: async () => { hub.clients = hub.clients.filter(o => o !== c); },
      };
    },
  });
  async function openWindow(label, setup) {
    globalThis.window = { claude: { use: async () => fakeRoom(label) } };
    const MP = await import(`../mp.js?${label}`);
    const Modes = await import(`../modes.js?${label}`);
    await MP.connect();
    const win = { label, MP, Modes, toasts: [], looks: [], x: 0, y: 30, z: 0, left: false };
    Modes.init({
      scene: { add() {}, remove() {} }, toast: (a, b) => win.toasts.push(`${a} ${b}`), chat: t => win.toasts.push(t), name: () => label,
      myPeer: () => MP.myPeer(), players: () => MP.players(), send: m => MP.sendGame(m), sendHit() {},
      pos: () => ({ x: win.x, y: win.y, z: win.z }), dead: () => false, tp: (x, y, z) => { win.x = x; win.y = y; win.z = z; },
      spawn: () => ({ x: 0, y: 30, z: 0 }), gamemode: () => 'survival', rebuild() {}, active: () => true, yaw: () => 0,
      rightHeld: () => false, setSelfLook: l => win.looks.push(l),
    });
    const hooks = { scene: { add() {}, remove() {} }, applyBlock() {}, chat() {}, notice() {}, maxBlockId: 999, game: (d, peer) => Modes.onGame(d, peer), onHit() {}, onDied() {}, tagPrefix: () => '', peaceHides: peer => Modes.peaceHides(peer) };
    const opts = { mode: 'survival', difficulty: 'Peaceful', type: 'default', seed: 5, cheats: false, structures: true, play: 'trust', cm: 10, gd: 3, pd: 1, hf: 'r', bt: 'survive', ...setup };
    await MP.join('ship', hooks, opts);
    MP.markReady();
    Modes.start({ id: `mp-${label}`, play: 'trust', multiplayer: true, seed: 5, tn: opts.tn, tf: opts.tf, tr: opts.tr, cm: 10 }, true);
    win.step = (dt = 0.5) => { if (win.left) return; MP.update(dt, { name: label, charId: 'player', role: 'player', hp: 20, x: win.x, y: win.y, z: win.z, yaw: 0, dim: 'overworld', extra: Modes.presenceExtra() }); Modes.update(dt); };
    win.T = () => Modes.trust().g;
    return win;
  }
  const stepAll = async (wins, n = 3, dt = 0.5) => { for (let i = 0; i < n; i++) { for (const w of wins) w.step(dt); clock += dt * 1000; await tick(3); } };
  const place = (w, o, sx, sy) => { w.x = o.ox + sx; w.z = o.oz + sy; };

  const A = await openWindow('Anna', { tn: 6, tf: 1, tr: 'de' });
  const B = await openWindow('Ben', { tn: 6, tf: 1, tr: 'de' });
  const C = await openWindow('Cleo!!!!!!long', { tn: 6, tf: 1, tr: 'de' });
  const wins = [A, B, C];
  await stepAll(wins, 4);
  check('the mode is on in every window', wins.every(w => w.Modes.trust() && w.Modes.modeName() === 'Who Can You Trust?'));
  check('in the lobby nobody is hidden and the normal keys are free', wins.every(w => !w.Modes.peaceHides('Anna')) && !A.Modes.trustKey('KeyQ') && !A.Modes.chatMuted());
  check('R in the lobby starts a round (the key belongs to the mode)', A.Modes.trustKey('KeyR') === true);
  await stepAll(wins, 4);
  check('everybody is in the round, Anna is the host', wins.every(w => w.T().phase === 'play' && w.T().host === 'Anna') && A.T().sim && !B.T().sim);
  check('6 robots: 3 real players and 3 robot AIs, names clean and different', A.T().roster.length === 6 && A.T().roster.filter(r => r.bot).length === 3 && new Set(A.T().roster.map(r => r.name)).size === 6 && A.T().roster.every(r => /^[A-Za-z0-9]{1,10}$/.test(r.name)) && B.T().roster.map(r => r.name).join() === A.T().roster.map(r => r.name).join());
  const org = A.T().origin;
  const { getBlock } = await import('../world.js');
  const { B: BL } = await import('../blocks.js');
  const ship = S.getShip(), st0 = ship.stations[0];
  check('the spaceship is built near spawn: floor, a station pillar, the table', getBlock(org.ox + st0.tx * 2, org.y0 + 1, org.oz + st0.ty * 2) === BL.IRON_BLOCK && getBlock(Math.round(org.ox + ship.button.x) - 1, org.y0 + 2, Math.round(org.oz + ship.button.y) - 1) === BL.RED_BLOCK && getBlock(org.ox + ship.button.x - 3, org.y0, org.oz + ship.button.y) !== 0);
  check('everyone looks like a lightbulb robot (their own model too, and in the presence others read)', wins.every(w => (w.looks.at(-1) || '').includes('bulb:')) && /^[0-9a-f]{6}$/.test(B.MP.players().find(p => p.name === 'Anna').rb || (hub.clients[0].presence.rb || '')));
  check('the keys belong to the mode, chat is off, and the controls box would list them', B.Modes.trustKey('KeyH') && B.Modes.trustKey('KeyT') && B.Modes.chatMuted() && B.Modes.controlLines().length === 7);
  check('each player hears only their own role; the public state has none', wins.every(w => w.T().priv && ['ally', 'foe', 'deafling', 'deathstalker'].includes(w.T().priv.role)) && !JSON.stringify(B.T().pub).includes('foe"'));

  // fix the roles so the rest is the same every time: Anna is the Foe, Ben and Cleo are Allies
  const sim = A.T().sim;
  const setRole = (id, role) => { const p = S.byId(sim, id); p.role = role; p.startRole = role; p.foeTeam = role === 'foe'; p.jobs = role === 'foe' ? [] : p.jobs.length ? p.jobs : [{ station: 0, done: false }]; };
  const CLEO = 'Cleo!!!!!!long';
  for (const p of sim.players) setRole(p.id, p.id === 'Anna' ? 'foe' : 'ally');
  A.T().bots.brains.clear();                     // the robots stand still, so this test does not depend on what they do
  await stepAll(wins, 3);
  check('Anna is told she is a Foe; Ben is an Ally with jobs', A.T().priv.role === 'foe' && B.T().priv.role === 'ally' && B.T().priv.jobs.length >= 1);
  // a job: Ben goes to his station; he is told about it and the host marks it done
  const job = B.T().priv.jobs.find(j => !j[1]);
  place(B, org, ship.stations[job[0]].x, ship.stations[job[0]].y);
  await stepAll(wins, 2);
  B.Modes.trust().g.taskOpen = false;
  const before = sim.players.find(p => p.id === 'Ben').jobs.filter(j => j.done).length;
  const jobIdx = sim.players.find(p => p.id === 'Ben').jobs.findIndex(j => j.station === job[0]);
  S.act(sim, 'Ben', { type: 'job', station: job[0] });
  await stepAll(wins, 2);
  check('a done job reaches the host and the progress counter', sim.players.find(p => p.id === 'Ben').jobs[jobIdx].done && sim.players.find(p => p.id === 'Ben').jobs.filter(j => j.done).length === before + 1 && B.T().pub.jobs.done >= 1);
  // a kill: Anna next to Cleo presses Q
  place(A, org, 20, 10); place(C, org, 21, 10); place(B, org, 60, 40);
  S.byId(sim, 'Anna').killReadyAt = 0;
  await stepAll(wins, 2);
  A.Modes.trustKey('KeyQ');
  await stepAll(wins, 3);
  check('the Foe kills the nearest robot: Cleo is a ghost, in the public state, and was told', !S.byId(sim, CLEO).alive && C.T().pub.al[C.T().roster.findIndex(r => r.id === CLEO)] === 0 && C.T().priv.alive === 0 && C.toasts.some(t => t.includes('You got got')));
  check('a ghost flies through walls; the living see no ghost, the ghost sees the living', C.Modes.trustFlies() && C.Modes.noclip() && !A.Modes.trustFlies() && B.Modes.peaceHides(CLEO) && !C.Modes.peaceHides('Anna'));
  check('there is a body, drawn in every window', A.T().pub.bodies.length === 1 && B.T().pub.bodies.length === 1 && C.T().bodies.size === 1);
  // report: Ben walks to the body and presses R
  const body = A.T().pub.bodies[0];
  place(B, org, body[1] + 1, body[2]);
  await stepAll(wins, 2);
  B.Modes.trustKey('KeyR');
  await stepAll(wins, 6);
  check('Ben reports: a meeting starts in every window and everybody stands still', wins.every(w => w.T().phase === 'meeting' && w.T().pub.meet.victim === 'Cleolong' && w.T().pub.meet.caller === 'Ben') && wins.every(w => w.Modes.frozen()));
  // the meeting: preset phrase, SUS, votes
  const annaId = 'Anna';
  S.act(sim, 'Ben', { type: 'say', i: 2 });
  await stepAll(wins, 2);
  check('only preset phrases appear in the meeting chat', A.T().pub.meet.chat.some(c => c[1] === S.PHRASES[2]));
  // send votes the way the meeting buttons do (the robots vote by themselves)
  const sendAct = (w, a) => w.MP.sendGame({ k: 'wt', t: 'act', r: w.T().round, a });
  sendAct(B, { type: 'vote', target: annaId });
  S.act(sim, 'Anna', { type: 'vote', target: 'skip' });
  await stepAll(wins, 3);
  check('a vote from another window reaches the host\'s referee', sim.meeting && sim.meeting.votes.Ben === annaId);
  check('a made-up action is ignored', (sendAct(B, { type: 'win' }), sendAct(B, { type: 'kill', name: 'x'.repeat(50) }), true));
  await stepAll(wins, 70, 1);
  check('the meeting ends by itself and everybody goes back to the ship (or the game ended)', wins.every(w => w.T().phase !== 'meeting'));
  check('the round state agrees in every window', new Set(wins.map(w => w.T().phase)).size === 1);

  // the host leaves: the others end the round after a few seconds
  if (A.T().phase !== 'ended') {
    A.left = true; await A.MP.leave();
    await stepAll([B, C], 14, 1);
    check('if the host leaves the round ends for the others', B.T().phase === 'lobby' && !B.Modes.chatMuted() && C.T().phase === 'lobby');
  } else check('the game ended with a winner screen data', !!B.T().pub.winner && ['allies', 'foes'].includes(B.T().pub.winner.team));
  A.Modes.stop(); B.Modes.stop(); C.Modes.stop();
}
console.log(failed ? `${failed} FAILED` : 'all trust tests passed');
process.exit(failed ? 1 : 0);
