// Achievements unlock powers. Progress is saved in this browser only (localStorage).
export const ACHIEVEMENTS = [
  { key: 'wood',     title: 'Getting Wood',           text: 'Collect some wood.',            power: 'dash',       joke: 'Trees have been waiting for you to ask. 🌳' },
  { key: 'bench',    title: 'Benchmarking',           text: 'Craft a Crafting Table.',       power: 'glide',      joke: 'Now you can make things. Bring snacks. 🍪' },
  { key: 'stone',    title: 'Stone Age',              text: 'Mine some stone.',              power: 'superJump',  joke: 'Ug. Rock. Good. 🪨' },
  { key: 'diamond',  title: 'Diamonds!',              text: 'Find a diamond.',               power: 'fastMine',   joke: 'Shiny! Do not lick it. 💎' },
  { key: 'monster',  title: 'Monster Hunter',         text: 'Defeat a monster.',             power: 'blink',      joke: 'It was a creeper, wasn\'t it? 💥' },
  { key: 'dig',      title: 'Hidden in the Depths',   text: 'Dig down below height 14.',     power: 'tunnel',     joke: 'It is dark down here. Bring a torch. 🕯️' },
  { key: 'sky',      title: 'Sky High',               text: 'Climb up to the clouds.',       power: 'flight',     joke: 'Do not look down. Seriously. 🐦' },
  { key: 'furnish',  title: 'Home Sweet Home',        text: 'Craft a piece of furniture.',   power: 'blast',      joke: 'Now the monsters have something to knock over. 🛏️' },
  { key: 'travel',   title: 'Going Places',           text: 'Walk 300 blocks in total.',     power: 'speed',      joke: 'Your legs are doing great. 🦵' },
];
const POWER_OF = Object.fromEntries(ACHIEVEMENTS.map(a => [a.key, a.power]));

// Mythical characters. Each has two powers: E uses the first, Q the second.
// 'Minecraft Player' is the normal player with no powers at all.
export const CHARACTERS = [
  { id: 'player',     name: 'Minecraft Player', powers: [],                          blurb: 'A normal player. Hits things with a pickaxe.' },
  { id: 'dragon',     name: 'Dragon',           powers: ['flight', 'blast'],         blurb: 'Ancient, hot-tempered, and extremely bad for your wallpaper. 🐉' },
  { id: 'necromancer',name: 'Necromancer',      powers: ['blink', 'fastMine'],       blurb: 'Digs up secrets from the dead. Nobody asked. 💀' },
  { id: 'lich',       name: 'Lich',             powers: ['blink', 'flight'],         blurb: 'A wizard who refused to stay dead. Very committed. 🧙' },
  { id: 'phoenix',    name: 'Phoenix',          powers: ['glide', 'dash'],           blurb: 'Bursts into flame, then comes back for more. 🔥' },
  { id: 'griffin',    name: 'Griffin',          powers: ['glide', 'superJump'],      blurb: 'Half eagle, half lion. Fully confused about which half to be. 🦅' },
  { id: 'centaur',    name: 'Centaur',          powers: ['speed', 'superJump'],      blurb: 'Horse from the belt down. Always late, always running. 🐎' },
  { id: 'mermaid',    name: 'Mermaid',          powers: ['speed', 'blink'],          blurb: 'Fast in the water. Will not wear shoes. 🧜' },
  { id: 'kitsune',    name: 'Kitsune',          powers: ['blink', 'dash'],           blurb: 'A fox spirit with many tails and zero patience. 🦊' },
  { id: 'unicorn',    name: 'Unicorn',          powers: ['dash', 'fastMine'],        blurb: 'Magical horn, magical hooves, magical attitude. 🦄' },
  { id: 'minotaur',   name: 'Minotaur',         powers: ['tunnel', 'blast'],         blurb: 'Lives in a maze. Knows every wall. 🐂' },
  { id: 'troll',      name: 'Troll',            powers: ['tunnel', 'superJump'],     blurb: 'Lives under the bridge. Please pay the toll. 🌉' },
  { id: 'yeti',       name: 'Yeti',             powers: ['superJump', 'speed'],      blurb: 'Big, fluffy, and hard to photograph. ❄️' },
  { id: 'vampire',    name: 'Vampire',          powers: ['dash', 'speed'],           blurb: 'Hates sunshine. Loves the night shift. 🧛' },
  { id: 'werewolf',   name: 'Werewolf',         powers: ['dash', 'superJump'],       blurb: 'Only a problem on full moons. Or every day. 🐺' },
  { id: 'pixie',      name: 'Pixie',            powers: ['glide', 'blink'],          blurb: 'Tiny, sparkly, and only mostly mischievous. ✨' },
  { id: 'valkyrie',   name: 'Valkyrie',         powers: ['dash', 'glide'],           blurb: 'Chooses who gets to the feast. ⚔️' },
  { id: 'djinn',      name: 'Djinn',            powers: ['flight', 'blink'],         blurb: 'Grants wishes. Read the small print. 🧞' },
  { id: 'sphinx',     name: 'Sphinx',           powers: ['blast', 'tunnel'],         blurb: 'Asks riddles. Gets cross when you guess wrong. 🦁' },
  { id: 'golem',      name: 'Golem',            powers: ['blast', 'fastMine'],       blurb: 'Made of stone. Not a fan of cardio. 🗿' },
  { id: 'wendigo',    name: 'Wendigo',          powers: ['tunnel', 'speed'],         blurb: 'Hungry, cold, and very fast. Do not whistle. 🥶' },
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
  for (const key of unlocked) if (POWER_OF[key]) out.add(POWER_OF[key]);
  return out;
}

