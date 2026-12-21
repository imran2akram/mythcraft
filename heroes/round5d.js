// round5d.js: round 5, ideas 76-100 (tidy-up, help and comfort).
// Everything lives behind ONE door: the "Help and guide" button in the pause menu and the "Help and guide" card in the
// Hero Hall (HALL_ITEMS in round3b.js). No new title screen buttons. The new settings are two new pages in Settings.
// What is in here:
//   76 compact HUD (the default; Settings can switch back to the full HUD), 77 "Where is it?" index,
//   78 fast travel, 79 favourites, 80 "New!" dots, 81 progress page, 82 checklist, 83 key guide (also F1),
//   84 touch button size, 85 saved tick and Save now, 86 backup code, 87 reset settings, 88 bigger HUD text,
//   89 read aloud, 90 hint level, 91 game speed, 92 aim help, 93 tap to keep hitting, 94 longer safe time,
//   95 break reminder, 96 play time (today and this visit), 97 light menu colours, 98 start-up splash,
//   99 what's new, 100 guide book.
// Ideas that already existed in some form are built again as a close new variation:
//   holding Space already keeps hitting, so 93 is a "tap once to keep hitting, tap again to stop" switch;
//   play time was already on My stats, so 96 adds "today" and "this visit" lines; How to play and Hero school exist,
//   so the guide book is a set of short pages about every area; the old Big text switch now makes HUD words bigger too.
// The lists on the index, progress, checklist, what's new and guide pages are built from the real game
// (HALL_ITEMS, MARKET_SPOTS, FAIR_SPOTS, YARD_SPOTS, PLACES, BADGES, the round 5 menus...), so they only list things that exist.
// Things the player chose are in META.r5d (settings, favourites, things tried, play time). Old saves have none, so it is mended.
// (The small helpers mendInto5b, copy5b, num5b and at5b come from round5b.js, which loads first.)

// ---------- switches for the tests (set to 0 and these never happen) ----------

var SPLASH5D_RATE = 1;     // 1 is normal. 0 means the little start-up splash never shows (idea 98)
var BREAK5D_RATE = 1;      // 1 is normal. 0 means the break reminder never comes (idea 95)
var BREAK5D_SECS = 1800;   // how many seconds of play before the reminder (30 minutes)

// ---------- what this file remembers ----------

function def5d() {
  return {
    set: {
      hud: 'compact',       // 'compact' or 'full' (76)
      hudBig: false,        // bigger HUD words (88)
      tick: true,           // the little "Saved" tick (85)
      menu: 'dark',         // 'dark' or 'light' menu colours (97)
      touch: 'normal',      // 'small', 'normal' or 'big' touch buttons (84)
      hints: 'lots',        // 'lots', 'some' or 'none' (90)
      read: false,          // read the screen text aloud (89)
      brk: true,            // break reminder (95)
      splash: true,         // start-up splash (98)
      speed: 1,             // game speed: 1, 0.75 or 0.5 (91)
      aim: false,           // aim help (92)
      autoHit: false,       // tap once to keep hitting (93)
      safe: 0               // longer safe time after a hit: 0, 1 or 2 (94)
    },
    tried: {},              // things opened or used at least once
    fav: [],                // up to four pinned things (keys from the index)
    days: {}                // seconds played on each day
  };
}

// The player's choices and lists, for every hero. Old saves have none, so the gaps are filled in here.
function m5d() {
  var r = META.r5d;
  if (r && typeof r === 'object' && !(r instanceof Array) && r.v5d === 1) return r;
  if (!r || typeof r !== 'object' || r instanceof Array) r = META.r5d = {};
  mendInto5b(r, def5d());
  var s = r.set;
  if (s.hud !== 'full') s.hud = 'compact';
  if (s.menu !== 'light') s.menu = 'dark';
  if (['small', 'normal', 'big'].indexOf(s.touch) < 0) s.touch = 'normal';
  if (['lots', 'some', 'none'].indexOf(s.hints) < 0) s.hints = 'lots';
  if ([1, 0.75, 0.5].indexOf(s.speed) < 0) s.speed = 1;
  s.safe = num5b(s.safe, 0, 2, 0);
  var clean = [];
  r.fav.forEach(function (k) { if (typeof k === 'string' && clean.length < 4 && clean.indexOf(k) < 0) clean.push(k); });
  r.fav = clean;
  r.v5d = 1;
  return r;
}

function s5d(name) { return m5d().set[name]; }

// Changes one choice, remembers it and puts it to work.
function set5d(name, value) {
  m5d().set[name] = value;
  saveMeta();
  applyAll5d();
}

// Marks something as tried (it loses its "New!" dot).
function tried5d(key) {
  var t = m5d().tried;
  if (!t[key]) { t[key] = true; }
}
function isTried5d(key) { return !!m5d().tried[key]; }

// ---------- a few lines of style (added here so index.html stays small) ----------

(function () {
  var s = document.createElement('style');
  s.textContent = [
    '#screen.tight5d { gap: 7px; padding: 10px; }',
    '#screen.tight5d h2 { font-size: 22px; }',
    '#screen.tight5d p { font-size: 15px; }',
    '#screen.tight5d button { font-size: 15px; padding: 6px 11px; }',
    '#screen.tight5d button.big { font-size: 18px; padding: 8px 18px; }',
    '#screen.tight5d .row { gap: 7px; align-items: stretch; }',
    '#screen.tight5d .row label { align-self: center; }',
    '#screen.tight5d button.card { width: 168px; min-height: 52px; padding: 5px 8px; font-size: 15px; }',
    '#screen.tight5d button.card small { margin-top: 3px; font-size: 13px; }',
    '#screen button.wide5d { width: 330px; text-align: left; }',
    '#screen button.new5d::after { content: " New!"; color: #ffd84a; font-size: 12px; }',
    '#screen button.card .dot5d { display: inline-block; background: #ffd84a; color: #4a2f00; font-size: 11px; border-radius: 8px; padding: 1px 6px; margin-left: 6px; vertical-align: middle; }',
    '#screen .bar5d { width: 220px; height: 14px; background: rgba(255,255,255,0.18); border-radius: 7px; overflow: hidden; }',
    '#screen .bar5d i { display: block; height: 100%; background: #4adfa0; }',
    '#screen textarea.code5d { width: 520px; height: 90px; font: 13px monospace; border-radius: 8px; border: 0; padding: 6px; resize: none; }',
    '#screen input.find5d { width: 220px; }',
    'body.light5d #screen { background: rgba(250, 246, 234, 0.97); color: #2a2438; }',
    'body.light5d #screen h1, body.light5d #screen h2 { color: #8a4b00; }',
    'body.light5d #screen p, body.light5d #screen label { color: #2a2438; }',
    'body.light5d #screen [style*="rgb(255, 216, 74)"] { color: #8a4b00 !important; }',
    'body.light5d #screen [style*="rgb(204, 204, 204)"] { color: #555 !important; }',
    'body.light5d #screen button.new5d::after { color: #ffe680; }',
    'body.light5d #screen .bar5d { background: rgba(0,0,0,0.15); }',
    'body.touchsmall5d #stick { transform: scale(0.75); transform-origin: left center; }',
    'body.touchbig5d #stick { transform: scale(1.3); transform-origin: left center; margin-right: 30px; }',
    'body.touchsmall5d #hit { width: 80px; height: 80px; font-size: 16px; }',
    'body.touchbig5d #hit { width: 140px; height: 140px; font-size: 26px; }',
    'body.touchsmall5d #more button { font-size: 12px; padding: 5px 7px; }',
    'body.touchbig5d #more button { font-size: 17px; padding: 11px 13px; }',
    'body.touchbig5d #more { max-width: 280px; }'
  ].join('\n');
  document.head.appendChild(s);
})();

function tight5d() { screenEl.classList.add('tight5d'); }

// ---------- 88: HUD words can be made bigger (a little helper that scales the canvas font) ----------

var fontScale5d = 1;

// While fontScale5d is more than 1, every canvas font set for HUD words (up to 22 pixels) is made bigger.
function installFontScale5d() {
  try {
    var proto = Object.getPrototypeOf(ctx), d = Object.getOwnPropertyDescriptor(proto, 'font');
    if (!d || !d.set) return;
    Object.defineProperty(ctx, 'font', {
      configurable: true,
      get: function () { return d.get.call(ctx); },
      set: function (v) {
        if (fontScale5d !== 1 && typeof v === 'string') {
          v = v.replace(/(\d+(\.\d+)?)px/, function (m, n) { var x = parseFloat(n); return (x <= 22 ? Math.round(x * fontScale5d) : x) + 'px'; });
        }
        d.set.call(ctx, v);
      }
    });
  } catch (e) {}
}
installFontScale5d();

// How much bigger HUD words are right now: the old Big text switch and the new one both count.
function hudScale5d() { return (setting('big') || s5d('hudBig')) ? 1.3 : 1; }

// Runs something with the HUD word size on, then puts it back.
function scaled5d(fn) {
  var keep = fontScale5d;
  fontScale5d = hudScale5d();
  try { fn(); } finally { fontScale5d = keep; }
}

// ---------- 76: the compact HUD ----------

function compactHud() { return s5d('hud') !== 'full'; }

function ink5d() { return (inMaze || inSecret || (place && place.lightText)) ? '#fff' : 'rgba(0,0,0,0.6)'; }

