// Chat commands, like Minecraft's. Press T or / in the game to type one.
// Most of them are cheats and only work when "Allow Cheats" is on in the settings.
import { BLOCKS, ITEM_BASE } from './blocks.js';
import { I, itemName } from './items.js';
import { MOB_IDS, MOBS } from './mobs.js';
import { POWERS } from './powers.js';
import { PLACE_IDS, placeTitle } from './places.js';
import { LEGEND_IDS, LEGEND_NAMES } from './legends.js';
import { MYTH_NAMES, MYTH_IDS, mythId } from './mythplaces.js';
import { K5_NAMES, K5_IDS, k5Id } from './k5places.js';
import { MYTH_DIMS, MYTH_DIM_TITLES } from './mythdims.js';
import { LEVELS } from './platformdim.js';      // /platform [level]
import { LOCATE_NAMES, STRUCT_NAMES } from './structures.js';
import { BIOME_NAMES, BIOME as BIOME_INDEX } from './world.js';
import { KINDS, PET_KEYS } from './petlogic.js';
import { ENCHANTS } from './fighting.js';
import { parseMaterialGive } from './matforge.js';
import { KINDS as CREATURE_KINDS, CREATURE_KEYS } from './creaturelogic.js';
import { KINDS as MYTH_KINDS, MYTH_KEYS } from './mythlogic.js';
import { KINDS as ANIMAL_KINDS, ANIMAL_KEYS } from './animallogic.js';
import { OV_KEYS, SP as OV_SPECIES } from './overmonlogic.js';
import { PLACE_NAMES as OV_PLACE_NAMES } from './overmonplaces.js';
import { parseGamemode, gameruleCommand, visibleRules } from './worldrules.js';

// Every block and item by its Minecraft-style id, e.g. crafting_table, iron_ingot.
const ID_OF = {};
const cap = s => s[0].toUpperCase() + s.slice(1);
const slug = name => name.toLowerCase().replace(/[():]/g, '').trim().replace(/\s+/g, '_');
BLOCKS.forEach((b, id) => { if (id > 0 && !b.plant) ID_OF[slug(b.name)] = id; });    // crop stages are not items: give seeds instead
for (const id of Object.values(I)) ID_OF[slug(itemName(id))] = id;
ID_OF.redstone = I.REDSTONE;
ID_OF.blueprint = I.BLUEPRINT;
ID_OF.crystal = I.CRYSTAL;
ID_OF.axolotl_bucket = I.AXOLOTL_PINK;
ID_OF.fish_bucket = I.COD_BUCKET;
ID_OF.pearl = I.PEARL;
ID_OF.honey = I.HONEY_BOTTLE;

// The names a Block Lab mod may use: the game's own blocks, items and summonable mobs (same names as /give and /summon).
export function modNames() {
  const mobs = [...MOB_IDS, ...PET_KEYS, ...CREATURE_KEYS, ...MYTH_KEYS, ...ANIMAL_KEYS, ...OV_KEYS];
  return { blocks: Object.keys(ID_OF).filter(n => ID_OF[n] < ITEM_BASE), items: Object.keys(ID_OF), mobs, idOf: n => ID_OF[n] };
}

