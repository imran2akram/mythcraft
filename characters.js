// Mythical characters, hunter characters, and the powers that only they use.
// Everything here is data: add a row and the picker, the look and the power list all follow.
//
// A character row is r(id, name, kind, powers, look, blurb, lore):
//   kind    'creature' | 'god' | 'hero'  (gods only come from ancient religions nobody practises today)
//   powers  power keys, space separated. Normal characters have 2; gods can have up to 4 (E, Q, R, Z).
//   look    "skin shirt pants" as hex colours, then extras: wings:hex horns:hex tail:hex snout:hex ears:hex
//           beak:hex antlers:hex fin:hex antenna:hex cape:hex crown:hex halo:hex hair:hex scale:1.2
//   lore    gods only: their other known abilities, which are not game powers.
import { B } from './blocks.js';
import { I } from './items.js';
import { NEW_POWERS2, LEGEND, MYTHCRAFT, HUNTERS2 } from './chars2.js';

// ---------- civilisations ----------
// gods: true means gods from this tradition may be played (ancient religions not widely practised today).
export const CIVS = [
  { id: 'classic',       name: 'Classic Creatures', icon: '🐉', gods: false },
  { id: 'greek',         name: 'Greek',             icon: '🏛️', gods: true },
  { id: 'roman',         name: 'Roman',             icon: '🦅', gods: true },
  { id: 'egyptian',      name: 'Egyptian',          icon: '🔺', gods: true },
  { id: 'norse',         name: 'Norse',             icon: '⚡', gods: true },
  { id: 'celtic',        name: 'Celtic',            icon: '🍀', gods: true },
  { id: 'mesopotamian',  name: 'Mesopotamian',      icon: '🏺', gods: true },
  { id: 'persian',       name: 'Persian',           icon: '🦚', gods: false },
  { id: 'hindu',         name: 'Indian',            icon: '🐘', gods: false },
  { id: 'chinese',       name: 'Chinese',           icon: '🐲', gods: false },
  { id: 'japanese',      name: 'Japanese',          icon: '🦊', gods: false },
  { id: 'korean',        name: 'Korean',            icon: '🐯', gods: false },
  { id: 'maya',          name: 'Maya',              icon: '🌽', gods: true },
  { id: 'aztec',         name: 'Aztec',             icon: '🦜', gods: true },
  { id: 'inca',          name: 'Inca',              icon: '🏔️', gods: true },
  { id: 'african',       name: 'African',           icon: '🕷️', gods: false },
  { id: 'polynesian',    name: 'Polynesian',        icon: '🌺', gods: false },
  { id: 'aboriginal',    name: 'Aboriginal Australian', icon: '🦘', gods: false },
  { id: 'native',        name: 'Native American',   icon: '🦅', gods: false },
  { id: 'slavic',        name: 'Slavic',            icon: '🪆', gods: true },
  { id: 'arabian',       name: 'Arabian',           icon: '🐪', gods: false },
  { id: 'legend',        name: 'Legends and Folk Tales', icon: '📖', gods: false },
  { id: 'mythcraft',     name: 'Mythcraft Originals', icon: '✨', gods: false },
  { id: 'hunter',        name: 'Hunters',           icon: '🎯', gods: false },
  { id: 'custom',        name: 'My Characters',     icon: '🎨', gods: false },   // made in the Character Maker (customchars.js)
];
export const GOD_CIVS = new Set(CIVS.filter(c => c.gods).map(c => c.id));

// ---------- new powers ----------
// Each has `fx` (what it does, see powerfx.js), `cd` (cooldown seconds) and one `challenge`.
// hunter: true powers are for hunter characters and only work in manhunt games.
const P = (name, desc, cd, fx, challenge, hunter = false) => ({ name, desc, type: 'active', cd, fx, hunter, challenge });
const ch = (type, stat, goal, title, text, joke, extra = {}) => ({ type, stat, goal, title, text, joke, ...extra });

