// round5b.js: round 5, ideas 26-50 (building and creating).
// Everything lives behind ONE door: the "Workshop" card in the Hero Hall (HALL_ITEMS in round3b.js).
// The Workshop is a paged menu (My home, Pictures, Inventions) with the Gallery (idea 50) one button away.
// No new HUD text and no title screen buttons. Things you make are really used:
//   the emblem is drawn on your shield, your cape (from behind) and your camp flag,
//   the made power sits on your power bar, the made weapon can be held and swung,
//   the made world is a playable place, the tune plays at camp when the music setting is on,
//   the robot fights beside you, outfits swap your real look, the hut, flowers, snowman and signs show at camp.
// Ideas that already existed in some form are built again as a close new variation:
//   the hut already had a roof, flag and flowers (now it also has an inside); the music box and level maker
//   exist (the tune maker and world maker are new and separate); brewing and cooking exist (the potion lab is new).
// Designs are remembered in META.r5b (they belong to the player). Things that cost coins or grow with the hero
// live in p.r5b. Old saves have neither, so both are mended when they are used.
// Old functions are wrapped the same way round5a.js does it: keep the old one, call it, then add a bit.

// ---------- switches for the tests (set to 0 and the random things never happen) ----------

var ROBOT5B_RATE = 1;   // 1 is normal. 0 means the robot never goes "beep boop" and stops for a moment (idea 42)
var BEE5B_RATE = 1;     // 1 is normal. 0 means no butterflies visit the flower bed at camp (idea 40)

// ---------- palettes and lists ----------

var PAL5B = ['#ffffff', '#222222', '#e2572b', '#ffd84a', '#3fae5f', '#3f8fe0', '#8f5fe0', '#ff7fd0'];

function fill5b(n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }
function copy5b(v) { return JSON.parse(JSON.stringify(v)); }
function num5b(v, lo, hi, fallback) { return typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : fallback; }
// Picks one thing from a list, even when the number is rubbish (old saves).
function at5b(list, i) { return list[num5b(i, 0, list.length - 1, 0)]; }
function pick5b(list) { return list[Math.floor(Math.random() * list.length)]; }

// What a brand new set of designs looks like. Every box has a "made" flag that turns on the first time you save it.
function defaults5b() {
  return {
    emb: { grid: fill5b(64, -1), on: { shield: true, cape: true, flag: true } },
    flag: { made: false, shape: 0, pat: 1, c1: 2, c2: 3, c3: 5, emb: true },
    pow: { made: false, el: 0, shape: 0, name: '' },
    wpn: { made: false, blade: 0, handle: 0, col: 0, name: '' },
    world: { made: false, name: '', ground: 0, mons: ['', '', ''], gods: ['', ''], size: 1 },
    tune: { made: false, steps: fill5b(8, -1), tempo: 1, camp: false },
    comic: { made: false, panels: [{ s: 0, c: 0 }, { s: 1, c: 0 }, { s: 2, c: 0 }] },
    scene: { made: false, bg: 0, items: [] },
    fw: { made: false, shape: 0, c1: 2, c2: 3, trail: 1 },
    bed: { made: false, cells: fill5b(18, -1) },
    snow: { made: false, kind: 0, a: 0, b: 0, c: 0 },
    robot: { made: false, head: 0, body: 0, arms: 0, col: 5, name: '', on: false },
    outfits: [null, null, null],
    sign: { made: false, a: 0, b: 0, own: '' },
    names: {},
    pethouse: { made: false, roof: 0, wall: 0, shape: 0, cosy: [false, false, false], name: '' },
    recipes: {}
  };
}

// Fills any gaps in a box so every field has the right kind of thing in it.
function mendInto5b(dst, def) {
  for (var k in def) {
    var d = def[k], v = dst[k];
    if (d instanceof Array) {
      if (!(v instanceof Array) || (d.length && v.length !== d.length)) dst[k] = copy5b(d);
    } else if (d && typeof d === 'object') {
      if (!v || typeof v !== 'object' || v instanceof Array) dst[k] = copy5b(d);
      else mendInto5b(v, d);
    } else if (typeof v !== typeof d) dst[k] = d;
  }
}

// The things the player has made, for every hero. (Old saves just get a fresh box.)
function m5b() {
  var r = META.r5b;
  if (r && typeof r === 'object' && !(r instanceof Array) && r.v5b === 1) return r;
  if (!r || typeof r !== 'object' || r instanceof Array) r = META.r5b = {};
  mendInto5b(r, defaults5b());
  r.v5b = 1;
  return r;
}

// Things that belong to this hero: what is bought, the hut layout, the tree house and the potion shelf.
function p5b() {
  if (!p) return null;
  if (p.r5b && typeof p.r5b === 'object' && !(p.r5b instanceof Array) && p.r5b.v5b === 1) return p.r5b;
  if (!p.r5b || typeof p.r5b !== 'object' || p.r5b instanceof Array) p.r5b = {};
  mendInto5b(p.r5b, {
    own: { bed: 1, table: 1, rug: 1 },
    hut: { items: [], wall: 0, floor: 0 },
    tree: 0, pethouse: false,
    ing: { honey: 0, mint: 0, frost: 0, pepper: 0, star: 0 },
    brew: '', bouq: -1, prevW: '', prevWN: ''
  });
  p.r5b.tree = num5b(p.r5b.tree, 0, 3, 0);
  p.r5b.v5b = 1;
  return p.r5b;
}

var oldMoreHeroStuff5b = moreHeroStuff;
moreHeroStuff = function (h) {
  oldMoreHeroStuff5b(h);
  h.r5b = {};
};

BADGES.push({ id: 'workshop', name: 'Maker', how: 'Make something in the Workshop.' });
BADGES.push({ id: 'inventor', name: 'Inventor', how: 'Make your own power, weapon and robot.' });
BADGES.push({ id: 'cozyhome', name: 'Cosy Home', how: 'Put 6 things in your hut.' });
BADGES.push({ id: 'treehouse', name: 'Tree Top', how: 'Upgrade the tree house to level 3.' });

// Gives the "Maker" badge, and "Inventor" when the three big inventions exist.
function madeSomething5b() {
  var m = m5b();
  award('workshop');
  if (m.pow.made && m.wpn.made && m.robot.made) award('inventor');
  saveMeta();
}

// ---------- small screen helpers ----------

// A canvas for a screen. "cssW" is how wide it looks on the page.
function mk5b(w, h, cssW) {
  var cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  cv.style.width = (cssW || w) + 'px';
  cv.style.borderRadius = '8px';
  cv.style.touchAction = 'none';
  return cv;
}

// Taps (and drags, if asked) on a canvas. fn gets the spot in canvas units.
function tapCanvas5b(cv, fn, drag) {
  var down = false;
  function spot(e) {
    var box = cv.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width * cv.width, (e.clientY - box.top) / box.height * cv.height];
  }
  cv.style.cursor = 'pointer';
  cv.addEventListener('pointerdown', function (e) { down = true; var s = spot(e); fn(s[0], s[1], true); });
  if (drag) cv.addEventListener('pointermove', function (e) { if (down) { var s = spot(e); fn(s[0], s[1], false); } });
  cv.addEventListener('pointerup', function () { down = false; });
  cv.addEventListener('pointerleave', function () { down = false; });
}

// A short text box (names only, never a real name). The letters are only ever drawn with fillText or textContent.
function textBox5b(value, hint) {
  var b = document.createElement('input');
  b.type = 'text'; b.maxLength = 14; b.placeholder = hint || '';
  b.value = typeof value === 'string' ? value.slice(0, 14) : '';
  return b;
}

// A row of colour dots. "cur" is the number that is picked. fn(i) is called on a click.
function dots5b(colours, cur, fn, noneLabel) {
  var items = colours.map(function (col, i) {
    var b = el('button', '', 'swatch' + (cur === i ? ' on' : ''));
    b.style.background = col || '#555';
    if (!col && noneLabel) { b.textContent = noneLabel; b.style.fontSize = '10px'; }
    b.addEventListener('click', function () { fn(i); });
    return b;
  });
  return items;
}

// A label and a row of choice buttons. The picked one lights up.
function choice5b(label, names, cur, fn) {
  var items = [el('label', label)];
  names.forEach(function (n, i) { items.push(button(n, 'pick' + (cur === i ? ' on' : ''), function () { fn(i); })); });
  return row(items);
}

// Every Workshop page has the same ending: a Back button.
function page5b(title, parts, backFn, more) {
  var all = [el('h2', title)].concat(parts), b = backTo5b();
  all.push(row((more || []).concat([button(backFn ? 'Back' : b.text, '', backFn || b.fn)])));
  show(all);
  screenEl.classList.add('tight5b');    // a little smaller, so the builder screens fit
}

// A few lines of style for the compact builder screens (added here so index.html stays small).
(function () {
  var s = document.createElement('style');
  s.textContent = [
    '#screen.tight5b { gap: 7px; }',
    '#screen.tight5b h2 { font-size: 22px; }',
    '#screen.tight5b p { font-size: 15px; }',
    '#screen.tight5b button { font-size: 15px; padding: 6px 11px; }',
    '#screen.tight5b button.big { font-size: 18px; padding: 8px 18px; }',
    '#screen.tight5b .row { gap: 7px; }',
    '#screen.tight5b label { font-size: 14px; min-width: 40px; }',
    '#screen.tight5b .swatch { width: 28px; height: 28px; padding: 0; }'
  ].join('\n');
  document.head.appendChild(s);
})();

// ---------- the emblem (30, 31) ----------

function emblemPainted5b() {
  var g = m5b().emb.grid, any = false;
  g.forEach(function (v) { if (typeof v === 'number' && v >= 0) any = true; });
  return any;
}

// Is the emblem painted, and turned on for this place ("shield", "cape" or "flag")?
function emblemOn5b(where) { return emblemPainted5b() && !!m5b().emb.on[where]; }

// The 8 by 8 picture. A cell of -1 is empty.
function drawEmblem5b(c, x, y, size, grid) {
  var cell = size / 8;
  for (var i = 0; i < 64; i++) {
    var v = grid[i];
    if (typeof v !== 'number' || v < 0) continue;
    c.fillStyle = PAL5B[v % PAL5B.length];
    c.fillRect(x + (i % 8) * cell, y + Math.floor(i / 8) * cell, cell + 0.4, cell + 0.4);
  }
}

// A little shield with the emblem on it. (cx, cy) is the middle, s is the width.
function drawShield5b(c, cx, cy, s, grid) {
  c.save();
  c.fillStyle = '#e8ecf4'; c.strokeStyle = '#555f70'; c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(cx - s / 2, cy - s / 2); c.lineTo(cx + s / 2, cy - s / 2); c.lineTo(cx + s / 2, cy + s * 0.1);
  c.quadraticCurveTo(cx + s / 2, cy + s * 0.55, cx, cy + s * 0.7);
  c.quadraticCurveTo(cx - s / 2, cy + s * 0.55, cx - s / 2, cy + s * 0.1);
  c.closePath(); c.fill(); c.stroke();
  drawEmblem5b(c, cx - s * 0.4, cy - s * 0.4, s * 0.8, grid);
  c.restore();
}

// The hero's own shield shows on the left arm (front view).
var oldDrawLookBit5b = drawLookBit;
drawLookBit = function (c, look, part) {
  oldDrawLookBit5b(c, look, part);
  if (part === 'badge' && look === hero && emblemOn5b('shield')) drawShield5b(c, -15, 8, 14, m5b().emb.grid);
};

// Seen from behind (running up the screen) the cape swings out and shows the emblem.
function capeBack5b(c, look, grid) {
  c.fillStyle = look.cape;
  c.beginPath(); c.moveTo(-10, -4); c.lineTo(10, -4); c.lineTo(15, 22); c.lineTo(-15, 22); c.fill();
  drawCapePattern(c, look, 0);
  drawEmblem5b(c, -7, 1, 14, grid);
}

var oldDrawHero5b = drawHero;
drawHero = function (c, x, y, look, facing, swing, scale, walk, weapon) {
  oldDrawHero5b(c, x, y, look, facing, swing, scale, walk, weapon);
  if (look !== hero || !look.cape || !emblemOn5b('cape') || Math.sin(facing) > -0.35) return;
  var big = (scale || 1) * sizeFactor(look);
  c.save();
  c.translate(x, y); c.scale(big, big);
  capeBack5b(c, look, m5b().emb.grid);
  c.restore();
};

// The emblem painter: a grid to paint, and a front and back view of the hero.
function emblemScreen5b() {
  var m = m5b(), e = m.emb, colour = 2;
  var cv = mk5b(176, 176), pv = mk5b(220, 176);
  var c = cv.getContext('2d'), pc = pv.getContext('2d');
  function redraw() {
    c.fillStyle = '#f4f0e0'; c.fillRect(0, 0, 176, 176);
    c.strokeStyle = 'rgba(0,0,0,0.15)'; c.lineWidth = 1;
    for (var i = 0; i <= 8; i++) {
      c.beginPath(); c.moveTo(i * 22, 0); c.lineTo(i * 22, 176); c.stroke();
      c.beginPath(); c.moveTo(0, i * 22); c.lineTo(176, i * 22); c.stroke();
    }
    drawEmblem5b(c, 0, 0, 176, e.grid);
    // the hero from the front (shield) and from behind (cape)
    pc.fillStyle = '#9ad08a'; pc.fillRect(0, 0, 220, 176);
    var keep = hero.cape;
    if (!hero.cape) hero.cape = '#3f8fe0';
    drawHero(pc, 56, 100, hero, Math.PI / 2, 0, 2.2, 0, p ? p.weapon : 'sword');
    drawHero(pc, 164, 100, hero, -Math.PI / 2, 0, 2.2, 0, 'none');
    hero.cape = keep;
    pc.fillStyle = 'rgba(0,0,0,0.6)'; pc.font = 'bold 12px Trebuchet MS, sans-serif'; pc.textAlign = 'center';
    pc.fillText('Front', 56, 168); pc.fillText('Back', 164, 168);
  }
  function paint(x, y) {
    var col = Math.floor(x / 22), rw = Math.floor(y / 22);
    if (col < 0 || col > 7 || rw < 0 || rw > 7) return;
    e.grid[rw * 8 + col] = colour;
    m.emb.grid = e.grid;
    saveMeta(); madeSomething5b(); redraw();
  }
  tapCanvas5b(cv, paint, true);
  function again() { emblemScreen5b(); }
  function toggle(where, label) {
    return button(label + ': ' + (e.on[where] ? 'on' : 'off'), 'pick' + (e.on[where] ? ' on' : ''), function () { e.on[where] = !e.on[where]; saveMeta(); again(); });
  }
  var swatches = dots5b(PAL5B.concat(['']), colour, function (i) { colour = i >= PAL5B.length ? -1 : i; again2(); }, 'rub');
  function again2() {
    // only the dots change: keep the painting
    swatches.forEach(function (b, i) { b.className = 'swatch' + ((i >= PAL5B.length ? -1 : i) === colour ? ' on' : ''); });
  }
  again2();
  page5b('Emblem painter', [
    el('p', 'Paint a picture. It shows on your shield, your cape and your flag.'),
    row([cv, pv]),
    row(swatches),
    row([toggle('shield', 'Shield'), toggle('cape', 'Cape'), toggle('flag', 'Flag')]),
    row([
      button('Surprise me', '', function () {
        // a mirrored picture: the right side copies the left
        for (var r = 0; r < 8; r++) for (var q = 0; q < 4; q++) {
          var v = Math.random() < 0.5 ? Math.floor(Math.random() * 8) : -1;
          e.grid[r * 8 + q] = v; e.grid[r * 8 + 7 - q] = v;
        }
        saveMeta(); madeSomething5b(); again();
      }),
      button('Clear', '', function () { e.grid = fill5b(64, -1); saveMeta(); again(); })
    ])
  ]);
  redraw();
}

// ---------- the camp flag (32) ----------

var FLAG_SHAPES5B = ['Square', 'Swallow tail', 'Pennant'];
var FLAG_PATS5B = ['Plain', 'Bands', 'Stripes', 'Corner', 'Cross'];

// The flag, drawn with its top-left corner at (x, y). It is w wide and h tall.
function drawFlag5b(c, x, y, w, h, f, grid) {
  c.save();
  c.translate(x, y);
  var shape = num5b(f.shape, 0, 2, 0), pat = num5b(f.pat, 0, 4, 0);
  var c1 = at5b(PAL5B, f.c1), c2 = at5b(PAL5B, f.c2), c3 = at5b(PAL5B, f.c3);
  c.beginPath();
  if (shape === 1) { c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w * 0.78, h / 2); c.lineTo(w, h); c.lineTo(0, h); }
  else if (shape === 2) { c.moveTo(0, 0); c.lineTo(w, h / 2); c.lineTo(0, h); }
  else { c.rect(0, 0, w, h); }
  c.closePath();
  c.save();
  c.clip();
  c.fillStyle = c1; c.fillRect(0, 0, w, h);
  c.fillStyle = c2;
  if (pat === 1) { c.fillRect(0, h / 3, w, h / 3); c.fillStyle = c3; c.fillRect(0, h * 2 / 3, w, h / 3); }
  else if (pat === 2) { c.fillRect(w / 3, 0, w / 3, h); c.fillStyle = c3; c.fillRect(w * 2 / 3, 0, w / 3, h); }
  else if (pat === 3) { c.beginPath(); c.moveTo(w, 0); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fill(); }
  else if (pat === 4) { c.fillRect(w * 0.35, 0, w * 0.2, h); c.fillRect(0, h * 0.4, w, h * 0.2); }
  if (f.emb && grid && emblemPainted5b()) {
    var s = Math.min(w, h) * 0.7;
    drawEmblem5b(c, w * (shape === 2 ? 0.12 : 0.5) - (shape === 2 ? 0 : s / 2), h / 2 - s / 2, s, grid);
  }
  c.restore();
  c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.5;
  c.stroke();
  c.restore();
}

