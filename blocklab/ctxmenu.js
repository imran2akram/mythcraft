// Block Lab: a small pop-up menu (File and Edit menus, right-click on a sprite). Items: { label, onclick, checked, disabled, danger, sep }.
import { el } from './dom.js';

let current = null;
export function closeMenu() {
  if (!current) return;
  const c = current; current = null;
  c.menu.remove();
  document.removeEventListener('pointerdown', c.outside, true);
  document.removeEventListener('keydown', c.key, true);
  window.removeEventListener('resize', closeMenu);
  if (c.returnFocus && c.returnFocus.focus) c.returnFocus.focus();
}
// at: { x, y } in the window, or an element to open below
export function openMenu(at, items, label) {
  closeMenu();
  const menu = el('div', { class: 'popmenu', role: 'menu', 'aria-label': label || 'Menu' });
  const btns = [];
  for (const it of items) {
    if (it.sep) { menu.append(el('div', { class: 'sep', role: 'separator' })); continue; }
    const b = el('button', {
      class: 'mi' + (it.danger ? ' danger' : ''), type: 'button', role: it.checked !== undefined ? 'menuitemcheckbox' : 'menuitem', disabled: !!it.disabled,
      'aria-checked': it.checked !== undefined ? String(!!it.checked) : null, 'data-id': it.id || null,
      onclick: () => { closeMenu(); if (it.onclick) it.onclick(); },
    }, el('span', { class: 'tick', 'aria-hidden': 'true', text: it.checked ? '✓' : '' }), el('span', { text: it.label }));
    btns.push(b); menu.append(b);
  }
  document.body.append(menu);
  const r = menu.getBoundingClientRect();
  let x; let y;
  if (at && at.getBoundingClientRect) { const a = at.getBoundingClientRect(); x = a.left; y = a.bottom + 4; } else { x = at.x; y = at.y; }
  x = Math.max(6, Math.min(window.innerWidth - r.width - 6, x));
  y = Math.max(6, Math.min(window.innerHeight - r.height - 6, y));
  menu.style.left = x + 'px'; menu.style.top = y + 'px';
  const outside = (e) => { if (!menu.contains(e.target)) closeMenu(); };
  const key = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const live = btns.filter((b) => !b.disabled);
      const i = live.indexOf(document.activeElement);
      live[(i + (e.key === 'ArrowDown' ? 1 : live.length - 1)) % live.length].focus();
    }
  };
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('keydown', key, true);
  window.addEventListener('resize', closeMenu);
  current = { menu, outside, key, returnFocus: at && at.focus ? at : null };
  const first = btns.find((b) => !b.disabled);
  if (first) first.focus();
  return menu;
}
