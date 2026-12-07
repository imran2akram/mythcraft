// Zombie Curse: if lightning strikes you, you turn into a zombie. Zombies are left alone by monsters (until you hit one),
// but the sun burns you. Cure: a Golden Apple (while you have Weakness, if the game has it), /zombie off, or dying.
// All the logic lives here; main.js, mobs.js, mp.js, weather.js and commands.js only have a few hook lines.
// No new blocks, items or room topics.

export const STRIKE_RANGE = 3;      // a bolt this close (blocks, sideways) hits you
export const BURN_HP = 2;           // 1 heart a second
export const SKY_SCAN = 48;         // world height: how far up to look for a roof

// The zombie mob's own colours on the player model, with no name tag. (Same numbers as MOBS.zombie in mobs.js; a test
// checks they match. mobs.js imports this file, so it cannot be imported here.)
export const ZOMBIE_LOOK = { skin: 0x5b8f3a, hair: 0x5b8f3a, shirt: 0x2f7fa8, pants: 0x3b3f8a };

// ---------- pure rules (tested) ----------
// Did a bolt at block (x, z) strike a player standing at `p`?
export const struck = (p, x, z) => !!p && Math.hypot(p.x - (x + 0.5), p.z - (z + 0.5)) <= STRIKE_RANGE;

// Is there open sky over this spot? `solid(x, y, z)` says if a block is solid; we look from above the head upwards.
export function skyExposed(solid, x, y, z) {
  for (let yy = Math.floor(y) + 2; yy < SKY_SCAN; yy++) if (solid(Math.floor(x), yy, Math.floor(z))) return false;
  return true;
}

// Does the sun burn a zombie right now? c: { dim, day, exposed, wet, rain, helmet, gm }.
export const burns = c => c.dim === 'overworld' && !!c.day && !!c.exposed && !c.wet && !c.rain && !c.helmet
  && c.gm !== 'creative' && c.gm !== 'spectator';

// Does a Golden Apple cure you? With Weakness in the game it needs the effect; without it, any Golden Apple does.
export const apple = (isGolden, hasWeakness, weaknessExists) => !!isGolden && (!weaknessExists || !!hasWeakness);

// Does this monster ignore a zombie player? Bosses do not; a monster the player hit (m.zcHit) fights back.
export const ignores = (camo, m) => !!camo && !m.boss && !m.zcHit;

// Presence: one small field, zc:1. Anything else is not cursed.
export const readPresence = pr => !!pr && pr.zc === 1;

// ---------- the curse itself ----------
let cursed = false, burnT = 0, env = null;
export const isCursed = () => cursed;
export const active = isCursed;
export const look = () => (cursed ? ZOMBIE_LOOK : null);              // for the player model
export const presenceExtra = () => (cursed ? { zc: 1 } : {});         // for the room presence
export const save = () => cursed;                                    // one boolean in the world save
export const reset = () => { cursed = false; burnT = 0; };

// env: { toast(title, text), burnMsg(text), damage(hp), rebuild(), enabled(), state() -> burns() input + x, y, z, solid }
export function init(e) { env = e; }

// Turn the curse on or off. Returns true if it changed. Classic rules (enabled() false) never curse.
export function set(on, msg = null) {
  on = !!on && (!env || env.enabled());
  if (on === cursed) return false;
  cursed = on;
  burnT = 0;
  if (env) { env.rebuild(); if (msg) env.toast(msg[0], msg[1]); }
  return true;
}
const CURSE_MSG = ['⚡🧟 You turned into a zombie!', 'Monsters ignore you now, but the sun burns!'];
const CURE_MSG = ["✨ You're human again!", 'The curse is gone.'];
export const curse = () => set(true, CURSE_MSG);
export const cure = () => set(false, CURE_MSG);
export const command = on => (on ? curse() : cure());               // /zombie on|off
export const onDeath = () => { cursed = false; burnT = 0; };         // you respawn as yourself (no message)
export function load(s) { cursed = s === true && (!env || env.enabled()); burnT = 0; return cursed; }

export function onStrike(p, x, z) { if (struck(p, x, z)) curse(); }

// Golden Apple eaten: cures you if the rules say so. Returns true if cured.
export function onEat(itemId, goldenId, hasWeakness = false, weaknessExists = false) {
  return cursed && apple(itemId === goldenId, hasWeakness, weaknessExists) && cure();
}

// Every frame. The sun hurts once a second while you stand in it.
export function tick(dt) {
  if (!cursed || !env) return;
  const s = env.state();
  if (!burns({ ...s, exposed: skyExposed(env.solid, s.x, s.y, s.z) })) { burnT = 0; return; }
  burnT += dt;
  if (burnT >= 1) { burnT = 0; env.damage(BURN_HP); env.burnMsg('🔥 The sun is burning you! Find shade or water!'); }
}
