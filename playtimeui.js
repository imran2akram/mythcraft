// Play-time limits in the game (rules are in playtime.js): the party countdown, break reminders, and the grown-up
// daily limit with its PIN screens. Needs a browser. This is a gentle limit, not a security control (see README).
import * as P from './playtime.js';

export function initPlaytime(ctx) {
  // ctx: toast(title, text), saveWorld(), quitToTitle(), sendGame(obj), setting(id), openOptions?()
  let parental = P.loadParental();
  let party = P.makeParty(0), brk = P.makeBreak();
  let host = true, inWorld = false;
  let lockEl = null, endEl = null, panelEl = null;
  let syncT = 0, saveT = 0, warnedDay = '';

  const persist = () => P.saveParental(parental);
  if (typeof window !== 'undefined') window.addEventListener('pagehide', persist);

  // ----- small DOM helpers (same look as the password prompt) -----
  function overlay(z) {
    const el = document.createElement('div');
    el.style.cssText = `position:fixed;inset:0;z-index:${z};background:rgba(10,12,30,.82);display:flex;align-items:center;justify-content:center;padding:12px`;
    const panel = document.createElement('div');
    panel.style.cssText = 'background:#c6c6c6;border:4px solid;border-color:#fff #555 #555 #fff;padding:16px;color:#404040;max-width:360px;width:100%;text-align:center;max-height:92vh;overflow:auto';
    el.appendChild(panel);
    document.body.appendChild(el);
    return { el, panel };
  }
  const line = (panel, text, size = 9) => { const d = document.createElement('div'); d.textContent = text; d.style.cssText = `font-size:${size}px;line-height:1.5;margin:6px 0`; panel.appendChild(d); return d; };
  const button = (panel, text, fn, id) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (id) b.id = id; b.style.cssText = 'display:block;width:100%;margin:6px 0;box-sizing:border-box'; b.onclick = fn; panel.appendChild(b); return b; };
  const pinInput = (panel, placeholder, id) => {
    const i = document.createElement('input');
    i.type = 'password'; i.inputMode = 'numeric'; i.maxLength = 4; i.placeholder = placeholder; i.autocomplete = 'off'; if (id) i.id = id;
    i.style.cssText = 'width:100%;box-sizing:border-box;margin:6px 0;text-align:center';
    i.addEventListener('keydown', e => e.stopPropagation());
    panel.appendChild(i);
    return i;
  };
  const timeInput = (panel, value) => {
    const i = document.createElement('input');
    i.type = 'time'; i.value = value || ''; i.style.cssText = 'box-sizing:border-box';
    i.addEventListener('keydown', e => e.stopPropagation());
    return i;
  };

  // ----- ask a grown-up for the PIN (or make one the first time) -----
  function askPin(why, done) {
    const { el, panel } = overlay(95);
    const close = () => el.remove();
    if (!P.hasPin(parental)) {
      line(panel, '🔒 Grown-up PIN', 12);
      line(panel, 'A grown-up picks a 4-digit PIN. It is needed to change these settings or to add more play time.');
      const a = pinInput(panel, 'New PIN (4 digits)', 'ptNewPin'), b = pinInput(panel, 'Type it again', 'ptNewPin2');
      const msg = line(panel, '', 8);
      button(panel, 'Save PIN', () => {
        if (!P.isPin(a.value)) { msg.textContent = 'The PIN is 4 digits.'; return; }
        if (a.value !== b.value) { msg.textContent = 'The two PINs are not the same.'; return; }
        P.setPin(parental, a.value); persist(); close(); done();
      }, 'ptSavePin');
      button(panel, 'Cancel', close);
      setTimeout(() => a.focus(), 0);
      return;
    }
    line(panel, '🔒 Grown-up PIN', 12);
    line(panel, why);
    const a = pinInput(panel, 'PIN', 'ptPin');
    const msg = line(panel, '', 8);
    const go = () => { if (P.checkPin(parental, a.value)) { close(); done(); } else { msg.textContent = 'That is not the PIN.'; a.value = ''; } };
    a.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    button(panel, 'OK', go, 'ptPinOk');
    button(panel, 'Cancel', close);
    setTimeout(() => a.focus(), 0);
  }

  // ----- the grown-up settings panel -----
  function openPanel(after) {
    if (panelEl) panelEl.remove();
    const { el, panel } = overlay(96);
    panelEl = el;
    line(panel, 'Grown-up settings 🔒', 12);
    line(panel, 'A gentle limit for this browser. (Clearing the browser data would reset it.)', 8);
    const draw = () => {
      for (const n of [...panel.querySelectorAll('.pt-row')]) n.remove();
      const row = (label, text, fn, id) => {
        const r = document.createElement('div'); r.className = 'pt-row'; r.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin:8px 0;font-size:9px';
        const l = document.createElement('span'); l.textContent = label;
        const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = fn; if (id) b.id = id;
        r.append(l, b); panel.insertBefore(r, doneBtn); return r;
      };
      row('Daily play limit', P.limitLabel(parental.limit), () => { parental.limit = P.nextDailyLimit(parental.limit); persist(); draw(); }, 'ptLimit');
      const hrs = document.createElement('div'); hrs.className = 'pt-row'; hrs.style.cssText = 'font-size:9px;margin:8px 0';
      const on = !!(parental.from && parental.to);
      const t = document.createElement('div'); t.textContent = 'Allowed hours'; t.style.marginBottom = '4px';
      const tog = document.createElement('button'); tog.type = 'button'; tog.id = 'ptHours'; tog.textContent = on ? 'ON' : 'OFF';
      tog.onclick = () => { if (on) { parental.from = ''; parental.to = ''; } else { parental.from = '07:00'; parental.to = '19:00'; } persist(); draw(); };
      hrs.append(t, tog);
      if (on) {
        const a = timeInput(panel, parental.from), b = timeInput(panel, parental.to);
        const upd = () => { const f = P.cleanTime(a.value), g = P.cleanTime(b.value); if (f && g) { parental.from = f; parental.to = g; persist(); } };
        a.onchange = upd; b.onchange = upd;
        const tr = document.createElement('div'); tr.style.cssText = 'display:flex;gap:6px;align-items:center;margin-top:6px;justify-content:center';
        tr.append(a, document.createTextNode(' to '), b); hrs.appendChild(tr);
      }
      panel.insertBefore(hrs, doneBtn);
      row('Allow multiplayer', parental.mp ? 'ON' : 'OFF', () => { parental.mp = !parental.mp; persist(); draw(); }, 'ptMp');
      row('Safety: Chat with', parental.safeChat, () => { parental.safeChat = P.nextOf(P.SAFE_CHAT, parental.safeChat); persist(); draw(); }, 'ptSafeChat');
      row('Safety: Join worlds', parental.safeJoin, () => { parental.safeJoin = P.nextOf(P.SAFE_JOIN, parental.safeJoin); persist(); draw(); }, 'ptSafeJoin');
      row('Grown-up PIN', 'Change', () => { const old = parental.pin; parental.pin = ''; askPin('', () => draw()); if (!parental.pin) parental.pin = old; }, 'ptChangePin');
    };
    const doneBtn = button(panel, 'Done', () => { persist(); el.remove(); panelEl = null; if (after) after(); }, 'ptPanelDone');
    draw();
  }
  function openGrownUps(after) { askPin('Type the PIN to open the grown-up settings.', () => openPanel(after)); }

  // ----- "That's all for today" -----
  const locked = () => !!(lockEl || endEl);
  function recheck() {
    if (!lockEl) return;
    if (P.status(parental, new Date()).ok) { lockEl.remove(); lockEl = null; }
  }
  function lock(reason) {
    if (lockEl) return;
    ctx.saveWorld();
    persist();
    const { el, panel } = overlay(90);
    lockEl = el;
    el.id = 'playLock';
    line(panel, reason === 'hours' ? "It's not play time right now 🌙" : "That's all for today! See you tomorrow 🌙", 14);
    line(panel, reason === 'hours' ? `Play time is ${parental.from} to ${parental.to}. Your world is saved.` : 'Your world is saved. Great playing!');
    button(panel, `Grown-up: add ${P.BONUS_MINUTES} minutes`, () => askPin('Type the PIN to add more time.', () => { P.addBonus(parental, new Date()); persist(); recheck(); }), 'ptAddTime');
    button(panel, 'Grown-up: change the limit', () => openGrownUps(recheck), 'ptChangeLimit');
  }

  // ----- the party's "Time's up!" screen -----
  function partyEnd() {
    if (endEl) return;
    const { el, panel } = overlay(88);
    endEl = el;
    el.id = 'partyEnd';
    line(panel, "Time's up! Great game 🎉", 14);
    line(panel, 'Thanks for playing together.');
    const leave = () => { if (!endEl) return; endEl.remove(); endEl = null; ctx.quitToTitle(); };
    button(panel, 'Back to the title', leave, 'partyEndBtn');
    setTimeout(leave, 15000);
  }

  // ----- the game calls these -----
  function startWorld(meta) {
    inWorld = true;
    host = !meta || meta.ptHost !== false;
    party = P.makeParty(meta && meta.multiplayer ? meta.tl : 0);
    brk = P.makeBreak();
    syncT = 0;
    if (endEl) { endEl.remove(); endEl = null; }
  }
  function stopWorld() { inWorld = false; party = P.makeParty(0); persist(); }

  function tick(dt) {
    if (!inWorld || locked()) return;
    dt = Math.min(dt, 1);
    const m = P.tickBreak(brk, dt, ctx.setting('breakReminder'));
    if (m) ctx.toast('🧘 Break time', P.breakText(m));
    if (party.on) {
      for (const ev of P.tickParty(party, dt)) {
        if (ev === 'warn5') ctx.toast('⏳ 5 minutes left', 'The party ends in 5 minutes.');
        else if (ev === 'warn1') ctx.toast('⏳ 1 minute left', 'Almost time! One more minute.');
        else if (ev === 'end') { if (host) ctx.sendGame({ k: 'ptd' }); partyEnd(); return; }
      }
      syncT -= dt;
      if (host && syncT <= 0) { syncT = 10; ctx.sendGame({ k: 'ptl', left: Math.round(party.left) }); }
    }
    // the grown-up daily limit
    const now = new Date();
    P.addPlay(parental, now, dt);
    saveT -= dt;
    if (saveT <= 0) { saveT = 10; persist(); }
    const st = P.status(parental, now);
    if (!st.ok) { lock(st.reason); return; }
    if (st.left <= 300 && warnedDay !== P.dateKey(now)) { warnedDay = P.dateKey(now); ctx.toast('🌙 Almost done for today', `About ${Math.ceil(st.left / 60)} minutes of play time left today.`); }
  }

  function onGame(d) {
    const m = P.cleanPartyMsg(d);
    if (!m) return false;
    if (!inWorld || !party.on) return true;
    if (m.end) partyEnd(); else P.syncParty(party, m.left);
    return true;
  }
  return {
    startWorld, stopWorld, tick, onGame, openGrownUps, locked,
    hudText: () => (inWorld && party.on && !party.over ? `⏳ ${P.clock(party.left)} left` : ''),
    mpAllowed: () => parental.mp !== false,
    safety: () => ({ chat: parental.safeChat, join: parental.safeJoin }),
    recheckStart: () => { const st = P.status(parental, new Date()); if (!st.ok) lock(st.reason); },
    parental: () => parental,
  };
}
