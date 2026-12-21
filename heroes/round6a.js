// round6a.js: round 6. The story starts at school, and there is a journey before each level.
// Before level 1 you sit in a classroom. On the way to levels 2 and 4 you dodge things.
// On the way to levels 3 and 5 a guardian asks you a riddle.
// This file wraps old functions the same way round2d.js does: it keeps the old
// function, then makes a new one that calls the old one and adds a bit more.

var inSchool = false;    // true in the classroom at the very start of a story game
var school = null;       // { step: 0 go to your desk, 1 the teacher talks, 2 run outside }
var inCross = false;     // true on a journey where you dodge things
var cross = null;        // { timer, gap }
var heldStory6a = [];    // the level 1 story screen, kept safe while you are at school
var riddle6a = null;     // the riddle you are working on

// ---------- what each myth world uses on its journeys ----------

var JOURNEY6A = {
  greek: { hazard: 'rolling rocks', hazardColor: '#8a8f99', guardian: 'grumpy stone lion' },
  norse: { hazard: 'giant snowballs', hazardColor: '#ffffff', guardian: 'troll under the bridge' },
  egypt: { hazard: 'spinning sand balls', hazardColor: '#d9b45a', guardian: 'sleepy cat statue' },
  chinese: { hazard: 'bouncing lanterns', hazardColor: '#e2572b', guardian: 'sleepy stone dragon' },
  japanese: { hazard: 'flying paper fans', hazardColor: '#e8709a', guardian: 'grumpy fox statue' },
  celtic: { hazard: 'rolling mossy stones', hazardColor: '#4f8f5f', guardian: 'wise old raven' },
  aztec: { hazard: 'rolling stone discs', hazardColor: '#c9803f', guardian: 'proud jaguar statue' },
  indian: { hazard: 'rolling coconuts', hazardColor: '#8f5a2f', guardian: 'cheeky monkey' }
};
var JOURNEY_DEFAULT6A = { hazard: 'rolling rocks', hazardColor: '#8a8f99', guardian: 'grumpy statue' };

// Gives each myth its hazard, hazardColor and guardian, unless it already has them.
Object.keys(MYTHS).forEach(function (id) {
  var info = JOURNEY6A[id] || JOURNEY_DEFAULT6A;
  ['hazard', 'hazardColor', 'guardian'].forEach(function (k) {
    if (!MYTHS[id][k]) MYTHS[id][k] = info[k];
  });
});

// ---------- the classroom ----------

var CLASSMATES6A = [
  { x: 180, y: 250, look: { skin: '#ffe0c4', hair: '#d9482b', shirt: '#3fae5f', style: 'Long' }, say: 'Psst. Want half my sandwich?' },
  { x: 540, y: 360, look: { skin: '#8d5524', hair: '#2b1b10', shirt: '#f2c230', style: 'Short' }, say: 'I bet the teacher is secretly a wizard.' },
  { x: 540, y: 250, look: { skin: '#f1c27d', hair: '#e8c15a', shirt: '#8f5fe0', style: 'Spiky' }, say: 'Did you do the homework? Me neither.' }
];
var DESKS6A = [[180, 250], [300, 250], [420, 250], [540, 250], [180, 360], [300, 360], [420, 360], [540, 360]];
var MY_DESK6A = { x: 300, y: 360 };
var TEACHER_LOOK6A = { skin: '#c68642', hair: '#555555', shirt: '#7a4a8f', style: 'Long' };

// A plain story game starts at school. The old code has just shown the level 1 story
// screen, so we keep that screen and show it again when you leave the classroom.
// Hero school, boss rush, saved games and 2 player games do not come through here.
var oldNewGame6a = newGame;
newGame = function () {
  oldNewGame6a();
  var tutorial = typeof tutTitle4d !== 'undefined' && tutTitle4d;
  if (p && !playing && !twoP && !tutorial && !p.rush && level === 0) startSchool();
};

