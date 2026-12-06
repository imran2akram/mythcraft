// The screens for mcui.js: the Recipe Book panel beside the crafting grid, the Anvil screen and the Game Rules list.
// Mythcraft's own art (drawn here), like Minecraft's layout. ctx comes from main.js.
import * as MCU from './mcui.js';
import * as WR from './worldrules.js';

const KEY = 'mythcraft.recipePanel';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } },
  set(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* private window: just forget it */ } },
};

function css() {
  if (document.getElementById('mcuiStyle')) return;
  const st = document.createElement('style');
  st.id = 'mcuiStyle';
  st.textContent = `
  #inv { gap: 10px; }
  #rbBtn { width: 34px; height: 34px; padding: 0; border: 3px solid; border-color: #fff #555 #555 #fff; background: #8b8b8b; cursor: pointer; display: flex; align-items: center; justify-content: center; }
  #rbBtn.on { border-color: #555 #fff #fff #555; background: #6f9e6f; }
  #rbBtn canvas { width: 22px; height: 22px; image-rendering: pixelated; }
  #mcRB { display: none; flex-direction: column; gap: 6px; width: 300px; max-height: 88vh; background: #c6c6c6; border: 4px solid; border-color: #fff #555 #555 #fff; padding: 8px; color: #404040; font-size: 12px; }
  #mcRB .tabs { display: flex; flex-wrap: wrap; gap: 3px; }
  #mcRB .tabs button { width: auto; text-shadow: none; font-size: 11px; padding: 3px 5px; border: 2px solid; border-color: #fff #555 #555 #fff; background: #8b8b8b; color: #111; cursor: pointer; }
  #mcRB .tabs button.on { background: #6f9e6f; border-color: #555 #fff #fff #555; color: #fff; }
  #mcRB input { width: 100%; box-sizing: border-box; font-size: 14px; padding: 4px 6px; border: 2px solid #555; background: #fff; color: #111; }
  #mcRBGrid { display: grid; grid-template-columns: repeat(auto-fill, 38px); gap: 2px; overflow-y: auto; align-content: start; min-height: 120px; max-height: 340px; background: #8b8b8b; padding: 3px; }
  .rbSlot { position: relative; width: 38px; height: 38px; background: #b8b8b8; border: 2px solid; border-color: #555 #fff #fff #555; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0; }
  .rbSlot img { width: 28px; height: 28px; image-rendering: pixelated; pointer-events: none; }
  .rbSlot.no { background: #a35a5a; }
  .rbSlot.no img { opacity: .45; filter: grayscale(.8); }
  .rbSlot.no::after { content: ''; position: absolute; inset: 0; background: rgba(255,60,60,.28); pointer-events: none; }
  .rbSlot.yes:hover { outline: 2px solid #3fd35a; }
  #mcRB .note { font-size: 11px; opacity: .8; }
  .slot.ghost::before { content: ''; position: absolute; inset: 4px; background: var(--g) center/contain no-repeat; opacity: .38; pointer-events: none; image-rendering: pixelated; }
  @media (max-width: 820px) { #inv { flex-direction: column; overflow-y: auto; justify-content: flex-start; } #mcRB { width: 100%; max-height: 38vh; } }
  /* the Anvil */
  #anvilArea { display: none; flex-direction: column; gap: 8px; margin-bottom: 14px; }
  #anvilArea .row { display: flex; align-items: center; gap: 12px; }
  #anvilArea .slot { width: 44px; height: 44px; cursor: pointer; border-color: #555 #fff #fff #555; }
  #anvilOut { width: 52px !important; height: 52px !important; }
  #anvilName { box-sizing: border-box; font-size: 14px; padding: 4px 6px; border: 2px solid #555; background: #fff; color: #111; width: 220px; }
  #anvilCost { font-size: 12px; font-weight: bold; min-height: 16px; }
  #anvilCost.bad { color: #b00; } #anvilCost.good { color: #2a7a2a; }
  #anvilNote { font-size: 11px; opacity: .8; min-height: 14px; }
  /* Game Rules list */
  .ruleRow button { padding: 8px; }
  .ruleNote { margin: 2px 0 0; }
  `;
  document.head.appendChild(st);
}

