// round6b.js: round 6. After level 1 an animal guide leads the hero to camp.
// The guide only shows up once in a new story game. A new game sets p.guideDue6b.
// Old saves do not have that field, so they never see the guide.

var inGuide6b = false;      // true while you follow the guide
var guide6b = null;         // { phase, line, timer, x, y, say, sayT, jokeT, wait }
var campGuide6b = false;    // true when the guide is standing at camp

// One ordinary animal for each myth. 'kind' says how to draw it.
var GUIDES6B = {
  greek: { name: 'owl', kind: 'bird', color: '#9a7a52', beak: '#f2c230', ears: true },
  norse: { name: 'raven', kind: 'bird', color: '#2b2b38', beak: '#555555' },
  egypt: { name: 'cat', kind: 'cat', color: '#d9a85a', ears: true },
  chinese: { name: 'crane', kind: 'bird', color: '#f2f2f2', beak: '#e2572b', long: true },
  japanese: { name: 'fox', kind: 'cat', color: '#e2802b', ears: true, bush: true },
  celtic: { name: 'hare', kind: 'cat', color: '#b89a7a', tall: true },
  aztec: { name: 'jaguar', kind: 'cat', color: '#e0b04a', ears: true, spots: true },
  indian: { name: 'peacock', kind: 'bird', color: '#2f8f9f', beak: '#f2c230', fan: true }
};
var GUIDE_DEFAULT6B = { name: 'fox', kind: 'cat', color: '#e2802b', ears: true, bush: true };

var JOKES6B = [
  'Keep up! My legs are small, but I am fast.',
  'I know a short cut. It is the long way.',
  'Do not step in that puddle. It looks sneaky.',
  'I am not lost. I am exploring.',
  'Nearly there! I said that ten minutes ago.',
  'I forgot my map. I never had one.'
];

function guideInfo6b() { return GUIDES6B[myth.id] || GUIDE_DEFAULT6B; }

// A new story game that started at school gets a guide later.
var oldNewGame6b = newGame;
newGame = function () {
  oldNewGame6b();
  if (p && inSchool) p.guideDue6b = true;
};

// The first time you arrive at camp after level 1, the guide walks you there first.
var oldStartCamp6b = startCamp;
startCamp = function () {
  var replaying = typeof replayReal !== 'undefined' && replayReal >= 0;
  if (p && p.guideDue6b && !replaying) {
    if (level === 1 && !twoP) { p.guideDue6b = false; startGuide6b(); return; }
    if (level > 1) p.guideDue6b = false;
  }
  oldStartCamp6b();
};

function startGuide6b() {
  clearArena();
  inGuide6b = true;
  guide6b = { phase: 0, line: 0, timer: 3.5, x: 300, y: H / 2, say: '', sayT: 0, jokeT: 6, wait: false };
  p.x = 140; p.y = H / 2;
  p.hp = p.maxHp;
  queue = ['small'];     // keeps the game from thinking a fight was won
  spawnTimer = 1e9;
  buildPowerBar();
  hideScreen();
  playing = true;
}

function guideLines6b() {
  var a = /^[aeiou]/.test(guideInfo6b().name) ? 'an ' : 'a ';
  return [
    'Hello, ' + hero.name + '! I am ' + a + guideInfo6b().name + '. I am your guide.',
    'You are a child of ' + god.name + '. That is why you have magic powers.',
    'The monsters know who you are now. They are looking for you.',
    'But there is a safe camp nearby. Your quests start there. Follow me!'
  ];
}

// The path wiggles up and down as it goes to the right.
function pathY6b(x) { return H / 2 + 80 * Math.sin(x / 120); }

function nextLine6b() {
  if (!guide6b || guide6b.phase !== 0) return;
  guide6b.line += 1;
  guide6b.timer = 3.5;
  if (guide6b.line >= guideLines6b().length) { guide6b.phase = 1; guide6b.x = p.x + 80; }
}

