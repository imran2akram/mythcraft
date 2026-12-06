// Blocky models for the K4 creatures (no Three.js). Same format as animalmodels.js: a list of parts
// [width, height, depth, x, y, z, color, tag], the model faces +z, the origin is the feet.
// Tags: leg (swings), tail, head, flip (flipper or fin), wl / wr (wings), fan (the peacock's fan, shown when it shows off), glow (firefly).
// animalmodels.js adds K4_MODELS to its list, so animals.js, the Animal Book and the pets all use them.

const box = (w, h, d, x, y, z, c, tag) => (tag ? [w, h, d, x, y, z, c, tag] : [w, h, d, x, y, z, c]);
const EYE = 0x161616;
const eyes = (x, y, z) => [box(0.05, 0.05, 0.03, -x, y, z, EYE), box(0.05, 0.05, 0.03, x, y, z, EYE)];
const scaled = (parts, k) => parts.map(([w, h, d, x, y, z, c, t]) => box(w * k, h * k, d * k, x * k, y * k, z * k, c, t));
// four short legs: x offset, front z, back z, length, width
const legs4 = (hx, zf, zb, lh, lw, c) => [[-hx, zf], [hx, zf], [-hx, zb], [hx, zb]].map(([x, z]) => box(lw, lh, lw, x, lh / 2, z, c, 'leg'));

const butterfly = () => [box(0.04, 0.04, 0.22, 0, 0.1, 0, 0x222222), box(0.05, 0.05, 0.05, 0, 0.1, 0.13, 0x222222, 'head'),
  box(0.2, 0.02, 0.2, -0.12, 0.1, 0.02, 0xf08a2a, 'wl'), box(0.2, 0.02, 0.2, 0.12, 0.1, 0.02, 0xf08a2a, 'wr'),
  box(0.1, 0.02, 0.1, -0.1, 0.1, -0.12, 0xffd23a, 'wl'), box(0.1, 0.02, 0.1, 0.1, 0.1, -0.12, 0xffd23a, 'wr')];
const firefly = () => [box(0.07, 0.06, 0.1, 0, 0.07, 0.03, 0x2a2018), box(0.05, 0.05, 0.04, 0, 0.07, 0.1, 0x2a2018, 'head'), box(0.08, 0.07, 0.08, 0, 0.07, -0.07, 0xfff06a, 'glow'),
  box(0.1, 0.02, 0.08, -0.08, 0.1, 0.02, 0xcfd0d8, 'wl'), box(0.1, 0.02, 0.08, 0.08, 0.1, 0.02, 0xcfd0d8, 'wr')];
const ladybird = () => [box(0.15, 0.08, 0.17, 0, 0.06, 0, 0xd8201a), box(0.09, 0.06, 0.05, 0, 0.06, 0.11, 0x1a1a1a, 'head'),
  box(0.03, 0.03, 0.03, -0.04, 0.11, 0.03, 0x1a1a1a), box(0.03, 0.03, 0.03, 0.04, 0.11, -0.03, 0x1a1a1a), box(0.02, 0.09, 0.17, 0, 0.065, 0, 0x1a1a1a),
  box(0.02, 0.04, 0.02, -0.07, 0.02, 0.05, 0x1a1a1a, 'leg'), box(0.02, 0.04, 0.02, 0.07, 0.02, 0.05, 0x1a1a1a, 'leg'), box(0.02, 0.04, 0.02, -0.07, 0.02, -0.05, 0x1a1a1a, 'leg'), box(0.02, 0.04, 0.02, 0.07, 0.02, -0.05, 0x1a1a1a, 'leg')];
const snail = () => [box(0.17, 0.05, 0.34, 0, 0.03, 0, 0xcbb98a), box(0.12, 0.1, 0.1, 0, 0.1, 0.17, 0xcbb98a, 'head'),
  box(0.02, 0.1, 0.02, -0.04, 0.2, 0.2, 0xcbb98a, 'head'), box(0.02, 0.1, 0.02, 0.04, 0.2, 0.2, 0xcbb98a, 'head'),
  box(0.22, 0.2, 0.2, 0, 0.16, -0.04, 0xb5803a), box(0.14, 0.12, 0.22, 0, 0.18, -0.04, 0x8a5a24)];
