// Outer End helpers with no Three.js and no world: Elytra gliding, Firework Rocket boost, Chorus Fruit
// teleport, Shulker Box contents and End City loot. Tests load this file on its own.
import { END_I } from './endblocks.js';

// ---------- Elytra: gliding ----------
// The Elytra counts as worn when it is anywhere in the hotbar (slots 0-8), so there is no armour screen to learn.
export const ELYTRA_SLOTS = 9;
export const hasElytra = inv => { for (let i = 0; i < ELYTRA_SLOTS; i++) if (inv[i] && inv[i].id === END_I.ELYTRA) return true; return false; };

// Glider physics, Minecraft style, in steps of 1/20 s. Velocity is in blocks per second. `look` is a unit vector
// (y up). Looking down makes you fall faster and gain speed, looking up trades speed for height, and gliding level
// sinks slowly.
export const GLIDE_TICK = 0.05;
export const GLIDE_GRAVITY = 0.08;          // blocks per tick, per tick
export const ROCKET_SECONDS = 1;            // how long one Firework Rocket pushes
export const ROCKET_SPEED = 1.1;            // blocks per tick the rocket pulls you up to (about 22 blocks a second)
export const GLIDE_LAND_SPEED = 12;         // landing faster than this (blocks a second, downwards) hurts

// One tick. `v` is in blocks per tick and is changed in place.
export function glideTick(v, look, boost = false) {
  const hl = Math.hypot(look.x, look.z);
  const lift = hl * hl;                                  // cos(pitch) squared
  v.y += GLIDE_GRAVITY * (-1 + lift * 0.75);
  if (v.y < 0 && hl > 0) {                               // falling turns into forward speed
    const m = v.y * -0.1 * lift;
    v.x += look.x * m / hl; v.z += look.z * m / hl; v.y += m;
  }
  const hs = Math.hypot(v.x, v.z);
  if (look.y > 0 && hl > 0) {                            // looking up trades speed for height
    const m = hs * look.y * 0.04;
    v.x -= look.x * m / hl; v.z -= look.z * m / hl; v.y += m * 3.2;
  }
  if (hl > 0) {                                          // the wings steer you where you look
    v.x += (look.x / hl * hs - v.x) * 0.1;
    v.z += (look.z / hl * hs - v.z) * 0.1;
  }
  if (boost) {                                           // Firework Rocket
    v.x += look.x * 0.1 + (look.x * ROCKET_SPEED - v.x) * 0.5;
    v.y += look.y * 0.1 + (look.y * ROCKET_SPEED - v.y) * 0.5;
    v.z += look.z * 0.1 + (look.z * ROCKET_SPEED - v.z) * 0.5;
  }
  v.x *= 0.98; v.y *= 0.98; v.z *= 0.98;
}

// A glide in progress: { vx, vy, vz (blocks a second), acc (leftover time), boost (seconds of rocket left) }.
export const newGlide = (vx = 0, vy = 0, vz = 0) => ({ vx, vy, vz, acc: 0, boost: 0 });

// Advance a glide by `dt` seconds. Returns the state (changed in place).
export function glideStep(g, look, dt) {
  g.acc += dt;
  const v = { x: g.vx * GLIDE_TICK, y: g.vy * GLIDE_TICK, z: g.vz * GLIDE_TICK };
  while (g.acc >= GLIDE_TICK) {
    g.acc -= GLIDE_TICK;
    glideTick(v, look, g.boost > 0);
    g.boost = Math.max(0, g.boost - GLIDE_TICK);
  }
  g.vx = v.x / GLIDE_TICK; g.vy = v.y / GLIDE_TICK; g.vz = v.z / GLIDE_TICK;
  return g;
}

// Hurt when you hit the ground (or a wall) too fast: 1 heart for every 2 blocks a second over the limit.
export const glideCrashDamage = speed => (speed > GLIDE_LAND_SPEED ? Math.max(1, Math.floor((speed - GLIDE_LAND_SPEED) / 2)) : 0);

