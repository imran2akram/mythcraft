import * as THREE from 'three';
import { florenceReady, FLORENCE_SAY, FLORENCE_CHAT, FLORENCE_SHOWN } from './florence.js';
import { getBlock, isSolid, moveBody, surfaceY, SEA, collidesBox, standableAt, biomeAt, BIOME, worldSeed } from './world.js';
import { fxSpawn } from './fx.js';
import { B } from './blocks.js';
import { shulkerStep, updateShulkerBullets, clearShulkerBullets } from './shulker.js';
import { HYDRA, newHydraHeads, hydraHit, hydraTick, hydraBite } from './bosses.js';
import { LEGEND_MOBS, legendStep, splitKinds } from './legendmobs.js';
import { STRUCT_MOB_DEFS } from './structmobdefs.js';
import { BEDROCK_MOBS, golemStep, golemSpawnSpot } from './bedrockmob.js';      // the Bedrock Golem of the Bedrock Dimension (bedrockmob.js)
import { MOBS2, mob2Step, pickMob2, creakingZone, partyNear, phantomCap } from './mobs2.js';
import * as RS from './realsword.js';             // Real Sword Fighting: body parts of humanoid mobs (realsword.js)
import { popLimb, woundHeart } from './limbfx.js';
import * as ZC from './zombiecurse.js';       // Zombie Curse: monsters ignore a zombie player (zombiecurse.js)
import * as PandaPlay from './pandaplay.js';       // pandas sneeze and play with bamboo (pandaplay.js)

// Model parts: [width, height, depth, x, y, z, color]. Origin is the feet.
function humanoid(skin, shirt, pants, arm = skin) {
  return [
    [0.5, 0.5, 0.5, 0, 1.7, 0, skin],
    [0.5, 0.75, 0.25, 0, 1.125, 0, shirt],
    [0.2, 0.75, 0.2, -0.35, 1.125, 0, arm],
    [0.2, 0.75, 0.2, 0.35, 1.125, 0, arm],
    [0.22, 0.75, 0.22, -0.13, 0.375, 0, pants],
    [0.22, 0.75, 0.22, 0.13, 0.375, 0, pants],
  ];
}

