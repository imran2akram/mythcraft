// Achievements unlock powers. Progress is saved in this browser only (localStorage).
// `when` is [kind, value]. Kinds: 'item' (got an item), 'craft' (made something), 'mine' (broke a block),
// 'kill' (defeated a monster; '*' means any), 'event' (named event).
import { B } from './blocks.js';
import { I } from './items.js';

export const ACHIEVEMENTS = [
  { key: 'wood',      title: 'Getting Wood',         text: 'Collect some wood.',                 power: 'dash',         when: ['item', B.WOOD],     joke: 'Trees have been waiting for you to ask. 🌳' },
  { key: 'bench',     title: 'Benchmarking',         text: 'Craft a Crafting Table.',            power: 'glide',        when: ['craft', B.CRAFTING], joke: 'Now you can make things. Bring snacks. 🍪' },
  { key: 'stone',     title: 'Stone Age',            text: 'Mine some stone.',                   power: 'superJump',    when: ['mine', B.STONE],    joke: 'Ug. Rock. Good. 🪨' },
  { key: 'diamond',   title: 'Diamonds!',            text: 'Find a diamond.',                    power: 'fastMine',     when: ['item', I.DIAMOND],  joke: 'Shiny! Do not lick it. 💎' },
  { key: 'monster',   title: 'Monster Hunter',       text: 'Defeat any monster.',                power: 'blink',        when: ['kill', '*'],        joke: 'It was a creeper, wasn\'t it? 💥' },
  { key: 'dig',       title: 'Hidden in the Depths', text: 'Dig down below height 14.',          power: 'tunnel',       when: ['event', 'dig'],     joke: 'It is dark down here. Bring a torch. 🕯️' },
  { key: 'sky',       title: 'Sky High',             text: 'Climb up to the clouds.',            power: 'flight',       when: ['event', 'sky'],     joke: 'Do not look down. Seriously. 🐦' },
  { key: 'furnish',   title: 'Home Sweet Home',      text: 'Craft a piece of furniture.',        power: 'blast',        when: ['craft', 'furniture'], joke: 'Now the monsters have something to knock over. 🛏️' },
  { key: 'travel',    title: 'Going Places',         text: 'Walk 300 blocks in total.',          power: 'speed',        when: ['event', 'travel'],  joke: 'Your legs are doing great. 🦵' },
  { key: 'snow',      title: 'Brr',                  text: 'Mine some snow.',                    power: 'frostNova',    when: ['mine', B.SNOW],     joke: 'Cold! Like a Yeti\'s bath. ❄️' },
  { key: 'zombie',    title: 'Undead Problem',       text: 'Defeat a zombie.',                   power: 'lifeDrain',    when: ['kill', 'zombie'],   joke: 'Its brains were not very good anyway. 🧟' },
  { key: 'skeleton',  title: 'Bone Collector',       text: 'Defeat a skeleton.',                 power: 'raiseDead',    when: ['kill', 'skeleton'], joke: 'Rattle, rattle. Nice work. 💀' },
  { key: 'dragon',    title: 'Dragon Slayer',        text: 'Defeat a dragon.',                   power: 'fireBreath',   when: ['kill', 'dragon'],   joke: 'Now the dragon is a rug. Sorry, dragon. 🐉' },
  { key: 'hydra',     title: 'Heads Up',             text: 'Defeat a hydra.',                    power: 'earthquake',   when: ['kill', 'hydra'],    joke: 'Cut one head off, two grow back. Keep stomping. 🐍' },
  { key: 'enderman',  title: 'Tall Order',           text: 'Defeat an enderman.',                power: 'lightning',    when: ['kill', 'enderman'], joke: 'Stop looking at it! It gets angry. ⚡' },
  { key: 'slime',     title: 'Slime Time',           text: 'Defeat a slime.',                    power: 'healingLight', when: ['kill', 'slime'],    joke: 'Gross, but you feel better already. 🟢' },
  { key: 'griffin',   title: 'Feathered Friend',     text: 'Defeat a griffin.',                  power: 'gust',         when: ['kill', 'griffin'],  joke: 'It was a good fight. Puff, puff. 🪶' },
  { key: 'basilisk',  title: 'Do Not Blink',         text: 'Defeat a basilisk.',                 power: 'invisibility', when: ['kill', 'basilisk'], joke: 'You looked away. Clever. 👁️' },
  { key: 'kraken',    title: 'Deep Sea Fishing',     text: 'Defeat a kraken.',                   power: 'tidalRush',    when: ['kill', 'kraken'],   joke: 'Eight arms, zero hugs. 🐙' },
  { key: 'spider',    title: 'Web Dweller',          text: 'Defeat a spider.',                   power: 'howl',         when: ['kill', 'spider'],   joke: 'Eight legs and still they ran away. 🕷️' },
];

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

const STORE_KEY = 'blockRealms.achievements';

export function loadUnlocked() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch (e) {
    return new Set();
  }
}

export function saveUnlocked(set) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify([...set]));
  } catch (e) {
    // Storage can be blocked (private windows). Progress then lasts for this visit only.
  }
}

// Powers you have unlocked, from the achievements you have earned.
export function unlockedPowers(unlocked) {
  const out = new Set();
  for (const a of ACHIEVEMENTS) if (unlocked.has(a.key)) out.add(a.power);
  return out;
}
