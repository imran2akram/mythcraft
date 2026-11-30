// Mob definitions for the structures (villagers, golems, raiders, guardians...). Pure data, no imports, so mobs.js can
// spread it into MOBS and tests can read it. The behaviour lives in structmobs.js (the `sx` field names which kind).
// Parts are [width, height, depth, x, y, z, colour], origin at the feet, like the other mobs.
// `animal: true` here means "friendly to the player": powers, allies and Peaceful leave these alone, like farm animals.

const humanoid = (skin, shirt, pants, arm = skin) => [
  [0.5, 0.5, 0.5, 0, 1.7, 0, skin],
  [0.5, 0.75, 0.25, 0, 1.125, 0, shirt],
  [0.2, 0.75, 0.2, -0.35, 1.125, 0, arm],
  [0.2, 0.75, 0.2, 0.35, 1.125, 0, arm],
  [0.22, 0.75, 0.22, -0.13, 0.375, 0, pants],
  [0.22, 0.75, 0.22, 0.13, 0.375, 0, pants],
];

// A villager: big nose, a long robe in the colour of the job, arms crossed in front.
const villager = (robe, hat) => [
  [0.5, 0.5, 0.5, 0, 1.7, 0, 0xc49a6c], [0.12, 0.22, 0.12, 0, 1.62, 0.31, 0xa87a50],
  [0.62, 1.1, 0.4, 0, 0.95, 0, robe], [0.6, 0.2, 0.2, 0, 1.15, 0.22, robe],
  [0.12, 0.08, 0.04, -0.12, 1.75, 0.26, 0x2a5a2a], [0.12, 0.08, 0.04, 0.12, 1.75, 0.26, 0x2a5a2a],
  [0.2, 0.4, 0.22, -0.15, 0.2, 0, 0x4a3a28], [0.2, 0.4, 0.22, 0.15, 0.2, 0, 0x4a3a28],
  ...(hat ? [[0.56, 0.12, 0.56, 0, 1.98, 0, hat]] : []),
];
const JOBS = {
  farmer: [0x8a6a2a, 0xd8b84a], librarian: [0xf2f2f2, null], smith: [0x3a3a3a, null], fisher: [0x3a6fa8, null], cartographer: [0x7a4a9a, null],
};
const NPC = { animal: true, sx: 'villager', w: 0.6, h: 1.95, hp: 20, dmg: 0, speed: 1.7, jump: true };

