// round4c.js: round 4, ideas 46 to 70 (world and mini-games).
// New places on the world map: a dungeon with a shop room, a snowball fight, a ball game, a fog maze,
// a friendly ghost ship, the moon, a vine jungle, a wind-up toy land, a bubble city, a lava climb
// and a mix-up portal.
// The mini-games and camp hobbies all live behind ONE door: the "Games and hobbies" card in the Hero Hall.
// Ideas that already existed in some form are built again as a close new variation:
//   fishing (the Fun fair has a tap-the-fish game; this one is cast-and-wait), memory cards (monster faces),
//   bonk-a-mole (friendly bunnies you must not bonk), archery (a moving crosshair), pet race (tap to run).
// This file wraps old functions the same way round3a.js and round4b.js do:
// keep the old one, call it, then add a bit.

// ---------- switches for the tests (set to 0 and the random things never happen) ----------

var DUNGEON_RATE = 1;   // 1 is normal. 0 means no extra random monsters in the dungeon rooms (idea 46)
var OPP4C_RATE = 1;     // 1 is normal. 0 means the snowball and ball game opponents stand still (ideas 54, 55)
var GHOST_RATE = 1;     // 1 is normal. 0 means the ghosts on the ghost ship play no pranks (idea 64)
var AIR_RATE = 1;       // 1 is normal. 0 means the air never runs out in the bubble city (idea 68)
var LAVA_RATE = 1;      // 1 is normal. 0 means the lava does not rise and no sparks fly (idea 69)
var WILD4C_RATE = 1;    // 1 is normal. 0 means no random tangles, mud puffs or moon bounces (ideas 65, 66)
var RARE_RATE = 1;      // 1 is normal. 0 means no rare fish, bugs or golden balloons (ideas 48, 51, 61)

// ---------- things this file remembers ----------

// New hero fields live in one box called p.r4c, so old saves just get a fresh box.
function makeR4c() {
  return { v4c: 1, fish: {}, fossils: {}, bugs: {}, dishes: {}, honey: 0, boost: '', plays: {}, hides: 0, honeyCool: 0 };
}

// Fills in any gaps (old saves have no p.r4c at all).
function ensure4c() {
  if (!p) return;
  if (p.r4c && p.r4c.v4c === 1) return;
  if (!p.r4c || typeof p.r4c !== 'object') p.r4c = makeR4c();
  var d = makeR4c();
  for (var k in d) if (p.r4c[k] === undefined || typeof p.r4c[k] !== typeof d[k]) p.r4c[k] = d[k];
  p.r4c.v4c = 1;
}

var oldMoreHeroStuff4c = moreHeroStuff;
moreHeroStuff = function (h) {
  oldMoreHeroStuff4c(h);
  h.r4c = makeR4c();
};

BADGES.push({ id: 'hobbyist', name: 'Hobby Hero', how: 'Try ten different games and hobbies.' });
BADGES.push({ id: 'angler', name: 'Fish Friend', how: 'Catch six kinds of fish.' });
BADGES.push({ id: 'bugbook', name: 'Bug Buddy', how: 'Find six kinds of bug.' });
BADGES.push({ id: 'bones', name: 'Bone Builder', how: 'Dig up a whole fossil.' });
BADGES.push({ id: 'dungeon', name: 'Dungeon Explorer', how: 'Get through the dungeon.' });

function r4cRnd(a, b) { return a + Math.random() * (b - a); }
function r4cPick(list) { return list[Math.floor(Math.random() * list.length)]; }
function r4cClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function r4cCount(obj) { return Object.keys(obj).filter(function (k) { return obj[k]; }).length; }

// Picks one thing from a list of { w: weight }. A rare thing has the flag "rare" and is switched by RARE_RATE.
function weightedPick4c(list) {
  var total = 0, i, w;
  for (i = 0; i < list.length; i++) { w = list[i].w * (list[i].rare ? RARE_RATE : 1); total += w; }
  var roll = Math.random() * total;
  for (i = 0; i < list.length; i++) {
    w = list[i].w * (list[i].rare ? RARE_RATE : 1);
    if (roll < w) return list[i];
    roll -= w;
  }
  return list[0];
}

// ---------- the door: ONE card in the Hero Hall, and the menu behind it ----------

var hobbyPage4c = 0;

// Counts a game as "tried". Ten different ones gives a badge.
function played4c(id) {
  ensure4c();
  p.r4c.plays[id] = (p.r4c.plays[id] || 0) + 1;
  if (r4cCount(p.r4c.plays) >= 10) award('hobbyist');
}

var HOBBIES = [
  { id: 'fish', name: 'Fishing pond', help: 'Cast, wait, then tap fast!', open: function () { fishIntro4c(); } },
  { id: 'tank', name: 'Fish tank', help: 'See the fish you caught.', open: function () { tankScreen4c(); } },
  { id: 'dig', name: 'Fossil dig', help: 'Dig for bones. Build a dinosaur!', open: function () { digIntro4c(); } },
  { id: 'bugs', name: 'Bug net', help: 'Catch bugs. Fill the bug book.', open: function () { bugIntro4c(); } },
  { id: 'cook', name: 'Cooking pot', help: 'Pick three foods. Make a dish.', open: function () { cookScreen4c(); } },
  { id: 'hive', name: 'Beehive', help: 'Catch honey. Honey heals!', open: function () { hiveIntro4c(); } },
  { id: 'hide', name: 'Hide and seek', help: 'Find your hiding friends.', open: function () { hideIntro4c(); } },
  { id: 'dance', name: 'Dance-off', help: 'Press the arrows in time.', open: function () { danceIntro4c(); } },
  { id: 'cards', name: 'Monster cards', help: 'Find the matching monsters.', open: function () { cardsIntro4c(); } },
  { id: 'bonk', name: 'Bonk-a-mole', help: 'Bonk moles. Not the bunnies!', open: function () { bonkIntro4c(); } },
  { id: 'arrow', name: 'Archery', help: 'Shoot when the cross is right.', open: function () { archIntro4c(); } },
  { id: 'balloon', name: 'Balloon pop', help: 'Pop the floating balloons.', open: function () { balloonIntro4c(); } },
  { id: 'petrace', name: 'Pet race', help: 'Tap fast to make your pet run.', open: function () { petRaceIntro4c(); } }
];

// The menu page: eight cards at a time, like the world map.
function hobbyMenu4c(page) {
  stopMini();
  ensure4c();
  var per = 8, pages = Math.ceil(HOBBIES.length / per);
  if (typeof page !== 'number') page = hobbyPage4c;
  page = r4cClamp(page, 0, pages - 1);
  hobbyPage4c = page;
  var cards = HOBBIES.slice(page * per, page * per + per).map(function (it) {
    var b = button(it.name, 'card', it.open);
    b.appendChild(el('small', it.help));
    return b;
  });
  var pager = [];
  if (page > 0) pager.push(button('< Back a page', '', function () { hobbyMenu4c(page - 1); }));
  pager.push(el('label', 'Page ' + (page + 1) + ' of ' + pages));
  if (page < pages - 1) pager.push(button('More games >', '', function () { hobbyMenu4c(page + 1); }));
  show([
    el('h2', 'Games and hobbies'),
    row(cards),
    row(pager),
    row([button('Back to the Hall', '', hallScreen)])
  ]);
}

HALL_ITEMS.push({ name: 'Games and hobbies', help: 'Fishing, bugs, cooking, games and more.', open: function () { hobbyMenu4c(); } });

// The first screen of a game: the rule, a Play button and maybe extra buttons.
function intro4c(title, rule, play, extras) {
  stopMini();
  var buttons = [button('Play!', 'big', play)];
  (extras || []).forEach(function (x) { buttons.push(button(x[0], '', x[1])); });
  buttons.push(button('Back', '', hobbyMenu4c));
  show([el('h2', title), el('p', rule), row(buttons)]);
}

// The last screen: pays the prize and offers another go.
function result4c(id, title, text, coins, again) {
  stopMini();
  played4c(id);
  p.coins += coins;
  bump('coins', coins);
  if (p.coins >= 100) award('rich');
  if (coins > 0) diary('Won ' + coins + ' coins at ' + title + '.');
  show([
    el('h2', title),
    el('p', text),
    el('p', coins > 0 ? 'Prize: ' + coins + ' coins! ' + purse() : 'No prize this time. Have another go!'),
    row([button('Play again', 'big', again), button('Back to games', '', hobbyMenu4c)])
  ]);
}

// A game screen: a title, the canvas and a Stop button.
function playScreen4c(title, cv, game) {
  show([el('h2', title), cv, row([button('Stop', '', hobbyMenu4c)])]);
  startMini(cv, game);
}

// A little burst of dots.
function confetti4c(g, x, y, n) {
  g.bits = g.bits || [];
  for (var i = 0; i < n; i++) g.bits.push({ x: x, y: y, vx: r4cRnd(-90, 90), vy: r4cRnd(-110, 20), life: 0.6, c: r4cPick(['#ffd84a', '#e2572b', '#3f8fe0', '#3fae5f', '#e05fb5']) });
}
function stepBits4c(g, dt) {
  if (!g.bits) return;
  g.bits = g.bits.filter(function (b) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 200 * dt; return b.life > 0; });
}
function drawBits4c(g, c) {
  (g.bits || []).forEach(function (b) { c.fillStyle = b.c; c.fillRect(b.x, b.y, 4, 4); });
}

// ---------- 48: fishing, cast and wait ----------

var FISH4C = [
  { id: 'minnow', name: 'Minnow', color: '#9fd0e8', coins: 1, w: 30 },
  { id: 'perch', name: 'Green Perch', color: '#7fbf5f', coins: 1, w: 25 },
  { id: 'trout', name: 'Speckled Trout', color: '#e8a070', coins: 2, w: 18 },
  { id: 'goldfish', name: 'Goldfish', color: '#ffb03a', coins: 2, w: 12 },
  { id: 'seahorse', name: 'Sea Horse', color: '#e05fb5', coins: 3, w: 6, rare: true },
  { id: 'starfish', name: 'Star Fish', color: '#ff6a4a', coins: 3, w: 5, rare: true },
  { id: 'rainbow', name: 'Rainbow Fish', color: 'rainbow', coins: 5, w: 3, rare: true },
  { id: 'carp', name: 'Golden Carp', color: '#ffd84a', coins: 6, w: 2, rare: true }
];
var BOOT4C = { id: 'boot', name: 'an old boot', color: '#7a5a3a', coins: 0, w: 8 };

function fishInfo4c(id) { return FISH4C.filter(function (f) { return f.id === id; })[0]; }

// A fish seen from the side. "rainbow" fish change colour.
function drawFish4c(c, x, y, s, color, dir) {
  var col = color === 'rainbow' ? 'hsl(' + Math.round((clock * 120 + x) % 360) + ',80%,60%)' : color;
  c.fillStyle = col;
  c.beginPath(); c.ellipse(x, y, 14 * s, 8 * s, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(x - dir * 11 * s, y); c.lineTo(x - dir * 22 * s, y - 8 * s); c.lineTo(x - dir * 22 * s, y + 8 * s); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x + dir * 7 * s, y - 2 * s, 2.6 * s, 0, 7); c.fill();
  c.fillStyle = '#222'; c.beginPath(); c.arc(x + dir * 8 * s, y - 2 * s, 1.3 * s, 0, 7); c.fill();
}

function fishIntro4c() {
  intro4c('Fishing pond', 'Tap the water to cast. Wait for the float to bob. Tap again FAST to catch the fish! You have 6 casts.', playFish4c, [['Fish tank', tankScreen4c]]);
}

function playFish4c() {
  var cv = gameCanvas();
  var g = { phase: 'ready', t: 0, casts: 6, score: 0, got: [], msg: 'Tap the water to cast!', fish: null, x: 240, y: 150 };
  g.step = function (dt) {
    g.t -= dt;
    stepBits4c(g, dt);
    if (g.phase === 'wait' && g.t <= 0) { g.phase = 'bite'; g.t = 1.1; g.fish = Math.random() < 0.12 ? BOOT4C : weightedPick4c(FISH4C); beep(500, 0.08); }
    else if (g.phase === 'bite' && g.t <= 0) { g.msg = 'It got away!'; g.phase = 'show'; g.t = 0.9; g.fish = null; }
    else if (g.phase === 'show' && g.t <= 0) {
      if (g.casts <= 0) { g.phase = 'done'; finishFish4c(g); } else { g.phase = 'ready'; g.msg = 'Tap the water to cast!'; }
    }
  };
  g.click = function (x, y) {
    if (g.phase === 'ready') {
      g.x = r4cClamp(x, 40, 440); g.y = r4cClamp(y, 90, 230);
      g.casts -= 1; g.phase = 'wait'; g.t = r4cRnd(1, 3); g.msg = 'Wait for the float to bob...';
    } else if (g.phase === 'wait') {
      g.msg = 'Too soon! The fish swam off.'; g.phase = 'show'; g.t = 0.9;
    } else if (g.phase === 'bite') {
      var f = g.fish;
      g.phase = 'show'; g.t = 1.2; g.caught = f;
      if (f.id === 'boot') { g.msg = 'You caught an old boot! Hee hee.'; return; }
      ensure4c();
      p.r4c.fish[f.id] = (p.r4c.fish[f.id] || 0) + 1;
      g.score += f.coins; g.got.push(f.id);
      g.msg = 'You caught a ' + f.name + '! +' + f.coins;
      confetti4c(g, g.x, g.y, 10); beep(800, 0.1);
      if (r4cCount(p.r4c.fish) >= 6) award('angler');
    }
  };
  g.draw = function (c) {
    c.fillStyle = '#bfe8ff'; c.fillRect(0, 0, 480, 80);
    c.fillStyle = '#3fae5f'; for (var r = 0; r < 9; r++) c.fillRect(r * 56 + 8, 52, 4, 30);
    c.fillStyle = '#2f8fcf'; c.fillRect(0, 80, 480, 180);
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
    for (var w = 0; w < 6; w++) { c.beginPath(); c.arc(60 + w * 78, 120 + (w % 3) * 45, 14, 3.3, 6); c.stroke(); }
    if (g.phase !== 'ready') {
      var bob = g.phase === 'bite' ? Math.sin(clock * 30) * 5 : Math.sin(clock * 3) * 1.5;
      c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(430, 10); c.lineTo(g.x, g.y + bob - 12); c.stroke();
      c.fillStyle = '#e2322b'; c.beginPath(); c.arc(g.x, g.y + bob, 7, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(g.x, g.y + bob - 3, 4, 0, 7); c.fill();
      if (g.phase === 'bite') { c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3; c.beginPath(); c.arc(g.x, g.y, 14 + (1.1 - g.t) * 30, 0, 7); c.stroke(); }
    }
    if (g.phase === 'show' && g.caught && g.t > 0.2) {
      var f = g.caught;
      if (f.id === 'boot') { c.fillStyle = f.color; c.fillRect(g.x - 12, g.y - 30, 14, 22); c.fillRect(g.x - 12, g.y - 12, 28, 10); }
      else drawFish4c(c, g.x, g.y - 30, 1.5, f.color, 1);
    }
    drawBits4c(g, c);
    c.fillStyle = '#fff'; c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.fillText('Casts left ' + g.casts + '   Coins ' + g.score, 10, 22);
    c.fillText(g.msg, 10, 250);
  };
  playScreen4c('Fishing pond', cv, g);
}

function finishFish4c(g) {
  g.over = true;
  var text = g.got.length ? 'You caught ' + g.got.length + (g.got.length === 1 ? ' fish.' : ' fish.') + ' They are in your fish tank now.' : 'No fish this time. They were shy.';
  result4c('fish', 'Fishing pond', text, Math.min(12, g.score), playFish4c);
}

// ---------- 49: the fish tank ----------

function tankScreen4c() {
  stopMini();
  ensure4c();
  var cv = gameCanvas(480, 220);
  var kinds = FISH4C.filter(function (f) { return p.r4c.fish[f.id]; });
  var swimmers = [];
  kinds.forEach(function (f, i) {
    for (var n = 0; n < Math.min(3, p.r4c.fish[f.id]); n++) {
      swimmers.push({ f: f, x: r4cRnd(30, 450), y: 30 + ((i * 3 + n) * 37) % 150, v: (n % 2 ? -1 : 1) * r4cRnd(25, 55), ph: r4cRnd(0, 6) });
    }
  });
  var g = { swimmers: swimmers, scare: 0 };
  g.step = function (dt) {
    g.scare = Math.max(0, g.scare - dt);
    swimmers.forEach(function (s) {
      s.x += s.v * dt * (g.scare > 0 ? 3 : 1);
      if (s.x > 460) { s.x = 460; s.v = -Math.abs(s.v); }
      if (s.x < 20) { s.x = 20; s.v = Math.abs(s.v); }
    });
  };
  g.click = function () { g.scare = 0.6; beep(300, 0.05); };
  g.draw = function (c) {
    c.fillStyle = '#9fe0ff'; c.fillRect(0, 0, 480, 220);
    c.fillStyle = '#e8d49a'; c.fillRect(0, 190, 480, 30);
    c.fillStyle = '#3fae5f'; for (var i = 0; i < 6; i++) c.fillRect(30 + i * 80, 150, 5, 42);
    c.fillStyle = 'rgba(255,255,255,0.5)';
    for (var b = 0; b < 8; b++) { c.beginPath(); c.arc(40 + b * 58, 200 - ((clock * 30 + b * 41) % 190), 3 + b % 3, 0, 7); c.fill(); }
    swimmers.forEach(function (s) { drawFish4c(c, s.x, s.y + Math.sin(clock * 2 + s.ph) * 5, 1, s.f.color, s.v > 0 ? 1 : -1); });
    c.strokeStyle = '#7a8a9a'; c.lineWidth = 6; c.strokeRect(3, 3, 474, 214);
    if (!swimmers.length) {
      c.fillStyle = '#245'; c.font = 'bold 18px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText('The tank is empty. Go fishing!', 240, 110); c.textAlign = 'left';
    }
  };
  var names = kinds.map(function (f) { return f.name + ' x' + p.r4c.fish[f.id]; }).join(', ');
  show([
    el('h2', 'Fish tank'),
    cv,
    el('p', kinds.length ? 'Kinds: ' + kinds.length + ' of ' + FISH4C.length + '. ' + names : 'Catch fish at the Fishing pond and they come here.'),
    row([button('Go fishing', '', fishIntro4c), button('Back', '', hobbyMenu4c)])
  ]);
  startMini(cv, g);
}

// ---------- 50: digging for fossils ----------

var FOSSILS4C = [
  { id: 'rex', name: 'Tiny Rex', color: '#f0e6c8' },
  { id: 'neck', name: 'Long Neck', color: '#efe0b8' },
  { id: 'horn', name: 'Horn Face', color: '#f2e8d0' },
  { id: 'plate', name: 'Plate Back', color: '#ecdcc0' },
  { id: 'wing', name: 'Wing Lizard', color: '#f4ead2' },
  { id: 'snake', name: 'Sea Snake', color: '#e8e0c8' }
];
var BONE_NAMES4C = ['skull', 'ribs', 'legs', 'tail'];

function bonesIn4c(mask) { return (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1) + ((mask >> 3) & 1); }

// Draws a dinosaur skeleton. Bits of "mask" say which of the four bones you have (skull, ribs, legs, tail).
function drawSkeleton4c(c, id, mask, x, y, s, color) {
  c.save();
  c.translate(x, y); c.scale(s, s);
  c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 5; c.lineCap = 'round';
  var neck = id === 'neck' ? -26 : id === 'snake' ? 0 : -8;
  if (mask & 2) {
    if (id === 'snake') { c.beginPath(); c.moveTo(-34, 6); c.quadraticCurveTo(-14, -14, 0, 6); c.quadraticCurveTo(14, 24, 32, 6); c.stroke(); }
    else {
      c.beginPath(); c.moveTo(-26, 0); c.lineTo(26, 0); c.stroke();
      c.lineWidth = 3;
      for (var i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 8, 0); c.quadraticCurveTo(i * 8 + 2, 10, i * 8, 16); c.stroke(); }
      if (id === 'plate') { for (var k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * 10 - 5, -2); c.lineTo(k * 10, -12); c.lineTo(k * 10 + 5, -2); c.fill(); } }
    }
  }
  c.lineWidth = 5;
  if (mask & 4) {
    if (id !== 'snake') {
      c.beginPath(); c.moveTo(-14, 6); c.lineTo(-16, 30); c.moveTo(14, 6); c.lineTo(16, 30); c.stroke();
      c.beginPath(); c.moveTo(-16, 30); c.lineTo(-8, 30); c.moveTo(16, 30); c.lineTo(24, 30); c.stroke();
    }
    if (id === 'wing') { c.beginPath(); c.moveTo(-6, -2); c.lineTo(-20, -26); c.lineTo(6, -6); c.fill(); }
  }
  if (mask & 8) {
    c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-46, 4, -58, id === 'snake' ? 16 : -4); c.stroke();
  }
  if (mask & 1) {
    var hx = id === 'snake' ? 40 : 38;
    if (id === 'neck') { c.beginPath(); c.moveTo(26, 0); c.lineTo(34, neck); c.stroke(); }
    else { c.beginPath(); c.moveTo(26, 0); c.lineTo(hx - 6, neck); c.stroke(); }
    c.beginPath(); c.arc(hx, neck - 2, 8, 0, 7); c.fill();
    c.fillStyle = '#4a3a22'; c.beginPath(); c.arc(hx + 2, neck - 4, 2, 0, 7); c.fill();
    c.fillStyle = color;
    if (id === 'horn') { c.beginPath(); c.moveTo(hx + 4, neck - 8); c.lineTo(hx + 14, neck - 20); c.lineTo(hx + 8, neck - 4); c.fill(); }
  }
  c.restore();
}