// The level name (small, top right) and the quest line (small, under the hearts). The hero's name line is left out.
var oldDrawTopLines5d = drawTopLines;
drawTopLines = function (info) {
  scaled5d(function () {
    if (!compactHud()) { oldDrawTopLines5d(info); return; }
    var c = ctx, keep = fontScale5d;
    c.fillStyle = ink5d();
    fontScale5d = 1;    // the level name stays small, whatever the size of the other words
    c.font = 'bold 12px Trebuchet MS, sans-serif';
    c.textAlign = 'right';
    c.fillText(placeTitle(info), W - 12, 17, 290);
    c.textAlign = 'left';
    fontScale5d = keep;
    c.font = 'bold 12px Trebuchet MS, sans-serif';
    if (quest) {
      c.fillText(quest.done ? 'Quest done!' : 'Quest: ' + quest.got + ' of ' + quest.info.count, 12, 58 + (fontScale5d - 1) * 17);
      if (quest.cheer > 0) {
        c.font = 'bold 30px Trebuchet MS, sans-serif';
        c.textAlign = 'center';
        c.fillStyle = '#fff';
        c.fillText('Quest done! Prize: ' + PRIZES[quest.info.prize], W / 2, 120);
        c.textAlign = 'left';
      }
    }
    c.font = 'bold 16px Trebuchet MS, sans-serif';    // (the boss bar that comes next expects this size)
  });
};

// Coins, potions and a thin super bar. The weapon line and the weather words are left out.
function compactHud5d() {
  var c = ctx, ink = ink5d();
  c.font = 'bold 14px Trebuchet MS, sans-serif';
  c.fillStyle = ink;
  c.textAlign = 'right';
  var more = (fontScale5d - 1) * 14;    // a little extra room between lines when the words are bigger
  c.fillText('Coins ' + p.coins + '   Gems ' + p.gems, W - 12, 40 + more);
  var bag = [];
  if (p.potions) bag.push('Potions ' + p.potions);
  if (p.stews) bag.push('Stews ' + p.stews);
  if (bag.length) c.fillText(bag.join('   ') + '  (Q)', W - 12, 58 + more * 2.4);
  c.textAlign = 'left';
  if (!inCamp) {
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(12, 36, 90, 7);
    c.fillStyle = p.superM >= 100 ? '#ffd84a' : '#8f86ff'; c.fillRect(12, 36, 0.9 * Math.min(100, p.superM), 7);
    if (p.superM >= 100) { c.fillStyle = ink; c.font = 'bold 12px Trebuchet MS, sans-serif'; c.fillText('SUPER ready! Press X', 108, 44 + more * 0.4); }
  }
  drawToasts();
}

var oldDrawHud5d = drawHud;
drawHud = function () {
  scaled5d(function () {
    if (compactHud()) compactHud5d(); else oldDrawHud5d();
  });
  drawSavedTick5d();
};

// The level and score line is hidden in the compact HUD. The timer stays, but small and out of the way.
var oldDrawLevelHud5d = drawLevelHud;
drawLevelHud = function () {
  scaled5d(function () {
    if (!compactHud()) { oldDrawLevelHud5d(); return; }
    if (!p || p.lv === undefined) return;
    var timed = !inCamp && !inMaze && !inSecret && !rain && !(place && (place.arena || place.mini));
    if (!timed) return;
    var c = ctx;
    c.textAlign = 'center';
    c.font = 'bold 12px Trebuchet MS, sans-serif';
    c.fillStyle = ink5d();
    c.fillText('Time ' + showTime(p.runT), W / 2, 40);
    c.textAlign = 'left';
  });
};

// The other HUD words (monsters left, curses, blessings) get the bigger size too.
var oldDrawExtrasHud5d = drawExtrasHud;
drawExtrasHud = function () {
  var keep = fontScale5d;
  fontScale5d = Math.min(hudScale5d(), 1.15);    // its lines are close together, so they grow a little less
  try { oldDrawExtrasHud5d(); } finally { fontScale5d = keep; }
};

// ---------- 85: the little "Saved" tick ----------

var savedTick5d = 0;

var oldSaveGame5d = saveGame;
saveGame = function () {
  oldSaveGame5d();
  savedTick5d = 1.6;
};

function drawSavedTick5d() {
  if (savedTick5d <= 0 || !s5d('tick')) return;
  var c = ctx;
  c.save();
  c.globalAlpha = Math.min(1, savedTick5d);
  c.fillStyle = 'rgba(20,18,40,0.8)';
  roundBox(c, W - 92, H - 34, 80, 24, 8); c.fill();
  c.strokeStyle = '#6fe08a'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(W - 84, H - 21); c.lineTo(W - 78, H - 15); c.lineTo(W - 67, H - 28); c.stroke();
  c.fillStyle = '#fff'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'left';
  c.fillText('Saved', W - 58, H - 17);
  c.restore();
}

// ---------- putting the choices to work ----------

// The key line under the game. Short for the compact HUD, every key for the full one.
var HELP_SHORT5D = 'Move: arrows or WASD. Hit: Space. Powers: number keys. Roll: Shift. Block: B. God help: G. Pause and help: P. All keys: F1.';

function applyAll5d() {
  var b = document.body;
  if (!b) return;
  var s = m5d().set;
  b.classList.toggle('light5d', s.menu === 'light');
  b.classList.toggle('touchsmall5d', s.touch === 'small');
  b.classList.toggle('touchbig5d', s.touch === 'big');
  var help = document.getElementById('help');
  if (help) {
    help.textContent = s.hud === 'full' ? fullHelp5d() : HELP_SHORT5D;
    help.style.fontSize = s.hud === 'full' ? '' : '13px';
  }
}

// ---------- 91, 92, 93, 94: game speed, aim help, tap to keep hitting, longer safe time ----------

// Slower game: time (for monsters and the hero alike) goes by at 75 or 50 out of 100. Normal is exactly the old speed.
var oldUpdate5d = update;
update = function (dt) {
  var sp = s5d('speed');
  if (s5d('autoHit') && autoHit5d) {
    if (inCamp || !p || !playing) autoHit5d = false; else swordHeld = true;
  }
  oldUpdate5d(sp === 1 ? dt : dt * sp);
  tickClocks5d(dt);
};

// Aim help: the swing turns to the nearest monster that is close enough, so a weak aim still hits.
var oldSwingSword5d = swingSword;
swingSword = function (h) {
  if (s5d('aim') && h === p && !inCamp && p.swingCool <= 0) {
    var best = null, bd = 230;
    monsters.forEach(function (m) {
      if (m.kind === 'dummy' || !isFoe(m)) return;
      var d = dist(m, h);
      if (d < bd) { bd = d; best = m; }
    });
    if (best) h.facing = Math.atan2(best.y - h.y, best.x - h.x);
  }
  oldSwingSword5d(h);
};

// Tap Space (or the Hit button) once and the hero keeps hitting. Tap again to stop.
var autoHit5d = false;
window.addEventListener('keydown', function (e) {
  if (e.code !== 'Space' || e.repeat || !playing || !s5d('autoHit') || (e.target && e.target.tagName === 'INPUT')) return;
  toggleAutoHit5d();
});
if (typeof hitEl !== 'undefined' && hitEl) hitEl.addEventListener('pointerdown', function () { if (playing && s5d('autoHit')) toggleAutoHit5d(); });

function toggleAutoHit5d() {
  if (inCamp) return;
  autoHit5d = !autoHit5d;
  if (!autoHit5d) swordHeld = false;
  toast(autoHit5d ? 'Keep hitting: on. Tap again to stop.' : 'Keep hitting: off.');
}

// Longer safe time: after a hit lands, the "ouch" time is stretched so there is longer to get away.
var oldHurtHero5d = hurtHero;
hurtHero = function (amount) {
  var hp = p.hp;
  oldHurtHero5d(amount);
  var more = s5d('safe');
  if (more > 0 && p.hp < hp && p.hurt > 0) p.hurt = p.hurt * (more === 1 ? 1.6 : 2.4);
};

// ---------- 90: hint level (lots, some, none) ----------

var SOME_HINTS5D = ['move', 'power', 'super', 'camp', 'map', 'place'];

// "Some" keeps only the most useful hints. "None" shows no hints at all. "Lots" is how the game always worked.
var oldHint5d = hint;
hint = function (id, text) {
  var lv = s5d('hints');
  if (lv === 'none') return false;
  if (lv === 'some' && SOME_HINTS5D.indexOf(id) < 0) return false;
  return oldHint5d(id, text);
};

var oldCheckHints5d = checkHints;
checkHints = function () {
  var lv = s5d('hints');
  if (lv === 'lots') { oldCheckHints5d(); return; }
  if (lv === 'none' || toasts.length || !playing) return;
  meta2d();
  for (var i = 0; i < HINT_LIST.length; i++) {
    var h = HINT_LIST[i];
    if (SOME_HINTS5D.indexOf(h[0]) >= 0 && !META.hints[h[0]] && h[1]()) { hint(h[0], h[2]); return; }
  }
};

// ---------- 96, 95: play time clocks and the break reminder ----------

var visitSecs5d = 0;     // seconds of play since this page was opened
var breakSecs5d = 0;     // seconds of play since the last break reminder
var breakNote5d = false; // true once the small "nearly time for a rest" note has been shown for this stretch

// Runs every moment of play (with the real time, not the slowed-down time).
function tickClocks5d(dt) {
  if (!p) return;
  var r = m5d(), day = today();
  if (!r.days[day]) {
    var old = Object.keys(r.days).sort();
    while (old.length > 30) delete r.days[old.shift()];    // only the last month is kept
  }
  r.days[day] = (r.days[day] || 0) + dt;
  visitSecs5d += dt;
  if (savedTick5d > 0) savedTick5d -= dt;
  if (BREAK5D_RATE <= 0 || !r.set.brk) { breakSecs5d = 0; return; }
  breakSecs5d += dt;
  if (breakSecs5d > BREAK5D_SECS - 60 && !breakNote5d && !inCamp) { breakNote5d = true; toast('Nearly time for a rest. Finish this fight first.'); }
  if (breakSecs5d >= BREAK5D_SECS && inCamp && screenEl.className === 'hidden' && playing) breakScreen5d();
}

