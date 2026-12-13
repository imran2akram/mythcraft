// Overmon screens (DOM and 2D canvas, no Three.js): the starter choice, the Overmon screen (box, squad, powers), the catching
// ring, the arena confirm and the real-time arena battle. overmon.js opens them; all rules are in overmonlogic.js.
// One overlay at a time, built in JS so index.html stays untouched. A small `ui` object from the game gives it what it needs:
//   state() the saved Overmon state, save(), orbs() how many Catch Orbs you carry, takeOrb(), giveOrbs(n), health() (to stop when you are hurt),
//   pause() (stops the game input, returns the function that carries on), toast(title, text)
import * as L from './overmonlogic.js';
import * as K from './overmonkeeper.js';

const { SP, EL_COLOR } = L;
const FONT = "'Press Start 2P', monospace";
let root = null, resume = null, raf = 0, keyHandler = null, cleanup = null;

function style() {
  if (document.getElementById('ovStyle')) return;
  const st = document.createElement('style');
  st.id = 'ovStyle';
  st.textContent = `
  #ovRoot { position: fixed; inset: 0; z-index: 49; background: rgba(18,13,38,.93); overflow: auto; display: flex; justify-content: center; padding: 12px; font-family: ${FONT}; color: #f3eeff; font-size: 10px; }
  #ovRoot .box { width: min(860px, 100%); display: flex; flex-direction: column; gap: 10px; align-items: stretch; }
  #ovRoot h2 { font-size: 16px; margin: 4px 0; color: #ffb938; text-align: center; line-height: 1.4; }
  #ovRoot h3 { font-size: 12px; margin: 8px 0 2px; color: #ffb938; }
  #ovRoot p { margin: 0; color: #b3a8d6; line-height: 1.6; text-align: center; }
  #ovRoot .chips { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
  #ovRoot .chip { background: #251d44; border: 2px solid #43377a; padding: 4px 8px; }
  #ovRoot .chip b { color: #ffb938; }
  #ovRoot button { font: inherit; width: auto; margin: 0; text-shadow: none; border: 2px solid #43377a; background: #31275a; color: #f3eeff; padding: 7px 10px; cursor: pointer; }
  #ovRoot button:hover:not(:disabled) { background: #43377a; }
  #ovRoot button.go:hover:not(:disabled) { background: #ffc96a; }
  #ovRoot button.go { background: #ffb938; color: #2a1a00; border-color: #ffb938; }
  #ovRoot button:disabled { opacity: .45; cursor: not-allowed; }
  #ovRoot button:focus-visible { outline: 3px solid #fff; }
  #ovRoot .starters, #ovRoot .row { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
  #ovRoot .starter { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 150px; }
  #ovRoot .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 8px; }
  #ovRoot .card { background: #251d44; border: 2px solid #43377a; padding: 8px; display: flex; gap: 8px; align-items: center; }
  #ovRoot .card.on { border-color: #ffb938; }
  #ovRoot .card canvas { background: #31275a; flex: none; }
  #ovRoot .info { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1; line-height: 1.5; }
  #ovRoot .sub { color: #b3a8d6; font-size: 8px; }
  #ovRoot .el { display: inline-block; padding: 1px 5px; color: #1a1530; font-size: 8px; text-transform: uppercase; }
  #ovRoot .xp { height: 5px; background: #150f2c; } #ovRoot .xp i { display: block; height: 100%; background: #6fe08a; }
  #ovRoot .stage { position: relative; border: 3px solid #43377a; background: #0f0c1f; width: min(100%, calc((100vh - 190px) * 4 / 3)); aspect-ratio: 4/3; align-self: center; }
  #ovRoot canvas.cv { display: block; width: 100%; height: 100%; image-rendering: pixelated; touch-action: none; cursor: pointer; }
  #ovRoot .bar { background: #251d44; border: 2px solid #43377a; padding: 8px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  #ovRoot .msg { flex: 1 1 200px; line-height: 1.6; color: #b3a8d6; } #ovRoot .msg strong { color: #f3eeff; }
  #ovRoot .energy { flex: 1 1 100%; height: 16px; background: #150f2c; border: 2px solid #43377a; position: relative; }
  #ovRoot .energy i { position: absolute; inset: 0 auto 0 0; background: #8d6bff; width: 0; }
  #ovRoot .energy span { position: absolute; inset: 0; text-align: center; font-size: 8px; line-height: 14px; }
  #ovRoot .pows { display: flex; flex-wrap: wrap; gap: 6px; flex: 1 1 100%; }
  #ovRoot .trainers { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px; }
  #ovRoot .trainer { display: flex; flex-direction: column; align-items: center; gap: 4px; min-height: 150px; padding: 8px; }
  #ovRoot .trainer.on { border-color: #ffb938; background: #43377a; }
  #ovRoot input { font: inherit; background: #150f2c; color: #f3eeff; border: 2px solid #43377a; padding: 10px; width: 200px; text-align: center; }
  #ovRoot .big { min-height: 48px; padding: 10px 16px; }
  #ovRoot .say { background: #251d44; border: 2px solid #43377a; padding: 12px; line-height: 1.7; text-align: center; color: #f3eeff; min-height: 60px; }
  #ovRoot .where { display: flex; gap: 8px; align-items: center; background: #251d44; border: 2px solid #43377a; padding: 8px; }
  #ovRoot .where .info { flex: 1; }
  #ovRoot .res { position: absolute; inset: 0; background: rgba(18,13,38,.92); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 14px; }
  `;
  document.head.appendChild(st);
}