function digIntro4c() {
  ensure4c();
  var whole = FOSSILS4C.filter(function (f) { return p.r4c.fossils[f.id] === 15; }).length;
  intro4c('Fossil dig', 'Tap the dirt to dig. Hidden bones belong to one dinosaur. You can dig 12 times. Find all four bones to build it! Dinosaurs built: ' + whole + ' of ' + FOSSILS4C.length + '.', playDig4c, [['Fossil show', fossilShow4c]]);
}

function playDig4c() {
  ensure4c();
  var cv = gameCanvas();
  var dino = r4cPick(FOSSILS4C);
  var g = { dino: dino, cols: 6, rows: 4, digs: 12, found: 0, tiles: [], msg: 'Tap a patch of dirt!', end: 0 };
  var i;
  for (i = 0; i < 24; i++) g.tiles.push({ dug: false, bone: -1 });
  var spots = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]).slice(0, 4);
  spots.forEach(function (t, b) { g.tiles[t].bone = b; });
  g.mask = 0;
  g.step = function (dt) {
    stepBits4c(g, dt);
    if (g.end > 0) { g.end -= dt; if (g.end <= 0) finishDig4c(g); }
  };
  g.click = function (x, y) {
    if (g.end > 0) return;
    var col = Math.floor((x - 24) / 72), row2 = Math.floor((y - 8) / 54);
    if (col < 0 || col > 5 || row2 < 0 || row2 > 3) return;
    var t = g.tiles[row2 * 6 + col];
    if (t.dug) return;
    t.dug = true; g.digs -= 1;
    if (t.bone >= 0) {
      g.mask |= 1 << t.bone; g.found += 1;
      g.msg = 'A bone! The ' + BONE_NAMES4C[t.bone] + '.';
      confetti4c(g, 24 + col * 72 + 36, 8 + row2 * 54 + 27, 8); beep(900, 0.1);
    } else { g.msg = 'Just dirt. Dig again!'; beep(250, 0.04); }
    if (g.found >= 4 || g.digs <= 0) g.end = 1.2;
  };
  g.draw = function (c) {
    c.fillStyle = '#d9b97a'; c.fillRect(0, 0, 480, 260);
    for (var n = 0; n < 24; n++) {
      var t = g.tiles[n], tx = 24 + (n % 6) * 72, ty = 8 + Math.floor(n / 6) * 54;
      if (t.dug) {
        c.fillStyle = '#8a6a40'; roundBox(c, tx + 3, ty + 3, 66, 48, 8); c.fill();
        if (t.bone >= 0) { c.fillStyle = '#f4ead2'; c.fillRect(tx + 14, ty + 22, 44, 8); c.beginPath(); c.arc(tx + 14, ty + 26, 8, 0, 7); c.arc(tx + 58, ty + 26, 8, 0, 7); c.fill(); }
      } else {
        c.fillStyle = '#b08a52'; roundBox(c, tx + 3, ty + 3, 66, 48, 8); c.fill();
        c.fillStyle = '#9a7642'; c.beginPath(); c.arc(tx + 20, ty + 18, 4, 0, 7); c.arc(tx + 46, ty + 34, 5, 0, 7); c.fill();
      }
    }
    drawBits4c(g, c);
    c.fillStyle = '#3a2a14'; c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.fillText('Digs left ' + g.digs + '   Bones ' + g.found + ' of 4', 10, 250);
    c.textAlign = 'right'; c.fillText(g.msg, 470, 250); c.textAlign = 'left';
  };
  playScreen4c('Fossil dig', cv, g);
}

function finishDig4c(g) {
  g.over = true;
  ensure4c();
  var id = g.dino.id, had = p.r4c.fossils[id] || 0, now = had | g.mask;
  p.r4c.fossils[id] = now;
  var done = now === 15 && had !== 15;
  if (done) { award('bones'); toast('You built a whole ' + g.dino.name + '!'); }
  var text = g.found ? 'You found ' + g.found + ' bones of a ' + g.dino.name + '.' + (done ? ' It is all built now! Look in the fossil show.' : '') : 'Only dirt this time.';
  result4c('dig', 'Fossil dig', text, g.found + (g.found === 4 ? 4 : 0), playDig4c);
}

// The fossil show: every dinosaur you have bones for.
function fossilShow4c() {
  stopMini();
  ensure4c();
  var cv = gameCanvas(480, 240);
  var c = cv.getContext('2d');
  c.fillStyle = '#efe6d2'; c.fillRect(0, 0, 480, 240);
  c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  FOSSILS4C.forEach(function (f, i) {
    var cx = 80 + (i % 3) * 160, cy = 50 + Math.floor(i / 3) * 110, mask = p.r4c.fossils[f.id] || 0;
    c.fillStyle = '#c9b48a'; c.fillRect(cx - 62, cy + 36, 124, 8);
    if (mask) drawSkeleton4c(c, f.id, mask, cx, cy, 0.9, '#8a7a5a');
    else { c.fillStyle = '#b0a078'; c.font = 'bold 30px Trebuchet MS, sans-serif'; c.fillText('?', cx, cy + 8); }
    c.fillStyle = '#4a3a22'; c.font = 'bold 13px Trebuchet MS, sans-serif';
    c.fillText(mask ? f.name + ' (' + bonesIn4c(mask) + ' of 4)' : '???', cx, cy + 58);
  });
  show([el('h2', 'Fossil show'), cv, row([button('Dig more', '', digIntro4c), button('Back', '', hobbyMenu4c)])]);
}

// ---------- 51: bug catching and the bug book ----------

var BUGS4C = [
  { id: 'ladybird', name: 'Ladybird', color: '#e2322b', coins: 1, w: 30 },
  { id: 'butterfly', name: 'Butterfly', color: '#e05fb5', coins: 1, w: 24 },
  { id: 'beetle', name: 'Green Beetle', color: '#3f8f5f', coins: 1, w: 20 },
  { id: 'ant', name: 'Little Ant', color: '#3a2a1a', coins: 1, w: 20 },
  { id: 'hopper', name: 'Grasshopper', color: '#7fcf3f', coins: 2, w: 14 },
  { id: 'dragonfly', name: 'Dragonfly', color: '#3fa8e0', coins: 2, w: 8, rare: true },
  { id: 'firefly', name: 'Firefly', color: '#ffe14a', coins: 3, w: 5, rare: true },
  { id: 'goldbug', name: 'Golden Bug', color: '#ffd84a', coins: 5, w: 2, rare: true }
];

function bugInfo4c(id) { return BUGS4C.filter(function (b) { return b.id === id; })[0]; }

// One bug: a body, wings that flap and two little eyes.
function drawBug4c(c, id, x, y, s, t) {
  var b = bugInfo4c(id);
  var wing = Math.abs(Math.sin(t * 20)) * 6 * s;
  if (id === 'butterfly' || id === 'dragonfly' || id === 'firefly') {
    c.fillStyle = id === 'dragonfly' ? 'rgba(180,230,255,0.8)' : b.color;
    c.beginPath(); c.ellipse(x - 6 * s, y - 4 * s, 7 * s, 4 * s + wing, -0.4, 0, 7); c.ellipse(x + 6 * s, y - 4 * s, 7 * s, 4 * s + wing, 0.4, 0, 7); c.fill();
    c.fillStyle = id === 'butterfly' ? '#6a2a5a' : '#444';
    c.fillRect(x - 1.5 * s, y - 6 * s, 3 * s, 12 * s);
  } else {
    c.fillStyle = b.color;
    c.beginPath(); c.ellipse(x, y, 8 * s, 6 * s, 0, 0, 7); c.fill();
    if (id === 'ladybird') { c.fillStyle = '#222'; c.beginPath(); c.arc(x - 3 * s, y - 1 * s, 1.6 * s, 0, 7); c.arc(x + 2 * s, y + 2 * s, 1.6 * s, 0, 7); c.arc(x + 3 * s, y - 2 * s, 1.4 * s, 0, 7); c.fill(); }
    if (id === 'hopper') { c.strokeStyle = b.color; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 4 * s, y + 3 * s); c.lineTo(x - 10 * s, y - 5 * s); c.lineTo(x - 14 * s, y + 4 * s); c.stroke(); }
    if (id === 'goldbug') { c.fillStyle = 'rgba(255,255,200,0.7)'; c.beginPath(); c.arc(x - 2 * s, y - 2 * s, 2.5 * s, 0, 7); c.fill(); }
  }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 6 * s, y - 2 * s, 1.6 * s, 0, 7); c.fill();
}

function bugIntro4c() {
  ensure4c();
  intro4c('Bug net', 'Tap near a bug to swing your net. You have 20 seconds. Rare bugs are worth more! Kinds in your bug book: ' + r4cCount(p.r4c.bugs) + ' of ' + BUGS4C.length + '.', playBugs4c, [['Bug book', bugBook4c]]);
}

function playBugs4c() {
  ensure4c();
  var cv = gameCanvas();
  var g = { time: 20, score: 0, bugs: [], swings: [], msg: 'Tap near a bug!', caught: 0 };
  function addBug() {
    var k = weightedPick4c(BUGS4C);
    g.bugs.push({ k: k, x: r4cRnd(30, 450), y: r4cRnd(40, 220), a: r4cRnd(0, 6.3), v: r4cRnd(35, 75), turn: 0 });
  }
  for (var i = 0; i < 7; i++) addBug();
  g.step = function (dt) {
    g.time -= dt;
    stepBits4c(g, dt);
    g.swings = g.swings.filter(function (s) { s.t -= dt; return s.t > 0; });
    g.bugs.forEach(function (b) {
      b.turn -= dt;
      if (b.turn <= 0) { b.turn = r4cRnd(0.4, 1.2); b.a += r4cRnd(-1.5, 1.5); }
      b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt;
      if (b.x < 20 || b.x > 460) { b.a = Math.PI - b.a; b.x = r4cClamp(b.x, 20, 460); }
      if (b.y < 30 || b.y > 230) { b.a = -b.a; b.y = r4cClamp(b.y, 30, 230); }
    });
    if (g.time <= 0 && !g.over) finishBugs4c(g);
  };
  g.click = function (x, y) {
    g.swings.push({ x: x, y: y, t: 0.3 });
    var best = null, d;
    g.bugs.forEach(function (b) { d = Math.hypot(b.x - x, b.y - y); if (d < 34 && (!best || d < best.d)) best = { b: b, d: d }; });
    if (!best) { g.msg = 'Missed! Swish.'; return; }
    var k = best.b.k;
    g.bugs.splice(g.bugs.indexOf(best.b), 1);
    addBug();
    p.r4c.bugs[k.id] = (p.r4c.bugs[k.id] || 0) + 1;
    g.score += k.coins; g.caught += 1;
    g.msg = 'Got a ' + k.name + '! +' + k.coins;
    confetti4c(g, x, y, 8); beep(760, 0.07);
    if (r4cCount(p.r4c.bugs) >= 6) award('bugbook');
  };
  g.draw = function (c) {
    c.fillStyle = '#8fd86f'; c.fillRect(0, 0, 480, 260);
    c.fillStyle = '#6fbf4f';
    for (var n = 0; n < 14; n++) { c.beginPath(); c.arc((n * 71) % 480, (n * 53) % 260, 20, 0, 7); c.fill(); }
    c.fillStyle = '#ffffff';
    for (var f = 0; f < 6; f++) { c.beginPath(); c.arc(30 + f * 85, 50 + (f * 37) % 170, 5, 0, 7); c.fill(); }
    g.bugs.forEach(function (b) { drawBug4c(c, b.k.id, b.x, b.y, 1.5, clock + b.a); });
    g.swings.forEach(function (s) {
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3;
      c.beginPath(); c.arc(s.x, s.y, 12 + (0.3 - s.t) * 70, 0, 7); c.stroke();
    });
    drawBits4c(g, c);
    c.fillStyle = '#143'; c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.fillText('Time ' + Math.ceil(Math.max(0, g.time)) + '   Coins ' + g.score, 10, 22);
    c.textAlign = 'right'; c.fillText(g.msg, 470, 250); c.textAlign = 'left';
  };
  playScreen4c('Bug net', cv, g);
}

function finishBugs4c(g) {
  g.over = true;
  result4c('bugs', 'Bug net', g.caught ? 'You caught ' + g.caught + ' bugs. They are in the bug book.' : 'No bugs this time. They hid.', Math.min(12, g.score), playBugs4c);
}