// ---------- the little green book button (Mythcraft's own drawing) ----------
function bookIcon() {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 16;
  const g = c.getContext('2d');
  const r = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  r('#1f5a2b', 2, 2, 12, 12); r('#3fa356', 3, 3, 10, 10); r('#f3ead0', 5, 4, 7, 9); r('#1f5a2b', 4, 3, 2, 11);
  r('#7a6a3a', 7, 6, 4, 1); r('#7a6a3a', 7, 8, 4, 1); r('#7a6a3a', 7, 10, 3, 1);
  return c;
}

// ---------- Recipe Book panel ----------
// ctx: { inv, craft(), screen(), iconURL(id), fill(entry, all), toast(a,b), hasGrid(screen) }
let panel = null, btn = null, grid = null, search = null, tabs = null, craftBtn = null, noteEl = null;
let st = { open: false, cat: 'all', craftable: false };
let ghostCells = null;

export function initPanel(ctx) {
  css();
  st = { ...st, ...store.get() };
  const host = document.getElementById('inv');
  panel = document.createElement('div');
  panel.id = 'mcRB';
  panel.innerHTML = '<div class="tabs" id="mcRBTabs"></div><input id="mcRBSearch" type="text" placeholder="Search recipes..." autocomplete="off" spellcheck="false"><div id="mcRBGrid"></div><div class="note" id="mcRBNote"></div>';
  host.insertBefore(panel, host.firstChild);
  tabs = panel.querySelector('#mcRBTabs'); search = panel.querySelector('#mcRBSearch'); grid = panel.querySelector('#mcRBGrid'); noteEl = panel.querySelector('#mcRBNote');
  for (const [key, label] of MCU.CATEGORIES) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.cat = key; b.textContent = label;
    b.addEventListener('click', () => { st.cat = key; save(); renderPanel(ctx); });
    tabs.appendChild(b);
  }
  craftBtn = document.createElement('button');
  craftBtn.type = 'button'; craftBtn.dataset.cat = 'craftable'; craftBtn.textContent = 'Craftable';
  craftBtn.addEventListener('click', () => { st.craftable = !st.craftable; save(); renderPanel(ctx); });
  tabs.appendChild(craftBtn);
  search.addEventListener('input', () => renderPanel(ctx));
  // the button, left of the crafting grid
  btn = document.createElement('button');
  btn.id = 'rbBtn'; btn.type = 'button'; btn.title = 'Recipe Book';
  btn.appendChild(bookIcon());
  btn.addEventListener('click', () => { st.open = !st.open; save(); ghostCells = null; ctx.refresh(); });
  const area = document.getElementById('craftArea');
  area.insertBefore(btn, area.firstChild);
}
const save = () => store.set({ open: st.open, cat: st.cat, craftable: st.craftable });

// Is the cursor in one of our text boxes? (main.js leaves the keys alone then)
export const typing = () => !!document.activeElement && ['mcRBSearch', 'anvilName'].includes(document.activeElement.id);

// Show or hide the panel for the open screen, and redraw it.
export function renderPanel(ctx) {
  if (!panel) return;
  const screen = ctx.screen();
  const has = ctx.hasGrid(screen);
  btn.style.display = has ? '' : 'none';
  btn.classList.toggle('on', st.open);
  const show = has && st.open;
  panel.style.display = show ? 'flex' : 'none';
  if (!show) return;
  for (const b of tabs.children) b.classList.toggle('on', b.dataset.cat === 'craftable' ? st.craftable : b.dataset.cat === st.cat);
  const list = MCU.panelRecipes(screen, { query: search.value, cat: st.cat, craftableOnly: st.craftable, inv: ctx.inv });
  const have = new Set(MCU.panelRecipes(screen, { inv: ctx.inv }).filter(e => MCU.canCraftNow(e, countOf(ctx.inv))));
  grid.innerHTML = '';
  for (const e of list.slice(0, 240)) {
    const b = document.createElement('button');
    const ok = have.has(e);
    b.type = 'button';
    b.className = 'rbSlot ' + (ok ? 'yes' : 'no');
    const img = document.createElement('img'); img.alt = ''; img.src = ctx.iconURL(e.out[0]);
    b.appendChild(img);
    b.title = `${e.name}${e.out[1] > 1 ? ' x' + e.out[1] : ''}${ok ? '' : '\nMissing: ' + (MCU.lacking(e, ctx.inv).map(m => `${m.label} ${m.have}/${m.need}`).join(', ') || 'items')}`;
    b.addEventListener('click', ev => ctx.fill(e, ev.shiftKey));
    grid.appendChild(b);
  }
  noteEl.textContent = list.length ? 'Click: fill the grid. Shift-click: as many as you can.' : 'No recipes found.';
}
const countOf = inv => { const c = {}; for (const s of inv) if (s) c[s.id] = (c[s.id] || 0) + s.count; return c; };