// A flag on a pole, waving a little. The pole bottom is at (x, y) and the pole is "tall" high.
function flagPole5b(c, x, y, tall, w, h) {
  var m = m5b();
  c.strokeStyle = '#4a2f1a'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - tall); c.stroke();
  c.save();
  c.translate(x, y - tall);
  c.rotate(Math.sin(clock * 3) * 0.05);
  drawFlag5b(c, 1, 0, w, h, m.flag, emblemOn5b('flag') ? m.emb.grid : null);
  c.restore();
}

function flagScreen5b() {
  var m = m5b(), f = m.flag;
  var cv = mk5b(240, 120);
  var c = cv.getContext('2d');
  function redraw() {
    c.fillStyle = '#9ad0ff'; c.fillRect(0, 0, 240, 120);
    c.fillStyle = '#7fbf6f'; c.fillRect(0, 106, 240, 14);
    c.strokeStyle = '#4a2f1a'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(30, 114); c.lineTo(30, 8); c.stroke();
    c.save(); c.translate(32, 10); c.rotate(Math.sin(clock * 3) * 0.03);
    drawFlag5b(c, 0, 0, 180, 92, f, f.emb && emblemOn5b('flag') ? m.emb.grid : null);
    c.restore();
  }
  function set(field, v) { f[field] = v; f.made = true; saveMeta(); madeSomething5b(); flagScreen5b(); }
  page5b('Camp flag', [
    el('p', 'Design your flag. It flies over your hut and in the camp.'),
    cv,
    choice5b('Shape', FLAG_SHAPES5B, num5b(f.shape, 0, 2, 0), function (i) { set('shape', i); }),
    choice5b('Pattern', FLAG_PATS5B, num5b(f.pat, 0, 4, 0), function (i) { set('pat', i); }),
    row([el('label', 'Colours')].concat(dots5b(PAL5B, f.c1, function (i) { set('c1', i); }), [el('label', '+')], dots5b(PAL5B, f.c2, function (i) { set('c2', i); }))),
    row([button(f.emb ? 'My emblem: on' : 'My emblem: off', 'pick' + (f.emb ? ' on' : ''), function () { set('emb', !f.emb); }),
      el('label', 'Third')].concat(dots5b(PAL5B, f.c3, function (i) { set('c3', i); })))
  ]);
  redraw();
}

// ---------- the camp sign (46) ----------

var SIGN_A5B = ['Happy', 'Brave', 'Sunny', 'Silly', 'Cosy', 'Mighty', 'Sparkly', 'Wild'];
var SIGN_B5B = ['Camp', 'Hideout', 'Home', 'Den', 'Base', 'Fort', 'Nest'];

function signText5b() {
  var s = m5b().sign;
  var first = typeof s.own === 'string' && s.own.trim() ? s.own.trim().slice(0, 14) : at5b(SIGN_A5B, s.a);
  return first + ' ' + at5b(SIGN_B5B, s.b);
}

// A wooden sign. (x, y) is the middle of the top edge.
function drawSign5b(c, x, y, w) {
  c.save();
  c.fillStyle = '#6b4a2b'; c.fillRect(x - w / 2 + 12, y + 18, 6, 14); c.fillRect(x + w / 2 - 18, y + 18, 6, 14);
  c.fillStyle = '#c9a36a'; roundBox(c, x - w / 2, y, w, 26, 6); c.fill();
  c.strokeStyle = '#6b4a2b'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#3a2410'; c.font = 'bold 14px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText(signText5b(), x, y + 18, w - 14);
  c.restore();
}

function signScreen5b() {
  var m = m5b(), s = m.sign;
  var box = textBox5b(s.own, 'My own word');
  var cv = mk5b(300, 56);
  var c = cv.getContext('2d');
  function redraw() {
    c.fillStyle = '#9ad08a'; c.fillRect(0, 0, 300, 56);
    drawSign5b(c, 150, 6, 240);
  }
  function set(field, v) { s[field] = v; s.made = true; saveMeta(); madeSomething5b(); signScreen5b(); }
  page5b('Camp sign', [
    el('p', 'Name your camp. Pick two words, or type one word of your own. Not your real name, please!'),
    cv,
    choice5b('First', SIGN_A5B.slice(0, 4), num5b(s.a, 0, 7, 0) < 4 ? s.a : -1, function (i) { s.own = ''; set('a', i); }),
    choice5b('', SIGN_A5B.slice(4), num5b(s.a, 0, 7, 0) >= 4 ? s.a - 4 : -1, function (i) { s.own = ''; set('a', i + 4); }),
    choice5b('Second', SIGN_B5B.slice(0, 4), num5b(s.b, 0, 6, 0) < 4 ? s.b : -1, function (i) { set('b', i); }),
    choice5b('', SIGN_B5B.slice(4), num5b(s.b, 0, 6, 0) >= 4 ? s.b - 4 : -1, function (i) { set('b', i + 4); }),
    row([el('label', 'My word'), box, button('Use it', '', function () { s.own = box.value.trim().slice(0, 14); set('a', s.a); })])
  ]);
  redraw();
}

// ---------- 26 to 29: the hut inside, the furniture shop, wallpaper and floors, trophy shelf and pet bed ----------

var FURN5B = [
  { id: 'bed', name: 'Bed', cost: 0 }, { id: 'table', name: 'Table', cost: 0 }, { id: 'rug', name: 'Rug', cost: 0 },
  { id: 'chair', name: 'Chair', cost: 5 }, { id: 'lamp', name: 'Lamp', cost: 6 }, { id: 'plant', name: 'Plant', cost: 6 },
  { id: 'petbed', name: 'Pet bed', cost: 8 }, { id: 'chest', name: 'Toy chest', cost: 10 }, { id: 'easel1', name: 'Emblem easel', cost: 10 },
  { id: 'easel2', name: 'Scene easel', cost: 10 }, { id: 'easel3', name: 'Comic easel', cost: 10 }, { id: 'bookcase', name: 'Bookcase', cost: 12 },
  { id: 'shelf', name: 'Trophy shelf', cost: 15 }, { id: 'tank', name: 'Fish tank', cost: 18 }, { id: 'piano', name: 'Piano', cost: 25 }
];
var WALLS5B = [
  { n: 'Cream', a: '#f2e3c2', b: '#e6d3a8', pat: 0 }, { n: 'Sky stripes', a: '#cfe8ff', b: '#a9d2f5', pat: 1 },
  { n: 'Pink dots', a: '#ffd3e0', b: '#ffb0c8', pat: 2 }, { n: 'Mint', a: '#d8f0d0', b: '#b5e0a8', pat: 0 },
  { n: 'Purple stars', a: '#e6d6ff', b: '#c9aef5', pat: 3 }, { n: 'Sunny stripes', a: '#ffe9a8', b: '#ffd45a', pat: 1 }
];
var FLOORS5B = [
  { n: 'Wood', a: '#b07a43', b: '#8f5f30', pat: 0 }, { n: 'Tiles', a: '#d9d4c8', b: '#b9b3a4', pat: 1 },
  { n: 'Red carpet', a: '#c0392b', b: '#992d22', pat: 2 }, { n: 'Grass', a: '#7fc97f', b: '#5fa95f', pat: 2 },
  { n: 'Blue stone', a: '#8fa6c8', b: '#6f88ae', pat: 1 }, { n: 'Sand', a: '#ead9a0', b: '#d4c183', pat: 0 }
];
var HUT_W5B = 448, HUT_H5B = 248, HUT_CELL5B = 56, HUT_WALL5B = 80;

function furnById5b(id) { return FURN5B.filter(function (f) { return f.id === id; })[0]; }

// A pet's colour for the pet bed.
function petColour5b() {
  var b = p && p.buddy;
  return b === 'dragon' ? '#3fae5f' : b === 'pegasus' ? '#f2f2f2' : b === 'puppy' ? '#a9773a' : b === 'owl' ? '#c9a36a' : b ? '#c98f5a' : '';
}

// One piece of furniture. (x, y) is the top left of its square and w is the width of the square.
function drawFurn5b(c, id, x, y, w) {
  var b = y + w, t = clock;
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(x + w / 2, b - 3, 22, 5, 0, 0, 7); c.fill();
  if (id === 'bed') {
    c.fillStyle = '#8a5a2b'; c.fillRect(x + 4, b - 26, w - 8, 24);
    c.fillStyle = hero ? hero.shirt : '#3f8fe0'; c.fillRect(x + 8, b - 24, w - 16, 14);
    c.fillStyle = '#fff'; roundBox(c, x + 9, b - 30, 16, 9, 4); c.fill();
  } else if (id === 'table') {
    c.fillStyle = '#6b3a14'; c.fillRect(x + 6, b - 30, w - 12, 8); c.fillRect(x + 10, b - 22, 5, 20); c.fillRect(x + w - 15, b - 22, 5, 20);
    c.fillStyle = '#e2572b'; c.beginPath(); c.arc(x + w / 2, b - 35, 5, 0, 7); c.fill();
  } else if (id === 'rug') {
    c.fillStyle = '#d9482b'; c.beginPath(); c.ellipse(x + w / 2, b - 14, 25, 10, 0, 0, 7); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.ellipse(x + w / 2, b - 14, 15, 6, 0, 0, 7); c.fill();
  } else if (id === 'chair') {
    c.fillStyle = '#6b3a14'; c.fillRect(x + 14, b - 24, 26, 6); c.fillRect(x + 14, b - 44, 5, 22); c.fillRect(x + 16, b - 18, 4, 16); c.fillRect(x + 34, b - 18, 4, 16);
  } else if (id === 'lamp') {
    c.fillStyle = '#6b4a2b'; c.fillRect(x + w / 2 - 2, b - 38, 4, 36); c.fillRect(x + w / 2 - 9, b - 4, 18, 3);
    c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(x + w / 2 - 12, b - 34); c.lineTo(x + w / 2, b - 52); c.lineTo(x + w / 2 + 12, b - 34); c.fill();
    c.fillStyle = 'rgba(255,240,150,0.35)'; c.beginPath(); c.arc(x + w / 2, b - 38, 20, 0, 7); c.fill();
  } else if (id === 'plant') {
    c.fillStyle = '#b5652b'; c.beginPath(); c.moveTo(x + 17, b - 20); c.lineTo(x + w - 17, b - 20); c.lineTo(x + w - 21, b - 2); c.lineTo(x + 21, b - 2); c.fill();
    c.fillStyle = '#3fae5f';
    c.beginPath(); c.arc(x + w / 2, b - 32, 9, 0, 7); c.arc(x + w / 2 - 9, b - 26, 7, 0, 7); c.arc(x + w / 2 + 9, b - 26, 7, 0, 7); c.fill();
  } else if (id === 'petbed') {
    c.fillStyle = '#ff9ac5'; c.beginPath(); c.ellipse(x + w / 2, b - 11, 24, 10, 0, 0, 7); c.fill();
    c.fillStyle = '#ffd3e6'; c.beginPath(); c.ellipse(x + w / 2, b - 13, 17, 6, 0, 0, 7); c.fill();
    var pc = petColour5b();
    if (pc) {
      c.fillStyle = pc; c.beginPath(); c.arc(x + w / 2, b - 20, 9, 0, 7); c.fill();
      c.fillStyle = '#222'; c.fillRect(x + w / 2 - 4, b - 22, 2, 2); c.fillRect(x + w / 2 + 2, b - 22, 2, 2);
    } else { c.fillStyle = 'rgba(0,0,0,0.4)'; c.font = 'bold 11px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText('z z', x + w / 2, b - 20); }
  } else if (id === 'chest') {
    c.fillStyle = '#8a5a2b'; c.fillRect(x + 8, b - 26, w - 16, 22);
    c.fillStyle = '#a9773a'; c.beginPath(); c.arc(x + w / 2, b - 26, (w - 16) / 2, Math.PI, 0); c.fill();
    c.fillStyle = '#ffd84a'; c.fillRect(x + w / 2 - 3, b - 28, 6, 8);
  } else if (id === 'easel1' || id === 'easel2' || id === 'easel3') {
    c.strokeStyle = '#6b4a2b'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + 12, b - 2); c.lineTo(x + 20, b - 34); c.moveTo(x + w - 12, b - 2); c.lineTo(x + w - 20, b - 34); c.stroke();
    c.fillStyle = '#fffdf2'; c.fillRect(x + 11, b - 52, w - 22, 36);
    c.strokeStyle = '#6b4a2b'; c.lineWidth = 2; c.strokeRect(x + 11, b - 52, w - 22, 36);
    if (id === 'easel1') {
      if (emblemPainted5b()) drawEmblem5b(c, x + 17, b - 50, 32, m5b().emb.grid);
      else { c.fillStyle = 'rgba(0,0,0,0.3)'; c.font = 'bold 18px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText('?', x + w / 2, b - 28); }
    } else if (id === 'easel2') drawScene5b(c, x + 12, b - 51, w - 24, 34, m5b().scene);
    else drawComicPanel5b(c, x + 12, b - 51, w - 24, 34, m5b().comic.panels[0]);
  } else if (id === 'bookcase') {
    c.fillStyle = '#7a4a1e'; c.fillRect(x + 6, b - 52, w - 12, 50);
    c.fillStyle = '#a9773a'; c.fillRect(x + 9, b - 49, w - 18, 44);
    var cols = ['#e2572b', '#3f8fe0', '#3fae5f', '#ffd84a', '#8f5fe0', '#ff7fd0'];
    for (var s = 0; s < 3; s++) for (var k = 0; k < 5; k++) { c.fillStyle = cols[(k + s * 2) % 6]; c.fillRect(x + 11 + k * 7, b - 47 + s * 14, 6, 11); }
  } else if (id === 'tank') {
    c.fillStyle = '#6b4a2b'; c.fillRect(x + 6, b - 14, w - 12, 12);
    c.fillStyle = '#9fd8ff'; c.fillRect(x + 8, b - 40, w - 16, 26);
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(x + 8, b - 40, w - 16, 26);
    c.fillStyle = '#ff8a2b'; c.beginPath(); c.ellipse(x + 20 + (Math.sin(t * 1.5) + 1) * 8, b - 28, 5, 3, 0, 0, 7); c.fill();
  } else if (id === 'piano') {
    c.fillStyle = '#222'; c.fillRect(x + 3, b - 36, w - 6, 34);
    c.fillStyle = '#fff'; c.fillRect(x + 6, b - 20, w - 12, 14);
    c.fillStyle = '#222'; for (var kk = 0; kk < 5; kk++) c.fillRect(x + 11 + kk * 8, b - 20, 3, 8);
  } else if (id === 'shelf') {
    c.fillStyle = '#7a4a1e'; c.fillRect(x + 4, b - 50, w - 8, 4); c.fillRect(x + 4, b - 30, w - 8, 4); c.fillRect(x + 4, b - 10, w - 8, 4);
    c.fillRect(x + 4, b - 50, 3, 44); c.fillRect(x + w - 7, b - 50, 3, 44);
    var got = BADGES.filter(function (bd) { return META.badges[bd.id]; }).length;
    c.fillStyle = '#ffd84a';
    for (var q = 0; q < Math.min(got, 12); q++) { c.beginPath(); c.arc(x + 13 + (q % 4) * 10, b - 56 + 6 + Math.floor(q / 4) * 20 + 14, 4, 0, 7); c.fill(); }
  }
  c.restore();
}

// The whole inside of the hut: the wall, the floor and the furniture.
function drawHutInside5b(c, hut, grid) {
  var wl = WALLS5B[num5b(hut.wall, 0, WALLS5B.length - 1, 0)], fl = FLOORS5B[num5b(hut.floor, 0, FLOORS5B.length - 1, 0)];
  var i, j;
  c.fillStyle = wl.a; c.fillRect(0, 0, HUT_W5B, HUT_WALL5B);
  c.fillStyle = wl.b;
  if (wl.pat === 1) for (i = 0; i < HUT_W5B; i += 28) c.fillRect(i, 0, 12, HUT_WALL5B);
  if (wl.pat === 2) for (i = 10; i < HUT_W5B; i += 28) for (j = 10; j < HUT_WALL5B; j += 24) { c.beginPath(); c.arc(i, j, 5, 0, 7); c.fill(); }
  if (wl.pat === 3) for (i = 14; i < HUT_W5B; i += 36) for (j = 14; j < HUT_WALL5B; j += 30) { starShape(c, i, j, 7); c.fill(); }
  c.fillStyle = '#6b4a2b'; c.fillRect(0, HUT_WALL5B - 6, HUT_W5B, 6);
  // a window
  c.fillStyle = '#dff1ff'; c.fillRect(HUT_W5B - 80, 14, 50, 40);
  c.strokeStyle = '#6b4a2b'; c.lineWidth = 3; c.strokeRect(HUT_W5B - 80, 14, 50, 40);
  c.beginPath(); c.moveTo(HUT_W5B - 55, 14); c.lineTo(HUT_W5B - 55, 54); c.moveTo(HUT_W5B - 80, 34); c.lineTo(HUT_W5B - 30, 34); c.stroke();
  // the floor
  c.fillStyle = fl.a; c.fillRect(0, HUT_WALL5B, HUT_W5B, HUT_H5B - HUT_WALL5B);
  c.fillStyle = fl.b;
  if (fl.pat === 0) for (j = HUT_WALL5B + 28; j < HUT_H5B; j += 28) c.fillRect(0, j, HUT_W5B, 2);
  if (fl.pat === 1) for (i = 0; i < 8; i++) for (j = 0; j < 3; j++) if ((i + j) % 2) c.fillRect(i * HUT_CELL5B, HUT_WALL5B + j * HUT_CELL5B, HUT_CELL5B, HUT_CELL5B);
  if (fl.pat === 2) { c.fillRect(0, HUT_WALL5B, HUT_W5B, 4); c.fillRect(0, HUT_H5B - 4, HUT_W5B, 4); }
  if (grid) {
    c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 1;
    for (i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * HUT_CELL5B, HUT_WALL5B); c.lineTo(i * HUT_CELL5B, HUT_H5B); c.stroke(); }
    for (j = 0; j <= 3; j++) { c.beginPath(); c.moveTo(0, HUT_WALL5B + j * HUT_CELL5B); c.lineTo(HUT_W5B, HUT_WALL5B + j * HUT_CELL5B); c.stroke(); }
  }
  // furniture, back row first
  var things = hut.items.slice().sort(function (a, b) { return a.r - b.r; });
  things.forEach(function (it) {
    if (furnById5b(it.id)) drawFurn5b(c, it.id, num5b(it.c, 0, 7, 0) * HUT_CELL5B, HUT_WALL5B + num5b(it.r, 0, 2, 0) * HUT_CELL5B, HUT_CELL5B);
  });
}

