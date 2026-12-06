// The character picker: a search box, civilisation tabs and a scrolling list.
// It keeps the chosen id in a hidden input (and fires 'change' on it), so the rest of the menu just reads the input.
import { CHARACTERS, canPick } from './progress.js';
import { CIVS } from './characters.js';
import { makeMaker } from './charmaker.js';
import { loadCustom, upsertCustom, deleteCustom } from './customchars.js';
import { makeMixBar } from './mixpicker.js';
import { loadMixes, memberLimit } from './mixes.js';

const KIND_ICON = { creature: '🐾', god: '⚡', hero: '🛡️' };
export const civName = id => (CIVS.find(c => c.id === id) || { name: id }).name;
export const kindName = k => ({ creature: 'Creature', god: 'God', hero: 'Hero' }[k] || k);

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

// Does a character match what was typed? Name, civilisation, kind and story are searched.
export function matches(c, text) {
  const t = text.trim().toLowerCase();
  if (!t) return true;
  return [c.name, civName(c.civ), kindName(c.kind), c.blurb].some(s => s.toLowerCase().includes(t));
}

// Build the picker inside `box`. `input` is the hidden input that holds the id.
export function makePicker(box, input, role = 'player', opts = {}) {
  const st = { role, civ: 'all', text: '', view: 'list' };     // view: list, make (Make your own) or mine (My Characters)
  box.className = 'picker';
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Search: name, civilisation, god, hero...';
  search.setAttribute('aria-label', 'Search characters');
  const tabs = el('div', 'picker-tabs');
  const list = el('div', 'picker-list');
  const views = el('div', 'picker-tabs');
  const makerBox = el('div');
  const maker = makeMaker(makerBox, { pool: opts.powerPool || (() => []), onSave: saveMade });
  // the Mix button and the current mix (at the top of the character's details when the page gives a place for it)
  const mixRoot = el('div');
  const mixBar = makeMixBar(mixRoot, {
    role: () => st.role, limit: () => (opts.mixLimit ? opts.mixLimit() : memberLimit(false)), pool: opts.powerPool || (() => []),
    current: () => input.value, select: id => choose(id),
  });
  if (opts.mixBox) opts.mixBox.replaceChildren(mixRoot);
  box.append(views, search, tabs, list, makerBox);
  if (!opts.mixBox) box.appendChild(mixRoot);

  const visible = () => CHARACTERS.filter(c => c.civ !== 'custom' && canPick(c, st.role) && (st.civ === 'all' || c.civ === st.civ) && matches(c, st.text));

  function paintTabs() {
    tabs.innerHTML = '';
    const civs = CIVS.filter(v => v.id !== 'custom' && CHARACTERS.some(c => canPick(c, st.role) && c.civ === v.id));
    const add = (id, label) => {
      const b = el('button', `chip${st.civ === id ? ' on' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => { st.civ = id; paint(); });
      tabs.appendChild(b);
    };
    if (civs.length > 1) add('all', 'All');
    for (const v of civs) add(v.id, `${v.icon} ${v.name}`);
  }

  // My Characters: the saved custom characters for this role, with Edit and Delete.
  function paintMine() {
    list.innerHTML = '';
    const mine = loadCustom();
    const shown = mine.filter(d => canPick({ id: d.id, hunter: d.role === 'hunter' }, st.role));
    if (!shown.length) {
      list.appendChild(el('div', 'picker-empty', mine.length ? 'No characters for this role yet. Hunters see Hunter characters.' : 'Nothing here yet. Use "Make your own".'));
      return;
    }
    for (const d of shown) {
      const row = el('div', 'maker-row');
      const b = el('button', `pick${d.id === input.value ? ' on' : ''}`, `🎨 ${d.name}${d.role === 'hunter' ? ' 🎯' : ''}`);
      b.type = 'button';
      b.addEventListener('click', () => choose(d.id));
      const ed = el('button', 'chip', 'Edit');
      ed.type = 'button';
      ed.addEventListener('click', () => { st.view = 'make'; maker.open(d); paint(); });
      const del = el('button', 'chip', 'Delete');
      del.type = 'button';
      del.addEventListener('click', () => {
        if (del.dataset.armed !== '1') { del.dataset.armed = '1'; del.textContent = 'Sure?'; return; }
        deleteCustom(d.id);
        if (input.value === d.id) choose(st.role === 'hunter' ? 'wolf' : 'player');
        paintList();
      });
      row.append(b, ed, del);
      list.appendChild(row);
    }
  }

  function paintList() {
    if (st.view === 'mine') { paintMine(); return; }
    list.innerHTML = '';
    const shown = visible();
    if (!shown.length) { list.appendChild(el('div', 'picker-empty', 'Nobody found. Try another word.')); return; }
    let last = null, grid = null;
    for (const c of shown) {
      if (c.civ !== last) {
        last = c.civ;
        list.appendChild(el('div', 'picker-head', civName(c.civ)));
        grid = el('div', 'picker-grid');
        list.appendChild(grid);
      }
      const b = el('button', `pick${c.id === input.value ? ' on' : ''}`, `${KIND_ICON[c.kind] || ''} ${c.name}`);
      b.type = 'button';
      b.title = `${kindName(c.kind)} · ${civName(c.civ)}`;
      b.addEventListener('click', () => { if (!mixBar.tryAdd(c.id)) choose(c.id); });
      grid.appendChild(b);
    }
    // saved mixes
    const mixes = loadMixes().filter(d => d.role === st.role && matches({ name: d.cname, civ: 'custom', kind: 'creature', blurb: '' }, st.text));
    if (mixes.length && st.civ === 'all') {
      list.appendChild(el('div', 'picker-head', '🧬 My Mixes'));
      const g = el('div', 'picker-grid');
      for (const d of mixes) {
        const b = el('button', `pick${d.id === input.value ? ' on' : ''}`, `🧬 ${d.cname}`);
        b.type = 'button';
        b.title = `Hybrid · Mythcraft Hybrids · made from ${d.name}`;
        const lk = d.look.split(' ').slice(0, 3).map(h => `#${h}`);      // the blended body colours
        b.style.borderLeft = `6px solid ${lk[1] || '#888'}`;
        b.style.background = `linear-gradient(90deg, ${lk[0]}33, ${lk[2]}33)`;
        b.addEventListener('click', () => { mixBar.stop(); choose(d.id); });
        g.appendChild(b);
      }
      list.appendChild(g);
    }
  }

  // Save from the maker form. Returns the text to show under the form.
  function saveMade(def) {
    const res = upsertCustom(def);
    if (res === 'full') return 'You can keep 30 characters. Delete one first.';
    if (res === 'failed') return 'Could not save. The browser may be blocking storage.';
    st.view = 'mine';
    if (canPick({ id: def.id, hunter: def.role === 'hunter' }, st.role)) choose(def.id);
    paint();
    return '';
  }

  function paintViews() {
    views.innerHTML = '';
    for (const [id, label] of [['list', 'Characters'], ['make', '🎨 Make your own'], ['mine', 'My Characters']]) {
      const b = el('button', `chip${st.view === id ? ' on' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => { st.view = id; if (id === 'make') maker.open(null); paint(); });
      views.appendChild(b);
    }
  }

  function paint() {
    paintViews();
    const make = st.view === 'make';
    search.hidden = tabs.hidden = st.view !== 'list';
    list.hidden = make;
    makerBox.hidden = !make;
    if (!make) { paintTabs(); paintList(); }
  }
  function choose(id) {
    input.value = id;
    input.dispatchEvent(new Event('change'));
    paintList();
    mixBar.sync();
  }
  search.addEventListener('input', () => { st.text = search.value; paintList(); });

  paint();
  mixBar.sync();
  return {
    // The role changed (Player or Hunter): keep a valid pick and show the right list.
    setRole(newRole) {
      st.role = newRole;
      st.civ = 'all';
      st.text = '';
      search.value = '';
      const cur = CHARACTERS.find(c => c.id === input.value);
      if (!cur || !canPick(cur, newRole)) choose(newRole === 'hunter' ? 'wolf' : 'player');
      if (st.view === 'make') maker.open(null);
      mixBar.stop();
      paint();
      mixBar.sync();
    },
    refresh: paint,
  };
}
