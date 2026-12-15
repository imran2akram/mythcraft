// K10 screens: Mailbox, Shop Counter, Bank, Town Hall, Land Claim, Guild Hall, Museum Plinth, Newspaper, Calendar,
// map codes and the photo contest. One plain panel at a time; DOM and 2D canvas only. `A` is the actions object that
// k10game.js builds (it reads and changes the game for us), so this file has no game imports except names and colours.
import { itemName } from './items.js';
import { blockColor } from './blocks.js';
import { PRESETS, JOBS, JOB_IDS, CLAIM_COST, CLAIM_SIZE, MAX_CLAIMS, LETTER_MAX, textAllowed, BANK_CAP, INTEREST_DAILY_CAP, frontView, cleanThumb, TOWN_RADIUS, SNAP_W, SNAP_H, JOB_DAILY_CAP } from './k10logic.js';
import { BANNER_NAMES } from './k10blocks.js';

const FONT = "'Press Start 2P', monospace";
let root = null, resume = null, keyHandler = null, current = null;
const el = (tag, text, css) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (css) e.style.cssText = css; return e; };
const btn = (label, fn, off = false) => { const b = el('button', label); b.type = 'button'; b.disabled = !!off; b.addEventListener('click', e => { e.stopPropagation(); fn(); }); return b; };
const row = (...kids) => { const r = el('div'); r.className = 'row'; r.append(...kids); return r; };
const hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0');

function style() {
  if (document.getElementById('k10Style')) return;
  const st = el('style');
  st.id = 'k10Style';
  st.textContent = `
  #k10Panel { position: fixed; inset: 0; z-index: 49; background: rgba(20,24,36,.95); overflow: auto; display: flex; justify-content: center; padding: 12px; font-family: ${FONT}; color: #eef2fa; font-size: 10px; line-height: 1.7; }
  #k10Panel .box { width: min(760px, 100%); display: flex; flex-direction: column; gap: 10px; }
  #k10Panel h2 { font-size: 16px; margin: 4px 0; color: #ffd166; text-align: center; line-height: 1.4; }
  #k10Panel h3 { font-size: 11px; margin: 6px 0 0; color: #8ad0ff; }
  #k10Panel .sub, #k10Panel .note { text-align: center; color: #b8c4dc; }
  #k10Panel .note.bad { color: #ff9a9a; } #k10Panel .note.good { color: #9af0a8; }
  #k10Panel .card { background: #26304a; border: 2px solid #46567e; padding: 8px; display: flex; flex-direction: column; gap: 6px; }
  #k10Panel .row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  #k10Panel .grow { flex: 1; min-width: 0; }
  #k10Panel button { font: inherit; font-size: 9px; border: 2px solid #46567e; background: #34446a; color: #eef2fa; padding: 6px 10px; cursor: pointer; }
  #k10Panel button:hover:not(:disabled) { background: #46588a; } #k10Panel button:disabled { opacity: .45; cursor: default; } #k10Panel button:focus-visible { outline: 3px solid #fff; }
  #k10Panel input[type=text], #k10Panel input[type=number], #k10Panel select, #k10Panel textarea { font: inherit; font-size: 10px; background: #12182a; color: #fff; border: 2px solid #46567e; padding: 5px; }
  #k10Panel textarea { width: 100%; height: 90px; box-sizing: border-box; }
  #k10Panel .cal { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; }
  #k10Panel .day { background: #1c2438; border: 2px solid #38466a; padding: 4px; text-align: center; min-height: 46px; }
  #k10Panel .day.today { border-color: #ffd166; background: #3a3420; } #k10Panel .day.fest { background: #3a2a44; }
  #k10Panel .thumbs { display: flex; flex-wrap: wrap; gap: 8px; } #k10Panel canvas, #k10Panel img { image-rendering: pixelated; background: #12182a; border: 2px solid #46567e; }
  `;
  document.head.appendChild(st);
}