// ---------- Chorus Fruit ----------
// A random spot within `range` blocks where you can stand, or null. `standable(x, y, z)` is the world's test;
// `rnd` returns a number from 0 up to 1.
export function chorusTarget(pos, rnd, standable, range = 8) {
  for (let tries = 0; tries < 24; tries++) {
    const fx = Math.floor(pos.x + (rnd() * 2 - 1) * range), fz = Math.floor(pos.z + (rnd() * 2 - 1) * range);
    for (let y = Math.floor(pos.y + range); y >= Math.floor(pos.y - range); y--) {
      if (!standable(fx, y, fz)) continue;
      if (Math.hypot(fx + 0.5 - pos.x, y - pos.y, fz + 0.5 - pos.z) <= range) return { x: fx + 0.5, y, z: fz + 0.5 };
      break;
    }
  }
  return null;
}

// ---------- Shulker Boxes ----------
// A box in your hand keeps what was inside it as `box` on its inventory stack: 27 slots, each null or {id, count}.
export const BOX_SIZE = 27;

// Copy the slots of a container into the form kept on a stack. null when the box is empty.
export function packBox(slots, valid = () => true) {
  const out = [];
  let any = false;
  for (let i = 0; i < BOX_SIZE; i++) {
    const s = slots && slots[i];
    if (s && s.count > 0 && valid(s.id)) { out.push(JSON.parse(JSON.stringify(s))); any = true; } else out.push(null);
  }
  return any ? out : null;
}

// Fresh container slots from a kept box (new objects, so a placed box never shares them with the item).
export function unpackBox(box, valid = () => true) {
  const out = new Array(BOX_SIZE).fill(null);
  if (Array.isArray(box)) for (let i = 0; i < BOX_SIZE; i++) if (box[i] && box[i].count > 0 && valid(box[i].id)) out[i] = JSON.parse(JSON.stringify(box[i]));
  return out;
}

// Empty a container in place (so breaking the box does not spill what is now in the item).
export function emptySlots(slots) { for (let i = 0; i < slots.length; i++) slots[i] = null; }

// ---------- loot ----------
// Item ids of the base game (test/endextras.test.mjs checks them against items.js).
const L = { DIAMOND: 1002, IRON_INGOT: 1004, GOLD_INGOT: 1054, IRON_SWORD: 1016, IRON_PICKAXE: 1012, DIAMOND_SWORD: 1017,
  DIAMOND_PICKAXE: 1013, DIAMOND_AXE: 1021, DIAMOND_SHOVEL: 1025, IRON_AXE: 1020 };
const GEAR = [L.IRON_SWORD, L.IRON_PICKAXE, L.IRON_AXE, L.DIAMOND_SWORD, L.DIAMOND_PICKAXE, L.DIAMOND_AXE, L.DIAMOND_SHOVEL];
export const LOOT_IDS = L;

// What an End City chest holds. `r(n)` gives a number from 0 up to 1 for each roll n (the same for the same chest).
export function endCityLoot(r) {
  const loot = [[L.DIAMOND, 2 + Math.floor(r(1) * 4)], [L.IRON_INGOT, 4 + Math.floor(r(2) * 7)]];
  if (r(3) < 0.7) loot.push([GEAR[Math.floor(r(4) * GEAR.length)], 1]);           // plain tools, no enchantments
  if (r(5) < 0.6) loot.push([END_I.SHULKER_SHELL, 1 + Math.floor(r(6) * 2)]);
  if (r(7) < 0.5) loot.push([L.GOLD_INGOT, 3 + Math.floor(r(8) * 5)]);
  if (r(9) < 0.4) loot.push([END_I.FIREWORK_ROCKET, 2 + Math.floor(r(10) * 4)]);
  return loot;
}

// The End Ship's chest: the Elytra, and some rockets to use it with.
export function endShipLoot(r) {
  return [[END_I.ELYTRA, 1], [END_I.FIREWORK_ROCKET, 4 + Math.floor(r(1) * 5)], [L.DIAMOND, 1 + Math.floor(r(2) * 3)],
    [L.IRON_INGOT, 3 + Math.floor(r(3) * 5)]];
}
