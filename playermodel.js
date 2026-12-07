// A blocky player character in the Minecraft style. The skin is painted here, not copied from the game.
import * as THREE from 'three';
import { patternOn } from './extras.js';

const css = n => `#${n.toString(16).padStart(6, '0')}`;

function paintFace(skin = 0xd9a477, hair = 0x4a2f1d) {
  // One 8x8 face for the front of the head. The other sides are plain skin.
  const c = document.createElement('canvas');
  c.width = 8; c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = css(skin);
  g.fillRect(0, 0, 8, 8);
  g.fillStyle = css(hair);
  g.fillRect(0, 0, 8, 2);
  g.fillStyle = '#ffffff'; g.fillRect(1, 3, 2, 2); g.fillRect(5, 3, 2, 2);
  g.fillStyle = '#2b5fa6'; g.fillRect(2, 3, 1, 2); g.fillRect(5, 3, 1, 2);
  g.fillStyle = '#7a3e2a'; g.fillRect(2, 6, 4, 1);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

// A small black-and-white pattern for shirts and capes (skin editor). It multiplies the colour of the material.
// 1 stripes, 2 dots, 3 checks, 4 stars, 5 zigzag. Returns null for 0 (plain).
const patCache = new Map();
function patternTex(p) {
  if (!p) return null;
  if (patCache.has(p)) return patCache.get(p);
  const c = document.createElement('canvas');
  c.width = 16; c.height = 16;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 16, 16);
  g.fillStyle = '#5a5a5a';
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const on = patternOn(p, x, y);
    if (on) g.fillRect(x, y, 1, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  patCache.set(p, tex);
  return tex;
}

// Build the player. `look` (from characters.js) sets colours and extras like wings, horns or a tail.
// Returns { group, update(walkedDistance) }.
export function buildPlayer(look = null) {
  const L = look || {};
  const mat = c => new THREE.MeshLambertMaterial({ color: c });
  const skinMat = mat(L.skin ?? 0xd9a477);
  const faceMat = new THREE.MeshLambertMaterial({ map: paintFace(L.skin, L.hair) });
  const hairMat = mat(L.hair ?? 0x4a2f1d);
  const shirt = mat(L.shirt ?? 0x3cb4c8);
  if (L.shirtPattern) shirt.map = patternTex(L.shirtPattern);        // skin editor (extras.js)
  const pants = mat(L.pants ?? 0x3a3a8a);
  const shoes = new THREE.MeshLambertMaterial({ color: 0x2b2b2b });

  const group = new THREE.Group();
  const add = (parent, geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // head: 0.5 blocks, face on +z
  const head = new THREE.Group();
  head.position.set(0, 1.5, 0);
  // BoxGeometry face order: +x, -x, +y, -y, +z (front), -z
  const headMats = [skinMat, skinMat, hairMat, skinMat, faceMat, skinMat];
  add(head, new THREE.BoxGeometry(0.5, 0.5, 0.5), headMats, 0, 0.25, 0);
  group.add(head);

  // body
  add(group, new THREE.BoxGeometry(0.5, 0.75, 0.25), shirt, 0, 1.125, 0);

  // arms pivot at the shoulder
  const armGeo = new THREE.BoxGeometry(0.22, 0.75, 0.22);
  const armL = new THREE.Group(); armL.position.set(-0.375, 1.5, 0);
  const armR = new THREE.Group(); armR.position.set(0.375, 1.5, 0);
  add(armL, armGeo, shirt, 0, -0.375, 0);
  add(armR, armGeo, shirt, 0, -0.375, 0);
  group.add(armL, armR);

  // legs pivot at the hip
  const legGeo = new THREE.BoxGeometry(0.24, 0.75, 0.24);
  const legL = new THREE.Group(); legL.position.set(-0.125, 0.75, 0);
  const legR = new THREE.Group(); legR.position.set(0.125, 0.75, 0);
  add(legL, legGeo, pants, 0, -0.375, 0);
  add(legR, legGeo, pants, 0, -0.375, 0);
  add(legL, new THREE.BoxGeometry(0.26, 0.1, 0.3), shoes, 0, -0.75, 0.03);
  add(legR, new THREE.BoxGeometry(0.26, 0.1, 0.3), shoes, 0, -0.75, 0.03);
  group.add(legL, legR);

  const extras = addExtras(group, head, L, add);
  if (L.scale) group.scale.setScalar(L.scale);

  // armour: coloured shells a little bigger than the body parts. setArmor([helmet, chest, legs, boots]) takes a colour
  // (number) or null for each piece.
  const shell = (w, h, d, x, y, z, parent) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    m.position.set(x, y, z);
    m.visible = false;
    parent.add(m);
    return m;
  };
  const armor = [
    [shell(0.58, 0.58, 0.58, 0, 0.27, 0, head)],
    [shell(0.58, 0.8, 0.32, 0, 1.125, 0, group), shell(0.28, 0.78, 0.28, 0, -0.375, 0, armL), shell(0.28, 0.78, 0.28, 0, -0.375, 0, armR)],
    [shell(0.3, 0.6, 0.3, 0, -0.27, 0, legL), shell(0.3, 0.6, 0.3, 0, -0.27, 0, legR)],
    [shell(0.32, 0.2, 0.36, 0, -0.68, 0.03, legL), shell(0.32, 0.2, 0.36, 0, -0.68, 0.03, legR)],
  ];
  const setArmor = colors => {
    armor.forEach((parts, i) => {
      const e = colors && colors[i];
      const c = e && typeof e === 'object' ? e.c : e;             // a number, or { c, see, glow } (glass is see-through, glowstone glows)
      for (const p of parts) {
        p.visible = typeof c === 'number';
        if (!p.visible) continue;
        p.material.color.setHex(c);
        p.material.transparent = !!(e && e.see); p.material.opacity = e && e.see ? 0.35 : 1;
        p.material.emissive.setHex(e && e.glow ? c : 0x000000);
      }
    });
  };

  let phase = 0;
  let emote = null, emoteT = 0;          // 'w' wave or 'd' dance (see social.js)
  return {
    group,
    setArmor,
    // Real Sword Fighting (realsword.js): hide the limbs that came off. `lost` is a list of 'la', 'ra', 'll', 'rl'.
    setLost(lost) {
      const l = lost || [];
      armL.visible = !l.includes('la'); armR.visible = !l.includes('ra');
      legL.visible = !l.includes('ll'); legR.visible = !l.includes('rl');
    },
    limbColors: { la: shirt.color.getHex(), ra: shirt.color.getHex(), ll: pants.color.getHex(), rl: pants.color.getHex() },
    // Start or stop an emote animation (null stops it).
    setEmote(kind) {
      if (kind === emote) return;
      emote = kind || null; emoteT = 0;
      if (!emote) { armL.rotation.z = 0; armR.rotation.z = 0; head.rotation.z = 0; }
    },
    // Swing the limbs while walking. `walked` is how far the player moved this frame.
    update(walked) {
      phase += walked * 2.2;
      const swing = Math.sin(phase) * 0.7 * Math.min(1, walked * 20);
      legL.rotation.x = swing;
      legR.rotation.x = -swing;
      armL.rotation.x = -swing;
      armR.rotation.x = swing;
      if (emote) {
        emoteT += 0.12;
        if (emote === 'w') {                                // wave: the right arm goes up and swings
          armR.rotation.x = Math.PI * 0.95; armR.rotation.z = Math.sin(emoteT * 2.6) * 0.45;
        } else {                                            // dance: arms and legs swing, head wobbles
          armL.rotation.x = Math.sin(emoteT * 2.2) * 2.3; armR.rotation.x = -Math.sin(emoteT * 2.2) * 2.3;
          legL.rotation.x = Math.sin(emoteT * 2.2) * 0.6; legR.rotation.x = -Math.sin(emoteT * 2.2) * 0.6;
          head.rotation.z = Math.sin(emoteT * 1.1) * 0.25;
        }
      }
      if (extras.wings) extras.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.5 + Math.sin(phase * 0.5) * 0.15); });
    },
  };
}

