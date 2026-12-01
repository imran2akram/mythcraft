// Section K: 50 more characters (heroes from public-domain legends and folk tales, Mythcraft originals and more hunters)
// and the 10 powers they add. Pure data, no imports of characters.js (characters.js merges this in).
//   rows are r(id, name, kind, powers, look, blurb) like in characters.js. No gods here.
import { B } from './blocks.js';
import { I } from './items.js';

const P = (name, desc, cd, fx, challenge, hunter = false) => ({ name, desc, type: 'active', cd, fx, hunter, challenge });
const ch = (type, stat, goal, title, text, joke, extra = {}) => ({ type, stat, goal, title, text, joke, ...extra });

// Ten new powers, each with exactly one challenge, all run by powerfx.js.
export const NEW_POWERS2 = {
  frostBolt: P('Frost Bolt', 'Throw an icy bolt that slows what it hits.', 3, [{ kind: 'proj', color: 0x9ad8ff, size: 0.3, speed: 30, dmg: 6, slow: [4, 0.3], life: 1.4 }],
    ch('count', `mine:${B.SNOW}`, 150, 'Snow Day', 'Mine 150 snow', 'School is cancelled. Snowballs are not. ❄️')),
  vineWhip: P('Vine Whip', 'Lash out with vines and pull nearby monsters in.', 6, [{ kind: 'area', r: 6, pull: 7, dmg: 4 }],
    ch('count', `mine:${B.DIRT}`, 500, 'Digging Deep', 'Mine 500 dirt', 'The worms say hello. 🪱')),
  boomerang: P('Boomerang', 'Throw a boomerang that flies through every monster in its way.', 3, [{ kind: 'proj', color: 0xd8a85a, size: 0.35, speed: 22, dmg: 8, pierce: true, life: 1.8 }],
    ch('count', `item:${I.FEATHER}`, 40, 'Feather Collector', 'Collect 40 feathers', 'It always comes back. Usually. 🪃')),
  starShower: P('Star Shower', 'Stars fall on up to six monsters nearby.', 12, [{ kind: 'area', r: 10, max: 6, dmg: 8 }],
    ch('count', 'kill:creeper', 40, 'Creeper Sweeper', 'Defeat 40 creepers', 'Make a wish. Then run. 🌠')),
  bubbleShield: P('Bubble Shield', 'A bubble protects you for 6 seconds and lets you breathe underwater.', 22, [{ kind: 'buff', shield: 0.4, secs: 6 }, { kind: 'status', what: 'water', secs: 20 }],
    ch('count', `item:${I.GOLD_INGOT}`, 40, 'Gold Rush', 'Collect 40 gold ingots', 'Shiny and splashy. 🫧')),
  springBoots: P('Spring Boots', 'Boing! Bounce very high and land softly.', 6, [{ kind: 'lunge', speed: 3, up: 16, secs: 0.3, float: 6 }],
    ch('count', `mine:${B.GRAVEL}`, 200, 'Gravel Grinder', 'Mine 200 gravel', 'Boing boing boing! 🦘')),
  // hunter powers: only for hunter characters, only in manhunt games
  ambush: P('Ambush', 'Hide for 6 seconds and sneak up faster.', 20, [{ kind: 'status', what: 'invis', secs: 6 }, { kind: 'buff', speed: 1.25, secs: 6 }],
    ch('count', 'hunt:catch', 8, 'Eight Catches', 'Catch 8 players as a hunter', 'Surprise! Nobody saw that coming. 🐅'), true),
  ram: P('Battering Ram', 'Charge forward and smash into a player.', 7, [{ kind: 'lunge', speed: 18, up: 2, secs: 0.5, dmg: 8, pdmg: 6 }],
    ch('count', 'hunt:hit', 100, 'Hard Head', 'Hit players 100 times as a hunter', 'Knock knock. Who is there? Me, the door is gone. 🐗'), true),
  sonar: P('Sonar Ping', 'A ping shows the three nearest players for 25 seconds.', 30, [{ kind: 'radar', range: 80, max: 3, secs: 25, label: 'Sonar' }],
    ch('count', 'hunt:catch', 12, 'Ping Pong', 'Catch 12 players as a hunter', 'Ping! Found you. 🔊'), true),
  shockwave: P('Shockwave', 'Push everything near you away with a booming wave.', 9, [{ kind: 'area', r: 8, push: 10, dmg: 3, pdmg: 3, always: true }],
    ch('count', 'hunt:catch', 18, 'Big Boom', 'Catch 18 players as a hunter', 'Boom! Sorry about your hat. 💥'), true),
};

