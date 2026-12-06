// Block Lab: the small 3D Mythcraft preview (three.js, loaded only when the world view is opened).
// One renderer. It draws only when something changed, so it costs nothing while the world is still.
// Nothing moves by itself: the child can drag to turn the camera and pinch or scroll to zoom.
import { GROUND, blockColor, mobColors } from './worldmodel.js';

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
let threeP = null;
const loadThree = () => (threeP || (threeP = import(THREE_URL).catch((e) => { threeP = null; throw e; })));

export class WorldView {
  constructor(container, model) {
    this.box = container;
    this.model = model;
    this.T = null;
    this.r = null;
    this.dirty = true;
    this.seen = { b: -1, p: -1, s: -1 };
    this.cam = { yaw: 0.6, pitch: 0.5, dist: 30 };
    this.token = 0;
  }

  async show() {
    const my = ++this.token;
    const T = await loadThree();
    if (my !== this.token) return; // hidden again while loading
    this.T = T;
    this.build(T);
  }

  build(T) {
    const box = this.box;
    const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.r = r;
    this.canvas = r.domElement;
    this.canvas.className = 'world-canvas';
    this.canvas.setAttribute('aria-label', 'Mythcraft world, drag to turn, scroll to zoom');
    box.append(this.canvas);
    const scene = new T.Scene();
    this.scene = scene;
    this.camera = new T.PerspectiveCamera(50, 4 / 3, 0.1, 400);
    this.amb = new T.AmbientLight(0xffffff, 0.8);
    this.sun = new T.DirectionalLight(0xffffff, 0.8);
    this.sun.position.set(10, 25, 12);
    scene.add(this.amb, this.sun);

    // ground: a 32x32 pixel texture (two greens and a little dirt), on a dirt-coloured slab
    const N = GROUND * 2;
    const tc = document.createElement('canvas'); tc.width = N; tc.height = N;
    const tx = tc.getContext('2d');
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const q = rnd();
      tx.fillStyle = q < 0.05 ? '#8b5e3c' : q < 0.5 ? '#5fae4b' : '#68b852';
      tx.fillRect(x, y, 1, 1);
    }
    this.groundTex = new T.CanvasTexture(tc);
    this.groundTex.magFilter = T.NearestFilter; this.groundTex.minFilter = T.NearestFilter;
    this.groundTex.colorSpace = T.SRGBColorSpace;
    const top = new T.Mesh(new T.PlaneGeometry(N, N), new T.MeshLambertMaterial({ map: this.groundTex }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.001;
    const slab = new T.Mesh(new T.BoxGeometry(N, 2, N), new T.MeshLambertMaterial({ color: 0x6b4a30 }));
    slab.position.y = -1.01;
    scene.add(top, slab);

    // stars (only shown at night)
    const pts = []; seed = 99;
    for (let i = 0; i < 220; i++) {
      const a = rnd() * Math.PI * 2; const e = rnd() * 1.2 + 0.1; const R = 150;
      pts.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R);
    }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    this.stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false }));
    scene.add(this.stars);

    this.blocksGroup = new T.Group(); scene.add(this.blocksGroup);
    // the player marker: a small block person
    const p = new T.Group();
    const part = (w, h, d, c, y) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: c })); m.position.y = y; p.add(m); };
    part(0.5, 0.7, 0.3, 0x4f86c6, 0.65); part(0.4, 0.4, 0.4, 0xd9b38c, 1.2); part(0.5, 0.45, 0.3, 0x5a6370, 0.225);
    this.player = p; scene.add(p);

    this.onResize = () => this.resize();
    this.ro = typeof ResizeObserver === 'function' ? new ResizeObserver(this.onResize) : null;
    if (this.ro) this.ro.observe(box);
    this.attachInput();
    this.seen = { b: -1, p: -1, s: -1 };
    this.resize();
  }

  attachInput() {
    const c = this.canvas; const ptrs = new Map(); let pinch = 0;
    c.style.touchAction = 'none';
    this.h = {
      down: (e) => { try { c.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } ptrs.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; },
      move: (e) => {
        const o = ptrs.get(e.pointerId); if (!o) return;
        if (ptrs.size === 1) {
          this.cam.yaw -= (e.clientX - o[0]) * 0.008;
          this.cam.pitch = Math.max(0.08, Math.min(1.45, this.cam.pitch + (e.clientY - o[1]) * 0.006));
        }
        ptrs.set(e.pointerId, [e.clientX, e.clientY]);
        if (ptrs.size === 2) {
          const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinch) this.zoom(pinch / d);
          pinch = d;
        }
        this.dirty = true;
      },
      up: (e) => { ptrs.delete(e.pointerId); pinch = 0; },
      wheel: (e) => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.001)); },
    };
    c.addEventListener('pointerdown', this.h.down); c.addEventListener('pointermove', this.h.move);
    c.addEventListener('pointerup', this.h.up); c.addEventListener('pointercancel', this.h.up);
    c.addEventListener('wheel', this.h.wheel, { passive: false });
  }
  zoom(k) { this.cam.dist = Math.max(8, Math.min(70, this.cam.dist * k)); this.dirty = true; }

  resize() {
    if (!this.r) return;
    const w = Math.max(2, this.box.clientWidth); const h = Math.max(2, this.box.clientHeight);
    this.r.setSize(w, h, false);
    this.canvas.style.width = '100%'; this.canvas.style.height = '100%';
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  rebuildBlocks() {
    const T = this.T; const g = this.blocksGroup;
    for (const m of [...g.children]) { g.remove(m); if (m.geometry && m.geometry !== this.cubeGeo) m.geometry.dispose(); if (m.material) m.material.dispose(); }
    if (!this.cubeGeo) this.cubeGeo = new T.BoxGeometry(1, 1, 1);
    const byColor = new Map();
    for (const b of this.model.blocks.values()) {
      const c = blockColor(b.name);
      if (!byColor.has(c)) byColor.set(c, []);
      byColor.get(c).push(b);
    }
    const mtx = new T.Matrix4();
    for (const [c, list] of byColor) {
      const glass = c === blockColor('glass') || c === blockColor('water');
      const mat = new T.MeshLambertMaterial({ color: c, transparent: glass, opacity: glass ? 0.65 : 1 });
      const im = new T.InstancedMesh(this.cubeGeo, mat, list.length);
      list.forEach((b, i) => { mtx.setPosition(b.x, b.y - 0.5, b.z); im.setMatrixAt(i, mtx); });
      im.instanceMatrix.needsUpdate = true;
      g.add(im);
    }
    // mobs stand still: a boxy body, head and four legs
    for (const mob of this.model.mobs) {
      const [body, head] = mobColors(mob.name);
      const grp = new T.Group();
      const part = (w, h, d, c, x, y, z) => { const m = new T.Mesh(this.cubeGeo, new T.MeshLambertMaterial({ color: c })); m.scale.set(w, h, d); m.position.set(x, y, z); grp.add(m); };
      part(0.9, 0.6, 0.5, body, 0, 0.7, 0); part(0.4, 0.4, 0.4, head, 0.55, 0.95, 0);
      for (const [lx, lz] of [[-0.3, -0.18], [-0.3, 0.18], [0.3, -0.18], [0.3, 0.18]]) part(0.15, 0.4, 0.15, 0x555555, lx, 0.2, lz);
      grp.position.set(mob.x, 0, mob.z);
      g.add(grp);
    }
  }

  render() {
    if (!this.r) return;
    const m = this.model;
    if (this.seen.b !== m.vBlocks) { this.seen.b = m.vBlocks; this.rebuildBlocks(); this.dirty = true; }
    if (this.seen.s !== m.vSky) {
      this.seen.s = m.vSky;
      const night = m.night;
      this.scene.background = new this.T.Color(night ? 0x0b1030 : 0x8fd0ff);
      this.amb.intensity = night ? 0.35 : 0.8; this.sun.intensity = night ? 0.25 : 0.8;
      this.stars.visible = night;
      this.dirty = true;
    }
    if (this.seen.p !== m.vPlayer) {
      this.seen.p = m.vPlayer;
      this.player.position.set(m.player.x, m.player.y, m.player.z);
      this.dirty = true;
    }
    if (!this.dirty) return;
    this.dirty = false;
    const { yaw, pitch, dist } = this.cam;
    this.camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, 1.5 + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    this.camera.lookAt(0, 1.5, 0);
    this.r.render(this.scene, this.camera);
  }

  hide() {
    this.token++;
    if (!this.r) return;
    if (this.ro) this.ro.disconnect();
    const c = this.canvas;
    for (const [ev, fn] of [['pointerdown', this.h.down], ['pointermove', this.h.move], ['pointerup', this.h.up], ['pointercancel', this.h.up], ['wheel', this.h.wheel]]) c.removeEventListener(ev, fn);
    this.scene.traverse((o) => {
      if (o.geometry && o.geometry !== this.cubeGeo) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((x) => x.dispose());
    });
    if (this.cubeGeo) { this.cubeGeo.dispose(); this.cubeGeo = null; }
    if (this.groundTex) this.groundTex.dispose();
    this.r.dispose();
    try { this.r.forceContextLoss(); } catch (e) { /* ignore */ }
    c.remove();
    this.r = null; this.scene = null; this.canvas = null;
  }
}
