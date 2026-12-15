// Recipe for the Doctor Potion (added to the list in recipes.js): a Glass Bottle, a Golden Apple and a Potion of Healing.
// Anyone can craft it, but only a Doctor can use it.
import { I } from './items.js';

export const DOCTOR_RECIPES = [
  { station: 'crafting', shapeless: [I.GLASS_BOTTLE, I.GOLDEN_APPLE, I.POTION_HEALING], out: [I.DOCTOR_POTION, 1] },
];
