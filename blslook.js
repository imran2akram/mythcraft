// blslook.js - finds the model of a creature by its game name, for Block Lab sprites (blsprites.js).
// Every model in the game is a list of box parts [w, h, d, x, y, z, color, tag?]; this looks the name up in each place they live.
import { MOBS } from './mobs.js';
import { animalParts } from './animalmodels.js';
import { MODELS as MYTH_MODELS, modelParts as mythParts } from './mythmodels.js';
import { petParts } from './pets.js';

export function spriteParts(name) {
  const m = MOBS[name];
  if (m && Array.isArray(m.parts) && m.parts.length) return m.parts;                  // zombies, cows, pigs, sheep, chickens... (mobs.js)
  try { const p = petParts(name); if (p && p.length) return p; } catch (e) { /* not a pet */ }   // wolf, cat, horse, dragon... (pets.js)
  try { const p = animalParts(name); if (p && p.length) return p; } catch (e) { /* not an animal */ }   // elephant, penguin... (animalmodels.js)
  try { if (MYTH_MODELS[name]) return mythParts(name, 0); } catch (e) { /* not a Mythcraft creature */ }
  return null;
}
