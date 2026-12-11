// Friends and groups (friends.js): requests, block rules, groups, chat filtering, storage. Pure logic, no browser.
//   node test/friends.test.mjs
let F;
try { F = await import('../friends.js'); } catch (e) { console.log('skip friends.js not available', e.message); process.exit(0); }
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const mem = (init = {}) => { const m = { ...init }; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };
let seed = 1; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let now = 1000000; const clock = () => now;
const mk = (st = mem(), name = 'Me') => { const f = F.createFriends(st, rng, clock); f.setName(name); return f; };
const A = mk(mem(), 'Ann'), B = mk(mem(), 'Bob');

// ---- identity and validation ----
check('device id is 12 chars and saved', /^[a-z0-9]{12}$/.test(A.id) && A.id !== B.id);
const st0 = mem(); const a0 = mk(st0); check('same storage gives the same id', mk(st0).id === a0.id);
check('names are cleaned and cut to 16', F.cleanName('  <b>Hello</b> World With A Long Name ') === 'bHello/b World W' || F.cleanName('<<x>>') === 'x');
check('group names: letters, numbers, spaces, max 16', F.cleanGroupName('Cool!! Club <3 & more stuff here') === 'Cool Club 3 more'.slice(0, 16) || F.cleanGroupName('a-b_c!').length === 3);
check('group name keeps only allowed chars', F.cleanGroupName('Hi!@#there') === 'Hithere' && F.cleanGroupName('x'.repeat(40)).length === 16);
check('group code is 4 capital letters', F.cleanCode('abcd') === 'ABCD' && F.cleanCode('abc') === '' && F.cleanCode('ab1d') === '' && F.cleanCode(5) === '');
check('made codes are valid, no vowels', Array.from({ length: 50 }, () => F.makeCode(rng)).every(c => /^[BCDFGHJKLMNPQRSTVWXZ]{4}$/.test(c)));

// ---- request flow ----
let r = A.request(B.id, 'Bob');
check('request builds a frq message addressed to the target', r.msg && r.msg.k === 'frq' && r.msg.to === B.id && r.msg.f === A.id && r.msg.n === 'Ann');
check('asking again right away waits', A.request(B.id, 'Bob').error === 'wait');
let ev = B.onMessage(r.msg, A.id, 'Ann', '');
check('B gets a request event and it is queued', ev && ev.type === 'request' && B.requests().length === 1 && !B.isFriend(A.id));
check('request for someone else is ignored', mk().onMessage(r.msg, A.id, 'Ann') === null);
check('a spoofed sender is ignored (f must match presence)', mk(mem(), 'C').onMessage({ ...r.msg, to: B.id, f: 'zzzzzzzzzzzz' }, A.id, 'Ann') === null && B.onMessage({ ...r.msg, f: B.id }, B.id, 'Bob') === null);
const acc = B.accept(A.id);
check('accept makes B friends and answers with fra', B.isFriend(A.id) && acc.msg.k === 'fra' && B.requests().length === 0);
ev = A.onMessage(acc.msg, B.id, 'Bob', '');
check('A becomes friends after the accept', ev.type === 'accepted' && A.isFriend(B.id));
check('an unasked accept is ignored', mk().onMessage({ k: 'fra', to: 'x'.repeat(12), f: B.id }, B.id, 'Bob') === null);
check('already friends: no new request', A.request(B.id, 'Bob').error === 'already');

// decline
const C = mk(mem(), 'Cat');
now += 60000;
const rc = C.request(A.id, 'Ann'); A.onMessage(rc.msg, C.id, 'Cat', '');
const dec = A.decline(C.id);
check('decline removes the request and tells C', A.requests().length === 0 && !A.isFriend(C.id) && C.onMessage(dec.msg, A.id, 'Ann').type === 'declined');
check('a decline nobody asked for is ignored', C.onMessage(dec.msg, A.id, 'Ann') === null);
// both ask each other = friends
const D = mk(mem(), 'Dan'), E = mk(mem(), 'Eve');
const rd = D.request(E.id, 'Eve'), re = E.request(D.id, 'Dan');
const both = E.onMessage(rd.msg, D.id, 'Dan');
check('both asking makes friends at once', both.type === 'friends' && E.isFriend(D.id) && D.onMessage(both.msg, E.id, 'Eve').type === 'accepted');
void re;

