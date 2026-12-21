// round2d.js: round 2, ideas 89-100 (the "big stuff").
// Hero levels and skills (89, 90), score table (91), speed timer (92), ten more badges (93),
// stats page (94), pause menu (95), first-time hints (96), New Game Plus (97), boss rush (98),
// the daily challenge (99) and secret codes (100).
// This file wraps a few functions from the other files: it saves the old function, then makes a
// new one that calls the old one and adds a bit more. The small hooks in other files are noted.

var pendingPlus = 0;      // the New Game Plus number for the game that is about to start
var pendingMode = '';     // 'rush' when the next game is a boss rush
var codesOn = {};         // the secret codes that are switched on right now
var codesFor = '';        // which game the codes belong to
var dailyCache = null;    // today's challenge level
var stepAcc = 0;          // walking, counted in small bits
var lastX = -1, lastY = -1;
var saveT = 0;            // counts up to the next quiet save of META
var quitSure = false;     // true after one tap on "Back to the title screen"
var confetti = [];        // bits of paper for the PARTY code

// ---------- the things the game remembers about you across games ----------

// Gets the extra tables in META ready. Old saves do not have them yet.
function meta2d() {
  if (!META.stats) META.stats = {};
  if (!META.scores) META.scores = [];
  if (!META.times) META.times = {};
  if (!META.hints) META.hints = {};
  if (!META.rushBest) META.rushBest = 0;
  return META;
}

// Adds n to one of the counters on the stats page.
function stat(name, n) {
  meta2d();
  META.stats[name] = (META.stats[name] || 0) + (n === undefined ? 1 : n);
}

// ---------- the extra things a hero has (levels, score and so on) ----------

// Called when a new hero is made (from moreHeroStuff). ensure2d fills the gaps in old saves.
function round2dHero(h) {
  h.xp = 0;
  h.lv = 1;
  h.skillPts = 0;
  h.skills = { strong: 0, fast: 0, lucky: 0 };
  h.score = 0;
  h.plus = 0;
  h.gameId = 'g' + Math.floor(Math.random() * 1000000000);
  h.goldTaken = false;
  h.codes = {};
  h.rush = null;
  h.runT = 0;
  h.lastClear = '';
}

function ensure2d() {
  if (!p || p.lv !== undefined) return;
  var fresh = {};
  round2dHero(fresh);
  for (var k in fresh) if (p[k] === undefined) p[k] = fresh[k];
}

function plusNow() { return (p && p.plus) || 0; }

// ---------- 93: ten more badges ----------

BADGES.push({ id: 'lvl5', name: 'Level 5 Hero', how: 'Get to hero level 5.' });
BADGES.push({ id: 'allround', name: 'All-rounder', how: 'Pick Strong, Fast and Lucky at least once.' });
BADGES.push({ id: 'score1000', name: 'Top Scorer', how: 'Get 1000 points in one game.' });
BADGES.push({ id: 'sky20', name: 'Sky Champion', how: 'Beat 20 monsters in the Sky Arena.' });
BADGES.push({ id: 'bossrush', name: 'Boss Rusher', how: 'Beat 5 bosses in the boss rush.' });
BADGES.push({ id: 'daily', name: 'Daily Hero', how: 'Win the daily challenge.' });
BADGES.push({ id: 'plus', name: 'Hero Plus', how: 'Clear a level in New Game Plus.' });
BADGES.push({ id: 'codes', name: 'Code Cracker', how: 'Type a secret word that works.' });
BADGES.push({ id: 'quick', name: 'Lightning', how: 'Clear a story level in under 45 seconds.' });
BADGES.push({ id: 'masher', name: 'Monster Masher', how: 'Beat 100 monsters in total.' });

// ---------- 89 and 90: XP, levels and skill points ----------

var XP_WORTH = { small: 1, mid: 2, big: 4, mini: 10, boss: 20, tiny: 0 };

// How much XP you need to get from this level to the next.
function xpNeeded(lv) { return 8 + lv * 4; }

// Gives XP. Each time the bar is full you go up a level and get a skill point.
function addXp(n) {
  ensure2d();
  p.xp += n;
  while (p.xp >= xpNeeded(p.lv)) {
    p.xp -= xpNeeded(p.lv);
    p.lv += 1;
    p.skillPts += 1;
    toast('LEVEL UP! You are level ' + p.lv + '!');
    beep(880, 0.15);
    diary('Got to hero level ' + p.lv + '.');
    if (p.lv >= 5) award('lvl5');
    if (p.lv > (meta2d().stats.maxLv || 0)) META.stats.maxLv = p.lv;
  }
}

// Spends one skill point.
function takeSkill(kind) {
  p.skills[kind] += 1;
  p.skillPts -= 1;
  if (kind === 'strong') p.sword += 1;     // a harder hit
  if (p.skills.strong && p.skills.fast && p.skills.lucky) award('allround');
}

