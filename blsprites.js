// blsprites.js - the Block Lab sprites inside Mythcraft: one entity per sprite, each with its own look.
// Scripts of a sprite (MC1 triggers with sp:<index>, see blocklabrun.js) move, turn, talk to and resize ONLY that sprite's entity.
//
// Looks:  { kind:'mob', mob:'cow', color? }      the game's own model of that creature (parts come from `parts(name)`)
//         { kind:'pixels', px:['<256 hex>'...] }  a painted 16 x 16 costume built as a blocky figure in its own colours
// Stage numbers (Block Lab's 480 x 360 stage, y up, direction 90 = right) are turned into blocks: PX_PER_BLOCK stage steps = 1 block.
// The stage is laid out in front of the player when the mod starts: stage right = the player's right, stage up = away from the player.
import * as THREE from 'three';

export const PX_PER_BLOCK = 10;
export const STAGE_AHEAD = 14;          // the stage centre is this many blocks in front of the player
export const PIXEL_BLOCK = 0.16;        // one painted pixel is this many blocks wide (a 16 pixel costume is 2.56 blocks tall)
export const FLYERS = new Set(['pet_dragon', 'ender_dragon', 'ghast', 'phantom', 'bat', 'parrot', 'allay', 'bee', 'royal_griffin', 'pterodactyl', 'butterfly', 'cloud_whale', 'mini_dragon']);

// the same 16 colours as Block Lab's costume editor (blocklab/spritedata.js); 0 is see-through
export const PALETTE = [null, '#2b2f36', '#ffffff', '#e5736a', '#f0a35e', '#f2d675', '#8fcf8a', '#4f9d69',
  '#7fc4d9', '#4f86c6', '#9b86d6', '#e69ac2', '#a9714f', '#d9b38c', '#9aa3ad', '#5a6370'];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);

// a plain blocky person, used when a creature has no model in this game
export const PERSON_PARTS = [
  [0.5, 0.7, 0.3, 0, 1.0, 0, 0x3cb4c8], [0.45, 0.45, 0.45, 0, 1.6, 0, 0xd9a477], [0.2, 0.7, 0.2, -0.13, 0.35, 0, 0x3a3a8a, 'leg'],
  [0.2, 0.7, 0.2, 0.13, 0.35, 0, 0x3a3a8a, 'leg'], [0.15, 0.6, 0.15, -0.34, 1.0, 0, 0xd9a477], [0.15, 0.6, 0.15, 0.34, 1.0, 0, 0xd9a477]];

