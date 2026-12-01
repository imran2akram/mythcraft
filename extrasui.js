// Little screens for the fun extras, built in code: the skin and cape designer, the arcade machine games and the
// firework launcher panel. Each is a full-screen overlay (z-index 60) with its own buttons.
import {
  SKIN_PATTERNS, DEFAULT_SKIN, cleanSkin, patternOn,
  snakeNew, snakeStep, snakeTurn, breakoutNew, breakoutStep, arcadeCoins,
  FIREWORK_COLORS, FIREWORK_COLOR_NAMES, FIREWORK_SHAPES, cleanLauncher,
} from './extras.js';

const SKIN_KEY = 'mythcraft.skin';

export function loadSkin() {
  try { const raw = localStorage.getItem(SKIN_KEY); if (raw) return cleanSkin(JSON.parse(raw)); } catch (e) { /* storage blocked */ }
  return null;                                                  // null: the plain default look
}
export function saveSkin(skin) {
  try { if (skin) localStorage.setItem(SKIN_KEY, JSON.stringify(cleanSkin(skin))); else localStorage.removeItem(SKIN_KEY); } catch (e) { /* storage blocked */ }
}

// ---------- overlay helpers ----------
let overlay = null, keyHandler = null, closeFn = null;
function el(tag, props = {}, kids = []) {
  const e = document.createElement(tag);
  const { style, text, ...rest } = props;
  Object.assign(e, rest);
  if (style) e.style.cssText = style;
  if (text !== undefined) e.textContent = text;
  for (const k of kids) e.appendChild(k);
  return e;
}
const BTN = 'padding:8px 12px;font-size:10px;cursor:pointer;';
function open(title, body, onClose) {
  close();
  const box = el('div', { style: 'width:min(560px,100%);display:flex;flex-direction:column;gap:10px;align-items:center;' }, [
    el('h2', { text: title, style: 'font-size:14px;margin:6px 0;color:#ffdd55;' }), body]);
  overlay = el('div', { style: 'position:fixed;inset:0;z-index:60;background:rgba(10,10,20,.94);overflow:auto;display:flex;justify-content:center;padding:16px;font-size:10px;color:#fff;' }, [box]);
  overlay.addEventListener('mousedown', e => e.stopPropagation());
  overlay.addEventListener('click', e => e.stopPropagation());
  document.body.appendChild(overlay);
  closeFn = onClose || null;
}
export function close() {
  if (keyHandler) { window.removeEventListener('keydown', keyHandler, true); keyHandler = null; }
  if (overlay) { overlay.remove(); overlay = null; }
  const f = closeFn; closeFn = null;
  if (f) f();
}
export const isOpen = () => !!overlay;
const row = (...kids) => el('div', { style: 'display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;' }, kids);

// ---------- skin and cape designer ----------
function drawPreview(g, s) {
  const hex = h => `#${h}`;
  g.clearRect(0, 0, 160, 240);
  g.imageSmoothingEnabled = false;
  const paint = (x, y, w, h, color, pat) => {
    g.fillStyle = hex(color); g.fillRect(x, y, w, h);
    if (pat) { g.fillStyle = 'rgba(0,0,0,.35)'; for (let py = 0; py < h; py += 4) for (let px = 0; px < w; px += 4) if (patternOn(pat, Math.floor(px / 4) % 16 * 1, Math.floor(py / 4) % 16 * 1)) g.fillRect(x + px, y + py, 4, 4); }
  };
  if (s.cape) paint(46, 74, 68, 112, s.cape, s.cp);                 // the cape behind the body
  paint(48, 8, 64, 64, s.skin);                                      // head
  paint(48, 8, 64, 16, s.hair);
  g.fillStyle = '#fff'; g.fillRect(58, 36, 14, 10); g.fillRect(88, 36, 14, 10);
  g.fillStyle = '#2b5fa6'; g.fillRect(64, 36, 8, 10); g.fillRect(88, 36, 8, 10);
  g.fillStyle = '#7a3e2a'; g.fillRect(66, 56, 28, 5);
  paint(48, 76, 64, 90, s.shirt, s.sp);                              // body
  paint(24, 76, 24, 90, s.shirt, s.sp); paint(112, 76, 24, 90, s.shirt, s.sp);       // arms
  paint(48, 166, 32, 66, s.pants); paint(80, 166, 32, 66, s.pants);  // legs
  g.fillStyle = '#2b2b2b'; g.fillRect(48, 222, 32, 10); g.fillRect(80, 222, 32, 10);
}

