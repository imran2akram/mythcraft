// Block Lab: the Mythcraft world as plain data (no DOM, no three.js), so it can be tested.
// Nothing here moves by itself: only blocks run by the player change it. The one exception is
// the player marker falling, and only after a "turn world gravity on" block ran.
export const GROUND = 16; // the ground spans -16..16 on x and z
const MAX_BLOCKS = 3000;
const MAX_MOBS = 30;
const G = 0.01; // blocks per frame per frame
const FALL_CAP = 0.5;
const JUMP_UNIT = 0.05; // a jump of 5 rises about 3 blocks

const COLORS = {
  stone: '#8d9096', dirt: '#8b5e3c', grass: '#5fae4b', planks: '#c19a5b', wood: '#7b5a34', log: '#7b5a34', glass: '#bfe6f2',
  sand: '#e6d595', water: '#3f7fd9', lava: '#e8651c', gold: '#f2c93a', diamond: '#5fe0e0', brick: '#b0523c', wool: '#f1f1f1',
};
const UNKNOWN = '#9a9a9a';
export function blockColor(name) {
  const n = String(name || '');
  if (COLORS[n]) return COLORS[n];
  for (const k of Object.keys(COLORS)) if (n.includes(k)) return COLORS[k];
  return UNKNOWN;
}
const MOBS = { cow: ['#6b4a34', '#f1f1f1'], pig: ['#eaa0b0', '#d98a9b'], sheep: ['#f1f1f1', '#cfcfcf'], chicken: ['#f4f4f4', '#e8a33a'], zombie: ['#4f9d69', '#3f6fb5'], creeper: ['#5fae4b', '#3d7a30'], skeleton: ['#dcdcdc', '#b8b8b8'] };
export function mobColors(name) {
  const n = String(name || '');
  if (MOBS[n]) return MOBS[n];
  for (const k of Object.keys(MOBS)) if (n.includes(k)) return MOBS[k];
  return ['#a98a5e', '#7d6440'];
}

export class WorldModel {
  constructor() { this.reset(); }
  reset() {
    this.blocks = new Map(); // "x,y,z" -> { x, y, z, name }
    this.cols = new Map(); // "x,z" -> [y, ...]
    this.mobs = [];
    this.night = false;
    this.gravity = false;
    this.player = { x: 0, y: 0, z: 0, vy: 0 };
    this.vBlocks = (this.vBlocks || 0) + 1; this.vPlayer = (this.vPlayer || 0) + 1; this.vSky = (this.vSky || 0) + 1;
  }
  // actions from the Mythcraft blocks (the same shape as mod codes)
  apply(a) {
    switch (a.do) {
      case 'placeBlock': {
        const k = a.x + ',' + a.y + ',' + a.z;
        if (!this.blocks.has(k)) {
          if (this.blocks.size >= MAX_BLOCKS) return;
          const ck = a.x + ',' + a.z;
          if (!this.cols.has(ck)) this.cols.set(ck, []);
          this.cols.get(ck).push(a.y);
        }
        this.blocks.set(k, { x: a.x, y: a.y, z: a.z, name: a.name });
        this.vBlocks++;
        break;
      }
      case 'spawnMob': {
        if (this.mobs.length >= MAX_MOBS) return;
        const i = this.mobs.length;
        this.mobs.push({ name: a.name, x: ((i % 5) * 3) - 6, z: 4 + Math.floor(i / 5) * 3 });
        this.vBlocks++;
        break;
      }
      case 'setTime': this.night = a.time === 'night'; this.vSky++; break;
      case 'teleport':
        this.player.x = a.x; this.player.y = Math.max(0, a.y); this.player.z = a.z; this.player.vy = 0; this.vPlayer++;
        break;
      default: break; // chat and give item show up as text, not in the world
    }
  }
  // actions from the player-marker blocks
  applyWorld(a) {
    const p = this.player;
    if (a.do === 'gravity') { this.gravity = !!a.on; if (!a.on) p.vy = 0; } else if (a.do === 'jump') {
      if (this.onGround()) p.vy = a.power * JUMP_UNIT;
    } else if (a.do === 'move') {
      const d = { FORWARD: [0, -1], BACK: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] }[a.dir] || [0, 0];
      p.x = Math.max(-GROUND, Math.min(GROUND, p.x + d[0] * a.n));
      p.z = Math.max(-GROUND, Math.min(GROUND, p.z + d[1] * a.n));
    }
    this.vPlayer++;
  }
  // top of the highest block under the marker (0 = the ground)
  floorAt(x, z, feetY) {
    const col = this.cols.get(Math.round(x) + ',' + Math.round(z));
    let f = 0;
    if (col) for (const y of col) if (y <= feetY + 0.01 && y > f) f = y;
    return f;
  }
  onGround() { const p = this.player; return p.y <= this.floorAt(p.x, p.z, p.y) + 0.001; }
  step() {
    if (!this.gravity) return;
    const p = this.player;
    const before = p.y; const bv = p.vy;
    p.vy = Math.max(-FALL_CAP, p.vy - G);
    let ny = p.y + p.vy;
    if (p.vy <= 0) {
      const f = this.floorAt(p.x, p.z, p.y);
      if (ny <= f) { ny = f; p.vy = 0; }
    }
    p.y = ny;
    if (ny !== before || p.vy !== bv) this.vPlayer++;
  }
}
