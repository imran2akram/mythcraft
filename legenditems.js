// Items for the Legends update (ids continue after the rides and pets items, see README, Ids). No imports,
// so tests can load it without Three.js.
export const LEGEND_I = {
  ICE_DRAGON_SCALE: 1094, MOON_CHEESE: 1095, SLIME_CROWN: 1096,
};
const L = LEGEND_I;

export const LEGEND_ITEMS = {
  [L.ICE_DRAGON_SCALE]: { name: 'Ice Dragon Scale', shape: 'gem', color: '#8fe0ff' },
  [L.MOON_CHEESE]: { name: 'Moon Cheese', shape: 'cheese' },
  [L.SLIME_CROWN]: { name: 'Slime Crown', shape: 'crown', color: '#7ed957' },
};

// Moon Cheese is food (points, each drumstick is 2). survival.js has the table; main.js adds this one to it.
export const LEGEND_FOODS = { [L.MOON_CHEESE]: 5 };
