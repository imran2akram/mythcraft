// Gadget rules (section H): plain data and small pure helpers. No Three.js here, so tests can load it.
import { GI } from './gadgetitems.js';

// Seconds before each gadget can be used again.
export const COOLDOWN = {
  [GI.SHRINK_RAY]: 1.5, [GI.GROW_RAY]: 1.5, [GI.TIME_CLOCK]: 30, [GI.PET_WHISTLE]: 3, [GI.MAGIC_MIRROR]: 20,
  [GI.BUBBLE_WAND]: 1.5, [GI.CANDY_WAND]: 15, [GI.BUILDER_WAND]: 0.5, [GI.XRAY_GOGGLES]: 20, [GI.COOKING_POT]: 1, [GI.PAINTBRUSH]: 0.2,
};
// Things that work while they are in your hotbar (boots, cloak, skates, magnet), or while held (umbrella).
export const HOTBAR_ACTIVE = new Set([GI.GRAVITY_BOOTS, GI.ROCKET_BOOTS, GI.INVIS_CLOAK, GI.ICE_SKATES, GI.ITEM_MAGNET]);
export const HOTBAR_SIZE = 9;
export const GADGET_IDS = Object.values(GI);

// ---------- shrink and grow rays ----------
export const SCALE_LEVELS = [0.5, 1, 2];     // Tiny, normal, Giant
export const SCALE_SECONDS = 90;             // how long the player stays tiny or giant
export const RAY_RANGE = 24;
// One step of a ray (dir -1 shrinks, +1 grows). A level is an index into SCALE_LEVELS (1 = normal).
export const stepLevel = (lvl, dir) => Math.max(0, Math.min(SCALE_LEVELS.length - 1, lvl + (dir < 0 ? -1 : 1)));
// A mob's health follows its size: half the health when tiny, double when giant (never under 1).
export const scaledHp = (hp, fromScale, toScale) => Math.max(1, Math.round(hp * toScale / fromScale));

// ---------- time-stop clock ----------
export const TIME_STOP_SECONDS = 5, TIME_STOP_RADIUS = 40;

// ---------- boots, umbrella, skates ----------
export const LOW_GRAVITY = 0.4;              // Gravity Boots: gravity is 40% of normal and jumps are higher
export const GRAVITY_JUMP = 1.5;
export const ROCKET_FUEL = 2.5, ROCKET_THRUST = 11, ROCKET_REFILL = 1.2;   // seconds of fuel, climb speed, fuel per second on the ground
export const UMBRELLA_FALL = -2.2;           // slowest fall speed (blocks per second)
export const SKATE_ICE = 1.6, SKATE_OTHER = 1.15;
export const MAGNET_RANGE = 8, MAGNET_SPEED = 9;

// How fast a Rocket Boots wearer climbs this frame. Returns the new fuel and vertical speed (or null for no thrust).
export function rocketStep(fuel, holding, onGround, dt) {
  if (onGround) return { fuel: Math.min(ROCKET_FUEL, fuel + ROCKET_REFILL * dt), vy: null };
  if (!holding || fuel <= 0) return { fuel, vy: null };
  return { fuel: Math.max(0, fuel - dt), vy: ROCKET_THRUST };
}

// ---------- builder wand ----------
export const ROW_LENGTH = 5;
// The cells of a row of `len` blocks beside the face you aimed at. `hit` is { x, y, z, nx, ny, nz } (the block and the face
// normal); the row runs sideways (the axis the player's right hand points along), centred on the cell next to the face.
export function rowCells(hit, rightX, rightZ, len = ROW_LENGTH) {
  const cx = hit.x + hit.nx, cy = hit.y + hit.ny, cz = hit.z + hit.nz;
  const alongX = Math.abs(rightX) >= Math.abs(rightZ);
  const dx = alongX ? 1 : 0, dz = alongX ? 0 : 1;
  const out = [];
  for (let k = 0; k < len; k++) { const o = k - Math.floor(len / 2); out.push([cx + dx * o, cy, cz + dz * o]); }
  return out;
}

