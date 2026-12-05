// Recipe for the Wireless Remote (added to the list in recipes.js): iron, redstone and an Ender Pearl or a Magic Crystal.
import { I } from './items.js';

export const WIRELESS_RECIPES = [
  { station: 'crafting', pattern: ['.P.', 'IRI'], key: { P: I.ENDER_PEARL, I: I.IRON_INGOT, R: I.REDSTONE }, out: [I.WIRELESS_REMOTE, 1] },
  { station: 'crafting', pattern: ['.C.', 'IRI'], key: { C: I.CRYSTAL, I: I.IRON_INGOT, R: I.REDSTONE }, out: [I.WIRELESS_REMOTE, 1] },
];