function startSchool() {
  heldStory6a = Array.prototype.slice.call(screenEl.children);
  clearArena();
  inSchool = true;
  school = { step: 0, timer: 0 };
  p.x = 60; p.y = 440;
  p.hp = p.maxHp;
  holdFight6a();
  powersEl.innerHTML = '';
  hitEl.style.display = 'none';
  hideScreen();
  playing = true;
}

// The level is never "finished" while there is something left in the queue.
// This stops the game thinking the empty classroom is a won fight.
function holdFight6a() {
  queue = ['small'];
  spawnTimer = 1e9;
}

function finishSchool() {
  inSchool = false;
  queue = [];
  spawnTimer = 0;
  hitEl.style.display = '';
  var held = heldStory6a;
  heldStory6a = [];
  if (held.length) show(held);
  else storyScreen();
}

function schoolTick(dt) {
  swordHeld = false;
  if (typeof autoHit5d !== 'undefined') autoHit5d = false;
  // step 0: go to your desk. step 1: the teacher talks. step 2: run outside!
  if (school.step === 0 && dist(MY_DESK6A, p) < 34) { school.step = 1; school.timer = 4; }
  if (school.step === 1) {
    school.timer -= dt;
    if (school.timer <= 0) {
      school.step = 2;
      shake = 0.5;
      if (typeof sfx === 'function') sfx('hurt');
    }
  }
  if (school.step === 2 && p.x > W - 50 && Math.abs(p.y - 300) < 70) finishSchool();
}

function drawSchool6a() {
  var c = ctx;
  // the wall and the board
  c.fillStyle = '#c9b48a';
  c.fillRect(0, 0, W, 150);
  c.fillStyle = '#2f5f4a';
  c.fillRect(250, 30, 300, 80);
  c.fillStyle = '#e8f2e8';
  c.font = 'bold 22px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.fillText('MYTHS', 400, 62);
  c.font = '14px Trebuchet MS, sans-serif';
  c.fillText('(just old stories... right?)', 400, 88);
  // the desks. Yours is the yellow one.
  DESKS6A.forEach(function (d) {
    var mine = d[0] === MY_DESK6A.x && d[1] === MY_DESK6A.y;
    c.fillStyle = mine ? '#f2c230' : '#a9753f';
    roundBox(c, d[0] - 34, d[1] + 8, 68, 30, 5); c.fill();
  });
  // the door, on the right. It opens when the screech comes.
  c.fillStyle = school.step === 2 ? '#bfeaff' : '#7a4a2b';
  c.fillRect(W - 22, 230, 22, 140);
  // classmates and the teacher
  CLASSMATES6A.forEach(function (kid) {
    drawHero(c, kid.x, kid.y - 12, kid.look, 1.2, 0, 1, 0, 'none');
    if (school.step === 2) drawBubble(c, 'AAAH!', kid.x, kid.y - 56);
    else if (Math.hypot(p.x - kid.x, p.y - kid.y) < 80) drawBubble(c, kid.say, kid.x, kid.y - 56);
  });
  drawHero(c, 400, 160, TEACHER_LOOK6A, 1.2, 0, 1, 0, 'none');
  var say = school.step === 0 ? 'Sit at your desk, please. The yellow one!'
    : school.step === 1 ? 'Today we learn about myths. They are NOT real.'
    : 'Everybody stay calm! ...What IS that?';
  drawBubble(c, say, 400, 205);
  c.fillStyle = 'rgba(0,0,0,0.65)';
  c.font = 'bold 18px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  var hint = school.step === 0 ? 'Walk to the yellow desk.'
    : school.step === 1 ? 'Shh. Listen to the teacher...'
    : 'SCREECH! Something is outside! Run out of the door! >>';
  c.fillText(hint, W / 2, H - 16);
  c.textAlign = 'left';
}

// ---------- journeys: something to do on the way to the next level ----------

