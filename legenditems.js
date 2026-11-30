// Items for the Legends update (ids continue after the rides and pets items, see README, Ids). No imports,
// so tests can load it without Three.js.
export const FIRST_ITEM = 1098;   // after the outer End items (see README, Ids)
export const LEGEND_I = {
  ICE_DRAGON_SCALE: FIRST_ITEM, MOON_CHEESE: FIRST_ITEM + 1, SLIME_CROWN: FIRST_ITEM + 2,
};
const L = LEGEND_I;

export const LEGEND_ITEMS = {
  [L.ICE_DRAGON_SCALE]: { name: 'Ice Dragon Scale', shape: 'gem', color: '#8fe0ff' },
  [L.MOON_CHEESE]: { name: 'Moon Cheese', shape: 'cheese' },
  [L.SLIME_CROWN]: { name: 'Slime Crown', shape: 'crown', color: '#7ed957' },
};

// Moon Cheese is food (points, each drumstick is 2). survival.js has the table; main.js adds this one to it.
export const LEGEND_FOODS = { [L.MOON_CHEESE]: 5 };