// Makes sure the hut has an inside. A hut you have not built has nothing in it.
function hutData5b() {
  var r = p5b();
  r.hut.items = r.hut.items.filter(function (it) { return it && typeof it.id === 'string' && furnById5b(it.id) && r.own[it.id]; });
  return r.hut;
}

function hutInside5b(sel) {
  if (!p.hut) {
    page5b('Hut inside', [
      el('p', purse() + ' Build your hut first. Then you can put furniture inside.'),
      row([buyCard('Build my hut', 'Hammer, hammer, bonk.', 30, 'coins', function () {
        p.hut = { roof: '#e2572b', flag: '#ffd84a', flowers: false };
        award('builder');
      }, function () { hutInside5b(); })])
    ]);
    return;
  }
  var r = p5b(), hut = hutData5b(), pick = sel || 'bed';
  var cv = mk5b(HUT_W5B, HUT_H5B), c = cv.getContext('2d');
  var note = el('p', 'Pick a thing, then tap a square on the floor. Tap a thing with "Take away" to lift it.');
  function redraw() { drawHutInside5b(c, hut, true); }
  tapCanvas5b(cv, function (x, y) {
    var col = Math.floor(x / HUT_CELL5B), rw = Math.floor((y - HUT_WALL5B) / HUT_CELL5B);
    if (col < 0 || col > 7 || rw < 0 || rw > 2) return;
    var here = hut.items.filter(function (it) { return it.c === col && it.r === rw; })[0];
    if (pick === 'erase') {
      if (here) hut.items.splice(hut.items.indexOf(here), 1);
    } else {
      // one of each thing: moving it picks it up from the old place
      hut.items = hut.items.filter(function (it) { return it.id !== pick && it !== here; });
      hut.items.push({ id: pick, c: col, r: rw });
    }
    hut.items.length >= 6 && award('cozyhome');
    madeSomething5b(); saveMeta();
    note.textContent = hut.items.length + ' things in your hut.';
    redraw();
  });
  var ids = FURN5B.filter(function (f) { return r.own[f.id]; });
  var tools = ids.map(function (f) {
    return button(f.name, 'pick' + (pick === f.id ? ' on' : ''), function () { hutInside5b(f.id); });
  });
  tools.push(button('Take away', 'pick' + (pick === 'erase' ? ' on' : ''), function () { hutInside5b('erase'); }));
  tools.forEach(function (b) { b.style.fontSize = '13px'; b.style.padding = '5px 9px'; });
  page5b(hero.name + "'s hut inside", [cv, note, row(tools)], null, [button('Walls and floor', '', paintHut5b), button('Furniture shop', '', function () { shop5b(); })]);
  redraw();
}

function paintHut5b() {
  var hut = hutData5b(), cv = mk5b(HUT_W5B, HUT_H5B, 320), c = cv.getContext('2d');
  function set(field, i) { hut[field] = i; saveMeta(); madeSomething5b(); paintHut5b(); }
  page5b('Walls and floor', [
    cv,
    choice5b('Walls', WALLS5B.map(function (w) { return w.n; }).slice(0, 3), hut.wall < 3 ? hut.wall : -1, function (i) { set('wall', i); }),
    choice5b('', WALLS5B.map(function (w) { return w.n; }).slice(3), hut.wall >= 3 ? hut.wall - 3 : -1, function (i) { set('wall', i + 3); }),
    choice5b('Floor', FLOORS5B.map(function (w) { return w.n; }).slice(0, 3), hut.floor < 3 ? hut.floor : -1, function (i) { set('floor', i); }),
    choice5b('', FLOORS5B.map(function (w) { return w.n; }).slice(3), hut.floor >= 3 ? hut.floor - 3 : -1, function (i) { set('floor', i + 3); })
  ], function () { hutInside5b(); });
  drawHutInside5b(c, hut, false);
}

// The furniture shop: buy a new thing and it is yours to put in the hut.
function shop5b(msg) {
  var r = p5b();
  var buttons = [];
  FURN5B.forEach(function (f) {
    if (r.own[f.id]) return;
    var b = button(f.name + ' - ' + f.cost + ' coins', 'pick', function () {
      if (p.coins < f.cost) { shop5b('Not enough coins for the ' + f.name.toLowerCase() + ' yet.'); return; }
      p.coins -= f.cost; r.own[f.id] = 1; sfx('build');
      shop5b('You bought a ' + f.name.toLowerCase() + '! Put it in your hut.');
    });
    if (p.coins < f.cost) b.style.opacity = 0.5;
    b.style.fontSize = '14px';
    buttons.push(b);
  });
  page5b('Furniture shop', [
    el('p', purse()),
    el('p', msg || (buttons.length ? 'Pick something for your hut.' : 'You own everything in the shop!')),
    row(buttons),
    row([button('Go to my hut inside', '', function () { hutInside5b(); })])
  ]);
}

// ---------- 45: the tree house with three upgrades ----------

var TREE5B = [
  { name: 'Platform', cost: 40, help: 'Start each fight with a little shield.' },
  { name: 'Walls and roof', cost: 80, help: 'Start each fight a bit faster, too.' },
  { name: 'Flag and slide', cost: 150, help: 'A stronger shield, and 2 coins every fight.' }
];

// The tree house, drawn for its level (0 is just the tree). (x, y) is the bottom of the trunk.
function drawTree5b(c, x, y, level) {
  c.save();
  c.fillStyle = '#7a4a1e'; c.fillRect(x - 8, y - 70, 16, 70);
  c.fillStyle = '#3fae5f';
  c.beginPath(); c.arc(x, y - 92, 36, 0, 7); c.arc(x - 28, y - 74, 24, 0, 7); c.arc(x + 28, y - 74, 24, 0, 7); c.fill();
  if (level >= 1) { c.fillStyle = '#b07a43'; c.fillRect(x - 30, y - 56, 60, 6); c.fillRect(x - 28, y - 50, 3, 14); c.fillRect(x + 25, y - 50, 3, 14); }
  if (level >= 2) {
    c.fillStyle = '#c9a36a'; c.fillRect(x - 24, y - 84, 48, 28);
    c.fillStyle = '#d9482b'; c.beginPath(); c.moveTo(x - 30, y - 84); c.lineTo(x, y - 104); c.lineTo(x + 30, y - 84); c.fill();
    c.fillStyle = '#4a2f1a'; c.fillRect(x - 5, y - 74, 10, 18);
    c.fillStyle = '#dff1ff'; c.fillRect(x + 10, y - 78, 9, 9);
  }
  if (level >= 3) {
    c.strokeStyle = '#4a2f1a'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y - 104); c.lineTo(x, y - 122); c.stroke();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(x, y - 122); c.lineTo(x + 16, y - 117); c.lineTo(x, y - 112); c.fill();
    c.strokeStyle = '#e2572b'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 24, y - 56); c.quadraticCurveTo(x - 50, y - 30, x - 52, y - 2); c.stroke();
  }
  c.restore();
}

function treeScreen5b() {
  var r = p5b();
  var cv = mk5b(240, 150), c = cv.getContext('2d');
  c.fillStyle = '#9ad0ff'; c.fillRect(0, 0, 240, 150);
  c.fillStyle = '#7fbf6f'; c.fillRect(0, 130, 240, 20);
  drawTree5b(c, 120, 134, r.tree);
  var next = TREE5B[r.tree];
  var parts = [
    el('p', 'Tree house level ' + r.tree + ' of 3. ' + (r.tree ? TREE5B[r.tree - 1].help : 'It is just a tree. Build a platform!')),
    cv
  ];
  if (next) parts.push(row([buyCard('Level ' + (r.tree + 1) + ': ' + next.name, next.help, next.cost, 'coins', function () {
    r.tree += 1; sfx('build'); madeSomething5b();
    if (r.tree >= 3) award('treehouse');
  }, treeScreen5b)]));
  else parts.push(el('p', 'It is finished. What a tree house!'));
  page5b('Tree house', [el('p', purse())].concat(parts));
}

// ---------- 48: the pet house ----------

var PETROOF5B = ['#e2572b', '#3f8fe0', '#3fae5f', '#8f5fe0', '#f2c230', '#ff7fd0'];
var PETWALL5B = ['#c9a36a', '#f2e3c2', '#9ab0c8', '#e8c0c0'];
var PETSHAPE5B = ['Kennel', 'Nest', 'Cottage'];
var PETCOSY5B = ['Blanket', 'Food bowl', 'Toy ball'];

// A little house for a pet. (x, y) is the middle of the bottom edge.
function drawPetHouse5b(c, x, y, ph, sc) {
  var s = sc || 1, shape = num5b(ph.shape, 0, 2, 0);
  c.save();
  c.translate(x, y); c.scale(s, s);
  c.fillStyle = PETWALL5B[num5b(ph.wall, 0, 3, 0)];
  if (shape === 1) {
    c.fillStyle = '#b08a4f'; c.beginPath(); c.ellipse(0, -14, 30, 16, 0, 0, 7); c.fill();
    c.fillStyle = '#7a5a2a'; c.beginPath(); c.ellipse(0, -16, 18, 9, 0, 0, 7); c.fill();
    c.fillStyle = PETROOF5B[num5b(ph.roof, 0, 5, 0)]; c.beginPath(); c.arc(0, -28, 6, 0, 7); c.fill();
  } else {
    c.fillRect(-26, -30, 52, 30);
    c.fillStyle = PETROOF5B[num5b(ph.roof, 0, 5, 0)];
    c.beginPath(); c.moveTo(-32, -30); c.lineTo(0, shape === 2 ? -62 : -52); c.lineTo(32, -30); c.fill();
    c.fillStyle = '#3a2410'; c.beginPath(); c.arc(0, -12, 11, Math.PI, 0); c.fillRect(-11, -12, 22, 12); c.fill();
    if (shape === 2) { c.fillStyle = '#dff1ff'; c.fillRect(14, -26, 8, 8); }
  }
  var cosy = ph.cosy instanceof Array ? ph.cosy : [];
  if (cosy[0]) { c.fillStyle = '#ff9ac5'; c.fillRect(-14, -3, 28, 3); }
  if (cosy[1]) { c.fillStyle = '#c0392b'; c.beginPath(); c.ellipse(-34, -3, 8, 3, 0, 0, 7); c.fill(); }
  if (cosy[2]) { c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(36, -5, 5, 0, 7); c.fill(); }
  c.restore();
}

// How many cosy things the pet house has. Each makes your pets bite a little faster.
function cosyCount5b() {
  var ph = m5b().pethouse;
  return ph.made ? ph.cosy.filter(function (v) { return v === true; }).length : 0;
}

function petHouseScreen5b() {
  var ph = m5b().pethouse;
  var box = textBox5b(ph.name, 'Name plate');
  var cv = mk5b(240, 110), c = cv.getContext('2d');
  c.fillStyle = '#9ad08a'; c.fillRect(0, 0, 240, 110);
  drawPetHouse5b(c, 120, 90, ph, 1.5);
  function set(field, v) { ph[field] = v; ph.made = true; saveMeta(); madeSomething5b(); petHouseScreen5b(); }
  function cosy(i) { var cs = ph.cosy.slice(); cs[i] = !cs[i]; set('cosy', cs); }
  page5b('Pet house', [
    el('p', 'Build a home for your pet. Cosy things help pets in fights: each one makes your pet bite a bit faster.'),
    cv,
    choice5b('House', PETSHAPE5B, num5b(ph.shape, 0, 2, 0), function (i) { set('shape', i); }),
    row([el('label', 'Roof')].concat(dots5b(PETROOF5B, ph.roof, function (i) { set('roof', i); }), [el('label', 'Walls')], dots5b(PETWALL5B, ph.wall, function (i) { set('wall', i); }))),
    row(PETCOSY5B.map(function (n, i) { return button(n, 'pick' + (ph.cosy[i] ? ' on' : ''), function () { cosy(i); }); })),
    row([el('label', 'Plate'), box, button('Save name', '', function () { set('name', box.value.trim().slice(0, 14)); })])
  ]);
}

// ---------- 40: the flower bed designer ----------

var FLOWERS5B = ['Daisy', 'Tulip', 'Sunflower', 'Bluebell', 'Rose', 'Clover'];
var FLOWER_COL5B = ['#ffffff', '#e2572b', '#ffd84a', '#3f8fe0', '#ff7fd0', '#3fae5f'];

// One flower. (x, y) is where the stem meets the ground. s is how big.
function drawFlower5b(c, kind, x, y, s) {
  c.save();
  c.strokeStyle = '#2f8f4f'; c.lineWidth = Math.max(1, s * 0.1); c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 0.7); c.stroke();
  var col = FLOWER_COL5B[kind % FLOWER_COL5B.length], hx = x, hy = y - s * 0.8;
  c.fillStyle = col;
  if (kind === 0 || kind === 2 || kind === 4) {
    for (var i = 0; i < 6; i++) { c.beginPath(); c.arc(hx + Math.cos(i * 1.047) * s * 0.28, hy + Math.sin(i * 1.047) * s * 0.28, s * 0.2, 0, 7); c.fill(); }
    c.fillStyle = kind === 2 ? '#7a4a1e' : '#ffd84a'; c.beginPath(); c.arc(hx, hy, s * 0.17, 0, 7); c.fill();
  } else if (kind === 1) {
    c.beginPath(); c.moveTo(hx - s * 0.25, hy - s * 0.3); c.lineTo(hx, hy - s * 0.05); c.lineTo(hx + s * 0.25, hy - s * 0.3); c.lineTo(hx + s * 0.2, hy + s * 0.2); c.lineTo(hx - s * 0.2, hy + s * 0.2); c.fill();
  } else if (kind === 3) {
    c.beginPath(); c.arc(hx, hy, s * 0.22, Math.PI, 0); c.lineTo(hx + s * 0.25, hy + s * 0.2); c.lineTo(hx - s * 0.25, hy + s * 0.2); c.fill();
  } else {
    for (var j = 0; j < 3; j++) { c.beginPath(); c.arc(hx + (j - 1) * s * 0.24, hy + (j === 1 ? -s * 0.1 : s * 0.05), s * 0.2, 0, 7); c.fill(); }
  }
  c.restore();
}

// The whole bed: brown earth and its flowers. (x, y) is the top left, cw is the width of one square.
function drawBed5b(c, x, y, cw, cells) {
  c.fillStyle = '#7a4a1e'; roundBox(c, x - 3, y - 3, cw * 6 + 6, cw * 3 + 6, 6); c.fill();
  c.fillStyle = '#9a6a3a'; c.fillRect(x, y, cw * 6, cw * 3);
  cells.forEach(function (v, i) {
    if (typeof v === 'number' && v >= 0) drawFlower5b(c, v, x + (i % 6) * cw + cw / 2, y + Math.floor(i / 6) * cw + cw * 0.9, cw * 0.8);
  });
}

function flowerCount5b() {
  var n = 0;
  m5b().bed.cells.forEach(function (v) { if (typeof v === 'number' && v >= 0) n += 1; });
  return n;
}

function bedScreen5b(sel) {
  var b = m5b().bed, r = p5b(), pick = sel === undefined ? 0 : sel;
  var cv = mk5b(252, 126), c = cv.getContext('2d');
  var note = el('p', 'Pick a flower, then tap the bed. ' + flowerCount5b() + ' flowers so far.');
  function redraw() {
    c.fillStyle = '#9ad08a'; c.fillRect(0, 0, 252, 126);
    drawBed5b(c, 0, 0, 42, b.cells);
  }
  tapCanvas5b(cv, function (x, y) {
    var col = Math.floor(x / 42), rw = Math.floor(y / 42);
    if (col < 0 || col > 5 || rw < 0 || rw > 2) return;
    b.cells[rw * 6 + col] = pick >= 6 ? -1 : pick;
    b.made = true; saveMeta(); madeSomething5b();
    note.textContent = 'Pick a flower, then tap the bed. ' + flowerCount5b() + ' flowers so far.';
    redraw();
  }, true);
  var canPick = flowerCount5b() > 0 && (p.fights || 0) > r.bouq;
  page5b('Flower bed', [
    note, cv,
    row(FLOWERS5B.map(function (n, i) { return button(n, 'pick' + (pick === i ? ' on' : ''), function () { bedScreen5b(i); }); }).concat([button('Rub out', 'pick' + (pick >= 6 ? ' on' : ''), function () { bedScreen5b(6); })])),
    row([button(canPick ? 'Pick a bunch' : 'Flowers grow back after a fight', canPick ? '' : 'pick', function () {
      if (!canPick) return;
      var coins = Math.min(9, Math.ceil(flowerCount5b() / 2));
      p.coins += coins; r.bouq = p.fights || 0;
      toast('You pick a bunch of flowers and sell them for ' + coins + ' coins!');
      bedScreen5b(pick);
    })])
  ]);
  redraw();
}

// ---------- 41: a snowman or a sandcastle ----------

var SNOWHAT5B = ['No hat', 'Top hat', 'Cone hat', 'Beanie'];
var SNOWNOSE5B = ['Carrot', 'Coal', 'Button'];
var SANDTOWER5B = ['One tower', 'Two towers', 'Three towers'];
var SANDDECO5B = ['Plain', 'Shells', 'Moat'];

