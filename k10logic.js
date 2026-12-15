// K10 Social and world: the rules (no Three.js, no DOM), tested by test/k10.test.mjs.
// Letters, shops, banks, the town and its mayor, jobs, land claims, the newspaper, festivals and the calendar, pet
// birthdays, group quests, museum snapshots, map codes and photo votes. Everything that arrives from other players is
// validated here before it is used.
import { cleanText, cleanGroupName, cleanId, cleanName, cleanCode } from './friends.js';
export { cleanGroupName };

export const hash01 = (...n) => { let h = 2166136261; for (const v of n) { h ^= Math.floor(v) | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; } return ((h >>> 0) % 100000) / 100000; };
const int = (v, lo, hi, d = lo) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : d);
const arr = v => (Array.isArray(v) ? v : []);
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// ---------- letters (Mailbox) ----------
export const PRESETS = ['Hello! 👋', 'Thank you! 💛', 'Happy birthday! 🎂', 'Get well soon! 🩹', 'Let us build together! 🧱', 'Come and visit! 🏠', 'Great job! ⭐', 'Good luck! 🍀'];
export const LETTER_MAX = 120, INBOX_MAX = 30, OUTBOX_MAX = 20, GIFT_MAX = 16;
// Free text for a letter: no control characters, no < >, no web links, e-mail addresses or long numbers. Max 120 letters.
export function cleanLetterText(v) {
  if (typeof v !== 'string') return '';
  return cleanText(v.replace(/[<>]/g, '').replace(/https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+/gi, '').replace(/\d{6,}/g, '')).replace(/\s+/g, ' ').trim().slice(0, LETTER_MAX);
}
export const safetyChat = s => (s && ['Everyone', 'Friends only', 'Nobody'].includes(s.chat) ? s.chat : 'Everyone');
// Free text follows the Grown-up "chat with" setting: with Nobody only the preset line is sent.
export const textAllowed = safety => safetyChat(safety) !== 'Nobody';
export const cleanGift = g => (g && Number.isInteger(g.id) && g.id > 0 && g.id < 100000 ? { id: g.id, n: int(g.n, 1, GIFT_MAX, 1) } : null);
export function makeLetter(o, safety, day, id = Math.random().toString(36).slice(2, 10)) {
  const p = int(o.p, 0, PRESETS.length - 1, 0), text = textAllowed(safety) ? cleanLetterText(o.t) : '';
  const l = { id: String(id).replace(/[^a-z0-9]/g, '').slice(0, 10) || 'x', f: cleanId(o.f), fn: cleanName(o.fn) || 'Player', to: o.v ? '' : cleanId(o.to), p, t: text, d: int(day, 0, 1e6, 0) };
  if (o.v) l.v = cleanName(o.v);                         // a villager (letters to villagers stay on this device)
  const g = cleanGift(o.g);
  if (g) l.g = g;
  return l;
}
export function cleanLetter(o) {
  if (!o || typeof o !== 'object') return null;
  const l = { id: String(o.id || '').replace(/[^a-z0-9]/g, '').slice(0, 10), f: cleanId(o.f), fn: cleanName(o.fn) || 'Player', to: cleanId(o.to), p: int(o.p, 0, PRESETS.length - 1, 0), t: cleanLetterText(o.t), d: int(o.d, 0, 1e6, 0) };
  if (!l.id) return null;
  if (o.v) l.v = cleanName(o.v);
  if (o.vr) {                                            // a villager's answer (no sender id): may carry coins or a trade offer
    l.vr = 1;
    if (o.gc) l.gc = int(o.gc, 0, 30, 0);
    if (o.sw && o.sw.n) l.sw = { n: int(o.sw.n, 1, 16, 1), c: int(o.sw.c, 1, 40, 1) };
  }
  const g = cleanGift(o.g);
  if (g) l.g = g;
  return l;
}
export const letterText = l => `${PRESETS[l.p]}${l.t ? ` ${l.t}` : ''}`;
export const pushLetter = (list, l, max = INBOX_MAX) => { if (!l || list.some(x => x.id === l.id)) return list; list.push(l); while (list.length > max) list.shift(); return list; };
// A letter arrived from a player: may I take it? `isFriend(id)`. Free text is dropped when chat is Nobody, the whole letter
// when chat is Friends only and the sender is not a friend, or when the sender is blocked.
export function acceptLetter(raw, senderId, myId, safety, isFriend, isBlocked = () => false) {
  const l = cleanLetter(raw);
  if (!l || !senderId || l.f !== senderId || l.to !== myId || isBlocked(senderId)) return null;
  delete l.vr; delete l.gc; delete l.sw;                // only villagers send coins and trades
  const s = safetyChat(safety);
  if (s === 'Friends only' && !isFriend(senderId)) return null;
  if (s === 'Nobody') l.t = '';
  if (l.g && !isFriend(senderId)) delete l.g;            // gifts only come from friends
  return l;
}
export const VILLAGER_NAMES = ['Alma', 'Bram', 'Cora', 'Dov', 'Elsa', 'Finn', 'Gus', 'Hana', 'Ivo', 'Juno', 'Kip', 'Lena'];
const VILLAGER_SAYS = ['What a lovely letter!', 'Thank you for writing to me!', 'Come by the market soon.', 'My garden is growing well.', 'I will keep your letter safe.'];
// The answer to a letter to a villager (a day later): a few kind words and sometimes a small gift.
export function villagerReply(seed, day, name, letter) {
  const r = hash01(seed, day, name.length * 31 + (letter.p || 0));
  const gifts = [['bread', 2], ['apple', 2], ['carrot', 3], ['wheat', 4], ['coins', 4]];
  return { say: VILLAGER_SAYS[Math.floor(r * VILLAGER_SAYS.length)], gift: r < 0.6 ? gifts[Math.floor(hash01(seed, day, 9) * gifts.length)] : null };
}
export const villagerName = (seed, i) => VILLAGER_NAMES[Math.abs(Math.floor(hash01(seed, i, 5) * VILLAGER_NAMES.length))];