export function close() {
  if (keyHandler) window.removeEventListener('keydown', keyHandler, true);
  keyHandler = null; current = null;
  if (root) { root.remove(); root = null; }
  if (resume) { const r = resume; resume = null; r(); }
}
export const isOpen = () => !!root;
export function refresh() { if (root && current) draw(); }

// Open a panel: `render(box)` fills the box and is run again whenever something changes.
function open(A, title, render) {
  style();
  const wasOpen = !!root;
  if (root) { root.remove(); root = null; }
  current = { A, title, render };
  root = el('div');
  root.id = 'k10Panel';
  document.body.appendChild(root);
  if (!wasOpen) {
    resume = A.pause ? A.pause() : null;
    keyHandler = e => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) close(); } };
    window.addEventListener('keydown', keyHandler, true);
  }
  draw();
}
function draw() {
  if (!root || !current) return;
  const { title, render } = current;
  root.innerHTML = '';
  const box = el('div'); box.className = 'box';
  box.append(el('h2', title));
  render(box);
  box.append(btn('Close', close));
  root.append(box);
}
const note = (box, text, kind = '') => { const n = el('div', text); n.className = `note ${kind}`; box.append(n); return n; };
const card = (box, ...kids) => { const c = el('div'); c.className = 'card'; c.append(...kids); box.append(c); return c; };
// Re-draw after an action and show its message.
let flash = null;
const say = (text, kind = '') => { flash = { text, kind }; draw(); };
const showFlash = box => { if (flash && flash.text) { note(box, flash.text, flash.kind); flash = null; } };

// ---------- Mailbox ----------
export function mailbox(A) {
  let to = '', preset = 0, text = '', gift = false;
  open(A, '📬 Mailbox', box => {
    showFlash(box);
    const mail = A.mail;
    box.append(el('h3', `Letters for you (${mail.in.length})`));
    if (!mail.in.length) note(box, 'No letters yet. Friends write to you here, and villagers write back.');
    for (const l of mail.in.slice().reverse()) {
      const c = card(box, el('div', `✉️ From ${l.fn}${l.d ? ` · day ${l.d + 1}` : ''}`), el('div', `${PRESETS[l.p]}${l.t ? ` ${l.t}` : ''}`));
      const bar = row();
      if (l.g) bar.append(btn(`🎁 Take ${l.g.n} × ${itemName(l.g.id)}`, () => { A.claimLetter(l.id); say('Gift taken!', 'good'); }));
      if (l.gc) bar.append(btn(`🪙 Take ${l.gc} coins`, () => { A.claimLetter(l.id); say('Coins taken!', 'good'); }));
      if (l.sw) bar.append(btn(`🌾 Trade ${l.sw.n} Wheat for ${l.sw.c} coins`, () => { say(A.tradeLetter(l.id) ? 'Traded!' : 'You need more Wheat.', 'good'); }));
      bar.append(btn('Throw away', () => { A.deleteLetter(l.id); say(''); }, !!(l.g || l.gc)));
      c.append(bar);
    }
    box.append(el('h3', 'Write a letter'));
    const w = card(box);
    const friends = A.friends(), vill = A.villagers();
    const who = el('select');
    who.append(new Option('Pick who to write to...', ''));
    for (const f of friends) who.append(new Option(`${A.here().includes(f.id) ? '🟢' : '⚪'} ${f.name}`, `f:${f.id}`));
    for (const v of vill) who.append(new Option(`🧑‍🌾 ${v} (villager)`, `v:${v}`));
    who.value = to; who.onchange = () => { to = who.value; };
    const pre = el('select');
    PRESETS.forEach((p, i) => pre.append(new Option(p, String(i))));
    pre.value = String(preset); pre.onchange = () => { preset = Number(pre.value); };
    w.append(row(who, pre));
    if (textAllowed(A.safety())) {
      const t = el('input'); t.type = 'text'; t.maxLength = LETTER_MAX; t.placeholder = `A few words (up to ${LETTER_MAX} letters)`; t.value = text; t.className = 'grow';
      t.oninput = () => { text = t.value; };
      w.append(t);
    } else note(w, 'Chat is off in the Grown-up settings, so letters are the ready-made lines only.');
    const gb = el('input'); gb.type = 'checkbox'; gb.checked = gift; gb.onchange = () => { gift = gb.checked; };
    const held = A.held();
    w.append(row(gb, el('span', held ? `Send my held item as a gift (${Math.min(16, held.count)} × ${itemName(held.id)}) to a friend` : 'Hold an item to send it as a gift to a friend')));
    w.append(btn('Send ✉️', () => {
      const r = A.send(to.startsWith('f:') ? { to: to.slice(2), p: preset, t: text, gift } : { v: to.slice(2), p: preset, t: text, gift: false });
      if (r.error) say(r.error, 'bad'); else { text = ''; say(r.sent ? 'Sent! Your friend is here, so it arrived.' : 'Your letter is in the outbox. It goes when your friend is in the same world.', 'good'); }
    }));
    if (A.mail.out.length) note(box, `${A.mail.out.length} letter${A.mail.out.length > 1 ? 's are' : ' is'} waiting to be delivered.`);
    box.append(row(btn('🗺️ Map codes', () => mapCode(A))));
  });
}

