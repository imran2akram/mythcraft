// round3c.js: round 3, part c. World and places (ideas 39-52) and game modes (ideas 83-92).
//
// 39 chariot race, 40 pegasus flight, 41 sailing, 42 mine cart (four "runner" places that scroll)
// 43 sneak past a sleeping giant, 44 push-block puzzle room, 45 rune memory door, 46 ten-floor tower
// 47 hero tournament, 48 seasons at camp, 49 hidden golden statues, 50 replay a story level
// 51 weather machine at camp, 52 tiny hero in a giant world
// 83 two-player duel, 84 player 2 hearts (and being helped up), 85 player 2 looks, 86 team survival
// 87 time attack, 88 three stars, 89 nightmare mode, 90 can't-lose mode, 91 random mode, 92 no-hitting challenge
//
// Like the other round files, this one wraps some old functions: it keeps the old function, then
// makes a new one that calls the old one and adds a bit more.
// The new places are pushed onto PLACES, so the paged world map shows them.
// The camp door for the new screens is the Hero Hall (HALL_ITEMS in round3b.js).
//
// Switches for tests: set these to 0 to stop the random things.
var RANDOM_RATE = 1;     // 91: random mode picks a new weapon and powers for every fight
var STATUE_RATE = 1;     // 49: golden statues hiding in places
var OBSTACLE_RATE = 1;   // 39-42: rocks, birds and rival chariots in the race places
var GIANT_RATE = 1;      // 43: how often the sleeping giant wakes up

// ---------- things this file remembers ----------

var statue3c = null;       // the golden statue lying in this place, or null
var replayReal = -1;       // while replaying a level: the level you were really on
var pending3c = '';        // 'nightmare', 'gentle' or 'random' when the next game uses that mode
var duel2Temp = false;     // true while a two-player duel has borrowed the second player
var duel2Was = false;      // was it already a two-player game before the duel?
var tourneyRound = 1;      // which round of the tournament you are on
var gentleToldAt = -99;    // when the can't-lose message last showed
var nohitToldAt = -99;

// Adds the things this file keeps on the hero. Old saves do not have them, so this fills the gaps.
function ensure3c() {
  if (!p) return;
  if (p.nightmare === undefined) p.nightmare = false;
  if (p.gentle === undefined) p.gentle = false;
  if (p.randomMode === undefined) p.randomMode = false;
  if (!p.lvStars) p.lvStars = {};
  if (p.nextWeather === undefined) p.nextWeather = '';
  if (!p.hits3c) p.hits3c = 0;
  if (!p.par3c) p.par3c = 60;
  if (!META.statues) META.statues = {};
  if (!META.season) META.season = 'auto';
  if (!META.towerBest) META.towerBest = 0;
  if (!META.teamBest) META.teamBest = 0;
}

// New heroes start with all of these.
var oldMoreHeroStuff3c = moreHeroStuff;
moreHeroStuff = function (h) {
  oldMoreHeroStuff3c(h);
  h.nightmare = false; h.gentle = false; h.randomMode = false; h.lvStars = {}; h.nextWeather = '';
  h.hits3c = 0; h.par3c = 60;
};

// New badges for this round.
BADGES.push({ id: 'tower', name: 'Tower Climber', how: 'Reach the top of the ten-floor tower.' });
BADGES.push({ id: 'tourney', name: 'Cup Winner', how: 'Win the hero tournament.' });
BADGES.push({ id: 'statues', name: 'Statue Hunter', how: 'Find every golden statue.' });
BADGES.push({ id: 'nightmare', name: 'Nightmare Beater', how: 'Win the game in nightmare mode.' });
BADGES.push({ id: 'dodge', name: 'Dancing Dodger', how: 'Win the no-hitting challenge.' });
BADGES.push({ id: 'threestars', name: 'Three Stars', how: 'Get three stars on one level.' });
BADGES.push({ id: 'teamwork', name: 'Team Player', how: 'Beat 20 monsters in team survival.' });

// ---------- small helpers ----------

function r3cRnd(a, b) { return a + Math.random() * (b - a); }
function r3cClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function r3cPick(list) { return list[Math.floor(Math.random() * list.length)]; }

// Draws one five-pointed star.
function drawStarShape(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  for (var i = 0; i < 10; i++) {
    var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 === 0 ? r : r * 0.45;
    if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath(); c.fill();
}

// A little picture of three stars, some gold and some grey.
function starPicture(n) {
  var cv = document.createElement('canvas');
  cv.width = 104; cv.height = 34;
  var c = cv.getContext('2d');
  for (var i = 0; i < 3; i++) drawStarShape(c, 18 + i * 34, 18, 15, i < n ? '#ffd84a' : '#6a6680');
  return cv;
}

// Text at the bottom of a place, in the colour that fits the ground.
function placeNote(c, pl, text) {
  c.fillStyle = pl.lightText ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.7)';
  c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText(text, W / 2, H - 10);
  c.textAlign = 'left';
}

// Side jobs are only for ordinary fighting places (not the race, puzzle and tower places of this file).
var oldSidePlaces3c = sidePlaces;
sidePlaces = function () {
  return oldSidePlaces3c().filter(function (pl) { return !pl.quiet && !pl.tower && !pl.tiny && !pl.nohit; });
};

// ---------- 49: hidden golden statues ----------

// A statue in the shape of a little hero, in gold.
function drawStatueShape(c, x, y, s, glow) {
  c.save();
  c.translate(x, y); c.scale(s, s);
  if (glow > 0) {
    c.fillStyle = 'rgba(255,240,150,' + (0.25 * glow) + ')';
    c.beginPath(); c.arc(0, -4, 30, 0, 7); c.fill();
  }
  c.fillStyle = '#8a6a1a'; c.fillRect(-12, 10, 24, 6);
  c.fillStyle = '#e8b830'; c.fillRect(-7, -4, 14, 15);
  c.beginPath(); c.arc(0, -11, 8, 0, 7); c.fill();
  c.fillRect(-13, -3, 6, 4); c.fillRect(7, -3, 6, 4);
  c.fillStyle = '#fff3a0'; c.fillRect(-5, -2, 3, 9); c.beginPath(); c.arc(-3, -13, 2.5, 0, 7); c.fill();
  c.restore();
}

function statueCount() {
  ensure3c();
  var n = 0;
  PLACES.forEach(function (pl) { if (META.statues[pl.id]) n += 1; });
  return n;
}

function statueMissing(pl) {
  ensure3c();
  return PLACES.indexOf(pl) >= 0 && !META.statues[pl.id];
}

// The hero touched a statue.
function foundStatue(pl) {
  ensure3c();
  META.statues[pl.id] = true;
  saveMeta();
  var n = statueCount();
  toast('Golden statue found! ' + n + ' of ' + PLACES.length + '.');
  beep(1000, 0.25);
  diary('Found the golden statue in ' + pl.name + '.');
  if (n >= PLACES.length) award('statues');
}

// Hides a statue somewhere in a normal place (away from where you start).
function placeStatue(pl) {
  var x, y, tries = 0;
  do {
    x = r3cRnd(70, W - 70); y = r3cRnd(80, H - 80);
    tries += 1;
  } while (Math.hypot(x - p.x, y - p.y) < 160 && tries < 40);
  statue3c = { x: x, y: y, id: pl.id };
  toast('A golden statue is hiding in this place. Can you find it?');
}

function tickStatue() {
  if (!statue3c || !place) return;
  if (heroNear(statue3c, 26)) {
    var pl = place;
    statue3c = null;
    foundStatue(pl);
  }
}

// The statue is drawn faint. It glows when you walk near.
function drawStatue3c() {
  if (!statue3c) return;
  var near = Math.max(0, 1 - Math.hypot(statue3c.x - p.x, statue3c.y - p.y) / 170);
  ctx.save();
  ctx.globalAlpha = 0.4 + 0.6 * near;
  drawStatueShape(ctx, statue3c.x, statue3c.y, 1.1, near * (0.6 + 0.4 * Math.sin(clock * 6)));
  ctx.restore();
}

var statueScreenBack = null;
// The statue page: one gold or grey statue for every place.
function statueScreen(back) {
  ensure3c();
  statueScreenBack = back || hallScreen;
  var per = 12, rows = Math.ceil(PLACES.length / per);
  var cv = document.createElement('canvas');
  cv.width = 624; cv.height = rows * 46 + 6;
  var c = cv.getContext('2d');
  PLACES.forEach(function (pl, i) {
    var x = 26 + (i % per) * 51, y = 26 + Math.floor(i / per) * 46;
    if (META.statues[pl.id]) drawStatueShape(c, x, y, 1.2, 0);
    else {
      c.globalAlpha = 0.4; drawStatueShape(c, x, y, 1.2, 0); c.globalAlpha = 1;
      c.fillStyle = 'rgba(40,36,60,0.75)'; c.fillRect(x - 15, y - 22, 30, 42);
    }
  });
  var n = statueCount();
  show([
    el('h2', 'Golden statues'),
    cv,
    el('p', 'You found ' + n + ' of ' + PLACES.length + '. Every place on the world map hides one. It glows when you get close.'),
    button('Back', 'big', statueScreenBack)
  ]);
}

// ---------- 39 to 42: the four race places (they scroll along) ----------

var RUNNERS = {
  chariot: { id: 'chariot', name: 'Chariot Race', blurb: 'Race your chariot. Dodge the rocks!', ground: '#cfae6a', light: false, secs: 34, speed: 230, ymin: 110, ymax: 400, gap: 1.15,
    story: 'Hold on tight! Your horse is fast and the track is bumpy. Move up and down to dodge the rocks and the other chariots. Grab the coins!',
    hint: 'Move up and down to dodge. Grab the coins!' },
  fly: { id: 'fly', name: 'Pegasus Flight', blurb: 'Fly high. Shoot the storm birds!', ground: '#9fd8ff', light: false, secs: 32, speed: 200, ymin: 50, ymax: 450, gap: 0.95,
    story: 'Up, up and away! You are riding a winged horse. Storm birds and grumpy clouds are in the way. Hold the hit key to shoot fireballs!',
    hint: 'Hold the hit key to shoot fireballs!' },
  sail: { id: 'sail', name: 'Sailing Trip', blurb: 'Sail past the rocks to the island!', ground: '#3f8fc8', light: true, secs: 34, speed: 190, ymin: 80, ymax: 420, gap: 1.2,
    story: 'A little boat and a big sea. Steer up and down to dodge the rocks and logs. Sail all the way to the sunny island!',
    hint: 'Steer up and down. Dodge the rocks!' },
  cart: { id: 'cart', name: 'Mine Cart Ride', blurb: 'Switch lanes. Dodge the rock piles!', ground: '#5a4a3a', light: true, secs: 32, speed: 250, lanes: [170, 250, 330], gap: 1.0,
    story: 'Whoosh! You are zooming through a mine in a little cart. Press up or down to jump to another rail. Dodge the rock piles and grab the coins!',
    hint: 'Press up or down to change rail!' }
};

// Builds one of the four race places from its settings.
function runnerPlace(cfg) {
  return { id: cfg.id, name: cfg.name, blurb: cfg.blurb, ground: cfg.ground, lightText: cfg.light, story: cfg.story, wave: {},
    runner: cfg.id, cfg: cfg, quiet: true, nostars: true,
    setup: runnerSetup, tick: runnerTick, draw: runnerDraw, things: runnerThings };
}