// ---------- shops ----------
export const SHOP_SLOTS = 8, PRICE_MAX = 999;
export function cleanShop(d) {
  const o = obj(d);
  const st = arr(o.st).slice(0, SHOP_SLOTS).map(e => (e && Number.isInteger(e.i) && e.i > 0 && e.i < 100000 ? { i: e.i, n: int(e.n, 1, 64, 1), p: int(e.p, 0, PRICE_MAX, 1) } : null)).filter(Boolean);
  return { s: 1, o: cleanId(o.o), on: cleanName(o.on), st, e: int(o.e, 0, 1e6, 0) };
}
export function stockItem(shop, item, n, price) {
  const s = cleanShop(shop);
  if (!(Number.isInteger(item) && item > 0) || !(n >= 1) || s.st.length >= SHOP_SLOTS) return null;
  const same = s.st.find(e => e.i === item && e.p === int(price, 0, PRICE_MAX, 1));
  if (same) same.n = Math.min(64, same.n + n); else s.st.push({ i: item, n: int(n, 1, 64), p: int(price, 0, PRICE_MAX, 1) });
  return s;
}
// Buy one from slot `idx`. Returns { shop, price, item } or { error }.
export function buyFrom(shop, idx, coins) {
  const s = cleanShop(shop), e = s.st[idx];
  if (!e) return { error: 'gone' };
  if (!(coins >= e.p)) return { error: 'coins' };
  e.n -= 1; s.e = Math.min(1e6, s.e + e.p);
  if (e.n <= 0) s.st.splice(idx, 1);
  return { shop: s, price: e.p, item: e.i };
}
export function takeBack(shop, idx) {
  const s = cleanShop(shop), e = s.st[idx];
  if (!e) return null;
  s.st.splice(idx, 1);
  return { shop: s, item: e.i, n: e.n };
}

