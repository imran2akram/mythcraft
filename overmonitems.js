// Items for Overmon: the Catch Orb. No imports, so tests can load it without Three.js. Ids follow the other features (see README, Ids).
export const OVERMON_I = { CATCH_ORB: 1297 };
export const OVERMON_ITEMS = {
  // A red and white orb with a button, drawn on the 32 x 32 icon.
  [OVERMON_I.CATCH_ORB]: { name: 'Catch Orb', draw(g) {
    const disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    disc('#31275a', 16, 16, 12);
    g.fillStyle = '#ffb938'; g.beginPath(); g.arc(16, 16, 11, Math.PI, 0); g.fill();
    g.fillStyle = '#d9d3f5'; g.beginPath(); g.arc(16, 16, 11, 0, Math.PI); g.fill();
    g.fillStyle = '#31275a'; g.fillRect(5, 14, 22, 4);
    disc('#31275a', 16, 16, 5); disc('#ffffff', 16, 16, 3);
    disc('rgba(255,255,255,.5)', 11, 10, 2);
  } },
};
