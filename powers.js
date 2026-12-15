import { NEW_POWERS } from './characters.js';

// Every power a creature can have. Each creature in progress.js gets two of these, chosen to suit it.
// Active powers are used with E (first power) or Q (second power). Passive ones are always on.

export const POWERS = {
  // movement
  dash:        { name: 'Dash',          type: 'active',  desc: 'Burst forward. Hits monsters you run through.' },
  glide:       { name: 'Glide',         type: 'active',  desc: 'Hold the power key while falling to drift slowly.' },
  superJump:   { name: 'Super Jump',    type: 'active',  desc: 'Leap high from the ground.' },
  flight:      { name: 'Flight',        type: 'active',  desc: 'Toggle flying. Space up, Shift down.' },
  blink:       { name: 'Blink',         type: 'active',  desc: 'Teleport forward through open space.' },
  tidalRush:   { name: 'Tidal Rush',    type: 'active',  desc: 'Move much faster for a few seconds, even in water.' },
  tunnel:      { name: 'Tunnel',        type: 'active',  desc: 'Dig down two blocks.' },
  // destruction and crowd control
  blast:       { name: 'Blast',         type: 'active',  desc: 'Clear blocks in a radius around you.' },
  earthquake:  { name: 'Earthquake',    type: 'active',  desc: 'Shake the ground. Hurts and throws nearby monsters.' },
  gust:        { name: 'Gust',          type: 'active',  desc: 'A blast of wind that pushes monsters away.' },
  howl:        { name: 'Howl',          type: 'active',  desc: 'Scare nearby monsters so they stop chasing you.' },
  frostNova:   { name: 'Frost Nova',    type: 'active',  desc: 'Freeze nearby monsters so they move slowly.' },
  // magic and attacks
  fireBreath:  { name: 'Fire Breath',   type: 'active',  desc: 'Breathe fire in a cone in front of you.' },
  lightning:   { name: 'Lightning',     type: 'active',  desc: 'Strike the nearest monster with lightning.' },
  lifeDrain:   { name: 'Life Drain',    type: 'active',  desc: 'Drain life from the nearest monster and heal a little.' },
  raiseDead:   { name: 'Raise the Dead', type: 'active', desc: 'Raise two undead allies that fight monsters for you.' },
  healingLight:{ name: 'Healing Light', type: 'active',  desc: 'Heal yourself.' },
  invisibility:{ name: 'Invisibility',  type: 'active',  desc: 'Monsters lose track of you for a while.' },
  banish:      { name: 'Banish',        type: 'active',  desc: 'Destroy the monster you look at (or the nearest one), even a boss. Every 20 seconds.' },
  // passive
  fastMine:    { name: 'Fast Mine',     type: 'passive', desc: 'Breaking blocks takes a quarter of the time.' },
  speed:       { name: 'Swift',         type: 'passive', desc: 'Walk 50% faster.' },
};
// The newer powers live in characters.js with their effects and challenges; add them here without the challenge.
for (const [k, p] of Object.entries(NEW_POWERS)) {
  const { challenge, ...rest } = p;
  POWERS[k] = rest;
}
export const POWER_KEYS = Object.keys(POWERS);