// ---------- bank ----------
export const BANK_CAP = 2000, INTEREST = 0.02, INTEREST_DAILY_CAP = 10, INTEREST_DAYS = 5;
export const newBank = day => ({ c: 0, d: int(day, 0, 1e6, 0) });
export const cleanBank = b => ({ c: int(obj(b).c, 0, BANK_CAP, 0), d: int(obj(b).d, 0, 1e6, 0) });
export const interestFor = balance => Math.min(INTEREST_DAILY_CAP, Math.floor(balance * INTEREST));
// Add the interest of the days gone by (at most 5 days at once). Returns { bank, earned }.
export function applyInterest(bank, day) {
  const b = cleanBank(bank);
  const days = Math.max(0, Math.min(INTEREST_DAYS, int(day, 0, 1e6, 0) - b.d));
  let earned = 0;
  for (let i = 0; i < days; i++) { const e = Math.min(interestFor(b.c), BANK_CAP - b.c); b.c += e; earned += e; }
  b.d = int(day, 0, 1e6, 0);
  return { bank: b, earned };
}
export function deposit(bank, have, n) {
  const b = cleanBank(bank), take = Math.max(0, Math.min(int(n, 0, 1e9, 0), have, BANK_CAP - b.c));
  b.c += take;
  return { bank: b, moved: take };
}
export function withdraw(bank, n) {
  const b = cleanBank(bank), take = Math.max(0, Math.min(int(n, 0, 1e9, 0), b.c));
  b.c -= take;
  return { bank: b, moved: take };
}

// ---------- the town, mayor and votes ----------
export const TOWN_RADIUS = 48, MAX_CANDS = 8, MAX_VOTES = 60;
export const cleanTownName = v => cleanGroupName(v);
export function cleanTown(t) {
  const o = obj(t);
  const town = { name: cleanTownName(o.name), hall: Array.isArray(o.hall) && o.hall.length === 2 && o.hall.every(Number.isFinite) ? [Math.floor(o.hall[0]), Math.floor(o.hall[1])] : null, mayor: null, cands: [], votes: {} };
  for (const c of arr(o.cands).slice(0, MAX_CANDS)) if (cleanId(c && c.id)) town.cands.push({ id: c.id, name: cleanName(c.name) || 'Player' });
  for (const [v, c] of Object.entries(obj(o.votes)).slice(0, MAX_VOTES)) if (cleanId(v) && town.cands.some(x => x.id === c)) town.votes[v] = c;
  if (o.mayor && cleanId(o.mayor.id)) town.mayor = { id: o.mayor.id, name: cleanName(o.mayor.name) || 'Player' };
  return town;
}
export function runFor(town, id, name) {
  if (!cleanId(id)) return false;
  const c = town.cands.find(x => x.id === id);
  if (c) { c.name = cleanName(name) || c.name; return true; }
  if (town.cands.length >= MAX_CANDS) return false;
  town.cands.push({ id, name: cleanName(name) || 'Player' });
  return true;
}
export function castVote(town, voter, cand) {
  if (!cleanId(voter) || !town.cands.some(c => c.id === cand)) return false;
  if (!(voter in town.votes) && Object.keys(town.votes).length >= MAX_VOTES) return false;
  town.votes[voter] = cand;
  return true;
}
export function tally(town) {
  const n = {};
  for (const c of Object.values(town.votes)) n[c] = (n[c] || 0) + 1;
  return town.cands.map((c, i) => ({ id: c.id, name: c.name, n: n[c.id] || 0, i })).sort((a, b) => b.n - a.n || a.i - b.i);
}
// The mayor is whoever leads the vote (the one who ran first wins a tie). No votes, no mayor.
export function electMayor(town) {
  const t = tally(town)[0];
  town.mayor = t && t.n > 0 ? { id: t.id, name: t.name } : null;
  return town.mayor;
}
export const isMayor = (town, id) => !!town.mayor && town.mayor.id === id;
export function nameTown(town, byId, text) {
  const n = cleanTownName(text);
  if (!isMayor(town, byId) || !n) return false;
  town.name = n;
  return true;
}
export const inTown = (town, x, z) => !!town.hall && Math.hypot(x - town.hall[0], z - town.hall[1]) <= TOWN_RADIUS;

