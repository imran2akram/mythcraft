// The Companion Book and the command menu (DOM, no Three.js). companions.js opens them with a small `ui` object:
//   list() the records, levelOf(rec), maxHp(rec), pause() (stops game input, returns the function that carries on), toast(t, x),
//   canRide(rec), summon(rec) -> 'ok' | 'full' | 'already', home(rec), rename(rec, name), order(rec, state), ride(rec)
// One overlay at a time, built in JS so index.html stays untouched (except the touch button).
import { STATES, STATE_LABEL, MAX_ACTIVE, activeOf, xpForLevel, MAX_LEVEL, nameOf, tameKind, charOf } from './companionlogic.js';
import { lookFor } from './characters.js';

const FONT = "'Press Start 2P', monospace";
let root = null, resume = null, keyHandler = null;

function style() {
  if (document.getElementById('cpStyle')) return;
  const st = document.createElement('style');
  st.id = 'cpStyle';
  st.textContent = `
  #cpRoot { position: fixed; inset: 0; z-index: 49; background: rgba(18,13,38,.93); overflow: auto; display: flex; justify-content: center; padding: 12px; font-family: ${FONT}; color: #f3eeff; font-size: 10px; }
  #cpRoot .box { width: min(860px, 100%); display: flex; flex-direction: column; gap: 10px; }
  #cpRoot.menu { background: rgba(18,13,38,.6); align-items: center; }
  #cpRoot.menu .box { width: min(340px, 100%); background: #251d44; border: 2px solid #43377a; padding: 12px; }
  #cpRoot h2 { font-size: 16px; margin: 4px 0; color: #ffb938; text-align: center; line-height: 1.4; }
  #cpRoot p { margin: 0; color: #b3a8d6; line-height: 1.6; text-align: center; }
  #cpRoot button { font: inherit; width: auto; margin: 0; text-shadow: none; border: 2px solid #43377a; background: #31275a; color: #f3eeff; padding: 7px 10px; cursor: pointer; }
  #cpRoot button:hover:not(:disabled) { background: #43377a; }
  #cpRoot button.on { background: #ffb938; color: #2a1a00; border-color: #ffb938; }
  #cpRoot button:disabled { opacity: .45; cursor: not-allowed; }
  #cpRoot button:focus-visible, #cpRoot input:focus-visible { outline: 3px solid #fff; }
  #cpRoot .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 8px; }
  #cpRoot .card { background: #251d44; border: 2px solid #43377a; padding: 8px; display: flex; flex-direction: column; gap: 6px; }
  #cpRoot .card.out { border-color: #ffb938; }
  #cpRoot .top { display: flex; gap: 8px; align-items: center; }
  #cpRoot .fig { flex: none; width: 22px; height: 40px; position: relative; image-rendering: pixelated; }
  #cpRoot .fig i { position: absolute; display: block; }
  #cpRoot input { font: inherit; background: #150f2c; color: #f3eeff; border: 2px solid #43377a; padding: 5px 6px; width: 100%; box-sizing: border-box; }
  #cpRoot .info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; line-height: 1.5; }
  #cpRoot .sub { color: #b3a8d6; font-size: 8px; }
  #cpRoot .bar { height: 6px; background: #150f2c; } #cpRoot .bar i { display: block; height: 100%; }
  #cpRoot .row { display: flex; flex-wrap: wrap; gap: 5px; }
  #cpRoot .row button { padding: 5px 7px; font-size: 8px; }
  #cpRoot .empty { background: #251d44; border: 2px dashed #43377a; padding: 20px; color: #b3a8d6; line-height: 1.8; text-align: center; }
  `;
  document.head.appendChild(st);
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hex = n => `#${(n >>> 0).toString(16).padStart(6, '0')}`;

export const isOpen = () => !!root;
export function close() {
  if (keyHandler) window.removeEventListener('keydown', keyHandler, true);
  keyHandler = null;
  if (root) { root.remove(); root = null; }
  if (resume) { const r = resume; resume = null; r(); }
}
function open(ui, cls) {
  style();
  if (root) { root.remove(); root = null; if (keyHandler) window.removeEventListener('keydown', keyHandler, true); keyHandler = null; }
  else resume = ui.pause ? ui.pause() : null;
  root = document.createElement('div');
  root.id = 'cpRoot';
  root.className = cls;
  root.innerHTML = '<div class="box"></div>';
  document.body.appendChild(root);
  keyHandler = e => {
    if (e.code === 'Escape' || e.code === 'KeyJ') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.target && e.target.tagName === 'INPUT') e.stopPropagation();       // typing a name must not trigger game keys
  };
  window.addEventListener('keydown', keyHandler, true);
  root.addEventListener('mousedown', e => { if (e.target === root && cls === 'menu') close(); });
  return root.firstChild;
}

// A little block figure in the character's colours.
function figure(id) {
  const l = lookFor(id) || {};
  const skin = hex(l.skin ?? 0xd9a477), shirt = hex(l.shirt ?? 0x3cb4c8), pants = hex(l.pants ?? 0x3a3a8a);
  return `<div class="fig"><i style="left:5px;top:0;width:12px;height:12px;background:${skin}"></i><i style="left:3px;top:12px;width:16px;height:16px;background:${shirt}"></i>`
    + `<i style="left:4px;top:28px;width:14px;height:12px;background:${pants}"></i>${l.wings ? `<i style="left:-2px;top:12px;width:5px;height:12px;background:${hex(l.wings)}"></i><i style="left:19px;top:12px;width:5px;height:12px;background:${hex(l.wings)}"></i>` : ''}</div>`;
}