// ---------- Shop Counter ----------
export function shop(A, pos) {
  open(A, '🏪 Shop Counter', box => {
    showFlash(box);
    const d = A.shopData(pos), mine = d.o === A.me();
    note(box, mine ? 'Your shop. Hold an item, set a price in coins, and put it on the shelf. Price 0 = a free gift for everyone.' : `${d.on || 'Someone'}'s shop. You have ${A.coins()} coins.`);
    if (!d.st.length) note(box, 'The shelf is empty.');
    d.st.forEach((e, i) => {
      const bar = row(el('span', `${e.n} × ${itemName(e.i)}`, 'flex:1'), el('span', e.p ? `🪙 ${e.p}` : 'FREE'));
      if (mine) bar.append(btn('Take back', () => { A.takeBack(pos, i); say(''); }));
      else bar.append(btn('Buy 1', () => { const r = A.buy(pos, i); say(r.error ? (r.error === 'coins' ? 'Not enough coins.' : 'Sold out.') : 'Thank you!', r.error ? 'bad' : 'good'); }, A.coins() < e.p));
      card(box, bar);
    });
    if (mine) {
      box.append(el('h3', `Earnings: ${d.e} coins`));
      box.append(btn(`Collect ${d.e} coins`, () => { A.collect(pos); say('Coins collected!', 'good'); }, d.e <= 0));
      const held = A.held(), price = el('input'); price.type = 'number'; price.min = 0; price.max = 999; price.value = 5;
      const n = el('input'); n.type = 'number'; n.min = 1; n.max = 64; n.value = held ? Math.min(held.count, 16) : 1;
      box.append(card(box, row(el('span', held ? `Holding ${held.count} × ${itemName(held.id)}` : 'Hold an item first'), el('span', 'How many'), n, el('span', 'Price (coins each)'), price,
        btn('Put on shelf', () => { const r = A.stock(pos, Number(n.value), Number(price.value)); say(r.error || 'On the shelf!', r.error ? 'bad' : 'good'); }, !held))));
      note(box, 'While you are away, villagers buy cheap things in the morning.');
    }
  });
}