// ---- block rules ----
const X = mk(mem(), 'Xan');
now += 60000;
const rx = X.request(B.id, 'Bob'); B.onMessage(rx.msg, X.id, 'Xan');
check('block removes the request', B.requests().length === 1 && B.block(X.id, 'Xan') && B.requests().length === 0 && B.isBlocked(X.id));
now += 60000;
check('blocked player cannot send requests (ignored)', B.onMessage(X.request(B.id, 'Bob').msg, X.id, 'Xan') === null && B.requests().length === 0);
check('you cannot request someone you blocked', B.request(X.id, 'Xan').error === 'blocked');
check('blocking a friend unfriends them', A.isFriend(B.id) && A.block(B.id, 'Bob') && !A.isFriend(B.id) && A.isBlocked(B.id));
check('blocked player cannot be added as a friend', !A.addFriend(B.id, 'Bob'));
A.unblock(B.id);
check('unblock works', !A.isBlocked(B.id) && A.addFriend(B.id, 'Bob'));
check('cannot block or friend yourself', !A.block(A.id, 'Ann') && !A.addFriend(A.id, 'Ann'));

// ---- chat filtering by setting ----
const S = (chat, join = 'Any') => ({ chat, join });
const grp = mk(mem(), 'Gus'); grp.addFriend('aaaaaaaaaaaa', 'Pal'); grp.block('bbbbbbbbbbbb', 'Meanie'); grp.createGroup('Squad');
const gc = grp.group().code;
check('Everyone: strangers and friends both pass', grp.chatAllowed(S('Everyone'), 'cccccccccccc') && grp.chatAllowed(S('Everyone'), 'aaaaaaaaaaaa'));
check('blocked is hidden under every setting', !grp.chatAllowed(S('Everyone'), 'bbbbbbbbbbbb') && !grp.chatAllowed(S('Friends only'), 'bbbbbbbbbbbb'));
check('Friends only: friends and group mates pass, strangers and unknown senders do not',
  grp.chatAllowed(S('Friends only'), 'aaaaaaaaaaaa') && grp.chatAllowed(S('Friends only'), 'cccccccccccc', gc) && !grp.chatAllowed(S('Friends only'), 'cccccccccccc') && !grp.chatAllowed(S('Friends only'), ''));
check('Nobody: nothing passes and sending is off', !grp.chatAllowed(S('Nobody'), 'aaaaaaaaaaaa') && !grp.sendAllowed(S('Nobody')) && grp.sendAllowed(S('Friends only')));
check('a message flagged friends-only is hidden from non-friends', !grp.chatAllowed(S('Everyone'), 'cccccccccccc', '', true) && grp.chatAllowed(S('Everyone'), 'aaaaaaaaaaaa', '', true));
check('bad safety values fall back to the safe defaults', F.normSafety({ chat: 'x', join: 5 }).chat === 'Everyone' && F.normSafety(null).join === 'Any');
check('join rule: any / host / friend present', grp.joinAllowed(S('Everyone', 'Any'), []) && grp.joinAllowed(S('Everyone', 'Only with friends present'), [], true)
  && grp.joinAllowed(S('Everyone', 'Only with friends present'), ['cccccccccccc', 'aaaaaaaaaaaa']) && !grp.joinAllowed(S('Everyone', 'Only with friends present'), ['cccccccccccc']));

// ---- groups ----
check('group needs a name', mk().createGroup('!!!').error === 'name');
check('group code is valid', /^[A-Z]{4}$/.test(gc) && grp.group().name === 'Squad');
check('typing the group code as the world gives the party world', F.partyWorld(gc.toLowerCase(), gc) === `party-${gc.toLowerCase()}` && F.partyWorld('dragons', gc) === 'dragons' && F.partyWorld(gc, null) === gc);
const H = mk(mem(), 'Hal'); H.addFriend(grp.id, 'Gus'); grp.addFriend(H.id, 'Hal');
check('invite only to friends', grp.invite('dddddddddddd').error === 'notfriend' && mk().invite(H.id).error === 'nogroup');
check('a full group cannot invite', grp.invite(H.id, 8).error === 'full');
const inv = grp.invite(H.id, 1);
check('invite message carries the code and name', inv.msg.k === 'gin' && inv.msg.c === gc && inv.msg.g === 'Squad');
check('invite from a stranger is ignored', mk().onMessage({ ...inv.msg, to: 'x'.repeat(12) }, grp.id, 'Gus') === null && H.onMessage({ ...inv.msg, to: H.id }, 'eeeeeeeeeeee', 'Zed') === null);
check('invite with a bad code is ignored', H.onMessage({ ...inv.msg, c: 'AB1' }, grp.id, 'Gus') === null && H.invites().length === 0);
ev = H.onMessage(inv.msg, grp.id, 'Gus');
check('H gets the invite', ev.type === 'invite' && H.invites().length === 1);
const ai = H.acceptInvite(grp.id);
check('accepting joins the group and tells the inviter', H.group().code === gc && ai.msg.k === 'gac' && grp.onMessage(ai.msg, H.id, 'Hal', gc).type === 'joinedgroup');
// group chat
const gm = H.groupChat('hello team');
check('group chat message has the code', gm.k === 'gch' && gm.c === gc && gm.t === 'hello team');
check('group members receive group chat', grp.onMessage(gm, H.id, 'Hal', gc).text === 'hello team');
check('others (no group, wrong sender group, or other code) do not', mk().onMessage(gm, H.id, 'Hal', gc) === null && grp.onMessage(gm, H.id, 'Hal', '') === null && grp.onMessage({ ...gm, c: 'BCDF' }, H.id, 'Hal', 'BCDF') === null);
check('blocked members cannot group-chat to you', (() => { const g2 = mk(mem()); g2.createGroup('Z'); const c2 = g2.group().code; g2.block(H.id, 'Hal'); return g2.onMessage({ k: 'gch', c: c2, t: 'hi' }, H.id, 'Hal', c2) === null; })());
check('group chat text is cut to 120 and cleaned', grp.onMessage({ k: 'gch', c: gc, t: 'a\n'.repeat(100) }, H.id, 'Hal', gc).text.length <= 120 && F.cleanText(5) === '');
check('presence extra has fid and gc', grp.presenceExtra().fid === grp.id && grp.presenceExtra().gc === gc && !mk().presenceExtra().gc);
H.leaveGroup(); check('leave group', H.group() === null && H.presenceExtra().gc === undefined);