function open(ui) {
  style();
  close();
  root = document.createElement('div');
  root.id = 'ovRoot';
  root.innerHTML = '<div class="box"></div>';
  document.body.appendChild(root);
  resume = ui.pause ? ui.pause() : null;
  return root.firstChild;
}
export function close() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  if (keyHandler) window.removeEventListener('keydown', keyHandler, true);
  keyHandler = null;
  if (cleanup) { const c = cleanup; cleanup = null; c(); }
  if (root) { root.remove(); root = null; }
  if (resume) { const r = resume; resume = null; r(); }
}
export const isOpen = () => !!root;
function onKey(fn) {
  if (keyHandler) window.removeEventListener('keydown', keyHandler, true);
  keyHandler = e => { if (fn(e)) { e.preventDefault(); e.stopPropagation(); } };
  window.addEventListener('keydown', keyHandler, true);
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chip = (label, v) => `<span class="chip">${label} <b>${v}</b></span>`;
const elTag = el => `<span class="el" style="background:${EL_COLOR[el]}">${el}</span>`;

// ---------- drawing an Overmon with blocks (2D canvas) ----------
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
// (x, y) is the middle of the feet line, s the size. dir 1 faces right.
export function drawMon(g, sp, x, y, s, dir = 1, t = 0) {
  const bw = s * 0.9 * sp.w, bh = s * 0.62 * sp.h, bob = Math.round(Math.sin(t * 5) * s * 0.03), ec = EL_COLOR[sp.el];
  g.save(); g.translate(Math.round(x), Math.round(y + bob)); g.scale(dir, 1);
  R(g, 'rgba(0,0,0,.28)', -bw * 0.55, 2, bw * 1.1, s * 0.07);
  const lw = bw * 0.2, ly = s * 0.18, top = -ly - bh;
  if (sp.wings) { const f = Math.sin(t * 14) * 0.15; g.globalAlpha = 0.7; R(g, sp.wings, -bw * 0.95, top + bh * 0.1, bw * 0.5, bh * (0.7 + f)); R(g, sp.wings, bw * 0.3, top - bh * 0.1, bw * 0.4, bh * (0.6 + f)); g.globalAlpha = 1; }
  const tx = -bw / 2;
  if (sp.tail === 'flame') { const f = 1 + Math.sin(t * 12) * 0.12; R(g, '#ff9a3c', tx - s * 0.2, -ly - bh * 0.8, s * 0.2 * f, s * 0.3 * f); R(g, '#ffe27a', tx - s * 0.14, -ly - bh * 0.6, s * 0.1, s * 0.16); }
  else if (sp.tail === 'drop') { R(g, ec, tx - s * 0.18, -ly - bh * 0.7, s * 0.18, s * 0.26); R(g, '#ffffff', tx - s * 0.12, -ly - bh * 0.6, s * 0.05, s * 0.06); }
  else if (sp.tail === 'bolt') { R(g, '#ffe14a', tx - s * 0.12, -ly - bh * 0.5, s * 0.12, s * 0.12); R(g, '#ffe14a', tx - s * 0.24, -ly - bh * 0.8, s * 0.12, s * 0.3); R(g, '#ffe14a', tx - s * 0.12, -ly - bh * 1.0, s * 0.12, s * 0.12); }
  else if (sp.tail === 'leaf') { R(g, '#8ee06a', tx - s * 0.2, -ly - bh * 0.9, s * 0.2, s * 0.1); R(g, '#6fd66a', tx - s * 0.14, -ly - bh * 0.7, s * 0.14, s * 0.08); }
  R(g, sp.col, -bw * 0.4, -ly, lw, ly); R(g, sp.col, bw * 0.2, -ly, lw, ly);                 // legs
  R(g, sp.col, -bw / 2, top, bw, bh);                                                         // body
  R(g, sp.col2, -bw * 0.15, top + bh * 0.45, bw * 0.62, bh * 0.5);                            // belly
  const hs = s * 0.42, hx = bw * 0.08, hy = top - hs * 0.55;                                  // head
  R(g, sp.col, hx, hy, hs * 1.2, hs);
  R(g, sp.col2, hx + hs * 0.55, hy + hs * 0.55, hs * 0.65, hs * 0.3);
  R(g, '#ffffff', hx + hs * 0.2, hy + hs * 0.25, hs * 0.26, hs * 0.26); R(g, '#ffffff', hx + hs * 0.72, hy + hs * 0.25, hs * 0.26, hs * 0.26);
  R(g, '#1c1433', hx + hs * 0.3, hy + hs * 0.3, hs * 0.14, hs * 0.18); R(g, '#1c1433', hx + hs * 0.82, hy + hs * 0.3, hs * 0.14, hs * 0.18);
  const cx = hx + hs * 0.6;
  switch (sp.top) {
    case 'point': R(g, sp.col, hx, hy - hs * 0.4, hs * 0.3, hs * 0.45); R(g, sp.col, hx + hs * 0.9, hy - hs * 0.4, hs * 0.3, hs * 0.45); break;
    case 'fin': R(g, ec, cx - hs * 0.12, hy - hs * 0.5, hs * 0.2, hs * 0.55); break;
    case 'leaf': R(g, '#3d8f3a', cx - hs * 0.05, hy - hs * 0.4, hs * 0.1, hs * 0.4); R(g, '#9be36f', cx, hy - hs * 0.5, hs * 0.4, hs * 0.18); break;
    case 'antenna': R(g, sp.col, hx + hs * 0.1, hy - hs * 0.5, hs * 0.08, hs * 0.5); R(g, sp.col, hx + hs * 1.0, hy - hs * 0.5, hs * 0.08, hs * 0.5); R(g, '#fff7c0', hx + hs * 0.05, hy - hs * 0.62, hs * 0.18, hs * 0.16); R(g, '#fff7c0', hx + hs * 0.95, hy - hs * 0.62, hs * 0.18, hs * 0.16); break;
    case 'spikes': for (const k of [0.1, 0.5, 0.9]) R(g, sp.col2, hx + hs * k, hy - hs * 0.35, hs * 0.22, hs * 0.4); break;
    case 'horn': R(g, sp.col2, cx + hs * 0.1, hy - hs * 0.6, hs * 0.2, hs * 0.65); break;
    case 'round': R(g, sp.col, hx - hs * 0.1, hy - hs * 0.2, hs * 0.35, hs * 0.35); R(g, sp.col, hx + hs * 0.95, hy - hs * 0.2, hs * 0.35, hs * 0.35); break;
    case 'crown': for (const k of [0.1, 0.5, 0.9]) R(g, '#fff2a6', hx + hs * k, hy - hs * (k === 0.5 ? 0.55 : 0.35), hs * 0.22, hs * (k === 0.5 ? 0.6 : 0.4)); break;
    default: break;
  }
  g.restore();
}
function portrait(canvas, sp) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false; g.clearRect(0, 0, canvas.width, canvas.height);
  drawMon(g, sp, canvas.width * 0.5, canvas.height * 0.82, canvas.width * 0.6, 1, 0);
}
const portraits = (el) => el.querySelectorAll('canvas[data-sp]').forEach(c => portrait(c, SP[c.dataset.sp]));

