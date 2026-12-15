// Void rules, no Three.js: the Void Compass line, who can mine the Void Block, void damage and the room check for big crafts.
import { voidSpot } from './voidgen.js';

export const VOID_Y = -3;                  // below this height you are out of the world (the world bottom is y = 0)
export const VOID_DAMAGE = 4;              // hit points every VOID_EVERY seconds, like Minecraft
export const VOID_EVERY = 0.5;
export const VOID_RESCUE_AFTER = 3;        // seconds in the void before Void or Nightmare armour sends you back
export const VOID_SLOW_FALL = 1.5;         // the fastest you fall in the void wearing it
export const COMPASS_EXACT = 100;          // closer than this the compass shows the real coordinates
export const VOID_TIERS = ['void', 'nightmare'];

const CARDS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const ARROWS = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'];
const step8 = a => ((Math.round(-a / (Math.PI / 4)) % 8) + 8) % 8;

// The Void Compass line. `mined` is true once the Void Block is gone. Yaw 0 looks toward -z; turning left raises yaw.
export function compassLine(seed, mined, dim, px, py, pz, yaw) {
  if (dim !== 'nether') return '🌌 The void is in the Nether…';
  if (mined) return '🌌 The Void Block has been taken. The compass is quiet.';
  const s = voidSpot(seed);
  const dx = s.x + 0.5 - px, dy = s.y + 0.5 - py, dz = s.z + 0.5 - pz;
  const d = Math.round(Math.hypot(dx, dy, dz));
  const want = Math.atan2(-dx, -dz);
  const arrow = ARROWS[step8(want - yaw)];
  if (d <= COMPASS_EXACT) return `🌌 Void Block at ${s.x} ${s.y} ${s.z}   ${arrow} ${d} blocks`;
  return `🌌 Void ${arrow} ${d} blocks to the ${CARDS[step8(want)]}`;
}

// Only a Bedrock Pickaxe (matforge.js marks its tool entry `bedrock`) breaks the Void Block.
export const canMineVoid = tool => !!tool && tool.kind === 'pickaxe' && tool.bedrock === true;
export const WONT_BREAK = ['This block won\'t break…', 'Try a Bedrock Pickaxe.'];

// Is the whole set (four pieces) Void or Nightmare armour? `tierOf(stack)` gives the tier name of a worn piece.
export const voidProof = (worn, tierOf) => !!worn && worn.length >= 4 && [0, 1, 2, 3].every(i => !!worn[i] && VOID_TIERS.includes(tierOf(worn[i])));

export const newVoidState = () => ({ t: 0, hurtT: 0, safe: null, safeT: 0 });
// Remember a spot you stood on (every half second while on the ground, in the world).
export function noteSafe(st, dt, pos, onGround) {
  st.safeT += dt;
  if (onGround && pos.y >= 1 && st.safeT >= 0.5) { st.safe = { x: pos.x, y: pos.y, z: pos.z }; st.safeT = 0; }
}
// One frame: { hurt, slowFall, teleport }. `active` is false for Creative, flying and spectating.
export function voidStep(st, dt, { y, proof, active }) {
  const out = { hurt: 0, slowFall: false, teleport: false };
  if (!active || y >= VOID_Y) { st.t = 0; st.hurtT = 0; return out; }
  st.t += dt;
  if (proof) {
    out.slowFall = true;
    if (st.t >= VOID_RESCUE_AFTER) { out.teleport = true; st.t = 0; }
    return out;
  }
  st.hurtT -= dt;
  if (st.hurtT <= 0) { out.hurt = VOID_DAMAGE; st.hurtT = VOID_EVERY; }
  return out;
}

// Is there room in `inv` (slots of { id, count } or null) for `n` of `id`? Big crafts (1 Void Block makes 64) must not lose items.
export function hasRoomFor(inv, id, n, stackMax, unstackable = false) {
  let room = 0;
  for (const s of inv) {
    if (!s) room += unstackable ? 1 : stackMax;
    else if (s.id === id && !unstackable && !s.mid) room += Math.max(0, stackMax - s.count);
    if (room >= n) return true;
  }
  return room >= n;
}