// The bug book: every kind, with how many you have caught. Kinds you have not found are "???".
function bugBook4c() {
  stopMini();
  ensure4c();
  var cv = gameCanvas(480, 220);
  var c = cv.getContext('2d');
  c.fillStyle = '#f6ecd0'; c.fillRect(0, 0, 480, 220);
  c.textAlign = 'center';
  BUGS4C.forEach(function (b, i) {
    var cx = 60 + (i % 4) * 120, cy = 50 + Math.floor(i / 4) * 100, n = p.r4c.bugs[b.id] || 0;
    c.fillStyle = '#fff'; roundBox(c, cx - 50, cy - 36, 100, 84, 8); c.fill();
    if (n) drawBug4c(c, b.id, cx, cy - 6, 2, 0.1);
    else { c.fillStyle = '#c9bfa0'; c.font = 'bold 28px Trebuchet MS, sans-serif'; c.fillText('?', cx, cy + 2); }
    c.fillStyle = '#4a3a22'; c.font = 'bold 12px Trebuchet MS, sans-serif';
    c.fillText(n ? b.name + ' x' + n : '???', cx, cy + 38);
  });
  c.textAlign = 'left';
  show([el('h2', 'Bug book'), cv, row([button('Catch more', '', bugIntro4c), button('Back', '', hobbyMenu4c)])]);
}

// ---------- 52: cooking three foods ----------

var FOODS4C = [
  { id: 'berry', name: 'Berry', tag: 'sweet', color: '#d83a7a' },
  { id: 'honey', name: 'Honey', tag: 'sweet', color: '#f2b230' },
  { id: 'apple', name: 'Apple', tag: 'sweet', color: '#e2322b' },
  { id: 'egg', name: 'Egg', tag: 'hearty', color: '#f4ead2' },
  { id: 'cheese', name: 'Cheese', tag: 'hearty', color: '#ffd84a' },
  { id: 'fish', name: 'Fish', tag: 'hearty', color: '#7fb0d0' },
  { id: 'carrot', name: 'Carrot', tag: 'fresh', color: '#f0801e' },
  { id: 'mushroom', name: 'Mushroom', tag: 'fresh', color: '#c9a07a' },
  { id: 'leaf', name: 'Lettuce', tag: 'fresh', color: '#5fbf4f' }
];
var DISH_NAMES4C = {
  sweet: ['Berry Pie', 'Sticky Bun', 'Sunny Jam'],
  hearty: ['Big Stew', 'Cheesy Toast', 'Hero Pie'],
  fresh: ['Green Salad', 'Garden Wrap', 'Crunchy Bowl'],
  mixed: ['Surprise Soup']
};
var BOOST_TEXT4C = {
  speed: 'Quick feet: you run faster at the start of your next fight.',
  tough: 'Tough tummy: a magic shield at the start of your next fight.',
  potion: 'Fresh and zingy: you get one extra potion.',
  mix: 'A bit of everything: quick feet and a short shield.'
};
var cookPick4c = [];

// Which kind of dish do these foods make? The kind that most of them have. Three different kinds is "mixed".
function dishKind4c(ids) {
  var count = { sweet: 0, hearty: 0, fresh: 0 };
  ids.forEach(function (id) { count[FOODS4C.filter(function (f) { return f.id === id; })[0].tag] += 1; });
  var best = 'mixed';
  ['sweet', 'hearty', 'fresh'].forEach(function (t) { if (count[t] >= 2) best = t; });
  return best;
}

function dishBoost4c(kind) { return kind === 'sweet' ? 'speed' : kind === 'hearty' ? 'tough' : kind === 'fresh' ? 'potion' : 'mix'; }

function dishName4c(ids, kind) {
  var sum = 0;
  ids.forEach(function (id) { for (var i = 0; i < id.length; i++) sum += id.charCodeAt(i); });
  var names = DISH_NAMES4C[kind];
  return names[sum % names.length];
}

function cookScreen4c() {
  stopMini();
  ensure4c();
  var cards = FOODS4C.map(function (f) {
    var on = cookPick4c.indexOf(f.id) >= 0;
    var b = button(f.name, 'card' + (on ? ' on' : ''), function () {
      var at = cookPick4c.indexOf(f.id);
      if (at >= 0) cookPick4c.splice(at, 1);
      else if (cookPick4c.length < 3) cookPick4c.push(f.id);
      else { toast('The pot is full. Tap a food to take it out.'); return; }
      cookScreen4c();
    });
    b.style.borderBottom = '6px solid ' + f.color;
    b.style.width = '210px'; b.style.minHeight = '0';
    return b;
  });
  var names = cookPick4c.map(function (id) { return FOODS4C.filter(function (f) { return f.id === id; })[0].name; });
  var cook = button('Cook it!', 'big', function () { cookDish4c(); });
  if (cookPick4c.length < 3) { cook.disabled = true; cook.style.opacity = '0.5'; }
  var have = r4cCount(p.r4c.dishes);
  show([
    el('h2', 'Cooking pot'),
    el('p', 'Pick three foods. In the pot: ' + (names.length ? names.join(', ') : 'nothing yet') + '. Dishes you have made: ' + have + '.'),
    row(cards),
    row([cook, button('Back', '', function () { cookPick4c = []; hobbyMenu4c(); })])
  ]);
}

function cookDish4c() {
  if (cookPick4c.length < 3) return;
  ensure4c();
  var kind = dishKind4c(cookPick4c), name = dishName4c(cookPick4c, kind), boost = dishBoost4c(kind);
  p.r4c.dishes[name] = (p.r4c.dishes[name] || 0) + 1;
  p.r4c.boost = boost;
  cookPick4c = [];
  played4c('cook');
  diary('Cooked ' + name + '.');
  show([
    el('h2', name + '!'),
    el('p', 'Yum! You made a ' + kind + ' dish.'),
    el('p', BOOST_TEXT4C[boost]),
    row([button('Cook again', 'big', cookScreen4c), button('Back to games', '', hobbyMenu4c)])
  ]);
}

// At the start of a fight the dish you cooked gives its small boost. Then it is used up.
function applyBoost4c() {
  if (!p) return;
  ensure4c();
  var b = p.r4c.boost;
  if (!b) return;
  p.r4c.boost = '';
  if (b === 'speed') p.fast = Math.max(p.fast, 15);
  else if (b === 'tough') p.shield = Math.max(p.shield, 8);
  else if (b === 'potion') p.potions += 1;
  else if (b === 'mix') { p.fast = Math.max(p.fast, 8); p.shield = Math.max(p.shield, 4); }
  toast('Your dish helps! ' + BOOST_TEXT4C[b]);
}

var oldStartLevel4c = startLevel;
startLevel = function () {
  oldStartLevel4c();
  applyBoost4c();
};

// ---------- 53: bees and honey ----------

function hiveIntro4c() {
  ensure4c();
  intro4c('Beehive', 'The bees are friendly. Tap the golden honey drops before they fall in the grass. You have 18 seconds. Honey in your jar: ' + p.r4c.honey + '. When you are nearly beaten in a fight, a jar of honey gives you 2 hearts back!', playHive4c);
}

function playHive4c() {
  ensure4c();
  var cv = gameCanvas();
  var g = { time: 18, drops: [], bees: [], got: 0, next: 0.5, msg: 'Tap the honey!' };
  for (var i = 0; i < 6; i++) g.bees.push({ x: r4cRnd(120, 360), y: r4cRnd(40, 150), ph: r4cRnd(0, 6) });
  g.step = function (dt) {
    g.time -= dt;
    stepBits4c(g, dt);
    g.next -= dt;
    if (g.next <= 0) { g.next = r4cRnd(0.5, 1.1); g.drops.push({ x: r4cRnd(150, 330), y: 90, v: r4cRnd(70, 110), r: 13 }); }
    g.drops = g.drops.filter(function (d) { d.y += d.v * dt; return d.y < 240; });
    g.bees.forEach(function (b) { b.ph += dt * 3; });
    if (g.time <= 0 && !g.over) finishHive4c(g);
  };
  g.click = function (x, y) {
    for (var k = 0; k < g.drops.length; k++) {
      var d = g.drops[k];
      if (Math.hypot(d.x - x, d.y - y) < d.r + 14) {
        g.drops.splice(k, 1); g.got += 1; g.msg = 'Yum! ' + g.got + ' honey';
        confetti4c(g, d.x, d.y, 6); beep(700, 0.06);
        return;
      }
    }
  };
  g.draw = function (c) {
    c.fillStyle = '#bfe8ff'; c.fillRect(0, 0, 480, 260);
    c.fillStyle = '#6fbf4f'; c.fillRect(0, 232, 480, 28);
    c.fillStyle = '#7a5a34'; c.fillRect(226, 20, 28, 230);
    c.fillStyle = '#3f8f3f'; c.beginPath(); c.arc(240, 40, 70, 0, 7); c.fill();
    c.fillStyle = '#f2b230'; c.beginPath(); c.ellipse(240, 92, 30, 36, 0, 0, 7); c.fill();
    c.strokeStyle = '#b87a10'; c.lineWidth = 3;
    for (var h = 0; h < 3; h++) { c.beginPath(); c.moveTo(214, 80 + h * 14); c.lineTo(266, 80 + h * 14); c.stroke(); }
    c.fillStyle = '#4a2f1a'; c.beginPath(); c.arc(240, 100, 8, 0, 7); c.fill();
    g.bees.forEach(function (b) {
      var bx = b.x + Math.cos(b.ph) * 30, by = b.y + Math.sin(b.ph * 1.3) * 20;
      c.fillStyle = '#ffe14a'; c.beginPath(); c.ellipse(bx, by, 7, 5, 0, 0, 7); c.fill();
      c.fillStyle = '#222'; c.fillRect(bx - 2, by - 5, 2, 10); c.fillRect(bx + 2, by - 5, 2, 10);
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.ellipse(bx, by - 6, 5, 3 + Math.abs(Math.sin(clock * 30)) * 2, 0, 0, 7); c.fill();
    });
    g.drops.forEach(function (d) {
      c.fillStyle = '#ffc21a'; c.beginPath(); c.moveTo(d.x, d.y - d.r - 4); c.quadraticCurveTo(d.x + d.r + 4, d.y + 2, d.x, d.y + d.r); c.quadraticCurveTo(d.x - d.r - 4, d.y + 2, d.x, d.y - d.r - 4); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(d.x - 4, d.y, 3, 0, 7); c.fill();
    });
    drawBits4c(g, c);
    c.fillStyle = '#143'; c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.fillText('Time ' + Math.ceil(Math.max(0, g.time)) + '   Honey ' + g.got, 10, 22);
    c.textAlign = 'right'; c.fillText(g.msg, 470, 250); c.textAlign = 'left';
  };
  playScreen4c('Beehive', cv, g);
}

function finishHive4c(g) {
  g.over = true;
  ensure4c();
  var add = Math.min(g.got, 9 - p.r4c.honey);
  p.r4c.honey = r4cClamp(p.r4c.honey + g.got, 0, 9);
  result4c('hive', 'Beehive', 'You caught ' + g.got + ' honey drops. Jars of honey: ' + p.r4c.honey + (add < g.got ? ' (the shelf is full)' : '') + '.', Math.min(6, Math.ceil(g.got / 2)), playHive4c);
}

// When you are down to your last heart, a jar of honey gives you 2 hearts back (once every few seconds).
var oldUpdateExtras4c = updateExtras;
updateExtras = function (dt) {
  oldUpdateExtras4c(dt);
  if (!p) return;
  ensure4c();
  if (!playing || inCamp) return;
  var r = p.r4c;
  r.honeyCool = Math.max(0, r.honeyCool - dt);
  if (r.honey > 0 && p.hp <= 1 && p.hp < p.maxHp && r.honeyCool <= 0) {
    r.honey -= 1; r.honeyCool = 6;
    p.hp = Math.min(p.maxHp, p.hp + 2);
    toast('You eat a jar of honey. Yum! 2 hearts back.');
  }
};

// ---------- 56: hide and seek with your camp friends ----------

var HIDE_SPOTS4C = [
  { name: 'bush', x: 70, y: 150 }, { name: 'barrel', x: 170, y: 190 }, { name: 'tent', x: 270, y: 140 },
  { name: 'tree', x: 370, y: 190 }, { name: 'wagon', x: 440, y: 130 }, { name: 'haystack', x: 230, y: 215 }
];

function hideIntro4c() {
  ensure4c();
  intro4c('Hide and seek', 'Three friends are hiding. Tap a hiding place to look. You can look 5 times. After a miss you will see if a friend is Warm (close) or Cold (far). Times you have played: ' + p.r4c.hides + '.', playHide4c);
}

function playHide4c() {
  ensure4c();
  var cv = gameCanvas();
  var who = shuffle([0, 1, 2, 3, 4]).slice(0, 3);
  var spots = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3);
  var g = { looks: 5, found: [], checked: [], hidden: {}, msg: 'Where are they? Tap a place!', end: 0 };
  spots.forEach(function (s, i) { g.hidden[s] = who[i]; });
  g.step = function (dt) {
    if (g.end > 0) { g.end -= dt; if (g.end <= 0 && !g.over) finishHide4c(g); }
  };
  g.click = function (x, y) {
    if (g.end > 0) return;
    var best = -1;
    HIDE_SPOTS4C.forEach(function (s, i) { if (Math.hypot(s.x - x, s.y - y) < 42 && g.checked.indexOf(i) < 0) best = i; });
    if (best < 0) return;
    g.checked.push(best); g.looks -= 1;
    if (g.hidden[best] !== undefined) {
      g.found.push(best);
      g.msg = 'Found ' + myth.friends[g.hidden[best]] + '! Peekaboo!'; beep(900, 0.1);
    } else {
      var near = Object.keys(g.hidden).some(function (k) { return g.found.indexOf(+k) < 0 && Math.hypot(HIDE_SPOTS4C[+k].x - HIDE_SPOTS4C[best].x, HIDE_SPOTS4C[+k].y - HIDE_SPOTS4C[best].y) < 130; });
      g.msg = 'Nobody in the ' + HIDE_SPOTS4C[best].name + '. ' + (near ? 'Warm!' : 'Cold!');
    }
    if (g.found.length >= 3 || g.looks <= 0) g.end = 1.3;
  };
  g.draw = function (c) {
    c.fillStyle = '#9fdc7f'; c.fillRect(0, 0, 480, 260);
    c.fillStyle = '#bfe8ff'; c.fillRect(0, 0, 480, 70);
    HIDE_SPOTS4C.forEach(function (s, i) {
      var seen = g.checked.indexOf(i) >= 0;
      if (g.hidden[i] !== undefined && seen) drawHero(c, s.x + 6, s.y - 14, FRIEND_LOOKS[g.hidden[i]], 1.2, 0, 0.8, 0, 'none');
      c.globalAlpha = seen ? 0.55 : 1;
      c.fillStyle = ['#3f8f3f', '#9a6a3a', '#e2572b', '#2f7f2f', '#b08a4f', '#e8c15a'][i];
      if (s.name === 'barrel') { roundBox(c, s.x - 22, s.y - 26, 44, 50, 8); c.fill(); }
      else if (s.name === 'tent') { c.beginPath(); c.moveTo(s.x - 36, s.y + 22); c.lineTo(s.x, s.y - 38); c.lineTo(s.x + 36, s.y + 22); c.fill(); }
      else if (s.name === 'wagon') { c.fillRect(s.x - 32, s.y - 14, 64, 30); c.fillStyle = '#333'; c.beginPath(); c.arc(s.x - 18, s.y + 18, 8, 0, 7); c.arc(s.x + 18, s.y + 18, 8, 0, 7); c.fill(); }
      else if (s.name === 'haystack') { c.beginPath(); c.ellipse(s.x, s.y, 36, 24, 0, Math.PI, 0); c.fill(); }
      else { c.beginPath(); c.arc(s.x, s.y, s.name === 'tree' ? 30 : 26, 0, 7); c.fill(); }
      c.globalAlpha = 1;
    });
    c.fillStyle = '#143'; c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.fillText('Looks left ' + g.looks + '   Found ' + g.found.length + ' of 3', 10, 22);
    c.textAlign = 'right'; c.fillText(g.msg, 470, 250); c.textAlign = 'left';
  };
  playScreen4c('Hide and seek', cv, g);
}

function finishHide4c(g) {
  g.over = true;
  ensure4c();
  p.r4c.hides += 1;
  var n = g.found.length;
  result4c('hide', 'Hide and seek', n >= 3 ? 'You found all three friends. What a good seeker!' : 'You found ' + n + ' of 3 friends. The others giggled and ran out.', n * 3 + (n >= 3 ? 3 : 0), playHide4c);
}

// ---------- 57: dance-off ----------

var DANCE_KEYS4C = [
  { dir: 'left', codes: ['ArrowLeft', 'KeyA'], x: 150, col: '#e2572b' },
  { dir: 'up', codes: ['ArrowUp', 'KeyW'], x: 230, col: '#3fae5f' },
  { dir: 'down', codes: ['ArrowDown', 'KeyS'], x: 310, col: '#3f8fe0' },
  { dir: 'right', codes: ['ArrowRight', 'KeyD'], x: 390, col: '#f2c230' }
];

function danceIntro4c() {
  intro4c('Dance-off', 'Arrows float up. When one reaches the line at the top, press that arrow key (or tap its button). Hit 10 of the 16 arrows to win the dance-off!', playDance4c);
}

// An arrow pointing left, up, down or right.
function drawArrow4c(c, dir, x, y, s, color) {
  var a = { left: Math.PI, up: -Math.PI / 2, down: Math.PI / 2, right: 0 }[dir];
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  c.fillStyle = color;
  c.beginPath(); c.moveTo(16, 0); c.lineTo(-2, -16); c.lineTo(-2, -6); c.lineTo(-16, -6); c.lineTo(-16, 6); c.lineTo(-2, 6); c.lineTo(-2, 16); c.closePath(); c.fill();
  c.restore();
}

