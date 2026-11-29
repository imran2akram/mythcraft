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
