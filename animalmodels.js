// Blocky models of the real animals (no Three.js): a list of parts [width, height, depth, x, y, z, color, tag]. The model faces +z,
// the origin is the feet. Tags: leg (swings), tail, head (nods), trunk, flip (flipper), tent (tentacle), seg (snake body), arm,
// wl / wr (wings), skin (the octopus changes colour), eyes. animals.js builds them; the Animal Book draws them from the side.

import { K4_MODELS } from './k4models.js';
const box = (w, h, d, x, y, z, c, tag) => (tag ? [w, h, d, x, y, z, c, tag] : [w, h, d, x, y, z, c]);
const EYE = 0x161616;
const legs4 = (hx, zf, zb, lh, lw, c) => [box(lw, lh, lw, -hx, lh / 2, zf, c, 'leg'), box(lw, lh, lw, hx, lh / 2, zf, c, 'leg'), box(lw, lh, lw, -hx, lh / 2, zb, c, 'leg'), box(lw, lh, lw, hx, lh / 2, zb, c, 'leg')];

// A four-legged animal: body, legs, an optional long neck, a head with eyes, ears and a tail.
function quad(o) {
  const { bw = 0.7, bh = 0.6, bl = 1.2, lh = 0.5, lw = 0.2, c, c2 = c, legC = c, hs = [0.5, 0.45, 0.5], neck = 0, tail = [0.1, 0.1, 0.5], tailC = c } = o;
  const by = lh + bh / 2, out = [box(bw, bh, bl, 0, by, 0, c)];
  out.push(...legs4(bw / 2 - lw / 2, bl / 2 - lw / 2, -(bl / 2 - lw / 2), lh, lw, legC));
  let hy, hz;
  if (neck) {
    out.push(box(bw * 0.4, neck, bw * 0.4, 0, by + bh / 2 + neck / 2 - 0.05, bl / 2 - 0.12, c));
    hy = by + bh / 2 + neck + hs[1] / 2 - 0.1; hz = bl / 2 + 0.05;
  } else { hy = by + bh * 0.28; hz = bl / 2 + hs[2] / 2 - 0.05; }
  out.push(box(hs[0], hs[1], hs[2], 0, hy, hz, c, 'head'));
  out.push(box(0.07, 0.07, 0.04, -hs[0] * 0.28, hy + hs[1] * 0.15, hz + hs[2] / 2, EYE), box(0.07, 0.07, 0.04, hs[0] * 0.28, hy + hs[1] * 0.15, hz + hs[2] / 2, EYE));
  if (o.snout) { const [w, h, d, col] = o.snout; out.push(box(w, h, d, 0, hy - hs[1] * 0.15, hz + hs[2] / 2 + d / 2 - 0.03, col, 'head')); }
  if (o.ears) { const [w, h, col, sp] = o.ears; out.push(box(w, h, 0.08, -sp, hy + hs[1] / 2 + h / 2 - 0.02, hz - 0.05, col, 'head'), box(w, h, 0.08, sp, hy + hs[1] / 2 + h / 2 - 0.02, hz - 0.05, col, 'head')); }
  if (tail) out.push(box(tail[0], tail[1], tail[2], 0, by + bh * 0.2, -bl / 2 - tail[2] / 2 + 0.05, tailC, 'tail'));
  if (o.belly) out.push(box(bw * 0.8, 0.1, bl * 0.7, 0, lh + 0.06, 0, o.belly));
  out._h = { hy, hz, by };
  return out;
}
const stripes = (n, bw, bh, bl, y, c, thick = 0.1) => Array.from({ length: n }, (_, i) => box(bw + 0.02, bh * 0.9, thick, 0, y, -bl / 2 + (i + 0.7) * bl / (n + 0.4), c));
const spots = (pts, c, s = 0.1) => pts.map(([x, y, z]) => box(s, s, s, x, y, z, c));

