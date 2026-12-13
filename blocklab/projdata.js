// Block Lab: pure helpers for the newer parts of a project (stage, sounds, lists/variables, monitors).
// No DOM and no Blockly, so node tests and the collab code can share them. Everything that comes from outside is checked here.

export const MAX_SOUND_CHARS = 300 * 1024; // one recorded sound, as a data URL (about 300 KB)
export const MAX_SOUNDS = 30;
export const LIB_SOUNDS = [
  { id: 'pop', name: 'pop', secs: 0.15 }, { id: 'boing', name: 'boing', secs: 0.5 }, { id: 'beep', name: 'beep', secs: 0.25 },
  { id: 'chime', name: 'chime', secs: 0.9 }, { id: 'drum', name: 'drum', secs: 0.35 }, { id: 'whoosh', name: 'whoosh', secs: 0.6 },
];
const LIB_IDS = new Set(LIB_SOUNDS.map((s) => s.id));
export const DATA_AUDIO_RE = /^data:audio\/[a-z0-9.+-]+(;[a-z0-9=.+-]+)*;base64,[A-Za-z0-9+/=]*$/i;

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const text = (v, max, d) => (typeof v === 'string' && v.trim() ? v.slice(0, max) : d);

// One sound: { name, kind: 'lib', id } or { name, kind: 'rec', secs, data: 'data:audio/...' }.
// opts.stub: a recorded sound may come without its data (room messages never carry it).
// ----- speech sounds: words the child said (or typed), played back with speechSynthesis -----
export const MAX_SPEECH_CHARS = 200;
export function speechText(t) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_SPEECH_CHARS); }
const cl = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v * 100) / 100)) : d; };
export function cleanVoice(v) { const o = isObj(v) ? v : {}; return { pitch: cl(o.pitch, 0.5, 2, 1), rate: cl(o.rate, 0.5, 2, 1) }; }
const MELODY = [1, 1.25, 1.5, 1.25, 1.1, 1.4, 1.7, 1.2];
// What to say: a list of { text, pitch, rate }. Singing says one word at a time with the pitch going up and down.
// shift is the "pitch" effect of the sound blocks (in the same units as playSound's pitch argument).
export function speechPlan(sound, shift) {
  const v = cleanVoice(sound.voice); const text = speechText(sound.text);
  const k = Math.pow(2, (shift || 0) / 120);
  const fit = (x) => Math.max(0, Math.min(2, x));
  if (!text) return [];
  if (!sound.sing) return [{ text, pitch: fit(v.pitch * k), rate: Math.max(0.1, Math.min(10, v.rate)) }];
  return text.split(' ').map((w, i) => ({ text: w, pitch: fit(v.pitch * k * MELODY[i % MELODY.length]), rate: Math.max(0.1, Math.min(10, v.rate * 0.8)) }));
}
// a guess at how long it takes to say (secs), used by "play sound until done"
export function speechSecs(sound) {
  const v = cleanVoice(sound.voice); const text = speechText(sound.text);
  const words = text ? text.split(' ').length : 0;
  return Math.round((0.15 + words * (sound.sing ? 0.6 : 0.4) / v.rate) * 10) / 10;
}
export function cleanSound(s, i, opts) {
  if (!isObj(s)) return null;
  const name = text(s.name, 30, 'sound ' + (i + 1));
  if (s.kind === 'lib' && LIB_IDS.has(s.id)) return { name, kind: 'lib', id: s.id };
  if (s.kind === 'rec') {
    const secs = Number.isFinite(s.secs) ? Math.max(0, Math.min(60, Math.round(s.secs * 10) / 10)) : 0;
    if (typeof s.data === 'string' && s.data) {
      if (s.data.length > MAX_SOUND_CHARS || !DATA_AUDIO_RE.test(s.data)) return null;
      return { name, kind: 'rec', secs, data: s.data };
    }
    return opts && opts.stub ? { name, kind: 'rec', secs, data: '' } : null;
  }
  if (s.kind === 'speech') {
    const t = speechText(s.text);
    if (!t) return null;
    return { name, kind: 'speech', text: t, voice: cleanVoice(s.voice), sing: !!s.sing };
  }
  return null;
}
// A list of sounds; bad entries are dropped. Returns null only when the list itself is not a list.
export function cleanSounds(list, opts) {
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list) || list.length > MAX_SOUNDS) return null;
  const out = [];
  list.forEach((s, i) => { const c = cleanSound(s, i, opts); if (c) out.push(c); });
  return out;
}
// the same list for room messages: recorded sounds keep their name and length but not their data
export const soundsForMessage = (list) => (list || []).map((s) => (s.kind === 'rec' ? { name: s.name, kind: 'rec', secs: s.secs || 0 } : s.kind === 'speech' ? { name: s.name, kind: 'speech', text: s.text, voice: s.voice, sing: !!s.sing } : { name: s.name, kind: 'lib', id: s.id }));
export const soundsKey = (list) => JSON.stringify((list || []).map((s) => [s.name, s.kind, s.id || '', s.secs || 0, s.data ? s.data.length : 0, s.data ? s.data.slice(-24) : '', s.text || '', s.voice ? s.voice.pitch + '/' + s.voice.rate : '', s.sing ? 1 : 0]));
// A heard sounds list (message stubs or a doc) merged with what we already have: data we hold is kept for stubs of the same name.
export function mergeSounds(heard, mine) {
  const have = new Map((mine || []).filter((s) => s.kind === 'rec' && s.data).map((s) => [s.name, s]));
  const out = [];
  for (const s of heard) {
    if (s.kind === 'rec' && !s.data) { const m = have.get(s.name); if (m) out.push(m); } else out.push(s);
  }
  return out;
}
// Drop recorded data from the biggest sounds first until fits(list) is true. Returns { sounds, dropped: [names] }.
export function shrinkSounds(targets, fits) {
  const dropped = [];
  const all = [];
  targets.forEach((t) => (t.sounds || []).forEach((s, i) => { if (s.kind === 'rec' && s.data) all.push({ t, i, n: s.data.length }); }));
  all.sort((a, b) => b.n - a.n);
  for (const x of all) {
    if (fits()) break;
    dropped.push(x.t.sounds[x.i].name);
    x.t.sounds[x.i] = { ...x.t.sounds[x.i], data: '' };
  }
  return dropped;
}

