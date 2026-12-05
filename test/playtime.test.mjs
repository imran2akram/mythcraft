// Play-time limit tests (Node only, no Three.js needed): party countdown and warnings, break reminders, the daily limit
// tracked across dates, the PIN hash, allowed hours and "limit reached". Self-skipping style like the other tests.
const P = await import('../playtime.js').catch(() => null);
if (!P) { console.log('playtime tests skipped: playtime.js not found'); process.exit(0); }

let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };

// ---- party countdown ----
check('party limits are off / 15 / 30 / 45 / 60 / 90 and cycle', P.PARTY_LIMITS.join() === '0,15,30,45,60,90' && P.nextLimit(0) === 15 && P.nextLimit(90) === 0 && P.cleanLimit(20) === 0 && P.cleanLimit('45') === 45);
check('the clock reads m:ss', P.clock(754) === '12:34' && P.clock(59.2) === '1:00' && P.clock(0) === '0:00' && P.clock(-3) === '0:00');
{
  const p = P.makeParty(15);
  check('a 15 minute party starts at 900 seconds', p.left === 900 && p.on);
  const events = [];
  for (let t = 0; t < 900; t++) for (const e of P.tickParty(p, 1)) events.push(`${e}@${900 - Math.round(p.left)}`);
  check('toasts come at 5 minutes and 1 minute left, then the end, once each', events.join() === 'warn5@600,warn1@840,end@900', events.join());
  check('nothing more happens after the end', P.tickParty(p, 1).length === 0 && p.over);
  const off = P.makeParty(0);
  check('no limit: no countdown', !off.on && P.tickParty(off, 1000).length === 0);
  const big = P.makeParty(90); P.tickParty(big, 100000);
  check('a big time step ends it without a flood of toasts', big.over);
}
{
  const p = P.makeParty(30);
  P.syncParty(p, 240);                                                 // a late joiner: 4 minutes left
  check('syncing to the host adopts the time quietly', p.left === 240 && P.tickParty(p, 1).length === 0 && p.warned[0]);
  P.syncParty(p, NaN); P.syncParty(p, -5); P.syncParty(p, 99999);
  check('bad sync values are ignored', p.left === 239);
  check('gm messages are checked', P.cleanPartyMsg({ k: 'ptl', left: 300 }).left === 300 && P.cleanPartyMsg({ k: 'ptd' }).end === true && P.cleanPartyMsg({ k: 'ptl', left: 'x' }) === null && P.cleanPartyMsg({ k: 'ptl', left: 1e9 }) === null && P.cleanPartyMsg({ k: 'zz' }) === null && P.cleanPartyMsg(null) === null);
}

// ---- break reminders ----
check('break settings', P.breakMinutes('Off') === 0 && P.breakMinutes('Every 20 min') === 20 && P.breakMinutes('Every 30 min') === 30 && P.breakMinutes('Every 45 min') === 45 && P.breakMinutes('Every 99 min') === 0 && P.BREAK_DEFAULT === 'Every 30 min');
{
  const b = P.makeBreak(); let fired = [];
  for (let s = 1; s <= 3600; s++) { const m = P.tickBreak(b, 1, 'Every 30 min'); if (m) fired.push(s); }
  check('every 30 minutes: reminders at 30:00 and 60:00', fired.join() === '1800,3600', fired.join());
  const c = P.makeBreak(); fired = [];
  for (let s = 1; s <= 3600; s++) if (P.tickBreak(c, 1, 'Every 20 min')) fired.push(s);
  check('every 20 minutes: three reminders in an hour', fired.join() === '1200,2400,3600');
  const d = P.makeBreak(); let any = 0;
  for (let s = 0; s < 7200; s++) any += P.tickBreak(d, 1, 'Off');
  check('off: never', any === 0);
  const e = P.makeBreak(); P.tickBreak(e, 1000, 'Every 30 min');
  check('switching it off resets the count', P.tickBreak(e, 1, 'Off') === 0 && e.t === 0);
  check('the toast says how long they played', P.breakText(30) === "You've played for 30 minutes — time for a stretch! 🧘");
}

// ---- the PIN ----
{
  const st = P.defaultParental();
  check('no PIN yet', !P.hasPin(st) && !P.checkPin(st, '1234'));
  check('only 4 digits make a PIN', !P.setPin(st, '123') && !P.setPin(st, 'abcd') && !P.setPin(st, '12345') && P.isPin('0042'));
  check('a good PIN is saved hashed, not as digits', P.setPin(st, '2468', 'salty') && P.hasPin(st) && !JSON.stringify(st).includes('2468') && /^[0-9a-f]{16}$/.test(st.pin));
  check('the PIN check', P.checkPin(st, '2468') && !P.checkPin(st, '2469') && !P.checkPin(st, '') && !P.checkPin(st, '246'));
  const other = P.defaultParental(); P.setPin(other, '2468', 'pepper');
  check('the salt changes the hash', other.pin !== st.pin && P.hashPin('2468', 'salty') === st.pin);
}

