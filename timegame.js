// The game side of the Time Machine: the little menu with four powers, the rewind snapshots and the cooldown toasts. Rules: timelogic.js.
import * as T from './timelogic.js';

// ctx: { pos(), look(), setLook(yaw, pitch), health(), setHealth(n), food(), setFood(n), dim(), toast(a, b), freeze(radius, seconds), skipTime(),
//        travel(dim), tpTo(x, y, z), resume(), watchBlocks(fn(x, y, z, old, id)), getBlock(x, y, z), editBlock(x, y, z, id), rebuild(), gameRunning() }
// Rewind: go back 1 s to 5 min. The place always goes back; the world goes back too (every block change near you is logged and undone,
// newest first; chests and other block details are NOT restored, a restored chest comes back empty). Inventory is never rewound.
export function createTimeMachine(ctx) {
  const hist = T.newHistory(), cd = T.newCooldowns(), log = T.newLog();
  ctx.watchBlocks((x, y, z, old, id) => { if (!undoing) T.logChange(log, ctx.dim(), x, y, z, old, id); });
  let away = null, menu = null, back = 30, keep = true, undoing = false;                         // away: where you were before Long Ago
  let rewindPanel = null, went = 30;
  const use = key => {
    if (!T.ready(cd, key)) { ctx.toast(`⏳ ${T.POWERS[key].name}`, `Wait ${T.waitText(cd, key)}.`); return; }
    let ok = true;
    if (key === 'rewind') {
      const r = T.rewindTarget(hist, back), s = r && r.snap;
      if (!s) { ctx.toast('⏪ Rewind', 'Nothing to go back to yet. Wait a moment.'); return; }
      const p = ctx.pos();
      let fixed = 0, note = '';
      if (ctx.gameRunning()) note = ' A game is running, so only you went back, not the world.';
      else {
        const list = T.undoList(log, r.secs, ctx.dim(), p.x, p.z);
        undoing = true;
        try { for (const e of list) { ctx.editBlock(e.x, e.y, e.z, e.old); fixed++; } } finally { undoing = false; }
        T.dropUndone(log, list);
        if (fixed) ctx.rebuild();
      }
      ctx.tpTo(s.x, s.y, s.z); ctx.setLook(s.yaw, s.pitch);
      if (!keep) { ctx.setHealth(s.health); ctx.setFood(s.food); }
      T.clearHistory(hist);
      went = r.secs;
      ctx.toast(`⏪ Went back ${T.timeText(r.secs)}.${fixed ? ` ${fixed} block${fixed === 1 ? '' : 's'} fixed!` : ''}`, (r.short ? `That is as far back as the machine remembers.` : 'You are back where you were.') + note);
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
    if (ok) { T.startCooldown(cd, key); if (key === 'rewind') cd.rewind = T.rewindCooldown(went); }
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
      log.now += dt;
      const p = ctx.pos(), l = ctx.look();
      T.recordSnap(hist, dt, { dim: ctx.dim(), x: p.x, y: p.y, z: p.z, yaw: l.yaw, pitch: l.pitch, health: ctx.health(), food: ctx.food() });
    },
    open() {
      rewindPanel = box => {
        const ready = cd.rewind <= 0, wrap = document.createElement('div');
        wrap.style.cssText = 'border:2px solid #6ae0ff;border-radius:8px;padding:8px;margin:6px 0';
        const title = document.createElement('div'), info = document.createElement('div');
        title.style.cssText = 'font-size:18px;text-align:center;margin-bottom:4px';
        info.style.cssText = 'font-size:13px;opacity:.85;margin:4px 0;text-align:center';
        const sl = document.createElement('input');
        sl.type = 'range'; sl.min = T.REWIND_MIN; sl.max = T.REWIND_MAX; sl.step = 1; sl.value = back; sl.setAttribute('aria-label', 'Seconds to go back');
        sl.style.cssText = 'width:100%;height:36px;accent-color:#6ae0ff';
        const quick = document.createElement('div'); quick.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap;margin:4px 0';
        const paint = () => { back = T.clampBack(sl.value); title.textContent = `⏪ Rewind: ${T.timeText(back)}${ready ? '' : ` (wait ${T.waitText(cd, 'rewind')})`}`; info.textContent = `Then wait ${T.timeText(T.rewindCooldown(back))} to rewind again. ${T.POWERS.rewind.text}`; };
        sl.addEventListener('input', paint);
        for (const q of T.REWIND_QUICK) {
          const b = document.createElement('button');
          b.textContent = q < 60 ? `${q} s` : `${q / 60} min`;
          b.style.cssText = 'flex:1;min-width:48px;padding:10px 4px;font-size:16px;border-radius:8px;border:2px solid #6ae0ff;background:#24607a;color:#fff;cursor:pointer';
          b.addEventListener('click', () => { sl.value = q; paint(); });
          quick.appendChild(b);
        }
        const lab = document.createElement('label'), cb = document.createElement('input');
        cb.type = 'checkbox'; cb.checked = keep; cb.style.cssText = 'width:22px;height:22px;vertical-align:middle;margin-right:8px';
        cb.addEventListener('change', () => { keep = cb.checked; });
        lab.style.cssText = 'display:block;font-size:16px;margin:6px 0'; lab.append(cb, 'Keep my hearts and items');
        const note = document.createElement('div');
        note.style.cssText = 'font-size:12px;opacity:.7;margin-bottom:6px';
        note.textContent = 'On: you keep your health and bonus hearts. Off: health and food go back too. Your items always stay as they are now. Blocks near you go back as well.';
        const go = document.createElement('button');
        go.textContent = '⏪ Go back'; go.style.cssText = `display:block;width:100%;padding:12px;font-size:20px;border-radius:8px;border:2px solid #6ae0ff;background:${ready ? '#24607a' : '#34454f'};color:#fff;cursor:pointer`;
        go.addEventListener('click', () => use('rewind'));
        wrap.append(title, sl, quick, info, lab, note, go);
        paint();
        box.appendChild(wrap);
      };
      if (menu) return;
      menu = document.createElement('div');
      menu.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);z-index:60;font-family:inherit';
      const box = document.createElement('div');
      box.style.cssText = 'background:#1c2a33;color:#fff;border:3px solid #6ae0ff;border-radius:12px;padding:16px;max-width:360px;width:90%';
      box.innerHTML = '<h2 style="margin:0 0 10px;text-align:center">⏱️ Time Machine</h2>';
      for (const k of T.POWER_KEYS) {
        if (k === 'rewind') { rewindPanel(box); continue; }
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
    use, cooldowns: cd, history: hist, log, setBack: n => { back = T.clampBack(n); }, setKeep: v => { keep = !!v; },
  };
}
