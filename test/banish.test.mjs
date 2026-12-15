// The Team Battle Captain can banish a teammate (/banish <name>): the teammate is out for the round.
import { createTeamBattle } from '../teambattle.js';

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// Three players: a (Captain) and b (Deputy) and c on Red, e on Blue. Messages go to everybody else at once.
const ROSTER = [{ peer: 'a', name: 'Ann', tm: 'r' }, { peer: 'b', name: 'Bo', tm: 'r' }, { peer: 'c', name: 'Cy', tm: 'r' }, { peer: 'e', name: 'Eve', tm: 'b' }];
const clients = new Map(), out = new Set(), log = [];
let now = 1000;
for (const me of ROSTER) {
  const env = {
    now: () => now, me: () => me.peer, name: () => me.name,
    players: () => ROSTER.map(p => ({ ...p, isMe: p.peer === me.peer, jt: 0, ot: out.has(p.peer) })),
    send: msg => { for (const [peer, c] of clients) if (peer !== me.peer) c.handle(JSON.parse(JSON.stringify(msg)), me.peer); },
    chat: t => log.push(`${me.peer}: ${t}`), toast: () => {}, onWin: () => {}, setRole: () => {}, resetMe: () => {}, roleSetup: () => {}, clearItems: () => {},
    eliminate: why => { out.add(me.peer); log.push(`${me.peer} out: ${why}`); },
  };
  const tb = createTeamBattle(env);
  clients.set(me.peer, tb);
}
for (const me of ROSTER) clients.get(me.peer).start({ want: me.tm, bt: 'survive' });
for (const [, tb] of clients) { tb.state.cv.state.ph = 'done'; if (tb.team() === 'r') tb.state.cv.setRoles('a', 'b'); }

const A = clients.get('a'), B = clients.get('b'), C = clients.get('c');
check('Captain is a', A.roles('r').c === 'a' && B.roles('r').d === 'b');
check('only the Captain can banish', /Only the/.test(C.banish('Bo')) && !out.has('b'));
check('cannot banish yourself', /yourself/.test(A.banish('Ann')));
check('cannot banish someone from the other team', /No teammate/.test(A.banish('Eve')) && !out.has('e'));
check('needs a name', /Use \/banish/.test(A.banish('')));
check('banish works (any capitals)', /banished Cy/.test(A.banish('cy')) && out.has('c') && C.isOut());
check('the banished player is told', log.some(l => l.startsWith('c out:') && /banished/.test(l)));
check('already out', /already out/.test(A.banish('Cy')));
A.banish('Bo');
check('banishing the Deputy leaves no Deputy', out.has('b') && A.roles('r').d === null && A.roles('r').c === 'a');
// a fake banish from someone who is not the Captain is ignored
A.handle({ k: 'bx', t: 'r', f: 'a' }, 'c');
check('a banish not from my Captain is ignored', !out.has('a') && !A.isOut());
clients.get('e').handle({ k: 'bx', t: 'r', f: 'e' }, 'a');
check('the other team\'s Captain cannot banish me', !out.has('e'));

console.log(failed ? `\n${failed} test(s) FAILED` : '\nall banish tests passed');
process.exit(failed ? 1 : 0);
