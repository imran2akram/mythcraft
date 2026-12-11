// The Doctor Potion (Real Sword Fighting, Team Battle jobs): item id 1465 (README, Ids). No imports, so tests can load it.
// Only a player whose job is Doctor can use it (jobsrun.js, rules in realsword.js).
export const DOCTOR_I = { DOCTOR_POTION: 1465 };
export const DOCTOR_ITEMS = {
  // A glass bottle of pink potion with a white cross, drawn on the 32 x 32 icon.
  [DOCTOR_I.DOCTOR_POTION]: { name: 'Doctor Potion', draw(g) {
    g.fillStyle = '#c9d6e0'; g.fillRect(12, 3, 8, 5);                      // neck and cork
    g.fillStyle = '#a5754a'; g.fillRect(13, 2, 6, 3);
    g.fillStyle = '#dbe8f2'; g.fillRect(8, 9, 16, 20);                     // glass
    g.fillStyle = '#ff7aa8'; g.fillRect(9, 14, 14, 14);                    // potion
    g.fillStyle = '#ffffff'; g.fillRect(14, 16, 4, 10); g.fillRect(11, 19, 10, 4);      // cross
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(10, 10, 2, 16);
  } },
};
