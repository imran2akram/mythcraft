// Items for Food and cooking: 6 ingredients, 20 dishes and a Recipe Card for each dish. No imports, so tests can load it alone.
// Ids follow the other features (see README, Ids): change FIRST_ITEM and nothing else.
export const FIRST_ITEM = 1384;

const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const plate = g => { disc(g, '#dfe3ea', 16, 19, 12); disc(g, '#f4f6fa', 16, 19, 9.5); };
const cup = (g, body, top) => { rect(g, body, 10, 10, 12, 16); rect(g, top, 10, 10, 12, 3); rect(g, 'rgba(255,255,255,.35)', 12, 13, 2, 11); };
const dots = (g, c, list, r = 1.6) => { for (const [x, y] of list) disc(g, c, x, y, r); };

// Ingredients: [key, name, draw]
const INGREDIENTS = [
  ['FLOUR', 'Flour', g => { rect(g, '#f2eee4', 9, 9, 14, 18); rect(g, '#d8d0bc', 9, 9, 14, 4); rect(g, '#c8a060', 12, 16, 8, 5); }],
  ['SUGAR', 'Sugar', g => { rect(g, '#ffffff', 9, 12, 14, 15); rect(g, '#e8e8f0', 9, 12, 14, 3); dots(g, '#ffd0e0', [[13, 20], [18, 22], [16, 18]]); }],
  ['RICE', 'Rice', g => { disc(g, '#8a6a44', 16, 19, 11); disc(g, '#f8f8f0', 16, 17, 9); dots(g, '#d8d8c8', [[12, 15], [17, 13], [20, 18], [14, 20]], 1); }],
  ['CORN', 'Corn', g => { g.fillStyle = '#f0c820'; g.beginPath(); g.ellipse(16, 16, 6, 12, 0, 0, Math.PI * 2); g.fill(); dots(g, '#d8a810', [[14, 10], [18, 12], [14, 17], [18, 19], [15, 23]], 1.2); rect(g, '#4aa840', 10, 18, 4, 9); rect(g, '#4aa840', 18, 20, 4, 7); }],
  ['COCOA', 'Cocoa Beans', g => { for (const [x, y] of [[11, 14], [19, 12], [15, 21], [22, 20]]) { g.fillStyle = '#6a3a1e'; g.beginPath(); g.ellipse(x, y, 5, 3.4, 0.5, 0, Math.PI * 2); g.fill(); } }],
  ['LEMON', 'Lemon', g => { g.fillStyle = '#f6e030'; g.beginPath(); g.ellipse(16, 17, 11, 8, 0.3, 0, Math.PI * 2); g.fill(); disc(g, '#fff6a0', 12, 14, 2.4); rect(g, '#4aa840', 22, 8, 3, 4); }],
];