const peacock = () => {
  const b = 0x1f6fb5, g = 0x2a9a4a;
  return [box(0.34, 0.3, 0.5, 0, 0.55, 0, b), box(0.1, 0.45, 0.1, 0, 0.92, 0.2, b), box(0.15, 0.15, 0.2, 0, 1.17, 0.26, b, 'head'),
    box(0.08, 0.06, 0.12, 0, 1.13, 0.4, 0xd8c08a, 'head'), box(0.04, 0.14, 0.04, 0, 1.3, 0.24, 0x1f4fa0, 'head'), ...eyes(0.06, 1.2, 0.35),
    box(0.04, 0.4, 0.04, -0.08, 0.2, 0.05, 0xd8c08a, 'leg'), box(0.04, 0.4, 0.04, 0.08, 0.2, 0.05, 0xd8c08a, 'leg'),
    box(0.2, 0.1, 0.9, 0, 0.45, -0.65, g, 'tail'), box(0.1, 0.06, 0.2, 0, 0.45, -1.15, 0x3ac0b0, 'tail'),
    box(1.5, 1.2, 0.05, 0, 1.05, -0.32, g, 'fan'), box(0.25, 0.25, 0.06, -0.4, 1.35, -0.36, 0x1f6fb5, 'fan'), box(0.25, 0.25, 0.06, 0.4, 1.35, -0.36, 0x1f6fb5, 'fan'),
    box(0.25, 0.25, 0.06, 0, 1.55, -0.36, 0xd8b82a, 'fan'), box(0.2, 0.2, 0.06, -0.7, 1.05, -0.36, 0xd8b82a, 'fan'), box(0.2, 0.2, 0.06, 0.7, 1.05, -0.36, 0xd8b82a, 'fan')];
};
const flamingo = () => {
  const p = 0xf47a9a, d = 0xd8507a;
  return [box(0.38, 0.34, 0.6, 0, 0.98, 0, p), box(0.08, 0.7, 0.08, 0, 1.4, 0.3, p), box(0.14, 0.14, 0.16, 0, 1.78, 0.38, p, 'head'),
    box(0.1, 0.08, 0.18, 0, 1.74, 0.52, 0x2a2a2a, 'head'), box(0.1, 0.06, 0.1, 0, 1.76, 0.46, 0xf2e0d0, 'head'), ...eyes(0.06, 1.82, 0.46),
    box(0.3, 0.06, 0.4, -0.2, 1.0, -0.05, d, 'wl'), box(0.3, 0.06, 0.4, 0.2, 1.0, -0.05, d, 'wr'), box(0.16, 0.12, 0.3, 0, 1.0, -0.45, d, 'tail'),
    box(0.04, 0.95, 0.04, -0.1, 0.48, 0, d, 'leg'), box(0.04, 0.95, 0.04, 0.1, 0.48, 0, d, 'leg')];
};
const redPanda = () => {
  const r = 0xc2562a, w = 0xf4ece0, k = 0x2a1a14;
  const p = [box(0.4, 0.3, 0.7, 0, 0.35, 0, r), box(0.34, 0.06, 0.6, 0, 0.17, 0, k), ...legs4(0.14, 0.26, -0.26, 0.2, 0.12, k),
    box(0.34, 0.28, 0.28, 0, 0.45, 0.42, r, 'head'), box(0.24, 0.14, 0.1, 0, 0.4, 0.58, w, 'head'), box(0.08, 0.06, 0.04, 0, 0.44, 0.63, k, 'head'),
    box(0.1, 0.1, 0.06, -0.13, 0.62, 0.38, w, 'head'), box(0.1, 0.1, 0.06, 0.13, 0.62, 0.38, w, 'head'), ...eyes(0.1, 0.5, 0.57)];
  for (let i = 0; i < 5; i++) p.push(box(0.2, 0.2, 0.15, 0, 0.36, -0.42 - i * 0.15, i % 2 ? 0x8a3a1a : r, 'tail'));
  return p;
};
const hummingbird = () => [box(0.09, 0.09, 0.2, 0, 0.12, 0, 0x2a9a6a), box(0.08, 0.08, 0.08, 0, 0.15, 0.13, 0x2a9a6a, 'head'), box(0.05, 0.05, 0.04, 0, 0.14, 0.17, 0xd82a4a),
  box(0.02, 0.02, 0.18, 0, 0.14, 0.27, 0x1a1a1a, 'head'), box(0.2, 0.02, 0.1, -0.12, 0.17, 0, 0x4a6a5a, 'wl'), box(0.2, 0.02, 0.1, 0.12, 0.17, 0, 0x4a6a5a, 'wr'),
  box(0.06, 0.02, 0.14, 0, 0.11, -0.16, 0x1a5a3a, 'tail')];