function playDance4c() {
  var cv = gameCanvas();
  var g = { arrows: [], t: 0, hits: 0, miss: 0, perfect: 0, msg: 'Get ready!', flash: {}, end: 0, spawned: 0 };
  for (var i = 0; i < 16; i++) g.arrows.push({ d: Math.floor(Math.random() * 4), at: 1.6 + i * 0.75, done: false });
  g.line = 60; g.speed = 130;     // the line is at y=60, arrows float up from the bottom
  g.press = function (d) {
    g.flash[d] = 0.15;
    var best = null;
    g.arrows.forEach(function (a) {
      if (a.done || a.d !== d) return;
      var off = Math.abs(a.at - g.t);
      if (off < 0.32 && (!best || off < Math.abs(best.at - g.t))) best = a;
    });
    if (!best) return;
    var off2 = Math.abs(best.at - g.t);
    best.done = true; best.hit = true; g.hits += 1;
    if (off2 < 0.12) { g.perfect += 1; g.msg = 'Perfect!'; } else g.msg = 'Good!';
    beep(500 + d * 120, 0.06);
  };
  g.onKey = function (e) {
    DANCE_KEYS4C.forEach(function (k, d) { if (k.codes.indexOf(e.code) >= 0) { g.press(d); if (e.preventDefault) e.preventDefault(); } });
  };
  g.step = function (dt) {
    g.t += dt;
    g.arrows.forEach(function (a) { if (!a.done && g.t - a.at > 0.32) { a.done = true; g.miss += 1; g.msg = 'Oops!'; } });
    for (var d in g.flash) g.flash[d] = Math.max(0, g.flash[d] - dt);
    if (g.arrows.every(function (a) { return a.done; })) { g.end += dt; if (g.end > 0.8 && !g.over) finishDance4c(g); }
  };
  g.click = function (x, y) {
    if (y < 150) return;
    var d = r4cClamp(Math.floor((x - 110) / 80), 0, 3);
    g.press(d);
  };
  g.draw = function (c) {
    c.fillStyle = '#2a1f4a'; c.fillRect(0, 0, 480, 260);
    for (var s = 0; s < 14; s++) { c.fillStyle = 'hsla(' + ((s * 40 + clock * 80) % 360) + ',80%,60%,0.18)'; c.beginPath(); c.arc(30 + s * 34, 130 + Math.sin(clock * 2 + s) * 60, 22, 0, 7); c.fill(); }
    drawHero(c, 52, 150, lookOfHero4c(), 1, 0, 1.1, clock * 10, 'none');
    DANCE_KEYS4C.forEach(function (k, d) {
      drawArrow4c(c, k.dir, k.x, g.line, 1.3, 'rgba(255,255,255,' + (g.flash[d] > 0 ? 0.95 : 0.35) + ')');
      c.fillStyle = 'rgba(255,255,255,0.12)'; roundBox(c, k.x - 34, 200, 68, 50, 8); c.fill();
      drawArrow4c(c, k.dir, k.x, 225, 0.9, k.col);
    });
    g.arrows.forEach(function (a) {
      if (a.hit) return;
      var y = g.line + (a.at - g.t) * g.speed;
      if (y > 270 || y < 0) return;
      drawArrow4c(c, DANCE_KEYS4C[a.d].dir, DANCE_KEYS4C[a.d].x, y, 1.1, a.done ? 'rgba(120,120,120,0.5)' : DANCE_KEYS4C[a.d].col);
    });
    c.fillStyle = '#fff'; c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.fillText('Hits ' + g.hits + ' of 16', 10, 22);
    c.textAlign = 'right'; c.fillText(g.msg, 470, 22); c.textAlign = 'left';
  };
  playScreen4c('Dance-off', cv, g);
}

// The look of your hero, for drawing on a small canvas.
function lookOfHero4c() {
  return hero;
}

function finishDance4c(g) {
  g.over = true;
  var win = g.hits >= 10;
  result4c('dance', 'Dance-off', win ? 'You danced ' + g.hits + ' steps right (' + g.perfect + ' perfect). You win the dance-off!' : 'You hit ' + g.hits + ' of 16. You need 10 to win. Keep dancing!', win ? 4 + Math.floor(g.hits / 2) : Math.floor(g.hits / 4), playDance4c);
}

// ---------- 58: memory cards with monster faces ----------

var FACES4C = [
  { name: 'Blob', color: '#6fd6c8' }, { name: 'Horn', color: '#c9853f' }, { name: 'Ghost', color: '#d8e4f8' },
  { name: 'Slime', color: '#7fcf3f' }, { name: 'Bat', color: '#8f5fe0' }, { name: 'Cyclops', color: '#e2705a' }
];

// One monster face on a card.
function drawFace4c(c, k, x, y, s) {
  var f = FACES4C[k];
  c.fillStyle = f.color;
  if (k === 2) { c.beginPath(); c.arc(x, y - 2 * s, 20 * s, Math.PI, 0); c.lineTo(x + 20 * s, y + 20 * s); c.lineTo(x + 10 * s, y + 14 * s); c.lineTo(x, y + 20 * s); c.lineTo(x - 10 * s, y + 14 * s); c.lineTo(x - 20 * s, y + 20 * s); c.fill(); }
  else { c.beginPath(); c.ellipse(x, y, 20 * s, 18 * s, 0, 0, 7); c.fill(); }
  if (k === 1) { c.beginPath(); c.moveTo(x - 14 * s, y - 12 * s); c.lineTo(x - 8 * s, y - 28 * s); c.lineTo(x - 2 * s, y - 14 * s); c.moveTo(x + 14 * s, y - 12 * s); c.lineTo(x + 8 * s, y - 28 * s); c.lineTo(x + 2 * s, y - 14 * s); c.fill(); }
  if (k === 4) { c.beginPath(); c.moveTo(x - 18 * s, y - 4 * s); c.lineTo(x - 34 * s, y - 16 * s); c.lineTo(x - 22 * s, y + 8 * s); c.moveTo(x + 18 * s, y - 4 * s); c.lineTo(x + 34 * s, y - 16 * s); c.lineTo(x + 22 * s, y + 8 * s); c.fill(); }
  c.fillStyle = '#fff';
  if (k === 5) { c.beginPath(); c.arc(x, y - 4 * s, 9 * s, 0, 7); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(x, y - 4 * s, 4 * s, 0, 7); c.fill(); }
  else { c.beginPath(); c.arc(x - 7 * s, y - 4 * s, 5 * s, 0, 7); c.arc(x + 7 * s, y - 4 * s, 5 * s, 0, 7); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(x - 7 * s, y - 4 * s, 2.4 * s, 0, 7); c.arc(x + 7 * s, y - 4 * s, 2.4 * s, 0, 7); c.fill(); }
  c.strokeStyle = '#222'; c.lineWidth = 2 * s;
  c.beginPath(); c.arc(x, y + 6 * s, 6 * s, 0.2, Math.PI - 0.2); c.stroke();
}

function cardsIntro4c() {
  intro4c('Monster cards', 'Turn over two cards. If the monsters match, they stay up. Find all six pairs. The fewer turns you use, the more coins you win!', playCards4c);
}