// A faint picture of where the items go (when you lack some). Pass null to clear it.
export function setGhost(cells) { ghostCells = cells; }
export function applyGhost(ctx, craft) {
  const g = document.getElementById('craftGrid');
  if (!g) return;
  [...g.children].forEach((el, i) => {
    const id = ghostCells && !craft[i] ? ghostCells[i] : 0;
    el.classList.toggle('ghost', !!id);
    if (id) el.style.setProperty('--g', `url(${ctx.iconURL(id)})`); else el.style.removeProperty('--g');
  });
}
export const panelOpen = () => st.open;
export function focusSearch() { if (search) search.focus(); }

// ---------- the Anvil screen ----------
let anv = null;
// Build the anvil area once: left slot, right slot, output, a rename box and the cost line.
export function buildAnvil(host, handlers) {
  css();
  if (anv) return anv;
  const area = document.createElement('div');
  area.id = 'anvilArea';
  area.innerHTML = `<input id="anvilName" maxlength="24" placeholder="Rename..." autocomplete="off" spellcheck="false">
    <div class="row"><div class="slot" id="anvilL"><img alt=""><em></em></div><span>+</span><div class="slot" id="anvilR"><img alt=""><em></em></div><span>➜</span><div class="slot" id="anvilOut"><img alt=""><em></em></div></div>
    <div id="anvilCost"></div><div id="anvilNote"></div>`;
  host.insertBefore(area, document.getElementById('creativeArea'));
  anv = { area, name: area.querySelector('#anvilName'), l: area.querySelector('#anvilL'), r: area.querySelector('#anvilR'), out: area.querySelector('#anvilOut'),
    cost: area.querySelector('#anvilCost'), note: area.querySelector('#anvilNote') };
  anv.l.addEventListener('click', () => handlers.slot(0));
  anv.r.addEventListener('click', () => handlers.slot(1));
  anv.out.addEventListener('click', () => handlers.take());
  anv.name.addEventListener('input', () => handlers.changed());
  return anv;
}
export const anvilEls = () => anv;
export const anvilVisible = on => { if (anv) anv.area.style.display = on ? 'flex' : 'none'; };
export function setAnvilName(text) { if (anv) anv.name.value = text || ''; }
export const anvilName = () => (anv ? anv.name.value : '');

// Show the result line: cost in levels, "Too expensive!", or what is wrong.
export function paintAnvil(r, levels) {
  if (!anv) return;
  if (!r.out) { anv.cost.textContent = r.error || ''; anv.cost.className = r.error ? 'bad' : ''; anv.note.textContent = ''; return; }
  if (r.tooExpensive) { anv.cost.textContent = 'Too expensive!'; anv.cost.className = 'bad'; }
  else if (r.free) { anv.cost.textContent = 'Creative: free'; anv.cost.className = 'good'; }
  else { anv.cost.textContent = `Enchantment cost: ${r.cost} level${r.cost === 1 ? '' : 's'}${levels < r.cost ? ` (you have ${levels})` : ''}`; anv.cost.className = levels >= r.cost ? 'good' : 'bad'; }
  anv.note.textContent = r.note || '';
}

// ---------- Game Rules list ----------
// Fill `box` with one row per rule. `rules` is the { name: value } object being edited (the full rules). onChange(name, value).
export function paintRules(box, rules, onChange) {
  css();
  box.innerHTML = '';
  for (const name of WR.visibleRules()) {
    const d = WR.GAME_RULES[name];
    const row = document.createElement('div');
    row.className = 'row2 ruleRow';
    const label = document.createElement('span');
    label.textContent = d.label;
    const b = document.createElement('button');
    b.type = 'button';
    const show = () => { b.textContent = d.type === 'bool' ? (rules[name] ? 'ON' : 'OFF') : String(rules[name]); };
    show();
    b.addEventListener('click', () => {
      if (d.type === 'bool') rules[name] = !rules[name];
      else rules[name] = rules[name] >= d.max ? d.min : rules[name] + (rules[name] < 8 ? 2 : 8);
      if (d.type === 'int') rules[name] = Math.min(d.max, rules[name]);
      show();
      onChange(name, rules[name]);
    });
    row.append(label, b);
    const note = document.createElement('div');
    note.className = 'note ruleNote';
    note.textContent = d.info;
    box.append(row, note);
  }
}