// ---------- jobs ----------
export const JOBS = {
  farmer: { name: 'Farmer', icon: '🌾', desc: 'Harvest ripe crops', per: 4 },
  builder: { name: 'Builder', icon: '🧱', desc: 'Place blocks', per: 30 },
  chef: { name: 'Chef', icon: '🍳', desc: 'Cook and bake food', per: 3 },
  miner: { name: 'Miner', icon: '⛏️', desc: 'Dig stone and ores', per: 12 },
  explorer: { name: 'Explorer', icon: '🧭', desc: 'Walk and discover', per: 150 },
};
export const JOB_IDS = Object.keys(JOBS);
export const JOB_DAILY_CAP = 30;
export const cleanJob = j => { const o = obj(j); return { j: JOB_IDS.includes(o.j) ? o.j : '', u: Math.max(0, Math.min(1e6, Number(o.u) || 0)), e: int(o.e, 0, 1e4, 0), d: int(o.d, 0, 1e6, 0) }; };
// How much a stat counts for a job. `ids` = { crops: Set of ripe crop block ids, ores: Map block id -> weight, food: Set of 'craft:id' / 'item:id' stats }.
export function statUnits(job, stat, amount, ids) {
  const a = Math.max(0, Number(amount) || 0);
  switch (job) {
    case 'farmer': return stat.startsWith('mine:') && ids.crops.has(Number(stat.slice(5))) ? a : 0;
    case 'builder': return stat === 'place' ? a : 0;
    case 'chef': return ids.food.has(stat) ? a : 0;
    case 'miner': return stat.startsWith('mine:') ? a * (ids.ores.get(Number(stat.slice(5))) || 0) : 0;
    case 'explorer': return stat === 'walk' ? a : 0;
    default: return 0;
  }
}
// Count work for the job; returns { job, coins } (coins to hand out now, at most 30 a day).
export function earnJob(jobState, units, day) {
  const j = cleanJob(jobState);
  if (j.d !== day) { j.d = day; j.e = 0; }
  if (!j.j || !(units > 0)) return { job: j, coins: 0 };
  j.u += units;
  const per = JOBS[j.j].per;
  let coins = Math.floor(j.u / per);
  j.u -= coins * per;
  coins = Math.max(0, Math.min(coins, JOB_DAILY_CAP - j.e));
  j.e += coins;
  if (j.e >= JOB_DAILY_CAP) j.u = 0;
  return { job: j, coins };
}

// ---------- land claims ----------
export const CLAIM_SIZE = 16, CLAIM_COST = 50, MAX_CLAIMS = 4;
export const claimKey = (x, z) => `${Math.floor(x / CLAIM_SIZE)},${Math.floor(z / CLAIM_SIZE)}`;
export const claimCorner = key => key.split(',').map(n => Number(n) * CLAIM_SIZE);
export function cleanClaims(c) {
  const out = {};
  for (const [k, v] of Object.entries(obj(c)).slice(0, 200)) if (/^-?\d{1,5},-?\d{1,5}$/.test(k) && cleanId(v && v.o)) out[k] = { o: v.o, n: cleanName(v.n) || 'Player' };
  return out;
}
export const claimsOf = (claims, id) => Object.keys(claims).filter(k => claims[k].o === id);
// Buying a plot. `have` = coins. Returns { ok } or { error: 'taken' | 'max' | 'coins' | 'bad' }.
export function buyClaim(claims, x, z, id, name, have) {
  const k = claimKey(x, z);
  if (!cleanId(id)) return { error: 'bad' };
  if (claims[k]) return { error: 'taken', by: claims[k] };
  if (claimsOf(claims, id).length >= MAX_CLAIMS) return { error: 'max' };
  if (!(have >= CLAIM_COST)) return { error: 'coins' };
  claims[k] = { o: id, n: cleanName(name) || 'Player' };
  return { ok: true, key: k, cost: CLAIM_COST };
}
export function releaseClaim(claims, x, z, id) {
  const k = claimKey(x, z);
  if (!claims[k] || claims[k].o !== id) return false;
  delete claims[k];
  return true;
}
// May this player change the block at x, z? Owners, friends and team mates can. Claims are off in Team Battle.
export function canEditClaim(claims, x, z, me, trusted = () => false, battle = false) {
  if (battle) return true;
  const c = claims[claimKey(x, z)];
  return !c || c.o === me || !!trusted(c.o);
}

