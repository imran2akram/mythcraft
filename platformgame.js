// The game side of the Platform World: the side camera, left/right movement, Slime Block bounces, Oops Blocks, coins, checkpoint
// flags, falling back to the last checkpoint, the level goals and the HUD. The course and its rules are in platformdim.js.
// main.js calls active(), side(), steer(), lane(), cameraPose(), cycleView(), update(dt), noEdit(), entry(), noteEntry(), toLevel(),
// exportState() and importState().
import { B } from './blocks.js';
import { I } from './items.js';
import { courseOf, levelAt, levelStart, LANE_Z, FALL_Y, PHYS, HAZARD_H, LEVELS } from './platformdim.js';

// ctx: { dim(), seed(), body(), dead(), flying(), gamemode(), getBlock(x, y, z), change(x, y, z, id), toast(a, b), teleport(x, y, z),
//        addItem(id, n), burst(x, y, z, n, color, speed, life) }
export function createPlatform(ctx) {
  const S = { got: new Set(), best: 0, entry: null };      // coins collected (indexes into course.coins), levels completed, where the portal was in the Overworld
  let inited = false, sideOn = false, cpIdx = 0, curLevel = 1, maxLevel = 1, face = 1, hurtT = 0, hintT = 0, camX = 0, camY = 0, snap = true, backT = 0;
  let hudEl = null, hudText = '';
  const coinIdx = new WeakMap();                            // course -> Map("x,y" -> index)
  const active = () => ctx.dim() === 'platform';
  const course = () => courseOf(ctx.seed());
  const coinsOf = c => {
    let m = coinIdx.get(c);
    if (!m) { m = new Map(); c.coins.forEach((k, i) => m.set(`${k.x},${k.y}`, i)); coinIdx.set(c, m); }
    return m;
  };
  const levelOf = (c, n) => c.levels[n - 1];

  function hud(text) {
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'platHud';
      hudEl.style.cssText = 'position:fixed;bottom:96px;left:50%;transform:translateX(-50%);z-index:6;pointer-events:none;padding:6px 14px;border-radius:14px;'
        + 'background:rgba(20,40,90,0.62);color:#fff;font:700 17px/1.3 system-ui,sans-serif;text-align:center;text-shadow:0 1px 2px #000;white-space:nowrap;max-width:96vw;overflow:hidden;text-overflow:ellipsis';
      document.body.appendChild(hudEl);
    }
    if (text === hudText) return;
    hudText = text;
    hudEl.textContent = text;
    hudEl.style.display = text ? '' : 'none';
  }

  function init() {
    inited = true; sideOn = true; snap = true; hintT = 18; face = 1;
    const c = course(), x = ctx.body().pos.x;
    cpIdx = 0;
    c.checkpoints.forEach((k, i) => { if (k.x <= x + 0.5) cpIdx = i; });
    maxLevel = levelAt(c, x); curLevel = Math.min(LEVELS, maxLevel);
  }

  function back(why) {
    const c = course(), k = c.checkpoints[cpIdx];
    ctx.teleport(k.x, k.y + 0.1, LANE_Z);
    snap = true; hurtT = 0.8;
    if (backT <= 0) { ctx.toast(why, 'Back to the checkpoint. Try again!'); backT = 2; }
  }

  function collectCoins(c, pos) {
    const map = coinsOf(c);
    for (let x = Math.floor(pos.x - 0.9); x <= Math.floor(pos.x + 0.9); x++) for (let y = Math.floor(pos.y - 0.6); y <= Math.floor(pos.y + 2.2); y++) {
      for (let z = Math.floor(pos.z - 1.6); z <= Math.floor(pos.z + 1.6); z++) {
        if (ctx.getBlock(x, y, z) !== B.GOLD_COIN) continue;
        if (Math.abs(x + 0.5 - pos.x) > 0.9 || Math.abs(z + 0.5 - pos.z) > 1.7 || y + 0.5 < pos.y - 0.4 || y + 0.5 > pos.y + 2.1) continue;
        ctx.change(x, y, z, 0);
        const i = map.get(`${x},${y}`);
        if (i !== undefined) S.got.add(i);
        ctx.burst(x + 0.5, y + 0.5, z + 0.5, 8, 0xffd23a, 2.5, 0.5);
      }
    }
  }

  function touchHazard(pos) {
    for (let x = Math.floor(pos.x - 0.35); x <= Math.floor(pos.x + 0.35); x++) for (let z = Math.floor(pos.z - 0.35); z <= Math.floor(pos.z + 0.35); z++) {
      for (let y = Math.floor(pos.y); y <= Math.floor(pos.y + 1.7); y++) {
        if (ctx.getBlock(x, y, z) === B.OOPS_BLOCK && pos.y < y + HAZARD_H - 0.02) return true;
      }
    }
    return false;
  }

  function levelDone(c, n) {
    if (n > S.best) { S.best = n; ctx.addItem(I.PLATFORM_STAR, 1); }
    if (n >= LEVELS) ctx.toast('Level complete! ⭐', 'You finished the whole Platform World! 🏆 Well done!');
    else ctx.toast('Level complete! ⭐', `Level ${n + 1} is next. Keep running right!`);
  }

  return {
    active,
    hide() { inited = false; sideOn = false; hud(''); },       // leaving to the title screen
    side: () => active() && sideOn,
    // Left and right run along the course (forward and back do too, so the joystick works either way). Returns the walk direction in x, z.
    steer(keys, touch) {
      let x = (keys.KeyD || keys.ArrowRight || keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyA || keys.ArrowLeft || keys.KeyS || keys.ArrowDown ? 1 : 0);
      if (touch.x || touch.y) x += Math.abs(touch.x) > 0.25 ? touch.x : -touch.y;
      x = Math.max(-1, Math.min(1, x));
      if (x > 0.1) face = 1; else if (x < -0.1) face = -1;
      return { wx: x, wz: 0 };
    },
    facingYaw: () => (face > 0 ? -Math.PI / 2 : Math.PI / 2),      // yaw that makes the player walk toward +X or -X
    lane(body) { body.pos.z = LANE_Z; body.vel.z = 0; },
    // Camera for the side view: from +Z, looking along -Z (so +X is to the right), following the player along X.
    cameraPose(pos, dt) {
      const tx = pos.x + face * 2, ty = pos.y + 1.7;
      if (snap) { camX = tx; camY = ty; snap = false; }
      const k = Math.min(1, dt * 5);
      camX += (tx - camX) * k; camY += (ty - camY) * Math.min(1, dt * 4);
      return { x: camX, y: camY + 0.8, z: LANE_Z + 17, lx: camX, ly: camY, lz: LANE_Z };
    },
    // The View button: side view, then first person, then third person, then side view again. Anywhere else it is just first/third person.
    cycleView(view3) {
      if (!active()) return !view3;
      if (sideOn) { sideOn = false; return false; }
      if (!view3) return true;
      sideOn = true; snap = true; return false;
    },
    noEdit: gamemode => active() && gamemode !== 'creative',      // the course can't be broken or built on in Survival
    entry: () => S.entry,
    noteEntry(x, z) { S.entry = { x: Math.round(x), z: Math.round(z) }; },
    toLevel(n) {
      const c = course(), s = levelStart(c, n);
      ctx.teleport(s.x, s.y, s.z);
      init();
    },
    update(dt) {
      if (!active()) { if (inited) { inited = false; sideOn = false; } hud(''); return; }
      if (!inited) init();
      const c = course(), b = ctx.body(), pos = b.pos;
      hurtT -= dt; backT -= dt; hintT -= dt;
      if (!ctx.dead() && ctx.gamemode() !== 'spectator') {
        // Slime Blocks are springs here
        if (b.onGround && b.vel.y < 1 && ctx.getBlock(Math.floor(pos.x), Math.floor(pos.y - 0.1), Math.floor(pos.z)) === B.SLIME_BLOCK) {
          b.vel.y = PHYS.BOUNCE; b.onGround = false;
          ctx.burst(pos.x, pos.y + 0.2, pos.z, 10, 0x7ed957, 3, 0.5);
        }
        collectCoins(c, pos);
        if (hurtT <= 0 && !ctx.flying() && touchHazard(pos)) back('Oops!');
        // checkpoint flags
        const next = c.checkpoints[cpIdx + 1];
        if (next && pos.x >= next.x - 0.6 && pos.y > next.y - 3 && pos.y < next.y + 4) {
          cpIdx++;
          if (next.cloth) {
            const k = next.cloth;
            for (let x = k.x0; x <= k.x1; x++) for (let y = k.y0; y <= k.y1; y++) ctx.change(x, y, k.z0, B.WOOL_LIME);
            ctx.toast('🚩 Checkpoint!', 'If you fall or touch an Oops Block you come back here.');
          }
        }
        // levels
        const lv = levelAt(c, pos.x);
        if (lv > maxLevel) { for (let n = maxLevel; n < lv && n <= LEVELS; n++) levelDone(c, n); maxLevel = lv; }
        curLevel = Math.min(LEVELS, lv);
        // falling off the course
        if (pos.y < FALL_Y && !ctx.flying()) back('Whoops, you fell!');
      }
      const L = levelOf(c, curLevel);
      let got = 0;
      for (const i of S.got) if (c.coins[i] && c.coins[i].x < L.goalX && (curLevel === 1 || c.coins[i].x >= levelOf(c, curLevel - 1).goalX)) got++;
      let text = `🏁 Level ${curLevel} of ${LEVELS}   🪙 ${got}/${L.coins}   ⭐ ${S.best}`;
      if (hintT > 0) text += '   ·   Run: arrows or joystick   Jump: Space   View: camera';
      hud(text);
    },
    exportState: () => ({ coins: [...S.got], best: S.best, entry: S.entry }),
    importState(d) {
      S.got = new Set(); S.best = 0; S.entry = null;
      if (!d || typeof d !== 'object') return;
      if (Array.isArray(d.coins)) for (const i of d.coins) if (Number.isInteger(i) && i >= 0 && i < 5000) S.got.add(i);
      if (Number.isInteger(d.best)) S.best = Math.max(0, Math.min(LEVELS, d.best));
      if (d.entry && Number.isFinite(d.entry.x) && Number.isFinite(d.entry.z)) S.entry = { x: Math.round(d.entry.x), z: Math.round(d.entry.z) };
    },
  };
}