export const NEW_POWERS = {
  // ---- for myths, gods and heroes ----
  waterBreath: P('Water Breathing', 'Breathe underwater for a whole minute.', 40, [{ kind: 'status', what: 'water', secs: 60 }],
    ch('lower', 'depth', 10, 'Deep Diver', 'Dig down to height 10 or lower', 'Fish are jealous. 🐟')),
  nightVision: P('Night Vision', 'See in the dark for a minute.', 40, [{ kind: 'status', what: 'night', secs: 60 }],
    ch('count', 'survive_night', 3, 'Moon Watcher', 'Survive 3 whole nights', 'Owls call you "boss". 🦉')),
  wingLeap: P('Wing Leap', 'Flap up and forward, then float down gently.', 3, [{ kind: 'lunge', speed: 7, up: 12, secs: 0.5, float: 4 }],
    ch('count', 'height', 60, 'Cloud Hopper', 'Climb to height 60', 'Birds say hello. 🐦')),
  cloudStep: P('Cloud Somersault', 'Leap far on a cloud and land softly.', 5, [{ kind: 'lunge', speed: 14, up: 14, secs: 0.9, float: 3 }],
    ch('count', 'height', 70, 'Above the Clouds', 'Climb to height 70', 'Do not look down. Okay, look down a little. ☁️')),
  swiftSandals: P('Winged Sandals', 'Run much faster for 12 seconds.', 20, [{ kind: 'buff', speed: 1.5, secs: 12 }],
    ch('count', 'walk', 12000, 'Long Walk', 'Walk 12000 blocks', 'Your sandals need a nap. 👟')),
  stoneGaze: P('Stone Gaze', 'Turn monsters in front of you to stone for a few seconds.', 10, [{ kind: 'area', cone: true, r: 6, slow: [4, 0] }],
    ch('count', 'kill:basilisk', 8, 'Eye Contact', 'Defeat 8 basilisks', 'Staring contest: won. 👀')),
  divineShield: P('Divine Shield', 'Take much less damage for 8 seconds.', 20, [{ kind: 'buff', shield: 0.5, secs: 8 }],
    ch('count', 'kill:*', 150, 'Monster Hunter', 'Defeat 150 monsters', 'Shields up! Snacks down. 🛡️')),
  hammerThrow: P('Heavy Throw', 'Hurl a heavy hammer or boulder. Hits hard.', 4, [{ kind: 'proj', color: 0x9aa0a8, size: 0.45, speed: 26, dmg: 10, life: 1.3 }],
    ch('count', `mine:${B.STONE}`, 600, 'Heavy Hitter', 'Mine 600 stone', 'Arm day, every day. 🔨')),
  solarBlast: P('Sun Blast', 'Fire a ball of sunlight that burns monsters.', 5, [{ kind: 'proj', color: 0xffd23a, size: 0.55, speed: 30, dmg: 10, life: 1.5 }],
    ch('count', 'kill:phoenix', 6, 'Brighter Than Fire', 'Defeat 6 phoenixes', 'Wear sunglasses. ☀️')),
  trident: P('Trident Bolt', 'Throw a watery trident that slows what it hits.', 4, [{ kind: 'proj', color: 0x3ad0d0, size: 0.3, speed: 30, dmg: 10, slow: [3, 0.4], life: 1.4 }],
    ch('count', 'kill:kraken', 6, 'Kraken Catcher', 'Defeat 6 krakens', 'Calamari for everyone. 🔱')),
  arrowShot: P('Arrow Shot', 'Shoot a fast arrow.', 3, [{ kind: 'proj', color: 0xd8c090, size: 0.15, speed: 40, dmg: 7, life: 1.5 }],
    ch('count', `craft:${I.ARROW}`, 16, 'Fletcher', 'Craft arrows 16 times at the Fletching Table', 'Pointy things. Handle with care. 🏹')),
  spearThrow: P('Spear Throw', 'Throw a spear that pierces through monsters.', 3, [{ kind: 'proj', color: 0xc9b27a, size: 0.2, speed: 32, dmg: 9, pierce: true, life: 1.4 }],
    ch('count', `craft:${I.DIAMOND_SWORD}`, 3, 'Weaponsmith', 'Craft 3 diamond swords', 'Sharp idea. 🗡️')),
  mightyStrength: P('Mighty Strength', 'Hit 50% harder for 10 seconds.', 20, [{ kind: 'buff', str: 1.5, secs: 10 }],
    ch('count', 'kill:*', 300, 'Strongest Around', 'Defeat 300 monsters', 'Flex. Do not break the furniture. 💪')),
  venomSpit: P('Venom Spit', 'Spit venom that hurts and slows.', 3, [{ kind: 'proj', color: 0x7bd32a, size: 0.25, speed: 24, dmg: 6, slow: [4, 0.5], life: 1.2 }],
    ch('count', 'kill:spider', 40, 'Web Cleaner', 'Defeat 40 spiders', 'Eight legs, zero chance. 🕷️')),
  hex: P('Hex', 'Curse the nearest monster: it slows down and takes damage.', 8, [{ kind: 'area', nearest: true, r: 6, dmg: 5, slow: [4, 0.3] }],
    ch('count', 'kill:skeleton', 60, 'Bone Collector', 'Defeat 60 skeletons', 'Rattle rattle, you win. 🦴')),
  thunderstorm: P('Thunderstorm', 'Call lightning on up to four monsters nearby.', 12, [{ kind: 'area', r: 6, max: 4, dmg: 10 }],
    ch('count', 'trial', 8, 'Storm Chaser', 'Complete 8 Trials', 'Umbrella not included. ⛈️')),
  wildGrowth: P('Wild Growth', 'Heal slowly over 10 seconds.', 25, [{ kind: 'heal', amount: 2 }, { kind: 'buff', regen: 1, secs: 10 }],
    ch('count', `mine:${B.WOOD}`, 300, 'Lumberjack', 'Chop 300 logs', 'Timber! Sorry, tree. 🌳')),
  warCry: P('War Cry', 'Scare monsters and hit harder for 6 seconds.', 18, [{ kind: 'buff', str: 1.5, secs: 6 }, { kind: 'area', r: 6, fear: 4, always: true }],
    ch('window', 'kill:*', 25, 'Battle Frenzy', 'Trial: defeat 25 monsters within 60 seconds', 'Loud and proud. 📣', { secs: 60 })),
  sandstorm: P('Sandstorm', 'A swirl of sand slows and pushes monsters.', 10, [{ kind: 'area', r: 6, slow: [4, 0.4], push: 6, dmg: 2 }],
    ch('count', `mine:${B.SAND}`, 300, 'Desert Digger', 'Mine 300 sand', 'Sand in your shoes forever. 🏜️')),
  callPack: P('Call the Pack', 'Summon three animal friends to fight beside you.', 25, [{ kind: 'summon', count: 3 }],
    ch('count', 'kill:enderman', 15, 'Pack Leader', 'Defeat 15 endermen', 'Who let the dogs out? 🐺')),
  inferno: P('Inferno', 'A ring of fire hurts monsters all around you.', 8, [{ kind: 'area', r: 6, dmg: 10 }],
    ch('count', 'kill:blaze', 15, 'Fire Fighter', 'Defeat 15 blazes', 'Hot hot hot! 🔥')),
  whirlpool: P('Whirlpool', 'Pull monsters toward you and bump them.', 10, [{ kind: 'area', r: 6, pull: 8, dmg: 3 }],
    ch('count', 'kill:magma_cube', 25, 'Cool Down', 'Defeat 25 magma cubes', 'Round and round they go. 🌀')),
  lullaby: P('Lullaby', 'Put nearby monsters to sleep for a few seconds.', 15, [{ kind: 'area', r: 6, slow: [4, 0], always: true }],
    ch('count', 'kill:ghast', 5, 'Sweet Dreams', 'Defeat 5 ghasts', 'Shhh. They are sleeping. 😴')),
  farSight: P('Far Sight', 'Arrows show the monsters and players nearby for 20 seconds.', 25, [{ kind: 'radar', mobs: true, range: 50, max: 4, secs: 20, label: 'Far Sight' }],
    ch('count', `mine:${B.OBSIDIAN}`, 12, 'Obsidian Miner', 'Mine 12 obsidian with a diamond pickaxe', 'Hard as a rock. Harder, actually. 🔮')),
  soulHarvest: P('Soul Harvest', 'Drain life from every monster close by and heal.', 12, [{ kind: 'area', r: 6, dmg: 5, drain: true }],
    ch('count', 'kill:warden', 1, 'Quiet Please', 'Defeat the Warden', 'Shhh. Shhhhh. SHHH. 🤫')),
  bridge: P('Shining Bridge', 'Make a glowing bridge three blocks wide ahead of you.', 8, [{ kind: 'build', block: B.GLOWSTONE, len: 10 }],
    ch('count', 'craft:furniture', 12, 'Master Builder', 'Craft 12 furniture blocks (chests, beds, shelves, barrels)', 'Bob would be proud. 🌈')),
  trapPit: P('Net Trap', 'Trap nearby monsters in a net so they cannot move for 4 seconds.', 12, [{ kind: 'area', r: 6, slow: [4, 0], always: true }],
    ch('count', `mine:${B.COBBLE}`, 400, 'Cobble Maker', 'Mine 400 cobblestone', 'Stuck like glue. 🕸️')),
  rallySong: P('Rally Song', 'A song makes you faster, stronger and slowly healed for 10 seconds.', 25, [{ kind: 'buff', speed: 1.3, str: 1.3, regen: 0.5, secs: 10 }],
    ch('count', `item:${I.REDSTONE}`, 60, 'Good Vibrations', 'Collect 60 redstone', 'Tra-la-la! 🎶')),
  faeMist: P('Fairy Mist', 'A mist hides you for 5 seconds and slows monsters nearby.', 15, [{ kind: 'status', what: 'invis', secs: 5 }, { kind: 'area', r: 6, slow: [4, 0.5], always: true }],
    ch('count', 'walk', 25000, 'Wanderer', 'Walk 25000 blocks', 'Lost in the mist. Found again. 🌫️')),
  luckyFind: P('Lucky Find', 'Pull a lucky treasure from nowhere: iron, coal, arrows or redstone.', 30, [{ kind: 'loot' }],
    ch('count', `item:${I.IRON_INGOT}`, 64, 'Pot of Gold', 'Collect 64 iron ingots', 'Rainbow not included. 🍀')),

  // ---- hunter powers: only for hunter characters, only in manhunt games ----
  scent: P('Scent Tracking', 'Smell the players: arrows show the nearest three for 15 seconds.', 25, [{ kind: 'radar', range: 120, max: 3, secs: 15, label: 'Scent' }],
    ch('count', 'hunt:catch', 1, 'First Catch', 'Catch a player as a hunter', 'Sniff sniff. Got you! 🐾'), true),
  eagleEye: P('Eagle Eye', 'Spot every player in the world for 20 seconds.', 40, [{ kind: 'radar', range: 600, max: 6, secs: 20, label: 'Eagle Eye' }],
    ch('count', 'hunt:catch', 3, 'Sharp Eyes', 'Catch 3 players as a hunter', 'Nothing hides from the sky. 🦅'), true),
  bloodScent: P('Blood Scent', 'Smell hurt players: arrows show anyone below 7 hearts.', 30, [{ kind: 'radar', range: 600, max: 4, secs: 20, maxHp: 14, label: 'Blood Scent' }],
    ch('count', 'hunt:catch', 6, 'Deep Sea Hunter', 'Catch 6 players as a hunter', 'Dun dun. Dun dun. 🦈'), true),
  pounce: P('Pounce', 'Leap forward and hit a player you land on.', 6, [{ kind: 'lunge', speed: 14, up: 6, secs: 0.45, dmg: 6, pdmg: 4 }],
    ch('count', 'hunt:hit', 20, 'Sneak Attack', 'Hit players 20 times as a hunter', 'Pounce! Surprise! 🐆'), true),
  dive: P('Dive Attack', 'Swoop up high, then dive onto the players below.', 8, [{ kind: 'lunge', speed: 12, up: 14, secs: 0.7, dmg: 6, pdmg: 5, noFall: 4 }],
    ch('count', 'hunt:hit', 60, 'Top Predator', 'Hit players 60 times as a hunter', 'Whoooosh! 🪂'), true),
  frenzy: P('Frenzy', 'Move and hit faster for 8 seconds.', 20, [{ kind: 'buff', speed: 1.4, str: 1.5, secs: 8 }],
    ch('window', 'hunt:hit', 10, 'Feeding Frenzy', 'Trial: hit players 10 times within 30 seconds', 'Chomp chomp chomp! 🦈', { secs: 30 }), true),
  sprintBurst: P('Sprint Burst', 'Sprint at top speed for 5 seconds.', 14, [{ kind: 'buff', speed: 1.5, secs: 5 }],
    ch('window', 'hunt:catch', 2, 'Double Catch', 'Trial: catch 2 players within 2 minutes', 'Gotta go fast! 💨', { secs: 120 }), true),
  laser: P('Laser Beam', 'A very fast beam hits the first player or monster.', 3, [{ kind: 'proj', color: 0xff2a2a, size: 0.12, speed: 60, dmg: 5, pdmg: 5, life: 1 }],
    ch('count', 'hunt:catch', 10, 'Target Locked', 'Catch 10 players as a hunter', 'Pew pew pew! 🔴'), true),
  emp: P('EMP Pulse', 'Switch off every player\'s powers for 6 seconds.', 30, [{ kind: 'emp', secs: 6 }],
    ch('count', 'hunt:hit', 150, 'Power Cut', 'Hit players 150 times as a hunter', 'Have you tried turning it off and on again? 🔌'), true),
  rocketBoost: P('Rocket Boost', 'Blast high into the air.', 10, [{ kind: 'lunge', speed: 6, up: 17, secs: 0.2, noFall: 4 }],
    ch('count', 'hunt:catch', 15, 'Rocket Scientist', 'Catch 15 players as a hunter', '3, 2, 1, liftoff! 🚀'), true),
  stomp: P('Mech Stomp', 'Slam the ground: monsters and players near you are hit.', 8, [{ kind: 'area', r: 5, dmg: 6, push: 8, pdmg: 4, always: true }],
    ch('count', 'hunt:catch', 20, 'Big Stomper', 'Catch 20 players as a hunter', 'Thud. Thud. THUD. 🤖'), true),
  nightSight: P('Night Sight', 'See in the dark for a minute.', 40, [{ kind: 'status', what: 'night', secs: 60 }],
    ch('count', 'hunt:catch', 4, 'Night Shift', 'Catch 4 players as a hunter', 'Lights out. 🌙'), true),
  overclock: P('Overclock', 'Run faster and heal slowly for 10 seconds.', 25, [{ kind: 'buff', speed: 1.3, regen: 0.5, secs: 10 }],
    ch('count', 'hunt:catch', 30, 'Full Upgrade', 'Catch 30 players as a hunter', 'Beep boop, level up. ⚙️'), true),
};
Object.assign(NEW_POWERS, NEW_POWERS2);          // section K: 10 more powers (see chars2.js)

// ---------- look ----------
const HEX = /^[0-9a-f]{6}$/i;
// "6a8f3a 2d5a1e 3b2a1a wings:cfd8dc tail" -> { skin, shirt, pants, wings, tail }
export function parseLook(text) {
  const out = { skin: 0xd9a477, shirt: 0x3cb4c8, pants: 0x3a3a8a };
  const base = ['skin', 'shirt', 'pants'];
  for (const tok of text.split(/\s+/).filter(Boolean)) {
    if (HEX.test(tok) && base.length) { out[base.shift()] = parseInt(tok, 16); continue; }
    const [key, val] = tok.split(':');
    out[key] = key === 'scale' ? Number(val) || 1 : val && HEX.test(val) ? parseInt(val, 16) : true;
  }
  return out;
}

// ---------- the characters ----------
const r = (id, name, kind, powers, look, blurb, lore = '') => ({ id, name, kind, powers: powers.split(' '), look, blurb, lore });

