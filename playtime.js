// Play-time limits, as plain functions (no drawing, no browser needed, so they can be tested in Node):
//  - the party time limit (a multiplayer countdown the host sets),
//  - break reminders (a stretch toast every 20, 30 or 45 minutes),
//  - the grown-up daily limit: PIN (stored hashed), play time per day, allowed hours and "allow multiplayer".
// The daily limit is a gentle limit, not a security control: it lives in this browser's localStorage, so clearing
// the browser data (or using another browser) gets around it.

// ---------- party time limit ----------
export const PARTY_LIMITS = [0, 15, 30, 45, 60, 90];              // minutes; 0 = off
export const cleanLimit = v => (PARTY_LIMITS.includes(Number(v)) ? Number(v) : 0);
export const limitName = m => (m ? `${m} minutes` : 'Off');
export const nextLimit = m => PARTY_LIMITS[(PARTY_LIMITS.indexOf(cleanLimit(m)) + 1) % PARTY_LIMITS.length];
export const WARN_AT = [300, 60];                                  // seconds left: toasts at 5 minutes and 1 minute

export function clock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function makeParty(minutes) {
  const m = cleanLimit(minutes);
  return { left: m * 60, on: m > 0, warned: m > 0 ? WARN_AT.map(w => m * 60 <= w) : [], over: false };
}
// Count down. Returns the things that happened: 'warn5', 'warn1', 'end' (each only once).
export function tickParty(p, dt) {
  const out = [];
  if (!p || !p.on || p.over) return out;
  p.left = Math.max(0, p.left - dt);
  if (!p.warned[0] && p.left <= WARN_AT[0] && p.left > 0) { p.warned[0] = true; out.push('warn5'); }
  if (!p.warned[1] && p.left <= WARN_AT[1] && p.left > 0) { p.warned[1] = true; out.push('warn1'); }
  if (p.left <= 0) { p.over = true; out.push('end'); }
  return out;
}
// The host says how much time is left: adopt it quietly (a joiner at 4 minutes does not get the 5 minute toast).
export function syncParty(p, left) {
  if (!p || !p.on || p.over || !Number.isFinite(left) || left < 0 || left > 90 * 60) return;
  p.left = left;
  WARN_AT.forEach((w, i) => { if (left <= w) p.warned[i] = true; });
}
// Messages (gm): { k: 'ptl', left: seconds } now and then from the host, { k: 'ptd' } when time is up.
export function cleanPartyMsg(d) {
  if (!d) return null;
  if (d.k === 'ptd') return { end: true };
  if (d.k === 'ptl' && Number.isFinite(d.left) && d.left >= 0 && d.left <= 90 * 60) return { left: d.left };
  return null;
}

// ---------- break reminders ----------
export const BREAK_CHOICES = ['Off', 'Every 20 min', 'Every 30 min', 'Every 45 min'];
export const BREAK_DEFAULT = 'Every 30 min';
export function breakMinutes(setting) {
  const m = /(\d+)/.exec(String(setting || ''));
  const n = m ? Number(m[1]) : 0;
  return [20, 30, 45].includes(n) ? n : 0;
}
export const makeBreak = () => ({ t: 0 });                          // seconds played since the last reminder
// Returns the minutes to mention when a reminder is due (and starts counting again), else 0.
export function tickBreak(b, dt, setting) {
  const m = breakMinutes(setting);
  if (!m) { b.t = 0; return 0; }
  b.t += dt;
  if (b.t >= m * 60) { b.t -= m * 60; return m; }
  return 0;
}
export const breakText = m => `You've played for ${m} minutes — time for a stretch! 🧘`;

// ---------- the grown-up settings ----------
export const STORE_KEY = 'blockRealms.parental';
export const SAFE_CHAT = ['Everyone', 'Friends only', 'Nobody'];      // the Safety settings (friends.js reads them)
export const SAFE_JOIN = ['Any', 'Only with friends present'];
export const DAILY_LIMITS = [0, 30, 60, 90, 120];                   // minutes; 0 = off
export const BONUS_MINUTES = 15;
export const isPin = s => /^\d{4}$/.test(String(s));
export const cleanTime = t => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(t || '')); return m ? `${m[1]}:${m[2]}` : ''; };
export const minutesOf = t => { const c = cleanTime(t); return c ? Number(c.slice(0, 2)) * 60 + Number(c.slice(3)) : -1; };

// A small salted hash (not strong: it only keeps the PIN from sitting in storage as plain digits).
export function hashPin(pin, salt) {
  let h1 = 0xdeadbeef ^ 0, h2 = 0x41c6ce57 ^ 0;
  const text = `${salt}:${pin}:${salt}`;
  for (let round = 0; round < 1000; round++) {
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i) + round;
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  }
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

