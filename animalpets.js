// The real animals you can tame or ride: Elephant, Zebra, Ostrich and Lion Cub. Plain data: petlogic.js adds ANIMAL_PET_KINDS to
// its KINDS, and pets.js draws them with animalPetParts (so they tame, follow, ride, save and spawn like the other pets).
// No Three.js here, so Node tests can load it.
import { PET_I as P, MEAT } from './petitems.js';
import { K4_PET_KINDS } from './k4logic.js';

const meat = n => Object.fromEntries(MEAT.map(id => [id, n]));
// biome numbers: 0 Plains, 19 Savanna
export const ANIMAL_PET_KINDS = {
  // Feed it 3 Apples (or a Golden Apple), then ride it with no saddle. Two can ride. Hit it and it sprays water from its trunk.
  elephant: { name: 'Elephant', w: 1.6, h: 2.6, group: 'ride', ride: 'ground', speed: 5, jump: 8, seat: 2.7, saddle: false, seats: 2, spray: true,
    tame: 'item', tameItems: { [P.APPLE]: 0.34, [P.GOLDEN_APPLE]: 1 }, hp: 60, wild: { biomes: [19], weight: 0.25, cap: 2 } },
  // Ride it to tame it, like a horse, then give it a Saddle.
  zebra: { name: 'Zebra', w: 0.9, h: 1.5, group: 'ride', ride: 'ground', speed: 9.5, jump: 11, seat: 1.3, saddle: true,
    tame: 'mount', tameItems: { [P.APPLE]: 0.5 }, hp: 20, wild: { biomes: [19, 0], weight: 0.35, cap: 4 } },
  ostrich: { name: 'Ostrich', w: 0.9, h: 2.1, group: 'ride', ride: 'ground', speed: 11, jump: 8, seat: 1.9, saddle: true,
    tame: 'mount', tameItems: { [P.APPLE]: 0.5 }, hp: 14, wild: { biomes: [19], weight: 0.3, cap: 3 } },
  // The cub follows you once you feed it raw meat (3 pieces).
  lion_cub: { name: 'Lion Cub', w: 0.6, h: 0.65, group: 'pet', speed: 5, jump: 8, follows: true, tame: 'item', tameItems: { ...meat(0.34) }, hp: 12,
    wild: { biomes: [19], weight: 0.12, cap: 1 }, growsInto: 'lion_pet' },
  // A tamed cub grows into this after 10 minutes as your pet (or 20 meat): it fights for you, guards you and brings you food.
  lion_pet: { name: 'Lion', w: 1.1, h: 1.2, group: 'pet', speed: 6.5, jump: 9, follows: true, attacks: true, dmg: 6, tame: 'item',
    tameItems: { ...meat(0.34) }, hp: 40, hunts: true },
  ...K4_PET_KINDS,      // hamster and guinea pig (k4logic.js)
};
export const ANIMAL_PET_KEYS = Object.keys(ANIMAL_PET_KINDS);
