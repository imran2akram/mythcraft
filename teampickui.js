// The Team Battle "Pick your team" screen. It blocks the game when you enter a Team Battle world with "My team" left on Auto:
// big Red and Blue buttons (with how many players each team has) and a "Surprise me" button (the smaller team).
// createTeamPick() returns { show(onPick), counts({ r, b }), hide(), open() }. onPick gets 'r', 'b' or 'auto'.
// With no page (tests) show() answers 'auto' at once.

const CSS = `
#tpOverlay { position: fixed; inset: 0; z-index: 2000; display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 14px;
  background: rgba(10, 14, 30, .88); color: #fff; font: 600 20px system-ui, sans-serif; text-align: center; padding: 16px; box-sizing: border-box; touch-action: manipulation; user-select: none; }
#tpOverlay[hidden] { display: none; }
#tpOverlay h2 { margin: 0; font-size: 28px; }
#tpOverlay .tpRow { display: flex; flex-wrap: wrap; gap: 14px; justify-content: center; }
#tpOverlay button { min-width: 220px; min-height: 110px; padding: 12px 22px; border-radius: 18px; border: 3px solid #fff; color: #fff; font: 700 28px system-ui, sans-serif; cursor: pointer; }
#tpOverlay button:active { filter: brightness(1.25); }
#tpOverlay .tpR { background: #b3261e; }
#tpOverlay .tpB { background: #1f4fb8; }
#tpOverlay .tpA { background: #5a5f6e; min-height: 70px; font-size: 22px; align-self: center; }
#tpOverlay small { display: block; font: 500 16px system-ui, sans-serif; opacity: .9; margin-top: 6px; }
`;

export function createTeamPick() {
  if (typeof document === 'undefined' || !document.head || !document.body || !document.createElement) {
    return { show(onPick) { onPick('auto'); }, counts() {}, hide() {}, open: () => false };
  }
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const box = document.createElement('div');
  box.id = 'tpOverlay'; box.hidden = true;
  document.body.append(box);
  for (const ev of ['pointerdown', 'mousedown', 'keydown', 'wheel', 'contextmenu']) box.addEventListener(ev, e => e.stopPropagation());
  let cb = null;
  const notes = {};
  const button = (cls, label, value) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.textContent = label;
    if (value !== 'auto') { notes[value] = document.createElement('small'); b.append(notes[value]); }
    b.addEventListener('click', e => { e.stopPropagation(); const f = cb; cb = null; box.hidden = true; if (f) f(value); });
    return b;
  };
  const h = document.createElement('h2');
  h.textContent = '⚔️ Pick your team';
  const row = document.createElement('div');
  row.className = 'tpRow';
  row.append(button('tpR', '🔴 Red', 'r'), button('tpB', '🔵 Blue', 'b'));
  box.append(h, row, button('tpA', '🎲 Surprise me', 'auto'));
  const api = {
    open: () => !box.hidden,
    show(onPick) {
      cb = onPick; box.hidden = false; api.counts({ r: 0, b: 0 });
      try { document.exitPointerLock(); } catch (e) { /* not locked */ }
    },
    counts(c) {
      for (const t of ['r', 'b']) { const text = `${c[t]} player${c[t] === 1 ? '' : 's'}`; if (notes[t].textContent !== text) notes[t].textContent = text; }
    },
    hide() { cb = null; box.hidden = true; },
  };
  return api;
}
