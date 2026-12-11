// Items for the wireless upgrade: the Wireless Remote. No imports, so tests can load it. Ids follow the other features (see README, Ids).
export const WIRELESS_I = { WIRELESS_REMOTE: 1298 };
export const WIRELESS_ITEMS = {
  // A little grey remote with an antenna and a red button, drawn on the 32 x 32 icon.
  [WIRELESS_I.WIRELESS_REMOTE]: { name: 'Wireless Remote', draw(g) {
    g.fillStyle = '#7a7a84'; g.fillRect(15, 3, 2, 8);                       // antenna
    g.fillStyle = '#ff5050'; g.fillRect(14, 2, 4, 3);
    g.fillStyle = '#4a4a54'; g.fillRect(9, 10, 14, 20);                     // body
    g.fillStyle = '#c9c9d0'; g.fillRect(10, 11, 12, 18);
    g.fillStyle = '#3a3a44'; g.fillRect(12, 13, 8, 5);                      // little screen
    g.fillStyle = '#5ee6a8'; g.fillRect(13, 14, 6, 3);
    g.fillStyle = '#d0201f'; g.beginPath(); g.arc(16, 24, 3.5, 0, Math.PI * 2); g.fill();
  } },
};