// The Story card on the world map. Before levels 2 to 5 a journey comes first.
// (The last level asks about spies first, then the journey comes after that.)
var oldGoStory6a = goStory;
goStory = function () {
  var spyFirst = level === WAVES.length - 1 && !p.spyDone;
  if (spyFirst || !journeyNext6a()) oldGoStory6a();
  else startJourney6a();
};

function journeyNext6a() {
  var replaying = typeof replayReal !== 'undefined' && replayReal >= 0;
  return !!p && !replaying && level >= 1 && level <= 4;
}

// After the spy screen, "Go to the last fight" starts the journey instead.
var oldSpyAnswer6a = spyAnswer;
spyAnswer = function (guess) {
  oldSpyAnswer6a(guess);
  if (!journeyNext6a()) return;
  Array.prototype.forEach.call(screenEl.querySelectorAll('button'), function (b) {
    if (b.textContent === 'Go to the last fight') {
      screenEl.replaceChild(button('Carry on', 'big', startJourney6a), b);
    }
  });
};

function startJourney6a() {
  if (level % 2 === 1) crossIntroScreen6a();
  else riddleStart6a();
}

function crossIntroScreen6a() {
  show([
    el('h2', 'On the way to level ' + (level + 1) + '...'),
    el('p', 'Uh oh. The path is full of ' + myth.hazard + '! I have to dodge them and get to the other side. My powers might help.'),
    button('Run for it!', 'big', startCrossing6a)
  ]);
}

function startCrossing6a() {
  clearArena();
  inCross = true;
  cross = { timer: 0.5, gap: level > 2 ? 0.3 : 0.5 };
  p.x = 40; p.y = H / 2;
  p.hp = p.maxHp;
  holdFight6a();
  buildPowerBar();
  hideScreen();
  playing = true;
}

function crossLostScreen6a() {
  show([
    el('h2', 'Squashed!'),
    el('p', 'I got flattened like a pancake. Good thing heroes bounce back.'),
    button('Try again', 'big', startCrossing6a)
  ]);
}

function crossTick6a(dt) {
  cross.timer -= dt;
  if (cross.timer <= 0) {
    cross.timer = cross.gap;
    var down = Math.random() < 0.5;
    badShots.push({ x: 150 + Math.random() * (W - 270), y: down ? -15 : H + 15, vx: 0, vy: (down ? 1 : -1) * (170 + Math.random() * 150), r: 16, color: myth.hazardColor });
  }
  if (p.x > W - 50) {
    inCross = false;
    badShots = [];
    queue = [];
    spawnTimer = 0;
    storyScreen();
  }
}

function drawCross6a() {
  var c = ctx;
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.fillRect(W - 50, 0, 50, H);
  c.fillStyle = 'rgba(0,0,0,0.65)';
  c.font = 'bold 18px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.fillText('Dodge the ' + myth.hazard + '! Get to the other side! >>', W / 2, H - 16);
  c.textAlign = 'left';
}

// A guardian asks a riddle from RIDDLES (words.js). The answers come in a new order each time.
function riddleStart6a() {
  riddle6a = RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
  riddleScreen6a();
}

var WRONG6A = [
  'laughs so hard it gets the hiccups. I had better think again.',
  'snorts. "Not even close!" it says. Time for another go.',
  'covers its face and giggles. That was a very silly answer.'
];

function riddleScreen6a() {
  var right = riddle6a.answers[riddle6a.right];
  var guard = myth.guardian;
  var cards = shuffle(riddle6a.answers.slice()).map(function (answer) {
    return button(answer, 'card', function () {
      if (answer === right) {
        show([
          el('h2', 'Correct!'),
          el('p', 'The ' + guard + ' grumbles and lets me past. Brains beat muscles this time.'),
          button('Carry on', 'big', storyScreen)
        ]);
      } else {
        show([
          el('h2', 'Wrong!'),
          el('p', 'The ' + guard + ' ' + WRONG6A[Math.floor(Math.random() * WRONG6A.length)]),
          button('Try again', 'big', riddleScreen6a)
        ]);
      }
    });
  });
  show([
    el('h2', 'On the way to level ' + (level + 1) + '...'),
    el('p', 'A ' + guard + ' blocks the path. "Nobody gets past unless they answer my riddle!"'),
    el('p', riddle6a.q),
    row(cards)
  ]);
}