// A kind page at a calm moment (camp). Never in the middle of a fight.
function breakScreen5d() {
  breakSecs5d = 0; breakNote5d = false;
  show([
    el('h2', 'Time for a little rest?'),
    el('p', 'You have been playing for a good while. Maybe have a drink of water and stretch your arms. Your game is here when you come back.'),
    row([
      button('Thanks! Back to the game', 'big', backToPlay),
      button('Do not remind me again', '', function () { set5d('brk', false); backToPlay(); })
    ])
  ]);
}

function secsText5d(secs) {
  secs = Math.floor(secs);
  var m = Math.floor(secs / 60);
  return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min ' + (secs % 60) + ' s';
}

// My stats gets two more lines: time today and time this visit.
var oldStatsScreen5d = statsScreen;
statsScreen = function (back) {
  oldStatsScreen5d(back);
  var box = screenEl.querySelector('.row');
  if (!box) return;
  var lines = ['Playing today: ' + secsText5d(m5d().days[today()] || 0), 'This visit: ' + secsText5d(visitSecs5d)];
  lines.forEach(function (t) {
    var b = el('p', t);
    b.style.width = '260px'; b.style.textAlign = 'left';
    box.appendChild(b);
  });
};

// ---------- 89: read aloud ----------

// Says some words with the browser's voice. Safe: it does nothing when there is no voice.
function speak5d(text) {
  try {
    var ss = window.speechSynthesis;
    if (!ss || typeof SpeechSynthesisUtterance === 'undefined' || !text) return false;
    ss.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.rate = 0.9;
    ss.speak(u);
    return true;
  } catch (e) { return false; }
}

function stopSpeech5d() {
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
}

// The words on the screen (titles and sentences, not buttons), as one short text.
function screenWords5d() {
  var out = [];
  Array.prototype.forEach.call(screenEl.querySelectorAll('h1, h2, p'), function (n) { if (n.textContent) out.push(n.textContent); });
  var t = out.join('. ');
  return t.length > 420 ? t.slice(0, 420) : t;
}

var oldShow5d = show;
show = function (parts) {
  oldShow5d(parts);
  endSplash5d();
  if (m5d().set.read) speak5d(screenWords5d());
};

var oldHideScreen5d = hideScreen;
hideScreen = function () {
  oldHideScreen5d();
  if (m5d().set.read) stopSpeech5d();
};

// ---------- 98: a short start-up splash ----------

var splash5d = null;

// About two seconds, never in the way: it ignores the mouse, and any key or tap makes it go.
function startSplash5d() {
  if (SPLASH5D_RATE <= 0 || !s5d('splash') || splash5d) return;
  var stage = document.getElementById('stage');
  if (!stage) return;
  var box = document.createElement('div');
  box.id = 'splash5d';
  box.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;z-index:6;pointer-events:none;border-radius:12px;overflow:hidden;';
  var cv = document.createElement('canvas');
  cv.width = 800; cv.height = 500;
  cv.style.cssText = 'width:100%;height:100%;display:block;';
  box.appendChild(cv);
  stage.appendChild(box);
  var t = 0;
  var look = lookForPictures4d();
  var timer = setInterval(function () { t += 0.06; drawSplash5d(cv.getContext('2d'), t, look); if (t > 2) endSplash5d(); }, 60);
  var skip = function () { endSplash5d(); };
  window.addEventListener('keydown', skip, true);
  window.addEventListener('pointerdown', skip, true);
  splash5d = { box: box, timer: timer, skip: skip };
  drawSplash5d(cv.getContext('2d'), 0, look);
}

function endSplash5d() {
  if (!splash5d) return;
  var s = splash5d;
  splash5d = null;
  clearInterval(s.timer);
  window.removeEventListener('keydown', s.skip, true);
  window.removeEventListener('pointerdown', s.skip, true);
  if (s.box.parentNode) s.box.parentNode.removeChild(s.box);
}

function drawSplash5d(c, t, look) {
  var g = c.createLinearGradient(0, 0, 0, 500);
  g.addColorStop(0, '#2b2760'); g.addColorStop(1, '#6a5fd0');
  c.fillStyle = g; c.fillRect(0, 0, 800, 500);
  c.fillStyle = '#4a9a5a'; c.fillRect(0, 360, 800, 140);
  c.fillStyle = '#fff';
  for (var i = 0; i < 12; i++) { c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i); c.fillRect((i * 97) % 800, 30 + (i * 53) % 200, 3, 3); }
  c.globalAlpha = 1;
  c.fillStyle = '#ffd84a'; c.font = 'bold 64px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText('Myth Hero', 400, 150);
  c.fillStyle = '#fff'; c.font = 'bold 20px Trebuchet MS, sans-serif';
  c.fillText('Tap or press a key to start', 400, 190);
  var x = -60 + (t / 2) * 920;
  try { drawHero(c, x, 330, look, 0, 0, 2.2, t * 14, 'sword'); } catch (e) {}
  c.textAlign = 'left';
}

var oldTitleScreen5d = titleScreen;
titleScreen = function () {
  oldTitleScreen5d();
  if (!splashDone5d) { splashDone5d = true; startSplash5d(); }
};
var splashDone5d = false;

// ---------- 80, 82: remembering what has been tried ----------

// Wraps an old global function so using it is written down. cond (if given) says when it counts.
function watch5d(name, key, cond) {
  var old = window[name];
  if (typeof old !== 'function') return;
  window[name] = function () {
    try { if (!cond || cond.apply(null, arguments)) tried5d(key); } catch (e) {}
    return old.apply(this, arguments);
  };
}

// Every stall, game and building notes when it has been opened. (They are listed in the arrays that camp.js and friends use.)
function watchSpots5d() {
  [['camp:', CAMP_SPOTS], ['village:', MARKET_SPOTS], ['fair:', FAIR_SPOTS], ['yard:', YARD_SPOTS]].forEach(function (pair) {
    pair[1].forEach(function (s) {
      if (s.watched5d) return;
      s.watched5d = true;
      var old = s.open;
      s.open = function () { tried5d(pair[0] + s.id); return old.apply(this, arguments); };
    });
  });
  HALL_ITEMS.forEach(function (it) {
    if (it.watched5d) return;
    it.watched5d = true;
    var old = it.open;
    it.open = function () { tried5d('hall:' + it.name); return old.apply(this, arguments); };
  });
}

// Hero Hall cards you have not opened yet get a small "New!" dot.
var oldHallScreen5d = hallScreen;
hallScreen = function (page) {
  oldHallScreen5d(page);
  dotCards5d();
};

function dotCards5d() {
  var cards = screenEl.querySelectorAll('button.card');
  Array.prototype.forEach.call(cards, function (b) {
    var name = b.firstChild ? b.firstChild.textContent : '';
    var item = HALL_ITEMS.filter(function (it) { return it.name === name; })[0];
    if (!item || isTried5d('hall:' + name)) return;
    var dot = el('span', 'New!', 'dot5d');
    b.insertBefore(dot, b.firstChild.nextSibling);
  });
}

// ---------- 83: the key guide (the same list feeds the key line under the game) ----------

var KEYS5D = [
  ['Move', 'arrow keys or WASD'], ['Hit', 'Space'], ['Powers', 'number keys 1 to 9'], ['Roll', 'Shift'], ['Super', 'X'], ['Potion', 'Q'],
  ['Talk', 'E'], ['Ride', 'R'], ['Pet trick', 'T'], ['Block', 'B'], ['Charge', 'hold C'], ['Team attack', 'V'], ['God help', 'G'],
  ['Hop', '; or J'], ['Swap weapon', 'Tab'], ['Throw weapon', '/'], ['Best friend move', 'comma'], ['Throw a treat', 'full stop'],
  ['Wave', 'Z'], ['Laugh', 'N'], ['Dance', 'M'], ['Photo mode', 'F'], ['Pause and help', 'P'], ['All keys', 'F1']
];

function fullHelp5d() {
  return KEYS5D.map(function (k) { return k[0] + ': ' + k[1]; }).join('. ') + '.';
}

function keysScreen5d(back) {
  var boxes = KEYS5D.map(function (k) {
    var b = el('div', '', 'row');
    b.style.cssText = 'width:236px;justify-content:flex-start;gap:8px;';
    var cap = el('span', k[1]);
    cap.style.cssText = 'background:#e8e8f4;color:#223;border-radius:6px;padding:2px 8px;font-weight:bold;font-size:14px;min-width:36px;text-align:center;';
    var name = el('span', k[0]);
    name.style.fontSize = '15px';
    b.appendChild(cap); b.appendChild(name);
    return b;
  });
  var grid = el('div', '', 'row');
  grid.style.maxWidth = '740px';
  boxes.forEach(function (b) { grid.appendChild(b); });
  var parts = [el('h2', 'All the keys'), grid];
  if (typeof setting === 'function' && setting('lefty')) parts.push(el('p', 'Left-handed keys are on: I J K L move, Enter hits, U rolls, O is super, H is a potion.'));
  parts.push(row([button('Back', 'big', back)]));
  show(parts);
  tight5d();
}

// F1 opens the key guide while you play (the game is paused while you read it).
window.addEventListener('keydown', function (e) {
  if (e.code !== 'F1' || !playing || screenEl.className !== 'hidden') return;
  e.preventDefault();
  keysScreen5d(backToPlay);
});

// ---------- 77: the "Where is it?" index (built from the real lists in the game) ----------

// Is the hero at camp (including the village, fair and yard), free to be moved about?
function atCamp5d() { return !!(p && inCamp && !place && !inMaze && !inSecret); }

// Where a stall is on the screen, in words: "top left", "middle" and so on.
function describeSpot5d(s) {
  var col = s.x < 270 ? 'left' : s.x < 540 ? 'middle' : 'right';
  var rw = s.y < 190 ? 'top' : s.y < 340 ? 'middle' : 'bottom';
  if (col === 'middle' && rw === 'middle') return 'in the middle';
  return rw === 'middle' ? 'middle ' + col : rw + ' ' + (col === 'middle' ? 'middle' : col);
}