// If you have skill points, shows the choice screen. Then it does "next".
// It is only called at safe moments: a clear screen, camp, or a rest in the boss rush.
function skillThen(next) {
  ensure2d();
  if (!p.skillPts) { next(); return; }
  var cards = [
    ['strong', 'Strong', 'Your weapon hits harder.'],
    ['fast', 'Fast', 'You run faster.'],
    ['lucky', 'Lucky', 'More coins and hearts from monsters.']
  ].map(function (s) {
    var b = button(s[1], 'card', function () { takeSkill(s[0]); skillThen(next); });
    b.appendChild(el('small', s[2] + ' (you have ' + p.skills[s[0]] + ')'));
    return b;
  });
  show([
    el('h2', 'Level ' + p.lv + '!'),
    el('p', 'You grew! Pick a skill. You have ' + p.skillPts + (p.skillPts > 1 ? ' points.' : ' point.')),
    row(cards)
  ]);
}

// Fast skill: run a bit quicker. ZOOM code: run a lot quicker.
var oldHeroSpeed = heroSpeed;
heroSpeed = function () {
  var s = oldHeroSpeed();
  if (p.skills) s *= 1 + 0.07 * p.skills.fast;
  if (codesOn.ZOOM) s *= 1.4;
  return s;
};

// Beating a monster: XP, score, stats and the Lucky skill.
var oldBeatMonster = beatMonster;
beatMonster = function (m) {
  oldBeatMonster(m);
  if (m.kind === 'dummy' || m.kind === 'tagger' || m.kind === 'fake') return;
  ensure2d();
  var worth = XP_WORTH[m.kind];
  if (worth === undefined) worth = 2;
  addXp(worth);
  p.score += Math.max(3, worth * 10) + (m.kind === 'boss' ? 500 : m.kind === 'mini' ? 100 : 0);
  if (p.score >= 1000) award('score1000');
  stat('kills');
  if (meta2d().stats.kills >= 100) award('masher');
  // Lucky: sometimes a few extra coins, and now and then a heart
  var lucky = p.skills.lucky;
  for (var i = 0; i < lucky; i++) {
    if (Math.random() < 0.5) pickups.push({ type: 'coin', x: m.x + Math.random() * 30 - 15, y: m.y + Math.random() * 30 - 15 });
  }
  if (Math.random() < 0.05 * lucky) pickups.push({ x: m.x, y: m.y });    // no type means a heart
};

// Counting coins and chests for the stats page.
var oldBump = bump;
bump = function (id, n) {
  oldBump(id, n);
  if (id === 'coins') stat('coins', n || 1);
  if (id === 'chest') stat('chests', n || 1);
};

// Tougher monsters in New Game Plus.
var oldAfterSpawn = afterSpawn;
afterSpawn = function (m) {
  oldAfterSpawn(m);
  var plus = plusNow();
  if (!plus || m.kind === 'dummy' || m.kind === 'tagger') return;
  m.hp = Math.ceil(m.hp * (1 + 0.5 * plus)); m.maxHp = m.hp;
  if (m.speed > 0) m.speed *= Math.min(1.35, 1 + 0.06 * plus);
};

// ---------- 91: scores ----------

// Writes this game's score in the top five table. The same game only takes one place.
function recordScore() {
  if (!p || !p.score) return;
  meta2d();
  var mine = { id: p.gameId, name: hero.name, score: p.score, plus: plusNow(), myth: myth ? myth.name : '' };
  META.scores = META.scores.filter(function (s) { return s.id !== p.gameId; });
  META.scores.push(mine);
  META.scores.sort(function (a, b) { return b.score - a.score; });
  META.scores = META.scores.slice(0, 5);
  if (p.score > (META.stats.bestScore || 0)) META.stats.bestScore = p.score;
  saveMeta();
}

// The five best games, as a few lines.
function scoreLines() {
  meta2d();
  if (!META.scores.length) return [el('p', 'No scores yet. Play a game and come back!')];
  return META.scores.map(function (s, i) {
    return el('p', (i + 1) + '.  ' + s.name + (s.plus ? ' (+' + s.plus + ')' : '') + '   ' + s.score + ' points');
  });
}

function scoresScreen() {
  show([el('h2', 'High scores')].concat(scoreLines(), [button('Back', 'big', titleScreen)]));
}

// ---------- 92: the speed timer ----------

function showTime(secs) {
  var s = Math.max(0, secs);
  var m = Math.floor(s / 60), r = s - m * 60;
  return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1);
}

// Keeps your best time for a level or place. Tells you if this one is the best so far.
function noteTime(key, secs) {
  meta2d();
  var prev = META.times[key];
  var fresh = !(prev > 0) || secs < prev;
  if (fresh) { META.times[key] = Math.round(secs * 10) / 10; saveMeta(); }
  return { fresh: fresh, best: META.times[key], first: !(prev > 0) };
}

