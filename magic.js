// Magic: wands, spell books and the joke book. Plain data and small helpers, no rendering here.
import { I } from './items.js';
import { B } from './blocks.js';

// Wands: right click to cast. `cd` is the cooldown in seconds, `uses` how many casts before it crumbles.
export const WAND_USES = 50;
export const WANDS = {
  [I.FIRE_WAND]: { kind: 'fire', cd: 3, name: 'Fire Wand' },
  [I.ICE_WAND]:  { kind: 'ice',  cd: 6,   name: 'Ice Wand' },
  [I.HEAL_WAND]: { kind: 'heal', cd: 8,   name: 'Healing Wand' },
};
export const WAND_IDS = Object.keys(WANDS).map(Number);
export const FIRE_DAMAGE = 8;
export const FIRE_SPEED = 22;
export const ICE_RADIUS = 4, ICE_SECONDS = 3, ICE_RANGE = 16;
export const HEAL_AMOUNT = 6;

// Wands wear down one by one, so two never share a stack.
export const UNSTACKABLE = new Set([...WAND_IDS, I.BLUEPRINT, I.JOKE_BOOK, I.ENCHANTED_BOOK, I.CARRY_BUILD, B.SHULKER_BOX, I.ELYTRA]);     // (a Shulker Box keeps its own contents)

// Spell books: read once for a short effect. `key` names the timer in the game.
export const SPELL_SECONDS = 30;
export const SPELLS = {
  [I.BOOK_LEVITATE]: { key: 'levitate', name: 'Levitate',     text: 'You float up slowly. Hold Shift to sink. A gentle fall follows.' },
  [I.BOOK_NIGHT]:    { key: 'night',    name: 'Night Vision', text: 'The dark turns bright.' },
  [I.BOOK_SPEED]:    { key: 'speed',    name: 'Speed',        text: 'You walk 50% faster.' },
};
export const SPELL_IDS = Object.keys(SPELLS).map(Number);
export const SPELL_MUL = { speed: 1.5 };
// After Levitate ends you drift down gently for a few seconds, so you never fall from the sky.
export const LEVITATE_UP = 2, LEVITATE_SINK = -2, LEVITATE_TAIL = 8, LEVITATE_FALL = -2.5;

// Wizard tower chest: always 3 to 6 crystals, one random wand and two random spell books.
// `r(n)` is a stable random number from 0 to 1 for this chest.
export function towerLoot(r) {
  const wand = WAND_IDS[Math.floor(r(2) * WAND_IDS.length) % WAND_IDS.length];
  const loot = [[I.CRYSTAL, 3 + Math.floor(r(1) * 4)], [wand, 1]];
  for (let n = 0; n < 2; n++) loot.push([SPELL_IDS[Math.floor(r(3 + n) * SPELL_IDS.length) % SPELL_IDS.length], 1]);
  return loot;
}

// ---------- the Joke Book ----------
export const JOKES = [
  'Why did the creeper cross the road? To get to the other SSSSSide!',
  'What do you call a sleepy zombie? A snooze-bie.',
  'Why do skeletons never go to parties? They have no BODY to go with.',
  'What is a creeper\'s favourite subject? Hisssstory.',
  'Why was the enderman so good at hide and seek? You cannot look at him!',
  'How does a dragon send a message? By fire mail.',
  'What do you call a pig that does karate? A pork chop.',
  'Why did the miner bring a ladder? He wanted to reach new heights.',
  'What kind of music do skeletons like? Rock and bone.',
  'Why did the zombie go to school? To improve his dead-ucation.',
  'What do you call a spider that plays the guitar? A web-strummer.',
  'Why don\'t slimes ever win races? They keep getting stuck on the start-ooze.',
  'What is a ghast\'s favourite game? Hide and shriek.',
  'Why did the diamond go to the doctor? It was feeling a bit cut.',
  'What do you call a hydra with a cold? Achoo, achoo, achoo!',
  'How do you make a Minecraft cake? With lots of blocks of flour.',
  'Why did the griffin cross the sky? To get to the other wing.',
  'What do you call a sheep with no legs? A cloud.',
  'Why was the phoenix always calm? It always rose above things.',
  'What do cows say in Minecraft? Moo-ve over, I am building!',
  'Why do miners make bad friends? They are always taking things for granite.',
  'What did the lava say to the water? Stop splashing, I am trying to be cool!',
  'Why did the player stack the sand? He wanted to build a sandwich.',
  'What do you call a Warden at a disco? A dance floor sculk-ulator.',
  'Why did the blaze get a job? He wanted to light up his life.',
  'What is a wizard\'s favourite kind of block? A spell-stone.',
  'How do you greet a friendly kraken? Squid to meet you!',
  'Why did the wendigo wear a scarf? It was a bit of a cold case.',
  'What do you call two ender pearls? A pair of teleporters.',
  'Why did the chicken join the trial? It wanted to egg-cel.',
  'What kind of tree fits in your hand? A palm tree.',
  'Why did the villager go to the gym? To get more block-eps.',
  'What do you call a creeper that went to the beach? A sand-creeper... boom, sunburn!',
  'How does a basilisk say hello? Sssssup!',
  'Why do dragons sleep all day? They like to hunt knights.',
];

// A bag of jokes: each one is told once before any repeats. `pick` is a random number from 0 to 1.
export function makeJokeBag(random = Math.random) {
  let bag = [];
  let last = -1;
  return () => {
    if (!bag.length) {
      bag = JOKES.map((_, i) => i);
    }
    let k = Math.min(bag.length - 1, Math.floor(random() * bag.length));
    if (bag[k] === last && bag.length > 1) k = (k + 1) % bag.length;     // never the same joke twice in a row
    last = bag.splice(k, 1)[0];
    return JOKES[last];
  };
}
