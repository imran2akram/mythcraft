// K8 Magic and powers: items. 16 Spell Scrolls (4 elements x 4 shapes), 4 Element Runes, 4 new potions, the Book of Gravity and
// the Broomstick. No imports, so tests can load it alone. Ids follow on from the Companion offerings (1308-1310): change FIRST_ITEM only.

export const FIRST_ITEM = 1430;
export const ELEMENTS = ['fire', 'water', 'earth', 'air'];
export const SHAPES = ['bolt', 'ring', 'shield', 'wave'];
export const ELEMENT_COLORS = { fire: '#ff6a2a', water: '#3aa8ff', earth: '#8a6a3a', air: '#d8f0ff' };
export const ELEMENT_ICONS = { fire: '🔥', water: '💧', earth: '🌿', air: '💨' };
const cap = s => s[0].toUpperCase() + s.slice(1);

const N = FIRST_ITEM;
export const K8_I = {};
ELEMENTS.forEach((e, i) => SHAPES.forEach((s, j) => { K8_I[`SCROLL_${e.toUpperCase()}_${s.toUpperCase()}`] = N + i * 4 + j; }));
ELEMENTS.forEach((e, i) => { K8_I[`RUNE_${e.toUpperCase()}`] = N + 16 + i; });
Object.assign(K8_I, {
  POTION_INVISIBILITY: N + 20, POTION_SHRINK: N + 21, POTION_GROWTH: N + 22, POTION_SHAPESHIFT: N + 23,
  BOOK_GRAVITY: N + 24, BROOMSTICK: N + 25,
});
export const K8_LAST_ITEM = K8_I.BROOMSTICK;
export const scrollId = (element, shape) => N + ELEMENTS.indexOf(element) * 4 + SHAPES.indexOf(shape);
export const runeId = element => N + 16 + ELEMENTS.indexOf(element);
// id -> { element, shape } for a scroll, or null.
export function scrollOf(id) {
  if (!(id >= N && id < N + 16)) return null;
  return { element: ELEMENTS[Math.floor((id - N) / 4)], shape: SHAPES[(id - N) % 4] };
}
export const runeElementOf = id => (id >= N + 16 && id < N + 20 ? ELEMENTS[id - N - 16] : null);

// ---------- icons (32 x 32) ----------
function drawScroll(color, shape) {
  return g => {
    g.fillStyle = '#e8d49a'; g.fillRect(6, 5, 20, 22);
    g.fillStyle = '#c8b070'; g.fillRect(4, 4, 4, 24); g.fillRect(24, 4, 4, 24);
    g.fillStyle = color;
    if (shape === 'bolt') { g.fillRect(14, 8, 4, 4); g.fillRect(17, 12, 6, 3); g.fillRect(9, 16, 6, 3); g.fillRect(14, 19, 4, 4); }
    else if (shape === 'ring') { g.beginPath(); g.arc(16, 16, 7, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = color; g.stroke(); }
    else if (shape === 'shield') { g.beginPath(); g.moveTo(9, 9); g.lineTo(23, 9); g.lineTo(23, 17); g.lineTo(16, 24); g.lineTo(9, 17); g.closePath(); g.fill(); }
    else { for (let i = 0; i < 3; i++) g.fillRect(8 + i * 3, 11 + i * 4, 16 - i * 3, 3); }
  };
}
function drawRune(color) {
  return g => {
    g.fillStyle = '#6a6a78'; g.fillRect(7, 5, 18, 22);
    g.fillStyle = '#52525e'; g.fillRect(9, 7, 14, 18);
    g.fillStyle = color; g.beginPath(); g.moveTo(16, 9); g.lineTo(21, 16); g.lineTo(16, 23); g.lineTo(11, 16); g.closePath(); g.fill();
  };
}
function drawPotion(color) {
  return g => {
    g.fillStyle = '#c8d8e0'; g.fillRect(13, 3, 6, 6);
    g.fillStyle = '#8a5a2a'; g.fillRect(14, 2, 4, 3);
    g.fillStyle = '#c8d8e0'; g.fillRect(8, 12, 16, 16); g.fillRect(11, 9, 10, 4);
    g.fillStyle = color; g.fillRect(9, 17, 14, 10); g.fillRect(11, 13, 10, 4);
  };
}
export const K8_ITEMS = {};
ELEMENTS.forEach(e => SHAPES.forEach(s => { K8_ITEMS[scrollId(e, s)] = { name: `${cap(e)} ${cap(s)} Scroll`, draw: drawScroll(ELEMENT_COLORS[e], s) }; }));
ELEMENTS.forEach(e => { K8_ITEMS[runeId(e)] = { name: `${cap(e)} Rune`, draw: drawRune(ELEMENT_COLORS[e]) }; });
K8_ITEMS[K8_I.POTION_INVISIBILITY] = { name: 'Potion of Invisibility', draw: drawPotion('#d8e8ff') };
K8_ITEMS[K8_I.POTION_SHRINK] = { name: 'Potion of Shrinking', draw: drawPotion('#ff9ad8') };
K8_ITEMS[K8_I.POTION_GROWTH] = { name: 'Potion of Growth', draw: drawPotion('#7aff5a') };
K8_ITEMS[K8_I.POTION_SHAPESHIFT] = { name: 'Potion of Shape-shifting', draw: drawPotion('#ffb43a') };
K8_ITEMS[K8_I.BOOK_GRAVITY] = { name: 'Book of Gravity', draw(g) {
  g.fillStyle = '#2a3a8a'; g.fillRect(6, 4, 20, 24); g.fillStyle = '#e8d49a'; g.fillRect(8, 6, 16, 20);
  g.fillStyle = '#5ee6ff'; g.beginPath(); g.arc(16, 16, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2a3a8a'; g.fillRect(15, 6, 2, 6);
} };
K8_ITEMS[K8_I.BROOMSTICK] = { name: 'Broomstick', draw(g) {
  g.strokeStyle = '#8a5a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(5, 27); g.lineTo(22, 10); g.stroke();
  g.fillStyle = '#d8b04a'; g.beginPath(); g.moveTo(21, 9); g.lineTo(29, 7); g.lineTo(27, 15); g.closePath(); g.fill();
} };
