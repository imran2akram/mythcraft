// Block Lab: the stage. Draws sprites, pen lines and variable monitors, and runs the interpreter at a steady 60 steps a second.
import { Interp, STAGE_W, STAGE_H, SPRITE_PX } from './interp.js';
import { costumeCanvas } from './spritedata.js';
import { describeAction, iconFor } from './modcode.js';
import { WorldModel } from './worldmodel.js';
import { playNote, playSound, stopAllSounds } from './sound.js';

const STEP = 1 / 60;

export class Player {
  // opts: { logEl, onChat(text), onToast(text), onAsk(question|null), onGrab(def), onDrag(def, x, y), onDragEnd(def), onMonitorMenu(m, clientX, clientY) }
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = opts;
    this.logEl = opts.logEl || null;
    this.interp = null;
    this.icons = [];
    this.visible = false;
    this.raf = 0;
    this.acc = 0;
    this.last = 0;
    this.colors = null;
    this.view = '2d';
    this.worldView = null;
    this.world = new WorldModel();
    this.askShown = null;
    this.pen = document.createElement('canvas');
    this.pen.width = STAGE_W; this.pen.height = STAGE_H;
    this.penCtx = this.pen.getContext('2d');
    this.turbo = false;
    this.monRects = [];
    this.drag = null;
    this.colorCanvas = null;
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * STAGE_W - STAGE_W / 2, STAGE_H / 2 - ((e.clientY - r.top) / r.height) * STAGE_H];
    };
    const monAt = (x, y) => {
      const px = x + STAGE_W / 2; const py = STAGE_H / 2 - y;
      return this.monRects.find((m) => px >= m.x && px <= m.x + m.w && py >= m.y && py <= m.y + m.h) || null;
    };
    const setSlider = (m, px) => {
      const k = Math.max(0, Math.min(1, (px - m.sx) / m.sw));
      let v = m.min + k * (m.max - m.min);
      if (Number.isInteger(m.min) && Number.isInteger(m.max)) v = Math.round(v); else v = Math.round(v * 100) / 100;
      this.interp.setVarValue(m.name, v);
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.interp) return;
      const [x, y] = pos(e);
      const mon = monAt(x, y);
      if (mon && mon.mode === 'slider') {
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        this.drag = { slider: mon }; setSlider(mon, x + STAGE_W / 2);
        return;
      }
      if (!this.interp.running) {
        // not running: pick up a sprite and drag it
        const sp = this.hit(x, y);
        if (sp) {
          e.preventDefault();
          try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
          this.drag = { sp, dx: sp.x - x, dy: sp.y - y };
          if (this.opts.onGrab) this.opts.onGrab(sp.def);
        }
        return;
      }
      this.interp.setMouse(x, y); this.interp.mouse.down = true;
      const dragged = this.hit(x, y);
      if (dragged && dragged.drag) { // "set drag mode: draggable"
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        this.drag = { sp: dragged, dx: dragged.x - x, dy: dragged.y - y, live: true };
      }
      this.interp.click(x, y);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.interp) return;
      const [x, y] = pos(e);
      if (this.drag && this.drag.slider) { setSlider(this.drag.slider, x + STAGE_W / 2); return; }
      if (this.drag && this.drag.sp) {
        const sp = this.drag.sp;
        sp.x = Math.round(Math.max(-STAGE_W / 2 - 60, Math.min(STAGE_W / 2 + 60, x + this.drag.dx)));
        sp.y = Math.round(Math.max(-STAGE_H / 2 - 60, Math.min(STAGE_H / 2 + 60, y + this.drag.dy)));
        if (this.opts.onDrag && !this.drag.live) this.opts.onDrag(sp.def, sp.x, sp.y);
        return;
      }
      this.interp.setMouse(x, y);
    });
    const up = () => {
      const d = this.drag; this.drag = null;
      if (d && d.sp && !d.live && this.opts.onDragEnd) this.opts.onDragEnd(d.sp.def);
      if (this.interp) this.interp.mouse.down = false;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', () => { if (!this.drag && this.interp) this.interp.mouse.down = false; });
    canvas.addEventListener('contextmenu', (e) => {
      if (!this.interp) return;
      const [x, y] = pos(e);
      const m = monAt(x, y);
      if (m && m.k === 'var' && this.opts.onMonitorMenu) { e.preventDefault(); this.opts.onMonitorMenu(m, e.clientX, e.clientY); }
    });
  }

  // microphone loudness 0..100 for "loudness" blocks (asks for the microphone the first time a script looks; 0 if there is none)
  loudness() {
    if (this.mic === undefined) {
      this.mic = null;
      try {
        navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
          const AC = window.AudioContext || window.webkitAudioContext;
          const ac = new AC(); const an = ac.createAnalyser(); an.fftSize = 512;
          ac.createMediaStreamSource(stream).connect(an);
          this.mic = { an, buf: new Uint8Array(an.fftSize) };
        }).catch(() => { /* no microphone: loudness stays 0 */ });
      } catch (e) { /* no microphone */ }
    }
    if (!this.mic) return 0;
    this.mic.an.getByteTimeDomainData(this.mic.buf);
    let sum = 0;
    for (const v of this.mic.buf) sum += ((v - 128) / 128) ** 2;
    return Math.min(100, Math.round(Math.sqrt(sum / this.mic.buf.length) * 300));
  }

  // the topmost visible sprite under a stage point
  hit(x, y) {
    const list = this.interp.sprites;
    for (let i = list.length - 1; i >= 0; i--) {
      const sp = list[i];
      if (!sp.visible || sp.isClone) continue;
      const r = this.interp.rect(sp);
      if (x >= r.l && x <= r.r && y >= r.b && y <= r.t) return sp;
    }
    return null;
  }

  load(project) {
    this.stop();
    this.world.reset();
    this.clearPen();
    this.interp = new Interp(project, {
      onMc: (a) => this.mc(a),
      onWorld: (a) => this.world.applyWorld(a),
      onPen: (e) => this.penEvent(e),
      onNote: (n, s, v) => playNote(n, s, v),
      onSound: (e) => (this.silent ? 0 : playSound(e.sound, e.volume, e.pitch)),
      onStopSounds: () => stopAllSounds(),
      touchingColor: (sp, hex) => this.touchingColor(sp, hex),
      loudness: () => this.loudness(),
      username: () => (this.opts.username ? this.opts.username() : 'Player'),
      onAsk: (q) => { this.askShown = q; if (this.opts.onAsk) this.opts.onAsk(q); },
      onError: () => this.log('Something went wrong in a script, so it stopped.'),
    });
    this.log(null);
    this.draw();
  }
  get running() { return !!(this.interp && this.interp.running); }
  play() {
    if (!this.interp) return;
    this.log(null);
    this.icons = [];
    this.world.reset();
    this.interp.start(); // also clears the pen through onPen
    this.last = 0;
  }
  // click-to-run for one stack of blocks of `target` (a project sprite or the stage)
  runStack(project, target, top) {
    if (!this.interp || !this.interp.running) { this.load(project); this.log(null); this.icons = []; this.interp.running = true; }
    const sp = this.interp.targets().find((t) => t.def === target);
    this.interp.runStack(sp, top);
  }
  stop() {
    if (!this.interp) return;
    this.interp.stop();
    stopAllSounds();
    this.interp.reset(); // sprites go back to where they started; the pen drawing stays until the next run
    this.icons = [];
    this.endAsk();
    this.draw();
  }
  endAsk() { if (this.askShown !== null) { this.askShown = null; if (this.opts.onAsk) this.opts.onAsk(null); } }
  submitAnswer(text) { if (this.interp) this.interp.submitAnswer(text); this.endAsk(); }
  keyDown(name) { if (this.interp) this.interp.keyDown(name); }
  keyUp(name) { if (this.interp) this.interp.keyUp(name); }
  key(name) { this.keyDown(name); }

  penEvent(e) {
    const c = this.penCtx;
    if (e.clear) { this.clearPen(); return; }
    if (e.stamp) { this.drawSprite(c, e.stamp, true); return; }
    c.strokeStyle = e.color; c.fillStyle = e.color; c.lineWidth = e.size; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(STAGE_W / 2 + e.x1, STAGE_H / 2 - e.y1);
    c.lineTo(STAGE_W / 2 + e.x2, STAGE_H / 2 - e.y2);
    c.stroke();
  }
  clearPen() { this.penCtx.clearRect(0, 0, STAGE_W, STAGE_H); }

  mc(a) {
    if (a.do === 'setGravity') this.world.applyWorld({ do: 'gravity', on: a.on });
    else if (a.do === 'jump') this.world.applyWorld({ do: 'jump', power: a.power });
    else if (a.do === 'movePlayer') this.world.applyWorld({ do: 'move', n: a.n, dir: String(a.dir).toUpperCase() });
    else this.world.apply(a);
    this.log(describeAction(a));
    if (a.do === 'chat' && this.opts.onChat) this.opts.onChat(a.text);
    else if (a.do === 'giveItem' && this.opts.onToast) this.opts.onToast(describeAction(a));
    if (this.view === '2d') { this.icons.push({ e: iconFor(a), at: performance.now() }); if (this.icons.length > 8) this.icons.shift(); }
  }
  log(line) {
    if (!this.logEl) return;
    if (line === null) { this.logEl.textContent = ''; return; }
    const li = document.createElement('li');
    li.textContent = line;
    this.logEl.append(li);
    while (this.logEl.children.length > 8) this.logEl.firstChild.remove();
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  setView(v) { this.view = v; }
  setVisible(v) {
    this.visible = v;
    if (v) { this.refreshColors(); this.last = 0; if (!this.raf) this.raf = requestAnimationFrame((t) => this.frame(t)); } else if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  }
  frame(t) {
    this.raf = 0;
    if (!this.visible) return;
    const dt = this.last ? Math.min(0.1, (t - this.last) / 1000) : 0;
    this.last = t;
    if (this.interp && this.interp.running) {
      this.acc += dt;
      if (this.turbo) { // turbo mode: scripts get many more steps every frame
        for (let n = 0; n < 8 && this.interp.running; n++) { this.interp.tick(); this.world.step(); }
        this.acc = 0;
      } else {
        for (let n = 0; n < 6 && this.acc >= STEP; n++) { this.interp.tick(); this.world.step(); this.acc -= STEP; }
        if (this.acc > STEP * 6) this.acc = 0;
      }
      if (!this.interp.running) this.endAsk();
    }
    if (this.interp && this.askShown !== null && !this.interp.asking) this.endAsk();
    if (this.view === 'world') { if (this.worldView) this.worldView.render(); } else this.draw();
    this.raf = requestAnimationFrame((x) => this.frame(x));
  }

  refreshColors() {
    const cs = getComputedStyle(document.documentElement);
    const g = (n, d) => (cs.getPropertyValue(n).trim() || d);
    this.colors = { bg: g('--stage', '#2c333d'), line: g('--line', '#444'), bubble: g('--bubble', '#f4f6f8'), bubbleText: g('--bubble-text', '#2a2f36') };
  }

  // one sprite at its place, size and turn. fx: true applies the colour / ghost / brightness effects.
  drawSprite(ctx, sp, fx) {
    const cos = sp.def.costumes[sp.costume % (sp.def.costumes.length || 1)];
    if (!cos) return;
    const px = (SPRITE_PX * sp.size) / 100;
    ctx.save();
    if (fx && sp.fx) {
      ctx.globalAlpha = 1 - sp.fx.ghost / 100;
      if ((sp.fx.color || sp.fx.brightness) && 'filter' in ctx) ctx.filter = `hue-rotate(${Math.round(sp.fx.color * 1.8)}deg) brightness(${(1 + sp.fx.brightness / 100).toFixed(2)})`;
    }
    ctx.translate(STAGE_W / 2 + sp.x, STAGE_H / 2 - sp.y);
    if (sp.rot === 'lr') { if (((sp.dir % 360) + 360) % 360 > 180) ctx.scale(-1, 1); } // facing left: mirror, never turn
    else if (sp.rot !== 'none') ctx.rotate(((sp.dir - 90) * Math.PI) / 180);
    ctx.drawImage(costumeCanvas(cos), -px / 2, -px / 2, px, px);
    ctx.restore();
  }
  drawBackdrop(ctx) {
    const list = this.interp.stage.def.costumes || [];
    const bd = list[this.interp.stage.costume % (list.length || 1)];
    if (bd) ctx.drawImage(costumeCanvas(bd), 0, 0, STAGE_W, STAGE_H);
  }

  // "touching colour?": the sprite's solid pixels against everything drawn under it (backdrop, pen, other sprites)
  touchingColor(sp, hex) {
    const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
    if (!m || !sp.visible) return false;
    const want = [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
    if (!this.colorCanvas) { this.colorCanvas = [document.createElement('canvas'), document.createElement('canvas')]; for (const c of this.colorCanvas) { c.width = STAGE_W; c.height = STAGE_H; } }
    const [under, mask] = this.colorCanvas.map((c) => c.getContext('2d', { willReadFrequently: true }));
    for (const c of [under, mask]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, STAGE_W, STAGE_H); c.imageSmoothingEnabled = false; }
    this.drawBackdrop(under);
    under.drawImage(this.pen, 0, 0);
    for (const o of this.interp.sprites) { if (o !== sp && o.visible) this.drawSprite(under, o, false); }
    this.drawSprite(mask, sp, false);
    const r = this.interp.rect(sp);
    const reach = Math.ceil(r.r - r.l) * 0.75 + 2; // a turned sprite is a little wider than its box
    const x0 = Math.max(0, Math.floor(STAGE_W / 2 + sp.x - reach)); const y0 = Math.max(0, Math.floor(STAGE_H / 2 - sp.y - reach));
    const w = Math.min(STAGE_W, Math.ceil(STAGE_W / 2 + sp.x + reach)) - x0; const h = Math.min(STAGE_H, Math.ceil(STAGE_H / 2 - sp.y + reach)) - y0;
    if (w <= 0 || h <= 0) return false;
    const a = mask.getImageData(x0, y0, w, h).data; const b = under.getImageData(x0, y0, w, h).data;
    for (let i = 0; i < a.length; i += 4) {
      if (a[i + 3] > 128 && b[i + 3] > 128 && Math.abs(b[i] - want[0]) < 26 && Math.abs(b[i + 1] - want[1]) < 26 && Math.abs(b[i + 2] - want[2]) < 26) return true;
    }
    return false;
  }

  draw() {
    const ctx = this.ctx;
    if (!this.colors) this.refreshColors();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.colors.bg;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    if (this.interp) { ctx.imageSmoothingEnabled = false; this.drawBackdrop(ctx); }
    ctx.drawImage(this.pen, 0, 0);
    if (!this.interp) return;
    ctx.imageSmoothingEnabled = false;
    for (const sp of this.interp.sprites) if (sp.visible) this.drawSprite(ctx, sp, true);
    ctx.imageSmoothingEnabled = true;
    for (const sp of this.interp.sprites) if (sp.visible && sp.say) this.bubble(sp);
    this.monitors();
    // Mythcraft icons: gentle fade, never flashing
    const now = performance.now();
    this.icons = this.icons.filter((i) => now - i.at < 4000);
    ctx.font = '22px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textBaseline = 'middle';
    this.icons.forEach((ic, i) => {
      const age = now - ic.at;
      ctx.globalAlpha = age < 3000 ? 1 : 1 - (age - 3000) / 1000;
      ctx.fillText(ic.e, STAGE_W - 34 - i * 30, 24);
    });
    ctx.globalAlpha = 1;
    if (this.turbo) { ctx.fillStyle = '#f2b13a'; ctx.font = '700 12px system-ui, sans-serif'; ctx.textBaseline = 'alphabetic'; ctx.fillText('turbo', STAGE_W - 44, STAGE_H - 8); }
    ctx.strokeStyle = this.colors.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, STAGE_W - 2, STAGE_H - 2);
  }

  rr(x, y, w, h, r) { const ctx = this.ctx; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }

  // variable monitors (readout, large readout, slider) down the left, list monitors down the right
  monitors() {
    const I = this.interp;
    this.monRects = [];
    if (!I.monitors.size) return;
    const ctx = this.ctx;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'start';
    let y = 8; let ry = 8;
    for (const m of I.monitors.values()) {
      if (m.k === 'list') { ry += this.listMonitor(m, ry) + 6; continue; }
      const val = I.vars.has(m.name) ? I.vars.get(m.name) : 0;
      const shown = typeof val === 'number' ? String(Math.round(val * 100) / 100) : String(val).slice(0, 20);
      const label = m.name.slice(0, 16);
      ctx.font = '600 14px system-ui, sans-serif';
      if (m.mode === 'large') {
        ctx.font = '700 26px system-ui, sans-serif';
        const w = Math.max(54, ctx.measureText(shown).width + 24);
        ctx.fillStyle = '#FF6B3D'; this.rr(8, y, w, 40, 9); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText(shown, 8 + w / 2, y + 21); ctx.textAlign = 'start';
        this.monRects.push({ k: 'var', name: m.name, mode: m.mode, min: m.min, max: m.max, x: 8, y, w, h: 40 });
        y += 46;
        continue;
      }
      const lw = ctx.measureText(label).width; const vw = Math.max(26, ctx.measureText(shown).width + 14);
      const boxW = m.mode === 'slider' ? Math.max(150, lw + vw + 22) : lw + vw + 22;
      const boxH = m.mode === 'slider' ? 44 : 24;
      ctx.fillStyle = this.colors.bubble; this.rr(8, y, boxW, boxH, 7); ctx.fill();
      ctx.fillStyle = this.colors.bubbleText; ctx.fillText(label, 16, y + 12);
      ctx.fillStyle = '#FF6B3D'; this.rr(16 + lw + 8, y + 3, vw, 18, 5); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText(shown, 16 + lw + 8 + vw / 2, y + 12); ctx.textAlign = 'start';
      const rect = { k: 'var', name: m.name, mode: m.mode, min: m.min, max: m.max, x: 8, y, w: boxW, h: boxH };
      if (m.mode === 'slider') {
        const sx = 18; const sw = boxW - 20; const ty = y + 33;
        const k = Math.max(0, Math.min(1, ((Number(val) || 0) - m.min) / ((m.max - m.min) || 1)));
        ctx.fillStyle = '#c9ced6'; this.rr(sx, ty - 3, sw, 6, 3); ctx.fill();
        ctx.fillStyle = '#FF6B3D'; this.rr(sx, ty - 3, Math.max(6, sw * k), 6, 3); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + sw * k, ty, 8, 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#FF6B3D'; ctx.stroke();
        Object.assign(rect, { sx, sw, h: boxH });
      }
      this.monRects.push(rect);
      y += boxH + 5;
    }
  }
  listMonitor(m, y) {
    const I = this.interp; const ctx = this.ctx;
    const items = I.lists.get(m.name) || [];
    const w = 140; const rowH = 18; const rows = Math.min(items.length, 6);
    const h = 22 + Math.max(1, rows) * rowH + 20;
    const x = STAGE_W - w - 8;
    ctx.fillStyle = this.colors.bubble; this.rr(x, y, w, h, 7); ctx.fill();
    ctx.strokeStyle = '#E5522E'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '700 13px system-ui, sans-serif'; ctx.fillStyle = this.colors.bubbleText; ctx.textAlign = 'center';
    ctx.fillText(m.name.slice(0, 18), x + w / 2, y + 11); ctx.textAlign = 'start';
    ctx.font = '13px system-ui, sans-serif';
    if (!items.length) { ctx.fillStyle = '#8a93a0'; ctx.fillText('(empty)', x + 10, y + 22 + rowH / 2); }
    for (let i = 0; i < rows; i++) {
      const ry = y + 22 + i * rowH;
      ctx.fillStyle = '#8a93a0'; ctx.fillText(String(i + 1), x + 6, ry + rowH / 2);
      ctx.fillStyle = '#E5522E'; this.rr(x + 26, ry + 1, w - 32, rowH - 2, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.save(); ctx.beginPath(); ctx.rect(x + 28, ry, w - 36, rowH); ctx.clip(); ctx.fillText(String(items[i]).slice(0, 18), x + 32, ry + rowH / 2); ctx.restore();
    }
    ctx.fillStyle = '#8a93a0'; ctx.textAlign = 'center';
    ctx.fillText(`length ${items.length}`, x + w / 2, y + h - 10); ctx.textAlign = 'start';
    return h;
  }

  // comic speech and thought bubbles: thick outline, a tail that points at the sprite
  bubble(sp) {
    const ctx = this.ctx;
    const think = sp.say.think;
    ctx.font = '700 15px "Comic Sans MS", "Chalkboard SE", "Comic Neue", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const words = String(sp.say.text).split(/\s+/); const lines = []; let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > 190 && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    lines.push(cur);
    const shown = lines.slice(0, 5);
    const tw = Math.max(...shown.map((l) => ctx.measureText(l).width));
    const w = Math.max(44, tw + 24); const lh = 19; const h = shown.length * lh + 14;
    const half = (SPRITE_PX * sp.size) / 200;
    const sx = STAGE_W / 2 + sp.x; const sy = STAGE_H / 2 - sp.y;
    let x = Math.max(6, Math.min(STAGE_W - w - 6, sx - w / 2));
    let y = sy - half - h - 16;
    const below = y < 6;
    if (below) y = Math.min(STAGE_H - h - 6, sy + half + 16);
    const tipX = Math.max(x + 14, Math.min(x + w - 14, sx));
    const tipY = below ? y - 12 : y + h + 12;
    const base = below ? y : y + h;
    ctx.save();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#23272e'; ctx.fillStyle = '#ffffff'; ctx.lineJoin = 'round';
    this.rr(x, y, w, h, think ? 18 : 14); ctx.fill(); ctx.stroke();
    if (think) {
      [[tipX, base + (below ? -6 : 6), 5], [tipX - (tipX > sx ? 2 : -2), base + (below ? -11 : 11), 3]].forEach(([cx, cy, r]) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.stroke(); });
    } else {
      const bx = Math.max(x + 12, Math.min(x + w - 24, tipX - 6));
      ctx.beginPath(); ctx.moveTo(bx, base); ctx.lineTo(tipX, tipY); ctx.lineTo(bx + 12, base); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(bx + 1.5, base - (below ? 0 : 2.5), 9, 3.2); // hide the outline where the tail joins the box
    }
    ctx.fillStyle = '#23272e'; ctx.textAlign = 'center';
    shown.forEach((l, i) => ctx.fillText(l, x + w / 2, y + 7 + lh / 2 + i * lh));
    ctx.restore();
  }
}