export const MOBS = {
  ...STRUCT_MOB_DEFS,                      // villagers, golems, raiders, guardians... (structmobdefs.js, behaviour in structmobs.js)
  // Ordinary monsters
  zombie:    { name: 'Zombie',    w: 0.6, h: 1.95, hp: 20, dmg: 3, speed: 2.3, jump: true, parts: humanoid(0x5b8f3a, 0x2f7fa8, 0x3b3f8a) },
  skeleton:  { name: 'Skeleton',  w: 0.6, h: 1.95, hp: 20, dmg: 3, speed: 2.5, jump: true, bow: { range: 15, keep: 6, cd: 2.4, dmg: 3, speed: 18 }, parts: humanoid(0xd9d9d9, 0xd0d0d0, 0xc8c8c8, 0xd9d9d9) },
  spider:    { name: 'Spider',    w: 1.2, h: 0.9,  hp: 16, dmg: 2, speed: 3.2, jump: true, parts: [
    [0.6, 0.5, 0.6, 0, 0.5, 0.6, 0x2b2b2b], [0.9, 0.6, 0.8, 0, 0.45, -0.3, 0x2b2b2b],
    [1.6, 0.08, 0.08, 0, 0.3, 0, 0x1a1a1a], [0.08, 0.08, 1.4, -0.4, 0.3, 0, 0x1a1a1a]] },
  creeper:   { name: 'Creeper',   w: 0.6, h: 1.7,  hp: 20, dmg: 0, speed: 2.2, jump: true, creeper: true, parts: [
    [0.6, 1.2, 0.4, 0, 0.9, 0, 0x4caf50], [0.6, 0.6, 0.6, 0, 1.5, 0, 0x5fc962],
    [0.3, 0.4, 0.3, -0.15, 0.2, 0.15, 0x2f7a32], [0.3, 0.4, 0.3, 0.15, 0.2, 0.15, 0x2f7a32],
    [0.3, 0.4, 0.3, -0.15, 0.2, -0.15, 0x2f7a32], [0.3, 0.4, 0.3, 0.15, 0.2, -0.15, 0x2f7a32]] },
  slime:     { name: 'Slime',     w: 1.0, h: 1.0,  hp: 10, dmg: 2, speed: 2.0, jump: true, parts: [
    [1, 1, 1, 0, 0.5, 0, 0x7ed957]] },
  enderman:  { name: 'Enderman',  w: 0.6, h: 2.9,  hp: 40, dmg: 7, speed: 4.5, jump: true, parts: [
    [0.5, 0.5, 0.5, 0, 2.6, 0, 0x111111], [0.5, 0.9, 0.25, 0, 1.85, 0, 0x151515],
    [0.15, 1.4, 0.15, -0.35, 1.7, 0, 0x111111], [0.15, 1.4, 0.15, 0.35, 1.7, 0, 0x111111],
    [0.2, 1.3, 0.2, -0.12, 0.65, 0, 0x111111], [0.2, 1.3, 0.2, 0.12, 0.65, 0, 0x111111],
    [0.08, 0.08, 0.08, 0.1, 2.65, 0.26, 0xc35cff]] },

  // Farm animals: they wander, run away for a few seconds when hit, and drop food. They spawn on grass by day.
  // (`animal` mobs are never counted as monsters: powers, allies and Peaceful leave them alone.)
  cow:     { name: 'Florence',     animal: true, w: 0.9, h: 1.4, hp: 10, speed: 1.5, jump: true, parts: [
    [0.8, 0.7, 1.3, 0, 0.95, 0, 0x4a3226], [0.4, 0.3, 0.02, -0.2, 1.1, 0.66, 0xf0f0f0], [0.3, 0.4, 0.02, 0.41, 1.0, -0.1, 0xf0f0f0],
    [0.6, 0.55, 0.5, 0, 1.2, 0.85, 0x5a3e30], [0.32, 0.2, 0.1, 0, 1.1, 1.12, 0xd8b8a0],
    [0.08, 0.2, 0.08, -0.25, 1.55, 0.85, 0xe8e0c0], [0.08, 0.2, 0.08, 0.25, 1.55, 0.85, 0xe8e0c0],
    [0.2, 0.6, 0.2, -0.25, 0.3, 0.45, 0x3a2820], [0.2, 0.6, 0.2, 0.25, 0.3, 0.45, 0x3a2820],
    [0.2, 0.6, 0.2, -0.25, 0.3, -0.45, 0x3a2820], [0.2, 0.6, 0.2, 0.25, 0.3, -0.45, 0x3a2820]] },
  pig:     { name: 'Pig',     animal: true, w: 0.8, h: 0.9, hp: 10, speed: 1.6, jump: true, parts: [
    [0.7, 0.55, 0.95, 0, 0.62, 0, 0xf0a0a8], [0.5, 0.45, 0.45, 0, 0.72, 0.65, 0xf4aab0],
    [0.26, 0.18, 0.1, 0, 0.66, 0.92, 0xe07a88], [0.05, 0.05, 0.02, -0.12, 0.8, 0.88, 0x222222], [0.05, 0.05, 0.02, 0.12, 0.8, 0.88, 0x222222],
    [0.18, 0.35, 0.18, -0.22, 0.17, 0.3, 0xe090a0], [0.18, 0.35, 0.18, 0.22, 0.17, 0.3, 0xe090a0],
    [0.18, 0.35, 0.18, -0.22, 0.17, -0.3, 0xe090a0], [0.18, 0.35, 0.18, 0.22, 0.17, -0.3, 0xe090a0]] },
  sheep:   { name: 'Sheep',   animal: true, w: 0.9, h: 1.3, hp: 8, speed: 1.6, jump: true, parts: [
    [0.85, 0.75, 1.15, 0, 0.95, 0, 0xf2f2f2], [0.42, 0.45, 0.45, 0, 1.1, 0.72, 0xd8cbb8], [0.46, 0.2, 0.3, 0, 1.38, 0.66, 0xf2f2f2],
    [0.07, 0.07, 0.02, -0.1, 1.15, 0.95, 0x222222], [0.07, 0.07, 0.02, 0.1, 1.15, 0.95, 0x222222],
    [0.18, 0.55, 0.18, -0.22, 0.27, 0.4, 0xd8cbb8], [0.18, 0.55, 0.18, 0.22, 0.27, 0.4, 0xd8cbb8],
    [0.18, 0.55, 0.18, -0.22, 0.27, -0.4, 0xd8cbb8], [0.18, 0.55, 0.18, 0.22, 0.27, -0.4, 0xd8cbb8]] },
  chicken: { name: 'Chicken', animal: true, w: 0.45, h: 0.75, hp: 4, speed: 1.8, jump: true, parts: [
    [0.35, 0.4, 0.5, 0, 0.45, 0, 0xf8f8f8], [0.22, 0.3, 0.2, 0, 0.75, 0.3, 0xf8f8f8],
    [0.1, 0.08, 0.14, 0, 0.72, 0.46, 0xf5a623], [0.06, 0.1, 0.12, 0, 0.93, 0.3, 0xd62b2b], [0.06, 0.1, 0.06, 0, 0.66, 0.42, 0xd62b2b],
    [0.05, 0.25, 0.35, -0.2, 0.5, 0, 0xe8e8e8], [0.05, 0.25, 0.35, 0.2, 0.5, 0, 0xe8e8e8],
    [0.04, 0.25, 0.04, -0.08, 0.125, 0, 0xf5a623], [0.04, 0.25, 0.04, 0.08, 0.125, 0, 0xf5a623]] },

  // Mythic monsters
  dragon:    { name: 'Dragon',    w: 3, h: 2.2, hp: 80, dmg: 6, speed: 5, fly: true, parts: [
    [2.4, 1.2, 1.2, 0, 1.1, 0, 0xb3261e], [0.8, 0.7, 0.7, 0, 1.4, 1.3, 0xc9372c],
    [3, 0.1, 1.4, -1.7, 1.5, 0, 0x8b1a14], [3, 0.1, 1.4, 1.7, 1.5, 0, 0x8b1a14],
    [1.2, 0.3, 0.3, 0, 1, -1.5, 0xb3261e]] },
  griffin:   { name: 'Griffin',   w: 2, h: 1.6, hp: 50, dmg: 5, speed: 6, fly: true, parts: [
    [1.4, 0.8, 0.8, 0, 1.0, 0, 0xb88a3b], [0.6, 0.6, 0.6, 0, 1.4, 0.6, 0xefe6d0],
    [2.6, 0.1, 1, -1.5, 1.3, 0, 0xf2d26b], [2.6, 0.1, 1, 1.5, 1.3, 0, 0xf2d26b],
    [0.6, 0.2, 0.4, 0, 0.9, -0.8, 0x8a6a2b]] },
  phoenix:   { name: 'Phoenix',   w: 1.5, h: 1.5, hp: 40, dmg: 4, speed: 6, fly: true, parts: [
    [0.8, 0.7, 0.7, 0, 1.0, 0, 0xff7a1a], [2.4, 0.1, 0.8, -1.2, 1.2, 0, 0xffc040],
    [2.4, 0.1, 0.8, 1.2, 1.2, 0, 0xffc040], [0.4, 0.8, 0.2, 0, 0.9, -0.6, 0xd63a00]] },
  hydra:     { name: 'Hydra',     w: 2.6, h: 2.4, hp: 90, dmg: 8, speed: 2.2, jump: true, parts: [
    [2.2, 1.2, 1.6, 0, 0.9, 0, 0x2e6b2e], [0.6, 0.6, 0.6, -0.7, 2, 0.5, 0x3f8f3f],
    [0.6, 0.6, 0.6, 0, 2.2, 0.6, 0x3f8f3f], [0.6, 0.6, 0.6, 0.7, 2, 0.5, 0x3f8f3f]] },
  kraken:    { name: 'Kraken',    w: 2, h: 1, hp: 60, dmg: 6, speed: 3, water: true, parts: [
    [1.6, 0.9, 1.6, 0, 0.5, 0, 0x6a2a8a], [0.2, 0.2, 1.2, -0.8, 0.2, -0.8, 0x4b1f63],
    [0.2, 0.2, 1.2, 0.8, 0.2, -0.8, 0x4b1f63], [0.2, 0.2, 1.2, -0.8, 0.2, 0.8, 0x4b1f63],
    [0.2, 0.2, 1.2, 0.8, 0.2, 0.8, 0x4b1f63]] },
  basilisk:  { name: 'Basilisk',  w: 1.4, h: 1, hp: 40, dmg: 5, speed: 3.5, jump: true, parts: [
    [1.4, 0.8, 2.2, 0, 0.5, 0, 0x9aa83a], [0.9, 0.6, 0.8, 0, 0.7, 1.3, 0x7d8a2a],
    [0.4, 0.3, 1.2, 0, 0.25, -1.6, 0x7d8a2a]] },
  wendigo:   { name: 'Wendigo',   w: 0.9, h: 2.8, hp: 70, dmg: 9, speed: 4.2, jump: true, parts: humanoid(0x7a6a58, 0x5b4a3a, 0x4a3a2a) },

  // The Panda: lives in Bamboo Jungles, never hurts anyone. It munches bamboo and sometimes rolls about.
  panda: { name: 'Panda', passive: true, w: 1.0, h: 1.1, hp: 20, dmg: 0, speed: 1.6, jump: true, parts: [
    [0.9, 0.7, 1.1, 0, 0.65, -0.1, 0xf4f4f4], [0.95, 0.35, 0.4, 0, 0.7, 0.3, 0x1a1a1a],
    [0.65, 0.55, 0.55, 0, 0.9, 0.65, 0xf8f8f8],
    [0.18, 0.18, 0.1, -0.27, 1.22, 0.6, 0x1a1a1a], [0.18, 0.18, 0.1, 0.27, 1.22, 0.6, 0x1a1a1a],
    [0.16, 0.14, 0.04, -0.17, 0.95, 0.94, 0x1a1a1a], [0.16, 0.14, 0.04, 0.17, 0.95, 0.94, 0x1a1a1a],
    [0.2, 0.14, 0.05, 0, 0.82, 0.95, 0x1a1a1a],
    [0.26, 0.45, 0.26, -0.3, 0.22, 0.4, 0x1a1a1a], [0.26, 0.45, 0.26, 0.3, 0.22, 0.4, 0x1a1a1a],
    [0.26, 0.45, 0.26, -0.3, 0.22, -0.5, 0x1a1a1a], [0.26, 0.45, 0.26, 0.3, 0.22, -0.5, 0x1a1a1a]] },

  // The Robot Hunter: chases players in Manhunt when nobody is a hunter. Never spawns on its own.
  // The AI Hunter: chases players in Manhunt when nobody is a hunter, like another player would. Never spawns on its own.
  robot_hunter: { name: 'AI Hunter', hunter: true, tag: 'AI Hunter', w: 0.6, h: 1.95, hp: 60, dmg: 4, speed: 5.2, jump: true,
    parts: [...humanoid(0xd9a477, 0xb3261e, 0x3a3a8a), [0.52, 0.12, 0.52, 0, 1.97, 0, 0x4a2f1d]] },

  // The Warden: lives in ancient cities and never spawns on its own. Slow, tall and very strong.
  warden: { name: 'Warden', cityOnly: true, w: 1.1, h: 3.3, hp: 500, dmg: 14, speed: 3.2, jump: true, parts: [
    [0.45, 1.2, 0.45, -0.3, 0.6, 0, 0x0b2e34], [0.45, 1.2, 0.45, 0.3, 0.6, 0, 0x0b2e34],
    [1.2, 1.3, 0.7, 0, 1.85, 0, 0x0e3b42], [0.55, 0.45, 0.1, 0, 1.95, 0.4, 0x5ff5e0],
    [1.2, 0.8, 0.85, 0, 2.9, 0, 0x14505a], [0.2, 0.12, 0.05, -0.28, 2.95, 0.44, 0x9ffff0],
    [0.2, 0.12, 0.05, 0.28, 2.95, 0.44, 0x9ffff0],
    [0.4, 1.9, 0.4, -0.85, 1.65, 0, 0x0b2e34], [0.4, 1.9, 0.4, 0.85, 1.65, 0, 0x0b2e34],
    [0.3, 0.3, 0.3, -0.5, 3.4, 0, 0x1f6f78], [0.3, 0.3, 0.3, 0.5, 3.4, 0, 0x1f6f78]] },

  // The Minotaur: guards the middle of the Labyrinth and never spawns on its own (same flag as the Warden).
  minotaur: { name: 'Minotaur', cityOnly: true, w: 1.1, h: 2.9, hp: 220, dmg: 10, speed: 3.8, jump: true, parts: [
    [0.4, 1.2, 0.4, -0.28, 0.6, 0, 0x4a2c18], [0.4, 1.2, 0.4, 0.28, 0.6, 0, 0x4a2c18],
    [1.2, 1.2, 0.7, 0, 1.8, 0, 0x6b4428], [0.5, 0.35, 0.72, 0, 1.2, 0, 0xb33a3a],
    [0.35, 1.3, 0.35, -0.8, 1.7, 0, 0x6b4428], [0.35, 1.3, 0.35, 0.8, 1.7, 0, 0x6b4428],
    [0.75, 0.7, 0.7, 0, 2.55, 0.05, 0x4a2c18], [0.4, 0.3, 0.3, 0, 2.45, 0.45, 0xd0a080],
    [0.12, 0.12, 0.05, -0.2, 2.65, 0.4, 0xffe060], [0.12, 0.12, 0.05, 0.2, 2.65, 0.4, 0xffe060],
    [0.55, 0.13, 0.13, -0.5, 2.95, 0, 0xf0e8d0], [0.55, 0.13, 0.13, 0.5, 2.95, 0, 0xf0e8d0],
    [0.13, 0.4, 0.13, -0.75, 3.15, 0, 0xf0e8d0], [0.13, 0.4, 0.13, 0.75, 3.15, 0, 0xf0e8d0]] },

  // Nether monsters: they only spawn in the Nether. Fireballs (blaze, ghast) come from `ranged`;
  // `keep` is how close they come before hovering and shooting.
  blaze:     { name: 'Blaze',     nether: true, w: 0.7, h: 1.9, hp: 20, dmg: 3, speed: 3.5, fly: true, collide: true,
    ranged: { range: 24, keep: 7, cd: 2.4, dmg: 5, speed: 12, size: 0.35 }, parts: [
    [0.5, 0.5, 0.5, 0, 1.65, 0, 0xf2c14e], [0.3, 0.55, 0.3, 0, 1.05, 0, 0xf5a623],
    [0.12, 0.6, 0.12, -0.35, 1.1, 0, 0xe08a1e], [0.12, 0.6, 0.12, 0.35, 1.1, 0, 0xe08a1e],
    [0.12, 0.6, 0.12, 0, 1.1, -0.35, 0xe08a1e], [0.12, 0.6, 0.12, 0, 1.1, 0.35, 0xe08a1e],
    [0.12, 0.5, 0.12, -0.25, 0.4, -0.25, 0xe08a1e], [0.12, 0.5, 0.12, 0.25, 0.4, 0.25, 0xe08a1e],
    [0.1, 0.1, 0.05, -0.12, 1.7, 0.26, 0x4a2a00], [0.1, 0.1, 0.05, 0.12, 1.7, 0.26, 0x4a2a00]] },
  piglin:    { name: 'Piglin',    nether: true, neutral: true, w: 0.6, h: 1.95, hp: 16, dmg: 4, speed: 3.2, jump: true, parts: [
    ...humanoid(0xe9b872, 0xffd23f, 0xc9961a), [0.28, 0.2, 0.15, 0, 1.62, 0.3, 0xc98a5a],
    [0.1, 0.18, 0.1, -0.3, 1.78, 0, 0xe9b872], [0.1, 0.18, 0.1, 0.3, 1.78, 0, 0xe9b872]] },
  magma_cube: { name: 'Magma Cube', nether: true, hop: true, w: 1.0, h: 1.0, hp: 12, dmg: 3, speed: 3.6, jump: true, parts: [
    [1, 1, 1, 0, 0.5, 0, 0x8f2a0c], [0.7, 0.2, 1.04, 0, 0.55, 0, 0xffa020], [0.2, 0.2, 0.05, -0.2, 0.7, 0.52, 0x2a0a00],
    [0.2, 0.2, 0.05, 0.2, 0.7, 0.52, 0x2a0a00]] },
  ghast:     { name: 'Ghast',     nether: true, w: 4, h: 4, hp: 10, dmg: 0, speed: 2.4, fly: true, collide: true,
    ranged: { range: 40, keep: 16, cd: 4, dmg: 12, speed: 8, size: 1, big: true }, parts: [
    [4, 3.2, 4, 0, 2.4, 0, 0xf2f2f2], [0.8, 0.5, 0.1, -0.9, 2.5, 2.02, 0x555555], [0.8, 0.5, 0.1, 0.9, 2.5, 2.02, 0x555555],
    [1.2, 0.5, 0.1, 0, 1.6, 2.02, 0x777777],
    [0.4, 1.4, 0.4, -1.2, 0.7, -1.2, 0xdcdcdc], [0.4, 1.4, 0.4, 1.2, 0.7, -1.2, 0xdcdcdc], [0.4, 1.4, 0.4, 0, 0.7, 0, 0xdcdcdc],
    [0.4, 1.4, 0.4, -1.2, 0.7, 1.2, 0xdcdcdc], [0.4, 1.4, 0.4, 1.2, 0.7, 1.2, 0xdcdcdc]] },

  // The End Crystal: sits on top of an obsidian pillar in the End. It never moves, and heals the Ender Dragon
  // for as long as it is alive. One hit breaks it, with a small explosion.
  end_crystal: { name: 'End Crystal', endOnly: true, crystal: true, w: 1, h: 1.6, hp: 1, dmg: 0, speed: 0, parts: [
    [0.9, 0.2, 0.9, 0, 0.1, 0, 0x2a2a3a], [0.7, 0.7, 0.7, 0, 0.9, 0, 0xff7be8], [0.35, 0.35, 0.35, 0, 0.9, 0, 0xffffff],
    [0.9, 0.12, 0.12, 0, 0.9, 0, 0xc8a0ff], [0.12, 0.12, 0.9, 0, 0.9, 0, 0xc8a0ff]] },

  // The Shulker: sits in a niche in an End City wall, never moves, and shoots slow bullets that make you float (shulker.js).
  shulker: { name: 'Shulker', cityOnly: true, shulker: true, w: 0.9, h: 0.9, hp: 30, dmg: 0, speed: 0, parts: [
    [0.9, 0.55, 0.9, 0, 0.275, 0, 0x7e4f8a], [0.9, 0.4, 0.9, 0, 0.75, 0, 0x9b6ba6], [0.3, 0.3, 0.12, 0, 0.45, 0.42, 0xf0e0ff]] },

  // Bosses: never spawn on their own. Summon them at an End Altar or a Wither Altar.
  ender_dragon: { name: 'Ender Dragon', boss: true, w: 4, h: 3, hp: 400, dmg: 10, speed: 7, fly: true, parts: [
    [3.6, 1.6, 1.6, 0, 1.5, 0, 0x1a1a1f], [1.2, 1, 1, 0, 1.9, 2.2, 0x22222a],
    [0.3, 0.15, 0.1, -0.3, 2.1, 2.72, 0xc35cff], [0.3, 0.15, 0.1, 0.3, 2.1, 2.72, 0xc35cff],
    [4.5, 0.12, 2, -2.6, 2.1, 0, 0x2b2238], [4.5, 0.12, 2, 2.6, 2.1, 0, 0x2b2238],
    [0.5, 0.4, 2.4, 0, 1.4, -2.2, 0x1a1a1f]] },
  wither:       { name: 'Wither', boss: true, wither: true, w: 2, h: 3.4, hp: 300, dmg: 8, speed: 4, fly: true, parts: [
    [0.4, 1.4, 0.4, 0, 1.4, 0, 0x2b2b2b], [1.8, 0.3, 0.3, 0, 2.2, 0, 0x2b2b2b],
    [0.7, 0.7, 0.7, 0, 2.7, 0, 0x1e1e1e], [0.5, 0.5, 0.5, -0.8, 2.55, 0, 0x1e1e1e],
    [0.5, 0.5, 0.5, 0.8, 2.55, 0, 0x1e1e1e], [0.12, 0.1, 0.05, -0.15, 2.8, 0.36, 0x9fe6ff],
    [0.12, 0.1, 0.05, 0.15, 2.8, 0.36, 0x9fe6ff], [0.6, 0.15, 0.4, 0, 1.0, 0, 0x2b2b2b]] },
  // Boss lairs: the Kraken lives in a deep ocean lair, the Hydra at a Hydra Altar. Their extra parts
  // (tentacles, heads) are added in makeMob and move in updateMobs.
  kraken_boss: { name: 'Kraken', boss: true, kraken: true, w: 4, h: 3.2, hp: 350, dmg: 9, speed: 3, water: true, parts: [
    [3, 2.2, 3, 0, 1.8, 0, 0x5a2a8a], [2.2, 0.9, 2.2, 0, 3.1, 0, 0x6f36a3],
    [0.5, 0.5, 0.15, -0.8, 2.2, 1.52, 0xffe040], [0.5, 0.5, 0.15, 0.8, 2.2, 1.52, 0xffe040],
    [0.2, 0.4, 0.16, -0.8, 2.2, 1.55, 0x111111], [0.2, 0.4, 0.16, 0.8, 2.2, 1.55, 0x111111]] },
  hydra_boss: { name: 'Hydra', boss: true, hydraBoss: true, w: 3.6, h: 3.4, hp: 300, dmg: 8, speed: 2.4, jump: true, parts: [
    [3.2, 1.6, 2.4, 0, 1.3, 0, 0x2e6b2e], [0.7, 0.9, 0.7, -1.2, 0.45, 0.8, 0x24552a], [0.7, 0.9, 0.7, 1.2, 0.45, 0.8, 0x24552a],
    [0.7, 0.9, 0.7, -1.2, 0.45, -0.8, 0x24552a], [0.7, 0.9, 0.7, 1.2, 0.45, -0.8, 0x24552a],
    [0.7, 0.5, 2.4, 0, 1.0, -2.2, 0x2e6b2e], [2.6, 0.2, 1.8, 0, 2.15, -0.1, 0x3f8f3f]] },
};
Object.assign(MOBS, MOBS2);                // Minecraft mobs part 2: goats, dolphins, phantoms, witches, the Creaking... (mobs2.js)
Object.assign(MOBS, BEDROCK_MOBS);        // the Bedrock Golem (only spawns in the Bedrock Dimension)
Object.assign(MOBS, LEGEND_MOBS);          // Legends: ice dragon, pirates, goblin, ghosts, slimes, moon mobs (see legendmobs.js)
const MOB_KEYS = Object.keys(MOBS).filter(k => !MOBS[k].legend && !MOBS[k].bedrock && !MOBS[k].m2 && !MOBS[k].animal && !MOBS[k].passive && !MOBS[k].boss && !MOBS[k].hunter && !MOBS[k].cityOnly && !MOBS[k].nether && !MOBS[k].endOnly);
const GROUND = MOB_KEYS.filter(k => !MOBS[k].fly && !MOBS[k].water);
const FLYING = MOB_KEYS.filter(k => MOBS[k].fly);
const WATERY = MOB_KEYS.filter(k => MOBS[k].water);
const BIG_GROUND = ['hydra', 'basilisk', 'wendigo'];
const ALLY_KINDS = ['zombie', 'skeleton'];
const ALLY_LIFE = 30;

