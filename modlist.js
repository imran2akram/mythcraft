// The mods you can buy in the coin shop: 11 content packs and 55 small rule mods (the 34 first mods in mods.js are free).
// Together with those that makes exactly 100. Original ideas and names. No imports, so tests can load it alone.
// A rule mod only sets modifiers (see DEFAULTS in mods.js). A content pack sets none: its blocks and items exist in the
// registry always, but the recipes and the things it does (gem drops, 3 x 3 mining, the map...) only work while it is on.
// price = coins in the shop (the shop is on the B screen).

// Ids of the content packs: modpacks.js and the recipes use these.
export const PACK = {
  MEGA_TOOLS: 'mega_tools', MORE_ORES: 'more_ores', BACKPACKS: 'backpacks', MINI_MAP: 'mini_map',
  TELEPORT_STONES: 'teleport_stones', COOKING_PLUS: 'cooking_plus', BETTER_ANIMALS: 'better_animals',
  MAGIC_PACK: 'magic_pack', PET_PACK: 'pet_pack', BIOME_PACK: 'biome_pack', TECH_PACK: 'tech_pack',
};

export const PACKS = [
  { id: PACK.MEGA_TOOLS, name: 'Mega Tools', price: 250, desc: 'Craft the Mega Hammer (mines a 3 x 3 square of stone) and the Excavator (digs a 3 x 3 square of dirt and sand).' },
  { id: PACK.MORE_ORES, name: 'More Ores', price: 300, desc: 'Rubies, Sapphires and Topaz hide in stone and deepslate. Craft gem pickaxes and swords from them.' },
  { id: PACK.BACKPACKS, name: 'Backpacks', price: 180, desc: 'Craft a Backpack: right-click it to open 27 more slots that go wherever you go.' },
  { id: PACK.MINI_MAP, name: 'Mini-map', price: 120, desc: 'A small map in the corner of the screen shows the land around you and where you are looking.' },
  { id: PACK.TELEPORT_STONES, name: 'Teleport Stones', price: 200, desc: 'Craft Teleport Stones and put them down. Right-click one to jump to the next stone you placed.' },
  { id: PACK.COOKING_PLUS, name: 'Cooking Plus', price: 150, desc: 'Cook Pizza, Hearty Stew, Apple Pie and Honey Cookies. They fill you up more than plain food.' },
  { id: PACK.BETTER_ANIMALS, name: 'Better Animals', price: 160, desc: 'Farm animals can be born golden, pink, spotted or rainbow. Look out for the rare ones!' },
  { id: PACK.MAGIC_PACK, name: 'Magic Pack', price: 280, desc: 'Three more wands: Lightning, Leap and Sun. Craft them from Magic Crystals.' },
  { id: PACK.PET_PACK, name: 'Pet Pack', price: 170, desc: 'Pet Treats help taming and heal pets. A Pet Whistle calls all your pets to you.' },
  { id: PACK.BIOME_PACK, name: 'Biome Pack', price: 220, desc: 'Plant Candy, Crystal or Frost Seeds on the ground to grow a little patch of a new biome.' },
  { id: PACK.TECH_PACK, name: 'Tech Pack', price: 350, desc: 'Solar Panels, Batteries and the Electric Furnace, which smelts with no fuel while it has power.' },
];