// A line for the top of a clear screen: your time and the best time.
function timeLine(res, secs) {
  var text = 'Time: ' + showTime(secs) + '.  ' + (res.fresh ? 'New best time!' : 'Best time: ' + showTime(res.best));
  var line = el('p', text);
  if (res.fresh) line.style.color = '#ffd84a';
  return line;
}

function putAfterTitle(node) { screenEl.insertBefore(node, screenEl.children[1] || null); }

// Fills in the counters when a level or place is cleared. Only counts once per fight.
function countClear(kind) {
  ensure2d();
  var key = kind + p.fights + ':' + level;
  if (p.lastClear === key) return false;
  p.lastClear = key;
  stat('fights');
  stat(kind === 'L' ? 'levels' : 'places');
  p.score += kind === 'L' ? 100 : 150;
  return true;
}

// Story level cleared: the prize screen gets your time. (The skill choice comes after the
// prize is picked, see nextLevel below, so the clear screen is never hidden.)
var oldRewardScreen = rewardScreen;
rewardScreen = function () {
  var secs = p.runT || 0;
  var fresh = countClear('L');
  if (fresh) {
    if (plusNow()) award('plus');
    if (secs < 45) award('quick');
  }
  var res = noteTime('L' + level, secs);
  oldRewardScreen();
  putAfterTitle(timeLine(res, secs));
};

// After you pick your prize: if you levelled up, choose a skill, then carry on to camp.
var oldNextLevel = nextLevel;
nextLevel = function () {
  skillThen(oldNextLevel);
};

// The last boss: no prize screen, so the time pops up as a message.
var oldStartRain = startRain;
startRain = function () {
  var fresh = countClear('L');
  var res = noteTime('L' + level, p.runT || 0);
  oldStartRain();
  if (fresh) toast(res.fresh ? 'New best time: ' + showTime(p.runT) + '!' : 'Time: ' + showTime(p.runT));
};

// Place cleared. The daily challenge has its own screen. The others get a time line.
// (A level-up skill choice comes when you reach camp, see startCamp below.)
var oldPlaceWinScreen = placeWinScreen;
placeWinScreen = function () {
  if (place.daily) { dailyWin(); return; }
  var secs = p.runT || 0, key = place.id, track = !place.arena && !place.custom;
  if (track) countClear('P');
  var res = track ? noteTime('P' + key, secs) : null;
  oldPlaceWinScreen();
  if (res) putAfterTitle(timeLine(res, secs));
};

// Knocked out: count it. (In the boss rush the rush is over.)
var oldDeadScreen = deadScreen;
deadScreen = function () { stat('ko'); oldDeadScreen(); };
var oldPlaceLostScreen = placeLostScreen;
placeLostScreen = function () {
  if (place && place.rush) { rushDone(); return; }
  if (p.hp <= 0) stat('ko');
  oldPlaceLostScreen();
};
var oldMazeLostScreen = mazeLostScreen;
mazeLostScreen = function () { stat('ko'); oldMazeLostScreen(); };

// A new level or place starts the clock from zero.
var oldStartLevel = startLevel;
startLevel = function () {
  oldStartLevel();
  ensure2d();
  p.runT = 0;
};
var oldStartPlace = startPlace;
startPlace = function (pl) {
  oldStartPlace(pl);
  ensure2d();
  p.runT = 0;
  if (!pl.rush && !pl.arena) hint('place', 'Beat every monster to win the place!');
};

// ---------- reaching camp: score is saved, and a level-up choice if you have points ----------

var oldStartCamp = startCamp;
startCamp = function () {
  oldStartCamp();
  ensure2d();
  recordScore();
  if (p.skillPts > 0 && screenEl.className === 'hidden') skillThen(backToPlay);
};

// ---------- 96: first-time hints ----------

// Shows a hint once ever, as a little message at the top of the screen.
function hint(id, text) {
  meta2d();
  if (META.hints[id]) return false;
  META.hints[id] = true;
  saveMeta();
  toast('Tip: ' + text);
  return true;
}

var HINT_LIST = [
  ['move', function () { return !inCamp && !inMaze && !place && level === 0 && p.runT > 0.5; }, 'Move with the arrow keys. Hit with Space!'],
  ['power', function () { return !inCamp && !inMaze && p.runT > 5 && p.powers.some(function (id) { return !(p.cool[id] > 0); }); }, 'Your power is ready! Press 1 to use it.'],
  ['super', function () { return !inCamp && p.superM >= 100; }, 'The super bar is full! Press X.'],
  ['potion', function () { return p.potions > 0; }, 'You have a potion. Press Q to feel better.'],
  ['pet', function () { return !!p.buddy; }, 'You have a pet! Press T for a pet trick.'],
  ['chest', function () { return !inCamp && !inSecret && chests.length > 0; }, 'Hit a chest with your weapon to open it.'],
  ['camp', function () { return inCamp && !inMarket; }, 'This is camp. Press E near a friend to talk.'],
  ['map', function () { return inCamp && !inMarket && p.x > W - 230; }, 'The gate on the right opens the world map!'],
  ['coins', function () { return inCamp && !inMarket && p.coins >= 10; }, 'Spend coins in the village. Walk out of the bottom.'],
  ['village', function () { return inMarket && !inFair; }, 'Walk into a stall to use it.'],
  ['fair', function () { return inFair; }, 'Walk into a game to play it!']
];

