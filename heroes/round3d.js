// round3d.js: camp life (ideas 53 to 66) and settings and fun extras (ideas 67 to 82).
//
// Camp life lives in the Camp yard: a third page of the village, reached from the right-hand
// edge of the Fun fair, or from the "Camp yard" card in the Hero Hall.
// Settings are reached from the title screen and the pause menu.
// Everything here uses the same screens, wrappers and saving as the rest of the game.

// ---------- switches (tests set these to 0) ----------

var RES_RATE = 1;        // wood, stone and gold lying about in fights and dropped by monsters
var MERCHANT_RATE = 1;   // the travelling merchant visiting camp
var RAID_RATE = 1;       // a night raid on camp
var EGG_RATE = 1;        // hens laying eggs
var FESTIVAL_FORCE = ''; // tests put a festival id in here to pretend it is a festival day

var inYard = false;      // true when you are in the Camp yard

// ---------- little helpers ----------

// Is a number (or text) a plain number? Used when reading old saves.
function num3d(v, fallback) { return typeof v === 'number' && isFinite(v) ? v : fallback; }

// Adds the things this file keeps on the hero. Old saves do not have them, so this fills the gaps.
function ensure3d() {
  if (!p) return;
  var d = p.d3;
  if (!d || typeof d !== 'object') d = p.d3 = {};
  if (!d.mats) d.mats = {};
  ['wood', 'stone', 'gold'].forEach(function (k) { d.mats[k] = num3d(d.mats[k], 0); });
  if (!d.built) d.built = {};
  if (!d.gear) d.gear = {};
  if (!d.brew) d.brew = {};
  ['speed', 'strength', 'giant'].forEach(function (k) { d.brew[k] = num3d(d.brew[k], 0); });
  if (!d.jobs) d.jobs = {};
  if (!d.fr) d.fr = {};
  d.fire = num3d(d.fire, 0);
  d.hens = num3d(d.hens, 0);
  d.eggs = num3d(d.eggs, 0);
  d.bank = num3d(d.bank, 0);
  d.vis = num3d(d.vis, 0);
  d.visFights = num3d(d.visFights, -1);
  d.playVis = num3d(d.playVis, -1);
  d.museumVis = num3d(d.museumVis, -1);
  d.watchVis = num3d(d.watchVis, -1);
  d.strT = num3d(d.strT, 0);
  if (d.ready === undefined) d.ready = '';
  if (d.merchant === undefined) d.merchant = null;
  if (d.raid === undefined) d.raid = false;
  d.sUsed = !!d.sUsed;
}

// Things the game remembers for every hero (settings, stickers, past heroes).
function ensureMeta3d() {
  if (!META.set3d || typeof META.set3d !== 'object') META.set3d = {};
  if (!META.stickers || typeof META.stickers !== 'object') META.stickers = {};
  if (!(META.heroes instanceof Array)) META.heroes = [];
  if (typeof META.giftDay !== 'string') META.giftDay = '';
  if (typeof META.festDay !== 'string') META.festDay = '';
  META.slot = (META.slot === 2 || META.slot === 3) ? META.slot : 1;
}

var oldMoreHeroStuff3d = moreHeroStuff;
moreHeroStuff = function (h) {
  oldMoreHeroStuff3d(h);
  h.d3 = null;    // filled in by ensure3d the first time it is needed
};

// New badges for this round.
BADGES.push({ id: 'camper', name: 'Camp Builder', how: 'Build every building in the Camp yard.' });
BADGES.push({ id: 'stickers', name: 'Sticker Star', how: 'Fill the whole sticker album.' });

// ---------- settings ----------

var SET_DEFAULTS = { vol: 2, music: false, big: false, cb: false, calm: false, lefty: false, pad: true, aim: false, slow: true, confetti: true };

// What is a setting set to? (Settings are remembered on this computer.)
function setting(name) {
  var s = META.set3d;
  return s && s[name] !== undefined ? s[name] : SET_DEFAULTS[name];
}

function setSetting(name, value) {
  ensureMeta3d();
  META.set3d[name] = value;
  saveMeta();
  applySettings3d();
}

// Puts the settings to work: the text size and colour classes on the page.
function applySettings3d() {
  var b = document.body;
  if (!b) return;
  b.classList.toggle('big3d', !!setting('big'));
  b.classList.toggle('cb3d', !!setting('cb'));
  if (setting('calm')) shake = 0;
}

// A few lines of style for the options, added by this file so index.html stays small.
function addStyles3d() {
  var s = document.createElement('style');
  s.textContent = [
    'body.big3d #screen p { font-size: 21px; max-width: 620px; }',
    'body.big3d #screen h2 { font-size: 30px; }',
    'body.big3d #screen button { font-size: 20px; }',
    'body.big3d #screen label { font-size: 19px; }',
    'body.big3d #help { font-size: 18px; color: #ddd; }',
    'body.big3d .power { font-size: 20px; }',
    'body.cb3d .pick.on { outline: 3px solid #fff; text-decoration: underline; }',
    'body.cb3d .pick.on::before { content: "> "; }',
    'body.cb3d .swatch.on { outline: 3px solid #000; border-color: #fff; }',
    '#confetti3d { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; z-index: 5; border-radius: 12px; }',
    '#photohint3d { display: none; font-size: 15px; color: #ddd; text-align: center; margin-top: 8px; }',
    'body.photo3d #photohint3d { display: block; }',
    'body.photo3d #powers, body.photo3d #touch, body.photo3d #help { display: none; }'
  ].join('\n');
  document.head.appendChild(s);
}
addStyles3d();

// A line under the picture that only shows in photo mode.
var photoHint3d = el('div', 'Photo mode! Press F, or click the picture, to carry on playing.');
photoHint3d.id = 'photohint3d';
document.getElementById('stage').parentNode.insertBefore(photoHint3d, document.getElementById('powers'));

// When the saved extras are loaded at the start, put the settings to work.
var oldLoadMeta3d = loadMeta;
loadMeta = function () {
  oldLoadMeta3d();
  ensureMeta3d();
  applySettings3d();
};
ensureMeta3d();

// ---------- 67: sounds (with a volume and an off switch) ----------

// 0 is off. The other numbers are quiet, normal and loud.
function volume3d() {
  var v = setting('vol');
  return v === 0 ? 0 : v === 1 ? 0.5 : v === 3 ? 1.8 : 1;
}

// One note. It does nothing at all if the sound is off or the browser has no audio.
function tone3d(freq, len, delay, type, gain) {
  var v = volume3d();
  if (!v) return;
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + (delay || 0);
    if (type) o.type = type;
    o.frequency.value = freq;
    g.gain.value = (gain || 0.04) * v;
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t + len);
  } catch (e) {}
}

// The old beep, now with the volume setting.
beep = function (freq, len) { tone3d(freq, len, 0, '', 0.04); };

// Small tunes for things that happen: [pitch, length, wait before it].
var SFX3D = {
  coin: [[1200, 0.05, 0], [1600, 0.07, 0.05]],
  hurt: [[320, 0.1, 0], [200, 0.16, 0.09]],
  pop: [[500, 0.05, 0], [700, 0.05, 0.05], [900, 0.07, 0.1]],
  win: [[523, 0.12, 0], [659, 0.12, 0.12], [784, 0.12, 0.24], [1047, 0.3, 0.36]],
  click: [[800, 0.03, 0]],
  build: [[200, 0.1, 0], [150, 0.1, 0.12], [300, 0.16, 0.24]],
  gift: [[700, 0.08, 0], [900, 0.08, 0.08], [1100, 0.14, 0.16]],
  emote: [[900, 0.05, 0], [1200, 0.06, 0.07]],
  egg: [[600, 0.05, 0], [450, 0.08, 0.06]]
};
var sfxLast3d = {};

// Plays one of the little tunes. The same one can not play twice in a blink.
function sfx(name) {
  var list = SFX3D[name];
  if (!list || !volume3d()) return;
  var now = Date.now();
  if (sfxLast3d[name] && now - sfxLast3d[name] < 70) return;
  sfxLast3d[name] = now;
  list.forEach(function (n) { tone3d(n[0], n[1], n[2], 'triangle', 0.05); });
}

// Every new button makes a tiny click.
var oldButton3d = button;
button = function (text, cls, onClick) {
  var b = oldButton3d(text, cls, onClick);
  b.addEventListener('click', function () { sfx('click'); });
  return b;
};

// ---------- 68: background music (on or off) ----------

// Each tune is a list of notes. 0 is a rest.
var BGM3D = {
  camp: { step: 0.5, notes: [262, 330, 392, 330, 294, 349, 440, 349, 262, 330, 392, 523, 440, 392, 330, 0] },
  fight: { step: 0.26, notes: [330, 330, 392, 330, 294, 294, 349, 294, 262, 330, 392, 440, 392, 330, 294, 0] }
};
var bgm3d = { name: '', i: 0, next: 0 };

// Plays the next note of the tune. Does nothing when the music is off, or when the music box at camp is playing.
function bgmTick3d() {
  if (!setting('music') || !volume3d()) { bgm3d.name = ''; return; }
  var name = inCamp ? 'camp' : 'fight';
  if (inCamp && META.tune) return;
  if (bgm3d.name !== name) { bgm3d.name = name; bgm3d.i = 0; bgm3d.next = clock; }
  if (clock < bgm3d.next) return;
  var tune = BGM3D[name], note = tune.notes[bgm3d.i];
  if (note) tone3d(note, tune.step * 0.9, 0, 'triangle', 0.018);
  bgm3d.next = clock + tune.step;
  bgm3d.i = (bgm3d.i + 1) % tune.notes.length;
}

// ---------- 69 and 70: big text, colour-friendly, calm mode ----------

// Calm mode: nothing shakes and nothing flashes. (Big text and colour-friendly are styles, see addStyles3d.)
var oldDraw3d = draw;
draw = function () {
  if (setting('calm')) {
    shake = 0;
    monsters.forEach(function (m) { m.flash = 0; });
  }
  if (photoOn3d) drawPhoto3d(oldDraw3d);
  else oldDraw3d();
};

// In calm mode the flickering lights and sand gusts stand still.
var oldDrawPlaceTop3d = drawPlaceTop;
drawPlaceTop = function () {
  if (setting('calm') && place && (place.id === 'castle' || place.id === 'desert')) {
    var keep = clock;
    clock = 0.4;
    try { oldDrawPlaceTop3d(); } finally { clock = keep; }
    return;
  }
  oldDrawPlaceTop3d();
};

// Colour-friendly: hearts and floor dangers get white outlines, so you do not need to tell colours apart.
var oldDrawHeart3d = drawHeart;
drawHeart = function (x, y, full) {
  oldDrawHeart3d(x, y, full);
  if (!setting('cb')) return;
  var c = ctx;
  c.strokeStyle = full ? '#ffffff' : 'rgba(255,255,255,0.8)';
  c.lineWidth = 2;
  if (!full) c.setLineDash([3, 3]);
  c.stroke();
  c.setLineDash([]);
};

var oldDrawHazard3d = drawHazard;
drawHazard = function (h) {
  oldDrawHazard3d(h);
  if (!setting('cb') || !h.r) return;
  var c = ctx;
  c.strokeStyle = '#ffffff'; c.lineWidth = 3;
  c.setLineDash([8, 6]);
  c.beginPath(); c.arc(h.x, h.y, h.r + 3, 0, 7); c.stroke();
  c.setLineDash([]);
};

// ---------- 74: photo mode ----------

var photoOn3d = false;

// Draws the game once, but throws away everything drawn after the picture itself (hearts, words and bars).
function drawPhoto3d(real) {
  var c = ctx, depth = 0, proto = Object.getPrototypeOf(c);
  var names = ['fill', 'stroke', 'fillText', 'strokeText', 'fillRect', 'strokeRect'];
  var nothing = function () {};
  c.save = function () { depth += 1; proto.save.call(c); };
  c.restore = function () {
    depth -= 1;
    proto.restore.call(c);
    if (depth <= 0) names.forEach(function (n) { c[n] = nothing; });
  };
  try { real(); } finally {
    delete c.save; delete c.restore;
    names.forEach(function (n) { delete c[n]; });
  }
}