const GREEK = [
  r('medusa', 'Medusa', 'creature', 'stoneGaze venomSpit', 'a8c97a 3f7a3a 2c4a2c hair:3f7a3a', 'A gorgon with snakes for hair. One look and you freeze like a statue. Wear sunglasses.'),
  r('pegasus', 'Pegasus', 'creature', 'wingLeap glide', 'f4f4f4 e8e8f0 cfcfdc wings:ffffff tail:ffffff ears:f4f4f4 snout:f4f4f4', 'The winged horse born from the sea foam. Hero Bellerophon rode him to fight the Chimera.'),
  r('cerberus', 'Cerberus', 'creature', 'howl dash', '3a2a22 2a1d18 1d140f ears:3a2a22 snout:2a1d18 tail:3a2a22 scale:1.2', 'The three-headed dog who guards the gates of the Underworld. Loves a good belly rub, probably.'),
  r('cyclops', 'Cyclops', 'creature', 'earthquake hammerThrow', 'c9a07a 7a5a3a 4a3a2a scale:1.5', 'A giant with one big eye. The Cyclopes forged Zeus\' thunderbolts, then threw boulders for fun.'),
  r('siren', 'Siren', 'creature', 'lullaby waterBreath', 'e8c8b0 3aa6a6 2a6a8a wings:9ad0c8 hair:2a6a8a', 'A seaside singer whose song makes sailors forget where they were going. Hums very nicely.'),
  r('zeus', 'Zeus', 'god', 'lightning thunderstorm divineShield gust', 'e8c49a f4f0e0 e0dcc8 hair:f0f0f0 crown:f5c542 cape:3a5aa8', 'King of the Greek gods on Mount Olympus. Rules the sky and throws thunderbolts.',
    'Also in the stories: ruled the weather, shapeshifted into animals to travel in secret, and carried the Aegis shield. His bird is the eagle.'),
  r('poseidon', 'Poseidon', 'god', 'trident tidalRush earthquake waterBreath', '6fc0c8 2a7a8a 1f5a6a hair:2a7a8a crown:f5c542 cape:2a9aa8', 'God of the sea. His trident stirs up waves, storms and earthquakes.',
    'Also in the stories: created the first horse, calmed or raised the seas, and ruled sea creatures from his underwater palace.'),
  r('athena', 'Athena', 'god', 'divineShield spearThrow farSight', 'e8c49a d8d8e8 8a8a9a hair:5a3a20 helmet:c9b27a cape:3a5aa8', 'Goddess of wisdom and clever battle plans. Always has a better idea.',
    'Also in the stories: gave people the olive tree, helped heroes like Odysseus and Perseus, and is guarded by her owl.'),
  r('hermes', 'Hermes', 'god', 'swiftSandals dash luckyFind', 'e8c49a e8d070 8a6a3a wings:ffffff hair:7a5a30', 'Messenger of the gods. Wears winged sandals and delivers mail faster than anybody.',
    'Also in the stories: patron of travellers and traders, invented the lyre as a baby, and guides lost souls.'),
  r('artemis', 'Artemis', 'god', 'arrowShot nightVision callPack', 'e8c49a 4a8a4a 2a5a2a hair:7a4a20 halo:e8e8ff', 'Goddess of the hunt and the moon. Friends with every forest animal.',
    'Also in the stories: protects young animals and children, and her silver bow shoots arrows of moonlight.'),
  r('apollo', 'Apollo', 'god', 'arrowShot solarBlast healingLight rallySong', 'eac89a f5e6a0 d8c070 hair:e0b040 halo:ffd23a', 'God of the sun, music and healing. Plays the lyre and fires golden arrows.',
    'Also in the stories: the Oracle at Delphi spoke for him, he guided the sun across the sky, and he taught healing.'),
  r('hades', 'Hades', 'god', 'soulHarvest invisibility raiseDead', 'c8c0d0 2a2a3a 1a1a28 hair:1a1a28 crown:6a6a8a cape:1a1a28', 'Ruler of the Underworld. Grumpy, but fair, and a loyal husband to Persephone.',
    'Also in the stories: owned the Helm of Darkness that makes the wearer invisible, and all the riches under the earth.'),
  r('daedalus', 'Daedalus', 'hero', 'glide trapPit', 'd9a477 e8dcc0 8a6a4a hair:c8c8c8 wings:f0f0e0', 'The great inventor who built the Labyrinth, then escaped it on wings of feathers and wax.'),
  r('icarus', 'Icarus', 'hero', 'wingLeap glide', 'e8c49a f4ecd0 8a6a4a hair:5a3a20 wings:f0f0e0', 'Daedalus\' son. Flew on wax wings, flew too close to the sun, and learned why dads give advice.'),
  r('hercules', 'Hercules', 'hero', 'mightyStrength earthquake', 'd9a477 c8a050 6a4a2a hair:3a2a14 cape:c89a50 scale:1.15', 'The strongest hero in Greece. Did twelve impossible jobs. Needs a long nap.'),
  r('perseus', 'Perseus', 'hero', 'swiftSandals stoneGaze', 'd9a477 e8e0d0 8a6a4a hair:2a1a10 wings:f0f0f0 cape:3a5aa8', 'Borrowed winged sandals and a shiny shield to defeat Medusa without looking at her.'),
  r('achilles', 'Achilles', 'hero', 'spearThrow divineShield', 'd9a477 c9b27a 7a5a2a hair:b08a40 helmet:c9b27a', 'The fastest, bravest warrior at Troy. His mum dipped him in a magic river, mostly.'),
  r('atalanta', 'Atalanta', 'hero', 'dash arrowShot', 'd9a477 5a8a4a 3a5a2a hair:7a4a20', 'A huntress who could outrun anybody. She joined the Argo\'s crew and the Calydonian boar hunt.'),
];

const ROMAN = [
  r('jupiter', 'Jupiter', 'god', 'lightning thunderstorm divineShield', 'e8c49a f4f0e0 e0dcc8 hair:f0f0f0 crown:f5c542 cape:6a3a9a', 'King of the Roman gods. Throws lightning bolts from the sky.',
    'Also in the stories: protector of Rome and its laws; his bird is the eagle. The Romans matched him with the Greek Zeus.'),
  r('mars', 'Mars', 'god', 'warCry spearThrow mightyStrength', 'd9a477 9a2a2a 5a1a1a helmet:c9b27a cape:9a2a2a', 'God of war and father of Romulus and Remus. His animals are the wolf and the woodpecker.',
    'Also in the stories: protected Roman soldiers and farmers, and gave his name to the month of March.'),
  r('neptune', 'Neptune', 'god', 'trident tidalRush waterBreath', '6fc0c8 2a7a8a 1f5a6a hair:2a7a8a crown:f5c542', 'God of the sea. Rides a chariot pulled by sea horses.',
    'Also in the stories: raised storms and earthquakes with his trident, and gave Rome its great water supply.'),
  r('minerva', 'Minerva', 'god', 'divineShield spearThrow farSight', 'e8c49a d8d8e8 8a8a9a hair:5a3a20 helmet:c9b27a', 'Goddess of wisdom, crafts and fair fighting. Her owl sees in the dark.',
    'Also in the stories: patron of teachers, artists and craftspeople.'),
  r('mercury', 'Mercury', 'god', 'swiftSandals dash luckyFind', 'e8c49a e8d070 8a6a3a wings:ffffff hair:7a5a30', 'Messenger god with winged boots and a magic walking stick. Patron of merchants.',
    'Also in the stories: guided travellers safely and carried messages between the gods and people.'),
  r('vulcan', 'Vulcan', 'god', 'inferno hammerThrow fastMine', 'c8905a 6a4a3a 3a2a22 hair:2a1a10 scale:1.1', 'God of fire and the forge. Makes armour, tools and thunderbolts under volcanoes.',
    'Also in the stories: his workshop was under Mount Etna, and he built the first mechanical helpers.'),
  r('diana', 'Diana', 'god', 'arrowShot nightVision callPack', 'e8c49a 4a8a4a 2a5a2a hair:7a4a20 halo:e8e8ff', 'Goddess of the hunt, the forest and the moon. Her hounds follow her everywhere.',
    'Also in the stories: protector of wild animals and young girls.'),
  r('romulus', 'Romulus', 'hero', 'warCry spearThrow', 'd9a477 9a2a2a 5a3a2a hair:4a2f1d cape:9a2a2a', 'Raised by a wolf with his twin Remus, he founded the city of Rome.'),
  r('aeneas', 'Aeneas', 'hero', 'healingLight divineShield', 'd9a477 3a5aa8 8a6a3a hair:3a2a14 helmet:c9b27a', 'A Trojan hero who carried his father out of burning Troy and sailed to found a new home in Italy.'),
  r('lupa', 'Lupa', 'creature', 'callPack howl', '8a8a8a 6b6b6b 4a4a4a ears:8a8a8a snout:6b6b6b tail:8a8a8a', 'The she-wolf of Rome. She found two lost twin babies and looked after them.'),
];

const EGYPTIAN = [
  r('ra', 'Ra', 'god', 'solarBlast healingLight inferno', 'e8b060 f5d060 d8a030 crown:ffd23a halo:ff9a1a', 'God of the sun. Sails across the sky every day in a golden boat.',
    'Also in the stories: fought the snake Apep every night so the sun could rise, and was said to have a falcon head.'),
  r('anubis', 'Anubis', 'god', 'soulHarvest raiseDead nightVision', '3a3a44 e8dcc0 5a4a30 ears:3a3a44 snout:3a3a44 crown:c9a040', 'Jackal-headed god who guides lost souls and guards tombs. Very polite, rather quiet.',
    'Also in the stories: watched over mummies and weighed hearts on a feather scale to see who was kind.'),
  r('horus', 'Horus', 'god', 'wingLeap glide spearThrow farSight', 'c89a60 e8dcc0 3a5aa8 wings:6a4a2a beak:f5b52a crown:c9a040', 'Falcon-headed sky god. His eye sees everything. Defended Egypt from chaos.',
    'Also in the stories: son of Isis and Osiris, protector of pharaohs, and one of his eyes was said to be the sun.'),
  r('isis', 'Isis', 'god', 'healingLight divineShield hex', 'c89a60 f0f0f0 e8dcc0 wings:e8e0c0 crown:c9a040', 'Goddess of magic and healing. She spread her wings to protect those she loved.',
    'Also in the stories: pieced her husband Osiris back together, and knew the secret name of Ra.'),
  r('thoth', 'Thoth', 'god', 'farSight nightVision hex', 'c89a60 e8e8f0 c9b27a beak:3a3a44 halo:e8e8ff', 'Ibis-headed god of writing, the moon and knowledge. Invented hieroglyphs.',
    'Also in the stories: scribe of the gods, judge of fair play, and keeper of the calendar.'),
  r('bastet', 'Bastet', 'god', 'dash nightVision healingLight', 'd8a05a e8c060 a07a30 ears:d8a05a snout:d8a05a tail:d8a05a crown:c9a040', 'Cat goddess of the home. Guards families, loves sunny spots and purring.',
    'Also in the stories: protected homes from sickness and bad spirits, and was a joyful goddess of music and dance.'),
  r('sobek', 'Sobek', 'god', 'waterBreath tidalRush mightyStrength', '5a8a4a 4a7a3a 2a4a2a snout:5a8a4a tail:5a8a4a crown:c9a040', 'Crocodile-headed god of the Nile. Strong, snappy, and good at swimming.',
    'Also in the stories: made the Nile flow and brought good harvests.'),
  r('ammit', 'Ammit', 'creature', 'lifeDrain soulHarvest', 'a0702a 6a4a22 4a3418 snout:a0702a tail:a0702a ears:6a4a22', 'Part crocodile, part lion, part hippo. Only gobbles up the hearts of grumpy people.'),
  r('apep', 'Apep', 'creature', 'venomSpit earthquake', '3a3a3a 2a2a2a 1a1a1a snout:3a3a3a tail:3a3a3a scale:1.4', 'A giant serpent of darkness. Tried to swallow the sun every night and never quite managed.'),
  r('bennu', 'Bennu', 'creature', 'healingLight glide', 'd8a060 8a6aa8 6a4a88 wings:c8a0e0 beak:f5b52a', 'A heron made of fire and sunshine. When it cried, the world began. Cousin of the phoenix.'),
];

