// The trade screen and the raid bar. Both are built here from code (no index.html changes) the first time they are needed.
import { itemIcon, itemName } from './items.js';

let styled = false;
function addStyle() {
  if (styled || typeof document === 'undefined') return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
  #tradePanel { position: fixed; inset: 0; z-index: 49; background: rgba(0,0,0,.8); overflow: auto; display: flex; justify-content: center; padding: 16px; }
  #tradePanel[hidden] { display: none; }
  #tradePanel .box { width: min(560px, 100%); display: flex; flex-direction: column; gap: 10px; }
  #tradePanel h2 { font-size: 14px; text-align: center; margin: 8px 0 0; color: #fff; }
  #tradeInfo { text-align: center; color: #7dffa8; font-size: 11px; min-height: 14px; }
  #tradeMsg { text-align: center; min-height: 14px; color: #ffdd55; font-size: 10px; }
  .trade-row { display: grid; grid-template-columns: auto 1fr auto; gap: 8px; align-items: center; background: rgba(255,255,255,.08); padding: 6px 8px; color: #fff; font-size: 10px; }
  .trade-row .tr { display: flex; align-items: center; gap: 4px; }
  .trade-row .to { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .trade-row img { width: 28px; height: 28px; image-rendering: pixelated; }
  .trade-row button { width: auto; padding: 8px 10px; font-size: 9px; }
  .trade-row button:disabled { opacity: .45; cursor: default; }
  #raidBar { position: fixed; top: 92px; left: 50%; transform: translateX(-50%); z-index: 12; width: min(420px, 80vw); color: #fff; font-size: 11px; text-align: center; text-shadow: 1px 1px 0 #000; }
  #raidBar[hidden] { display: none; }
  #raidTrack { margin-top: 5px; height: 8px; background: #3a0e0e; border: 2px solid #000; }
  #raidFill { height: 100%; width: 100%; background: #d8402a; }
  #fatigue { position: fixed; left: 12px; bottom: 120px; z-index: 12; color: #ffd24a; font-size: 11px; text-shadow: 1px 1px 0 #000; }
  #fatigue[hidden] { display: none; }`;
  document.head.appendChild(s);
}

let panel = null, raid = null, fat = null;
const el = (tag, id, parent) => { const e = document.createElement(tag); if (id) e.id = id; parent.appendChild(e); return e; };

function ensurePanel() {
  addStyle();
  if (panel) return panel;
  panel = el('div', 'tradePanel', document.body);
  panel.hidden = true;
  const box = el('div', '', panel); box.className = 'box';
  el('h2', 'tradeTitle', box); el('div', 'tradeInfo', box); el('div', 'tradeMsg', box); el('div', 'tradeList', box);
  const done = el('button', 'tradeDone', box); done.type = 'button'; done.textContent = 'Done';
  done.addEventListener('click', e => { e.stopPropagation(); closeTrade(); });
  window.addEventListener('keydown', e => { if (e.code === 'Escape' && panel && !panel.hidden) closeTrade(); });
  return panel;
}

const icon = id => itemIcon(id).toDataURL();
const stack = ([id, n]) => `<span class="tr"><img alt="" src="${icon(id)}">${n > 1 ? n + ' x ' : ''}${itemName(id)}</span>`;

// Show the trades of `shop`. api: { have(id), trade(i), hero }. api.trade(i) returns a message to show.
let current = null;
export function openTrade(shop, title, api) {
  ensurePanel();
  try { document.exitPointerLock(); } catch (e) { /* not locked */ }
  current = { shop, title, api };
  render('');
  panel.hidden = false;
}
export function closeTrade() { if (panel) panel.hidden = true; current = null; }
export const tradeOpen = () => !!panel && !panel.hidden;

function render(msg) {
  const { shop, title, api } = current;
  document.getElementById('tradeTitle').textContent = title;
  document.getElementById('tradeInfo').textContent = api.hero ? 'Hero of the Village: cheaper trades today!' : '';
  document.getElementById('tradeMsg').textContent = msg;
  const list = document.getElementById('tradeList');
  list.innerHTML = '';
  shop.offers.forEach((t, i) => {
    const price = api.price(t), left = t.max - shop.uses[i];
    const row = document.createElement('div');
    row.className = 'trade-row';
    row.innerHTML = `${stack([t.give[0], price])}<span class="to">→ ${stack(t.get)} <small>(${left} left)</small></span><button type="button">Trade</button>`;
    const btn = row.querySelector('button');
    btn.disabled = left <= 0 || api.have(t.give[0]) < price;
    btn.addEventListener('click', e => { e.stopPropagation(); render(api.trade(i)); });
    list.appendChild(row);
  });
}

// ---------- the raid bar ----------
export function setRaidBar(info) {                // info: { text, frac } or null
  if (typeof document === 'undefined') return;
  addStyle();
  if (!raid) {
    raid = el('div', 'raidBar', document.body);
    el('div', 'raidText', raid);
    const track = el('div', 'raidTrack', raid); el('div', 'raidFill', track);
    raid.hidden = true;
  }
  raid.hidden = !info;
  if (!info) return;
  document.getElementById('raidText').textContent = info.text;
  document.getElementById('raidFill').style.width = `${(info.frac * 100).toFixed(1)}%`;
}

// ---------- status line (Mining Fatigue, Bad Omen, Hero of the Village) ----------
export function setStatus(lines) {
  if (typeof document === 'undefined') return;
  addStyle();
  if (!fat) { fat = el('div', 'fatigue', document.body); fat.hidden = true; }
  fat.hidden = !lines.length;
  const text = lines.join('|');
  if (fat.dataset.t !== text) { fat.dataset.t = text; fat.innerHTML = lines.map(l => `<div>${l}</div>`).join(''); }
}
