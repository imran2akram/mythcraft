// The Material Forge screen's buttons (the screen itself lives in main.js, the rules in matforge.js).
// Builds one button per piece and shows what each would make and cost.
export function buildForgeButtons(container, onPick, count = 9) {
  for (let i = 0; i < count; i++) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'fopt';
    b.addEventListener('click', () => onPick(i));
    container.appendChild(b);
  }
}
// `options` is matforge.forgeOptions(...): [{ key, ok, text }].
export function showForgeOptions(container, options) {
  [...container.children].forEach((b, i) => {
    const o = options[i];
    b.textContent = o ? o.text : '-';
    b.disabled = !o || !o.ok;
  });
}