const r = (id, name, kind, powers, look, blurb) => ({ id, name, kind, powers: powers.split(' '), look, blurb, lore: '' });

// Heroes from legends and folk tales that are in the public domain. No gods.
export const LEGEND = [
  r('robinhood', 'Robin Hood', 'hero', 'arrowShot swiftSandals', 'd9a477 3a8a3a 5a4a2a hair:6a4a2a hat:2a6a2a', 'The outlaw of Sherwood Forest. Shoots amazing arrows and shares his treasure.'),
  r('lancelot', 'Sir Lancelot', 'hero', 'spearThrow dash', 'd9a477 c0c0d0 8a8a98 helmet:a8a8b8 cape:3a5aa8', 'The bravest knight of the Round Table. Fast, polite and very shiny.'),
  r('piedpiper', 'Pied Piper', 'hero', 'lullaby rallySong', 'd9a477 e8c83a c83a3a hair:8a5a2a hat:c83a3a cape:e8c83a', 'A musician in colourful clothes whose pipe makes everyone follow along.'),
  r('jack', 'Jack', 'hero', 'springBoots boomerang', 'd9a477 c8503a 5a6a3a hair:c89a50', 'The boy who traded a cow for magic beans and climbed a beanstalk to a giant\'s castle.'),
  r('pussinboots', 'Puss in Boots', 'hero', 'dash invisibility', 'd89a50 a8783a 4a3a2a ears:d89a50 snout:d89a50 tail:d89a50 hat:3a2a1a cape:c83a3a', 'A very clever cat in big boots who tricks an ogre and makes his owner a lord.'),
  r('tomthumb', 'Tom Thumb', 'hero', 'invisibility springBoots', 'e8c49a 8a5a3a 4a3a2a hair:7a4a20 scale:0.5', 'A boy as small as a thumb. Rides in a horse\'s ear and outwits giants.'),
  r('appleseed', 'Johnny Appleseed', 'hero', 'wildGrowth healingLight', 'd9a477 a89a6a 5a4a3a hair:6a4a2a hat:8a8a8a', 'A wanderer who planted apple trees across the land. Wore a cooking pot as a hat.'),
  r('bunyan', 'Paul Bunyan', 'hero', 'mightyStrength hammerThrow', 'd9a477 c83a3a 3a3a8a hair:6a3a1a scale:1.7', 'A giant lumberjack from tall tales who carved lakes and logged whole forests.'),
  r('henry', 'John Henry', 'hero', 'fastMine earthquake', '7a5a3a 6a7a98 3a3a4a hair:1a1a1a scale:1.2', 'A railroad worker who raced a steam drill with a hammer in each hand. And won.'),
  r('pecos', 'Pecos Bill', 'hero', 'dash trapPit', 'd9a477 c8a85a 3a4a8a hair:5a3a20 hat:8a5a2a', 'A cowboy of tall tales who rode a mountain lion and used a rattlesnake as a lasso.'),
  r('tell', 'William Tell', 'hero', 'arrowShot farSight', 'd9a477 3a6a4a 5a3a2a hair:4a2f1d hat:3a6a4a', 'A Swiss archer famous for an amazing shot. Mind the apple.'),
  r('quixote', 'Don Quixote', 'hero', 'spearThrow mightyStrength', 'd9b48a 8a8a98 5a3a2a hair:c8c8c8 helmet:a8a8b8', 'A dreamer who read too many knight stories and set off to be one. Fights windmills.'),
  r('munchausen', 'Baron Munchausen', 'hero', 'springBoots luckyFind', 'd9a477 3a5a8a 8a2a2a hair:d8d8d8 hat:2a2a3a cape:3a5a8a', 'Tells the tallest tales ever: flew on a cannonball and pulled himself out of a swamp by his hair.'),
  r('redhood', 'Little Red Riding Hood', 'hero', 'swiftSandals callPack', 'e8c49a c83a3a 5a3a2a hair:5a3a20 cape:c83a3a hat:c83a3a', 'Walks through the forest to see Grandma. Much cleverer than any wolf expects.'),
  r('hansel', 'Hansel and Gretel', 'hero', 'boomerang trapPit', 'e8c49a 8a6a3a 4a3a2a hair:c89a50 scale:0.8', 'Two siblings who leave a trail of pebbles and outsmart the witch in the gingerbread house.'),
  r('joan', 'Joan of Arc', 'hero', 'divineShield warCry', 'e8c49a a8a8b8 4a4a58 hair:5a3a20 helmet:a8a8b8 cape:3a5aa8', 'A farm girl who led the French army with a banner and a lot of courage.'),
  r('crockett', 'Davy Crockett', 'hero', 'arrowShot vineWhip', 'd9a477 8a5a2a 4a3a22 hair:4a2f1d hat:8a6a3a', 'A frontier hero in a coonskin cap, famous for tall tales about wrestling bears.'),
  r('cinderella', 'Cinderella', 'hero', 'faeMist rallySong', 'e8c49a 8ac8e8 d8e8f8 hair:e0b040 crown:c8e0f0', 'Left the ball in a rush and lost a glass slipper. Kind to everyone, including mice.'),
  r('rip', 'Rip Van Winkle', 'hero', 'lullaby nightVision', 'd9a477 8a7a5a 4a3a2a hair:d8d8d8', 'Took a nap in the mountains. Woke up twenty years later with a very long beard.'),
  r('gulliver', 'Gulliver', 'hero', 'waterBreath mightyStrength', 'd9a477 3a5a8a 5a3a2a hair:5a3a20 scale:1.6', 'A sailor who landed on an island of tiny people. They tied him down with thread.'),
];