// A name above a monster's head, like a player's name tag.
function nameTag(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.45)';
  g.fillRect(0, 0, 256, 48);
  g.fillStyle = '#ff6666';
  g.font = '28px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 26);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  sprite.scale.set(1.6, 0.3, 1);
  sprite.position.y = 2.35;
  return sprite;
}

// A speech bubble above a mob's head that goes away by itself.
function sayBubble(mob, text, secs) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#222';
  g.font = '34px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 34);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  sprite.scale.set(2.4, 0.3, 1);
  sprite.position.y = (mob.def.h || 1.4) + 0.6;
  mob.group.add(sprite);
  setTimeout(() => { mob.group.remove(sprite); sprite.material.map.dispose(); sprite.material.dispose(); }, secs * 1000);
}
let onCowTalk = () => {};
export function setCowTalkListener(fn) { onCowTalk = typeof fn === 'function' ? fn : () => {}; }

function buildModel(def, tint) {
  const group = new THREE.Group();
  const mats = [];
  for (const [w, h, d, x, y, z, c] of def.parts) {
    const mat = new THREE.MeshLambertMaterial({ color: c });
    mats.push(mat);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  if (tint) for (const mat of mats) mat.emissive.setHex(tint);
  if (def.tag) group.add(nameTag(def.tag));
  group.userData.mats = mats;
  return group;
}

const mobs = [];
// Real Sword Fighting (world option): humanoid mobs (not bosses, animals or passive ones) get body parts.
let rsOn = false;
export function setRealSword(on) { rsOn = !!on; }
const rsMob = (def) => rsOn && !def.boss && !def.animal && !def.passive && RS.isHumanoidParts(def.parts);
let spawnTimer = 0;
let onKill = null;
const rnd = Math.random;

// Structure mobs (villagers, golems, guardians...) have their own behaviour in structmobs.js, plugged in here.
let sxAI = null;
export function setStructAI(fn) { sxAI = fn; }
export const mobList = () => mobs;

// Called with the monster's key (and the monster) when the player defeats one.
export function setKillListener(fn) { onKill = fn; }

export function clearMobs(scene) {
  for (const m of mobs) scene.remove(m.group);
  mobs.length = 0;
  clearFireballs(scene);
}

// ---------- fireballs (blaze and ghast) ----------
const fireballs = [];

export function clearFireballs(scene) {
  for (const f of fireballs) scene.remove(f.mesh);
  fireballs.length = 0;
  clearShulkerBullets(scene);
}

// Shoot a fireball from a monster at the player's middle. `r` is the monster's `ranged` settings.
function shoot(scene, m, player, r) {
  const from = new THREE.Vector3(m.pos.x, m.pos.y + m.height * 0.6, m.pos.z);
  const dir = new THREE.Vector3(player.pos.x - from.x, player.pos.y + 0.9 - from.y, player.pos.z - from.z).normalize();
  const mesh = new THREE.Mesh(r.arrow ? new THREE.BoxGeometry(0.06, 0.06, 0.5) : new THREE.BoxGeometry(r.size, r.size, r.size), new THREE.MeshBasicMaterial({ color: r.arrow ? 0xd8d0c0 : r.big ? 0xffe6b0 : 0xff8a1a }));
  mesh.position.copy(from);
  if (r.arrow) mesh.lookAt(player.pos.x, player.pos.y + 0.9, player.pos.z);
  scene.add(mesh);
  from.addScaledVector(dir, m.def.w / 2 + r.size);        // start just outside the shooter
  fireballs.push({ mesh, pos: from, vel: dir.multiplyScalar(r.speed), life: 6, dmg: r.dmg, big: !!r.big, size: r.size, arrow: !!r.arrow, owner: m.def.name });
}

// The Fire Wand's fireball: flies from `from` along `dir`, hurts the first monster it meets and never breaks blocks.
export function shootPlayerFireball(scene, from, dir, dmg, speed) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshBasicMaterial({ color: 0xff7a1a }));
  const pos = from.clone().addScaledVector(dir, 0.8);
  mesh.position.copy(pos);
  scene.add(mesh);
  fireballs.push({ mesh, pos, vel: dir.clone().multiplyScalar(speed), life: 2, dmg, size: 0.4, player: true });
}

// A player's fireball: hit a monster (hurt it), or fizzle out on a block or after a while.
function updatePlayerFireball(scene, f, i, dt) {
  const from = f.pos.clone();
  f.pos.addScaledVector(f.vel, dt);
  f.mesh.position.copy(f.pos);
  f.mesh.rotation.x += dt * 8;
  f.life -= dt;
  let hit = null;
  for (const m of mobs) {
    if (m.ally || m.hp <= 0) continue;
    if (Math.abs(f.pos.x - m.pos.x) < m.half + 0.3 && Math.abs(f.pos.z - m.pos.z) < m.half + 0.3
        && f.pos.y > m.pos.y - 0.3 && f.pos.y < m.pos.y + m.height + 0.3) { hit = m; break; }
  }
  if (hit) hitMob(hit, f.dmg, from);
  if (hit || f.life <= 0 || isSolid(Math.floor(f.pos.x), Math.floor(f.pos.y), Math.floor(f.pos.z))) {
    scene.remove(f.mesh);
    fireballs.splice(i, 1);
  }
}

