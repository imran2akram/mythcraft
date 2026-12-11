// Items for Mythic Companions: the Myth Treat, the Golden Offering and the Hero's Banner. No imports, so tests can load it.
// Ids follow the other features (see README, Ids).
export const CP_I = { MYTH_TREAT: 1308, GOLDEN_OFFERING: 1309, HERO_BANNER: 1310 };
export const CP_ITEMS = {
  // a golden star-shaped cookie with a purple sparkle
  [CP_I.MYTH_TREAT]: { name: 'Myth Treat', draw(g) {
    g.fillStyle = '#c98a2b'; g.beginPath(); g.arc(16, 17, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f2c230'; g.beginPath(); g.arc(16, 16, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c06bff'; g.fillRect(14, 8, 4, 16); g.fillRect(8, 14, 16, 4);
    g.fillStyle = '#ffffff'; g.fillRect(15, 15, 2, 2);
  } },
  // a gold bowl with a diamond and a crystal on top
  [CP_I.GOLDEN_OFFERING]: { name: 'Golden Offering', draw(g) {
    g.fillStyle = '#f2c230'; g.fillRect(6, 18, 20, 4); g.fillRect(9, 22, 14, 4); g.fillRect(13, 26, 6, 3);
    g.fillStyle = '#c99a1a'; g.fillRect(6, 21, 20, 1);
    g.fillStyle = '#4fe3e3'; g.fillRect(8, 11, 6, 7); g.fillStyle = '#c06bff'; g.fillRect(17, 8, 6, 10);
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(9, 12, 2, 3); g.fillRect(18, 9, 2, 4);
  } },
  // a small gold-edged flag on a stick
  [CP_I.HERO_BANNER]: { name: "Hero's Banner", draw(g) {
    g.fillStyle = '#7a4a24'; g.fillRect(8, 3, 3, 26);
    g.fillStyle = '#d0201f'; g.fillRect(11, 5, 15, 12); g.fillStyle = '#d0201f'; g.fillRect(11, 17, 7, 3);
    g.fillStyle = '#f2c230'; g.fillRect(11, 5, 15, 2); g.fillRect(11, 15, 15, 2);
    g.fillStyle = '#f2c230'; g.fillRect(16, 9, 5, 4);
  } },
};