// ---------- the starter choice ----------
export function openStarter(ui, done) {
  const box = open(ui);
  box.innerHTML = `<h2>Choose your first Overmon</h2><p>Catch more in the wild with Catch Orbs, then take your squad into an Overmon Arena.</p>
    <div class="starters">${L.STARTERS.map(s => `<button class="starter" data-s="${s.id}"><canvas width="120" height="120" data-sp="${s.id}"></canvas><strong>${s.name}</strong>${elTag(s.el)}<span class="sub">${s.hp} HP · ${s.atk} Atk</span></button>`).join('')}</div>
    <div class="row"><button id="ovX">Not now</button></div>`;
  portraits(box);
  box.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => { const m = L.chooseStarter(ui.state(), b.dataset.s); ui.save(); close(); ui.toast('✨ A new friend!', `${SP[m.sp].name} joined your squad.`); if (done) done(m); }; });
  box.querySelector('#ovX').onclick = close;
  onKey(e => { if (e.code === 'Escape') { close(); return true; } return false; });
}

// ---------- the Overmon screen: squad, box, powers ----------
export function openOvermon(ui, onChange) {
  const st = ui.state();
  const box = open(ui);
  const draw = () => {
    const sq = L.squadMons(st);
    box.innerHTML = `<h2>Overmon</h2>
      ${trainerBlock(st, ui)}
      <div class="chips">${chip('Trainer level', L.trainerLevel(st.txp))}${chip('Overmon Skill', K.progress(st))}${chip('Catch Orbs', ui.orbs())}${chip('Star shards', st.shards)}${chip('Arena wins', st.wins)}</div>
      <p id="ovNote">Your squad (${sq.length} of ${L.SQUAD_MAX}) follows you and fights monsters. Win arena battles for star shards.</p>
      ${ui.orders ? `<h3>Orders (key .)</h3>
      <div class="row">${['follow', 'stay', 'battle', 'mine'].map(o => `<button data-ord="${o}" class="${ui.orders.current() === o ? 'go' : ''}">${ui.orders.label(o)}</button>`).join('')}
        <button id="ovAni">${ui.orders.animals() ? 'Battle animals: on' : 'Battle animals: off'}</button></div>
      <p class="sub">${ui.orders.help}</p>` : ''}
      <div class="row"><button id="ovFind" class="big">Find a Keeper</button><button id="ovWhere" class="big">Where to get Overmon</button>${ui.canTrade && ui.canTrade() ? '<button id="ovTrade" class="big">Trade with a player</button>' : ''}</div>
      <h3>Your Overmon (${st.team.length})</h3>
      <div class="grid">${st.team.map(m => { const sp = SP[m.sp], on = st.squad.includes(m.uid);
        return `<div class="card ${on ? 'on' : ''}"><canvas width="72" height="72" data-sp="${sp.id}"></canvas><div class="info"><strong>${sp.name}</strong>
          <div class="sub">${elTag(sp.el)} Lv ${m.lvl}</div><div class="sub">HP ${L.statOf(m, 'hp')} · Atk ${L.statOf(m, 'atk')}</div>
          <div class="xp" title="XP to next level"><i style="width:${Math.min(100, m.xp / L.xpToNext(m.lvl) * 100)}%"></i></div>
          <div class="sub">${m.orb === 1 ? (ui.inBag && ui.inBag(m.uid) ? 'In your bag (orb)' : 'Orb is in a chest') : 'In the box'}</div>
          <button data-u="${m.uid}" class="${on ? '' : 'go'}">${on ? 'In squad · rest' : 'Add to squad'}</button>
          ${m.orb === 1 && ui.inBag && !ui.inBag(m.uid) ? `<button data-cb="${m.uid}">Call back to box</button>` : ''}${m.orb === 0 && ui.makeOrb ? `<button data-mo="${m.uid}">Make an orb</button>` : ''}</div></div>`; }).join('')}</div>
      <h3>Trainer powers</h3>
      <div class="grid">${L.POWERS.map(p => { const lv = L.powerLevel(st, p.id), cost = L.powerCost(st, p.id);
        return `<div class="card ${lv ? 'on' : ''}" style="flex-direction:column;align-items:stretch"><div class="row" style="justify-content:space-between"><strong>${p.name}</strong><span class="sub">${lv ? 'Level ' + lv : 'Locked'} · ${p.cost} energy</span></div>
          <div class="sub">${p.desc}</div><button data-pw="${p.id}" ${cost === null || st.shards < cost ? 'disabled' : ''}>${cost === null ? 'Fully upgraded' : (lv ? 'Upgrade' : 'Unlock') + ' for ' + cost + ' shards'}</button></div>`; }).join('')}</div>
      <div class="row"><button id="ovX" class="go">Done (O)</button></div>`;
    portraits(box);
    box.querySelectorAll('[data-cb]').forEach(b => { b.onclick = () => { ui.callBack(+b.dataset.cb); ui.toast('🐾 Box', 'It is back in your box. The old orb is empty.'); if (onChange) onChange(); draw(); }; });
    box.querySelectorAll('[data-mo]').forEach(b => { b.onclick = () => { if (!ui.makeOrb(+b.dataset.mo)) ui.toast('🎒 Bag full', 'Make room for the orb first.'); if (onChange) onChange(); draw(); }; });
    box.querySelectorAll('[data-u]').forEach(b => { b.onclick = () => { const mm = L.monOf(st, +b.dataset.u); if (mm && mm.orb === 1 && ui.inBag && !ui.inBag(mm.uid) && !st.squad.includes(mm.uid)) { ui.toast('🐾 Squad', 'Its orb is not in your bag. Get it back, or call it back to the box.'); return; } const r = L.toggleSquad(st, +b.dataset.u); if (!r.ok) ui.toast('🐾 Squad', r.reason); ui.save(); if (onChange) onChange(); draw(); }; });
    box.querySelectorAll('[data-pw]').forEach(b => { b.onclick = () => { const r = L.buyPower(st, b.dataset.pw); if (!r.ok) ui.toast('⭐ Powers', r.reason); ui.save(); draw(); }; });
    box.querySelectorAll('[data-ord]').forEach(b => { b.onclick = () => { if (ui.orders.set(b.dataset.ord)) close(); else draw(); }; });
    const ani = box.querySelector('#ovAni'); if (ani) ani.onclick = () => { ui.orders.setAnimals(!ui.orders.animals()); draw(); };
    box.querySelector('#ovX').onclick = close;
    const fk = box.querySelector('#ovFind'); if (fk) fk.onclick = () => { ui.show('keeper'); close(); };
    const wh = box.querySelector('#ovWhere'); if (wh) wh.onclick = () => openWhere(ui, () => openOvermon(ui, onChange));
    const tr = box.querySelector('#ovTrade'); if (tr) tr.onclick = () => openTradeOffer(ui, () => openOvermon(ui, onChange));
    const ct = box.querySelector('#ovTrainer'); if (ct) ct.onclick = () => openTrainer(ui, () => openOvermon(ui, onChange));
  };
  draw();
  onKey(e => { if (e.code === 'Escape' || e.code === 'KeyO') { close(); return true; } return false; });
}