export function defaultParental() {
  return { pin: '', salt: '', limit: 0, from: '', to: '', mp: true, safeChat: 'Everyone', safeJoin: 'Any', days: {}, bonus: {} };
}
const cleanDays = o => {
  const out = {};
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(Number(v)) && Number(v) >= 0) out[k] = Number(v);
  return out;
};
export function cleanParental(o) {
  const d = defaultParental();
  if (!o || typeof o !== 'object') return d;
  d.pin = typeof o.pin === 'string' && /^[0-9a-f]{16}$/.test(o.pin) ? o.pin : '';
  d.salt = d.pin && typeof o.salt === 'string' ? o.salt.slice(0, 32) : '';
  d.limit = DAILY_LIMITS.includes(Number(o.limit)) ? Number(o.limit) : 0;
  d.from = cleanTime(o.from); d.to = cleanTime(o.to);
  if (!d.from || !d.to) { d.from = ''; d.to = ''; }
  d.mp = o.mp !== false;
  d.safeChat = SAFE_CHAT.includes(o.safeChat) ? o.safeChat : 'Everyone';
  d.safeJoin = SAFE_JOIN.includes(o.safeJoin) ? o.safeJoin : 'Any';
  d.days = cleanDays(o.days);
  d.bonus = cleanDays(o.bonus);
  if (!d.pin) { d.limit = 0; d.from = ''; d.to = ''; d.mp = true; d.safeChat = 'Everyone'; d.safeJoin = 'Any'; }       // settings only count when a grown-up PIN guards them
  return d;
}
export function loadParental(storage) {
  try { return cleanParental(JSON.parse((storage || localStorage).getItem(STORE_KEY) || 'null')); } catch (e) { return defaultParental(); }
}
export function saveParental(st, storage) {
  try { (storage || localStorage).setItem(STORE_KEY, JSON.stringify(st)); return true; } catch (e) { return false; }
}

export const nextOf = (list, v) => list[(list.indexOf(v) + 1) % list.length];
export const hasPin = st => !!st.pin;
export function setPin(st, pin, salt) {
  if (!isPin(pin)) return false;
  st.salt = salt || Math.random().toString(36).slice(2, 10);
  st.pin = hashPin(pin, st.salt);
  return true;
}
export const checkPin = (st, pin) => !!st.pin && isPin(pin) && hashPin(pin, st.salt) === st.pin;

// Today's date as "YYYY-MM-DD" in this computer's time zone.
export const dateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// Add seconds of play to the day `date` falls on (a new date starts at zero by itself). Old days are forgotten after two weeks.
export function addPlay(st, date, sec) {
  const k = dateKey(date);
  st.days[k] = (st.days[k] || 0) + Math.max(0, sec);
  const keys = Object.keys(st.days).sort();
  while (keys.length > 14) { const old = keys.shift(); delete st.days[old]; delete st.bonus[old]; }
}
export const usedToday = (st, date) => st.days[dateKey(date)] || 0;
export const limitSeconds = (st, date) => (st.limit ? (st.limit + (st.bonus[dateKey(date)] || 0)) * 60 : Infinity);
export const remaining = (st, date) => Math.max(0, limitSeconds(st, date) - usedToday(st, date));
export function addBonus(st, date, minutes = BONUS_MINUTES) {
  const k = dateKey(date);
  st.bonus[k] = (st.bonus[k] || 0) + minutes;
}
// Is `date`'s time of day inside the allowed hours (from 07:00 to 19:00, or overnight like 20:00 to 06:00)?
export function hourAllowed(st, date) {
  if (!st.from || !st.to) return true;
  const now = date.getHours() * 60 + date.getMinutes(), a = minutesOf(st.from), b = minutesOf(st.to);
  if (a === b) return true;
  return a < b ? now >= a && now < b : now >= a || now < b;
}
// Can they play now? { ok, reason: '' | 'limit' | 'hours', left: seconds (Infinity without a limit) }
export function status(st, date) {
  if (!hourAllowed(st, date)) return { ok: false, reason: 'hours', left: 0 };
  const left = remaining(st, date);
  return left > 0 ? { ok: true, reason: '', left } : { ok: false, reason: 'limit', left: 0 };
}
export const limitLabel = m => (m ? `${m} minutes a day` : 'Off');
export const nextDailyLimit = m => DAILY_LIMITS[(DAILY_LIMITS.indexOf(m) + 1) % DAILY_LIMITS.length];