export const HELP = [
  '/mod <MC1:code>   (run a mod made in Block Lab; /mod stop stops it)',
  '/powers  or  command powers   (your powers; /powers all lists every locked one; works with cheats off)',
  '/gamemode survival|creative|spectator   (spectator: fly through blocks, touch nothing)',
  '/gamerule <rule> [true|false|number]   (' + visibleRules().join(', ') + ')',
  '/give <item> [count]   e.g. /give diamond 64, /give furnace, /give wheat_seeds, /give cooked_beef 8, /give bedrock_chestplate, /give dirt_sword',
  '/time set day|noon|night|midnight',
  '/time add <seconds>   (skip ahead: crops grow and furnaces smelt)',
  '/tp <x> <y> <z>   (~ means where you are)',
  '/setblock <x> <y> <z> <block>   e.g. /setblock ~ ~1 ~ obsidian  (air removes a block)',
  '/summon <monster or animal>   e.g. /summon ender_dragon, /summon shulker, /summon cow, pig, sheep, chicken',
  '/summon horse|unicorn|camel|wolf|cat|pet_slime|armadillo|royal_griffin|trex|triceratops|pet_dragon|boat|magic_carpet|robot_miner',
  '/summon goat|polar_bear|dolphin|turtle|parrot|rabbit|bat|squid|glow_squid|mooshroom|hoglin|endermite|silverfish|phantom|drowned|husk|stray|witch|creaking|fox|ocelot|strider',
  '/summon cod|salmon|tropical|axolotl|tadpole|frog|allay|sniffer|bee|mermaid|mermaid_queen   (axolotl: add pink|blue|gold|cyan; frog: add temperate|cold|warm)',
  '/overmon open|list|keeper|orbs|heal|give <species> [level]|shards   (Overmon: press O; /summon flarret|puddlup|mossnib|zaplet|pebblor|glimmoth|frostusk|thornox|magmaw|boulderam|solarynx|aurorak|tidalune)',
  '/companion list|wild <character>|tame <character>|level <n>   (Mythic Companions: J is the Companion Book, M gives orders; /companion wild dragon makes a wild one to tame)',
  '/myth list|clear   (the Mythcraft creatures: /summon fire_fox, cloud_whale, mini_dragon, robot_dog, star_deer, baby_yeti, rainbow_fish, giant_turtle, moon_dolphin, sand_worm, lava_snake, flower_fairy, ice_penguin, treasure_goblin, mimic, shadow_cat, sky_jellyfish, mushroom_person, honey_bear, crystal_golem)',
  '/animals list|clear|book|baby <animal>   (real animals; /summon elephant, zebra, ostrich, lion_cub, lion, giraffe, rhino, hippo, cheetah, meerkat, tiger, gorilla, monkey, sloth, toucan, snake, crocodile, brown_bear, deer, moose, owl, hedgehog, beaver, emperor_penguin, arctic_fox, walrus, seal, shark, whale, octopus, jellyfish, seahorse, crab, scorpion, kangaroo, koala, butterfly, firefly, ladybird, snail, peacock, flamingo, red_panda, hummingbird, platypus, narwhal, manta_ray, blue_whale, mammoth, sabre_tooth, pterodactyl, hamster, guinea_pig; Animal Book: press J)',
  '/creature grow|honey|list   (grow makes tadpoles and sniffer eggs grow up now; honey fills nearby beehives)',
  '/pet grow|tame|saddle|come|hatch|list   (the newest pet or ride within 15 blocks: grow the dragon, tame it, saddle it, call it over; hatch makes eggs hatch now)',
  '/kill   or   /kill @e (all monsters)',
  '/heal   /clear   /seed',
  '/hunger <0-20>   (set your hunger bar; 20 is full)',
  '/locate [city|fortress|portal|stronghold|wizard_tower|kraken|hydra|end_city]   (nearest Trial Spawner, Ancient City, Nether Fortress, Ruined Portal, Stronghold, Wizard Tower, Kraken\'s Lair, Hydra Lair or End City)',
  '/locate village|outpost|monument|shipwreck|desert_temple|jungle_temple|mansion|mineshaft|buried_treasure   (Minecraft-style structures)',
  '/raid   or   /trader   (cheats: get a Bad Omen, or call the Wandering Trader)',
  '/locate <place>   (a super-rare mythical place: ' + PLACE_IDS.join(', ') + ')',
  '/locate orb_stop|overmon_arena   (Overmon: Orb Stops give Catch Orbs, Arenas are for battles)',
  '/locate ice_dragon|pirate_ship|goblin_shop|haunted_house|slime_arena|moon_base   (the Legends places; moon_base needs /dimension moon)',
  '/locate ' + MYTH_IDS.join('|') + '   (Mythcraft places; space_station is on the Moon)',
  '/locate ' + K5_IDS.join('|') + '   (towns and landmarks in the Overworld)',
  '/locate mermaid_kingdom   (the nearest sunken Mermaid Kingdom, in the deep ocean)',
  '/locate sky   or   /locate volcano   or   /locate biome cherry|mushroom|ice|badlands|bamboo|candy|volcano',
  '/locate biome meadow|mangrove|dark_forest|birch|taiga|savanna|frozen_ocean|coral|peaks|pale_garden|deep_dark   (more Overworld biomes)',
  '/locate biome crimson|warped|soul_sand_valley|basalt_deltas   or   /locate bastion   (Nether biomes and Bastion Remnants; they are found in Nether coordinates)',
  '/locate ocean_ruins|igloo|trail_ruins|desert_well   (more Minecraft-style structures)',
  '/weather clear|rain|thunder|snow',
  '/zombie on|off   (test the Zombie Curse)',
  '/extras party|winter|season <name>|eggs|photo   (the fun extras: party mode, the winter event, a season, the golden egg count, photo mode)',
  '/dimension overworld|nether|end|moon|mars|upside|dream|crystal|longago|bedrock|platform   (go there; you land at a portal or platform so you can get back)',
  '/bedrock   (go to the Bedrock Dimension; /summon bedrock_golem calls a Bedrock Golem, /give bedrock_shard 64 for armour and a blade)',
  '/platform [1-6]   (the Platform World, a side-view obstacle course in the sky; add a level number to start there)',
  '/difficulty peaceful|easy|normal|hard',
  '/unlock <power>|all',
  '/character <id>   (try another character, e.g. /character zeus)',
  '/xp add <points>   (or /xp add <n> levels)',
  '/enchant <name> [level]   (enchant what you hold: ' + Object.keys(ENCHANTS).join(', ') + ')',
];