// Move fireballs. A small one hurts and sets the player on fire; a big one explodes where it lands.
function updateFireballs(scene, dt, player, callbacks, opts) {
  for (let i = fireballs.length - 1; i >= 0; i--) {
    const f = fireballs[i];
    if (f.player) { updatePlayerFireball(scene, f, i, dt); continue; }
    if (f.g) f.vel.y -= f.g * dt;                       // volcano bombs arc down
    f.pos.addScaledVector(f.vel, dt);
    f.mesh.position.copy(f.pos);
    if (f.ball && Math.random() < 0.6) fxSpawn(f.pos.x, f.pos.y, f.pos.z, 0, 0.3, 0, 0x888890, 0.5, 0);
    if (f.volcano && Math.random() < 0.5) fxSpawn(f.pos.x, f.pos.y, f.pos.z, 0, 0.5, 0, 0xff7a1a, 0.6, 5);
    if (!f.arrow) f.mesh.rotation.x += dt * 6;
    f.life -= dt;
    const near = Math.hypot(f.pos.x - player.pos.x, f.pos.y - (player.pos.y + 0.9), f.pos.z - player.pos.z) < 0.8 + f.size * 0.5;
    const bx = Math.floor(f.pos.x), by = Math.floor(f.pos.y), bz = Math.floor(f.pos.z);
    const hitBlock = isSolid(bx, by, bz);
    if (!near && !hitBlock && f.life > 0) continue;
    scene.remove(f.mesh);
    fireballs.splice(i, 1);
    if (f.ball) {                                       // a cannonball: a small thump where it lands, never breaks blocks, never sets you on fire
      if (callbacks.onBallLand) callbacks.onBallLand(f.pos);
      const d = Math.hypot(f.pos.x - player.pos.x, f.pos.y - (player.pos.y + 0.9), f.pos.z - player.pos.z);
      if (d < 2.2) callbacks.onHurt(f.dmg * (opts.dmgMul || 1), f.pos, f.owner ? (f.owner.startsWith('The ') || f.owner.startsWith('A ') ? f.owner : f.owner + (f.arrow ? "'s arrow" : "'s fireball")) : (f.arrow ? 'An arrow' : 'A fireball'));
      continue;
    }
    if (f.volcano) {
      if (callbacks.onLavaLand) callbacks.onLavaLand(f.pos);
      if (!near) continue;
    }
    if (f.life <= 0 && !near) continue;
    if (f.big) { if (callbacks.onBoom) callbacks.onBoom(bx, by, bz); }
    else if (near) callbacks.onHurt(f.dmg * (opts.dmgMul || 1), f.pos, f.owner ? (f.owner.startsWith('The ') || f.owner.startsWith('A ') ? f.owner : f.owner + (f.arrow ? "'s arrow" : "'s fireball")) : (f.arrow ? 'An arrow' : 'A fireball'));
    if (near && callbacks.onIgnite && !f.arrow) callbacks.onIgnite();
  }
}

// A fireball thrown by something other than a monster (the volcano). It falls under gravity and bursts where it lands.
export function launchFireball(scene, from, vel, opts = {}) {
  const size = opts.size || 0.6;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshBasicMaterial({ color: 0xff5a10 }));
  mesh.position.copy(from);
  scene.add(mesh);
  if (opts.ball) mesh.material.color.setHex(0x2a2a32);
  fireballs.push({ mesh, pos: from.clone(), vel: vel.clone(), life: 8, dmg: opts.dmg || 6, big: false, size, owner: opts.owner || (opts.volcano ? 'The volcano' : opts.ball ? 'A cannon' : ''), g: opts.g || 22, volcano: !!opts.volcano, ball: !!opts.ball });
}

function makeMob(scene, key, pos, opts = {}) {
  const def = MOBS[key];
  const group = buildModel(def, opts.ally ? 0x003a44 : 0);
  const scale = opts.scale || 1;
  group.scale.setScalar(scale);
  if (def.ghost) for (const mat of group.userData.mats) { mat.transparent = true; mat.opacity = 0.55; mat.depthWrite = false; }
  if (def.passive) group.rotation.order = 'YXZ';          // so a rolling panda tips over its own side
  group.position.copy(pos);
  scene.add(group);
  const m = {
    key, def, group, pos, vel: new THREE.Vector3(), half: def.w / 2, height: def.h,
    onGround: false, bumpX: false, bumpZ: false,
    hp: opts.hp || def.hp, atkCd: 0, fuse: 0, wanderT: 0, wanderDir: new THREE.Vector2(), hurt: 0,
    baseScale: scale, ally: !!opts.ally, life: opts.ally ? ALLY_LIFE : 0,
    slowT: 0, slowMul: 1, fearT: 0,
    trial: !!opts.trial, site: opts.site || null, boss: !!def.boss, maxHp: opts.hp || def.hp, breakT: 3,
    knockT: 0, kx: 0, kz: 0,              // knockback after being hit
    playerHit: 0,                         // seconds since the player (or their powers) last hit it
  };
  if (rsMob(def)) m.rs = RS.newBody(m.maxHp);
  if (def.kraken) addTentacles(m);
  if (def.hydraBoss) { m.heads = newHydraHeads(); m.baseMats = group.userData.mats; rebuildHeads(m); }
  mobs.push(m);
  return m;
}

function spawnOne(scene, playerPos, opts) {
  const roll = rnd();
  let key;
  if (roll < 0.1) key = FLYING[Math.floor(rnd() * FLYING.length)];
  else if (roll < 0.17) key = WATERY[Math.floor(rnd() * WATERY.length)];
  else if (roll < 0.22) key = BIG_GROUND[Math.floor(rnd() * BIG_GROUND.length)];
  else key = GROUND[Math.floor(rnd() * GROUND.length)];
  const def = MOBS[key];

  const angle = rnd() * Math.PI * 2;
  const dist = 24 + rnd() * 16;
  const x = Math.floor(playerPos.x + Math.cos(angle) * dist);
  const z = Math.floor(playerPos.z + Math.sin(angle) * dist);
  if (biomeAt(x, z) === BIOME.MUSHROOM) return;              // Mushroom Islands are safe: no monsters spawn there

  const pos = new THREE.Vector3();
  if (def.water) {
    if (getBlock(x, SEA, z) !== B.WATER) return;
    pos.set(x + 0.5, SEA - 2, z + 0.5);
  } else if (def.fly) {
    pos.set(x + 0.5, surfaceY(x, z) + 7 + rnd() * 4, z + 0.5);
  } else {
    const sy = surfaceY(x, z);
    if (sy < 1 || getBlock(x, sy + 1, z) === B.WATER) return; // no land mobs underwater
    pos.set(x + 0.5, sy + 1, z + 0.5);
  }
  makeMob(scene, key, pos, opts);
}

// A Nether monster at a random spot a little way from the player, on a floor or in open air. Blazes
// only show up near a fortress (opts.fortress), and there are never more than two ghasts.
function spawnNetherOne(scene, playerPos, opts) {
  const roll = rnd();
  let key = roll < 0.4 ? 'piglin' : 'magma_cube';
  if (roll > 0.7 && roll < 0.82 && mobs.filter(m => m.key === 'hoglin').length < 3) key = 'hoglin';
  if (opts.fortress && roll < 0.5) key = 'blaze';
  else if (opts.bastion && roll < 0.8) key = 'piglin';                     // piglins gather at a bastion remnant
  else if (roll > 0.88 && mobs.filter(m => m.key === 'ghast').length < 2) key = 'ghast';
  const def = MOBS[key];
  for (let tries = 0; tries < 6; tries++) {
    const angle = rnd() * Math.PI * 2, dist = 14 + rnd() * 18;
    const x = Math.floor(playerPos.x + Math.cos(angle) * dist), z = Math.floor(playerPos.z + Math.sin(angle) * dist);
    if (def.fly) {
      const y = 12 + Math.floor(rnd() * 26);
      if (collidesBox(x + 0.5, y, z + 0.5, def.w / 2, def.h) || getBlock(x, y, z) === B.LAVA) continue;
      return makeMob(scene, key, new THREE.Vector3(x + 0.5, y, z + 0.5), opts);
    }
    for (let y = 10 + Math.floor(rnd() * 30); y >= 2; y--) {
      if (standableAt(x, y, z)) return makeMob(scene, key, new THREE.Vector3(x + 0.5, y, z + 0.5), opts);
    }
  }
}

// An enderman on the End island, a little way from the player. There are never more than 4.
function spawnEndOne(scene, playerPos, opts) {
  if (rnd() < 0.08 && mobs.filter(m => m.key === 'endermite').length < 2) opts = { ...opts, mite: true };
  if (!opts.mite && mobs.filter(m => m.key === 'enderman').length >= 4) return;
  const angle = rnd() * Math.PI * 2, dist = 12 + rnd() * 16;
  const x = Math.floor(playerPos.x + Math.cos(angle) * dist), z = Math.floor(playerPos.z + Math.sin(angle) * dist);
  for (let y = 36; y >= 2; y--) {
    if (standableAt(x, y, z)) return makeMob(scene, opts.mite ? 'endermite' : 'enderman', new THREE.Vector3(x + 0.5, y, z + 0.5), opts);
  }
}

// Moon bunnies (friendly, never more than 6) and, at night, tiny aliens (never more than 8), on the Moon's ground.
function moonSpot(playerPos, d0, d1) {
  const angle = rnd() * Math.PI * 2, dist = d0 + rnd() * d1;
  const x = Math.floor(playerPos.x + Math.cos(angle) * dist), z = Math.floor(playerPos.z + Math.sin(angle) * dist);
  const sy = surfaceY(x, z);
  return sy >= 1 && getBlock(x, sy + 1, z) === 0 && getBlock(x, sy + 2, z) === 0 ? new THREE.Vector3(x + 0.5, sy + 1, z + 0.5) : null;
}
function spawnBunnyOne(scene, playerPos, opts) {
  if (mobs.filter(m => m.key === 'moon_bunny').length >= 6) return;
  const pos = moonSpot(playerPos, 10, 20);
  if (pos) makeMob(scene, 'moon_bunny', pos, opts);
}
function spawnMoonOne(scene, playerPos, opts, night) {
  if (!night || mobs.filter(m => m.key === 'alien').length >= 8) return;
  const pos = moonSpot(playerPos, 18, 16);
  if (pos) makeMob(scene, 'alien', pos, opts);
}

// A panda in a Bamboo Jungle, a little way from the player. There are never more than 4.
function spawnPandaOne(scene, playerPos, opts) {
  if (mobs.filter(m => m.key === 'panda').length >= 4) return;
  const angle = rnd() * Math.PI * 2, dist = 10 + rnd() * 18;
  const x = Math.floor(playerPos.x + Math.cos(angle) * dist), z = Math.floor(playerPos.z + Math.sin(angle) * dist);
  if (biomeAt(x, z) !== BIOME.BAMBOO) return;
  const sy = surfaceY(x, z);
  if (sy < 1 || getBlock(x, sy + 1, z) !== 0) return;
  makeMob(scene, 'panda', new THREE.Vector3(x + 0.5, sy + 1, z + 0.5), opts);
}