// ---------- catching ----------
// `wild` is { sp, lvl }. result(kind) gets 'caught', 'ran' (it ran off) or 'left' (you walked away).
export function openCatch(ui, wild, result) {
  const sp = SP[wild.sp], box = open(ui);
  box.innerHTML = `<div class="stage"><canvas class="cv" width="800" height="600"></canvas></div>
    <div class="bar"><div class="msg" id="ovMsg"></div><button id="ovThrow" class="go"></button><button id="ovLeave">Walk away</button></div>`;
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), msgEl = box.querySelector('#ovMsg'), throwB = box.querySelector('#ovThrow');
  g.imageSmoothingEnabled = false;
  const C = { phase: 'aim', t: 0, clock: 0, ring: L.RING_MAX, chance: 0, won: false, msg: '', health: ui.health() };
  const setMsg = () => {
    msgEl.innerHTML = C.msg || `Throw when the ring is small. <strong>${sp.name}</strong> is level ${wild.lvl}.`;
    throwB.textContent = `Throw orb (${ui.orbs()} left)`;
    throwB.disabled = ui.orbs() < 1 || C.phase !== 'aim';
    throwB.hidden = C.phase === 'done';
  };
  let finished = false;
  const finish = kind => { if (finished) return; finished = true; close(); result(kind); };
  const throwOrb = () => {
    if (C.phase !== 'aim' || !ui.takeOrb()) return;
    const q = L.ringQuality(C.ring);
    C.chance = L.catchChance(sp.rar, q, wild.lvl, K.catchBonus(ui.state())); C.phase = 'fly'; C.t = 0; C.msg = ''; setMsg();
  };
  throwB.onclick = throwOrb;
  box.querySelector('#ovLeave').onclick = () => finish('left');
  cv.addEventListener('pointerdown', throwOrb);
  onKey(e => { if (e.code === 'Space' || e.code === 'Enter') { throwOrb(); return true; } if (e.code === 'Escape') { finish('left'); return true; } return false; });
  setMsg();
  let last = performance.now();
  const frame = ts => {
    if (finished) return;
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts; C.clock += dt; C.t += dt;
    if (ui.health() < C.health - 0.01) { ui.toast('💥 Ouch!', 'You were hurt, so you stopped catching.'); finish('left'); return; }
    if (C.phase === 'aim') C.ring = L.RING_MAX - ((C.clock * L.RING_SPEED) % (L.RING_MAX - L.RING_MIN));
    else if (C.phase === 'fly' && C.t > 0.45) { C.phase = 'shake'; C.t = 0; }
    else if (C.phase === 'shake' && C.t > 1.3) {
      const r = L.throwResult(C.chance, Math.random(), Math.random());
      if (r === 'caught') { C.won = true; C.phase = 'done'; C.msg = `Caught! <strong>${sp.name}</strong> joined you.`; C.outcome = 'caught'; }
      else if (r === 'ran') { C.phase = 'done'; C.msg = `${sp.name} broke out and ran off.`; C.outcome = 'ran'; }
      else { C.phase = 'aim'; C.msg = ui.orbs() ? `So close. ${sp.name} broke out, try again.` : 'It broke out and you are out of orbs. Find an Orb Stop or craft more.'; }
      C.t = 0; setMsg();
    } else if (C.phase === 'done' && C.t > 1.6) { finish(C.outcome); return; }
    drawCatch(g, sp, wild, C);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}
const label = (g, s, x, y, align, size) => { g.textAlign = align || 'center'; g.font = `${size || 16}px ${FONT}`; g.fillStyle = '#1a1530'; g.fillText(s, x + 2, y + 2); g.fillStyle = '#fff'; g.fillText(s, x, y); };
function drawCatch(g, sp, wild, C) {
  g.fillStyle = '#2a2060'; g.fillRect(0, 0, 800, 330); g.fillStyle = '#2f6a46'; g.fillRect(0, 330, 800, 270); g.fillStyle = '#173b2c'; g.fillRect(0, 470, 800, 130);
  R(g, 'rgba(0,0,0,.25)', 300, 372, 200, 14);
  const hid = C.phase === 'shake' || (C.phase === 'done' && C.won), gone = C.phase === 'done' && !C.won;
  if (!hid && !gone) drawMon(g, sp, 400, 380, 260, 1, C.clock);
  if (C.phase === 'aim') {
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 4; g.strokeRect(400 - L.RING_MAX, 290 - L.RING_MAX, L.RING_MAX * 2, L.RING_MAX * 2);
    const q = L.ringQuality(C.ring); g.strokeStyle = q > 0.7 ? '#6fe08a' : q > 0.35 ? '#ffd23f' : '#ff7a45'; g.lineWidth = 8;
    g.strokeRect(400 - C.ring, 290 - C.ring, C.ring * 2, C.ring * 2);
  }
  let ox = 400, oy = 540, sc = 1;
  if (C.phase === 'fly') { const k = C.t / 0.45; oy = 540 - 250 * k - Math.sin(k * 3.14) * 90; sc = 1 - 0.3 * k; }
  if (C.phase === 'shake' || (C.phase === 'done' && C.won)) { oy = 320; sc = 0.9; ox = 400 + (C.phase === 'shake' ? Math.sin(C.t * 22) * 9 * Math.max(0, Math.sin(C.t * 5)) : 0); }
  if (!gone) drawOrb(g, ox, oy, 30 * sc);
  label(g, `${sp.name}  Lv ${wild.lvl}  ${sp.el}`, 400, 56, 'center', 20);
  if (C.phase === 'done' && C.won) label(g, 'Caught!', 400, 200, 'center', 40);
}
function drawOrb(g, x, y, r) {
  R(g, '#31275a', x - r, y - r, r * 2, r * 2); R(g, '#ffb938', x - r + 3, y - r + 3, r * 2 - 6, r - 3); R(g, '#d9d3f5', x - r + 3, y, r * 2 - 6, r - 3);
  R(g, '#31275a', x - r, y - 4, r * 2, 8); R(g, '#31275a', x - 9, y - 9, 18, 18); R(g, '#ffffff', x - 5, y - 5, 10, 10);
}