// ---------- portal gun ----------
export const PORTAL_COLORS = [0x3aa0ff, 0xff8a1a];     // blue first, orange second
export const PORTAL_RANGE = 40, PORTAL_COOLDOWN = 1.2;
// A portal is a block face: { x, y, z, nx, ny, nz, dim }. Is a body (feet `pos`, half width, height) touching it?
export function portalTouch(p, pos, half, height) {
  const cx = p.x + 0.5, cy = p.y + 0.5, cz = p.z + 0.5;
  const reach = 0.2;                                   // how close to the face counts as stepping in
  if (p.ny !== 0) {                                    // floor or ceiling
    if (Math.abs(pos.x - cx) > 0.5 + half * 0.5 || Math.abs(pos.z - cz) > 0.5 + half * 0.5) return false;
    return p.ny > 0 ? Math.abs(pos.y - (p.y + 1)) < reach : Math.abs(pos.y + height - p.y) < reach;
  }
  if (pos.y + height < p.y || pos.y > p.y + 1) return false;        // wall: stand level with the tile
  const wallX = p.nx !== 0;
  const face = wallX ? cx + p.nx * 0.5 : cz + p.nz * 0.5;
  const across = wallX ? pos.z - cz : pos.x - cx;
  const along = wallX ? pos.x : pos.z;
  const n = wallX ? p.nx : p.nz;
  return Math.abs(across) <= 0.5 + half * 0.5 && (along - face) * n >= -0.05 && (along - face) * n <= half + reach;
}
// Where you come out of a portal: in front of its face, and the speed you leave with.
export function portalExit(p, height) {
  const x = p.x + 0.5 + p.nx * 0.9, z = p.z + 0.5 + p.nz * 0.9;
  const y = p.ny > 0 ? p.y + 1.05 : p.ny < 0 ? p.y - height - 0.05 : p.y;
  return { x, y, z, vx: p.nx * 5, vy: p.ny > 0 ? 6 : p.ny < 0 ? -2 : 0, vz: p.nz * 5 };
}
// The portal that stepping into `from` leads to: the other colour, if it is placed.
export const otherPortal = (portals, from) => portals[from === 0 ? 1 : 0] || null;

// ---------- x-ray goggles ----------
export const XRAY_SECONDS = 5, XRAY_RADIUS = 12, XRAY_MAX = 600;
export const ORE_COLORS = { Coal: 0x333333, Iron: 0xd8a880, 'Gold Ore': 0xffd23a, Diamond: 0x5ee6e6, 'Redstone Ore': 0xff2a2a,
  'Magic Crystal Ore': 0xc06bff, 'Emerald Ore': 0x2aea5a, 'Nether Quartz Ore': 0xf2ede4, 'Ancient Debris': 0x8a5a3a, 'Copper Ore': 0xe0894a };
// Does a block name look like an ore? `names` maps nothing here, this just checks the words.
export const isOreName = name => /\bore\b/i.test(name) || /^(coal|iron|diamond)$/i.test(name) || /ancient debris/i.test(name);
// Ore cells within r of a point: [{ x, y, z, id }]. `getBlock(x, y, z)` and `isOre(id)` come from the game.
export function findOres(getBlock, isOre, cx, cy, cz, r = XRAY_RADIUS, max = XRAY_MAX) {
  const out = [];
  const x0 = Math.floor(cx), y0 = Math.floor(cy), z0 = Math.floor(cz);
  for (let x = x0 - r; x <= x0 + r; x++) for (let z = z0 - r; z <= z0 + r; z++) for (let y = Math.max(0, y0 - r); y <= y0 + r; y++) {
    if ((x - x0) ** 2 + (y - y0) ** 2 + (z - z0) ** 2 > r * r) continue;
    const id = getBlock(x, y, z);
    if (id && isOre(id)) { out.push({ x, y, z, id }); if (out.length >= max) return out; }
  }
  return out;
}

// ---------- magic paintbrush ----------
export const PAINT_COLORS = ['#ff3a3a', '#ff9a2a', '#ffe03a', '#3adf5a', '#3ab8ff', '#8a5aff', '#ff6ab8', '#f5f5f5', '#2a2a2a'];
export const PAINT_NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Pink', 'White', 'Black'];
export const PAINT_MAX = 400;                          // painted blocks; the oldest paint fades away after this
// Add paint to a list [{ x, y, z, d, c }]: the same block just changes colour; the oldest goes when the list is full.
export function addPaint(list, x, y, z, dim, c) {
  const i = list.findIndex(p => p.x === x && p.y === y && p.z === z && p.d === dim);
  if (i >= 0) list.splice(i, 1);
  list.push({ x, y, z, d: dim, c: c % PAINT_COLORS.length });
  while (list.length > PAINT_MAX) list.shift();
  return list;
}
export function cleanPaint(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(p => p && [p.x, p.y, p.z].every(Number.isInteger) && typeof p.d === 'string' && Number.isInteger(p.c) && p.c >= 0 && p.c < PAINT_COLORS.length).slice(-PAINT_MAX);
}