// Original Mythcraft characters.
export const MYTHCRAFT = [
  r('cloudwhale', 'Cloud Whale', 'creature', 'glide gust', 'e8f0f8 c8d8e8 a8c0d8 fin:c8d8e8 tail:e8f0f8 scale:1.5', 'A whale that swims through the sky. Sings slow songs to the sleepy clouds.'),
  r('crystalfox', 'Crystal Fox', 'creature', 'frostBolt blink', 'a8e8f0 78c8e0 4a98c0 ears:a8e8f0 snout:a8e8f0 tail:78c8e0', 'A fox made of glass-like crystal. Chimes when it runs.'),
  r('lavaslime', 'Lava Slime', 'creature', 'inferno springBoots', 'e8601a c8401a 8a2a0a scale:1.2', 'A bouncy blob of warm lava. Please do not hug.'),
  r('starweaver', 'Star Weaver', 'creature', 'starShower faeMist', '3a2a6a 5a3a9a 2a1a4a hair:f0e060 halo:f0e060 cape:5a3a9a', 'Spins the night sky from silver thread. Sometimes drops a star.'),
  r('mushroomsage', 'Mushroom Sage', 'creature', 'wildGrowth bubbleShield', 'e8d8b8 c83a3a e8e0c8 hat:c83a3a scale:0.9', 'A wise old mushroom with a spotty hat. Knows every cave.'),
  r('gearsprite', 'Gear Sprite', 'creature', 'bridge swiftSandals', 'c8a050 7a6a4a 4a3a2a wings:e8d8a0 antenna:ffcc33 scale:0.7', 'A tiny clockwork fairy. Builds bridges out of nothing and ticks happily.'),
  r('frostowl', 'Frost Owl', 'creature', 'nightVision vineWhip', 'e8f0f8 a8c0d8 7a98b8 wings:e8f0f8 beak:f5b52a horns:c8d8e8', 'A snowy owl with ice on its wings. Hoots in tiny snowflakes.'),
  r('emberpup', 'Ember Pup', 'creature', 'boomerang solarBlast', 'e8a050 d86a2a a83a1a ears:e8a050 snout:e8a050 tail:e87030 scale:0.8', 'A puppy with a warm glow. Fetches anything, even sunbeams.'),
];