// ---------- the arena confirm ----------
export function openArenaConfirm(ui, place, go) {
  const t = L.tierOf(place.tier), st = ui.state(), sq = L.squadMons(st), box = open(ui);
  const avg = Math.round(sq.reduce((s, m) => s + m.lvl, 0) / Math.max(1, sq.length));
  box.innerHTML = `<h2>${esc(t.name)}</h2><div class="chips">${chip('Tier', place.tier)}${chip('Foes', t.foes)}${chip('Foe level', L.foeLevel(avg, place.tier))}</div>
    <p>Your squad fights on its own. Tap the arena to Spark enemies and use your trainer powers. Break the enemy core within ${L.BATTLE_SECONDS} seconds.</p>
    <div class="row"><button id="ovGo" class="go">Fight!</button><button id="ovX">Not now</button></div>`;
  box.querySelector('#ovGo').onclick = () => { close(); go(); };
  box.querySelector('#ovX').onclick = close;
  onKey(e => { if (e.code === 'Escape') { close(); return true; } return false; });
}

// ---------- the arena battle ----------
// done(result) gets { win, shards, xp, orbs, levelUps } (or null when you were hurt in the world and it was called off).
export function openBattle(ui, place, done) {
  const st = ui.state(), B = L.newBattle(st, place.tier);
  if (!B) return;
  const name = L.tierOf(place.tier).name, box = open(ui);
  const pows = L.POWERS.filter(p => st.powers[p.id] && p.id !== 'spark');
  box.innerHTML = `<div class="stage"><canvas class="cv" width="800" height="600"></canvas></div>
    <div class="bar"><div class="energy"><i id="ovEn"></i><span id="ovEnT"></span></div>
    <div class="pows">${pows.map(p => `<button data-p="${p.id}">${p.name} <small>${p.cost}</small></button>`).join('')}<button id="ovQuit" style="margin-left:auto">Give up</button></div>
    <div class="msg">Tap the arena to <strong>Spark</strong> enemies (2 energy). Your Overmon fight on their own.</div></div>`;
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), stage = box.querySelector('.stage');
  g.imageSmoothingEnabled = false;
  const health0 = ui.health();
  let finished = false;
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * 800 / r.width, y: (e.clientY - r.top) * 600 / r.height }; };
  cv.addEventListener('pointerdown', e => L.castPower(B, 'spark', pt(e)));
  box.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => L.castPower(B, b.dataset.p); });
  box.querySelector('#ovQuit').onclick = () => L.giveUp(B);
  onKey(e => {
    if (B.over) return false;
    if (e.code === 'Escape') { L.giveUp(B); return true; }
    const n = /^Digit([1-9])$/.exec(e.code);
    if (n && pows[+n[1] - 1]) { L.castPower(B, pows[+n[1] - 1].id); return true; }
    return false;
  });
  let last = performance.now(), clock = 0;
  const frame = ts => {
    if (finished) return;
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts; clock += dt;
    if (!B.over && ui.health() < health0 - 0.01) { finished = true; ui.toast('💥 Ouch!', 'You were hurt in the world, so the battle was called off.'); close(); done(null); return; }
    L.stepBattle(B, dt);
    drawBattle(g, B, name, clock);
    const en = box.querySelector('#ovEn');
    if (en) {
      en.style.width = (B.en / B.enMax * 100) + '%'; box.querySelector('#ovEnT').textContent = `Energy ${Math.floor(B.en)} / ${B.enMax}`;
      box.querySelectorAll('[data-p]').forEach(b => { const p = L.PW[b.dataset.p], cd = B.cds[p.id] || 0; b.disabled = cd > 0 || B.en < p.cost; b.firstChild.textContent = (cd > 0 ? `${p.name} ${Math.ceil(cd)}s` : p.name) + ' '; });
    }
    if (B.over) {
      finished = true;
      const r = L.settleBattle(st, B); r.gift = r.win ? K.arenaReward(st, place.tier) : null; ui.save(); if (r.orbs) ui.giveOrbs(r.orbs);
      const res = document.createElement('div');
      res.className = 'res';
      res.innerHTML = `<h2>${r.win ? 'Victory at ' + esc(name) : 'Your core fell'}</h2><p>${r.win ? 'The enemy core is down.' : 'Train your squad, unlock a power and try again.'} You earned <strong>${r.shards} star shards</strong>${r.orbs ? `, ${r.orbs} Catch Orbs` : ''} and ${r.xp} XP for each squad Overmon.${r.levelUps.length ? ' ' + esc(r.levelUps.join('. ')) + '.' : ''}${r.gift ? ` A wild <strong>${esc(SP[r.gift.sp].name)}</strong> (level ${r.gift.lvl}) was so impressed it joined you!` : r.win ? ` (${Math.round(K.arenaChance(place.tier) * 100)}% chance of a new Overmon: not this time.)` : ''}</p><button class="go" id="ovOk">Back to the world</button>`;
      stage.appendChild(res);
      res.querySelector('#ovOk').onclick = () => { close(); done(r); };
      onKey(e => { if (e.code === 'Enter' || e.code === 'Escape' || e.code === 'Space') { close(); done(r); return true; } return false; });
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}

function hpBar(g, x, y, w, f, col) { R(g, 'rgba(10,8,25,.85)', x - w / 2 - 1, y - 1, w + 2, 7); R(g, col, x - w / 2, y, w * Math.max(0, Math.min(1, f)), 5); }
function drawBattle(g, B, name, t) {
  const floor = ['#2c6a48', '#6a3a2c', '#3d3570'][B.tier - 1];
  g.fillStyle = '#17122e'; g.fillRect(0, 0, 800, 600);
  g.fillStyle = floor; g.fillRect(20, 130, 760, 340);
  g.fillStyle = 'rgba(255,255,255,.07)'; for (let x = 20; x < 780; x += 40) for (let y = 130; y < 470; y += 40) if (((x + y) / 40) % 2 === 0) g.fillRect(x, y, 40, 40);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(398, 130, 4, 340); g.fillRect(340, 270, 120, 4); g.fillRect(340, 326, 120, 4);
  B.cores.forEach((k, side) => {
    const cc = side ? '#ff6b6b' : '#63d3ff', b = Math.round(Math.sin(t * 3 + side) * 4);
    g.globalAlpha = 0.12; R(g, cc, k.x - 135, 165, 270, 270); g.globalAlpha = 1;
    R(g, 'rgba(0,0,0,.35)', k.x - 28, k.y + 26, 56, 10);
    R(g, cc, k.x - 8, k.y - 46 + b, 16, 12); R(g, cc, k.x - 18, k.y - 34 + b, 36, 20); R(g, cc, k.x - 26, k.y - 14 + b, 52, 14); R(g, cc, k.x - 14, k.y + b, 28, 24);
    R(g, 'rgba(255,255,255,.45)', k.x - 4, k.y - 36 + b, 8, 56);
  });
  for (const u of B.units.filter(u => !u.dead).sort((a, b) => a.y - b.y)) {
    const lx = (u.lunge || 0) * 60 * (u.dir || 1), big = u.kind === 'mon';
    if (big) drawMon(g, u.sp, u.x + lx, u.y + 16, 60, u.dir || (u.side ? -1 : 1), t + u.ph);
    else { R(g, 'rgba(0,0,0,.3)', u.x - 9, u.y + 9, 18, 5); const c = u.side ? '#ff8f8f' : '#8fdcff'; R(g, c, u.x + lx - 9, u.y - 9 + Math.sin(t * 6 + u.ph) * 2, 18, 18); R(g, '#1c1433', u.x + lx + (u.side ? -6 : 2), u.y - 4, 4, 4); }
    if (u.hit > 0) { g.globalAlpha = 0.5; R(g, '#ffffff', u.x - 18, u.y - 18, 36, 36); g.globalAlpha = 1; }
    if (u.frozen > 0) { g.globalAlpha = 0.55; R(g, '#bfe9ff', u.x - 24, u.y - 24, 48, 48); g.globalAlpha = 1; }
    if (u.shield > 0) { g.strokeStyle = '#ffe27a'; g.lineWidth = 3; g.strokeRect(u.x - 28, u.y - 28, 56, 56); }
    if (u.side === 0 && B.rush > 0) R(g, 'rgba(255,255,255,.6)', u.x - 38, u.y - 6, 14, 3);
    hpBar(g, u.x, u.y - (big ? 44 : 20), big ? 44 : 22, u.hp / u.max, u.side ? '#ff6b6b' : '#6fe08a');
    if (big) { g.font = `8px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(`${u.sp.name} ${u.lvl}`, u.x, u.y - 50); }
  }
  for (const f of B.fx) {
    const a = f.life / f.max; g.globalAlpha = Math.max(0, a);
    if (f.k === 'ring') { g.strokeStyle = f.col; g.lineWidth = 4; const r = f.r * (1.1 - a * 0.5); g.strokeRect(f.x - r, f.y - r, r * 2, r * 2); }
    else if (f.k === 'shot') { g.strokeStyle = f.col; g.lineWidth = 4; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x2, f.y2); g.stroke(); R(g, f.col, f.x2 - 6, f.y2 - 6, 12, 12); }
    else if (f.k === 'bolt') { g.strokeStyle = '#fff7c0'; g.lineWidth = 6; g.beginPath(); g.moveTo(f.x - 20, f.y - 260); g.lineTo(f.x + 12, f.y - 150); g.lineTo(f.x - 10, f.y - 90); g.lineTo(f.x, f.y); g.stroke(); }
    else if (f.k === 'star') { const yy = f.y - 300 * a; R(g, '#fff7c0', f.x + 40 * a - 10, yy - 10, 20, 20); R(g, '#ffe27a', f.x + 60 * a - 3, yy - 60, 6, 50); }
    else if (f.k === 'text') { g.font = `14px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#1a1530'; g.fillText(f.s, f.x + 1, f.y - (1 - a) * 26 + 1); g.fillStyle = f.col; g.fillText(f.s, f.x, f.y - (1 - a) * 26); }
    g.globalAlpha = 1;
  }
  const downs = B.units.filter(u => u.dead && u.kind === 'mon' && u.side === 0);
  downs.forEach((u, i) => { g.font = `9px ${FONT}`; g.textAlign = 'left'; g.fillStyle = '#ffd6d6'; g.fillText(`${u.sp.name} back in ${Math.ceil(u.resp)}s`, 40, 500 + 18 * i); });
  label(g, name, 400, 34, 'center', 16);
  const s = Math.max(0, Math.ceil(B.t)); label(g, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 400, 72, 'center', 22);
  label(g, 'Your core', 30, 96, 'left', 10); R(g, '#0d0a1f', 30, 104, 250, 14); R(g, '#63d3ff', 32, 106, 246 * Math.max(0, B.cores[0].hp / B.cores[0].max), 10);
  label(g, 'Enemy core', 770, 96, 'right', 10); R(g, '#0d0a1f', 520, 104, 250, 14); const f = Math.max(0, B.cores[1].hp / B.cores[1].max); R(g, '#ff6b6b', 522 + 246 * (1 - f), 106, 246 * f, 10);
}

// ---------- trainers, Keepers and "Where to get Overmon" ----------
// A small blocky trainer (2D canvas). (x, y) is the middle of the feet line, s the size.
export function drawTrainer(g, t, x, y, s) {
  const w = s * 0.34, h = s * 0.3;
  R(g, 'rgba(0,0,0,.28)', x - w * 0.8, y, w * 1.6, s * 0.05);
  R(g, t.pants, x - w / 2, y - s * 0.3, w * 0.45, s * 0.3); R(g, t.pants, x + w * 0.05, y - s * 0.3, w * 0.45, s * 0.3);
  R(g, t.shirt, x - w * 0.6, y - s * 0.62, w * 1.2, s * 0.34);
  R(g, t.skin, x - w * 0.85, y - s * 0.6, w * 0.25, s * 0.28); R(g, t.skin, x + w * 0.6, y - s * 0.6, w * 0.25, s * 0.28);
  R(g, t.skin, x - w * 0.5, y - s * 0.62 - h, w, h);
  R(g, t.hair, x - w * 0.55, y - s * 0.62 - h - s * 0.03, w * 1.1, s * 0.09);
  R(g, '#1c1433', x - w * 0.28, y - s * 0.62 - h * 0.6, w * 0.14, h * 0.2); R(g, '#1c1433', x + w * 0.14, y - s * 0.62 - h * 0.6, w * 0.14, h * 0.2);
  const top = y - s * 0.62 - h;
  if (t.hat === 'cap') { R(g, '#d9503f', x - w * 0.55, top - s * 0.08, w * 1.1, s * 0.09); R(g, '#d9503f', x, top, w * 0.8, s * 0.04); }
  else if (t.hat === 'band') R(g, '#fff', x - w * 0.55, top + h * 0.05, w * 1.1, s * 0.04);
  else if (t.hat === 'cross') { R(g, '#e03030', x - w * 0.08, top + s * 0.02, w * 0.16, s * 0.1); R(g, '#e03030', x - w * 0.2, top + s * 0.05, w * 0.4, s * 0.04); }
  else if (t.hat === 'beanie') R(g, '#ffb938', x - w * 0.55, top - s * 0.08, w * 1.1, s * 0.12);
  else if (t.hat === 'hard') { R(g, '#ffe14a', x - w * 0.6, top - s * 0.08, w * 1.2, s * 0.1); R(g, '#ffe14a', x - w * 0.3, top - s * 0.14, w * 0.6, s * 0.07); }
  else if (t.hat === 'goggles') { R(g, '#222', x - w * 0.55, top + h * 0.2, w * 1.1, s * 0.04); R(g, '#8fe3ff', x - w * 0.4, top + h * 0.12, w * 0.3, s * 0.07); R(g, '#8fe3ff', x + w * 0.1, top + h * 0.12, w * 0.3, s * 0.07); }
}
const trainerCanvases = el => el.querySelectorAll('canvas[data-tr]').forEach(c => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); drawTrainer(g, K.TR[c.dataset.tr], c.width / 2, c.height * 0.94, c.width * 0.95); });
// The trainer line on the Overmon screen.
function trainerBlock(st, ui) {
  const t = K.trainerOf(st);
  if (!t) return `<p>You have not chosen a trainer yet. <button id="ovTrainer" class="big">Choose your trainer</button></p>`;
  return `<div class="row"><canvas width="48" height="64" data-tr="${t.id}"></canvas><p style="text-align:left">Trainer <strong>${esc(st.trainer.name)}</strong> the ${t.title}.<br>Perk: ${esc(t.perk)}</p></div>`;
}

