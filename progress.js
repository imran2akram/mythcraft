// Power challenges. Every power has 5 levels, so 20 powers x 5 levels = 100 powers to unlock.
// Levels 1-4 are challenges that get harder. Level 5 is a timed Trial.
// Progress is saved in this browser only (localStorage).
import { B } from './blocks.js';
import { I } from './items.js';

export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

// stat: what is counted. 'item:<id>', 'craft:<id>', 'mine:<id>', 'kill:<monster>' or 'kill:*' (any),
//       'walk' (blocks walked), 'height' (highest point), 'depth' (lowest point, lower is better).
// goals: the targets for levels 1-4.
// trial: level 5. 'window' = do `count` within `secs` seconds; 'race' = reach `count` within `secs` of pressing Play.
export const TRACKS = [
  { power: 'dash',         stat: `item:${B.WOOD}`,      verb: 'Collect',   noun: ['wood', 'wood'],                goals: [1, 16, 64, 256],    trial: { type: 'window', count: 20, secs: 60 },  joke: 'Trees have been waiting for you to ask. 🌳' },
  { power: 'glide',        stat: `craft:${B.CRAFTING}`, verb: 'Craft',     noun: ['Crafting Table', 'Crafting Tables'], goals: [1, 3, 6, 10],  trial: { type: 'window', count: 3, secs: 90 },   joke: 'Now you can make things. Bring snacks. 🍪' },
  { power: 'superJump',    stat: `mine:${B.STONE}`,     verb: 'Mine',      noun: ['stone', 'stone'],              goals: [1, 32, 128, 512],   trial: { type: 'window', count: 40, secs: 60 },  joke: 'Ug. Rock. Good. 🪨' },
  { power: 'fastMine',     stat: `item:${I.DIAMOND}`,   verb: 'Find',      noun: ['diamond', 'diamonds'],         goals: [1, 5, 15, 40],      trial: { type: 'window', count: 3, secs: 180 },  joke: 'Shiny! Do not lick it. 💎' },
  { power: 'blink',        stat: 'kill:*',              verb: 'Defeat',    noun: ['monster', 'monsters'],         goals: [1, 10, 40, 100],    trial: { type: 'window', count: 5, secs: 60 },   joke: 'It was a creeper, wasn\'t it? 💥' },
  { power: 'tunnel',       stat: 'depth', lower: true,  verb: 'Go down to height', noun: ['', ''],                goals: [14, 10, 6, 3],      trial: { type: 'race', count: 6, secs: 120 },    joke: 'It is dark down here. Bring a torch. 🕯️' },
  { power: 'flight',       stat: 'height',              verb: 'Climb to height', noun: ['', ''],                  goals: [36, 39, 42, 45],    trial: { type: 'race', count: 40, secs: 120 },   joke: 'Do not look down. Seriously. 🐦' },
  { power: 'blast',        stat: 'craft:furniture',     verb: 'Craft',     noun: ['piece of furniture', 'pieces of furniture'], goals: [1, 5, 15, 30], trial: { type: 'window', count: 4, secs: 120 }, joke: 'Now the monsters have something to knock over. 🛏️' },
  { power: 'speed',        stat: 'walk',                verb: 'Walk',      noun: ['block', 'blocks'],             goals: [300, 1000, 3000, 8000], trial: { type: 'window', count: 120, secs: 30 }, joke: 'Your legs are doing great. 🦵' },
  { power: 'frostNova',    stat: `mine:${B.SNOW}`,      verb: 'Mine',      noun: ['snow', 'snow'],                goals: [1, 16, 64, 128],    trial: { type: 'window', count: 20, secs: 60 },  joke: 'Cold! Like a Yeti\'s bath. ❄️' },
  { power: 'lifeDrain',    stat: 'kill:zombie',         verb: 'Defeat',    noun: ['zombie', 'zombies'],           goals: [1, 5, 15, 40],      trial: { type: 'window', count: 3, secs: 60 },   joke: 'Its brains were not very good anyway. 🧟' },
  { power: 'raiseDead',    stat: 'kill:skeleton',       verb: 'Defeat',    noun: ['skeleton', 'skeletons'],       goals: [1, 5, 15, 40],      trial: { type: 'window', count: 3, secs: 60 },   joke: 'Rattle, rattle. Nice work. 💀' },
  { power: 'fireBreath',   stat: 'kill:dragon',         verb: 'Defeat',    noun: ['dragon', 'dragons'],           goals: [1, 2, 5, 10],       trial: { type: 'window', count: 2, secs: 300 },  joke: 'Now the dragon is a rug. Sorry, dragon. 🐉' },
  { power: 'earthquake',   stat: 'kill:hydra',          verb: 'Defeat',    noun: ['hydra', 'hydras'],             goals: [1, 2, 5, 10],       trial: { type: 'window', count: 2, secs: 300 },  joke: 'Cut one head off, two grow back. Keep stomping. 🐍' },
  { power: 'lightning',    stat: 'kill:enderman',       verb: 'Defeat',    noun: ['enderman', 'endermen'],        goals: [1, 3, 8, 15],       trial: { type: 'window', count: 2, secs: 180 },  joke: 'Stop looking at it! It gets angry. ⚡' },
  { power: 'healingLight', stat: 'kill:slime',          verb: 'Defeat',    noun: ['slime', 'slimes'],             goals: [1, 5, 15, 40],      trial: { type: 'window', count: 3, secs: 60 },   joke: 'Gross, but you feel better already. 🟢' },
  { power: 'gust',         stat: 'kill:griffin',        verb: 'Defeat',    noun: ['griffin', 'griffins'],         goals: [1, 2, 5, 10],       trial: { type: 'window', count: 2, secs: 300 },  joke: 'It was a good fight. Puff, puff. 🪶' },
  { power: 'invisibility', stat: 'kill:basilisk',       verb: 'Defeat',    noun: ['basilisk', 'basilisks'],       goals: [1, 2, 5, 10],       trial: { type: 'window', count: 2, secs: 300 },  joke: 'You looked away. Clever. 👁️' },
  { power: 'tidalRush',    stat: 'kill:kraken',         verb: 'Defeat',    noun: ['kraken', 'krakens'],           goals: [1, 2, 5, 10],       trial: { type: 'window', count: 2, secs: 300 },  joke: 'Eight arms, zero hugs. 🐙' },
  { power: 'howl',         stat: 'kill:spider',         verb: 'Defeat',    noun: ['spider', 'spiders'],           goals: [1, 5, 15, 40],      trial: { type: 'window', count: 3, secs: 60 },   joke: 'Eight legs and still they ran away. 🕷️' },
];

