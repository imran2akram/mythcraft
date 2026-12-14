// Power challenges. Each power unlocks once, from one hard challenge: trials, bosses and big tasks.
// There are no levels: a power is either locked or unlocked.
// Unlocked powers are saved in this browser only (localStorage).
import { B } from './blocks.js';
import { I } from './items.js';
import { NEW_POWERS, MYTHS, HUNTER_CHARACTERS } from './characters.js';

// type:
//   'count'  - reach `goal` of `stat` in total (stat 'height' = highest point, 'kill:x' = monsters, ...)
//   'lower'  - get `stat` down to `goal` or lower (stat 'depth' = lowest point)
//   'window' - do `goal` of `stat` within `secs` seconds
//   'race'   - reach `goal` of `stat` within `secs` seconds of pressing Play ('lower' races go down)
export const CHALLENGES = [
  { power: 'flight',       type: 'count',  stat: 'kill:ender_dragon', goal: 1,    title: 'Free the End',         text: 'Defeat the Ender Dragon',                   joke: 'The End? More like The Beginning. 🐲' },
  { power: 'raiseDead',    type: 'count',  stat: 'kill:wither',       goal: 1,    title: 'Withering Heights',    text: 'Defeat the Wither',                         joke: 'Three heads, zero manners. 💀' },
  { power: 'lightning',    type: 'count',  stat: 'trial',             goal: 3,    title: 'Trial Master',         text: 'Complete 3 Trials at Trial Spawners',       joke: 'The trial spawner wants a rematch. ⚡' },
  { power: 'dash',         type: 'window', stat: 'kill:*',            goal: 10, secs: 60, title: 'Monster Rush',  text: 'Trial: defeat 10 monsters within 60 seconds', joke: 'That was faster than a creeper\'s fuse. 💨' },
  { power: 'howl',         type: 'count',  stat: 'survive_night',     goal: 1,    title: 'Night Owl',            text: 'Survive a whole night without dying',       joke: 'The moon is impressed. 🌕' },
  { power: 'fireBreath',   type: 'count',  stat: 'kill:dragon',       goal: 3,    title: 'Dragon Slayer',        text: 'Defeat 3 dragons',                          joke: 'Now the dragons are rugs. Sorry, dragons. 🐉' },
  { power: 'earthquake',   type: 'count',  stat: 'kill:hydra',        goal: 3,    title: 'Heads Up',             text: 'Defeat 3 hydras',                           joke: 'Cut one head off, two grow back. Keep stomping. 🐍' },
  { power: 'healingLight', type: 'count',  stat: 'kill:phoenix',      goal: 3,    title: 'Ashes to Ashes',       text: 'Defeat 3 phoenixes',                        joke: 'They will be back. They always come back. 🔥' },
  { power: 'gust',         type: 'count',  stat: 'kill:griffin',      goal: 3,    title: 'Feathered Foes',       text: 'Defeat 3 griffins',                         joke: 'Puff, puff, pass the feathers. 🪶' },
  { power: 'invisibility', type: 'count',  stat: 'kill:basilisk',     goal: 3,    title: 'Do Not Blink',         text: 'Defeat 3 basilisks',                        joke: 'You looked away. Clever. 👁️' },
  { power: 'tidalRush',    type: 'count',  stat: 'kill:kraken',       goal: 3,    title: 'Deep Sea Fishing',     text: 'Defeat 3 krakens',                          joke: 'Eight arms, zero hugs. 🐙' },
  { power: 'frostNova',    type: 'count',  stat: 'kill:wendigo',      goal: 3,    title: 'Cold Blooded',         text: 'Defeat 3 wendigos',                         joke: 'Brr. Even the snow is scared of you now. ❄️' },
  { power: 'blink',        type: 'count',  stat: 'kill:enderman',     goal: 5,    title: 'Tall Order',           text: 'Defeat 5 endermen',                         joke: 'Stop looking at them! They get angry. 🟣' },
  { power: 'lifeDrain',    type: 'count',  stat: 'kill:zombie',       goal: 50,   title: 'Zombie Apocalypse',    text: 'Defeat 50 zombies',                         joke: 'Their brains were not very good anyway. 🧟' },
  { power: 'blast',        type: 'count',  stat: 'kill:creeper',      goal: 10,   title: 'Defuser',              text: 'Defeat 10 creepers before they explode',    joke: 'Ssssssorry, creepers. 💥' },
  { power: 'fastMine',     type: 'count',  stat: `item:${I.DIAMOND}`, goal: 10,   title: 'Diamonds!',            text: 'Collect 10 diamonds',                       joke: 'Shiny! Do not lick them. 💎' },
  { power: 'superJump',    type: 'count',  stat: `mine:${B.STONE}`,   goal: 200,  title: 'Stone Cold',           text: 'Mine 200 stone',                            joke: 'Your pickaxe would like a holiday. 🪨' },
  { power: 'glide',        type: 'count',  stat: 'height',            goal: 45,   title: 'Top of the World',     text: 'Climb to height 45',                        joke: 'You can see your house from here. 🏔️' },
  { power: 'tunnel',       type: 'race',   stat: 'depth', lower: true, goal: 3, secs: 180, title: 'Speed Digger', text: 'Trial: dig down to height 3 within 3 minutes of pressing Play', joke: 'Dig, dig, dig. Do not dig straight down. Oops. ⛏️' },
  { power: 'banish',       type: 'count',  stat: 'kill:*',            goal: 200,  title: 'Monster Master',       text: 'Defeat 200 monsters',                       joke: 'The monsters held a meeting. Nobody wanted to be in charge. 💀' },
  { power: 'speed',        type: 'count',  stat: 'walk',              goal: 5000, title: 'Marathon',             text: 'Walk 5000 blocks',                          joke: 'Your legs have filed a complaint. 🦵' },
  // one challenge for each power from characters.js (myth powers, then hunter powers)
  ...Object.entries(NEW_POWERS).map(([power, p]) => ({ power, ...p.challenge })),
];