// "Choose your trainer": six looks with a perk each, an optional name of your own (12 letters), big buttons for touch.
export function openTrainer(ui, done) {
  const st = ui.state(), box = open(ui);
  let pick = null;
  box.innerHTML = `<h2>Choose your trainer</h2><p>Pick a look. Each trainer has a perk. You can give your trainer your own name.</p>
    <div class="trainers">${K.TRAINERS.map(t => `<button class="trainer" data-t="${t.id}"><canvas width="72" height="96" data-tr="${t.id}"></canvas><strong>${esc(t.title)}</strong><span class="sub">${esc(t.name)}</span><span class="sub">${esc(t.perk)}</span></button>`).join('')}</div>
    <div class="row"><input id="ovName" maxlength="${K.NAME_MAX}" placeholder="Your name (up to ${K.NAME_MAX} letters)" autocomplete="off"></div>
    <div class="row"><button id="ovGoT" class="go big" disabled>Pick a trainer</button><button id="ovX" class="big">Not now</button></div>`;
  trainerCanvases(box);
  const go = box.querySelector('#ovGoT'), nameIn = box.querySelector('#ovName');
  box.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => {
    pick = b.dataset.t;
    box.querySelectorAll('[data-t]').forEach(o => o.classList.toggle('on', o === b));
    nameIn.placeholder = K.TR[pick].name; go.disabled = false; go.textContent = `Be ${K.TR[pick].title}!`;
  }; });
  go.onclick = () => {
    if (!pick || !K.chooseTrainer(st, pick, nameIn.value)) return;
    ui.save(); close(); ui.toast('🎒 Trainer ready!', `${st.trainer.name} the ${K.TR[pick].title}: ${K.TR[pick].perk}`); if (done) done();
  };
  box.querySelector('#ovX').onclick = close;
  onKey(e => { if (e.target && e.target.tagName === 'INPUT') return e.code === 'Escape' ? (close(), true) : false; if (e.code === 'Escape') { close(); return true; } return false; });
}