const lionParts = () => {
  const p = quad({ bw: 0.7, bh: 0.6, bl: 1.2, lh: 0.45, c: 0xd9a54a, hs: [0.5, 0.45, 0.45], snout: [0.26, 0.2, 0.14, 0xefd29a], tail: [0.1, 0.1, 0.6] });
  const { hy, hz } = p._h;
  p.push(box(0.78, 0.74, 0.3, 0, hy, hz - 0.18, 0x9a5a22, 'head'), box(0.2, 0.2, 0.2, 0, 0.78, -0.95, 0x9a5a22, 'tail'));
  return p;
};
const cubParts = () => {
  const p = quad({ bw: 0.4, bh: 0.36, bl: 0.7, lh: 0.25, lw: 0.14, c: 0xe2b562, hs: [0.36, 0.32, 0.32], snout: [0.18, 0.12, 0.1, 0xf2dcae], ears: [0.12, 0.1, 0xc8923e, 0.13], tail: [0.07, 0.07, 0.4] });
  p.push(...spots([[-0.14, 0.52, 0.1], [0.12, 0.5, -0.15], [0.14, 0.52, 0.2], [-0.12, 0.5, -0.05]], 0xa8742e, 0.07));
  return p;
};
const cheetahParts = () => {
  const p = quad({ bw: 0.5, bh: 0.45, bl: 1.1, lh: 0.5, lw: 0.14, c: 0xe8c262, hs: [0.34, 0.32, 0.38], snout: [0.16, 0.12, 0.1, 0xf4e2b0], ears: [0.1, 0.1, 0xe8c262, 0.12], tail: [0.1, 0.1, 0.8], belly: 0xf4e2b0 });
  p.push(...spots([[-0.15, 0.98, 0.3], [0.15, 0.98, -0.1], [-0.12, 0.98, -0.4], [0.14, 0.98, 0.45], [0.0, 0.98, 0.1], [-0.2, 0.8, 0.0], [0.2, 0.8, 0.3]], 0x2a2018, 0.09));
  return p;
};
const tigerParts = () => {
  const p = quad({ bw: 0.7, bh: 0.62, bl: 1.2, lh: 0.45, c: 0xe8862a, hs: [0.5, 0.46, 0.44], snout: [0.26, 0.2, 0.14, 0xf6e6c8], ears: [0.14, 0.12, 0xe8862a, 0.2], tail: [0.1, 0.1, 0.7], belly: 0xf6e6c8 });
  p.push(...stripes(5, 0.7, 0.62, 1.2, 0.76, 0x20140c, 0.09));
  return p;
};
const giraffeParts = () => {
  const p = quad({ bw: 0.7, bh: 0.9, bl: 1.1, lh: 1.5, lw: 0.2, c: 0xe8bb4a, legC: 0xe8bb4a, hs: [0.36, 0.34, 0.5], neck: 1.3, snout: [0.24, 0.2, 0.1, 0xd9a43a], tail: [0.06, 0.06, 0.6], tailC: 0x6a4a1a });
  const { hy, hz } = p._h;
  p.push(box(0.07, 0.25, 0.07, -0.1, hy + 0.3, hz - 0.1, 0x6a4a1a, 'head'), box(0.07, 0.25, 0.07, 0.1, hy + 0.3, hz - 0.1, 0x6a4a1a, 'head'));
  p.push(...spots([[-0.36, 2.1, 0.2], [0.36, 2.0, -0.2], [-0.36, 2.3, -0.3], [0.36, 2.35, 0.25], [0, 2.6, -0.1], [-0.2, 2.9, 0.5], [0.2, 3.2, 0.6]], 0x8a5a22, 0.16));
  return p;
};
const zebraParts = () => {
  const p = quad({ bw: 0.62, bh: 0.7, bl: 1.3, lh: 0.7, lw: 0.16, c: 0xf4f4f4, hs: [0.36, 0.5, 0.52], neck: 0.25, snout: [0.28, 0.24, 0.12, 0x2a2a2a], ears: [0.1, 0.16, 0x2a2a2a, 0.12], tail: [0.08, 0.08, 0.6], tailC: 0x2a2a2a });
  p.push(...stripes(6, 0.62, 0.7, 1.3, 1.05, 0x1c1c1c, 0.09));
  p.push(box(0.08, 0.5, 0.2, 0, p._h.hy + 0.1, p._h.hz - 0.3, 0x1c1c1c));
  p.push(box(0.08, 0.3, 0.4, 0, 1.65, 0.45, 0x1c1c1c));
  return p;
};
const rhinoParts = () => {
  const p = quad({ bw: 1.1, bh: 0.95, bl: 1.6, lh: 0.55, lw: 0.34, c: 0x8d9298, hs: [0.6, 0.55, 0.7], snout: [0.4, 0.3, 0.2, 0x7a7f85], ears: [0.14, 0.18, 0x7a7f85, 0.22], tail: [0.08, 0.08, 0.5] });
  const { hy, hz } = p._h;
  p.push(box(0.14, 0.3, 0.14, 0, hy + 0.35, hz + 0.3, 0xd8d2c0, 'head'), box(0.1, 0.18, 0.1, 0, hy + 0.2, hz + 0.1, 0xd8d2c0, 'head'));
  return p;
};
const hippoParts = () => {
  const p = quad({ bw: 1.3, bh: 0.95, bl: 1.7, lh: 0.4, lw: 0.4, c: 0x8c7a8a, hs: [0.9, 0.6, 0.8], snout: [0.8, 0.36, 0.3, 0xb09aae], ears: [0.14, 0.12, 0x6e5e6c, 0.3], tail: [0.1, 0.1, 0.3] });
  const { hy, hz } = p._h;
  p.push(box(0.14, 0.14, 0.1, -0.2, hy + 0.34, hz + 0.3, 0x6e5e6c), box(0.14, 0.14, 0.1, 0.2, hy + 0.34, hz + 0.3, 0x6e5e6c));
  return p;
};
const elephantParts = () => {
  const g = 0x9aa0a8, d = 0x80868e, ivory = 0xf0ead8;
  const p = [box(1.4, 1.3, 2.0, 0, 1.75, 0, g), ...legs4(0.5, 0.75, -0.75, 1.1, 0.5, g)];
  p.push(box(1.0, 1.0, 0.9, 0, 2.15, 1.25, g, 'head'), box(0.1, 0.1, 0.04, -0.3, 2.3, 1.72, EYE), box(0.1, 0.1, 0.04, 0.3, 2.3, 1.72, EYE));
  p.push(box(0.4, 0.5, 0.4, 0, 1.75, 1.7, g, 'trunk'), box(0.34, 0.5, 0.34, 0, 1.28, 1.78, g, 'trunk'), box(0.3, 0.4, 0.3, 0, 0.9, 1.9, d, 'trunk'));
  p.push(box(0.08, 0.1, 0.5, -0.32, 1.75, 1.85, ivory), box(0.08, 0.1, 0.5, 0.32, 1.75, 1.85, ivory));
  p.push(box(0.1, 0.8, 0.8, -0.85, 2.2, 1.1, d, 'head'), box(0.1, 0.8, 0.8, 0.85, 2.2, 1.1, d, 'head'));
  p.push(box(0.12, 0.12, 0.7, 0, 1.9, -1.2, d, 'tail'));
  return p;
};
const ostrichParts = () => {
  const b = 0x2a2a2a, w = 0xf4f4f4, sk = 0xe6a99a, beak = 0xe8b04a;
  return [box(0.8, 0.7, 1.0, 0, 1.2, 0, b), box(0.6, 0.4, 0.5, 0, 1.0, 0.0, w), box(0.7, 0.4, 0.5, 0, 1.4, -0.7, w, 'tail'),
    box(0.14, 0.9, 0.14, -0.2, 0.45, 0.1, sk, 'leg'), box(0.14, 0.9, 0.14, 0.2, 0.45, 0.1, sk, 'leg'),
    box(0.16, 1.0, 0.16, 0, 1.9, 0.5, sk), box(0.3, 0.26, 0.34, 0, 2.5, 0.55, sk, 'head'), box(0.12, 0.08, 0.2, 0, 2.45, 0.8, beak, 'head'),
    box(0.06, 0.06, 0.04, -0.1, 2.55, 0.73, EYE), box(0.06, 0.06, 0.04, 0.1, 2.55, 0.73, EYE)];
};
const meerkatParts = () => {
  const f = 0xc9a574, d = 0x4a3a28, bel = 0xe6d2b0;
  return [box(0.26, 0.34, 0.2, 0, 0.3, 0, f), box(0.18, 0.2, 0.06, 0, 0.3, 0.12, bel), box(0.22, 0.2, 0.22, 0, 0.55, 0.04, f, 'head'), box(0.1, 0.08, 0.1, 0, 0.5, 0.17, d, 'head'),
    box(0.1, 0.1, 0.04, -0.07, 0.58, 0.16, d), box(0.1, 0.1, 0.04, 0.07, 0.58, 0.16, d),
    box(0.1, 0.12, 0.12, -0.08, 0.06, 0.04, f, 'leg'), box(0.1, 0.12, 0.12, 0.08, 0.06, 0.04, f, 'leg'),
    box(0.06, 0.2, 0.06, -0.15, 0.32, 0.1, f), box(0.06, 0.2, 0.06, 0.15, 0.32, 0.1, f), box(0.07, 0.07, 0.4, 0, 0.12, -0.25, d, 'tail')];
};
const gorillaParts = () => {
  const c = 0x34343a, c2 = 0x56565e, sk = 0x1e1e22;
  return [box(0.9, 0.9, 0.55, 0, 1.0, 0, c), box(0.6, 0.5, 0.1, 0, 1.0, 0.3, c2), box(0.55, 0.5, 0.5, 0, 1.7, 0.12, c, 'head'), box(0.36, 0.22, 0.06, 0, 1.64, 0.4, sk, 'head'),
    box(0.08, 0.08, 0.04, -0.12, 1.78, 0.42, 0xdddddd), box(0.08, 0.08, 0.04, 0.12, 1.78, 0.42, 0xdddddd),
    box(0.3, 0.9, 0.3, -0.62, 0.9, 0.05, c, 'arm'), box(0.3, 0.9, 0.3, 0.62, 0.9, 0.05, c, 'arm'),
    box(0.34, 0.55, 0.36, -0.25, 0.28, 0, c, 'leg'), box(0.34, 0.55, 0.36, 0.25, 0.28, 0, c, 'leg')];
};
const monkeyParts = () => {
  const c = 0x8a5a2a, f = 0xe8c898;
  return [box(0.32, 0.4, 0.26, 0, 0.5, 0, c), box(0.3, 0.3, 0.3, 0, 0.88, 0.04, c, 'head'), box(0.2, 0.16, 0.06, 0, 0.84, 0.2, f, 'head'),
    box(0.06, 0.06, 0.04, -0.07, 0.92, 0.2, EYE), box(0.06, 0.06, 0.04, 0.07, 0.92, 0.2, EYE), box(0.08, 0.12, 0.06, -0.18, 0.9, 0.04, f), box(0.08, 0.12, 0.06, 0.18, 0.9, 0.04, f),
    box(0.1, 0.34, 0.1, -0.22, 0.5, 0.06, c, 'arm'), box(0.1, 0.34, 0.1, 0.22, 0.5, 0.06, c, 'arm'),
    box(0.12, 0.3, 0.14, -0.1, 0.15, 0.04, c, 'leg'), box(0.12, 0.3, 0.14, 0.1, 0.15, 0.04, c, 'leg'),
    box(0.07, 0.07, 0.5, 0, 0.5, -0.38, c, 'tail'), box(0.07, 0.3, 0.07, 0, 0.7, -0.62, c, 'tail')];
};
const slothParts = () => {
  const c = 0x9a8260, f = 0xd8c8a0, dk = 0x4a3a28;
  return [box(0.5, 0.4, 0.6, 0, 0.45, 0, c), box(0.36, 0.34, 0.34, 0, 0.62, 0.42, f, 'head'), box(0.26, 0.1, 0.06, 0, 0.66, 0.6, dk, 'head'),
    box(0.06, 0.06, 0.04, -0.08, 0.66, 0.6, 0xe8d8b0), box(0.06, 0.06, 0.04, 0.08, 0.66, 0.6, 0xe8d8b0), box(0.1, 0.06, 0.04, 0, 0.56, 0.61, dk),
    box(0.12, 0.4, 0.12, -0.3, 0.3, 0.25, c, 'leg'), box(0.12, 0.4, 0.12, 0.3, 0.3, 0.25, c, 'leg'), box(0.12, 0.4, 0.12, -0.3, 0.3, -0.25, c, 'leg'), box(0.12, 0.4, 0.12, 0.3, 0.3, -0.25, c, 'leg'),
    box(0.08, 0.08, 0.1, -0.3, 0.04, 0.28, dk), box(0.08, 0.08, 0.1, 0.3, 0.04, 0.28, dk)];
};
const toucanParts = () => {
  const b = 0x1c1c22, w = 0xf4f4f4, o = 0xf2962a, y = 0xf2d22a;
  return [box(0.3, 0.3, 0.45, 0, 0.35, 0, b), box(0.2, 0.18, 0.08, 0, 0.45, 0.22, w), box(0.28, 0.28, 0.26, 0, 0.6, 0.2, b, 'head'), box(0.2, 0.16, 0.06, 0, 0.62, 0.34, w, 'head'),
    box(0.14, 0.14, 0.4, 0, 0.58, 0.55, y, 'head'), box(0.1, 0.1, 0.3, 0, 0.55, 0.62, o, 'head'),
    box(0.06, 0.06, 0.04, -0.09, 0.66, 0.34, EYE), box(0.06, 0.06, 0.04, 0.09, 0.66, 0.34, EYE),
    box(0.3, 0.06, 0.28, -0.3, 0.4, 0, b, 'wl'), box(0.3, 0.06, 0.28, 0.3, 0.4, 0, b, 'wr'), box(0.14, 0.1, 0.4, 0, 0.3, -0.35, b, 'tail'),
    box(0.06, 0.14, 0.06, -0.07, 0.07, 0.02, o), box(0.06, 0.14, 0.06, 0.07, 0.07, 0.02, o)];
};
const snakeParts = () => {
  const c = 0xb8944a, d = 0x6a4a22, parts = [];
  for (let i = 0; i < 9; i++) parts.push(box(0.26, 0.24, 0.3, 0, 0.12, -i * 0.28 + 0.4, i % 2 ? d : c, 'seg'));
  parts.push(box(0.3, 0.22, 0.36, 0, 0.14, 0.62, c, 'head'), box(0.05, 0.05, 0.04, -0.1, 0.22, 0.78, 0xf2d22a), box(0.05, 0.05, 0.04, 0.1, 0.22, 0.78, 0xf2d22a), box(0.04, 0.03, 0.14, 0, 0.1, 0.86, 0xd02a3a, 'head'));
  return parts;
};
const crocParts = () => {
  const g = 0x4f7a3a, d = 0x38582a, bel = 0xc8d8a0;
  const p = [box(0.8, 0.45, 1.6, 0, 0.5, 0, g), box(0.6, 0.12, 1.2, 0, 0.24, 0, bel), ...legs4(0.45, 0.55, -0.55, 0.3, 0.2, d),
    box(0.55, 0.3, 0.5, 0, 0.55, 1.0, g, 'head'), box(0.4, 0.2, 0.7, 0, 0.5, 1.5, g, 'head'), box(0.36, 0.06, 0.6, 0, 0.38, 1.5, bel, 'head'),
    box(0.1, 0.1, 0.06, -0.2, 0.74, 1.1, 0xe8d23a), box(0.1, 0.1, 0.06, 0.2, 0.74, 1.1, 0xe8d23a),
    box(0.3, 0.3, 0.9, 0, 0.45, -1.2, g, 'tail'), box(0.2, 0.2, 0.7, 0, 0.4, -1.9, d, 'tail')];
  for (let i = 0; i < 4; i++) p.push(box(0.12, 0.08, 0.14, 0, 0.78, -0.5 + i * 0.35, d));
  return p;
};
const bearParts = () => {
  const p = quad({ bw: 0.9, bh: 0.85, bl: 1.3, lh: 0.5, lw: 0.3, c: 0x6b4423, hs: [0.55, 0.5, 0.5], snout: [0.28, 0.22, 0.16, 0x9a7048], ears: [0.16, 0.14, 0x6b4423, 0.22], tail: [0.12, 0.12, 0.1] });
  const { hy, hz } = p._h;
  p.push(box(0.12, 0.1, 0.06, 0, hy - 0.04, hz + 0.4, 0x1e1410, 'head'), box(0.5, 0.2, 0.3, 0, 1.55, 0.4, 0x5a381b));
  return p;
};
const deerParts = () => {
  const p = quad({ bw: 0.5, bh: 0.5, bl: 1.0, lh: 0.7, lw: 0.12, c: 0xb87a3e, hs: [0.3, 0.32, 0.4], neck: 0.4, snout: [0.14, 0.14, 0.1, 0x3a2a1a], ears: [0.12, 0.16, 0xb87a3e, 0.2], tail: [0.1, 0.12, 0.1], tailC: 0xf4f0e8, belly: 0xf0e0c0 });
  const { hy, hz } = p._h, a = 0xe8dcc0;
  p.push(box(0.05, 0.4, 0.05, -0.12, hy + 0.35, hz - 0.1, a, 'head'), box(0.05, 0.4, 0.05, 0.12, hy + 0.35, hz - 0.1, a, 'head'), box(0.16, 0.05, 0.05, -0.2, hy + 0.5, hz - 0.1, a, 'head'), box(0.16, 0.05, 0.05, 0.2, hy + 0.5, hz - 0.1, a, 'head'));
  return p;
};
const mooseParts = () => {
  const p = quad({ bw: 0.8, bh: 0.9, bl: 1.4, lh: 1.0, lw: 0.2, c: 0x5a3e28, hs: [0.46, 0.5, 0.7], neck: 0.3, snout: [0.34, 0.28, 0.2, 0x3a281a], ears: [0.14, 0.18, 0x5a3e28, 0.28], tail: [0.1, 0.1, 0.1], legC: 0x8a6a4a });
  const { hy, hz } = p._h, a = 0xcdb98e;
  p.push(box(0.9, 0.08, 0.4, -0.6, hy + 0.35, hz - 0.1, a, 'head'), box(0.9, 0.08, 0.4, 0.6, hy + 0.35, hz - 0.1, a, 'head'), box(0.1, 0.2, 0.1, -0.3, hy + 0.25, hz - 0.1, a, 'head'), box(0.1, 0.2, 0.1, 0.3, hy + 0.25, hz - 0.1, a, 'head'));
  return p;
};
const owlParts = () => {
  const b = 0x8a6a46, w = 0xe8dcc0, y = 0xf2c230;
  return [box(0.4, 0.5, 0.36, 0, 0.35, 0, b), box(0.28, 0.34, 0.06, 0, 0.32, 0.2, w), box(0.42, 0.34, 0.34, 0, 0.74, 0.02, b, 'head'), box(0.3, 0.24, 0.06, 0, 0.74, 0.2, w, 'head'),
    box(0.1, 0.1, 0.04, -0.09, 0.76, 0.24, y), box(0.1, 0.1, 0.04, 0.09, 0.76, 0.24, y), box(0.05, 0.05, 0.04, -0.09, 0.76, 0.26, EYE), box(0.05, 0.05, 0.04, 0.09, 0.76, 0.26, EYE),
    box(0.06, 0.06, 0.05, 0, 0.68, 0.24, 0xd0902a, 'head'), box(0.08, 0.1, 0.06, -0.16, 0.98, 0.0, b, 'head'), box(0.08, 0.1, 0.06, 0.16, 0.98, 0.0, b, 'head'),
    box(0.34, 0.4, 0.06, -0.34, 0.36, 0, 0x6e5232, 'wl'), box(0.34, 0.4, 0.06, 0.34, 0.36, 0, 0x6e5232, 'wr'), box(0.2, 0.12, 0.3, 0, 0.18, -0.3, 0x6e5232, 'tail'),
    box(0.06, 0.1, 0.06, -0.08, 0.05, 0.04, y), box(0.06, 0.1, 0.06, 0.08, 0.05, 0.04, y)];
};
const hedgehogParts = () => {
  const s = 0x5a4632, f = 0xcbb090;
  const p = [box(0.4, 0.26, 0.5, 0, 0.2, -0.04, s), box(0.3, 0.2, 0.3, 0, 0.18, 0.28, f, 'head'), box(0.1, 0.08, 0.1, 0, 0.16, 0.45, 0x2a2018, 'head'),
    box(0.05, 0.05, 0.04, -0.08, 0.24, 0.43, EYE), box(0.05, 0.05, 0.04, 0.08, 0.24, 0.43, EYE),
    box(0.08, 0.08, 0.08, -0.12, 0.04, 0.2, f, 'leg'), box(0.08, 0.08, 0.08, 0.12, 0.04, 0.2, f, 'leg'), box(0.08, 0.08, 0.08, -0.12, 0.04, -0.2, f, 'leg'), box(0.08, 0.08, 0.08, 0.12, 0.04, -0.2, f, 'leg')];
  for (const [x, y, z] of [[-0.12, 0.38, 0], [0.12, 0.38, 0], [0, 0.4, -0.12], [-0.14, 0.34, -0.2], [0.14, 0.34, -0.2], [0, 0.38, 0.1]]) p.push(box(0.1, 0.1, 0.1, x, y, z, 0x2e2418));
  return p;
};
const beaverParts = () => {
  const p = quad({ bw: 0.45, bh: 0.36, bl: 0.7, lh: 0.14, lw: 0.14, c: 0x7a4e2a, hs: [0.32, 0.3, 0.3], snout: [0.2, 0.12, 0.08, 0x5a3a1c], ears: [0.08, 0.08, 0x5a3a1c, 0.12], tail: [0.36, 0.06, 0.5], tailC: 0x3a2a1a });
  const { hy, hz } = p._h;
  p.push(box(0.1, 0.1, 0.04, 0, hy - 0.16, hz + 0.18, 0xf4f0e0, 'head'));
  return p;
};
const emperorParts = () => {
  const b = 0x1c1c26, w = 0xf4f4f4, y = 0xf2b830;
  return [box(0.5, 0.8, 0.36, 0, 0.55, 0, b), box(0.4, 0.66, 0.08, 0, 0.55, 0.2, w), box(0.34, 0.34, 0.34, 0, 1.1, 0.04, b, 'head'), box(0.24, 0.2, 0.06, 0, 1.0, 0.2, y, 'head'),
    box(0.1, 0.08, 0.2, 0, 1.08, 0.3, 0x2a2a30, 'head'), box(0.06, 0.06, 0.04, -0.1, 1.16, 0.22, EYE), box(0.06, 0.06, 0.04, 0.1, 1.16, 0.22, EYE),
    box(0.1, 0.5, 0.26, -0.32, 0.6, 0, b, 'arm'), box(0.1, 0.5, 0.26, 0.32, 0.6, 0, b, 'arm'),
    box(0.16, 0.14, 0.26, -0.12, 0.07, 0.08, 0x2a2a30, 'leg'), box(0.16, 0.14, 0.26, 0.12, 0.07, 0.08, 0x2a2a30, 'leg')];
};
const arcticFoxParts = () => {
  const p = quad({ bw: 0.36, bh: 0.34, bl: 0.7, lh: 0.25, lw: 0.1, c: 0xf6f8fa, legC: 0xdde4ea, hs: [0.3, 0.28, 0.3], snout: [0.14, 0.1, 0.1, 0x2a2a30], ears: [0.1, 0.12, 0xdde4ea, 0.1], tail: [0.2, 0.2, 0.5] });
  return p;
};
const walrusParts = () => {
  const c = 0x8a6a58, tusk = 0xf4efe0;
  return [box(1.0, 0.8, 1.7, 0, 0.5, 0, c), box(0.7, 0.6, 0.6, 0, 0.7, 1.0, c, 'head'), box(0.5, 0.26, 0.2, 0, 0.58, 1.38, 0xb08a76, 'head'), box(0.06, 0.4, 0.06, -0.16, 0.38, 1.46, tusk, 'head'), box(0.06, 0.4, 0.06, 0.16, 0.38, 1.46, tusk, 'head'),
    box(0.08, 0.08, 0.04, -0.2, 0.86, 1.3, EYE), box(0.08, 0.08, 0.04, 0.2, 0.86, 1.3, EYE),
    box(0.4, 0.1, 0.5, -0.65, 0.12, 0.6, c, 'flip'), box(0.4, 0.1, 0.5, 0.65, 0.12, 0.6, c, 'flip'), box(0.5, 0.1, 0.4, 0, 0.14, -1.0, c, 'tail')];
};
const sealParts = () => {
  const c = 0x9aa4ae, bel = 0xe0e6ea;
  return [box(0.6, 0.5, 1.2, 0, 0.3, 0, c), box(0.46, 0.1, 1.0, 0, 0.1, 0, bel), box(0.42, 0.4, 0.4, 0, 0.5, 0.7, c, 'head'), box(0.2, 0.14, 0.12, 0, 0.44, 0.94, 0x3a3a40, 'head'),
    box(0.07, 0.07, 0.04, -0.12, 0.58, 0.9, EYE), box(0.07, 0.07, 0.04, 0.12, 0.58, 0.9, EYE),
    box(0.3, 0.08, 0.3, -0.4, 0.1, 0.3, c, 'flip'), box(0.3, 0.08, 0.3, 0.4, 0.1, 0.3, c, 'flip'), box(0.4, 0.08, 0.3, 0, 0.14, -0.75, c, 'tail')];
};
const sharkParts = () => {
  const c = 0x7a8a9a, bel = 0xe8eef2, fin = 0x5a6a7a;
  return [box(0.7, 0.7, 2.0, 0, 0.45, 0, c), box(0.6, 0.22, 1.7, 0, 0.18, 0, bel), box(0.5, 0.5, 0.5, 0, 0.45, 1.2, c, 'head'), box(0.3, 0.16, 0.3, 0, 0.4, 1.55, c, 'head'),
    box(0.07, 0.07, 0.04, -0.22, 0.58, 1.4, EYE), box(0.07, 0.07, 0.04, 0.22, 0.58, 1.4, EYE), box(0.28, 0.06, 0.06, 0, 0.3, 1.58, 0xffffff),
    box(0.08, 0.5, 0.5, 0, 1.0, 0.1, fin), box(0.4, 0.08, 0.4, -0.5, 0.2, 0.5, fin, 'flip'), box(0.4, 0.08, 0.4, 0.5, 0.2, 0.5, fin, 'flip'),
    box(0.3, 0.4, 0.5, 0, 0.5, -1.2, c, 'tail'), box(0.08, 0.7, 0.4, 0, 0.5, -1.6, fin, 'tail')];
};
const whaleParts = () => {
  const c = 0x3a5a8a, bel = 0xdde8f2, d = 0x2a4268;
  return [box(2.2, 2.0, 5.0, 0, 1.3, 0, c), box(1.9, 0.7, 4.4, 0, 0.55, 0.1, bel), box(1.8, 1.5, 1.4, 0, 1.1, 2.9, c, 'head'), box(0.2, 0.2, 0.06, -0.9, 1.6, 3.55, EYE), box(0.2, 0.2, 0.06, 0.9, 1.6, 3.55, EYE),
    box(0.8, 0.8, 0.8, 0, 2.5, 1.6, d), box(1.2, 0.2, 0.2, 0, 2.95, 1.6, 0xbcd0e8),
    box(1.2, 0.16, 0.8, -1.5, 0.5, 1.0, d, 'flip'), box(1.2, 0.16, 0.8, 1.5, 0.5, 1.0, d, 'flip'),
    box(1.0, 1.0, 1.8, 0, 1.2, -3.0, c, 'tail'), box(3.0, 0.2, 1.0, 0, 1.3, -4.1, d, 'tail')];
};
const octopusParts = () => {
  const c = 0xe8506a, p = [box(0.6, 0.55, 0.6, 0, 0.62, 0, c, 'skin'), box(0.1, 0.1, 0.04, -0.15, 0.62, 0.31, 0xffffff), box(0.1, 0.1, 0.04, 0.15, 0.62, 0.31, 0xffffff), box(0.05, 0.05, 0.05, -0.15, 0.62, 0.33, EYE), box(0.05, 0.05, 0.05, 0.15, 0.62, 0.33, EYE)];
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; p.push(box(0.12, 0.4, 0.12, Math.cos(a) * 0.26, 0.2, Math.sin(a) * 0.26, c, 'tent'));}
  return p;
};
const jellyfishParts = () => {
  const c = 0xe8a0e8, t = 0xf2c8f2;
  const p = [box(0.6, 0.3, 0.6, 0, 0.65, 0, c, 'skin'), box(0.46, 0.2, 0.46, 0, 0.85, 0, c, 'skin')];
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2], [0, 0]]) p.push(box(0.06, 0.6, 0.06, x, 0.3, z, t, 'tent'));
  return p;
};
const seahorseParts = () => {
  const c = 0xf2b230, d = 0xc88418;
  return [box(0.18, 0.3, 0.16, 0, 0.3, 0, c), box(0.16, 0.18, 0.14, 0, 0.14, -0.04, c), box(0.12, 0.12, 0.12, 0, 0.04, -0.12, d, 'tail'), box(0.16, 0.16, 0.16, 0, 0.5, 0.06, c, 'head'), box(0.06, 0.06, 0.16, 0, 0.46, 0.2, d, 'head'),
    box(0.04, 0.04, 0.03, -0.06, 0.54, 0.15, EYE), box(0.04, 0.04, 0.03, 0.06, 0.54, 0.15, EYE), box(0.04, 0.16, 0.08, 0, 0.34, -0.12, d, 'flip')];
};
const crabParts = () => {
  const c = 0xd8442a, d = 0xa83018;
  const p = [box(0.5, 0.18, 0.36, 0, 0.18, 0, c), box(0.08, 0.14, 0.06, -0.12, 0.34, 0.1, 0xf4f4f4, 'head'), box(0.08, 0.14, 0.06, 0.12, 0.34, 0.1, 0xf4f4f4, 'head'), box(0.04, 0.04, 0.04, -0.12, 0.42, 0.1, EYE), box(0.04, 0.04, 0.04, 0.12, 0.42, 0.1, EYE),
    box(0.1, 0.1, 0.2, -0.28, 0.26, 0.26, d, 'arm'), box(0.18, 0.12, 0.14, -0.28, 0.3, 0.42, c, 'arm'), box(0.1, 0.1, 0.2, 0.28, 0.26, 0.26, d, 'arm'), box(0.18, 0.12, 0.14, 0.28, 0.3, 0.42, c, 'arm')];
  for (const s of [-1, 1]) for (const z of [-0.12, 0, 0.12]) p.push(box(0.2, 0.05, 0.05, s * 0.34, 0.1, z - 0.04, d, 'leg'));
  return p;
};
const scorpionParts = () => {
  const c = 0x2e2a26, d = 0x4a4038, r = 0xb04a22;
  const p = [box(0.34, 0.14, 0.5, 0, 0.14, 0, c), box(0.24, 0.12, 0.24, 0, 0.14, 0.34, c, 'head'), box(0.04, 0.04, 0.03, -0.06, 0.2, 0.47, r), box(0.04, 0.04, 0.03, 0.06, 0.2, 0.47, r),
    box(0.08, 0.08, 0.3, -0.18, 0.14, 0.56, d, 'arm'), box(0.14, 0.1, 0.12, -0.18, 0.14, 0.74, c, 'arm'), box(0.08, 0.08, 0.3, 0.18, 0.14, 0.56, d, 'arm'), box(0.14, 0.1, 0.12, 0.18, 0.14, 0.74, c, 'arm'),
    box(0.1, 0.1, 0.3, 0, 0.18, -0.38, c, 'tail'), box(0.1, 0.3, 0.1, 0, 0.32, -0.52, c, 'tail'), box(0.1, 0.1, 0.24, 0, 0.5, -0.4, c, 'tail'), box(0.06, 0.06, 0.1, 0, 0.44, -0.24, r, 'tail')];
  for (const s of [-1, 1]) for (const z of [-0.18, -0.06, 0.06, 0.18]) p.push(box(0.2, 0.05, 0.05, s * 0.24, 0.05, z, d, 'leg'));
  return p;
};
const kangarooParts = () => {
  const c = 0xc88a50, bel = 0xf0dcb8, d = 0x8a5a2a;
  return [box(0.5, 0.9, 0.5, 0, 0.95, -0.1, c), box(0.34, 0.5, 0.06, 0, 0.8, 0.17, bel), box(0.3, 0.4, 0.34, 0, 1.55, 0.08, c, 'head'), box(0.18, 0.16, 0.2, 0, 1.45, 0.3, bel, 'head'),
    box(0.08, 0.08, 0.06, 0, 1.5, 0.4, 0x2a2018, 'head'), box(0.12, 0.34, 0.06, -0.12, 1.88, 0.04, c, 'head'), box(0.12, 0.34, 0.06, 0.12, 1.88, 0.04, c, 'head'),
    box(0.05, 0.05, 0.04, -0.1, 1.6, 0.25, EYE), box(0.05, 0.05, 0.04, 0.1, 1.6, 0.25, EYE),
    box(0.1, 0.4, 0.1, -0.26, 1.0, 0.2, c, 'arm'), box(0.1, 0.4, 0.1, 0.26, 1.0, 0.2, c, 'arm'),
    box(0.2, 0.6, 0.5, -0.2, 0.3, -0.1, c, 'leg'), box(0.2, 0.6, 0.5, 0.2, 0.3, -0.1, c, 'leg'), box(0.2, 0.2, 0.8, 0, 0.3, -0.7, d, 'tail')];
};
const koalaParts = () => {
  const c = 0x8e9298, f = 0xdcdee0, d = 0x2a2a30;
  return [box(0.42, 0.5, 0.36, 0, 0.35, 0, c), box(0.3, 0.3, 0.06, 0, 0.32, 0.2, f), box(0.4, 0.34, 0.34, 0, 0.78, 0.04, c, 'head'), box(0.12, 0.2, 0.06, 0, 0.74, 0.24, d, 'head'),
    box(0.18, 0.18, 0.06, -0.22, 0.92, 0.02, f, 'head'), box(0.18, 0.18, 0.06, 0.22, 0.92, 0.02, f, 'head'), box(0.05, 0.05, 0.04, -0.1, 0.82, 0.22, EYE), box(0.05, 0.05, 0.04, 0.1, 0.82, 0.22, EYE),
    box(0.1, 0.36, 0.1, -0.26, 0.4, 0.1, c, 'arm'), box(0.1, 0.36, 0.1, 0.26, 0.4, 0.1, c, 'arm'), box(0.14, 0.12, 0.3, -0.12, 0.06, 0.1, c, 'leg'), box(0.14, 0.12, 0.3, 0.12, 0.06, 0.1, c, 'leg')];
};