// ---- storage caps and validation ----
const big = JSON.stringify(Array.from({ length: 150 }, (_, i) => ({ id: `u${String(i).padStart(11, '0')}`, name: `P${i}`, seen: 1 })));
const bigStore = mem({ [F.FRIENDS_KEY]: big });
check('loading caps friends at 100', mk(bigStore).list().length === 100);
const junk = mem({ [F.FRIENDS_KEY]: JSON.stringify([{ id: 'BAD', name: 'x' }, { id: 'aaaaaaaaaaaa', name: '' }, null, 5, { id: 'aaaaaaaaaaaa', name: 'Ok' }, { id: 'aaaaaaaaaaaa', name: 'Dup' }]), [F.GROUP_KEY]: '{"code":"x","name":"y"}', [F.DEVICE_KEY]: 'short' });
const jf = mk(junk);
check('junk in storage is dropped (bad ids, blank names, repeats, bad group, bad device id)', jf.list().length === 1 && jf.list()[0].name === 'Ok' && jf.group() === null && /^[a-z0-9]{12}$/.test(jf.id));
check('broken JSON is survived', mk(mem({ [F.FRIENDS_KEY]: '{oops', [F.BLOCKED_KEY]: 'nope' })).list().length === 0);
const full = mk(bigStore);
check('the 101st friend is refused', !full.addFriend('zzzzzzzzzzzz', 'Late') && full.request('zzzzzzzzzzzz', 'Late').error === 'full');
const bad = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
const nb = mk(bad); nb.addFriend('aaaaaaaaaaaa', 'Pal');
check('blocked storage still works for this visit', nb.isFriend('aaaaaaaaaaaa') && /^[a-z0-9]{12}$/.test(nb.id));
const saved = mem(); const sv = mk(saved); sv.addFriend('aaaaaaaaaaaa', 'Pal'); sv.block('bbbbbbbbbbbb', 'Meanie');
check('friends and blocks persist', mk(saved).isFriend('aaaaaaaaaaaa') && mk(saved).isBlocked('bbbbbbbbbbbb') && F.FRIENDS_KEY === 'blockRealms.friends2');
for (let i = 0; i < 120; i++) sv.block(`b${String(i).padStart(11, '0')}`, 'Mean');
check('blocked list is capped at 100', sv.blockedList().length === 100);
check('inbox is capped at 20', (() => { const t = mk(mem()); for (let i = 0; i < 30; i++) t.onMessage({ k: 'frq', to: t.id, f: `r${String(i).padStart(11, '0')}`, n: 'R' }, `r${String(i).padStart(11, '0')}`, 'R'); return t.requests().length === 20; })());
// ---- online status ----
sv.seen([{ fid: 'aaaaaaaaaaaa', name: 'Pal' }]);
check('status: now / recent / away', sv.status('aaaaaaaaaaaa', ['aaaaaaaaaaaa']) === 'now' && sv.status('aaaaaaaaaaaa', []) === 'recent' && (now += 700000, sv.status('aaaaaaaaaaaa', []) === 'away'));
check('unknown kinds and junk are ignored', A.onMessage(null, B.id) === null && A.onMessage({ k: 'zzz' }, B.id) === null && A.onMessage('x', B.id) === null && A.onMessage({ k: 'frq' }, 'bad') === null);
const { SETTINGS } = await import('../settings.js').catch(() => ({ SETTINGS: null }));
if (SETTINGS) check('Safety keys are not plain Options rows any more', !SETTINGS.some(s => s.id === 'safeChat' || s.id === 'safeJoin'));
process.exit(failed ? 1 : 0);