// ---------- the newspaper ----------
export const NEWS_MAX = 40;
export function addNews(list, day, text) {
  const t = cleanText(String(text || '')).slice(0, 90);
  if (!t) return list;
  if (list.some(n => n.d === day && n.t === t)) return list;
  list.push({ d: int(day, 0, 1e6, 0), t });
  while (list.length > NEWS_MAX) list.shift();
  return list;
}
export const cleanNews = l => arr(l).slice(-NEWS_MAX).map(n => (n && typeof n.t === 'string' ? { d: int(n.d, 0, 1e6, 0), t: cleanText(n.t).slice(0, 90) } : null)).filter(n => n && n.t);
// Kinds of news; the text is made here from a fixed list, so a message from another player can never carry free text.
export const NEWS_KINDS = {
  boss: (who, a) => `${who} beat the ${cleanText(String(a)).replace(/_/g, ' ').slice(0, 24)}!`,
  trophy: (who, a) => `${who} won a trophy: ${cleanText(String(a)).replace(/_/g, ' ').slice(0, 24)}`,
  build: (who, a) => `${who} has placed ${int(a, 0, 1e6, 0)} blocks. New builds are going up!`,
  mayor: (who) => `${who} is the new mayor!`,
  town: (who, a) => `The town is now called ${cleanTownName(String(a))}.`,
  claim: (who) => `${who} bought a plot of land.`,
  museum: (who, a) => `${who} added "${cleanName(String(a))}" to the museum.`,
  festival: (who, a) => `Today is the ${cleanText(String(a)).slice(0, 24)}!`,
  birthday: (who, a) => `${cleanName(String(a))} the pet had a birthday!`,
  quest: (who) => `${who}'s group finished a group quest!`,
  guild: (who, a) => `${who} started the ${cleanGroupName(String(a))} guild.`,
  gift: (who) => `${who} sent a gift to a friend. How kind!`,
  contest: (who, a) => `${who} won the photo contest!`,
};
export const newsText = (kind, who, arg) => (NEWS_KINDS[kind] ? NEWS_KINDS[kind](cleanName(who) || 'Someone', arg) : '');
// Today's paper: today's and yesterday's stories (newest first), or a quiet-day line.
export function paperLines(list, day) {
  const out = list.filter(n => n.d >= day - 1 && n.d <= day).reverse().map(n => ({ d: n.d, t: n.t }));
  return out.length ? out : [{ d: day, t: 'A quiet day. Nothing to report yet.' }];
}