// parts(name) -> [[w,h,d,x,y,z,color,tag?], ...] or null.  groundY(x, z) -> the y of the ground at that spot.
export function createSpriteStage({ scene, parts = () => null, groundY = () => 1, now = () => performance.now() / 1000 } = {}) {
  let ents = [];
  let frame = null;
  let clock = 0;

  const right = () => ({ x: -frame.fz, z: frame.fx });
  const toWorld = (sx, sy) => {
    const r = right();
    const a = sx / PX_PER_BLOCK; const b = STAGE_AHEAD + sy / PX_PER_BLOCK;
    return { x: frame.x + 0.5 + r.x * a + frame.fx * b, z: frame.z + 0.5 + r.z * a + frame.fz * b };
  };
  const tintOf = (look) => (look && look.color ? new THREE.Color(look.color) : null);

  function mobGroup(look) {
    const list = parts(look.mob) || null;
    const arr = list && list.length ? list : PERSON_PARTS;
    const tint = tintOf(look);
    const group = new THREE.Group();
    const legs = []; const wings = [];
    let top = 0.5;
    for (const [w, h, d, x, y, z, color, tag] of arr) {
      const col = new THREE.Color(color);
      if (tint) col.lerp(tint, 0.55);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col }));
      let holder = mesh;
      if (tag === 'leg') {
        holder = new THREE.Group(); holder.position.set(x, y + h / 2, z); mesh.position.set(0, -h / 2, 0); holder.add(mesh);
        legs.push({ g: holder, phase: (x > 0 ? 1 : 0) + (z > 0 ? 1 : 0) });
      } else if (tag === 'wl' || tag === 'wr') {
        const s = Math.sign(x) || 1;
        holder = new THREE.Group(); holder.position.set(x - s * w / 2, y, z); mesh.position.set(s * w / 2, 0, 0); holder.add(mesh);
        wings.push({ g: holder, s });
      } else mesh.position.set(x, y, z);
      top = Math.max(top, y + h / 2);
      group.add(holder);
    }
    return { group, legs, wings, top, fly: FLYERS.has(look.mob) && !!list };
  }

  // a painted costume as a thin wall of little blocks (one instance per painted pixel)
  function pixelGroup(look) {
    const group = new THREE.Group();
    const tint = tintOf(look);
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(PIXEL_BLOCK, PIXEL_BLOCK, PIXEL_BLOCK * 1.2), new THREE.MeshLambertMaterial({ color: 0xffffff }), 256);
    mesh.count = 0;
    group.add(mesh);
    const frames = (look.px && look.px.length ? look.px : ['0'.repeat(256)]);
    const setFrame = (i) => {
      const px = frames[((i % frames.length) + frames.length) % frames.length];
      const m = new THREE.Matrix4(); const c = new THREE.Color();
      let k = 0;
      for (let p = 0; p < 256; p++) {
        const ci = parseInt(px[p], 16);
        if (!ci || !PALETTE[ci]) continue;
        const col = c.set(PALETTE[ci]); if (tint) col.lerp(tint, 0.45);
        m.makeTranslation(((p % 16) - 7.5) * PIXEL_BLOCK, (15.5 - Math.floor(p / 16)) * PIXEL_BLOCK, 0);
        mesh.setMatrixAt(k, m); mesh.setColorAt(k, col); k++;
      }
      mesh.count = k;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    setFrame(0);
    return { group, legs: [], wings: [], top: 16 * PIXEL_BLOCK, fly: false, setFrame, frames: frames.length };
  }

  function bubble(e, text, think, secs) {
    if (e.bubble) { e.group.remove(e.bubble); e.bubble.material.map.dispose(); e.bubble.material.dispose(); e.bubble = null; }
    if (!text || typeof document === 'undefined') { e.say = null; return; }
    const c = document.createElement('canvas');
    c.width = 512; c.height = 80;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.strokeStyle = '#222'; g.lineWidth = think ? 3 : 4;
    if (think) g.setLineDash([8, 5]);
    g.beginPath(); (g.roundRect || g.rect).call(g, 4, 4, 504, 72, 24); g.fill(); g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#222'; g.font = '34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(text).slice(0, 40), 256, 42);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
    spr.scale.set(2.6, 0.4, 1);
    spr.position.y = e.top + 0.6;
    spr.renderOrder = 10;
    e.group.add(spr);
    e.bubble = spr;
    e.say = secs > 0 ? { left: secs } : { left: Infinity };
  }

  const headingVec = (e) => {
    const r = right(); const a = (e.dir * Math.PI) / 180;
    return { x: r.x * Math.sin(a) + frame.fx * Math.cos(a), z: r.z * Math.sin(a) + frame.fz * Math.cos(a) };
  };
  const place = (e) => {
    const w = toWorld(e.x, e.y);
    e.wx = w.x; e.wz = w.z;
  };
  function orient(e) {
    if (e.pixels) {
      e.group.rotation.y = Math.atan2(-frame.fx, -frame.fz); // the picture faces the player's starting side
      const sx = Math.sin((e.dir * Math.PI) / 180);
      e.flip = sx < -0.1 ? -1 : sx > 0.1 ? 1 : (e.flip || 1);
    } else {
      const h = headingVec(e);
      e.group.rotation.y = Math.atan2(h.x, h.z);
    }
  }
  function applyScale(e) {
    const s = clamp(e.size, 10, 500) / 100;
    e.group.scale.set(s * (e.pixels ? (e.flip || 1) : 1), s, s);
  }

  function build(def) {
    const look = def.look || { kind: 'pixels', px: ['0'.repeat(256)] };
    const built = look.kind === 'mob' ? mobGroup(look) : pixelGroup(look);
    const e = {
      def, name: def.name, look, group: built.group, legs: built.legs, wings: built.wings, top: built.top, fly: built.fly, pixels: look.kind !== 'mob',
      setFrame: built.setFrame, frames: built.frames || 1, costume: 0,
      x: num(def.x), y: num(def.y), dir: num(def.dir, 90), size: num(def.size, 100), shown: def.shown !== false,
      wx: 0, wz: 0, wy: null, moveT: 0, glide: null, say: null, bubble: null, flip: 1,
    };
    place(e); orient(e); applyScale(e);
    e.group.visible = e.shown;
    scene.add(e.group);
    return e;
  }

  const api = {
    // defs: the mod's s list; origin: { x, y, z, fx, fz } (whole block under the player and the way the player faces)
    start(defs, origin) {
      api.stop();
      const len = Math.hypot(num(origin.fx), num(origin.fz));
      frame = { x: origin.x, y: origin.y, z: origin.z, fx: len ? origin.fx / len : 0, fz: len ? origin.fz / len : -1 };
      ents = (Array.isArray(defs) ? defs : []).slice(0, 20).map(build);
      for (const e of ents) { const y = groundY(e.wx, e.wz); e.wy = y + (e.fly ? 1.5 : 0); e.group.position.set(e.wx, e.wy, e.wz); }
      return ents.length;
    },
    stop() {
      for (const e of ents) {
        scene.remove(e.group);
        e.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      }
      ents = []; frame = null;
    },
    get count() { return ents.length; },
    // one sprite action (spGo, spMove, ...) for the sprite with this index
    act(i, a) {
      const e = ents[i];
      if (!e || !a) return false;
      const step = (n) => { const r = (e.dir * Math.PI) / 180; e.x += n * Math.sin(r); e.y += n * Math.cos(r); e.moveT = 0.35; };
      switch (a.do) {
        case 'spGo': e.glide = null; if (a.x !== undefined) e.x = a.x; if (a.y !== undefined) e.y = a.y; e.moveT = 0.35; break;
        case 'spShift': e.x += a.dx; e.y += a.dy; e.moveT = 0.35; break;
        case 'spMove': step(a.n); break;
        case 'spTurn': e.dir = (((e.dir + a.deg) % 360) + 360) % 360; orient(e); applyScale(e); break;
        case 'spPoint': e.dir = ((a.dir % 360) + 360) % 360; orient(e); applyScale(e); break;
        case 'spGlide': e.glide = { x0: e.x, y0: e.y, x1: a.x, y1: a.y, t: 0, secs: Math.max(0.001, a.secs) }; break;
        case 'spBounce': { // the stage edge is where the 480 x 360 stage ends
          const hx = 240; const hy = 180;
          const r = (e.dir * Math.PI) / 180; let dx = Math.sin(r); let dy = Math.cos(r); let hit = false;
          if (e.x <= -hx) { dx = Math.abs(dx); e.x = -hx; hit = true; } else if (e.x >= hx) { dx = -Math.abs(dx); e.x = hx; hit = true; }
          if (e.y <= -hy) { dy = Math.abs(dy); e.y = -hy; hit = true; } else if (e.y >= hy) { dy = -Math.abs(dy); e.y = hy; hit = true; }
          if (hit) { e.dir = (((Math.atan2(dx, dy) * 180) / Math.PI) % 360 + 360) % 360; orient(e); applyScale(e); }
          break;
        }
        case 'spSay': bubble(e, a.text, !!a.think, a.secs || 0); break;
        case 'spShow': e.shown = !!a.on; e.group.visible = e.shown; break;
        case 'spSize': e.size = clamp(a.pct, 10, 500); applyScale(e); break;
        case 'spGrow': e.size = clamp(e.size + a.by, 10, 500); applyScale(e); break;
        case 'spCostume': if (e.setFrame) e.setFrame(a.n - 1); e.costume = a.n - 1; break;
        case 'spNext': if (e.setFrame) { e.costume = (e.costume + 1) % e.frames; e.setFrame(e.costume); } break;
        default: return false;
      }
      e.x = clamp(e.x, -2000, 2000); e.y = clamp(e.y, -2000, 2000);
      return true;
    },
    tick(dt) {
      if (!frame || !(dt > 0)) return;
      clock += dt;
      for (const e of ents) {
        if (e.glide) {
          const g = e.glide; g.t += dt;
          const k = Math.min(1, g.t / g.secs);
          e.x = g.x0 + (g.x1 - g.x0) * k; e.y = g.y0 + (g.y1 - g.y0) * k; e.moveT = 0.2;
          if (k >= 1) e.glide = null;
        }
        place(e);
        // slide to the new spot and stand on the ground there
        const ty = groundY(e.wx, e.wz) + (e.fly ? 1.5 + Math.sin(clock * 2) * 0.15 : 0);
        const p = e.group.position;
        const k = Math.min(1, dt * 14);
        p.x += (e.wx - p.x) * k; p.z += (e.wz - p.z) * k;
        p.y += clamp(ty - p.y, -20 * dt, 20 * dt);
        e.moveT = Math.max(0, e.moveT - dt);
        const swing = e.moveT > 0 ? Math.sin(clock * 12) * 0.6 : 0;
        for (const l of e.legs) l.g.rotation.x = (l.phase % 2 ? -1 : 1) * swing;
        for (const w of e.wings) w.g.rotation.z = w.s * Math.sin(clock * 8) * 0.5;
        if (e.say) { e.say.left -= dt; if (e.say.left <= 0) bubble(e, '', false, 0); }
      }
    },
    // the sprite (index) a ray from the player's eye hits within maxDist blocks, or -1
    pick(o, d, maxDist = 12) {
      let best = -1; let bd = maxDist;
      ents.forEach((e, i) => {
        if (!e.shown) return;
        const s = clamp(e.size, 10, 500) / 100;
        const cx = e.group.position.x; const cy = e.group.position.y + (e.top * s) / 2; const cz = e.group.position.z;
        const r = Math.max(0.5, (e.pixels ? 1.2 : Math.max(0.5, e.top / 2)) * s);
        const ox = cx - o.x; const oy = cy - o.y; const oz = cz - o.z;
        const t = ox * d.x + oy * d.y + oz * d.z;
        if (t < 0 || t > bd) return;
        const px = ox - d.x * t; const py = oy - d.y * t; const pz = oz - d.z * t;
        if (px * px + py * py + pz * pz <= r * r) { best = i; bd = t; }
      });
      return best;
    },
    // what each sprite is doing now (for tests and debugging)
    state() { return ents.map((e) => ({ name: e.name, kind: e.look.kind, mob: e.look.mob || null, x: e.x, y: e.y, dir: e.dir, size: e.size, shown: e.shown, pos: e.group.position.toArray(), say: e.bubble ? true : false, parts: e.group.children.length })); },
    entities: () => ents,
  };
  void now;
  return api;
}
