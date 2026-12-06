// Block Lab: the stage. Draws sprites and runs the interpreter at a steady 60 steps a second.
import { Interp, STAGE_W, STAGE_H, SPRITE_PX } from './interp.js';
import { costumeCanvas } from './spritedata.js';
import { describeAction, iconFor } from './modcode.js';

const STEP = 1 / 60;

export class Player {
  constructor(canvas, logEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.logEl = logEl;
    this.interp = null;
    this.icons = [];
    this.visible = false;
    this.raf = 0;
    this.acc = 0;
    this.last = 0;
    this.colors = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.interp) return;
      const r = canvas.getBoundingClientRect();
      this.interp.click(((e.clientX - r.left) / r.width) * STAGE_W - STAGE_W / 2, STAGE_H / 2 - ((e.clientY - r.top) / r.height) * STAGE_H);
    });
  }

  load(project) {
    this.stop();
    this.interp = new Interp(project, {
      onMc: (a) => this.mc(a),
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
    this.interp.start();
    this.last = 0;
  }
  stop() {
    if (!this.interp) return;
    this.interp.stop();
    this.interp.reset();
    this.icons = [];
    this.draw();
  }
  key(name) { if (this.interp) this.interp.key(name); }

  mc(a) {
    this.log(describeAction(a));
    this.icons.push({ e: iconFor(a), at: performance.now() });
    if (this.icons.length > 8) this.icons.shift();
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
      for (let n = 0; this.acc >= STEP && n < 6; n++) { this.interp.tick(); this.acc -= STEP; }
      if (this.acc > STEP * 6) this.acc = 0;
    }
    this.draw();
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
    ctx.roundRect ? ctx.roundRect(x, y, w, h, 10) : ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.fillStyle = this.colors.bubbleText;
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 4, y, w - 8, h); ctx.clip();
    ctx.fillText(text, x + 10, y + h / 2 + 1);
    ctx.restore();
  }
}
