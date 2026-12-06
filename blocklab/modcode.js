// Block Lab: building "mod codes" (MC1:...) and friendly descriptions.
// Pure module, no DOM. The matching strict parser lives in ../blocklabrun.js.

export const PREFIX = 'MC1:';
export const MAX_ACTIONS = 200;
const L = { coord: 10000, yMin: -100, yMax: 400, maxCount: 64, maxText: 100, maxDelay: 600, minSecs: 1, maxSecs: 3600 };

export const MOVE_DIRS = ['forward', 'back', 'left', 'right'];

export function cleanName(s) {
  let n = String(s == null ? '' : s).toLowerCase().trim().replace(/[\s-]+/g, '_').replace(/[^a-z0-9_]/g, '');
  n = n.replace(/^[^a-z]+/, '').slice(0, 40);
  return n;
}
const clamp = (v, lo, hi) => { v = Number(v); if (!Number.isFinite(v)) v = 0; return Math.min(hi, Math.max(lo, v)); };
const int = (v, lo, hi) => Math.round(clamp(v, lo, hi));
const dec = (v, lo, hi) => Math.round(clamp(v, lo, hi) * 10) / 10;

// kind: placeBlock | giveItem | spawnMob | setTime | chat | teleport. Returns an action or null.
export function makeAction(kind, a) {
  switch (kind) {
    case 'placeBlock': {
      const name = cleanName(a.name); if (!name) return null;
      return { do: kind, name, x: int(a.x, -L.coord, L.coord), y: int(a.y, L.yMin, L.yMax), z: int(a.z, -L.coord, L.coord) };
    }
    case 'giveItem': {
      const name = cleanName(a.name); if (!name) return null;
      return { do: kind, name, n: int(a.n, 1, L.maxCount) };
    }
    case 'spawnMob': {
      const name = cleanName(a.name); if (!name) return null;
      return { do: kind, name };
    }
    case 'setTime':
      return { do: kind, time: a.time === 'night' ? 'night' : 'day' };
    case 'chat': {
      const text = String(a.text == null ? '' : a.text).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, L.maxText);
      return text ? { do: kind, text } : null;
    }
    case 'teleport':
      return { do: kind, x: dec(a.x, -L.coord, L.coord), y: dec(a.y, L.yMin, L.yMax), z: dec(a.z, -L.coord, L.coord) };
    case 'setGravity':
      return { do: kind, on: !!a.on };
    case 'jump':
      return { do: kind, power: dec(a.power, 0, 20) };
    case 'movePlayer': {
      const dir = MOVE_DIRS.includes(a.dir) ? a.dir : 'forward';
      return { do: kind, n: int(a.n, -100, 100), dir };
    }
    default: return null;
  }
}

export function withDelay(action, seconds) {
  const d = Math.round(clamp(seconds, 0, L.maxDelay) * 100) / 100;
  return d > 0 ? { ...action, d } : action;
}
export function clampSecs(s) { return Math.round(clamp(s, L.minSecs, L.maxSecs) * 100) / 100; }

export function iconFor(a) {
  switch (a.do) {
    case 'placeBlock': return '🧱';
    case 'giveItem': return '🎁';
    case 'spawnMob': return '🐾';
    case 'setTime': return a.time === 'night' ? '🌙' : '🌞';
    case 'chat': return '💬';
    case 'teleport': return '✨';
    case 'setGravity': return '🌍';
    case 'jump': return '🦘';
    case 'movePlayer': return '🚶';
    default: return '•';
  }
}
export function describeAction(a) {
  switch (a.do) {
    case 'placeBlock': return `🧱 placed ${a.name} at ${a.x} ${a.y} ${a.z}`;
    case 'giveItem': return `🎁 gave ${a.n} ${a.name}`;
    case 'spawnMob': return `🐾 spawned a ${a.name}`;
    case 'setTime': return `${iconFor(a)} time set to ${a.time}`;
    case 'chat': return `💬 said in chat: ${a.text}`;
    case 'teleport': return `✨ teleported to ${a.x} ${a.y} ${a.z}`;
    case 'setGravity': return `🌍 turned gravity ${a.on ? 'on' : 'off'}`;
    case 'jump': return `🦘 jumped (power ${a.power})`;
    case 'movePlayer': return `🚶 moved ${a.n} ${a.dir}`;
    default: return '';
  }
}

export function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromBase64Url(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function modIsEmpty(mod) { return !mod || !mod.t || mod.t.every((t) => !t.a.length); }
export function encodeMod(mod) {
  return PREFIX + toBase64Url(new TextEncoder().encode(JSON.stringify(mod)));
}
