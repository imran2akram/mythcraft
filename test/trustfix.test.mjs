// Who Can You Trust? fixes: robots really vote people out, big "who got you" messages, role cards, touch powers.
//   node test/trustfix.test.mjs
const S = await import('../trustsim.js');
const BOTS = await import('../trustbots.js');
const CARD = await import('../trustcard.js');
const KM = await import('../mclike.js');
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const seeded = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const mk = (n, roles, isBot = false, seed = 7) => S.createGame({
  players: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Bot${i}`, color: S.COLORS[i], isBot })),
  setup: { n, foes: 1, roles: 'de' }, rng: seeded(seed), roles,
});
const evs = (g, id) => S.drainEvents(g, id).filter(e => e.type === 'toast');

// ---- robots vote for real ----
function botMeeting(seed, witnessed) {
  const g = mk(7, ['foe', 'ally', 'ally', 'ally', 'ally', 'ally', 'ally'], true, seed);
  const bots = BOTS.createBots(g);
  g.time = 100;
  [['p0', 10, 10], ['p1', 10.5, 10], ['p2', witnessed ? 15.5 : 60, 10], ['p3', 60, 40], ['p4', 70, 40], ['p5', 20, 40], ['p6', 30, 40]].forEach(([id, x, y]) => S.setPos(g, id, x, y));
  if (witnessed) { S.act(g, 'p0', { type: 'kill' }); S.act(g, 'p2', { type: 'report' }); }
  else { g.emergencyReadyAt = 0; S.setPos(g, 'p2', g.ship.button.x, g.ship.button.y); S.act(g, 'p2', { type: 'emergency' }); }
  for (let i = 0; i < 1500 && g.phase === 'meeting' && g.meeting.phase === 'vote'; i++) { BOTS.stepBots(g, bots); S.step(g, 0.1); }
  return g.meeting && g.meeting.phase === 'result' ? g.meeting : null;
}
{
  const RUNS = 40;
  let out = 0, realVotes = 0, foeOut = 0, none = 0, hunchOut = 0;
  for (let seed = 1; seed <= RUNS; seed++) {
    const m = botMeeting(seed, true);
    if (m) { realVotes += Object.values(m.votes).filter(v => v !== 'skip').length; if (m.ejected) { out++; if (m.ejected.wasFoe) foeOut++; } }
    const n = botMeeting(seed, false);
    if (n) { if (n.ejected) hunchOut++; else none++; }
  }
  check('robot AIs cast real votes (not only skips)', realVotes >= RUNS * 3, `votes=${realVotes}`);
  check('after a witnessed kill the robots vote the killer out', foeOut >= RUNS * 0.7, `${foeOut} of ${RUNS}`);
  check('with no clues robots sometimes still vote somebody out', hunchOut >= 1, `${hunchOut} of ${RUNS}`);
  check('with no clues they often skip, so nobody goes out', none >= 1, `${none} of ${RUNS}`);
}

// ---- the most votes wins only above skip and with no tie; humans count ----
{
  const g = mk(6, ['ally', 'ally', 'ally', 'ally', 'ally', 'foe']);
  g.time = 100;
  S.setPos(g, 'p0', 10, 10); S.setPos(g, 'p1', 10.5, 10);
  S.act(g, 'p5', { type: 'kill' });                       // too far: nothing happens
  S.act(g, 'p0', { type: 'emergency' });
  check('no meeting yet far from the table', g.phase === 'play');
  g.emergencyReadyAt = 0; S.setPos(g, 'p0', g.ship.button.x, g.ship.button.y);
  S.act(g, 'p0', { type: 'emergency' });
  check('a meeting starts', g.phase === 'meeting');
  for (const id of ['p0', 'p1', 'p2']) S.act(g, id, { type: 'vote', target: 'p5' });      // three human votes for p5
  for (const id of ['p3', 'p4']) S.act(g, id, { type: 'vote', target: 'skip' });
  S.act(g, 'p5', { type: 'vote', target: 'skip' });
  g.time += 7; S.step(g, 0.1);
  const m = g.meeting;
  check('human votes are counted: 3 votes beat 3 skips only if more than skip', m.phase === 'result' && !m.ejected, JSON.stringify(m.tally));
}
{
  const g = mk(6, ['ally', 'ally', 'ally', 'ally', 'ally', 'foe']);
  g.time = 100; g.emergencyReadyAt = 0;
  S.setPos(g, 'p0', g.ship.button.x, g.ship.button.y);
  S.act(g, 'p0', { type: 'emergency' });
  for (const id of ['p0', 'p1', 'p2', 'p3']) S.act(g, id, { type: 'vote', target: 'p5' });
  for (const id of ['p4', 'p5']) S.act(g, id, { type: 'vote', target: 'skip' });
  g.time += 7; S.step(g, 0.1);
  const pub = S.publicState(g).meet;
  check('4 votes against 2 skips: voted out, and the screen data says who and what they were', pub.ejected && pub.ejected.name === 'Bot5' && pub.ejected.id === 'p5' && pub.ejected.wasFoe === true);
  check('the voted-out player gets a big message', evs(g, 'p5').some(e => e.big && /voted out/.test(e.text)));
}

// ---- messages when somebody gets you or tries to ----
{
  const g = mk(5, ['foe', 'ally', 'ally', 'deathstalker', 'ally']);
  g.time = 100;
  S.setPos(g, 'p0', 10, 10); S.setPos(g, 'p1', 11, 10); S.setPos(g, 'p3', 10, 12.6); S.setPos(g, 'p2', 60, 40); S.setPos(g, 'p4', 70, 40);
  S.act(g, 'p0', { type: 'kill' });
  const dead = g.players.filter(p => !p.alive)[0];
  const e = evs(g, dead.id).find(x => x.big);
  check('when you are killed, a big message names who did it', dead && e && e.text.includes('Bot0') && /got you/.test(e.text), e && e.text);
  const ds = g.players[3];
  if (dead === ds) check('(unexpected victim)', false);
  g.players[0].killReadyAt = 0;
  S.setPos(g, 'p0', 10, 10);
  evs(g, 'p3');
  S.act(g, 'p0', { type: 'kill' });
  const e2 = evs(g, 'p3').find(x => x.big);
  check('a failed kill (Death Stalker save) tells the target who tried and that they live', ds.alive && e2 && e2.text.includes('Bot0') && /still alive/.test(e2.text), e2 && e2.text);
}
{
  const g = mk(5, ['deafling', 'foe', 'ally', 'deathstalker', 'ally']);
  g.time = 100;
  S.setPos(g, 'p0', 10, 10); S.setPos(g, 'p3', 10.5, 10); S.setPos(g, 'p2', 60, 40);
  S.act(g, 'p0', { type: 'kill' });
  check('a Deafling bounce also tells the target', evs(g, 'p3').some(e => e.big && e.text.includes('Bot0') && /bounced/.test(e.text)));
}
{
  const g = mk(5, ['deathstalker', 'foe', 'ally', 'ally', 'ally']);
  g.time = 100;
  S.act(g, 'p0', { type: 'transform' });
  S.act(g, 'p0', { type: 'typeKill', name: 'Bot2' });
  const e = evs(g, 'p2').find(x => x.big);
  check('type-kill tells the victim which Death Stalker did it', e && e.text.includes('Bot0') && /typed your name/.test(e.text));
}

// ---- role card text ----
{
  const keyOf = c => KM.keyName(KM.actionById(KM.ACTIONS.find(a => a.canon === c).id) ? KM.presetMap('Mythcraft')[KM.ACTIONS.find(a => a.canon === c).id] : c);
  for (const role of S.ROLE_IDS) {
    const card = CARD.roleCard(role, S.ROLE_INFO[role], keyOf, keyOf('WTRole'));
    const text = CARD.cardText(card);
    check(`${role}: card says the role, the goal, and every power with a key and a touch button`, text.includes(S.ROLE_INFO[role].name) && text.includes('Goal:') && card.powers.every(p => p.key && p.touch && p.how && p.what && text.includes(`Key: ${p.key}`) && text.includes(`Touch: ${p.touch}`)));
  }
  const ds = CARD.roleCard('deathstalker', S.ROLE_INFO.deathstalker, keyOf, '-');
  check('Death Stalker card lists switch, kill, type-kill, save, half-dead, report, use', ['transform', 'kill', 'typeKill', 'revive', 'half', 'report', 'use'].every(id => ds.powers.some(p => p.id === id)));
  check('Death Stalker keys are T Q Z V H R E', ds.powers.map(p => p.key).join('') === 'TQZVHRE');
  check('the card keys follow the key map it is given', CARD.powersFor('foe', () => 'G')[0].key === 'G');
  check('Ally card has report and use only', CARD.powersFor('ally').map(p => p.id).join() === 'report,use');
  check('HUD reminder', CARD.reminder('foe', 'ally', keyOf) === 'Q kill · R report · E use' && /T switch · Q kill · Z type-kill/.test(CARD.reminder('deathstalker', 'foe', keyOf)));
}

// ---- every role power has a touch button that presses a key the mode knows ----
{
  const known = new Set(['KeyQ', 'KeyR', 'KeyE', 'KeyT', 'KeyZ', 'KeyV', 'KeyH', 'WTRole']);
  check('every touch button presses a key the mode handles', Object.values(CARD.TOUCH).every(t => known.has(t.code)));
  const all = new Set(); for (const r of S.ROLE_IDS) for (const p of CARD.powersFor(r)) all.add(p.id);
  check('every power of every role has a touch button', [...all].every(id => CARD.TOUCH[id]));
  const myth = KM.presetMap('Mythcraft'), mc = KM.presetMap('Minecraft');
  check('role card key exists in both presets without clashes', myth.roleCard && mc.roleCard && Object.keys(KM.conflicts(myth)).length === 0 && Object.keys(KM.conflicts(mc)).length === 0);
}
console.log(failed ? `${failed} FAILED` : 'all trustfix tests passed');
process.exit(failed ? 1 : 0);