export const STRUCT_MOB_DEFS = {
  // Villagers, one kind per job (the robe shows the job).
  ...Object.fromEntries(Object.entries(JOBS).map(([job, [robe, hat]]) => [`villager_${job}`,
    { ...NPC, name: job[0].toUpperCase() + job.slice(1), job, parts: villager(robe, hat) }])),
  wandering_trader: { ...NPC, sx: 'trader', name: 'Wandering Trader', job: 'trader', hp: 30, parts: villager(0x2a6ab0, 0xb03030) },

  iron_golem: { name: 'Iron Golem', animal: true, sx: 'golem', w: 1.4, h: 2.7, hp: 100, dmg: 0, speed: 2.6, jump: true, parts: [
    [1.2, 1.1, 0.7, 0, 1.9, 0, 0xd8d8d8], [0.6, 0.6, 0.6, 0, 2.65, 0.05, 0xd0d0d0], [0.14, 0.3, 0.14, 0, 2.55, 0.4, 0xb08a60],
    [0.14, 0.08, 0.05, -0.15, 2.72, 0.35, 0x401010], [0.14, 0.08, 0.05, 0.15, 2.72, 0.35, 0x401010],
    [0.4, 1.7, 0.4, -0.85, 1.65, 0, 0xc8c8c8], [0.4, 1.7, 0.4, 0.85, 1.65, 0, 0xc8c8c8],
    [0.5, 1.0, 0.5, -0.3, 0.5, 0, 0xb8b8b8], [0.5, 1.0, 0.5, 0.3, 0.5, 0, 0xb8b8b8],
    [0.3, 0.5, 0.05, 0.3, 1.9, 0.38, 0x5a8a3a]] },
  snow_golem: { name: 'Snow Golem', animal: true, sx: 'snowman', w: 0.7, h: 1.9, hp: 6, dmg: 0, speed: 1.4, jump: true, parts: [
    [0.8, 0.8, 0.8, 0, 0.4, 0, 0xf4f8fb], [0.6, 0.6, 0.6, 0, 1.1, 0, 0xf4f8fb], [0.5, 0.5, 0.5, 0, 1.65, 0, 0xe0821f],
    [0.3, 0.06, 0.02, 0, 1.6, 0.26, 0x3a1a02], [0.06, 0.06, 0.02, -0.12, 1.72, 0.26, 0x3a1a02], [0.06, 0.06, 0.02, 0.12, 1.72, 0.26, 0x3a1a02],
    [0.7, 0.06, 0.06, -0.55, 1.15, 0, 0x6b4a2b], [0.7, 0.06, 0.06, 0.55, 1.15, 0, 0x6b4a2b]] },

  // Raiders: they never spawn on their own (cityOnly keeps them out of the night spawner): outposts, mansions and raids make them.
  pillager: { name: 'Pillager', cityOnly: true, sx: 'raider', w: 0.6, h: 1.95, hp: 24, dmg: 4, speed: 2.4, jump: true,
    ranged: { range: 22, keep: 8, cd: 2.4, dmg: 4, speed: 16, size: 0.16, arrow: true }, parts: [
    ...humanoid(0x8a8a7a, 0x4a4a52, 0x3a3a42), [0.5, 0.1, 0.16, 0, 1.15, 0.3, 0x5a3a1a], [0.12, 0.12, 0.3, 0, 1.15, 0.45, 0x6a6a6a]] },
  pillager_captain: { name: 'Pillager Captain', cityOnly: true, sx: 'raider', captain: true, w: 0.6, h: 1.95, hp: 40, dmg: 4, speed: 2.5, jump: true,
    ranged: { range: 22, keep: 8, cd: 2, dmg: 4, speed: 16, size: 0.16, arrow: true }, parts: [
    ...humanoid(0x8a8a7a, 0x6a2a2a, 0x3a3a42), [0.5, 0.1, 0.16, 0, 1.15, 0.3, 0x5a3a1a],
    [0.06, 0.5, 0.06, 0, 2.2, 0, 0x4a3422], [0.4, 0.4, 0.04, 0, 2.3, -0.05, 0xc83a3a], [0.12, 0.12, 0.05, 0, 2.3, -0.08, 0xffffff]] },
  vindicator: { name: 'Vindicator', cityOnly: true, sx: 'raider', w: 0.6, h: 1.95, hp: 24, dmg: 6, speed: 3.0, jump: true, parts: [
    ...humanoid(0x8a8a7a, 0x3a5a4a, 0x3a3a42), [0.1, 0.6, 0.1, 0.4, 1.0, 0.3, 0x6a4a2a], [0.34, 0.2, 0.08, 0.45, 1.3, 0.3, 0xb8b8b8]] },
  evoker: { name: 'Evoker', cityOnly: true, sx: 'evoker', w: 0.6, h: 1.95, hp: 24, dmg: 0, speed: 2.2, jump: true,
    summon: { key: 'vex', cd: 9, n: 2, max: 4, range: 18 }, parts: [
    ...humanoid(0x8a8a7a, 0x3a3a3a, 0x3a3a3a), [0.7, 0.9, 0.35, 0, 0.9, 0, 0x3a3a3a], [0.5, 0.15, 0.5, 0, 2.0, 0, 0xe8d040]] },
  vex: { name: 'Vex', cityOnly: true, sx: 'vex', fly: true, w: 0.5, h: 0.8, hp: 6, dmg: 3, speed: 6, ttl: 30, parts: [
    [0.35, 0.5, 0.25, 0, 0.5, 0, 0x8aa8d8], [0.3, 0.3, 0.3, 0, 0.9, 0, 0x9ab8e8], [0.5, 0.04, 0.3, -0.4, 0.65, -0.1, 0xcfe0ff], [0.5, 0.04, 0.3, 0.4, 0.65, -0.1, 0xcfe0ff],
    [0.06, 0.06, 0.04, -0.07, 0.92, 0.16, 0xff4040], [0.06, 0.06, 0.04, 0.07, 0.92, 0.16, 0xff4040]] },

  // Guardians: spiky fish that guard ocean monuments. Their beam hurts from a distance; the elder one also slows your mining.
  guardian: { name: 'Guardian', cityOnly: true, sx: 'guardian', water: true, w: 0.9, h: 0.9, hp: 30, dmg: 2, speed: 2.8,
    beam: { range: 13, dmg: 4, charge: 1.8 }, parts: [
    [0.9, 0.9, 0.9, 0, 0.5, 0, 0x4a9a88], [0.3, 0.3, 0.12, 0, 0.5, 0.5, 0xf0f0f0], [0.12, 0.12, 0.05, 0, 0.5, 0.56, 0xd03030],
    [0.1, 0.4, 0.1, 0, 1.05, 0, 0xc8a060], [0.1, 0.4, 0.1, -0.5, 0.5, 0, 0xc8a060], [0.1, 0.4, 0.1, 0.5, 0.5, 0, 0xc8a060],
    [0.3, 0.3, 0.4, 0, 0.5, -0.65, 0x3a8a78]] },
  elder_guardian: { name: 'Elder Guardian', cityOnly: true, sx: 'guardian', elder: true, water: true, w: 1.9, h: 1.9, hp: 80, dmg: 3, speed: 2.2,
    beam: { range: 16, dmg: 6, charge: 2.2 }, parts: [
    [1.9, 1.9, 1.9, 0, 1.0, 0, 0xa89a8a], [0.6, 0.6, 0.2, 0, 1.0, 1.0, 0xf0f0f0], [0.24, 0.24, 0.1, 0, 1.0, 1.1, 0xd03030],
    [0.2, 0.7, 0.2, 0, 2.15, 0, 0xd8b070], [0.2, 0.7, 0.2, -1.0, 1.0, 0, 0xd8b070], [0.2, 0.7, 0.2, 1.0, 1.0, 0, 0xd8b070],
    [0.6, 0.6, 0.8, 0, 1.0, -1.3, 0x8a7a6a]] },
  cave_spider: { name: 'Cave Spider', cityOnly: true, w: 0.7, h: 0.5, hp: 12, dmg: 2, speed: 3.6, jump: true, parts: [
    [0.35, 0.3, 0.35, 0, 0.3, 0.3, 0x1a5a6a], [0.5, 0.35, 0.5, 0, 0.28, -0.2, 0x1a5a6a],
    [0.9, 0.05, 0.05, 0, 0.18, 0, 0x103a44], [0.05, 0.05, 0.8, -0.25, 0.18, 0, 0x103a44],
    [0.06, 0.06, 0.03, -0.08, 0.34, 0.5, 0xd02020], [0.06, 0.06, 0.03, 0.08, 0.34, 0.5, 0xd02020]] },
};
export const VILLAGER_KEYS = Object.keys(STRUCT_MOB_DEFS).filter(k => k.startsWith('villager_'));
export const villagerKey = job => `villager_${job}`;