function guideTick6b(dt) {
  var g = guide6b;
  swordHeld = false;
  if (g.phase === 0) {
    g.timer -= dt;
    if (g.timer <= 0) nextLine6b();
    return;
  }
  // the guide walks ahead, but waits when you fall behind
  g.wait = g.x - p.x > 170 && g.x < W - 90;
  if (!g.wait && g.x < W - 90) g.x += 110 * dt;
  g.y = pathY6b(g.x) - 10;
  g.sayT -= dt;
  g.jokeT -= dt;
  if (g.wait && g.sayT <= 0) { g.say = 'Hurry up! I will wait.'; g.sayT = 2; }
  else if (!g.wait && g.jokeT <= 0) {
    g.say = JOKES6B[Math.floor(Math.random() * JOKES6B.length)];
    g.sayT = 3.2; g.jokeT = 7;
  }
  if (g.sayT <= 0) g.say = '';
  if (g.x >= W - 90 && p.x > W - 130) finishGuide6b();
}

function finishGuide6b() {
  inGuide6b = false;
  guide6b = null;
  queue = [];
  spawnTimer = 0;
  oldStartCamp6b();    // the camp the game always showed
  campGuide6b = true;
}

// Space, Enter or a tap moves the talking on.
window.addEventListener('keydown', function (e) {
  if (inGuide6b && playing && (e.code === 'Space' || e.code === 'Enter')) nextLine6b();
});
document.getElementById('game') && document.getElementById('game').addEventListener('pointerdown', nextLine6b);

// ---------- hooks ----------

var oldUpdate6b = update;
update = function (dt) {
  oldUpdate6b(dt);
  if (playing && p && inGuide6b) guideTick6b(dt);
};

// No hitting or powers while following the guide.
var oldSwingSword6b = swingSword;
swingSword = function (h) { if (inGuide6b) return; oldSwingSword6b(h); };
var oldUsePower6b = usePower;
usePower = function (i) { if (inGuide6b) return; oldUsePower6b(i); };
var oldExtraKey6b = extraKey;
extraKey = function (code) { if (inGuide6b) return; oldExtraKey6b(code); };

// Any new fight, place or camp visit ends the guide.
var oldClearArena6b = clearArena;
clearArena = function () {
  oldClearArena6b();
  inGuide6b = false;
  campGuide6b = false;
};

var oldTitleScreen6b = titleScreen;
titleScreen = function () {
  inGuide6b = false;
  campGuide6b = false;
  oldTitleScreen6b();
};

// ---------- drawing ----------