// Jokes for levels 2-5.
export const JOKES = [
  'Level up! Your mum would be proud. 🎉',
  'Stronger, faster, slightly smellier. 💪',
  'The monsters have held an emergency meeting about you. 📋',
  'That was so good the trees clapped. 👏',
  'Achievement unlocked: being awesome. 🏅',
  'Somewhere, a creeper is crying. 😢',
  'Power level: way too high. 📈',
];

const plural = (n, noun) => (n === 1 ? noun[0] : noun[1]);

// The challenge for reaching `level` (1-5) of a track, as a sentence.
export function challengeText(track, level) {
  if (level <= 4) {
    const g = track.goals[level - 1];
    return `${track.verb} ${g}${track.noun[0] ? ' ' + plural(g, track.noun) : ''}`;
  }
  const t = track.trial;
  if (t.type === 'race') return `Trial: ${track.verb.toLowerCase()} ${t.count} within ${t.secs} seconds of pressing Play`;
  return `Trial: ${track.verb.toLowerCase()} ${t.count}${track.noun[0] ? ' ' + plural(t.count, track.noun) : ''} within ${t.secs} seconds`;
}

// How far along the next challenge is, e.g. "(12/64)". Trials show nothing.
export function progressText(track, level, stats) {
  if (level > 4) return '';
  const v = stats[track.stat];
  if (track.lower) return v === undefined ? '' : `(lowest so far: ${v})`;
  if (track.stat === 'height') return v === undefined ? '' : `(highest so far: ${v})`;
  return `(${Math.min(Math.floor(v || 0), track.goals[level - 1])}/${track.goals[level - 1]})`;
}

