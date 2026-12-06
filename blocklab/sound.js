// Block Lab: short, soft sine tones with WebAudio. Quiet by default (volume starts at 30%).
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
