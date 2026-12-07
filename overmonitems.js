// Items for Overmon: the Catch Orb, and one Overmon Orb item for each species (1350 to 1362, in species order): an Overmon you carry
// in your bag. The stack holds the data: { id, count: 1, name: 'Flarret Lv 4', om: { uid, sp, lvl, xp } }. No Three.js, so tests can load it.
import { SPECIES, SP } from './overmonlogic.js';
import { drawMon } from './overmonui.js';
export const ORB_FIRST = 1350;
export const OVERMON_I = { CATCH_ORB: 1297, ...Object.fromEntries(SPECIES.map((s, i) => ['ORB_' + s.id.toUpperCase(), ORB_FIRST + i])) };
export const ORB_IDS = Object.fromEntries(SPECIES.map((s, i) => [s.id, ORB_FIRST + i]));
export const isOrbId = id => Number.isInteger(id) && id >= ORB_FIRST && id < ORB_FIRST + SPECIES.length;
export const orbSpecies = id => (isOrbId(id) ? SPECIES[id - ORB_FIRST].id : null);
// A glass orb with the Overmon inside.
function drawOrbItem(g, sp) {
  g.fillStyle = '#31275a'; g.beginPath(); g.arc(16, 16, 14, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(190,225,255,.9)'; g.beginPath(); g.arc(16, 16, 12.5, 0, Math.PI * 2); g.fill();
  g.save(); g.beginPath(); g.arc(16, 16, 12.5, 0, Math.PI * 2); g.clip();
  g.fillStyle = sp.col2; g.globalAlpha = 0.35; g.fillRect(0, 16, 32, 16); g.globalAlpha = 1;
  g.imageSmoothingEnabled = false;
  drawMon(g, sp, 15, 26, 17, 1, 0);
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(10, 9, 2.2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#ffb938'; g.lineWidth = 1.5; g.beginPath(); g.arc(16, 16, 13.2, 0, Math.PI * 2); g.stroke();
}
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
  ...Object.fromEntries(SPECIES.map(sp => [ORB_IDS[sp.id], { name: sp.name + ' Orb', draw: g => drawOrbItem(g, sp) }])),
};