// `onSave(skin or null)` runs when the player saves. Opened from the pause screen.
export function openSkinEditor(onSave) {
  const cur = cleanSkin(loadSkin() || DEFAULT_SKIN);
  let hasCape = !!cur.cape;
  if (!cur.cape) cur.cape = 'c83a3a';
  const canvas = el('canvas', { width: 160, height: 240, style: 'background:#2a2a3a;border:2px solid #555;width:160px;height:240px;image-rendering:pixelated;' });
  const g = canvas.getContext('2d');
  const view = () => drawPreview(g, { ...cur, cape: hasCape ? cur.cape : '' });
  const color = (label, key) => {
    const input = el('input', { type: 'color', value: `#${cur[key]}`, style: 'width:44px;height:30px;padding:0;border:2px solid #777;background:none;' });
    input.addEventListener('input', () => { cur[key] = input.value.slice(1).toLowerCase(); view(); });
    return row(el('span', { text: label, style: 'min-width:60px;' }), input);
  };
  const pattern = (label, key) => {
    const sel = el('select', { style: 'font-size:10px;padding:6px;' }, SKIN_PATTERNS.map((n, i) => el('option', { value: String(i), text: n })));
    sel.value = String(cur[key]);
    sel.addEventListener('change', () => { cur[key] = Number(sel.value); view(); });
    return row(el('span', { text: label, style: 'min-width:60px;' }), sel);
  };
  const capeBox = el('input', { type: 'checkbox', checked: hasCape });
  capeBox.addEventListener('change', () => { hasCape = capeBox.checked; view(); });
  const controls = el('div', { style: 'display:flex;flex-direction:column;gap:8px;' }, [
    color('Skin', 'skin'), color('Hair', 'hair'), color('Shirt', 'shirt'), pattern('Pattern', 'sp'), color('Pants', 'pants'),
    row(el('label', { text: 'Cape ' }, [capeBox])), color('Cape colour', 'cape'), pattern('Cape pattern', 'cp'),
  ]);
  const save = el('button', { text: 'Save', style: BTN, onclick: () => { saveSkin({ ...cur, cape: hasCape ? cur.cape : '' }); onSave(loadSkin()); close(); } });
  const reset = el('button', { text: 'Plain look', style: BTN, onclick: () => { saveSkin(null); onSave(null); close(); } });
  const cancel = el('button', { text: 'Cancel', style: BTN, onclick: close });
  open('Skin and Cape', el('div', { style: 'display:flex;flex-direction:column;gap:12px;align-items:center;' }, [
    row(canvas, controls),
    el('p', { text: 'Other players see your skin too. It shows when you play as the Minecraft Player. Press V to see yourself.', style: 'font-size:8px;line-height:1.8;text-align:center;max-width:420px;' }),
    row(save, reset, cancel)]));
  view();
}