var CATS5D = ['Camp', 'Village', 'Fair', 'Yard', 'Hall', 'Inside', 'Map', 'Menus'];
var CATNAMES5D = { Camp: 'Camp', Village: 'Village', Fair: 'Fun fair', Yard: 'Camp yard', Hall: 'Hero Hall', Inside: 'In a card', Map: 'World map', Menus: 'Menus' };

// One thing in the index. act says what tapping "Open it" does.
function entry5d(cat, key, name, where, help, act, triedKey) {
  return { cat: cat, key: key, name: name, where: where, help: help || '', act: act, triedKey: triedKey || '' };
}

var CAMPNAMES5D = { fire: 'Story fire', hall: 'Hero Hall tent' };

// Builds the whole list from the real game, so it only lists things that exist.
function buildIndex5d() {
  var list = [];
  // camp
  CAMP_SPOTS.forEach(function (s) {
    var nm = CAMPNAMES5D[s.id] || s.id;
    var act = s.id === 'hall' ? { kind: 'call', needCamp: true, fn: function () { hallScreen(); } } : { kind: 'spot', page: 'camp', spot: s };
    list.push(entry5d('Camp', 'camp:' + s.id, nm, 'Camp, ' + describeSpot5d(s), s.id === 'fire' ? 'Hear a story at the fire.' : 'The door to lots of cards.', act, 'camp:' + s.id));
  });
  list.push(entry5d('Camp', 'camp:page-village', 'The village', 'Camp, walk out of the bottom', 'Stalls for shopping, pets, forging and more.', { kind: 'spot', page: 'village' }, 'village'));
  list.push(entry5d('Camp', 'camp:page-fair', 'The Fun fair', 'Village, walk out of the right side', 'Mini-games and fun.', { kind: 'spot', page: 'fair' }, 'fair'));
  list.push(entry5d('Camp', 'camp:page-yard', 'The Camp yard', 'Fun fair, walk out of the right side', 'Build things and look after chickens.', { kind: 'spot', page: 'yard' }, 'yard'));
  list.push(entry5d('Camp', 'camp:map', 'The world map', 'Camp, the gate on the right', PLACES.length + ' places to visit.', { kind: 'map' }, 'map'));
  list.push(entry5d('Camp', 'camp:friends', 'Friends to talk to', 'Camp, stand by a friend and press E', 'Friends like you more each time you talk.', { kind: 'info' }));
  list.push(entry5d('Camp', 'camp:maze', 'Lantern maze door', 'Camp, the left edge', 'A maze to find a treasure in. It goes away once you have done it.', { kind: 'info' }));
  list.push(entry5d('Camp', 'camp:dummy', 'Training dummy', 'Camp, ' + describeSpot5d({ x: 400, y: 340 }), 'Hit it as much as you like.', { kind: 'info' }));
  // village, fair and yard
  [['Village', MARKET_SPOTS, 'village', 'Village'], ['Fair', FAIR_SPOTS, 'fair', 'Fun fair'], ['Yard', YARD_SPOTS, 'yard', 'Camp yard']].forEach(function (g) {
    g[1].forEach(function (s) {
      list.push(entry5d(g[0], g[2] + ':' + s.id, s.name, g[3] + ', ' + describeSpot5d(s), 'Walk into it to use it.', { kind: 'spot', page: g[2], spot: s }, g[2] + ':' + s.id));
    });
  });
  // hero hall cards
  HALL_ITEMS.forEach(function (it, i) {
    list.push(entry5d('Hall', 'hall:' + it.name, it.name, 'Hero Hall tent, card page ' + (Math.floor(i / 12) + 1), it.help, { kind: 'call', needCamp: true, fn: it.open }, 'hall:' + it.name));
  });
  insideEntries5d(list);
  // world map places
  PLACES.forEach(function (pl) {
    list.push(entry5d('Map', 'map:' + pl.id, pl.name, 'World map, the gate on the right of camp', pl.blurb || '', { kind: 'map' }));
  });
  menuEntries5d(list);
  return list;
}

// Things that live inside a Hero Hall card (read from the lists those cards use).
function insideEntries5d(list) {
  function add(parent, name, help, fn) {
    list.push(entry5d('Inside', 'in:' + parent + '>' + name, name, 'Hero Hall > ' + parent, help, { kind: 'call', needCamp: true, fn: fn }));
  }
  if (typeof STORY_ITEMS !== 'undefined') STORY_ITEMS.forEach(function (it) { add('Friends and story', it.name, it.help, it.open); });
  if (typeof HOBBIES !== 'undefined') HOBBIES.forEach(function (it) { add('Games and hobbies', it.name, it.help, it.open); });
  if (typeof WORK5B !== 'undefined') WORK5B.forEach(function (pg) { pg.cards.forEach(function (cd) { add('Workshop > ' + pg.tab, cd[0], cd[1], cd[2]); }); });
  if (typeof chPages5c === 'function') {
    chPages5c().forEach(function (pg) { pg.cards.forEach(function (cd) { add('Challenge hall > ' + pg.tab, cd[0], cd[1], cd[2]); }); });
  }
  if (typeof tentScreen === 'function' && typeof ensure4a === 'function') {
    [['Jeweller', 'Buy and wear rings.', 'ringScreen4'], ['Spell book', 'Spells you have found.', 'spellScreen4'], ['Shapes', 'Turn into an animal.', 'shapeScreen4'],
     ['Mounts', 'Ride a dragon or turtle.', 'mountScreen4'], ['Charms', 'A little charm for your weapon.', 'charmScreen4'],
     ['Second weapon', 'Swap with Tab.', 'beltScreen4'], ['Titles', 'Pick the title you show.', 'titleScreen4'], ['Catchphrase', 'What you shout at big moments.', 'cryScreen4']
    ].forEach(function (t) {
      if (typeof window[t[2]] === 'function') add('Magic tent', t[0], t[1], function () { ensure4a(); window[t[2]](); });
    });
  }
  if (typeof menu5a === 'function' && typeof ensure5a === 'function') {
    [['Home town', 'Visit the houses and help people.', 'townScreen5a'], ['Town board', 'Lamb, fire, race, sneak and pet quests.', 'boardScreen5a'],
     ['Chapters', 'Chapter one and chapter two.', 'chaptersScreen5a'], ['Legend tasks', 'Very hard tasks for real legends.', 'legendScreen5a']
    ].forEach(function (t) {
      if (typeof window[t[2]] === 'function') add('Town and quests', t[0], t[1], function () { ensure5a(); window[t[2]](); });
    });
    if (typeof logScreen5a === 'function') add('Town and quests', 'Quest log', 'Every open quest in one list.', function () { ensure5a(); logScreen5a(0); });
    if (typeof bookScreen5a === 'function') add('Town and quests', 'Story book', 'What you did, chapter by chapter.', function () { ensure5a(); bookScreen5a(0); });
    if (typeof owlScreen5a === 'function') add('Town and quests', 'What next? owl', 'The owl has an idea for you.', function () { ensure5a(); owlScreen5a(0); });
  }
}

// Screens that are not at camp: they open from the pause menu or the title screen.
function menuEntries5d(list) {
  function add(name, where, help, fn, needCamp) {
    list.push(entry5d('Menus', 'menu:' + name, name, where, help, { kind: 'menu', needCamp: !!needCamp, fn: fn }));
  }
  add('Settings', 'Pause menu or title screen, Settings', 'Sound, big text, colours and more.', function (b) { settingsScreen(b, 0); });
  add('Help settings', 'Settings, Help and comfort', 'HUD, hints, speed, read aloud and more.', function (b) { settingsScreen(b, 3); });
  add('My stats', 'Pause menu, My stats', 'Counts of what you have done.', function (b) { statsScreen(b); });
  add('Secret codes', 'Pause menu, Secret codes', 'Type a code for a silly effect.', function (b) { codesScreen(b); });
  add('Badges', 'Title screen, or the Trophy shelf in the village', BADGES.length + ' badges to win.', function (b) { badgeScreen(b); });
  add('Monster book', 'Title screen, or the Monster book stall', 'Every monster you have met.', function (b) { bookScreen(b); });
  if (typeof howToScreen4d === 'function') add('How to play', 'Title screen, More modes, or the Hero Hall More modes card', 'Picture pages with the keys.', function (b) { howToScreen4d(0, b); });
  if (typeof tutorialPlace4d === 'function' && typeof modeIntro === 'function') add('Hero school', 'More modes', 'A short lesson: move, hit, roll, power.', function (b) { modeIntro(tutorialPlace4d(), b); }, true);
  add('Progress', 'Help and guide, Progress', 'How much of the game you have done.', function (b) { progressScreen5d(b); });
  add('Checklist', 'Help and guide, Checklist', 'Things to try.', function (b) { checklistScreen5d(0, b); });
  add('What is new', 'Help and guide, What is new', 'The big new things.', function (b) { newsScreen5d(0, b); });
  add('Guide book', 'Help and guide, Guide book', 'Short pages about every area.', function (b) { guideScreen5d(0, b); });
  add('Key guide', 'Help and guide, Key guide, or press F1 in a game', 'All the keys.', function (b) { keysScreen5d(b); });
  add('Go places', 'Help and guide, Go places', 'Jump to the village, fair, yard or Hero Hall.', function (b) { travelScreen5d(b); });
  add('Backup code', 'Help and guide, Save and backup', 'Your game as text, and back again.', function (b) { backupScreen5d(b); });
}

// Finds one thing in the index by its key. (Pass a list you already built to save time.)
function findEntry5d(key, all) {
  return (all || buildIndex5d()).filter(function (e) { return e.key === key; })[0] || null;
}

// ---------- 78: fast travel ----------