// The biome a word means, like "cherry" or "ice_spikes": the index in BIOME_NAMES, or -1.
function biomeIndex(word) {
  const w = slug(word).replace(/^minecraft:/, '');
  if (!w) return -1;
  const alias = { iceberg: 'frozen_ocean', icebergs: 'frozen_ocean', reef: 'coral_reef', swamp: 'mangrove_swamp', peaks: 'jagged_peaks', jagged: 'jagged_peaks', delta: 'basalt_deltas', deltas: 'basalt_deltas', sculk: 'deep_dark', soul_valley: 'soul_sand_valley', wastes: 'nether_wastes' };
  const v = alias[w] || w;
  const i = BIOME_NAMES.findIndex(n => slug(n).startsWith(v) || slug(n).split('_').includes(v));
  return i >= 0 ? i : BIOME_NAMES.findIndex(n => slug(n).includes(v));
}

// The Legends place a word means (ice_dragon, pirate, goblin, haunted, slime, moon...), or null.
const LEGEND_WORDS = { ice_dragon: ['icedragon', 'dragonlair', 'icelair'], pirate_ship: ['pirateship', 'pirate', 'ship'], goblin_shop: ['goblinshop', 'goblin', 'gemshop'],
  haunted_house: ['hauntedhouse', 'haunted', 'ghosthouse'], slime_arena: ['slimearena', 'slime', 'arena'], moon_base: ['moonbase', 'moon'] };
function legendId(word) {
  const w = word.replace(/[_-]/g, '');
  return [...LEGEND_IDS, 'moon_base'].find(id => id.replace(/_/g, '') === w || LEGEND_WORDS[id].includes(w)) || null;
}

