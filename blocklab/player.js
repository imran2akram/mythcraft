// Block Lab: the stage. Draws sprites, pen lines and variable monitors, and runs the interpreter at a steady 60 steps a second.
import { Interp, STAGE_W, STAGE_H, SPRITE_PX } from './interp.js';
import { costumeCanvas } from './spritedata.js';
import { describeAction, iconFor } from './modcode.js';
import { WorldModel } from './worldmodel.js';
import { playNote } from './sound.js';

const STEP = 1 / 60;

export class Player {
  // opts: { logEl, onChat(text), onToast(text), onAsk(question|null), onEnd() }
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
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * STAGE_W - STAGE_W / 2, STAGE_H / 2 - ((e.clientY - r.top) / r.height) * STAGE_H];
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.interp) return;
      const [x, y] = pos(e);
      this.interp.setMouse(x, y); this.interp.mouse.down = true; this.interp.click(x, y);
    });
    canvas.addEventListener('pointermove', (e) => { if (this.interp) { const [x, y] = pos(e); this.interp.setMouse(x, y); } });
    const up = () => { if (this.interp) this.interp.mouse.down = false; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', up);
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
  stop() {
    if (!this.interp) return;
    this.interp.stop();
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
    c.strokeStyle = e.color; c.fillStyle = e.color; c.lineWidth = e.size; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(STAGE_W / 2 + e.x1, STAGE_H / 2 - e.y1);
    c.lineTo(STAGE_W / 2 + e.x2, STAGE_H / 2 - e.y2);
    c.stroke();
  }
  clearPen() { this.penCtx.clearRect(0, 0, STAGE_W, STAGE_H); }

  mc(a) {
    this.world.apply(a);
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
      for (let n = 0; this.acc >= STEP && n < 6; n++) { this.interp.tick(); this.world.step(); this.acc -= STEP; }
      if (this.acc > STEP * 6) this.acc = 0;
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

  draw() {
    const ctx = this.ctx;
    if (!this.colors) this.refreshColors();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.colors.bg;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.drawImage(this.pen, 0, 0);
    if (!this.interp) return;
    ctx.imageSmoothingEnabled = false;
    for (const sp of this.interp.sprites) {
      if (!sp.visible) continue;
      const cos = sp.def.costumes[sp.costume % (sp.def.costumes.length || 1)];
      if (!cos) continue;
      const px = (SPRITE_PX * sp.size) / 100;
      ctx.save();
      ctx.translate(STAGE_W / 2 + sp.x, STAGE_H / 2 - sp.y);
      ctx.rotate(((sp.dir - 90) * Math.PI) / 180);
      ctx.drawImage(costumeCanvas(cos), -px / 2, -px / 2, px, px);
      ctx.restore();
    }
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
    ctx.strokeStyle = this.colors.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, STAGE_W - 2, STAGE_H - 2);
  }

  monitors() {
    const I = this.interp;
    if (!I.monitors.size) return;
    const ctx = this.ctx;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    let y = 8;
    for (const name of I.monitors) {
      const val = I.vars.has(name) ? I.vars.get(name) : 0;
      const shown = typeof val === 'number' ? String(Math.round(val * 100) / 100) : String(val).slice(0, 20);
      const label = name.slice(0, 16);
      const lw = ctx.measureText(label).width; const vw = Math.max(26, ctx.measureText(shown).width + 14);
      ctx.fillStyle = this.colors.bubble;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(8, y, lw + vw + 22, 24, 7) : ctx.rect(8, y, lw + vw + 22, 24); ctx.fill();
      ctx.fillStyle = this.colors.bubbleText; ctx.fillText(label, 16, y + 12);
      ctx.fillStyle = '#FF6B3D';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(16 + lw + 8, y + 3, vw, 18, 5) : ctx.rect(16 + lw + 8, y + 3, vw, 18); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText(shown, 16 + lw + 8 + vw / 2, y + 12); ctx.textAlign = 'start';
      y += 29;
    }
  }

  bubble(sp) {
    const ctx = this.ctx;
    ctx.font = '16px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const text = sp.say.text;
    const w = Math.min(ctx.measureText(text).width + 20, 260);
    const h = 30;
    const half = (SPRITE_PX * sp.size) / 200;
    let x = STAGE_W / 2 + sp.x - w / 2;
    let y = STAGE_H / 2 - sp.y - half - h - 8;
    x = Math.max(6, Math.min(STAGE_W - w - 6, x));
    y = Math.max(6, Math.min(STAGE_H - h - 6, y));
    ctx.fillStyle = this.colors.bubble;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, sp.say.think ? 15 : 10) : ctx.rect(x, y, w, h);
    ctx.fill();
    if (sp.say.think) { // little thought dots
      const cx = Math.max(10, Math.min(STAGE_W - 10, STAGE_W / 2 + sp.x));
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(cx, y + h + 4 + i * 5, 3 - i, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = this.colors.bubbleText;
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 4, y, w - 8, h); ctx.clip();
    ctx.fillText(text, x + 10, y + h / 2 + 1);
    ctx.restore();
  }
}