// Jumps to a part of camp. page is camp, village, fair or yard. spot (optional) is a stall to stand just below.
function travel5d(page, spot) {
  if (!atCamp5d()) return false;
  if (inMarket) {
    if (inYard) leaveYard3d(false);
    else { leaveMarket(); inFair = false; }
  }
  p.lockSpot = '';
  if (page === 'village') enterMarket();
  else if (page === 'fair') { enterMarket(); enterFair(); }
  else if (page === 'yard') goYard3d();
  if (spot) {
    p.x = Math.max(40, Math.min(W - 40, spot.x));
    p.y = Math.min(H - 40, spot.y + 75);
  } else if (page === 'camp') {
    p.x = 140; p.y = H / 2;
  }
  p.lockSpot = '';
  tried5d(page === 'camp' ? 'camp' : page);
  backToPlay();
  return true;
}

function travelScreen5d(back) {
  var ok = atCamp5d();
  var go = function (page) { return function () { travel5d(page); }; };
  var cards = [
    modeCard('Camp', 'Back to the middle of camp.', go('camp'), !ok),
    modeCard('The village', 'Shops, pets and more.', go('village'), !ok),
    modeCard('The Fun fair', 'Mini-games.', go('fair'), !ok),
    modeCard('The Camp yard', 'Build and look after things.', go('yard'), !ok),
    modeCard('The Hero Hall', 'Lots of cards.', function () { if (ok) hallScreen(); }, !ok)
  ];
  if (typeof townScreen5a === 'function') cards.push(modeCard('The home town', 'Visit the houses.', function () { if (ok) { ensure5a(); townScreen5a(); } }, !ok));
  show([
    el('h2', 'Go places'),
    el('p', ok ? 'Tap a place and you are there!' : 'This works at camp. Finish your fight first, then come back.'),
    row(cards),
    row([button('Back', 'big', back)])
  ]);
  tight5d();
}

// ---------- 79: favourites ----------

function togglePin5d(key) {
  var f = m5d().fav, i = f.indexOf(key);
  if (i >= 0) { f.splice(i, 1); saveMeta(); return 'Unpinned.'; }
  if (f.length >= 4) return 'You can pin four things. Unpin one first.';
  f.push(key);
  saveMeta();
  return 'Pinned! Find it on the Help page.';
}

// ---------- the index screens ----------

var idx5d = { cat: 'Village', page: 0, q: '' };

// Opens what an index entry points to. Returns a kind sentence when it cannot be done right now.
function openEntry5d(e, back) {
  var a = e.act;
  if (a.kind === 'info') return 'This one is just a thing to know about. Have a look when you are at camp!';
  if (a.needCamp && !atCamp5d()) return 'This is at camp. Finish your fight, then come back to open it.';
  if (a.kind === 'call') { a.fn(); return ''; }
  if (a.kind === 'menu') { a.fn(back); return ''; }
  if (a.kind === 'map') { if (!atCamp5d()) return 'The world map opens from camp. Finish your fight, then come back.'; mapScreen(); return ''; }
  if (a.kind === 'spot') {
    if (!atCamp5d()) return 'This is at camp. Finish your fight, then come back.';
    if (a.page === 'camp' && a.spot && a.spot.id === 'hall') { hallScreen(); return ''; }
    travel5d(a.page, a.spot);
    toast('Here it is! Walk into it.');
    return '';
  }
  return '';
}

function actLabel5d(e) {
  var k = e.act.kind;
  if (k === 'spot') return 'Take me there';
  if (k === 'map') return 'Open the world map';
  return 'Open it';
}

// One thing: what it is, where it is, and buttons to open or pin it.
function entryScreen5d(key, back, listBack, note) {
  var e = findEntry5d(key);
  if (!e) { indexScreen5d(back); return; }
  var f = m5d().fav, pinned = f.indexOf(key) >= 0;
  var fresh = e.triedKey && !isTried5d(e.triedKey);
  var parts = [el('h2', e.name + (fresh ? '  (New!)' : '')), el('p', e.help || 'Have a look!'), el('p', 'Where: ' + e.where + '.')];
  if (note) parts.push(el('p', note));
  var buttons = [];
  if (e.act.kind !== 'info') {
    buttons.push(button(actLabel5d(e), 'big', function () {
      var why = openEntry5d(e, function () { entryScreen5d(key, back, listBack); });
      if (why) entryScreen5d(key, back, listBack, why);
    }));
  }
  buttons.push(button(pinned ? 'Unpin' : 'Pin to favourites', 'pick' + (pinned ? ' on' : ''), function () { entryScreen5d(key, back, listBack, togglePin5d(key)); }));
  parts.push(row(buttons));
  parts.push(row([button('Back to the list', '', listBack || function () { indexScreen5d(back); })]));
  show(parts);
  tight5d();
}

var PER5D = 8;

// The index: tabs, a search box and eight things a page.
function indexScreen5d(back) {
  var all = buildIndex5d();
  var favs = m5d().fav;
  var tabs = CATS5D.map(function (c) {
    return button(CATNAMES5D[c], 'pick' + (c === idx5d.cat && !idx5d.q ? ' on' : ''), function () { idx5d.cat = c; idx5d.page = 0; idx5d.q = ''; indexScreen5d(back); });
  });
  var find = el('input');
  find.type = 'text'; find.className = 'find5d'; find.placeholder = 'Type a word to find...'; find.value = idx5d.q; find.maxLength = 30;
  var listBox = el('div', '', 'row'), pagerBox = el('div', '', 'row');
  listBox.style.maxWidth = '720px';

  function items() {
    var q = idx5d.q.toLowerCase();
    if (!q) return all.filter(function (e) { return e.cat === idx5d.cat; });
    return all.filter(function (e) { return (e.name + ' ' + e.where + ' ' + e.help).toLowerCase().indexOf(q) >= 0; });
  }
  function fill() {
    var list = items(), pages = Math.max(1, Math.ceil(list.length / PER5D));
    idx5d.page = Math.max(0, Math.min(idx5d.page, pages - 1));
    listBox.innerHTML = ''; pagerBox.innerHTML = '';
    list.slice(idx5d.page * PER5D, idx5d.page * PER5D + PER5D).forEach(function (e) {
      var fresh = e.triedKey && !isTried5d(e.triedKey);
      var b = button(e.name + (favs.indexOf(e.key) >= 0 ? ' (pinned)' : ''), 'pick wide5d' + (fresh ? ' new5d' : ''), function () {
        entryScreen5d(e.key, back, function () { indexScreen5d(back); });
      });
      listBox.appendChild(b);
    });
    if (!list.length) listBox.appendChild(el('p', 'Nothing found. Try a different word.'));
    if (idx5d.page > 0) pagerBox.appendChild(button('< Back', '', function () { idx5d.page -= 1; fill(); }));
    pagerBox.appendChild(el('label', (idx5d.q ? 'Found ' + list.length + '. ' : '') + 'Page ' + (idx5d.page + 1) + ' of ' + pages));
    if (idx5d.page < pages - 1) pagerBox.appendChild(button('More >', '', function () { idx5d.page += 1; fill(); }));
  }
  find.addEventListener('input', function () { idx5d.q = find.value.slice(0, 30); idx5d.page = 0; fill(); });
  fill();
  show([
    el('h2', 'Where is it?'),
    row(tabs),
    row([find]),
    listBox,
    pagerBox,
    row([button('Back', 'big', back)])
  ]);
  tight5d();
}

// ---------- 81: the progress page (every number is counted from the real game) ----------

// Each area: a name, how many are done and how many there are. Areas that do not exist are left out.
function areas5d() {
  var out = [];
  function add(name, done, total) { if (total > 0) out.push({ name: name, done: Math.max(0, Math.min(total, done)), total: total }); }
  if (typeof storyDone5a === 'function') add('The story (chapter one)', storyDone5a() ? 1 : 0, 1);
  if (typeof CH2_5A !== 'undefined') add('Chapter two levels', (p.r5a && p.r5a.ch2 ? p.r5a.ch2.best : 0) || 0, CH2_5A.length);
  add('World map places', Object.keys(p.placesDone || {}).length, PLACES.length);
  if (typeof statueCount === 'function') add('Golden statues', statueCount(), PLACES.length);
  add('Badges', BADGES.filter(function (b) { return META.badges[b.id]; }).length, BADGES.length);
  add('Hero Hall cards opened', HALL_ITEMS.filter(function (it) { return isTried5d('hall:' + it.name); }).length, HALL_ITEMS.length);
  var spots = 0, seen = 0;
  [['village:', MARKET_SPOTS], ['fair:', FAIR_SPOTS], ['yard:', YARD_SPOTS]].forEach(function (g) {
    g[1].forEach(function (s) { spots += 1; if (isTried5d(g[0] + s.id)) seen += 1; });
  });
  add('Stalls, games and buildings used', seen, spots);
  if (typeof starCount5a === 'function') add('Star pieces', starCount5a(), 10);
  if (typeof LEGENDS5A !== 'undefined' && typeof legendCount5a === 'function') add('Legend tasks', legendCount5a(), LEGENDS5A.length);
  if (typeof defaults5b === 'function') {
    var def = defaults5b(), made = 0, total = 0, mine = m5b();
    Object.keys(def).forEach(function (k) {
      if (def[k] && typeof def[k] === 'object' && typeof def[k].made === 'boolean') { total += 1; if (mine[k] && mine[k].made) made += 1; }
    });
    add('Things made in the Workshop', made, total);
  }
  if (typeof MEDALS5C !== 'undefined' && typeof medalFor5c === 'function') {
    add('Challenge medals', MEDALS5C.filter(function (it) { return medalFor5c(it[0]) >= 0; }).length, MEDALS5C.length);
  }
  return out;
}

// All the areas added up as one percent.
function percent5d() {
  var a = areas5d();
  if (!a.length) return 0;
  var sum = 0;
  a.forEach(function (x) { sum += x.done / x.total; });
  return Math.floor(sum / a.length * 100);
}

