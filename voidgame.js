// The game side of the Void: the Void Compass line on the screen, void damage, the rescue by Void or Nightmare armour,
// and the "won't break" message. Rules are in voidlogic.js. main.js only calls hud(), update(dt), respawnY(), protectedNow(), wontBreak().
import * as V from './voidlogic.js';

// ctx: { held(): stack|null, pos(), yaw(), dim(), seed(), mined(): bool, gamemode(), flying(), onGround(), vel(), worn(), tierOf(stack),
//        hurt(n), teleport(x, y, z), toast(a, b), respawn() }
export function createVoid(ctx) {
  const st = V.newVoidState();
  let lineT = -9, line = '', toastAt = -9;
  const now = () => performance.now() / 1000;
  const proofNow = () => V.voidProof(ctx.worn(), ctx.tierOf);
  return {
    // The compass line (recomputed twice a second at most).
    hud(idVoidCompass) {
      const h = ctx.held();
      if (!h || h.id !== idVoidCompass) return '';
      if (now() - lineT > 0.25) {
        const p = ctx.pos();
        line = V.compassLine(ctx.seed(), ctx.mined(), ctx.dim(), p.x, p.y, p.z, ctx.yaw());
        lineT = now();
      }
      return line;
    },
    protectedNow: proofNow,
    // Survival lets the void do its work (damage, or rescue); Creative keeps the old quick respawn.
    respawnY: () => (ctx.gamemode() === 'creative' ? -10 : -200),
    update(dt) {
      const p = ctx.pos();
      V.noteSafe(st, dt, p, ctx.onGround());
      const mode = ctx.gamemode();
      const r = V.voidStep(st, dt, { y: p.y, proof: proofNow(), active: mode === 'survival' && !ctx.flying() });
      if (r.slowFall) { const v = ctx.vel(); if (v.y < -V.VOID_SLOW_FALL) v.y = -V.VOID_SLOW_FALL; }
      if (r.hurt) ctx.hurt(r.hurt);
      if (r.teleport) {
        if (st.safe) ctx.teleport(st.safe.x, st.safe.y + 0.2, st.safe.z); else ctx.respawn();
        ctx.toast('🌌 The armour carried you back', 'You are safe from the void.');
      }
    },
    wontBreak() {
      if (now() - toastAt < 3) return;
      toastAt = now();
      ctx.toast(...V.WONT_BREAK);
    },
  };
}
