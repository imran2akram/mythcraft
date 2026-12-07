// The music player: little tunes made up in code (extras.js, tuneNotes), played with WebAudio.
// It has its own audio context and volume; Settings has the on/off switch and volume. Nothing is copied from any song.
import { tuneNotes, tuneFor, midiHz, TUNES } from './extras.js';

let ac = null, master = null;
let playing = null;            // { index, t0, beatSec, nextBeat, notes }
let enabled = true, volume = 0.3;

function audio() {
  if (ac) return ac;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = volume * 0.25;
    master.connect(ac.destination);
  } catch (e) { ac = null; }
  return ac;
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  const wake = () => { const a = audio(); if (a && a.state === 'suspended') a.resume().catch(() => {}); };
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, wake, { capture: true, passive: true });
}

export function setMusic(on, vol) {
  enabled = !!on;
  volume = Math.max(0, Math.min(1, (Number(vol) || 0) / 100));
  if (master) master.gain.setTargetAtTime(enabled ? volume * 0.25 : 0, ac.currentTime, 0.1);
  if (!enabled) playing = null;
}

// One soft note: a triangle for the tune, a sine for the bass, with a gentle fade in and out.
function note(type, midi, when, secs, vol) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.value = midiHz(midi);
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(vol, when + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.1, secs));
  o.connect(g); g.connect(master);
  o.start(when); o.stop(when + secs + 0.05);
}

// Schedule the notes of one loop of the tune, starting at audio time t0.
function scheduleLoop(p, t0) {
  const bs = p.beatSec;
  for (const [b, m, len] of p.notes.melody) note('triangle', m, t0 + b * bs, len * bs * 0.95, 0.5);
  for (const [b, m, len] of p.notes.bass) note('sine', m, t0 + b * bs, len * bs, 0.55);
}

// Call every frame. `dim` is the dimension, `night` true after dark. The tune changes only when one ends.
export function updateMusic(dim, night) {
  if (!enabled || volume <= 0) return;
  const a = audio();
  if (!a || a.state !== 'running') return;
  const now = a.currentTime;
  if (!playing || now > playing.end - 1) {                // time to queue the next loop (or the first)
    const index = playing && playing.index === tuneFor(dim, night) ? playing.index : tuneFor(dim, night);
    const notes = tuneNotes(index);
    const beatSec = 60 / notes.bpm;
    const start = playing && playing.end > now ? playing.end : now + 0.5;
    const p = { index, beatSec, notes, start, end: start + notes.beats * beatSec + 4 * beatSec };   // a pause of one bar between loops
    scheduleLoop(p, start);
    playing = p;
  }
}
export const currentTuneName = () => (playing ? TUNES[playing.index].name : '');
// K9 (dance floors): which beat of the music player's tune it is now, or null when no music is playing.
export function beatNow() {
  if (!playing || !ac || ac.currentTime < playing.start || ac.currentTime > playing.start + playing.notes.beats * playing.beatSec) return null;
  return { beat: Math.floor((ac.currentTime - playing.start) / playing.beatSec), beatSec: playing.beatSec };
}
// K9 (karaoke): one short note of the same soft sound, `midi` is the pitch.
export function playNote(midi, secs = 0.3) {
  const a = audio();
  if (!a || a.state !== 'running' || !enabled || volume <= 0) return;
  note('triangle', midi, a.currentTime + 0.02, secs, 0.6);
}

// A firework bang: a short burst of noise, louder when close (vol 0 to 1).
export function bang(vol = 0.3) {
  const a = audio();
  if (!a || a.state !== 'running' || vol <= 0.01) return;
  const len = 0.5, buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
  const src = a.createBufferSource(), g = a.createGain(), lp = a.createBiquadFilter();
  src.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = 1800; g.gain.value = Math.min(0.6, vol);
  src.connect(lp); lp.connect(g); g.connect(a.destination);
  src.start();
}

// A short low "moo": a sine that slides down. Played before Florence speaks.
export function moo() {
  const a = audio();
  if (!a || a.state !== 'running' || !enabled || volume <= 0) return;
  const t = a.currentTime + 0.01, o = a.createOscillator(), g = a.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(170, t);
  o.frequency.exponentialRampToValueAtTime(95, t + 0.35);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(Math.min(0.5, volume), t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  o.connect(g); g.connect(a.destination);
  o.start(t); o.stop(t + 0.45);
}