function playCards4c() {
  var cv = gameCanvas();
  var faces = shuffle([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]);
  var g = { cards: faces.map(function (f) { return { face: f, up: false, done: false }; }), open: [], turns: 0, wait: 0, left: 6, end: 0, msg: 'Tap a card!' };
  g.step = function (dt) {
    if (g.wait > 0) {
      g.wait -= dt;
      if (g.wait <= 0) { g.open.forEach(function (i) { g.cards[i].up = false; }); g.open = []; }
    }
    if (g.left === 0) { g.end += dt; if (g.end > 0.9 && !g.over) finishCards4c(g); }
  };
  g.click = function (x, y) {
    if (g.wait > 0 || g.left === 0) return;
    var col = Math.floor((x - 20) / 112), rw = Math.floor((y - 8) / 78);
    if (col < 0 || col > 3 || rw < 0 || rw > 2) return;
    var i = rw * 4 + col, cd = g.cards[i];
    if (cd.up || cd.done) return;
    cd.up = true; g.open.push(i); beep(400, 0.04);
    if (g.open.length === 2) {
      g.turns += 1;
      var a = g.cards[g.open[0]], b = g.cards[g.open[1]];
      if (a.face === b.face) { a.done = b.done = true; g.open = []; g.left -= 1; g.msg = 'A match! It is a ' + FACES4C[a.face].name + '.'; beep(900, 0.1); }
      else { g.wait = 0.8; g.msg = 'Not a match.'; }
    }
  };
  g.draw = function (c) {
    c.fillStyle = '#d8c8f0'; c.fillRect(0, 0, 480, 260);
    g.cards.forEach(function (cd, i) {
      var cx = 20 + (i % 4) * 112, cy = 8 + Math.floor(i / 4) * 78;
      c.fillStyle = cd.up || cd.done ? '#fff' : '#8f5fe0'; roundBox(c, cx, cy, 100, 70, 10); c.fill();
      if (cd.up || cd.done) drawFace4c(c, cd.face, cx + 50, cy + 36, 1.15);
      else { c.fillStyle = '#c9a8ff'; c.font = 'bold 30px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText('?', cx + 50, cy + 46); c.textAlign = 'left'; }
    });
    c.fillStyle = '#2a1a4a'; c.font = 'bold 14px Trebuchet MS, sans-serif';
    c.fillText('Turns ' + g.turns + '   Pairs left ' + g.left + '   ' + g.msg, 10, 256);
  };
  playScreen4c('Monster cards', cv, g);
}

function finishCards4c(g) {
  g.over = true;
  result4c('cards', 'Monster cards', 'You matched all six pairs in ' + g.turns + ' turns.', r4cClamp(14 - g.turns, 2, 8), playCards4c);
}

// ---------- 59: bonk-a-mole (with friendly bunnies you must not bonk) ----------

function bonkIntro4c() {
  intro4c('Bonk-a-mole', 'Tap the moles when they pop up. Gold moles are worth 3. Do NOT bonk the bunnies in hats. They are friends! You have 25 seconds.', playBonk4c);
}

function playBonk4c() {
  var cv = gameCanvas();
  var g = { time: 25, score: 0, holes: [], msg: 'Bonk the moles!', swing: null };
  for (var i = 0; i < 9; i++) g.holes.push({ x: 90 + (i % 3) * 150, y: 70 + Math.floor(i / 3) * 70, state: 'down', t: r4cRnd(0.2, 1.5), kind: 'mole' });
  g.step = function (dt) {
    g.time -= dt;
    stepBits4c(g, dt);
    if (g.swing) { g.swing.t -= dt; if (g.swing.t <= 0) g.swing = null; }
    g.holes.forEach(function (h) {
      h.t -= dt;
      if (h.t > 0) return;
      if (h.state === 'down') { h.state = 'up'; h.kind = Math.random() < 0.2 ? 'bunny' : Math.random() < 0.15 * RARE_RATE ? 'gold' : 'mole'; h.t = r4cRnd(0.9, 1.5); }
      else { h.state = 'down'; h.t = r4cRnd(0.5, 1.6); }
    });
    if (g.time <= 0 && !g.over) finishBonk4c(g);
  };
  g.click = function (x, y) {
    g.swing = { x: x, y: y, t: 0.15 };
    for (var k = 0; k < g.holes.length; k++) {
      var h = g.holes[k];
      if (h.state !== 'up' || Math.hypot(h.x - x, h.y - 10 - y) > 34) continue;
      h.state = 'down'; h.t = r4cRnd(0.6, 1.4);
      if (h.kind === 'bunny') { g.score = Math.max(0, g.score - 2); g.msg = 'Oh no, a friend! -2'; beep(200, 0.15); }
      else { var add = h.kind === 'gold' ? 3 : 1; g.score += add; g.msg = 'Bonk! +' + add; beep(600, 0.06); confetti4c(g, h.x, h.y - 10, 6); }
      return;
    }
  };
  g.draw = function (c) {
    c.fillStyle = '#7fcf5f'; c.fillRect(0, 0, 480, 260);
    g.holes.forEach(function (h) {
      c.fillStyle = '#4a2f1a'; c.beginPath(); c.ellipse(h.x, h.y + 14, 34, 12, 0, 0, 7); c.fill();
      if (h.state === 'up') {
        var col = h.kind === 'gold' ? '#ffd84a' : h.kind === 'bunny' ? '#f4f4f4' : '#8a6a4a';
        c.fillStyle = col; c.beginPath(); c.ellipse(h.x, h.y - 6, 22, 24, 0, Math.PI, 0); c.rect(h.x - 22, h.y - 6, 44, 18); c.fill();
        if (h.kind === 'bunny') { c.fillRect(h.x - 14, h.y - 44, 7, 22); c.fillRect(h.x + 7, h.y - 44, 7, 22); c.fillStyle = '#e2572b'; c.fillRect(h.x - 16, h.y - 24, 32, 6); c.fillRect(h.x - 9, h.y - 32, 18, 9); }
        c.fillStyle = '#222'; c.beginPath(); c.arc(h.x - 8, h.y - 12, 3, 0, 7); c.arc(h.x + 8, h.y - 12, 3, 0, 7); c.fill();
        c.fillStyle = h.kind === 'bunny' ? '#f08aa0' : '#e8a0a0'; c.beginPath(); c.arc(h.x, h.y - 4, 4, 0, 7); c.fill();
      }
    });
    if (g.swing) { c.fillStyle = '#9a6a3a'; c.fillRect(g.swing.x - 6, g.swing.y - 30, 12, 34); c.fillStyle = '#6a4a2a'; c.fillRect(g.swing.x - 22, g.swing.y - 40, 44, 18); }
    drawBits4c(g, c);
    c.fillStyle = '#143'; c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.fillText('Time ' + Math.ceil(Math.max(0, g.time)) + '   Score ' + g.score, 10, 22);
    c.textAlign = 'right'; c.fillText(g.msg, 470, 250); c.textAlign = 'left';
  };
  playScreen4c('Bonk-a-mole', cv, g);
}

function finishBonk4c(g) {
  g.over = true;
  result4c('bonk', 'Bonk-a-mole', 'Your score is ' + g.score + '.', Math.min(10, Math.floor(g.score / 2)), playBonk4c);
}

// ---------- 60: archery with a moving crosshair ----------

function archIntro4c() {
  intro4c('Archery', 'The cross swings across the target. Tap when it is on the middle! You have 6 arrows. The middle is worth 10.', playArch4c);
}

function playArch4c() {
  var cv = gameCanvas();
  var g = { arrows: 6, score: 0, stuck: [], t: 0, cx: 340, cy: 130, msg: 'Tap when the cross is on the middle!', end: 0 };
  g.aim = function () { return { x: 340 + Math.sin(g.t * 2.2) * 95, y: 130 + Math.sin(g.t * 3.1 + 1) * 70 }; };
  g.step = function (dt) {
    g.t += dt;
    if (g.arrows === 0) { g.end += dt; if (g.end > 1 && !g.over) finishArch4c(g); }
  };
  g.click = function () {
    if (g.arrows <= 0) return;
    var a = g.aim(), d = Math.hypot(a.x - 340, a.y - 130);
    var pts = d < 14 ? 10 : d < 30 ? 7 : d < 46 ? 5 : d < 62 ? 3 : d < 78 ? 1 : 0;
    g.arrows -= 1; g.score += pts; g.stuck.push({ x: a.x, y: a.y });
    g.msg = pts ? 'Plink! ' + pts + ' points' : 'Missed the target!';
    beep(pts ? 500 + pts * 40 : 200, 0.1);
  };
  g.draw = function (c) {
    c.fillStyle = '#bfe8ff'; c.fillRect(0, 0, 480, 170);
    c.fillStyle = '#7fcf5f'; c.fillRect(0, 170, 480, 90);
    c.fillStyle = '#7a5a34'; c.fillRect(334, 200, 12, 60);
    ['#fff', '#222', '#3f8fe0', '#e2322b', '#ffd84a'].forEach(function (col, i) { c.fillStyle = col; c.beginPath(); c.arc(340, 130, 78 - i * 16, 0, 7); c.fill(); });
    g.stuck.forEach(function (s) { c.strokeStyle = '#6a4a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - 22, s.y + 8); c.stroke(); c.fillStyle = '#e2322b'; c.beginPath(); c.arc(s.x, s.y, 3, 0, 7); c.fill(); });
    if (g.arrows > 0) {
      var a = g.aim();
      c.strokeStyle = '#e2322b'; c.lineWidth = 3;
      c.beginPath(); c.arc(a.x, a.y, 12, 0, 7); c.moveTo(a.x - 20, a.y); c.lineTo(a.x + 20, a.y); c.moveTo(a.x, a.y - 20); c.lineTo(a.x, a.y + 20); c.stroke();
    }
    drawHero(c, 60, 190, lookOfHero4c(), 0, 0, 1.2, 0, 'none');
    c.strokeStyle = '#6a4a2a'; c.lineWidth = 3; c.beginPath(); c.arc(92, 188, 22, -1.2, 1.2); c.stroke();
    c.fillStyle = '#143'; c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.fillText('Arrows ' + g.arrows + '   Score ' + g.score, 10, 22);
    c.textAlign = 'right'; c.fillText(g.msg, 470, 250); c.textAlign = 'left';
  };
  playScreen4c('Archery', cv, g);
}

function finishArch4c(g) {
  g.over = true;
  result4c('arrow', 'Archery', 'You scored ' + g.score + ' points.', Math.min(10, Math.floor(g.score / 6)), playArch4c);
}

// ---------- 61: balloon pop ----------

var BALLOON_COLS4C = ['#e2322b', '#3f8fe0', '#3fae5f', '#f2c230', '#e05fb5', '#8f5fe0'];

function balloonIntro4c() {
  intro4c('Balloon pop', 'Tap the balloons to pop them before they float away. A golden balloon is worth 5! You have 20 seconds.', playBalloon4c);
}

function playBalloon4c() {
  var cv = gameCanvas();
  var g = { time: 20, score: 0, balloons: [], next: 0.2, msg: 'Pop pop pop!' };
  g.step = function (dt) {
    g.time -= dt;
    stepBits4c(g, dt);
    g.next -= dt;
    if (g.next <= 0) {
      g.next = r4cRnd(0.3, 0.7);
      var gold = Math.random() < 0.1 * RARE_RATE;
      g.balloons.push({ x: r4cRnd(30, 450), y: 290, v: r4cRnd(45, 95), col: gold ? '#ffd84a' : r4cPick(BALLOON_COLS4C), gold: gold, ph: r4cRnd(0, 6) });
    }
    g.balloons = g.balloons.filter(function (b) { b.y -= b.v * dt; return b.y > -40; });
    if (g.time <= 0 && !g.over) finishBalloon4c(g);
  };
  g.click = function (x, y) {
    for (var k = g.balloons.length - 1; k >= 0; k--) {
      var b = g.balloons[k];
      if (Math.hypot(b.x - x, b.y - y) < 30) {
        g.balloons.splice(k, 1);
        var add = b.gold ? 5 : 1; g.score += add; g.msg = b.gold ? 'Golden pop! +5' : 'Pop! +1';
        confetti4c(g, b.x, b.y, 10); beep(b.gold ? 1000 : 700, 0.06);
        return;
      }
    }
  };
  g.draw = function (c) {
    c.fillStyle = '#bfe8ff'; c.fillRect(0, 0, 480, 260);
    c.fillStyle = '#fff'; for (var n = 0; n < 4; n++) { c.beginPath(); c.arc(60 + n * 120, 40 + (n % 2) * 30, 24, 0, 7); c.arc(84 + n * 120, 44 + (n % 2) * 30, 18, 0, 7); c.fill(); }
    g.balloons.forEach(function (b) {
      var bx = b.x + Math.sin(clock * 2 + b.ph) * 8;
      c.strokeStyle = '#555'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx, b.y + 26); c.lineTo(bx + Math.sin(clock * 3 + b.ph) * 4, b.y + 60); c.stroke();
      c.fillStyle = b.col; c.beginPath(); c.ellipse(bx, b.y, 21, 26, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(bx - 7, b.y - 9, 5, 8, 0.4, 0, 7); c.fill();
      c.fillStyle = b.col; c.beginPath(); c.moveTo(bx, b.y + 26); c.lineTo(bx - 4, b.y + 32); c.lineTo(bx + 4, b.y + 32); c.fill();
    });
    drawBits4c(g, c);
    c.fillStyle = '#143'; c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.fillText('Time ' + Math.ceil(Math.max(0, g.time)) + '   Score ' + g.score, 10, 22);
    c.textAlign = 'right'; c.fillText(g.msg, 470, 250); c.textAlign = 'left';
  };
  playScreen4c('Balloon pop', cv, g);
}

function finishBalloon4c(g) {
  g.over = true;
  result4c('balloon', 'Balloon pop', 'Your score is ' + g.score + '.', Math.min(10, Math.floor(g.score / 3)), playBalloon4c);
}

// ---------- 62: pet race (tap to run) ----------

function petRaceIntro4c() {
  stopMini();
  var ids = Object.keys(PETS).filter(function (id) { return id !== 'phoenix' || p.phoenix; });
  var picks = ids.map(function (id) {
    var b = el('button', '', 'card');
    b.style.width = '130px'; b.style.minHeight = '0';
    var cv = document.createElement('canvas');
    cv.width = 60; cv.height = 50;
    drawPetOn(cv.getContext('2d'), id, 30, 28);
    b.appendChild(cv);
    b.appendChild(el('small', PETS[id].name));
    b.addEventListener('click', function () { playPetRace4c(id); });
    return b;
  });
  show([
    el('h2', 'Pet race'),
    el('p', 'Pick your pet. Then tap the screen (or press Space) as fast as you can to make it run. First to the flag wins!'),
    row(picks),
    button('Back', '', hobbyMenu4c)
  ]);
}

function playPetRace4c(mine) {
  var cv = gameCanvas(480, 220);
  var others = shuffle(Object.keys(PETS).filter(function (id) { return id !== mine && id !== 'phoenix'; })).slice(0, 3);
  var runners = [{ id: mine, you: true, x: 30, v: 0 }].concat(others.map(function (id) { return { id: id, x: 30, v: 0, pace: r4cRnd(48, 62), think: 0 }; }));
  var g = { runners: runners, mine: mine, t: 0, order: [], end: 0, msg: 'Tap tap tap!' };
  g.tap = function () { runners[0].v = Math.min(160, runners[0].v + 22); };
  g.click = function () { g.tap(); };
  g.onKey = function (e) { if (e.code === 'Space') { g.tap(); if (e.preventDefault) e.preventDefault(); } };
  g.step = function (dt) {
    g.t += dt;
    runners.forEach(function (r) {
      if (r.done) return;
      if (r.you) r.v = Math.max(0, r.v - 40 * dt);
      else { r.think -= dt; if (r.think <= 0) { r.think = r4cRnd(0.4, 0.9); r.v = r.pace + r4cRnd(-12, 25); } }
      r.x += r.v * dt;
      if (r.x >= 420) { r.x = 420; r.done = true; g.order.push(r); }
    });
    if (runners[0].done || g.order.length >= 3) { g.end += dt; if (g.end > 1 && !g.over) finishPetRace4c(g); }
  };
  g.draw = function (c) {
    c.fillStyle = '#8fcf7f'; c.fillRect(0, 0, 480, 220);
    runners.forEach(function (r, i) {
      var y = 36 + i * 46;
      c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(0, y - 20, 480, 40);
      drawPetOn(c, r.id, r.x, y);
      if (r.you) { c.fillStyle = '#fff'; c.font = 'bold 12px Trebuchet MS, sans-serif'; c.fillText('You', r.x - 10, y - 20); }
    });
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(452, 6); c.lineTo(452, 214); c.stroke();
    c.fillStyle = '#e2322b'; c.fillRect(452, 6, 22, 14);
    c.fillStyle = '#143'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.fillText(g.msg, 10, 214);
  };
  playScreen4c('Pet race', cv, g);
}

function finishPetRace4c(g) {
  g.over = true;
  var place = g.order.indexOf(g.runners[0]) + 1;
  if (!place) place = 4;
  var coins = place === 1 ? 10 : place === 2 ? 5 : place === 3 ? 2 : 0;
  result4c('petrace', 'Pet race', place === 1 ? 'Your ' + PETS[g.mine].name + ' won the race!' : 'Your ' + PETS[g.mine].name + ' came number ' + place + '.', coins, petRaceIntro4c);
}

// ====================================================================================
// THE NEW PLACES (they go into PLACES, so the world map shows them)
// ====================================================================================

// Every new place is quiet (no random rocks or side jobs) and has no stars. mkPlace4c fills those in.
function mkPlace4c(o) {
  var base = { quiet: true, nostars: true, wave: {} };
  for (var k in o) base[k] = o[k];
  return base;
}

// A friendly little ghost. It smiles and has pink cheeks.
function drawGhost4c(c, x, y, s, alpha) {
  c.save();
  c.globalAlpha = alpha === undefined ? 0.85 : alpha;
  c.fillStyle = '#f4f8ff';
  c.beginPath(); c.arc(x, y - 4 * s, 16 * s, Math.PI, 0);
  c.lineTo(x + 16 * s, y + 16 * s); c.lineTo(x + 8 * s, y + 10 * s); c.lineTo(x, y + 16 * s); c.lineTo(x - 8 * s, y + 10 * s); c.lineTo(x - 16 * s, y + 16 * s);
  c.closePath(); c.fill();
  c.fillStyle = '#334'; c.beginPath(); c.arc(x - 5 * s, y - 6 * s, 2.4 * s, 0, 7); c.arc(x + 5 * s, y - 6 * s, 2.4 * s, 0, 7); c.fill();
  c.strokeStyle = '#334'; c.lineWidth = 1.6 * s; c.beginPath(); c.arc(x, y - 1 * s, 5 * s, 0.2, Math.PI - 0.2); c.stroke();
  c.fillStyle = 'rgba(255,130,160,0.6)'; c.beginPath(); c.arc(x - 10 * s, y - 1 * s, 3 * s, 0, 7); c.arc(x + 10 * s, y - 1 * s, 3 * s, 0, 7); c.fill();
  c.restore();
}

// A snowman pal for the snowball fight.
function drawSnowman4c(c, x, y, s, flash, hp) {
  c.fillStyle = flash > 0 ? '#ffd0d0' : '#fff';
  c.beginPath(); c.arc(x, y + 8 * s, 15 * s, 0, 7); c.arc(x, y - 10 * s, 11 * s, 0, 7); c.fill();
  c.strokeStyle = '#b8c8d8'; c.lineWidth = 2; c.beginPath(); c.arc(x, y + 8 * s, 15 * s, 0, 7); c.arc(x, y - 10 * s, 11 * s, 0, 7); c.stroke();
  c.fillStyle = '#222'; c.beginPath(); c.arc(x - 4 * s, y - 13 * s, 1.8 * s, 0, 7); c.arc(x + 4 * s, y - 13 * s, 1.8 * s, 0, 7); c.fill();
  c.fillStyle = '#f0801e'; c.beginPath(); c.moveTo(x, y - 10 * s); c.lineTo(x + 10 * s, y - 8 * s); c.lineTo(x, y - 6 * s); c.fill();
  c.fillStyle = '#e2322b'; c.fillRect(x - 12 * s, y - 20 * s, 24 * s, 5 * s); c.fillRect(x - 7 * s, y - 30 * s, 14 * s, 11 * s);
  for (var i = 0; i < hp; i++) { c.fillStyle = '#e2322b'; c.beginPath(); c.arc(x - 9 + i * 9, y - 38 * s, 3.5, 0, 7); c.fill(); }
}

// ---------- 46 and 47: the dungeon (five rooms, a shop room, a key and a boss) ----------

var DUNGEON_ROOMS = [
  { name: 'Entrance', hint: 'Beat the monsters. Then go through the door on the right.', queue: ['small', 'small', 'small'] },
  { name: 'Shop room', hint: 'Walk up to the shop counter to buy things. Then go on.', queue: [] },
  { name: 'Key room', hint: 'Beat the monsters. A key will appear!', queue: ['small', 'small', 'small', 'mid', 'mid'] },
  { name: 'Locked door room', hint: 'The big door needs the key. Beat the monsters first.', queue: ['mid', 'mid', 'mid', 'small', 'small'] },
  { name: 'Boss room', hint: 'Be brave!', queue: ['bearking'] }
];

// Walks the hero into room number n and fills the queue for that room.
function enterRoom4c(pl, n) {
  pl.room = n;
  monsters = []; badShots = []; shots = []; hazards = [];
  queue = DUNGEON_ROOMS[n].queue.slice();
  if (n !== 1 && n !== 4 && DUNGEON_RATE > 0) {
    var extra = Math.round(DUNGEON_RATE * r4cRnd(0, 2));
    for (var i = 0; i < extra; i++) queue.push('small');
  }
  shuffle(queue);
  if (n === 4) queue = ['bearking'];
  pl.keyItem = null; pl.msgT = 0; pl.cd = 1;
  if (n === 4) toast('The Bear King lost his crown and he is grumpy.');
  p.x = 50; p.y = H / 2; p.vx = 0; p.vy = 0;
  spawnTimer = 0.6;
  toast('Room ' + (n + 1) + ' of 5: ' + DUNGEON_ROOMS[n].name);
}

var DUNGEON = mkPlace4c({
  id: 'dungeon', name: 'The Dungeon', blurb: 'Five rooms, a shop, a key and a boss.', ground: '#55526a', lightText: true,
  story: 'A dungeon with five rooms! Beat the monsters in each room, then walk through the door on the right. Room 2 is a little shop. Find the key to open the big door. The Bear King is in the last room. He lost his crown and he is sad.',
  setup: function () { this.key = false; this.won = false; enterRoom4c(this, 0); },
  tick: function (dt) {
    var pl = this;
    if (pl.won) return true;
    pl.cd -= dt; pl.msgT -= dt;
    var clear = !queue.length && !monsters.length;
    monsters.forEach(function (m) { if (m.kind === 'bearking') m.bar = true; });
    if (pl.room === 2 && clear && !pl.keyItem && !pl.key) { pl.keyItem = { x: 400, y: 250 }; toast('A key appeared!'); }
    if (pl.keyItem && heroNear(pl.keyItem, 30)) { pl.key = true; pl.keyItem = null; toast('You got the dungeon key!'); beep(900, 0.15); }
    if (pl.room === 1 && pl.cd <= 0 && heroNear({ x: 400, y: 190 }, 50)) { pl.cd = 3; dungeonShop4c(pl); return true; }
    var open = clear && (pl.room !== 3 || pl.key);
    if (p.x > W - 28 && pl.room < 4) {
      if (open) { enterRoom4c(pl, pl.room + 1); return true; }
      else {
        p.x = W - 32;
        if (pl.msgT <= 0) { pl.msgT = 2.5; toast(clear ? 'The big door is locked. Find the key in room 3!' : 'The door is shut. Beat the monsters first!'); }
      }
    }
    if (pl.room === 4 && clear && !pl.won) { pl.won = true; award('dungeon'); toast('The Bear King found his crown behind the door. He says thank you!'); placeWinScreen(); }
    return true;
  },
  draw: function (c) {
    var pl = this, n = pl.room || 0;
    c.fillStyle = '#6a6780';
    for (var i = 0; i < 10; i++) for (var j = 0; j < 6; j++) if ((i + j) % 2) c.fillRect(i * 80, 30 + j * 78, 80, 78);
    c.fillStyle = '#3a384a'; c.fillRect(0, 0, W, 30); c.fillRect(0, H - 14, W, 14); c.fillRect(0, 0, 12, H);
    for (var t = 0; t < 4; t++) {
      var tx = 120 + t * 190;
      c.fillStyle = '#7a5a34'; c.fillRect(tx - 3, 8, 6, 14);
      c.fillStyle = 'rgba(255,170,40,' + (0.7 + 0.3 * Math.sin(clock * 9 + t)) + ')'; c.beginPath(); c.arc(tx, 6, 7, 0, 7); c.fill();
    }
    // the door on the right
    var clear = !queue.length && !monsters.length, open = clear && (n !== 3 || pl.key) && n < 4;
    if (n < 4) {
      c.fillStyle = open ? '#1a1822' : '#8a5a2b'; roundBox(c, W - 22, 190, 22, 120, 6); c.fill();
      if (!open) {
        c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(W - 11, 250, 7, 0, 7); c.fill();
        c.fillStyle = '#222'; c.fillRect(W - 12, 250, 2, 6);
      } else { c.fillStyle = 'rgba(255,230,120,' + (0.4 + 0.3 * Math.sin(clock * 6)) + ')'; c.fillRect(W - 14, 200, 6, 100); }
    }
    if (n === 1) {
      c.fillStyle = '#9a6a3a'; roundBox(c, 330, 205, 140, 36, 8); c.fill();
      c.fillStyle = '#e2572b'; c.fillRect(335, 196, 130, 12);
      drawHero(c, 400, 160, FRIEND_LOOKS[1], 1.57, 0, 1.1, 0, 'none');
      c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(360, 223, 7, 0, 7); c.arc(400, 223, 7, 0, 7); c.arc(440, 223, 7, 0, 7); c.fill();
    }
    if (pl.keyItem) {
      var k = pl.keyItem, g = 0.6 + 0.4 * Math.sin(clock * 6);
      c.fillStyle = 'rgba(255,240,150,' + (0.35 * g) + ')'; c.beginPath(); c.arc(k.x, k.y, 30, 0, 7); c.fill();
      c.strokeStyle = '#ffd84a'; c.lineWidth = 5; c.beginPath(); c.arc(k.x - 8, k.y, 8, 0, 7); c.moveTo(k.x, k.y); c.lineTo(k.x + 22, k.y); c.moveTo(k.x + 16, k.y); c.lineTo(k.x + 16, k.y + 9); c.stroke();
    }
    if (n === 4) { c.fillStyle = 'rgba(255,216,74,0.25)'; c.beginPath(); c.arc(W / 2, H / 2, 150, 0, 7); c.fill(); }
  },
  things: function (c) {
    var pl = this;
    placeNote(c, pl, 'Room ' + ((pl.room || 0) + 1) + ' of 5' + (pl.key ? '   You have the key!' : '') + '   ' + DUNGEON_ROOMS[pl.room || 0].hint);
  }
});
PLACES.push(DUNGEON);

// The little shop in room two. Buy things, then Leave.
function dungeonShop4c(pl, said) {
  function buy(price, what, fn) {
    return button(what + ' (' + price + ' coins)', 'card', function () {
      if (p.coins < price) { dungeonShop4c(pl, 'Oh dear. You need ' + price + ' coins for that.'); return; }
      p.coins -= price; fn();
      dungeonShop4c(pl, 'Thank you! Here you go.');
    });
  }
  show([
    el('h2', 'Dungeon shop'),
    el('p', '"' + (said || 'Welcome! Everything is cheap.') + '" ' + purse()),
    row([
      buy(8, 'Hearts snack', function () { p.hp = p.maxHp; }),
      buy(10, 'Potion', function () { p.potions += 1; }),
      buy(6, 'Fast shoes', function () { p.fast = Math.max(p.fast, 25); })
    ]),
    button('Leave the shop', 'big', function () { pl.cd = 2; p.y = Math.min(H - 40, p.y + 70); backToPlay(); })
  ]);
}

// ---------- 54: snowball fight (no weapons, just snowballs) ----------

// The hero throws a snowball the way they are facing.
function throwSnow4c(h) {
  var pl = place;
  if (!pl || pl.throwCool > 0 || pl.done) return;
  pl.throwCool = 0.35;
  pl.balls.push({ x: h.x + Math.cos(h.facing) * 20, y: h.y + Math.sin(h.facing) * 20, vx: Math.cos(h.facing) * 430, vy: Math.sin(h.facing) * 430, mine: true });
  beep(520, 0.04);
}

var SNOWFIGHT = mkPlace4c({
  id: 'snowfight', name: 'Snowball Fight', blurb: 'No swords. Throw snowballs!', ground: '#eaf3ff', snow: true,
  story: 'Snow day! The snowman pals want a snowball fight. There are no swords here. Press the hit key to throw snowballs. Hit each snowman 3 times. Dodge their snowballs!',
  setup: function () {
    this.balls = []; this.throwCool = 0; this.done = false; this.endT = 0;
    this.foes = [];
    for (var i = 0; i < 4; i++) this.foes.push({ x: 560 + (i % 2) * 120, y: 110 + i * 85, hp: 3, flash: 0, t: r4cRnd(1, 2.5), vx: 0, vy: 0, mt: 0 });
    p.x = 120; p.y = H / 2;
  },
  tick: function (dt) {
    var pl = this;
    if (pl.done) { pl.endT -= dt; if (pl.endT <= 0 && !pl.shown) { pl.shown = true; placeWinScreen(); } return true; }
    pl.throwCool = Math.max(0, pl.throwCool - dt);
    pl.foes.forEach(function (f) {
      f.flash = Math.max(0, f.flash - dt);
      if (OPP4C_RATE <= 0) return;
      f.mt -= dt;
      if (f.mt <= 0) { f.mt = r4cRnd(0.8, 1.8); f.vx = r4cRnd(-50, 50); f.vy = r4cRnd(-50, 50); if (f.x < 450) f.vx = Math.abs(f.vx); }
      f.x = r4cClamp(f.x + f.vx * dt, 330, W - 30); f.y = r4cClamp(f.y + f.vy * dt, 60, H - 50);
      f.t -= dt;
      if (f.t <= 0) {
        f.t = r4cRnd(1.8, 3) / OPP4C_RATE;
        var a = Math.atan2(p.y - f.y, p.x - f.x) + r4cRnd(-0.15, 0.15);
        pl.balls.push({ x: f.x, y: f.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, mine: false });
      }
    });
    pl.balls = pl.balls.filter(function (b) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < -10 || b.x > W + 10 || b.y < -10 || b.y > H + 10) return false;
      if (b.mine) {
        for (var k = 0; k < pl.foes.length; k++) {
          var f = pl.foes[k];
          if (f.hp > 0 && Math.hypot(f.x - b.x, f.y - 6 - b.y) < 24) {
            f.hp -= 1; f.flash = 0.25; beep(300, 0.06);
            for (var j = 0; j < 6; j++) effects.push({ type: 'bit', x: b.x, y: b.y, vx: r4cRnd(-80, 80), vy: r4cRnd(-80, 80), life: 0.4, color: '#ffffff' });
            if (f.hp <= 0) toast('Splat! One snowman pal is out.');
            return false;
          }
        }
      } else if (heroNear(b, 20)) { hurtHero(1); return false; }
      return true;
    });
    pl.foes = pl.foes.filter(function (f) { return f.hp > 0; });
    if (!pl.foes.length && !pl.done) { pl.done = true; pl.endT = 1.2; toast('You win the snowball fight!'); }
    return true;
  },
  draw: function (c) {
    c.fillStyle = '#d8e8f6';
    for (var i = 0; i < 9; i++) { c.beginPath(); c.ellipse((i * 97 + 30) % W, (i * 71 + 40) % H, 40, 14, 0, 0, 7); c.fill(); }
    c.fillStyle = '#9fd0f0'; c.fillRect(W / 2 - 3, 40, 6, H - 80);    // the line between the two sides
    c.fillStyle = '#fff';
    for (var s = 0; s < 18; s++) { c.beginPath(); c.arc((s * 53 + clock * 20) % W, (s * 91 + clock * 40) % H, 2.5, 0, 7); c.fill(); }
  },
  things: function (c) {
    var pl = this;
    (pl.foes || []).forEach(function (f) { drawSnowman4c(c, f.x, f.y, 1, f.flash, f.hp); });
    (pl.balls || []).forEach(function (b) {
      c.fillStyle = b.mine ? '#ffffff' : '#dff0ff'; c.beginPath(); c.arc(b.x, b.y, 7, 0, 7); c.fill();
      c.strokeStyle = b.mine ? '#7fb0e0' : '#e2572b'; c.lineWidth = 2; c.stroke();
    });
    placeNote(c, pl, 'Snowmen left: ' + (pl.foes || []).length + '   Press the hit key to throw!');
  }
});
PLACES.push(SNOWFIGHT);

// In the snowball fight the hit key throws snowballs and the powers sleep.
var oldSwingSword4c = swingSword;
swingSword = function (h) {
  if (place && place.snow && playing) { if (h === p) throwSnow4c(h); return; }
  if (place && place.ballgame) return;
  oldSwingSword4c(h);
};

var oldUsePower4c = usePower;
usePower = function (i) {
  if (place && (place.snow || place.ballgame)) { toast('Your powers are asleep in this game.'); return; }
  oldUsePower4c(i);
};

// ---------- 55: ball game (kick the ball into the monsters' goal, first to 3) ----------

var BALLGAME = mkPlace4c({
  id: 'ballgame', name: 'Ball Game', blurb: 'Kick the ball into the goal. First to 3!', ground: '#7fd070', ballgame: true,
  story: 'It is a ball game against the Goal Gobblers! Walk into the ball to push it. Press the hit key near the ball to kick it hard. Get the ball into the goal on the right. The first team to score 3 goals wins!',
  setup: function () {
    this.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
    this.score = 0; this.theirs = 0; this.freeze = 0.8; this.over = false; this.kickCool = 0; this.say = '';
    this.gob = [{ x: 600, y: 150 }, { x: 600, y: 350 }];
    p.x = 250; p.y = H / 2;
  },
  tick: function (dt) {
    var pl = this, b = pl.ball;
    if (pl.over) return true;
    pl.kickCool = Math.max(0, pl.kickCool - dt);
    if (pl.freeze > 0) { pl.freeze -= dt; return true; }
    // the Gobblers chase the ball and push it towards your goal
    pl.gob.forEach(function (g) {
      if (OPP4C_RATE <= 0) return;
      var tx = b.x + 26, ty = b.y + (g.y < H / 2 ? -6 : 6);
      var d = Math.hypot(tx - g.x, ty - g.y) || 1, sp = 85 * OPP4C_RATE;
      g.x += (tx - g.x) / d * sp * dt; g.y += (ty - g.y) / d * sp * dt;
      var gd = Math.hypot(b.x - g.x, b.y - g.y);
      if (gd < 14 + 20 && gd > 0) { b.vx = (b.x - g.x) / gd * 200 - 40; b.vy = (b.y - g.y) / gd * 200; }
    });
    // you push the ball when you walk into it, and kick it harder with the hit key
    var hd = Math.hypot(b.x - p.x, b.y - p.y);
    if (hd < 14 + 22 && hd > 0) {
      var kick = (keys.Space || swordHeld) && pl.kickCool <= 0;
      var sp2 = kick ? 520 : 250;
      b.vx = (b.x - p.x) / hd * sp2; b.vy = (b.y - p.y) / hd * sp2;
      if (kick) { pl.kickCool = 0.4; beep(260, 0.08); }
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    var fr = Math.pow(0.4, dt); b.vx *= fr; b.vy *= fr;
    if (b.y < 52) { b.y = 52; b.vy = Math.abs(b.vy); }
    if (b.y > H - 40) { b.y = H - 40; b.vy = -Math.abs(b.vy); }
    var inMouth = Math.abs(b.y - H / 2) < 70;
    if (b.x < 24 && !inMouth) { b.x = 24; b.vx = Math.abs(b.vx); }
    if (b.x > W - 24 && !inMouth) { b.x = W - 24; b.vx = -Math.abs(b.vx); }
    if (b.x > W - 14 && inMouth) { pl.score += 1; ballGoal4c(pl, true); }
    else if (b.x < 14 && inMouth) { pl.theirs += 1; ballGoal4c(pl, false); }
    return true;
  },
  draw: function (c) {
    for (var i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#74c864' : '#7fd070'; c.fillRect(i * 100, 40, 100, H - 80); }
    c.strokeStyle = '#fff'; c.lineWidth = 4;
    c.strokeRect(20, 40, W - 40, H - 80);
    c.beginPath(); c.moveTo(W / 2, 40); c.lineTo(W / 2, H - 40); c.stroke();
    c.beginPath(); c.arc(W / 2, H / 2, 50, 0, 7); c.stroke();
    // the two goals
    c.fillStyle = 'rgba(63,143,224,0.55)'; c.fillRect(0, H / 2 - 70, 24, 140);
    c.fillStyle = 'rgba(226,87,43,0.55)'; c.fillRect(W - 24, H / 2 - 70, 24, 140);
  },
  things: function (c) {
    var pl = this;
    (pl.gob || []).forEach(function (g) {
      c.fillStyle = '#b565c9'; c.beginPath(); c.arc(g.x, g.y, 20, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(g.x - 7, g.y - 5, 5, 0, 7); c.arc(g.x + 7, g.y - 5, 5, 0, 7); c.fill();
      c.fillStyle = '#222'; c.beginPath(); c.arc(g.x - 7, g.y - 5, 2.2, 0, 7); c.arc(g.x + 7, g.y - 5, 2.2, 0, 7); c.fill();
      c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.arc(g.x, g.y + 5, 7, 0.2, Math.PI - 0.2); c.stroke();
    });
    var b = pl.ball;
    if (b) {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(b.x, b.y + 12, 12, 5, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, 13, 0, 7); c.fill();
      c.strokeStyle = '#222'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#222'; c.beginPath(); c.arc(b.x, b.y, 4, 0, 7); c.fill();
    }
    c.fillStyle = 'rgba(0,0,0,0.65)'; c.font = 'bold 22px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('You ' + pl.score + '  -  ' + pl.theirs + ' Gobblers', W / 2, 30);
    c.textAlign = 'left';
    placeNote(c, pl, pl.say || 'Push the ball into the goal on the right!');
  }
});
PLACES.push(BALLGAME);

// Someone scored. Three goals wins.
function ballGoal4c(pl, mine) {
  var b = pl.ball;
  b.x = W / 2; b.y = H / 2; b.vx = 0; b.vy = 0;
  pl.gob[0].x = 600; pl.gob[0].y = 150; pl.gob[1].x = 600; pl.gob[1].y = 350;
  p.x = 250; p.y = H / 2;
  pl.freeze = 1;
  beep(mine ? 900 : 250, 0.3);
  if (pl.score >= 3) { pl.over = true; pl.say = 'You won the ball game!'; placeWinScreen(); }
  else if (pl.theirs >= 3) { pl.over = true; placeLostScreen(); }
  else { pl.say = mine ? 'GOAL! You scored!' : 'The Gobblers scored. Never mind!'; toast(pl.say); }
}

// ---------- 63: fog maze key hunt ----------

var MAZE4C = { cols: 10, rows: 6, cell: 70, ox: 50, oy: 40 };

// Makes a maze where every cell can be reached. Returns the wall boxes.
function makeMaze4c() {
  var m = MAZE4C, cols = m.cols, rows = m.rows, seen = [], openR = [], openD = [], r, c;
  for (r = 0; r < rows; r++) { seen.push([]); openR.push([]); openD.push([]); for (c = 0; c < cols; c++) { seen[r].push(false); openR[r].push(false); openD[r].push(false); } }
  var stack = [[0, 0]]; seen[0][0] = true;
  while (stack.length) {
    var cur = stack[stack.length - 1], opts = [];
    if (cur[0] > 0 && !seen[cur[1]][cur[0] - 1]) opts.push([-1, 0]);
    if (cur[0] < cols - 1 && !seen[cur[1]][cur[0] + 1]) opts.push([1, 0]);
    if (cur[1] > 0 && !seen[cur[1] - 1][cur[0]]) opts.push([0, -1]);
    if (cur[1] < rows - 1 && !seen[cur[1] + 1][cur[0]]) opts.push([0, 1]);
    if (!opts.length) { stack.pop(); continue; }
    var o = r4cPick(opts), nx = cur[0] + o[0], ny = cur[1] + o[1];
    if (o[0] === 1) openR[cur[1]][cur[0]] = true;
    if (o[0] === -1) openR[ny][nx] = true;
    if (o[1] === 1) openD[cur[1]][cur[0]] = true;
    if (o[1] === -1) openD[ny][nx] = true;
    seen[ny][nx] = true; stack.push([nx, ny]);
  }
  var walls = [], t = 10;
  walls.push({ x: m.ox - t, y: m.oy - t, w: cols * m.cell + t * 2, h: t }, { x: m.ox - t, y: m.oy + rows * m.cell, w: cols * m.cell + t * 2, h: t });
  walls.push({ x: m.ox - t, y: m.oy - t, w: t, h: rows * m.cell + t * 2 }, { x: m.ox + cols * m.cell, y: m.oy - t, w: t, h: rows * m.cell + t * 2 });
  for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
    if (c < cols - 1 && !openR[r][c]) walls.push({ x: m.ox + (c + 1) * m.cell - t / 2, y: m.oy + r * m.cell - t / 2, w: t, h: m.cell + t });
    if (r < rows - 1 && !openD[r][c]) walls.push({ x: m.ox + c * m.cell - t / 2, y: m.oy + (r + 1) * m.cell - t / 2, w: m.cell + t, h: t });
  }
  return walls;
}

function mazeCenter4c(c, r) { return { x: MAZE4C.ox + c * MAZE4C.cell + MAZE4C.cell / 2, y: MAZE4C.oy + r * MAZE4C.cell + MAZE4C.cell / 2 }; }

// Is a circle at (x, y) touching any wall?
function wallHit4c(pl, x, y) {
  var rad = 10;
  for (var i = 0; i < pl.walls.length; i++) {
    var w = pl.walls[i];
    var nx = r4cClamp(x, w.x, w.x + w.w), ny = r4cClamp(y, w.y, w.y + w.h);
    if ((x - nx) * (x - nx) + (y - ny) * (y - ny) < rad * rad) return true;
  }
  return false;
}

// Moves the hero from where they were to where they want to be, but stops at walls.
function slideInMaze4c(pl) {
  var x = pl.px, y = pl.py, tx = p.x, ty = p.y, steps, i, sx, sy;
  steps = Math.max(1, Math.ceil(Math.abs(tx - x) / 4));
  sx = (tx - x) / steps;
  for (i = 0; i < steps; i++) { if (wallHit4c(pl, x + sx, y)) break; x += sx; }
  steps = Math.max(1, Math.ceil(Math.abs(ty - y) / 4));
  sy = (ty - y) / steps;
  for (i = 0; i < steps; i++) { if (wallHit4c(pl, x, y + sy)) break; y += sy; }
  p.x = x; p.y = y;
}

var FOGMAZE = mkPlace4c({
  id: 'fogmaze', name: 'Fog Maze', blurb: 'Find three keys in the fog.', ground: '#c8d0dc', fog4: true,
  story: 'A thick, silly fog has covered the maze! You can only see a little way. Find the three shiny keys. They twinkle through the fog. Then go to the gate in the bottom right corner. You have 2 minutes.',
  setup: function () {
    var m = MAZE4C, cells = [], c, r;
    this.walls = makeMaze4c();
    for (r = 0; r < m.rows; r++) for (c = 0; c < m.cols; c++) if ((c || r) && !(c === m.cols - 1 && r === m.rows - 1)) cells.push([c, r]);
    shuffle(cells);
    this.keys = cells.slice(0, 3).map(function (k) { return mazeCenter4c(k[0], k[1]); });
    this.statueCell = mazeCenter4c(cells[3][0], cells[3][1]);
    this.exit = mazeCenter4c(m.cols - 1, m.rows - 1);
    this.got = 0; this.time = 120; this.won = false; this.msgT = 0;
    var s = mazeCenter4c(0, 0);
    p.x = s.x; p.y = s.y; this.px = p.x; this.py = p.y;
  },
  tick: function (dt) {
    var pl = this;
    if (pl.won) return true;
    pl.time -= dt; pl.msgT -= dt;
    slideInMaze4c(pl);
    pl.px = p.x; pl.py = p.y;
    pl.keys = pl.keys.filter(function (k) {
      if (heroNear(k, 24)) { pl.got += 1; toast('A key! ' + pl.got + ' of 3.'); beep(900, 0.12); return false; }
      return true;
    });
    if (heroNear(pl.exit, 30)) {
      if (pl.got >= 3) { pl.won = true; placeWinScreen(); }
      else if (pl.msgT <= 0) { pl.msgT = 3; toast('The gate needs 3 keys. You have ' + pl.got + '.'); }
    }
    if (!pl.won && pl.time <= 0) { pl.won = true; toast('The fog is gone, but time ran out. Try again!'); placeLostScreen(); }
    return true;
  },
  draw: function (c) {
    var pl = this, m = MAZE4C;
    c.fillStyle = '#e8ecf4'; c.fillRect(m.ox, m.oy, m.cols * m.cell, m.rows * m.cell);
    c.fillStyle = '#6a7488';
    (pl.walls || []).forEach(function (w) { c.fillRect(w.x, w.y, w.w, w.h); });
    var e = pl.exit;
    if (e) {
      c.fillStyle = pl.got >= 3 ? '#3fae5f' : '#8a5a2b'; roundBox(c, e.x - 22, e.y - 22, 44, 44, 8); c.fill();
      c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(e.x, e.y, 6, 0, 7); c.fill();
    }
    (pl.keys || []).forEach(function (k) { drawKey4c(c, k.x, k.y, 1); });
  },
  top4c: function (c) {
    var pl = this;
    drawDark(130);
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Keys ' + (pl.got || 0) + ' of 3   Time ' + Math.max(0, Math.ceil(pl.time || 0)), W / 2, H - 10);
    c.textAlign = 'left';
    // the keys twinkle through the fog so you know which way to go
    (pl.keys || []).forEach(function (k) {
      var a = 0.35 + 0.3 * Math.sin(clock * 5 + k.x);
      c.fillStyle = 'rgba(255,240,150,' + a + ')'; c.beginPath(); c.arc(k.x, k.y, 9, 0, 7); c.fill();
    });
  },
  fix4c: function () {
    if (statue3c) { statue3c.x = this.statueCell.x; statue3c.y = this.statueCell.y; }
  }
});
PLACES.push(FOGMAZE);

// A little golden key.
function drawKey4c(c, x, y, s) {
  c.strokeStyle = '#ffd84a'; c.lineWidth = 4 * s;
  c.beginPath(); c.arc(x - 7 * s, y, 6 * s, 0, 7); c.moveTo(x - 1 * s, y); c.lineTo(x + 16 * s, y); c.moveTo(x + 11 * s, y); c.lineTo(x + 11 * s, y + 7 * s); c.stroke();
}

// ---------- 64: the ghost ship (friendly spooky) ----------

var SHIP_LOST4C = [
  { name: 'captain hat', color: '#2a3a8a' }, { name: 'spyglass', color: '#c9853f' }, { name: 'treasure map', color: '#e8d49a' },
  { name: 'compass', color: '#ffd84a' }, { name: 'tea cup', color: '#e05fb5' }
];

var GHOSTSHIP = mkPlace4c({
  id: 'ghostship', name: 'Ghost Ship', blurb: 'Help the friendly ghost crew.', ground: '#2b4a6f', lightText: true, boat: true,
  story: 'A ghost ship floats in the moonlight. The ghost crew are very friendly. They are silly and like to say Boo. Captain Bo lost 5 things on deck. Can you find them all?',
  setup: function () {
    var spots = [], n, tries;
    for (n = 0; n < 5; n++) {
      tries = 0;
      var s;
      do { s = { x: r4cRnd(200, 600), y: r4cRnd(160, 340) }; tries += 1; }
      while (tries < 30 && (Math.hypot(s.x - 400, s.y - 250) < 40 || spots.some(function (o) { return Math.hypot(o.x - s.x, o.y - s.y) < 90; })));
      spots.push(s);
    }
    this.things4c = spots.map(function (s, i) { return { x: s.x, y: s.y, i: i }; });
    this.ghosts = [];
    for (n = 0; n < 4; n++) this.ghosts.push({ x: r4cRnd(200, 600), y: r4cRnd(160, 340), ph: r4cRnd(0, 6), boo: r4cRnd(2, 4), say: '', sayT: 0 });
    this.got = 0; this.won = false; this.endT = 0;
    p.x = 400; p.y = 250;
  },
  tick: function (dt) {
    var pl = this;
    if (pl.won) { pl.endT -= dt; if (pl.endT <= 0 && !pl.shown) { pl.shown = true; placeWinScreen(); } return true; }
    pl.things4c = pl.things4c.filter(function (t) {
      if (heroNear(t, 26)) { pl.got += 1; toast('You found the ' + SHIP_LOST4C[t.i].name + '! ' + pl.got + ' of 5.'); beep(800, 0.1); return false; }
      return true;
    });
    pl.ghosts.forEach(function (g) {
      g.ph += dt; g.sayT -= dt; g.boo -= dt;
      g.x += Math.cos(g.ph * 0.7) * 22 * dt; g.y += Math.sin(g.ph * 0.9) * 18 * dt;
      g.x = r4cClamp(g.x, 190, 610); g.y = r4cClamp(g.y, 150, 350);
      // a prank: a ghost floats over, says Boo and gives you a gentle bump. It never hurts.
      if (GHOST_RATE > 0 && g.boo <= 0 && Math.hypot(g.x - p.x, g.y - p.y) < 70) {
        g.boo = r4cRnd(4, 7) / GHOST_RATE; g.say = r4cPick(['Boo! Hee hee!', 'Wooo! Just joking!', 'Boo! Did I scare you? Sorry!']); g.sayT = 1.6;
        var d = Math.hypot(p.x - g.x, p.y - g.y) || 1;
        p.x += (p.x - g.x) / d * 40; p.y += (p.y - g.y) / d * 40;
      }
    });
    if (pl.got >= 5 && !pl.won) { pl.won = true; pl.endT = 1.6; toast('Captain Bo: "Thank you! You found everything!"'); }
    return true;
  },
  draw: function (c) {
    var pl = this;
    c.fillStyle = 'rgba(255,255,255,0.14)';
    for (var i = 0; i < 10; i++) { c.beginPath(); c.arc((i * 83 + clock * 12) % W, 60 + (i * 47) % 380, 22 + (i % 3) * 8, 0, 7); c.fill(); }
    c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(700, 70, 34, 0, 7); c.fill();
    c.fillStyle = '#6a4a2a'; roundBox(c, 150, 110, 500, 280, 40); c.fill();
    c.fillStyle = '#9a7040'; roundBox(c, 165, 125, 470, 250, 30); c.fill();
    c.strokeStyle = '#7a5530'; c.lineWidth = 2;
    for (var j = 0; j < 8; j++) { c.beginPath(); c.moveTo(165, 150 + j * 30); c.lineTo(635, 150 + j * 30); c.stroke(); }
    c.fillStyle = '#4a2f1a'; c.fillRect(392, 60, 16, 90);
    c.fillStyle = 'rgba(240,240,255,0.8)'; c.beginPath(); c.moveTo(408, 64); c.lineTo(470, 100); c.lineTo(408, 140); c.fill();
    // lanterns
    [[190, 140], [610, 140], [190, 360], [610, 360]].forEach(function (l) {
      c.fillStyle = 'rgba(255,220,120,' + (0.25 + 0.1 * Math.sin(clock * 4 + l[0])) + ')'; c.beginPath(); c.arc(l[0], l[1], 26, 0, 7); c.fill();
      c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(l[0], l[1], 6, 0, 7); c.fill();
    });
    (pl.things4c || []).forEach(function (t) {
      var info = SHIP_LOST4C[t.i];
      c.fillStyle = 'rgba(255,255,200,' + (0.25 + 0.15 * Math.sin(clock * 5 + t.i)) + ')'; c.beginPath(); c.arc(t.x, t.y, 24, 0, 7); c.fill();
      c.fillStyle = info.color;
      if (t.i === 0) { c.beginPath(); c.arc(t.x, t.y, 12, Math.PI, 0); c.fill(); c.fillRect(t.x - 14, t.y, 28, 5); }
      else if (t.i === 1) { c.fillRect(t.x - 14, t.y - 4, 28, 8); c.fillRect(t.x + 8, t.y - 7, 6, 14); }
      else if (t.i === 2) { c.fillRect(t.x - 12, t.y - 9, 24, 18); c.fillStyle = '#e2322b'; c.fillRect(t.x - 4, t.y - 3, 8, 3); }
      else if (t.i === 3) { c.beginPath(); c.arc(t.x, t.y, 11, 0, 7); c.fill(); c.strokeStyle = '#e2322b'; c.lineWidth = 2; c.beginPath(); c.moveTo(t.x, t.y - 8); c.lineTo(t.x, t.y + 8); c.stroke(); }
      else { c.fillRect(t.x - 8, t.y - 6, 16, 12); c.beginPath(); c.arc(t.x + 10, t.y, 5, -1.5, 1.5); c.stroke(); }
    });
  },
  things: function (c) {
    var pl = this;
    (pl.ghosts || []).forEach(function (g) {
      drawGhost4c(c, g.x, g.y + Math.sin(g.ph * 2) * 4, 1.1, 0.8);
      if (g.sayT > 0) drawBubble(c, g.say, g.x, g.y - 40);
    });
    drawGhost4c(c, 560, 140, 1.5, 0.9);
    c.fillStyle = '#2a3a8a'; c.beginPath(); c.arc(560, 124, 12, Math.PI, 0); c.fill(); c.fillRect(546, 124, 28, 4);
    placeNote(c, pl, 'Captain Bo lost 5 things. Found: ' + (pl.got || 0) + ' of 5');
  },
  fix4c: function () {
    if (statue3c) { statue3c.x = r4cRnd(220, 580); statue3c.y = r4cRnd(170, 340); }
  }
});
PLACES.push(GHOSTSHIP);

// ---------- 65: the moon (floaty, slow, drifting) ----------

var MOON = mkPlace4c({
  id: 'moon', name: 'The Moon', blurb: 'Floaty and slow. Collect moon stars!', ground: '#8f90a8', floaty: true, wind: true, lightText: true,
  story: 'You are on the moon! Everything is floaty and slow, and you drift like a feather. Craters go boing and fling you away. Collect 8 shiny moon stars.',
  setup: function () {
    var n;
    this.windA = r4cRnd(0, 6); this.windT = 99;
    this.craters = []; this.stars = []; this.got = 0; this.won = false; this.boingT = 0;
    for (n = 0; n < 6; n++) this.craters.push({ x: r4cRnd(90, 710), y: r4cRnd(100, 420), r: r4cRnd(28, 42) });
    for (n = 0; n < 8; n++) {
      var s, tries = 0;
      do { s = { x: r4cRnd(60, 740), y: r4cRnd(70, 440), ph: r4cRnd(0, 6) }; tries += 1; }
      while (tries < 40 && (Math.hypot(s.x - p.x, s.y - p.y) < 90 || moonOnCrater4c(this, s.x, s.y)));
      this.stars.push(s);
    }
    this.bunnies = [];
    for (n = 0; n < 3; n++) this.bunnies.push({ x: r4cRnd(60, 740), y: r4cRnd(80, 440), ph: r4cRnd(0, 6) });
  },
  tick: function (dt) {
    var pl = this;
    if (pl.won) return true;
    pl.windA += dt * 0.35;    // the drift slowly turns round
    pl.boingT -= dt;
    pl.stars = pl.stars.filter(function (s) {
      if (heroNear(s, 26)) { pl.got += 1; toast('Moon star ' + pl.got + ' of 8!'); beep(700 + pl.got * 60, 0.1); return false; }
      return true;
    });
    // a crater makes you go boing and sends you floating off
    if (WILD4C_RATE > 0 && pl.boingT <= 0 && !p.riding) {
      for (var k = 0; k < pl.craters.length; k++) {
        var cr = pl.craters[k];
        if (Math.hypot(p.x - cr.x, p.y - cr.y) < cr.r * 0.7) {
          pl.boingT = 1.2;
          var a = r4cRnd(0, 6.3);
          p.vx = Math.cos(a) * 420; p.vy = Math.sin(a) * 420;
          toast('Boing!'); beep(320, 0.15);
          break;
        }
      }
    }
    if (pl.got >= 8) { pl.won = true; placeWinScreen(); }
    return true;
  },
  draw: function (c) {
    var pl = this, i;
    c.fillStyle = '#fff';
    for (i = 0; i < 30; i++) { c.globalAlpha = 0.3 + 0.3 * Math.sin(clock * 2 + i); c.fillRect((i * 97) % W, (i * 53) % H, 2, 2); }
    c.globalAlpha = 1;
    (pl.craters || []).forEach(function (cr) {
      c.fillStyle = '#6f7088'; c.beginPath(); c.ellipse(cr.x, cr.y, cr.r, cr.r * 0.7, 0, 0, 7); c.fill();
      c.fillStyle = '#7a7b94'; c.beginPath(); c.ellipse(cr.x - 3, cr.y - 3, cr.r * 0.8, cr.r * 0.5, 0, 0, 7); c.fill();
    });
    (pl.bunnies || []).forEach(function (b) {
      var hop = Math.abs(Math.sin(clock * 1.2 + b.ph)) * 26;
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(b.x, b.y - hop, 11, 9, 0, 0, 7); c.fill();
      c.fillRect(b.x - 7, b.y - hop - 24, 4, 14); c.fillRect(b.x + 3, b.y - hop - 24, 4, 14);
      c.fillStyle = '#333'; c.beginPath(); c.arc(b.x + 4, b.y - hop - 2, 1.6, 0, 7); c.fill();
    });
    (pl.stars || []).forEach(function (s) {
      var g = 0.6 + 0.4 * Math.sin(clock * 4 + s.ph);
      c.fillStyle = 'rgba(255,240,150,' + (0.3 * g) + ')'; c.beginPath(); c.arc(s.x, s.y, 24, 0, 7); c.fill();
      drawStarShape(c, s.x, s.y, 13, '#ffd84a');
    });
  },
  things: function (c) {
    placeNote(c, this, 'Moon stars: ' + (this.got || 0) + ' of 8   Boing craters fling you!');
  }
});
PLACES.push(MOON);

function moonOnCrater4c(pl, x, y) {
  return pl.craters.some(function (cr) { return Math.hypot(cr.x - x, cr.y - y) < cr.r + 20; });
}

// ---------- 66: vine jungle (tangly vines and sticky mud) ----------

var VINEJUNGLE = mkPlace4c({
  id: 'vines', name: 'Vine Jungle', blurb: 'Swaying vines and sticky mud.', ground: '#3a8a46', lightText: true,
  story: 'Long vines sway all over this jungle. If one tangles you, you go slow. The mud is sticky too! Monkeys and spiders live here. Beat them all.',
  wave: { small: 4, spider: 3, monkey: 3 },
  setup: function () {
    var n;
    this.mud = []; this.vines = []; this.tangleT = 0;
    for (n = 0; n < 4; n++) this.mud.push({ x: r4cRnd(110, 690), y: r4cRnd(110, 420), r: r4cRnd(36, 56) });
    for (n = 0; n < 6; n++) this.vines.push({ x: 70 + n * 130 + r4cRnd(-20, 20), len: r4cRnd(120, 220), ph: r4cRnd(0, 6) });
  },
  tick: function (dt) {
    var pl = this;
    pl.tangleT -= dt;
    if (WILD4C_RATE <= 0) return false;
    pl.mud.forEach(function (m) {
      if (Math.hypot(p.x - m.x, p.y - m.y) < m.r) p.wrapped = Math.max(p.wrapped, 0.15);
    });
    pl.vines.forEach(function (v) {
      var tip = vineTip4c(v);
      if (Math.hypot(p.x - tip.x, p.y - tip.y) < 26) {
        p.wrapped = Math.max(p.wrapped, 0.6);
        if (pl.tangleT <= 0) { pl.tangleT = 4; toast('Tangled in a vine! Wiggle free.'); }
      }
    });
    return false;
  },
  draw: function (c) {
    var pl = this;
    c.fillStyle = 'rgba(20,80,30,0.35)';
    for (var i = 0; i < 12; i++) { c.beginPath(); c.arc((i * 89 + 30) % W, (i * 67 + 60) % H, 34, 0, 7); c.fill(); }
    (pl.mud || []).forEach(function (m) {
      c.fillStyle = '#6a4a2a'; c.beginPath(); c.ellipse(m.x, m.y, m.r, m.r * 0.7, 0, 0, 7); c.fill();
      c.fillStyle = '#7a5a36'; c.beginPath(); c.ellipse(m.x - 5, m.y - 4, m.r * 0.6, m.r * 0.35, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(m.x + Math.sin(clock * 2 + m.x) * m.r * 0.4, m.y, 4, 0, 7); c.fill();
    });
  },
  things: function (c) {
    var pl = this;
    c.strokeStyle = '#2f6f2a'; c.lineWidth = 6; c.lineCap = 'round';
    (pl.vines || []).forEach(function (v) {
      var tip = vineTip4c(v);
      c.beginPath(); c.moveTo(v.x, 0); c.quadraticCurveTo(v.x + (tip.x - v.x) * 0.2, v.len * 0.55, tip.x, tip.y); c.stroke();
      c.fillStyle = '#4fbf4a'; c.beginPath(); c.arc(tip.x, tip.y, 8, 0, 7); c.fill();
    });
    placeNote(c, pl, 'Vines tangle you and mud is sticky. ' + (queue.length + monsters.length) + ' monsters left.');
  }
});
PLACES.push(VINEJUNGLE);

// Where the loose end of a vine is right now.
function vineTip4c(v) {
  return { x: v.x + Math.sin(clock * 1.4 + v.ph) * 55, y: v.len };
}

// ---------- 67: wind-up toy land ----------

KINDS.windup = { r: 14, hp: 3, speed: 140, dmg: 1 };
KINDS.blockbot = { r: 20, hp: 7, speed: 50, dmg: 1 };
KINDS.teddy = { r: 28, hp: 14, speed: 42, dmg: 1, bar: true };
SPECIAL_LOOKS.windup = { name: 'Wind-up Mouse', color: '#e2572b' };
SPECIAL_LOOKS.blockbot = { name: 'Block Bot', color: '#3f8fe0' };
SPECIAL_LOOKS.teddy = { name: 'Grumpy Teddy', color: '#b0763a', ears: true };

var WINDUP = mkPlace4c({
  id: 'windup', name: 'Wind-up Toy Land', blurb: 'Toys that run down. Hit them when they stop!', ground: '#ffe0e8',
  story: 'This land is full of wind-up toys. They run fast, then they run down and stop. When the key stops turning, they can not hurt you. That is the time to hit them! A big teddy is grumpy at the end.',
  wave: { windup: 6, blockbot: 3 }, last: 'teddy',
  setup: function () { this.blocks = []; for (var n = 0; n < 8; n++) this.blocks.push({ x: r4cRnd(60, 740), y: r4cRnd(70, 440), s: r4cRnd(20, 34), col: r4cPick(['#e2572b', '#3f8fe0', '#f2c230', '#3fae5f']) }); },
  tick: function (dt) {
    monsters.forEach(function (m) {
      if (m.kind !== 'windup') return;
      m.wind = (m.wind || r4cRnd(0, 3)) + dt;
      var phase = m.wind % 4.2, running = phase < 2.7;
      m.speed = running ? KINDS.windup.speed : 0;
      m.dmg = running ? 1 : 0;
      m.stopped4c = !running;
    });
    return false;
  },
  draw: function (c) {
    c.fillStyle = 'rgba(255,255,255,0.45)';
    for (var i = 0; i < 10; i++) for (var j = 0; j < 7; j++) if ((i + j) % 2) c.fillRect(i * 80, j * 72, 80, 72);
    (this.blocks || []).forEach(function (b) {
      c.fillStyle = b.col; c.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s);
      c.fillStyle = 'rgba(255,255,255,0.7)'; c.font = 'bold ' + Math.round(b.s * 0.7) + 'px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText('ABC'.charAt(Math.round(b.x) % 3), b.x, b.y + b.s * 0.25); c.textAlign = 'left';
    });
  },
  things: function (c) { placeNote(c, this, 'Hit the wind-up toys when their key stops!'); },
  top4c: function (c) {
    // the key on the back of each wind-up mouse: it turns fast when running and stops when run down
    monsters.forEach(function (m) {
      if (m.kind !== 'windup') return;
      c.save(); c.translate(m.x, m.y - m.r - 4); c.rotate(m.stopped4c ? 0 : clock * 9);
      c.fillStyle = '#ffd84a'; c.fillRect(-9, -2, 18, 4); c.beginPath(); c.arc(-9, 0, 4, 0, 7); c.arc(9, 0, 4, 0, 7); c.fill();
      c.restore();
      if (m.stopped4c) { c.fillStyle = '#fff'; c.font = 'bold 12px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText('run down!', m.x, m.y - m.r - 16); c.textAlign = 'left'; }
    });
  }
});
PLACES.push(WINDUP);

// ---------- 68: bubble city under the sea ----------

var BUBBLECITY = mkPlace4c({
  id: 'bubblecity', name: 'Bubble City', blurb: 'Grab bubbles to breathe. Find pearls!', ground: '#1d6aa0', floaty: true, lightText: true,
  story: 'A city of bubbles at the bottom of the sea! Your air is going down. Grab the blue air bubbles to breathe. Grab 10 golden pearl bubbles to win. If your air runs out, your hearts go down, so keep swimming.',
  setup: function () {
    this.air = 100; this.pearls = 0; this.bub = []; this.nextAir = 0.5; this.nextPearl = 1; this.glub = 0; this.won = false;
    p.x = 400; p.y = 250;
  },
  tick: function (dt) {
    var pl = this;
    if (pl.won) return true;
    pl.air = Math.max(0, pl.air - 100 / 45 * AIR_RATE * dt);
    pl.nextAir -= dt; pl.nextPearl -= dt; pl.glub -= dt;
    var airN = pl.bub.filter(function (b) { return b.air; }).length, pearlN = pl.bub.length - airN;
    if (pl.nextAir <= 0 && airN < 5) { pl.nextAir = 1.4; pl.bub.push({ x: r4cRnd(50, 750), y: r4cRnd(300, 460), air: true, ph: r4cRnd(0, 6), r: 17 }); }
    if (pl.nextPearl <= 0 && pearlN < 3) { pl.nextPearl = 2.2; pl.bub.push({ x: r4cRnd(50, 750), y: r4cRnd(300, 460), air: false, ph: r4cRnd(0, 6), r: 15 }); }
    pl.bub = pl.bub.filter(function (b) {
      b.y -= 22 * dt; b.x += Math.sin(clock * 2 + b.ph) * 14 * dt;
      if (heroNear(b, b.r + 14)) {
        if (b.air) { pl.air = Math.min(100, pl.air + 30); beep(600, 0.06); }
        else { pl.pearls += 1; toast('Pearl ' + pl.pearls + ' of 10!'); beep(900, 0.1); }
        return false;
      }
      return b.y > 30;
    });
    if (pl.air <= 0 && pl.glub <= 0) { pl.glub = 2.5; toast('Glub glub! Find an air bubble!'); hurtHero(1); }
    if (pl.pearls >= 10 && !pl.won) { pl.won = true; placeWinScreen(); }
    return true;
  },
  draw: function (c) {
    c.fillStyle = 'rgba(255,255,255,0.12)';
    for (var i = 0; i < 14; i++) { c.beginPath(); c.arc((i * 61) % W, H - ((clock * 25 + i * 83) % H), 4 + i % 4, 0, 7); c.fill(); }
    // bubble houses on the sea floor
    [[120, 430, 50], [330, 445, 36], [560, 430, 56], [710, 448, 34]].forEach(function (b) {
      c.fillStyle = 'rgba(190,235,255,0.35)'; c.beginPath(); c.arc(b[0], b[1], b[2], Math.PI, 0); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#ffe9a0'; c.fillRect(b[0] - 6, b[1] - 14, 12, 14);
    });
    c.fillStyle = '#e8d49a'; c.fillRect(0, H - 14, W, 14);
    // friendly fish
    for (var f = 0; f < 4; f++) drawFish4c(c, (clock * (30 + f * 10) + f * 200) % (W + 80) - 40, 90 + f * 90, 1.1, ['#ffb03a', '#e05fb5', '#9fd0e8', '#7fbf5f'][f], 1);
  },
  things: function (c) {
    var pl = this;
    (pl.bub || []).forEach(function (b) {
      c.fillStyle = b.air ? 'rgba(160,225,255,0.55)' : 'rgba(255,225,120,0.6)'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; c.stroke();
      if (!b.air) { c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, 6, 0, 7); c.fill(); }
      else { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(b.x - 5, b.y - 5, 3, 0, 7); c.fill(); }
    });
    var a = (pl.air || 0) / 100;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(250, H - 26, 300, 10);
    c.fillStyle = a > 0.3 ? '#9fe8ff' : '#ff8a6a'; c.fillRect(250, H - 26, 300 * a, 10);
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(250, H - 26, 300, 10);
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.font = 'bold 14px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Air   Pearls ' + (pl.pearls || 0) + ' of 10', W / 2, H - 32); c.textAlign = 'left';
  }
});
PLACES.push(BUBBLECITY);

// ---------- 69: rising lava climb (the screen scrolls up as you climb) ----------

var LAVA_GOAL4C = 2600;

var LAVACLIMB = mkPlace4c({
  id: 'lavaclimb', name: 'Lava Climb', blurb: 'Climb up! The lava is rising.', ground: '#5a3a38', lightText: true, runner: 'lava',
  story: 'Whoosh! The lava is rising and you must climb. Go up through the gaps in the stone ledges. Dodge the fire sparks. Do not let the lava catch you! Reach the top to win.',
  setup: function () {
    var h, n;
    this.cb = 0; this.lava = -120; this.t = 0; this.won = false; this.hh = 80; this.hurtT = 0;
    this.ledges = []; this.sparks = []; this.coins = []; this.found = false;
    for (h = 170, n = 0; h < LAVA_GOAL4C; h += 150, n++) {
      var gx = r4cRnd(50, 520);
      this.ledges.push({ h: h, gx: gx, gw: 190 });
      this.coins.push({ h: h + 70, x: r4cRnd(60, 740) });
      if (LAVA_RATE > 0 && n % 2 === 1) this.sparks.push({ h: h + 75, x0: r4cRnd(150, 650), ph: r4cRnd(0, 6) });
    }
    this.statue = { h: LAVA_GOAL4C * 0.55, x: r4cRnd(100, 700), on: STATUE_RATE > 0 && statueMissing(LAVACLIMB) };
    p.x = W / 2; p.y = H - 80; this.ph = 80;
  },
  tick: function (dt) {
    var pl = this;
    if (pl.won) return true;
    pl.t += dt; pl.hurtT -= dt;
    var hh = pl.cb + H - p.y;
    // stone ledges are solid, except for the gap
    pl.ledges.forEach(function (l) {
      if (hh < l.h - 200 || hh > l.h + 200) return;
      var inGap = p.x > l.gx + 14 && p.x < l.gx + l.gw - 14;
      if (inGap) return;
      if (pl.ph < l.h && hh > l.h - 8) hh = l.h - 8;
      else if (pl.ph > l.h && hh < l.h + 16) hh = l.h + 16;
    });
    // the lava rises, faster and faster
    pl.lava += Math.min(110, 24 + pl.t * 0.6) * LAVA_RATE * dt;
    if (hh < pl.lava + 6 && pl.hurtT <= 0) {
      pl.hurtT = 1.2; hurtHero(1);
      hh = pl.lava + 110; toast('Hot! The lava bounced you up.');
    }
    // the screen follows you up
    if (hh - pl.cb > H - 200) pl.cb = hh - (H - 200);
    p.y = H - (hh - pl.cb);
    pl.ph = hh; pl.hh = hh;
    pl.coins = pl.coins.filter(function (k) {
      if (Math.hypot(k.x - p.x, (pl.cb + H - k.h) - p.y) < 22) { p.coins += 1; bump('coins'); beep(880, 0.04); return false; }
      return true;
    });
    pl.sparks.forEach(function (s) {
      var sx = s.x0 + Math.sin(pl.t * 1.8 + s.ph) * 150, sy = H - (s.h - pl.cb);
      if (pl.hurtT <= 0 && Math.hypot(sx - p.x, sy - p.y) < 22) { pl.hurtT = 1.2; hurtHero(1); }
    });
    if (pl.statue.on && Math.hypot(pl.statue.x - p.x, (pl.cb + H - pl.statue.h) - p.y) < 28) { pl.statue.on = false; foundStatue(LAVACLIMB); }
    if (hh >= LAVA_GOAL4C && playing) { pl.won = true; placeWinScreen(); }
    return true;
  },
  draw: function (c) {
    var pl = this, cb = pl.cb || 0, i, y;
    c.fillStyle = '#4a2f2c'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,0.18)';
    for (i = 0; i < 12; i++) { y = ((i * 90 + cb * 0.6) % (H + 100)); c.fillRect(0, H - y, W, 40); }
    (pl.ledges || []).forEach(function (l) {
      y = H - (l.h - cb);
      if (y < -20 || y > H + 20) return;
      c.fillStyle = '#8a7a6a'; c.fillRect(0, y - 7, l.gx, 14); c.fillRect(l.gx + l.gw, y - 7, W - l.gx - l.gw, 14);
      c.fillStyle = '#6a5a4a'; c.fillRect(0, y + 3, l.gx, 4); c.fillRect(l.gx + l.gw, y + 3, W - l.gx - l.gw, 4);
    });
    if (pl.statue && pl.statue.on) {
      y = H - (pl.statue.h - cb);
      drawStatueShape(c, pl.statue.x, y, 1.1, 0.6 + 0.4 * Math.sin(clock * 6));
    }
    (pl.coins || []).forEach(function (k) { c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(k.x, H - (k.h - cb), 7, 0, 7); c.fill(); });
    (pl.sparks || []).forEach(function (s) {
      var sx = s.x0 + Math.sin(pl.t * 1.8 + s.ph) * 150, sy = H - (s.h - cb);
      if (sy < -30 || sy > H + 30) return;
      c.fillStyle = '#ff8a2b'; c.beginPath(); c.moveTo(sx - 10, sy + 8); c.lineTo(sx, sy - 14 + Math.sin(clock * 12) * 3); c.lineTo(sx + 10, sy + 8); c.fill();
      c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(sx, sy + 2, 5, 0, 7); c.fill();
    });
    // the top: a rope to safety
    y = H - (LAVA_GOAL4C - cb);
    if (y > -40) { c.fillStyle = '#3fae5f'; c.fillRect(0, y - 8, W, 16); c.fillStyle = '#fff'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText('SAFE UP HERE', W / 2, y + 5); c.textAlign = 'left'; }
    // the lava
    var ly = H - (pl.lava - cb);
    if (ly < H) {
      c.fillStyle = '#ff6a1f'; c.fillRect(0, Math.max(0, ly), W, H);
      c.fillStyle = '#ffb347';
      for (i = 0; i < 12; i++) { c.beginPath(); c.arc(i * 70 + Math.sin(clock * 3 + i) * 12, ly + 3 + Math.sin(clock * 4 + i) * 3, 20, Math.PI, 0); c.fill(); }
    }
  },
  things: function (c) {
    var pl = this, f = r4cClamp((pl.hh || 0) / LAVA_GOAL4C, 0, 1);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(250, H - 26, 300, 10);
    c.fillStyle = '#ffd84a'; c.fillRect(250, H - 26, 300 * f, 10);
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(250, H - 26, 300, 10);
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.font = 'bold 14px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Climb: ' + Math.round(f * 100) + '%   Keep going up!', W / 2, H - 32); c.textAlign = 'left';
  }
});
PLACES.push(LAVACLIMB);

