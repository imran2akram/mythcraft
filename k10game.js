// K10 Social and world at play time (rules are in k10logic.js, ids and textures in k10blocks.js, screens in k10ui.js).
// Mailbox, Shop Counter, Bank, Town Hall (mayor, jobs, festivals), Land Claims, Guild Hall (group quests), Museum Plinth,
// Newspaper, calendar and clock, pet birthdays, neighbours, map codes and the photo contest.
// State lives in `S` (saved as the world save field `k10`; multiplayer worlds keep it in localStorage per world) and the
// mail in localStorage (letters belong to the device, not to a world).
import { B } from './blocks.js';
import { I } from './items.js';
import { getBlock, getData, dataEntries } from './world.js';
import { K10_B, K10_I, BANNER_IDS, isK10 } from './k10blocks.js';
import * as L from './k10logic.js';
import * as UI from './k10ui.js';
import * as Friends from './friendsui.js';
import { ACHIEVEMENTS } from './social.js';
import { editHooks } from './modes.js';
import { trophyHooks } from './shop.js';
import { getMap, putMap, newMapId } from './maps.js';
import { loadAlbum } from './gadgets.js';

let c = null;                                  // what main.js gives us (see init)
let S = L.newState();
let mail = { in: [], out: [] };
let key = '', mp = false, lastDay = -1, hudEl = null;
let tHud = 0, tMp = 0, tSave = 0, tQuest = 0, tFx = 0, tVote = 0, lastSent = -1, lastToast = 0, placedMark = 0, lanterns = 0, lanternDay = -1;
const MAIL_KEY = 'blockRealms.k10mail';
const store = () => { try { return window.localStorage; } catch (e) { return null; } };
const readJson = (k, d) => { try { const s = store(); const v = s && s.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const writeJson = (k, v) => { try { const s = store(); if (s) s.setItem(k, JSON.stringify(v)); } catch (e) { /* full or blocked: forget */ } };
const myId = () => Friends.myId() || '';
const day = () => (c ? Math.floor(c.day()) : 0);

// ---------- registration (runs when the file loads) ----------
const KIND_ACH = [
  { id: 'k10gift', icon: '🎁', name: 'Kind Giver', desc: 'Send 3 gifts to friends', stat: 'k10:gift', goal: 3 },
  { id: 'k10care', icon: '🩹', name: 'Caring Friend', desc: 'Send 3 get-well letters', stat: 'k10:care', goal: 3 },
  { id: 'k10letter', icon: '💌', name: 'Pen Pal', desc: 'Write 10 letters', stat: 'k10:letter', goal: 10 },
  { id: 'k10share', icon: '🤝', name: 'Helping Hand', desc: 'Share 5 free gifts or finish a group quest', stat: 'k10:share', goal: 5 },
];
for (const a of KIND_ACH) if (!ACHIEVEMENTS.some(x => x.id === a.id)) ACHIEVEMENTS.push(a);
// Land claims: others cannot change blocks in your plot (not during Team Battle).
editHooks.push((x, y, z) => allowEdit(x, z));
trophyHooks.push((kind, key) => { if (kind !== 'boss') event('trophy', key); });

const isFriend = id => Friends.isFriend(id);
const trusted = owner => {
  if (isFriend(owner)) return true;
  const ps = c ? c.players() : [], g = Friends.group(), me = ps.find(p => p.isMe), o = ps.find(p => p.fid === owner);
  if (o && g && o.gc === g.code) return true;
  return !!(o && o.tm && me && o.tm === me.tm);
};
function allowEdit(x, z) {
  if (!c || c.battle()) return true;
  const ok = L.canEditClaim(S.claims, x, z, myId(), trusted, false);
  if (!ok && Date.now() - lastToast > 2500) { lastToast = Date.now(); const cl = S.claims[L.claimKey(x, z)]; c.toast('🏡 Private plot', `This land belongs to ${cl ? cl.n : 'someone'}. Only they, their friends and their team can build here.`); }
  return ok;
}

// ---------- start, save, stop ----------
export function init(context) { c = context; }
export function load(world, saved) {
  mp = !!(world && world.multiplayer);
  key = `blockRealms.k10.${world ? world.id : 'x'}`;
  S = L.cleanState(saved || (mp ? readJson(key, null) : null));
  const m = readJson(MAIL_KEY, {});
  mail = { in: (Array.isArray(m.in) ? m.in : []).map(L.cleanLetter).filter(Boolean).slice(-L.INBOX_MAX), out: (Array.isArray(m.out) ? m.out : []).map(L.cleanLetter).filter(Boolean).slice(-L.OUTBOX_MAX) };
  lastDay = day();
  placedMark = 0; lanterns = 0; PC.entries = []; PC.votes = {};
  makeHud();
  if (S.bank.c > 0) { const r = L.applyInterest(S.bank, lastDay); S.bank = r.bank; if (r.earned) c.toast('🏦 Bank', `Your savings earned ${r.earned} coins of interest!`); }
}
export const exportState = () => JSON.parse(JSON.stringify(S));
function persist() {
  saveMail();
  if (mp && key) writeJson(key, S);
}
function saveMail() { writeJson(MAIL_KEY, { in: mail.in, out: mail.out }); }
export function reset() {
  if (key) persist();
  S = L.newState(); mail = { in: [], out: [] }; key = ''; lastDay = -1;
  if (hudEl) { hudEl.remove(); hudEl = null; }
  UI.close();
}

// ---------- the HUD line: clock, town, plot, festival, quest ----------
function makeHud() {
  if (hudEl) hudEl.remove();
  hudEl = document.createElement('div');
  hudEl.id = 'k10Hud';
  hudEl.style.cssText = "position:fixed;left:50%;top:4px;transform:translateX(-50%);z-index:19;pointer-events:none;font:10px 'Press Start 2P',monospace;color:#fff;text-shadow:1px 1px 0 #000,0 0 4px #000;text-align:center;line-height:1.6;max-width:90vw";
  (document.getElementById('hud') || document.body).appendChild(hudEl);
}
function hudText(p) {
  const out = [];
  if (S.hud.clock) out.push(`${L.dayPart(c.dayTime())} ${L.clockText(c.dayTime(), S.hud.h24)} · Day ${day() + 1}`);
  const f = L.festivalOn(day());
  if (f) out.push(`${f.icon} ${f.name}!`);
  if (L.inTown(S.town, p.x, p.z)) out.push(`🏛️ ${S.town.name || 'Our Town'}${S.town.mayor ? ` · Mayor ${S.town.mayor.name}` : ''}`);
  const cl = S.claims[L.claimKey(p.x, p.z)];
  if (cl) out.push(`🏡 ${cl.o === myId() ? 'Your plot' : `${cl.n}'s plot`}`);
  const q = activeQuest();
  if (q && S.gq.mine > 0 && !S.gq.done) out.push(`📜 ${q.quest.name}: ${q.total}/${q.quest.goal}`);
  return out.join('   ');
}

// ---------- placing and using blocks ----------
export function placed(x, y, z, id) {
  if (!c || !isK10(id)) return;
  const me = myId(), name = c.name();
  if (id === K10_B.SHOP_COUNTER) c.setData(x, y, z, { s: 1, o: me, on: name, st: [], e: 0 });
  else if (id === K10_B.MAILBOX || id === K10_B.BANK) c.setData(x, y, z, { s: 1 });
  else if (id === K10_B.TOWN_HALL) { c.setData(x, y, z, { s: 1 }); if (!S.town.hall) { S.town.hall = [x, z]; c.toast('🏛️ Town Hall', 'Your town starts here. Vote for a mayor on the Town Hall!'); } }
  else if (id === K10_B.GUILD_HALL) c.setData(x, y, z, { s: 1, g: '', n: '', c: 0, o: me });
  else if (id === K10_B.PAPER_LANTERN) {
    const f = L.festivalOn(day());
    if (lanternDay !== day()) { lanternDay = day(); lanterns = 0; }
    if (f && f.id === 'lantern' && lanterns < 5) { lanterns++; c.giveCoins(2, 'a festival lantern'); }
  }
}
export const cleanData = (id, d) => {
  if (id === K10_B.SHOP_COUNTER) return L.cleanShop(d);
  if (id === K10_B.GUILD_HALL) return L.cleanGuild(d);
  return isK10(id) ? { s: 1 } : null;
};

const A = () => api;
// Right click on one of our blocks. Returns true when it did something.
export function use(hit, id, held, sneak) {
  if (!c || !isK10(id)) return false;
  const pos = [hit.x, hit.y, hit.z];
  if (id === K10_B.MAILBOX) UI.mailbox(A());
  else if (id === K10_B.SHOP_COUNTER) UI.shop(A(), pos);
  else if (id === K10_B.BANK) UI.bank(A());
  else if (id === K10_B.TOWN_HALL) UI.hall(A());
  else if (id === K10_B.LAND_CLAIM) UI.claim(A(), pos);
  else if (id === K10_B.GUILD_HALL) UI.guild(A(), pos);
  else if (id === K10_B.MUSEUM_PLINTH) UI.museum(A(), pos);
  else if (BANNER_IDS.includes(id)) c.toast('🚩 Guild banner', S.gq.k ? 'Your guild is proud!' : 'Hang banners at your Guild Hall.');
  else return false;
  return true;
}
// Holding an item and right clicking (anywhere).
export function useHeld(held) {
  if (!c || held !== K10_I.NEWSPAPER) return false;
  UI.paper(A());
  return true;
}

// ---------- chat commands: /mapcode [code] and /calendar ----------
export function chatCommand(text) {
  const m = /^\/(mapcode|calendar|clock|paper)\b\s*(.*)$/i.exec(text);
  if (!m || !c) return null;
  const w = m[1].toLowerCase();
  if (w === 'calendar') { UI.calendar(A()); return ['📅 Calendar']; }
  if (w === 'paper') { UI.paper(A()); return ['📰 Newspaper']; }
  if (w === 'clock') { toggleClock(); return [`🕒 Clock ${S.hud.clock ? 'on' : 'off'}`]; }
  if (!m[2].trim()) { UI.mapCode(A()); return ['🗺️ Map codes']; }
  const r = importMapCode(m[2].trim());
  return [r.ok ? '🗺️ A new map is in your bag.' : `🗺️ ${r.error}`];
}

// ---------- every frame ----------
export function update(dt, o = {}) {
  if (!c || !hudEl) return;
  const p = c.pos();
  tHud += dt; tMp += dt; tSave += dt; tQuest += dt; tFx += dt; tVote += dt;
  if (tHud > 0.5) { tHud = 0; const t = hudText(p); if (hudEl.textContent !== t) hudEl.textContent = t; }
  const d = day();
  if (d !== lastDay) { const prev = lastDay; lastDay = d; if (prev >= 0 && d > prev) onNewDay(d); }
  if (tFx > 3) { tFx = 0; festivalFx(p, o); }
  if (tQuest > 1) { tQuest = 0; questTick(); }
  if (tMp > 5) { tMp = 0; mpTick(); }
  if (tVote > 60) { tVote = 0; rebroadcast(); }
  if (tSave > 20) { tSave = 0; persist(); }
}

function festivalFx(p, o) {
  const f = L.festivalOn(day());
  if (!f || (o.dim && o.dim !== 'overworld')) return;
  const col = { spring: 0xff9ad0, lantern: 0xff7a3a, harvest: 0xf0c030, winter: 0xdff4ff }[f.id];
  for (let i = 0; i < 2; i++) c.burst(p.x + (Math.random() - 0.5) * 8, p.y + 2.5 + Math.random() * 2, p.z + (Math.random() - 0.5) * 8, 6, col, 1.5, 1.2);
}

// ---------- a new day ----------
function onNewDay(d) {
  const r = L.applyInterest(S.bank, d);
  S.bank = r.bank;
  if (r.earned) c.toast('🏦 Bank', `Your savings earned ${r.earned} coins of interest.`);
  const f = L.festivalOn(d);
  if (f) { c.toast(`${f.icon} ${f.name}`, `${f.text} Visit the Town Hall for a festival prize.`); news('festival', f.name); }
  birthdays(d);
  villagerReplies(d);
  neighbours(d);
  shopSales(d);
  const pc = PC.entries.length > 1 ? L.photoTally(PC.entries, PC.votes)[0] : null;
  if (pc && pc.n > 0) { c.toast('📸 Photo contest', `${pc.name} won with ${pc.n} votes!`); news('contest', pc.name, pc.name); }
  PC.entries = []; PC.votes = {};
  persist();
}
function birthdays(d) {
  for (const p of c.pets()) {
    const rec = p.rec;
    if (!rec || !rec.tamed) continue;
    const k = L.petKey(rec.kind, rec.name);
    if (!(k in S.born)) { S.born[k] = d; continue; }
    const age = L.petBirthday(S.born[k], d);
    if (!age) continue;
    const g = L.birthdayGift(age);
    c.giveItem(K10_I.PARTY_HAT, 1);
    c.giveCoins(g.coins);
    c.toast(`🎂 ${rec.name}'s birthday!`, `Party hat and ${g.coins} coins for the party. Happy birthday, ${rec.name}!`);
    c.burst(p.pos.x, p.pos.y + 1, p.pos.z, 24, 0xff5fa8, 3, 1.5);
    news('birthday', rec.name, rec.name);
  }
}
function hasHome() {
  if (c.bed()) return true;
  return dataEntries().some(([x, y, z]) => getBlock(x, y, z) === K10_B.MAILBOX);
}
function neighbours(d) {
  const v = L.neighbourVisit(c.seed(), d, S.vis, hasHome());
  if (!v) return;
  S.vis = d;
  const l = { id: `n${d}${Math.floor(Math.random() * 99)}`, f: '', fn: v.name, to: myId(), p: 5, t: 'I dropped by your home. Thank you for being a good neighbour!', d, vr: 1 };
  const gift = itemForKey(v.gift[0]);
  if (v.gift[0] === 'coins') l.gc = v.gift[1]; else if (gift) l.g = { id: gift, n: v.gift[1] };
  if (v.swap) l.sw = { n: v.swap.want[1], c: v.swap.give[1] };
  L.pushLetter(mail.in, L.cleanLetter(l));
  saveMail();
  c.toast('🏡 A neighbour visited', `${v.name} left you a note and a gift. Check your Mailbox!`);
}
function villagerReplies(d) {
  const keep = [];
  for (const l of mail.out) {
    if (!l.v || l.d >= d) { keep.push(l); continue; }
    const r = L.villagerReply(c.seed(), d, l.v, l);
    const re = { id: `v${d}${Math.floor(Math.random() * 999)}`, f: '', fn: l.v, to: myId(), p: 0, t: r.say, d, vr: 1 };
    if (r.gift) { if (r.gift[0] === 'coins') re.gc = r.gift[1]; else re.g = { id: itemForKey(r.gift[0]), n: r.gift[1] }; }
    L.pushLetter(mail.in, L.cleanLetter(re));
    c.toast(`💌 ${l.v} wrote back`, 'A letter is in your Mailbox.');
  }
  mail.out = keep;
  saveMail();
}
// While you are away, villagers buy cheap things from your Shop Counters (at most one item per shop a day).
function shopSales(d) {
  let sold = 0, earned = 0;
  for (const [x, y, z, data] of dataEntries()) {
    if (getBlock(x, y, z) !== K10_B.SHOP_COUNTER) continue;
    const s = L.cleanShop(data);
    if (s.o !== myId() || !s.st.length) continue;
    const idx = s.st.reduce((b, e, i) => (e.p < s.st[b].p ? i : b), 0), e = s.st[idx];
    const chance = e.p <= 30 ? 0.7 : e.p <= 100 ? 0.3 : 0.05;
    if (L.hash01(c.seed(), d, x * 7 + z) > chance) continue;
    const r = L.buyFrom(s, idx, e.p);
    if (r.shop) { c.setData(x, y, z, r.shop); sold++; earned += r.price; }
  }
  if (sold) c.toast('🏪 Your shop', `A villager bought ${sold} thing${sold > 1 ? 's' : ''}. ${earned} coins are waiting on the counter.`);
}

// ---------- items by key ----------
function itemForKey(k) {
  return { bread: I.BREAD, apple: I.APPLE, carrot: I.CARROT, wheat: I.WHEAT, candy: I.APPLE, cookie: I.BREAD, paper_lantern: K10_B.PAPER_LANTERN, hat: K10_I.PARTY_HAT }[k] || I.APPLE;
}

// ---------- news ----------
function news(kind, who, arg, share = true) {
  const t = L.newsText(kind, who || c.name(), arg);
  if (t) L.addNews(S.news, day(), t);
  if (share && c.mpActive() && ['boss', 'trophy', 'build', 'mayor', 'claim', 'guild', 'gift', 'quest'].includes(kind)) c.send({ k: 'k10n', e: kind, a: typeof arg === 'string' ? arg.slice(0, 24) : arg });
}
// Events from main.js: 'boss' (mob key), 'trophy' (key).
export function event(kind, arg) { if (c && (kind === 'boss' || kind === 'trophy')) news(kind, c.name(), arg); }

// ---------- jobs and group quests: count what the player does ----------
let IDS = null;
function ids() {
  if (IDS) return IDS;
  const crops = new Set([B.WHEAT_3, B.CARROT_3, B.POTATO_3].filter(Boolean));
  const ores = new Map();
  for (const [k, w] of [['STONE', 1], ['COAL', 3], ['IRON', 4], ['DIAMOND', 8], ['GOLD_ORE', 5], ['COPPER_ORE', 3], ['EMERALD_ORE', 8], ['QUARTZ_ORE', 3], ['DEEPSLATE', 1]]) if (B[k]) ores.set(B[k], w);
  const food = new Set();
  for (const k of ['BREAD', 'BAKED_POTATO', 'COOKED_BEEF', 'COOKED_PORK', 'COOKED_CHICKEN', 'COOKED_MUTTON', 'COOKED_FISH']) if (I[k]) { food.add(`craft:${I[k]}`); food.add(`item:${I[k]}`); }
  if (B.BIRTHDAY_CAKE) food.add(`craft:${B.BIRTHDAY_CAKE}`);
  IDS = { crops, ores, food };
  return IDS;
}
export function onStat(stat, amount = 1) {
  if (!c || typeof stat !== 'string') return;
  if (S.job.j) {
    const u = L.statUnits(S.job.j, stat, amount, ids());
    if (u > 0) { const r = L.earnJob(S.job, u, day()); S.job = r.job; if (r.coins) c.giveCoins(r.coins); }
  }
  const q = activeQuest();
  if (q && q.quest.cat === L.statCategory(stat) && !S.gq.done) { S.gq.mine += Math.max(0, Number(amount) || 0); }
  if (stat === 'place' && S.job.j !== 'builder') { placedMark += amount; if (placedMark >= 300) { placedMark = 0; news('build', c.name(), 300); } }
}
const questCode = () => { const g = Friends.group(); return g ? g.code : 'SOLO'; };
function activeQuest() {
  if (!c) return null;
  const code = questCode(), k = L.questKey(code, day());
  if (S.gq.k !== k) S.gq = { k, mine: 0, done: false, others: {} };
  const quest = L.questFor(code, day());
  return { quest, code, key: k, total: L.questTotal(S.gq, quest.goal) };
}
function questTick() {
  const q = activeQuest();
  if (!q) return;
  if (!S.gq.done && q.total >= q.quest.goal) {
    S.gq.done = true;
    c.giveCoins(q.quest.coins, `group quest: ${q.quest.name}`);
    c.toast('📜 Group quest done!', `${q.quest.name}: everyone gets ${q.quest.coins} coins.`);
    c.record('k10:share', 5);
    news('quest', c.name());
  }
  if (c.mpActive() && S.gq.mine !== lastSent && q.code !== 'SOLO') { lastSent = S.gq.mine; c.send({ k: 'k10q', c: q.code, q: q.key, n: S.gq.mine }); }
}

// ---------- multiplayer messages (gm kinds k10m, k10v, k10t, k10c, k10n, k10q, k10p, k10pv) ----------
const PC = { entries: [], votes: {} };           // photo contest: entries { id, name, th }, votes { voter: entry }
export function onGame(d, peer) {
  if (!c || !d || typeof d.k !== 'string' || !d.k.startsWith('k10')) return false;
  const p = c.players().find(o => o.peer === peer);
  const sid = p && !p.isMe ? p.fid : '';
  if (!sid || Friends.isBlocked(sid)) return true;
  const who = p.name;
  switch (d.k) {
    case 'k10m': {
      const l = L.acceptLetter(d.l, sid, myId(), c.safety(), isFriend, Friends.isBlocked);
      if (l && L.pushLetter(mail.in, l)) { saveMail(); c.toast('💌 You have mail!', `A letter from ${l.fn} is in your Mailbox.`); }
      break;
    }
    case 'k10v': {
      if (d.c === 'run') L.runFor(S.town, sid, who);          // a candidate says so
      else L.castVote(S.town, sid, typeof d.c === 'string' ? d.c : '');     // a vote (ignored when the candidate is not known yet)
      const before = S.town.mayor && S.town.mayor.id;
      L.electMayor(S.town);
      if (S.town.mayor && S.town.mayor.id !== before) { c.chat(`🏛️ ${S.town.mayor.name} is the mayor!`); news('mayor', S.town.mayor.name, '', false); }
      break;
    }
    case 'k10t': {
      if (L.isMayor(S.town, sid) && L.nameTown(S.town, sid, d.n)) { c.chat(`🏛️ The town is now called ${S.town.name}.`); if (Array.isArray(d.h) && !S.town.hall) S.town.hall = L.cleanTown({ hall: d.h }).hall; }
      break;
    }
    case 'k10c': {
      const k = typeof d.q === 'string' ? d.q : '';
      if (!/^-?\d{1,5},-?\d{1,5}$/.test(k)) break;
      const [x, z] = L.claimCorner(k);
      if (d.a === 'c') { if (!S.claims[k] && L.claimsOf(S.claims, sid).length < L.MAX_CLAIMS) S.claims[k] = { o: sid, n: who }; }
      else if (d.a === 'r') L.releaseClaim(S.claims, x, z, sid);
      break;
    }
    case 'k10n': {
      const t = L.newsText(typeof d.e === 'string' && ['boss', 'trophy', 'build', 'mayor', 'claim', 'guild', 'gift', 'quest'].includes(d.e) ? d.e : '', who, d.a);
      if (t) L.addNews(S.news, day(), t);
      break;
    }
    case 'k10q': {
      const code = questCode(), q = activeQuest();
      if (q && d.c === code && d.q === q.key && p.gc === code) L.noteOther(S.gq, sid, d.n);
      break;
    }
    case 'k10p': {
      if (!PC.entries.some(e => e.id === sid)) PC.entries.push({ id: sid, name: who, th: L.cleanThumb(d.th) });
      UI.refresh();
      break;
    }
    case 'k10pv': {
      if (PC.entries.some(e => e.id === d.e)) PC.votes[sid] = d.e;
      UI.refresh();
      break;
    }
    default: break;
  }
  return true;
}
// Every 5 seconds: deliver waiting letters to friends who are here now.
function mpTick() {
  if (!c.mpActive() || !mail.out.length) return;
  const here = c.players().filter(p => !p.isMe && p.fid).map(p => p.fid);
  const left = [];
  for (const l of mail.out) {
    if (!l.v && l.to && here.includes(l.to) && isFriend(l.to)) c.send({ k: 'k10m', l });
    else left.push(l);
  }
  if (left.length !== mail.out.length) { mail.out = left; saveMail(); }
}
function rebroadcast() {
  if (!c.mpActive()) return;
  const me = myId();
  if (S.town.cands.some(x => x.id === me)) c.send({ k: 'k10v', c: 'run' });
  if (S.town.votes[me]) c.send({ k: 'k10v', c: S.town.votes[me] });
  if (L.isMayor(S.town, me) && S.town.name) c.send({ k: 'k10t', n: S.town.name, ...(S.town.hall ? { h: S.town.hall } : {}) });
}

// ---------- actions the screens call ----------
function takeFromHeld(n) {
  const st = c.held();
  if (!st || Object.keys(st).some(k => k !== 'id' && k !== 'count')) return null;
  const take = Math.min(n, st.count);
  c.takeHeld(take);
  return { id: st.id, n: take };
}
function toggleClock() { S.hud.clock = !S.hud.clock; }
function importMapCode(text) {
  const m = L.decodeMap(text);
  if (!m) return { error: 'That map code does not look right.' };
  const id = newMapId();
  putMap(id, m);
  c.giveItem(I.MAP, 1, { mid: id });
  return { ok: true };
}

const api = {
  get c() { return c; }, get S() { return S; }, get mail() { return mail; }, get mp() { return c.mpActive(); },
  me: () => myId(), name: () => c.name(), day, dayTime: () => c.dayTime(), seed: () => c.seed(),
  coins: () => c.coins(), toast: (a, b) => c.toast(a, b), pause: () => c.pause(), safety: () => c.safety(),
  friends: () => Friends.friendList(), isFriend,
  here: () => c.players().filter(p => !p.isMe && p.fid).map(p => p.fid),
  held: () => c.held(), toggleClock, persist, fest: () => L.festivalOn(day()),
  // letters
  send(o) {
    const g = o.gift ? takeFromHeld(L.GIFT_MAX) : null;
    if (o.gift && !g) return { error: 'Hold a plain item to send it as a gift.' };
    if (mail.out.length >= L.OUTBOX_MAX) return { error: 'Your outbox is full. Wait until your friends are online.' };
    const l = L.makeLetter({ f: myId(), fn: c.name(), to: o.to, v: o.v, p: o.p, t: o.t, g: g ? { id: g.id, n: g.n } : null }, c.safety(), day());
    if (!l.to && !l.v) return { error: 'Pick who to write to.' };
    if (l.to && !isFriend(l.to)) return { error: 'You can only write to friends.' };
    if (l.v && g) { c.giveItem(g.id, g.n); return { error: 'Villagers do not take gifts yet.' }; }
    const present = l.to && c.mpActive() && api.here().includes(l.to);
    if (present) c.send({ k: 'k10m', l }); else mail.out.push(l);
    saveMail();
    c.record('k10:letter');
    if (l.p === 3) c.record('k10:care');
    if (g) { c.record('k10:gift'); news('gift', c.name()); }
    return { ok: true, sent: !!present };
  },
  claimLetter(id) {
    const l = mail.in.find(x => x.id === id);
    if (!l) return;
    if (l.g) { c.giveItem(l.g.id, l.g.n); delete l.g; }
    if (l.gc) { c.giveCoins(l.gc); delete l.gc; }
    saveMail();
  },
  tradeLetter(id) {
    const l = mail.in.find(x => x.id === id);
    if (!l || !l.sw) return false;
    if (c.count(I.WHEAT) < l.sw.n) { c.toast('🌾 Trade', `You need ${l.sw.n} Wheat.`); return false; }
    c.take(I.WHEAT, l.sw.n); c.giveCoins(l.sw.c); delete l.sw; saveMail();
    return true;
  },
  deleteLetter(id) { mail.in = mail.in.filter(x => x.id !== id); saveMail(); },
  villagers: () => [0, 1, 2, 3].map(i => L.villagerName(c.seed(), i)).filter((n, i, a) => a.indexOf(n) === i),
  // shop
  shopData: pos => L.cleanShop(getData(...pos)),
  shopSet: (pos, d) => c.setData(pos[0], pos[1], pos[2], d),
  stock(pos, n, price) {
    const st = c.held();
    if (!st || Object.keys(st).some(k => k !== 'id' && k !== 'count')) return { error: 'Hold a plain item to put it on the shelf.' };
    const d = api.shopData(pos), take = Math.min(Math.max(1, n | 0), st.count);
    const s = L.stockItem(d, st.id, take, price);
    if (!s) return { error: 'The shelf is full.' };
    c.takeHeld(take); api.shopSet(pos, s);
    if (price === 0) c.record('k10:share', 1);
    return { ok: true };
  },
  buy(pos, idx) {
    const d = api.shopData(pos), r = L.buyFrom(d, idx, c.coins());
    if (r.error) return r;
    if (r.price > 0 && !c.spendCoins(r.price)) return { error: 'coins' };
    c.giveItem(r.item, 1);
    api.shopSet(pos, r.shop);
    return { ok: true, price: r.price };
  },
  takeBack(pos, idx) {
    const r = L.takeBack(api.shopData(pos), idx);
    if (!r) return;
    c.giveItem(r.item, r.n); api.shopSet(pos, r.shop);
  },
  collect(pos) { const d = api.shopData(pos); if (d.e > 0) { c.giveCoins(d.e); d.e = 0; api.shopSet(pos, d); } },
  // bank
  bankDeposit(n) { const r = L.deposit(S.bank, c.coins(), n); if (r.moved && c.spendCoins(r.moved)) S.bank = r.bank; else r.moved = 0; return r.moved; },
  bankWithdraw(n) { const r = L.withdraw(S.bank, n); if (r.moved) { S.bank = r.bank; c.giveCoins(r.moved); } return r.moved; },
  // town
  runFor() { L.runFor(S.town, myId(), c.name()); if (c.mpActive()) c.send({ k: 'k10v', c: 'run' }); },
  vote(candId) {
    if (!L.castVote(S.town, myId(), candId)) return false;
    const before = S.town.mayor && S.town.mayor.id;
    L.electMayor(S.town);
    if (c.mpActive()) c.send({ k: 'k10v', c: candId });
    if (S.town.mayor && S.town.mayor.id !== before) { c.chat(`🏛️ ${S.town.mayor.name} is the mayor!`); news('mayor', S.town.mayor.name, '', false); }
    return true;
  },
  nameTown(text) {
    if (!L.nameTown(S.town, myId(), text)) return false;
    if (c.mpActive()) c.send({ k: 'k10t', n: S.town.name, ...(S.town.hall ? { h: S.town.hall } : {}) });
    news('town', c.name(), S.town.name);
    return true;
  },
  setJob(j) { if (L.JOB_IDS.includes(j) || j === '') { S.job = L.cleanJob({ j, d: day() }); } },
  festivalPrize() {
    const f = L.festivalOn(day());
    if (!f) return { error: 'There is no festival today.' };
    if (S.fest === day()) return { error: 'You already got today\'s prize.' };
    const p = L.festivalPrize(c.seed(), day(), f.id);
    S.fest = day(); c.giveCoins(p.coins); c.giveItem(itemForKey(p.item), 1);
    return { ok: true, p, f };
  },
  paper() { c.giveItem(K10_I.NEWSPAPER, 1); },
  news: () => L.paperLines(S.news, day()),
  // claims
  claimAt: pos => S.claims[L.claimKey(pos[0], pos[2])] || null,
  claimKey: pos => L.claimKey(pos[0], pos[2]),
  buyClaim(pos) {
    const r = L.buyClaim(S.claims, pos[0], pos[2], myId(), c.name(), c.coins());
    if (r.ok) { if (!c.spendCoins(r.cost)) { delete S.claims[r.key]; return { error: 'coins' }; } if (c.mpActive()) c.send({ k: 'k10c', a: 'c', q: r.key }); news('claim', c.name()); }
    return r;
  },
  releaseClaim(pos) {
    if (!L.releaseClaim(S.claims, pos[0], pos[2], myId())) return false;
    c.giveCoins(Math.floor(L.CLAIM_COST / 2));
    if (c.mpActive()) c.send({ k: 'k10c', a: 'r', q: L.claimKey(pos[0], pos[2]) });
    return true;
  },
  // guild and quests
  guildData: pos => L.cleanGuild(getData(...pos)),
  guildSet: (pos, d) => c.setData(pos[0], pos[1], pos[2], d),
  group: () => Friends.group(),
  startGuild(pos, name, color) {
    const g = Friends.group();
    if (!g) return false;
    const n = L.cleanGroupName(name) || g.name;
    api.guildSet(pos, L.cleanGuild({ s: 1, g: g.code, n, c: color, o: myId() }));
    news('guild', c.name(), n);
    return true;
  },
  getBanner(colorIdx) { if (!c.spendCoins(10)) return false; c.giveItem(BANNER_IDS[colorIdx] || BANNER_IDS[0], 1); return true; },
  quest: () => activeQuest(),
  // museum
  museum: () => S.museum,
  record(pos, name) {
    if (S.museum.length >= L.MUSEUM_MAX) return { error: 'The museum is full. Remove an old build first.' };
    const snap = L.takeSnapshot((dx, dy, dz) => getBlock(pos[0] + dx, pos[1] + dy, pos[2] + dz));
    if (!snap.c) return { error: 'Build something on and around the plinth first (9 x 9 wide, 8 high).' };
    const e = L.cleanSnapshot({ ...snap, n: name, d: day(), o: c.name() });
    S.museum.push(e);
    news('museum', c.name(), e.n);
    return { ok: true, e };
  },
  removeBuild(i) { S.museum.splice(i, 1); },
  // calendar, clock, news
  calendar: () => L.calendarGrid(day()),
  next: () => L.nextFestival(day()),
  // map codes
  mapCode() {
    const st = c.held();
    if (!st || st.id !== I.MAP || !st.mid) return { error: 'Hold a Map you have used to get its code.' };
    const m = getMap(st.mid);
    const code = m ? L.encodeMap(m) : '';
    return code ? { code } : { error: 'This map is still empty. Walk around with it first.' };
  },
  importMap: importMapCode,
  // photos
  album: () => { try { return loadAlbum(store() || { getItem: () => null }); } catch (e) { return []; } },
  contest: PC,
  enterPhoto(url, thumb) {
    if (!c.mpActive()) return { error: 'The photo contest needs a multiplayer world.' };
    if (PC.entries.some(e => e.id === myId())) return { error: 'You already entered today.' };
    PC.entries.push({ id: myId(), name: c.name(), th: '', mine: url });
    c.send({ k: 'k10p', th: L.cleanThumb(thumb) });
    return { ok: true };
  },
  votePhoto(id) { if (id === myId() || !PC.entries.some(e => e.id === id)) return false; PC.votes[myId()] = id; c.send({ k: 'k10pv', e: id }); return true; },
  tally: () => L.photoTally(PC.entries, PC.votes),
};
export { PC as photoContest };