// The Overmon Keeper's dialog. keeper: { key, biomeEls }; ui.ask(keeper) returns { ok, text, mon? }.
export function openKeeper(ui, keeper, onGift) {
  const st = ui.state(), box = open(ui);
  box.innerHTML = `<h2>${K.KEEPER_NAME}</h2><div class="say" id="ovSay"></div><canvas id="ovKm" width="96" height="96" style="align-self:center"></canvas>
    <p class="sub" id="ovGave"></p><div class="row"><button id="ovAsk" class="go big">Can I have an Overmon?</button><button id="ovX" class="big">Bye!</button></div>`;
  const say = box.querySelector('#ovSay'), cv = box.querySelector('#ovKm'), g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  const gave = K.gaveText(st, keeper.key);
  say.textContent = `Hello, trainer ${st.trainer ? st.trainer.name : ''}! I look after the Overmon of this place.`.replace('  ', ' ');
  box.querySelector('#ovGave').textContent = gave ? `I gave you before: ${gave}` : '';
  drawTrainer(g, { skin: '#f1c9a0', hair: '#cfcfd8', shirt: '#f4f1ff', pants: '#3a2f6a', hat: 'cross' }, 48, 92, 96);
  box.querySelector('#ovAsk').onclick = () => {
    const r = ui.ask(keeper);
    say.textContent = r.text;
    if (r.ok) { g.clearRect(0, 0, 96, 96); portrait(cv, SP[r.mon.sp]); ui.save(); ui.toast('🎁 A new Overmon!', `${SP[r.mon.sp].name} (level ${r.mon.lvl}) from the Keeper.`); if (onGift) onGift(r.mon); box.querySelector('#ovGave').textContent = K.gaveText(st, keeper.key) ? `I gave you: ${K.gaveText(st, keeper.key)}` : ''; }
  };
  box.querySelector('#ovX').onclick = close;
  onKey(e => { if (e.code === 'Escape') { close(); return true; } return false; });
}