// ---------- Bank ----------
export function bank(A) {
  open(A, '🏦 Bank', box => {
    showFlash(box);
    const b = A.S.bank;
    note(box, `Savings: ${b.c} / ${BANK_CAP} coins. In your pocket: ${A.coins()} coins.`);
    note(box, `Every new day your savings grow by 2% (at most ${INTEREST_DAILY_CAP} coins a day). Coins in the bank are safe.`);
    for (const n of [10, 50, 100]) box.append(row(btn(`Put in ${n}`, () => { const m = A.bankDeposit(n); say(m ? `Saved ${m} coins.` : 'Nothing moved.', m ? 'good' : 'bad'); }, A.coins() < 1),
      btn(`Take out ${n}`, () => { const m = A.bankWithdraw(n); say(m ? `Took out ${m} coins.` : 'Nothing moved.', m ? 'good' : 'bad'); }, b.c < 1)));
    box.append(row(btn('Put in all', () => { const m = A.bankDeposit(1e9); say(m ? `Saved ${m} coins.` : 'Nothing moved.', m ? 'good' : 'bad'); }, A.coins() < 1),
      btn('Take out all', () => { const m = A.bankWithdraw(1e9); say(m ? `Took out ${m} coins.` : 'Nothing moved.', m ? 'good' : 'bad'); }, b.c < 1)));
  });
}

// ---------- Town Hall ----------
export function hall(A) {
  open(A, '🏛️ Town Hall', box => {
    showFlash(box);
    const S = A.S, t = S.town, me = A.me();
    note(box, `${t.name || 'Our Town'}${t.mayor ? ` · Mayor ${t.mayor.name}` : ' · no mayor yet'} · Day ${A.day() + 1}`);
    // mayor vote
    box.append(el('h3', '🗳️ Vote for the mayor'));
    const cands = require_tally(A);
    if (!cands.length) note(box, 'Nobody is running yet. Run for mayor, then everyone in the world can vote.');
    for (const cnd of cands) card(box, row(el('span', `${cnd.name}${cnd.id === me ? ' (you)' : ''}`, 'flex:1'), el('span', `${cnd.n} vote${cnd.n === 1 ? '' : 's'}`), btn(t.votes[me] === cnd.id ? 'Your vote ✓' : 'Vote', () => { A.vote(cnd.id); say('Vote counted!', 'good'); }, t.votes[me] === cnd.id)));
    box.append(row(btn('Run for mayor', () => { A.runFor(); say('You are on the list!', 'good'); }, t.cands.some(x => x.id === me))));
    if (t.mayor && t.mayor.id === me) {
      const inp = el('input'); inp.type = 'text'; inp.maxLength = 16; inp.placeholder = 'Town name (16 letters)'; inp.value = t.name;
      box.append(card(box, el('div', 'You are the mayor! Name the town. It shows on the screen when anyone is near the Town Hall.'), row(inp, btn('Name it', () => { say(A.nameTown(inp.value) ? 'The town has a name!' : 'Use letters and numbers.', 'good'); }))));
    }
    // jobs
    box.append(el('h3', '💼 Jobs'));
    const j = S.job;
    note(box, j.j ? `Your job: ${JOBS[j.j].icon} ${JOBS[j.j].name}. Earned today: ${j.e} of ${JOB_DAILY_CAP} coins.` : 'Pick a job. Doing its work earns coins (up to 30 a day).');
    const jb = row();
    for (const id of JOB_IDS) jb.append(btn(`${JOBS[id].icon} ${JOBS[id].name}`, () => { A.setJob(id); say(`You are a ${JOBS[id].name} now. ${JOBS[id].desc}!`, 'good'); }, j.j === id));
    box.append(jb, ...(j.j ? [row(btn('Quit my job', () => { A.setJob(''); say('You quit your job.'); }))] : []));
    for (const id of JOB_IDS) if (j.j === id) note(box, `${JOBS[id].desc} to earn coins.`);
    // festival
    box.append(el('h3', '🎉 Festivals'));
    const f = A.fest(), nx = A.next();
    note(box, f ? `${f.icon} Today: ${f.name}! ${f.text}` : `Next: ${nx.f.icon} ${nx.f.name} in ${nx.in} day${nx.in === 1 ? '' : 's'}.`);
    box.append(row(btn('🎁 Festival prize', () => { const r = A.festivalPrize(); say(r.error || `${r.f.icon} You got ${r.p.coins} coins and a treat!`, r.error ? 'bad' : 'good'); }, !f),
      btn('📅 Calendar', () => calendar(A)), btn('📰 Get a Newspaper', () => { A.paper(); say('A Newspaper is in your bag.', 'good'); }),
      btn('📸 Photo contest', () => contest(A)), btn(`🕒 Clock on screen: ${S.hud.clock ? 'on' : 'off'}`, () => { A.toggleClock(); say(''); })));
    note(box, `The town is everything within ${TOWN_RADIUS} blocks of the Town Hall.`);
  });
}
const require_tally = A => { const t = A.S.town, n = {}; for (const v of Object.values(t.votes)) n[v] = (n[v] || 0) + 1; return t.cands.map((c, i) => ({ ...c, n: n[c.id] || 0, i })).sort((a, b) => b.n - a.n || a.i - b.i); };

