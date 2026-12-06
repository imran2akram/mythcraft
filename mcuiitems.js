// The Enchanted Book (Minecraft-style screens: the Enchanting Table turns a Book into one, the Anvil uses it).
// No imports, so tests and items.js can load it. The enchantment is stored on the stack as `ench`, like any other item.
export const MCUI_I = { ENCHANTED_BOOK: 1308 };

export const MCUI_ITEMS = {
  [MCUI_I.ENCHANTED_BOOK]: {
    name: 'Enchanted Book',
    draw: g => {
      const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
      rect('#4a2a7a', 7, 5, 18, 22); rect('#e8dcf5', 9, 7, 15, 18); rect('#4a2a7a', 9, 7, 4, 18);
      rect('#9b5de5', 15, 11, 7, 2); rect('#9b5de5', 15, 15, 7, 2);
      rect('#d9a8ff', 21, 5, 3, 3); rect('#fff', 5, 20, 2, 2); rect('#d9a8ff', 26, 14, 2, 2);        // sparkles
    },
  },
};