// Run one command. `ctx` gives access to the game. Returns lines to show in the chat.
export function runCommand(text, ctx) {
  const parts = text.trim().replace(/^\//, '').split(/\s+/).filter(p => p && p !== '@s' && p !== '@p');
  const cmd = (parts.shift() || '').toLowerCase();
  if (!cmd) return [];
  if (cmd === 'help') return HELP;
  if (cmd === 'seed') return [`Seed: ${ctx.seed()}`];
  if (cmd === 'powers') return ctx.powers(parts[0] === 'all');
  if (!ctx.cheats()) return ['Cheats are off. Turn on "Allow Cheats" in Settings to use commands.'];

  switch (cmd) {
    case 'gamemode': {
      const m = (parts[0] || '').toLowerCase();
      const mode = parseGamemode(m);
      if (!mode) return ['Usage: /gamemode survival|creative|spectator'];
      ctx.setMode(mode);
      return [`Set your game mode to ${mode[0].toUpperCase() + mode.slice(1)} Mode`];
    }
    case 'gamerule': return gameruleCommand(parts);
    case 'mod': return ctx.mod((parts[0] || '').trim() === 'stop' ? 'stop' : parts.join(''));
    case 'give': {
      const name = slug((parts[0] || '').replace(/^minecraft:/, ''));
      const id = ID_OF[name];
      const made = !id && parseMaterialGive(parts[0]);          // /give bedrock_chestplate, /give dirt_sword: a Material Forge piece
      if (made) return [`Gave ${ctx.give(made.id, Math.max(1, Math.min(640, Number(parts[1]) || 1)), made.extra)} [${made.name}]`];
      if (!id) return [`Unknown item: ${parts[0] || '(nothing)'}. Try diamond, crafting_table, obsidian, flint_and_steel.`];
      const n = Math.max(1, Math.min(640, Number(parts[1]) || 1));
      const given = ctx.give(id, n);
      return [`Gave ${given} [${itemName(id)}]`];
    }
    case 'time': {
      if ((parts[0] || '').toLowerCase() === 'add') {
        const n = Number(parts[1]);
        if (!(n > 0)) return ['Usage: /time add <seconds>'];
        ctx.skipTime(Math.min(n, 3600));
        return [`Skipped ${Math.min(n, 3600)} seconds (crops grew and furnaces worked)`];
      }
      if ((parts[0] || '').toLowerCase() !== 'set') return ['Usage: /time set day|noon|night|midnight'];
      const t = { day: 0.1, noon: 0.25, night: 0.55, midnight: 0.75 }[(parts[1] || '').toLowerCase()];
      if (t === undefined) return ['Usage: /time set day|noon|night|midnight'];
      ctx.setTime(t);
      return [`Set the time to ${parts[1]}`];
    }
    case 'tp':
    case 'teleport': {
      const here = ctx.playerPos();
      const axis = (v, base) => (v === undefined ? NaN : v.startsWith('~') ? base + (Number(v.slice(1)) || 0) : Number(v));
      const x = axis(parts[0], here.x), y = axis(parts[1], here.y), z = axis(parts[2], here.z);
      if ([x, y, z].some(Number.isNaN)) return ['Usage: /tp <x> <y> <z>'];
      ctx.tp(x, y, z);
      return [`Teleported to ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`];
    }
    case 'setblock': {
      const here = ctx.playerPos();
      const axis = (v, base) => (v === undefined ? NaN : v.startsWith('~') ? base + (Number(v.slice(1)) || 0) : Number(v));
      const x = Math.floor(axis(parts[0], here.x)), y = Math.floor(axis(parts[1], here.y)), z = Math.floor(axis(parts[2], here.z));
      const name = slug((parts[3] || '').replace(/^minecraft:/, ''));
      const id = name === 'air' ? 0 : ID_OF[name];
      if ([x, y, z].some(Number.isNaN) || id === undefined || id >= ITEM_BASE) return ['Usage: /setblock <x> <y> <z> <block>'];
      return ctx.setBlock(x, y, z, id) ? [`Changed the block at ${x}, ${y}, ${z}`] : ['That spot is out of the world.'];
    }
    case 'summon': {
      const key = slug((parts[0] || '').replace(/^minecraft:/, ''));
      if (!MOB_IDS.includes(key) && !PET_KEYS.includes(key) && !CREATURE_KEYS.includes(key) && !MYTH_KEYS.includes(key) && !ANIMAL_KEYS.includes(key) && !OV_KEYS.includes(key)) return [`Unknown monster or animal. Try: ${[...MOB_IDS, ...PET_KEYS, ...CREATURE_KEYS, ...MYTH_KEYS, ...ANIMAL_KEYS, ...OV_KEYS].join(', ')}`];
      ctx.summon(key, (parts[1] || '').toLowerCase());
      return [`Summoned new ${(MOBS[key] || KINDS[key] || CREATURE_KINDS[key] || MYTH_KINDS[key] || ANIMAL_KINDS[key] || OV_SPECIES[key]).name}`];
    }
    case 'kill':
      if (parts[0] === '@e') { ctx.killAll(); return ['Removed every monster']; }
      ctx.killSelf();
      return ['Ouch. That looked like it hurt.'];
    case 'hunger': {
      const n = Number(parts[0]);
      if (!(n >= 0 && n <= 20)) return ['Usage: /hunger <0-20>   (20 is full)'];
      ctx.setHunger(n);
      return [`Set your hunger to ${n}`];
    }
    case 'pet':
      return ctx.pet((parts[0] || '').toLowerCase());
    case 'creature':
      return ctx.creature((parts[0] || '').toLowerCase());
    case 'animals':
      return ctx.animals(parts.join(' ').toLowerCase());
    case 'myth':
      return ctx.myth((parts[0] || '').toLowerCase());
    case 'companion':
      return ctx.companion((parts[0] || '').toLowerCase(), parts.slice(1));
    case 'overmon':
      return ctx.overmon((parts[0] || '').toLowerCase(), parts.slice(1));
    case 'heal':
      ctx.heal();
      return ['Healed to full health'];
    case 'clear':
      ctx.clear();
      return ['Cleared your inventory'];
    case 'locate': {
      const what = (parts[0] || '').toLowerCase().replace(/^minecraft:/, '');
      if (what.match(/^(end_?city|city_?end)$/)) {
        const e = ctx.locateEndCity();
        return e ? [`The nearest End City is at ${e.x}, ${e.y}, ${e.z} in the End (far out on the outer islands).${ctx.dimension() === 'end' ? ' Use /tp to go there.' : ' Use /dimension end first.'}${e.ship ? ' An End Ship floats beside it!' : ''}`]
          : ['No End City found nearby.'];
      }
      if (what.match(/^(ancient_?city|city)$/)) {
        const a = ctx.locateCity();
        return a ? [`The nearest Ancient City is at ${a.x}, ${a.y}, ${a.z}. Use /tp to go there.`] : ['No Ancient City found nearby.'];
      }
      if (what.match(/^(nether_?)?fortress$/)) {
        const f = ctx.locateFortress();
        return f ? [`The nearest Nether Fortress is at ${f.x}, ${f.y}, ${f.z} in the Nether.${ctx.dimension() === 'nether' ? ' Use /tp to go there.' : ' Use /dimension nether first.'}`] : ['No Nether Fortress found nearby.'];
      }
      if (what.match(/^(ruined_?)?portal$/)) {
        const r = ctx.locateRuinedPortal();
        return r ? [`The nearest Ruined Portal is at ${r.x}, ${r.y}, ${r.z} in the Overworld.${ctx.dimension() === 'overworld' ? ' Use /tp to go there.' : ' Use /dimension overworld first.'}`] : ['No Ruined Portal found nearby.'];
      }
      if (what.match(/^(nether_?)?bastion(_?remnant)?s?$/)) {
        const r = ctx.locateBastion();
        return r ? [`The nearest Bastion Remnant is at ${r.x}, ${r.y}, ${r.z} in the Nether. Piglins live there, with gold!${ctx.dimension() === 'nether' ? ' Use /tp to go there.' : ' Use /dimension nether first.'}`] : ['No Bastion Remnant found nearby.'];
      }
      const sk = LOCATE_NAMES[what.replace(/-/g, '_')];
      if (sk) {
        const r = ctx.locateStructure(sk);
        return r ? [`The nearest ${STRUCT_NAMES[sk]} is at ${r.x}, ${r.y}, ${r.z} in the Overworld.${ctx.dimension() === 'overworld' ? ' Use /tp to go there.' : ' Use /dimension overworld first.'}`]
          : [`No ${STRUCT_NAMES[sk]} found nearby. They need Generate Structures (not Superflat).`];
      }
      const bare = s => s.replace(/[_-]/g, '').replace(/^(mount|the)/, '');
      const place = PLACE_IDS.find(id => bare(id) === bare(what) || (what === 'pyramid' && id === 'pyramid_of_ra'));
      if (place) {
        const r = ctx.locatePlace(place);
        return r ? [`${cap(placeTitle(place))} is at ${r.x}, ${r.y}, ${r.z} in the Overworld.${ctx.dimension() === 'overworld' ? ' Use /tp to go there.' : ' Use /dimension overworld first.'}`]
          : [`No ${placeTitle(place)} found nearby. They are super rare, and need Generate Structures (not Superflat).`];
      }
      if (what === 'orb_stop' || what === 'overmon_arena') {
        const r = ctx.locateOvermon(what);
        return r ? [`The nearest ${OV_PLACE_NAMES[what]} is at ${r.x}, ${r.y}, ${r.z}. Use /tp to go there.`]
          : [`No ${OV_PLACE_NAMES[what]} found nearby. They need Generate Structures (not Superflat) and the Overworld.`];
      }
      const legend = legendId(what);
      if (legend) {
        const moon = legend === 'moon_base', here = ctx.dimension();
        if (moon !== (here === 'moon')) return [moon ? 'The Moon Base is on the Moon. Use /dimension moon first.' : `${LEGEND_NAMES[legend]} is in the Overworld. Use /dimension overworld first.`];
        const r = ctx.locateLegend(legend);
        return r ? [`The nearest ${LEGEND_NAMES[legend]} is at ${r.x}, ${r.y}, ${r.z}. Use /tp to go there.`]
          : [`No ${LEGEND_NAMES[legend]} found nearby. They are rare, and need Generate Structures (not Superflat).`];
      }
      const myth = mythId(what);
      if (myth) {
        const onMoon = myth === 'space_station', here = ctx.dimension();
        if (onMoon !== (here === 'moon')) return [onMoon ? 'The Space Station floats over the Moon. Use /dimension moon first.' : `${MYTH_NAMES[myth]} is in the Overworld. Use /dimension overworld first.`];
        const r = ctx.locateMyth(myth);
        return r ? [`The nearest ${MYTH_NAMES[myth]} is at ${r.x}, ${r.y}, ${r.z}. Use /tp to go there.`]
          : [`No ${MYTH_NAMES[myth]} found nearby. They are rare, and need Generate Structures (not Superflat).`];
      }
      const k5 = k5Id(what);
      if (k5) {
        if (ctx.dimension() !== 'overworld') return [`${K5_NAMES[k5]} is in the Overworld. Use /dimension overworld first.`];
        const r = ctx.locateK5(k5);
        return r ? [`The nearest ${K5_NAMES[k5]} is at ${r.x}, ${r.y}, ${r.z}. Use /tp to go there.`]
          : [`No ${K5_NAMES[k5]} found nearby. They are rare, and need Generate Structures (not Superflat).`];
      }
      if (what.match(/^(wizard_?)?tower$/)) {
        const w = ctx.locateWizardTower();
        return w ? [`The nearest Wizard Tower is at ${w.x}, ${w.y}, ${w.z} in the Overworld.${ctx.dimension() === 'overworld' ? ' Use /tp to go there.' : ' Use /dimension overworld first.'}`] : ['No Wizard Tower found nearby.'];
      }
      if (what === 'stronghold') {
        const r = ctx.locateStronghold();
        return r ? [`The nearest Stronghold is at ${r.x}, ${r.y}, ${r.z} in the Overworld (the stairs come out at ${r.entrance.x}, ${r.entrance.y}, ${r.entrance.z}).${ctx.dimension() === 'overworld' ? ' Use /tp to go there.' : ' Use /dimension overworld first.'}`] : ['No Stronghold found nearby.'];
      }
      if (what.match(/^(kraken|kraken_?lair)$/)) {
        const r = ctx.locateKraken();
        return r ? [`The nearest Kraken's Lair is at ${r.x}, ${r.y}, ${r.z} on the sea floor. Use /tp to go there.`] : ["No Kraken's Lair found nearby."];
      }
      if (what.match(/^(mermaid|mermaid_?kingdom|mermaids|kingdom)$/)) {
        const r = ctx.locateKingdom();
        return r ? [`The nearest Mermaid Kingdom is at ${r.x}, ${r.y}, ${r.z} on the deep sea floor. Use /tp to go there.`] : ['No Mermaid Kingdom found nearby.'];
      }
      if (what.match(/^(hydra|hydra_?lair)$/)) {
        const r = ctx.locateHydra();
        return r ? [`The nearest Hydra Lair is at ${r.x}, ${r.y}, ${r.z} in a forest or jungle. Use /tp to go there.`] : ['No Hydra Lair found nearby.'];
      }
      if (what === 'sky' || what.match(/^(sky_?kingdom|castle)$/)) {
        const k = ctx.locateSky();
        return k ? [`The nearest Sky Kingdom castle is at ${k.x}, ${k.y}, ${k.z}. Use /tp to go there.`] : ['No Sky Kingdom found nearby.'];
      }
      if (what === 'volcano') {
        const v = ctx.locateVolcano();
        return v ? [`The nearest Volcano is at ${v.x}, ${v.y}, ${v.z}. Use /tp to go there (it erupts now and then!).`] : ['No Volcano found nearby.'];
      }
      const bi = biomeIndex(what === 'biome' ? parts[1] || '' : what);
      if (what === 'biome' || bi >= 0) {
        if (bi < 0) return [`Usage: /locate biome <name>, like cherry, mushroom, ice, badlands, bamboo, candy, volcano, meadow, taiga, savanna, pale_garden, crimson, warped, deep_dark`];
        const b = ctx.locateBiome(bi);
        if (!b) return [`No ${BIOME_NAMES[bi]} found nearby.`];
        if (bi >= BIOME_INDEX.NETHER_WASTES) return [`The nearest ${BIOME_NAMES[bi]} is at ${b.x}, ${b.y}, ${b.z} in the Nether.${ctx.dimension() === 'nether' ? ' Use /tp to go there.' : ' Use /dimension nether first.'}`];
        return [`The nearest ${BIOME_NAMES[bi]} is at ${b.x}, ${b.y}, ${b.z}. Use /tp to go there.${bi === BIOME_INDEX.DEEP_DARK ? ' It is a sculk cave deep underground: be quiet!' : ''}`];
      }
      const p = ctx.locateTrial();
      return p ? [`The nearest Trial Spawner is at ${p.join(', ')}`] : ['No Trial Spawner in this world. Craft one!'];
    }
    case 'raid':
      ctx.startRaid();
      return ['You have a Bad Omen. Walk into a village to start a raid.'];
    case 'trader':
      return [ctx.summonTrader() ? 'A Wandering Trader appeared nearby.' : 'No room for a trader here. Try another spot.'];
    case 'extras': return ctx.extras(parts[0], parts[1]);
    case 'zombie': {
      const w = (parts[0] || '').toLowerCase();
      if (w !== 'on' && w !== 'off') return ['Usage: /zombie on|off'];
      return ctx.zombie(w === 'on') ? [] : [w === 'on' ? 'You cannot be a zombie here (or already are).' : 'You are not a zombie.'];
    }
    case 'weather': {
      const k = (parts[0] || '').toLowerCase();
      if (!ctx.setWeather(k)) return ['Usage: /weather clear|rain|thunder|snow'];
      return [`Set the weather to ${k}`];
    }
    case 'platform': {
      const n = parts[0] ? Math.floor(Number(parts[0])) : 0;
      if (parts[0] && !(n >= 1 && n <= LEVELS)) return [`Usage: /platform [level 1-${LEVELS}]   (/dimension overworld goes home)`];
      ctx.platform(n);
      return [n ? `Platform World, level ${n}` : 'Went to the Platform World'];
    }
    case 'dimension': {
      const d = (parts[0] || '').toLowerCase().replace(/^minecraft:/, '').replace(/^the_/, '').replace(/^upside.*/, 'upside');
      const names = { overworld: 'Overworld', nether: 'Nether', end: 'End', moon: 'Moon', mars: 'Mars', ...MYTH_DIM_TITLES };
      if (!names[d]) return ['Usage: /dimension overworld|nether|end|moon|mars|' + MYTH_DIMS.join('|')];
      if (ctx.dimension() === d) return [`You are already in the ${names[d]}`];
      ctx.setDimension(d);
      return [`Went to the ${names[d]}`];
    }
    case 'bedrock':
      if (ctx.dimension() === 'bedrock') return ['You are already in the Bedrock Dimension. /dimension overworld takes you home. /summon bedrock_golem calls a golem.'];
      ctx.setDimension('bedrock');
      return ['Went to the Bedrock Dimension. Bedrock Golems live here: only Bedrock Armour and a Bedrock Blade can stand up to them.'];
    case 'difficulty': {
      const d = (parts[0] || '').toLowerCase();
      const name = { peaceful: 'Peaceful', easy: 'Easy', normal: 'Normal', hard: 'Hard' }[d];
      if (!name) return ['Usage: /difficulty peaceful|easy|normal|hard'];
      ctx.setDifficulty(name);
      return [`The difficulty is now ${name}`];
    }
    case 'xp':
    case 'experience': {
      const n = Math.floor(Number(parts[1]));
      if ((parts[0] || '').toLowerCase() !== 'add' || !(n > 0)) return ['Usage: /xp add <points>  or  /xp add <n> levels'];
      const levels = (parts[2] || '').toLowerCase().startsWith('level');
      ctx.addXp(Math.min(n, 100000), levels);
      return [levels ? `Gave ${n} levels` : `Gave ${n} experience points`];
    }
    case 'enchant': {
      const key = slug(parts[0] || '');
      if (!ENCHANTS[key]) return [`Usage: /enchant <name> [level]. Names: ${Object.keys(ENCHANTS).join(', ')}`];
      return [ctx.enchant(key, Math.max(1, Math.floor(Number(parts[1])) || 1))];
    }
    case 'character': {
      const name = ctx.setCharacter((parts[0] || '').toLowerCase());
      return [name ? `You are now ${name}` : 'Unknown character, or not allowed for your side. Use its id, like zeus or wolf.'];
    }
    case 'unlock': {
      const p = parts[0] || '';
      if (p === 'all') { ctx.unlockAll(); return ['Unlocked every power. Cheater! 😜']; }
      const key = Object.keys(POWERS).find(k => k.toLowerCase() === p.toLowerCase() || slug(POWERS[k].name) === slug(p));
      if (!key) return [`Unknown power. Try: ${Object.keys(POWERS).join(', ')}`];
      ctx.unlock(key);
      return [`Unlocked ${POWERS[key].name}`];
    }
    default:
      return [`Unknown command: /${cmd}. Type /help for the list.`];
  }
}
