// The Carried Build item (carry a whole build in your inventory). No imports, so tests can load it. Ids follow the other features (see README, Ids).
export const CARRY_I = { CARRY_BUILD: 1363 };
export const CARRY_ITEMS = {
  // A brown parcel tied with string, drawn on the 32 x 32 icon.
  [CARRY_I.CARRY_BUILD]: { name: 'Carried Build', draw(g) {
    g.fillStyle = '#a8763a'; g.fillRect(5, 9, 22, 18);
    g.fillStyle = '#c99556'; g.fillRect(5, 9, 22, 5);
    g.fillStyle = '#6a4520'; g.fillRect(5, 14, 22, 1);
    g.fillStyle = '#e8d49a'; g.fillRect(14, 9, 4, 18);                       // string
    g.fillStyle = '#e8d49a'; g.fillRect(12, 6, 3, 4); g.fillRect(17, 6, 3, 4);   // bow
    g.fillStyle = '#ffffff'; g.fillRect(8, 18, 5, 5);                        // label
  } },
};
