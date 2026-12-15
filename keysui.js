// Screens for the controls: "Change keys" (click an action, press a key) and the first-start Minecraft question.
// The rules are in mclike.js. These build their own DOM, so index.html needs nothing.
import * as KM from './mclike.js';

const overlay = z => {
  const el = document.createElement('div');
  el.style.cssText = `position:fixed;inset:0;z-index:${z};background:rgba(0,0,0,.85);overflow:auto;display:flex;justify-content:center;padding:16px`;
  return el;
};
const box = () => {
  const b = document.createElement('div');
  b.className = 'box';
  b.style.cssText = 'width:min(640px,100%);display:flex;flex-direction:column;gap:8px;margin:auto 0';
  return b;
};
const note = (text, extra = '') => { const n = document.createElement('div'); n.className = 'note'; n.style.cssText = extra; n.textContent = text; return n; };
const button = (text, onClick) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', onClick); return b; };

// api: { preset(): string, binds(): { action: code }, setBinds(binds) }
export function openKeysScreen(api) {
  const ov = overlay(70), b = box();
  const h = document.createElement('h2');
  h.textContent = 'Change keys';
  h.style.cssText = 'font-size:14px;text-align:center;margin:8px 0';
  const hint = note('Click a key, then press the new key. Esc cancels. A red row shares its key with another action.');
  const list = document.createElement('div');
  b.append(h, hint, list);
  let waiting = null;                       // the action id being rebound

  const paint = () => {
    list.innerHTML = '';
    const map = KM.effectiveMap(api.preset(), api.binds());
    const clash = KM.conflicts(map);
    let group = '';
    for (const a of KM.ACTIONS) {
      if (a.group !== group) {
        group = a.group;
        list.appendChild(note(group, 'color:#ffff55;margin-top:8px'));
      }
      const row = document.createElement('div');
      row.className = 'row2';
      const clashes = clash[map[a.id]];
      if (clashes) row.style.color = '#ff6b6b';
      const label = document.createElement('span');
      label.textContent = clashes ? `${a.name}  (same key as ${clashes.filter(x => x !== a.id).map(x => KM.actionById(x).name).join(', ')})` : a.name;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = waiting === a.id ? 'Press a key...' : KM.keyName(map[a.id]);
      if (clashes) btn.style.background = '#7a2a2a';
      btn.addEventListener('click', () => { waiting = a.id; paint(); });
      row.append(label, btn);
      list.appendChild(row);
    }
  };

  // While this screen is open, keys belong to it (so the game does not also act on them).
  const onKey = e => {
    e.stopImmediatePropagation();
    if (!waiting) { if (e.code === 'Escape') close(); return; }
    e.preventDefault();
    if (e.code === 'Escape') { waiting = null; paint(); return; }
    if (!KM.keyAllowed(e.code)) { hint.textContent = `${KM.keyName(e.code)} can not be used (it has a fixed job). Try another key.`; return; }
    api.setBinds(KM.rebind(api.binds(), api.preset(), waiting, e.code).binds);
    waiting = null;
    hint.textContent = 'Click a key, then press the new key. Esc cancels. A red row shares its key with another action.';
    paint();
  };
  const close = () => { window.removeEventListener('keydown', onKey, true); ov.remove(); };
  window.addEventListener('keydown', onKey, true);

  const reset = button('Reset to preset', () => { api.setBinds(KM.resetBinds()); waiting = null; paint(); });
  const done = button('Done', close);
  b.append(reset, done);
  ov.appendChild(b);
  document.body.appendChild(ov);
  paint();
  return close;
}

// The first time someone presses Play. onAnswer(true) for Minecraft controls, onAnswer(false) for Mythcraft controls.
export function askMinecraftControls(onAnswer) {
  const ov = overlay(80), b = box();
  b.style.textAlign = 'center';
  const h = document.createElement('h2');
  h.textContent = 'Do you play Minecraft?';
  h.style.cssText = 'font-size:14px;margin:8px 0';
  const answer = yes => { ov.remove(); onAnswer(yes); };
  b.append(h, note('Use Minecraft controls? E opens your inventory, Q drops, F swaps hands, the mouse is locked. You can change this later in Options.'),
    button('Yes: Minecraft controls', () => answer(true)), button('No: Mythcraft controls', () => answer(false)));
  ov.appendChild(b);
  document.body.appendChild(ov);
}