// Keep a number of monsters around the player, more at night. In the Nether it is always "night".
// opts: { capMul, scale } from the active mods, { dim, fortress } for the Nether.
export function spawnTick(scene, dt, playerPos, night, opts = {}) {
  spawnTimer -= dt;
  if (spawnTimer > 0) return;
  spawnTimer = 1.2;
  if (opts.dim === 'overworld' && opts.biome === BIOME.BAMBOO) spawnPandaOne(scene, playerPos, { scale: opts.scale });
  if (opts.dim === 'moon' && !opts.peaceful) spawnBunnyOne(scene, playerPos, { scale: opts.scale });
  spawn2One(scene, playerPos, night, opts);
  if (opts.peaceful) return;
  if (opts.dim === 'bedrock') {                  // a few Bedrock Golems (at most 3, far apart)
    const spot = golemSpawnSpot(playerPos, mobs.filter(m => m.key === 'bedrock_golem' && m.hp > 0), { rnd, seed: worldSeed(), standable: standableAt, clear: (x, y, z) => !collidesBox(x, y, z, 3, 3) });
    if (spot) makeMob(scene, 'bedrock_golem', new THREE.Vector3(spot.x, spot.y, spot.z), { scale: opts.scale });
    return;
  }
  if (opts.dim === 'upside' || opts.dim === 'dream' || opts.dim === 'crystal' || opts.dim === 'platform') return;     // the Mythcraft dimensions are quiet
  const hostiles = mobs.filter(m => !m.ally && !m.def.animal && !m.def.passive && !m.def.friendly).length;
  if (opts.dim === 'end') { spawnEndOne(scene, playerPos, { scale: opts.scale }); return; }
  if (opts.dim === 'moon') { spawnMoonOne(scene, playerPos, { scale: opts.scale }, night); return; }
  if (opts.dim === 'nether') {
    if (hostiles < 12 * (opts.capMul || 1)) spawnNetherOne(scene, playerPos, { scale: opts.scale, fortress: opts.fortress, bastion: opts.bastion });
    return;
  }
  if (!night) return;                      // like Minecraft: monsters only spawn at night
  const cap = 20 * (opts.capMul || 1);      // fewer monsters (was 40)
  if (hostiles < cap) spawnOne(scene, playerPos, { scale: opts.scale });
}

// Put a monster at a spot. opts: { trial } for trial waves.
export function spawnMob(scene, key, pos, opts = {}) {
  return makeMob(scene, key, new THREE.Vector3(pos.x, pos.y, pos.z), opts);
}

// The first boss that is alive, for the health bar. null if none.
export function bossStatus() {
  const b = mobs.find(m => m.boss && m.hp > 0);
  if (!b) return null;
  const heads = b.heads ? { hp: b.heads.heads.slice(), max: HYDRA.headHp, regrow: b.heads.regrowT > 0 } : null;
  return { name: b.def.name, hp: Math.max(0, b.hp), max: b.maxHp, heads };
}

// How many trial monsters are still alive.
// Is a `key` monster alive within `r` blocks of the point? (Shulkers use it to not appear twice.)
export const mobAt = (key, x, y, z, r = 0.8) => mobs.some(m => m.key === key && m.hp > 0 && Math.hypot(m.pos.x - x, m.pos.y - y, m.pos.z - z) < r);
// Every living mob of one kind (the goblin, ghosts: legendgame.js keeps the right number near their places).
export const mobsOfKey = key => mobs.filter(m => m.key === key && m.hp > 0);
export const mobAlive = key => mobs.some(m => m.key === key && m.hp > 0);
export const crystalsAlive = () => mobs.filter(m => m.def.crystal && m.hp > 0).length;
export const trialAlive = () => mobs.filter(m => m.trial && m.hp > 0).length;

// Remove trial monsters (the trial failed).
export function clearTrial(scene) {
  for (let i = mobs.length - 1; i >= 0; i--) if (mobs[i].trial) { scene.remove(mobs[i].group); mobs.splice(i, 1); }
}

// Remove every monster that is not an ally (/kill @e and Peaceful). Farm animals stay.
export function clearHostiles(scene) {
  for (let i = mobs.length - 1; i >= 0; i--) if (!mobs[i].ally && !mobs[i].def.animal && !mobs[i].def.friendly) { scene.remove(mobs[i].group); mobs.splice(i, 1); }
  clearFireballs(scene);
}

export const MOB_IDS = Object.keys(MOBS);

// Robot Hunters alive, and the nearest one's distance to `pos` (Infinity if none).
export function robots(pos) {
  let n = 0, nearest = Infinity;
  for (const m of mobs) if (m.def.hunter && m.hp > 0) {
    n++;
    nearest = Math.min(nearest, Math.hypot(m.pos.x - pos.x, m.pos.z - pos.z));
  }
  return { n, nearest };
}

export function removeRobots(scene) {
  for (let i = mobs.length - 1; i >= 0; i--) if (mobs[i].def.hunter) { scene.remove(mobs[i].group); mobs.splice(i, 1); }
}

// Raise undead allies next to the player. They fight monsters for a while.
export function raiseAllies(scene, pos, count) {
  for (let i = 0; i < count; i++) {
    const key = ALLY_KINDS[i % ALLY_KINDS.length];
    const p = new THREE.Vector3(pos.x + (i ? 1.2 : -1.2), pos.y, pos.z);
    makeMob(scene, key, p, { ally: true });
  }
}

// Monsters within `r` of a point. Allies are left out.
export function hostilesWithin(pos, r) {
  return mobs.filter(m => !m.ally && !m.def.animal && !m.def.friendly && Math.hypot(m.pos.x - pos.x, m.pos.y - pos.y, m.pos.z - pos.z) <= r);
}

// Every monster and animal (not allies) within `r` blocks of a point: what arrows can hit.
export function mobsWithin(pos, r) {
  return mobs.filter(m => !m.ally && m.hp > 0 && Math.hypot(m.pos.x - pos.x, m.pos.y + m.height / 2 - pos.y, m.pos.z - pos.z) <= r + m.height);
}

// Set a monster on fire (Fire Aspect): it takes 2 damage a second until it burns out. Water puts it out.
export function igniteMob(mob, seconds) {
  if (!mob || mob.def.boss) return;
  mob.burnT = Math.max(mob.burnT || 0, seconds);
}