// (x, y) is the middle of the bottom. s is how big (1 is about 70 tall).
function drawSnow5b(c, x, y, s, d) {
  c.save();
  c.translate(x, y); c.scale(s, s);
  if (d.kind === 1) {
    var towers = num5b(d.a, 0, 2, 0) + 1;
    c.fillStyle = '#e8cf85';
    c.beginPath(); c.moveTo(-34, 0); c.lineTo(-26, -26); c.lineTo(26, -26); c.lineTo(34, 0); c.fill();
    var spots = towers === 1 ? [0] : towers === 2 ? [-16, 16] : [-22, 0, 22];
    spots.forEach(function (sx, i) {
      var tall = 24 + (i % 2 === 0 ? 8 : 0);
      c.fillStyle = '#dcbf6f'; c.fillRect(sx - 8, -26 - tall, 16, tall);
      c.fillStyle = '#e8cf85'; c.fillRect(sx - 8, -30 - tall, 5, 5); c.fillRect(sx - 2, -30 - tall, 5, 5); c.fillRect(sx + 4, -30 - tall, 5, 5);
    });
    c.strokeStyle = '#6b4a2b'; c.lineWidth = 2; c.beginPath(); c.moveTo(spots[0], -62); c.lineTo(spots[0], -78); c.stroke();
    c.fillStyle = PAL5B[num5b(d.b, 0, 7, 2)]; c.beginPath(); c.moveTo(spots[0], -78); c.lineTo(spots[0] + 13, -73); c.lineTo(spots[0], -68); c.fill();
    c.fillStyle = '#3a2410'; c.beginPath(); c.arc(0, -4, 6, Math.PI, 0); c.fill();
    var deco = num5b(d.c, 0, 2, 0);
    if (deco === 1) { c.fillStyle = '#fff'; c.beginPath(); c.arc(-24, -8, 3, 0, 7); c.arc(22, -12, 3, 0, 7); c.arc(10, -6, 3, 0, 7); c.fill(); }
    if (deco === 2) { c.strokeStyle = '#4aa0e0'; c.lineWidth = 4; c.beginPath(); c.moveTo(-44, 5); c.quadraticCurveTo(0, 14, 44, 5); c.stroke(); }
  } else {
    c.fillStyle = '#fff';
    c.strokeStyle = '#c9d6e4'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(0, -16, 17, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, -42, 13, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, -63, 9, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = '#6b4a2b'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-12, -42); c.lineTo(-30, -52); c.moveTo(12, -42); c.lineTo(30, -52); c.stroke();
    c.fillStyle = PAL5B[num5b(d.b, 0, 7, 2)];
    c.fillRect(-10, -55, 20, 4); c.fillRect(2, -54, 5, 14);
    c.fillStyle = '#222'; c.fillRect(-4, -66, 2, 2); c.fillRect(2, -66, 2, 2);
    var nose = num5b(d.c, 0, 2, 0);
    if (nose === 0) { c.fillStyle = '#ff8a2b'; c.beginPath(); c.moveTo(0, -63); c.lineTo(9, -61); c.lineTo(0, -59); c.fill(); }
    else if (nose === 1) { c.fillStyle = '#222'; c.beginPath(); c.arc(0, -62, 2, 0, 7); c.fill(); }
    else { c.fillStyle = '#ff7fd0'; c.beginPath(); c.arc(0, -62, 3, 0, 7); c.fill(); }
    c.fillStyle = '#222'; c.beginPath(); c.arc(0, -28, 2, 0, 7); c.arc(0, -18, 2, 0, 7); c.fill();
    var hat = num5b(d.a, 0, 3, 0);
    if (hat === 1) { c.fillStyle = '#222'; c.fillRect(-10, -80, 20, 14); c.fillRect(-14, -69, 28, 4); }
    if (hat === 2) { c.fillStyle = '#e2572b'; c.beginPath(); c.moveTo(-10, -69); c.lineTo(0, -90); c.lineTo(10, -69); c.fill(); }
    if (hat === 3) { c.fillStyle = '#3f8fe0'; c.beginPath(); c.arc(0, -68, 10, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -79, 3, 0, 7); c.fill(); }
  }
  c.restore();
}

function snowScreen5b() {
  var d = m5b().snow;
  var cv = mk5b(220, 120), c = cv.getContext('2d');
  c.fillStyle = d.kind === 1 ? '#9ad0ff' : '#cfe3f5'; c.fillRect(0, 0, 220, 120);
  c.fillStyle = d.kind === 1 ? '#ead9a0' : '#ffffff'; c.fillRect(0, 100, 220, 20);
  drawSnow5b(c, 110, 108, 1.2, d);
  function set(field, v) { d[field] = v; d.made = true; saveMeta(); madeSomething5b(); snowScreen5b(); }
  var kindRow = choice5b('Make a', ['Snowman', 'Sandcastle'], d.kind, function (i) { set('kind', i); });
  var rows = d.kind === 1 ? [
    choice5b('Towers', SANDTOWER5B, num5b(d.a, 0, 2, 0), function (i) { set('a', i); }),
    choice5b('Extra', SANDDECO5B, num5b(d.c, 0, 2, 0), function (i) { set('c', i); }),
    row([el('label', 'Flag')].concat(dots5b(PAL5B, d.b, function (i) { set('b', i); })))
  ] : [
    choice5b('Hat', SNOWHAT5B, num5b(d.a, 0, 3, 0), function (i) { set('a', i); }),
    choice5b('Nose', SNOWNOSE5B, num5b(d.c, 0, 2, 0), function (i) { set('c', i); }),
    row([el('label', 'Scarf')].concat(dots5b(PAL5B, d.b, function (i) { set('b', i); })))
  ];
  page5b('Snow and sand', [cv, kindRow].concat(rows));
}

// ---------- hidden entries: the made power and the made weapon live in POWERS and WEAPONS ----------
// They are "not enumerable", so the old reward screens and the weapon gift never offer them by mistake.

function hidden5b(obj, key, val) {
  Object.defineProperty(obj, key, { value: val, enumerable: false, writable: true, configurable: true });
}

// ---------- 33: make your own power ----------

var ELEMS5B = [
  { n: 'Fire', col: '#ff6a2b', help: 'sets monsters alight' }, { n: 'Ice', col: '#8fd3f4', help: 'freezes monsters for a moment' },
  { n: 'Wind', col: '#d9f2ff', help: 'blows monsters far away' }, { n: 'Earth', col: '#c9a36a', help: 'slows monsters down' },
  { n: 'Light', col: '#fff36a', help: 'heals you a little' }
];
var POWSHAPES5B = [
  { n: 'Ring', cool: 6, help: 'a ring all around you' }, { n: 'Fan', cool: 5, help: 'five shots in front of you' },
  { n: 'Rain', cool: 8, help: 'falls on the closest monsters' }, { n: 'Bubble', cool: 10, help: 'a shield bubble round you' }
];

function powerName5b() {
  var d = m5b().pow;
  var typed = typeof d.name === 'string' ? d.name.trim().slice(0, 14) : '';
  return typed || at5b(ELEMS5B, d.el).n + ' ' + at5b(POWSHAPES5B, d.shape).n;
}

// Puts the made power into the POWERS list, so the game can find its name, help and cooldown.
function applyPower5b() {
  var d = m5b().pow, e = at5b(ELEMS5B, d.el), s = at5b(POWSHAPES5B, d.shape);
  hidden5b(POWERS, 'made', { cooldown: s.cool, name: powerName5b(), help: 'Your own power: ' + s.help + ' that ' + e.help + '.' });
}

// What the element does to one monster.
function elemHit5b(m, el, dmg) {
  if (monsters.indexOf(m) < 0) return;
  var push = el === 2 ? 800 : 220;
  hurtMonster(m, dmg, push);
  if (monsters.indexOf(m) < 0) return;
  if (el === 0) m.burn = Math.max(m.burn || 0, 3);
  if (el === 1) m.frozen = Math.max(m.frozen || 0, 1.6);
  if (el === 3) m.frozen = Math.max(m.frozen || 0, 0.8);
}

// Shots from the Fan carry the element with them.
var oldShotHit5b = shotHit;
shotHit = function (s, m) {
  oldShotHit5b(s, m);
  if (s.el5b === undefined) return;
  if (s.el5b === 0) m.burn = Math.max(m.burn || 0, 3);
  if (s.el5b === 1) m.frozen = Math.max(m.frozen || 0, 1.6);
  if (s.el5b === 3) m.frozen = Math.max(m.frozen || 0, 0.8);
};

// Doing the made power. lv is its level (1 to 3).
function madePower5b(lv) {
  var d = m5b().pow, el = num5b(d.el, 0, 4, 0), shape = num5b(d.shape, 0, 3, 0), col = ELEMS5B[el].col, dmg = 2 + lv;
  if (shape === 0) {
    var reach = 110 + lv * 30;
    effects.push({ type: 'ring', x: p.x, y: p.y, r: 20, max: reach, life: 0.4, color: col });
    monsters.slice().forEach(function (m) { if (dist(m, p) < reach + m.r) elemHit5b(m, el, dmg); });
  } else if (shape === 1) {
    for (var k = -2; k <= 2; k++) {
      var a = p.facing + k * 0.28;
      var s = { x: p.x, y: p.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: 7, dmg: dmg, el5b: el };
      if (el === 0) s.fire = true;
      if (el === 1) s.ice = true;
      shots.push(s);
    }
  } else if (shape === 2) {
    monsters.slice().sort(function (a, b) { return dist(a, p) - dist(b, p); }).slice(0, 2 + lv * 2).forEach(function (m) {
      effects.push({ type: 'zap', x: m.x, y: m.y, life: 0.25 });
      effects.push({ type: 'ring', x: m.x, y: m.y, r: 6, max: 34, life: 0.3, color: col });
      elemHit5b(m, el, dmg - 1);
    });
  } else {
    p.shield = Math.max(p.shield, 2 + lv * 2);
    p.hp = Math.min(p.maxHp, p.hp + 1);
    effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 70, life: 0.5, color: col });
    monsters.slice().forEach(function (m) { if (dist(m, p) < 70 + m.r) elemHit5b(m, el, 1); });
  }
  if (el === 4 && shape !== 3) p.hp = Math.min(p.maxHp, p.hp + 1);
  beep(520 + el * 90, 0.12);
}

var oldDoPower5b = doPower;
doPower = function (id, lv) {
  if (id === 'made') { madePower5b(lv); return; }
  oldDoPower5b(id, lv);
};

function powerScreen5b() {
  var d = m5b().pow;
  var box = textBox5b(d.name, powerName5b());
  var have = p.powers.indexOf('made') >= 0;
  var elIdx = num5b(d.el, 0, 4, 0);
  function set(field, v) { d[field] = v; d.made = true; saveMeta(); madeSomething5b(); applyPower5b(); powerScreen5b(); }
  var cv = mk5b(240, 80), c = cv.getContext('2d');
  c.fillStyle = '#2d2a48'; c.fillRect(0, 0, 240, 80);
  for (var i = 0; i < 12; i++) {
    var a = i / 12 * 6.283, rr = 20 + (i % 3) * 8;
    c.fillStyle = ELEMS5B[elIdx].col; c.beginPath(); c.arc(60 + Math.cos(a) * rr, 40 + Math.sin(a) * rr, 5, 0, 7); c.fill();
  }
  c.fillStyle = '#fff'; c.font = 'bold 18px Trebuchet MS, sans-serif'; c.textAlign = 'left';
  c.fillText(powerName5b(), 110, 46, 120);
  applyPower5b();
  page5b('Power maker', [
    cv,
    choice5b('Element', ELEMS5B.map(function (e) { return e.n; }), elIdx, function (i) { set('el', i); }),
    choice5b('Shape', POWSHAPES5B.map(function (s) { return s.n; }), num5b(d.shape, 0, 3, 0), function (i) { set('shape', i); }),
    row([el('label', 'Name'), box, button('Save name', '', function () { d.name = box.value.trim().slice(0, 14); set('name', d.name); })]),
    row([
      button(have ? 'Take it off my power bar' : 'Put it on my power bar', 'big', function () {
        if (!d.made) { d.made = true; saveMeta(); }
        applyPower5b();
        if (have) p.powers = p.powers.filter(function (id) { return id !== 'made'; });
        else p.powers.push('made');
        buildPowerBar(); madeSomething5b();
        toast(have ? 'Power put away.' : 'New power: ' + powerName5b() + '!');
        powerScreen5b();
      })
    ])
  ]);
}

// ---------- 34: make your own weapon ----------

var BLADES5B = [
  { n: 'Short blade', reach: 50, arc: 1.3, wait: 0.26, bonus: 0, help: 'quick little jabs' },
  { n: 'Long blade', reach: 84, arc: 1.0, wait: 0.44, bonus: 0, help: 'reaches far' },
  { n: 'Wide blade', reach: 62, arc: 2.3, wait: 0.5, bonus: 0, help: 'swings wide' },
  { n: 'Zigzag blade', reach: 70, arc: 1.1, wait: 0.38, bonus: 0, help: 'a zappy zigzag' }
];
var HANDLES5B = [
  { n: 'Plain', reach: 0, wait: 0, push: 0, bonus: 0 }, { n: 'Long handle', reach: 12, wait: 0.04, push: 0, bonus: 0 },
  { n: 'Spiky handle', reach: 0, wait: 0.08, push: 0, bonus: 1 }, { n: 'Springy handle', reach: 0, wait: 0, push: 260, bonus: 0 }
];

function weaponName5b() {
  var d = m5b().wpn;
  var typed = typeof d.name === 'string' ? d.name.trim().slice(0, 14) : '';
  return typed || 'My ' + at5b(BLADES5B, d.blade).n.split(' ')[0].toLowerCase() + ' sword';
}

// Puts the made weapon into the WEAPONS list.
function applyWeapon5b() {
  var d = m5b().wpn, b = at5b(BLADES5B, d.blade), h = at5b(HANDLES5B, d.handle);
  hidden5b(WEAPONS, 'made', {
    name: weaponName5b(), help: 'Your own weapon: a ' + b.help + '.',
    reach: b.reach + h.reach, arc: b.arc, bonus: b.bonus + h.bonus, wait: b.wait + h.wait, push: 260 + h.push
  });
}

// The made weapon, drawn in the hero's hand. The same helper idea as the old drawWeapon.
function drawMade5b(c, a, swing) {
  var d = m5b().wpn, b = num5b(d.blade, 0, 3, 0), h = num5b(d.handle, 0, 3, 0);
  var hx = Math.cos(a), hy = Math.sin(a), col = bladeColour(PAL5B[num5b(d.col, 0, 7, 0)]);
  var gripEnd = h === 1 ? 24 : 17;
  function line(from, to, color, width) {
    c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round';
    c.beginPath(); c.moveTo(hx * from, 6 + hy * from); c.lineTo(hx * to, 6 + hy * to); c.stroke();
  }
  line(8, gripEnd, '#8a5a2b', 5);
  if (h === 2) { c.fillStyle = '#d9dde6'; c.beginPath(); c.arc(hx * 14 - hy * 5, 6 + hy * 14 + hx * 5, 2.5, 0, 7); c.arc(hx * 14 + hy * 5, 6 + hy * 14 - hx * 5, 2.5, 0, 7); c.fill(); }
  if (h === 3) { c.strokeStyle = '#d9482b'; c.lineWidth = 2; c.beginPath(); for (var s = 0; s < 4; s++) c.lineTo(hx * (9 + s * 4) - hy * (s % 2 ? 3 : -3), 6 + hy * (9 + s * 4) + hx * (s % 2 ? 3 : -3)); c.stroke(); }
  line(gripEnd - 2, gripEnd + 1, '#555f70', 9);
  if (b === 0) line(gripEnd, gripEnd + 30, col, 5);
  else if (b === 1) line(gripEnd, gripEnd + 56, col, 5);
  else if (b === 2) {
    c.save(); c.translate(hx * (gripEnd + 20), 6 + hy * (gripEnd + 20)); c.rotate(a);
    c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 24, 11, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1.5; c.stroke();
    c.restore();
  } else {
    c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(hx * gripEnd, 6 + hy * gripEnd);
    for (var z = 1; z <= 5; z++) {
      var far = gripEnd + z * 10, side = z % 2 ? 6 : -6;
      c.lineTo(hx * far - hy * side, 6 + hy * far + hx * side);
    }
    c.stroke();
  }
  if (swing > 0) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.arc(hx * (gripEnd + 28), 6 + hy * (gripEnd + 28), 5, 0, 7); c.fill(); }
}

var oldDrawWeapon5b = drawWeapon;
drawWeapon = function (c, weapon, a, swing) {
  if (weapon !== 'made') { oldDrawWeapon5b(c, weapon, a, swing); return; }
  c.save();
  if (weaponGlow) { c.shadowColor = '#fff36a'; c.shadowBlur = 14; }
  drawMade5b(c, a, swing);
  c.restore();
};

// A zigzag blade crackles when you swing it.
var oldSwingSword5b = swingSword;
swingSword = function (h) {
  var before = h.swingCool;
  oldSwingSword5b(h);
  if (p && p.weapon === 'made' && m5b().wpn.blade === 3 && h.swingCool > 0 && !(before > 0)) {
    monsters.forEach(function (m) { if (dist(m, h) < 90 + m.r) effects.push({ type: 'zap', x: m.x, y: m.y, life: 0.15 }); });
  }
};