// ---------- cooking pot ----------
// A recipe needs some of each group (any id in `ids`). The dishes are new foods, with food points in DISH_FOODS.
export const COOK_RECIPES = [
  { out: GI.MEAT_STEW, name: 'Meat Stew', needs: [{ ids: 'meat', n: 1 }, { ids: 'potato', n: 1 }, { ids: 'carrot', n: 1 }] },
  { out: GI.FISH_CHOWDER, name: 'Fish Chowder', needs: [{ ids: 'fish', n: 1 }, { ids: 'potato', n: 1 }] },
  { out: GI.VEGGIE_SOUP, name: 'Veggie Soup', needs: [{ ids: 'carrot', n: 1 }, { ids: 'potato', n: 1 }] },
  { out: GI.APPLE_PIE, name: 'Apple Pie', needs: [{ ids: 'apple', n: 1 }, { ids: 'wheat', n: 2 }] },
];
export const DISH_FOODS = { [GI.VEGGIE_SOUP]: 9, [GI.FISH_CHOWDER]: 10, [GI.MEAT_STEW]: 14, [GI.APPLE_PIE]: 10 };
export const recipeText = r => r.needs.map(n => `${n.n > 1 ? n.n + ' ' : ''}${n.ids}`).join(' + ');
// `groups` maps a group name to its item ids. Returns the first recipe you can cook and the exact { id: count } to take, or null.
export function findCook(groups, have) {
  for (const r of COOK_RECIPES) {
    const take = {};
    let ok = true;
    for (const need of r.needs) {
      let left = need.n;
      for (const id of groups[need.ids] || []) {
        const n = Math.min(left, (have[id] || 0) - (take[id] || 0));
        if (n > 0) { take[id] = (take[id] || 0) + n; left -= n; }
        if (left === 0) break;
      }
      if (left > 0) { ok = false; break; }
    }
    if (ok) return { recipe: r, take };
  }
  return null;
}

// ---------- camera and photo album ----------
export const ALBUM_MAX = 12, ALBUM_BYTES = 1500000, PHOTO_W = 320, PHOTO_H = 180;
export const ALBUM_KEY = 'blockRealms.photos';
// Add a photo (a dataURL), keep the last ALBUM_MAX, and drop the oldest while the total is too big.
export function addPhoto(list, url) {
  if (typeof url !== 'string' || !url.startsWith('data:image/') || url.length > ALBUM_BYTES / 2) return list.slice();
  const out = [...list, url].slice(-ALBUM_MAX);
  while (out.length > 1 && out.reduce((n, u) => n + u.length, 0) > ALBUM_BYTES) out.shift();
  return out;
}
export function loadAlbum(storage) {
  try {
    const list = JSON.parse(storage.getItem(ALBUM_KEY) || '[]');
    return Array.isArray(list) ? list.filter(u => typeof u === 'string' && u.startsWith('data:image/')).slice(-ALBUM_MAX) : [];
  } catch { return []; }
}
// Saves the list; if the browser says no (full or blocked) it tries again with fewer photos. Returns the list that was kept.
export function saveAlbum(storage, list) {
  let out = list.slice();
  for (;;) {
    try { storage.setItem(ALBUM_KEY, JSON.stringify(out)); return out; } catch { if (out.length <= 1) return out; out.shift(); }
  }
}

// ---------- megaphone ----------
export const BIG_PREFIX = '📢';
export const BIG_MAX = 60, BIG_SECONDS = 6;
// Chat text that starts with the megaphone sign shows big. Returns the words to show, or null.
export function bigText(line) {
  const m = /^(?:<[^>]{1,32}>\s*)?📢\s*(.+)$/u.exec(String(line));
  return m ? m[1].trim().slice(0, BIG_MAX) || null : null;
}