export function nearestHostile(pos, r) {
  let best = null, bd = r;
  for (const m of mobs) {
    if (m.ally || m.def.animal || m.def.friendly) continue;
    const d = Math.hypot(m.pos.x - pos.x, m.pos.y - pos.y, m.pos.z - pos.z);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}

// Monsters inside a cone in front of `pos` looking along `dir`.
export function hostilesInCone(pos, dir, range, cosLimit) {
  const out = [];
  for (const m of mobs) {
    if (m.ally || m.def.animal || m.def.friendly) continue;
    const dx = m.pos.x - pos.x, dy = m.pos.y + m.height / 2 - pos.y, dz = m.pos.z - pos.z;
    const d = Math.hypot(dx, dy, dz);
    if (d === 0 || d > range) continue;
    if ((dx * dir.x + dy * dir.y + dz * dir.z) / d >= cosLimit) out.push(m);
  }
  return out;
}

export function freezeMobs(pos, r, seconds, mul) {
  for (const m of hostilesWithin(pos, r)) { m.slowT = seconds; m.slowMul = mul; }
}

// Ice: monsters near a point stop dead for a few seconds and turn blue. Returns how many were frozen.
// Time Machine, Freeze Time: every monster, golem and animal within r blocks (sideways) stops and turns blue.
export function freezeAllNear(pos, r, seconds) {
  const hit = mobs.filter(m => !m.ally && m.hp > 0 && Math.hypot(m.pos.x - pos.x, m.pos.z - pos.z) <= r + m.half);
  for (const m of hit) m.freezeT = seconds;
  return hit.length;
}
export function iceMobs(pos, r, seconds) {
  const hit = hostilesWithin(pos, r);
  for (const m of hit) m.freezeT = seconds;
  return hit.length;
}

// A frozen monster only falls to the ground. It can't move or attack, and it is tinted blue.
function frozenStep(m, dt) {
  m.freezeT -= dt;
  if (!m.def.fly && !m.def.water) {
    m.vel.x = m.vel.z = 0;
    m.vel.y = Math.max(m.vel.y - 28 * dt, -30);
    moveBody(m, dt);
    if (m.onGround && m.vel.y < 0) m.vel.y = 0;
  }
  m.group.position.copy(m.pos);
  const tint = m.freezeT > 0 ? 0x2266ff : 0;
  for (const mat of m.group.userData.mats) mat.emissive.setHex(tint);
}

export function fearMobs(pos, r, seconds) {
  for (const m of hostilesWithin(pos, r)) m.fearT = seconds;
}

export function pushMobs(pos, r, force) {
  for (const m of hostilesWithin(pos, r)) {
    const dx = m.pos.x - pos.x, dz = m.pos.z - pos.z;
    const l = Math.hypot(dx, dz) || 1;
    m.kx = dx / l * force;
    m.kz = dz / l * force;
    m.knockT = 0.5;
    if (!m.def.fly && !m.def.water) m.vel.y = Math.max(m.vel.y, 4);
  }
}

// Moves and attacks. `callbacks`: onHurt(amount, fromPos), onBoom(x, y, z), onBreak(x, y, z), onCrystal(x, y, z),
// onAnimalDeath(key, pos) when the player defeats a farm animal.
// `opts`: { invisible, dmgMul }.
export function updateMobs(scene, dt, player, callbacks, opts = {}) {
  updateFireballs(scene, dt, player, callbacks, opts);
  updateShulkerBullets(scene, dt, player, callbacks.onLevitate);
  healDragons(dt);
  for (let i = mobs.length - 1; i >= 0; i--) {
    const m = mobs[i];
    const def = m.def;
    m.atkCd = Math.max(0, m.atkCd - dt);
    m.hurt = Math.max(0, m.hurt - dt);
    m.slowT = Math.max(0, m.slowT - dt);
    m.knockT = Math.max(0, m.knockT - dt);
    m.playerHit = Math.max(0, m.playerHit - dt);
    m.angry = Math.max(0, (m.angry || 0) - dt);
    if (m.burnT > 0) {                                   // on fire (Fire Aspect)
      m.burnT -= dt;
      m.hp -= 2 * dt; m.hurt = Math.max(m.hurt, 0.1); m.playerHit = Math.max(m.playerHit, 1);
      if (Math.random() < 0.4) fxSpawn(m.pos.x, m.pos.y + m.height * 0.6, m.pos.z, 0, 0.8, 0, 0xff7a1a, 0.5, 4);
      if (getBlock(Math.floor(m.pos.x), Math.floor(m.pos.y + 0.3), Math.floor(m.pos.z)) === B.WATER) m.burnT = 0;
    }
    if (m.rs && m.rs.wl > 0) {                           // Wounded: a little heart and 1 hp every 2 seconds
      const lose = RS.tickWound(m.rs, dt);
      if (lose) { m.hp -= lose; m.playerHit = Math.max(m.playerHit, 1); if (m.group.parent) woundHeart(m.group.parent, m.pos.x, m.pos.y + m.height, m.pos.z); }
    }
    if (m.ttl !== undefined) { m.ttl -= dt; if (m.ttl <= 0) m.hp = 0; }       // vexes fade away
    // hostile monsters burn in daylight (zombies, skeletons and the other overworld monsters; not bosses)
    if (opts.day && MOB_KEYS.includes(m.key) && !m.trial && !m.ally) { m.hp -= 4 * dt; m.hurt = 0.1; if (Math.random() < 0.4) fxSpawn(m.pos.x, m.pos.y + m.height * 0.6, m.pos.z, 0, 0.8, 0, 0xff7a1a, 0.5, 4); }
    m.fearT = Math.max(0, m.fearT - dt);
    const speedMul = (m.slowT > 0 ? m.slowMul : 1) * (opts.mobSpeed || 1) * (m.rs ? RS.penalties(m.rs).speedMul : 1);      // Slow-Mo Monsters

    // allies: fight the nearest monster, otherwise follow the player
    if (m.ally) {
      m.life -= dt;
      if (m.life <= 0 || m.hp <= 0) { scene.remove(m.group); mobs.splice(i, 1); continue; }
      let target = null, bd = 16;
      for (const o of mobs) {
        if (o.ally || o.def.animal || o.def.friendly) continue;
        const d = Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z);
        if (d < bd) { bd = d; target = o; }
      }
      const tx = target ? target.pos.x : player.pos.x, tz = target ? target.pos.z : player.pos.z;
      const dx = tx - m.pos.x, dz = tz - m.pos.z, hd = Math.hypot(dx, dz);
      const want = target ? hd > 1.2 : hd > 4;
      m.wanderDir.set(want && hd > 0 ? dx / hd : 0, want && hd > 0 ? dz / hd : 0);
      if (target && hd <= 1.2 && m.atkCd <= 0) {
        hitMob(target, 3, m.pos);
        m.atkCd = 0.8;
      }
      m.vel.x = m.wanderDir.x * def.speed;
      m.vel.z = m.wanderDir.y * def.speed;
      m.vel.y = Math.max(m.vel.y - 28 * dt, -30);
      moveBody(m, dt);
      if (m.onGround && (m.bumpX || m.bumpZ) && def.jump) m.vel.y = 8;
      if (m.onGround && m.vel.y < 0) m.vel.y = 0;
      if (hd > 0.01) m.group.rotation.y = Math.atan2(dx, dz);
      m.group.position.copy(m.pos);
      continue;
    }

    const dx = player.pos.x - m.pos.x, dz = player.pos.z - m.pos.z, dy = player.pos.y - m.pos.y;
    const hd = Math.hypot(dx, dz);
    const dist = Math.hypot(hd, dy);
    const stays = m.trial || m.boss || def.hunter || def.crystal || m.keep;   // trial monsters, bosses, the robot and crystals never wander off
    if ((dist > 70 && !stays) || m.hp <= 0 || (m.pos.y < -20 && !def.fly)) {      // (or fell out of the world)
      if (m.hp <= 0 && m.site && callbacks.onSiteDead) callbacks.onSiteDead(m.site);        // a placed monster (End City Shulker) was beaten
      if (m.hp <= 0 && def.crystal && callbacks.onCrystal) callbacks.onCrystal(m.pos.x, m.pos.y + 0.8, m.pos.z);
      if (m.hp <= 0 && def.splits) splitSlime(scene, m);
      if (def.animal) { if (m.hp <= 0 && m.playerHit > 0 && callbacks.onAnimalDeath) callbacks.onAnimalDeath(m.key, m.pos, m); }
      else if (m.hp <= 0 && onKill && m.playerHit > 0 && !def.passive) onKill(m.key, m);   // burning up in the sun doesn't count
      scene.remove(m.group); mobs.splice(i, 1); continue;
    }
    if (def.sx && sxAI && sxAI(m, dt, player, callbacks, opts, mobs)) continue;      // structure mobs (structmobs.js)
    if (def.bedrock && golemStep(m, dt, { player, dx, dz, dy, hd, callbacks, opts, moveBody })) continue;      // Bedrock Golem (bedrockmob.js)
    if (def.m2 && m.freezeT > 0) { frozenStep(m, dt); continue; }
    if (def.m2 && mob2Step(m, dt, mob2Ctx(player, dx, dy, dz, hd, dist, callbacks, opts))) {      // mobs2.js
      m.group.position.copy(m.pos);
      continue;
    }
    if (def.animal) { if (m.freezeT > 0) frozenStep(m, dt); else updateAnimal(m, dt); continue; }

    // invisible players are only noticed up close
    const sight = def.ranged ? def.ranged.range : 22;
    let chase = (dist < sight || (stays && dist < (def.hunter ? 400 : 80))) && m.fearT <= 0 && !(opts.invisible && dist > (opts.invisRange || 3))
      && (!def.neutral || m.angry > 0) && !def.passive;          // piglins leave you alone until you hit one
    if (opts.friendly && !m.boss && m.playerHit <= 0) chase = false;      // Friendly Monsters mod: they only fight back
    if (ZC.ignores(opts.camo, m)) chase = false;                         // Zombie Curse: monsters ignore a zombie until it hits them

    if (m.freezeT > 0) { frozenStep(m, dt); continue; }

    // legend mobs that move in their own way: the goblin, ghosts, bunnies and the Ice Dragon
    if (def.legend) {
      const own = legendStep(m, dt, { player, dx, dy, dz, hd, dist, callbacks, opts, moveBody });
      if (own) {
        if (own !== 'own' && hd > 0.01) m.group.rotation.y = Math.atan2(dx, dz);
        m.group.position.copy(m.pos);
        const lit = m.hurt > 0 ? 0xff3333 : 0x000000;
        for (const mat of m.group.userData.mats) mat.emissive.setHex(lit);
        continue;
      }
    }

    // crystals just spin where they are
    if (def.crystal) {
      m.group.rotation.y += dt;
      m.group.position.set(m.pos.x, m.pos.y + Math.sin(performance.now() / 500 + m.pos.x) * 0.1, m.pos.z);
      const flash = m.hurt > 0 ? 0xff3333 : 0x000000;
      for (const mat of m.group.userData.mats) mat.emissive.setHex(flash);
      continue;
    }

    if (def.shulker) { shulkerStep(scene, m, dt, player, opts); continue; }      // (see shulker.js)

    // the Wither breaks blocks around itself every few seconds
    if (def.wither) {
      m.breakT -= dt;
      if (m.breakT <= 0 && callbacks.onBreak) { m.breakT = 4; callbacks.onBreak(Math.floor(m.pos.x), Math.floor(m.pos.y), Math.floor(m.pos.z)); }
    }

    if (def.fly) {
      if (chase) {
        const tx = player.pos.x, ty = player.pos.y + 1.5, tz = player.pos.z;
        const ddx = tx - m.pos.x, ddy = ty - m.pos.y, ddz = tz - m.pos.z;
        const l = Math.hypot(ddx, ddy, ddz) || 1;
        const hover = def.ranged && dist < def.ranged.keep;      // shooters stop at a distance
        const k = hover ? 0 : def.speed * speedMul / l;
        m.vel.set(ddx * k, ddy * k, ddz * k);
      } else {
        m.vel.set(Math.sin(m.pos.x * 0.1) * 1.5, Math.sin(m.pos.z * 0.1) * 0.5, Math.cos(m.pos.z * 0.1) * 1.5);
      }
      if (m.knockT > 0) { m.vel.x = m.kx; m.vel.z = m.kz; }
      if (def.collide) moveBody(m, dt); else m.pos.add(m.vel.clone().multiplyScalar(dt));
    } else if (def.water) {
      if (chase) {
        const l = hd || 1;
        m.vel.set(dx / l * def.speed * speedMul, dy * 0.5, dz / l * def.speed * speedMul);
      } else {
        m.vel.set(0, 0, 0);
      }
      const next = m.pos.clone().add(m.vel.clone().multiplyScalar(dt));
      if (getBlock(Math.floor(next.x), Math.floor(next.y), Math.floor(next.z)) === B.WATER) m.pos.copy(next);
    } else {
      if (chase) {
        const l = hd || 1;
        m.wanderDir.set(dx / l, dz / l);
        if (def.creeper && hd < 2.5) m.wanderDir.set(0, 0);
        if (def.w >= 4 && !def.fly && hd < def.w / 2 + 0.3) m.wanderDir.set(0, 0);       // big slimes stop at the edge instead of swallowing you
        if (def.bow && hd < def.bow.keep && hd > 2) m.wanderDir.set(0, 0);        // an archer stops to shoot
      } else {
        m.wanderT -= dt;
        if (m.wanderT <= 0) {
          m.wanderT = 1 + rnd() * 3;
          const a = rnd() * Math.PI * 2;
          const scared = m.fearT > 0;
          m.wanderDir.set(!scared && rnd() < 0.3 ? 0 : Math.cos(a), !scared && rnd() < 0.3 ? 0 : Math.sin(a));
        }
      }
      if (def.ranged && chase && dist < def.ranged.keep) m.wanderDir.set(0, 0);        // archers stop at a distance
      if (def.passive) pandaBehave(m, dt, callbacks);
      // the AI Hunter sprints when the player is far away, like a player would
      const sprint = def.hunter && chase && hd > 6 ? 1.3 : 1;
      if (m.knockT > 0) {                     // being knocked back: no walking until it ends
        m.vel.x = m.kx; m.vel.z = m.kz;
      } else {
        m.vel.x = m.wanderDir.x * def.speed * speedMul * sprint;
        m.vel.z = m.wanderDir.y * def.speed * speedMul * sprint;
      }
      if (def.hop && m.knockT <= 0) hopMove(m, dt, speedMul);
      m.vel.y = Math.max(m.vel.y - 28 * dt, -30);
      if (def.hunter && getBlock(Math.floor(m.pos.x), Math.floor(m.pos.y + 0.5), Math.floor(m.pos.z)) === B.WATER) m.vel.y = 3;   // swims
      moveBody(m, dt);
      if (m.knockT <= 0 && m.onGround && (m.bumpX || m.bumpZ) && def.jump && !(m.rs && !RS.penalties(m.rs).canJump)) m.vel.y = 8;
      if (m.onGround && m.vel.y < 0) m.vel.y = 0;
      if (def.hunter && chase) huntLikeAPlayer(m, dt, hd, dy, callbacks);
    }

    // blazes and ghasts shoot fireballs
    if (def.ranged && chase && m.atkCd <= 0 && dist <= def.ranged.range && dist >= 2) {
      m.atkCd = def.ranged.cd;
      shoot(scene, m, player, def.ranged);
    }
    // skeletons shoot arrows from a distance (and back off a little when you get close)
    if (def.bow && chase && m.atkCd <= 0 && dist <= def.bow.range && dist >= 3.5 && callbacks.onShoot) {
      m.atkCd = def.bow.cd;
      const from = { x: m.pos.x, y: m.pos.y + m.height * 0.75, z: m.pos.z };
      const aim = { x: player.pos.x - from.x, y: player.pos.y + 1.1 - from.y + Math.hypot(player.pos.x - from.x, player.pos.z - from.z) * 0.04, z: player.pos.z - from.z };
      callbacks.onShoot(from, aim, def.bow);
    }

    if (def.kraken || def.hydraBoss) bossActs(m, dt, hd, dy, dist, chase, callbacks, opts);

    // Creeper fuse
    if (def.creeper) {
      if (chase && hd < 2.5) m.fuse += dt; else m.fuse = Math.max(0, m.fuse - dt);
      m.group.scale.setScalar(m.baseScale * (1 + Math.sin(m.fuse * 30) * 0.05 * (m.fuse > 0 ? 1 : 0)));
      if (m.fuse > 1.5) {
        const bx = Math.floor(m.pos.x), by = Math.floor(m.pos.y), bz = Math.floor(m.pos.z);
        scene.remove(m.group); mobs.splice(i, 1);
        callbacks.onBoom(bx, by, bz, dist);
        continue;
      }
    } else if (!def.kraken && !def.hydraBoss && chase && m.atkCd <= 0 && hd < def.w / 2 + 0.5 && Math.abs(dy) < def.h + 1) {
      m.atkCd = 1;
      callbacks.onHurt(def.dmg * (opts.dmgMul || 1) * (m.rs ? RS.penalties(m.rs).meleeMul : 1), m.pos, def.name, m.height);
    }

    // face movement direction and sync
    if (hd > 0.01 && !def.passive) m.group.rotation.y = Math.atan2(dx, dz);
    m.group.position.copy(m.pos);
    const flash = m.hurt > 0 ? 0xff3333 : 0x000000;
    for (const mat of m.group.userData.mats) mat.emissive.setHex(m.ally ? 0x003a44 : flash);
  }
}