const NORSE = [
  r('thor', 'Thor', 'god', 'hammerThrow lightning mightyStrength', 'e8b88a a83a2a 5a3a2a hair:c8602a cape:a83a2a scale:1.1', 'God of thunder. His hammer Mjolnir always comes back to his hand.',
    'Also in the stories: rides a chariot pulled by two goats, wears a belt that doubles his strength, and protects Midgard (our world).'),
  r('odin', 'Odin', 'god', 'spearThrow farSight hex raiseDead', 'e8c49a 5a6a8a 3a4a6a hair:c8c8c8 cape:3a4a8a helmet:6a6a7a', 'The All-Father. Gave up an eye for wisdom and rides an eight-legged horse.',
    'Also in the stories: his ravens Huginn and Muninn flew the world to bring him news, his spear Gungnir never misses, and he hosts heroes at Valhalla.'),
  r('loki', 'Loki', 'god', 'blink invisibility hex', 'e8c49a 2a8a4a 1a4a2a hair:c82a2a horns:c9b27a', 'A clever trickster who changes shape. Causes trouble, then helps fix it.',
    'Also in the stories: turned into a mare, a salmon and a fly, and was the parent of Fenrir, Sleipnir and Jormungandr.'),
  r('freyja', 'Freyja', 'god', 'healingLight wildGrowth dash', 'e8c49a e8b83a a86a2a hair:e0b040 cape:c83a8a', 'Goddess of love, beauty and magic. Her chariot is pulled by two big cats.',
    'Also in the stories: owned the Brisingamen necklace, a cloak of falcon feathers, and chose half of the heroes who fell in battle.'),
  r('heimdall', 'Heimdall', 'god', 'bridge farSight howl', 'f0e0c8 f4f4f4 c8c8d0 hair:f0e0a0 halo:ffd23a', 'Watchman of the gods. Guards the rainbow bridge Bifrost and can hear grass grow.',
    'Also in the stories: needs less sleep than a bird, sees a hundred miles, and blows the Gjallarhorn if danger comes.'),
  r('skadi', 'Skadi', 'god', 'arrowShot frostNova dash', 'e8c49a e8f0f8 8a9ab0 hair:e8e8f0 cape:c8d8e8', 'Goddess of winter, skiing and hunting. Lives in the cold mountains and loves them.',
    'Also in the stories: chose her husband by looking only at his feet, and skied across the snowy peaks with her bow.'),
  r('fenrir', 'Fenrir', 'creature', 'callPack mightyStrength', '6a6a7a 4a4a5a 3a3a48 ears:6a6a7a snout:4a4a5a tail:6a6a7a scale:1.3', 'A gigantic wolf, so strong that the gods needed a magic ribbon to hold him.'),
  r('sleipnir', 'Sleipnir', 'creature', 'dash superJump', 'b8b8c8 9a9aaa 6a6a7a ears:b8b8c8 snout:b8b8c8 tail:b8b8c8', 'Odin\'s grey horse with eight legs. The fastest steed in all the nine worlds.'),
  r('frostgiant', 'Frost Giant', 'creature', 'frostNova earthquake', 'a8d0e8 d8f0f8 78a0c0 scale:1.6', 'A towering giant of ice from Jotunheim. Not unfriendly, just very, very chilly.'),
  r('beowulf', 'Beowulf', 'hero', 'mightyStrength waterBreath', 'd9a477 8a8a98 4a4a58 hair:c8a040 helmet:8a8a98', 'The Geat hero who beat the monster Grendel with his bare hands, and swam in armour for days.'),
];

const CELTIC = [
  r('dagda', 'The Dagda', 'god', 'healingLight mightyStrength rallySong', 'e8b88a 6a4a2a 4a3a22 hair:7a4a20 cape:6a4a2a scale:1.15', 'The great father of the Irish gods. Owns a cauldron that is never empty and a harp that plays by itself.',
    'Also in the stories: his club could fight as well as heal, his harp changed the seasons, and his cauldron fed everyone.'),
  r('lugh', 'Lugh', 'god', 'spearThrow dash solarBlast', 'e8c49a 3a6aa8 2a4a6a hair:e8c048 halo:ffd23a', 'The shining god who is good at everything: crafts, music, poetry and spear throwing.',
    'Also in the stories: his spear never missed, he rode a horse that raced over waves, and he is honoured at the Lughnasadh harvest festival.'),
  r('morrigan', 'The Morrigan', 'god', 'warCry hex wingLeap', 'd8c8d0 2a2a3a 1a1a28 wings:2a2a3a hair:1a1a28', 'A raven goddess of fate and battles. She flies over the field and sees how things will go.',
    'Also in the stories: could turn into a crow, an eel or a wolf, and warned heroes about their futures.'),
  r('brigid', 'Brigid', 'god', 'healingLight rallySong inferno', 'e8c49a 4aa86a 2a6a3a hair:c8602a halo:ff9a1a', 'Goddess of the forge, poetry and healing. Has a sacred flame that never goes out.',
    'Also in the stories: patron of poets, blacksmiths and healers, and her feast marks the first day of spring.'),
  r('cernunnos', 'Cernunnos', 'god', 'wildGrowth callPack nightVision', '8a9a6a 4a6a3a 3a4a22 antlers:6a4a2a hair:4a3a22', 'The antlered god of the forest and wild animals. Friends with deer, snakes and bears.',
    'Also in the stories: sat cross-legged holding a torc and a snake, and was the lord of the greenwood.'),
  r('manannan', 'Manannan mac Lir', 'god', 'faeMist tidalRush waterBreath invisibility', '8ac8d0 2a8a9a 1f5a6a hair:2a8a9a cape:2a9aa8', 'God of the sea who hides his islands in magical mist. Rides a chariot over the waves.',
    'Also in the stories: owned a cloak of mist, a boat that sailed itself, and a sword that never misses.'),
  r('kelpie', 'Kelpie', 'creature', 'tidalRush waterBreath', '3a5a6a 2a4a5a 1a3a44 ears:3a5a6a snout:3a5a6a tail:2a6a7a', 'A shape-shifting water horse of Scottish lochs. Looks friendly, but do not go for a ride.'),
  r('leprechaun', 'Leprechaun', 'creature', 'luckyFind blink', 'e8c49a 2a8a3a 1f5a2a hair:c8602a ears:e8c49a crown:2a6a2a scale:0.8', 'A tiny Irish shoemaker with a pot of gold at the end of the rainbow. Very hard to catch.'),
  r('cuchulainn', 'Cu Chulainn', 'hero', 'spearThrow mightyStrength', 'd9a477 3a5aa8 4a3a2a hair:2a1a10 cape:3a5aa8', 'The Hound of Ulster. Ireland\'s greatest young hero, who held a whole army back by himself.'),
  r('arthur', 'King Arthur', 'hero', 'divineShield warCry', 'd9a477 3a5aa8 c9b27a hair:7a4a20 crown:f5c542 cape:a82a2a', 'The once and future king. Pulled a sword from a stone and gathered the Knights of the Round Table.'),
  r('merlin', 'Merlin', 'hero', 'hex blink', 'e8c49a 4a3a8a 2a2a5a hair:e8e8f0 cape:4a3a8a', 'Wise wizard of Camelot. Advised Arthur, and could turn into animals or old oak trees.'),
];

const MESOPOTAMIAN = [
  r('marduk', 'Marduk', 'god', 'gust trapPit lightning', 'c8a070 3a5aa8 2a3a78 hair:2a1a10 crown:c9a040 cape:3a5aa8', 'Hero-god of Babylon. Beat the sea monster Tiamat with a net and four winds.',
    'Also in the stories: created the world from Tiamat, owned the Tablet of Destinies, and ruled the sky and the city of Babylon.'),
  r('ishtar', 'Ishtar', 'god', 'warCry arrowShot healingLight', 'c8a070 c83a5a 8a2a3a hair:2a1a10 crown:c9a040 wings:c8a0b0', 'Goddess of love and battle. Rides a lion and carries a quiver of arrows.',
    'Also in the stories: went down into the underworld and came back, and her symbol is an eight-pointed star.'),
  r('enki', 'Enki', 'god', 'waterBreath tidalRush wildGrowth', '8ac8d0 2a8a9a 1a5a6a hair:3a2a14 crown:c9a040', 'God of fresh water, wisdom and clever ideas. His home is a sweet water ocean under the earth.',
    'Also in the stories: saved people from the Great Flood by warning a wise man to build a boat, and gave people crafts and farming.'),
  r('shamash', 'Shamash', 'god', 'solarBlast farSight healingLight', 'd8a860 f5d060 c8903a halo:ffd23a crown:c9a040', 'Sun god and judge. Sees everything the sun lights, so nothing unfair goes unnoticed.',
    'Also in the stories: rose every morning through the mountain gates, and gave Gilgamesh help on his journeys.'),
  r('ereshkigal', 'Ereshkigal', 'god', 'soulHarvest raiseDead hex', 'b8a8b8 3a2a4a 2a1a3a hair:1a1a28 crown:6a6a8a', 'Queen of the Underworld. Rules the Land of No Return, and is more lonely than scary.',
    'Also in the stories: her sister Ishtar visited her in the underworld, and she judged the dead from her dark throne.'),
  r('enlil', 'Enlil', 'god', 'gust thunderstorm hammerThrow', 'c8a070 6a6a8a 4a4a6a hair:2a1a10 crown:c9a040 cape:4a4a7a', 'Lord of the wind and storms. A powerful god whose word could shake a city.',
    'Also in the stories: ruled the sky and the air between earth and heaven, and sent the great flood in some stories.'),
  r('lamassu', 'Lamassu', 'creature', 'divineShield glide', 'c8a060 a07a3a 7a5a2a wings:c8a060 horns:c9a040 tail:a07a3a scale:1.3', 'A winged bull with a human face, carved at palace doors to keep everybody safe.'),
  r('anzu', 'Anzu', 'creature', 'gust glide', 'c8a060 8a5a2a 5a3a1a wings:6a4a2a beak:f5b52a snout:c8a060 scale:1.2', 'A giant lion-headed bird of the mountains. Flaps so hard the wind knocks you flat.'),
  r('gilgamesh', 'Gilgamesh', 'hero', 'mightyStrength divineShield', 'd9a477 c9b27a 7a5a2a hair:1a1a10 crown:c9a040 scale:1.1', 'King of Uruk, two-thirds god. Fought the monster Humbaba and went looking for a way to live forever.'),
  r('enkidu', 'Enkidu', 'hero', 'callPack dash', '9a7a52 6a8a4a 4a5a2a hair:4a3a22', 'A wild man made of clay who grew up with the animals. Gilgamesh\'s best friend.'),
];

const PERSIAN = [
  r('simurgh', 'Simurgh', 'creature', 'healingLight glide', '5a9a9a 3a7a8a 2a5a6a wings:5ac8c8 beak:f5b52a tail:3aa8a8', 'A huge, kind bird that lives in a tree of all seeds. Raised a baby named Zal and healed heroes.'),
  r('peri', 'Peri', 'creature', 'wingLeap healingLight', 'e8c8d8 c8a0e0 8a6aa8 wings:e0c0f0 hair:c8a0e0', 'A graceful winged fairy of Persian tales. Brings good luck and kind wishes.'),
  r('div', 'Div', 'creature', 'earthquake hex', '5a4a6a 3a2a4a 2a1a3a horns:3a2a22 tail:3a2a4a scale:1.5', 'A big grumpy giant from the old tales. Lives in mountains and makes boulder-sized mischief.'),
  r('karkadann', 'Karkadann', 'creature', 'dash earthquake', '8a7a6a 6a5a4a 4a3a2a horns:e8e0c0 ears:8a7a6a snout:8a7a6a tail:6a5a4a scale:1.3', 'A swift one-horned beast. Charges over the desert at top speed.'),
  r('azhdaha', 'Azhdaha', 'creature', 'fireBreath venomSpit', '4a8a4a 3a6a3a 2a4a2a wings:3a6a3a tail:4a8a4a snout:4a8a4a scale:1.4', 'A Persian dragon from the Shahnameh. Breathes fire and hisses at champions.'),
  r('huma', 'Huma Bird', 'creature', 'luckyFind glide', 'd8a8c8 c8508a 8a2a5a wings:e8a0c0 beak:f5b52a tail:e8a0c0', 'A bird of good fortune. They say that anyone its shadow touches will become lucky.'),
  r('rakhsh', 'Rakhsh', 'creature', 'dash superJump', 'c8602a a8481e 7a3414 ears:c8602a snout:c8602a tail:c8602a', 'Rostam\'s loyal horse. As brave as he is fast, and once fought a lion by himself.'),
  r('rostam', 'Rostam', 'hero', 'mightyStrength arrowShot', 'd9a477 a83a2a 3a2a1a hair:2a1a10 helmet:c9b27a cape:a83a2a scale:1.1', 'The greatest hero in the Persian Book of Kings. Completed seven great trials.'),
  r('kaveh', 'Kaveh the Blacksmith', 'hero', 'hammerThrow fastMine', 'c8905a 4a3a3a 2a2a2a hair:2a1a10 scale:1.05', 'A brave blacksmith who raised his apron on a pole as a flag, and helped his people be free.'),
  r('arash', 'Arash the Archer', 'hero', 'arrowShot farSight', 'd9a477 3a6aa8 2a3a6a hair:2a1a10 cape:3a6aa8', 'Shot a single arrow from a mountain top that flew so far it set the border of a kingdom.'),
];