function weaponScreen5b() {
  var d = m5b().wpn, r = p5b();
  var box = textBox5b(d.name, weaponName5b());
  var holding = p.weapon === 'made';
  function set(field, v) { d[field] = v; d.made = true; saveMeta(); madeSomething5b(); applyWeapon5b(); if (holding) p.weaponName = weaponName5b(); weaponScreen5b(); }
  applyWeapon5b();
  var cv = mk5b(240, 110), c = cv.getContext('2d');
  c.fillStyle = '#9ad08a'; c.fillRect(0, 0, 240, 110);
  drawHero(c, 70, 62, hero, 0.3, 0, 1.7, 0, 'made');
  var w = WEAPONS.made;
  c.fillStyle = 'rgba(0,0,0,0.65)'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'left';
  c.fillText('Reach ' + Math.round(w.reach), 150, 40); c.fillText('Speed ' + (w.wait < 0.3 ? 'fast' : w.wait < 0.46 ? 'medium' : 'slow'), 150, 58);
  c.fillText('Hits +' + (w.bonus + p.sword), 150, 76);
  page5b('Weapon maker', [
    cv,
    choice5b('Blade', BLADES5B.map(function (b) { return b.n.split(' ')[0]; }), num5b(d.blade, 0, 3, 0), function (i) { set('blade', i); }),
    choice5b('Handle', HANDLES5B.map(function (b) { return b.n.split(' ')[0]; }), num5b(d.handle, 0, 3, 0), function (i) { set('handle', i); }),
    row([el('label', 'Colour')].concat(dots5b(PAL5B, d.col, function (i) { set('col', i); }))),
    row([el('label', 'Name'), box, button('Save name', '', function () { d.name = box.value.trim().slice(0, 14); set('name', d.name); })]),
    row([button(holding ? 'Put it away' : 'Hold my weapon', 'big', function () {
      if (!d.made) { d.made = true; saveMeta(); }
      applyWeapon5b();
      if (holding) {
        p.weapon = r.prevW && WEAPONS[r.prevW] ? r.prevW : 'sword';
        p.weaponName = r.prevWN || '';
      } else {
        r.prevW = p.weapon; r.prevWN = p.weaponName || '';
        p.weapon = 'made'; p.weaponName = weaponName5b(); p.pickedWeapon = true;
      }
      madeSomething5b();
      toast(holding ? 'Weapon put away.' : 'You hold your own weapon!');
      weaponScreen5b();
    })])
  ]);
}

// ---------- 35: make your own myth world ----------

var WGROUNDS5B = [
  { n: 'Meadow', c: '#6fbf5f', dark: false }, { n: 'Desert', c: '#ead9a0', dark: false }, { n: 'Snow', c: '#dfe9f2', dark: false },
  { n: 'Lava', c: '#6a3a30', dark: true }, { n: 'Night', c: '#3a2a4a', dark: true }, { n: 'Sea', c: '#2f6f9f', dark: true }
];
var MONNAMES5B = ['Blobby', 'Zorp', 'Fluffo', 'Gloop', 'Snorf', 'Wibble', 'Bumbo', 'Pickle', 'Noodle', 'Boing'];
var GODNAMES5B = ['Zimba', 'Lumo', 'Quillo', 'Moona', 'Sunnu', 'Pogo', 'Tallulah', 'Fenn'];
var WWAVES5B = [{ small: 5 }, { small: 3, mid: 3 }, { mid: 3, big: 1, mini: 1 }];

function worldName5b() {
  var w = m5b().world;
  return (typeof w.name === 'string' && w.name.trim().slice(0, 14)) || 'My world';
}
function worldMon5b(i) {
  var w = m5b().world, v = w.mons[i];
  return (typeof v === 'string' && v.trim().slice(0, 14)) || ['Blobby', 'Zorp', 'Big Boss'][i];
}
function worldGod5b(i) {
  var w = m5b().world, v = w.gods[i];
  return (typeof v === 'string' && v.trim().slice(0, 14)) || ['Zimba', 'Lumo'][i];
}

// Gives each monster in the made world the name you picked.
var oldAfterSpawn5b = afterSpawn;
afterSpawn = function (m) {
  oldAfterSpawn5b(m);
  if (!place || place.id !== 'myworld' || !m.look) return;
  var i = m.kind === 'small' ? 0 : m.kind === 'mini' ? 2 : 1;
  if (m.kind !== 'small' && m.kind !== 'mid' && m.kind !== 'big' && m.kind !== 'mini') return;
  var look = {};
  for (var k in m.look) look[k] = m.look[k];
  look.name = worldMon5b(i);
  m.look = look;
  m.world5b = true;
};

// A little name tag above each monster in the made world.
var oldDrawMonster5b = drawMonster;
drawMonster = function (m) {
  oldDrawMonster5b(m);
  if (!m.world5b || !m.look) return;
  var c = ctx;
  c.save();
  c.font = 'bold 12px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillStyle = 'rgba(255,255,255,0.85)';
  var w = c.measureText(m.look.name).width + 8;
  roundBox(c, m.x - w / 2, m.y - m.r - 22, w, 16, 5); c.fill();
  c.fillStyle = '#222'; c.fillText(m.look.name, m.x, m.y - m.r - 10);
  c.restore();
};

// The made world as a place you can play: waves of your own monsters, with your two gods helping.
function playWorld5b() {
  var w = m5b().world, g = WGROUNDS5B[num5b(w.ground, 0, 5, 0)], size = num5b(w.size, 1, 3, 1);
  var pl = {
    id: 'myworld', name: worldName5b(), ground: g.c, custom: true, lightText: g.dark, wave: WWAVES5B[0],
    story: worldName5b() + ' is your own world. ' + worldMon5b(0) + ' and ' + worldMon5b(1) + ' live here. ' + worldGod5b(0) + ' and ' + worldGod5b(1) + ' will help you.',
    setup: function () {
      this.stage = 0; this.t = 0; this.healed = false;
      p.shield = Math.max(p.shield, 5);
      toast(worldGod5b(0) + ' keeps you safe!');
    },
    tick: function (dt) {
      if (queue.length || monsters.length) {
        this.t += dt;
        if (!this.healed && this.t > 15) { this.healed = true; p.hp = Math.min(p.maxHp, p.hp + 1); toast(worldGod5b(1) + ' heals you a little!'); }
        return false;
      }
      if (this.stage < size - 1) {
        this.stage += 1;
        fillQueue(WWAVES5B[this.stage]);
        toast('Wave ' + (this.stage + 1) + ' of ' + size + '!');
        return true;
      }
      return false;
    }
  };
  modeIntro(pl, function () { worldScreen5b(); }, function () { startPlace(pl); });
}

function worldScreen5b() {
  var w = m5b().world;
  var boxes = [textBox5b(w.name, 'World name'), textBox5b(w.mons[0], 'Blobby'), textBox5b(w.mons[1], 'Zorp'), textBox5b(w.mons[2], 'Big Boss'), textBox5b(w.gods[0], 'Zimba'), textBox5b(w.gods[1], 'Lumo')];
  boxes.forEach(function (b) { b.style.width = '120px'; b.style.fontSize = '16px'; });
  function save() {
    w.name = boxes[0].value.trim().slice(0, 14);
    w.mons = [boxes[1].value.trim().slice(0, 14), boxes[2].value.trim().slice(0, 14), boxes[3].value.trim().slice(0, 14)];
    w.gods = [boxes[4].value.trim().slice(0, 14), boxes[5].value.trim().slice(0, 14)];
    w.made = true; saveMeta(); madeSomething5b();
  }
  var cv = mk5b(240, 60), c = cv.getContext('2d');
  var g = WGROUNDS5B[num5b(w.ground, 0, 5, 0)];
  c.fillStyle = g.c; c.fillRect(0, 0, 240, 60);
  c.fillStyle = g.dark ? '#fff' : '#222'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText(worldName5b(), 120, 24, 220);
  c.font = '13px Trebuchet MS, sans-serif';
  c.fillText(worldMon5b(0) + ', ' + worldMon5b(1) + ', ' + worldMon5b(2), 120, 46, 220);
  page5b('World maker', [
    el('p', 'Make up silly names for your own world. No real names, please!'),
    cv,
    row([el('label', 'World'), boxes[0], el('label', 'Ground')].concat(dots5b(WGROUNDS5B.map(function (x) { return x.c; }), num5b(w.ground, 0, 5, 0), function (i) { save(); w.ground = i; saveMeta(); worldScreen5b(); }))),
    row([el('label', 'Monsters'), boxes[1], boxes[2], boxes[3]]),
    row([el('label', 'Gods'), boxes[4], boxes[5], el('label', 'Waves'), button('1', 'pick' + (w.size === 1 ? ' on' : ''), function () { save(); w.size = 1; saveMeta(); worldScreen5b(); }),
      button('2', 'pick' + (w.size === 2 ? ' on' : ''), function () { save(); w.size = 2; saveMeta(); worldScreen5b(); }),
      button('3', 'pick' + (w.size === 3 ? ' on' : ''), function () { save(); w.size = 3; saveMeta(); worldScreen5b(); })]),
    row([
      button('Surprise names', '', function () {
        var m = shuffle(MONNAMES5B.slice()), gd = shuffle(GODNAMES5B.slice());
        w.mons = [m[0], m[1], m[2]]; w.gods = [gd[0], gd[1]]; w.made = true; saveMeta(); madeSomething5b(); worldScreen5b();
      }),
      button('Save and play!', 'big', function () { save(); playWorld5b(); })
    ])
  ]);
}

// ---------- 36: the tune maker ----------

var NOTES5B = [659, 587, 523, 440, 392, 330, 294, 262];   // top row is the highest note
var NOTENAMES5B = ['E', 'D', 'C', 'A', 'G', 'E', 'D', 'C'];
var TEMPOS5B = [0.55, 0.36, 0.22];
var TEMPONAMES5B = ['Slow', 'Medium', 'Fast'];

function tuneEmpty5b() {
  return !m5b().tune.steps.some(function (v) { return typeof v === 'number' && v >= 0; });
}

// Plays the tune once, as a little preview.
function playTunePreview5b() {
  var t = m5b().tune, tempo = TEMPOS5B[num5b(t.tempo, 0, 2, 1)];
  t.steps.forEach(function (v, i) {
    if (typeof v === 'number' && v >= 0 && v < 8) tone3d(NOTES5B[v], tempo * 0.9, i * tempo, 'triangle', 0.05);
  });
}

// Is my tune the one that should play at camp right now? (Only when the Music setting is on.)
function tuneActive5b() {
  var t = m5b().tune;
  return !!(t.made && t.camp && !tuneEmpty5b() && inCamp && setting('music') && volume3d() > 0);
}

var tuneNow5b = { i: 0, next: 0 };

// Plays the next step of my tune at camp.
function tuneTick5b() {
  if (clock < tuneNow5b.next) return;
  var t = m5b().tune, tempo = TEMPOS5B[num5b(t.tempo, 0, 2, 1)], v = t.steps[tuneNow5b.i % 8];
  if (typeof v === 'number' && v >= 0 && v < 8) tone3d(NOTES5B[v], tempo * 0.9, 0, 'triangle', 0.025);
  tuneNow5b.next = clock + tempo;
  tuneNow5b.i = (tuneNow5b.i + 1) % 8;
}

// The old music box and the camp background music both step aside when my tune is playing.
var oldMusicTick5b = musicTick;
musicTick = function () {
  if (tuneActive5b()) { musicNow.tune = ''; tuneTick5b(); return; }
  oldMusicTick5b();
};
var oldBgmTick5b = bgmTick3d;
bgmTick3d = function () {
  if (tuneActive5b()) { bgm3d.name = ''; return; }
  oldBgmTick5b();
};

function tuneScreen5b() {
  var t = m5b().tune;
  var cv = mk5b(240, 176), c = cv.getContext('2d');
  function redraw() {
    c.fillStyle = '#2d2a48'; c.fillRect(0, 0, 240, 176);
    for (var r = 0; r < 8; r++) {
      c.fillStyle = r % 2 ? '#36335a' : '#3d3a66'; c.fillRect(0, r * 22, 240, 22);
      c.fillStyle = 'rgba(255,255,255,0.45)'; c.font = '11px Trebuchet MS, sans-serif'; c.textAlign = 'left';
      c.fillText(NOTENAMES5B[r], 3, r * 22 + 15);
    }
    for (var s = 0; s < 8; s++) {
      var v = t.steps[s];
      if (typeof v === 'number' && v >= 0 && v < 8) {
        c.fillStyle = PAL5B[(s % 6) + 2]; roundBox(c, 18 + s * 27 + 2, v * 22 + 3, 23, 16, 5); c.fill();
      }
    }
    c.strokeStyle = 'rgba(255,255,255,0.15)';
    for (var i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(18 + i * 27, 0); c.lineTo(18 + i * 27, 176); c.stroke(); }
  }
  tapCanvas5b(cv, function (x, y) {
    var s = Math.floor((x - 18) / 27), rw = Math.floor(y / 22);
    if (s < 0 || s > 7 || rw < 0 || rw > 7) return;
    t.steps[s] = t.steps[s] === rw ? -1 : rw;
    t.made = true; saveMeta(); madeSomething5b();
    tone3d(NOTES5B[rw], 0.2, 0, 'triangle', 0.05);
    redraw();
  });
  function set(field, v) { t[field] = v; t.made = true; saveMeta(); madeSomething5b(); tuneScreen5b(); }
  page5b('Tune maker', [
    el('p', 'Tap the boxes to make an 8 step tune. Tap a box again to make a rest.'),
    cv,
    choice5b('Speed', TEMPONAMES5B, num5b(t.tempo, 0, 2, 1), function (i) { set('tempo', i); }),
    el('p', setting('music') ? 'The Music setting is on, so your tune can play at camp.' : 'Turn Music on in Settings to hear your tune at camp.'),
    row([
      button('Play it', '', playTunePreview5b),
      button(t.camp ? 'Play at camp: on' : 'Play at camp: off', 'pick' + (t.camp ? ' on' : ''), function () { set('camp', !t.camp); }),
      button('Silly tune', '', function () { for (var i = 0; i < 8; i++) t.steps[i] = Math.random() < 0.2 ? -1 : Math.floor(Math.random() * 8); t.made = true; saveMeta(); tuneScreen5b(); }),
      button('Clear', '', function () { t.steps = fill5b(8, -1); saveMeta(); tuneScreen5b(); })
    ])
  ]);
  redraw();
}

// ---------- 37: the comic maker ----------

var HEROTAG5B = '%';   // in a caption, this is swapped for the hero's name
var COMICS5B = [
  { n: 'Fight', caps: ['I win!', 'Take that!', '% is brave!'] },
  { n: 'Treasure', caps: ['Gold!', 'So shiny!', '% is rich!'] },
  { n: 'Friend', caps: ['Best friends!', 'Hello there!', 'Come and play!'] },
  { n: 'Pet', caps: ['Good pet!', 'My pet helps!', 'Woof! Roar!'] },
  { n: 'Dragon', caps: ['A dragon!', 'Be nice, dragon!', 'Whoa!'] },
  { n: 'Rain', caps: ['Splash!', 'A rainy day', 'Wet hero!'] },
  { n: 'Party', caps: ['Party time!', 'Yum, cake!', 'Happy day!'] },
  { n: 'Sleep', caps: ['Zzz...', 'Good night', 'Sweet dreams'] }
];
var comicTab5b = 0;

function comicCaption5b(panel) {
  var sc = COMICS5B[num5b(panel.s, 0, 7, 0)], cap = sc.caps[num5b(panel.c, 0, 2, 0)];
  return cap.replace(HEROTAG5B, (hero && hero.name ? hero.name : 'Hero'));
}