function progressScreen5d(back) {
  tried5d('progress');
  var list = areas5d(), pct = percent5d();
  var box = el('div', '', 'col');
  box.style.cssText = 'gap:4px;align-items:stretch;';
  list.forEach(function (a) {
    var line = el('div', '', 'row');
    line.style.cssText = 'gap:8px;flex-wrap:nowrap;justify-content:space-between;width:560px;';
    var name = el('span', a.name); name.style.cssText = 'font-size:14px;width:210px;text-align:left;';
    var bar = el('div', '', 'bar5d'), fill = el('i'); fill.style.width = Math.round(a.done / a.total * 100) + '%'; bar.appendChild(fill);
    var num = el('span', a.done + ' of ' + a.total); num.style.cssText = 'font-size:14px;width:80px;text-align:right;';
    line.appendChild(name); line.appendChild(bar); line.appendChild(num);
    box.appendChild(line);
  });
  var big = el('div', '', 'bar5d'), bigFill = el('i'); bigFill.style.width = pct + '%'; big.appendChild(bigFill);
  big.style.width = '420px';
  show([
    el('h2', 'My progress: ' + pct + ' percent'),
    big,
    el('p', pct < 10 ? 'A great start! There is so much to find.' : pct < 50 ? 'You are doing really well. Keep exploring!' : pct < 90 ? 'Wow, you have done a lot! Nearly everything is found.' : 'Amazing! You are a true legend of the game.'),
    box,
    row([button('Back', 'big', back)])
  ]);
  tight5d();
}

// ---------- 82: the checklist of things to try ----------

// Each one: words, a test that looks at the real game, and the index entry that shows where it is.
function checklist5d() {
  var list = [
    ['Win your first fight', function () { return (META.stats && META.stats.fights > 0) || level > 0; }, null],
    ['Use a power', function () { return isTried5d('power'); }, null],
    ['Roll out of the way', function () { return isTried5d('roll'); }, null],
    ['Fill the super bar and press X', function () { return isTried5d('super'); }, null],
    ['Drink a potion', function () { return isTried5d('potion'); }, null],
    ['Talk to a friend at camp', function () { return isTried5d('talk'); }, 'camp:friends'],
    ['Walk into the village', function () { return isTried5d('village'); }, 'camp:page-village'],
    ['Play a game at the Fun fair', function () { return FAIR_SPOTS.some(function (s) { return isTried5d('fair:' + s.id); }); }, 'camp:page-fair'],
    ['Visit the Camp yard', function () { return isTried5d('yard'); }, 'camp:page-yard'],
    ['Open the Hero Hall', function () { return isTried5d('hall'); }, 'camp:hall'],
    ['Finish a place on the world map', function () { return Object.keys(p.placesDone || {}).length > 0; }, 'camp:map'],
    ['Win a badge', function () { return Object.keys(META.badges).some(function (k) { return META.badges[k]; }); }, 'menu:Badges'],
    ['Make a pet your friend', function () { return !!p.buddy; }, 'village:pen'],
    ['Make something in the Workshop', function () { return areas5d().some(function (a) { return a.name === 'Things made in the Workshop' && a.done > 0; }); }, 'hall:Workshop'],
    ['Try the Challenge hall', function () { return isTried5d('hall:Challenge hall'); }, 'hall:Challenge hall'],
    ['Read the guide book', function () { return isTried5d('guide'); }, 'menu:Guide book']
  ];
  var all = buildIndex5d();
  return list.filter(function (it) { return !it[2] || findEntry5d(it[2], all); });
}

var PERCHK5D = 8;

function checklistScreen5d(page, back) {
  tried5d('checklist');
  var list = checklist5d(), pages = Math.ceil(list.length / PERCHK5D), done = 0;
  list.forEach(function (it) { if (it[1]()) done += 1; });
  page = Math.max(0, Math.min(page || 0, pages - 1));
  var col = el('div', '', 'row');
  col.style.maxWidth = '720px';
  list.slice(page * PERCHK5D, page * PERCHK5D + PERCHK5D).forEach(function (it) {
    var yes = it[1]();
    var b = button((yes ? 'Done: ' : 'Try: ') + it[0], 'pick wide5d' + (yes ? ' on' : ''), function () {
      if (it[2]) entryScreen5d(it[2], back, function () { checklistScreen5d(page, back); });
    });
    col.appendChild(b);
  });
  var line = [];
  if (page > 0) line.push(button('< Back', '', function () { checklistScreen5d(page - 1, back); }));
  line.push(el('label', 'Page ' + (page + 1) + ' of ' + pages));
  if (page < pages - 1) line.push(button('More >', '', function () { checklistScreen5d(page + 1, back); }));
  show([
    el('h2', 'Things to try: ' + done + ' of ' + list.length),
    el('p', 'Tap a thing to see where it is.'),
    col,
    row(line),
    row([button('Back', 'big', back)])
  ]);
  tight5d();
}

// ---------- 99: what is new ----------

// Each round: the entries (keys from the index) and a short line about each. Missing ones are left out.
var NEWS5D = [
  { round: 'Round 5: help, quests and making things', items: [
    ['hall:Town and quests', 'A home town to visit, quests, and chapter two: The Lost Crown.'],
    ['hall:Workshop', 'Decorate your hut, paint an emblem, make your own power, weapon and world.'],
    ['hall:Challenge hall', 'Endless waves, puzzle rooms, medals and dares.'],
    ['hall:Help and guide', 'This help menu: where things are, progress, guide book and backup.'],
    ['menu:Help settings', 'A tidy HUD, hints, game speed, read aloud and more in Settings.']
  ] },
  { round: 'Round 4: magic and monsters', items: [
    ['hall:Magic tent', 'Rings, spells, animal shapes and mounts.'],
    ['hall:Monster den', 'A zoo, a boss door and a monster book.'],
    ['hall:Games and hobbies', 'Fishing, bugs, cooking and lots of games.'],
    ['hall:Friends and story', 'Friend quests, your dragon, a club house and more.'],
    ['menu:How to play', 'Picture pages that show the keys.']
  ] },
  { round: 'Round 3: the Hero Hall and the yard', items: [
    ['hall:Trials of the gods', 'Three hard rooms with a blessing for a prize.'],
    ['hall:Lucky wheel', 'One free spin each visit.'],
    ['hall:Camp yard', 'Chickens, a crafting bench, a brewing hut and more.'],
    ['hall:More modes', 'Duels, team survival and replays.'],
    ['hall:Weather machine', 'Pick the weather and the season.'],
    ['hall:Golden statues', 'One hides in every place.']
  ] },
  { round: 'Round 2: the fair and more', items: [
    ['camp:page-fair', 'Mini-games and fun.'],
    ['menu:My stats', 'Counts of what you have done.'],
    ['menu:Secret codes', 'Type a code for a silly effect.'],
    ['village:pen', 'Pets that come with you.'],
    ['village:forge', 'Make your weapon better.']
  ] }
];

function newsScreen5d(page, back) {
  tried5d('news');
  page = Math.max(0, Math.min(page || 0, NEWS5D.length - 1));
  var rd = NEWS5D[page];
  var col = el('div', '', 'row');
  col.style.maxWidth = '720px';
  var all = buildIndex5d();
  rd.items.forEach(function (it) {
    var e = findEntry5d(it[0], all);
    if (!e) return;
    var b = button(e.name + ': ' + it[1], 'pick wide5d', function () { entryScreen5d(e.key, back, function () { newsScreen5d(page, back); }); });
    b.style.width = '700px';
    col.appendChild(b);
  });
  var line = [];
  if (page > 0) line.push(button('< Newer', '', function () { newsScreen5d(page - 1, back); }));
  line.push(el('label', 'Page ' + (page + 1) + ' of ' + NEWS5D.length));
  if (page < NEWS5D.length - 1) line.push(button('Older >', '', function () { newsScreen5d(page + 1, back); }));
  show([el('h2', 'What is new'), el('p', rd.round), col, row(line), row([button('Back', 'big', back)])]);
  tight5d();
}

// ---------- 100: the guide book ----------

function hasHall5d(name) { return HALL_ITEMS.some(function (it) { return it.name === name; }); }

// Short pages about each area. The numbers in them are counted from the real game.
function guidePages5d() {
  var got = [];
  function add(title, lines, key, label) { got.push({ title: title, lines: lines, key: key, label: label || 'Show me where' }); }
  add('Welcome', ['Myth Hero is a game about you. You make a hero, find out your mum or dad is a god, and beat monsters.', 'After each fight you rest at camp. There is lots to find. Take your time!'], null);
  add('Fighting', ['Move with the arrow keys or WASD. Hit with Space. Powers are on the number keys. Roll with Shift to dodge.', 'Hitting monsters fills the super bar. When it is full, press X.'],
    typeof howToScreen4d === 'function' ? 'menu:How to play' : null, 'How to play');
  add('Camp', ['Camp is where you rest. Stand by a friend and press E to talk. Friends like you more each time.', 'The tent is the Hero Hall. It has ' + HALL_ITEMS.length + ' cards.'], 'camp:hall', 'Show the Hero Hall');
  add('Village, fair and yard', ['Walk out of the bottom of camp to find the village. It has ' + MARKET_SPOTS.length + ' stalls.',
    'Walk right to reach the Fun fair with ' + FAIR_SPOTS.length + ' games. Walk right again for the Camp yard with ' + YARD_SPOTS.length + ' places.'], 'menu:Go places', 'Go places');
  add('The world map', ['The gate on the right of camp opens the world map. It has ' + PLACES.length + ' places.', 'Finish a place for coins and gems. You have found ' + (typeof statueCount === 'function' ? statueCount() : 0) + ' golden statues so far.'], 'camp:map', 'Show the map');
  if (hasHall5d('Town and quests')) add('Town and quests', ['A home town with houses and people who need help. The quest log lists every quest in one place.', 'When you win the story, chapter two begins: The Lost Crown.'], 'hall:Town and quests', 'Open Town and quests');
  if (hasHall5d('Workshop')) add('The Workshop', ['Make things for your camp: a hut inside, an emblem, a flag, a tune, a robot and more.', 'You can even make your own power, weapon and world.'], 'hall:Workshop', 'Open the Workshop');
  if (hasHall5d('Challenge hall')) add('The Challenge hall', ['Endless waves, puzzle rooms, timed runs, mastery stars, bounties and dares.', 'Every try is kind: if you lose, you just have another go.'], 'hall:Challenge hall', 'Open the Challenge hall');
  add('Magic and friends', ['The Magic tent has rings, spells, shapes and mounts. Friends and story has quests, a dragon and a club house.',
    'Games and hobbies has ' + (typeof HOBBIES !== 'undefined' ? HOBBIES.length : 0) + ' things to play.'], hasHall5d('Magic tent') ? 'hall:Magic tent' : null, 'Open the Magic tent');
  add('Settings and help', ['Press P to pause. Settings has sound, big text, colours, hints and game speed.', 'Help and guide has the index, your progress, a checklist and this book.'], 'menu:Help settings', 'Open help settings');
  add('Saving', ['Your game saves when you get to camp. A small Saved tick shows when it happens.', 'Save and backup turns your game into a code you can keep and type back in.'], 'menu:Backup code', 'Save and backup');
  return got;
}

