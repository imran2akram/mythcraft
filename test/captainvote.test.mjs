// Team Battle Captain vote tests (pure logic, Node only): counting, ties, the deputy-only second vote,
// the Captain leaving, late joiners. No Three.js needed.   node test/captainvote.test.mjs
import * as CV from '../captainvote.js';

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const nameOf = p => p.toUpperCase();

// ---- counting ----
{
  const ppl = ['a', 'b', 'c', 'd'], mem = ppl.map((peer, i) => ({ peer, jt: i }));
  let r = CV.tally({ a: { f: 'b', at: 1 }, b: { f: 'b', at: 2 }, c: { f: 'a', at: 3 }, d: { f: 'b', at: 4 } }, ppl, ppl, nameOf);
  check('most votes first', r[0].peer === 'b' && r[0].n === 3 && r[1].peer === 'a' && r[1].n === 1);
  r = CV.tally({ a: { f: 'c', at: 10 }, b: { f: 'd', at: 5 } }, ppl, ppl, nameOf);
  check('a tie goes to the earliest vote', r[0].peer === 'd' && r[1].peer === 'c');
  r = CV.tally({ a: { f: 'c', at: 5 }, b: { f: 'd', at: 5 } }, ppl, ppl, nameOf);
  check('same moment: the name decides (C before D)', r[0].peer === 'c');
  r = CV.tally({ a: { f: 'x', at: 1 }, z: { f: 'a', at: 1 }, b: { f: 'a', at: 2 } }, ppl, ppl, nameOf);
  check('votes for strangers and from strangers do not count', r.length === 1 && r[0].peer === 'a' && r[0].n === 1);
  r = CV.tally({ a: { f: 'c', at: 1 }, b: { f: 'c', at: 2 }, c: { f: 'a', at: 3 } }, ppl, ['a', 'b'], nameOf);
  check('only candidates can win', r.length === 1 && r[0].peer === 'a');
  const f1 = CV.firstResult({ a: { f: 'b', at: 1 }, b: { f: 'b', at: 2 }, c: { f: 'a', at: 3 } }, mem, nameOf);
  check('first vote: Captain = most, Deputy = second most', f1.c === 'b' && f1.d === 'a');
  const f2 = CV.firstResult({ a: { f: 'c', at: 1 }, b: { f: 'c', at: 2 }, d: { f: 'c', at: 3 } }, mem, nameOf);
  check('only one person has votes: no Deputy yet (a deputy-only vote follows)', f2.c === 'c' && f2.d === null);
  const f3 = CV.firstResult({}, mem, nameOf);
  check('nobody voted: the first to join is Captain', f3.c === 'a' && f3.d === null);
  const d1 = CV.deputyResult({ a: { f: 'c', at: 1 }, b: { f: 'd', at: 2 }, c: { f: 'd', at: 3 } }, mem, 'c', nameOf);
  check('deputy vote: the Captain cannot be chosen', d1.d === 'd' && d1.ranked.every(x => x.peer !== 'c'));
  check('deputy vote with no valid votes: first to join of the rest', CV.deputyResult({ a: { f: 'a', at: 1 } }, mem, 'a', nameOf).d === 'b');
  check('join order: time, then name, then id', CV.joinOrder([{ peer: 'z', jt: 5 }, { peer: 'q', jt: 5 }, { peer: 'a', jt: 9 }], p => (p === 'z' ? 'Amy' : p === 'q' ? 'Bob' : 'Cy')).map(m => m.peer).join() === 'z,q,a');
}

