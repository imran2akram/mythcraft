// Who Can You Trust?: the screens (all built here, so index.html does not change): the lever and wire jobs, the name
// box for Death Stalker powers, the meeting (preset buttons, no free text), the end screen, and the controls box lines.
// Everything shown from a name or a phrase uses textContent, never innerHTML.
import { PHRASES, ROLE_INFO } from './trustsim.js';

const doc = () => (typeof document === 'undefined' || !document.documentElement ? null : document);      // Node tests have no real page
const hex = c => `#${c}`;

let styled = false;
function addStyle(d) {
  if (styled) return;
  styled = true;
  const s = d.createElement('style');
  s.textContent = `
  .wtPanel { position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,.82); display: flex; justify-content: center; align-items: flex-start; overflow: auto; padding: 16px; color: #fff; font-family: monospace; }
  .wtPanel .wtBox { width: min(560px, 100%); display: flex; flex-direction: column; gap: 8px; }
  .wtPanel h2 { font-size: 15px; text-align: center; margin: 6px 0; }
  .wtPanel button { font: inherit; padding: 8px 10px; background: #3a3a3a; color: #fff; border: 2px solid #777; cursor: pointer; text-align: left; }
  .wtPanel button:disabled { opacity: .45; cursor: default; }
  .wtPanel button.on { border-color: #ffe14a; }
  .wtRow { display: flex; gap: 8px; flex-wrap: wrap; }
  .wtRow > button { flex: 1 1 140px; }
  .wtDot { display: inline-block; width: 14px; height: 14px; border-radius: 50%; margin-right: 6px; vertical-align: middle; border: 1px solid #000; }
  .wtLog { background: rgba(255,255,255,.08); padding: 6px; min-height: 40px; font-size: 12px; }
  .wtNote { font-size: 12px; color: #ffe9a8; text-align: center; }
  #wtHold { position: fixed; left: 50%; bottom: 140px; transform: translateX(-50%); width: 220px; height: 16px; border: 2px solid #fff; background: rgba(0,0,0,.6); z-index: 14; }
  #wtHold > div { height: 100%; width: 0; background: #ffe14a; }`;
  d.head.appendChild(s);
}