// One comic panel, drawn in its own 160 by 100 world and shrunk to fit.
function drawComicPanel5b(c, x, y, w, h, panel) {
  var s = num5b(panel.s, 0, 7, 0), i;
  c.save();
  c.translate(x, y); c.scale(w / 160, h / 100);
  c.beginPath(); c.rect(0, 0, 160, 100); c.clip();
  var night = s === 7;
  c.fillStyle = night ? '#2d2a58' : s === 5 ? '#9aa8c0' : '#cfe9ff'; c.fillRect(0, 0, 160, 100);
  c.fillStyle = night ? '#4a3f6a' : s === 6 ? '#e8c0d8' : '#7fbf6f'; c.fillRect(0, 62, 160, 38);
  var look = hero || { skin: '#f1c27d', hair: '#2b1b10', shirt: '#3f8fe0', style: 'Short', hat: 'None', cape: '' };
  var wp = p ? p.weapon : 'sword';
  if (s === 0) {
    drawHero(c, 46, 66, look, 0.2, 0.1, 1, 0, wp);
    c.fillStyle = '#8f5fe0'; c.beginPath(); c.arc(114, 62, 18, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(108, 58, 4, 0, 7); c.arc(120, 58, 4, 0, 7); c.fill();
    c.fillStyle = '#222'; c.fillRect(107, 57, 3, 3); c.fillRect(119, 57, 3, 3);
    c.fillStyle = '#ffd84a'; c.font = 'bold 20px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText('BONK!', 84, 36);
  } else if (s === 1) {
    drawHero(c, 44, 66, look, 0.2, 0, 1, 0, 'none');
    c.fillStyle = '#8a5a2b'; c.fillRect(92, 58, 44, 26); c.fillStyle = '#a9773a'; c.beginPath(); c.moveTo(92, 58); c.lineTo(136, 58); c.lineTo(128, 42); c.lineTo(100, 42); c.fill();
    c.fillStyle = '#ffd84a'; for (var g = 0; g < 5; g++) { c.beginPath(); c.arc(100 + g * 8, 56, 4, 0, 7); c.fill(); }
    c.fillStyle = '#fff'; starShape(c, 114, 30, 8); c.fill(); starShape(c, 138, 40, 5); c.fill();
  } else if (s === 2) {
    drawHero(c, 52, 66, look, 0.2, 0, 1, 0, 'none');
    drawHero(c, 106, 66, FRIEND_LOOKS[0], 3.0, 0, 1, 0, 'none');
    c.fillStyle = '#e8334a'; c.beginPath(); c.arc(79, 36, 5, 0, 7); c.arc(87, 36, 5, 0, 7); c.fill(); c.beginPath(); c.moveTo(74, 39); c.lineTo(83, 50); c.lineTo(92, 39); c.fill();
  } else if (s === 3) {
    drawHero(c, 50, 66, look, 0.2, 0, 1, 0, 'none');
    var pc = petColour5b() || '#3fae5f';
    c.fillStyle = pc; c.beginPath(); c.ellipse(110, 76, 22, 14, 0, 0, 7); c.fill(); c.beginPath(); c.arc(126, 64, 11, 0, 7); c.fill();
    c.fillStyle = '#222'; c.fillRect(126, 61, 3, 3); c.fillRect(120, 61, 3, 3);
  } else if (s === 4) {
    drawHero(c, 38, 70, look, 0.2, 0, 0.8, 0, 'none');
    c.fillStyle = '#3fae5f'; c.beginPath(); c.ellipse(112, 62, 34, 22, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(138, 42, 14, 0, 7); c.fill();
    c.fillStyle = '#ff8a2b'; c.beginPath(); c.moveTo(150, 42); c.lineTo(160, 38); c.lineTo(160, 48); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(138, 38, 4, 0, 7); c.fill(); c.fillStyle = '#222'; c.fillRect(138, 37, 3, 3);
    c.fillStyle = '#7fb06f'; c.beginPath(); c.moveTo(94, 48); c.lineTo(100, 28); c.lineTo(108, 46); c.fill();
  } else if (s === 5) {
    c.fillStyle = '#6a7690'; c.beginPath(); c.arc(40, 22, 14, 0, 7); c.arc(60, 18, 16, 0, 7); c.arc(84, 22, 14, 0, 7); c.arc(116, 20, 15, 0, 7); c.fill();
    c.strokeStyle = '#4a90e0'; c.lineWidth = 2;
    for (i = 0; i < 16; i++) { c.beginPath(); c.moveTo(14 + i * 9, 36 + (i % 3) * 8); c.lineTo(10 + i * 9, 48 + (i % 3) * 8); c.stroke(); }
    drawHero(c, 80, 68, look, 0.2, 0, 1, 0, 'none');
    c.fillStyle = '#e2572b'; c.beginPath(); c.arc(80, 34, 22, Math.PI, 0); c.fill(); c.strokeStyle = '#4a2f1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(80, 34); c.lineTo(80, 56); c.stroke();
  } else if (s === 6) {
    drawHero(c, 44, 66, look, 0.2, 0, 1, 0, 'none');
    c.fillStyle = '#fff'; c.fillRect(92, 58, 40, 22); c.fillStyle = '#ff7fd0'; c.fillRect(92, 52, 40, 8);
    c.fillStyle = '#ffd84a'; for (i = 0; i < 4; i++) { c.fillRect(98 + i * 10, 42, 3, 10); c.beginPath(); c.arc(99.5 + i * 10, 40, 3, 0, 7); c.fill(); }
    var cols = ['#e2572b', '#3f8fe0', '#3fae5f', '#ffd84a', '#8f5fe0'];
    for (i = 0; i < 14; i++) { c.fillStyle = cols[i % 5]; c.fillRect((i * 37) % 150 + 5, 8 + (i * 23) % 44, 5, 5); }
  } else {
    c.fillStyle = '#8a5a2b'; c.fillRect(34, 66, 92, 14); c.fillStyle = '#fff'; c.fillRect(38, 58, 22, 10);
    c.fillStyle = look.skin; c.beginPath(); c.arc(50, 62, 8, 0, 7); c.fill();
    c.fillStyle = look.shirt; c.fillRect(62, 60, 56, 10);
    c.fillStyle = '#fff'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'left'; c.fillText('z', 90, 44); c.font = 'bold 12px Trebuchet MS, sans-serif'; c.fillText('z', 104, 32);
    c.fillStyle = '#ffd84a'; starShape(c, 24, 20, 5); c.fill(); starShape(c, 130, 16, 4); c.fill();
  }
  // the caption bar
  c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(0, 84, 160, 16);
  c.fillStyle = '#fff'; c.font = 'bold 11px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText(comicCaption5b(panel), 80, 96, 150);
  c.restore();
  c.strokeStyle = '#222'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function drawComic5b(c, x, y, pw, ph, gap) {
  var panels = m5b().comic.panels;
  for (var i = 0; i < 3; i++) drawComicPanel5b(c, x + i * (pw + gap), y, pw, ph, panels[i]);
}

function comicScreen5b() {
  var cm = m5b().comic, tab = num5b(comicTab5b, 0, 2, 0), panel = cm.panels[tab];
  var cv = mk5b(480, 100), c = cv.getContext('2d');
  drawComic5b(c, 0, 0, 156, 100, 6);
  function set(field, v) { panel[field] = v; cm.made = true; saveMeta(); madeSomething5b(); comicScreen5b(); }
  var names = COMICS5B.map(function (s) { return s.n; });
  page5b('Comic maker', [
    cv,
    row([0, 1, 2].map(function (i) { return button('Picture ' + (i + 1), 'pick' + (tab === i ? ' on' : ''), function () { comicTab5b = i; comicScreen5b(); }); })),
    choice5b('Scene', names.slice(0, 4), num5b(panel.s, 0, 7, 0) < 4 ? panel.s : -1, function (i) { set('s', i); }),
    choice5b('', names.slice(4), num5b(panel.s, 0, 7, 0) >= 4 ? panel.s - 4 : -1, function (i) { set('s', i + 4); }),
    row([el('label', 'Words')].concat(COMICS5B[num5b(panel.s, 0, 7, 0)].caps.map(function (cap, i) {
      return button(cap.replace(HEROTAG5B, hero.name || 'Hero'), 'pick' + (num5b(panel.c, 0, 2, 0) === i ? ' on' : ''), function () { set('c', i); });
    })))
  ]);
}

// ---------- 38: the sticker scene ----------

var SCENEBG5B = ['Meadow', 'Night', 'Beach', 'Snow', 'Space', 'Rainbow'];

// The background and the stickers on it, drawn in a 400 by 200 world and shrunk to fit.
function drawScene5b(c, x, y, w, h, sc) {
  c.save();
  c.translate(x, y); c.scale(w / 400, h / 200);
  c.beginPath(); c.rect(0, 0, 400, 200); c.clip();
  var bg = num5b(sc.bg, 0, 5, 0), i;
  var sky = ['#a9dcff', '#1d1b4a', '#a9e4ff', '#c8d8ee', '#0c0a24', '#dff1ff'][bg];
  var ground = ['#6fbf5f', '#2f4a3a', '#ead9a0', '#ffffff', '#3a3a5a', '#7fd67f'][bg];
  c.fillStyle = sky; c.fillRect(0, 0, 400, 200);
  if (bg === 5) {
    var rc = ['#e2572b', '#ffd84a', '#3fae5f', '#3f8fe0', '#8f5fe0'];
    for (i = 0; i < 5; i++) { c.strokeStyle = rc[i]; c.lineWidth = 8; c.beginPath(); c.arc(200, 190, 150 - i * 9, Math.PI, 0); c.stroke(); }
  }
  if (bg === 1 || bg === 4) {
    c.fillStyle = '#fff';
    for (i = 0; i < 24; i++) c.fillRect((i * 97) % 400, (i * 53) % 110, 2, 2);
  }
  if (bg === 4) { c.fillStyle = '#c0c8ff'; c.beginPath(); c.arc(320, 50, 24, 0, 7); c.fill(); }
  if (bg === 0 || bg === 2 || bg === 3) { c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(340, 40, 22, 0, 7); c.fill(); }
  c.fillStyle = ground; c.fillRect(0, 140, 400, 60);
  if (bg === 2) { c.fillStyle = '#4aa0e0'; c.fillRect(0, 110, 400, 30); }
  (sc.items instanceof Array ? sc.items : []).forEach(function (it) {
    var def = STICKERS3D[num5b(it.i, 0, STICKERS3D.length - 1, 0)];
    c.save(); c.translate(num5b(it.x, 0, 400, 200), num5b(it.y, 0, 200, 100)); c.scale(0.8, 0.8);
    drawSticker3d(c, 0, 0, def, true);
    c.restore();
  });
  c.restore();
}

function sceneScreen5b(sel, rub) {
  var sc = m5b().scene, st = META.stickers || {};
  var owned = [];
  STICKERS3D.forEach(function (d, i) { if (st[i]) owned.push(i); });
  if (!owned.length) { giveSticker3d(true); st = META.stickers; STICKERS3D.forEach(function (d, i) { if (st[i] && owned.indexOf(i) < 0) owned.push(i); }); }
  var pick = owned.indexOf(sel) >= 0 ? sel : owned[0];
  var cv = mk5b(400, 200), c = cv.getContext('2d');
  var tray = mk5b(480, Math.ceil(owned.length / 10) * 46 + 2), tc = tray.getContext('2d');
  function redraw() { drawScene5b(c, 0, 0, 400, 200, sc); }
  tapCanvas5b(cv, function (x, y) {
    if (rub) {
      for (var k = sc.items.length - 1; k >= 0; k--) {
        if (Math.hypot(sc.items[k].x - x, sc.items[k].y - y) < 24) { sc.items.splice(k, 1); break; }
      }
    } else if (sc.items.length < 14) sc.items.push({ i: pick, x: Math.round(x), y: Math.round(y) });
    sc.made = true; saveMeta(); madeSomething5b(); redraw();
  });
  tray.style.width = '480px';
  owned.forEach(function (idx, k) {
    var tx = 24 + (k % 10) * 46, ty = 23 + Math.floor(k / 10) * 46;
    if (idx === pick && !rub) { tc.fillStyle = '#ffd84a'; tc.beginPath(); tc.arc(tx, ty, 23, 0, 7); tc.fill(); }
    tc.save(); tc.translate(tx, ty); tc.scale(0.9, 0.9); drawSticker3d(tc, 0, 0, STICKERS3D[idx], true); tc.restore();
  });
  tapCanvas5b(tray, function (x, y) {
    var k = Math.floor((x) / 46) + Math.floor(y / 46) * 10;
    if (k >= 0 && k < owned.length) sceneScreen5b(owned[k], false);
  });
  page5b('Sticker scene', [
    cv, tray,
    row(SCENEBG5B.map(function (n, i) { return button(n, 'pick' + (num5b(sc.bg, 0, 5, 0) === i ? ' on' : ''), function () { sc.bg = i; sc.made = true; saveMeta(); madeSomething5b(); sceneScreen5b(pick, rub); }); })),
    row([button(rub ? 'Rub out: on' : 'Rub out: off', 'pick' + (rub ? ' on' : ''), function () { sceneScreen5b(pick, !rub); }),
      button('Clear', '', function () { sc.items = []; saveMeta(); sceneScreen5b(pick, rub); })])
  ]);
  redraw();
}

// ---------- 39: the firework designer ----------

var FWSHAPES5B = ['Ring', 'Star', 'Heart', 'Spiral'];
var fwLive5b = null;

// Adds the sparks for one burst at (cx, cy).
function fwBurst5b(parts, cx, cy, d) {
  var shape = num5b(d.shape, 0, 3, 0), a = num5b(d.c1, 0, 7, 2), b = num5b(d.c2, 0, 7, 3), n = 30, i, t, v;
  for (i = 0; i < n; i++) {
    t = i / n * 6.2832;
    var vx, vy;
    if (shape === 0) { vx = Math.cos(t) * 120; vy = Math.sin(t) * 120; }
    else if (shape === 1) { v = 70 + 90 * Math.pow(Math.abs(Math.cos(2.5 * t)), 2); vx = Math.cos(t - 1.57) * v; vy = Math.sin(t - 1.57) * v; }
    else if (shape === 2) { vx = 7.5 * 16 * Math.pow(Math.sin(t), 3) * 0.9; vy = -7.5 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.9; }
    else { v = 30 + i * 4.5; vx = Math.cos(t * 2.5) * v; vy = Math.sin(t * 2.5) * v; }
    parts.push({ x: cx, y: cy, vx: vx, vy: vy, life: 1.3, col: i % 2 ? b : a });
  }
}

// A little firework engine. step(dt) moves and draws everything on the canvas.
function makeFw5b(cv, d, sky, loop) {
  var c = cv.getContext('2d'), parts = [], t = 0, next = 0, W2 = cv.width, H2 = cv.height;
  var eng = {
    parts: parts, bursts: 0,
    step: function (dt) {
      t += dt;
      if (t >= next && (loop || t < eng.until)) {
        next = t + 0.8;
        fwBurst5b(parts, W2 * (0.25 + Math.random() * 0.5), H2 * (0.25 + Math.random() * 0.2), d);
        eng.bursts += 1;
        if (typeof sfx === 'function') sfx('pop');
      }
      if (sky) { c.fillStyle = sky; c.fillRect(0, 0, W2, H2); } else c.clearRect(0, 0, W2, H2);
      for (var i = parts.length - 1; i >= 0; i--) {
        var s = parts[i];
        s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 70 * dt; s.life -= dt;
        if (s.life <= 0) { parts.splice(i, 1); continue; }
        c.globalAlpha = Math.max(0, Math.min(1, s.life));
        c.fillStyle = PAL5B[s.col % 8]; c.beginPath(); c.arc(s.x, s.y, 3, 0, 7); c.fill();
        if (d.trail) { c.strokeStyle = PAL5B[s.col % 8]; c.lineWidth = 2; c.beginPath(); c.moveTo(s.x - s.vx * 0.09, s.y - s.vy * 0.09); c.lineTo(s.x, s.y); c.stroke(); }
      }
      c.globalAlpha = 1;
      return parts.length > 0 || t < eng.until;
    },
    until: loop ? 1e9 : 4
  };
  return eng;
}

function stopFw5b() {
  if (!fwLive5b) return;
  clearInterval(fwLive5b.timer);
  if (fwLive5b.cv.parentNode) fwLive5b.cv.parentNode.removeChild(fwLive5b.cv);
  fwLive5b = null;
}

// A show over the whole picture, with your design. It tidies itself away.
function fireworkShow5b() {
  stopFw5b();
  var d = m5b().fw, cv = document.createElement('canvas');
  cv.id = 'fw5b'; cv.width = 800; cv.height = 500;
  cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;border-radius:12px;';
  document.getElementById('stage').appendChild(cv);
  var eng = makeFw5b(cv, d, '', false);
  eng.step(0.5);
  fwLive5b = { cv: cv, eng: eng, timer: setInterval(function () { if (!eng.step(0.04)) stopFw5b(); }, 40) };
}

// Fireworks at a festival use your design, if you made one.
var oldConfetti5b = confettiBurst3d;
confettiBurst3d = function (kind) {
  if (kind === 'fireworks' && m5b().fw.made && setting('confetti') && !setting('calm')) { fireworkShow5b(); return; }
  oldConfetti5b(kind);
};

// Winning the whole story is a good time for your own fireworks.
var oldWinScreen5b = winScreen;
winScreen = function (kind) {
  oldWinScreen5b(kind);
  if (m5b().fw.made && setting('confetti') && !setting('calm')) fireworkShow5b();
};

function fireworkScreen5b() {
  var d = m5b().fw;
  var cv = mk5b(300, 150), eng = makeFw5b(cv, d, '#14122c', true);
  for (var i = 0; i < 18; i++) eng.step(0.05);
  var timer = setInterval(function () {
    if (!cv.parentNode || !cv.isConnected) { clearInterval(timer); return; }
    eng.step(0.04);
  }, 40);
  function set(field, v) { d[field] = v; d.made = true; saveMeta(); madeSomething5b(); clearInterval(timer); fireworkScreen5b(); }
  page5b('Firework designer', [
    cv,
    choice5b('Shape', FWSHAPES5B, num5b(d.shape, 0, 3, 0), function (i) { set('shape', i); }),
    row([el('label', 'Colours')].concat(dots5b(PAL5B, d.c1, function (i) { set('c1', i); }), [el('label', '+')], dots5b(PAL5B, d.c2, function (i) { set('c2', i); }))),
    row([
      button(d.trail ? 'Sparkle trails: on' : 'Sparkle trails: off', 'pick' + (d.trail ? ' on' : ''), function () { set('trail', d.trail ? 0 : 1); }),
      button('Launch my show!', 'big', function () { d.made = true; saveMeta(); madeSomething5b(); fireworkShow5b(); })
    ]),
    el('p', 'Your fireworks also go off when you win the story.')
  ], function () { clearInterval(timer); stopFw5b(); menu5b(); });
}

// ---------- 42: the robot helper ----------

var ROBOHEAD5B = [
  { n: 'Round head', help: 'Fixes one of your hearts when you are nearly out.' },
  { n: 'Square head', help: 'Hits a bit harder.' },
  { n: 'Antenna head', help: 'Zaps a monster now and then.' }
];
var ROBOBODY5B = ['Box body', 'Barrel body', 'Tiny body'];
var ROBOARMS5B = [
  { n: 'Claw arms', help: 'Runs up and pinches.' }, { n: 'Spring arms', help: 'Runs up and boings monsters away.' },
  { n: 'Zapper arms', help: 'Shoots little bolts from far away.' }
];

// The robot. (x, y) is its middle. s is the size. Used in fights, the builder and the Gallery.
function drawRobot5b(c, x, y, s, d, walk) {
  var head = num5b(d.head, 0, 2, 0), body = num5b(d.body, 0, 2, 0), arms = num5b(d.arms, 0, 2, 0), col = at5b(PAL5B, d.col);
  var step = Math.sin(walk || 0) * 3;
  c.save();
  c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 24, 13, 4, 0, 0, 7); c.fill();
  c.strokeStyle = '#555f70'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-5, 12); c.lineTo(-5 + step, 22); c.moveTo(5, 12); c.lineTo(5 - step, 22); c.stroke();
  // arms
  [-1, 1].forEach(function (side) {
    c.strokeStyle = '#8a93a6'; c.lineWidth = 4;
    var ax = side * (body === 2 ? 8 : 11);
    if (arms === 1) {
      c.beginPath(); c.moveTo(ax, 2);
      for (var k = 1; k <= 4; k++) c.lineTo(ax + side * (4 + k * 2.2) + (k % 2 ? 2 : -2), 2 + k * 3);
      c.stroke();
    } else {
      c.beginPath(); c.moveTo(ax, 2); c.lineTo(ax + side * 8, 12 + step * side * 0.4); c.stroke();
      if (arms === 0) { c.strokeStyle = '#d9dde6'; c.lineWidth = 3; c.beginPath(); c.arc(ax + side * 10, 14 + step * side * 0.4, 3.5, 0, 6); c.stroke(); }
      else { c.fillStyle = '#4ad8e8'; c.beginPath(); c.arc(ax + side * 9, 13 + step * side * 0.4, 3.5, 0, 7); c.fill(); }
    }
  });
  // body
  c.fillStyle = col;
  if (body === 0) roundBox(c, -10, -3, 20, 18, 3);
  else if (body === 1) roundBox(c, -11, -4, 22, 20, 9);
  else roundBox(c, -7, 0, 14, 14, 4);
  c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(-4, body === 2 ? 4 : 3, 8, 5);
  c.fillStyle = '#e2572b'; c.beginPath(); c.arc(0, body === 2 ? 11 : 11, 1.8, 0, 7); c.fill();
  // head
  c.fillStyle = '#c9d0de';
  if (head === 1) roundBox(c, -9, -21, 18, 16, 2);
  else { c.beginPath(); c.arc(0, -13, 10, 0, 7); }
  c.fill(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.stroke();
  c.fillStyle = '#222'; c.fillRect(-5, -15, 3, 3); c.fillRect(2, -15, 3, 3);
  c.strokeStyle = '#222'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, -11, 4, 0.2, Math.PI - 0.2); c.stroke();
  if (head === 2) {
    c.strokeStyle = '#555f70'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -23); c.lineTo(0, -31); c.stroke();
    c.fillStyle = Math.floor(clock * 4) % 2 ? '#ff4a4a' : '#ffd84a'; c.beginPath(); c.arc(0, -32, 3, 0, 7); c.fill();
  }
  c.restore();
}