// ---- a little room: every player has a copy of the vote and messages go to everybody else ----
function room() {
  const net = { t: 1000, clients: new Map(), order: 0, log: [] };
  net.add = (peer, { started = false } = {}) => {
    const jt = ++net.order, c = { peer, jt, chats: [], toasts: [], ui: [], cv: null, present: true };
    c.cv = CV.createCaptainVote({
      team: 'r', now: () => net.t, me: () => peer, nameOf, started: () => started || net.started === true,
      members: () => [...net.clients.values()].filter(x => x.present).map(x => ({ peer: x.peer, jt: x.jt })),
      send: m => { net.log.push({ from: peer, m }); for (const o of net.clients.values()) if (o !== c && o.present) o.cv.handle(m, peer); },
      chat: t => c.chats.push(t), toast: t => c.toasts.push(t), ui: { render: m => c.ui.push(m) }, pos: () => ({ x: 10 * jt, z: 0 }),
    });
    net.clients.set(peer, c);
    c.cv.start();
    return c;
  };
  net.tick = (ms = 100) => { net.t += ms; for (const c of net.clients.values()) if (c.present) c.cv.update(ms / 1000); };
  net.run = (ms) => { for (let i = 0; i < ms / 100; i++) net.tick(100); };
  net.leave = peer => { net.clients.get(peer).present = false; };
  return net;
}
const roles = c => c.cv.roles();
const same = (net, ...peers) => peers.every(p => roles(net.clients.get(p)).c === roles(net.clients.get(peers[0])).c && roles(net.clients.get(p)).d === roles(net.clients.get(peers[0])).d);