// ---------- hooks into the game loop ----------

var oldUpdate6a = update;
update = function (dt) {
  oldUpdate6a(dt);
  if (!playing || !p) return;
  if (inSchool) schoolTick(dt);
  else if (inCross) crossTick6a(dt);
};

// Losing all your hearts on a crossing is "Squashed!", not the normal game over.
var oldDeadScreen6a = deadScreen;
deadScreen = function () {
  if (inCross) crossLostScreen6a();
  else oldDeadScreen6a();
};

// No hitting, powers or tricks at school.
var oldSwingSword6a = swingSword;
swingSword = function (h) {
  if (inSchool) return;
  oldSwingSword6a(h);
};

var oldUsePower6a = usePower;
usePower = function (i) {
  if (inSchool) return;
  oldUsePower6a(i);
};

var oldExtraKey6a = extraKey;
extraKey = function (code) {
  if (inSchool) return;
  oldExtraKey6a(code);
};

var oldBuildPowerBar6a = buildPowerBar;
buildPowerBar = function () {
  oldBuildPowerBar6a();
  if (inSchool) powersEl.innerHTML = '';
};

// Any new fight, camp or place ends the school and the crossing.
var oldClearArena6a = clearArena;
clearArena = function () {
  oldClearArena6a();
  inSchool = false;
  inCross = false;
  hitEl.style.display = '';
};

// Going back to the title screen ends them too.
var oldTitleScreen6a = titleScreen;
titleScreen = function () {
  inSchool = false;
  inCross = false;
  hitEl.style.display = '';
  oldTitleScreen6a();
};

// ---------- drawing ----------

var oldGroundColour6a = groundColour;
groundColour = function (info) {
  return inSchool ? '#ead9b0' : oldGroundColour6a(info);
};

var oldDrawGround6a = drawGround;
drawGround = function () {
  oldDrawGround6a();
  if (inSchool) drawSchool6a();
  if (inCross) drawCross6a();
};

var oldPlaceTitle6a = placeTitle;
placeTitle = function (info) {
  if (inSchool) return 'School';
  if (inCross) return 'On the way to level ' + (level + 1);
  return oldPlaceTitle6a(info);
};

// At school the hero has no weapon.
var oldDrawPlayers6a = drawPlayers;
drawPlayers = function () {
  if (!inSchool) { oldDrawPlayers6a(); return; }
  var weapon = p.weapon;
  p.weapon = 'none';
  try { oldDrawPlayers6a(); } finally { p.weapon = weapon; }
};

// At school the screen shows only the hero's name. (The monsters-left bar is hidden on crossings.)
var oldDrawTopLines6a = drawTopLines;
drawTopLines = function (info) {
  if (!inSchool) { oldDrawTopLines6a(info); return; }
  var c = ctx;
  c.fillStyle = 'rgba(0,0,0,0.6)';
  c.font = 'bold 16px Trebuchet MS, sans-serif';
  c.textAlign = 'left';
  c.fillText(hero.name, 12, 28);
};

var oldDrawHud6a = drawHud;
drawHud = function () {
  if (!inSchool) oldDrawHud6a();
};

var oldDrawExtrasHud6a = drawExtrasHud;
drawExtrasHud = function () {
  if (!inSchool && !inCross) oldDrawExtrasHud6a();
};

var oldDrawHeart6a = drawHeart;
drawHeart = function (x, y, full) {
  if (!inSchool) oldDrawHeart6a(x, y, full);
};

// The sidekick stays quiet and out of sight in the classroom.
var oldSidekickOn6a = sidekickOn;
sidekickOn = function () {
  return !inSchool && oldSidekickOn6a();
};
