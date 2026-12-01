// The Achievement Book, the Friends list and Emotes. Pure data and rules (the localStorage reads are wrapped in
// try/catch, so a blocked browser just forgets); main.js draws the screens. No Three.js.
import { B } from './blocks.js';

// ---------- achievements: each one counts a stat from the game's stat counters ----------
export const ACHIEVEMENTS = [
  { id: 'first', icon: '⚔️', name: 'First Blood', desc: 'Defeat a monster', stat: 'kill:*', goal: 1 },
  { id: 'hunter', icon: '🗡️', name: 'Monster Hunter', desc: 'Defeat 50 monsters', stat: 'kill:*', goal: 50 },
  { id: 'legend', icon: '🏆', name: 'Monster Legend', desc: 'Defeat 300 monsters', stat: 'kill:*', goal: 300 },
  { id: 'walk', icon: '🥾', name: 'Long Walk', desc: 'Walk 1000 blocks', stat: 'walk', goal: 1000 },
  { id: 'marathon', icon: '🏃', name: 'Marathon', desc: 'Walk 5000 blocks', stat: 'walk', goal: 5000 },
  { id: 'builder', icon: '🧱', name: 'Builder', desc: 'Place 100 blocks', stat: 'place', goal: 100 },
  { id: 'architect', icon: '🏰', name: 'Architect', desc: 'Place 1000 blocks', stat: 'place', goal: 1000 },
  { id: 'miner', icon: '⛏️', name: 'Miner', desc: 'Mine 100 stone', stat: `mine:${B.STONE}`, goal: 100 },
  { id: 'lumber', icon: '🪓', name: 'Lumberjack', desc: 'Chop 50 logs', stat: `mine:${B.WOOD}`, goal: 50 },
  { id: 'diamonds', icon: '💎', name: 'Diamonds!', desc: 'Mine 5 diamonds', stat: `mine:${B.DIAMOND}`, goal: 5 },
  { id: 'archer', icon: '🏹', name: 'Archer', desc: 'Shoot 20 arrows', stat: 'shoot', goal: 20 },
  { id: 'trial', icon: '🌀', name: 'Trial Master', desc: 'Finish 3 Trials', stat: 'trial', goal: 3 },
  { id: 'night', icon: '🌙', name: 'Night Owl', desc: 'Survive a whole night', stat: 'survive_night', goal: 1 },
  { id: 'zombies', icon: '🧟', name: 'Zombie Slayer', desc: 'Defeat 25 zombies', stat: 'kill:zombie', goal: 25 },
  { id: 'hydra', icon: '🐍', name: 'Hydra Slayer', desc: 'Defeat a hydra', stat: 'kill:hydra', goal: 1 },
  { id: 'dragon', icon: '🐉', name: 'Dragon Slayer', desc: 'Defeat the Ender Dragon', stat: 'kill:ender_dragon', goal: 1 },
  { id: 'wither', icon: '💀', name: 'Withering Heights', desc: 'Defeat the Wither', stat: 'kill:wither', goal: 1 },
  { id: 'catch', icon: '🎯', name: 'Gotcha!', desc: 'Catch a player as a Hunter', stat: 'hunt:catch', goal: 1 },
];
// The book: every achievement with how far along you are. `stats` is the stat counter object.
export function achievementRows(stats) {
  return ACHIEVEMENTS.map(a => {
    const n = Math.max(0, Number((stats || {})[a.stat]) || 0);
    return { ...a, n: Math.min(n, a.goal), done: n >= a.goal };
  });
}
export const achievementCount = stats => achievementRows(stats).filter(r => r.done).length;

// ---------- friends: the names of players you met in multiplayer (newest first) ----------
export const FRIENDS_KEY = 'blockRealms.friends';
export const MAX_FRIENDS = 20;
// Put `names` at the front of `list` ([{ name, seen }]), no repeats, at most MAX_FRIENDS. Skips `self` and blanks.
export function mergeFriends(list, names, now, self = '') {
  const out = [...(Array.isArray(list) ? list : [])].filter(f => f && typeof f.name === 'string');
  for (const raw of names) {
    const name = String(raw || '').trim().slice(0, 16);
    if (!name || name === self) continue;
    const i = out.findIndex(f => f.name === name);
    if (i >= 0) out.splice(i, 1);
    out.unshift({ name, seen: now });
  }
  return out.slice(0, MAX_FRIENDS);
}
export function loadFriends() {
  try { const v = JSON.parse(localStorage.getItem(FRIENDS_KEY) || '[]'); return mergeFriends(v, [], 0); } catch (e) { return []; }
}
export function saveFriends(list) {
  try { localStorage.setItem(FRIENDS_KEY, JSON.stringify(list)); } catch (e) { /* storage blocked */ }
}
// Remember the players seen now. Returns the new list.
export function rememberPlayers(names, now, self) {
  const old = loadFriends();
  const next = mergeFriends(old, names, now, self);
  if (JSON.stringify(next.map(f => f.name)) !== JSON.stringify(old.map(f => f.name))) saveFriends(next);
  return next;
}

// ---------- emotes: a short animation of the player model, shown to other players too (presence field `em`) ----------
export const EMOTES = [
  { id: 'w', name: 'Wave', key: 'KeyG', seconds: 2.5 },
  { id: 'd', name: 'Dance', key: 'KeyX', seconds: 4 },
];
export const emoteByKey = code => EMOTES.find(e => e.key === code) || null;
export const emoteById = id => EMOTES.find(e => e.id === id) || null;
