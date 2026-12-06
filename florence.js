// Cows are called Florence. Hit one and she says hello. Pure logic (no DOM): mobs.js draws the speech bubble.
export const FLORENCE_NAME = 'Florence';
export const FLORENCE_TEXT = 'Moo moo cow is Florence! Yay!';      // the one place to change what she says
export const FLORENCE_SAY = `${FLORENCE_TEXT} 🐄`;                // in the speech bubble
export const FLORENCE_CHAT = `🐄 ${FLORENCE_NAME}: ${FLORENCE_TEXT}`;   // in the chat
export const FLORENCE_COOLDOWN = 2;      // seconds between sayings, per cow
export const FLORENCE_SHOWN = 2;         // seconds the bubble stays up

// True when this mob is a cow that may talk now (and notes the time). `now` is in seconds.
export function florenceReady(mob, now) {
  if (!mob || mob.key !== 'cow') return false;
  if (typeof mob.florenceAt === 'number' && now - mob.florenceAt < FLORENCE_COOLDOWN) return false;
  mob.florenceAt = now;
  return true;
}

// ---------- out loud ----------
export const FLORENCE_PITCH = 1.6;
let voiceOn = true, voiceVol = 0.3;      // from Settings: Music on/off and Music Volume (the game's only sound settings)
export function setFlorenceVolume(on, vol0to100) {
  voiceOn = !!on;
  voiceVol = Math.max(0, Math.min(1, (Number(vol0to100) || 0) / 100));
}
export const florenceCanSpeak = () => voiceOn && voiceVol > 0;

// Say the line with the browser's voice. Cancels a line already being spoken. Never throws.
// `env` is where speechSynthesis lives (the window); tests pass a stub.
export function speakFlorence(env = globalThis) {
  try {
    if (!florenceCanSpeak() || !env || !('speechSynthesis' in env) || typeof env.SpeechSynthesisUtterance !== 'function') return false;
    const u = new env.SpeechSynthesisUtterance(FLORENCE_TEXT);
    u.pitch = FLORENCE_PITCH;
    u.rate = 1;
    u.volume = voiceVol;
    env.speechSynthesis.cancel();
    env.speechSynthesis.speak(u);
    return true;
  } catch (e) {
    return false;
  }
}
