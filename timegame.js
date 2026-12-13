// The game side of the Time Machine: the little menu with four powers, the rewind snapshots and the cooldown toasts. Rules: timelogic.js.
import * as T from './timelogic.js';

// ctx: { pos(), setPos(x, y, z), health(), setHealth(n), food(), setFood(n), dim(), toast(a, b), freeze(radius, seconds), skipTime(),
//        travel(dim), tpTo(x, y, z), resume(), overlayParent() }
export function createTimeMachine(ctx) {
  const hist = T.newHistory(), cd = T.newCooldowns();
  let away = null, menu = null;                         // away: where you were before Long Ago
  const use = key => {
    if (!T.ready(cd, key)) { ctx.toast(`⏳ ${T.POWERS[key].name}`, `Wait ${T.waitText(cd, key)}.`); return; }
    let ok = true;
    if (key === 'rewind') {
      const s = T.rewindTarget(hist);
      if (!s) { ctx.toast('⏪ Rewind', 'Nothing to go back to yet. Wait a moment.'); return; }
      ctx.tpTo(s.x, s.y, s.z); ctx.setHealth(s.health); ctx.setFood(s.food);
      T.clearHistory(hist);
      ctx.toast('⏪ Rewind!', 'You are back where you were 30 seconds ago.');
    } else if (key === 'freeze') {
      const n = ctx.freeze(T.FREEZE_RADIUS, T.FREEZE_SECONDS);
      ctx.toast('🧊 Time stopped!', `${n} creature${n === 1 ? '' : 's'} froze for ${T.FREEZE_SECONDS} seconds.`);
    } else if (key === 'skip') {
      ctx.skipTime();
      ctx.toast('🌗 Time skipped!', 'Day and night swapped.');
    } else {
      if (ctx.dim() === 'longago' && away) {
        const a = away; away = null;
        ctx.travel(a.dim); ctx.tpTo(a.x, a.y, a.z);
        ctx.toast('🦕 Back home', 'The Time Machine took you back to where you left.');
      } else if (ctx.dim() === 'longago') { ctx.toast('🦕 Long Ago', 'Step into the portal to go home.'); ok = false; }
      else { const p = ctx.pos(); away = { dim: ctx.dim(), x: p.x, y: p.y, z: p.z }; ctx.travel('longago'); T.clearHistory(hist); }
    }
    if (ok) T.startCooldown(cd, key);
    close();
  };
  function close() {
    if (!menu) return;
    menu.remove(); menu = null;
    ctx.resume();
  }
  return {
    // Every frame: cooldowns, and a snapshot every second.
    update(dt) {
      T.tickCooldowns(cd, dt);
      const p = ctx.pos();
      T.recordSnap(hist, dt, { dim: ctx.dim(), x: p.x, y: p.y, z: p.z, health: ctx.health(), food: ctx.food() });
    },
    open() {
      if (menu) return;
      menu = document.createElement('div');
      menu.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);z-index:60;font-family:inherit';
      const box = document.createElement('div');
      box.style.cssText = 'background:#1c2a33;color:#fff;border:3px solid #6ae0ff;border-radius:12px;padding:16px;max-width:360px;width:90%';
      box.innerHTML = '<h2 style="margin:0 0 10px;text-align:center">⏱️ Time Machine</h2>';
      for (const k of T.POWER_KEYS) {
        const b = document.createElement('button');
        const left = cd[k] > 0 ? ` (wait ${T.waitText(cd, k)})` : '';
        b.textContent = `${T.POWERS[k].icon} ${T.POWERS[k].name}${left}`;
        b.title = T.POWERS[k].text;
        b.style.cssText = `display:block;width:100%;margin:6px 0;padding:10px;font-size:18px;border-radius:8px;border:2px solid #6ae0ff;background:${cd[k] > 0 ? '#34454f' : '#24607a'};color:#fff;cursor:pointer`;
        b.addEventListener('click', () => use(k));
        box.appendChild(b);
        const t = document.createElement('div');
        t.textContent = T.POWERS[k].text; t.style.cssText = 'font-size:12px;opacity:.75;margin:-2px 2px 6px';
        box.appendChild(t);
      }
      const x = document.createElement('button');
      x.textContent = 'Close'; x.style.cssText = 'display:block;width:100%;margin-top:8px;padding:8px;font-size:16px;border-radius:8px;border:2px solid #888;background:#333;color:#fff;cursor:pointer';
      x.addEventListener('click', close);
      box.appendChild(x);
      menu.appendChild(box);
      document.body.appendChild(menu);
      document.exitPointerLock();
    },
    use, cooldowns: cd, history: hist,
  };
}