// Looks at the game and shows the first hint that fits. One at a time.
function checkHints() {
  if (toasts.length || !playing) return;
  meta2d();
  for (var i = 0; i < HINT_LIST.length; i++) {
    var h = HINT_LIST[i];
    if (!META.hints[h[0]] && h[1]()) { hint(h[0], h[2]); return; }
  }
}

// ---------- the clock of the game: runs every frame (hooked into updateExtras) ----------

var oldUpdateExtras = updateExtras;
updateExtras = function (dt) {
  oldUpdateExtras(dt);
  tick2d(dt);
};

function tick2d(dt) {
  if (!p) return;
  ensure2d();
  meta2d();
  // codes belong to a game: a loaded game brings its own back
  if (codesFor !== p.gameId) { codesOn = p.codes ? JSON.parse(JSON.stringify(p.codes)) : {}; codesFor = p.gameId; }
  if (codesOn.TINY) p.shrink = Math.max(p.shrink, 1);
  // time, steps and play time
  if (!inCamp && !rain) p.runT += dt;
  META.stats.secs = (META.stats.secs || 0) + dt;
  if (lastX >= 0) {
    var moved = Math.hypot(p.x - lastX, p.y - lastY);
    if (moved < 40) { stepAcc += moved; if (stepAcc >= 24) { stat('steps', Math.floor(stepAcc / 24)); stepAcc = stepAcc % 24; } }
  }
  lastX = p.x; lastY = p.y;
  saveT += dt;
  if (saveT > 10) { saveT = 0; saveMeta(); }
  if ((META.skyBest || 0) >= 20) award('sky20');
  checkHints();
  if (codesOn.PARTY) confettiTick(dt);
}

// ---------- 94: the stats page ----------

function statsScreen(back) {
  meta2d();
  var st = META.stats;
  var secs = Math.floor(st.secs || 0);
  var mins = Math.floor(secs / 60);
  var playTime = mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min' : mins + ' min ' + (secs % 60) + ' s';
  var got = BADGES.filter(function (b) { return META.badges[b.id]; }).length;
  var lines = [
    'Monsters beaten: ' + (st.kills || 0),
    'Coins picked up: ' + (st.coins || 0),
    'Steps walked: ' + (st.steps || 0),
    'Fights won: ' + (st.fights || 0),
    'Times knocked out: ' + (st.ko || 0),
    'Chests opened: ' + (st.chests || 0),
    'Playing time: ' + playTime,
    'Best hero level: ' + (st.maxLv || 1),
    'Best score: ' + (st.bestScore || 0),
    'Sky Arena best: ' + (META.skyBest || 0),
    'Boss rush best: ' + (META.rushBest || 0) + ' of ' + rushList().length,
    'Badges: ' + got + ' of ' + BADGES.length
  ];
  var box = el('div', '', 'row');
  box.style.maxWidth = '560px';
  lines.forEach(function (t) {
    var b = el('p', t);
    b.style.width = '260px';
    b.style.textAlign = 'left';
    box.appendChild(b);
  });
  show([el('h2', 'My stats'), box, button('Back', 'big', back)]);
}

// ---------- 95: the pause menu ----------

var MORE_TIPS = [
  'Roll with Shift to dodge. Nothing can hurt you while you roll!',
  'Fill the super bar by hitting monsters, then press X.',
  'Talk to your friends at camp every visit. They like you more!',
  'Smash barrels with your weapon. Coins fall out!',
  'Go through the right gate at camp to see the world map.',
  'Level up to get a skill point: Strong, Fast or Lucky.'
];

// Pauses the game. It only works when the game is running and nothing else is on the screen.
function pauseGame() {
  if (!playing || !p || screenEl.className !== 'hidden') return;
  quitSure = false;
  openPause();
}

// Is the pause menu on the screen right now? (A hidden screen keeps its old words, so check that too.)
function pauseOpen() { return !!document.getElementById('pausemenu') && screenEl.className !== 'hidden'; }

function openPause() {
  var tips = shuffle(TIPS.concat(MORE_TIPS)).slice(0, 2);
  var box = el('div', '', 'col');
  box.id = 'pausemenu';
  box.style.alignItems = 'center';
  tips.forEach(function (t) { box.appendChild(el('p', 'Tip: ' + t)); });
  var keysList = el('p', 'Move: arrow keys or WASD. Hit: Space. Powers: 1, 2. Roll: Shift. Super: X. Potion: Q. Talk: E. Ride: R. Pet trick: T. Block: B. Charge: hold C. Team attack: V. God help: G. Pause: P.');
  keysList.style.fontSize = '14px'; keysList.style.color = '#ccc';
  var leave = button(quitSure ? 'Tap again to leave' : 'Back to the title screen', quitSure ? 'pick on' : '', function () {
    if (!quitSure) { quitSure = true; openPause(); return; }
    quitToTitle();
  });
  show([
    el('h2', 'Paused'),
    box,
    keysList,
    row([button('Resume', 'big', backToPlay), button('Secret codes', '', function () { codesScreen(openPause); }), button('My stats', '', function () { statsScreen(openPause); })]),
    leave
  ]);
}