// ---------- Land Claim ----------
export function claim(A, pos) {
  open(A, '🏡 Land Claim', box => {
    showFlash(box);
    const cl = A.claimAt(pos), me = A.me(), mineN = Object.values(A.S.claims).filter(v => v.o === me).length;
    note(box, `This plot is ${CLAIM_SIZE} × ${CLAIM_SIZE} blocks (plot ${A.claimKey(pos)}). You have ${mineN} of ${MAX_CLAIMS} plots and ${A.coins()} coins.`);
    if (!cl) {
      note(box, `Free land! A plot costs ${CLAIM_COST} coins. Others cannot break or place blocks here, except your friends and your team.`);
      box.append(btn(`Claim it for ${CLAIM_COST} coins`, () => { const r = A.buyClaim(pos); say(r.ok ? 'This land is yours now!' : r.error === 'coins' ? 'Not enough coins.' : r.error === 'max' ? 'You have the most plots allowed.' : 'Could not claim it.', r.ok ? 'good' : 'bad'); }, A.coins() < CLAIM_COST));
    } else if (cl.o === me) {
      note(box, 'This is your land. Your friends and team mates can build here too.', 'good');
      box.append(btn(`Give it back (get ${Math.floor(CLAIM_COST / 2)} coins)`, () => { A.releaseClaim(pos); say('The plot is free again.'); }));
    } else note(box, `This land belongs to ${cl.n}.`, 'bad');
    note(box, 'Claims do not count during Team Battle.');
  });
}

// ---------- Guild Hall ----------
export function guild(A, pos) {
  let color = A.guildData(pos).c || 0, name = '';
  open(A, '🛡️ Guild Hall', box => {
    showFlash(box);
    const g = A.guildData(pos), grp = A.group(), me = A.me();
    if (!g.g) {
      if (!grp) note(box, 'A guild is a group with a hall. Make a group first: open Friends (K or the Friends button), then come back.');
      else {
        note(box, `Your group "${grp.name}" (${grp.code}) can become a guild.`);
        const inp = el('input'); inp.type = 'text'; inp.maxLength = 16; inp.placeholder = grp.name; inp.value = name; inp.oninput = () => { name = inp.value; };
        const sel = el('select'); BANNER_NAMES.forEach((n, i) => sel.append(new Option(`${n} banner`, String(i)))); sel.value = String(color); sel.onchange = () => { color = Number(sel.value); };
        box.append(card(box, row(inp, sel, btn('Start the guild', () => { say(A.startGuild(pos, name, color) ? 'Your guild has a hall!' : 'Could not start it.', 'good'); }))));
      }
    } else {
      note(box, `🛡️ ${g.n} · group ${g.g}${grp && grp.code === g.g ? ' · you are a member' : ''}`);
      box.append(row(btn(`🚩 Get a ${BANNER_NAMES[g.c]} banner (10 coins)`, () => { say(A.getBanner(g.c) ? 'Hang it up with right click!' : 'Not enough coins.', 'good'); }, A.coins() < 10)));
    }
    box.append(el('h3', '📜 Group quest'));
    const q = A.quest();
    if (q) {
      note(box, `${q.quest.name}: ${q.quest.text}. ${q.total} of ${q.quest.goal}${A.S.gq.done ? ' ✓ done!' : ''}`);
      note(box, grp ? 'Everyone in your group adds to the same number while you are in the same world. A new quest comes every 3 days.' : 'You are on your own. Make a group to share quests (it works alone too). A new quest comes every 3 days.');
      note(box, `Reward: ${q.quest.coins} coins each.`);
      const bar = el('div', '', 'height:10px;background:#12182a;border:2px solid #46567e'); bar.append(el('i', '', `display:block;height:100%;width:${Math.min(100, Math.round(q.total / q.quest.goal * 100))}%;background:#6fe08a`));
      box.append(bar);
    }
    void me;
  });
}