function robotName5b() {
  var d = m5b().robot;
  return (typeof d.name === 'string' && d.name.trim().slice(0, 14)) || 'Robo';
}

// A robot helper walks beside the hero in fights and places, when it is switched on.
var oldAddHelpers5b = addHelpers;
addHelpers = function () {
  oldAddHelpers5b();
  var d = m5b().robot;
  if (d.made && d.on) allies.push({ type: 'robot', x: p.x + 40, y: p.y, cool: 0, life: 99999, lazy: d.arms === 2, zap: 1, spark: 4, healed: false, say: '', sayT: 0 });
};

var oldAllyDamage5b = allyDamage;
allyDamage = function (a) {
  if (a.type === 'robot') return 1 + (m5b().robot.head === 1 ? 1 : 0);
  return oldAllyDamage5b(a);
};

// What the robot does on top of walking and pinching: bolts, boings, sparks, fixing a heart and "beep boop".
function robotThink5b(a, dt) {
  var d = m5b().robot, prey = null, shortOops = false;
  monsters.forEach(function (m) {
    if (m.kind !== 'tagger' && m.kind !== 'dummy' && m.kind !== 'friendly' && (!prey || dist(m, a) < dist(prey, a))) prey = m;
  });
  a.sayT = Math.max(0, (a.sayT || 0) - dt);
  a.stun = Math.max(0, (a.stun || 0) - dt);
  if (a.stun > 0) return;
  a.zap -= dt; a.spark -= dt;
  if (d.arms === 2 && prey && a.zap <= 0 && dist(prey, a) < 380) {
    a.zap = 1.1;
    if (Math.random() < 0.08 * ROBOT5B_RATE) { a.say = 'Beep boop!'; a.sayT = 1.3; a.stun = 1; return; }
    var ang = Math.atan2(prey.y - a.y, prey.x - a.x);
    shots.push({ x: a.x, y: a.y, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520, r: 5, dmg: 1 + (d.head === 1 ? 1 : 0) });
    a.swing = 0.2;
  }
  if (d.arms === 1 && prey && a.swing > 0.17 && !a.sprung && dist(prey, a) < prey.r + 40) {
    a.sprung = true;
    var back = Math.atan2(prey.y - a.y, prey.x - a.x);
    prey.kx += Math.cos(back) * 520; prey.ky += Math.sin(back) * 520;
  }
  if (a.swing <= 0) a.sprung = false;
  if (d.head === 2 && prey && a.spark <= 0) {
    a.spark = 5;
    effects.push({ type: 'zap', x: prey.x, y: prey.y, life: 0.25 });
    hurtMonster(prey, 1, 60);
  }
  if (d.head === 0 && !a.healed && p.hp <= 1 && p.hp > 0) {
    a.healed = true;
    p.hp = Math.min(p.maxHp, p.hp + 1);
    effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 60, life: 0.5, color: '#7fff9f' });
    toast(robotName5b() + ' fixes one of your hearts!');
  }
}

var oldUpdateAllies5b = updateAllies;
updateAllies = function (dt) {
  oldUpdateAllies5b(dt);
  allies.forEach(function (a) { if (a.type === 'robot') robotThink5b(a, dt); });
};

// The old drawing code does not know about robots, so they are taken out while it draws, then drawn here.
var oldDrawAllies5b = drawAllies;
drawAllies = function () {
  var robots = allies.filter(function (a) { return a.type === 'robot'; });
  if (!robots.length) { oldDrawAllies5b(); return; }
  var all = allies;
  allies = allies.filter(function (a) { return a.type !== 'robot'; });
  try { oldDrawAllies5b(); } finally { allies = all; }
  robots.forEach(function (a) {
    drawRobot5b(ctx, a.x, a.y, 1, m5b().robot, a.walk || 0);
    if (a.sayT > 0) drawBubble(ctx, a.say, a.x, a.y - 44);
  });
};

function robotScreen5b() {
  var d = m5b().robot;
  var box = textBox5b(d.name, 'Robo');
  var cv = mk5b(240, 100), c = cv.getContext('2d');
  c.fillStyle = '#9ad08a'; c.fillRect(0, 0, 240, 100);
  drawRobot5b(c, 70, 58, 1.8, d, 0);
  var h = ROBOHEAD5B[num5b(d.head, 0, 2, 0)], a = ROBOARMS5B[num5b(d.arms, 0, 2, 0)];
  c.fillStyle = 'rgba(0,0,0,0.7)'; c.font = 'bold 14px Trebuchet MS, sans-serif'; c.textAlign = 'left';
  c.fillText(robotName5b(), 130, 50, 105);
  function set(field, v) { d[field] = v; if (!d.made) d.on = true; d.made = true; saveMeta(); madeSomething5b(); robotScreen5b(); }
  page5b('Robot builder', [
    cv,
    el('p', h.help + ' ' + a.help),
    choice5b('Head', ['Round', 'Square', 'Antenna'], num5b(d.head, 0, 2, 0), function (i) { set('head', i); }),
    choice5b('Body', ['Box', 'Barrel', 'Tiny'], num5b(d.body, 0, 2, 0), function (i) { set('body', i); }),
    choice5b('Arms', ['Claws', 'Springs', 'Zappers'], num5b(d.arms, 0, 2, 0), function (i) { set('arms', i); }),
    row([el('label', 'Colour')].concat(dots5b(PAL5B, d.col, function (i) { set('col', i); }))),
    row([el('label', 'Name'), box, button('Save name', '', function () { d.name = box.value.trim().slice(0, 14); set('name', d.name); }),
      button(d.on ? 'Helps in fights: on' : 'Helps in fights: off', 'pick' + (d.on ? ' on' : ''), function () { set('on', !d.on); })])
  ]);
}

// ---------- 43 and 44: the potion lab and the recipe book ----------

var INGR5B = [
  { id: 'berry', n: 'Berry', buy: '' }, { id: 'honey', n: 'Honey', coins: 3 }, { id: 'mint', n: 'Mint leaf', coins: 3 },
  { id: 'frost', n: 'Frost flower', coins: 4 }, { id: 'pepper', n: 'Fire pepper', coins: 4 }, { id: 'star', n: 'Star dust', gems: 1 }
];
// Ten recipes. Each is a pair of ingredients. A pair that is not here makes funny goo.
var RECIPES5B = [
  { id: 'sweet', pair: 'berry+honey', name: 'Sweet Tonic', text: 'a spare healing potion', fx: function () { p.potions += 1; } },
  { id: 'fizz', pair: 'berry+mint', name: 'Berry Fizz', text: 'you run fast', fx: function () { p.fast = Math.max(p.fast, 14); } },
  { id: 'jam', pair: 'berry+frost', name: 'Frozen Jam', text: 'a strong shield', fx: function () { p.shield = Math.max(p.shield, 8); } },
  { id: 'spicy', pair: 'berry+pepper', name: 'Spicy Jam', text: 'you grow giant', fx: function () { p.giant = Math.max(p.giant, 10); } },
  { id: 'sparkle', pair: 'berry+star', name: 'Sparkle Berry', text: '15 coins', fx: function () { p.coins += 15; } },
  { id: 'minty', pair: 'honey+mint', name: 'Honey Mint', text: 'monsters cannot see you', fx: function () { p.invis = Math.max(p.invis, 8); } },
  { id: 'cool', pair: 'honey+frost', name: 'Cool Honey', text: 'you go tiny and quick', fx: function () { p.shrink = Math.max(p.shrink, 8); } },
  { id: 'hot', pair: 'honey+pepper', name: 'Hot Honey', text: 'fast and giant', fx: function () { p.fast = Math.max(p.fast, 8); p.giant = Math.max(p.giant, 6); } },
  { id: 'golden', pair: 'honey+star', name: 'Golden Honey', text: 'a shiny gem', fx: function () { p.gems += 1; } },
  { id: 'icy', pair: 'mint+frost', name: 'Icy Mint', text: 'a very long shield', fx: function () { p.shield = Math.max(p.shield, 12); } }
];
var GOO5B = ['Fizzy purple goo', 'Bubbly green goo', 'Sticky pink goo', 'Gloopy orange goo', 'Wobbly blue goo'];

function recipeFor5b(a, b) {
  var order = INGR5B.map(function (x) { return x.id; });
  var key = order.indexOf(a) < order.indexOf(b) ? a + '+' + b : b + '+' + a;
  return RECIPES5B.filter(function (r) { return r.pair === key; })[0] || null;
}

function haveIngr5b(id) { return id === 'berry' ? p.berries || 0 : p5b().ing[id] || 0; }
function useIngr5b(id, n) { if (id === 'berry') p.berries = Math.max(0, (p.berries || 0) + n); else p5b().ing[id] = Math.max(0, (p5b().ing[id] || 0) + n); }

function recipesFound5b() { return RECIPES5B.filter(function (r) { return m5b().recipes[r.id]; }).length; }

// Starts of fights: the tree house gives its help, and the brew you made drinks itself.
function fightPerks5b() {
  var r = p5b();
  if (r.tree >= 1) p.shield = Math.max(p.shield, r.tree >= 3 ? 6 : 3);
  if (r.tree >= 2) p.fast = Math.max(p.fast, 4);
  if (r.tree >= 3) p.coins += 2;
  if (r.brew) {
    var rec = RECIPES5B.filter(function (x) { return x.id === r.brew; })[0];
    r.brew = '';
    if (rec) { rec.fx(); toast('Your ' + rec.name + ' works: ' + rec.text + '!'); }
  }
}

function potionScreen5b(sel, msg) {
  var r = p5b(), pickd = sel instanceof Array ? sel : [];
  var picks = INGR5B.map(function (g) {
    var b = button(g.n + ' (' + haveIngr5b(g.id) + ')', 'pick' + (pickd.indexOf(g.id) >= 0 ? ' on' : ''), function () {
      var now = pickd.slice();
      var at = now.indexOf(g.id);
      if (at >= 0) now.splice(at, 1);
      else { if (haveIngr5b(g.id) < 1) return; now.push(g.id); if (now.length > 2) now.shift(); }
      potionScreen5b(now, msg);
    });
    b.style.fontSize = '14px';
    if (haveIngr5b(g.id) < 1) b.style.opacity = 0.5;
    return b;
  });
  var buys = INGR5B.filter(function (g) { return g.id !== 'berry'; }).map(function (g) {
    var cost = g.gems ? g.gems + ' gem' : g.coins + ' coins';
    var b = button(g.n + ' ' + cost, '', function () {
      if (g.gems) { if (p.gems < g.gems) return; p.gems -= g.gems; } else { if (p.coins < g.coins) return; p.coins -= g.coins; }
      useIngr5b(g.id, 1); sfx('coin'); potionScreen5b(pickd, msg);
    });
    b.style.fontSize = '13px'; b.style.padding = '6px 9px';
    return b;
  });
  var cv = mk5b(240, 70), c = cv.getContext('2d');
  c.fillStyle = '#2d2a48'; c.fillRect(0, 0, 240, 70);
  c.fillStyle = '#6a4f9a'; c.beginPath(); c.arc(120, 38, 26, 0, Math.PI); c.fill(); c.fillRect(92, 34, 56, 5);
  for (var i = 0; i < 4; i++) { c.fillStyle = 'rgba(180,255,200,0.8)'; c.beginPath(); c.arc(106 + i * 12, 22 - (i % 2) * 6 - (clock * 10 % 5), 4, 0, 7); c.fill(); }
  var brewing = r.brew ? RECIPES5B.filter(function (x) { return x.id === r.brew; })[0] : null;
  page5b('Potion lab', [
    cv,
    el('p', purse() + (brewing ? ' Ready for your next fight: ' + brewing.name + '.' : ' Pick two things, then mix!')),
    row(picks),
    row([button('Mix!', 'big', function () {
      if (pickd.length < 2) { potionScreen5b(pickd, 'Pick two things first.'); return; }
      var rec = recipeFor5b(pickd[0], pickd[1]);
      if (!rec) { potionScreen5b([], pick5b(GOO5B) + '! Oops. The goo pops and you get your things back.'); return; }
      useIngr5b(pickd[0], -1); useIngr5b(pickd[1], -1);
      var first = !m5b().recipes[rec.id];
      m5b().recipes[rec.id] = true; r.brew = rec.id; saveMeta(); madeSomething5b(); sfx('pop');
      toast((first ? 'New recipe: ' : 'You made: ') + rec.name + '!');
      potionScreen5b([], (first ? 'A new recipe! ' : '') + rec.name + ': ' + rec.text + ' in your next fight.');
    }), button('Recipe book', '', recipeBook5b)]),
    el('p', msg || ''),
    row(buys)
  ]);
}

function recipeBook5b() {
  var rows = RECIPES5B.map(function (rec) {
    var got = m5b().recipes[rec.id];
    var ing = rec.pair.split('+').map(function (id) { return INGR5B.filter(function (g) { return g.id === id; })[0].n; });
    return el('p', got ? rec.name + ': ' + ing[0] + ' and ' + ing[1] + ' make ' + rec.text + '.' : '??? : ' + ing[0] + ' and something else.');
  });
  rows.forEach(function (r) { r.style.fontSize = '14px'; });
  page5b('Recipe book: ' + recipesFound5b() + ' of ' + RECIPES5B.length, rows.concat([row([button('Back to the lab', '', function () { potionScreen5b(); })])]));
}

// ---------- 47: rename a monster kind ----------

var MONKINDS5B = [
  { k: 'small', n: 'Small monster' }, { k: 'mid', n: 'Middle monster' }, { k: 'big', n: 'Big monster' },
  { k: 'mini', n: 'Mini boss' }, { k: 'boss', n: 'Big boss' }
];
var SILLY5B = ['Snorfle', 'Wobblebum', 'Gigglesnort', 'Mr Pickles', 'Fluffernutter', 'Bonkers', 'Splodge', 'Tootle', 'Grumblebee', 'Noodlehead', 'Pudding', 'Zigzag Zoo'];

function nameKey5b(kind) { return (myth ? myth.id : '') + ':' + kind; }

// Puts the silly names you picked onto the monsters of this myth.
function applyNames5b() {
  if (!myth) return;
  var names = m5b().names;
  MONKINDS5B.forEach(function (x) {
    var look = myth[x.k];
    if (!look) return;
    if (typeof look.orig5b !== 'string') look.orig5b = look.name;
    var pickd = names[nameKey5b(x.k)];
    look.name = typeof pickd === 'string' && pickd ? pickd.slice(0, 20) : look.orig5b;
  });
}

function namesScreen5b() {
  var names = m5b().names;
  applyNames5b();
  var rows = MONKINDS5B.map(function (x) {
    var key = nameKey5b(x.k), cur = names[key] || '';
    var shown = myth[x.k] ? myth[x.k].name : x.k;
    return row([
      el('label', x.n), el('label', shown),
      button('Silly name', '', function () {
        var at = SILLY5B.indexOf(cur);
        names[key] = SILLY5B[(at + 1) % SILLY5B.length];
        saveMeta(); madeSomething5b(); namesScreen5b();
      }),
      button('Put back', '', function () { delete names[key]; saveMeta(); namesScreen5b(); })
    ]);
  });
  rows.forEach(function (r) { r.style.gap = '6px'; });
  page5b('Monster names', [el('p', 'Give the monsters of the ' + myth.name + ' myths silly names. You will see them in fights and the monster book.')].concat(rows));
}

// ---------- 49: outfit slots ----------

// Saves the hero's whole look (everything but the name) and the weapon colour.
function saveOutfit5b(i) {
  var o = {};
  for (var k in hero) if (k !== 'name') o[k] = hero[k];
  o.wc5b = p.weaponColor || ''; o.ws5b = p.wskin || '';
  m5b().outfits[i] = copy5b(o);
  saveMeta(); madeSomething5b();
}

// Puts a saved look on the real hero.
function wearOutfit5b(i) {
  var o = m5b().outfits[i];
  if (!o || typeof o !== 'object') return false;
  for (var k in hero) if (k !== 'name') delete hero[k];
  for (var j in o) if (j !== 'wc5b' && j !== 'ws5b') hero[j] = o[j];
  p.weaponColor = typeof o.wc5b === 'string' ? o.wc5b : '';
  p.wskin = typeof o.ws5b === 'string' ? o.ws5b : '';
  return true;
}

function outfitLook5b(i) {
  var o = m5b().outfits[i];
  if (!o || typeof o !== 'object') return null;
  var look = {};
  for (var k in o) look[k] = o[k];
  look.name = hero.name;
  return look;
}

function outfitScreen5b(msg) {
  var cols = [0, 1, 2].map(function (i) {
    var box = el('div', '', 'col');
    box.style.alignItems = 'center';
    var cv = mk5b(110, 110), c = cv.getContext('2d');
    c.fillStyle = '#9ad08a'; c.fillRect(0, 0, 110, 110);
    var look = outfitLook5b(i);
    if (look) drawHero(c, 55, 62, look, Math.PI / 2, 0, 1.6, 0, 'none');
    else { c.fillStyle = 'rgba(0,0,0,0.45)'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText('Empty', 55, 60); }
    box.appendChild(cv);
    box.appendChild(button('Save my look', '', function () { saveOutfit5b(i); outfitScreen5b('Saved in Outfit ' + (i + 1) + '.'); }));
    var wear = button('Wear Outfit ' + (i + 1), '', function () {
      outfitScreen5b(wearOutfit5b(i) ? 'You are wearing Outfit ' + (i + 1) + '!' : 'Outfit ' + (i + 1) + ' is empty. Save your look there first.');
    });
    if (!look) wear.style.opacity = 0.5;
    box.appendChild(wear);
    return box;
  });
  page5b('Outfit slots', [
    el('p', msg || 'Change your look in the Wardrobe, then save it here. Wear any saved look with one click.'),
    row(cols)
  ]);
}