// A bamboo block within a few blocks of pos, as [x, y, z], or null.
function bambooNear(pos) {
  const bx = Math.floor(pos.x), by = Math.floor(pos.y), bz = Math.floor(pos.z);
  for (let dy = 0; dy <= 2; dy++) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    if (getBlock(bx + dx, by + dy, bz + dz) === B.BAMBOO) return [bx + dx, by + dy, bz + dz];
  }
  return null;
}

// The panda: now and then it stops to munch some bamboo, or rolls over. It always faces where it walks.
function pandaBehave(m, dt, callbacks) {
  const a = m.act || (m.act = { kind: '', t: 0, cd: 3 + rnd() * 5, face: rnd() * 6, food: null });
  if (m.wanderDir.lengthSq() > 0.01) a.face = Math.atan2(m.wanderDir.x, m.wanderDir.y);
  if (PandaPlay.tick(m, a, dt)) { m.group.rotation.y = a.face; return; }          // sneezing or playing with a bamboo stick (pandaplay.js)
  if (a.kind === 'eat') {
    m.wanderDir.set(0, 0);
    a.t -= dt;
    m.group.rotation.x = Math.sin(performance.now() / 90) * 0.12;       // nodding while it chews
    if (a.t <= 0) { a.kind = ''; m.group.rotation.x = 0; if (callbacks.onEat) callbacks.onEat(a.food[0], a.food[1], a.food[2]); }
  } else if (a.kind === 'roll') {
    a.t -= dt;
    m.wanderDir.set(Math.sin(a.face), Math.cos(a.face));
    m.group.rotation.x = (1 - a.t / 1.6) * Math.PI * 2;
    if (a.t <= 0) { a.kind = ''; m.group.rotation.x = 0; }
  } else if ((a.cd -= dt) <= 0) {
    a.cd = 6 + rnd() * 8;
    const food = bambooNear(m.pos);
    const act = PandaPlay.pick(rnd(), rnd(), !!food);
    if (act === 'eat') { a.kind = 'eat'; a.t = 2.5; a.food = food; }
    else if (act === 'roll') { a.kind = 'roll'; a.t = 1.6; }
    else if (act) PandaPlay.start(m, a, act);               // 'sneeze' or 'play'
  }
  m.group.rotation.y = a.face;
}

// Animals wander about, stopping now and then, and run away from where they were hit for a few seconds.
function updateAnimal(m, dt) {
  const def = m.def;
  m.fleeT = Math.max(0, (m.fleeT || 0) - dt);
  if (m.fleeT > 0) {
    m.wanderDir.set(m.fleeX, m.fleeZ);
  } else {
    m.wanderT -= dt;
    if (m.wanderT <= 0) {
      m.wanderT = 2 + rnd() * 4;
      const a = rnd() * Math.PI * 2, idle = rnd() < 0.45;
      m.wanderDir.set(idle ? 0 : Math.cos(a), idle ? 0 : Math.sin(a));
    }
  }
  const speed = def.speed * (m.fleeT > 0 ? 2.2 : 1);
  if (m.knockT > 0) { m.vel.x = m.kx; m.vel.z = m.kz; }
  else { m.vel.x = m.wanderDir.x * speed; m.vel.z = m.wanderDir.y * speed; }
  m.vel.y = Math.max(m.vel.y - 28 * dt, -30);
  moveBody(m, dt);
  if (m.knockT <= 0 && m.onGround && (m.bumpX || m.bumpZ) && def.jump) m.vel.y = 8;     // hop up a block
  if (m.onGround && m.vel.y < 0) m.vel.y = 0;
  if (m.wanderDir.x || m.wanderDir.y) m.group.rotation.y = Math.atan2(m.wanderDir.x, m.wanderDir.y);
  m.group.position.copy(m.pos);
  const flash = m.hurt > 0 ? 0xff3333 : 0x000000;
  for (const mat of m.group.userData.mats) mat.emissive.setHex(flash);
}

// Keep a few farm animals on the grass near the player in the daytime (Overworld only). They come in small
// herds, never more than ANIMAL_CAP in all, and go away on their own when you walk far from them.
const ANIMAL_CAP = 14;
const ANIMAL_KEYS = Object.keys(MOBS).filter(k => MOBS[k].animal && !MOBS[k].sx && !MOBS[k].m2);
let animalTimer = 0;
export const animalCount = () => mobs.filter(m => m.def.animal && !m.def.sx && !m.def.m2).length;
export function animalTick(scene, dt, playerPos, opts = {}) {
  animalTimer -= dt;
  if (animalTimer > 0) return;
  animalTimer = 2;
  if (!opts.day || opts.dim !== 'overworld' || animalCount() >= ANIMAL_CAP) return;
  const key = ANIMAL_KEYS[Math.floor(rnd() * ANIMAL_KEYS.length)];
  const angle = rnd() * Math.PI * 2, dist = 14 + rnd() * 22;
  const cx = playerPos.x + Math.cos(angle) * dist, cz = playerPos.z + Math.sin(angle) * dist;
  const herd = 1 + Math.floor(rnd() * 3);
  for (let i = 0; i < herd && animalCount() < ANIMAL_CAP; i++) {
    const x = Math.floor(cx + (rnd() - 0.5) * 4), z = Math.floor(cz + (rnd() - 0.5) * 4);
    const sy = surfaceY(x, z);
    if (getBlock(x, sy, z) !== B.GRASS || getBlock(x, sy + 1, z) !== 0 || getBlock(x, sy + 2, z) !== 0) continue;
    makeMob(scene, key, new THREE.Vector3(x + 0.5, sy + 1, z + 0.5), {});
  }
}

// ---------- the Kraken and Hydra bosses ----------
const box = (w, h, d, color) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));

// Eight tentacles in a ring under the Kraken's body. Each is a pivot group so it can wave and slam.
function addTentacles(m) {
  m.tentacles = [];
  for (let k = 0; k < 8; k++) {
    const pivot = new THREE.Group();
    pivot.position.y = 0.9;
    pivot.rotation.y = k * Math.PI / 4;
    const arm = box(0.55, 0.55, 3.2, 0x4b1f63);
    arm.position.z = 2.3;
    const tip = box(0.35, 0.35, 1.2, 0x7a3a9a);
    tip.position.z = 4.3;
    pivot.add(arm, tip);
    m.group.add(pivot);
    m.group.userData.mats.push(arm.material, tip.material);
    m.tentacles.push(pivot);
  }
}

// Wave the tentacles; during a slam they lift, then crash down.
function animateTentacles(m, t) {
  const slam = m.slamT > 0 ? (m.slamT > 0.3 ? -0.9 : 0.6) : 0;
  m.tentacles.forEach((p, k) => { p.rotation.x = slam || Math.sin(t * 2 + k * 0.8) * 0.3 - 0.1; });
}

// Build one neck and head per hydra head, spread across the front. The front head (the one that takes the
// hits) is a lighter green.
function rebuildHeads(m) {
  if (m.headGroup) m.group.remove(m.headGroup);
  const g = new THREE.Group();
  const n = m.heads.heads.length;
  const mats = [];
  m.headPivots = [];
  for (let i = 0; i < n; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(n === 1 ? 0 : (i / (n - 1) - 0.5) * 3, 2.0, 0.7);
    const color = i === 0 ? 0x7fd45a : 0x3f8f3f;
    const neck = box(0.45, 1.2, 0.45, 0x2e6b2e);
    neck.position.y = 0.6;
    const head = box(0.9, 0.65, 1.1, color);
    head.position.set(0, 1.3, 0.35);
    const eye = box(0.5, 0.12, 0.05, 0xff3030);
    eye.position.set(0, 1.4, 0.92);
    pivot.add(neck, head, eye);
    g.add(pivot);
    mats.push(neck.material, head.material, eye.material);
    m.headPivots.push(pivot);
  }
  m.headGroup = g;
  m.group.add(g);
  m.group.userData.mats = m.baseMats.concat(mats);
  m.headsDirty = false;
}

function animateHeads(m, t) {
  m.headPivots.forEach((p, i) => { p.rotation.x = Math.sin(t * 3 + i * 1.7) * 0.2; });
}

// What the bosses do each frame (besides moving). callbacks: onHurt, onPull(x, z, speed, dt), onInk(), onNote(title, text).
function bossActs(m, dt, hd, dy, dist, chase, callbacks, opts) {
  const mul = opts.dmgMul || 1;
  const t = performance.now() / 1000;
  if (m.def.kraken) {
    m.slamT = Math.max(0, (m.slamT || 0) - dt);
    m.inkCd = (m.inkCd === undefined ? 8 : m.inkCd) - dt;
    if (chase && m.atkCd <= 0 && hd < m.half + 3.2 && Math.abs(dy) < m.def.h + 2) {       // tentacle slam
      m.atkCd = 2.2;
      m.slamT = 0.6;
      callbacks.onHurt(m.def.dmg * mul, m.pos, m.def.name);
    }
    if (chase && dist < 18 && hd > m.half && callbacks.onPull) callbacks.onPull(m.pos.x, m.pos.z, 2.5, dt);   // a gentle pull
    if (chase && m.inkCd <= 0 && dist < 24 && callbacks.onInk) { m.inkCd = 12; callbacks.onInk(); }
    animateTentacles(m, t);
    return;
  }
  const grown = hydraTick(m.heads, dt);
  if (grown && callbacks.onNote) callbacks.onNote('🐍 Heads grew back!', `The hydra has ${m.heads.heads.length} heads. Hit it again quickly after a head falls!`);
  if (grown || m.headsDirty) rebuildHeads(m);
  if (chase && m.atkCd <= 0 && hd < m.half + 1.5 && Math.abs(dy) < m.def.h + 1) {         // every head bites
    m.atkCd = 1.2;
    callbacks.onHurt(hydraBite(m.heads.heads.length) * mul, m.pos);
  }
  animateHeads(m, t);
}