// ---------- the Companion Book ----------
export function openBook(ui) {
  const box = open(ui, 'book');
  render(ui, box);
}
function render(ui, box) {
  const list = ui.list();
  const out = activeOf(list).length;
  box.innerHTML = `<h2>📖 Companion Book</h2><p>${out} of ${MAX_ACTIVE} companions are with you. The others rest here. Press J or Esc to close.</p>`
    + (list.length ? '<div class="grid"></div>' : '<div class="empty">No companions yet.<br>Find a wild myth, hold its offering and right-click it.<br>Creatures: Myth Treat. Dragons and beasts: raw meat. Gods: Golden Offering. Heroes: Hero\'s Banner.</div>')
    + '<div class="row" style="justify-content:center"><button data-x="close">Close</button></div>';
  box.querySelector('[data-x="close"]').onclick = close;
  const grid = box.querySelector('.grid');
  if (!grid) return;
  for (const rec of list) grid.appendChild(card(ui, rec, box));
}
function card(ui, rec, box) {
  const lvl = ui.levelOf(rec), mx = ui.maxHp(rec), hp = Math.max(0, Math.round(rec.hp));
  const into = rec.xp - xpForLevel(lvl), need = lvl >= MAX_LEVEL ? 1 : xpForLevel(lvl + 1) - xpForLevel(lvl);
  const c = document.createElement('div');
  c.className = 'card' + (rec.active ? ' out' : '');
  c.innerHTML = `<div class="top">${figure(rec.id)}<div class="info"><input maxlength="16" value="${esc(rec.name)}" aria-label="Name" data-x="name">`
    + `<span class="sub">${esc(nameOf(rec.id))} · ${esc(tameKind(rec.id))} · Level ${lvl}${lvl >= MAX_LEVEL ? ' (max)' : ''}</span>`
    + `<span class="sub">Health ${hp} / ${mx}</span><div class="bar"><i style="width:${Math.min(100, hp / mx * 100)}%;background:#e0525a"></i></div>`
    + `<div class="bar"><i style="width:${lvl >= MAX_LEVEL ? 100 : Math.min(100, into / need * 100)}%;background:#6fe08a"></i></div></div></div>`
    + `<div class="row">${rec.active ? '<button data-x="home">Send home</button>' : '<button data-x="summon">Bring out</button>'}${rec.active && ui.canRide(rec) ? '<button data-x="ride">Ride</button>' : ''}</div>`
    + (rec.active ? `<div class="row">${STATES.map(s => `<button data-s="${s}" class="${rec.state === s ? 'on' : ''}">${esc(STATE_LABEL[s])}</button>`).join('')}</div>` : '<div class="sub">Resting in the book.</div>');
  const name = c.querySelector('[data-x="name"]');
  name.onchange = () => { ui.rename(rec, name.value); name.value = rec.name; };
  const on = (sel, fn) => { const b = c.querySelector(sel); if (b) b.onclick = fn; };
  on('[data-x="home"]', () => { ui.home(rec); render(ui, root.firstChild); });
  on('[data-x="summon"]', () => { const r = ui.summon(rec); if (r === 'ok') render(ui, root.firstChild); });
  on('[data-x="ride"]', () => { close(); ui.ride(rec); });
  for (const b of c.querySelectorAll('[data-s]')) b.onclick = () => { ui.order(rec, b.dataset.s); render(ui, root.firstChild); };
  return c;
}

// ---------- the command menu (right-click a companion) ----------
export function openMenu(ui, rec) {
  const box = open(ui, 'menu');
  const ch = charOf(rec.id);
  box.innerHTML = `<h2>${esc(rec.name)}</h2><p>${esc(ch ? ch.name : '')} · Level ${ui.levelOf(rec)} · Health ${Math.round(rec.hp)} / ${ui.maxHp(rec)}</p>`
    + `<div class="row" style="flex-direction:column">${STATES.map(s => `<button data-s="${s}" class="${rec.state === s ? 'on' : ''}">${esc(STATE_LABEL[s])}</button>`).join('')}`
    + `${ui.canRide(rec) ? '<button data-x="ride">Ride</button>' : ''}<button data-x="home">Send home</button><button data-x="book">Companion Book</button><button data-x="close">Close</button></div>`;
  for (const b of box.querySelectorAll('[data-s]')) b.onclick = () => { ui.order(rec, b.dataset.s); close(); ui.toast(`🐾 ${rec.name}`, STATE_LABEL[b.dataset.s]); };
  const on = (sel, fn) => { const b = box.querySelector(sel); if (b) b.onclick = fn; };
  on('[data-x="ride"]', () => { close(); ui.ride(rec); });
  on('[data-x="home"]', () => { ui.home(rec); close(); });
  on('[data-x="book"]', () => openBook(ui));
  on('[data-x="close"]', close);
}