// ---------- festivals, the calendar and the clock ----------
export const YEAR_DAYS = 24, SEASON_LEN = 6;
export const SEASON_LIST = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const FESTIVALS = [
  { id: 'spring', name: 'Spring Fair', icon: '🎡', yd: 3, text: 'Games and prizes at the fair!' },
  { id: 'lantern', name: 'Lantern Festival', icon: '🏮', yd: 9, text: 'Paper lanterns light up the night.' },
  { id: 'harvest', name: 'Harvest Festival', icon: '🌾', yd: 15, text: 'Bring in the harvest and share it.' },
  { id: 'winter', name: 'Winter Feast', icon: '⛄', yd: 21, text: 'A warm feast on the coldest day.' },
];
export const dayInYear = day => ((Math.floor(day) % YEAR_DAYS) + YEAR_DAYS) % YEAR_DAYS;
export const festivalOn = day => FESTIVALS.find(f => f.yd === dayInYear(day)) || null;
export function nextFestival(day) {
  const d = dayInYear(day);
  let best = null;
  for (const f of FESTIVALS) { const in_ = (f.yd - d + YEAR_DAYS) % YEAR_DAYS; if (!best || in_ < best.in) best = { f, in: in_ }; }
  return best;
}
// The calendar page: the year as 4 seasons of 6 days with the festivals marked; `today` is the day count (starts at 0).
export function calendarGrid(day) {
  const yd = dayInYear(day), year = Math.floor(Math.max(0, day) / YEAR_DAYS) + 1;
  return {
    year, today: yd, dayNumber: Math.floor(day) + 1,
    seasons: SEASON_LIST.map((name, s) => ({ name, days: Array.from({ length: SEASON_LEN }, (_, i) => { const d = s * SEASON_LEN + i; return { d, n: i + 1, today: d === yd, fest: FESTIVALS.find(f => f.yd === d) || null }; }) })),
  };
}
export function clockText(dayTime, twentyFour = false) {
  const h = (((dayTime * 24 + 6) % 24) + 24) % 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 5) * 5;
  if (twentyFour) return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
}
export const dayPart = dayTime => { const h = (dayTime * 24 + 6) % 24; return h < 5 ? '🌙' : h < 8 ? '🌅' : h < 17 ? '☀️' : h < 20 ? '🌇' : '🌙'; };
// A small prize for the festival of this day (once a day): coins and an item key.
export function festivalPrize(seed, day, id) {
  const r = hash01(seed, day, id.length * 7);
  const items = { spring: 'candy', lantern: 'paper_lantern', harvest: 'bread', winter: 'cookie' };
  return { coins: 5 + Math.floor(r * 11), item: items[id] || 'apple' };
}

// ---------- pet birthdays ----------
export const BIRTHDAY_EVERY = 12;
export const petKey = (kind, name) => `${String(kind).slice(0, 20)}|${cleanName(String(name || ''))}`;
export const cleanBorn = b => { const out = {}; for (const [k, v] of Object.entries(obj(b)).slice(0, 80)) if (/^[\w ]{1,20}\|.{0,16}$/.test(k)) out[k] = int(v, 0, 1e6, 0); return out; };
// Age in birthdays (1, 2, 3 ...) when today is the pet's birthday, else 0.
export const petBirthday = (born, day) => (day > born && (day - born) % BIRTHDAY_EVERY === 0 ? (day - born) / BIRTHDAY_EVERY : 0);
export const birthdayGift = age => ({ coins: Math.min(30, 3 + age * 2), hat: true });

// ---------- group quests ----------
export const QUESTS = [
  { id: 'mine', cat: 'mine', name: 'Dig together', text: 'Mine blocks together', goal: 150, coins: 25 },
  { id: 'place', cat: 'place', name: 'Build together', text: 'Place blocks together', goal: 200, coins: 25 },
  { id: 'walk', cat: 'walk', name: 'Explore together', text: 'Walk blocks together', goal: 800, coins: 20 },
  { id: 'kill', cat: 'kill', name: 'Monster watch', text: 'Defeat monsters together', goal: 25, coins: 25 },
  { id: 'craft', cat: 'craft', name: 'Craft together', text: 'Craft things together', goal: 40, coins: 20 },
];
export const QUEST_DAYS = 3;
export const questPeriod = day => Math.floor(Math.max(0, day) / QUEST_DAYS);
export const questFor = (code, day) => QUESTS[Math.floor(hash01(code.charCodeAt(0) || 1, code.charCodeAt(1) || 1, code.length + questPeriod(day) * 7) * QUESTS.length) % QUESTS.length];
export const statCategory = stat => (stat.startsWith('mine:') ? 'mine' : stat.startsWith('craft:') ? 'craft' : stat === 'place' ? 'place' : stat === 'walk' ? 'walk' : stat === 'kill:*' ? 'kill' : '');
export const cleanQuestState = q => { const o = obj(q); return { k: typeof o.k === 'string' ? o.k.slice(0, 20) : '', mine: int(o.mine, 0, 1e6, 0), done: !!o.done, others: {} }; };
export const questKey = (code, day) => `${code}${questPeriod(day)}`;
export const questTotal = (q, goal) => Math.min(goal * 2, q.mine + Object.values(q.others).reduce((a, b) => a + b, 0));
export function noteOther(q, fid, n) { if (!cleanId(fid) || (!(fid in q.others) && Object.keys(q.others).length >= 8)) return; q.others[fid] = int(n, 0, 1e6, 0); }