const MODELS = {
  elephant: elephantParts, lion: lionParts, lion_pet: lionParts, lion_cub: cubParts, giraffe: giraffeParts, zebra: zebraParts, rhino: rhinoParts, hippo: hippoParts,
  cheetah: cheetahParts, ostrich: ostrichParts, meerkat: meerkatParts, tiger: tigerParts, gorilla: gorillaParts, monkey: monkeyParts, sloth: slothParts,
  toucan: toucanParts, snake: snakeParts, crocodile: crocParts, brown_bear: bearParts, deer: deerParts, moose: mooseParts, owl: owlParts,
  hedgehog: hedgehogParts, beaver: beaverParts, emperor_penguin: emperorParts, arctic_fox: arcticFoxParts, walrus: walrusParts, seal: sealParts,
  shark: sharkParts, whale: whaleParts, octopus: octopusParts, jellyfish: jellyfishParts, seahorse: seahorseParts, crab: crabParts,
  scorpion: scorpionParts, kangaroo: kangarooParts, koala: koalaParts,
};
Object.assign(MODELS, K4_MODELS);          // K4 creatures (k4models.js)
export const MODEL_KEYS = Object.keys(MODELS);
// The parts of an animal (plain arrays; the helper's `_h` note is dropped). Unknown kinds give null.
export function animalParts(kind) {
  const f = MODELS[kind];
  return f ? Array.from(f()) : null;
}
// Pets (elephant, zebra, ostrich, lion cub): pets.js calls this for kinds it does not draw itself.
export const animalPetParts = rec => animalParts(rec.kind);
