// "Is this store mod on right now?" One small switch that recipes.js, pets.js and modpacks.js ask, so content packs
// only work while their mod is on. main.js sets the answer whenever the mods change. No imports.
let gate = () => false;
export const setModGate = fn => { gate = typeof fn === 'function' ? fn : () => false; };
export const modOn = id => !!gate(id);