// ---------- museum ----------
export const SNAP_W = 9, SNAP_H = 8, SNAP_D = 9, MUSEUM_MAX = 12;
// `read(dx, dy, dz)` gives the block id at an offset from the plinth (dx and dz from -4 to 4, dy from 1 to 8). Run-length packed.
export function takeSnapshot(read) {
  const flat = [];
  for (let y = 1; y <= SNAP_H; y++) for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) flat.push(Math.max(0, Math.floor(read(x, y, z)) || 0));
  const rle = [];
  let blocks = 0;
  for (const v of flat) { if (v) blocks++; if (rle.length && rle[rle.length - 2] === v && rle[rle.length - 1] < 9999) rle[rle.length - 1]++; else rle.push(v, 1); }
  return { r: rle, c: blocks };
}
export function unpackSnapshot(s) {
  const out = [];
  if (!s || !Array.isArray(s.r)) return null;
  for (let i = 0; i + 1 < s.r.length && out.length <= SNAP_W * SNAP_H * SNAP_D; i += 2) for (let k = 0; k < s.r[i + 1] && out.length <= SNAP_W * SNAP_H * SNAP_D; k++) out.push(s.r[i]);
  return out.length === SNAP_W * SNAP_H * SNAP_D ? out : null;
}
export function cleanSnapshot(o) {
  const s = obj(o);
  const r = arr(s.r).slice(0, 1200).map(v => int(v, 0, 9999, 0));
  const e = { r, c: int(s.c, 0, 1e5, 0), n: cleanName(String(s.n || '')) || 'My build', d: int(s.d, 0, 1e6, 0), o: cleanName(String(s.o || '')) };
  return unpackSnapshot(e) ? e : null;
}
// The front view of a snapshot: for each column the first block seen looking along the build, as rows from the top: [[id x 9] x 8].
export function frontView(snap) {
  const cells = unpackSnapshot(snap);
  if (!cells) return null;
  const rows = [];
  for (let y = SNAP_H - 1; y >= 0; y--) {
    const row = [];
    for (let x = 0; x < SNAP_W; x++) {
      let id = 0;
      for (let z = SNAP_D - 1; z >= 0 && !id; z--) id = cells[x + z * SNAP_W + y * SNAP_W * SNAP_D];
      row.push(id);
    }
    rows.push(row);
  }
  return rows;
}
export const cleanMuseum = m => arr(m).slice(0, MUSEUM_MAX).map(cleanSnapshot).filter(Boolean);