function guideScreen5d(page, back) {
  tried5d('guide');
  var pages = guidePages5d();
  page = Math.max(0, Math.min(page || 0, pages.length - 1));
  var pg = pages[page];
  var parts = [el('h2', 'Guide book: ' + pg.title)];
  pg.lines.forEach(function (t) { parts.push(el('p', t)); });
  var line = [];
  if (page > 0) line.push(button('< Before', '', function () { guideScreen5d(page - 1, back); }));
  line.push(el('label', 'Page ' + (page + 1) + ' of ' + pages.length));
  if (page < pages.length - 1) line.push(button('Next >', 'big', function () { guideScreen5d(page + 1, back); }));
  parts.push(row(line));
  var low = [];
  if (pg.key) low.push(button(pg.label, '', function () {
    var e = findEntry5d(pg.key);
    if (e) entryScreen5d(e.key, back, function () { guideScreen5d(page, back); });
  }));
  low.push(button('Back to help', '', back));
  parts.push(row(low));
  show(parts);
  tight5d();
}

// ---------- 85, 86: saving now and the backup code ----------

var CODEHEAD5D = 'MH1-';

// A little number made from the letters, so a lost or changed letter can be noticed.
function checksum5d(text) {
  var a = 1, b = 0;
  for (var i = 0; i < text.length; i++) { a = (a + text.charCodeAt(i)) % 65521; b = (b + a) % 65521; }
  return ((b * 65536 + a) >>> 0).toString(36);
}

// Copies a value, leaving out anything that is not plain data (and any key that could cause trouble).
function clean5d(v, depth) {
  if (depth > 14) return null;
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  if (typeof v === 'string') return v.length > 5000 ? v.slice(0, 5000) : v;
  if (v instanceof Array) return v.slice(0, 5000).map(function (x) { return clean5d(x, depth + 1); });
  if (typeof v === 'object') {
    var o = {};
    Object.keys(v).slice(0, 3000).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      o[k] = clean5d(v[k], depth + 1);
    });
    return o;
  }
  return null;
}

var SAVEKEYS5D = ['hero', 'myth', 'god', 'god2', 'level', 'p', 'twoP', 'diff'];

// Turns the saved game and the things the game remembers into one piece of text. Nothing else goes in it.
function makeCode5d() {
  try {
    if (p && myth && hero && god) { try { saveGame(); } catch (e) {} }
    var save = fetchStore('mythhero-save'), keep = null;
    if (save && typeof save === 'object') {
      keep = {};
      SAVEKEYS5D.forEach(function (k) { if (save[k] !== undefined) keep[k] = save[k]; });
    }
    var meta = clean5d(JSON.parse(JSON.stringify(META)), 0);
    delete meta.slot;
    var json = JSON.stringify({ game: 'mythhero', v: 1, save: clean5d(keep, 0), meta: meta });
    var b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return CODEHEAD5D + b64 + '-' + checksum5d(b64);
  } catch (e) { return ''; }
}

// Reads a code. Gives back { ok: true, data } or { ok: false, why } with a kind sentence. It never throws.
function readCode5d(text) {
  try {
    if (typeof text !== 'string') return { ok: false, why: 'Put your code in the box first.' };
    var t = text.replace(/\s+/g, '');
    if (!t) return { ok: false, why: 'The box is empty. Put your code in the box first.' };
    if (t.length > 3000000) return { ok: false, why: 'That is far too long to be a Myth Hero code.' };
    if (t.indexOf(CODEHEAD5D) !== 0) return { ok: false, why: 'That does not look like a Myth Hero code. A code starts with ' + CODEHEAD5D + '. Check the first letters.' };
    var rest = t.slice(CODEHEAD5D.length), cut = rest.lastIndexOf('-');
    if (cut < 1 || cut === rest.length - 1) return { ok: false, why: 'The end of the code is missing. Try copying the whole code again.' };
    var body = rest.slice(0, cut), sum = rest.slice(cut + 1);
    if (!/^[A-Za-z0-9_\-]+$/.test(body) || !/^[a-z0-9]+$/.test(sum)) return { ok: false, why: 'Some of the letters are not right. Try copying the whole code again.' };
    if (checksum5d(body) !== sum) return { ok: false, why: 'The code does not add up. A letter may have got lost or changed. Try copying it again.' };
    var b64 = body.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var data = JSON.parse(decodeURIComponent(escape(atob(b64))));
    return checkData5d(data);
  } catch (e) {
    return { ok: false, why: 'That code could not be read. Try copying it again.' };
  }
}

// Checks what came out of a code, and keeps only the game's own save data.
function checkData5d(data) {
  if (!data || typeof data !== 'object' || data.game !== 'mythhero' || data.v !== 1) return { ok: false, why: 'That code is not from this game, or it is from a newer one.' };
  var out = { save: null, meta: {} };
  if (data.save) {
    var s = clean5d(data.save, 0), keep = {};
    SAVEKEYS5D.forEach(function (k) { if (s && s[k] !== undefined) keep[k] = s[k]; });
    var good = keep.hero && typeof keep.hero === 'object' && typeof keep.hero.name === 'string' && typeof keep.myth === 'string' && MYTHS[keep.myth] &&
      typeof keep.level === 'number' && keep.p && typeof keep.p === 'object' && typeof keep.p.maxHp === 'number' && keep.p.powers instanceof Array &&
      keep.p.cool && typeof keep.p.cool === 'object' && keep.p.items && typeof keep.p.items === 'object' && keep.p.questsDone && typeof keep.p.questsDone === 'object';
    if (!good) return { ok: false, why: 'The saved game inside the code is not complete. Try making the code again.' };
    out.save = keep;
  }
  if (data.meta !== undefined) {
    if (!data.meta || typeof data.meta !== 'object' || data.meta instanceof Array) return { ok: false, why: 'The code is not complete. Try making it again.' };
    out.meta = clean5d(data.meta, 0);
    delete out.meta.slot;
  }
  return { ok: true, data: out };
}

// Puts a checked code to work: the saved game goes in the slot you are using, and the remembered things are filled in.
function useCode5d(data) {
  if (data.save) store('mythhero-save', data.save);
  Object.keys(data.meta).forEach(function (k) { META[k] = data.meta[k]; });
  m5d();
  saveMeta();
  try { ensureMeta3d(); applySettings3d(); applyFrame4d(); } catch (e) {}
  applyAll5d();
}

function backupScreen5d(back) {
  tried5d('backup');
  var note = el('p', '');
  note.style.minHeight = '20px';
  show([
    el('h2', 'Save and backup'),
    el('p', 'Your game saves at camp. You can also save right now. A backup code is your game written as text. Keep it safe, then type it back in whenever you like.'),
    note,
    row([
      button('Save now', 'big', function () {
        if (!p || !myth || !hero) { note.textContent = 'Start a game first, then you can save it.'; return; }
        saveGame();
        note.textContent = 'Saved!';
      }),
      button('Make my code', '', function () { codeScreen5d(back); }),
      button('Use a code', '', function () { useScreen5d(back); })
    ]),
    row([button('Back', 'big', back)])
  ]);
  tight5d();
}

function codeScreen5d(back) {
  var code = makeCode5d();
  var box = el('textarea', '', 'code5d');
  box.value = code;
  box.readOnly = true;
  box.addEventListener('focus', function () { box.select(); });
  var note = el('p', code ? 'This is your code for save slot ' + (META.slot || 1) + '. Copy all of it.' : 'Sorry, the code could not be made.');
  show([
    el('h2', 'My backup code'),
    box,
    note,
    row([
      button('Copy it', 'big', function () {
        try { box.focus(); box.select(); } catch (e) {}
        var done = false;
        try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(box.value); done = true; } } catch (e) {}
        try { if (!done && document.execCommand('copy')) done = true; } catch (e) {}
        note.textContent = done ? 'Copied! Now keep it somewhere safe.' : 'Tap in the box and copy all the letters yourself.';
      }),
      button('Back', '', function () { backupScreen5d(back); })
    ])
  ]);
  tight5d();
}