function drawGuide6b(c, x, y, info) {
  var bob = Math.abs(Math.sin(clock * 6)) * 1.5;
  c.save();
  c.translate(x, y - bob);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath(); c.ellipse(0, 16 + bob, 15, 4, 0, 0, 7); c.fill();
  c.fillStyle = info.color;
  if (info.kind === 'bird') {
    if (info.fan) {
      for (var k = -3; k <= 3; k++) {
        c.fillStyle = k % 2 ? '#3fae5f' : '#2f8f9f';
        c.beginPath(); c.ellipse(-16 + k * 4, -6 - Math.abs(k) * 2, 5, 14, k * 0.3, 0, 7); c.fill();
      }
      c.fillStyle = info.color;
    }
    c.beginPath(); c.ellipse(0, 4, 13, info.long ? 15 : 12, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(6, info.long ? -14 : -9, 8, 0, 7); c.fill();
    if (info.long) { c.fillRect(8, -14, 4, 20); }
    if (info.ears) {
      c.beginPath(); c.moveTo(0, -14); c.lineTo(2, -22); c.lineTo(6, -16); c.fill();
      c.beginPath(); c.moveTo(8, -16); c.lineTo(12, -22); c.lineTo(14, -13); c.fill();
    }
    c.fillStyle = info.beak;
    c.beginPath(); c.moveTo(12, info.long ? -15 : -10); c.lineTo(info.long ? 26 : 19, info.long ? -12 : -7); c.lineTo(12, info.long ? -10 : -6); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(7, info.long ? -15 : -10, 3, 0, 7); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(8, info.long ? -15 : -10, 1.5, 0, 7); c.fill();
    c.fillStyle = info.beak; c.fillRect(-4, 14, 3, 5); c.fillRect(3, 14, 3, 5);
  } else {
    var wag = Math.sin(clock * 9) * 5;
    c.beginPath(); c.ellipse(0, 5, 15, 10, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(14, -3, 9, 0, 7); c.fill();
    c.lineWidth = info.bush ? 8 : 4; c.strokeStyle = info.color; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-14, 4); c.quadraticCurveTo(-26, -4 + wag, -22, -16 + wag); c.stroke();
    var h = info.tall ? 17 : 11;
    c.beginPath(); c.moveTo(10, -9); c.lineTo(11, -9 - h); c.lineTo(15, -10); c.fill();
    c.beginPath(); c.moveTo(16, -10); c.lineTo(19, -9 - h); c.lineTo(21, -6); c.fill();
    if (info.spots) {
      c.fillStyle = '#5a3a1a';
      [[-6, 2], [0, 8], [-10, 8], [4, 0], [16, -4]].forEach(function (s) { c.beginPath(); c.arc(s[0], s[1], 2, 0, 7); c.fill(); });
    }
    c.fillStyle = '#222'; c.beginPath(); c.arc(17, -4, 1.7, 0, 7); c.fill();
    c.fillStyle = info.color; c.fillRect(-8, 12, 4, 6); c.fillRect(6, 12, 4, 6);
  }
  c.restore();
}

function drawGuideScene6b() {
  var c = ctx, g = guide6b;
  // the wiggly path and some trees
  c.strokeStyle = '#c9a36a'; c.lineWidth = 60; c.lineCap = 'round';
  c.beginPath();
  for (var x = 0; x <= W; x += 20) { if (x === 0) c.moveTo(x, pathY6b(x)); else c.lineTo(x, pathY6b(x)); }
  c.stroke();
  [[120, 60], [260, 440], [420, 50], [560, 450], [700, 70], [780, 430], [330, 60]].forEach(function (t) {
    c.fillStyle = '#6b4a2a'; c.fillRect(t[0] - 4, t[1], 8, 20);
    c.fillStyle = '#2f7f3f'; c.beginPath(); c.arc(t[0], t[1] - 6, 22, 0, 7); c.fill();
  });
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.fillRect(W - 50, 0, 50, H);
  drawGuide6b(c, g.x, g.y, guideInfo6b());
  var say = g.phase === 0 ? guideLines6b()[g.line] : g.say;
  if (say) drawBubble(c, say, g.x, g.y - 34);
  c.fillStyle = 'rgba(0,0,0,0.65)';
  c.font = 'bold 18px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.fillText(g.phase === 0 ? 'Press Space or tap to hear more.' : 'Follow the ' + guideInfo6b().name + '! >>', W / 2, H - 16);
  c.textAlign = 'left';
}

function drawCampGuide6b() {
  var c = ctx, x = 80, y = 250;
  drawGuide6b(c, x, y, guideInfo6b());
  if (Math.hypot(p.x - x, p.y - y) < 260) drawBubble(c, 'Quests start here. Talk to your friends!', x + 60, y - 34);
}

var oldGroundColour6b = groundColour;
groundColour = function (info) { return inGuide6b ? '#8fcf7f' : oldGroundColour6b(info); };

var oldDrawGround6b = drawGround;
drawGround = function () {
  oldDrawGround6b();
  if (inGuide6b) drawGuideScene6b();
  else if (campGuide6b && inCamp && !inMarket) drawCampGuide6b();
};

var oldPlaceTitle6b = placeTitle;
placeTitle = function (info) { return inGuide6b ? 'The way to camp' : oldPlaceTitle6b(info); };

var oldDrawExtrasHud6b = drawExtrasHud;
drawExtrasHud = function () { if (!inGuide6b) oldDrawExtrasHud6b(); };
