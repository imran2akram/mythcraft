// The powers a player can pick. Active powers use E, passive ones are always on.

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