// ---------- Museum Plinth ----------
function drawBuild(snap, scale = 10) {
  const rows = frontView(snap), cv = el('canvas');
  cv.width = SNAP_W * scale; cv.height = SNAP_H * scale;
  if (!rows) return cv;
  const g = cv.getContext('2d');
  rows.forEach((r, y) => r.forEach((id, x) => { if (!id) return; let col = 0x808080; try { col = blockColor(id); } catch (e) { /* unknown block */ } g.fillStyle = hex(col); g.fillRect(x * scale, y * scale, scale, scale); }));
  return cv;
}
export function museum(A, pos) {
  let name = '';
  open(A, '🏛️ Museum Plinth', box => {
    showFlash(box);
    note(box, 'Build something on and around the plinth (9 × 9 wide, up to 8 high) and record it. The museum keeps a picture of what you built.');
    const inp = el('input'); inp.type = 'text'; inp.maxLength = 16; inp.placeholder = 'Name your build'; inp.value = name; inp.oninput = () => { name = inp.value; };
    box.append(row(inp, btn('📸 Record this build', () => { const r = A.record(pos, name); name = ''; say(r.error || `"${r.e.n}" is in the museum!`, r.error ? 'bad' : 'good'); })));
    box.append(el('h3', `Museum (${A.museum().length})`));
    if (!A.museum().length) note(box, 'Nothing here yet. You built it, so show it off!');
    const wrap = el('div'); wrap.className = 'thumbs';
    A.museum().forEach((e, i) => {
      const c = el('div'); c.className = 'card';
      c.append(drawBuild(e), el('div', e.n), el('div', `${e.c} blocks · day ${e.d + 1}${e.o ? ` · ${e.o}` : ''}`, 'font-size:8px;color:#b8c4dc'), btn('Remove', () => { A.removeBuild(i); say(''); }));
      wrap.append(c);
    });
    box.append(wrap);
  });
}

// ---------- Newspaper ----------
export function paper(A) {
  open(A, '📰 The Mythcraft Times', box => {
    note(box, `Day ${A.day() + 1}${A.fest() ? ` · ${A.fest().icon} ${A.fest().name}` : ''}`);
    for (const n of A.news()) card(box, el('div', `${n.d === A.day() ? '🆕' : '•'} ${n.t}`));
    note(box, 'The news is what happened in your world: bosses, trophies, builds, the town and the museum.');
  });
}

// ---------- Calendar ----------
export function calendar(A) {
  open(A, '📅 Calendar', box => {
    const g = A.calendar(), nx = A.next();
    note(box, `Year ${g.year} · today is day ${g.dayNumber} (${g.seasons.find(s => s.days.some(d => d.today)).name})`);
    note(box, A.fest() ? `${A.fest().icon} Today: ${A.fest().name}!` : `Next: ${nx.f.icon} ${nx.f.name} in ${nx.in} day${nx.in === 1 ? '' : 's'}`);
    for (const s of g.seasons) {
      box.append(el('h3', s.name));
      const grid = el('div'); grid.className = 'cal';
      for (const d of s.days) { const c = el('div', `${d.n}`); c.className = `day${d.today ? ' today' : ''}${d.fest ? ' fest' : ''}`; if (d.fest) c.append(el('div', d.fest.icon), el('div', d.fest.name, 'font-size:7px')); if (d.today) c.append(el('div', 'today', 'font-size:7px;color:#ffd166')); grid.append(c); }
      box.append(grid);
    }
    box.append(row(btn(`🕒 Clock on screen: ${A.S.hud.clock ? 'on' : 'off'}`, () => { A.toggleClock(); say(''); }), btn(`Clock: ${A.S.hud.h24 ? '24 hour' : '12 hour'}`, () => { A.S.hud.h24 = !A.S.hud.h24; say(''); })));
  });
}