// More hunter characters: animals and machines. Two hunter powers each.
export const HUNTERS2 = [
  r('bear', 'Bear', 'creature', 'ram shockwave', '6a4a32 4a3222 3a2616 ears:6a4a32 snout:4a3222 scale:1.3', 'Big, strong and quicker than it looks. Charges through anything in its way.'),
  r('tiger', 'Tiger', 'creature', 'ambush pounce', 'e8903a c8601a 3a2a1a ears:e8903a snout:e8903a tail:e8903a', 'Stripes hide it in the tall grass. Waits, then pounces.'),
  r('crocodile', 'Crocodile', 'creature', 'ambush frenzy', '5a7a3a 3a5a22 2a3a11 snout:5a7a3a tail:5a7a3a scale:1.2', 'Floats like a log. Snaps like a trap.'),
  r('hawk', 'Hawk', 'creature', 'eagleEye dive', 'a8784a 6a4a2a 4a3a22 wings:8a5a30 beak:f5b52a', 'Rides the wind and sees a mouse from far away. Or a player.'),
  r('lion', 'Lion', 'creature', 'sprintBurst ram', 'd8a050 c89038 8a6a22 ears:d8a050 snout:d8a050 tail:d8a050 hair:8a5a22', 'The king of the grassland. Sprints, then roars.'),
  r('fox', 'Fox', 'creature', 'scent ambush', 'e87a30 e8e0c8 6a3a1a ears:e87a30 snout:e87a30 tail:e87a30', 'Sneaky and clever. Follows your scent and appears from nowhere.'),
  r('orca', 'Orca', 'creature', 'sonar bloodScent', '2a2a32 e8e8f0 1a1a22 fin:2a2a32 snout:2a2a32 scale:1.3', 'A clever whale that hunts in packs and uses sound to find its way.'),
  r('viper', 'Viper', 'creature', 'ambush pounce', '5a8a4a 3a6a2a 2a4a1a snout:5a8a4a tail:5a8a4a', 'Quiet, quick and well hidden. Strikes in a flash.'),
  r('bat', 'Bat', 'creature', 'sonar nightSight', '4a3a4a 2a1a2a 1a0a1a wings:3a2a3a ears:4a3a4a scale:0.8', 'Squeaks to hear the world. Loves the dark.'),
  r('gorilla', 'Gorilla', 'creature', 'shockwave ram', '3a3a42 2a2a32 1a1a22 snout:5a5a62 scale:1.4', 'Thumps its chest and shakes the ground. Gentle until you are the target.'),
  r('panther', 'Panther', 'creature', 'ambush nightSight', '2a2a32 1a1a22 0a0a12 ears:2a2a32 snout:2a2a32 tail:2a2a32', 'Black as the night, silent as a shadow.'),
  r('falcon', 'Falcon', 'creature', 'dive sprintBurst', 'b89a74 f0e8d0 6a5a3a wings:6a5a3a beak:f5b52a', 'The fastest bird in the sky. Dives faster than a racing car.'),
  r('tank', 'Tank', 'creature', 'ram stomp', '6a7a4a 4a5a3a 2a3a1a scale:1.5 antenna:ffcc33', 'Armoured, heavy and unstoppable. Rolls over bushes, fences and friends.'),
  r('helicopter', 'Helicopter', 'creature', 'rocketBoost sonar', 'c83a3a 4a4a54 2a2a33 wings:9aa0a8 antenna:33ccff', 'Spins its rotors and rises straight up. Shines a searchlight below.'),
  r('submarine', 'Submarine', 'creature', 'sonar bloodScent', 'e8c83a 6a6a7a 3a3a44 fin:e8c83a antenna:33ccff scale:1.2', 'Dives deep and listens carefully. Ping.'),
  r('digger', 'Digger', 'creature', 'ram stomp', 'e8b83a 4a4a54 2a2a33 antenna:ff9a1a scale:1.4', 'A big yellow digging machine. Digs, scoops and bumps.'),
  r('rover', 'Rover', 'creature', 'eagleEye sprintBurst', 'd8d8e0 8a8a98 4a4a54 antenna:33ff99 scale:0.9', 'A little explorer that rolls over rocks and looks very far away.'),
  r('turret', 'Turret', 'creature', 'laser sonar', '5a5a64 3a3a44 2a2a33 antenna:ff4040', 'Rotates slowly and never blinks. Pew.'),
  r('hoverbike', 'Hoverbike', 'creature', 'sprintBurst rocketBoost', '3ac8e8 3a3a44 2a2a33 fin:3ac8e8 antenna:ffcc33', 'Floats just above the ground and goes very fast.'),
  r('rocket', 'Rocket', 'creature', 'rocketBoost dive', 'f0f0f0 c83a3a 4a4a54 fin:c83a3a antenna:ff9a1a', 'Three, two, one, up! Comes back down very fast.'),
  r('android', 'Android', 'creature', 'laser overclock', 'c8d0d8 3a5a8a 2a3a5a antenna:33ccff', 'A clever robot who looks nearly human and thinks very quickly.'),
  r('satellite', 'Satellite', 'creature', 'eagleEye sonar', 'c8c8d0 3a5aa8 2a3a78 wings:3a5aa8 antenna:ffffff', 'Spins high above the world and sees everyone from space.'),
];