// Leaves the game for the title screen. Your score is kept.
function quitToTitle() {
  recordScore();
  saveMeta();
  codesOn = {}; codesFor = '';
  clearArena();
  titleScreen();
}

var oldExtraKey = extraKey;
extraKey = function (code) {
  if (code === 'KeyP') { pauseGame(); return; }
  oldExtraKey(code);
};

// P again, while the menu is up, carries on with the game. (Runs before the game's own keys.)
window.addEventListener('keydown', function (e) {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.code === 'KeyP' && pauseOpen()) { backToPlay(); e.stopImmediatePropagation(); }
}, true);

// ---------- 97: New Game Plus ----------

// The win screen gets a button for the next "plus" game.
var oldWinScreen = winScreen;
winScreen = function (kind) {
  oldWinScreen(kind);
  ensure2d();
  p.score += 1000;
  recordScore();
  stat('wins');
  var next = plusNow() + 1;
  screenEl.insertBefore(el('p', 'Your score: ' + p.score + ' points!'), screenEl.lastChild);
  screenEl.appendChild(button('New Game +' + next + '  (tougher monsters)', 'big', function () { startPlus(next); }));
  codesOn = {}; codesFor = '';
};

// Starts a new game one "plus" higher. Your name and looks stay. You pick your myth world again.
function startPlus(n) {
  pendingPlus = n;
  pendingMode = '';
  mythScreen();
}

var oldNewGame = newGame;
newGame = function () {
  var plus = pendingPlus, mode = pendingMode;
  pendingPlus = 0; pendingMode = '';
  oldNewGame();
  ensure2d();
  p.plus = plus;
  p.codes = JSON.parse(JSON.stringify(codesOn));
  codesFor = p.gameId;
  if (mode === 'rush') { startRush(); return; }
  if (plus) putAfterTitle(el('p', 'New Game +' + plus + '! The monsters are tougher this time.'));
};

var oldTitleScreen = titleScreen;
titleScreen = function () {
  pendingPlus = 0; pendingMode = '';
  oldTitleScreen();
  var save = hasSave() ? fetchStore('mythhero-save') : null;
  if (save && save.p && save.p.plus) {
    var note = el('p', 'Your saved game is New Game +' + save.p.plus + '.');
    note.style.color = '#ffd84a';
    screenEl.appendChild(note);
  }
  screenEl.appendChild(row([
    button('High scores', '', scoresScreen),
    button('My stats', '', function () { statsScreen(titleScreen); }),
    button('Secret codes', '', function () { codesScreen(titleScreen); }),
    button('Boss rush', '', rushIntro)
  ]));
};

// ---------- 98: boss rush ----------

// The fights in the rush: every myth world's mini boss, then its big boss.
function rushList() {
  var list = [];
  Object.keys(MYTHS).forEach(function (id) {
    list.push({ id: id, kind: 'mini' });
    list.push({ id: id, kind: 'boss' });
  });
  return list;
}

function rushIntro() {
  show([
    el('h2', 'Boss rush'),
    el('p', 'Fight the mini boss and the big boss of every myth world, one after another. You get a short rest between fights. Your hearts carry over!'),
    el('p', 'Best so far: ' + (meta2d().rushBest) + ' of ' + rushList().length + ' bosses.'),
    row([button('Pick my hero', 'big', function () { pendingMode = 'rush'; pendingPlus = 0; mythScreen(); }), button('Back', '', titleScreen)])
  ]);
}

function startRush() {
  p.rush = { step: 0, beaten: 0, home: myth.id };
  level = 0;
  p.hp = p.maxHp;
  rushRest();
}

// A short rest between two bosses.
function rushRest() {
  var list = rushList(), r = p.rush;
  if (r.step >= list.length) { rushDone(); return; }
  var s = list[r.step], m = MYTHS[s.id];
  var look = m[s.kind];
  if (r.step > 0 && p.hp < p.maxHp) p.hp += 1;    // a snack and a rest: one heart back
  skillThen(function () {
    show([
      el('h2', 'Boss ' + (r.step + 1) + ' of ' + list.length),
      el('p', 'Next: ' + look.name + ', the ' + (s.kind === 'mini' ? 'mini boss' : 'big boss') + ' of the ' + m.name + ' myths.'),
      el('p', 'Hearts: ' + p.hp + ' of ' + p.maxHp + '.   Bosses beaten: ' + r.beaten),
      button('Fight!', 'big', rushFight)
    ]);
  });
}