// Freezes the game and hides the words. Press F again to carry on.
function togglePhoto3d() {
  photoOn3d = !photoOn3d;
  document.body.classList.toggle('photo3d', photoOn3d);
  if (photoOn3d) { keys = {}; swordHeld = false; }
}

// ---------- 71, 77: left-handed keys and emotes ----------

// Left-handed keys: I J K L move, Enter hits, U rolls, O is super, H is a potion, Y talks, 8 9 0 are powers 1 2 3.
var LEFTY3D = { KeyI: 'KeyW', KeyJ: 'KeyA', KeyK: 'KeyS', KeyL: 'KeyD', Enter: 'Space', KeyU: 'ShiftLeft', KeyO: 'KeyX', KeyH: 'KeyQ', KeyY: 'KeyE', Digit8: 'Digit1', Digit9: 'Digit2', Digit0: 'Digit3' };

window.addEventListener('keydown', function (e) {
  if (!setting('lefty') || twoP || (e.target && e.target.tagName === 'INPUT')) return;
  var to = LEFTY3D[e.code];
  if (!to) return;
  keys[to] = true;
  if (!playing || e.repeat) return;
  if (to.indexOf('Digit') === 0) usePower(Number(to.slice(5)) - 1);
  else extraKey(to);
  if (e.code === 'Enter') e.preventDefault();
}, true);
window.addEventListener('keyup', function (e) {
  var to = LEFTY3D[e.code];
  if (to) keys[to] = false;
}, true);

var emote3d = { kind: '', t: 0, danceT: 0 };

// Wave, laugh or dance. Keys Z, N and M.
function doEmote3d(kind) {
  if (!p || !playing || emote3d.t > 0.5) return;
  emote3d.kind = kind; emote3d.t = 1.6;
  if (kind === 'wave') shout(p, 'Hello!');
  else if (kind === 'laugh') shout(p, 'Ha ha ha!');
  else { shout(p, 'Dance time!'); emote3d.danceT = 2.5; p.dancing = true; }
  p.shoutT = 1.6;
  sfx('emote');
}

var oldExtraKey3d = extraKey;
extraKey = function (code) {
  if (code === 'KeyZ') { doEmote3d('wave'); return; }
  if (code === 'KeyN') { doEmote3d('laugh'); return; }
  if (code === 'KeyM') { doEmote3d('dance'); return; }
  if (code === 'KeyF') { togglePhoto3d(); return; }
  oldExtraKey3d(code);
};

// Something for touch screens: one button that cycles through the three emotes.
(function () {
  var more = document.getElementById('more');
  if (!more) return;
  var next = 0, kinds = ['wave', 'laugh', 'dance'];
  var b = document.createElement('button');
  b.textContent = 'Emote';
  b.addEventListener('click', function () { if (playing) { doEmote3d(kinds[next % 3]); next += 1; } });
  more.appendChild(b);
})();

// The little pictures that go with each emote.
function drawEmote3d() {
  if (emote3d.t <= 0 || !p) return;
  var c = ctx, t = clock * 12, x = p.x, y = p.y;
  c.save();
  if (emote3d.kind === 'wave') {
    c.strokeStyle = '#ffffff'; c.lineWidth = 3;
    for (var i = 0; i < 3; i++) {
      c.beginPath(); c.arc(x + 26, y - 24, 8 + i * 6 + Math.sin(t) * 2, -1.2 + Math.sin(t) * 0.3, 1.2 + Math.sin(t) * 0.3); c.stroke();
    }
  } else if (emote3d.kind === 'laugh') {
    c.fillStyle = '#ffd84a';
    for (var j = 0; j < 3; j++) { c.beginPath(); c.arc(x - 24 + j * 24, y - 52 + Math.sin(t + j) * 5, 4, 0, 7); c.fill(); }
  } else {
    c.fillStyle = '#ff7fd0'; c.strokeStyle = '#ff7fd0'; c.lineWidth = 2;
    for (var k = 0; k < 3; k++) {
      var nx = x - 30 + k * 30, ny = y - 56 - Math.abs(Math.sin(t * 0.5 + k)) * 14;
      c.beginPath(); c.arc(nx, ny, 4, 0, 7); c.fill();
      c.beginPath(); c.moveTo(nx + 4, ny); c.lineTo(nx + 4, ny - 14); c.stroke();
    }
  }
  c.restore();
}

var oldDrawRound3bTop3d = drawRound3bTop;
drawRound3bTop = function () {
  oldDrawRound3bTop3d();
  drawEmote3d();
};

// ---------- 72: gamepad ----------

var pad3d = { stick: false, hit: false, prev: [] };

// Reads the first gamepad. Left stick or d-pad moves. A hits, B rolls, X is super, Y is a potion, bumpers use powers 1 and 2, Start pauses.
function padTick3d() {
  if (!setting('pad')) return;
  var list = [], g = null, i;
  try { list = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { list = []; }
  for (i = 0; i < list.length; i++) if (list[i] && list[i].connected !== false) { g = list[i]; break; }
  if (!g) {
    if (pad3d.stick) { stick.x = 0; stick.y = 0; pad3d.stick = false; }
    if (pad3d.hit) { swordHeld = false; pad3d.hit = false; }
    return;
  }
  var ax = g.axes && g.axes.length > 1 ? g.axes[0] : 0, ay = g.axes && g.axes.length > 1 ? g.axes[1] : 0;
  var btn = function (n) { return !!(g.buttons && g.buttons[n] && g.buttons[n].pressed); };
  if (btn(14)) ax = -1;
  if (btn(15)) ax = 1;
  if (btn(12)) ay = -1;
  if (btn(13)) ay = 1;
  if (Math.hypot(ax, ay) > 0.3) { stick.x = ax; stick.y = ay; pad3d.stick = true; }
  else if (pad3d.stick) { stick.x = 0; stick.y = 0; pad3d.stick = false; }
  if (btn(0)) { swordHeld = true; pad3d.hit = true; }
  else if (pad3d.hit) { swordHeld = false; pad3d.hit = false; }
  // buttons that do one thing each time they are pressed
  var now = [btn(1), btn(2), btn(3), btn(4), btn(5), btn(9), btn(8)];
  var fresh = function (n) { return now[n] && !pad3d.prev[n]; };
  if (playing) {
    if (fresh(0)) extraKey('ShiftLeft');
    if (fresh(1)) extraKey('KeyX');
    if (fresh(2)) extraKey('KeyQ');
    if (fresh(3)) usePower(0);
    if (fresh(4)) usePower(1);
    if (fresh(5)) pauseGame();
    if (fresh(6)) togglePhoto3d();
  }
  pad3d.prev = now;
}

// Start also carries on from the pause menu (the game loop is not running then, so look every so often).
setInterval(function () {
  if (!setting('pad') || typeof pauseOpen !== 'function' || !pauseOpen()) return;
  var list = [], g = null, i;
  try { list = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return; }
  for (i = 0; i < list.length; i++) if (list[i]) { g = list[i]; break; }
  var down = !!(g && g.buttons && g.buttons[9] && g.buttons[9].pressed);
  if (down && !pad3d.startHeld) backToPlay();
  pad3d.startHeld = down;
}, 150);

// ---------- 73: mouse aim ----------

var mouse3d = { x: 400, y: 250, seen: false, down: false };

function mouseSpot3d(e) {
  var b = canvas.getBoundingClientRect();
  mouse3d.x = (e.clientX - b.left) * canvas.width / b.width;
  mouse3d.y = (e.clientY - b.top) * canvas.height / b.height;
  mouse3d.seen = true;
}

canvas.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') mouseSpot3d(e); });
canvas.addEventListener('pointerdown', function (e) {
  if (photoOn3d) { togglePhoto3d(); return; }
  if (e.pointerType === 'touch' || e.button !== 0 || !setting('aim') || !playing) return;
  mouseSpot3d(e);
  mouse3d.down = true;
  swordHeld = true;
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(function (name) {
  canvas.addEventListener(name, function () { if (mouse3d.down) { mouse3d.down = false; swordHeld = false; } });
});

// Face the mouse (but not in two-player games, and only after the mouse has moved over the picture).
function aimOn3d() { return !!(setting('aim') && !twoP && mouse3d.seen && p); }
function aimAtMouse3d() {
  if (aimOn3d()) p.facing = Math.atan2(mouse3d.y - p.y, mouse3d.x - p.x);
}

var oldSwingSword3d = swingSword;
swingSword = function (h) {
  if (h === p) aimAtMouse3d();
  oldSwingSword3d(h);
};

// ---------- 75: slow motion on the last hit of a boss ----------

var slowT3d = 0;

// A beaten boss makes the world go slow for a moment.
function bossSlow3d(m) {
  if (!setting('slow') || setting('calm')) return;
  var last = m.kind === 'boss' || (m.bar && !queue.length && monsters.filter(function (o) { return o !== m && o.kind !== 'dummy' && o.kind !== 'tagger'; }).length === 0);
  if (!last || inCamp) return;
  slowT3d = 1.4;
  effects.push({ type: 'ring', x: m.x, y: m.y, r: 10, max: 140, life: 0.8, color: '#ffffff' });
}

// ---------- 76: confetti and fireworks ----------

var confetti3d = null;

// Starts a burst of confetti (or fireworks) over the picture. It tidies itself away.
function confettiBurst3d(kind) {
  if (!setting('confetti') || setting('calm')) return;
  stopConfetti3d();
  var cv = document.createElement('canvas');
  cv.id = 'confetti3d';
  cv.width = 800; cv.height = 500;
  document.getElementById('stage').appendChild(cv);
  var c = cv.getContext('2d'), bits = [], i, left = kind === 'fireworks' ? 5.5 : 3.5;
  var cols = ['#ff4a4a', '#ffd84a', '#4adf5a', '#4a9fff', '#b04aff', '#ff7fd0'];
  if (kind === 'fireworks') bits.fire = 0.2;
  for (i = 0; i < 90; i++) bits.push({ x: Math.random() * 800, y: -Math.random() * 300, vy: 90 + Math.random() * 150, vx: Math.random() * 60 - 30, c: cols[i % 6], s: Math.random() * 6 });
  var sparks = [];
  confetti3d = { cv: cv, left: left, timer: setInterval(function () {
    var dt = 0.04;
    left -= dt;
    c.clearRect(0, 0, 800, 500);
    bits.forEach(function (b) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y > 510) { if (left > 1.2) { b.y = -10; b.x = Math.random() * 800; } else return; }
      c.fillStyle = b.c;
      c.fillRect(b.x, b.y, 8, 4 + Math.sin(left * 6 + b.s) * 3);
    });
    if (kind === 'fireworks') {
      bits.fire -= dt;
      if (bits.fire <= 0 && left > 1) {
        bits.fire = 0.45;
        var cx = 120 + Math.random() * 560, cy = 80 + Math.random() * 200, col = cols[Math.floor(Math.random() * 6)];
        for (var k = 0; k < 18; k++) sparks.push({ x: cx, y: cy, vx: Math.cos(k / 18 * 6.283) * 130, vy: Math.sin(k / 18 * 6.283) * 130, life: 1, c: col });
      }
      sparks = sparks.filter(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 90 * dt; s.life -= dt; return s.life > 0; });
      sparks.forEach(function (s) { c.globalAlpha = Math.max(0, s.life); c.fillStyle = s.c; c.beginPath(); c.arc(s.x, s.y, 3, 0, 7); c.fill(); });
      c.globalAlpha = 1;
    }
    if (left <= 0) stopConfetti3d();
  }, 40) };
}

