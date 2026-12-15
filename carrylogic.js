// Carry a build: the rules (no Three.js, no page). A selection is a Map of "x,y,z" -> [x, y, z].
// A carried build is { name, blocks: [[dx, dy, dz, id, dataOrNull], ...] } relative to the lowest north-west selected block
// (the smallest x, y and z). It lives on the inventory stack as `stack.carry`.
import { B, BLOCKS, UNBREAKABLE } from './blocks.js';

export const MAX_BLOCKS = 2000;          // most blocks in one carried build
export const MAX_NAME = 24;
export const MAX_BOX_VOLUME = 200000;    // an area pick bigger than this is refused (keeps the game quick)
export const HOLD_MS = 500;              // a long press adds the whole box

// Blocks that can never be carried: bedrock and the other unbreakables, every portal and gateway, water and lava.
const FORBIDDEN = new Set([...UNBREAKABLE, B.BEDROCK, B.WATER, B.LAVA,
  ...Object.keys(B).filter(k => /PORTAL|GATEWAY/.test(k)).map(k => B[k])]);
export const canCarry = id => id > 0 && id < 1000 && !!BLOCKS[id] && !FORBIDDEN.has(id);
// Placing a build only fills these.
export const isReplaceable = id => id === 0 || id === B.WATER || id === B.LAVA;

export const key = (x, y, z) => `${x},${y},${z}`;
export const newSelection = () => new Map();

// Tap a block: add it, or take it out when it is already selected. Returns 'added', 'removed', 'full' or 'forbidden'.
export function toggle(sel, x, y, z, id) {
  const k = key(x, y, z);
  if (sel.has(k)) { sel.delete(k); return 'removed'; }
  if (!canCarry(id)) return 'forbidden';
  if (sel.size >= MAX_BLOCKS) return 'full';
  sel.set(k, [x, y, z]);
  return 'added';
}

// Add every carryable block in the box between two corners. Returns { added, skipped, full, tooBig }.
export function addBox(sel, a, b, getId) {
  const lo = [0, 1, 2].map(i => Math.min(a[i], b[i])), hi = [0, 1, 2].map(i => Math.max(a[i], b[i]));
  const out = { added: 0, skipped: 0, full: false, tooBig: false };
  if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > MAX_BOX_VOLUME) { out.tooBig = true; return out; }
  for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) {
    const id = getId(x, y, z), k = key(x, y, z);
    if (id === 0 || sel.has(k)) continue;
    if (!canCarry(id)) { out.skipped++; continue; }
    if (sel.size >= MAX_BLOCKS) { out.full = true; return out; }
    sel.set(k, [x, y, z]);
    out.added++;
  }
  return out;
}

// A name must be 1 to 24 letters, numbers and spaces. Returns the trimmed name, or null.
export function cleanName(s) {
  if (typeof s !== 'string') return null;
  const t = s.trim().replace(/ +/g, ' ');
  return t.length >= 1 && t.length <= MAX_NAME && /^[A-Za-z0-9 ]+$/.test(t) ? t : null;
}

const copy = d => (d === null || d === undefined ? null : JSON.parse(JSON.stringify(d)));

// Turn the selection into a carried build. `read(x, y, z)` gives { id, data }. Blocks that changed to something
// uncarryable since they were picked are left out. Returns { carry, positions } or null when nothing is left.
export function encode(sel, name, read) {
  const n = cleanName(name);
  if (!n) return null;
  const cells = [];
  for (const [x, y, z] of sel.values()) {
    const r = read(x, y, z);
    if (r && canCarry(r.id)) cells.push([x, y, z, r.id, copy(r.data)]);
  }
  if (!cells.length) return null;
  const mn = [0, 1, 2].map(i => Math.min(...cells.map(c => c[i])));
  const blocks = cells.map(c => [c[0] - mn[0], c[1] - mn[1], c[2] - mn[2], c[3], c[4]]);
  return { carry: { name: n, blocks }, positions: cells.map(c => [c[0], c[1], c[2]]) };
}

export const carryLabel = c => `📦 ${c.name} (${c.blocks.length} block${c.blocks.length === 1 ? '' : 's'})`;

// Check carry data from a save or another player. Returns clean data or null.
export function cleanCarry(c) {
  if (!c || typeof c !== 'object' || !Array.isArray(c.blocks)) return null;
  const name = cleanName(c.name);
  if (!name) return null;
  const blocks = [];
  for (const b of c.blocks.slice(0, MAX_BLOCKS)) {
    if (!Array.isArray(b) || b.length < 4 || !b.slice(0, 3).every(Number.isInteger) || !canCarry(b[3])) continue;
    if (b[0] < 0 || b[1] < 0 || b[2] < 0 || b[0] > 4000 || b[1] > 4000 || b[2] > 4000) continue;
    blocks.push([b[0], b[1], b[2], b[3], b[4] && typeof b[4] === 'object' ? b[4] : null]);
  }
  return blocks.length ? { name, blocks } : null;
}

// Size of a build as [width (x), height (y), depth (z)].
export function sizeOf(blocks) {
  const s = [0, 0, 0];
  for (const b of blocks) for (let i = 0; i < 3; i++) s[i] = Math.max(s[i], b[i] + 1);
  return s;
}

// Turn a build 90 degrees clockwise (seen from above) `turns` times; it stays in the corner at 0,0,0.
export function rotate(blocks, turns) {
  let out = blocks;
  for (let t = ((turns % 4) + 4) % 4; t > 0; t--) {
    const depth = sizeOf(out)[2];
    out = out.map(([x, y, z, id, d]) => [depth - 1 - z, y, x, id, d]);
  }
  return out;
}

// Where each block lands when the build's corner is at (ox, oy, oz).
export const cellsAt = (blocks, ox, oy, oz) => blocks.map(([x, y, z, id, d]) => [ox + x, oy + y, oz + z, id, d]);

// Can the build go here? Every spot must be air or replaceable (and allowed by `ok`). Returns { ok, blocked: [[x, y, z]] }.
export function checkPlace(cells, getId, ok = () => true) {
  const blocked = [];
  for (const [x, y, z] of cells) if (!isReplaceable(getId(x, y, z)) || !ok(x, y, z)) blocked.push([x, y, z]);
  return { ok: blocked.length === 0, blocked };
}

// Survival uses the item up and takes the blocks out of the world; Creative copies and keeps the item.
export const removesBlocks = mode => mode !== 'creative';
export const usesUpItem = mode => mode !== 'creative';

// Put the build corner so the build is centred over the aimed spot.
export function cornerFor(blocks, tx, ty, tz) {
  const [w, , d] = sizeOf(blocks);
  return [tx - Math.floor(w / 2), ty, tz - Math.floor(d / 2)];
}
