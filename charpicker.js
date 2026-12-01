// The character picker: a search box, civilisation tabs and a scrolling list.
// It keeps the chosen id in a hidden input (and fires 'change' on it), so the rest of the menu just reads the input.
import { CHARACTERS, canPick } from './progress.js';
import { CIVS } from './characters.js';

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
export function makePicker(box, input, role = 'player') {
  const st = { role, civ: 'all', text: '' };
  box.className = 'picker';
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Search: name, civilisation, god, hero...';
  search.setAttribute('aria-label', 'Search characters');
  const tabs = el('div', 'picker-tabs');
  const list = el('div', 'picker-list');
  box.append(search, tabs, list);

  const visible = () => CHARACTERS.filter(c => canPick(c, st.role) && (st.civ === 'all' || c.civ === st.civ) && matches(c, st.text));

  function paintTabs() {
    tabs.innerHTML = '';
    const civs = CIVS.filter(v => CHARACTERS.some(c => canPick(c, st.role) && c.civ === v.id));
    const add = (id, label) => {
      const b = el('button', `chip${st.civ === id ? ' on' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => { st.civ = id; paint(); });
      tabs.appendChild(b);
    };
    if (civs.length > 1) add('all', 'All');
    for (const v of civs) add(v.id, `${v.icon} ${v.name}`);
  }

  function paintList() {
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
      b.addEventListener('click', () => choose(c.id));
      grid.appendChild(b);
    }
  }

  function paint() { paintTabs(); paintList(); }
  function choose(id) {
    input.value = id;
    input.dispatchEvent(new Event('change'));
    paintList();
  }
  search.addEventListener('input', () => { st.text = search.value; paintList(); });

  paint();
  return {
    // The role changed (Player or Hunter): keep a valid pick and show the right list.
    setRole(newRole) {
      st.role = newRole;
      st.civ = 'all';
      st.text = '';
      search.value = '';
      const cur = CHARACTERS.find(c => c.id === input.value);
      if (!cur || !canPick(cur, newRole)) choose(newRole === 'hunter' ? 'wolf' : 'player');
      paint();
    },
    refresh: paint,
  };
}