// ---------- pets like a cosy house ----------

// Each cosy thing in the pet house makes your pet's bites come a little quicker.
var oldUpdateAlliesCosy5b = updateAllies;
updateAllies = function (dt) {
  var n = cosyCount5b();
  oldUpdateAlliesCosy5b(dt);
  if (!n) return;
  allies.forEach(function (a) { if (PETS[a.type] && a.cool > 0) a.cool -= dt * 0.12 * n; });
};

// ---------- the start of a fight, a place or a camp visit ----------

// Puts every made thing where the game can find it (the made power, weapon and silly names).
function applyAll5b() {
  try {
    applyNames5b();
    applyPower5b();
    applyWeapon5b();
  } catch (e) {}
}
applyPower5b();
applyWeapon5b();

var oldStartLevel5b = startLevel;
startLevel = function () {
  applyAll5b();
  oldStartLevel5b();
  fightPerks5b();
};

var oldStartPlace5b = startPlace;
startPlace = function (pl) {
  applyAll5b();
  oldStartPlace5b(pl);
  if (!pl.mini) fightPerks5b();
};

var bees5b = 0;
var oldStartCamp5b = startCamp;
startCamp = function () {
  applyAll5b();
  oldStartCamp5b();
  bees5b = flowerCount5b() >= 3 && Math.random() < 0.75 * BEE5B_RATE ? 2 + Math.floor(Math.random() * 2) : 0;
  if (!p.r5b) p5b();
};

// ---------- things you made, drawn at camp ----------

var oldDrawCamp5b = drawCamp;
drawCamp = function () {
  oldDrawCamp5b();
  var c = ctx, m = m5b();
  c.save();
  if (m.sign.made) drawSign5b(c, 470, 10, 170);
  if (m.flag.made || emblemOn5b('flag')) {
    flagPole5b(c, 34, 448, 78, 54, 34);
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = 'bold 12px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('My flag', 50, 464);
  }
  if (m.bed.made && flowerCount5b() > 0) {
    drawBed5b(c, 74, 402, 14, m.bed.cells.slice(0, 18));
    for (var i = 0; i < bees5b; i++) {
      var t = clock * 1.4 + i * 2.1, bx = 122 + Math.cos(t) * 46 + Math.sin(t * 2.3) * 8, by = 392 + Math.sin(t * 1.7) * 16 + Math.cos(t * 3.1) * 5;
      var flap = Math.sin(clock * 26 + i) * 3;
      c.fillStyle = ['#ff7fd0', '#ffd84a', '#7fd6ff'][i % 3];
      c.beginPath(); c.ellipse(bx - 3, by - flap * 0.4, 4, 2.5 + Math.abs(flap) * 0.4, -0.5, 0, 7); c.ellipse(bx + 3, by - flap * 0.4, 4, 2.5 + Math.abs(flap) * 0.4, 0.5, 0, 7); c.fill();
      c.fillStyle = '#333'; c.fillRect(bx - 1, by - 1, 2, 5);
    }
  }
  if (m.snow.made) drawSnow5b(c, 766, 380, 0.7, m.snow);
  c.restore();
};

// A cloud shows beside the hut: your flag (and friends) fly from the poles on the village page too.
function drawMarketExtras5b() {
  var c = ctx, m = m5b(), r = p5b();
  c.save();
  if (m.flag.made || emblemOn5b('flag')) flagPole5b(c, 178, 448, 62, 40, 26);
  if (r.tree >= 1) {
    drawTree5b(c, 400, 246, r.tree);
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Tree house', 400, 262);
  }
  if (m.pethouse.made) {
    drawPetHouse5b(c, 590, 246, m.pethouse, 1);
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText(typeof m.pethouse.name === 'string' && m.pethouse.name.trim() ? m.pethouse.name.trim().slice(0, 14) : 'Pet house', 590, 262, 110);
  }
  c.restore();
}

// ---------- 50: the gallery ----------

// One entry for each thing you can make. made() says if it exists. draw() paints its picture in a box.
var GAL5B = [
  { n: 'Emblem', made: function () { return emblemPainted5b(); }, open: function () { emblemScreen5b(); },
    draw: function (c, x, y, w, h) { drawEmblem5b(c, x + w / 2 - 36, y + h / 2 - 36, 72, m5b().emb.grid); } },
  { n: 'Flag', made: function () { return m5b().flag.made; }, open: function () { flagScreen5b(); },
    draw: function (c, x, y, w, h) { drawFlag5b(c, x + w / 2 - 50, y + h / 2 - 32, 100, 64, m5b().flag, m5b().emb.grid); } },
  { n: 'Power', made: function () { return m5b().pow.made; }, open: function () { powerScreen5b(); },
    draw: function (c, x, y, w, h) {
      var el = num5b(m5b().pow.el, 0, 4, 0);
      for (var i = 0; i < 10; i++) { c.fillStyle = ELEMS5B[el].col; c.beginPath(); c.arc(x + w / 2 + Math.cos(i * 0.63) * 34, y + h / 2 - 6 + Math.sin(i * 0.63) * 26, 5, 0, 7); c.fill(); }
      c.fillStyle = '#222'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText(powerName5b(), x + w / 2, y + h / 2 - 2, w - 10);
    } },
  { n: 'Weapon', made: function () { return m5b().wpn.made; }, open: function () { weaponScreen5b(); },
    draw: function (c, x, y, w, h) { c.save(); c.translate(x + w / 2 - 44, y + h / 2 - 6); c.scale(1.2, 1.2); drawMade5b(c, 0, 0); c.restore(); } },
  { n: 'World', made: function () { return m5b().world.made; }, open: function () { worldScreen5b(); },
    draw: function (c, x, y, w, h) {
      var g = WGROUNDS5B[num5b(m5b().world.ground, 0, 5, 0)];
      c.fillStyle = g.c; c.fillRect(x + 8, y + 6, w - 16, h - 12);
      c.fillStyle = g.dark ? '#fff' : '#222'; c.font = 'bold 14px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText(worldName5b(), x + w / 2, y + h / 2 - 4, w - 24);
      c.font = '12px Trebuchet MS, sans-serif'; c.fillText(worldMon5b(0) + ' and ' + worldMon5b(1), x + w / 2, y + h / 2 + 14, w - 24);
    } },
  { n: 'Tune', made: function () { return m5b().tune.made && !tuneEmpty5b(); }, open: function () { tuneScreen5b(); },
    draw: function (c, x, y, w, h) {
      m5b().tune.steps.forEach(function (v, i) {
        if (typeof v === 'number' && v >= 0 && v < 8) { c.fillStyle = PAL5B[(i % 6) + 2]; c.fillRect(x + 14 + i * 19, y + 10 + v * 6, 14, 7); }
      });
    } },
  { n: 'Comic', made: function () { return m5b().comic.made; }, open: function () { comicScreen5b(); },
    draw: function (c, x, y, w, h) { drawComic5b(c, x + 4, y + h / 2 - 22, 54, 40, 3); } },
  { n: 'Sticker scene', made: function () { return m5b().scene.made; }, open: function () { sceneScreen5b(); },
    draw: function (c, x, y, w, h) { drawScene5b(c, x + 8, y + 6, w - 16, h - 12, m5b().scene); } },
  { n: 'Fireworks', made: function () { return m5b().fw.made; }, open: function () { fireworkScreen5b(); },
    draw: function (c, x, y, w, h) {
      var parts = [];
      c.fillStyle = '#14122c'; c.fillRect(x + 8, y + 6, w - 16, h - 12);
      fwBurst5b(parts, 0, 0, m5b().fw);
      parts.forEach(function (s) { c.fillStyle = PAL5B[s.col % 8]; c.beginPath(); c.arc(x + w / 2 + s.vx * 0.3, y + h / 2 + s.vy * 0.3 + 4, 2.5, 0, 7); c.fill(); });
    } },
  { n: 'Flower bed', made: function () { return flowerCount5b() > 0; }, open: function () { bedScreen5b(); },
    draw: function (c, x, y, w, h) { drawBed5b(c, x + w / 2 - 54, y + h / 2 - 30, 18, m5b().bed.cells); } },
  { n: 'Snow or sand', made: function () { return m5b().snow.made; }, open: function () { snowScreen5b(); },
    draw: function (c, x, y, w, h) { drawSnow5b(c, x + w / 2, y + h - 8, 1.1, m5b().snow); } },
  { n: 'Robot', made: function () { return m5b().robot.made; }, open: function () { robotScreen5b(); },
    draw: function (c, x, y, w, h) { drawRobot5b(c, x + w / 2, y + h / 2 + 4, 1.6, m5b().robot, 0); } },
  { n: 'Hut inside', made: function () { return !!p && !!p.hut && p5b().hut.items.length > 0; }, open: function () { hutInside5b(); },
    draw: function (c, x, y, w, h) { c.save(); c.translate(x + 8, y + 8); c.scale((w - 16) / HUT_W5B, (h - 16) / HUT_H5B); drawHutInside5b(c, p5b().hut, false); c.restore(); } },
  { n: 'Tree house', made: function () { return !!p && p5b().tree > 0; }, open: function () { treeScreen5b(); },
    draw: function (c, x, y, w, h) { drawTree5b(c, x + w / 2, y + h - 4, p5b().tree); } },
  { n: 'Pet house', made: function () { return m5b().pethouse.made; }, open: function () { petHouseScreen5b(); },
    draw: function (c, x, y, w, h) { drawPetHouse5b(c, x + w / 2, y + h - 10, m5b().pethouse, 1.1); } },
  { n: 'Outfits', made: function () { return m5b().outfits.some(function (o) { return o && typeof o === 'object'; }); }, open: function () { outfitScreen5b(); },
    draw: function (c, x, y, w, h) {
      [0, 1, 2].forEach(function (i) {
        var look = outfitLook5b(i);
        if (look) drawHero(c, x + 30 + i * 60, y + h / 2 + 6, look, Math.PI / 2, 0, 1, 0, 'none');
      });
    } },
  { n: 'Camp sign', made: function () { return m5b().sign.made; }, open: function () { signScreen5b(); },
    draw: function (c, x, y, w, h) { drawSign5b(c, x + w / 2, y + h / 2 - 20, w - 20); } },
  { n: 'Recipes', made: function () { return recipesFound5b() > 0; }, open: function () { recipeBook5b(); },
    draw: function (c, x, y, w, h) {
      c.fillStyle = '#6a4f9a'; c.beginPath(); c.arc(x + w / 2, y + h / 2 - 6, 22, 0, Math.PI); c.fill(); c.fillRect(x + w / 2 - 26, y + h / 2 - 10, 52, 5);
      c.fillStyle = '#222'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText(recipesFound5b() + ' of ' + RECIPES5B.length + ' recipes', x + w / 2, y + h - 12);
    } },
  { n: 'Silly names', made: function () { return Object.keys(m5b().names).length > 0; }, open: function () { if (myth) namesScreen5b(); },
    draw: function (c, x, y, w, h) {
      var names = m5b().names, keys = Object.keys(names).slice(0, 3);
      c.fillStyle = '#222'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      keys.forEach(function (k, i) { c.fillText(String(names[k]).slice(0, 20), x + w / 2, y + 30 + i * 22, w - 12); });
    } }
];

function galleryCount5b() { return GAL5B.filter(function (g) { return g.made(); }).length; }

function galleryScreen5b(page) {
  page = num5b(page, 0, 99, 0);
  var per = 6, pages = Math.ceil(GAL5B.length / per);
  if (page >= pages) page = pages - 1;
  var items = GAL5B.slice(page * per, page * per + per);
  var tw = 176, th = 118, gap = 8;
  var cv = mk5b(3 * tw + 2 * gap, 2 * th + gap), c = cv.getContext('2d');
  items.forEach(function (g, i) {
    var x = (i % 3) * (tw + gap), y = Math.floor(i / 3) * (th + gap), made = false;
    try { made = g.made(); } catch (e) { made = false; }
    c.fillStyle = made ? '#fffdf2' : '#3a3760'; roundBox(c, x, y, tw, th, 8); c.fill();
    c.save(); c.beginPath(); c.rect(x, y, tw, th - 22); c.clip();
    if (made) { try { g.draw(c, x, y, tw, th - 22); } catch (e) {} }
    else { c.fillStyle = '#7d79a8'; c.font = 'bold 34px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText('?', x + tw / 2, y + 52); }
    c.restore();
    c.fillStyle = made ? '#3a2410' : '#c4c0e8'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText(g.n + (made ? '' : ' - not yet'), x + tw / 2, y + th - 7, tw - 10);
    c.strokeStyle = made ? '#c9a36a' : '#55527f'; c.lineWidth = 2; roundBox(c, x + 1, y + 1, tw - 2, th - 2, 8); c.stroke();
  });
  tapCanvas5b(cv, function (x, y) {
    var col = Math.floor(x / (tw + gap)), rw = Math.floor(y / (th + gap)), g = items[rw * 3 + col];
    if (g && col >= 0 && col < 3 && rw >= 0 && rw < 2) g.open();
  });
  var line = [];
  if (page > 0) line.push(button('< Before', '', function () { galleryScreen5b(page - 1); }));
  line.push(el('p', 'Page ' + (page + 1) + ' of ' + pages));
  if (page < pages - 1) line.push(button('More >', '', function () { galleryScreen5b(page + 1); }));
  page5b('Gallery: ' + galleryCount5b() + ' of ' + GAL5B.length + ' made', [
    cv, row(line), el('p', 'Tap a picture to open it.')
  ]);
}

// ---------- the Workshop: the one Hero Hall card, a paged menu ----------

var workPage5b = 0;
var outside5b = false;   // true when we came in through the hut door in the village

var WORK5B = [
  { tab: 'My home', cards: [
    ['Hut inside', 'Furniture, walls and floors.', function () { hutInside5b(); }],
    ['Furniture shop', 'Buy things for your hut.', function () { shop5b(); }],
    ['Tree house', 'Three upgrades. Helps in fights.', treeScreen5b],
    ['Pet house', 'A cosy home for your pet.', petHouseScreen5b],
    ['Flower bed', 'Plant a pretty bed.', function () { bedScreen5b(); }],
    ['Camp sign', 'Name your camp.', signScreen5b],
    ['Snow and sand', 'A snowman or a sandcastle.', snowScreen5b]
  ] },
  { tab: 'Pictures', cards: [
    ['Emblem painter', 'Paint a shield picture.', emblemScreen5b],
    ['Camp flag', 'Stripes, colours and shape.', flagScreen5b],
    ['Sticker scene', 'Stick your stickers on a scene.', function () { sceneScreen5b(); }],
    ['Comic maker', 'Three pictures and words.', comicScreen5b],
    ['Fireworks', 'Design your own show.', fireworkScreen5b],
    ['Outfit slots', 'Save three looks.', outfitScreen5b]
  ] },
  { tab: 'Inventions', cards: [
    ['Power maker', 'Make your own power.', powerScreen5b],
    ['Weapon maker', 'Blade, handle and colour.', weaponScreen5b],
    ['World maker', 'Your own world to play.', worldScreen5b],
    ['Tune maker', 'An 8 step tune for camp.', tuneScreen5b],
    ['Robot helper', 'Build a robot friend.', robotScreen5b],
    ['Potion lab', 'Mix things. Find recipes.', function () { potionScreen5b(); }],
    ['Monster names', 'Silly names for monsters.', namesScreen5b]
  ] }
];

function menu5b(page) {
  outside5b = false;
  if (typeof page === 'number') workPage5b = page;
  workPage5b = num5b(workPage5b, 0, WORK5B.length - 1, 0);
  var pg = WORK5B[workPage5b];
  var tabs = WORK5B.map(function (w, i) { return button(w.tab, 'pick' + (i === workPage5b ? ' on' : ''), function () { menu5b(i); }); });
  var cards = pg.cards.map(function (cd) { return modeCard(cd[0], cd[1], cd[2]); });
  show([
    el('h2', 'The Workshop'),
    row(tabs),
    row(cards),
    row([button('Gallery', 'big', function () { galleryScreen5b(0); }), button('Back to the Hall', '', hallBack5b)])
  ]);
}

var CARD5B = { name: 'Workshop', help: 'Build, paint and invent. Gallery inside.', open: function () { menu5b(); } };

function hallBack5b() { hallScreen(Math.floor(HALL_ITEMS.indexOf(CARD5B) / 12)); }

HALL_ITEMS.push(CARD5B);

// The Back button on every Workshop page. After coming in through the hut door it goes back to the village instead.
function backTo5b() {
  return outside5b ? { text: 'Back to the village', fn: backToPlay } : { text: 'Back to the Workshop', fn: function () { menu5b(); } };
}

// (camp.js loads after this file, so camp.js calls installCamp5b() near its end.)
function installCamp5b() {
  // the hut at the village gets a "Go inside" button
  var oldHutScreen5b = hutScreen;
  hutScreen = function () {
    oldHutScreen5b();
    if (!p || !p.hut) return;
    screenEl.insertBefore(row([button('Go inside', '', function () { outside5b = true; hutInside5b(); })]), screenEl.lastChild);
  };
  MARKET_SPOTS.forEach(function (s) { if (s.id === 'hut') s.open = hutScreen; });
  // the village shows your flag, tree house and pet house
  var oldDrawMarket5b = drawMarket;
  drawMarket = function () {
    oldDrawMarket5b();
    if (inMarket && !inFair && !(typeof inYard !== 'undefined' && inYard)) drawMarketExtras5b();
  };
}
