// The Character Maker form ("Make your own" tab of the character picker).
// It builds a custom character definition (see customchars.js) and hands it to `onSave`.
import { POWERS } from './powers.js';
import { PARTS, MAX_NAME, makeLook, validateDef, newCustomId, powerAllowed } from './customchars.js';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
const hex = v => v.replace('#', '').toLowerCase();
const colour = (value, label) => {
  const i = el('input');
  i.type = 'color';
  i.value = `#${value}`;
  i.setAttribute('aria-label', label);
  return i;
};
const PART_NAMES = { wings: 'Wings', horns: 'Horns', antlers: 'Antlers', tail: 'Tail', ears: 'Ears', snout: 'Snout', beak: 'Beak', fin: 'Fin', cape: 'Cape', crown: 'Crown', halo: 'Halo', helmet: 'Helmet', hat: 'Hat' };
const PART_DEFAULT = { wings: 'cfd8dc', horns: 'e8e0c0', antlers: '6a4a2a', tail: '8a6a4a', ears: '8a6a4a', snout: '8a6a4a', beak: 'f5b52a', fin: '3a8aa8', cape: '9a2a2a', crown: 'f5c542', halo: 'ffe08a', helmet: 'a8a8b8', hat: '5a4a6a' };

// box: where to build the form. pool(): the power keys that can be picked (unlocked ones, or all in Creative/cheats).
export function makeMaker(box, { pool, onSave }) {
  box.className = 'maker';
  let editId = null;
  const f = {};   // the form fields

  const msg = el('div', 'note');
  f.name = el('input');
  f.name.type = 'text';
  f.name.maxLength = MAX_NAME;
  f.name.placeholder = 'Name (up to 16 letters)';
  f.name.setAttribute('aria-label', 'Character name');
  f.skin = colour('d9a477', 'Skin colour');
  f.shirt = colour('3cb4c8', 'Shirt colour');
  f.pants = colour('3a3a8a', 'Pants colour');
  f.scale = el('input');
  f.scale.type = 'range'; f.scale.min = '0.6'; f.scale.max = '1.6'; f.scale.step = '0.1'; f.scale.value = '1';
  f.scale.setAttribute('aria-label', 'Size');
  f.role = 'player';
  const roleBtns = ['player', 'hunter'].map(r => {
    const b = el('button', 'chip', r === 'player' ? 'Player' : 'Hunter');
    b.type = 'button';
    b.addEventListener('click', () => { f.role = r; paintRole(); });
    return b;
  });
  f.parts = {};
  const partRow = el('div', 'maker-parts');
  for (const p of PARTS.filter(x => x !== 'scale')) {
    const wrap = el('label', 'maker-part');
    const on = el('input'); on.type = 'checkbox';
    const c = colour(PART_DEFAULT[p], `${PART_NAMES[p]} colour`);
    wrap.append(on, document.createTextNode(` ${PART_NAMES[p]} `), c);
    partRow.appendChild(wrap);
    f.parts[p] = { on, c };
  }
  f.p1 = el('select'); f.p2 = el('select');
  f.p1.setAttribute('aria-label', 'First power (E)'); f.p2.setAttribute('aria-label', 'Second power (Q)');
  const save = el('button', '', 'Save character');
  save.type = 'button';

  const row = (label, ...kids) => { const d = el('div', 'maker-row'); d.append(el('span', '', label), ...kids); return d; };
  box.append(row('Name', f.name), row('Skin', f.skin), row('Shirt', f.shirt), row('Pants', f.pants), row('Size', f.scale),
    el('div', 'maker-label', 'Parts (tick the ones you want)'), partRow, row('Role', ...roleBtns),
    el('div', 'maker-label', 'Powers: only the ones you have unlocked (all of them in Creative or with cheats)'),
    row('E', f.p1), row('Q', f.p2), save, msg);

  function paintRole() {
    roleBtns.forEach((b, i) => b.classList.toggle('on', ['player', 'hunter'][i] === f.role));
    paintPowers();
  }
  // Fill the two power lists. Hunter powers show up for the Hunter role only.
  function paintPowers() {
    const keys = pool().filter(k => POWERS[k] && powerAllowed(k, f.role));
    for (const sel of [f.p1, f.p2]) {
      const keep = sel.value;
      sel.innerHTML = '';
      sel.appendChild(new Option('(no power)', ''));
      for (const k of keys) sel.appendChild(new Option(POWERS[k].name + (POWERS[k].hunter ? ' (hunter)' : ''), k));
      sel.value = keys.includes(keep) ? keep : '';
    }
  }

  function read() {
    const parts = {};
    for (const p of Object.keys(f.parts)) if (f.parts[p].on.checked) parts[p] = hex(f.parts[p].c.value);
    const powers = [f.p1.value, f.p2.value].filter(Boolean);
    return { id: editId || newCustomId(), name: f.name.value, role: f.role,
      look: makeLook(hex(f.skin.value), hex(f.shirt.value), hex(f.pants.value), parts, Number(f.scale.value)), powers };
  }

  save.addEventListener('click', () => {
    const def = read();
    if (!def.name.trim()) { msg.textContent = 'Give your character a name first.'; return; }
    if (def.powers.length === 2 && def.powers[0] === def.powers[1]) { msg.textContent = 'Pick two different powers.'; return; }
    const clean = validateDef(def);
    if (!clean) { msg.textContent = 'Something is not right. Check the name and powers.'; return; }
    msg.textContent = onSave(clean) || '';
  });

  return {
    // Open the form empty, or with a saved character to edit.
    open(def) {
      editId = def ? def.id : null;
      msg.textContent = '';
      f.name.value = def ? def.name : '';
      f.role = def ? def.role : 'player';
      const toks = def ? def.look.split(' ') : ['d9a477', '3cb4c8', '3a3a8a'];
      f.skin.value = `#${toks[0]}`; f.shirt.value = `#${toks[1]}`; f.pants.value = `#${toks[2]}`;
      f.scale.value = '1';
      for (const p of Object.keys(f.parts)) { f.parts[p].on.checked = false; f.parts[p].c.value = `#${PART_DEFAULT[p]}`; }
      for (const t of toks.slice(3)) {
        const [k, v] = t.split(':');
        if (k === 'scale') f.scale.value = v;
        else if (f.parts[k]) { f.parts[k].on.checked = true; f.parts[k].c.value = `#${v}`; }
      }
      paintRole();
      f.p1.value = def && def.powers[0] && [...f.p1.options].some(o => o.value === def.powers[0]) ? def.powers[0] : '';
      f.p2.value = def && def.powers[1] && [...f.p2.options].some(o => o.value === def.powers[1]) ? def.powers[1] : '';
      if (def && def.powers.some(k => ![f.p1.value, f.p2.value].includes(k))) msg.textContent = 'Some of its powers are still locked, so they are not shown. Saving drops them.';
    },
    setMessage(t) { msg.textContent = t; },
  };
}