function useScreen5d(back) {
  var box = el('textarea', '', 'code5d');
  box.placeholder = 'Put your code here. It starts with ' + CODEHEAD5D;
  box.maxLength = 3000000;
  var note = el('p', 'Put your code in the box, then tap Check my code.');
  show([
    el('h2', 'Use a code'),
    box,
    note,
    row([
      button('Check my code', 'big', function () {
        var r = readCode5d(box.value);
        if (!r.ok) { note.textContent = r.why; return; }
        askUse5d(r.data, back);
      }),
      button('Back', '', function () { backupScreen5d(back); })
    ])
  ]);
  tight5d();
}

// An on-page Yes or No (no pop-up boxes), because this swaps your saved game.
function askUse5d(data, back) {
  var who = data.save ? data.save.hero.name + ', level ' + (data.save.level + 1) : 'no saved game, only your settings and badges';
  show([
    el('h2', 'That code works!'),
    el('p', 'It has: ' + who + '. If you use it, it takes the place of what is saved in slot ' + (META.slot || 1) + ' now.'),
    row([
      button('Yes, use it', 'big', function () { doneUse5d(data, back); }),
      button('No, keep mine', '', function () { backupScreen5d(back); })
    ])
  ]);
  tight5d();
}

function doneUse5d(data, back) {
  try { useCode5d(data); } catch (e) {
    show([el('h2', 'Oh dear'), el('p', 'Something went wrong. Your old game is still there.'), row([button('Back', 'big', function () { backupScreen5d(back); })])]);
    return;
  }
  var parts = [el('h2', 'Done!'), el('p', data.save ? 'Your game is back. Tap the button to carry on with it.' : 'Your settings and badges are back.')];
  var line = [];
  if (data.save && hasSave()) line.push(button('Carry on with my game', 'big', function () {
    try { loadGame(); } catch (e) { backupScreen5d(back); }
  }));
  line.push(button('Back', '', function () { backupScreen5d(back); }));
  parts.push(row(line));
  show(parts);
  tight5d();
}

// ---------- 87: put the settings back to normal ----------

// Puts every setting back, but keeps the saved game, badges and everything you made.
function resetSettings5d() {
  META.set3d = {};
  META.r5d.set = def5d().set;
  var m = meta4d();
  m.frame = 'plain'; m.trail = 'off'; m.tips = true;
  saveMeta();
  try { applySettings3d(); applyFrame4d(); } catch (e) {}
  applyAll5d();
}

// ---------- the new settings pages ----------

// A row of choices where one is on. value is what to compare with.
function choices5d(label, name, list, again) {
  var cur = s5d(name);
  var buttons = list.map(function (c) {
    return button(c[0], 'pick' + (cur === c[1] ? ' on' : ''), function () { set5d(name, c[1]); again(); });
  });
  var l = el('label', label);
  l.style.minWidth = '120px';
  return row([l].concat(buttons));
}

function switch5d(label, name, again) {
  var on = !!s5d(name);
  return button(label + ': ' + (on ? 'on' : 'off'), 'pick' + (on ? ' on' : ''), function () { set5d(name, !on); again(); });
}

var askReset5d = false;

function helpSettings5d(back, page) {
  var again = function () { helpSettings5d(back, page); };
  if (page === 3) {
    show([
      el('h2', 'Settings: help and comfort'),
      choices5d('Game HUD', 'hud', [['Compact', 'compact'], ['Full', 'full']], again),
      row([switch5d('Bigger HUD words', 'hudBig', again), switch5d('Saved tick', 'tick', again)]),
      choices5d('Menu colours', 'menu', [['Dark', 'dark'], ['Light', 'light']], again),
      choices5d('Touch buttons', 'touch', [['Small', 'small'], ['Normal', 'normal'], ['Big', 'big']], again),
      choices5d('Hints', 'hints', [['Lots', 'lots'], ['Some', 'some'], ['None', 'none']], again),
      row([switch5d('Read aloud', 'read', again), switch5d('Break reminder', 'brk', again), switch5d('Start-up splash', 'splash', again)]),
      row([button('More helpers >', '', function () { askReset5d = false; helpSettings5d(back, 4); }), button('Back', 'big', back)])
    ]);
    tight5d();
    return;
  }
  var reset = askReset5d
    ? row([el('label', 'Put all settings back to normal?'), button('Yes, reset', 'big', function () { resetSettings5d(); askReset5d = false; helpSettings5d(back, 4); }), button('No', '', function () { askReset5d = false; helpSettings5d(back, 4); })])
    : row([button('Reset all settings', '', function () { askReset5d = true; helpSettings5d(back, 4); })]);
  show([
    el('h2', 'Settings: play helpers'),
    choices5d('Game speed', 'speed', [['Normal', 1], ['Slower', 0.75], ['Slowest', 0.5]], again),
    choices5d('Safe time after a hit', 'safe', [['Normal', 0], ['Longer', 1], ['Longest', 2]], again),
    row([switch5d('Aim help', 'aim', again), switch5d('Tap to keep hitting', 'autoHit', again)]),
    el('p', 'Aim help turns your hit toward the nearest monster. Tap to keep hitting: tap Space or Hit once, and tap again to stop.'),
    reset,
    el('p', 'Reset keeps your game, badges and everything you made.'),
    row([button('< Help and comfort', '', function () { askReset5d = false; helpSettings5d(back, 3); }), button('Back', 'big', back)])
  ]);
  tight5d();
}

// Settings page 3 and 4 are ours. Pages 0 and 1 get a button that leads here.
var oldSettingsScreen5d = settingsScreen;
settingsScreen = function (back, page) {
  if (page === 3 || page === 4) { helpSettings5d(back, page); return; }
  oldSettingsScreen5d(back, page);
  if (!page || page === 1) {
    var rows = screenEl.querySelectorAll('.row'), last = rows[rows.length - 1];
    if (last) last.insertBefore(button('Help and comfort', '', function () { settingsScreen(back, 3); }), last.firstChild);
  }
};

// ---------- the one door: Help and guide ----------

function helpScreen5d(back) {
  tried5d('help');
  var up = function () { helpScreen5d(back); };
  var all = buildIndex5d();
  var favs = m5d().fav.map(function (k) { return findEntry5d(k, all); }).filter(function (e) { return e; });
  var favRow = favs.length
    ? row([el('label', 'My favourites:')].concat(favs.map(function (e) { return button(e.name, 'pick', function () { entryScreen5d(e.key, up, up); }); })))
    : el('p', 'Pin up to four things from the index and they show up here.');
  var cards = [
    modeCard('Where is it?', 'Find any part of the game.', function () { indexScreen5d(up); }),
    modeCard('Go places', 'Jump to the village, fair or yard.', function () { travelScreen5d(up); }),
    modeCard('Progress', percent5d() + ' percent done so far.', function () { progressScreen5d(up); }),
    modeCard('Checklist', 'Things to try.', function () { checklistScreen5d(0, up); }),
    modeCard('What is new', 'The big new things.', function () { newsScreen5d(0, up); }),
    modeCard('Guide book', 'Short pages about every area.', function () { guideScreen5d(0, up); }),
    modeCard('Key guide', 'All the keys. Also F1.', function () { keysScreen5d(up); }),
    modeCard('Save and backup', 'Save now, or make a code.', function () { backupScreen5d(up); }),
    modeCard('Settings', 'HUD, hints, speed and more.', function () { settingsScreen(up, 3); })
  ];
  if (typeof howToScreen4d === 'function') cards.push(modeCard('How to play', 'Picture pages.', function () { howToScreen4d(0, up); }));
  show([el('h2', 'Help and guide'), favRow, row(cards), row([button('Back', 'big', back)])]);
  tight5d();
}

var CARD5D = { name: 'Help and guide', help: 'Where is it, progress, guide book and backup.', open: function () { helpScreen5d(hallBack5d); } };

function hallBack5d() { hallScreen(Math.floor(HALL_ITEMS.indexOf(CARD5D) / 12)); }

HALL_ITEMS.push(CARD5D);

// The pause menu gets one new button, next to Settings.
var oldOpenPause5d = openPause;
openPause = function () {
  oldOpenPause5d();
  if (!p) return;
  var rows = screenEl.querySelectorAll('.row'), last = rows[rows.length - 1];
  var b = button('Help and guide', '', function () { helpScreen5d(openPause); });
  if (last) last.appendChild(b); else screenEl.appendChild(b);
  // The long list of keys moves into the Key guide (the compact HUD keeps this page calm).
  if (compactHud()) {
    Array.prototype.forEach.call(screenEl.querySelectorAll('p'), function (n) {
      if (n.textContent.indexOf('Move: arrow keys or WASD. Hit: Space. Powers: 1, 2.') === 0) n.textContent = 'Move: arrow keys or WASD. Hit: Space. Roll: Shift. Block: B. All the keys are in Help and guide (or press F1).';
    });
  }
};

// When the saved settings are read, they are put to work too.
var oldLoadMeta5d = loadMeta;
loadMeta = function () {
  oldLoadMeta5d();
  try { m5d(); applyAll5d(); } catch (e) {}
};
try { applyAll5d(); } catch (e) {}

// camp.js loads after this file and calls this before the game starts. The camp lists (CAMP_SPOTS, MARKET_SPOTS) and
// the functions in camp.js exist by then, so this is where we start noticing what has been tried.
function installCamp5d() {
  watch5d('usePower', 'power', function (i) { return !!(p && p.powers && p.powers[i]); });
  watch5d('roll', 'roll');
  watch5d('superMove', 'super', function () { return !!(p && p.superM >= 100); });
  watch5d('drinkPotion', 'potion', function () { return !!(p && p.potions > 0); });
  watch5d('petTrick', 'pet');
  watch5d('talkScreen', 'talk');
  watch5d('enterMarket', 'village');
  watch5d('enterFair', 'fair');
  watch5d('goYard3d', 'yard');
  watch5d('worldMapScreen', 'map');
  watch5d('hallScreen', 'hall');
  watch5d('howToScreen4d', 'howto');
  watch5d('toggleRide', 'ride');
  watchSpots5d();
}