function rushFight() {
  var list = rushList(), s = list[p.rush.step];
  myth = MYTHS[s.id];
  level = 0;
  var pl = {
    id: 'rush', name: 'Boss rush: ' + myth[s.kind].name, rush: true, ground: myth.levels[myth.levels.length - 1].ground,
    wave: {}, last: s.kind, story: '', tick: rushTick
  };
  var hearts = p.hp;
  startPlace(pl);
  p.hp = hearts;    // startPlace gives you full hearts. In the rush they carry over.
}

// Runs every moment in a boss rush fight. When the boss is beaten, rest.
function rushTick(dt) {
  if (queue.length || monsters.length) return true;
  clearTimer += dt;
  p.dancing = true;
  if (clearTimer > 1.6) {
    p.dancing = false;
    p.rush.beaten += 1;
    p.rush.step += 1;
    stat('fights');
    p.score += 200;
    if (p.rush.beaten >= 5) award('bossrush');
    clearArena();
    rushRest();
  }
  return true;
}

function rushDone() {
  var r = p.rush, total = rushList().length;
  var fresh = r.beaten > (meta2d().rushBest || 0);
  if (fresh) META.rushBest = r.beaten;
  if (r.beaten >= 5) award('bossrush');
  var won = r.beaten >= total;
  var home = r.home;
  recordScore();
  saveMeta();
  myth = MYTHS[home];
  show([
    el('h2', won ? 'You beat every boss!' : 'Boss rush over!'),
    el('p', 'You beat ' + r.beaten + ' of ' + total + ' bosses.' + (fresh ? ' That is your best ever!' : '')),
    el('p', 'Your score: ' + p.score + ' points.'),
    row([button('Back to the title screen', 'big', function () { clearArena(); codesOn = {}; codesFor = ''; titleScreen(); })])
  ]);
}

// ---------- 99: the daily challenge ----------

