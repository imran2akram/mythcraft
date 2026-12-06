// The Mix button of the character picker. It sits at the top of the character's details: press Mix, tap another character
// in the list to add it, and so on up to the limit. The details show the current mix with each part removable, and the
// power keys (E Q R Z, N for a 5-mix) to put the pooled powers on. The mix is saved as you go (see mixes.js).
import { CHARACTERS } from './progress.js';
import { POWERS } from './powers.js';
import { isMemberOk, poolOf, slotCount, pickSlots, makeMix, upsertMix, deleteMix, renameMix, loadMixes, MAX_CNAME } from './mixes.js';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
export const SLOT_LABELS = ['E', 'Q', 'R', 'Z', 'N'];
const byId = id => CHARACTERS.find(c => c.id === id);

// root: the element to fill. opts: role() 'player'|'hunter', limit() max members now (3, or 5 for a Captain),
// pool() unlocked power ids, current() the chosen character id, select(id) choose a character in the picker.
export function makeMixBar(root, opts) {
  const st = { adding: false };
  root.className = 'mixbar';

  // the members of what is chosen now: a mix, or a single character that can be mixed
  function now() {
    const c = byId(opts.current());
    if (c && c.mix) return { mix: c, members: c.members.slice() };
    if (c && isMemberOk(c, opts.role())) return { mix: null, members: [c.id] };
    return null;
  }
  // Save a mix with these members: keep the powers it had, then fill the keys from the pool.
  function save(id, members, wanted) {
    const role = opts.role(), ok = new Set(opts.pool());
    const pool = poolOf(members, role).filter(k => ok.has(k));
    const keep = pickSlots(wanted, members, role, ok);
    const powers = keep.concat(pool.filter(k => !keep.includes(k))).slice(0, slotCount(members.length));
    const old = id ? loadMixes().find(x => x.id === id) : null;
    const def = makeMix(id, role, members, powers, old && old.cname);       // the name you gave it stays
    if (!def) return 'Something is not right with this mix.';
    const res = upsertMix(def);
    if (res === 'full') return 'You can keep 30 mixes. Delete one first.';
    if (res === 'failed') return 'Could not save. The browser may be blocking storage.';
    opts.select(def.id);
    return '';
  }

  function addMember(charId) {
    const cur = now(), c = byId(charId);
    if (!cur || !c || !isMemberOk(c, opts.role()) || cur.members.includes(c.id) || cur.members.length >= opts.limit()) return;
    st.adding = false;
    const msg = save(cur.mix ? cur.mix.id : null, [...cur.members, c.id], cur.mix ? cur.mix.powers : []);
    paint(msg);
  }
  function removeMember(charId) {
    const cur = now();
    const members = cur.members.filter(m => m !== charId);
    if (members.length < 2) {                      // one left: back to the plain character
      if (cur.mix) deleteMix(cur.mix.id);
      st.adding = false;
      opts.select(members[0]);
      return;
    }
    paint(save(cur.mix.id, members, cur.mix.powers));
  }
  function setSlots(sels) {
    const cur = now();
    const powers = sels.map(s => s.value).filter(Boolean);
    if (new Set(powers).size !== powers.length) { paint('Pick different powers for each key.'); return; }
    const def = makeMix(cur.mix.id, opts.role(), cur.members, powers, cur.mix.name);
    if (def && upsertMix(def) === 'ok') opts.select(def.id);
  }
  function rename(text) {
    const def = renameMix(loadMixes().find(x => x.id === now().mix.id), text);
    if (!def) { paint('Use letters, numbers and spaces (up to 16).'); return; }
    if (upsertMix(def) === 'ok') opts.select(def.id);
  }

  function paint(msg = '') {
    root.innerHTML = '';
    const cur = now();
    const limit = opts.limit();
    const btn = el('button', 'chip');
    btn.type = 'button';
    if (!cur) {
      btn.textContent = '🧬 Mix';
      btn.disabled = true;
      root.append(btn, el('div', 'note', 'Only the characters in the list can be mixed.'));
      return;
    }
    const n = cur.members.length, full = n >= limit;
    btn.textContent = full ? `Mix full (${n}/${limit})` : st.adding ? '🧬 Tap a character to add (tap here to cancel)' : `🧬 Mix${n > 1 ? ` (${n}/${limit})` : ''}`;
    btn.disabled = full;
    btn.classList.toggle('on', st.adding && !full);
    btn.addEventListener('click', () => { st.adding = !st.adding; paint(); });
    root.appendChild(btn);
    if (msg) root.appendChild(el('div', 'note', msg));
    if (!cur.mix) return;
    // the current mix, each part removable
    const m = cur.mix;
    root.appendChild(el('div', 'maker-label', `🧬 ${m.name} · ${m.civLabel}`));
    const nameRow = el('div', 'maker-row'), nameIn = el('input');
    nameIn.type = 'text';
    nameIn.maxLength = MAX_CNAME;
    nameIn.value = m.name;
    nameIn.setAttribute('aria-label', 'Name of your creature');
    nameIn.addEventListener('change', () => rename(nameIn.value));
    nameRow.append(el('span', '', 'Name'), nameIn);
    root.appendChild(nameRow);
    root.appendChild(el('div', 'note', `Made from: ${m.members.map(x => byId(x).name).join(' + ')}`));
    root.appendChild(el('div', 'note', m.story));
    root.appendChild(el('div', 'note', `⭐ Hybrid bonus: ${m.bonus.name} (${m.bonus.text})`));
    const parts = el('div', 'maker-row');
    for (const m of cur.members) {
      const x = el('button', 'chip', `${byId(m).name} ✕`);
      x.type = 'button';
      x.title = `Take ${byId(m).name} out of the mix`;
      x.addEventListener('click', () => removeMember(m));
      parts.appendChild(x);
    }
    root.appendChild(parts);
    // power keys
    const ok = new Set(opts.pool());
    const pool = poolOf(cur.members, opts.role()).filter(k => ok.has(k));
    const sels = [];
    for (let i = 0; i < slotCount(n); i++) {
      const sel = el('select');
      sel.setAttribute('aria-label', `Power on ${SLOT_LABELS[i]}`);
      sel.appendChild(new Option('(no power)', ''));
      for (const k of pool) sel.appendChild(new Option(POWERS[k].name + (POWERS[k].hunter ? ' (hunter)' : ''), k));
      sel.value = pool.includes(cur.mix.powers[i]) ? cur.mix.powers[i] : '';
      sel.addEventListener('change', () => setSlots(sels));
      const row = el('div', 'maker-row');
      row.append(el('span', '', SLOT_LABELS[i]), sel);
      root.appendChild(row);
      sels.push(sel);
    }
    const del = el('button', 'chip', 'Delete this mix');
    del.type = 'button';
    del.addEventListener('click', () => {
      if (del.dataset.armed !== '1') { del.dataset.armed = '1'; del.textContent = 'Sure?'; return; }
      deleteMix(cur.mix.id);
      st.adding = false;
      opts.select(opts.role() === 'hunter' ? 'wolf' : 'player');
    });
    root.appendChild(del);
  }

  return {
    sync() { paint(); },
    // Called when a character in the list is tapped: true when it was added to the mix.
    tryAdd(id) { if (!st.adding) return false; addMember(id); return true; },
    stop() { st.adding = false; },
  };
}