const HINDU = [
  r('naga', 'Naga', 'creature', 'venomSpit waterBreath', '4aa86a 2a7a4a 1a5a2a hair:2a7a4a tail:4aa86a snout:4aa86a', 'A wise serpent being who lives in rivers and underground palaces, and guards great treasures.'),
  r('garuda', 'Garuda', 'creature', 'wingLeap gust', 'e8a830 c83a2a 8a2a1a wings:e8a830 beak:f5b52a', 'A giant golden eagle who flies faster than the wind. Is the king of birds.'),
  r('makara', 'Makara', 'creature', 'waterBreath tidalRush', '5a9a8a 3a7a6a 2a5a4a snout:5a9a8a tail:3a7a6a fin:3a7a6a scale:1.2', 'A sea creature with a crocodile head and a fish tail. Guards rivers and gates.'),
  r('airavata', 'Airavata', 'creature', 'earthquake thunderstorm', 'f4f4f4 e0e0e8 c8c8d0 ears:f4f4f4 snout:f4f4f4 horns:f4f0e0 scale:1.5', 'A magnificent white elephant with four tusks who brings the rain clouds.'),
  r('yali', 'Yali', 'creature', 'dash mightyStrength', 'd8a05a a07a3a 6a4a22 ears:d8a05a snout:d8a05a tail:d8a05a scale:1.3', 'A guardian carved on temples: a lion-bodied beast with an elephant\'s trunk.'),
  r('jatayu', 'Jatayu', 'creature', 'wingLeap divineShield', 'a87a4a 6a4a22 4a3418 wings:6a4a22 beak:c8a030 scale:1.2', 'A noble vulture-king who bravely tried to stop a kidnapper in the Ramayana.'),
  r('arjuna', 'Arjuna', 'hero', 'arrowShot farSight', 'b8885a 3a7aa8 f0f0f0 hair:1a1a10 crown:c9a040', 'The greatest archer in the Mahabharata. Could hit a bird\'s eye while only looking at the water.'),
  r('bhima', 'Bhima', 'hero', 'mightyStrength hammerThrow', 'b8885a a85a2a 5a3a1a hair:1a1a10 scale:1.2', 'A very strong Pandava prince who fought with a giant mace, and loved to eat.'),
  r('karna', 'Karna', 'hero', 'arrowShot solarBlast', 'b8885a e8b030 8a5a1a hair:1a1a10 halo:ffd23a', 'A warrior born with golden armour. Famous for being generous, kind and a great archer.'),
  r('savitri', 'Savitri', 'hero', 'healingLight divineShield', 'b8885a c83a5a 8a2a3a hair:1a1a10 crown:c9a040', 'A clever, brave princess who argued so wisely with Death himself that he gave her husband back.'),
];

const CHINESE = [
  r('longdragon', 'Chinese Dragon', 'creature', 'thunderstorm tidalRush', 'c83a2a e8b030 a82a1a horns:e8b030 tail:c83a2a snout:c83a2a scale:1.4', 'A long, wise dragon with no wings. Brings the rain, rivers and good fortune.'),
  r('qilin', 'Qilin', 'creature', 'healingLight dash', '5aa86a e8c050 3a8a4a horns:e8e0c0 tail:e8c050 ears:5aa86a snout:5aa86a', 'A gentle scaly creature that appears when a good ruler is born. Never steps on grass.'),
  r('fenghuang', 'Fenghuang', 'creature', 'gust healingLight', 'e8b030 c83a2a 8a2a1a wings:e83a5a beak:f5b52a tail:3a8aa8', 'The Chinese phoenix, king of birds. Appears at peaceful times and does not burn.'),
  r('nian', 'Nian', 'creature', 'howl earthquake', '8a4a2a 6a3a1a 4a2a10 horns:e8b030 ears:8a4a2a snout:8a4a2a tail:6a3a1a scale:1.3', 'A beast that visits on New Year. Scared away by red banners and loud firecrackers.'),
  r('jiangshi', 'Jiangshi', 'creature', 'lifeDrain superJump', '8aa88a 2a5a6a 1a3a44 hat:2a2a3a', 'A hopping ghost in an old-fashioned robe. Hops, hops, and never walks. Good at jumping.'),
  r('pixiu', 'Pixiu', 'creature', 'luckyFind blink', 'e8c040 c8a030 8a6a1a wings:e8c040 horns:e8c040 tail:e8c040 ears:e8c040', 'A winged lion-like creature that brings wealth and luck. Only eats gold and jewels.'),
  r('huli', 'Huli Jing', 'creature', 'invisibility blink', 'e8a050 e8e0c8 c88830 ears:e8a050 snout:e8a050 tail:f4f0e0', 'A clever fox spirit who can change shape. Plays tricks, but can also be a good friend.'),
  r('wukong', 'Sun Wukong', 'hero', 'cloudStep mightyStrength', 'c89a60 e8c030 c83a2a hair:6a4a22 tail:c8a030 ears:c89a60 crown:e8c030 cape:c83a2a', 'The Monkey King. Somersaults over the clouds and carries a staff that grows tall or tiny.'),
  r('mulan', 'Mulan', 'hero', 'dash warCry', 'e8c49a 3a5aa8 2a3a6a hair:1a1a10 helmet:8a8a98', 'A brave young woman who took her father\'s place in the army, and saved the day.'),
  r('houyi', 'Hou Yi', 'hero', 'arrowShot solarBlast', 'd9a477 8a4a2a 4a2a1a hair:1a1a10 cape:8a4a2a', 'The great archer who shot down nine extra suns when ten of them made the earth too hot.'),
];

const JAPANESE = [
  r('tengu', 'Tengu', 'creature', 'gust wingLeap', 'c83a2a e8e0d0 5a3a2a wings:2a2a2a beak:c83a2a hat:2a2a2a', 'A mountain spirit with a long nose, black wings and a love of martial arts. Rather proud.'),
  r('kappa', 'Kappa', 'creature', 'waterBreath tidalRush', '5aa86a 3a8a4a 2a5a2a snout:e8c050 hair:3a8a4a', 'A river imp with a dish of water on its head. Loves cucumbers, and bows if you bow first.'),
  r('oni', 'Oni', 'creature', 'mightyStrength hammerThrow', 'c83a2a 8a2a2a 3a1a1a horns:f0e8c0 scale:1.5', 'A big horned ogre with an iron club. Roars loudly, but only in the stories.'),
  r('tanuki', 'Tanuki', 'creature', 'luckyFind blink', '8a6a4a 6a4a2a 4a3418 ears:8a6a4a snout:3a3a3a tail:6a4a2a', 'A cheerful raccoon dog who can shape-shift using a leaf on its head. Loves a party.'),
  r('yukionna', 'Yuki-onna', 'creature', 'frostNova lullaby', 'f0f4f8 d8e8f4 a8c0d8 hair:1a1a28', 'The Snow Woman. Walks through blizzards quietly and leaves frosty footprints.'),
  r('ryu', 'Ryu', 'creature', 'tidalRush thunderstorm', '3a8a6a 2a6a4a 1a4a3a horns:e8d070 tail:3a8a6a snout:3a8a6a scale:1.4', 'A wise Japanese dragon of the seas and rain. Lives in a palace under the waves.'),
  r('baku', 'Baku', 'creature', 'lullaby nightVision', '8a8a98 6a6a78 4a4a58 ears:8a8a98 snout:8a8a98 horns:e8d070 tail:6a6a78', 'A friendly dream-eater with an elephant nose. Gobbles up bad dreams so you sleep tight.'),
  r('momotaro', 'Momotaro', 'hero', 'callPack mightyStrength', 'e8c49a e83a5a f0f0f0 hair:1a1a10 helmet:c83a2a', 'The Peach Boy! Found in a giant peach, he shared dumplings with a dog, monkey and pheasant.'),
  r('kintaro', 'Kintaro', 'hero', 'mightyStrength callPack', 'e8a070 c83a2a 8a2a1a hair:1a1a10 scale:1.1', 'The Golden Boy. Raised in the mountains, wrestled bears and was best friends with animals.'),
  r('issun', 'Issun-boshi', 'hero', 'dash spearThrow', 'e8c49a 3a8a6a 2a5a3a hair:1a1a10 hat:c83a2a scale:0.6', 'The One-Inch Boy. Sailed in a bowl, used a needle as a sword, and grew up big and brave.'),
];

const KOREAN = [
  r('dokkaebi', 'Dokkaebi', 'creature', 'luckyFind hammerThrow', '5a8aa8 8a2a2a 3a2a2a horns:e8d070 hair:c83a2a', 'A playful goblin with a magic club that can make anything appear. Loves wrestling and tricks.'),
  r('haetae', 'Haetae', 'creature', 'divineShield howl', 'a8a8b8 6a8aa8 4a5a78 ears:a8a8b8 snout:a8a8b8 horns:e8d070 tail:6a8aa8 scale:1.2', 'A lion-like guardian with scales and a horn. Protects against fire and bad luck.'),
  r('gumiho', 'Gumiho', 'creature', 'invisibility lifeDrain', 'f0e0d0 e8e0e8 c8c0d0 ears:f0e0d0 tail:f4f4f4 hair:f4f4f4', 'A nine-tailed fox with a secret. In some stories, it wants to become human and be kind.'),
  r('bulgasari', 'Bulgasari', 'creature', 'fastMine mightyStrength', '6a6a72 4a4a52 2a2a32 horns:8a8a92 tail:6a6a72 snout:6a6a72 scale:1.3', 'A tiny creature who ate iron and grew huge. Helps farmers by munching metal.'),
  r('imugi', 'Imugi', 'creature', 'tidalRush waterBreath', '5a8a6a 3a6a4a 2a4a3a tail:5a8a6a snout:5a8a6a', 'A giant sea serpent who is almost a dragon. Waits a thousand years to get its wings.'),
  r('samjoko', 'Samjoko', 'creature', 'solarBlast wingLeap', 'e8a030 c83a2a 8a2a1a wings:c83a2a beak:f5b52a tail:e8a030', 'A three-legged crow that lives in the sun. Brings daylight and good fortune.'),
  r('bonghwang', 'Bonghwang', 'creature', 'gust glide', 'e8c030 3a8aa8 1a5a7a wings:3aa8c8 beak:f5b52a tail:e83a5a', 'A phoenix of Korea. Rare, colourful and a sign of good times ahead.'),
  r('chollima', 'Chollima', 'creature', 'dash wingLeap', 'f4f0e0 e8e0c8 c8c0a8 wings:ffffff ears:f4f0e0 snout:f4f0e0 tail:f4f0e0', 'A winged horse that gallops a thousand miles in a day. Never gets tired.'),
  r('honggildong', 'Hong Gildong', 'hero', 'invisibility dash', 'd9a477 4a5a3a 2a3a2a hair:1a1a10 cape:4a5a3a', 'The Robin Hood of Korea. Used magic to help the poor and stand up to unfair officials.'),
  r('jumong', 'Jumong', 'hero', 'arrowShot farSight', 'd9a477 c8602a 7a3a1a hair:1a1a10 cape:c8602a', 'A legendary archer who founded the kingdom of Goguryeo. His arrows never missed.'),
];