function stopConfetti3d() {
  if (!confetti3d) return;
  clearInterval(confetti3d.timer);
  if (confetti3d.cv.parentNode) confetti3d.cv.parentNode.removeChild(confetti3d.cv);
  confetti3d = null;
}

// ---------- the settings screens ----------

// A button that turns something on or off.
function toggle3d(label, name, redo) {
  var on = !!setting(name);
  return button(label + ': ' + (on ? 'on' : 'off'), 'pick' + (on ? ' on' : ''), function () { setSetting(name, !on); redo(); });
}

// Settings has two short pages. "back" is where Back goes (the title screen or the pause menu).
function settingsScreen(back, page) {
  ensureMeta3d();
  page = page || 0;
  var again = function () { settingsScreen(back, page); };
  if (page === 0) {
    var vols = ['Off', 'Quiet', 'Normal', 'Loud'].map(function (name, i) {
      return button(name, 'pick' + (setting('vol') === i ? ' on' : ''), function () { setSetting('vol', i); sfx('coin'); again(); });
    });
    show([
      el('h2', 'Settings: sound and screen'),
      row([el('label', 'Sound')].concat(vols)),
      row([toggle3d('Music', 'music', again), toggle3d('Big text', 'big', again)]),
      row([toggle3d('Colour-friendly', 'cb', again), toggle3d('Calm mode (no shaking or flashes)', 'calm', again)]),
      row([toggle3d('Confetti when you win', 'confetti', again)]),
      row([button('More settings', '', function () { settingsScreen(back, 1); }), button('Back', 'big', back)])
    ]);
    return;
  }
  var slots = [1, 2, 3].map(function (n) {
    var s = oldFetchStore3d(n === 1 ? 'mythhero-save' : 'mythhero-save-' + n);
    var text = 'Slot ' + n + ': ' + (s && s.p && s.hero ? s.hero.name + ', level ' + (s.level + 1) : 'empty');
    return button(text, 'pick' + (META.slot === n ? ' on' : ''), function () { META.slot = n; saveMeta(); again(); });
  });
  var pads = false;
  try { pads = !!(navigator.getGamepads && Array.prototype.some.call(navigator.getGamepads(), function (g) { return g; })); } catch (e) {}
  show([
    el('h2', 'Settings: controls and fun'),
    row([toggle3d('Left-handed keys', 'lefty', again), toggle3d('Gamepad' + (pads ? ' (found!)' : ''), 'pad', again)]),
    row([toggle3d('Mouse aim', 'aim', again), toggle3d('Slow motion boss hit', 'slow', again)]),
    el('p', 'Left-handed: I J K L move, Enter hits, U rolls, O is super, H is a potion. Emotes: Z wave, N laugh, M dance. Photo mode: F.'),
    row(slots),
    el('p', 'Pick the slot, then start or carry on. A new game saves in the slot you picked.'),
    row([
      back === titleScreen ? button('Back', 'big', back) : button('Photo mode', '', function () { backToPlay(); togglePhoto3d(); }),
      button('Sound and screen', '', function () { settingsScreen(back, 0); })
    ].concat(back === titleScreen ? [] : [button('Back', 'big', back)]))
  ]);
}

// The title screen and the pause menu each get one Settings button.
var oldTitle3d = titleScreen;
titleScreen = function () {
  oldTitle3d();
  ensureMeta3d();
  var rows = screenEl.querySelectorAll('.row'), last = rows[rows.length - 1];
  var b = button('Settings', '', function () { settingsScreen(titleScreen, 0); });
  if (last) last.appendChild(b); else screenEl.appendChild(b);
  if (META.slot !== 1) {
    var note = el('p', 'Using save slot ' + META.slot + '.');
    note.style.color = '#ffd84a';
    screenEl.appendChild(note);
  }
};

var oldOpenPause3d = openPause;
openPause = function () {
  oldOpenPause3d();
  var rows = screenEl.querySelectorAll('.row'), last = rows[rows.length - 1];
  var b = button('Settings', '', function () { settingsScreen(openPause, 0); });
  if (last) last.appendChild(b);
};

// ---------- 81: three save slots ----------

// Slot 1 is the old save place, so old saves still load. Slots 2 and 3 have their own places.
function slotKey3d(key) {
  if (key === 'mythhero-save' && (META.slot === 2 || META.slot === 3)) return key + '-' + META.slot;
  return key;
}
var oldFetchStore3d = fetchStore;
fetchStore = function (key) { return oldFetchStore3d(slotKey3d(key)); };
var oldStore3d = store;
store = function (key, value) { oldStore3d(slotKey3d(key), value); };

// ---------- 54: wood, stone and gold ----------

var MATS3D = ['wood', 'stone', 'gold'];
var MAT_COLOURS3D = { wood: '#8a5a2b', stone: '#9aa3b2', gold: '#f2c230' };

// How many of a material do you have? (Berries count too, for the potion recipes.)
function have3d(k) {
  ensure3d();
  return k === 'berries' ? p.berries : p.d3.mats[k] || 0;
}
function take3d(k, n) {
  if (k === 'berries') p.berries -= n;
  else p.d3.mats[k] -= n;
}
function add3d(k, n) {
  ensure3d();
  p.d3.mats[k] = (p.d3.mats[k] || 0) + n;
}
function canPay3d(cost) {
  return Object.keys(cost).every(function (k) { return have3d(k) >= cost[k]; });
}
function pay3d(cost) {
  Object.keys(cost).forEach(function (k) { take3d(k, cost[k]); });
}
function costText3d(cost) {
  return Object.keys(cost).map(function (k) { return cost[k] + ' ' + k; }).join(', ');
}
function matsLine3d() {
  ensure3d();
  return 'You have ' + p.d3.mats.wood + ' wood, ' + p.d3.mats.stone + ' stone and ' + p.d3.mats.gold + ' gold.';
}

// A wood, stone or gold pickup lies on the floor.
function dropMat3d(x, y, kind) {
  var r = Math.random();
  pickups.push({ type: kind || (r < 0.45 ? 'wood' : r < 0.85 ? 'stone' : 'gold'), x: x, y: y });
}

var oldGrabPickup3d = grabPickup;
grabPickup = function (h) {
  if (MATS3D.indexOf(h.type) < 0) return oldGrabPickup3d(h);
  if (!heroNear(h, 26)) return true;
  add3d(h.type, 1);
  toast('+1 ' + h.type + ' (you have ' + p.d3.mats[h.type] + ')');
  sfx('coin');
  return false;
};

var oldDrawPickup3d = drawPickup;
drawPickup = function (h) {
  if (MATS3D.indexOf(h.type) < 0) { oldDrawPickup3d(h); return; }
  var c = ctx, bob = Math.sin(clock * 5 + h.x) * 2;
  c.save();
  c.translate(h.x, h.y + bob);
  if (h.type === 'wood') {
    c.fillStyle = '#8a5a2b'; c.fillRect(-9, -4, 18, 8);
    c.fillStyle = '#c9a36a'; c.beginPath(); c.arc(9, 0, 4, 0, 7); c.fill();
    c.strokeStyle = '#5a3a1b'; c.lineWidth = 1; c.beginPath(); c.arc(9, 0, 2, 0, 7); c.stroke();
  } else if (h.type === 'stone') {
    c.fillStyle = '#9aa3b2';
    c.beginPath(); c.moveTo(-8, 5); c.lineTo(-6, -5); c.lineTo(2, -8); c.lineTo(8, -1); c.lineTo(6, 6); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(-3, -4, 4, 3);
  } else {
    c.fillStyle = '#f2c230';
    c.beginPath(); c.moveTo(-8, 4); c.lineTo(-4, -5); c.lineTo(3, -7); c.lineTo(8, 0); c.lineTo(5, 6); c.fill();
    c.fillStyle = '#fff3b0'; c.fillRect(-2, -3, 3, 3);
  }
  c.restore();
};

// ---------- 66: friends level up and get weapons ----------

var FR_NEED3D = [0, 6, 16, 32];
var FR_WEAPONS3D = ['a wooden stick', 'a slingshot', 'a bronze spear', 'a star wand'];

function friendXp3d(i) { ensure3d(); return p.d3.fr[i] || 0; }
function friendLevel3d(i) {
  var lv = 1, xp = friendXp3d(i);
  FR_NEED3D.forEach(function (need, k) { if (xp >= need) lv = k + 1; });
  return lv;
}

function gainFriendXp3d(i, n) {
  if (i < 0 || i > 4) return;
  var before = friendLevel3d(i);
  p.d3.fr[i] = friendXp3d(i) + n;
  var after = friendLevel3d(i);
  if (after > before) toast(myth.friends[i] + ' is level ' + after + ' and has ' + FR_WEAPONS3D[after - 1] + '!');
}

// A friend who fights beside you hits harder as they level up.
var oldAllyDamage3d = allyDamage;
allyDamage = function (a) {
  if (a.type === 'friend' && p) {
    var i = FRIEND_LOOKS.indexOf(a.look);
    if (i >= 0) return 2 + friendLevel3d(i) - 1;
  }
  return oldAllyDamage3d(a);
};

// ---------- 78: stickers ----------

var STICKERS3D = [
  { name: 'Gold star', shape: 'star', c: '#ffd84a' }, { name: 'Pink star', shape: 'star', c: '#ff7fd0' },
  { name: 'Red heart', shape: 'heart', c: '#f23a4a' }, { name: 'Teal heart', shape: 'heart', c: '#4ad8e8' },
  { name: 'Silver moon', shape: 'moon', c: '#cfd8ff' }, { name: 'Gold moon', shape: 'moon', c: '#f2c230' },
  { name: 'Sunny sun', shape: 'sun', c: '#ffb020' }, { name: 'Cool sun', shape: 'sun', c: '#7fd6ff' },
  { name: 'Daisy', shape: 'flower', c: '#ffffff' }, { name: 'Pink flower', shape: 'flower', c: '#ff7fd0' },
  { name: 'Fluffy cloud', shape: 'cloud', c: '#ffffff' }, { name: 'Storm cloud', shape: 'cloud', c: '#8f9ab0' },
  { name: 'Blue fish', shape: 'fish', c: '#3f8fe0' }, { name: 'Orange fish', shape: 'fish', c: '#e8883a' },
  { name: 'Little crown', shape: 'crown', c: '#f2c230' }, { name: 'Purple crown', shape: 'crown', c: '#8f5fe0' },
  { name: 'Dragon egg', shape: 'egg', c: '#8f5fe0' }, { name: 'Forest egg', shape: 'egg', c: '#3fae5f' },
  { name: 'Green gem', shape: 'gem', c: '#3fae5f' }, { name: 'Blue gem', shape: 'gem', c: '#4ad8e8' },
  { name: 'Lightning', shape: 'bolt', c: '#ffe34a' }, { name: 'Purple bolt', shape: 'bolt', c: '#b565ff' },
  { name: 'Magic hat', shape: 'hat', c: '#3f6fe0' }, { name: 'Red hat', shape: 'hat', c: '#d9482b' }
];

function stickerCount3d() {
  ensureMeta3d();
  var n = 0;
  STICKERS3D.forEach(function (s, i) { if (META.stickers[i]) n += 1; });
  return n;
}

// Gives a sticker you do not have yet. Gives back its name, or '' when the album is full.
function giveSticker3d(quiet) {
  ensureMeta3d();
  var left = [];
  STICKERS3D.forEach(function (s, i) { if (!META.stickers[i]) left.push(i); });
  if (!left.length) return '';
  var pick = left[Math.floor(Math.random() * left.length)];
  META.stickers[pick] = true;
  saveMeta();
  if (!quiet) toast('New sticker: ' + STICKERS3D[pick].name + '!');
  if (stickerCount3d() >= STICKERS3D.length) award('stickers');
  return STICKERS3D[pick].name;
}