// ---------- map codes ----------
export function mapCode(A) {
  open(A, '🗺️ Map codes', box => {
    showFlash(box);
    note(box, 'Hold a Map you have explored to get its code. Send the code to a friend (chat, or any way you like). They paste it here or use /mapcode <code> and get their own copy.');
    const out = el('textarea'); out.readOnly = true; out.placeholder = 'The code of your held map shows here';
    box.append(btn('Get the code of my held map', () => { const r = A.mapCode(); out.value = r.code || ''; if (r.error) say(r.error, 'bad'); else { out.select(); } }), out);
    const inp = el('textarea'); inp.placeholder = 'Paste a map code here';
    box.append(inp, btn('Make a map from this code', () => { const r = A.importMap(inp.value); say(r.ok ? 'A new map is in your bag!' : r.error, r.ok ? 'good' : 'bad'); }));
  });
}

// ---------- photo contest ----------
function thumbOf(url, cb) {
  const img = new Image();
  img.onload = () => {
    for (const [w, h, q] of [[48, 27, 0.45], [40, 22, 0.35], [32, 18, 0.3], [24, 14, 0.3]]) {
      const cv = el('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(img, 0, 0, w, h);
      const t = cv.toDataURL('image/jpeg', q);
      if (cleanThumb(t)) { cb(t); return; }
    }
    cb('');
  };
  img.onerror = () => cb('');
  img.src = url;
}
export function contest(A) {
  let pick = -1;
  open(A, '📸 Photo contest', box => {
    showFlash(box);
    if (!A.mp) { note(box, 'The photo contest is for multiplayer worlds. Take pictures with the Camera, then enter your best one here with your friends.'); return; }
    const me = A.me(), c = A.contest, album = A.album();
    note(box, 'Pick a photo from your Photo Album and enter it. Everyone votes for the best one (not their own). A new contest starts every day.');
    if (!c.entries.some(e => e.id === me)) {
      if (!album.length) note(box, 'Your Photo Album is empty. Take a picture with the Camera first!');
      const wrap = el('div'); wrap.className = 'thumbs';
      album.forEach((u, i) => { const im = el('img'); im.src = u; im.width = 120; im.height = 68; im.style.cursor = 'pointer'; im.style.outline = i === pick ? '3px solid #ffd166' : ''; im.onclick = () => { pick = i; draw(); }; wrap.append(im); });
      box.append(wrap, btn('Enter this photo', () => { if (pick < 0) { say('Click a photo first.', 'bad'); return; } thumbOf(album[pick], th => { const r = A.enterPhoto(album[pick], th); say(r.error || 'Your photo is in the contest!', r.error ? 'bad' : 'good'); }); }, !album.length));
    }
    box.append(el('h3', `Entries (${c.entries.length})`));
    for (const e of A.tally()) {
      const pic = e.mine || e.th, kids = [];
      if (pic) { const im = el('img'); im.src = pic; im.width = 96; im.height = 54; kids.push(im); }
      kids.push(el('span', `${e.name}${e.id === me ? ' (you)' : ''}`, 'flex:1'), el('span', `${e.n} vote${e.n === 1 ? '' : 's'}`));
      if (e.id !== me) kids.push(btn(c.votes[me] === e.id ? 'Your vote ✓' : 'Vote', () => { A.votePhoto(e.id); say('Vote counted!', 'good'); }, c.votes[me] === e.id));
      card(box, row(...kids));
    }
  });
}