const MAYA = [
  r('kukulkan', 'Kukulkan', 'god', 'gust glide thunderstorm', '5aa86a 3a8a4a 8a2a5a wings:5ac8c8 tail:5aa86a crown:3aa8c8', 'The Feathered Serpent. Rolls down the pyramid at El Castillo on the spring and autumn equinox.',
    'Also in the stories: god of wind and learning, and his name means "Feathered Serpent".'),
  r('itzamna', 'Itzamna', 'god', 'healingLight farSight rallySong', 'c89a60 e8e0c8 c8b890 hair:c8c8c8 crown:c9a040', 'An old, wise god of writing and medicine. Taught the Maya to read the stars.',
    'Also in the stories: invented the calendar and the glyphs, and was a patron of scribes and healers.'),
  r('chaac', 'Chaac', 'god', 'thunderstorm lightning wildGrowth', '3a8aa8 3a6a8a 2a4a6a snout:3a8aa8 hair:2a3a5a', 'The rain god. Swings a lightning axe to crack open the clouds and water the corn.',
    'Also in the stories: his four-colour helpers brought rain from the four directions, and farmers prayed to him for good crops.'),
  r('ixchel', 'Ixchel', 'god', 'healingLight wildGrowth nightVision', 'c89a60 e8e0c8 8a3a5a hair:1a1a10 halo:e8e8ff', 'Goddess of the moon, weaving and healing. Carries a jar of water and a rabbit.',
    'Also in the stories: helped people in childbirth, ruled the rainbow, and sailed the island of Cozumel pilgrims travelled to.'),
  r('ahpuch', 'Ah Puch', 'god', 'soulHarvest hex invisibility', 'c8c0a0 3a3a3a 1a1a1a hair:1a1a1a', 'Lord of Xibalba, the underworld. Rides an owl, rattles bells, and is more spooky than cruel.',
    'Also in the stories: served as a guide of the dead and ruled the ninth underworld, and was shown with bones and bells.'),
  r('herotwins', 'Hero Twins', 'hero', 'arrowShot blink', 'c89a60 3a8a5a 2a5a3a hair:1a1a10 crown:5ac8c8', 'Hunahpu and Xbalanque! Brothers with blowguns who beat the lords of Xibalba at ball games.'),
  r('camazotz', 'Camazotz', 'creature', 'glide lifeDrain', '4a3a4a 2a1a2a 1a0a1a wings:2a1a2a snout:4a3a4a ears:4a3a4a', 'A giant bat of the Maya underworld. Famous for turning up in dark caves.'),
  r('vucub', 'Seven Macaw', 'creature', 'solarBlast gust', 'e8a030 c83a2a 3a6aa8 wings:c83a2a beak:f5b52a tail:3a6aa8 scale:1.3', 'Vucub Caquix, a boastful bird who thought he was the sun. The Hero Twins taught him better.'),
  r('alux', 'Alux', 'creature', 'invisibility luckyFind', 'b89a70 6a8a4a 4a5a22 hair:6a4a22 scale:0.6', 'A tiny mischievous spirit that lives in cornfields and caves. Plays pranks, protects farms.'),
  r('zipacna', 'Zipacna', 'creature', 'earthquake mightyStrength', '8a6a4a 5a4a3a 3a2a1a scale:1.7', 'A giant who made mountains in one night. Not the best at hide and seek.'),
];

const AZTEC = [
  r('quetzalcoatl', 'Quetzalcoatl', 'god', 'gust glide farSight', '5aa86a 3a8a4a 8a2a5a wings:5ac8c8 tail:5aa86a crown:3aa8c8', 'The Feathered Serpent, god of wind, the morning star and learning.',
    'Also in the stories: gave people maize and the calendar, brought the arts, and was linked to the planet Venus.'),
  r('huitzilopochtli', 'Huitzilopochtli', 'god', 'solarBlast warCry inferno', '3a8aa8 c83a2a 8a2a1a hair:3a8aa8 wings:3aa8c8 beak:f5b52a', 'Hummingbird of the South. God of the sun and war, and a patron of the Mexica people.',
    'Also in the stories: was born fully armed, and led the Mexica to find their island city Tenochtitlan.'),
  r('tlaloc', 'Tlaloc', 'god', 'thunderstorm lightning wildGrowth', '3a8aa8 3a6a8a 2a4a6a snout:3a8aa8 hair:2a3a5a', 'God of rain and lightning. Pours water from his jars to help the farms grow.',
    'Also in the stories: lived in a paradise of green fields, and his helpers, the Tlaloque, kept the rain jars.'),
  r('tezcatlipoca', 'Tezcatlipoca', 'god', 'hex nightVision invisibility', '2a2a2a 3a3a3a 1a1a1a hair:1a1a1a cape:2a2a3a', 'The Smoking Mirror, god of night and magic. Sees everything in his obsidian mirror.',
    'Also in the stories: could turn into a jaguar, ruled the night sky, and had a rivalry with Quetzalcoatl.'),
  r('xolotl', 'Xolotl', 'god', 'soulHarvest blink nightVision', '6a5a4a 3a2a22 1a1a1a ears:6a5a4a snout:6a5a4a tail:6a5a4a', 'Dog-headed god of lightning and sunsets. Helps the sun pass safely through the night.',
    'Also in the stories: guided souls through the dangerous underworld and is a twin of Quetzalcoatl.'),
  r('chalchiuhtlicue', 'Chalchiuhtlicue', 'god', 'tidalRush waterBreath healingLight', '5ac8b8 3aa89a 2a6a5a hair:1a3a3a crown:3aa8a8', 'Goddess of lakes and rivers. Wears a skirt of jade, which means "she of the jade skirt".',
    'Also in the stories: protected babies and travellers on water, and ruled one of the world eras.'),
  r('ahuizotl', 'Ahuizotl', 'creature', 'whirlpool venomSpit', '4a4a52 2a2a32 1a1a22 ears:4a4a52 snout:4a4a52 tail:4a4a52 fin:4a4a52', 'A spooky water-dog with a hand at the end of its tail. Lurks in deep lakes in the stories.'),
  r('cipactli', 'Cipactli', 'creature', 'waterBreath mightyStrength', '5a7a4a 3a5a2a 2a3a1a snout:5a7a4a tail:5a7a4a fin:3a5a2a scale:1.5', 'A primordial crocodile-like monster. The gods made the earth from her body, they say.'),
  r('xolo', 'Xoloitzcuintli', 'creature', 'callPack nightVision', '5a5a62 3a3a42 2a2a32 ears:5a5a62 snout:5a5a62 tail:5a5a62', 'A hairless dog that walks souls to the next world. A very loyal friend.'),
  r('eaglewarrior', 'Eagle Warrior', 'hero', 'dash spearThrow', 'c89a60 c8a030 8a5a2a hair:1a1a10 beak:f5b52a wings:c8a030', 'A brave Mexica warrior in an eagle costume. Quick on his feet and very sharp-eyed.'),
];

const INCA = [
  r('inti', 'Inti', 'god', 'solarBlast healingLight farSight', 'e8b060 f5d060 d8a030 halo:ffd23a crown:c9a040', 'The Sun god, ancestor of the Inca emperors. His golden face lights the Andes.',
    'Also in the stories: ruled from the Temple of the Sun, made the crops ripen, and had a festival, Inti Raymi.'),
  r('viracocha', 'Viracocha', 'god', 'tidalRush wildGrowth hex', 'e8d8b8 3a5aa8 2a3a78 hair:e8e8f0 cape:3a5aa8 crown:ffd23a', 'The Creator. Rose from Lake Titicaca and shaped the world, the sun, the moon and people.',
    'Also in the stories: wandered the earth disguised as a beggar, walked on the sea, and taught people how to live.'),
  r('mamaquilla', 'Mama Quilla', 'god', 'nightVision healingLight lullaby', 'e8e8f0 c8c8e0 8a8ab0 halo:e8e8ff hair:e8e8f0', 'Goddess of the moon and keeper of the calendar. Looks after the night and the tides.',
    'Also in the stories: watched over women, controlled the festivals, and was the wife of Inti.'),
  r('illapa', 'Illapa', 'god', 'lightning thunderstorm hammerThrow', 'c8a070 3a5aa8 f0f0f0 hair:1a1a10 cape:3a5aa8', 'God of thunder and rain. Whirls a sling to throw stones that crash like thunder.',
    'Also in the stories: lived in the Milky Way, poured rain from a jar, and was honoured by the Inca army.'),
  r('mamacocha', 'Mama Cocha', 'god', 'tidalRush waterBreath whirlpool', '5ac8c8 3a98a8 2a6a7a hair:2a6a7a crown:3aa8a8', 'Goddess of the sea and lakes, who keeps fishermen safe and fish plentiful.',
    'Also in the stories: mother of the rains and rivers, and protector of sailors.'),
  r('amaru', 'Amaru', 'creature', 'venomSpit earthquake', '5a9a5a 3a7a3a 2a4a2a snout:5a9a5a tail:5a9a5a wings:3a7a3a scale:1.3', 'A two-headed serpent with a llama\'s head. Slithers between the underworld and our world.'),
  r('condor', 'Apu Kuntur', 'creature', 'glide wingLeap', '3a3a42 f4f4f4 2a2a32 wings:2a2a32 beak:e8c050 scale:1.2', 'The great condor of the Andes. Flies on the winds and watches over the high mountains.'),
  r('ukuku', 'Ukuku', 'creature', 'mightyStrength frostNova', '4a3a32 8a4a2a 3a2a22 ears:4a3a32 snout:4a3a32 tail:4a3a32 scale:1.2', 'A spectacled bear spirit who climbs the glaciers at the Qoyllur Rit\'i festival. Very strong.'),
  r('chullachaqui', 'Chullachaqui', 'creature', 'wildGrowth faeMist', '6a8a4a 3a5a22 2a3a11 hair:2a3a11 scale:0.9', 'A rainforest guardian who copies your friends to tempt you from the path. Protects the trees.'),
  r('mancocapac', 'Manco Capac', 'hero', 'fastMine bridge', 'c8a070 c83a2a 8a2a1a hair:1a1a10 crown:ffd23a cape:c83a2a', 'The legendary first Inca. Found the perfect place for the city of Cusco with a golden staff.'),
];