// ----- variables and lists (project wide, so every sprite and the stage shows the same ones) -----
const ID_RE = /^[^\u0000-\u001f]{1,60}$/;
export function cleanVariables(list) {
  if (!Array.isArray(list)) return [];
  const out = []; const seen = new Set();
  for (const v of list.slice(0, 200)) {
    if (!isObj(v) || typeof v.id !== 'string' || !ID_RE.test(v.id) || typeof v.name !== 'string' || !v.name.trim()) continue;
    const type = v.type === 'list' ? 'list' : '';
    const name = v.name.trim().slice(0, 40);
    const key = type + ':' + name;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ id: v.id, name, type });
  }
  return out;
}
// all variables named in the saved code of the targets (old projects keep them per sprite)
export function collectVariables(project) {
  const all = [...(project.variables || [])];
  for (const t of [...project.sprites, project.stage].filter(Boolean)) for (const v of (t.code && t.code.variables) || []) if (v) all.push({ id: v.id, name: v.name, type: v.type === 'list' ? 'list' : '' });
  return cleanVariables(all);
}
export function cleanMonitors(list) {
  if (!Array.isArray(list)) return [];
  const out = []; const seen = new Set();
  for (const m of list.slice(0, 100)) {
    if (!isObj(m) || typeof m.name !== 'string' || !m.name.trim()) continue;
    const k = m.k === 'list' ? 'list' : 'var';
    const name = m.name.trim().slice(0, 40);
    if (seen.has(k + ':' + name)) continue;
    seen.add(k + ':' + name);
    const min = Number.isFinite(m.min) ? Math.max(-1e6, Math.min(1e6, m.min)) : 0;
    const max = Number.isFinite(m.max) ? Math.max(-1e6, Math.min(1e6, m.max)) : 100;
    out.push({ k, name, mode: k === 'var' && (m.mode === 'large' || m.mode === 'slider') ? m.mode : 'normal', min, max: max > min ? max : min + 1 });
  }
  return out;
}
export const monitorsKey = (list) => JSON.stringify(list || []);

// ----- my blocks: block definitions live in the define hats of a target's code -----
export const cleanBlockName = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 30);
export function blockSpec(name, params, warp) {
  const seen = new Set();
  const ps = [];
  for (const p of params || []) {
    const n = cleanBlockName(p && p.name).replace(/\s+/g, '_').slice(0, 20);
    if (!n || seen.has(n) || ps.length >= 6) continue;
    seen.add(n);
    ps.push({ name: n, type: p.type === 'text' ? 'text' : p.type === 'bool' ? 'bool' : 'number' });
  }
  return { name: cleanBlockName(name), params: ps, ...(warp ? { warp: true } : {}) };
}