// How far along a challenge is, e.g. "(12/50)". Timed trials show nothing.
export function progressText(ch, stats) {
  if (ch.type === 'window' || ch.type === 'race') return '';
  const v = stats[ch.stat];
  if (ch.type === 'lower') return v === undefined ? '' : `(lowest so far: ${v})`;
  if (ch.stat === 'height') return v === undefined ? '' : `(highest so far: ${v})`;
  return `(${Math.min(Math.floor(v || 0), ch.goal)}/${ch.goal})`;
}

// Creatures. Each has two powers that suit it. E uses the first, Q uses the second.
const BASE_CHARACTERS = [
  { id: 'player',      name: 'Minecraft Player', powers: [],                              blurb: 'A normal player. Hits things with a pickaxe. No powers, just effort.' },
  { id: 'dragon',      name: 'Dragon',           powers: ['fireBreath', 'flight'],        blurb: 'Breathes fire and sits on gold. Very bad for your wallpaper. 🐉' },
  { id: 'phoenix',     name: 'Phoenix',          powers: ['fireBreath', 'healingLight'],  blurb: 'Burns, then comes back for more. 🔥' },
  { id: 'hydra',       name: 'Hydra',            powers: ['fireBreath', 'earthquake'],    blurb: 'Many heads, many opinions, all of them about you. 🐍' },
  { id: 'necromancer', name: 'Necromancer',      powers: ['raiseDead', 'banish'],         blurb: 'Raises the dead for help with chores (E) and banishes any monster (Q). 💀' },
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
  { id: 'manipulator', name: 'Manipulator',     powers: ['banish', 'lullaby'],           blurb: 'Bends monsters to their will: banish one with E, send the rest to sleep with Q. 🌀' },
  { id: 'kitsune',     name: 'Kitsune',          powers: ['invisibility', 'blink'],       blurb: 'A fox spirit with many tails and zero patience. 🦊' },
];

// All characters: the classic creatures above, hunter characters, then the myths from characters.js.
// Ids never change, so saved worlds keep their character.
export const CHARACTERS = [
  ...BASE_CHARACTERS.map(c => ({ kind: 'creature', civ: 'classic', hunter: false, ...c })),
  ...HUNTER_CHARACTERS,
  ...MYTHS,
];
export const characterById = id => CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
// Who may pick a character: hunter characters are for Hunters, myths are for Players. The plain player is for both.
export const canPick = (c, role) => (role === 'hunter' ? c.hunter || c.id === 'player' : !c.hunter);

const POWERS_KEY = 'blockRealms.unlocked';
const STATS_KEY = 'blockRealms.stats2';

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

// The new challenges are much harder, so earlier saves don't carry over.
export const loadUnlocked = () => new Set(read(POWERS_KEY, []));
export const saveUnlocked = set => write(POWERS_KEY, [...set]);
// Stats keyed by an item id (`item:104`, `craft:105`) from before item ids moved up by 900 (ITEM_BASE) are renamed.
// The blob carries `_v: 2` once migrated, so this runs once: block ids now reach past 100, and shifting
// their counters again on every launch would add them to unrelated items.
export function migrateStats(stats) {
  if (!stats || typeof stats !== 'object') return { _v: 2 };
  if (stats._v >= 2) return stats;
  stats._v = 2;
  for (const k of Object.keys(stats)) {
    const m = /^(item|craft):(\d+)$/.exec(k);
    if (m && Number(m[2]) >= 100 && Number(m[2]) <= 999) {
      const nk = `${m[1]}:${Number(m[2]) + 900}`;
      stats[nk] = (stats[nk] || 0) + stats[k];
      delete stats[k];
    }
  }
  return stats;
}
export const loadStats = () => migrateStats(read(STATS_KEY, {}));
export const saveStats = stats => write(STATS_KEY, { ...stats, _v: 2 });
