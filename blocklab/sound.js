// Block Lab: short, soft sine tones with WebAudio. Quiet by default (volume starts at 30%).
import { speechPlan, speechSecs } from './projdata.js';
let ctx = null;
export function playNote(note, secs, vol) {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const end = t + Math.max(0.1, Math.min(secs, 4));
    const peak = Math.max(0, Math.min(1, vol)) * 0.18;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = 440 * Math.pow(2, (note - 69) / 12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.03);
    g.gain.setValueAtTime(peak, Math.max(t + 0.03, end - 0.1));
    g.gain.linearRampToValueAtTime(0, end);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(end + 0.02);
  } catch (e) { /* no sound is fine */ }
}

// ---------- the built-in sound library: original sounds made with WebAudio (no sound files) ----------
const active = new Set();
const buffers = new Map();
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
const track = (node, stopAt) => { active.add(node); node.onended = () => active.delete(node); if (stopAt) { try { node.stop(stopAt); } catch (e) { /* already stopped */ } } };
function noise(c, secs) {
  const n = Math.max(1, Math.floor(c.sampleRate * secs));
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  return src;
}
const SECS = { pop: 0.15, boing: 0.5, beep: 0.25, chime: 0.9, drum: 0.35, whoosh: 0.6 };
// rate: 1 is normal, 2 is an octave up. Returns the length in seconds.
export function playLib(id, vol, rate) {
  try {
    const c = audio();
    if (!c || !SECS[id]) return SECS[id] || 0;
    const r = Math.max(0.25, Math.min(4, rate || 1));
    const peak = Math.max(0, Math.min(1, vol == null ? 0.3 : vol)) * 0.5;
    const t = c.currentTime;
    const len = SECS[id] / r;
    const g = c.createGain();
    g.connect(c.destination);
    const osc = (type, f0, f1, at, dur) => {
      const o = c.createOscillator();
      o.type = type; o.frequency.setValueAtTime(f0 * r, at);
      if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1 * r), at + dur);
      o.connect(g); o.start(at); track(o, at + dur + 0.02);
      return o;
    };
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    if (id === 'pop') osc('sine', 700, 120, t, len);
    else if (id === 'beep') osc('square', 880, 0, t, len);
    else if (id === 'chime') { osc('sine', 1046, 0, t, len); osc('sine', 1568, 0, t + 0.06, len - 0.06); osc('triangle', 2093, 0, t + 0.12, len - 0.12); }
    else if (id === 'boing') {
      const o = osc('sine', 180, 520, t, len * 0.35);
      o.frequency.exponentialRampToValueAtTime(140 * r, t + len);
      const lfo = c.createOscillator(); const lg = c.createGain();
      lfo.frequency.value = 18; lg.gain.value = 30 * r; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); track(lfo, t + len + 0.02);
    } else if (id === 'drum') {
      osc('sine', 190, 45, t, len);
      const n = noise(c, 0.08); const ng = c.createGain(); ng.gain.setValueAtTime(peak * 0.6, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      n.connect(ng); ng.connect(c.destination); n.start(t); track(n, t + 0.09);
    } else if (id === 'whoosh') {
      const n = noise(c, len + 0.05); const f = c.createBiquadFilter();
      f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300 * r, t); f.frequency.exponentialRampToValueAtTime(3000 * r, t + len * 0.5); f.frequency.exponentialRampToValueAtTime(400 * r, t + len);
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak * 1.4, t + len * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      n.connect(f); f.connect(g); n.start(t); track(n, t + len + 0.05);
    }
    return len;
  } catch (e) { return SECS[id] || 0; }
}
// a recorded sound (data URL): decoded once, then played from memory
export function playData(dataUrl, vol, rate) {
  try {
    const c = audio();
    if (!c) return;
    const go = (buf) => {
      const s = c.createBufferSource(); const g = c.createGain();
      s.buffer = buf; s.playbackRate.value = Math.max(0.25, Math.min(4, rate || 1));
      g.gain.value = Math.max(0, Math.min(1, vol == null ? 0.3 : vol));
      s.connect(g); g.connect(c.destination); s.start(); track(s);
    };
    if (buffers.has(dataUrl)) { go(buffers.get(dataUrl)); return; }
    fetch(dataUrl).then((r) => r.arrayBuffer()).then((ab) => c.decodeAudioData(ab)).then((buf) => { buffers.set(dataUrl, buf); go(buf); }).catch(() => {});
  } catch (e) { /* no sound is fine */ }
}
// words the child said or typed, spoken by the browser. Singing says one word at a time with a rising and falling pitch.
export function playSpeech(sound, vol, shift) {
  try {
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance !== 'function') return speechSecs(sound);
    for (const part of speechPlan(sound, shift)) {
      const u = new SpeechSynthesisUtterance(part.text);
      u.pitch = part.pitch; u.rate = part.rate; u.volume = Math.max(0, Math.min(1, vol == null ? 0.3 : vol * 2));
      synth.speak(u);
    }
  } catch (e) { /* no speech is fine */ }
  return speechSecs(sound);
}
// play one sound entry of a sprite: { kind: 'lib', id } or { kind: 'rec', data, secs }. Returns how long it lasts.
export function playSound(sound, vol, pitch) {
  const rate = Math.pow(2, (pitch || 0) / 120);
  if (sound.kind === 'lib') return playLib(sound.id, vol, rate);
  if (sound.kind === 'speech') return playSpeech(sound, vol, pitch);
  if (sound.data) playData(sound.data, vol, rate);
  return (sound.secs || 0) / rate;
}
export function stopAllSounds() {
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  for (const n of [...active]) { try { n.stop(); } catch (e) { /* ignore */ } }
  active.clear();
}