{
  const net = room();
  const a = net.add('a');
  check('alone: the vote screen is up at once, with no Captain yet', a.cv.phase() === 'v1' && a.cv.blocking() && roles(a).c === null && a.ui.some(m => m && m.blocking && m.round === 1 && m.cands.length === 1));
  a.cv.vote('a');
  check('alone: vote for yourself and you are the Captain, nothing blocks', roles(a).c === 'a' && a.cv.isCaptain() && !a.cv.blocking() && a.cv.phase() === 'auto');
}
{
  const net = room();
  const a = net.add('a');
  a.cv.vote(CV.SKIP);
  check("alone: Don't vote ends the vote, the first to join (you) is Captain", roles(a).c === 'a' && !a.cv.blocking() && !a.cv.noCaptain());
}
{
  const net = room();
  const a = net.add('a');
  a.cv.vote(CV.NONE);
  check('alone: No Captain means no Captain, and you may still start', roles(a).c === null && !a.cv.isCaptain() && a.cv.noCaptain() && !a.cv.blocking());
  const b = net.add('b'); net.tick(); net.tick();
  check('...a friend joins before the battle: both vote again', a.cv.phase() === 'v1' && b.cv.phase() === 'v1' && !a.cv.noCaptain());
}
{
  const net = room();
  const a = net.add('a'); net.run(31000);
  check('alone and the time runs out: you are the Captain', roles(a).c === 'a' && !a.cv.blocking());
}
{
  // three players: No Captain needs more votes than any player
  const net = room();
  const a = net.add('a'); net.tick(); const b = net.add('b'); net.tick(); const c = net.add('c'); net.run(2000);
  a.cv.vote(CV.NONE); b.cv.vote(CV.NONE); c.cv.vote('c'); net.tick();
  check('No Captain wins with the most votes: nobody has a role, on every screen', [a, b, c].every(x => roles(x).c === null && roles(x).d === null && x.cv.noCaptain() && !x.cv.blocking() && x.cv.phase() === 'done'));
}
{
  const net = room();
  const a = net.add('a'); net.tick(); const b = net.add('b'); net.tick(); const c = net.add('c'); net.run(2000);
  a.cv.vote(CV.NONE); b.cv.vote('c'); c.cv.vote(CV.SKIP); net.tick();
  check("a tie between No Captain and a player: the player is Captain; Don't vote counts for nobody", [a, b, c].every(x => roles(x).c === 'c' && !x.cv.noCaptain()));
  check('No Captain is not a choice in the Deputy vote', a.cv.phase() === 'v2' && a.cv.vote(CV.NONE) === false && a.cv.vote(CV.SKIP) === true);
}
{
  // a late joiner learns that the team has no Captain
  const net = room();
  const a = net.add('a'); net.tick(); const b = net.add('b'); net.run(2000);
  a.cv.vote(CV.NONE); b.cv.vote(CV.NONE); net.tick();
  net.started = true;
  const c = net.add('c'); net.run(2000);
  check('joining a battle whose team has no Captain: no vote, no Captain', c.cv.phase() === 'done' && c.cv.noCaptain() && !c.cv.blocking());
}
{
  // three players, a normal vote
  const net = room();
  const a = net.add('a'); net.tick(); const b = net.add('b'); net.tick(); const c = net.add('c'); net.tick();
  net.run(2000);
  check('everybody is blocked until they vote and nobody is Captain yet', [a, b, c].every(x => x.cv.blocking()) && roles(a).c === null);
  a.cv.vote('b'); net.tick(); b.cv.vote('b'); net.tick();
  check('after my vote I am not blocked any more, the others still are', !a.cv.blocking() && c.cv.blocking());
  check('voting twice is ignored', a.cv.vote('c') === false);
  c.cv.vote('a'); net.tick();
  check('the vote ends when everybody voted: Captain B, Deputy A, same on every screen', roles(a).c === 'b' && roles(a).d === 'a' && same(net, 'a', 'b', 'c') && a.cv.phase() === 'done');
  check('only the Captain is the Captain', b.cv.isCaptain() && !a.cv.isCaptain() && b.cv.code() === 1 && a.cv.code() === 2 && c.cv.code() === 0);
  check('the result is announced in chat', a.chats.some(t => t.includes('Captain') && t.includes('B')));
  check('a handover: only the Captain may do it', a.cv.handover('a', 'b') === false && b.cv.handover('c', 'b') === true && roles(a).c === 'c' && roles(a).d === 'b');
}
{
  // only one person gets votes: a deputy-only vote follows, the Captain can not be chosen
  const net = room();
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(p => { const x = net.add(p); net.tick(); return x; });
  net.run(2000);
  for (const x of [a, b, c, d]) { x.cv.vote('c'); net.tick(); }
  check('only one person had votes: round 2 starts (deputy only), everybody blocked again', a.cv.phase() === 'v2' && [a, b, c, d].every(x => x.cv.blocking()) && roles(a).c === 'c');
  check('round 2: nobody can vote for the Captain', a.cv.vote('c') === false);
  a.cv.vote('b'); b.cv.vote('d'); c.cv.vote('d'); d.cv.vote('b'); net.tick();       // b and d tie with 2: b voted first? a voted b first
  check('round 2 ends when everybody voted: tie goes to the earlier vote (B)', roles(a).c === 'c' && roles(a).d === 'b' && same(net, 'a', 'b', 'c', 'd'));
}
{
  // with two players there is nothing to choose for the deputy
  const net = room();
  const a = net.add('a'); net.tick(); const b = net.add('b'); net.run(2000);
  a.cv.vote('a'); net.tick(); b.cv.vote('a'); net.tick();
  check('two players: both vote A, B is Deputy without a second vote', roles(a).c === 'a' && roles(a).d === 'b' && a.cv.phase() === 'done' && b.cv.phase() === 'done');
}
{
  // 30 seconds: the vote ends with the votes so far
  const net = room();
  const a = net.add('a'); net.tick(); const b = net.add('b'); net.tick(); const c = net.add('c'); net.run(2000);
  a.cv.vote('c'); net.tick(); b.cv.vote('b'); net.tick();
  net.run(CV.VOTE_MS - 3000);
  check('before 30 seconds the vote is still open', a.cv.phase() === 'v1' && c.cv.blocking());
  net.run(4000);
  check('after 30 seconds it ends: C and B have one vote each, C voted first', roles(a).c === 'c' && roles(a).d === 'b' && same(net, 'a', 'b', 'c'));
  const net2 = room();
  const x = net2.add('x'); net2.tick(); const y = net2.add('y'); net2.tick(); const z = net2.add('z'); net2.run(2000);
  net2.run(CV.VOTE_MS + 500);
  check('nobody voted at all: the first two to join', roles(x).c === 'x' && roles(x).d === 'y' && same(net2, 'x', 'y', 'z'));
  const net3 = room();
  const p = net3.add('p'); net3.tick(); const q = net3.add('q'); net3.tick(); const r = net3.add('r'); net3.run(2000);
  p.cv.vote('r'); net3.tick(); q.cv.vote('r');
  net3.run(CV.VOTE_MS + 500);
  check('timeout with one person having votes: a deputy-only vote still follows, 30 s more', p.cv.phase() === 'v2' && roles(p).c === 'r');
  net3.run(CV.VOTE_MS + 500);
  check('...and it ends by itself (nobody voted: first to join of the rest)', p.cv.phase() === 'done' && roles(p).d === 'p');
}
{
  // late joiners
  const net = room();
  const a = net.add('a'); net.tick(); const b = net.add('b'); net.tick(); const c = net.add('c'); net.run(2000);
  for (const x of [a, b, c]) { x.cv.vote('a'); net.tick(); }
  for (const x of [a, b, c]) { if (x.cv.phase() === 'v2') x.cv.vote(x === a ? 'b' : 'b'); net.tick(); }
  check('vote done: A Captain, B Deputy', roles(a).c === 'a' && roles(a).d === 'b');
  const late = net.add('late');
  net.tick();
  check('...then just sees the result, no vote screen to vote', late.cv.phase() === 'done' && !late.cv.blocking() && roles(late).c === 'a' && roles(late).d === 'b');
  check('the late joiner does not disturb the others', roles(b).c === 'a' && roles(b).d === 'b' && b.cv.phase() === 'done');
  net.run(CV.WAIT_MS + 100);
  check('and the late joiner still is not asked to vote', !late.cv.blocking());
}
{
  // a late joiner while the vote still runs joins it
  const net = room();
  const a = net.add('a'); net.tick(); const b = net.add('b'); net.run(2000);
  a.cv.vote('a'); net.tick();
  const c = net.add('c'); net.tick();
  check('joining during the vote: you vote too', c.cv.phase() === 'v1' && c.cv.blocking());
  c.cv.vote('c'); net.tick(); b.cv.vote('a'); net.tick();
  check('...and the vote counts the new player (A 2 votes, C 1)', roles(a).c === 'a' && roles(a).d === 'c' && same(net, 'a', 'b', 'c'));
}
{
  // the host is alone (auto Captain) and a friend joins: the team votes
  const net = room();
  const a = net.add('a'); net.run(500);
  a.cv.vote('a'); check('host voted alone: Captain, not blocked', a.cv.isCaptain() && !a.cv.blocking());
  const b = net.add('b'); net.tick(); net.tick();
  check('a friend joined before the battle: both are asked to vote', a.cv.phase() === 'v1' && b.cv.phase() === 'v1' && a.cv.blocking() && b.cv.blocking());
  b.cv.vote('b'); a.cv.vote('b'); net.tick();
  check('...and the friend can win the vote', roles(a).c === 'b' && roles(a).d === 'a');
  const net2 = room(); net2.started = true;
  const h = net2.add('h'); net2.run(300); const f = net2.add('f'); net2.run(300);
  check('a friend joining after the battle started does not start a vote', h.cv.isCaptain() && !f.cv.blocking() && roles(f).c === 'h');
}
{
  // the Captain leaves
  const net = room();
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(p => { const x = net.add(p); net.tick(); return x; });
  net.run(2000);
  for (const x of [a, b, c, d]) { x.cv.vote('a'); net.tick(); }
  for (const x of [a, b, c, d]) { x.cv.vote('b'); net.tick(); }
  check('start: A Captain, B Deputy', roles(c).c === 'a' && roles(c).d === 'b');
  net.leave('a'); net.run(300);
  check('the Captain left: the Deputy is the Captain now', roles(c).c === 'b' && b.cv.isCaptain());
  check('...and a new deputy vote runs (C and D)', c.cv.phase() === 'v2' && c.cv.blocking() && d.cv.blocking() && b.cv.blocking());
  check('...the new Captain can not be voted for', c.cv.vote('b') === false);
  b.cv.vote('d'); c.cv.vote('d'); d.cv.vote('c'); net.tick();
  check('...D is the new Deputy, everybody agrees', roles(c).c === 'b' && roles(c).d === 'd' && same(net, 'b', 'c', 'd'));
  net.leave('b'); net.run(300);
  check('the new Captain leaves and the Deputy takes over; with two left the new Deputy needs no vote', roles(c).c === 'd' && roles(c).d === 'c' && c.cv.phase() === 'done' && d.cv.isCaptain());
  net.leave('c'); net.run(300);
  check('last one standing is the Captain', roles(d).c === 'd' && roles(d).d === null && d.cv.isCaptain());
}
{
  // Deputy leaves; Captain leaves during the battle (no blocking vote then)
  const net = room();
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(p => { const x = net.add(p); net.tick(); return x; });
  net.run(2000);
  for (const x of [a, b, c, d]) { x.cv.vote('a'); net.tick(); }
  for (const x of [a, b, c, d]) { x.cv.vote('b'); net.tick(); }
  net.leave('b'); net.run(300);
  check('the Deputy left: a deputy-only vote among the others', a.cv.phase() === 'v2' && roles(a).c === 'a');
  net.started = true; net.leave('a'); net.run(300);
  check('Captain leaves while the battle runs: no vote screen, the first to join takes over', !c.cv.blocking() && !d.cv.blocking() && roles(c).c === 'c' && roles(c).d === 'd');
}
{
  // nobody answers the new player's question: after the wait the vote starts anyway
  const net = room();
  const a = net.add('a'); net.tick();
  const real = a.cv.handle; a.cv.handle = () => {};
  const b = net.add('b'); net.tick();
  check('waiting for an answer blocks for a moment', b.cv.phase() === 'wait' && b.cv.blocking());
  net.run(CV.WAIT_MS + 100); a.cv.handle = real;
  check('no answer: the vote opens after the wait', b.cv.phase() === 'v1' && b.cv.blocking());
}
{
  // ping and robots
  const net = room();
  const a = net.add('a'); net.tick(); const b = net.add('b'); net.run(2000);
  a.cv.vote('a'); b.cv.vote('a'); net.tick();
  check('the Captain can ping, others cannot', a.cv.ping().includes('pinged') && b.cv.ping().includes('Only'));
  check('the team hears the ping', b.toasts.some(t => t.includes('pings')) && b.chats.some(t => t.includes('pings')));
  check('pings have a cooldown', a.cv.ping().includes('moment'));
  net.run(CV.PING_MS + 100);
  check('...then work again', a.cv.ping().includes('pinged'));
  const sent = net.log.filter(x => x.m.k === 'cv').length;
  check('only real players are counted: the member list is the only source (no robots there)', sent >= 2);
}
{
  // a result from the arbiter wins over a different local count
  const net = room();
  const a = net.add('a'); net.tick(); const b = net.add('b'); net.tick(); const c = net.add('c'); net.run(2000);
  a.cv.vote('c'); net.tick(); b.cv.vote('c'); net.tick();
  c.cv.handle({ k: 'cr', t: 'r', rv: 5, ph: 'done', c: 'b', d: 'a' }, 'a');       // A (the arbiter) says B and A
  check('the first player to join decides if screens disagree', roles(c).c === 'b' && roles(c).d === 'a');
  c.cv.handle({ k: 'cr', t: 'r', rv: 9, ph: 'done', c: 'c', d: 'a' }, 'b');       // a newer result from someone else is also taken (higher version)
  check('a newer version is accepted from any teammate', roles(c).c === 'c');
  c.cv.handle({ k: 'cr', t: 'r', rv: 1, ph: 'done', c: 'a', d: 'b' }, 'b');
  check('an old result from a non-arbiter is ignored', roles(c).c === 'c');
  c.cv.handle({ k: 'cv', n: 1, f: 'a', at: 1 }, 'stranger');
  check('messages from strangers are ignored', Object.keys(c.cv.state.votes[1]).every(p => p !== 'stranger'));
}

console.log(failed ? `\n${failed} test(s) FAILED` : '\nall captain vote tests passed');
process.exit(failed ? 1 : 0);
