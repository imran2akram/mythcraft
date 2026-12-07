// Real Sword Fighting, the player's side: owns the player's body parts and glues realsword.js (the rules) to the game.
// main.js gives it a small context in init(): { player, scene, toast, setLost(list), directHurt(hp), die(why) }.
import * as RS from './realsword.js';
import { popLimb, woundHeart } from './limbfx.js';

let ctx = null, on = false, body = RS.newBody(), toldLone = false, tipT = 0, heartT = 0, hudKey = '';

export function init(c) { ctx = c; }
export const active = () => on;
export const bodyState = () => body;
export const maxHp = () => RS.maxHp(on);
export const startHp = () => RS.maxHp(on);
export const lostString = () => (on ? RS.lostString(body) : '');
export const save = () => (on ? RS.packBody(body) : undefined);

// A world starts (or ends: enabled false). `saved` is the saved body (validated on load).
export function start(enabled, saved, hadTip) {
  on = !!enabled;
  body = on ? RS.loadBody(saved) : RS.newBody();
  toldLone = !!hadTip || body.lost.length > 0;
  hudKey = ''; tipT = 0; heartT = 0;
  if (ctx) ctx.setLost(on ? body.lost : []);
  paintHud();
}
export const toldTip = () => toldLone;

// ---------- penalties (all neutral when the option is off) ----------
const NEUTRAL = { speedMul: 1, canSprint: true, canJump: true, meleeMul: 1, canShield: true, canFight: true };
const pen = () => (on ? RS.penalties(body) : NEUTRAL);
export const speedMul = () => pen().speedMul;
export const canSprint = () => pen().canSprint;
export const canJump = () => pen().canJump;
export const meleeMul = () => pen().meleeMul;
export const canShield = () => pen().canShield;
export const canAct = () => !on || !body.status;       // Downed and Knocked out players can't fight, mine or place
export const status = () => (on ? body.status : '');
export const koActive = () => on && body.status === 'ko';

// ---------- healing ----------
// No healing at all while a limb is missing, except a Doctor Potion. Returns the hp that may be healed.
export function healAmount(n) {
  if (!on) return n;
  if (!RS.healsAllowed(body)) {
    if (tipT <= 0) { ctx.toast('🩺 Only a Doctor can heal you now', 'A lost limb stops all healing, even food. A Doctor Potion fixes it.'); tipT = 8; }
    return 0;
  }
  return n;
}
export const healBlocked = () => on && !RS.healsAllowed(body);

// ---------- being hit ----------
// A hit of `n` on part `part` ('' when the hit has no part, e.g. falling). info: { fy, lat, health }.
// Returns { n: damage to apply (head bonus and a lost limb's extra included), status: '' | 'down' | 'ko', part }.
export function onDamage(n, part, info = {}) {
  const out = { n, status: '', part: '' };
  if (!on || !part) return out;
  const res = RS.applyHit(body, part, n);
  out.n = res.dmg + res.extra; out.part = res.part;
  const p = ctx.player.body.pos;
  for (const l of res.lost) {
    popLimb(ctx.scene, p.x, p.y + (l[1] === 'a' ? 1.1 : 0.4), p.z, ctx.limbColor(l), 0.22, p.y);
    ctx.toast(`💨 Your ${RS.PART_NAME[l]} popped off!`, 'It will stay off until a Doctor Potion fixes it.');
    if (!toldLone) { toldLone = true; ctx.toast('🩺 Tip', RS.LONE_TIP); }
  }
  if (res.lost.length) ctx.setLost(body.lost);
  if (!body.status) {
    const willDie = (info.health ?? 99) - out.n <= 0;
    if (res.headCrit) { RS.goKnockedOut(body); out.status = 'ko'; ctx.toast('💫 Knocked out!', 'You cannot move. A Doctor can wake you up, or you wake up soon.'); }
    else if (RS.heartHit(res.part, info.fy, info.lat, willDie)) { RS.goDown(body); out.status = 'down'; ctx.toast('💔 Downed!', 'You crawl slowly and cannot fight. A Doctor can heal you.'); }
  }
  paintHud();
  return out;
}

// Every frame: Wounded and the Downed / Knocked out countdowns.
export function tick(dt) {
  if (!on || ctx.player.dead) return;
  tipT = Math.max(0, tipT - dt);
  const lose = RS.tickWound(body, dt);
  if (RS.isWounded(body)) {
    heartT -= dt;
    if (heartT <= 0) { heartT = 0.7; const p = ctx.player.body.pos; woundHeart(ctx.scene, p.x, p.y + 1.9, p.z); }
  }
  if (lose) ctx.directHurt(lose);
  if (ctx.player.dead) return;
  if (RS.tickStatus(body, dt)) ctx.die(body.status === 'ko' ? 'You were knocked out for too long.' : 'No Doctor came in time.');
  paintHud();
}

// A new life: Downed, Knocked out and Wounded go away; lost limbs stay lost.
export function onRespawn() {
  if (!on) return;
  RS.respawnBody(body);
  paintHud();
}
// A Doctor Potion from your team's Doctor: everything is healed.
export function doctorHeal() {
  const r = RS.drinkDoctor(body);
  ctx.setLost(body.lost);
  paintHud();
  return r;
}

// ---------- the little body outline next to the hearts ----------
const KEYS = ['h', 'la', 'b', 'ra', 'll', 'rl'];
export function paintHud() {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('rsHud');
  if (!el) return;
  const key = on ? `${KEYS.map(k => RS.partColor(body, k)).join('')}${RS.lostString(body)}${body.status}${body.wl > 0 ? 'w' : ''}` : 'off';
  if (key === hudKey) return;
  hudKey = key;
  el.hidden = !on;
  if (!on) return;
  for (const k of KEYS) {
    const b = el.querySelector(`[data-p="${k}"]`);
    if (!b) continue;
    const lost = RS.LIMBS.includes(k) && RS.isLost(body, k);
    b.style.background = RS.partColor(body, k);
    b.textContent = lost ? '✕' : '';
    b.title = RS.PART_NAME[k];
  }
  const st = document.getElementById('rsStatus');
  if (st) st.textContent = `${body.wl > 0 ? '🩹' : ''}${body.status === 'down' ? '💔' : body.status === 'ko' ? '💫' : ''}`;
  const dim = document.getElementById('rsDim');
  if (dim) { dim.hidden = body.status !== 'ko'; dim.textContent = body.status === 'ko' ? '💫 Knocked out' : ''; }
}
export const hudInfo = () => (on ? `${body.status === 'down' ? `💔${Math.ceil(body.st)}s ` : body.status === 'ko' ? `💫${Math.ceil(body.st)}s ` : ''}${body.wl > 0 ? `🩹${Math.ceil(body.wl)}s` : ''}`.trim() : '');
