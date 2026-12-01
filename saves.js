// Saved worlds, like Minecraft's Select World list. Kept in this browser only (localStorage).
// The list of worlds and each world's blocks are stored separately, so the list loads fast.

const LIST_KEY = 'blockRealms.worlds';
const dataKey = id => `blockRealms.world.${id}`;

export function listWorlds() {
  try {
    const list = JSON.parse(localStorage.getItem(LIST_KEY) || '[]');
    return list.sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
  } catch (e) {
    return [];
  }
}

// Add or update a world's details in the list. Returns false if the browser would not store it.
export function saveWorldMeta(meta) {
  try {
    const list = listWorlds().filter(w => w.id !== meta.id);
    list.push(meta);
    localStorage.setItem(LIST_KEY, JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadWorldData(id) {
  try {
    return JSON.parse(localStorage.getItem(dataKey(id)) || 'null');
  } catch (e) {
    return null;
  }
}

// Returns false if the browser is out of room (or storage is blocked).
export function saveWorldData(id, data) {
  try {
    localStorage.setItem(dataKey(id), JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}

export function deleteWorld(id) {
  try {
    localStorage.removeItem(dataKey(id));
    localStorage.setItem(LIST_KEY, JSON.stringify(listWorlds().filter(w => w.id !== id)));
  } catch (e) {
    // nothing else to do
  }
}

// ---------- save versions ----------
// v1 (no `v` field): item ids were 100-159. v2: items start at ITEM_BASE (1000), so a stored item id 100..999 moves up by 900.
export const SAVE_VERSION = 2;
const OLD_ITEM_MIN = 100, OLD_ITEM_MAX = 999, ITEM_SHIFT = 900;
export const migrateId = id => (Number.isInteger(id) && id >= OLD_ITEM_MIN && id <= OLD_ITEM_MAX ? id + ITEM_SHIFT : id);
export function migrateStack(s) {
  if (s && typeof s === 'object' && 'id' in s) s.id = migrateId(s.id);
  return s;
}
// Bring a loaded world save up to the current version (in place). Add every place a save stores item stacks here.
export function migrateSave(save) {
  if (!save || typeof save !== 'object') return save;
  if (Number.isInteger(save.v) && save.v >= SAVE_VERSION) return save;
  if (Array.isArray(save.inv)) save.inv.forEach(migrateStack);
  if (Array.isArray(save.furnaces)) for (const e of save.furnaces) if (Array.isArray(e) && e[4] && Array.isArray(e[4].slots)) e[4].slots.forEach(migrateStack);
  // block details (blockData: { dimension: [[x, y, z, { ... }], ...] }): item frames keep an id, containers keep stacks
  if (save.blockData && typeof save.blockData === 'object') {
    for (const list of Object.values(save.blockData)) {
      if (Array.isArray(list)) for (const e of list) if (Array.isArray(e) && e[3] && typeof e[3] === 'object') {
        if ('i' in e[3]) e[3].i = migrateId(e[3].i);                              // item frame
        if (Array.isArray(e[3].slots)) e[3].slots.forEach(migrateStack);          // chest, barrel, hopper, dropper
      }
    }
  }
  save.v = SAVE_VERSION;
  return save;
}
