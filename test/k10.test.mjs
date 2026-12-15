// K10 Social and world tests: letters and kid safety, shops, bank interest, mayor votes, jobs, land claims, news,
// calendar and festivals, birthdays, group quests, museum snapshots, map codes, photo votes (pure logic), then ids,
// recipes and keys (these need Three.js: set THREE_MODULE to a local three.module.js, otherwise that part is skipped).
//   THREE_MODULE=/path/to/three.module.js node test/k10.test.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

const L = await import('../k10logic.js');
const K = await import('../k10blocks.js');
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${extra}`); if (!ok) failed++; };
const ME = 'aaaaaaaaaaaa', PAL = 'bbbbbbbbbbbb', EVIL = 'cccccccccccc';
const friendOnly = id => id === PAL;

// ---- letters ----
const lt = L.makeLetter({ f: PAL, fn: 'Pal', to: ME, p: 2, t: 'See <b>this</b> https://x.com me@mail.com 123456789 ok' }, { chat: 'Everyone' }, 3, 'abc');
check('letter text drops links, e-mail, long numbers and <>', !/http|@|\d{6}|[<>]/.test(lt.t) && lt.t.includes('ok'), lt.t);
check('letters are 120 letters at most', L.cleanLetterText('x'.repeat(500)).length === 120);
check('Nobody: only the preset line is sent', L.makeLetter({ f: PAL, to: ME, p: 1, t: 'hello' }, { chat: 'Nobody' }, 1).t === '');
check('a friend letter arrives', !!L.acceptLetter(lt, PAL, ME, { chat: 'Everyone' }, friendOnly));
check('someone else cannot fake the sender', L.acceptLetter(lt, EVIL, ME, { chat: 'Everyone' }, friendOnly) === null);
check('not for me is dropped', L.acceptLetter({ ...lt, to: EVIL }, PAL, ME, { chat: 'Everyone' }, friendOnly) === null);
check('Friends only: a stranger letter is dropped', L.acceptLetter({ ...lt, f: EVIL }, EVIL, ME, { chat: 'Friends only' }, friendOnly) === null);
check('Nobody: the text is removed on arrival', L.acceptLetter(lt, PAL, ME, { chat: 'Nobody' }, friendOnly).t === '');
check('blocked senders are dropped', L.acceptLetter(lt, PAL, ME, { chat: 'Everyone' }, friendOnly, id => id === PAL) === null);
check('gifts only from friends, villager coins and trades never from players', (() => { const g = { ...lt, g: { id: 1004, n: 3 }, gc: 30, vr: 1, sw: { n: 2, c: 9 } }; const a = L.acceptLetter(g, PAL, ME, { chat: 'Everyone' }, friendOnly); return a.g && !a.gc && !a.vr && !a.sw; })());
check('a gift is 16 items at most', L.cleanGift({ id: 1004, n: 99 }).n === 16 && L.cleanGift({ id: -1, n: 1 }) === null);
check('inbox is capped', (() => { const l = []; for (let i = 0; i < 50; i++) L.pushLetter(l, { id: `x${i}` }); return l.length === L.INBOX_MAX; })());
check('villager answers are deterministic', JSON.stringify(L.villagerReply(5, 4, 'Alma', lt)) === JSON.stringify(L.villagerReply(5, 4, 'Alma', lt)));

// ---- shops ----
let shop = L.cleanShop({ o: ME, on: 'Me' });
shop = L.stockItem(shop, 1034, 5, 3);
check('stock a shelf', shop.st.length === 1 && shop.st[0].n === 5 && shop.st[0].p === 3);
check('same item and price stacks', L.stockItem(shop, 1034, 2, 3).st[0].n === 7);
check('prices are capped at 999 and shelves at 8', L.cleanShop({ st: [{ i: 1, n: 1, p: 99999 }] }).st[0].p === 999 && (() => { let s = L.cleanShop({}); for (let i = 1; i < 12; i++) s = L.stockItem(s, 1000 + i, 1, 1) || s; return s.st.length === 8; })());
let r = L.buyFrom(shop, 0, 2);
check('not enough coins', r.error === 'coins');
r = L.buyFrom(shop, 0, 10);
check('buying takes one, earns the price', r.shop.st[0].n === 4 && r.shop.e === 3 && r.item === 1034);
check('selling out removes the slot', L.buyFrom(L.stockItem(L.cleanShop({}), 1034, 1, 0), 0, 0).shop.st.length === 0);
check('take back', L.takeBack(shop, 0).n === 5);

// ---- bank ----
check('interest is 2% and capped at 10', L.interestFor(100) === 2 && L.interestFor(5000) === 10 && L.interestFor(10) === 0);
let bk = L.deposit(L.newBank(0), 300, 250).bank;
check('deposit moves coins', bk.c === 250);
check('deposit cannot pass the bank cap', L.deposit({ c: 1990, d: 0 }, 100, 100).moved === 10);
check('three days of interest', L.applyInterest(bk, 3).earned === 5 + 5 + 5 && L.applyInterest(bk, 3).bank.c === 265);
check('catching up is at most 5 days', L.applyInterest({ c: 500, d: 0 }, 100).earned <= 5 * L.INTEREST_DAILY_CAP);
check('withdraw is limited by the balance', L.withdraw(bk, 9999).moved === 250);

// ---- town and mayor ----
const town = L.cleanTown({});
L.runFor(town, ME, 'Me'); L.runFor(town, PAL, 'Pal');
check('no votes, no mayor', L.electMayor(town) === null);
L.castVote(town, ME, PAL); L.castVote(town, PAL, PAL); L.castVote(town, EVIL, ME);
check('votes are counted and the leader is mayor', L.tally(town)[0].id === PAL && L.electMayor(town).id === PAL);
check('a vote can be changed, not counted twice', (() => { L.castVote(town, ME, ME); return Object.keys(town.votes).length === 3 && L.tally(town)[0].n === 2; })());
check('a vote for nobody is refused', !L.castVote(town, ME, 'dddddddddddd'));
check('only the mayor names the town, kid-safe name', !L.nameTown(town, ME, 'Hi') && L.nameTown(town, PAL, 'Cool <Town>!!') && town.name === 'Cool Town');
check('the town area is a circle round the hall', (() => { const t = L.cleanTown({ hall: [100, 100] }); return L.inTown(t, 120, 100) && !L.inTown(t, 200, 100) && !L.inTown(L.cleanTown({}), 0, 0); })());
check('town data survives cleaning', L.cleanTown(JSON.parse(JSON.stringify(town))).mayor.id === PAL);

// ---- jobs ----
const ids = { crops: new Set([67]), ores: new Map([[3, 1], [13, 8]]), food: new Set(['craft:1038']) };
check('job work: crops, place, food, ores, walk', L.statUnits('farmer', 'mine:67', 1, ids) === 1 && L.statUnits('farmer', 'mine:3', 1, ids) === 0 && L.statUnits('builder', 'place', 2, ids) === 2 && L.statUnits('chef', 'craft:1038', 1, ids) === 1 && L.statUnits('miner', 'mine:13', 1, ids) === 8 && L.statUnits('explorer', 'walk', 30, ids) === 30);
let jb = L.cleanJob({ j: 'farmer', d: 1 });
let got = 0;
for (let i = 0; i < 20; i++) { const e = L.earnJob(jb, 1, 1); jb = e.job; got += e.coins; }
check('a farmer earns a coin for 4 crops', got === 5);
check('jobs are capped at 30 coins a day', (() => { let j = L.cleanJob({ j: 'explorer', d: 1 }), t = 0; for (let i = 0; i < 100; i++) { const e = L.earnJob(j, 150, 1); j = e.job; t += e.coins; } return t === L.JOB_DAILY_CAP; })());
check('a new day resets the cap', L.earnJob({ j: 'builder', u: 0, e: 30, d: 1 }, 30, 2).coins === 1);
check('no job, no coins', L.earnJob(L.cleanJob({}), 1000, 1).coins === 0);

// ---- land claims ----
const claims = {};
check('claim a plot costs 50', L.buyClaim(claims, 5, 5, ME, 'Me', 49).error === 'coins' && L.buyClaim(claims, 5, 5, ME, 'Me', 60).cost === 50);
check('a taken plot is taken', L.buyClaim(claims, 9, 9, PAL, 'Pal', 99).error === 'taken');
check('plots are 16 x 16', L.claimKey(15, 15) === '0,0' && L.claimKey(16, -1) === '1,-1' && L.claimKey(-1, 0) === '-1,0');
check('strangers cannot edit, owners and friends can', !L.canEditClaim(claims, 8, 8, EVIL) && L.canEditClaim(claims, 8, 8, ME) && L.canEditClaim(claims, 8, 8, PAL, id => id === ME) && L.canEditClaim(claims, 100, 100, EVIL));
check('claims do not apply in Team Battle', L.canEditClaim(claims, 8, 8, EVIL, () => false, true));
check('four plots at most', (() => { const c = {}; for (let i = 0; i < 4; i++) L.buyClaim(c, i * 16, 0, ME, 'M', 99); return L.buyClaim(c, 90, 0, ME, 'M', 99).error === 'max'; })());
check('only the owner releases', !L.releaseClaim(claims, 5, 5, PAL) && L.releaseClaim(claims, 5, 5, ME) && !L.canEditClaim(claims, 5, 5, EVIL) === false);
check('bad claim keys are dropped', Object.keys(L.cleanClaims({ 'x,y': { o: ME }, '1,2': { o: ME, n: 'A' }, '3,4': { o: 'bad' } })).length === 1);

// ---- news ----
const news = [];
L.addNews(news, 5, L.newsText('boss', 'Ann', 'ender_dragon')); L.addNews(news, 5, L.newsText('boss', 'Ann', 'ender_dragon')); L.addNews(news, 2, 'old');
check('news: boss line, no repeats', news.length === 2 && news[0].t === 'Ann beat the ender dragon!');
check('the paper shows today and yesterday', L.paperLines(news, 5).length === 1 && L.paperLines(news, 3).length === 1 && L.paperLines([], 1)[0].t.includes('quiet'));
check('news kinds cannot carry free text from outside', L.newsText('hack', 'x', 'y') === '' && !L.newsText('town', 'Ann', '<script>').includes('<'));
check('news is capped', (() => { const n = []; for (let i = 0; i < 100; i++) L.addNews(n, i, `story ${i}`); return n.length === L.NEWS_MAX; })());

// ---- calendar, festivals, clock ----
check('a year is 24 days, 4 seasons of 6', L.YEAR_DAYS === 24 && L.calendarGrid(0).seasons.length === 4 && L.calendarGrid(0).seasons.every(s => s.days.length === 6));
check('festivals: spring fair day 3, lantern 9, harvest 15', L.festivalOn(3).id === 'spring' && L.festivalOn(9).id === 'lantern' && L.festivalOn(15 + 24).id === 'harvest' && L.festivalOn(4) === null);
check('next festival counts the days', L.nextFestival(0).in === 3 && L.nextFestival(22).f.id === 'spring' && L.nextFestival(22).in === 5);
check('exactly one day is today', L.calendarGrid(10).seasons.flatMap(s => s.days).filter(d => d.today).length === 1);
check('the clock: noon, midnight, morning', L.clockText(0.25) === '12:00 PM' && L.clockText(0.75) === '12:00 AM' && L.clockText(0) === '6:00 AM' && L.clockText(0.25, true) === '12:00');
check('festival prize is small and the same each time', (() => { const p = L.festivalPrize(7, 3, 'spring'); return p.coins >= 5 && p.coins <= 15 && JSON.stringify(p) === JSON.stringify(L.festivalPrize(7, 3, 'spring')); })());

// ---- birthdays ----
check('a pet has a birthday every 12 days, not on day one', L.petBirthday(5, 5) === 0 && L.petBirthday(5, 17) === 1 && L.petBirthday(5, 29) === 2 && L.petBirthday(5, 18) === 0);
check('birthday gift is small', L.birthdayGift(1).coins === 5 && L.birthdayGift(100).coins === 30);
check('pet keys are cleaned', Object.keys(L.cleanBorn({ 'wolf|Rex': 3, '<>|x': 1 })).length === 1);

// ---- group quests ----
check('a quest is the same for a group for 3 days', L.questFor('BCDF', 0).id === L.questFor('BCDF', 2).id && L.questKey('BCDF', 2) === L.questKey('BCDF', 0) && L.questKey('BCDF', 3) !== L.questKey('BCDF', 0));
check('stat categories', L.statCategory('mine:3') === 'mine' && L.statCategory('place') === 'place' && L.statCategory('kill:*') === 'kill' && L.statCategory('kill:zombie') === '' && L.statCategory('craft:5') === 'craft');
check('quest totals add up members', (() => { const q = L.cleanQuestState({ mine: 10 }); L.noteOther(q, PAL, 30); L.noteOther(q, 'bad', 5); return L.questTotal(q, 100) === 40; })());

// ---- museum ----
const snap = L.takeSnapshot((x, y, z) => (y === 1 && Math.abs(x) <= 1 && Math.abs(z) <= 1 ? 3 : y === 2 && x === 0 && z === 0 ? 5 : 0));
check('a snapshot counts blocks and unpacks to 648 cells', snap.c === 10 && L.unpackSnapshot(snap).length === 648);
const fv = L.frontView(snap);
check('front view: 8 rows of 9, the bottom row is stone', fv.length === 8 && fv[0].length === 9 && fv[7].filter(Boolean).length === 3 && fv[6][4] === 5);
check('bad snapshots are dropped, good ones kept', L.cleanSnapshot({ r: [1, 5] }) === null && L.cleanSnapshot({ ...snap, n: 'My <Castle>' }).n === 'My Castle');
check('the museum holds 12', L.cleanMuseum(new Array(30).fill({ ...snap })).length === 12);

// ---- map codes ----
const cells = new Uint8Array(L.MAP_CELLS); cells.fill(7, 100, 5000); cells[16383] = 9;
const code = L.encodeMap({ ox: -300, oz: 1234, cells });
const back = L.decodeMap(code);
check('a map code round-trips', back && back.ox === -300 && back.oz === 1234 && back.cells.every((v, i) => v === cells[i]), `${code.length} chars`);
check('a bad map code is refused', L.decodeMap('hello') === null && L.decodeMap('MCM1.AAAA') === null && L.decodeMap(null) === null && L.decodeMap('MCM1.' + 'A'.repeat(70000)) === null);

// ---- photo votes ----
const ent = [{ id: ME, name: 'Me' }, { id: PAL, name: 'Pal' }];
check('photo votes: not for yourself, most votes first', (() => { const t = L.photoTally(ent, { [ME]: ME, [PAL]: ME, [EVIL]: PAL, dddddddddddd: ME }); return t[0].id === ME && t[0].n === 2 && t[1].n === 1; })());
check('thumbnails must be small jpegs', L.cleanThumb('data:image/jpeg;base64,AAAA') !== '' && L.cleanThumb('data:text/html;base64,AAAA') === '' && L.cleanThumb('data:image/jpeg;base64,' + 'A'.repeat(900)) === '');

// ---- state ----
check('state cleaning keeps a full state and drops junk', (() => { const s = L.cleanState(JSON.parse(JSON.stringify({ ...L.newState(), junk: 1, bank: { c: 99999, d: 5 } }))); return s.bank.c === L.BANK_CAP && !('junk' in s); })());
check('neighbours need a home and wait 3 days', L.neighbourVisit(1, 10, 9, true) === null && L.neighbourVisit(1, 10, 0, false) === null && (() => { let v = 0; for (let d = 3; d < 60; d++) if (L.neighbourVisit(1, d, 0, true)) v++; return v > 5; })());

// ---- blocks, items, keys (need Three.js) ----
const three = process.env.THREE_MODULE;
if (!three) console.log('(ids, recipes and keys skipped: set THREE_MODULE to a local three.module.js)');
else {
  const hook = `export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(pathToFileURL(three).href)}, shortCircuit: true } : n(s, c); }`;
  register('data:text/javascript,' + encodeURIComponent(hook));
  const { B, BLOCKS, TILE_NAMES } = await import('../blocks.js');
  const { I, itemName } = await import('../items.js');
  const { findRecipe, RECIPES } = await import('../recipes.js');
  const KM = await import('../mclike.js');
  const bid = Object.values(K.K10_B);
  check('ids are consecutive from FIRST_ID', bid.every((v, i) => v === K.FIRST_ID + i) && K.LAST_ID === K.FIRST_ID + bid.length - 1 && bid.length === K.K10_BLOCKS.length);
  check('no id clash with other blocks', bid.every(id => B && Object.values(B).filter(v => v === id).length === 1));
  check('every block has a name and tiles in the atlas', bid.every(id => BLOCKS[id] && BLOCKS[id].name && [BLOCKS[id].all, BLOCKS[id].top, BLOCKS[id].side].filter(Boolean).every(t => TILE_NAMES.includes(t))));
  check('items have names and ids from 1000', itemName(I.NEWSPAPER) === 'Newspaper' && itemName(I.PARTY_HAT) === 'Party Hat' && I.NEWSPAPER >= 1000);
  const made = new Set(RECIPES.map(r => r.out && r.out[0]));
  check('every new block (but banners) and both items can be crafted', [...bid.filter(id => !K.BANNER_IDS.includes(id)), I.NEWSPAPER, I.PARTY_HAT].every(id => made.has(id)));
  const map = KM.effectiveMap('Mythcraft', {}), mc = KM.effectiveMap('Minecraft', {});
  check('the new keys exist in both presets without clashes', map.k10Calendar && mc.k10Clock && Object.keys(KM.conflicts(map)).length === 0 && Object.keys(KM.conflicts(mc)).length === 0);
  const ach = await import('../social.js');
  let game = null;
  try { game = await import('../k10game.js'); } catch (e) { console.log('(k10game.js needs the browser: skipped)', String(e.message).slice(0, 60)); }
  if (game) check('kindness achievements are in the book', ['k10gift', 'k10care', 'k10letter', 'k10share'].every(id => ach.ACHIEVEMENTS.some(a => a.id === id)));
  if (game) check('cleanData gives shops and halls clean details', game.cleanData(K.K10_B.SHOP_COUNTER, { o: ME, st: [{ i: 1, n: 1, p: 5 }], x: 1 }).st.length === 1 && game.cleanData(K.K10_B.MAILBOX, { evil: 1 }).s === 1 && game.cleanData(B.STONE, {}) === null);
}
console.log(failed ? `\n${failed} FAILED` : '\nall K10 tests passed');
process.exit(failed ? 1 : 0);