function el(d, tag, text, cls) {
  const e = d.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function panel(d, id) {
  let p = d.getElementById(id);
  if (!p) {
    p = el(d, 'div', undefined, 'wtPanel');
    p.id = id;
    p.hidden = true;
    d.body.appendChild(p);
  }
  p.textContent = '';
  const box = el(d, 'div', undefined, 'wtBox');
  p.appendChild(box);
  return { p, box };
}
const unlock = d => { try { d.exitPointerLock(); } catch (e) { /* not locked */ } };

export function createUI(env) {
  const d = doc();
  const api = { open: new Set() };
  if (!d) {                                                         // Node: nothing to draw
    for (const k of ['taskLevers', 'taskWires', 'askName', 'closeTask', 'showMeeting', 'hideMeeting', 'showEnd', 'hideEnd', 'hold', 'paintControls', 'destroy']) api[k] = () => {};
    return api;
  }
  addStyle(d);

  // ---- the lever job: flip the 4 levers in the order shown ----
  api.taskLevers = (order, flip, done, cancel) => {
    const { p, box } = panel(d, 'wtTaskPanel');
    box.appendChild(el(d, 'h2', '🔧 Flip the levers in this order'));
    box.appendChild(el(d, 'div', order.map(n => n + 1).join('  ›  '), 'wtNote'));
    const row = el(d, 'div', undefined, 'wtRow'), lamps = [];
    let progress = 0;
    for (let i = 0; i < 4; i++) {
      const b = el(d, 'button', `Lever ${i + 1}`);
      b.addEventListener('click', e => {
        e.stopPropagation();
        progress = flip(order, progress, i);
        lamps.forEach((l, k) => { l.textContent = k < progress ? '💡' : '⚫'; });
        if (progress >= order.length) { api.closeTask(); done(); }
      });
      row.appendChild(b);
    }
    const lampRow = el(d, 'div', undefined, 'wtRow');
    for (let i = 0; i < order.length; i++) { const l = el(d, 'span', '⚫'); lamps.push(l); lampRow.appendChild(l); }
    box.append(row, lampRow, closeButton(cancel));
    p.hidden = false; unlock(d);
  };

  // ---- the wire job: join the same colours ----
  const WIRE_COLORS = ['#ff4a4a', '#4a8cff', '#ffe14a', '#4fd16a'];
  api.taskWires = (target, done, cancel) => {
    const { p, box } = panel(d, 'wtTaskPanel');
    box.appendChild(el(d, 'h2', '🔌 Connect the wires: same colour to same colour'));
    const left = el(d, 'div', undefined, 'wtRow'), right = el(d, 'div', undefined, 'wtRow');
    let picked = -1, joined = 0;
    const rightColour = []; target.forEach((t, i) => { rightColour[t] = i; });         // the right side shows wire i at place target[i]
    const lb = [], rb = [];
    WIRE_COLORS.forEach((c, i) => {
      const b = el(d, 'button', '●  wire'); b.style.color = c; lb.push(b);
      b.addEventListener('click', e => { e.stopPropagation(); picked = i; lb.forEach((x, k) => x.classList.toggle('on', k === i)); });
      left.appendChild(b);
    });
    for (let j = 0; j < 4; j++) {
      const b = el(d, 'button', 'socket  ●'); b.style.color = WIRE_COLORS[rightColour[j]]; rb.push(b);
      b.addEventListener('click', e => {
        e.stopPropagation();
        if (picked < 0 || lb[picked].disabled) return;
        if (rightColour[j] === picked) {
          lb[picked].disabled = true; b.disabled = true; lb[picked].classList.remove('on'); picked = -1;
          if (++joined >= 4) { api.closeTask(); done(); }
        } else { picked = -1; lb.forEach(x => x.classList.remove('on')); }
      });
      right.appendChild(b);
    }
    box.append(left, right, closeButton(cancel));
    p.hidden = false; unlock(d);
  };
  function closeButton(cancel) {
    const b = el(d, 'button', 'Cancel');
    b.addEventListener('click', e => { e.stopPropagation(); api.closeTask(); if (cancel) cancel(); });
    return b;
  }
  api.closeTask = () => { const p = d.getElementById('wtTaskPanel'); if (p) p.hidden = true; };

  // ---- the name box: type a name (Death Stalker: Z kills, V brings back a ghost) ----
  api.askName = (title, names, submit) => {
    const { p, box } = panel(d, 'wtNamePanel');
    box.appendChild(el(d, 'h2', title));
    const input = el(d, 'input'); input.maxLength = 10; input.autocomplete = 'off'; input.placeholder = 'type a name';
    input.style.cssText = 'font:inherit;padding:8px;background:#222;color:#fff;border:2px solid #777';
    input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') close(); });
    const go = () => { const v = input.value.trim(); close(); if (v) submit(v); };
    const close = () => { p.hidden = true; };
    const ok = el(d, 'button', 'Do it!'); ok.addEventListener('click', e => { e.stopPropagation(); go(); });
    const no = el(d, 'button', 'Cancel'); no.addEventListener('click', e => { e.stopPropagation(); close(); });
    box.append(input);
    if (names && names.length) { const r = el(d, 'div', undefined, 'wtRow'); for (const n of names) { const b = el(d, 'button', n); b.addEventListener('click', e => { e.stopPropagation(); input.value = n; }); r.appendChild(b); } box.append(r); }
    box.append(ok, no);
    p.hidden = false; unlock(d); setTimeout(() => input.focus(), 0);
  };

  // ---- the meeting ----
  // view: { pub (publicState), roster, me (my roster index), alive (am I alive?), send(action) }
  api.showMeeting = view => {
    const m = view.pub.meet;
    if (!m) { api.hideMeeting(); return; }
    const key = `${m.n}|${m.phase}|${m.voted.join('')}|${m.chat.length}|${view.alive}|${view.myVote}`;
    const old = d.getElementById('wtMeetPanel');
    if (old && !old.hidden && old.dataset.key === key) { const t = old.querySelector('.wtTime'); if (t) t.textContent = `${Math.ceil(m.left)} s`; return; }
    const { p, box } = panel(d, 'wtMeetPanel');
    p.dataset.key = key;
    box.appendChild(el(d, 'h2', m.kind === 'body' ? `🚨 ${m.caller} found ${m.victim || 'a body'}${m.room ? ` in the ${m.room}` : ''}!` : `🔔 ${m.caller} called a meeting!`));
    const head = el(d, 'div', undefined, 'wtNote');
    head.appendChild(el(d, 'span', m.phase === 'vote' ? 'Vote: who is the Foe?  ' : 'Result  '));
    head.appendChild(el(d, 'span', `${Math.ceil(m.left)} s`, 'wtTime'));
    box.appendChild(head);
    if (m.phase === 'vote') {
      const grid = el(d, 'div', undefined, 'wtRow');
      view.roster.forEach((r, i) => {
        if (!view.pub.al[i] || i === view.me) return;
        const b = el(d, 'button', `${r.name}${m.voted[i] ? '  ✔' : ''}`);
        b.prepend(Object.assign(el(d, 'span', undefined, 'wtDot'), {}));
        b.firstChild.style.background = hex(r.color);
        b.disabled = !view.alive || !!view.myVote;
        if (view.myVote === r.id) b.classList.add('on');
        b.addEventListener('click', e => { e.stopPropagation(); view.send({ type: 'vote', target: r.id }); });
        grid.appendChild(b);
      });
      const skip = el(d, 'button', 'Skip vote'); skip.disabled = !view.alive || !!view.myVote; if (view.myVote === 'skip') skip.classList.add('on');
      skip.addEventListener('click', e => { e.stopPropagation(); view.send({ type: 'vote', target: 'skip' }); });
      grid.appendChild(skip);
      box.appendChild(grid);
      if (view.alive) {
        box.appendChild(el(d, 'div', 'Say something (buttons only, no typing):', 'wtNote'));
        const say = el(d, 'div', undefined, 'wtRow');
        PHRASES.forEach((t, i) => { const b = el(d, 'button', t.replace('{room}', 'room')); b.addEventListener('click', e => { e.stopPropagation(); view.send({ type: 'say', i }); }); say.appendChild(b); });
        view.roster.forEach((r, i) => {
          if (!view.pub.al[i] || i === view.me) return;
          const b = el(d, 'button', `🤨 ${r.name} is SUS`); b.addEventListener('click', e => { e.stopPropagation(); view.send({ type: 'sus', target: r.id }); }); say.appendChild(b);
        });
        box.appendChild(say);
      } else box.appendChild(el(d, 'div', '👻 Ghosts can watch but not vote or talk.', 'wtNote'));
    } else {
      const lines = Object.entries(m.tally || {}).map(([t, names]) => {
        const who = t === 'skip' ? 'Skip' : (view.roster.find(r => r.id === t) || { name: '?' }).name;
        return `${who}: ${names.join(', ')}`;
      });
      box.appendChild(el(d, 'div', lines.join('\n') || 'Nobody voted.', 'wtLog'));
      const e = m.ejected;
      box.appendChild(el(d, 'h2', e ? `${e.name} was ${e.wasFoe ? 'a FOE 😈' : 'NOT a Foe 😇'} (${ROLE_INFO[e.role] ? ROLE_INFO[e.role].name : e.role}).` : 'Nobody was voted out.'));
    }
    const log = el(d, 'div', undefined, 'wtLog');
    log.textContent = m.chat.map(([n, t]) => `${n}: ${t}`).join('\n') || 'Nobody has said anything yet.';
    log.style.whiteSpace = 'pre-line';
    box.appendChild(log);
    p.hidden = false; unlock(d);
  };
  api.hideMeeting = () => { const p = d.getElementById('wtMeetPanel'); if (p) { p.hidden = true; p.dataset.key = ''; } };

  // ---- the end: who won, and everyone's real role ----
  api.showEnd = (winner, onClose) => {
    const { p, box } = panel(d, 'wtEndPanel');
    box.appendChild(el(d, 'h2', winner.team === 'allies' ? '😇 The ALLIES win!' : '😈 The FOES win!'));
    box.appendChild(el(d, 'div', winner.reason, 'wtNote'));
    const list = el(d, 'div', undefined, 'wtLog'); list.style.whiteSpace = 'pre-line';
    list.textContent = winner.roster.map(([n, , role, rec, won]) => `${won ? '🏆' : '  '} ${n}: ${(ROLE_INFO[role] || ROLE_INFO.ally).emoji} ${(ROLE_INFO[role] || ROLE_INFO.ally).name}${rec ? ' (turned into a Foe)' : ''}`).join('\n');
    box.appendChild(list);
    box.appendChild(el(d, 'div', 'Press Q to play another round.', 'wtNote'));
    const b = el(d, 'button', 'OK'); b.addEventListener('click', e => { e.stopPropagation(); p.hidden = true; if (onClose) onClose(); });
    box.appendChild(b);
    p.hidden = false; unlock(d);
  };
  api.hideEnd = () => { const p = d.getElementById('wtEndPanel'); if (p) p.hidden = true; };

  // ---- the hold bar (hold right-click or E for 3 seconds) ----
  api.hold = frac => {
    let h = d.getElementById('wtHold');
    if (frac === null) { if (h) h.hidden = true; return; }
    if (!h) { h = el(d, 'div'); h.id = 'wtHold'; h.appendChild(el(d, 'div')); d.body.appendChild(h); }
    h.hidden = false;
    h.firstChild.style.width = `${Math.round(Math.min(1, frac) * 100)}%`;
  };

  // ---- the keys, in the controls box (the mode owns these keys while it is on) ----
  let ctlOn = null;
  api.paintControls = (on, lines) => {
    const box = d.getElementById('controlsBox');
    if (!box || ctlOn === on) return;
    ctlOn = on;
    let g = d.getElementById('wtControls');
    if (on && !g) { g = el(d, 'div', undefined, 'cb-g'); g.id = 'wtControls'; box.insertBefore(g, box.children[1] || null); }
    if (g) {
      g.hidden = !on;
      if (on) { g.textContent = ''; g.appendChild(el(d, 'u', 'Who Can You Trust?')); for (const l of lines) { const r = el(d, 'div'); const [k, ...t] = l.split('|'); r.appendChild(el(d, 'b', k)); r.appendChild(d.createTextNode(` ${t.join('|')}`)); g.appendChild(r); } }
    }
    for (const gr of box.querySelectorAll('.cb-g')) if (gr !== g && /powers 1-3/.test(gr.textContent)) gr.hidden = on;     // E Q R Z belong to the mode
  };
  api.destroy = () => { ctlOn = null; for (const id of ['wtTaskPanel', 'wtNamePanel', 'wtMeetPanel', 'wtEndPanel', 'wtHold']) { const e = d.getElementById(id); if (e) e.remove(); } api.paintControls(false, []); };
  return api;
}