function runnerSetup() {
  var cfg = this.cfg;
  this.dist = 0; this.goal = cfg.secs * cfg.speed;
  this.obs = []; this.shots = [];
  this.next = 1.4; this.tt = 0; this.done = false; this.statueSent = false;
  this.shotCool = 0; this.lane = 1; this.upHeld = false; this.downHeld = false;
  p.x = 150;
  p.y = cfg.lanes ? cfg.lanes[1] : (cfg.ymin + cfg.ymax) / 2;
  toast(cfg.hint);
}

// Moves the hero between the three rails of the mine cart (one jump for each press).
function laneMove(pl, dt) {
  var up = keys.KeyW || keys.ArrowUp || stick.y < -0.5;
  var down = keys.KeyS || keys.ArrowDown || stick.y > 0.5;
  if (up && !pl.upHeld && pl.lane > 0) pl.lane -= 1;
  if (down && !pl.downHeld && pl.lane < 2) pl.lane += 1;
  pl.upHeld = !!up; pl.downHeld = !!down;
  p.y += (pl.cfg.lanes[pl.lane] - p.y) * Math.min(1, dt * 16);
}

// Puts new rocks, birds and coins at the right edge of the screen.
function spawnRunnerThings(pl) {
  var cfg = pl.cfg, x = W + 50, i, y;
  var hard = OBSTACLE_RATE > 0 && Math.random() < Math.min(1, OBSTACLE_RATE);
  if (cfg.lanes) {
    var order = shuffle([0, 1, 2]), blocked = Math.random() < 0.3 ? 2 : 1;
    if (hard) for (i = 0; i < blocked; i++) pl.obs.push({ type: 'rock', x: x, y: cfg.lanes[order[i]], r: 18 });
    for (i = 0; i < 3; i++) pl.obs.push({ type: 'coin', x: x + i * 34, y: cfg.lanes[order[2]], r: 8 });
    return;
  }
  y = r3cRnd(cfg.ymin, cfg.ymax);
  if (pl.runner === 'chariot') {
    if (hard) {
      if (Math.random() < 0.4) pl.obs.push({ type: 'rival', x: x, y: y, r: 22, drift: -95, col: r3cPick(['#3f8fe0', '#8f5fe0', '#3fae5f', '#e05fb5']) });
      else pl.obs.push({ type: 'rock', x: x, y: y, r: 17 });
    }
  } else if (pl.runner === 'fly') {
    if (hard) {
      if (Math.random() < 0.65) pl.obs.push({ type: 'bird', x: x, y: y, y0: y, amp: r3cRnd(10, 50), ph: r3cRnd(0, 6), r: 15, hp: 1, drift: 70 });
      else pl.obs.push({ type: 'cloud', x: x, y: y, y0: y, amp: 0, ph: 0, r: 27, hp: 2, drift: -50 });
    }
  } else if (pl.runner === 'sail') {
    if (hard) pl.obs.push(Math.random() < 0.65 ? { type: 'rock', x: x, y: y, r: 20 } : { type: 'log', x: x, y: y, r: 15 });
  }
  var cy = r3cRnd(cfg.ymin, cfg.ymax);
  for (i = 0; i < 3; i++) pl.obs.push({ type: 'coin', x: x + 60 + i * 34, y: cy, r: 8 });
}

// Runs every moment in a race place. Returns true so the normal "you won" check is skipped.
function runnerTick(dt) {
  var pl = this, cfg = pl.cfg;
  if (pl.done) return true;
  pl.tt += dt;
  pl.dist += cfg.speed * dt;
  p.x = 150; p.facing = 0; p.walk += dt * 12; p.vx = 0;
  if (cfg.lanes) laneMove(pl, dt); else p.y = r3cClamp(p.y, cfg.ymin, cfg.ymax);
  // flying: hold the hit key to shoot fireballs
  pl.shotCool -= dt;
  if (pl.runner === 'fly' && (keys.Space || swordHeld) && pl.shotCool <= 0) {
    pl.shotCool = 0.28;
    pl.shots.push({ x: p.x + 34, y: p.y + 6 });
    beep(620, 0.05);
  }
  pl.next -= dt;
  if (pl.next <= 0) { pl.next = cfg.gap * (0.8 + Math.random() * 0.5); spawnRunnerThings(pl); }
  if (!pl.statueSent && STATUE_RATE > 0 && pl.dist > pl.goal * 0.4 && statueMissing(pl)) {
    pl.statueSent = true;
    pl.obs.push({ type: 'statue', x: W + 40, y: cfg.lanes ? cfg.lanes[Math.floor(Math.random() * 3)] : r3cRnd(cfg.ymin, cfg.ymax), r: 18 });
  }
  pl.shots = pl.shots.filter(function (s) {
    s.x += 520 * dt;
    var gone = s.x > W + 20;
    pl.obs.forEach(function (o) {
      if (gone || o.gone || (o.type !== 'bird' && o.type !== 'cloud') || Math.hypot(o.x - s.x, o.y - s.y) > o.r + 8) return;
      gone = true; o.hp -= 1;
      if (o.hp <= 0) {
        o.gone = true; p.coins += 1; bump('coins');
        for (var k = 0; k < 6; k++) effects.push({ type: 'bit', x: o.x, y: o.y, vx: r3cRnd(-90, 90), vy: r3cRnd(-90, 90), life: 0.4, color: '#ffd84a' });
      }
    });
    return !gone;
  });
  pl.obs.forEach(function (o) {
    o.x -= (cfg.speed + (o.drift || 0)) * dt;
    if (o.amp) o.y = o.y0 + Math.sin(pl.tt * 2.2 + o.ph) * o.amp;
    var d = Math.hypot(o.x - p.x, o.y - p.y);
    if (o.type === 'coin') {
      if (d < 26) { o.gone = true; p.coins += 1; bump('coins'); beep(880, 0.04); }
    } else if (o.type === 'statue') {
      if (d < 32) { o.gone = true; foundStatue(pl); }
    } else if (!o.hit && d < o.r + 12) {
      o.hit = true;
      hurtHero(1);
    }
    if (o.x < -90) o.gone = true;
  });
  pl.obs = pl.obs.filter(function (o) { return !o.gone; });
  if (!playing) return true;
  if (pl.dist >= pl.goal) { pl.done = true; placeWinScreen(); }
  return true;
}

// ----- drawing the race places -----