// Creatures. Each has two powers that suit it. E uses the first, Q uses the second.
export const CHARACTERS = [
  { id: 'player',      name: 'Minecraft Player', powers: [],                              blurb: 'A normal player. Hits things with a pickaxe. No powers, just effort.' },
  { id: 'dragon',      name: 'Dragon',           powers: ['fireBreath', 'flight'],        blurb: 'Breathes fire and sits on gold. Very bad for your wallpaper. 🐉' },
  { id: 'phoenix',     name: 'Phoenix',          powers: ['fireBreath', 'healingLight'],  blurb: 'Burns, then comes back for more. 🔥' },
  { id: 'hydra',       name: 'Hydra',            powers: ['fireBreath', 'earthquake'],    blurb: 'Many heads, many opinions, all of them about you. 🐍' },
  { id: 'necromancer', name: 'Necromancer',      powers: ['raiseDead', 'lifeDrain'],      blurb: 'Raises the dead for help with chores. 💀' },
  { id: 'lich',        name: 'Lich',             powers: ['frostNova', 'raiseDead'],      blurb: 'A wizard who refused to stay dead. Very committed. 🧙' },
  { id: 'vampire',     name: 'Vampire',          powers: ['lifeDrain', 'invisibility'],   blurb: 'Hates sunshine. Loves the night shift. 🧛' },
  { id: 'werewolf',    name: 'Werewolf',         powers: ['howl', 'dash'],                blurb: 'Only a problem on full moons. Or every day. 🐺' },
  { id: 'wendigo',     name: 'Wendigo',          powers: ['frostNova', 'howl'],           blurb: 'Hungry, cold, and very fast. Do not whistle. 🥶' },
  { id: 'yeti',        name: 'Yeti',             powers: ['frostNova', 'superJump'],      blurb: 'Big, fluffy, and hard to photograph. ❄️' },
  { id: 'griffin',     name: 'Griffin',          powers: ['gust', 'glide'],               blurb: 'Half eagle, half lion. Unsure which half is in charge. 🦅' },
  { id: 'valkyrie',    name: 'Valkyrie',         powers: ['lightning', 'gust'],           blurb: 'Chooses who gets to the feast. ⚔️' },
  { id: 'djinn',       name: 'Djinn',            powers: ['lightning', 'blink'],          blurb: 'Grants wishes. Read the small print. 🧞' },
  { id: 'pixie',       name: 'Pixie',            powers: ['glide', 'healingLight'],       blurb: 'Tiny, sparkly, and only mostly mischievous. ✨' },
  { id: 'centaur',     name: 'Centaur',          powers: ['dash', 'superJump'],           blurb: 'Horse from the belt down. Always late, always running. 🐎' },
  { id: 'unicorn',     name: 'Unicorn',          powers: ['healingLight', 'dash'],        blurb: 'Magical horn, magical hooves, magical attitude. 🦄' },
  { id: 'mermaid',     name: 'Mermaid',          powers: ['tidalRush', 'speed'],          blurb: 'Fast in the water. Will not wear shoes. 🧜' },
  { id: 'kraken',      name: 'Kraken',           powers: ['tidalRush', 'earthquake'],     blurb: 'Eight arms. Lives under the boats. 🐙' },
  { id: 'troll',       name: 'Troll',            powers: ['earthquake', 'tunnel'],        blurb: 'Lives under the bridge. Please pay the toll. 🌉' },
  { id: 'minotaur',    name: 'Minotaur',         powers: ['earthquake', 'blast'],         blurb: 'Lives in a maze. Knows every wall. 🐂' },
  { id: 'golem',       name: 'Golem',            powers: ['earthquake', 'fastMine'],      blurb: 'Made of stone. Not a fan of cardio. 🗿' },
  { id: 'sphinx',      name: 'Sphinx',           powers: ['blast', 'invisibility'],       blurb: 'Asks riddles. Gets cross when you guess wrong. 🦁' },
  { id: 'kitsune',     name: 'Kitsune',          powers: ['invisibility', 'blink'],       blurb: 'A fox spirit with many tails and zero patience. 🦊' },
];

const LEVELS_KEY = 'blockRealms.levels';
const STATS_KEY = 'blockRealms.stats';
const OLD_KEY = 'blockRealms.achievements';
// Older versions saved one achievement per power. Each one counts as level 1.
const OLD_TO_POWER = {
  wood: 'dash', bench: 'glide', stone: 'superJump', diamond: 'fastMine', monster: 'blink', dig: 'tunnel',
  sky: 'flight', furnish: 'blast', travel: 'speed', snow: 'frostNova', zombie: 'lifeDrain', skeleton: 'raiseDead',
  dragon: 'fireBreath', hydra: 'earthquake', enderman: 'lightning', slime: 'healingLight', griffin: 'gust',
  basilisk: 'invisibility', kraken: 'tidalRush', spider: 'howl',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // Storage can be blocked (private windows). Progress then lasts for this visit only.
  }
}

// power -> unlocked level (0-5)
export function loadLevels() {
  const levels = read(LEVELS_KEY, {});
  for (const key of read(OLD_KEY, [])) {
    const p = OLD_TO_POWER[key];
    if (p) levels[p] = Math.max(levels[p] || 0, 1);
  }
  return levels;
}

export function saveLevels(levels) {
  write(LEVELS_KEY, levels);
  write(OLD_KEY, []);
}

export const loadStats = () => read(STATS_KEY, {});
export const saveStats = stats => write(STATS_KEY, stats);