const platypus = () => {
  const c = 0x6a4a32;
  return [box(0.38, 0.2, 0.62, 0, 0.18, 0, c), box(0.3, 0.16, 0.2, 0, 0.2, 0.38, c, 'head'), box(0.2, 0.05, 0.22, 0, 0.17, 0.55, 0xd8b070, 'head'), ...eyes(0.1, 0.27, 0.46),
    box(0.16, 0.05, 0.3, 0, 0.18, -0.46, 0x3a2a1c, 'tail'), ...legs4(0.2, 0.2, -0.2, 0.1, 0.1, 0xd8b070)];
};
const narwhal = () => {
  const c = 0x8a9aa8, bel = 0xdde4ea, d = 0x5a6a78;
  return [box(0.85, 0.8, 2.0, 0, 0.45, 0, c), box(0.7, 0.2, 1.8, 0, 0.1, 0, bel), box(0.8, 0.7, 0.6, 0, 0.48, 1.2, c, 'head'), box(0.07, 0.07, 1.4, 0, 0.5, 2.2, 0xf4f0dc, 'head'),
    ...eyes(0.34, 0.6, 1.5), box(0.4, 0.1, 0.3, -0.55, 0.2, 0.6, d, 'flip'), box(0.4, 0.1, 0.3, 0.55, 0.2, 0.6, d, 'flip'),
    box(0.5, 0.5, 0.8, 0, 0.5, -1.2, c, 'tail'), box(1.1, 0.1, 0.4, 0, 0.5, -1.7, d, 'tail'),
    box(0.1, 0.05, 0.1, -0.2, 0.86, 0.2, d), box(0.1, 0.05, 0.1, 0.25, 0.86, -0.3, d), box(0.1, 0.05, 0.1, 0.1, 0.86, 0.7, d)];
};
const mantaRay = () => {
  const c = 0x2a3a55, bel = 0xf0f4f8;
  return [box(1.1, 0.25, 1.0, 0, 0.3, 0, c), box(1.0, 0.06, 0.9, 0, 0.17, 0, bel),
    box(0.2, 0.15, 0.3, -0.3, 0.3, 0.65, c, 'head'), box(0.2, 0.15, 0.3, 0.3, 0.3, 0.65, c, 'head'), box(0.5, 0.2, 0.2, 0, 0.3, 0.55, c, 'head'), ...eyes(0.18, 0.4, 0.55),
    box(0.9, 0.07, 0.8, -1.0, 0.3, 0, c, 'flip'), box(0.9, 0.07, 0.8, 1.0, 0.3, 0, c, 'flip'), box(0.5, 0.05, 0.5, -1.7, 0.3, -0.1, c, 'flip'), box(0.5, 0.05, 0.5, 1.7, 0.3, -0.1, c, 'flip'),
    box(0.06, 0.06, 1.1, 0, 0.3, -1.0, 0x1a2a40, 'tail')];
};
const blueWhale = () => {
  const c = 0x3a6a9a, bel = 0xdde8f2, d = 0x2a4a72;
  return scaled([box(2.2, 2.0, 5.0, 0, 1.3, 0, c), box(1.9, 0.7, 4.4, 0, 0.55, 0.1, bel), box(1.8, 1.5, 1.4, 0, 1.1, 2.9, c, 'head'), box(0.2, 0.2, 0.06, -0.9, 1.6, 3.55, EYE), box(0.2, 0.2, 0.06, 0.9, 1.6, 3.55, EYE),
    box(0.5, 0.5, 0.5, 0, 2.4, -1.2, d), box(1.2, 0.16, 0.8, -1.5, 0.5, 1.0, d, 'flip'), box(1.2, 0.16, 0.8, 1.5, 0.5, 1.0, d, 'flip'),
    box(1.0, 1.0, 1.8, 0, 1.2, -3.0, c, 'tail'), box(3.0, 0.2, 1.0, 0, 1.3, -4.1, d, 'tail'), box(0.3, 0.1, 1.6, -0.5, 1.9, 2.4, 0x6a9aca), box(0.3, 0.1, 1.6, 0.5, 1.9, 2.4, 0x6a9aca)], 1.5);
};
const mammoth = () => {
  const f = 0x6b4a2e, d = 0x4a3220, iv = 0xf0e8d0;
  return [box(1.2, 1.3, 1.9, 0, 1.85, 0, f), box(0.9, 0.5, 1.0, 0, 2.7, 0.35, d), box(1.3, 0.5, 1.7, 0, 1.3, 0, d), ...legs4(0.45, 0.7, -0.7, 1.2, 0.4, f),
    box(0.8, 0.8, 0.8, 0, 2.2, 1.15, f, 'head'), box(0.3, 1.1, 0.3, 0, 1.55, 1.65, f, 'head'), box(0.12, 0.12, 1.1, -0.38, 1.7, 1.75, iv, 'head'), box(0.12, 0.12, 1.1, 0.38, 1.7, 1.75, iv, 'head'),
    box(0.1, 0.5, 0.1, -0.38, 1.4, 2.4, iv, 'head'), box(0.1, 0.5, 0.1, 0.38, 1.4, 2.4, iv, 'head'),
    box(0.1, 0.5, 0.5, -0.5, 2.3, 0.9, d, 'head'), box(0.1, 0.5, 0.5, 0.5, 2.3, 0.9, d, 'head'), ...eyes(0.28, 2.4, 1.56), box(0.2, 0.7, 0.2, 0, 1.6, -1.0, d, 'tail')];
};
const sabreTooth = () => {
  const c = 0xc89a56, s = 0x6a4a22, w = 0xfaf4e4;
  const p = [box(0.7, 0.6, 1.3, 0, 0.78, 0, c), ...legs4(0.25, 0.5, -0.5, 0.48, 0.22, c), box(0.55, 0.5, 0.5, 0, 1.05, 0.75, c, 'head'), box(0.3, 0.2, 0.15, 0, 0.95, 1.05, 0xe6c488, 'head'),
    box(0.1, 0.1, 0.06, -0.2, 1.35, 0.7, s, 'head'), box(0.1, 0.1, 0.06, 0.2, 1.35, 0.7, s, 'head'), ...eyes(0.15, 1.1, 1.0),
    box(0.06, 0.38, 0.06, -0.12, 0.7, 1.03, w, 'head'), box(0.06, 0.38, 0.06, 0.12, 0.7, 1.03, w, 'head'), box(0.12, 0.12, 0.7, 0, 0.9, -0.95, s, 'tail')];
  for (let i = 0; i < 4; i++) p.push(box(0.72, 0.5, 0.07, 0, 0.82, -0.45 + i * 0.3, s));
  return p;
};
const pterodactyl = () => {
  const c = 0x8a6a4a, m = 0xa8845a;
  return [box(0.3, 0.26, 0.7, 0, 0.45, 0, c), box(0.2, 0.2, 0.3, 0, 0.55, 0.45, c, 'head'), box(0.1, 0.09, 0.6, 0, 0.5, 0.85, 0xd8b078, 'head'), box(0.1, 0.3, 0.5, 0, 0.7, 0.2, 0xc0504a, 'head'),
    ...eyes(0.09, 0.6, 0.55), box(1.4, 0.04, 0.6, -0.85, 0.5, 0, m, 'wl'), box(1.4, 0.04, 0.6, 0.85, 0.5, 0, m, 'wr'),
    box(0.1, 0.1, 0.5, 0, 0.42, -0.55, c, 'tail'), box(0.04, 0.2, 0.04, -0.08, 0.2, 0.05, 0xd8b078, 'leg'), box(0.04, 0.2, 0.04, 0.08, 0.2, 0.05, 0xd8b078, 'leg')];
};
const hamster = () => {
  const c = 0xd9a860, w = 0xf6ead2;
  return [box(0.26, 0.2, 0.3, 0, 0.18, 0, c), box(0.2, 0.14, 0.2, 0, 0.14, 0.01, w), box(0.22, 0.18, 0.16, 0, 0.2, 0.2, c, 'head'), box(0.1, 0.07, 0.05, 0, 0.16, 0.3, w, 'head'),
    box(0.08, 0.08, 0.04, -0.13, 0.19, 0.25, w), box(0.08, 0.08, 0.04, 0.13, 0.19, 0.25, w), box(0.07, 0.07, 0.04, -0.07, 0.31, 0.15, 0x8a5a2a, 'head'), box(0.07, 0.07, 0.04, 0.07, 0.31, 0.15, 0x8a5a2a, 'head'),
    ...eyes(0.07, 0.24, 0.29), ...legs4(0.1, 0.1, -0.1, 0.07, 0.07, 0xf0c890), box(0.04, 0.04, 0.05, 0, 0.18, -0.17, 0xf0c890, 'tail')];
};
const guineaPig = () => {
  const c = 0xb08050, w = 0xf6ead2;
  return [box(0.3, 0.26, 0.5, 0, 0.23, 0, c), box(0.2, 0.2, 0.2, 0, 0.23, -0.05, w), box(0.24, 0.22, 0.2, 0, 0.26, 0.31, c, 'head'), box(0.14, 0.1, 0.06, 0, 0.2, 0.42, w, 'head'), box(0.05, 0.04, 0.03, 0, 0.23, 0.45, 0x3a2a2a, 'head'),
    box(0.08, 0.1, 0.05, -0.12, 0.34, 0.27, 0x6a4a2a, 'head'), box(0.08, 0.1, 0.05, 0.12, 0.34, 0.27, 0x6a4a2a, 'head'), ...eyes(0.08, 0.3, 0.41),
    ...legs4(0.11, 0.17, -0.17, 0.09, 0.09, 0xe8c8a0)];
};

export const K4_MODELS = {
  butterfly, firefly, ladybird, snail, peacock, flamingo, red_panda: redPanda, hummingbird, platypus, narwhal, manta_ray: mantaRay, blue_whale: blueWhale,
  mammoth, sabre_tooth: sabreTooth, pterodactyl, hamster, guinea_pig: guineaPig,
};

// The Fish Bowl's goldfish (a tiny model; k4.js turns it round inside the bowl).
export const goldfishParts = () => [box(0.1, 0.09, 0.16, 0, 0, 0, 0xff8a1a), box(0.04, 0.1, 0.07, 0, 0, -0.1, 0xff6a0a, 'tail'), box(0.02, 0.06, 0.06, 0, 0.07, -0.01, 0xff6a0a), box(0.03, 0.03, 0.02, -0.04, 0.02, 0.08, EYE), box(0.03, 0.03, 0.02, 0.04, 0.02, 0.08, EYE)];