// One sticker, drawn with shapes. "have" false draws it as a grey question mark.
function drawSticker3d(c, x, y, def, have) {
  c.save();
  c.translate(x, y);
  c.fillStyle = have ? '#ffffff' : '#4a4766';
  c.beginPath(); c.arc(0, 0, 22, 0, 7); c.fill();
  c.strokeStyle = have ? '#d8d4ea' : '#5d5a7a'; c.lineWidth = 2; c.stroke();
  if (!have) {
    c.fillStyle = '#8a86aa'; c.font = 'bold 22px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText('?', 0, 8);
    c.restore();
    return;
  }
  c.fillStyle = def.c; c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.5;
  var s = def.shape, i;
  if (s === 'star') {
    c.beginPath();
    for (i = 0; i < 10; i++) { var r = i % 2 ? 6 : 15, a = -1.57 + i * 0.628; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fill(); c.stroke();
  } else if (s === 'heart') {
    c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-22, -2, -10, -18, 0, -6); c.bezierCurveTo(10, -18, 22, -2, 0, 12); c.fill(); c.stroke();
  } else if (s === 'moon') {
    c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(7, -3, 12, 0, 7); c.fill();
  } else if (s === 'sun') {
    c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill(); c.stroke();
    for (i = 0; i < 8; i++) { c.beginPath(); c.moveTo(Math.cos(i * 0.785) * 11, Math.sin(i * 0.785) * 11); c.lineTo(Math.cos(i * 0.785) * 16, Math.sin(i * 0.785) * 16); c.stroke(); }
  } else if (s === 'flower') {
    for (i = 0; i < 5; i++) { c.beginPath(); c.arc(Math.cos(i * 1.257) * 8, Math.sin(i * 1.257) * 8, 6, 0, 7); c.fill(); c.stroke(); }
    c.fillStyle = '#f2c230'; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill();
  } else if (s === 'cloud') {
    c.beginPath(); c.arc(-8, 3, 7, 0, 7); c.arc(0, -3, 9, 0, 7); c.arc(9, 3, 7, 0, 7); c.fill();
    c.fillRect(-8, 3, 17, 7);
  } else if (s === 'fish') {
    c.beginPath(); c.ellipse(-2, 0, 11, 7, 0, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(8, 0); c.lineTo(15, -7); c.lineTo(15, 7); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(-8, -2, 1.6, 0, 7); c.fill();
  } else if (s === 'crown') {
    c.beginPath(); c.moveTo(-13, 8); c.lineTo(-13, -8); c.lineTo(-6, 0); c.lineTo(0, -10); c.lineTo(6, 0); c.lineTo(13, -8); c.lineTo(13, 8); c.closePath(); c.fill(); c.stroke();
  } else if (s === 'egg') {
    c.beginPath(); c.ellipse(0, 1, 10, 14, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-7, -2, 14, 3); c.fillRect(-6, 5, 12, 3);
  } else if (s === 'gem') {
    c.beginPath(); c.moveTo(0, -14); c.lineTo(12, -2); c.lineTo(0, 14); c.lineTo(-12, -2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.moveTo(0, -12); c.lineTo(-6, -2); c.lineTo(0, -2); c.fill();
  } else if (s === 'bolt') {
    c.beginPath(); c.moveTo(4, -15); c.lineTo(-8, 3); c.lineTo(-1, 3); c.lineTo(-4, 15); c.lineTo(9, -4); c.lineTo(2, -4); c.closePath(); c.fill(); c.stroke();
  } else {
    c.beginPath(); c.moveTo(-13, 9); c.lineTo(13, 9); c.lineTo(5, 7); c.lineTo(0, -14); c.lineTo(-5, 7); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffd84a'; c.fillRect(-9, 5, 18, 4);
  }
  c.restore();
}

function stickerScreen() {
  ensureMeta3d();
  var cols = 8, rows = Math.ceil(STICKERS3D.length / cols);
  var cv = document.createElement('canvas');
  cv.width = 520; cv.height = rows * 56 + 4;
  var c = cv.getContext('2d');
  STICKERS3D.forEach(function (def, i) {
    drawSticker3d(c, 32 + (i % cols) * 65, 30 + Math.floor(i / cols) * 56, def, !!META.stickers[i]);
  });
  var n = stickerCount3d();
  show([
    el('h2', 'Sticker album: ' + n + ' of ' + STICKERS3D.length),
    cv,
    el('p', n >= STICKERS3D.length ? 'The album is FULL. You are a Sticker Star!' : 'Win levels, places and gifts to get new stickers.'),
    button('Back', 'big', backToPlay)
  ]);
}

// ---------- 79: the daily gift ----------

var GIFTS3D = [
  { text: '15 coins', give: function () { p.coins += 15; } },
  { text: 'a shiny gem', give: function () { p.gems += 1; } },
  { text: '3 berries', give: function () { p.berries += 3; } },
  { text: 'a healing potion', give: function () { p.potions += 1; } },
  { text: '2 wood, 2 stone and 1 gold', give: function () { add3d('wood', 2); add3d('stone', 2); add3d('gold', 1); } },
  { text: 'a new sticker', give: function () { if (!giveSticker3d(true)) p.coins += 10; } }
];

function giftToday3d() { return GIFTS3D[new Date().getDate() % GIFTS3D.length]; }
function giftWaiting3d() { ensureMeta3d(); return META.giftDay !== today(); }

function dailyGiftScreen3d() {
  ensureMeta3d();
  var parts = [el('h2', 'The daily gift')];
  if (giftWaiting3d()) {
    parts.push(el('p', 'A new gift box is waiting for you today. One gift every day!'));
    parts.push(button('Open the gift box', 'big', function () {
      var g = giftToday3d();
      META.giftDay = today();
      g.give();
      saveMeta();
      sfx('gift');
      toast('Daily gift: ' + g.text + '!');
      var stickerNote = g.text === 'a new sticker' ? ' Look in the sticker album.' : '';
      show([el('h2', 'You got ' + g.text + '!'), el('p', 'Come back tomorrow for another one.' + stickerNote), button('Back', 'big', backToPlay)]);
      confettiBurst3d('confetti');
    }));
  } else {
    parts.push(el('p', 'You opened today\'s gift. Come back tomorrow!'));
    parts.push(button('Back', 'big', backToPlay));
  }
  show(parts);
}

// ---------- 82: the hall of heroes ----------

// Saves the hero you are playing to the hall (once per game).
function retireHero3d() {
  ensureMeta3d();
  if (!p || !hero) return false;
  var gid = p.gameId || 0;
  var found = META.heroes.some(function (h) { return h.gid === gid && h.name === hero.name && h.myth === myth.id; });
  if (found) return false;
  META.heroes.push({ gid: gid, name: hero.name, myth: myth.id, world: myth.name, level: level + 1, look: JSON.parse(JSON.stringify(hero)), parents: parents() });
  while (META.heroes.length > 12) META.heroes.shift();
  saveMeta();
  return true;
}

function heroesScreen() {
  ensureMeta3d();
  var list = el('div', '', 'row');
  META.heroes.slice(-8).forEach(function (h) {
    var box = el('div', '', 'col');
    box.style.alignItems = 'center';
    var cv = document.createElement('canvas');
    cv.width = 74; cv.height = 90;
    try { drawHero(cv.getContext('2d'), 37, 56, h.look, -0.6, 0, 1.5, 0, 'sword'); } catch (e) {}
    box.appendChild(cv);
    var name = el('small', h.name); name.style.fontWeight = 'bold';
    box.appendChild(name);
    box.appendChild(el('small', h.world + ' myths'));
    list.appendChild(box);
  });
  var canRetire = p && hero && !META.heroes.some(function (h) { return h.gid === (p.gameId || 0) && h.name === hero.name && h.myth === myth.id; });
  var parts = [el('h2', 'Hall of heroes'), el('p', META.heroes.length ? 'Every hero who finished a story, or retired here: ' + META.heroes.length + '.' : 'No heroes yet. Win a story, or retire this hero to put it here.')];
  if (META.heroes.length) parts.push(list);
  parts.push(row([
    canRetire ? button('Put ' + hero.name + ' in the hall', '', function () { retireHero3d(); toast(hero.name + ' is in the hall of heroes!'); heroesScreen(); }) : el('label', ''),
    button('Back', 'big', backToPlay)
  ]));
  show(parts);
}

// A hero who wins the whole story goes in the hall by themselves.
var oldWinScreen3d = winScreen;
winScreen = function (kind) {
  oldWinScreen3d(kind);
  if (p && hero) retireHero3d();
  giveSticker3d(false);
  sfx('win');
  confettiBurst3d('fireworks');
};

// ---------- 80: the hero name maker ----------

var NAME_FIRST3D = ['Brave', 'Swift', 'Bold', 'Lucky', 'Jolly', 'Zippy', 'Wild', 'Sunny', 'Mighty', 'Fuzzy', 'Daring', 'Clever', 'Happy', 'Sparky'];
var NAME_LAST3D = ['Fox', 'Owl', 'Bear', 'Wolf', 'Lion', 'Hawk', 'Star', 'Storm', 'Comet', 'Tiger', 'Falcon', 'Otter', 'Panda', 'Spark'];

// Makes a funny hero name that fits in the name box (12 letters at most).
function makeName3d() {
  var name, tries = 0;
  do {
    name = NAME_FIRST3D[Math.floor(Math.random() * NAME_FIRST3D.length)] + ' ' + NAME_LAST3D[Math.floor(Math.random() * NAME_LAST3D.length)];
    tries += 1;
  } while (name.length > 12 && tries < 60);
  return name.length > 12 ? 'Brave Fox' : name;
}

// The make-your-hero screen gets a Name maker button next to the name.
var oldHeroScreen3d = heroScreen;
heroScreen = function (page, atCamp) {
  oldHeroScreen3d(page, atCamp);
  var box = screenEl.querySelector('input[type=text]');
  if (!box || (typeof page === 'number' && page !== 0)) return;
  var b = button('Name maker', '', function () { box.value = makeName3d(); });
  box.parentNode.appendChild(b);
};

// ---------- 65: festival days ----------

var FESTIVALS3D = [
  { id: 'newyear', name: 'Sparkle Day', m: 1, d: 1, text: 'A brand new year! Sparkles everywhere.' },
  { id: 'heart', name: 'Heart Day', m: 2, d: 14, text: 'Say something kind to a friend today.' },
  { id: 'flower', name: 'Flower Day', m: 3, d: 20, text: 'The first spring flowers pop up.' },
  { id: 'silly', name: 'Silly Day', m: 4, d: 1, text: 'Everyone is allowed to be silly today.' },
  { id: 'kite', name: 'Kite Day', m: 5, d: 5, text: 'Fly a kite and watch it dance.' },
  { id: 'sun', name: 'Sunshine Day', m: 6, d: 21, text: 'The longest day of the year.' },
  { id: 'pet', name: 'Pet Parade', m: 8, d: 26, text: 'All the pets march round the camp.' },
  { id: 'leaf', name: 'Leaf Day', m: 9, d: 22, text: 'Jump in the big piles of leaves.' },
  { id: 'lantern', name: 'Lantern Night', m: 10, d: 31, text: 'Friendly lanterns light up the camp.' },
  { id: 'snow', name: 'Snow Day', m: 12, d: 21, text: 'The shortest day. Time for hot stew.' },
  { id: 'lights', name: 'Winter Lights', m: 12, d: 24, len: 3, text: 'Little lights twinkle all over camp.' }
];

// Is there a festival today (or on the date you give)?
function festivalOn3d(date) {
  if (FESTIVAL_FORCE) return FESTIVALS3D.filter(function (f) { return f.id === FESTIVAL_FORCE; })[0] || null;
  var d = date || new Date(), m = d.getMonth() + 1, day = d.getDate();
  return FESTIVALS3D.filter(function (f) { return f.m === m && day >= f.d && day < f.d + (f.len || 1); })[0] || null;
}

// How many days until the next festival, and which one.
function festivalNext3d() {
  for (var n = 1; n <= 366; n++) {
    var d = new Date(); d.setDate(d.getDate() + n);
    var f = festivalOn3d(d);
    if (f && !FESTIVAL_FORCE) return { f: f, days: n };
  }
  return null;
}

function festivalScreen() {
  ensureMeta3d();
  var f = festivalOn3d();
  var parts = [el('h2', f ? 'Festival: ' + f.name + '!' : 'Festival days')];
  if (f) {
    parts.push(el('p', f.text));
    var key = today() + f.id;
    if (META.festDay !== key) {
      parts.push(el('p', 'There is a festival present for you!'));
      parts.push(button('Take the festival present', 'big', function () {
        META.festDay = key;
        p.coins += 15; p.gems += 1;
        giveSticker3d(false);
        saveMeta();
        sfx('gift');
        confettiBurst3d('confetti');
        festivalScreen();
      }));
    } else {
      parts.push(el('p', 'You took your festival present. Enjoy the party!'));
    }
  } else {
    var nx = festivalNext3d();
    parts.push(el('p', 'No festival today. The camp has a party on special days of the year.'));
    if (nx) parts.push(el('p', 'Next one: ' + nx.f.name + ', in ' + nx.days + ' day' + (nx.days === 1 ? '' : 's') + '.'));
  }
  parts.push(button('Back', 'big', backToPlay));
  show(parts);
}

// Bunting along the top of the picture on festival days.
function drawBunting3d(c) {
  var cols = ['#e2572b', '#ffd84a', '#3f8fe0', '#3fae5f', '#e05fb5'];
  c.strokeStyle = '#4a2f1a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(400, 14, W, 2); c.stroke();
  for (var i = 0; i < 20; i++) {
    var fx = 20 + i * 40, fy = 3 + Math.sin(i / 19 * Math.PI) * 5;
    c.fillStyle = cols[i % 5];
    c.beginPath(); c.moveTo(fx - 7, fy); c.lineTo(fx + 7, fy); c.lineTo(fx, fy + 10); c.fill();
  }
}

// ---------- 53: camp buildings (they live in the Camp yard) ----------

var BUILDINGS3D = {
  coop: { name: 'Chicken coop', cost: { wood: 4 }, help: 'Hens live here and lay eggs for you.' },
  bench: { name: 'Crafting bench', cost: { wood: 3, stone: 2 }, help: 'Make boots, shields and more.' },
  brew: { name: 'Brewing hut', cost: { stone: 3, gold: 1 }, help: 'Brew speed, strength and giant potions.' },
  bank: { name: 'Piggy bank', cost: { gold: 2 }, help: 'Your coins grow a little every fight.' },
  museum: { name: 'Museum', cost: { wood: 5, stone: 4, gold: 2 }, help: 'Shows your statues, pages and trophies.' },
  play: { name: 'Pet playground', cost: { wood: 4, stone: 1 }, help: 'Your pet plays here and gets stronger.' },
  tower: { name: 'Watch tower', cost: { stone: 5, wood: 3 }, help: 'Guard the camp at night with your friends.' }
};

function built3d(id) { ensure3d(); return !!p.d3.built[id]; }

function builtCount3d() {
  var n = 0;
  Object.keys(BUILDINGS3D).forEach(function (id) { if (built3d(id)) n += 1; });
  return n;
}

// Builds a building (if you have the wood, stone and gold). Gives back true when it worked.
function build3d(id) {
  var b = BUILDINGS3D[id];
  if (!b || built3d(id) || !canPay3d(b.cost)) return false;
  pay3d(b.cost);
  p.d3.built[id] = true;
  sfx('build');
  diary('Built the ' + b.name + '.');
  if (builtCount3d() >= Object.keys(BUILDINGS3D).length) award('camper');
  saveGame();
  return true;
}

function buildScreen(id) {
  var b = BUILDINGS3D[id];
  var ok = canPay3d(b.cost);
  show([
    el('h2', 'Build: ' + b.name),
    el('p', b.help),
    el('p', 'It costs ' + costText3d(b.cost) + '. ' + matsLine3d()),
    el('p', ok ? 'You have enough. Hammer, hammer, bonk!' : 'Not enough yet. Wood, stone and gold turn up in fights.'),
    row([
      button('Build it!', 'big', function () { if (build3d(id)) openSpot3d(id); }),
      button('Back', '', backToPlay)
    ])
  ]);
  if (!ok) screenEl.querySelector('button.big').style.opacity = 0.45;
}

// ---------- 56: a bigger camp fire ----------

var FIRE3D = [
  null,
  { cost: { wood: 2 }, help: 'Start every fight with a part-full super bar.' },
  { cost: { wood: 4, stone: 2 }, help: 'Also start every fight with a magic shield for a few seconds.' },
  { cost: { wood: 6, gold: 2 }, help: 'Also start every fight running fast.' }
];

function fireScreen() {
  ensure3d();
  var lv = p.d3.fire, next = FIRE3D[lv + 1];
  var parts = [
    el('h2', 'The camp fire' + (lv ? ' (level ' + lv + ')' : '')),
    el('p', lv ? 'A big warm fire! It gives you a boost at the start of every fight.' : 'A little fire. Feed it more wood to make it bigger and warmer.')
  ];
  if (next) {
    parts.push(el('p', 'Level ' + (lv + 1) + ': ' + next.help));
    parts.push(el('p', 'It costs ' + costText3d(next.cost) + '. ' + matsLine3d()));
    var go = button('Make the fire bigger', 'big', function () {
      if (!canPay3d(next.cost)) return;
      pay3d(next.cost); p.d3.fire += 1; sfx('build'); saveGame(); fireScreen();
    });
    if (!canPay3d(next.cost)) go.style.opacity = 0.45;
    parts.push(go);
  } else {
    parts.push(el('p', 'It is as big as a fire can be!'));
  }
  parts.push(button('Back', '', backToPlay));
  show(parts);
}

// ---------- 55: chickens and eggs ----------

function coopScreen() {
  ensure3d();
  var d = p.d3;
  var parts = [
    el('h2', 'The chicken coop'),
    el('p', 'Hens: ' + d.hens + ' of 4. Eggs: ' + d.eggs + '. Every hen may lay an egg after each fight.')
  ];
  var line = [];
  if (d.hens < 4) {
    var buy = button('Get a hen (8 coins)', '', function () {
      if (p.coins < 8) return;
      p.coins -= 8; d.hens += 1; sfx('egg'); coopScreen();
    });
    if (p.coins < 8) buy.style.opacity = 0.45;
    line.push(buy);
  }
  var snack = button('Egg snack: 2 eggs for a potion', '', function () {
    if (d.eggs < 2) return;
    d.eggs -= 2; p.potions += 1; sfx('egg'); coopScreen();
  });
  var pie = button('Egg pie: 4 eggs for a Hero Stew', '', function () {
    if (d.eggs < 4) return;
    d.eggs -= 4; p.stews += 1; sfx('egg'); coopScreen();
  });
  if (d.eggs < 2) snack.style.opacity = 0.45;
  if (d.eggs < 4) pie.style.opacity = 0.45;
  parts.push(row(line.concat([snack, pie])));
  parts.push(el('p', 'You have ' + p.potions + ' potions, ' + p.stews + ' Hero Stews and ' + p.coins + ' coins.'));
  parts.push(button('Back', 'big', backToPlay));
  show(parts);
}

// A little hen. "t" makes it bob as it walks.
function drawHen3d(c, x, y, face, t) {
  var bob = Math.abs(Math.sin(t * 6)) * 2;
  c.save();
  c.translate(x, y - bob);
  c.scale(face < 0 ? -1 : 1, 1);
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(0, 9 + bob, 9, 3, 0, 0, 7); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, 0, 10, 8, 0, 0, 7); c.fill();
  c.beginPath(); c.arc(8, -6, 5, 0, 7); c.fill();
  c.fillStyle = '#e8883a'; c.beginPath(); c.moveTo(12, -6); c.lineTo(17, -4); c.lineTo(12, -3); c.fill();
  c.fillStyle = '#d9482b'; c.beginPath(); c.arc(7, -11, 2.5, 0, 7); c.arc(10, -10, 2, 0, 7); c.fill();
  c.fillStyle = '#222'; c.fillRect(9, -8, 2, 2);
  c.fillStyle = '#e8883a'; c.fillRect(-3, 7, 2, 4); c.fillRect(2, 7, 2, 4);
  c.restore();
}

// Draws every hen walking about near a spot.
function drawHens3d(c, cx, cy, spread) {
  var n = p && p.d3 ? Math.min(4, p.d3.hens || 0) : 0;
  for (var i = 0; i < n; i++) {
    var a = clock * 0.35 + i * 1.7;
    drawHen3d(c, cx + Math.cos(a) * spread, cy + Math.sin(a * 1.3) * spread * 0.25, -Math.sin(a), clock + i);
  }
}

// ---------- 59: the crafting bench ----------

var GEAR3D = {
  boots: { name: 'Speedy boots', cost: { wood: 3, stone: 1 }, help: 'You run a little faster.' },
  shield: { name: 'Stone shield', cost: { stone: 4, wood: 2 }, help: 'Blocks the first hit in every fight.' },
  crown: { name: 'Gold crown', cost: { gold: 3 }, help: 'Monsters drop extra coins now and then.' },
  blade: { name: 'Sharper weapon', cost: { wood: 3, stone: 3, gold: 1 }, help: 'Your weapon hits 1 harder, for ever.' },
  lantern: { name: 'Magic lantern', cost: { gold: 1, wood: 1 }, help: 'Start every fight with two torches for dark places.' }
};

function gear3d(id) { return !!(p && p.d3 && p.d3.gear && p.d3.gear[id]); }

function craft3d(id) {
  ensure3d();
  var g = GEAR3D[id];
  if (!g || p.d3.gear[id] || !canPay3d(g.cost)) return false;
  pay3d(g.cost);
  p.d3.gear[id] = true;
  if (id === 'blade') p.sword += 1;
  sfx('build');
  saveGame();
  return true;
}

function benchScreen() {
  ensure3d();
  var cards = Object.keys(GEAR3D).map(function (id) {
    var g = GEAR3D[id], have = gear3d(id);
    var b = button(have ? g.name + ' (made!)' : g.name, 'card', function () {
      if (craft3d(id)) { toast('You made: ' + g.name + '!'); benchScreen(); }
    });
    b.appendChild(el('small', g.help + (have ? '' : ' Costs ' + costText3d(g.cost) + '.')));
    if (have || !canPay3d(g.cost)) b.style.opacity = have ? 0.7 : 0.45;
    return b;
  });
  show([
    el('h2', 'The crafting bench'),
    el('p', matsLine3d()),
    row(cards),
    button('Back', 'big', backToPlay)
  ]);
}

// The gear really does things.
var oldHeroSpeed3d = heroSpeed;
heroSpeed = function () { return oldHeroSpeed3d() * (gear3d('boots') ? 1.12 : 1); };

var oldWeaponBonus3d = weaponBonus;
weaponBonus = function () {
  return oldWeaponBonus3d() + (p && p.d3 && p.d3.strT > 0 ? 2 : 0);
};

// The stone shield blocks the first hit in each fight.
var oldHurtHero3d = hurtHero;
hurtHero = function (amount) {
  if (p && gear3d('shield') && !p.d3.sUsed && p.hurt <= 0 && p.shield <= 0 && p.dash <= 0 && p.roll <= 0 && !(place && place.mini) && !inCamp) {
    p.d3.sUsed = true;
    p.hurt = 1;
    toast('The stone shield blocked it!');
    return;
  }
  var before = p ? p.hp : 0;
  oldHurtHero3d(amount);
  if (p && p.hp < before) sfx('hurt');
};

// ---------- 60: potion brewing ----------

var BREWS3D = {
  speed: { name: 'Speed potion', cost: { berries: 1, wood: 1 }, help: 'Run super fast at the start of a fight.' },
  strength: { name: 'Strength potion', cost: { berries: 1, stone: 1 }, help: 'Your weapon hits 2 harder for 30 seconds.' },
  giant: { name: 'Giant potion', cost: { berries: 2, gold: 1 }, help: 'Grow GIANT for a while!' }
};

function brewScreen() {
  ensure3d();
  var d = p.d3;
  var cards = Object.keys(BREWS3D).map(function (id) {
    var b = BREWS3D[id];
    var card = button('Brew a ' + b.name, 'card', function () {
      if (!canPay3d(b.cost)) return;
      pay3d(b.cost); d.brew[id] += 1; sfx('build'); saveGame(); brewScreen();
    });
    card.appendChild(el('small', b.help + ' Costs ' + costText3d(b.cost) + '. You have ' + d.brew[id] + '.'));
    if (!canPay3d(b.cost)) card.style.opacity = 0.45;
    return card;
  });
  var takes = Object.keys(BREWS3D).map(function (id) {
    return button(BREWS3D[id].name.split(' ')[0], 'pick' + (d.ready === id ? ' on' : ''), function () { d.ready = d.ready === id ? '' : id; brewScreen(); });
  });
  show([
    el('h2', 'The brewing hut'),
    el('p', matsLine3d() + ' Magic berries: ' + p.berries + '.'),
    row(cards),
    row([el('label', 'Drink before my next fight')].concat(takes)),
    button('Back', 'big', backToPlay)
  ]);
}

// ---------- 61: the piggy bank ----------

function bankScreen() {
  ensure3d();
  var d = p.d3;
  function put(n) { return button('Put in ' + n, '', function () { if (p.coins < n) return; p.coins -= n; d.bank += n; sfx('coin'); bankScreen(); }); }
  show([
    el('h2', 'The piggy bank'),
    el('p', 'The pig is holding ' + d.bank + ' coins. After every fight it grows by a tenth. You have ' + p.coins + ' coins.'),
    row([put(10), put(50), button('Take all out', '', function () { p.coins += d.bank; d.bank = 0; sfx('coin'); bankScreen(); })]),
    button('Back', 'big', backToPlay)
  ]);
}

// The pig grows its coins when a fight starts.
function growBank3d() {
  if (!built3d('bank') || p.d3.bank <= 0) return;
  var plus = Math.max(1, Math.floor(p.d3.bank / 10));
  p.d3.bank = Math.min(500, p.d3.bank + plus);
  toast('Your piggy bank grew by ' + plus + '!');
}

// ---------- 62: the museum ----------

function pagesTotal3d() {
  var n = 0;
  Object.keys(META.pages || {}).forEach(function (m) { n += Object.keys(META.pages[m] || {}).filter(function (k) { return META.pages[m][k]; }).length; });
  return n;
}

function museumScreen() {
  ensure3d();
  var statues = statueCount(), pages = pagesTotal3d();
  var badges = BADGES.filter(function (b) { return META.badges[b.id]; }).length;
  var cv = document.createElement('canvas');
  cv.width = 520; cv.height = 150;
  var c = cv.getContext('2d');
  c.fillStyle = '#e8d3a8'; c.fillRect(0, 0, 520, 150);
  c.fillStyle = '#8a6a3a';
  [0, 1, 2].forEach(function (i) { c.fillRect(0, 44 + i * 48, 520, 5); });
  for (var i = 0; i < Math.min(statues, 24); i++) drawStatueShape(c, 16 + i * 21, 36, 0.55, 0);
  for (var j = 0; j < Math.min(pages, 20); j++) {
    c.fillStyle = '#fff8dc'; c.fillRect(10 + j * 25, 62, 17, 22); c.fillStyle = '#b8a888'; c.fillRect(13 + j * 25, 67, 11, 2); c.fillRect(13 + j * 25, 72, 11, 2);
  }
  for (var k = 0; k < Math.min(badges, 20); k++) { c.fillStyle = '#f2c230'; c.beginPath(); c.arc(16 + k * 25, 122, 8, 0, 7); c.fill(); c.fillStyle = '#c9961a'; c.fillRect(13 + k * 25, 128, 6, 10); }
  c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = 'bold 12px Trebuchet MS, sans-serif';
  c.fillText('Statues', 440, 20); c.fillText('Diary pages', 428, 66); c.fillText('Trophies', 440, 114);
  var coins = Math.min(20, statues + pages + Math.floor(badges / 2));
  var paid = p.d3.museumVis === p.d3.vis;
  var visit = button(paid ? 'Visitors already paid today' : 'Collect visitor coins (' + coins + ')', '', function () {
    if (p.d3.museumVis === p.d3.vis) return;
    p.d3.museumVis = p.d3.vis; p.coins += coins; sfx('coin'); toast('Museum visitors paid ' + coins + ' coins!'); museumScreen();
  });
  if (paid) visit.style.opacity = 0.45;
  show([
    el('h2', 'The museum'),
    cv,
    el('p', 'Golden statues: ' + statues + ' of ' + PLACES.length + '. Diary pages: ' + pages + '. Badges: ' + badges + ' of ' + BADGES.length + '.' + (p.placesDone && p.placesDone.tourney ? ' And the hero cup!' : '')),
    row([visit, button('Back', 'big', backToPlay)])
  ]);
}

// ---------- 63: the pet playground ----------

function playScreen() {
  ensure3d();
  var d = p.d3;
  if (!p.buddy) {
    show([el('h2', 'The pet playground'), el('p', 'You need a pet to play here. Pick one at the pet pen in the village.'), button('Back', 'big', backToPlay)]);
    return;
  }
  var games = ['Throw the ball', 'Hide and seek', 'Race round the slide'];
  var buttons = games.map(function (g) {
    return button(g, '', function () {
      if (d.playVis === d.vis) { playScreen(); return; }
      d.playVis = d.vis;
      var before = buddyLevel();
      p.buddyXp += 1;
      if (buddyLevel() >= 3) award('petpal');
      var text = petName() + ' loved it!' + (buddyLevel() > before ? ' ' + petName() + ' grew to level ' + buddyLevel() + '!' : '');
      if (before >= 3) { p.coins += 2; text += ' It found 2 coins in the sand.'; }
      sfx('egg');
      show([el('h2', g), el('p', text), button('Back', 'big', backToPlay)]);
    });
  });
  var played = d.playVis === d.vis;
  show([
    el('h2', 'The pet playground'),
    el('p', petName() + ' the ' + PETS[p.buddy].name + ' is level ' + buddyLevel() + '. ' + (played ? 'It is tired out from playing. Come back after your next fight!' : 'Pick a game. Playing makes your pet grow!')),
    row(buttons),
    button('Back', 'big', backToPlay)
  ]);
  if (played) Array.prototype.forEach.call(screenEl.querySelectorAll('.row button'), function (b) { b.style.opacity = 0.45; });
}

// ---------- 58: friends' jobs (and 66: friend levels) ----------

var JOBS3D = ['Rest', 'Shop', 'Garden', 'Wood', 'Mine'];
var JOB_TEXT3D = { Rest: 'Resting.', Shop: 'Sells things for coins.', Garden: 'Picks magic berries.', Wood: 'Chops wood.', Mine: 'Digs for stone and gold.' };

function friendsScreen() {
  ensure3d();
  var box = el('div', '', 'col');
  box.style.alignItems = 'stretch';
  myth.friends.forEach(function (name, i) {
    var job = p.d3.jobs[i] || 'Rest', lv = friendLevel3d(i);
    var picks = JOBS3D.map(function (j) {
      return button(j, 'pick' + (job === j ? ' on' : ''), function () { p.d3.jobs[i] = j; friendsScreen(); });
    });
    var t = el('label', name + ': level ' + lv + ', ' + FR_WEAPONS3D[lv - 1]);
    t.style.textAlign = 'left'; t.style.minWidth = '250px'; t.style.fontSize = '14px';
    box.appendChild(row([t].concat(picks)));
  });
  show([
    el('h2', 'Friends and jobs'),
    el('p', 'Friends with a job help while you are away. A friend who comes with you does not work. Friends level up from jobs and fights.'),
    box,
    button('Back', 'big', backToPlay)
  ]);
}

// The jobs pay once for each fight you finish.
function payJobs3d() {
  var got = { coins: 0, berries: 0, wood: 0, stone: 0, gold: 0 }, any = false;
  myth.friends.forEach(function (name, i) {
    var job = p.d3.jobs[i] || 'Rest';
    if (job === 'Rest' || i === p.companion || isSpy(i)) return;
    var lv = friendLevel3d(i);
    if (job === 'Shop') got.coins += 1 + lv;
    else if (job === 'Garden') got.berries += lv >= 3 ? 2 : 1;
    else if (job === 'Wood') got.wood += lv >= 3 ? 2 : 1;
    else if (job === 'Mine') { got.stone += 1; if (lv >= 3) got.gold += 1; }
    gainFriendXp3d(i, 1);
    any = true;
  });
  if (!any) return '';
  p.coins += got.coins; p.berries += got.berries;
  add3d('wood', got.wood); add3d('stone', got.stone); add3d('gold', got.gold);
  var parts = [];
  ['coins', 'berries', 'wood', 'stone', 'gold'].forEach(function (k) { if (got[k]) parts.push(got[k] + ' ' + k); });
  return parts.length ? 'Friends worked: ' + parts.join(', ') + '.' : '';
}

// ---------- 64: the travelling merchant ----------

var MERCH3D = [
  { id: 'potions', name: 'Three healing potions', price: 18, unit: 'coins', buy: function () { p.potions += 3; } },
  { id: 'wood', name: 'Big bundle of wood', price: 14, unit: 'coins', buy: function () { add3d('wood', 6); } },
  { id: 'stone', name: 'Cart of stones', price: 14, unit: 'coins', buy: function () { add3d('stone', 6); } },
  { id: 'gold', name: 'Gold nuggets', price: 16, unit: 'coins', buy: function () { add3d('gold', 3); } },
  { id: 'heart', name: 'Rare heart fruit', price: 6, unit: 'gems', buy: function () { p.maxHp += 1; p.hp += 1; } },
  { id: 'stickers', name: 'Sticker pack', price: 10, unit: 'coins', buy: function () { giveSticker3d(false); giveSticker3d(false); } },
  { id: 'berries', name: 'Basket of berries', price: 10, unit: 'coins', buy: function () { p.berries += 5; } }
];

// Picks three things for the merchant to sell this visit.
function makeMerchant3d() {
  var ids = shuffle(MERCH3D.map(function (m) { return m.id; })).slice(0, 3);
  return { stock: ids, bought: {} };
}

function merchantScreen() {
  ensure3d();
  var m = p.d3.merchant;
  if (!m) {
    show([el('h2', 'The merchant\'s spot'), el('p', 'An empty cart-shaped patch of grass. The travelling merchant is away. He visits camp now and then, so look again after a fight.'), button('Back', 'big', backToPlay)]);
    return;
  }
  var cards = m.stock.map(function (id) {
    var item = MERCH3D.filter(function (x) { return x.id === id; })[0], sold = !!m.bought[id];
    var b = button(sold ? item.name + ' (sold)' : item.name, 'card', function () {
      if (sold || p[item.unit] < item.price) return;
      p[item.unit] -= item.price;
      item.buy();
      m.bought[id] = true;
      sfx('gift');
      merchantScreen();
    });
    b.appendChild(el('small', sold ? 'Thank you!' : 'Costs ' + item.price + ' ' + item.unit + '.'));
    if (sold || p[item.unit] < item.price) b.style.opacity = 0.45;
    return b;
  });
  show([
    el('h2', 'The travelling merchant'),
    el('p', '"Rare things from far away! Today only!" You have ' + p.coins + ' coins and ' + p.gems + ' gems.'),
    row(cards),
    button('Back', 'big', backToPlay)
  ]);
}

// ---------- 57: guard the camp at night ----------

// A fight at night: monsters sneak in and your friends fight beside you.
var NIGHT_WATCH = {
  id: 'nightwatch', name: 'Night watch', ground: '#243050', lightText: true, custom: true, nightwatch: true,
  wave: { small: 9, mid: 3 },
  story: 'Night time. Monsters sneak towards camp! Your friends are by your side.',
  setup: function () {
    this.done = false;
    allies = [];
    var n = 0;
    for (var i = 0; i < 5; i++) {
      if (i === p.companion) continue;    // (a friend who came with you is added with your pet)
      allies.push({ type: 'friend', look: FRIEND_LOOKS[i], lazy: isSpy(i), x: 330 + n * 35, y: 330 + (n % 2) * 40, cool: 0, life: 99999 });
      n += 1;
    }
  },
  tick: function () {
    if (!this.done && !queue.length && !monsters.length) { this.done = true; nightWon3d(); }
    return true;
  },
  things: function (c) {
    c.fillStyle = 'rgba(255,255,220,0.85)';
    for (var i = 0; i < 26; i++) c.fillRect((i * 151) % W, (i * 89) % 200, 2, 2);
    c.fillStyle = '#6b4a2b'; c.fillRect(380, 118, 40, 8);
    c.fillStyle = '#ff8a2b'; c.beginPath(); c.moveTo(386, 120); c.lineTo(400, 88 + Math.sin(clock * 9) * 4); c.lineTo(414, 120); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(393, 120); c.lineTo(400, 102 + Math.sin(clock * 13) * 3); c.lineTo(407, 120); c.fill();
  }
};

function towerScreen() {
  ensure3d();
  var raid = p.d3.raid;
  show([
    el('h2', raid ? 'Night raid!' : 'The watch tower'),
    el('p', raid ? 'Monsters are sneaking towards the camp tonight! Guard it with your friends. The prize is bigger tonight.' : 'Climb up and guard the camp at night. Your friends fight beside you, and they level up!'),
    row([button(raid ? 'Guard the camp!' : 'Start the night watch', 'big', function () { startPlace(NIGHT_WATCH); }), button('Back', '', backToPlay)])
  ]);
}

// The camp is safe: pay out (once for each visit) and cheer.
function nightWon3d() {
  ensure3d();
  var d = p.d3, raid = d.raid, first = d.watchVis !== d.vis;
  var coins = 12 + (raid ? 10 : 0);
  if (built3d('tower')) coins = Math.floor(coins * 1.5);
  var lines = [];
  if (first) {
    d.watchVis = d.vis;
    p.coins += coins;
    add3d('wood', 1); add3d('stone', 1);
    if (raid) p.gems += 1;
    lines.push('Prize: ' + coins + ' coins, a wood and a stone' + (raid ? ' and a gem' : '') + '.');
    if (raid || Math.random() < 0.4) { var s = giveSticker3d(true); if (s) lines.push('New sticker: ' + s + '!'); }
  } else {
    lines.push('You already got the prize this visit. That was good practice!');
  }
  allies.forEach(function (a) { if (a.type === 'friend' && !a.lazy) gainFriendXp3d(FRIEND_LOOKS.indexOf(a.look), 3); });
  d.raid = false;
  diary('Guarded the camp at night.');
  sfx('win');
  confettiBurst3d('confetti');
  var parts = [el('h2', 'The camp is safe!'), el('p', 'Everyone cheers. "Good night, ' + hero.name + '!"')];
  lines.forEach(function (t) { parts.push(el('p', t)); });
  parts.push(button('Back to camp', 'big', startCamp));
  saveGame();
  show(parts);
}

// ---------- the Camp yard: the third page of the village ----------

// Opens what is at a spot. An empty plot opens the "build it" screen first.
function openSpot3d(id) {
  ensure3d();
  if (BUILDINGS3D[id] && !built3d(id)) { buildScreen(id); return; }
  var screens = {
    coop: coopScreen, bench: benchScreen, brew: brewScreen, bank: bankScreen, museum: museumScreen, play: playScreen, tower: towerScreen,
    fire: fireScreen, jobs: friendsScreen, merchant: merchantScreen, stickers: stickerScreen, gift: dailyGiftScreen3d, heroes: heroesScreen, festival: festivalScreen
  };
  screens[id]();
}

function yardSpot3d(id, x, y, name, color) {
  return { id: id, x: x, y: y, name: name, color: color, open: function () { openSpot3d(id); } };
}

var YARD_SPOTS = [
  yardSpot3d('coop', 130, 130, 'Chicken coop', '#c9853f'),
  yardSpot3d('bench', 270, 130, 'Crafting bench', '#9a6a3a'),
  yardSpot3d('brew', 410, 130, 'Brewing hut', '#8f5fe0'),
  yardSpot3d('bank', 550, 130, 'Piggy bank', '#e05fb5'),
  yardSpot3d('museum', 690, 130, 'Museum', '#6a6a78'),
  yardSpot3d('play', 130, 285, 'Pet playground', '#3fae5f'),
  yardSpot3d('tower', 270, 285, 'Watch tower', '#7a4a1e'),
  yardSpot3d('fire', 410, 285, 'Camp fire', '#e2572b'),
  yardSpot3d('jobs', 550, 285, 'Friends and jobs', '#3f8fe0'),
  yardSpot3d('merchant', 690, 285, 'Merchant', '#d9482b'),
  yardSpot3d('stickers', 160, 430, 'Sticker album', '#f2c230'),
  yardSpot3d('gift', 320, 430, 'Daily gift', '#e2572b'),
  yardSpot3d('heroes', 480, 430, 'Hall of heroes', '#8f5fe0'),
  yardSpot3d('festival', 640, 430, 'Festivals', '#3fae5f')
];

// Walk into the Camp yard from the Hero Hall.
function goYard3d() {
  enterMarket();
  inYard = true;
  p.x = 400; p.y = 80;
  p.lockSpot = '';
  backToPlay();
}

function leaveYard3d(toFair) {
  inYard = false;
  p.lockSpot = '';
  if (toFair) { inFair = true; p.x = W - 60; if (p2) p2.lost = true; }
  else { inFair = false; leaveMarket(); }
}

// The edges of the yard: up to camp, left to the Fun fair. The right edge of the Fun fair leads in.
var oldCampHook3d = campHook;
campHook = function () {
  if (inMarket && inFair && !inYard && p.x > W - 30) {
    inYard = true; inFair = false; p.x = 52; p.lockSpot = ''; if (p2) p2.lost = true;
    return true;
  }
  if (inMarket && inYard) {
    musicTick();
    if (p.y < 34) { leaveYard3d(false); return true; }
    if (p.x < 26) { leaveYard3d(true); return true; }
    checkSpots(YARD_SPOTS);
    return true;
  }
  return oldCampHook3d();
};

// The yard is only a place while you are in the village.
var oldClearArena3d = clearArena;
clearArena = function () { oldClearArena3d(); inYard = false; slowT3d = 0; };

// A little picture on each stall's roof.
function drawYardIcon3d(c, id, x, y) {
  c.fillStyle = '#333'; c.strokeStyle = '#333'; c.lineWidth = 2;
  if (id === 'coop') { c.fillStyle = '#fff'; c.strokeStyle = '#333'; c.beginPath(); c.ellipse(x, y, 6, 8, 0, 0, 7); c.fill(); c.stroke(); }
  else if (id === 'bench') { c.fillRect(x - 8, y - 2, 12, 5); c.fillRect(x + 2, y - 8, 3, 14); c.fillRect(x - 10, y - 6, 8, 4); }
  else if (id === 'brew') { c.fillStyle = '#d83a7a'; c.beginPath(); c.arc(x, y + 2, 6, 0, 7); c.fill(); c.fillStyle = '#333'; c.fillRect(x - 2, y - 8, 4, 5); }
  else if (id === 'bank') { c.fillStyle = '#e05fb5'; c.beginPath(); c.ellipse(x, y, 9, 6, 0, 0, 7); c.fill(); c.fillStyle = '#333'; c.fillRect(x - 2, y - 6, 4, 2); c.fillRect(x - 6, y + 4, 3, 4); c.fillRect(x + 3, y + 4, 3, 4); }
  else if (id === 'museum') { c.fillRect(x - 9, y - 7, 18, 3); c.fillRect(x - 7, y - 4, 3, 10); c.fillRect(x - 1, y - 4, 3, 10); c.fillRect(x + 5, y - 4, 3, 10); c.fillRect(x - 10, y + 6, 20, 2); }
  else if (id === 'play') { c.beginPath(); c.moveTo(x - 10, y + 6); c.lineTo(x, y - 6); c.lineTo(x + 10, y + 6); c.stroke(); c.fillRect(x - 8, y + 2, 16, 2); }
  else if (id === 'tower') { c.fillRect(x - 5, y - 4, 10, 12); c.fillRect(x - 7, y - 8, 4, 4); c.fillRect(x - 1, y - 8, 4, 4); c.fillRect(x + 5, y - 8, 3, 4); }
  else if (id === 'jobs') { for (var i = -1; i <= 1; i++) { c.beginPath(); c.arc(x + i * 9, y - 3, 3.5, 0, 7); c.fill(); c.fillRect(x + i * 9 - 3, y + 1, 6, 6); } }
  else if (id === 'merchant') { c.fillStyle = '#c9853f'; c.beginPath(); c.arc(x, y + 2, 7, 0, 7); c.fill(); c.fillStyle = '#333'; c.fillRect(x - 3, y - 7, 6, 3); }
  else if (id === 'stickers') { c.fillStyle = '#f2c230'; c.beginPath(); for (var k = 0; k < 10; k++) { var r = k % 2 ? 4 : 9, a = -1.57 + k * 0.628; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); }
  else if (id === 'gift') { c.fillStyle = '#e2572b'; c.fillRect(x - 8, y - 4, 16, 11); c.fillStyle = '#ffd84a'; c.fillRect(x - 1, y - 4, 3, 11); c.fillRect(x - 8, y, 16, 3); }
  else if (id === 'heroes') { c.beginPath(); c.arc(x, y - 3, 5, 0, 7); c.fill(); c.fillRect(x - 6, y + 2, 12, 6); }
  else if (id === 'festival') { c.fillStyle = '#e2572b'; c.beginPath(); c.moveTo(x - 9, y - 6); c.lineTo(x - 1, y - 6); c.lineTo(x - 5, y + 4); c.fill(); c.fillStyle = '#3f8fe0'; c.beginPath(); c.moveTo(x + 1, y - 6); c.lineTo(x + 9, y - 6); c.lineTo(x + 5, y + 4); c.fill(); }
}

// One stall (or an empty plot with a dotted line, if the building is not built yet).
function drawYardSpot3d(c, s) {
  var x = s.x, y = s.y, b = BUILDINGS3D[s.id];
  c.textAlign = 'center';
  if (s.id === 'fire') {
    var lv = p.d3.fire, k = 1 + lv * 0.3;
    c.fillStyle = '#6b4a2b'; c.fillRect(x - 26, y + 6, 52, 8);
    c.save(); c.translate(x, y + 8); c.scale(k, k);
    c.fillStyle = '#ff8a2b'; c.beginPath(); c.moveTo(-14, 0); c.lineTo(0, -36 + Math.sin(clock * 9) * 5); c.lineTo(14, 0); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(-7, 0); c.lineTo(0, -20 + Math.sin(clock * 13) * 4); c.lineTo(7, 0); c.fill();
    c.restore();
  } else if (s.id === 'merchant') {
    var here = !!p.d3.merchant;
    c.globalAlpha = here ? 1 : 0.4;
    c.fillStyle = '#c9a36a'; c.fillRect(x - 36, y - 14, 72, 36);
    c.fillStyle = '#d9482b'; c.beginPath(); c.moveTo(x - 46, y - 14); c.lineTo(x, y - 46); c.lineTo(x + 46, y - 14); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(x - 15, y - 14); c.lineTo(x, y - 46); c.lineTo(x + 15, y - 14); c.fill();
    c.globalAlpha = 1;
    if (here) { c.fillStyle = '#fff'; c.font = 'bold 18px Trebuchet MS, sans-serif'; c.fillText('!', x, y + 8); }
  } else if (b && !built3d(s.id)) {
    c.strokeStyle = '#7a4a1e'; c.lineWidth = 3; c.setLineDash([8, 6]);
    c.strokeRect(x - 40, y - 36, 80, 60); c.setLineDash([]);
    c.globalAlpha = 0.4; drawYardIcon3d(c, s.id, x, y - 8); c.globalAlpha = 1;
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = '12px Trebuchet MS, sans-serif';
    c.fillText('Build here', x, y + 12);
  } else {
    c.fillStyle = '#c9a36a'; c.fillRect(x - 36, y - 14, 72, 36);
    c.fillStyle = s.color;
    c.beginPath(); c.moveTo(x - 46, y - 14); c.lineTo(x - 30, y - 40); c.lineTo(x + 30, y - 40); c.lineTo(x + 46, y - 14); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(x - 16, y - 38, 32, 24);
    drawYardIcon3d(c, s.id, x, y - 26);
    if (s.id === 'tower' && p.d3.raid) { c.fillStyle = '#e2572b'; c.font = 'bold 22px Trebuchet MS, sans-serif'; c.fillText('!', x + 40, y - 24); }
    if (s.id === 'gift' && giftWaiting3d()) { c.fillStyle = '#e2572b'; c.font = 'bold 22px Trebuchet MS, sans-serif'; c.fillText('!', x + 40, y - 24); }
    if (s.id === 'festival' && festivalOn3d()) { c.fillStyle = '#e2572b'; c.font = 'bold 22px Trebuchet MS, sans-serif'; c.fillText('!', x + 40, y - 24); }
  }
  c.fillStyle = 'rgba(0,0,0,0.65)';
  c.font = 'bold 13px Trebuchet MS, sans-serif';
  c.fillText(s.name, x, y + 40);
}

// Draws the whole yard.
function drawYard3d() {
  var c = ctx;
  ensure3d();
  // the path back up to camp, and the path left to the Fun fair
  c.fillStyle = '#d9c79a';
  c.fillRect(370, 0, 60, 60);
  c.fillRect(0, 232, 80, 56);
  c.fillStyle = 'rgba(0,0,0,0.6)';
  c.font = 'bold 14px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.fillText('^^ Camp ^^', 400, 78);
  c.fillText('<< Fair', 40, 264);
  c.font = 'bold 20px Trebuchet MS, sans-serif';
  c.fillText('The Camp Yard', 580, 78);
  if (festivalOn3d()) drawBunting3d(c);
  YARD_SPOTS.forEach(function (s) { drawYardSpot3d(c, s); });
  if (built3d('coop')) drawHens3d(c, 130, 210, 45);
  c.fillStyle = 'rgba(0,0,0,0.65)';
  c.font = 'bold 14px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.fillText('Wood ' + p.d3.mats.wood + '   Stone ' + p.d3.mats.stone + '   Gold ' + p.d3.mats.gold + '   Eggs ' + p.d3.eggs, 400, 488);
  c.textAlign = 'left';
}

// camp.js loads after this file, so its functions can only be wrapped once it has loaded.
// The last lines of camp.js call this.
function installCamp3d() {
  var oldEnterMarket3d = enterMarket;
  enterMarket = function () { inYard = false; oldEnterMarket3d(); };
  var oldDrawMarket3d = drawMarket;
  drawMarket = function () {
    if (inYard) { drawYard3d(); return; }
    oldDrawMarket3d();
    if (inFair) {
      // a sign on the right-hand edge of the Fun fair
      var c = ctx;
      c.fillStyle = '#d9c79a'; c.fillRect(W - 62, 232, 62, 56);
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText('Camp yard', W - 31, 258); c.fillText('>>', W - 31, 276);
      c.textAlign = 'left';
    }
  };
}

// The Hero Hall gets one more card, for the Camp yard.
HALL_ITEMS.push({ name: 'Camp yard', help: 'Build, craft, brew, chickens and more.', open: goYard3d });

// ---------- the camp itself: a bigger fire, hens and bunting ----------

var oldDrawCamp3d = drawCamp;
drawCamp = function () {
  oldDrawCamp3d();
  if (!p) return;
  ensure3d();
  var c = ctx, lv = p.d3.fire;
  if (lv > 0) {
    var g = c.createRadialGradient(220, 390, 10, 220, 390, 60 + lv * 25);
    g.addColorStop(0, 'rgba(255,170,60,' + (0.25 + lv * 0.08) + ')');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    c.fillStyle = g; c.beginPath(); c.arc(220, 390, 60 + lv * 25, 0, 7); c.fill();
    c.save(); c.translate(220, 398); c.scale(1 + lv * 0.3, 1 + lv * 0.3);
    c.fillStyle = '#ff8a2b'; c.beginPath(); c.moveTo(-18, 0); c.lineTo(0, -40 + Math.sin(clock * 8) * 5); c.lineTo(18, 0); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(-9, 0); c.lineTo(0, -24 + Math.sin(clock * 12) * 4); c.lineTo(9, 0); c.fill();
    c.restore();
  }
  if (p.d3.hens > 0) drawHens3d(c, 232, 458, 28);
  if (festivalOn3d()) drawBunting3d(c);
};

// ---------- hooks: arriving at camp, starting fights, every moment ----------

// Wood, stone and gold lie about in plain fights.
function scatterMats3d() {
  if (RES_RATE <= 0 || !plainFight()) return;
  var n = Math.random() < 0.5 * RES_RATE ? 2 : 1;
  for (var i = 0; i < n; i++) { var s = freeSpot(120, 40); dropMat3d(s.x, s.y); }
}

// Everything that helps you at the start of a fight: the fire, potions, the piggy bank, the lantern.
function startBoosts3d() {
  ensure3d();
  var d = p.d3, notes = [];
  d.sUsed = false;
  if (d.fire >= 1) {
    p.superM = Math.max(p.superM || 0, 30);
    if (d.fire >= 2) p.shield = Math.max(p.shield, 5);
    if (d.fire >= 3) p.fast = Math.max(p.fast, 6);
    notes.push('The camp fire warms you up!');
  }
  if (gear3d('lantern')) p.torch = Math.max(p.torch, 2);
  if (d.ready && d.brew[d.ready] > 0) {
    d.brew[d.ready] -= 1;
    if (d.ready === 'speed') p.fast = Math.max(p.fast, 25);
    else if (d.ready === 'strength') d.strT = 30;
    else p.giant = Math.max(p.giant, 15);
    notes.push('You drank a ' + BREWS3D[d.ready].name + '!');
    if (d.brew[d.ready] <= 0) d.ready = '';
  }
  growBank3d();
  notes.forEach(function (t) { toast(t); });
}

var oldStartLevel3d = startLevel;
startLevel = function () {
  oldStartLevel3d();
  if (!p) return;
  startBoosts3d();
  scatterMats3d();
};

var oldStartPlace3d = startPlace;
startPlace = function (pl) {
  oldStartPlace3d(pl);
  if (!p || !pl || pl.mini) return;
  startBoosts3d();
  scatterMats3d();
};

// What happens each time you get back to camp after a fight: eggs, jobs, the merchant, a raid, news.
function newVisit3d() {
  ensureMeta3d();
  ensure3d();
  var d = p.d3, news = [], i;
  if (d.visFights !== p.fights) {
    d.visFights = p.fights;
    d.vis += 1;
    if (d.hens > 0 && EGG_RATE > 0) {
      var laid = 0;
      for (i = 0; i < d.hens; i++) if (Math.random() < 0.8 * EGG_RATE) laid += 1;
      d.eggs = Math.min(20, d.eggs + laid);
      if (laid) news.push('The hens laid ' + laid + ' egg' + (laid === 1 ? '' : 's') + '.');
    }
    var jobs = payJobs3d();
    if (jobs) news.push(jobs);
    d.merchant = MERCHANT_RATE > 0 && Math.random() < 0.3 * MERCHANT_RATE ? makeMerchant3d() : null;
    d.raid = built3d('tower') && RAID_RATE > 0 && Math.random() < 0.25 * RAID_RATE;
    if (d.merchant) news.unshift('The travelling merchant is in the Camp yard!');
    if (d.raid) news.unshift('Night raid! Monsters are sneaking in. Go to the watch tower!');
  }
  var f = festivalOn3d();
  if (f && META.festDay !== today() + f.id) news.push('Festival today: ' + f.name + '! See the Camp yard.');
  if (giftWaiting3d()) news.push('Your daily gift is waiting in the Camp yard.');
  news.slice(0, 3).forEach(function (t) { if (!toasts.some(function (x) { return x.text === t; })) toast(t); });
  saveGame();
}

var oldStartCamp3d = startCamp;
startCamp = function () {
  oldStartCamp3d();
  if (p) newVisit3d();
};

// What a beaten monster leaves behind, who learns from it, and the slow motion on a boss.
var oldBeatMonster3d = beatMonster;
beatMonster = function (m) {
  oldBeatMonster3d(m);
  if (!p) return;
  ensure3d();
  sfx('pop');
  if (m.kind === 'dummy' || m.kind === 'tagger' || inCamp) return;
  var big = m.bar || m.kind === 'mini' || m.kind === 'boss';
  if (RES_RATE > 0 && Math.random() < (big ? 0.9 : m.kind === 'big' ? 0.3 : m.kind === 'mid' ? 0.14 : 0.08) * RES_RATE) dropMat3d(m.x, m.y);
  if (gear3d('crown') && Math.random() < 0.4) pickups.push({ type: 'coin', x: m.x + 10, y: m.y + 8 });
  allies.forEach(function (a) {
    if (a.type === 'friend' && !a.lazy) gainFriendXp3d(FRIEND_LOOKS.indexOf(a.look), 1);
  });
  bossSlow3d(m);
};

// Things that tick every moment: gamepad, slow motion, emotes, sounds and music.
var oldUpdate3d = update;
update = function (dt) {
  if (photoOn3d) return;
  if (p) ensure3d();
  padTick3d();
  var real = dt;
  if (slowT3d > 0) { slowT3d -= real; dt = real * 0.25; }
  var coins0 = p ? p.coins : 0;
  oldUpdate3d(dt);
  if (!p) return;
  if (emote3d.t > 0) emote3d.t -= real;
  if (emote3d.danceT > 0) { emote3d.danceT -= real; if (emote3d.danceT <= 0) p.dancing = false; }
  if (p.d3.strT > 0 && !inCamp) p.d3.strT -= dt;
  if (playing) aimAtMouse3d();
  if (p.coins > coins0) sfx('coin');
  bgmTick3d();
};

// A game that ends: confetti for winning a level or a place.
var oldRewardScreen3d = rewardScreen;
rewardScreen = function () {
  oldRewardScreen3d();
  giveSticker3d(false);
  sfx('win');
  confettiBurst3d('confetti');
};

var oldPlaceWinScreen3d = placeWinScreen;
placeWinScreen = function () {
  oldPlaceWinScreen3d();
  if (p && place && !place.mini && !place.custom && Math.random() < 0.5) giveSticker3d(false);
  sfx('win');
  confettiBurst3d('confetti');
};

var oldMazeWinScreen3d = mazeWinScreen;
mazeWinScreen = function () {
  oldMazeWinScreen3d();
  sfx('win');
  confettiBurst3d('confetti');
};

// Going back to the title screen tidies the confetti away and ends photo mode.
var oldQuitToTitle3d = quitToTitle;
quitToTitle = function () {
  stopConfetti3d();
  if (photoOn3d) togglePhoto3d();
  oldQuitToTitle3d();
};