// A small random number maker. The same seed always gives the same numbers,
// so everybody gets the same level on the same day.
function seededRandom(seed) {
  var s = seed % 4294967296;
  return function () {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function dateSeed(text) {
  var n = 7;
  for (var i = 0; i < text.length; i++) n = (n * 31 + text.charCodeAt(i)) % 2147483647;
  return n;
}

var DAILY_GROUNDS = ['#6fbf5f', '#ead9a0', '#dfe9f2', '#6a3a30', '#3a2a4a', '#2f6f9f', '#f0c8dc', '#b6e3c6'];
var DAILY_DARK = ['#6a3a30', '#3a2a4a', '#2f6f9f'];
var DAILY_KINDS = ['slime', 'ghost', 'archer', 'spider', 'bomber', 'worm', 'shielded', 'sleepy'];
var DAILY_THINGS = ['barrel', 'mushroom', 'bush', 'pad', 'fountain', 'shrine'];
var DAILY_SIZES = { barrel: 16, mushroom: 24, bush: 34, pad: 30, fountain: 36, shrine: 34 };

function pickOne(rnd, list) { return list[Math.floor(rnd() * list.length)]; }

// Builds today's level. Everything comes from the date, never from Math.random.
function dailyPlace() {
  var date = today();
  if (dailyCache && dailyCache.date === date) return dailyCache;
  var rnd = seededRandom(dateSeed(date));
  var ground = pickOne(rnd, DAILY_GROUNDS);
  var wave = { small: 4 + Math.floor(rnd() * 5), mid: 2 + Math.floor(rnd() * 4), big: Math.floor(rnd() * 3) };
  var kindA = pickOne(rnd, DAILY_KINDS), kindB = pickOne(rnd, DAILY_KINDS);
  wave[kindA] = (wave[kindA] || 0) + 3;
  wave[kindB] = (wave[kindB] || 0) + 2;
  var thingA = pickOne(rnd, DAILY_THINGS), thingB = pickOne(rnd, DAILY_THINGS);
  var things = [];
  [thingA, thingB].forEach(function (type, k) {
    var count = 2 + Math.floor(rnd() * 4);
    for (var i = 0; i < count; i++) {
      var spot;
      do { spot = { x: 60 + rnd() * (W - 120), y: 90 + rnd() * (H - 180) }; } while (Math.hypot(spot.x - W / 2, spot.y - H / 2) < 130);
      things.push({ type: type, x: Math.round(spot.x), y: Math.round(spot.y), boom: rnd() < 0.3, k: k });
    }
  });
  var patches = [];
  for (var i = 0; i < 9; i++) patches.push({ x: rnd() * W, y: rnd() * H, r: 25 + rnd() * 40 });
  // the order the monsters come in is also picked from the date
  var order = [];
  Object.keys(wave).forEach(function (kind) { for (var n = 0; n < wave[kind]; n++) order.push(kind); });
  for (var j = order.length - 1; j > 0; j--) {
    var swap = Math.floor(rnd() * (j + 1)), t = order[j]; order[j] = order[swap]; order[swap] = t;
  }
  var total = order.length + 1;
  dailyCache = {
    id: 'daily', daily: true, date: date, name: 'Daily challenge', ground: ground, wave: wave, last: 'mini',
    lightText: DAILY_DARK.indexOf(ground) >= 0,
    story: 'Today is ' + date + '. Everybody in the world gets this same level today! There are ' + total + ' monsters, with ' + thingA + 's and ' + thingB + 's on the floor. Win it to get today\'s prize.',
    setup: function () {
      queue = order.slice();
      queue.unshift('mini');
      things.forEach(function (t) {
        var f = { type: t.type, x: t.x, y: t.y, r: DAILY_SIZES[t.type] };
        if (t.type === 'barrel') f.boom = t.boom;
        if (t.type === 'mushroom') f.cool = 0;
        if (t.type === 'bush') f.hiding = false;
        if (t.type === 'fountain' || t.type === 'shrine') f.used = false;
        furniture.push(f);
      });
    },
    draw: function (c) {
      c.fillStyle = 'rgba(0,0,0,0.08)';
      patches.forEach(function (d) { c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill(); });
    }
  };
  return dailyCache;
}

// The button on the world map.
function dailyButton() {
  var done = META.dailyWon === today();
  return button(done ? 'Daily challenge (prize taken)' : 'Daily challenge (prize!)', done ? '' : 'pick on', function () { placeIntro(dailyPlace()); });
}

// You won today's level. The first win each day gives a prize.
function dailyWin() {
  var secs = p.runT || 0;
  countClear('P');
  var res = noteTime('Pdaily', secs);
  var first = META.dailyWon !== today();
  var parts = [el('h2', 'Daily challenge: done!')];
  if (first) {
    META.dailyWon = today();
    p.coins += 40; p.gems += 3;
    award('daily');
    bump('place');
    diary('Won the daily challenge.');
    parts.push(el('p', 'Prize: 40 coins and 3 gems. Come back tomorrow for a new level!'));
  } else {
    parts.push(el('p', 'You already took today\'s prize. This one was just for fun. Come back tomorrow!'));
  }
  parts.push(timeLine(res, secs));
  saveMeta();
  var again = place;
  parts.push(row([button('Back to camp', 'big', startCamp), button('Play it again', '', function () { startPlace(again); })]));
  show(parts);
}

// ---------- 100: secret codes ----------

var CODES = {
  BIGHEAD: 'Your head is huge!',
  RAINBOW: 'A rainbow follows you.',
  TINY: 'You are tiny!',
  DISCO: 'Disco lights!',
  MOON: 'You float like on the moon.',
  CHICKEN: 'All the monsters look like chickens!',
  GOLD: 'A bag of 25 coins!',
  PARTY: 'Confetti time!',
  ZOOM: 'You run super fast!'
};

// Tries a word. Returns the message to show.
function tryCode(word) {
  word = String(word || '').replace(/\s+/g, '').toUpperCase();
  if (!word) return 'Type a secret word first.';
  if (word === 'OFF') { codesOn = {}; syncCodes(); return 'All the codes are switched off.'; }
  if (!CODES[word]) return 'Nope! That is not a secret word. Keep guessing!';
  award('codes');
  stat('codes');
  if (word === 'GOLD') {
    if (!p || p.goldTaken) return 'GOLD only works once in each game. You already got it!';
    p.goldTaken = true; p.coins += 25;
    return CODES.GOLD;
  }
  if (codesOn[word]) { delete codesOn[word]; syncCodes(); return word + ' is switched off.'; }
  codesOn[word] = true;
  if (word === 'PARTY') confetti = [];
  syncCodes();
  return CODES[word];
}

// Remembers the codes in the hero, so a saved game keeps them.
function syncCodes() {
  if (p) p.codes = JSON.parse(JSON.stringify(codesOn));
}

function codesScreen(back, note) {
  var input = el('input');
  input.type = 'text';
  input.maxLength = 12;
  input.placeholder = 'Secret word';
  var msg = el('p', note || 'Type a secret word, then press Go! Some words do silly things.');
  function go() { codesScreen(back, tryCode(input.value)); }
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  var on = Object.keys(codesOn);
  var list = el('p', on.length ? 'Switched on: ' + on.join(', ') + '. Type a word again to switch it off.' : 'Nothing is switched on.');
  list.style.fontSize = '14px'; list.style.color = '#ccc';
  show([
    el('h2', 'Secret codes'),
    msg,
    row([input, button('Go!', 'big', go)]),
    list,
    row([button('Switch all off', '', function () { codesScreen(back, tryCode('OFF')); }), button('Back', '', back)])
  ]);
  input.focus();
}

// ---------- the silly code effects, on the screen ----------

// Big head: draws a bigger head on top of the hero.
var oldDrawOne = drawOne;
drawOne = function (h, look, main) {
  var c = ctx, bob = 0;
  if (main && codesOn.MOON) { bob = Math.sin(clock * 3) * 7 + 9; h.y -= bob; }
  oldDrawOne(h, look, main);
  if (main && codesOn.MOON) h.y += bob;
  if (!main || !codesOn.BIGHEAD || p.dancing || (p.hurt > 0 && Math.floor(clock * 12) % 2 === 0)) return;
  var s = (1 + level * 0.04) * (p.shrink > 0 ? 0.5 : 1) * (p.giant > 0 ? 1.8 : 1) * sizeFactor(look);
  var x = h.x, y = h.y - (p.riding ? 10 : 0) - bob;
  c.save();
  c.translate(x, y - 20 * s);
  c.scale(s, s);
  c.fillStyle = look.skin;
  c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill();
  c.fillStyle = look.hair;
  c.beginPath(); c.arc(0, -3, 21, Math.PI, 0); c.fill();
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(-8, 0, 6, 0, 7); c.arc(8, 0, 6, 0, 7); c.fill();
  c.fillStyle = '#222';
  c.beginPath(); c.arc(-7, 1, 3, 0, 7); c.arc(9, 1, 3, 0, 7); c.fill();
  c.strokeStyle = '#a33'; c.lineWidth = 2;
  c.beginPath(); c.arc(0, 6, 9, 0.2, Math.PI - 0.2); c.stroke();
  c.restore();
};

// Rainbow: the sparkle trail is a rainbow while the code is on.
var oldSparkleTrail = sparkleTrail;
sparkleTrail = function (dt) {
  var keep = hero.trail;
  if (codesOn.RAINBOW) hero.trail = 'rainbow';
  oldSparkleTrail(dt);
  hero.trail = keep;
};

// Moon: you slide about as if the floor were ice.
var oldSlipperiness = slipperiness;
slipperiness = function () {
  var s = oldSlipperiness();
  if (codesOn.MOON) return Math.max(s, 3);
  return s;
};

// Chicken: every monster (except the bosses) is drawn as a chicken.
var oldDrawMonster = drawMonster;
drawMonster = function (m) {
  if (codesOn.CHICKEN && m.kind !== 'dummy' && m.kind !== 'boss' && m.kind !== 'mini') { drawChicken(m); return; }
  oldDrawMonster(m);
};

// Confetti for PARTY.
function confettiTick(dt) {
  if (confetti.length < 60) confetti.push({ x: Math.random() * W, y: -10, vy: 60 + Math.random() * 80, c: Math.floor(Math.random() * 6), spin: Math.random() * 6 });
  confetti = confetti.filter(function (f) { f.y += f.vy * dt; return f.y < H + 10; });
}

// The words and bars on the screen, plus the code effects drawn over everything.
var oldDrawExtrasHud = drawExtrasHud;
drawExtrasHud = function () {
  var c = ctx;
  if (codesOn.DISCO) {
    var hue = Math.floor(clock * 120) % 360;
    c.fillStyle = 'hsla(' + hue + ',90%,60%,0.16)';
    c.fillRect(0, 0, W, H);
    for (var i = 0; i < 5; i++) {
      c.fillStyle = 'hsla(' + ((hue + i * 70) % 360) + ',100%,70%,0.35)';
      c.beginPath(); c.arc((i * 190 + clock * 90) % W, 60 + Math.abs(Math.sin(clock * 2 + i)) * 380, 28, 0, 7); c.fill();
    }
  }
  if (codesOn.PARTY) {
    var cols = ['#ff4a4a', '#ffd84a', '#4adf5a', '#4a9fff', '#b04aff', '#ff7fd0'];
    confetti.forEach(function (f) { c.fillStyle = cols[f.c]; c.fillRect(f.x, f.y, 7, 4 + Math.sin(clock * 6 + f.spin) * 3); });
  }
  oldDrawExtrasHud();
  drawLevelHud();
};

// Hero level, XP bar, score and the timer. They sit in the gaps of the other HUD lines.
function drawLevelHud() {
  if (!p || p.lv === undefined) return;
  var c = ctx;
  var light = inMaze || inSecret || (place && place.lightText);
  var ink = light ? '#fff' : 'rgba(0,0,0,0.6)';
  c.textAlign = 'left';
  c.font = 'bold 15px Trebuchet MS, sans-serif';
  c.fillStyle = ink;
  c.fillText('Lv ' + p.lv + (plusNow() ? '  +' + plusNow() : ''), 12, 129);
  var bx = 66 + (plusNow() ? 22 : 0);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(bx, 119, 90, 10);
  c.fillStyle = '#4adfa0'; c.fillRect(bx, 119, 90 * Math.min(1, p.xp / xpNeeded(p.lv)), 10);
  c.fillStyle = ink;
  c.fillText('Score ' + p.score + (p.skillPts ? '   Skill point!' : ''), bx + 100, 129);
  var timed = !inCamp && !inMaze && !inSecret && !rain && !(place && (place.arena || place.mini));
  if (timed) {
    c.textAlign = 'center';
    c.fillText('Time ' + showTime(p.runT), W / 2, 68);
    c.textAlign = 'left';
  }
}