// ---------- map codes ----------
export const MAP_CELLS = 128 * 128;
// A map as text: 'MCM1.' + base64 of [ox, oz as 32-bit numbers] and run-length pairs of [value, run 1..255].
export function encodeMap(m) {
  if (!m || !m.cells || m.cells.length !== MAP_CELLS) return '';
  const bytes = [];
  for (const v of [m.ox | 0, m.oz | 0]) bytes.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
  const c = m.cells;
  for (let i = 0; i < c.length;) { let j = i; while (j < c.length && c[j] === c[i] && j - i < 255) j++; bytes.push(c[i] & 255, j - i); i = j; }
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.slice(i, i + 8192));
  return `MCM1.${btoa(s)}`;
}
export function decodeMap(text) {
  if (typeof text !== 'string') return null;
  const m = /^MCM1\.([A-Za-z0-9+/=]+)$/.exec(text.trim());
  if (!m || m[1].length > 60000) return null;
  let raw;
  try { raw = atob(m[1]); } catch { return null; }
  if (raw.length < 10) return null;
  const b = i => raw.charCodeAt(i);
  const n32 = i => ((b(i) << 24) | (b(i + 1) << 16) | (b(i + 2) << 8) | b(i + 3)) | 0;
  const ox = n32(0), oz = n32(4);
  if (Math.abs(ox) > 1e6 || Math.abs(oz) > 1e6) return null;
  const cells = new Uint8Array(MAP_CELLS);
  let k = 0;
  for (let i = 8; i + 1 < raw.length; i += 2) { const run = b(i + 1); if (!run || k + run > MAP_CELLS) return null; cells.fill(b(i), k, k + run); k += run; }
  return k === MAP_CELLS ? { ox, oz, cells } : null;
}

// ---------- photo contest ----------
export const THUMB_MAX = 760;                       // characters of a thumbnail inside a message
export const cleanThumb = t => (typeof t === 'string' && t.length <= THUMB_MAX && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(t) ? t : '');
export function photoTally(entries, votes) {
  const n = {};
  for (const [voter, e] of Object.entries(votes)) if (voter !== e && entries.some(x => x.id === e)) n[e] = (n[e] || 0) + 1;
  return entries.map((e, i) => ({ ...e, n: n[e.id] || 0, i })).sort((a, b) => b.n - a.n || a.i - b.i);
}

// ---------- guild ----------
export const cleanGuild = g => { const o = obj(g); return { s: 1, g: cleanCode(o.g), n: cleanGroupName(o.n), c: int(o.c, 0, 3, 0), o: cleanId(o.o) }; };

// ---------- the whole saved state ----------
export function newState() {
  return { bank: newBank(0), town: cleanTown({}), job: cleanJob({}), claims: {}, news: [], born: {}, fest: -1, gq: cleanQuestState({}), museum: [], vis: 0, hud: { clock: false, h24: false }, k: {} };
}
export function cleanState(o) {
  const s = obj(o);
  const k = {};
  for (const key of ['gift', 'care', 'share', 'letter']) k[key] = int(obj(s.k)[key], 0, 1e6, 0);
  return {
    bank: cleanBank(s.bank), town: cleanTown(s.town), job: cleanJob(s.job), claims: cleanClaims(s.claims), news: cleanNews(s.news), born: cleanBorn(s.born),
    fest: int(s.fest, -1, 1e6, -1), gq: cleanQuestState(s.gq), museum: cleanMuseum(s.museum), vis: int(s.vis, 0, 1e6, 0),
    hud: { clock: !!obj(s.hud).clock, h24: !!obj(s.hud).h24 }, k,
  };
}
// Neighbours: a villager drops by every few days when you have a home (a Mailbox or a bed). Returns a visit or null.
export function neighbourVisit(seed, day, lastVisit, hasHome) {
  if (!hasHome || day - lastVisit < 3) return null;
  if (hash01(seed, day, 31) > 0.5) return null;
  const gifts = [['bread', 2], ['apple', 3], ['carrot', 4], ['coins', 6], ['wheat', 5]];
  const g = gifts[Math.floor(hash01(seed, day, 32) * gifts.length)];
  const swap = hash01(seed, day, 33) < 0.4 ? { want: ['wheat', 4], give: ['coins', 12] } : null;
  return { name: VILLAGER_NAMES[Math.floor(hash01(seed, day, 34) * VILLAGER_NAMES.length)], gift: g, swap };
}
