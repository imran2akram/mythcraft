// Character roster and powers. Pure data + a seeded generator, no DOM or three.js.

export const POWERS = {
  dash:      { name: 'Dash',       type: 'active',  desc: 'Burst forward. Press E.' },
  glide:     { name: 'Glide',      type: 'active',  desc: 'Hold E while falling to drift slowly.' },
  superJump: { name: 'Super Jump', type: 'active',  desc: 'Press E on the ground for a huge jump.' },
  flight:    { name: 'Flight',     type: 'active',  desc: 'Press E to toggle flying. Space up, Shift down.' },
  blast:     { name: 'Blast',      type: 'active',  desc: 'Press E to clear blocks in a radius around you.' },
  tunnel:    { name: 'Tunnel',     type: 'active',  desc: 'Press E to dig down two blocks.' },
  blink:     { name: 'Blink',      type: 'active',  desc: 'Press E to teleport forward through open space.' },
  fastMine:  { name: 'Fast Mine',  type: 'passive', desc: 'Breaking blocks takes a quarter of the time.' },
  speed:     { name: 'Swift',      type: 'passive', desc: 'Walk 50% faster.' },
};
export const POWER_KEYS = Object.keys(POWERS);

export const WORLDS = {
  overworld: { name: 'Overworld',       sky: 0x87bfff },
  sky:       { name: 'Sky Realm',       sky: 0xbfe3ff },
  deepSea:   { name: 'Deep Sea',        sky: 0x0b3b5c },
  underworld:{ name: 'Underworld',      sky: 0x2a0d0d },
  mythic:    { name: 'Mythic Jungle',   sky: 0x5ab36a },
  space:     { name: 'Space',           sky: 0x05060f },
  frozen:    { name: 'Frozen North',    sky: 0xd6ecf7 },
  desert:    { name: 'Desert Ruins',    sky: 0xf2c879 },
};
export const WORLD_KEYS = Object.keys(WORLDS);

// Hand-written base cast. Each has a fixed power and world.
const BASE = [
  { name: 'Firefighter',        group: 'Real life', world: 'overworld',  power: 'blast',     color: 0xd9412b },
  { name: 'Astronaut',          group: 'Real life', world: 'space',      power: 'flight',    color: 0xf0f0f0 },
  { name: 'Lifeguard',          group: 'Real life', world: 'deepSea',    power: 'speed',     color: 0xf5c400 },
  { name: 'Mountain Climber',   group: 'Real life', world: 'frozen',     power: 'superJump', color: 0x3d6fb6 },
  { name: 'Miner',              group: 'Real life', world: 'underworld', power: 'tunnel',    color: 0x7a6a58 },
  { name: 'Wolf',               group: 'Animal',    world: 'frozen',     power: 'dash',      color: 0x8c8c8c },
  { name: 'Eagle',              group: 'Animal',    world: 'sky',        power: 'glide',     color: 0x8a5a2b },
  { name: 'Dolphin',            group: 'Animal',    world: 'deepSea',    power: 'speed',     color: 0x6fa8dc },
  { name: 'Dragon',             group: 'Mythic',    world: 'underworld', power: 'flight',    color: 0xb02020 },
  { name: 'Phoenix',            group: 'Mythic',    world: 'sky',        power: 'blink',     color: 0xff7a1a },
  { name: 'Kitsune',            group: 'Mythic',    world: 'mythic',     power: 'blink',     color: 0xf08a4b },
  { name: 'Sphinx',             group: 'Mythic',    world: 'desert',     power: 'blast',     color: 0xd8b26a },
];

const ADJECTIVES = [
  'Swift', 'Silent', 'Golden', 'Iron', 'Crimson', 'Frost', 'Storm', 'Ember', 'Shadow', 'Coral',
  'Ancient', 'Lunar', 'Solar', 'Mossy', 'Thunder', 'Velvet', 'Ivory', 'Obsidian', 'Jade', 'Azure',
  'Wild', 'Brave', 'Clever', 'Gentle', 'Rusty', 'Misty', 'Hollow', 'Radiant', 'Feral', 'Cosmic',
  'Sandy', 'Tidal', 'Verdant', 'Ashen', 'Glacial', 'Brass', 'Rogue', 'Hidden', 'Mighty', 'Dusk',
];

const NOUNS = {
  'Real life': [
    'Chef', 'Pilot', 'Surgeon', 'Farmer', 'Sailor', 'Paramedic', 'Diver', 'Carpenter', 'Beekeeper', 'Glassblower',
    'Blacksmith', 'Lighthouse Keeper', 'Park Ranger', 'Welder', 'Cartographer', 'Bike Courier', 'Electrician', 'Violinist', 'Skater', 'Sprinter',
    'Night Nurse', 'Tow Truck Driver', 'Librarian', 'Roofer', 'Snowplough Driver', 'Potter', 'Gardener', 'Chimney Sweep', 'Fisher', 'Stonemason',
  ],
  'Animal': [
    'Fox', 'Otter', 'Falcon', 'Bear', 'Tiger', 'Octopus', 'Hawk', 'Stag', 'Owl', 'Panther',
    'Lynx', 'Raven', 'Seahorse', 'Gorilla', 'Moose', 'Penguin', 'Chameleon', 'Mantis', 'Beaver', 'Jaguar',
    'Hummingbird', 'Shark', 'Badger', 'Camel', 'Whale', 'Crab', 'Ibex', 'Squid', 'Elephant', 'Vulture',
  ],
  'Mythic': [
    'Griffin', 'Unicorn', 'Kraken', 'Wyvern', 'Banshee', 'Djinn', 'Yeti', 'Basilisk', 'Mermaid', 'Centaur',
    'Valkyrie', 'Golem', 'Pixie', 'Minotaur', 'Thunderbird', 'Naga', 'Chimera', 'Gargoyle', 'Selkie', 'Troll',
    'Oni', 'Harpy', 'Manticore', 'Wendigo', 'Roc', 'Cerberus', 'Leviathan', 'Pegasus', 'Sylph', 'Ifrit',
  ],
};

const GROUP_WORLDS = {
  'Real life': ['overworld', 'frozen', 'desert', 'deepSea', 'space'],
  'Animal':    ['overworld', 'mythic', 'frozen', 'desert', 'deepSea', 'sky'],
  'Mythic':    ['mythic', 'sky', 'underworld', 'desert', 'deepSea', 'space', 'frozen'],
};

// Small seeded PRNG so the roster is the same on every load.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

function hsl(h, s, l) {
  // returns 0xRRGGBB
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = x => Math.round(x * 255);
  return (to(f(0)) << 16) | (to(f(8)) << 8) | to(f(4));
}

function generate(count) {
  const r = rng(20260701);
  const used = new Set(BASE.map(c => c.name));
  const out = [];
  const groups = Object.keys(NOUNS);
  let guard = 0;
  while (out.length < count && guard++ < count * 50) {
    const group = pick(r, groups);
    const name = `${pick(r, ADJECTIVES)} ${pick(r, NOUNS[group])}`;
    if (used.has(name)) continue;
    used.add(name);
    out.push({
      name,
      group,
      world: pick(r, GROUP_WORLDS[group]),
      power: pick(r, POWER_KEYS),
      color: hsl(Math.floor(r() * 360), 55 + Math.floor(r() * 30), 40 + Math.floor(r() * 20)),
    });
  }
  return out;
}

export const CHARACTERS = [...BASE, ...generate(1000 - BASE.length)].map((c, i) => ({ id: i, ...c }));