// "Where to get Overmon": every way, with where to go and a "Show me" button for each.
// ui.biomeName(id), ui.show(kind, arg), ui.canTrade(), ui.keeperText().
export function openWhere(ui, back) {
  const st = ui.state(), box = open(ui), have = new Set(st.team.map(m => m.sp));
  const row = (title, text, kind, arg) => `<div class="where"><div class="info"><strong>${esc(title)}</strong><span class="sub">${esc(text)}</span></div>${kind ? `<button class="go big" data-show="${kind}" data-arg="${esc(arg || '')}">Show me</button>` : ''}</div>`;
  const missing = L.SPECIES.filter(s => !have.has(s.id));
  const catchRows = missing.map(s => { const ids = K.habitatBiomes(s.id), names = ids.slice(0, 4).map(i => ui.biomeName(i)), where = K.habitatExtra(s.id);
    return row(`${s.name} (${s.el})`, `Lives in: ${[...names, ...(ids.length > 4 ? ['and more'] : []), ...where].join(', ') || 'anywhere'}. Hold a Catch Orb and right-click it, or press Q to throw.`, 'biome', s.id); });
  box.innerHTML = `<h2>Where to get Overmon</h2><p>Every way to get a new Overmon. Tap Show me to point at the nearest spot.</p>
    <h3>1. Overmon Keepers</h3>${row('Ask a Keeper', `${ui.keeperText()} Ask once a day. You need Overmon Skill ${K.need(st)} (you have ${K.progress(st)}). Skill = your squad's levels + your power levels. Level up your squad and upgrade powers to raise it.`, 'keeper')}
    <h3>2. Catching in the wild</h3>${row('Orb Stops', 'Free Catch Orbs every 45 seconds.', 'orb_stop')}${catchRows.join('') || '<p>You have every kind! Amazing!</p>'}
    <h3>3. Trading</h3>${row('Trade with a player', ui.canTrade() ? 'Press "Trade with a player" on the Overmon screen: offer one of your Overmon to a nearby player. They accept or say no. You both have to agree.' : 'Trading needs a multiplayer world with another player near you.', ui.canTrade() ? 'player' : '')}
    <h3>4. Battles</h3>${row('Overmon Arenas', `Win an arena battle for a chance at a new Overmon: ${[1, 2, 3].map(t => `tier ${t} ${Math.round(K.arenaChance(t) * 100)}%`).join(', ')}.`, 'overmon_arena')}
    <div class="row"><button id="ovX" class="go big">Back</button></div>`;
  box.querySelectorAll('[data-show]').forEach(b => { b.onclick = () => { ui.show(b.dataset.show, b.dataset.arg); close(); }; });
  box.querySelector('#ovX').onclick = () => { if (back) back(); else close(); };
  onKey(e => { if (e.code === 'Escape') { if (back) back(); else close(); return true; } return false; });
}

// Trade: pick a nearby player and one of your Overmon. players: ui.tradePlayers() -> [{ peer, name }]. ui.offer(peer, uid).
export function openTradeOffer(ui, back) {
  const st = ui.state(), box = open(ui), players = ui.tradePlayers();
  let who = null, uid = null;
  box.innerHTML = `<h2>Trade with a player</h2><p>Offer one of your Overmon to a player near you. They must say yes, and you can never trade your last Overmon.</p>
    <h3>Who?</h3><div class="row">${players.length ? players.map(p => `<button class="big" data-p="${esc(p.peer)}">${esc(p.name)}</button>`).join('') : '<p>Nobody is near you right now (within 40 blocks).</p>'}</div>
    <h3>Which Overmon?</h3><div class="row">${st.team.map(m => `<button class="big" data-u="${m.uid}">${esc(SP[m.sp].name)} Lv ${m.lvl}</button>`).join('')}</div>
    <div class="row"><button id="ovSend" class="go big" disabled>Offer</button><button id="ovX" class="big">Back</button></div>`;
  const send = box.querySelector('#ovSend'), upd = () => { send.disabled = !(who && uid); };
  box.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { who = b.dataset.p; box.querySelectorAll('[data-p]').forEach(o => o.classList.toggle('go', o === b)); upd(); }; });
  box.querySelectorAll('[data-u]').forEach(b => { b.onclick = () => { uid = +b.dataset.u; box.querySelectorAll('[data-u]').forEach(o => o.classList.toggle('go', o === b)); upd(); }; });
  send.onclick = () => { const r = ui.offer(who, uid); ui.toast('🔁 Trade', r.text); if (r.ok) close(); };
  box.querySelector('#ovX').onclick = () => { if (back) back(); else close(); };
  onKey(e => { if (e.code === 'Escape') { if (back) back(); else close(); return true; } return false; });
}
// Someone offers you an Overmon: accept or decline.
export function openTradeAsk(ui, offer, answer) {
  const box = open(ui), sp = SP[offer.sp];
  box.innerHTML = `<h2>A trade offer!</h2><p><strong id="ovFrom"></strong> offers you <strong>${esc(sp.name)}</strong> (level ${offer.lvl}).</p><canvas width="120" height="120" data-sp="${sp.id}" style="align-self:center"></canvas>
    <div class="row"><button id="ovYes" class="go big">Accept</button><button id="ovNo" class="big">No thanks</button></div>`;
  box.querySelector('#ovFrom').textContent = offer.name;
  portraits(box);
  box.querySelector('#ovYes').onclick = () => { close(); answer(true); };
  box.querySelector('#ovNo').onclick = () => { close(); answer(false); };
  onKey(e => { if (e.code === 'Escape') { close(); answer(false); return true; } return false; });
}