// [id, name, category, price, description, modifiers]
const R = [
  // Player
  ['mega_jump', 'Mega Jump', 'Player', 40, 'Jump more than four blocks high.', { jumpMul: 2.5 }],
  ['sprint_king', 'Sprint King', 'Player', 50, 'Sprinting is two and a half times faster.', { sprintMul: 2.5 }],
  ['snail_pace', 'Snail Pace', 'Player', 10, 'You walk at half speed. A challenge!', { walkMul: 0.5 }],
  ['thick_skin', 'Thick Skin', 'Player', 30, 'You take a quarter less damage.', { takeMul: 0.75 }],
  ['paper_skin', 'Paper Skin', 'Player', 15, 'You take half as much damage again. Careful!', { takeMul: 1.5 }],
  ['hammer_fists', 'Hammer Fists', 'Player', 30, 'You hit one and a half times as hard.', { hitMul: 1.5 }],
  ['feather_fists', 'Feather Fists', 'Player', 15, 'Your hits are only half as strong.', { hitMul: 0.5 }],
  ['eagle_eyes', 'Eagle Eyes', 'Player', 25, 'A wider view of the world.', { fovMul: 1.3 }],
  ['zoom_eyes', 'Zoom Eyes', 'Player', 25, 'Everything looks closer.', { fovMul: 0.7 }],
  ['mini_hero', 'Mini Hero', 'Player', 20, 'You are three quarters of your size.', { playerScale: 0.75 }],
  ['titan_me', 'Titan Me', 'Player', 70, 'You are twice as tall and reach a lot further.', { playerScale: 2, reachMul: 1.6 }],
  ['slow_stomach', 'Slow Stomach', 'Player', 25, 'The hunger bar goes down much more slowly.', { hungerMul: 0.4 }],
  ['brainy', 'Brainy', 'Player', 60, 'You earn twice the experience.', { xpMul: 2 }],
  ['reach_master', 'Reach Master', 'Player', 25, 'Reach one and a half times as far.', { reachMul: 1.5 }],
  // Monsters
  ['slow_mo_monsters', 'Slow-Mo Monsters', 'Monsters', 30, 'Monsters move in slow motion.', { mobSpeed: 0.4 }],
  ['zoomy_monsters', 'Zoomy Monsters', 'Monsters', 40, 'Monsters run almost twice as fast.', { mobSpeed: 1.7 }],
  ['sleepy_monsters', 'Sleepy Monsters', 'Monsters', 45, 'Monsters are very, very slow.', { mobSpeed: 0.2 }],
  ['gentle_monsters', 'Gentle Monsters', 'Monsters', 25, 'Monsters hit half as hard.', { dmgMul: 0.5 }],
  ['brutal_monsters', 'Brutal Monsters', 'Monsters', 20, 'Monsters hit twice as hard.', { dmgMul: 2 }],
  ['tiny_horde', 'Tiny Horde', 'Monsters', 40, 'Lots of tiny monsters.', { mobScale: 0.6, capMul: 2.5 }],
  ['quiet_nights', 'Quiet Nights', 'Monsters', 30, 'Fewer monsters come out.', { capMul: 0.4 }],
  ['no_monsters', 'No Monsters', 'Monsters', 80, 'No monsters at all.', { capMul: 0 }],
  ['mega_horde', 'Mega Horde', 'Monsters', 20, 'Three times as many monsters.', { capMul: 3 }],
  ['big_heads', 'Big Heads', 'Monsters', 35, 'Monsters and animals have huge heads.', { bigHeads: true }],
  ['hyper_giants', 'Hyper Giants', 'Monsters', 60, 'Monsters are three times as big and hit harder.', { mobScale: 3, dmgMul: 1.5 }],
  // World
  ['slow_day', 'Slow Day', 'World', 25, 'Days and nights last more than twice as long.', { dayMul: 0.4 }],
  ['time_warp', 'Time Warp', 'World', 25, 'Days and nights go five times faster.', { dayMul: 5 }],
  ['heavy_world', 'Heavy World', 'World', 15, 'Gravity is stronger. Jumps are short.', { gravityMul: 1.6 }],
  ['floaty_world', 'Floaty World', 'World', 40, 'Almost no gravity. You float down very slowly.', { gravityMul: 0.15 }],
  ['glow_nights', 'Glow Nights', 'World', 30, 'Nights are almost as bright as the day.', { nightLight: 1 }],
  ['ice_skater', 'Ice Skater', 'World', 35, 'Slippery ground and a little more speed.', { slippery: true, walkMul: 1.4 }],
  ['bounce_castle', 'Bounce Castle', 'World', 35, 'Bouncy landings and bigger jumps.', { bouncy: true, jumpMul: 1.3 }],
  ['always_rain', 'Always Rain', 'World', 30, 'It never stops raining.', { weatherRain: true }],
  ['snow_globe', 'Snow Globe', 'World', 30, 'It snows all the time.', { weatherSnow: true }],
  ['thunder_world', 'Thunder World', 'World', 45, 'A thunderstorm that never ends.', { weatherStorm: true }],
  ['twilight', 'Twilight', 'World', 40, 'Always night, but a soft glow lights the land.', { alwaysNight: true, nightLight: 0.8 }],
  // Cheats
  ['triple_ores', 'Triple Ores', 'Cheats', 70, 'Ore blocks drop three times as much.', { oreMul: 3 }],
  ['ore_flood', 'Ore Flood', 'Cheats', 120, 'Ore blocks drop five times as much.', { oreMul: 5 }],
  ['treasure_lord', 'Treasure Lord', 'Cheats', 80, 'Chests hold three times the loot.', { lootMul: 3 }],
  ['lightning_hands', 'Lightning Hands', 'Cheats', 90, 'Mining is five times faster.', { mineMul: 5 }],
  ['mighty_mouse', 'Mighty Mouse', 'Cheats', 100, 'You are tiny, but you hit three times as hard.', { playerScale: 0.5, hitMul: 3 }],
  ['fortune_cookie', 'Fortune Cookie', 'Cheats', 90, 'Twice the ore and twice the chest loot.', { oreMul: 2, lootMul: 2 }],
  ['creative_mining', 'Creative Mining', 'Cheats', 150, 'Blocks break almost at once.', { mineMul: 10 }],
  // Silly
  ['chicken_rain', 'Chicken Rain', 'Silly', 60, 'It rains chickens! Catch one by walking into it for a Feather.', { chickenRain: true }],
  ['upside_down_camera', 'Upside-Down Camera', 'Silly', 20, 'The whole world is upside down.', { upsideDown: true }],
  ['mirror_world', 'Mirror World', 'Silly', 20, 'The picture is flipped left to right.', { mirror: true }],
  ['dizzy_world', 'Dizzy World', 'Silly', 25, 'The camera sways like a boat.', { dizzy: true }],
  ['rainbow_trails', 'Rainbow Trails', 'Silly', 40, 'You leave a trail of rainbow sparkles behind you.', { rainbowTrail: true }],
  ['floaty_items', 'Floaty Items', 'Silly', 35, 'Dropped items float up and bob in the air.', { floatyItems: true }],
  ['retro_grey', 'Retro Grey', 'Silly', 15, 'Everything is black and white.', { filterGrey: true }],
  ['sepia_dream', 'Sepia Dream', 'Silly', 15, 'An old brown photograph.', { filterSepia: true }],
  ['neon_glow', 'Neon Glow', 'Silly', 20, 'Super bright, super colourful.', { filterNeon: true }],
  ['inverted_colours', 'Inverted Colours', 'Silly', 20, 'The colours are all swapped.', { filterInvert: true }],
  ['dreamy_blur', 'Dreamy Blur', 'Silly', 15, 'A soft, fuzzy dream.', { filterBlur: true }],
  ['fish_eye', 'Fish Eye', 'Silly', 20, 'A very, very wide view.', { fovMul: 1.8 }],
];

export const RULE_MODS = R.map(([id, name, cat, price, desc, mods]) => ({ id, name, cat, price, desc, mods }));
export const PACK_MODS = PACKS.map(p => ({ id: p.id, name: p.name, cat: 'Packs', price: p.price, desc: p.desc, mods: {}, pack: true }));
export const STORE_MODS = [...PACK_MODS, ...RULE_MODS];