// Extras from the look: each is one or two boxes, so 200 characters need no hand-made models.
function addExtras(group, head, L, add) {
  const out = {};
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const colour = key => {
    const m = new THREE.MeshLambertMaterial({ color: typeof L[key] === 'number' ? L[key] : 0xcccccc });
    if (key === 'cape' && L.capePattern) m.map = patternTex(L.capePattern);
    return m;
  };
  if (L.wings) {
    const m = colour('wings');
    out.wings = [1, -1].map(side => {
      const pivot = new THREE.Group();
      pivot.position.set(0.1 * side, 1.4, -0.15);
      add(pivot, box(0.9, 0.7, 0.04), m, 0.45 * side, 0.1, -0.05);
      group.add(pivot);
      return pivot;
    });
  }
  if (L.horns) for (const s of [1, -1]) add(head, box(0.08, 0.28, 0.08), colour('horns'), 0.18 * s, 0.62, 0);
  if (L.antlers) for (const s of [1, -1]) { add(head, box(0.06, 0.45, 0.06), colour('antlers'), 0.2 * s, 0.72, 0); add(head, box(0.2, 0.05, 0.05), colour('antlers'), 0.28 * s, 0.82, 0); }
  if (L.ears) for (const s of [1, -1]) add(head, box(0.12, 0.2, 0.08), colour('ears'), 0.17 * s, 0.6, 0);
  if (L.snout) add(head, box(0.22, 0.16, 0.2), colour('snout'), 0, 0.17, 0.33);
  if (L.beak) add(head, box(0.14, 0.12, 0.2), colour('beak'), 0, 0.2, 0.33);
  if (L.tail) add(group, box(0.12, 0.12, 0.6), colour('tail'), 0, 0.75, -0.4);
  if (L.fin) add(group, box(0.05, 0.4, 0.25), colour('fin'), 0, 1.3, -0.2);
  if (L.antenna) add(head, box(0.05, 0.3, 0.05), colour('antenna'), 0.12, 0.65, 0);
  if (L.cape) add(group, box(0.5, 0.95, 0.05), colour('cape'), 0, 1.0, -0.17);
  if (L.crown) add(head, box(0.54, 0.1, 0.54), colour('crown'), 0, 0.55, 0);
  if (L.halo) add(head, box(0.6, 0.04, 0.6), colour('halo'), 0, 0.85, 0);
  if (L.bulb) {                                          // Who Can You Trust?: a lightbulb robot (a glowing bulb on the head, a metal screw base)
    const glow = new THREE.MeshLambertMaterial({ color: L.bulb, emissive: L.bulb, emissiveIntensity: 0.55, transparent: true, opacity: 0.85 });
    add(head, box(0.62, 0.62, 0.62), glow, 0, 0.25, 0);
    add(head, box(0.3, 0.14, 0.3), new THREE.MeshLambertMaterial({ color: 0x8a8f99 }), 0, 0.64, 0);
    add(head, box(0.2, 0.1, 0.2), new THREE.MeshLambertMaterial({ color: 0x5a5f6b }), 0, 0.74, 0);
  }
  if (L.helmet) add(head, box(0.56, 0.2, 0.56), colour('helmet'), 0, 0.5, 0);
  if (L.hat) add(head, box(0.64, 0.12, 0.64), colour('hat'), 0, 0.56, 0);
  return out;
}