// A cartoon horse seen from the side, with running legs.
function drawHorse(c, x, y, color, t) {
  c.fillStyle = color;
  c.beginPath(); c.ellipse(x, y, 20, 10, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(x + 20, y - 9, 8, 6, -0.5, 0, 7); c.fill();
  c.strokeStyle = color; c.lineWidth = 4;
  for (var i = 0; i < 4; i++) {
    var sw = Math.sin(t * 14 + i * 1.6) * 7;
    c.beginPath(); c.moveTo(x - 12 + i * 8, y + 6); c.lineTo(x - 12 + i * 8 + sw, y + 20); c.stroke();
  }
  c.fillStyle = '#4a2f1a';
  c.beginPath(); c.moveTo(x + 14, y - 14); c.lineTo(x + 6, y - 6); c.lineTo(x + 16, y - 6); c.fill();
  c.fillStyle = '#222'; c.beginPath(); c.arc(x + 23, y - 11, 1.8, 0, 7); c.fill();
}

function drawRacePieces(c, pl) {
  var cfg = pl.cfg;
  pl.obs.forEach(function (o) {
    if (o.x < -60 || o.x > W + 60) return;
    if (o.type === 'rock') {
      c.fillStyle = pl.runner === 'sail' ? '#59606e' : '#8a8478';
      c.beginPath(); c.arc(o.x, o.y, o.r, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.arc(o.x - o.r / 3, o.y - o.r / 3, o.r / 3, 0, 7); c.fill();
      if (pl.runner === 'sail') { c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 3; c.beginPath(); c.arc(o.x, o.y, o.r + 4, 0, 7); c.stroke(); }
    } else if (o.type === 'log') {
      c.fillStyle = '#8a5a2b'; roundBox(c, o.x - 22, o.y - 8, 44, 16, 6); c.fill();
      c.fillStyle = '#c9a36a'; c.beginPath(); c.arc(o.x + 20, o.y, 6, 0, 7); c.fill();
    } else if (o.type === 'rival') {
      c.fillStyle = o.col; roundBox(c, o.x - 18, o.y - 10, 30, 18, 5); c.fill();
      c.strokeStyle = '#333'; c.lineWidth = 3; c.beginPath(); c.arc(o.x - 8, o.y + 10, 7, 0, 7); c.stroke();
      drawHorse(c, o.x - 40, o.y, '#f2f2f2', pl.tt + o.y);
    } else if (o.type === 'bird') {
      var flap = Math.sin(pl.tt * 16 + o.ph) * 9;
      c.fillStyle = '#4a4f8a'; c.beginPath(); c.ellipse(o.x, o.y, 15, 9, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(o.x - 4, o.y - 4); c.lineTo(o.x + 4, o.y - 4 - 16 - flap); c.lineTo(o.x + 12, o.y - 3); c.fill();
      c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(o.x - 15, o.y); c.lineTo(o.x - 24, o.y + 3); c.lineTo(o.x - 15, o.y + 5); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(o.x - 8, o.y - 2, 2.5, 0, 7); c.fill();
    } else if (o.type === 'cloud') {
      c.fillStyle = '#7d8498';
      c.beginPath(); c.arc(o.x, o.y, 22, 0, 7); c.arc(o.x + 18, o.y + 4, 16, 0, 7); c.arc(o.x - 18, o.y + 5, 15, 0, 7); c.fill();
      c.fillStyle = '#ffe84a'; c.beginPath(); c.moveTo(o.x - 3, o.y + 8); c.lineTo(o.x + 5, o.y + 8); c.lineTo(o.x, o.y + 22); c.lineTo(o.x + 7, o.y + 22); c.lineTo(o.x - 5, o.y + 38); c.lineTo(o.x - 2, o.y + 20); c.lineTo(o.x - 8, o.y + 20); c.fill();
    } else if (o.type === 'coin') {
      c.fillStyle = '#f2c230'; c.beginPath(); c.arc(o.x, o.y, 8, 0, 7); c.fill();
      c.fillStyle = '#fff3b0'; c.fillRect(o.x - 1, o.y - 4, 2, 8);
    } else if (o.type === 'statue') {
      drawStatueShape(c, o.x, o.y, 1.3, 1);
    }
  });
  pl.shots.forEach(function (s) {
    c.fillStyle = '#ff8a2b'; c.beginPath(); c.arc(s.x, s.y, 7, 0, 7); c.fill();
    c.fillStyle = '#ffe84a'; c.beginPath(); c.arc(s.x + 2, s.y, 3.5, 0, 7); c.fill();
  });
}

function runnerDraw(c) {
  var pl = this, cfg = pl.cfg, i, j, x, y;
  var far = 150 + (pl.goal - pl.dist);    // where the finish is on the screen
  if (pl.runner === 'chariot') {
    c.fillStyle = '#7fb85a'; c.fillRect(0, 0, W, 100); c.fillRect(0, 410, W, 90);
    for (i = 0; i < 22; i++) {
      x = (((i * 47 - pl.dist * 0.3) % (W + 40)) + W + 40) % (W + 40) - 20;
      c.fillStyle = ['#e2572b', '#3f8fe0', '#f2c230', '#8f5fe0', '#e05fb5'][i % 5];
      c.beginPath(); c.arc(x, 62 + (i % 3) * 5, 9, 0, 7); c.fill();
      c.fillStyle = '#f1c27d'; c.beginPath(); c.arc(x, 50 + (i % 3) * 5, 6, 0, 7); c.fill();
    }
    c.fillStyle = '#d9b97a'; c.fillRect(0, 100, W, 310);
    c.fillStyle = 'rgba(255,255,255,0.5)';
    for (j = 1; j <= 2; j++) for (i = 0; i < 12; i++) c.fillRect((((i * 80 - pl.dist) % 960) + 960) % 960 - 80, 100 + j * 103, 40, 5);
    if (far < W + 40) {
      for (i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#fff' : '#222'; c.fillRect(far, 100 + i * 20, 20, 20); }
    }
  } else if (pl.runner === 'fly') {
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (i = 0; i < 8; i++) {
      x = (((i * 190 - pl.dist * (0.3 + (i % 3) * 0.15)) % (W + 240)) + W + 240) % (W + 240) - 120;
      y = (i * 67 + 30) % H;
      c.beginPath(); c.arc(x, y, 30, 0, 7); c.arc(x + 32, y + 6, 24, 0, 7); c.arc(x - 30, y + 8, 22, 0, 7); c.fill();
    }
    if (far < W + 200) {
      var cols = ['#ff4a4a', '#ff9a3a', '#ffe84a', '#4adf5a', '#4a9fff', '#b04aff'];
      c.lineWidth = 12;
      for (i = 0; i < cols.length; i++) { c.strokeStyle = cols[i]; c.beginPath(); c.arc(far + 60, 470, 250 - i * 12, Math.PI, 0); c.stroke(); }
    }
  } else if (pl.runner === 'sail') {
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3;
    for (j = 0; j < 12; j++) for (i = 0; i < 6; i++) {
      x = (((i * 190 + j * 61 - pl.dist) % (W + 190)) + W + 190) % (W + 190) - 60;
      y = 30 + j * 40;
      c.beginPath(); c.arc(x, y, 14, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    }
    var ix = far + 110;
    if (ix < W + 220) {
      c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(ix, 250, 158, 0, 7); c.fill();
      c.fillStyle = '#f0dca0'; c.beginPath(); c.arc(ix, 250, 140, 0, 7); c.fill();
      c.fillStyle = '#8a5a2b'; c.fillRect(ix + 20, 170, 10, 70);
      c.fillStyle = '#3fae5f';
      for (i = 0; i < 5; i++) { c.beginPath(); c.ellipse(ix + 25 + Math.cos(i * 1.3) * 22, 168 + Math.sin(i * 1.3) * 12, 26, 8, i * 1.3, 0, 7); c.fill(); }
    }
  } else if (pl.runner === 'cart') {
    c.fillStyle = '#3a2e24'; c.fillRect(0, 0, W, 120); c.fillRect(0, 380, W, 120);
    c.fillStyle = '#4a3c30';
    for (i = 0; i < 10; i++) {
      x = (((i * 97 - pl.dist * 0.6) % (W + 100)) + W + 100) % (W + 100) - 40;
      c.beginPath(); c.arc(x, 118, 22 + (i % 3) * 6, 0, Math.PI); c.fill();
      c.beginPath(); c.arc(x + 40, 382, 20 + (i % 2) * 8, Math.PI, 0); c.fill();
    }
    for (j = 0; j < 3; j++) {
      y = cfg.lanes[j];
      c.fillStyle = '#6b4a2b';
      for (i = 0; i < 18; i++) c.fillRect((((i * 50 - pl.dist) % 900) + 900) % 900 - 40, y - 12, 8, 24);
      c.fillStyle = '#9a9aa8'; c.fillRect(0, y - 8, W, 3); c.fillRect(0, y + 5, W, 3);
    }
    if (far < W + 40) { c.fillStyle = 'rgba(255,250,200,0.95)'; c.fillRect(far + 40, 0, W, H); }
  }
  drawRacePieces(c, pl);
  // the thing you ride in, under the hero
  var bob = Math.sin(pl.tt * 12) * 2;
  if (pl.runner === 'chariot') {
    c.fillStyle = '#9a6a3a'; roundBox(c, p.x - 22, p.y + 2, 40, 16, 5); c.fill();
    c.strokeStyle = '#333'; c.lineWidth = 3; c.beginPath(); c.arc(p.x - 4, p.y + 20, 8, 0, 7); c.stroke();
    c.strokeStyle = '#4a2f1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x + 16, p.y + 8); c.lineTo(p.x + 38, p.y + 8); c.stroke();
    drawHorse(c, p.x + 56, p.y + 6 + bob, '#b5651d', pl.tt);
  } else if (pl.runner === 'fly') {
    var wing = Math.sin(pl.tt * 10) * 0.5;
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(p.x - 6, p.y + 14, 22, 9, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(p.x + 20, p.y + 5, 8, 6, -0.5, 0, 7); c.fill();
    c.fillStyle = '#e8f6ff';
    c.beginPath(); c.ellipse(p.x - 12, p.y - 8, 26, 8, -0.9 - wing, 0, 7); c.fill();
    c.beginPath(); c.ellipse(p.x - 2, p.y - 4, 22, 7, -0.5 - wing, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 4;
    for (i = 0; i < 2; i++) { c.beginPath(); c.moveTo(p.x - 14 + i * 14, p.y + 20); c.lineTo(p.x - 14 + i * 14 + Math.sin(pl.tt * 12 + i) * 5, p.y + 32); c.stroke(); }
  } else if (pl.runner === 'sail') {
    c.fillStyle = '#8a5a2b';
    c.beginPath(); c.moveTo(p.x - 34, p.y + 6); c.lineTo(p.x + 40, p.y + 6); c.lineTo(p.x + 28, p.y + 28 + bob); c.lineTo(p.x - 22, p.y + 28 + bob); c.fill();
    c.strokeStyle = '#4a2f1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x + 14, p.y + 6); c.lineTo(p.x + 14, p.y - 50); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(p.x + 16, p.y - 48); c.lineTo(p.x + 16, p.y + 2); c.lineTo(p.x + 46, p.y + 2); c.fill();
  } else if (pl.runner === 'cart') {
    c.fillStyle = '#7d8498'; roundBox(c, p.x - 26, p.y + 2, 52, 24, 5); c.fill();
    c.fillStyle = '#5a6076'; c.fillRect(p.x - 26, p.y + 2, 52, 5);
    c.fillStyle = '#333'; c.beginPath(); c.arc(p.x - 14, p.y + 28, 6, 0, 7); c.arc(p.x + 14, p.y + 28, 6, 0, 7); c.fill();
  }
}

// The progress bar at the bottom of a race.
function runnerThings(c) {
  var pl = this, f = r3cClamp(pl.dist / pl.goal, 0, 1);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(250, H - 26, 300, 10);
  c.fillStyle = '#ffd84a'; c.fillRect(250, H - 26, 300 * f, 10);
  c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(250, H - 26, 300, 10);
  c.fillStyle = pl.lightText ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.7)';
  c.font = 'bold 14px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText(pl.name + ': ' + Math.round(f * 100) + '%', W / 2, H - 32);
  c.textAlign = 'left';
}

var CHARIOT = runnerPlace(RUNNERS.chariot);
var FLYING = runnerPlace(RUNNERS.fly);
var SAILING = runnerPlace(RUNNERS.sail);
var MINECART = runnerPlace(RUNNERS.cart);
PLACES.push(CHARIOT, FLYING, SAILING, MINECART);

// ---------- 43: sneak past the sleeping giant ----------

var GIANT_DIRS = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
var GIANT_GOAL = { x: 735, y: 105 };

var GIANT_PLACE = {
  id: 'giant', name: 'Sleeping Giant', blurb: 'Tiptoe past a snoring giant.', ground: '#a9cf8a', quiet: true, nostars: true,
  story: 'A giant is having a nap. Zzzz. The golden egg is on the other side of him. When he wakes up, he looks one way. Do not stand where his eyes look! Tiptoe to the egg.',
  wave: {},
  setup: function () {
    this.state = 'sleep'; this.t = 3; this.dir = 0; this.catches = 0; this.say = ''; this.sayT = 0; this.won = false;
    p.x = 60; p.y = 440;
  },
  tick: function (dt) {
    var g = this;
    if (g.won) return true;
    g.t -= dt; g.sayT -= dt;
    // the giant is big: walking into him pushes you out again
    var d = Math.hypot(p.x - 400, p.y - 262);
    if (d < 62 && d > 0) { p.x = 400 + (p.x - 400) / d * 62; p.y = 262 + (p.y - 262) / d * 62; }
    if (g.state === 'sleep') {
      if (g.t <= 0) {
        if (GIANT_RATE <= 0) { g.t = 1; } else {
          var toHero = Math.round(Math.atan2(p.y - 262, p.x - 400) / (Math.PI / 2));
          g.dir = Math.random() < 0.55 ? GIANT_DIRS[((toHero % 4) + 4) % 4] : r3cPick(GIANT_DIRS);
          g.state = 'stir'; g.t = 1.1;
        }
      }
    } else if (g.state === 'stir') {
      if (g.t <= 0) { g.state = 'look'; g.t = 1.5; }
    } else if (g.state === 'look') {
      if (giantSees(g, p)) {
        g.catches += 1;
        g.say = 'Hmm? Who is there?'; g.sayT = 1.6;
        p.x = 60; p.y = 440;
        toast('Oops! He saw you. Back to the start. No harm done!');
        g.state = 'sleep'; g.t = 2.5;
      } else if (g.t <= 0) {
        g.state = 'sleep'; g.t = (2.2 + Math.random() * 1.8) / Math.max(0.3, GIANT_RATE);
      }
    }
    if (Math.hypot(p.x - GIANT_GOAL.x, p.y - GIANT_GOAL.y) < 34) { g.won = true; placeWinScreen(); }
    return true;
  },
  draw: function (c) {
    var g = this;
    c.fillStyle = 'rgba(70,120,60,0.35)';
    for (var i = 0; i < 12; i++) { c.beginPath(); c.arc((i * 97 + 40) % W, (i * 61 + 30) % H, 28, 0, 7); c.fill(); }
    // the cone of what the giant sees
    if (g.state !== 'sleep') {
      var a = g.state === 'look' ? 0.4 : 0.14 + 0.08 * Math.sin(clock * 12);
      c.fillStyle = 'rgba(255,220,60,' + a + ')';
      c.beginPath(); c.moveTo(400, 262); c.arc(400, 262, 370, g.dir - 0.95, g.dir + 0.95); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,200,40,0.7)'; c.lineWidth = 3; c.setLineDash([10, 8]); c.stroke(); c.setLineDash([]);
    }
    drawGiantBody(c, g);
    // the golden egg
    var gl = 0.6 + 0.4 * Math.sin(clock * 5);
    c.fillStyle = 'rgba(255,240,150,' + (0.3 * gl) + ')'; c.beginPath(); c.arc(GIANT_GOAL.x, GIANT_GOAL.y, 34, 0, 7); c.fill();
    c.fillStyle = '#f2c230'; c.beginPath(); c.ellipse(GIANT_GOAL.x, GIANT_GOAL.y, 15, 20, 0, 0, 7); c.fill();
    c.fillStyle = '#fff3b0'; c.beginPath(); c.ellipse(GIANT_GOAL.x - 4, GIANT_GOAL.y - 6, 4, 7, 0, 0, 7); c.fill();
  },
  things: function (c) {
    var g = this;
    var msg = g.state === 'sleep' ? 'Shhh. He is asleep. Tiptoe to the golden egg!' : g.state === 'stir' ? 'He is waking up! Look where he looks!' : 'He is looking! Get out of the yellow!';
    placeNote(c, g, msg);
    if (g.sayT > 0) drawBubble(c, g.say, 400, 172);
  }
};
PLACES.push(GIANT_PLACE);

// Does the giant see this thing right now? It must be inside the yellow cone.
function giantSees(g, h) {
  var d = Math.hypot(h.x - 400, h.y - 262);
  if (d > 370 || d < 40) return false;
  var a = Math.atan2(h.y - 262, h.x - 400);
  return Math.abs(angleDiff(a, g.dir)) < 0.95;
}

// The giant: a big round man in a green jumper. His eyes are shut, or open and looking.
function drawGiantBody(c, g) {
  var x = 400, y = 262, sleep = g.state === 'sleep', breathe = sleep ? Math.sin(clock * 2) * 3 : 0;
  c.fillStyle = '#3f8f5f'; c.beginPath(); c.arc(x, y + 20 + breathe, 62, 0, 7); c.fill();
  c.fillStyle = '#e8b887'; c.beginPath(); c.arc(x, y - 36 + breathe, 38, 0, 7); c.fill();
  c.fillStyle = '#7a4a1e'; c.beginPath(); c.arc(x, y - 52 + breathe, 38, Math.PI, 0); c.fill();
  c.fillStyle = '#d9a070'; c.beginPath(); c.arc(x, y - 30 + breathe, 7, 0, 7); c.fill();
  if (sleep) {
    c.strokeStyle = '#4a2f1a'; c.lineWidth = 3;
    c.beginPath(); c.arc(x - 14, y - 40 + breathe, 7, 0.2, Math.PI - 0.2); c.stroke();
    c.beginPath(); c.arc(x + 14, y - 40 + breathe, 7, 0.2, Math.PI - 0.2); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.font = 'bold 22px Trebuchet MS, sans-serif';
    c.fillText('Z', x + 44, y - 70 - (clock * 20) % 18); c.fillText('z', x + 62, y - 88 - (clock * 20) % 18);
  } else {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 14, y - 40, 9, 0, 7); c.arc(x + 14, y - 40, 9, 0, 7); c.fill();
    c.fillStyle = '#222';
    c.beginPath(); c.arc(x - 14 + Math.cos(g.dir) * 4, y - 40 + Math.sin(g.dir) * 4, 4, 0, 7); c.arc(x + 14 + Math.cos(g.dir) * 4, y - 40 + Math.sin(g.dir) * 4, 4, 0, 7); c.fill();
    if (g.state === 'stir') { c.fillStyle = '#e8334a'; c.font = 'bold 30px Trebuchet MS, sans-serif'; c.fillText('!', x + 40, y - 70); }
  }
  c.strokeStyle = '#4a2f1a'; c.lineWidth = 3;
  c.beginPath(); c.arc(x, y - 20 + breathe, 9, 0.3, Math.PI - 0.3); c.stroke();
}

// ---------- 44: the push-block puzzle room ----------

var ROOM = { x0: 110, y0: 80, x1: 690, y1: 420 };
var BLOCK_START = [{ x: 330, y: 200 }, { x: 470, y: 290 }, { x: 330, y: 330 }];
var BLOCK_PADS = [{ x: 250, y: 150 }, { x: 550, y: 150 }, { x: 400, y: 370 }];

var BLOCK_PLACE = {
  id: 'blocks', name: 'Block Puzzle Room', blurb: 'Push the crates onto the pads.', ground: '#8a8478', quiet: true, nostars: true, lightText: true,
  story: 'A quiet room with three heavy crates and three glowing pads. Walk into a crate to push it. Put one on each pad to open the door! If a crate gets stuck on a wall, the room tidies itself.',
  wave: {},
  setup: function () {
    this.blocks = BLOCK_START.map(function (b) { return { x: b.x, y: b.y, locked: false }; });
    this.stuckT = 0; this.winT = 0; this.won = false;
    p.x = 400; p.y = 250;
  },
  tick: function (dt) {
    var pl = this;
    if (pl.won) return true;
    p.x = r3cClamp(p.x, ROOM.x0 + 14, ROOM.x1 - 14); p.y = r3cClamp(p.y, ROOM.y0 + 14, ROOM.y1 - 14);
    pl.blocks.forEach(function (b) { if (!b.locked) pushBlock(pl, b); });
    // a crate on a pad clicks into place
    pl.blocks.forEach(function (b) {
      if (b.locked) return;
      BLOCK_PADS.forEach(function (pad) {
        var taken = pl.blocks.some(function (o) { return o.locked && o.x === pad.x && o.y === pad.y; });
        if (!taken && Math.hypot(b.x - pad.x, b.y - pad.y) < 16) { b.x = pad.x; b.y = pad.y; b.locked = true; beep(700, 0.12); }
      });
    });
    if (pl.stuckT > 0) {
      pl.stuckT -= dt;
      if (pl.stuckT <= 0) {
        toast('Oops! A crate got stuck. The room tidies itself.');
        pl.blocks.forEach(function (b, i) { if (!b.locked) { b.x = BLOCK_START[i].x; b.y = BLOCK_START[i].y; } });
      }
    }
    if (pl.blocks.every(function (b) { return b.locked; })) {
      pl.winT += dt;
      if (pl.winT > 0.9) { pl.won = true; placeWinScreen(); }
    }
    return true;
  },
  draw: function (c) {
    var pl = this, i, j;
    c.fillStyle = '#5a566e'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#c9c0a8'; c.fillRect(ROOM.x0, ROOM.y0, ROOM.x1 - ROOM.x0, ROOM.y1 - ROOM.y0);
    c.fillStyle = 'rgba(0,0,0,0.07)';
    for (i = 0; i < 15; i++) for (j = 0; j < 9; j++) if ((i + j) % 2 === 0) c.fillRect(ROOM.x0 + i * 40, ROOM.y0 + j * 40 - 0, 40, 40);
    BLOCK_PADS.forEach(function (pad) {
      var on = pl.blocks && pl.blocks.some(function (b) { return b.locked && b.x === pad.x && b.y === pad.y; });
      c.fillStyle = on ? 'rgba(80,220,120,0.5)' : 'rgba(255,220,60,' + (0.3 + 0.2 * Math.sin(clock * 4)) + ')';
      c.fillRect(pad.x - 22, pad.y - 22, 44, 44);
      c.strokeStyle = on ? '#2f9f4f' : '#d9a000'; c.lineWidth = 3; c.strokeRect(pad.x - 22, pad.y - 22, 44, 44);
    });
    if (pl.blocks) pl.blocks.forEach(function (b) {
      c.fillStyle = b.locked ? '#5fbf6f' : '#b5762d'; c.fillRect(b.x - 20, b.y - 20, 40, 40);
      c.strokeStyle = b.locked ? '#2f7f3f' : '#6b4a2b'; c.lineWidth = 3; c.strokeRect(b.x - 20, b.y - 20, 40, 40);
      c.beginPath(); c.moveTo(b.x - 20, b.y - 20); c.lineTo(b.x + 20, b.y + 20); c.moveTo(b.x + 20, b.y - 20); c.lineTo(b.x - 20, b.y + 20); c.stroke();
    });
  },
  things: function (c) {
    var n = this.blocks.filter(function (b) { return b.locked; }).length;
    placeNote(c, this, 'Crates on pads: ' + n + ' of 3');
  }
};
PLACES.push(BLOCK_PLACE);

// Is there room for this crate at this spot?
function blockFree(pl, b, x, y) {
  if (x < ROOM.x0 + 20 || x > ROOM.x1 - 20 || y < ROOM.y0 + 20 || y > ROOM.y1 - 20) return false;
  return !pl.blocks.some(function (o) { return o !== b && Math.abs(o.x - x) < 40 && Math.abs(o.y - y) < 40; });
}

// If the hero bumps a crate, push it one way (or stop the hero if the crate can not move).
function pushBlock(pl, b) {
  var dx = p.x - b.x, dy = p.y - b.y, r = 13;
  var ox = 20 + r - Math.abs(dx), oy = 20 + r - Math.abs(dy);
  if (ox <= 0 || oy <= 0) return;
  var sx = 0, sy = 0, depth;
  if (ox < oy) { sx = dx > 0 ? 1 : -1; depth = ox; } else { sy = dy > 0 ? 1 : -1; depth = oy; }
  var nx = b.x - sx * depth, ny = b.y - sy * depth;
  if (blockFree(pl, b, nx, ny)) {
    b.x = nx; b.y = ny;
    // a crate against a wall can never get away again
    if (nx <= ROOM.x0 + 20.5 || nx >= ROOM.x1 - 20.5 || ny <= ROOM.y0 + 20.5 || ny >= ROOM.y1 - 20.5) { if (pl.stuckT <= 0) pl.stuckT = 1; }
  } else {
    p.x += sx * depth; p.y += sy * depth;
    if (nx < ROOM.x0 + 20 || nx > ROOM.x1 - 20 || ny < ROOM.y0 + 20 || ny > ROOM.y1 - 20) { if (pl.stuckT <= 0) pl.stuckT = 1; }
  }
}

// ---------- 45: the rune memory door ----------

var RUNE_PADS = [{ x: 200, y: 270, col: '#e2572b', tone: 262 }, { x: 480, y: 270, col: '#3f8fe0', tone: 330 },
                 { x: 200, y: 410, col: '#3fae5f', tone: 392 }, { x: 480, y: 410, col: '#f2c230', tone: 523 }];

var RUNE_PLACE = {
  id: 'runes', name: 'Rune Door', blurb: 'Copy the glowing pattern.', ground: '#6b6480', quiet: true, nostars: true, lightText: true,
  story: 'A big stone door with four glowing runes. Watch the runes light up. Then walk onto them in the same order. Get it right three times and the door opens! If you get it wrong, it just shows you again.',
  wave: {},
  setup: function () {
    this.round = 1; this.won = false; this.flash = [0, 0, 0, 0]; this.lock = -1; this.winT = 0;
    startRuneRound(this);
    p.x = 340; p.y = 340;
  },
  tick: function (dt) {
    var pl = this;
    for (var i = 0; i < 4; i++) pl.flash[i] = Math.max(0, pl.flash[i] - dt);
    if (pl.won) { pl.winT -= dt; if (pl.winT <= 0) { pl.won = false; pl.done = true; placeWinScreen(); } return true; }
    if (pl.phase === 'show') {
      pl.t -= dt;
      if (pl.t <= 0) {
        if (pl.lit >= 0) { pl.lit = -1; pl.t = 0.3; }
        else if (pl.step >= pl.seq.length) { pl.phase = 'copy'; pl.at = 0; toast('Your turn! Step on the runes in the same order.'); }
        else { pl.lit = pl.seq[pl.step]; pl.step += 1; pl.t = 0.7; beep(RUNE_PADS[pl.lit].tone, 0.25); }
      }
    } else if (pl.phase === 'copy') {
      for (var k = 0; k < 4; k++) {
        var near = Math.hypot(p.x - RUNE_PADS[k].x, p.y - RUNE_PADS[k].y) < 34;
        if (near && pl.lock !== k) { pl.lock = k; runeStep(pl, k); return true; }
        if (!near && pl.lock === k && Math.hypot(p.x - RUNE_PADS[k].x, p.y - RUNE_PADS[k].y) > 50) pl.lock = -1;
      }
    }
    return true;
  },
  draw: function (c) {
    var pl = this;
    c.fillStyle = '#4a4560'; c.fillRect(650, 230, 120, 200);
    c.fillStyle = pl.won ? '#f2c230' : '#2a2438'; c.fillRect(672, 262, 76, 168);
    c.strokeStyle = '#8f86b0'; c.lineWidth = 4; c.strokeRect(650, 230, 120, 200);
    for (var k = 0; k < 4; k++) {
      var pad = RUNE_PADS[k], on = pl.lit === k || pl.flash[k] > 0;
      c.fillStyle = on ? pad.col : 'rgba(0,0,0,0.3)';
      c.beginPath(); c.arc(pad.x, pad.y, 38, 0, 7); c.fill();
      if (on) { c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.arc(pad.x, pad.y, 52, 0, 7); c.fill(); }
      c.strokeStyle = pad.col; c.lineWidth = 4; c.beginPath(); c.arc(pad.x, pad.y, 38, 0, 7); c.stroke();
      c.fillStyle = on ? '#fff' : pad.col;
      if (k === 0) { c.beginPath(); c.arc(pad.x, pad.y, 13, 0, 7); c.fill(); }
      else if (k === 1) c.fillRect(pad.x - 12, pad.y - 12, 24, 24);
      else if (k === 2) { c.beginPath(); c.moveTo(pad.x, pad.y - 15); c.lineTo(pad.x + 14, pad.y + 11); c.lineTo(pad.x - 14, pad.y + 11); c.fill(); }
      else drawStarShape(c, pad.x, pad.y, 16, on ? '#fff' : pad.col);
    }
  },
  things: function (c) {
    var pl = this;
    var msg = pl.phase === 'show' ? 'Watch the runes...' : 'Your turn! Step on the runes. ' + pl.at + ' of ' + pl.seq.length;
    placeNote(c, pl, 'Round ' + pl.round + ' of 3.   ' + msg);
  }
};
PLACES.push(RUNE_PLACE);

// A new pattern, one longer each round.
function startRuneRound(pl) {
  var len = 2 + pl.round;
  pl.seq = [];
  for (var i = 0; i < len; i++) pl.seq.push(Math.floor(Math.random() * 4));
  runeShowAgain(pl);
}

function runeShowAgain(pl) {
  pl.phase = 'show'; pl.step = 0; pl.t = 1.2; pl.lit = -1; pl.at = 0;
}

// The hero stepped on one rune.
function runeStep(pl, k) {
  pl.flash[k] = 0.4;
  beep(RUNE_PADS[k].tone, 0.2);
  if (k !== pl.seq[pl.at]) { toast('Oops! Watch the runes again.'); runeShowAgain(pl); return; }
  pl.at += 1;
  if (pl.at < pl.seq.length) return;
  if (pl.round >= 3) { pl.won = true; pl.winT = 1.2; toast('The door opens!'); return; }
  pl.round += 1;
  toast('Well done! A longer pattern now.');
  startRuneRound(pl);
}

// ---------- 46: the ten-floor tower ----------

// The monsters on one floor of the tower. Higher floors have more monsters and more kinds.
function towerQueue(f) {
  var kinds = arenaKinds(Math.min(10, f + 1)), list = [];
  var count = Math.min(14, 3 + Math.ceil(f * 1.2));
  for (var i = 0; i < count; i++) list.push(kinds[Math.floor(Math.random() * kinds.length)]);
  if (f % 5 === 0) list.unshift('mini');
  return list;
}

var TOWER = {
  id: 'tower', name: 'The Tall Tower', blurb: 'Ten floors. Each is harder!', ground: '#9a8f86', tower: true, nostars: true,
  story: 'A very tall tower with ten floors. Beat every monster on a floor to go up. Each floor is harder than the last. You get a bit of rest between floors. Reach the top!',
  wave: {},
  setup: function () { this.floor = 1; this.rest = 0; queue = towerQueue(1); },
  tick: function (dt) {
    var pl = this;
    if (queue.length || monsters.length) { pl.rest = 1.2; return true; }
    pl.rest -= dt;
    if (pl.rest > 0) return true;
    if (pl.floor >= 10) { META.towerBest = 10; saveMeta(); award('tower'); placeWinScreen(); pl.rest = 99; return true; }
    pl.floor += 1;
    if (pl.floor > (META.towerBest || 0)) { META.towerBest = pl.floor; saveMeta(); }
    queue = towerQueue(pl.floor);
    if (p.hp < p.maxHp) p.hp += 1;
    p.x = W / 2; p.y = H - 70;
    toast('Floor ' + pl.floor + '!');
    return true;
  },
  draw: function (c) {
    c.fillStyle = 'rgba(0,0,0,0.12)';
    for (var j = 0; j < 8; j++) for (var i = 0; i < 9; i++) c.fillRect(i * 90 + (j % 2) * 45 - 45, j * 64, 86, 60);
    c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(380, 8, 40, 20);
  },
  things: function (c) {
    placeNote(c, this, 'Floor ' + this.floor + ' of 10.   Best floor: ' + Math.max(this.floor, META.towerBest || 0));
  }
};
PLACES.push(TOWER);

// ---------- 47: the hero tournament (three friendly duels in a row) ----------

var TOURNEY = {
  id: 'tourney', name: 'Hero Tournament', blurb: 'Three friendly duels. Win the cup!', ground: '#e8dcb0', custom: true, duel: true, tourney: true, nostars: true,
  story: 'Three rival heroes want to see how good you are. Each duel is friendly: three bonks and you are out. The later heroes are tougher. Win all three and the cup is yours!',
  wave: {},
  setup: function () {
    this.hits = 3; this.over = false;
    var look = rivalLook();
    var m = spawn('rival', 600, 250);
    m.look = look; m.state = 'walk'; m.until = 1;
    m.hp = m.maxHp = Math.ceil(m.hp * (1 + 0.45 * (tourneyRound - 1)));
    m.speed *= 1 + 0.12 * (tourneyRound - 1);
    delete META.book['Rival Hero'];
    this.rival = m; this.foe = look.name;
  },
  tick: function () {
    if (this.over) return true;
    if (monsters.indexOf(this.rival) < 0) { this.over = true; tourneyWon(); }
    return true;
  },
  things: function (c) {
    c.fillStyle = 'rgba(0,0,0,0.65)'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Tournament round ' + tourneyRound + ' of 3 against ' + this.foe + '.  Bonks left: ' + this.hits, W / 2, H - 10);
    c.textAlign = 'left';
  }
};
PLACES.push(TOURNEY);

function tourneyIntro() {
  show([
    el('h2', 'Hero Tournament'),
    el('p', TOURNEY.story),
    row([button('Start the tournament', 'big', function () { tourneyRound = 1; startPlace(TOURNEY); }), button('Back', '', mapScreen)])
  ]);
}

function tourneyWon() {
  var r = tourneyRound;
  p.coins += 5 * r;
  if (r < 3) {
    show([
      el('h2', 'Round ' + r + ' won!'),
      el('p', 'Nice duel against ' + TOURNEY.foe + '! Prize: ' + (5 * r) + ' coins. Next up is a tougher hero.'),
      button('Round ' + (r + 1), 'big', function () { tourneyRound = r + 1; startPlace(TOURNEY); })
    ]);
    return;
  }
  p.coins += 30; p.gems += 2;
  p.placesDone.tourney = true;
  award('tourney');
  diary('Won the hero tournament!');
  tourneyRound = 1;
  show([
    el('h2', 'You won the cup!'),
    el('p', 'All three rival heroes cheer for you. Prize: 45 coins and 2 gems.'),
    button('Back to camp', 'big', startCamp)
  ]);
}

var oldDuelLost3c = duelLost;
duelLost = function () {
  if (place && place.tourney) {
    var r = tourneyRound;
    show([
      el('h2', 'Good try!'),
      el('p', 'You got to round ' + r + '. Nobody was hurt and nothing is lost. Have another go!'),
      row([button('Try round ' + r + ' again', 'big', function () { startPlace(TOURNEY); }), button('Back to camp', '', startCamp)])
    ]);
    return;
  }
  oldDuelLost3c();
};

var oldPlaceIntro3c = placeIntro;
placeIntro = function (pl) {
  if (pl.id === 'tourney') { tourneyIntro(); return; }
  oldPlaceIntro3c(pl);
};

// ---------- 52: the tiny hero in a giant garden ----------

var TINY_PLACE = {
  id: 'tiny', name: 'Giant Garden', blurb: 'You are tiny. Everything is huge!', ground: '#7fc97f', tiny: true,
  story: 'Oh my! You drank a shrinking potion and now you are tiny. The garden is giant. Beetles look like big monsters and the flowers are as tall as houses. Beat the bugs. They are only a bit grumpy.',
  wave: { small: 6, mid: 3, tiny: 6 },
  tick: function () { p.shrink = 1; return false; },
  draw: function (c) {
    var i;
    c.strokeStyle = 'rgba(40,120,50,0.55)'; c.lineWidth = 16; c.lineCap = 'round';
    for (i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 100 + 20, H + 10); c.quadraticCurveTo(i * 100 + 50, H - 150, i * 100 + 20 + (i % 3) * 20, H - 260 - (i % 4) * 40); c.stroke(); }
    c.lineCap = 'butt';
    var cols = ['#ff7fd0', '#ffd84a', '#ffffff'];
    for (i = 0; i < 3; i++) {
      var x = 130 + i * 280, y = 90 + (i % 2) * 40;
      c.fillStyle = 'rgba(255,255,255,0.25)';
      for (var k = 0; k < 8; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * 0.785) * 46, y + Math.sin(k * 0.785) * 46, 32, 18, k * 0.785, 0, 7); c.fill(); }
      c.fillStyle = cols[i]; c.globalAlpha = 0.45; c.beginPath(); c.arc(x, y, 28, 0, 7); c.fill(); c.globalAlpha = 1;
    }
    c.fillStyle = 'rgba(180,60,60,0.35)'; c.beginPath(); c.arc(660, 400, 60, Math.PI, 0); c.fill();
    c.fillRect(648, 400, 24, 70);
  },
  things: function (c) { placeNote(c, this, 'You are tiny. The bugs are giant!'); }
};
PLACES.push(TINY_PLACE);

// ---------- 87: time attack ----------

var TIME_ATTACK = {
  id: 'timeattack', name: 'Time Attack', blurb: 'Beat 22 monsters as fast as you can!', ground: '#ffe9a8',
  story: 'A big clock is ticking. Beat every monster as fast as you can. Your best time is saved. Can you beat it next time?',
  wave: { small: 12, mid: 8, big: 2 }
};
PLACES.push(TIME_ATTACK);

// ---------- 92: the no-hitting challenge ----------

var DODGE_PLACE = {
  id: 'dodge', name: 'Dodge Dance', blurb: 'No hitting! Dodge until the clock ends.', ground: '#f3d6ff', nohit: true, quiet: true, nostars: true,
  story: 'This is a dodging game. Hitting is not allowed here, and powers are asleep. Just dance away from the monsters and the magic balls until the clock runs out. Press the roll key to roll out of the way!',
  wave: {},
  setup: function () { this.time = 40; this.mT = 0.5; this.sT = 3; this.fairy = 12; },
  tick: function (dt) {
    var pl = this;
    pl.time -= dt; pl.mT -= dt; pl.sT -= dt; pl.fairy -= dt;
    if (pl.mT <= 0 && monsters.length < 4) { pl.mT = 2.2; var m = spawn('small'); m.speed *= 0.75; }
    if (pl.sT <= 0) {
      pl.sT = 2.6;
      var side = Math.floor(Math.random() * 4), sx = side === 0 ? 0 : side === 1 ? W : r3cRnd(40, W - 40), sy = side === 2 ? 0 : side === 3 ? H : r3cRnd(40, H - 40);
      var a = Math.atan2(p.y - sy, p.x - sx) + r3cRnd(-0.2, 0.2);
      badShots.push({ x: sx, y: sy, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 9, color: '#ff9fe0' });
    }
    if (pl.fairy <= 0) { pl.fairy = 12; if (p.hp < p.maxHp) { p.hp += 1; toast('A kind fairy gives you a heart!'); } }
    if (pl.time <= 0) { award('dodge'); placeWinScreen(); pl.time = 99; }
    return true;
  },
  draw: function (c) {
    c.fillStyle = 'rgba(255,255,255,0.5)';
    for (var i = 0; i < 6; i++) { c.beginPath(); c.arc(80 + i * 130, 60 + (i % 2) * 380, 24 + (i % 3) * 6, 0, 7); c.fill(); }
  },
  things: function (c) { placeNote(c, this, 'No hitting! Dodge!   Time left: ' + Math.max(0, Math.ceil(this.time))); }
};
PLACES.push(DODGE_PLACE);

// Hitting is not allowed in the dodge game, and the big moves are asleep too.
function nohitSay() {
  if (clock - nohitToldAt > 2) { nohitToldAt = clock; toast('No hitting here! Just dodge!'); }
}

// ---------- 48: seasons at camp ----------

var SEASONS = ['spring', 'summer', 'autumn', 'winter'];
var SEASON_GROUND = { spring: '#9fe08a', summer: '#a6d65a', autumn: '#c9b060', winter: '#e6eef6' };

// Which season is it at camp? It follows the real date, unless you picked one at the weather machine.
function seasonNow() {
  var s = META.season || 'auto';
  if (SEASONS.indexOf(s) >= 0) return s;
  var m = new Date().getMonth();
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

// The grass changes colour with the season.
var oldGroundColour3c = groundColour;
groundColour = function (info) {
  if (inCamp && !inMarket && !inMaze) return SEASON_GROUND[seasonNow()];
  return oldGroundColour3c(info);
};

// Falling petals, sunshine, falling leaves or snow over the camp.
var oldDrawCamp3c = drawCamp;
drawCamp = function () {
  oldDrawCamp3c();
  drawSeasonBits(ctx);
};

function drawSeasonBits(c) {
  var s = seasonNow(), i, x, y, t = clock;
  c.save();
  if (s === 'winter') {
    c.fillStyle = 'rgba(255,255,255,0.9)';
    for (i = 0; i < 36; i++) {
      x = (i * 97 + Math.sin(t * 0.8 + i) * 22 + 800) % W; y = (i * 53 + t * 38 + 500) % H;
      c.beginPath(); c.arc(x, y, 2 + i % 3, 0, 7); c.fill();
    }
  } else if (s === 'spring') {
    for (i = 0; i < 24; i++) {
      x = (i * 71 + Math.sin(t + i) * 30 + 800) % W; y = (i * 47 + t * 26 + 500) % H;
      c.fillStyle = i % 2 ? '#ffb0d8' : '#fff0f6';
      c.beginPath(); c.ellipse(x, y, 5, 3, t + i, 0, 7); c.fill();
    }
    for (i = 0; i < 12; i++) {
      x = (i * 131 + 40) % W; y = 150 + (i * 83) % 320;
      c.fillStyle = ['#ff7fd0', '#ffd84a', '#ffffff'][i % 3]; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill();
      c.fillStyle = '#f2c230'; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill();
    }
  } else if (s === 'summer') {
    c.fillStyle = 'rgba(255,230,80,0.9)'; c.beginPath(); c.arc(560, 44, 20, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,230,80,0.8)'; c.lineWidth = 3;
    for (i = 0; i < 12; i++) {
      var a = i * Math.PI / 6 + t * 0.3;
      c.beginPath(); c.moveTo(560 + Math.cos(a) * 26, 44 + Math.sin(a) * 26); c.lineTo(560 + Math.cos(a) * 36, 44 + Math.sin(a) * 36); c.stroke();
    }
    for (i = 0; i < 3; i++) {
      x = 150 + i * 230 + Math.sin(t * 1.3 + i * 2) * 60; y = 200 + i * 80 + Math.cos(t * 1.7 + i) * 30;
      c.fillStyle = ['#ff9a3a', '#7fd6ff', '#ff7fd0'][i];
      c.beginPath(); c.ellipse(x - 4, y, 5, 3, 0.5 + Math.sin(t * 20) * 0.5, 0, 7); c.ellipse(x + 4, y, 5, 3, -0.5 - Math.sin(t * 20) * 0.5, 0, 7); c.fill();
    }
  } else {
    for (i = 0; i < 22; i++) {
      x = (i * 83 + Math.sin(t * 0.9 + i) * 40 + 800) % W; y = (i * 59 + t * 30 + 500) % H;
      c.fillStyle = ['#e2572b', '#f2a230', '#c9702b', '#d9482b'][i % 4];
      c.save(); c.translate(x, y); c.rotate(t * 1.5 + i);
      c.beginPath(); c.ellipse(0, 0, 6, 3.5, 0, 0, 7); c.fill();
      c.restore();
    }
  }
  c.restore();
}

// ---------- 51: the weather machine (at the Hero Hall) ----------

var WEATHERS = [{ id: 'sun', name: 'Sunny' }, { id: 'rain', name: 'Rainy' }, { id: 'snow', name: 'Snowy' }, { id: 'storm', name: 'Stormy' }, { id: '', name: 'Surprise me' }];

function weatherMachineScreen() {
  ensure3c();
  var now = p.nextWeather || '';
  var wbuttons = WEATHERS.map(function (w) {
    return button(w.name, 'pick' + (now === w.id ? ' on' : ''), function () { p.nextWeather = w.id; weatherMachineScreen(); });
  });
  var sbuttons = [button('Auto', 'pick' + ((META.season || 'auto') === 'auto' ? ' on' : ''), function () { META.season = 'auto'; saveMeta(); weatherMachineScreen(); })];
  SEASONS.forEach(function (s) {
    sbuttons.push(button(s.charAt(0).toUpperCase() + s.slice(1), 'pick' + (META.season === s ? ' on' : ''), function () { META.season = s; saveMeta(); weatherMachineScreen(); }));
  });
  var nowName = now ? now : 'a surprise';
  show([
    el('h2', 'Weather machine'),
    el('p', 'Pick the weather for your next fight. Right now: ' + nowName + '.'),
    row(wbuttons),
    el('p', 'The camp season is ' + seasonNow() + '. It follows the real date, or you can pick one.'),
    row(sbuttons),
    button('Back', 'big', hallScreen)
  ]);
}

// The weather you picked is used in the next fight, then the machine forgets.
function applyNextWeather() {
  if (!p || !p.nextWeather) return;
  weather = p.nextWeather;
  p.nextWeather = '';
  toast('The weather machine made it ' + weather + '!');
}

// ---------- 50: replay a story level ----------

function replayScreen() {
  ensure3c();
  var done = Math.min(level, myth.levels.length);
  var cards = [];
  for (var i = 0; i < done; i++) {
    (function (n) {
      var b = button('Level ' + (n + 1), 'card', function () { startReplay(n); });
      b.appendChild(el('small', myth.levels[n].title + (p.lvStars['L' + n] ? '  (' + p.lvStars['L' + n] + ' of 3 stars)' : '')));
      cards.push(b);
    })(i);
  }
  show([
    el('h2', 'Replay a level'),
    el('p', cards.length ? 'Play a level you already finished. Try to win more stars!' : 'Finish a story level first. Then you can play it again here.'),
    row(cards),
    button('Back', 'big', function () { modesScreen(true); })
  ]);
}

function startReplay(n) {
  replayReal = level;
  level = n;
  startLevel();
}

// A replay is won: a small prize, and back to camp with your story where it was.
function replayDone() {
  var s = starsNow();
  saveStars('L' + level, s);
  p.coins += 8;
  var n = level + 1;
  show([
    el('h2', 'Replay done!'),
    starsLine(s),
    el('p', 'You beat level ' + n + ' again. Prize: 8 coins.'),
    button('Back to camp', 'big', startCamp)
  ]);
}

var oldStartCamp3c = startCamp;
startCamp = function () {
  if (replayReal >= 0) { level = replayReal; replayReal = -1; }
  endDuel2State();
  oldStartCamp3c();
};

// A save in the middle of a replay keeps the real level.
var oldSaveGame3c = saveGame;
saveGame = function () {
  if (replayReal < 0) { oldSaveGame3c(); return; }
  var l = level;
  level = replayReal;
  oldSaveGame3c();
  level = l;
};

var oldDeadScreen3c = deadScreen;
deadScreen = function () {
  oldDeadScreen3c();
  if (replayReal >= 0) screenEl.appendChild(button('Back to camp', '', startCamp));
};

// ---------- 88: three stars ----------

var KIND_WEIGHT = { small: 1, mid: 2, big: 4, mini: 7, boss: 12 };

// How long a fight should take, worked out from the monsters waiting. Also starts counting hits again.
function setPar() {
  ensure3c();
  var w = 0;
  queue.forEach(function (k) { w += KIND_WEIGHT[k] || 3; });
  monsters.forEach(function (m) { w += KIND_WEIGHT[m.kind] || 3; });
  p.par3c = 14 + 3.4 * w;
  p.hits3c = 0;
}

// The three stars: fast, no hits, all the coins.
function starsNow() {
  ensure3c();
  var fast = (p.runT || 0) <= p.par3c;
  var clean = !p.hits3c;
  var coins = !pickups.some(function (it) { return it.type === 'coin'; });
  return { fast: fast, clean: clean, coins: coins, n: (fast ? 1 : 0) + (clean ? 1 : 0) + (coins ? 1 : 0), par: Math.round(p.par3c) };
}

function saveStars(key, s) {
  ensure3c();
  if (s.n > (p.lvStars[key] || 0)) p.lvStars[key] = s.n;
  if (s.n >= 3) award('threestars');
}

// A line for the clear screen: the star picture and what each star means.
function starsLine(s) {
  var words = 'Fast (under ' + s.par + ' seconds): ' + (s.fast ? 'yes' : 'no') + '.  No hits: ' + (s.clean ? 'yes' : 'no') + '.  All coins: ' + (s.coins ? 'yes' : 'no') + '.';
  var t = el('p', words);
  t.style.fontSize = '15px';
  var r = row([starPicture(s.n), t]);
  r.className = 'row starsline';
  return r;
}

function totalStars() {
  ensure3c();
  var n = 0;
  for (var k in p.lvStars) n += p.lvStars[k];
  return n;
}

var oldRewardScreen3c = rewardScreen;
rewardScreen = function () {
  if (replayReal >= 0) { replayDone(); return; }
  var s = starsNow();
  saveStars('L' + level, s);
  oldRewardScreen3c();
  putAfterTitle(starsLine(s));
};

var oldStartRain3c = startRain;
startRain = function () {
  if (replayReal >= 0) { replayDone(); return; }
  var s = starsNow();
  saveStars('L' + level, s);
  oldStartRain3c();
  toast('Stars: ' + s.n + ' of 3');
};

var oldPlaceWinScreen3c = placeWinScreen;
placeWinScreen = function () {
  var pl = place;
  var count = pl && PLACES.indexOf(pl) >= 0 && !pl.nostars && !pl.custom && !pl.mini && !pl.arena;
  var s = count ? starsNow() : null;
  if (s) saveStars('P' + pl.id, s);
  oldPlaceWinScreen3c();
  if (s) putAfterTitle(starsLine(s));
  if (pl && pl.id === 'dodge') screenNote('Not one hit! You are a dancing dodger.');
};

// ---------- 89, 90, 91: nightmare, can't-lose and random mode ----------

var MODE_NAMES = { nightmare: 'Nightmare mode', gentle: 'Gentle mode', random: 'Random mode' };
var MODE_TEXT = {
  nightmare: 'Nightmare mode! The monsters are tougher and faster. It goes a bit dark. Good luck!',
  gentle: 'Gentle mode! Nothing can hurt you here. Just have fun!',
  random: 'Random mode! Every fight gives you a new weapon and new powers.'
};

function nightmareOpen() { return !!(META.badges && META.badges.boss); }

// Starts a new game in one of the modes: you make your hero first, as usual.
function startMode3c(id) {
  pending3c = id;
  mythScreen();
}

var oldNewGame3c = newGame;
newGame = function () {
  var mode = pending3c;
  pending3c = '';
  oldNewGame3c();
  ensure3c();
  p.nightmare = mode === 'nightmare';
  p.gentle = mode === 'gentle';
  p.randomMode = mode === 'random';
  if (mode) putAfterTitle(el('p', MODE_TEXT[mode]));
};

var oldWinScreen3c = winScreen;
winScreen = function (kind) {
  oldWinScreen3c(kind);
  if (p && p.nightmare) { award('nightmare'); screenNote('You beat the game in nightmare mode!'); }
};

// Monsters are tougher in nightmare mode, softer in gentle mode, giant and slow in the garden, and tougher in the tower.
var oldAfterSpawn3c = afterSpawn;
afterSpawn = function (m) {
  oldAfterSpawn3c(m);
  if (!p || m.kind === 'dummy' || m.kind === 'tagger' || m.kind === 'rival') return;
  if (p.nightmare) { m.hp = m.maxHp = Math.ceil(m.hp * 1.7); m.speed *= 1.2; }
  if (p.gentle) { m.hp = m.maxHp = Math.max(1, Math.ceil(m.hp * 0.7)); }
  if (place && place.tiny && m.speed > 0) {
    m.r = Math.round(m.r * 2.2); m.speed *= 0.8; m.hp = m.maxHp = Math.ceil(m.hp * 1.3); m.dmg = Math.min(1, m.dmg);
  }
  if (place && place.tower && place.floor > 1) { m.hp = m.maxHp = Math.ceil(m.hp * (1 + 0.07 * (place.floor - 1))); }
};

// Hurting the hero: nothing at all in gentle mode, and no hurting in a duel between two players.
var oldHurtHero3c = hurtHero;
hurtHero = function (amount) {
  if (!p) { oldHurtHero3c(amount); return; }
  if (place && place.duel2) return;
  if (p.gentle) {
    if (p.hurt <= 0) {
      p.hurt = 0.5;
      if (clock - gentleToldAt > 8) { gentleToldAt = clock; toast('Boing! Nothing can hurt you in gentle mode.'); }
    }
    return;
  }
  var hp0 = p.hp;
  oldHurtHero3c(amount);
  if (p.hp < hp0) p.hits3c = (p.hits3c || 0) + 1;
};

// Random mode: a new weapon and two new powers at the start of every fight.
function pickKit(pl) {
  if (!p || !p.randomMode || RANDOM_RATE <= 0) return;
  if (pl && (pl.mini || pl.duel || pl.duel2)) return;
  var weapons = Object.keys(WEAPONS);
  var powers = shuffle(Object.keys(POWERS).filter(function (id) { return id !== 'mix'; }));
  p.weapon = weapons[Math.floor(Math.random() * weapons.length)];
  p.powers = [powers[0], powers[1]];
  p.cool = {};
  buildPowerBar();
  toast('Random kit: ' + WEAPONS[p.weapon].name + ', ' + powerName(powers[0]) + ' and ' + powerName(powers[1]) + '!');
}

var oldStartLevel3c = startLevel;
startLevel = function () {
  oldStartLevel3c();
  if (!p) return;
  setPar();
  applyNextWeather();
  pickKit(null);
  if (p.nightmare) toast('Nightmare mode: tough monsters!');
};

// ---------- 49, 52 and friends: what happens when a place starts ----------

var oldStartPlace3c = startPlace;
startPlace = function (pl) {
  if (!pl.duel2) endDuel2State();
  oldStartPlace3c(pl);
  if (!p) return;
  ensure3c();
  setPar();
  if (pl.quiet) { rocks = []; pages3b = []; lockBoxes = []; vRescue = null; furniture = []; }
  if (pl.tourney || pl.duel2 || pl.nohit) { allies = []; pet = null; }
  if (pl.team) addTeamFriends();
  applyNextWeather();
  pickKit(pl);
  if (STATUE_RATE > 0 && !pl.runner && statueMissing(pl)) placeStatue(pl);
};

var oldClearArena3c = clearArena;
clearArena = function () {
  oldClearArena3c();
  statue3c = null;
  if (p) ensure3c();
  if (p && p2 && !duel2Temp) { p2.maxHp = p.maxHp; p2.hp = p2.maxHp; p2.down = false; p2.hurtT = 0; p2.revive = 0; }
};

// Things that must be looked at every moment while playing.
var oldUpdateExtras3c = updateExtras;
updateExtras = function (dt) {
  oldUpdateExtras3c(dt);
  if (!p) return;
  tickStatue();
  tickTwo(dt);
  if (p.gentle && p.hp < p.maxHp) p.hp = p.maxHp;
};

// Under the monsters: the golden statue.
var oldDrawRound3bFloor3c = drawRound3bFloor;
drawRound3bFloor = function () {
  oldDrawRound3bFloor3c();
  if (gameOn()) drawStatue3c();
};

// On top of the play area: the nightmare shadow and the hearts of a duel.
var oldDrawPlaceTop3c = drawPlaceTop;
drawPlaceTop = function () {
  oldDrawPlaceTop3c();
  if (!p || !gameOn()) return;
  var c = ctx;
  if (p.nightmare && !inMaze) {
    var g = c.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 520);
    g.addColorStop(0, 'rgba(40,0,70,0)');
    g.addColorStop(1, 'rgba(40,0,70,0.4)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  if (place && place.duel2) {
    drawSmallHearts(c, p.x, p.y - 56, place.hp1, 3, '#f23a4a');
    if (p2) drawSmallHearts(c, p2.x, p2.y - 56, place.hp2, 3, '#3f8fe0');
  }
};

// Weapons and powers are asleep in the dodge game.
var oldUsePower3c = usePower;
usePower = function (i) {
  if (place && place.nohit) { nohitSay(); return; }
  oldUsePower3c(i);
};
var oldExtraKey3c = extraKey;
extraKey = function (code) {
  if (place && place.nohit && (code === 'KeyX' || code === 'KeyV' || code === 'KeyG')) { nohitSay(); return; }
  oldExtraKey3c(code);
};

// ---------- 86: team survival with your camp friends ----------

var TEAM = {
  id: 'team', name: 'Team survival', blurb: '', ground: '#bfe6a8', custom: true, team: true, nostars: true, wave: {},
  story: 'All five of your camp friends come to fight with you! Monsters keep coming in waves. How many can your team beat?',
  setup: function () { this.waveN = 0; this.score = 0; this.rest = 1.5; },
  tick: function (dt) {
    if (queue.length || monsters.length) { this.rest = 2; return true; }
    this.rest -= dt;
    if (this.rest <= 0) nextTeamWave(this);
    return true;
  },
  draw: function (c) {
    c.fillStyle = 'rgba(255,255,255,0.35)';
    for (var i = 0; i < 7; i++) { c.beginPath(); c.arc((i * 131 + 60) % W, (i * 83 + 70) % H, 26, 0, 7); c.fill(); }
  },
  things: function (c) {
    placeNote(c, this, 'Wave ' + this.waveN + '   Beaten: ' + this.score + '   Best: ' + Math.max(this.score, META.teamBest || 0) + '   Friends: 5');
  }
};

// All five friends join in (they are not spies today).
function addTeamFriends() {
  allies = [];
  FRIEND_LOOKS.forEach(function (look, i) {
    allies.push({ type: 'friend', look: look, lazy: false, x: p.x + (i - 2) * 38, y: p.y + 45, cool: 0, life: 99999 });
  });
  if (p.buddy) allies.push({ type: p.buddy, x: p.x - 40, y: p.y, cool: 0, life: 99999 });
}

function nextTeamWave(pl) {
  pl.waveN += 1;
  var n = pl.waveN, kinds = arenaKinds(n);
  var count = Math.min(22, 5 + n * 2);
  queue = [];
  for (var i = 0; i < count; i++) queue.push(kinds[Math.floor(Math.random() * kinds.length)]);
  if (n % 4 === 0) queue.unshift('mini');
  toast('Wave ' + n + '!');
  if (n % 2 === 0) pickups.push({ x: 200 + Math.random() * 400, y: 150 + Math.random() * 200 });    // a heart
}

var oldBeatMonster3c = beatMonster;
beatMonster = function (m) {
  oldBeatMonster3c(m);
  if (place && place.team) place.score += 1;
};

function teamOver() {
  var score = place.score, best = META.teamBest || 0, fresh = score > best;
  if (fresh) { META.teamBest = score; saveMeta(); }
  if (score >= 20) award('teamwork');
  diary('Team survival: we beat ' + score + ' monsters.');
  show([
    el('h2', 'Team survival over!'),
    el('p', 'You and your friends beat ' + score + ' monsters.'),
    el('p', fresh ? 'That is your best team score ever!' : 'Your best team score is ' + best + '.'),
    row([button('Try again', 'big', function () { startPlace(TEAM); }), button('Back to camp', '', startCamp)])
  ]);
}

var oldPlaceLostScreen3c = placeLostScreen;
placeLostScreen = function () {
  if (place && place.team) { teamOver(); return; }
  oldPlaceLostScreen3c();
};

// ---------- 83: the two-player duel ----------

var DUEL2 = {
  id: 'duel2', name: 'Two-player duel', blurb: '', ground: '#dcebb0', custom: true, duel2: true, quiet: true, nostars: true, wave: {},
  story: 'Player 1 uses WASD to move and Space to hit. Player 2 uses the arrow keys to move and Enter to hit. Each of you has three hearts. Hit the other one!',
  setup: function () {
    this.hp1 = 3; this.hp2 = 3; this.over = false;
    p.x = 160; p.y = 250; p.facing = 0; p.dHurt = 0;
    p2.x = 640; p2.y = 250; p2.facing = Math.PI; p2.lost = false; p2.dHurt = 0;
  },
  tick: function (dt) {
    p.dHurt = Math.max(0, (p.dHurt || 0) - dt);
    p2.dHurt = Math.max(0, (p2.dHurt || 0) - dt);
    return true;
  },
  draw: function (c) {
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.fillRect(W / 2 - 3, 40, 6, H - 80);
    c.strokeStyle = 'rgba(0,0,0,0.15)'; c.lineWidth = 4; c.beginPath(); c.arc(W / 2, H / 2, 70, 0, 7); c.stroke();
  },
  things: function (c) { placeNote(c, this, 'Player 1 (red hearts): WASD and Space.   Player 2 (blue hearts): arrows and Enter.'); }
};

// Starts a duel. If it was a one-player game, the second player is borrowed for now.
function startDuel2() {
  if (!duel2Temp) { duel2Temp = true; duel2Was = twoP; }
  twoP = true;
  if (!p2) p2 = makeHeroTwo();
  startPlace(DUEL2);
}

// Gives the second player back (and goes back to one player if the duel borrowed it).
function endDuel2State() {
  if (!duel2Temp) return;
  duel2Temp = false;
  twoP = duel2Was;
  if (!duel2Was) p2 = null;
}

// A swing in the duel: if the other hero is close and in front, they lose a heart.
function duelSwing(h) {
  if (h.swingCool > 0 || place.over) return;
  h.swing = 0.2; h.swingCool = 0.5;
  var o = h === p ? p2 : p;
  var d = dist(h, o), a = Math.atan2(o.y - h.y, o.x - h.x);
  effects.push({ type: 'ring', x: h.x + Math.cos(h.facing) * 34, y: h.y + Math.sin(h.facing) * 34, r: 6, max: 30, life: 0.2, color: '#ffffff' });
  if (d > 78 || (Math.abs(angleDiff(a, h.facing)) > 1.3 && d > 30) || (o.dHurt || 0) > 0) return;
  o.dHurt = 0.9;
  o.x += Math.cos(a) * 40; o.y += Math.sin(a) * 40; keepInside(o);
  beep(300, 0.1);
  if (h === p) place.hp2 -= 1; else place.hp1 -= 1;
  if (place.hp1 <= 0 || place.hp2 <= 0) {
    place.over = true;
    duel2Over(place.hp1 <= 0 ? 'Player 2' : 'Player 1');
  }
}

function duel2Over(who) {
  show([
    el('h2', who + ' wins the duel!'),
    el('p', 'What a duel! Nobody was really hurt. Shake hands and go again?'),
    row([button('Duel again', 'big', startDuel2), button('Back to camp', '', startCamp)])
  ]);
}

var oldSwingSword3c = swingSword;
swingSword = function (h) {
  if (place && place.duel2) { duelSwing(h); return; }
  if (place && place.nohit) { nohitSay(); return; }
  if (h === p2 && p2.down) return;
  oldSwingSword3c(h);
};

// A row of little hearts above a hero's head.
function drawSmallHearts(c, x, y, n, max, color) {
  var w = 13, left = x - (max - 1) * w / 2;
  for (var i = 0; i < max; i++) {
    c.save();
    c.translate(left + i * w, y); c.scale(0.5, 0.5);
    c.fillStyle = i < n ? color : 'rgba(0,0,0,0.3)';
    c.beginPath();
    c.moveTo(0, 6); c.bezierCurveTo(-14, -4, -6, -14, 0, -5); c.bezierCurveTo(6, -14, 14, -4, 0, 6); c.fill();
    c.restore();
  }
}

// ---------- 84: player 2 has their own hearts and can be helped back up ----------

var oldMakeHeroTwo3c = makeHeroTwo;
makeHeroTwo = function () {
  var h = oldMakeHeroTwo3c();
  if (META.p2look) for (var k in META.p2look) h.look[k] = META.p2look[k];
  h.maxHp = p ? p.maxHp : 5; h.hp = h.maxHp; h.down = false; h.hurtT = 0; h.revive = 0; h.dHurt = 0;
  return h;
};

// Monsters that are down can not be chased: only the heroes still standing count.
heroes = function () { return p2 && !p2.down ? [p, p2] : [p]; };

// A monster touching player 2 hurts player 2, not player 1.
var oldTouchHero3c = touchHero;
touchHero = function (m, tgt) {
  if (!p2 || tgt.kind || m.charm > 0 || m.chicken > 0 || m.dmg <= 0 || p.invis > 0 || (place && place.duel2)) { oldTouchHero3c(m, tgt); return; }
  var sz = heroSize();
  var nearOne = dist(m, p) < m.r + sz, nearTwo = !p2.down && dist(m, p2) < m.r + sz;
  if (nearOne) oldTouchHero3c(m, tgt);
  if (nearTwo && !nearOne) hurtTwo(m.dmg);
  else if (nearTwo && p.giant <= 0) hurtTwo(m.dmg);
};

function hurtTwo(n) {
  if (!p2 || p2.down || p2.hurtT > 0 || p.gentle || p2.shield > 0) return;
  p2.hp -= n; p2.hurtT = 1;
  shake = 0.15;
  if (p2.hp <= 0) {
    p2.hp = 0; p2.down = true; p2.revive = 0;
    toast('Player 2 is down! Stand next to them to help them up.');
  }
}

// Every moment: the hurt timers, and helping player 2 up.
function tickTwo(dt) {
  if (!p2 || (place && place.duel2)) return;
  p2.hurtT = Math.max(0, (p2.hurtT || 0) - dt);
  if (!p2.down) return;
  if (dist(p, p2) < 60) p2.revive += dt; else p2.revive = Math.max(0, p2.revive - dt);
  if (p2.revive >= 1.5) {
    p2.down = false; p2.hp = Math.min(2, p2.maxHp); p2.revive = 0; p2.hurtT = 1.5;
    toast('Player 2 is back on their feet!');
  }
}

var oldMoveHeroTwo3c = moveHeroTwo;
moveHeroTwo = function (dt) {
  if (p2.down && !p2.lost) return;
  oldMoveHeroTwo3c(dt);
};

// Player 2: hearts over the head, and lying down with a "Help!" when knocked out.
var oldDrawOne3c = drawOne;
drawOne = function (h, look, main) {
  if (main || h !== p2 || (place && place.duel2)) { oldDrawOne3c(h, look, main); return; }
  var c = ctx;
  if (p2.down) {
    c.save();
    c.globalAlpha = 0.55;
    c.translate(h.x, h.y); c.rotate(1.4); c.translate(-h.x, -h.y);
    oldDrawOne3c(h, look, main);
    c.restore();
    drawBubble(c, 'Help me up!', h.x, h.y - 40);
    if (p2.revive > 0) {
      c.strokeStyle = '#4adf5a'; c.lineWidth = 5;
      c.beginPath(); c.arc(h.x, h.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p2.revive / 1.5)); c.stroke();
    }
    return;
  }
  if (p2.hurtT > 0 && Math.floor(clock * 12) % 2 === 0) { drawSmallHearts(c, h.x, h.y - 50, p2.hp, p2.maxHp, '#3f8fe0'); return; }
  oldDrawOne3c(h, look, main);
  if (!inCamp && !inSecret) drawSmallHearts(c, h.x, h.y - 50, p2.hp, p2.maxHp, '#3f8fe0');
};

// ---------- 85: player 2 picks their own looks ----------

var P2_HATS = HATS.concat(MORE_HATS);

function p2LooksScreen(back) {
  var look = { skin: SKINS[3], hair: HAIRS[5], shirt: SHIRTS[2], style: 'Spiky', hat: 'Cap', cape: '' };
  if (META.p2look) for (var k in META.p2look) look[k] = META.p2look[k];
  var pv = document.createElement('canvas');
  pv.width = 140; pv.height = 170;
  var pc = pv.getContext('2d');
  function redraw() {
    pc.clearRect(0, 0, 140, 170);
    drawHero(pc, 70, 110, look, -0.6, 0, 2.3, 0, 'sword');
    META.p2look = { skin: look.skin, hair: look.hair, shirt: look.shirt, style: look.style, hat: look.hat, cape: look.cape };
    if (p2) for (var f in META.p2look) p2.look[f] = META.p2look[f];
    saveMeta();
  }
  function swatchRow(name, list, field) {
    var buttons = list.map(function (col) {
      var b = el('button', '', 'swatch' + (look[field] === col ? ' on' : ''));
      b.style.background = col || '#555';
      b.addEventListener('click', function () {
        look[field] = col;
        buttons.forEach(function (x) { x.className = 'swatch'; });
        b.className = 'swatch on';
        redraw();
      });
      return b;
    });
    return row([el('label', name)].concat(buttons));
  }
  var hatName = el('span', look.hat || 'None');
  hatName.style.cssText = 'display:inline-block;min-width:110px;text-align:center;font-weight:bold';
  function stepHat(by) {
    var at = P2_HATS.indexOf(look.hat);
    at = (at + by + P2_HATS.length) % P2_HATS.length;
    look.hat = P2_HATS[at]; hatName.textContent = look.hat; redraw();
  }
  var styleButtons = STYLES.map(function (s) {
    var b = button(s, 'pick' + (look.style === s ? ' on' : ''), function () {
      look.style = s;
      styleButtons.forEach(function (x) { x.className = 'pick'; });
      b.className = 'pick on';
      redraw();
    });
    return b;
  });
  var choices = el('div', '', 'col');
  [swatchRow('Skin', SKINS, 'skin'), swatchRow('Hair', HAIRS, 'hair'), swatchRow('Shirt', SHIRTS, 'shirt'),
   swatchRow('Cape', CAPES, 'cape'), row([el('label', 'Style')].concat(styleButtons)),
   row([el('label', 'Hat'), button('<', 'pick', function () { stepHat(-1); }), hatName, button('>', 'pick', function () { stepHat(1); })])
  ].forEach(function (r) { choices.appendChild(r); });
  var both = row([pv, choices]);
  both.style.flexWrap = 'nowrap';
  show([el('h2', 'Player 2 looks'), both, button('Done', 'big', back || function () { modesScreen(!!(p && myth && level >= 0 && gameOn())); })]);
  redraw();
}

// ---------- the "More modes" page ----------

// A button that looks like a card: a title and a line of words.
function modeCard(title, help, fn, grey) {
  var b = button(title, 'card', fn);
  b.appendChild(el('small', help));
  if (grey) b.style.background = '#5a566e';
  return b;
}

// Pops up a short page about a place or mode before it starts.
function modeIntro(pl, back, goFn) {
  show([
    el('h2', pl.name),
    el('p', pl.story),
    row([button('Go!', 'big', goFn || function () { startPlace(pl); }), button('Back', '', back)])
  ]);
}

// inGame is true when opened from the Hero Hall, and false from the title screen.
function modesScreen(inGame) {
  ensure3c();
  var cards;
  if (inGame && p) {
    cards = [
      modeCard('Two-player duel', 'Two people, one keyboard. Hit each other!', function () { modeIntro(DUEL2, function () { modesScreen(true); }, startDuel2); }),
      modeCard('Team survival', 'You and all your camp friends. Waves!', function () { modeIntro(TEAM, function () { modesScreen(true); }); }),
      modeCard('Replay a level', 'Play a finished level again for more stars.', replayScreen),
      modeCard('Player 2 looks', 'Pick looks for the second player.', function () { p2LooksScreen(function () { modesScreen(true); }); })
    ];
    show([
      el('h2', 'More modes'),
      row(cards),
      el('p', 'Stars won so far: ' + totalStars() + '.   Golden statues: ' + statueCount() + ' of ' + PLACES.length + '.'),
      button('Back', 'big', hallScreen)
    ]);
    return;
  }
  cards = [
    modeCard(nightmareOpen() ? 'Nightmare mode' : 'Nightmare (locked)', nightmareOpen() ? 'Tougher, faster monsters. For brave heroes.' : 'Beat the game to open it.', function () {
      if (nightmareOpen()) startMode3c('nightmare');
    }, !nightmareOpen()),
    modeCard('Gentle mode', 'You can not lose. Nothing hurts you.', function () { startMode3c('gentle'); }),
    modeCard('Random mode', 'A new weapon and powers every fight.', function () { startMode3c('random'); }),
    modeCard('Player 2 looks', 'Pick looks for the second player.', function () { p2LooksScreen(function () { modesScreen(false); }); })
  ];
  show([
    el('h2', 'More modes'),
    row(cards),
    el('p', 'Pick a mode, then make your hero as usual.'),
    button('Back', 'big', titleScreen)
  ]);
}

// The Hero Hall gets three more cards.
HALL_ITEMS.push({ name: 'More modes', help: 'Duels, teams and replays.', open: function () { modesScreen(true); } });
HALL_ITEMS.push({ name: 'Weather machine', help: 'Pick weather and season.', open: weatherMachineScreen });
HALL_ITEMS.push({ name: 'Golden statues', help: 'One hides in every place.', open: function () { statueScreen(hallScreen); } });

// The title screen gets one "More modes" button.
var oldTitleScreen3c = titleScreen;
titleScreen = function () {
  pending3c = '';
  endDuel2State();
  oldTitleScreen3c();
  screenEl.appendChild(row([button('More modes', '', function () { modesScreen(false); })]));
};