// ---------- arcade ----------
// `onDone(coins)` runs when the machine is closed. ctx.pause is used by the caller (the game is paused while this is open).
export function openArcade(onDone) {
  let game = null, timer = null, raf = 0, st = null, last = 0, move = 0, stepT = 0, finished = false;
  const canvas = el('canvas', { width: 280, height: 280, style: 'background:#10201a;border:3px solid #4a4a9a;image-rendering:pixelated;max-width:100%;' });
  const g = canvas.getContext('2d');
  const info = el('p', { text: 'Pick a game.', style: 'font-size:10px;margin:0;min-height:14px;' });
  const finish = () => {
    if (finished || !game) return;
    finished = true;
    const coins = arcadeCoins(game, st);
    info.textContent = coins > 0 ? `Game over! Score ${st.score}. You win ${coins} coin${coins === 1 ? '' : 's'}!` : `Game over! Score ${st.score}. Try again!`;
    cancelAnimationFrame(raf); clearInterval(timer);
    if (coins > 0) onDone(coins, true);
  };
  const drawSnake = () => {
    const cell = 280 / st.w;
    g.fillStyle = '#10201a'; g.fillRect(0, 0, 280, 280);
    g.fillStyle = '#ff4040'; g.fillRect(st.food[0] * cell + 3, st.food[1] * cell + 3, cell - 6, cell - 6);
    st.snake.forEach((s, i) => { g.fillStyle = i ? '#40d860' : '#a0ff80'; g.fillRect(s[0] * cell + 1, s[1] * cell + 1, cell - 2, cell - 2); });
    info.textContent = `Snake: ${st.score} apples. Arrow keys turn.`;
  };
  const drawBreakout = () => {
    const k = 280 / 160;
    g.fillStyle = '#10201a'; g.fillRect(0, 0, 280, 280 * 120 / 160 + 70);
    const cols = ['#ff4040', '#ffa030', '#ffe040', '#50e050'];
    for (const b of st.bricks) if (b.alive) { g.fillStyle = cols[b.row]; g.fillRect(b.x * k, b.y * k, b.w * k, b.h * k); }
    g.fillStyle = '#9ae0ff'; g.fillRect((st.px - st.pw / 2) * k, 108 * k, st.pw * k, 4 * k);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(st.bx * k, st.by * k, 3 * k, 0, Math.PI * 2); g.fill();
    info.textContent = `Block breaker: ${st.score} bricks, ${st.lives} li${st.lives === 1 ? 'fe' : 'ves'}. Left and right move.`;
  };
  const play = which => {
    cancelAnimationFrame(raf); clearInterval(timer);
    game = which; finished = false; move = 0;
    if (which === 'snake') {
      st = snakeNew();
      drawSnake();
      timer = setInterval(() => { snakeStep(st); if (st.dead) finish(); else drawSnake(); }, 150);
    } else {
      st = breakoutNew();
      last = performance.now();
      const loop = now => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        breakoutStep(st, dt, move);
        drawBreakout();
        if (st.dead || st.won) finish(); else raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
  };
  keyHandler = e => {
    const dirs = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
    if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    const d = dirs[e.code];
    if (!d) return;
    e.preventDefault(); e.stopPropagation();
    if (game === 'snake' && st && !st.dead) snakeTurn(st, d[0], d[1]);
    if (game === 'breakout') move = e.type === 'keyup' ? 0 : d[0];
  };
  window.addEventListener('keydown', keyHandler, true);
  const upHandler = e => { if (game === 'breakout' && (e.code.startsWith('Arrow') || ['KeyA', 'KeyD'].includes(e.code))) move = 0; };
  window.addEventListener('keyup', upHandler, true);
  const prevClose = () => { window.removeEventListener('keyup', upHandler, true); cancelAnimationFrame(raf); clearInterval(timer); onDone(0, false); };
  // touch: tap the left or right half of the board to steer
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (game === 'snake' && st) { if (Math.abs(x - 0.5) > Math.abs(y - 0.5)) snakeTurn(st, x > 0.5 ? 1 : -1, 0); else snakeTurn(st, 0, y > 0.5 ? 1 : -1); }
    if (game === 'breakout') move = x > 0.5 ? 1 : -1;
  });
  canvas.addEventListener('pointerup', () => { move = 0; });
  open('Arcade', el('div', { style: 'display:flex;flex-direction:column;gap:10px;align-items:center;' }, [
    row(el('button', { text: 'Snake', style: BTN, onclick: () => play('snake') }), el('button', { text: 'Block Breaker', style: BTN, onclick: () => play('breakout') }),
      el('button', { text: 'Close', style: BTN, onclick: close })),
    canvas, info]), prevClose);
}

// ---------- firework launcher ----------
// `data` = the launcher's settings; `onChange(data)` runs on every change; `onTest()` fires it once.
export function openLauncher(data, onChange, onTest, onClose) {
  const d = cleanLauncher(data);
  const swatches = FIREWORK_COLORS.map((c, i) => {
    const b = el('button', { title: FIREWORK_COLOR_NAMES[i], style: `width:34px;height:34px;cursor:pointer;background:#${c.toString(16).padStart(6, '0')};border:3px solid ${i === d.c ? '#fff' : '#444'};` });
    b.addEventListener('click', () => { d.c = i; swatches.forEach((s, j) => { s.style.borderColor = j === i ? '#fff' : '#444'; }); onChange({ ...d }); });
    return b;
  });
  const slider = (label, key, min, max, step, show) => {
    const out = el('span', { text: show(d[key]), style: 'min-width:60px;' });
    const input = el('input', { type: 'range', min, max, step, value: d[key] });
    input.addEventListener('input', () => { d[key] = Number(input.value); out.textContent = show(d[key]); onChange({ ...d }); });
    return row(el('span', { text: label, style: 'min-width:70px;' }), input, out);
  };
  const shapes = el('select', { style: 'font-size:10px;padding:6px;' }, FIREWORK_SHAPES.map((n, i) => el('option', { value: String(i), text: n })));
  shapes.value = String(d.shape);
  shapes.addEventListener('change', () => { d.shape = Number(shapes.value); onChange({ ...d }); });
  open('Firework Launcher', el('div', { style: 'display:flex;flex-direction:column;gap:12px;align-items:center;' }, [
    row(...swatches),
    slider('Wait', 'delay', 0, 10, 1, v => `${v / 2} s`), slider('Height', 'h', 6, 24, 1, v => `${v} blocks`),
    row(el('span', { text: 'Shape' }), shapes),
    el('p', { text: 'Power the launcher with redstone (a lever or button next to it) and it fires after the wait. Put several in a row with different waits for a show!', style: 'font-size:8px;line-height:1.8;text-align:center;max-width:420px;' }),
    row(el('button', { text: 'Test launch', style: BTN, onclick: onTest }), el('button', { text: 'Done', style: BTN, onclick: close }))]), onClose);
}