// Dishes: [key, name, draw]. Hunger values and recipes are in k6logic.js.
const DISHES = [
  ['PIZZA_PIE', 'Pizza Pie', g => { disc(g, '#e8b040', 16, 17, 12); disc(g, '#d8402a', 16, 17, 10); dots(g, '#f6e8a0', [[11, 13], [19, 12], [14, 20], [21, 20]], 2.4); dots(g, '#7a2a1a', [[16, 16], [10, 19]], 1.6); }],
  ['VEGGIE_PIZZA', 'Veggie Pizza', g => { disc(g, '#e8b040', 16, 17, 12); disc(g, '#f0d070', 16, 17, 10); dots(g, '#e07a20', [[12, 13], [20, 14], [15, 21]], 2); dots(g, '#4aa840', [[19, 20], [11, 20], [16, 15]], 1.8); }],
  ['CUPCAKE', 'Birthday Cupcake', g => { rect(g, '#e05a8a', 9, 17, 14, 9); rect(g, '#f08ab0', 9, 17, 14, 2); disc(g, '#fff0f6', 16, 14, 7); disc(g, '#ff7aa8', 16, 11, 4); disc(g, '#e03030', 16, 7, 2); }],
  ['ICE_CREAM', 'Ice Cream', g => { g.fillStyle = '#d8a860'; g.beginPath(); g.moveTo(9, 15); g.lineTo(23, 15); g.lineTo(16, 29); g.closePath(); g.fill(); disc(g, '#fff0f6', 16, 12, 7); disc(g, '#ffb8d0', 16, 8, 5); }],
  ['CHOC_ICE_CREAM', 'Chocolate Ice Cream', g => { g.fillStyle = '#d8a860'; g.beginPath(); g.moveTo(9, 15); g.lineTo(23, 15); g.lineTo(16, 29); g.closePath(); g.fill(); disc(g, '#6a3a1e', 16, 12, 7); disc(g, '#8a5a36', 16, 8, 5); }],
  ['APPLE_SMOOTHIE', 'Apple Smoothie', g => { cup(g, '#9ad86a', '#e8f8d0'); rect(g, '#e03030', 17, 4, 2, 10); }],
  ['CARROT_SMOOTHIE', 'Carrot Smoothie', g => { cup(g, '#f09a30', '#ffe0b0'); rect(g, '#e03030', 17, 4, 2, 10); }],
  ['LEMONADE', 'Lemonade', g => { cup(g, '#fff070', '#fffbd0'); disc(g, '#f6e030', 22, 10, 3.4); rect(g, '#e03030', 17, 4, 2, 10); }],
  ['BURGER', 'Burger', g => { g.fillStyle = '#d8a050'; g.beginPath(); g.ellipse(16, 11, 11, 6, 0, Math.PI, 0); g.fill(); rect(g, '#4aa840', 6, 13, 20, 3); rect(g, '#6a3018', 6, 16, 20, 5); rect(g, '#f0c020', 6, 21, 20, 2); rect(g, '#d8a050', 6, 23, 20, 4); }],
  ['HOT_DOG', 'Hot Dog', g => { rect(g, '#d8a050', 4, 14, 24, 9); rect(g, '#c0302a', 3, 15, 26, 4); rect(g, '#f0c020', 6, 16, 20, 1); }],
  ['GRILLED_CORN', 'Grilled Corn', g => { g.fillStyle = '#f0c820'; g.beginPath(); g.ellipse(16, 16, 6, 12, 0.6, 0, Math.PI * 2); g.fill(); dots(g, '#7a4a10', [[13, 13], [18, 17], [15, 21], [19, 11]], 1.4); rect(g, '#8a6a44', 4, 25, 8, 2); }],
  ['TOAST', 'Toast', g => { g.fillStyle = '#d8a050'; g.beginPath(); g.moveTo(7, 26); g.lineTo(7, 11); g.quadraticCurveTo(7, 5, 12, 6); g.lineTo(20, 6); g.quadraticCurveTo(25, 5, 25, 11); g.lineTo(25, 26); g.closePath(); g.fill(); rect(g, '#f0d090', 10, 11, 12, 12); }],
  ['HONEY_TOAST', 'Honey Toast', g => { g.fillStyle = '#d8a050'; g.beginPath(); g.moveTo(7, 26); g.lineTo(7, 11); g.quadraticCurveTo(7, 5, 12, 6); g.lineTo(20, 6); g.quadraticCurveTo(25, 5, 25, 11); g.lineTo(25, 26); g.closePath(); g.fill(); rect(g, '#f0a820', 10, 11, 12, 12); disc(g, '#ffd060', 15, 15, 3); }],
  ['HOT_CHOCOLATE', 'Hot Chocolate', g => { rect(g, '#f4f4f4', 8, 12, 14, 13); rect(g, '#6a3a1e', 9, 12, 12, 3); rect(g, '#f4f4f4', 22, 15, 4, 6); rect(g, '#d8d8d8', 24, 17, 2, 2); dots(g, '#ffffff', [[12, 11], [16, 10], [19, 11]], 2); }],
  ['PANCAKES', 'Pancake Stack', g => { for (const [y, c] of [[22, '#c8903a'], [18, '#d8a850'], [14, '#e0b860']]) { g.fillStyle = c; g.beginPath(); g.ellipse(16, y, 11, 4, 0, 0, Math.PI * 2); g.fill(); } rect(g, '#f6e060', 13, 11, 6, 3); rect(g, '#b8602a', 9, 15, 14, 2); }],
  ['FRIES', 'Fries', g => { rect(g, '#e03030', 9, 17, 14, 11); for (let i = 0; i < 6; i++) rect(g, '#f4d040', 9 + i * 2.4, 6 + (i % 3) * 2, 2, 13); }],
  ['CHOCOLATE_BAR', 'Chocolate Bar', g => { rect(g, '#6a3a1e', 7, 8, 18, 16); for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) rect(g, '#8a5a36', 8 + x * 6, 9 + y * 5, 5, 4); }],
  ['POPCORN', 'Popcorn', g => { rect(g, '#e03030', 9, 15, 14, 12); rect(g, '#ffffff', 12, 15, 3, 12); rect(g, '#ffffff', 18, 15, 3, 12); dots(g, '#fff6d8', [[11, 12], [16, 10], [21, 12], [14, 14], [19, 14], [12, 8], [20, 8]], 3); }],
  ['CANDY_FLOSS', 'Candy Floss', g => { rect(g, '#d8b080', 15, 17, 2, 12); disc(g, '#ff9ac8', 16, 11, 9); disc(g, '#ffc0e0', 13, 9, 4); disc(g, '#ff7ab8', 19, 13, 3.5); }],
  ['SUSHI', 'Sushi', g => { plate(g); for (const x of [10, 17]) { rect(g, '#1a2a1a', x, 14, 8, 10); rect(g, '#f8f8f0', x + 1, 15, 6, 8); disc(g, '#f08a50', x + 4, 19, 2.4); } }],
];

export const DISH_KEYS = DISHES.map(d => d[0]);
export const INGREDIENT_KEYS = INGREDIENTS.map(d => d[0]);

// The card: a cream card with a red top edge, the dish drawn small in the middle.
const cardOf = draw => g => {
  rect(g, '#f4ecd0', 5, 3, 22, 26); rect(g, '#d8402a', 5, 3, 22, 4); rect(g, '#c8b888', 7, 24, 18, 1);
  g.save(); g.translate(8, 8); g.scale(0.5, 0.5); draw(g); g.restore();
};

export const K6_I = {};
export const K6_ITEMS = {};
let next = FIRST_ITEM;
for (const [key, name, draw] of INGREDIENTS) { K6_I[key] = next; K6_ITEMS[next++] = { name, draw }; }
for (const [key, name, draw] of DISHES) { K6_I[key] = next; K6_ITEMS[next++] = { name, draw }; }
for (const [key, name, draw] of DISHES) { K6_I[`CARD_${key}`] = next; K6_ITEMS[next++] = { name: `Recipe Card: ${name}`, draw: cardOf(draw) }; }
export const LAST_ITEM = next - 1;
export const DISH_NAMES = Object.fromEntries(DISHES.map(d => [d[0], d[1]]));