// A slime that dies splits into two smaller ones (see legendmobs.js: giant -> 2 medium -> 2 small -> none).
function splitSlime(scene, m) {
  splitKinds(m.key).forEach((key, i) => {
    const side = i === 0 ? -1 : 1, off = m.def.w / 4;
    const kid = makeMob(scene, key, new THREE.Vector3(m.pos.x + side * off, m.pos.y + 0.3, m.pos.z + side * off * 0.5), { scale: m.baseScale });
    kid.vel.y = 6; kid.kx = side * 4; kid.kz = side * 2; kid.knockT = 0.3;
  });
}

// Each live End Crystal heals every Ender Dragon a little, so break the crystals first.
function healDragons(dt) {
  const crystals = mobs.filter(m => m.def.crystal && m.hp > 0).length;
  if (!crystals) return;
  for (const m of mobs) if (m.key === 'ender_dragon' && m.hp > 0) m.hp = Math.min(m.maxHp, m.hp + crystals * 0.5 * dt);
}

// Magma cubes sit still, then hop towards where they were heading, and only move while in the air.
function hopMove(m, dt, speedMul) {
  if (!m.onGround) { m.vel.x = m.hopVx || 0; m.vel.z = m.hopVz || 0; return; }
  m.vel.x = m.vel.z = 0;
  m.hopT = (m.hopT || 0) - dt;
  if (m.hopT > 0) return;
  m.hopT = 0.6 + rnd() * 0.6;
  m.hopVx = m.wanderDir.x * m.def.speed * speedMul;
  m.hopVz = m.wanderDir.y * m.def.speed * speedMul;
  if (m.hopVx || m.hopVz) m.vel.y = 8;
}

// The AI Hunter gets past things the way a player would: it digs through walls it can't jump,
// and builds a pillar under itself to reach a player standing up high.
// callbacks.aiBreak(x, y, z) and callbacks.aiPlace(x, y, z) change the world.
function huntLikeAPlayer(m, dt, hd, dy, callbacks) {
  m.aiT = (m.aiT || 0) - dt;
  if (m.pillarT > 0) {
    m.pillarT -= dt;
    if (m.pillarT <= 0 && callbacks.aiPlace) callbacks.aiPlace(Math.floor(m.pos.x), Math.floor(m.pos.y) - 1, Math.floor(m.pos.z));
  }
  if (m.aiT > 0 || !m.onGround) return;
  // the player is high above and close: jump and place a block underneath (checked first, so it
  // builds up beside a tower instead of digging into it)
  if (dy > 2.5 && hd < 3 && callbacks.aiPlace) {
    m.vel.y = 8;
    m.pillarT = 0.35;
    m.aiT = 0.6;
    return;
  }
  // blocked by a wall too tall to jump, with the player on about the same level: dig through it
  if ((m.bumpX || m.bumpZ) && dy < 1.5) {
    const fx = Math.floor(m.pos.x + m.wanderDir.x * 0.8), fz = Math.floor(m.pos.z + m.wanderDir.y * 0.8), fy = Math.floor(m.pos.y);
    if (isSolid(fx, fy + 1, fz) && callbacks.aiBreak) {
      callbacks.aiBreak(fx, fy + 1, fz);
      callbacks.aiBreak(fx, fy, fz);
      m.aiT = 0.7;
      return;
    }
  }
}

// Ray vs monster box. Returns nearest hit {mob, t} within maxD, or null.
export function raycastMobs(o, d, maxD) {
  let best = null;
  for (const m of mobs) {
    if (m.ally) continue;
    const min = [m.pos.x - m.half, m.pos.y, m.pos.z - m.half];
    const max = [m.pos.x + m.half, m.pos.y + m.height, m.pos.z + m.half];
    const oa = [o.x, o.y, o.z], da = [d.x, d.y, d.z];
    let t0 = 0, t1 = maxD;
    let ok = true;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(da[k]) < 1e-9) {
        if (oa[k] < min[k] || oa[k] > max[k]) { ok = false; break; }
      } else {
        let a = (min[k] - oa[k]) / da[k], b = (max[k] - oa[k]) / da[k];
        if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b);
        if (t0 > t1) { ok = false; break; }
      }
    }
    if (ok && (!best || t0 < best.t)) best = { mob: m, t: t0 };
  }
  return best;
}

// Damage a monster and knock it back, away from `from`. Big monsters are pushed less.
export function hitMob(mob, dmg, from, at) {
  if (mob.rs && at && rsOn) dmg = rsMobHit(mob, dmg, at);
  if (mob.def.shulker && mob.sh && mob.sh.open < 0.5) dmg *= 0.3;           // a closed Shulker's shell takes most of the blow
  if (mob.def.bedrock && !mob.bgOpen) return;     // a Bedrock Golem only feels a Bedrock weapon (bedrockgame.js opens it for the blow)
  if (mob.def.invulnerable) return;              // goblins, friendly ghosts and moon bunnies can't be hurt
  mob.hp -= dmg;
  if (florenceReady(mob, performance.now() / 1000)) {            // cows are called Florence
    try { sayBubble(mob, FLORENCE_SAY, FLORENCE_SHOWN); } catch (e) { /* no canvas: skip the bubble */ }
    onCowTalk(FLORENCE_CHAT);
  }
  if (mob.heads && hydraHit(mob.heads, dmg)) mob.headsDirty = true;      // a head may fall off
  mob.hurt = 0.25;
  mob.playerHit = 5;
  mob.zcHit = true;                              // Zombie Curse: this one fights back from now on
  if (mob.def.neutral) mob.angry = 30;           // a piglin you hit fights back
  const dx = mob.pos.x - from.x, dz = mob.pos.z - from.z;
  const l = Math.hypot(dx, dz) || 1;
  const push = mob.boss ? 3 : mob.def.w > 1.5 ? 6 : 9;
  mob.kx = dx / l * push;
  mob.kz = dz / l * push;
  mob.knockT = 0.3;
  if (!mob.def.fly && !mob.def.water) mob.vel.y = 5;
  if (mob.def.animal) { mob.fleeT = 4; mob.fleeX = dx / l; mob.fleeZ = dz / l; }   // run away from whoever hit it
}

// Real Sword Fighting: pick the part from the hit point `at` ({ x, y, z }), change the damage and drop a limb if it comes off.
// Returns the damage to use.
function rsMobHit(mob, dmg, at) {
  const fy = (at.y - mob.pos.y) / mob.height;
  const lat = RS.sideOf(at.x, at.z, mob.pos.x, mob.pos.z, mob.group.rotation.y, mob.half);
  const res = RS.applyHit(mob.rs, RS.pickPart(fy, lat), dmg);
  mob.lastPart = res.part;
  for (const part of res.lost) {
    const idx = RS.PART_MESH[part], mesh = mob.group.children[idx];
    if (mesh) {
      mesh.visible = false;
      const wp = new THREE.Vector3(); mesh.getWorldPosition(wp);
      if (mob.group.parent) popLimb(mob.group.parent, wp.x, wp.y, wp.z, mob.def.parts[idx][6], 0.22, mob.pos.y);
    }
  }
  return res.dmg + res.extra;
}

export function blastMobs(cx, cy, cz, radius, dmg) {
  for (const m of hostilesWithin({ x: cx, y: cy, z: cz }, radius)) hitMob(m, dmg, { x: cx, z: cz });
}

export function mobCount() { return mobs.length; }

// ---------- Minecraft mobs part 2 (mobs2.js) ----------
const countOf = key => mobs.filter(m => m.key === key && m.hp > 0).length;
// What mob2Step needs from this file.
function mob2Ctx(player, dx, dy, dz, hd, dist, callbacks, opts) {
  return {
    player, dx, dy, dz, hd, dist, callbacks, opts, moveBody, getBlock, WATER: B.WATER, t: performance.now() / 1000,
    fx: fxSpawn, surface: surfaceY, party: p => partyNear(p.x, p.y, p.z), count: countOf,
    spawn: (key, pos) => { if (sceneRef) makeMob(sceneRef, key, new THREE.Vector3(pos.x, pos.y, pos.z), {}); },
  };
}
let sceneRef = null;
// One spawn try for the biome table (spawnTable in mobs2.js): the Overworld only; the Nether and the End use their own functions.
// opts.sleepless: nights without sleeping (phantoms).
function spawn2One(scene, playerPos, night, opts) {
  sceneRef = scene;
  if (opts.dim !== 'overworld') return;
  const angle = rnd() * Math.PI * 2, dist = 16 + rnd() * 20;
  const x = Math.floor(playerPos.x + Math.cos(angle) * dist), z = Math.floor(playerPos.z + Math.sin(angle) * dist);
  const biome = biomeAt(x, z), sy = surfaceY(x, z);
  if (sy < 1) return;
  const inWater = getBlock(x, SEA, z) === B.WATER && sy < SEA;
  let depth = 0;
  while (inWater && depth < 12 && getBlock(x, SEA - depth, z) === B.WATER) depth++;
  const underground = !inWater && playerPos.y < sy - 8;
  const counts = {};
  for (const m of mobs) if (m.def.m2 && m.hp > 0) counts[m.key] = (counts[m.key] || 0) + 1;
  const sleepless = (opts.sleepless || 0);
  const key = pickMob2({ dim: 'overworld', biome, night, inWater, depth, underground, zone: creakingZone(biome, x, z, BIOME.PALE_GARDEN), sleepless }, counts, rnd);
  if (!key) return;
  const def = MOBS[key];
  const hostile = !def.animal && !def.neutral;
  if (hostile && opts.peaceful) return;
  if (hostile && mobs.filter(m => !m.ally && !m.def.animal && !m.def.passive && !m.def.friendly).length >= 40 * (opts.capMul || 1)) return;
  if (key === 'phantom' && counts.phantom >= phantomCap({ nights: sleepless })) return;
  const pos = new THREE.Vector3();
  if (def.water) pos.set(x + 0.5, SEA - 1 - Math.floor(rnd() * Math.max(1, depth - 1)), z + 0.5);
  else if (def.fly && key === 'phantom') pos.set(x + 0.5, playerPos.y + 10 + rnd() * 4, z + 0.5);
  else if (def.fly) pos.set(x + 0.5, underground ? playerPos.y : sy + 3 + rnd() * 3, z + 0.5);
  else if (underground) { const py = Math.floor(playerPos.y); if (!standableAt(x, py, z)) return; pos.set(x + 0.5, py, z + 0.5); }
  else { if (getBlock(x, sy + 1, z) === B.WATER && key !== 'drowned') return; pos.set(x + 0.5, sy + 1, z + 0.5); }
  makeMob(scene, key, pos, { scale: opts.scale });
}