const AFRICAN = [
  r('anansi', 'Anansi', 'hero', 'trapPit blink', '3a2a1a e8b030 5a3a1a hair:1a0a0a', 'The clever spider of West African stories. Outwits bigger creatures with brains, not muscle.'),
  r('ninkinanka', 'Ninki Nanka', 'creature', 'venomSpit waterBreath', '4a8a4a 2a5a2a 1a3a1a snout:4a8a4a tail:4a8a4a horns:8a6a3a scale:1.5', 'A long swamp dragon of Gambia, so big its footsteps make the river ripple.'),
  r('grootslang', 'Grootslang', 'creature', 'earthquake venomSpit', '6a6a5a 4a4a3a 2a2a1a snout:6a6a5a tail:6a6a5a ears:6a6a5a scale:1.5', 'An enormous snake-elephant said to live in a South African cave of diamonds.'),
  r('mokele', 'Mokele-mbembe', 'creature', 'waterBreath earthquake', '6a7a5a 4a5a3a 2a3a1a snout:6a7a5a tail:6a7a5a scale:1.6', 'A dinosaur-like giant of the Congo rivers. Splashes loudly when you least expect it.'),
  r('impundulu', 'Impundulu', 'creature', 'lightning thunderstorm', 'f4f4f4 3a3a4a 1a1a22 wings:f4f4f4 beak:c83a2a tail:f4f4f4', 'The Lightning Bird of South Africa. Makes thunder by flapping and lightning by blinking.'),
  r('tikoloshe', 'Tikoloshe', 'creature', 'invisibility waterBreath', '6a5a4a 3a3a2a 2a2a1a hair:1a1a1a scale:0.6', 'A small water sprite from Zulu stories who can turn invisible. Lives by rivers.'),
  r('kongamato', 'Kongamato', 'creature', 'glide wingLeap', '8a4a3a 5a2a1a 3a1a11 wings:5a2a1a beak:e8c050 scale:1.1', 'A big leathery-winged flyer from the swamps of Zambia. Quite shy, honest.'),
  r('abada', 'Abada', 'creature', 'dash superJump', '8a6a4a 5a4a2a 3a2a11 ears:8a6a4a snout:8a6a4a horns:e8e0c0 tail:5a4a2a', 'A forest unicorn-antelope of the Congo. Fast, graceful and hard to see.'),
  r('adze', 'Adze', 'creature', 'lifeDrain nightVision', '3a3a3a e8e030 1a1a1a wings:f4f0a0 scale:0.7', 'A firefly spirit of the Ewe people. Shines in the dark and sneaks around like a shadow.'),
  r('sundiata', 'Sundiata Keita', 'hero', 'mightyStrength warCry', 'a07a52 e8c030 8a4a2a hair:1a1a1a cape:c83a2a crown:ffd23a', 'The Lion King of Mali. As a boy, he could not walk, but then stood up and became a great ruler.'),
];

const ARABIAN = [
  r('roc', 'Roc', 'creature', 'glide gust', 'e8e0c8 c8a050 6a4a22 wings:e8e0c8 beak:f5b52a scale:1.6', 'A bird so huge it lifts elephants. Sinbad rode on its leg in the tales.'),
  r('ghoul', 'Ghoul', 'creature', 'lifeDrain nightVision', '8a9a8a 4a4a3a 2a2a1a hair:2a2a2a', 'A desert monster from old stories. Hides in ruins, but is scared of loud laughter.'),
  r('marid', 'Marid', 'creature', 'tidalRush thunderstorm', '3a8aa8 2a5a7a 1a3a5a hair:e8f0f8 scale:1.4', 'A mighty sea spirit of the stories. Makes waves taller than palaces.'),
  r('ifrit', 'Ifrit', 'creature', 'fireBreath blink', 'c83a2a 8a1a1a 4a0a0a horns:3a2a22 scale:1.3', 'A fiery spirit from the tales. Grumpy, powerful and smokey.'),
  r('sandjinn', 'Sand Jinn', 'creature', 'sandstorm blink', 'd8b070 c89a50 8a6a30 hair:c89a50 scale:1.2', 'A storyteller\'s spirit made of swirling desert wind. Disappears in a puff of sand.'),
  r('sinbad', 'Sinbad', 'hero', 'tidalRush luckyFind', 'd9a477 3a8aa8 f4f4f4 hair:1a1a10 cape:3a8aa8 hat:3a8aa8', 'The Sailor. Went on seven voyages, met giant birds and sea monsters, and came home with treasure.'),
  r('aladdin', 'Aladdin', 'hero', 'luckyFind invisibility', 'd9a477 e83a5a 6a3a8a hair:1a1a10 hat:e83a5a', 'A clever street boy who found a magic lamp and learned that kindness is the biggest wish.'),
  r('alibaba', 'Ali Baba', 'hero', 'luckyFind trapPit', 'd9a477 8a5a2a 4a3a22 hair:1a1a10 hat:c8a030', 'A woodcutter who found a cave full of treasure and outsmarted forty thieves. "Open sesame!"'),
  r('scheherazade', 'Scheherazade', 'hero', 'lullaby hex', 'd9a477 6a3a8a 3a1a5a hair:1a1a10 crown:c9a040', 'The storyteller of One Thousand and One Nights. Her clever tales saved the day, night after night.'),
  r('flyingcarpet', 'Flying Carpet', 'creature', 'glide wingLeap', 'a82a3a e8c030 6a1a2a wings:a82a3a tail:e8c030', 'A magic rug that zooms around the skies. Remember to bring a cushion.'),
];

const POLYNESIAN = [
  r('maui', 'Maui', 'hero', 'tidalRush superJump', 'a8784a e8a030 8a5a2a hair:1a1a10 cape:8a5a2a scale:1.2', 'A legendary hero who fished up islands with a magic fishhook and slowed the sun with a rope.'),
  r('rata', 'Rata', 'hero', 'hammerThrow tidalRush', 'a8784a 8a5a2a 4a3a22 hair:1a1a10 cape:5a8a4a', 'A Maori hero who built a canoe from a tree. Forest birds finished it overnight to thank him.'),
  r('kupe', 'Kupe', 'hero', 'waterBreath farSight', 'a8784a 3a6a8a 2a3a5a hair:1a1a10', 'A legendary navigator who followed a giant octopus across the ocean and found Aotearoa.'),
  r('taniwha', 'Taniwha', 'creature', 'waterBreath divineShield', '3a8a6a 2a5a4a 1a3a2a snout:3a8a6a tail:3a8a6a fin:3a8a6a scale:1.5', 'A river and sea guardian of Maori stories. Protects its people and the waters.'),
  r('moo', 'Moo', 'creature', 'venomSpit tidalRush', '5a9a5a 3a6a3a 2a4a2a snout:5a9a5a tail:5a9a5a scale:1.3', 'A giant lizard spirit of Hawaiian stories. Guards springs and pools.'),
  r('menehune', 'Menehune', 'creature', 'hammerThrow fastMine', 'a8784a 5a8a4a 3a5a22 hair:1a1a10 scale:0.6', 'Tiny master builders of Hawaii who build temples and fishponds overnight.'),
  r('patupaiarehe', 'Patupaiarehe', 'creature', 'faeMist invisibility', 'f4ecd8 e8f0f8 c8d8e0 hair:e8d8a0 wings:e8f0f8', 'Pale mist fairies of Maori stories. Appear on misty mountaintops and are hard to find.'),
  r('pouakai', 'Pouakai', 'creature', 'wingLeap glide', '6a4a2a 4a3418 2a1a0a wings:6a4a2a beak:e8c050 scale:1.5', 'A giant bird of Maori stories, based on the huge Haast\'s eagle that once lived there.'),
  r('manaia', 'Manaia', 'creature', 'gust wingLeap', '3a6a5a 2a4a3a 1a2a1a wings:3a6a5a beak:e8c050', 'A guardian bird-man seen in carvings, a spirit messenger between worlds.'),
  r('marakihau', 'Marakihau', 'creature', 'whirlpool waterBreath', '3a7a8a 2a5a6a 1a3a4a snout:3a7a8a tail:3a7a8a fin:3a7a8a', 'A sea creature with a long tongue like a tube. Hoovers up fish and boats in tales.'),
];

const ABORIGINAL = [
  r('bunyip', 'Bunyip', 'creature', 'waterBreath venomSpit', '4a3a2a 3a2a1a 1a1a1a snout:4a3a2a tail:4a3a2a fin:3a2a1a scale:1.3', 'A swamp creature who lives in billabongs. Booms at night, and can be tricky to spot.'),
  r('yowie', 'Yowie', 'creature', 'dash invisibility', '5a3a2a 3a2a1a 2a1a1a hair:3a2a1a scale:1.4', 'The hairy giant of the Australian bush. Shy and friendly, and very good at hiding.'),
  r('tiddalik', 'Tiddalik', 'creature', 'waterBreath superJump', '8aa84a 5a8a3a 3a5a22 snout:8aa84a scale:1.4', 'A giant frog who drank all the water. Made everyone laugh until it flowed back out.'),
  r('muldjewangk', 'Muldjewangk', 'creature', 'tidalRush whirlpool', '4a5a4a 2a3a2a 1a2a1a snout:4a5a4a tail:4a5a4a fin:2a3a2a scale:1.3', 'Water spirits of the Murray River in South Australia. Splashy and secretive.'),
  r('minmin', 'Min Min Light', 'creature', 'nightVision blink', 'f0f0c8 f0f0c8 f0f0c8 halo:fff8c0 scale:0.5', 'A glowing light that drifts over the outback at night. Stays just out of reach.'),
  r('burrunjor', 'Burrunjor', 'creature', 'earthquake fireBreath', '8a5a3a 5a3a22 3a2a11 snout:8a5a3a tail:8a5a3a scale:1.7', 'A big lizard-like beast of the Northern Territory in tall tales. Stomps and snorts.'),
  r('dropbear', 'Drop Bear', 'creature', 'superJump invisibility', '6a6a6a 4a4a4a 2a2a2a ears:6a6a6a snout:2a2a2a tail:4a4a4a', 'A joke monster of Australian folklore. Jumps out of gum trees to surprise tourists. (Not real.)'),
  r('yaramayha', 'Yara-ma-yha-who', 'creature', 'lifeDrain hex', 'c83a2a 8a2a2a 4a1a1a snout:c83a2a scale:0.7', 'A little red tree spirit from the stories, with big mouth and sucker fingers. Only drops on people who nap under fig trees.'),
  r('quinkan', 'Quinkan', 'creature', 'nightVision stoneGaze', 'a8886a 8a5a3a 5a3a22 scale:1.2', 'A rock-art spirit of Queensland: very tall and thin, with a long face. The shy ones hide in caves.'),
];

const NATIVE = [
  r('thunderbird', 'Thunderbird', 'creature', 'lightning wingLeap', '3a4a8a 2a3a6a 1a2a4a wings:3a5aa8 beak:e8c050 tail:3a5aa8 scale:1.4', 'A giant bird of many Native American stories. Flapping its wings makes thunder, blinking makes lightning.'),
  r('mishipeshu', 'Mishipeshu', 'creature', 'waterBreath tidalRush', '6a6a4a 3a3a22 1a1a11 ears:6a6a4a snout:6a6a4a tail:5a8a5a fin:5a8a5a scale:1.3', 'The underwater panther of the Great Lakes. A long-tailed water cat that guards copper.'),
  r('hornedserpent', 'Horned Serpent', 'creature', 'venomSpit earthquake', '4a8a6a 2a5a4a 1a3a22 horns:e8e0c0 snout:4a8a6a tail:4a8a6a scale:1.4', 'A big serpent with horns who lives in rivers and caves in many stories. Brings storms.'),
  r('piasa', 'Piasa Bird', 'creature', 'wingLeap fireBreath', 'a8482a 6a2a1a 3a1a0a wings:a8482a horns:e8d070 tail:a8482a scale:1.3', 'A winged beast painted on a cliff by the Mississippi river. Flies over the great valley.'),
  r('sasquatch', 'Sasquatch', 'creature', 'dash invisibility', '5a3a2a 3a2a1a 2a1a1a hair:3a2a1a scale:1.5', 'A gentle giant of the Pacific Northwest forests. Shy of cameras and very good at hide-and-seek.'),
  r('pukwudgie', 'Pukwudgie', 'creature', 'hex blink', '8a8a9a 5a6a4a 3a4a22 ears:8a8a9a scale:0.7', 'A small, grey-skinned trickster of Wampanoag stories. Plays pranks on travellers.'),
  r('wampuscat', 'Wampus Cat', 'creature', 'nightVision dash', 'a89a6a 6a5a3a 3a2a11 ears:a89a6a snout:a89a6a tail:a89a6a', 'A mountain cat with glowing eyes from Cherokee stories. Stalks quietly in the dark.'),
  r('ogopogo', 'Ogopogo', 'creature', 'waterBreath tidalRush', '4a6a4a 2a4a2a 1a2a11 snout:4a6a4a tail:4a6a4a fin:2a4a2a scale:1.4', 'A friendly lake serpent from Lake Okanagan. Said to wave hello to boats.'),
  r('memegwesi', 'Memegwesi', 'creature', 'luckyFind invisibility', 'a8784a 5a8a4a 3a5a22 hair:1a1a10 scale:0.6', 'Little river spirits of Anishinaabe stories. Shy, helpful, and love to play at the water\'s edge.'),
];