// ---------- 70: the mix-up portal (monsters from two myth worlds) ----------

var MIXUP = mkPlace4c({
  id: 'mixup', name: 'Mix-up Portal', blurb: 'Monsters from two myth worlds!', ground: '#d8c8f0',
  story: 'A swirly portal has mixed up two myth worlds! Monsters from both worlds are here, all muddled together. Beat them all.',
  wave: { small: 6, mid: 4, big: 1 },
  setup: function () {
    var here = Object.keys(MYTHS).filter(function (k) { return MYTHS[k] === myth; })[0];
    var others = Object.keys(MYTHS).filter(function (k) { return k !== here; });
    this.otherId = r4cPick(others);
    this.otherName = MYTHS[this.otherId].name;
    this.hereName = myth.name;
  },
  tick: function () {
    var pl = this, other = MYTHS[pl.otherId];
    monsters.forEach(function (m) {
      if (m.mix4c !== undefined) return;
      m.mix4c = Math.random() < 0.5;
      if (m.mix4c && other[m.kind] && (m.kind === 'small' || m.kind === 'mid' || m.kind === 'big')) { m.look = other[m.kind]; seeMonster(m); }
    });
    return false;
  },
  draw: function (c) {
    c.strokeStyle = 'rgba(143,95,224,0.35)'; c.lineWidth = 6;
    for (var i = 0; i < 4; i++) { c.beginPath(); c.arc(W / 2, 90, 30 + i * 24, clock * (i % 2 ? 1 : -1) + i, clock * (i % 2 ? 1 : -1) + i + 3.8); c.stroke(); }
    c.fillStyle = 'rgba(229,95,181,0.35)'; c.beginPath(); c.arc(W / 2, 90, 22, 0, 7); c.fill();
  },
  things: function (c) { placeNote(c, this, 'Mixing ' + (this.hereName || '') + ' and ' + (this.otherName || '') + ' monsters!'); }
});
PLACES.push(MIXUP);

// ====================================================================================
// The glue: hooks that make the new places work
// ====================================================================================

// When a new place starts: use up a cooked dish boost, and let the place tidy up (the statue spot, for example).
var oldStartPlace4c = startPlace;
startPlace = function (pl) {
  oldStartPlace4c(pl);
  if (!p) return;
  ensure4c();
  if (pl.fix4c) pl.fix4c();
  applyBoost4c();
};

// Things drawn on top of everything (fog, wind-up keys).
var oldDrawPlaceTop4c = drawPlaceTop;
drawPlaceTop = function () {
  oldDrawPlaceTop4c();
  if (!p || !gameOn() || !place || !place.top4c) return;
  place.top4c(ctx);
};