// ---- storage (a fake localStorage) ----
{
  const mem = new Map(); const fake = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  const st = P.defaultParental(); P.setPin(st, '1111'); st.limit = 60; st.from = '07:00'; st.to = '19:00'; st.mp = false;
  check('saving works under blockRealms.parental', P.saveParental(st, fake) && mem.has('blockRealms.parental') && P.STORE_KEY === 'blockRealms.parental');
  const back = P.loadParental(fake);
  check('and loads back', back.limit === 60 && back.from === '07:00' && back.to === '19:00' && back.mp === false && P.checkPin(back, '1111'));
  const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  check('blocked storage does not crash', P.loadParental(broken).limit === 0 && P.saveParental(st, broken) === false);
  mem.set('blockRealms.parental', '{not json'); check('bad JSON gives the defaults', P.loadParental(fake).limit === 0);
  const junk = P.cleanParental({ pin: 'zz', limit: 5000, from: '25:00', to: '19:00', mp: 'x', days: { 'bad': 5, '2026-01-01': -4, '2026-01-02': 10 } });
  check('bad saved values are cleaned', junk.pin === '' && junk.limit === 0 && junk.from === '' && junk.mp === true && JSON.stringify(junk.days) === '{"2026-01-02":10}');
  const noPin = P.cleanParental({ limit: 60, from: '07:00', to: '19:00', mp: false });
  check('limits only count when a PIN guards them', noPin.limit === 0 && noPin.mp === true && noPin.from === '');
}

// ---- daily tracking across dates ----
{
  const st = P.defaultParental(); P.setPin(st, '1234'); st.limit = 30;
  const mon = new Date(2026, 5, 1, 10, 0), tue = new Date(2026, 5, 2, 10, 0);
  check('dateKey is the local date', P.dateKey(mon) === '2026-06-01' && P.dateKey(new Date(2026, 11, 5, 23, 59)) === '2026-12-05');
  P.addPlay(st, mon, 600); P.addPlay(st, mon, 600);
  check('play time adds up within a day', P.usedToday(st, mon) === 1200 && P.remaining(st, mon) === 600 && P.status(st, mon).ok);
  check('the next day starts fresh', P.usedToday(st, tue) === 0 && P.remaining(st, tue) === 1800 && P.status(st, tue).ok);
  P.addPlay(st, tue, 1000);
  check('each day is tracked separately', P.usedToday(st, mon) === 1200 && P.usedToday(st, tue) === 1000);
  for (let d = 3; d < 30; d++) P.addPlay(st, new Date(2026, 5, d, 9, 0), 1);
  check('only two weeks are remembered', Object.keys(st.days).length === 14);
}

// ---- limit reached, bonus time, allowed hours ----
{
  const st = P.defaultParental(); P.setPin(st, '1234'); st.limit = 60;
  const t = new Date(2026, 5, 1, 12, 0);
  P.addPlay(st, t, 3599);
  check('59:59 played of 60: still ok, 1 second left', P.status(st, t).ok && P.status(st, t).left === 1);
  P.addPlay(st, t, 1);
  check('limit reached: not ok, reason "limit"', !P.status(st, t).ok && P.status(st, t).reason === 'limit' && P.remaining(st, t) === 0);
  P.addBonus(st, t);
  check('the PIN adds 15 minutes for today', P.status(st, t).ok && P.status(st, t).left === 900);
  P.addPlay(st, t, 900);
  check('and the limit is reached again after them', P.status(st, t).reason === 'limit');
  st.limit = 120;
  st.limit = 120;
  check('raising the limit lets them play again', P.status(st, t).ok);
  st.limit = 0;
  check('limit off: always ok', P.status(st, t).ok && P.status(st, t).left === Infinity);
}
{
  const st = P.defaultParental(); P.setPin(st, '1234'); st.from = '07:00'; st.to = '19:00';
  const at = (h, m = 0) => new Date(2026, 5, 1, h, m);
  check('allowed hours 07:00-19:00', !P.hourAllowed(st, at(6, 59)) && P.hourAllowed(st, at(7)) && P.hourAllowed(st, at(18, 59)) && !P.hourAllowed(st, at(19)) && !P.hourAllowed(st, at(23)));
  check('outside the hours the reason is "hours"', P.status(st, at(20)).reason === 'hours' && P.status(st, at(8)).ok);
  st.from = '20:00'; st.to = '06:00';
  check('overnight hours work too', P.hourAllowed(st, at(22)) && P.hourAllowed(st, at(5)) && !P.hourAllowed(st, at(12)));
  st.from = ''; st.to = '';
  check('no hours set: any time', P.hourAllowed(st, at(3)));
  check('limit labels and cycle', P.limitLabel(0) === 'Off' && P.limitLabel(60) === '60 minutes a day' && P.nextDailyLimit(0) === 30 && P.nextDailyLimit(120) === 0);
}

{
  // the Safety settings live behind the PIN
  const st = P.defaultParental();
  check('safety defaults', st.safeChat === 'Everyone' && st.safeJoin === 'Any');
  P.setPin(st, '1234'); st.safeChat = 'Friends only'; st.safeJoin = 'Only with friends present';
  const back = P.cleanParental(JSON.parse(JSON.stringify(st)));
  check('safety values survive a save and load', back.safeChat === 'Friends only' && back.safeJoin === 'Only with friends present');
  check('bad safety values fall back', P.cleanParental({ pin: st.pin, salt: st.salt, safeChat: 'x', safeJoin: 3 }).safeChat === 'Everyone');
  const noPin = P.cleanParental({ safeChat: 'Nobody', safeJoin: 'Only with friends present' });
  check('without a PIN the safety values do not count', noPin.safeChat === 'Everyone' && noPin.safeJoin === 'Any');
  check('safety cycling', P.nextOf(P.SAFE_CHAT, 'Everyone') === 'Friends only' && P.nextOf(P.SAFE_CHAT, 'Nobody') === 'Everyone' && P.nextOf(P.SAFE_JOIN, 'Any') === 'Only with friends present');
}

console.log(failed ? `${failed} FAILED` : 'all playtime tests passed');
process.exit(failed ? 1 : 0);