const SLAVIC = [
  r('perun', 'Perun', 'god', 'lightning thunderstorm hammerThrow', 'e8b88a 3a5aa8 2a3a78 hair:c8602a cape:3a5aa8 scale:1.1', 'Slavic god of thunder, who carries a mighty axe. Lives at the top of a great oak.',
    'Also in the stories: rode a chariot across the sky, his sacred bird is the eagle, and he fought Veles.'),
  r('veles', 'Veles', 'god', 'callPack hex nightVision', '8a7a5a 3a4a2a 2a3a1a hair:3a2a14 horns:6a4a2a cape:3a4a2a', 'God of cattle, magic and the underworld. Lives where the roots of the great tree grow.',
    'Also in the stories: guarded herds, poets and travellers, and could turn into a wolf or a bear.'),
  r('svarog', 'Svarog', 'god', 'inferno fastMine solarBlast', 'c8905a c83a2a 8a2a1a hair:c8602a cape:c83a2a', 'Slavic god of fire and the forge. Hammers out the sun from his anvil.',
    'Also in the stories: taught people how to make tools, and father of Dazhbog.'),
  r('dazhbog', 'Dazhbog', 'god', 'solarBlast healingLight luckyFind', 'e8c07a f5d060 d8a030 halo:ffd23a hair:ffd23a', 'God of the sun and giver of wealth. Rides a golden chariot across the sky each day.',
    'Also in the stories: his chariot is pulled by horses with golden manes, and his name means "giving god".'),
  r('morana', 'Morana', 'god', 'frostNova soulHarvest hex', 'e8f0f8 8aa8c8 5a7a98 hair:e8f0f8 crown:c8d8e8', 'Goddess of winter and the turning seasons. Each spring, people sing her out so the flowers return.',
    'Also in the stories: a scarecrow doll of her is burned or drowned at the end of winter to welcome the spring.'),
  r('babayaga', 'Baba Yaga', 'creature', 'hex dash', 'a89a7a 5a4a6a 3a2a3a hair:d8d8d8 hat:5a4a6a', 'A forest witch with a hut on chicken legs. Flies in a mortar. Tough, but fair if you ask politely.'),
  r('koschei', 'Koschei', 'creature', 'lifeDrain raiseDead', 'e8e8d0 4a4a5a 2a2a3a hair:e8e8d0', 'The Deathless. A skeleton-thin wizard whose life is hidden in a needle in an egg in a duck in a hare in a chest.'),
  r('firebird', 'Firebird', 'creature', 'healingLight glide', 'e83a1a e87030 c83a1a wings:e8a030 beak:f5b52a tail:e83a5a', 'A glowing bird whose feathers give light. Heroes search for a single golden feather.'),
  r('leshy', 'Leshy', 'creature', 'wildGrowth faeMist', '6a8a4a 3a5a22 2a3a11 hair:3a5a22 antlers:6a4a2a scale:1.2', 'A forest guardian who can grow tall as a tree or small as grass. Leads walkers away from harm... or in circles.'),
  r('ilya', 'Ilya Muromets', 'hero', 'mightyStrength earthquake', 'd9a477 8a2a2a 4a2a1a hair:c8c8c8 helmet:8a8a98 scale:1.2', 'The great warrior-hero of Russian tales. He sat for 33 years, then stood up and became the strongest of all.'),
];

// Hunter characters: only for the Hunter role in manhunt games. Real animals and machines.
const HUNTERS = [
  r('wolf', 'Wolf', 'creature', 'scent pounce', '8a8a92 6b6b73 55555c ears:8a8a92 snout:3a3a3f tail:8a8a92', 'A tireless tracker. Follows any scent and never gets lost. Hunts with a pounce.'),
  r('eagle', 'Eagle', 'creature', 'eagleEye dive', 'f2e2c0 5a3a1e 3a2a14 wings:4a2f1d beak:f5b52a', 'Spots anything from a mile up. Folds its wings and dives like an arrow.'),
  r('shark', 'Shark', 'creature', 'bloodScent frenzy', '6c8fa6 5a7a90 3d5668 fin:6c8fa6 snout:6c8fa6 tail:5a7a90', 'Can smell a single drop of blood from far away. Gets very excited in a feeding frenzy.'),
  r('cheetah', 'Cheetah', 'creature', 'sprintBurst pounce', 'e3b23c d89c2a b07a20 ears:e3b23c snout:e3b23c tail:e3b23c', 'The fastest runner on land. Goes from zero to super-speed in a few steps.'),
  r('owl', 'Owl', 'creature', 'nightSight dive', 'b59a74 8a6e4a 5a4630 wings:6b5436 beak:f5b52a horns:6b5436', 'Sees in the dark and flies without a sound. Hunts at night while the world sleeps.'),
  r('robot', 'Robot', 'creature', 'laser emp', 'b0b8c0 7a8590 4b545c antenna:ff4040', 'Beep boop. Fires a laser beam and can short-circuit any power with an EMP pulse.'),
  r('drone', 'Drone', 'creature', 'rocketBoost eagleEye', '3a3a44 2a2a33 1a1a22 wings:9aa0a8 antenna:33ccff', 'A flying camera on four rotors. Zooms into the sky and spots every player below.'),
  r('mech', 'Mech Suit', 'creature', 'stomp rocketBoost', '7a8a9a 4b6a8a 34495e scale:1.35 antenna:ffcc33', 'A giant walking robot suit. Stomps the ground flat and has rocket boots.'),
  r('cyborg', 'Cyborg', 'creature', 'nightSight overclock', 'd9a477 3a3a4a 2b2b36 antenna:33ff99', 'Half human, half machine. Sees in the dark and can run its engine hot for a speed boost.'),
];

const BY_CIV = { greek: GREEK, roman: ROMAN, egyptian: EGYPTIAN, norse: NORSE, celtic: CELTIC, mesopotamian: MESOPOTAMIAN,
  persian: PERSIAN, hindu: HINDU, chinese: CHINESE, japanese: JAPANESE, korean: KOREAN, maya: MAYA, aztec: AZTEC, inca: INCA,
  african: AFRICAN, polynesian: POLYNESIAN, aboriginal: ABORIGINAL, native: NATIVE, slavic: SLAVIC, arabian: ARABIAN,
  legend: LEGEND, mythcraft: MYTHCRAFT };

const make = civ => c => ({ ...c, civ, hunter: civ === 'hunter', parsedLook: parseLook(c.look) });
export const MYTHS = Object.entries(BY_CIV).flatMap(([civ, list]) => list.map(make(civ)));
export const HUNTER_CHARACTERS = [...HUNTERS, ...HUNTERS2].map(make('hunter'));

// The look for any character id, or a plain player look if it is unknown (another player may send anything).
const CLASSIC_LOOKS = {
  dragon: '4a8a4a 3a6a3a 2a4a2a wings:3a6a3a horns:e8e0c0 tail:4a8a4a snout:4a8a4a scale:1.2',
  phoenix: 'e87030 e83a1a c83a1a wings:e8a030 beak:f5b52a tail:e8a030',
  hydra: '4a8a6a 2a6a4a 1a4a2a snout:4a8a6a tail:4a8a6a horns:e8e0c0 scale:1.4',
  vampire: 'e8e0e8 2a1a2a 1a0a1a cape:8a1a2a hair:1a0a0a',
  werewolf: '6a5a4a 4a3a2a 3a2a1a ears:6a5a4a snout:4a3a2a tail:6a5a4a',
  yeti: 'f0f4f8 d8e8f4 a8c0d8 hair:f0f4f8 scale:1.4',
  griffin: 'd8a050 c89a40 8a6a2a wings:d8a050 beak:f5b52a tail:c89a40',
  valkyrie: 'e8c49a c8c8d8 8a8a9a wings:f0f0f0 helmet:c9b27a hair:e0b040',
  djinn: '5a8ac8 3a5aa8 2a3a78 hair:3a5aa8 scale:1.2',
  pixie: 'e8c8d8 c8e8a0 8ac85a wings:e8f0ff scale:0.6',
  centaur: 'd9a477 8a5a2a 6a3a1a tail:6a3a1a hair:4a2f1d',
  unicorn: 'f4f4f4 e8e0f0 d0c8e0 horns:ffe08a tail:f0c8e8 ears:f4f4f4 snout:f4f4f4',
  mermaid: 'e8c49a 3aa8a8 2a8a98 fin:2a8a98 hair:c8503a',
  kraken: '6a3a6a 4a2a4a 3a1a3a scale:1.5',
  troll: '6a8a5a 4a5a3a 3a3a22 snout:6a8a5a scale:1.5',
  minotaur: '8a5a3a 6a3a22 4a2a11 horns:e8e0c0 ears:8a5a3a snout:6a4a2a tail:8a5a3a scale:1.3',
  golem: '9a9aa2 7a7a82 5a5a62 scale:1.5',
  sphinx: 'd8b070 c89a50 8a6a30 wings:d8b070 tail:c89a50 crown:3a5aa8',
  kitsune: 'e8a050 e8e0c8 c88830 ears:e8a050 snout:e8a050 tail:f4f0e0',
  wendigo: 'a8a090 4a3a2a 2a1a11 antlers:6a4a2a scale:1.3',
  necromancer: 'b8c0b8 3a2a4a 1a1a2a cape:3a2a4a hair:1a1a1a',
  manipulator: 'c8b0d8 6a2a8a 2a1a3a cape:4a1a6a hair:2a1a3a halo:c070ff',
  lich: 'd8e0d8 2a4a6a 1a2a4a crown:3a8aa8 cape:2a4a6a',
};
const LOOKS = new Map([...MYTHS, ...HUNTER_CHARACTERS].map(c => [c.id, c.parsedLook]));
for (const [id, text] of Object.entries(CLASSIC_LOOKS)) LOOKS.set(id, parseLook(text));
export const lookFor = id => LOOKS.get(id) || null;
// Custom characters (customchars.js) add their looks here, so lookFor works for them too.
export const registerLook = (id, look) => { LOOKS.set(id, look); };
