// stuff.js: coins, badges, saving, pets, helpers and lots of small extras.

var god2 = null;        // your second god parent, if you picked one
var twoP = false;       // true when two people are playing
var p2 = null;          // the second player
var diff = 'medium';    // easy, medium or hard
var place = null;       // the place on the world map you are in, if any
var inMarket = false;   // true in the village part of camp
var inSecret = false;   // true inside a secret room
var allies = [];        // pets and friends who fight on your side
var hazards = [];       // lava, spikes and other things that hurt
var chests = [];
var toasts = [];        // little messages that pop up
var secretWall = null;
var cage = null;
var weather = 'sun';
var shake = 0;
var weaponGlow = false;
var stash = null;       // the level waits in here while you are in a secret room
var campItems = [];

var DIFFS = {
  easy:   { name: 'Easy',   tough: 0.7, hearts: 2 },
  medium: { name: 'Medium', tough: 1,   hearts: 0 },
  hard:   { name: 'Hard',   tough: 1.5, hearts: -1 }
};
var HATS = ['None', 'Cap', 'Crown', 'Helmet', 'Wizard'];
var CAPES = ['', '#e2572b', '#3f8fe0', '#8f5fe0', '#f2c230', '#222222'];
var DANCES = ['Spin', 'Jump', 'Wiggle'];
var SHOUTS = ['Ha!', 'Take that!', 'Bonk!', 'Hi-ya!', 'Gotcha!'];

// Magic items the gods can give you.
var GOD_ITEMS = {
  sandals: { name: 'Winged Sandals', help: 'You run faster. For ever!' },
  coin:    { name: 'Lucky Coin', help: 'Monsters drop twice as many coins.' },
  thorns:  { name: 'Thorny Ring', help: 'Monsters that touch you get hurt too.' },
  magnet:  { name: 'Coin Magnet', help: 'Coins and gems fly to you.' },
  helmet:  { name: 'Magic Helmet', help: 'One more heart.' }
};

var BADGES = [
  { id: 'first', name: 'First Win', how: 'Beat your first monster.' },
  { id: 'boss', name: 'Boss Beater', how: 'Beat the big boss.' },
  { id: 'kind', name: 'Kind Heart', how: 'Help the boss at the end.' },
  { id: 'maze', name: 'Maze Runner', how: 'Escape the dark maze.' },
  { id: 'detective', name: 'Detective', how: 'Work out who the spies are.' },
  { id: 'rich', name: 'Money Bags', how: 'Hold 100 coins at once.' },
  { id: 'explorer', name: 'Explorer', how: 'Finish 5 places on the world map.' },
  { id: 'allplaces', name: 'World Traveller', how: 'Finish every place on the world map.' },
  { id: 'secret', name: 'Secret Finder', how: 'Find a secret room.' },
  { id: 'nohit', name: 'Untouchable', how: 'Finish a level without getting hurt.' },
  { id: 'petpal', name: 'Pet Pal', how: 'Grow your pet to level 3.' },
  { id: 'builder', name: 'Builder', how: 'Build your own hut.' },
  { id: 'flag', name: 'Flag Champion', how: 'Win capture the flag.' },
  { id: 'racer', name: 'Speedy', how: 'Win the race.' },
  { id: 'maker', name: 'Level Maker', how: 'Beat a level you made yourself.' },
  { id: 'friend', name: 'Monster Friend', how: 'Make friends with a mini-boss.' },
  { id: 'riddle', name: 'Riddle Master', how: 'Answer the riddle of the Sphinx.' },
  { id: 'rescue', name: 'Rescuer', how: 'Free a friend from the cage.' },
  { id: 'curse', name: 'Brave Heart', how: 'Win a level with a curse on.' }
];

// Jobs on the camp notice board. Three are picked each day.
var DAILY = [
  { id: 'kill', n: 20, text: 'Beat 20 monsters' },
  { id: 'coins', n: 30, text: 'Pick up 30 coins' },
  { id: 'place', n: 1, text: 'Finish a place on the world map' },
  { id: 'dummy', n: 30, text: 'Hit the training dummy 30 times' },
  { id: 'chest', n: 2, text: 'Open 2 treasure chests' }
];

// Things the game remembers even when you start a new game.
var META = { book: {}, badges: {}, daily: null, custom: null };

// ---------- saving ----------

function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}
function fetchStore(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
}
function saveMeta() { store('mythhero-meta', META); }
function loadMeta() {
  var m = fetchStore('mythhero-meta');
  if (m) for (var k in m) META[k] = m[k];
}
function saveGame() {
  store('mythhero-save', { hero: hero, myth: myth.id, god: god.name, god2: god2 ? god2.name : '', level: level, p: p, twoP: twoP, diff: diff });
}
function hasSave() {
  var s = fetchStore('mythhero-save');
  return !!(s && s.p && MYTHS[s.myth]);
}
function loadGame() {
  var s = fetchStore('mythhero-save');
  hero = s.hero;
  myth = MYTHS[s.myth];
  var all = myth.gods.concat(EXTRA_GODS[myth.id] || []);
  god = all.filter(function (g) { return g.name === s.god; })[0] || myth.gods[0];
  god2 = all.filter(function (g) { return g.name === s.god2; })[0] || null;
  level = s.level;
  p = s.p;
  twoP = !!s.twoP;
  diff = DIFFS[s.diff] ? s.diff : 'medium';
  p2 = twoP ? makeHeroTwo() : null;
  if (p.mix) setMix(p.mix[0], p.mix[1]);
  startCamp();
}

// ---------- badges, the monster book and the notice board ----------

function toast(text) { toasts.push({ text: text, life: 3 }); }

function award(id) {
  if (META.badges[id]) return;
  META.badges[id] = true;
  saveMeta();
  var b = BADGES.filter(function (x) { return x.id === id; })[0];
  toast('New badge: ' + b.name + '!');
  diary('Won the ' + b.name + ' badge.');
}

function seeMonster(m) {
  if (m.kind === 'dummy' || m.kind === 'tagger' || m.kind === 'fake') return;
  if (!META.book[m.look.name]) META.book[m.look.name] = { n: 0, color: m.look.color };
}

function today() {
  var d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
function daily() {
  if (!META.daily || META.daily.date !== today()) {
    var start = new Date().getDate() % DAILY.length;
    META.daily = { date: today(), picks: [start, (start + 1) % DAILY.length, (start + 2) % DAILY.length], got: {}, claimed: {} };
  }
  return META.daily;
}
function bump(id, n) {
  var d = daily();
  d.got[id] = (d.got[id] || 0) + (n || 1);
}

function bookScreen(back) {
  var names = Object.keys(META.book).sort();
  var parts = [el('h2', 'Monster book'), el('p', names.length ? 'Every monster you have met: ' + names.length + '.' : 'No monsters yet. Go and meet some!')];
  var list = el('div', '', 'row');
  names.forEach(function (name) {
    var b = el('button', name + ': beaten ' + META.book[name].n, 'pick');
    b.style.borderLeft = '14px solid ' + META.book[name].color;
    list.appendChild(b);
  });
  parts.push(list);
  parts.push(button('Back', 'big', back));
  show(parts);
}

function badgeScreen(back) {
  var got = BADGES.filter(function (b) { return META.badges[b.id]; }).length;
  var parts = [el('h2', 'Badges: ' + got + ' of ' + BADGES.length)];
  var list = el('div', '', 'row badges');
  BADGES.forEach(function (b) {
    var card = el('button', (META.badges[b.id] ? 'GOT IT: ' : '') + b.name, 'card' + (META.badges[b.id] ? ' pick on' : ''));
    card.appendChild(el('small', b.how));
    list.appendChild(card);
  });
  parts.push(list);
  parts.push(row([button('My stats', '', function () { statsScreen(function () { badgeScreen(back); }); }), button('Back', 'big', back)]));
  show(parts);
}

// ---------- the hero ----------

function moreHeroStuff(h) {
  h.coins = 0; h.gems = 0; h.potions = 0; h.stews = 0; h.petFood = 0; h.berries = 0;
  h.items = {};           // magic items from the gods
  h.buddy = '';           // your pet: dragon, pegasus, puppy or owl
  h.buddyXp = 0;
  h.riding = false;
  h.companion = -1;       // the friend who comes with you, or -1 for nobody
  h.bossFriend = false;
  h.hut = null;
  h.forge = 0;
  h.seed = -1;
  h.fights = 0;
  h.placesDone = {};
  h.weaponName = '';
  h.giftFrom = {}; h.giftTaken = {};
  h.superM = 0;
  h.combo = 0; h.comboT = 0;
  h.vx = 0; h.vy = 0;
  h.stone = 0; h.wrapped = 0; h.invis = 0; h.shrink = 0; h.giant = 0; h.slowT = 0;
  h.roll = 0; h.rollCool = 0; h.rollA = 0; h.stoneSafe = 0;
  h.shoutT = 0; h.shoutText = '';
  h.torch = 0;
  h.fast = 0;
  h.weaponColor = '';     // the colour you picked at the forge
  h.wxp = {};             // how many times each weapon has been used
  h.hist = [];            // where you were a moment ago (for Rewind)
  round2cHero(h);         // friends, diary, pet names and so on (round2c.js)
  round2dHero(h);         // level, score and skills (round2d.js)
}

function makeHeroTwo() {
  return {
    x: 0, y: 0, facing: 0, walk: 0, swing: 0, swingCool: 0, combo: 0, comboT: 0, shoutT: 0, shoutText: '', lost: true,
    look: { skin: SKINS[3], hair: HAIRS[5], shirt: SHIRTS[2], style: 'Spiky', hat: 'Cap', cape: '' }
  };
}

function heroes() { return p2 ? [p, p2] : [p]; }

// Is a hero within "reach" of this thing?
function heroNear(thing, reach) {
  return dist(thing, p) < reach || (p2 && dist(thing, p2) < reach);
}

function heroSize() { return p.shrink > 0 ? 7 : 13; }

function parents() { return god2 ? god.name + ' and ' + god2.name : god.name; }

function powerName(id) {
  if (id === 'mix') return POWERS.mix.name;
  return (myth && myth.powerNames[id]) || POWERS[id].name || id;
}

function pickSpies() {
  var roll = Math.random();
  var who = shuffle([0, 1, 2, 3, 4]);
  if (roll < 0.3) return [];
  if (roll < 0.8) return [who[0]];
  return [who[0], who[1]];
}
function isSpy(i) { return p.spies.indexOf(i) >= 0; }
function honestFriend() {
  var ok = [0, 1, 2, 3, 4].filter(function (i) { return !isSpy(i); });
  return ok[Math.floor(Math.random() * ok.length)];
}
function pickTaken() {
  var ok = [0, 1, 2, 3, 4].filter(function (i) { return !isSpy(i) && i !== p.companion; });
  return ok[Math.floor(Math.random() * ok.length)];
}

// Empties the arena and stops all the hero's timers.
function clearArena() {
  monsters = []; shots = []; badShots = []; effects = []; pickups = []; items = []; queue = []; decor = [];
  allies = []; hazards = []; chests = [];
  pet = null; quest = null; secretWall = null; cage = null; stash = null;
  inCamp = false; inMaze = false; inMarket = false; inSecret = false; place = null;
  weather = 'sun';
  p.cool = {};
  p.swing = 0; p.swingCool = 0; p.hurt = 0; p.shield = 0; p.dash = 0; p.fast = 0;
  p.stone = 0; p.wrapped = 0; p.invis = 0; p.shrink = 0; p.giant = 0; p.slowT = 0;
  p.roll = 0; p.rollCool = 0; p.stoneSafe = 0; p.vx = 0; p.vy = 0;
  p.riding = false; p.dancing = false; p.torch = 0; p.lockSpot = '';
  powerThings = []; p.hist = []; p.histT = 0;
  resetExtras();
  if (p2) p2.lost = true;
}

function backToPlay() { hideScreen(); playing = true; }

function heroSpeed() {
  var s = 1;
  if (p.fast > 0) s *= 1.8;
  if (p.shrink > 0) s *= 1.3;
  if (p.riding) s *= 1.5;
  if (p.items.sandals) s *= 1.15;
  if (p.wrapped > 0) s *= 0.4;
  return s * moveBonus();
}

function slipperiness() {
  if (place && place.slide) return 1.8;
  if (place && place.floaty) return 4;
  if (weather === 'snow') return 6;
  return 0;
}

// Wind and rocking boats push you about.
function pushHero(dt) {
  if (place && place.wind) {
    p.x += Math.cos(place.windA) * 70 * dt;
    p.y += Math.sin(place.windA) * 70 * dt;
  }
  if (place && place.boat) p.x += Math.sin(clock * 1.3) * 55 * dt;
}

function keepInside(h) {
  var left = 16, right = W - 16, top = 30, bottom = H - 30;
  if (place && place.boat) { left = 165; right = 635; top = 135; bottom = 365; }
  if (inSecret) { left = 215; right = 585; top = 150; bottom = 370; }
  h.x = Math.max(left, Math.min(right, h.x));
  h.y = Math.max(top, Math.min(bottom, h.y));
}

function tickHero(dt) {
  ['stone', 'wrapped', 'invis', 'shrink', 'giant', 'slowT', 'roll', 'rollCool', 'stoneSafe', 'comboT', 'shoutT'].forEach(function (name) {
    p[name] = Math.max(0, p[name] - dt);
  });
  if (p2) {
    ['swing', 'swingCool', 'comboT', 'shoutT'].forEach(function (name) { p2[name] = Math.max(0, p2[name] - dt); });
  }
  shake = Math.max(0, shake - dt);
  recordHistory(dt);
  sparkleTrail(dt);
}

function moveHeroTwo(dt) {
  if (p2.lost) { p2.x = p.x + 40; p2.y = p.y; p2.lost = false; }
  var dx = 0, dy = 0;
  if (keys.ArrowLeft) dx -= 1;
  if (keys.ArrowRight) dx += 1;
  if (keys.ArrowUp) dy -= 1;
  if (keys.ArrowDown) dy += 1;
  var len = Math.hypot(dx, dy);
  if (!len) return;
  var oldX = p2.x, oldY = p2.y;
  p2.facing = Math.atan2(dy, dx);
  p2.x += dx / len * HERO_SPEED * dt;
  p2.y += dy / len * HERO_SPEED * dt;
  p2.walk += dt * 14;
  keepInside(p2);
  if (inMaze) {
    if (heroInWall(p2.x, oldY)) p2.x = oldX;
    if (heroInWall(p2.x, p2.y)) p2.y = oldY;
  }
}

// ---------- extra moves ----------

var audio = null;
function beep(freq, len) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    var o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.04;
    o.connect(g); g.connect(audio.destination);
    o.start(); o.stop(audio.currentTime + len);
  } catch (e) {}
}

// The hero shouts something. It shows in a bubble and makes a little sound.
function shout(h, text) {
  h.shoutText = text;
  h.shoutT = 0.7;
  beep(500 + Math.random() * 300, 0.08);
}

function roll() {
  if (p.rollCool > 0 || p.stone > 0) return;
  p.roll = 0.22;
  p.rollCool = 0.9;
  p.rollA = p.facing;
}

function drinkPotion() {
  if (p.hp >= p.maxHp) return;
  if (p.stews > 0) { p.stews -= 1; p.hp = p.maxHp; }
  else if (p.potions > 0) { p.potions -= 1; p.hp = Math.min(p.maxHp, p.hp + 3); }
  else return;
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 50, life: 0.4, color: '#7fff9f' });
}

// When the super bar is full, this hits every monster on the screen.
function superMove() {
  if (p.superM < 100 || inCamp) return;
  p.superM = 0;
  shake = 0.5;
  shout(p, 'SUPER!');
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 20, max: 800, life: 0.6, color: '#ffd84a' });
  monsters.slice().forEach(function (m) {
    effects.push({ type: 'zap', x: m.x, y: m.y, life: 0.3 });
    hurtMonster(m, 8, 500);
  });
  p.superM = 0;
}

function toggleRide() {
  if (p.buddy === 'pegasus' && !inCamp) p.riding = !p.riding;
}

function extraKey(code) {
  if (code === 'KeyE') doAction();
  if (code === 'KeyX') superMove();
  if (code === 'KeyQ') drinkPotion();
  if (code === 'KeyR') toggleRide();
  if (code === 'KeyT') petTrick();
  if (code === 'ShiftLeft' || code === 'ShiftRight') roll();
}

function doAction() {
  if (inCamp && !inMarket) talkNearest();
}

function setMix(a, b) {
  var first = powerName(a).split(' ')[0], last = powerName(b).split(' ').pop();
  POWERS.mix = {
    cooldown: Math.max(POWERS[a].cooldown, POWERS[b].cooldown) + 2,
    help: 'Does ' + powerName(a) + ' and ' + powerName(b) + ' at the same time.',
    name: first + ' ' + last
  };
  p.mix = [a, b];
}

// ---------- thrown weapons and shots ----------

function makeShot(h, weapon, dmg) {
  var cx = Math.cos(h.facing), cy = Math.sin(h.facing);
  if (weapon === 'boomerang') return { x: h.x, y: h.y, vx: cx * 480, vy: cy * 480, r: 10, dmg: dmg, boom: true, pierce: true, t: 0, owner: h };
  if (weapon === 'staff') return { x: h.x, y: h.y, vx: cx * 380, vy: cy * 380, r: 8, dmg: dmg, homing: true };
  if (weapon === 'shield') return { x: h.x, y: h.y, vx: cx * 500, vy: cy * 500, r: 12, dmg: dmg, bounce: 3, disc: true };
  if (weapon === 'slingshot') return { x: h.x, y: h.y, vx: cx * 760, vy: cy * 760, r: 5, dmg: dmg, stone: true };
  if (weapon === 'icewand') return { x: h.x, y: h.y, vx: cx * 420, vy: cy * 420, r: 9, dmg: dmg, ice: true };
  if (weapon === 'bubble') return { x: h.x, y: h.y, vx: cx * 300, vy: cy * 300, r: 14, dmg: 1, bubble: true };
  if (weapon === 'bombs') return { x: h.x, y: h.y, vx: cx * 430, vy: cy * 430, r: 9, dmg: dmg, bomb: true, fuse: 0.8 };
  return { x: h.x, y: h.y, vx: cx * 560, vy: cy * 560, r: 6, dmg: dmg, arrow: true };
}

// A thrown bomb slides to a stop, then goes BOOM (or goes BOOM when it touches a monster).
function moveBomb(s, dt) {
  s.fuse -= dt;
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.vx *= Math.pow(0.1, dt); s.vy *= Math.pow(0.1, dt);
  s.x = Math.max(10, Math.min(W - 10, s.x)); s.y = Math.max(10, Math.min(H - 10, s.y));
  var touching = monsters.some(function (m) { return m.kind !== 'tagger' && dist(m, s) < m.r + s.r; });
  if (s.fuse <= 0 || touching) { explodeBomb(s); return false; }
  return true;
}

// Moves one shot. Gives back false when the shot is finished.
function moveShot(s, dt) {
  if (s.bomb) return moveBomb(s, dt);
  var speed = Math.hypot(s.vx, s.vy);
  if (s.homing) {
    // a magic ball bends towards the nearest monster
    var near = null;
    monsters.forEach(function (m) { if (!near || dist(m, s) < dist(near, s)) near = m; });
    if (near && dist(near, s) < 260) {
      var want = Math.atan2(near.y - s.y, near.x - s.x);
      s.vx += (Math.cos(want) * speed - s.vx) * Math.min(1, dt * 6);
      s.vy += (Math.sin(want) * speed - s.vy) * Math.min(1, dt * 6);
    }
  }
  if (s.boom) {
    s.t += dt;
    if (s.t > 0.45) {
      // time to fly back to the hand that threw it
      if (!s.back) { s.back = true; s.hit = []; }
      var home = Math.atan2(s.owner.y - s.y, s.owner.x - s.x);
      s.vx = Math.cos(home) * 520; s.vy = Math.sin(home) * 520;
      if (dist(s, s.owner) < 22) return false;
    }
  }
  if (s.spin || s.ball) {
    s.life -= dt;
    s.tick -= dt;
    if (s.tick <= 0) { s.tick = s.ball ? 0.35 : 0.4; s.hit = []; }
    if (s.life <= 0) return false;
  }
  s.x += s.vx * dt; s.y += s.vy * dt;
  if (s.ball) {
    // the light ball bounces off all four walls
    if ((s.x < s.r && s.vx < 0) || (s.x > W - s.r && s.vx > 0)) s.vx = -s.vx;
    if ((s.y < s.r && s.vy < 0) || (s.y > H - s.r && s.vy > 0)) s.vy = -s.vy;
  }
  if (secretWall && !secretWall.broken && !inSecret && dist(s, secretWall) < 26 + s.r && !s.spin) {
    crackWall();
    if (!s.pierce) return false;
  }
  if (!s.spin && !s.ball && smashAt(s.x, s.y, s.r + 4) && !s.pierce) return false;    // barrels
  var list = monsters.slice();
  for (var i = 0; i < list.length; i++) {
    var m = list[i];
    if (m === s.last || dist(s, m) >= m.r + s.r) continue;
    if (s.pierce) {
      if (!s.hit) s.hit = [];
      if (s.hit.indexOf(m) < 0) { s.hit.push(m); hurtMonster(m, s.dmg, 200); shotHit(s, m); }
      continue;
    }
    hurtMonster(m, s.dmg, 200);
    shotHit(s, m);
    if (s.bounce > 0) {
      // a thrown shield bounces on to the next monster
      var next = null;
      monsters.forEach(function (o) { if (o !== m && (!next || dist(o, s) < dist(next, s))) next = o; });
      if (!next) return false;
      s.bounce -= 1;
      s.last = m;
      var go = Math.atan2(next.y - s.y, next.x - s.x);
      s.vx = Math.cos(go) * speed; s.vy = Math.sin(go) * speed;
      return true;
    }
    return false;
  }
  if (s.boom || s.ball) return true;
  return s.x > -20 && s.x < W + 20 && s.y > -20 && s.y < H + 20;
}

function drawShot(s) {
  var c = ctx;
  if (s.arrow) {
    var len = Math.hypot(s.vx, s.vy);
    c.strokeStyle = '#5a3a1e'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(s.x - s.vx / len * 18, s.y - s.vy / len * 18); c.lineTo(s.x, s.y); c.stroke();
    c.fillStyle = '#d9dde6';
    c.beginPath(); c.arc(s.x, s.y, 3, 0, 7); c.fill();
  } else if (s.boom) {
    c.save(); c.translate(s.x, s.y); c.rotate(clock * 20);
    c.strokeStyle = '#c9853f'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-8, -10); c.lineTo(6, 0); c.lineTo(-8, 10); c.stroke();
    c.restore();
  } else if (s.disc) {
    c.fillStyle = '#d9482b'; c.beginPath(); c.arc(s.x, s.y, 12, 0, 7); c.fill();
    c.fillStyle = '#f2f2f2'; c.beginPath(); c.arc(s.x, s.y, 5, 0, 7); c.fill();
  } else if (s.stone) {
    c.fillStyle = '#8f8f9a'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
  } else if (s.ice) {
    c.fillStyle = '#bfeaff'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(s.x - 12, s.y); c.lineTo(s.x + 12, s.y); c.moveTo(s.x, s.y - 12); c.lineTo(s.x, s.y + 12); c.stroke();
  } else if (s.bubble) {
    c.fillStyle = 'rgba(160,220,255,0.4)'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; c.stroke();
  } else if (s.bomb) {
    c.fillStyle = '#222'; c.beginPath(); c.arc(s.x, s.y, 10, 0, 7); c.fill();
    c.strokeStyle = '#c9853f'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(s.x + 4, s.y - 8); c.lineTo(s.x + 9, s.y - 14); c.stroke();
    c.fillStyle = Math.floor(clock * 12) % 2 ? '#ffe680' : '#ff4a2b';
    c.beginPath(); c.arc(s.x + 9, s.y - 14, 3, 0, 7); c.fill();
  } else if (s.ball) {
    c.fillStyle = 'rgba(255,255,200,0.35)'; c.beginPath(); c.arc(s.x, s.y, s.r + 8, 0, 7); c.fill();
    c.fillStyle = '#fffbd0'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
    c.fillStyle = '#ffe84a'; c.beginPath(); c.arc(s.x, s.y, s.r * 0.55, 0, 7); c.fill();
  } else if (s.spin) {
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 4;
    for (var i = 0; i < 3; i++) {
      c.beginPath(); c.arc(s.x, s.y, 8 + i * 8, clock * 14 + i * 2, clock * 14 + i * 2 + 4); c.stroke();
    }
  } else {
    c.fillStyle = s.fire ? '#ff8a2b' : s.homing ? '#b98cff' : '#fff36a';
    c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
  }
}

// ---------- monsters and heroes bumping into each other ----------

// Who is this monster chasing?
function targetFor(m) {
  var best = null, far = 1e9;
  if (m.charm > 0) {
    // a charmed monster fights the other monsters, or follows you if there are none
    monsters.forEach(function (o) {
      if (o !== m && !(o.charm > 0) && o.kind !== 'dummy' && o.kind !== 'tagger' && dist(o, m) < far) { best = o; far = dist(o, m); }
    });
    return best || { x: p.x + 70, y: p.y + 40, kind: 'follow', r: 0 };
  }
  if (m.team) {
    monsters.forEach(function (o) {
      if (o.team && o.team !== m.team && dist(o, m) < far) { best = o; far = dist(o, m); }
    });
  }
  if (p.invis > 0 || (place && place.mini)) {
    if (best) return best;
    // it can not see you, so it wanders about
    if (m.wx === undefined || Math.hypot(m.wx - m.x, m.wy - m.y) < 20) { m.wx = 40 + Math.random() * (W - 80); m.wy = 40 + Math.random() * (H - 80); }
    return { x: m.wx, y: m.wy };
  }
  heroes().forEach(function (h) {
    if (dist(h, m) < far) { best = h; far = dist(h, m); }
  });
  return best;
}

function touchHero(m, tgt) {
  if (tgt.kind) {
    // two monsters from different teams bash each other (a charmed one bashes harder)
    if (dist(m, tgt) < m.r + tgt.r + 3 && m.wait <= 0) { m.wait = 0.8; hurtMonster(tgt, m.charm > 0 ? 2 : 1, 0); }
    return;
  }
  if (m.charm > 0 || m.chicken > 0) return;
  if (m.dmg <= 0 || p.invis > 0 || !heroNear(m, m.r + heroSize())) return;
  if (p.giant > 0) {
    // a giant hero stomps on monsters
    if (m.wait <= 0) { m.wait = 0.5; hurtMonster(m, 2, 400); }
    return;
  }
  if (p.items.thorns && m.wait <= 0 && p.hurt <= 0) { m.wait = 1; hurtMonster(m, 1, 200); }
  hurtHero(m.dmg);
}

// A monster that is hurt but not beaten may do a trick.
function monsterHurtTricks(m) {
  bossTrick(m);
  if (m.kind === 'hydra') m.heads = Math.min(5, 1 + Math.floor((m.maxHp - m.hp) / 7));
  // the big bosses change shape when they are half beaten
  if ((m.kind === 'boss' || m.kind === 'shadowking') && !m.form2 && m.hp <= m.maxHp / 2) {
    m.form2 = true;
    m.style = m.style === 'charge' ? 'shoot' : m.style === 'shoot' ? 'pounce' : 'charge';
    m.speed *= 1.3;
    m.r += 6;
    m.timer = 1;
    toast(m.look.name + ' is angry! Second form!');
    shake = 0.5;
  }
  if (m.kind === 'mini' && !m.child && !m.asked && !place && !p.bossFriend && m.hp <= m.maxHp * 0.25) {
    m.asked = true;
    makeFriendScreen(m);
  }
}

function makeFriendScreen(m) {
  show([
    el('h2', m.look.name + ' is puffed out!'),
    el('p', '"Please stop! I only work for the boss because nobody else would be my friend."'),
    row([
      button('Be friends', 'big', function () {
        monsters.splice(monsters.indexOf(m), 1);
        p.bossFriend = true;
        award('friend');
        toast(m.look.name + ' will help you in the last fight!');
        backToPlay();
      }),
      button('Keep fighting', '', backToPlay)
    ])
  ]);
}

// Called when a monster is beaten: coins, the book and badges.
function beatMonster(m) {
  var worth = { small: 1, mid: 2, big: 4, mini: 10, tiny: 0, boss: 0 }[m.kind];
  if (worth === undefined) worth = 3;
  if (m.kind === 'thief') worth = 3 + (m.got || 0);
  if (p.items.coin) worth *= 2;
  if (p.bless === 'lucky') worth *= 2;
  for (var i = 0; i < Math.min(worth, 14); i++) {
    pickups.push({ type: 'coin', x: m.x + Math.random() * 40 - 20, y: m.y + Math.random() * 40 - 20 });
  }
  if (Math.random() < 0.06) pickups.push({ type: 'berry', x: m.x, y: m.y + 14 });
  if (META.book[m.look.name]) META.book[m.look.name].n += 1;
  bump('kill');
  award('first');
  if (place && place.arena) place.score += 1;    // the Sky Arena score
}

function grabPickup(h) {
  var d = dist(h, p);
  if (p.items.magnet && h.type && d < 170 && d > 1) { h.x += (p.x - h.x) / d * 5; h.y += (p.y - h.y) / d * 5; }
  if (!heroNear(h, 26)) return true;
  if (h.type === 'coin') {
    p.coins += 1;
    bump('coins');
    if (p.coins >= 100) award('rich');
    return false;
  }
  if (h.type === 'gem') { p.gems += 1; return false; }
  if (h.type === 'berry') { p.berries += 1; return false; }
  if (h.type === 'torch') { p.torch += 1; return false; }
  if (p.hp < p.maxHp) { p.hp += 1; return false; }
  return true;
}

function drawPickup(h) {
  var c = ctx, bob = Math.sin(clock * 5 + h.x) * 2;
  if (h.type === 'coin') {
    c.fillStyle = '#f2c230'; c.beginPath(); c.arc(h.x, h.y + bob, 6, 0, 7); c.fill();
    c.fillStyle = '#fff3b0'; c.fillRect(h.x - 1, h.y + bob - 3, 2, 6);
  } else if (h.type === 'gem') {
    c.fillStyle = '#4ad8e8';
    c.beginPath(); c.moveTo(h.x, h.y - 9 + bob); c.lineTo(h.x + 7, h.y + bob); c.lineTo(h.x, h.y + 9 + bob); c.lineTo(h.x - 7, h.y + bob); c.fill();
  } else if (h.type === 'berry') {
    c.fillStyle = '#d83a7a'; c.beginPath(); c.arc(h.x, h.y + bob, 6, 0, 7); c.fill();
    c.fillStyle = '#3fae5f'; c.fillRect(h.x - 1, h.y + bob - 9, 2, 4);
  } else if (h.type === 'torch') {
    c.fillStyle = '#8a5a2b'; c.fillRect(h.x - 2, h.y - 2, 4, 14);
    c.fillStyle = '#ff8a2b'; c.beginPath(); c.arc(h.x, h.y - 6 + bob, 7, 0, 7); c.fill();
  } else {
    drawHeart(h.x, h.y + bob, true);
  }
}

// ---------- chests, secret rooms and the cage ----------

function addTreasure() {
  chests.push({ x: 100 + Math.random() * 600, y: 90 + Math.random() * 330, open: false });
  if (Math.random() < 0.5) secretWall = { x: 150 + Math.random() * 500, y: 24, hp: 3, broken: false };
}

function openChest(ch) {
  ch.open = true;
  var n = 5 + Math.floor(Math.random() * 6);
  for (var i = 0; i < n; i++) pickups.push({ type: 'coin', x: ch.x + Math.random() * 60 - 30, y: ch.y + 20 + Math.random() * 30 });
  if (ch.rich || Math.random() < 0.35) pickups.push({ type: 'gem', x: ch.x, y: ch.y + 34 });
  if (ch.rich) pickups.push({ type: 'gem', x: ch.x + 16, y: ch.y + 40 });
  bump('chest');
  beep(880, 0.1);
}

function updateThings(dt) {
  chests.forEach(function (ch) {
    if (!ch.open && !ch.locked && heroNear(ch, 30)) openChest(ch);
  });
  toasts = toasts.filter(function (t) { t.life -= dt; return t.life > 0; });
}

// Did a weapon swing hit the cracked wall?
function hitThings(h, reach) {
  var smashed = smashInFront(h, reach);    // barrels
  if (!secretWall || secretWall.broken || inSecret) return smashed;
  if (dist(h, secretWall) > reach + 26) return smashed;
  crackWall();
  return true;
}

function crackWall() {
  secretWall.hp -= 1;
  for (var i = 0; i < 5; i++) {
    var s = Math.random() * 3.1;
    effects.push({ type: 'bit', x: secretWall.x, y: secretWall.y, vx: Math.cos(s) * 120, vy: Math.sin(s) * 120, life: 0.4, color: '#6a543a' });
  }
  if (secretWall.hp <= 0) enterSecret();
}

// The level waits in the stash while you look round the secret room.
function enterSecret() {
  secretWall.broken = true;
  stash = { monsters: monsters, queue: queue, items: items, hazards: hazards, chests: chests, pickups: pickups, badShots: badShots, x: p.x, y: p.y };
  monsters = []; queue = []; items = []; hazards = []; pickups = []; badShots = []; shots = [];
  chests = [{ x: 290, y: 200, open: false, rich: true }, { x: 400, y: 185, open: false, rich: true }, { x: 510, y: 200, open: false, rich: true }];
  inSecret = true;
  p.x = 400; p.y = 290;
  if (p2) p2.lost = true;
  award('secret');
  toast('You found a secret room!');
}

function secretTick() {
  if (p.y > 364 && Math.abs(p.x - 400) < 34) {
    monsters = stash.monsters; queue = stash.queue; items = stash.items; hazards = stash.hazards;
    chests = stash.chests; pickups = stash.pickups; badShots = stash.badShots;
    p.x = stash.x; p.y = Math.max(60, stash.y);
    if (p2) p2.lost = true;
    stash = null;
    inSecret = false;
  }
}

function drawChest(ch) {
  var c = ctx;
  c.fillStyle = '#8a5a2b'; c.fillRect(ch.x - 16, ch.y - 8, 32, 20);
  c.fillStyle = ch.open ? '#3a2a1a' : '#a8702f'; c.fillRect(ch.x - 16, ch.y - 16, 32, 10);
  c.fillStyle = '#ffd84a'; c.fillRect(ch.x - 3, ch.y - 6, 6, 7);
}

// ---------- pets and friends who fight with you ----------

var PETS = {
  dragon:  { name: 'Baby Dragon', help: 'Spits little fireballs at monsters.' },
  pegasus: { name: 'Pegasus', help: 'Press R to ride. You fly fast over lava and spikes.' },
  puppy:   { name: 'Three-Headed Puppy', help: 'Three mouths means three bites!' },
  owl:     { name: 'Wise Owl', help: 'Points to chests and secrets, and spots shadow monsters.' }
};

function buddyLevel() { return Math.min(3, 1 + Math.floor(p.buddyXp / 3)); }

function addHelpers() {
  if (p.buddy) allies.push({ type: p.buddy, x: p.x - 40, y: p.y, cool: 0, life: 99999 });
  if (p.companion >= 0) {
    // a friend who is secretly a spy comes along but does not really help
    allies.push({ type: 'friend', look: FRIEND_LOOKS[p.companion], lazy: isSpy(p.companion), x: p.x + 40, y: p.y, cool: 0, life: 99999 });
  }
  if (p.bossFriend && !place && level === WAVES.length - 1) {
    allies.push({ type: 'bossfriend', x: p.x, y: p.y + 40, cool: 0, life: 99999 });
  }
}

function allyDamage(a) {
  if (a.type === 'puppy') return buddyLevel();
  if (a.type === 'clone') return p.sword;
  if (a.type === 'bossfriend') return 3;
  return 2;
}

function updateAllies(dt) {
  allies = allies.filter(function (a) {
    a.life -= dt;
    a.cool -= dt;
    a.swing = Math.max(0, (a.swing || 0) - dt);
    if (a.life <= 0) return false;
    if (a.type === 'pegasus' && p.riding) { a.x = p.x; a.y = p.y + 12; return true; }
    var prey = null;
    monsters.forEach(function (m) {
      if (m.kind !== 'tagger' && m.kind !== 'dummy' && m.kind !== 'friendly' && (!prey || dist(m, a) < dist(prey, a))) prey = m;
    });
    if (petThink(a, dt)) return true;    // tricks, fetching hearts, new pets (round2c.js)
    var stay = a.type === 'pegasus' || a.type === 'owl' || a.type === 'dragon' || a.type === 'turtle' || a.type === 'fox' || a.type === 'phoenix' || a.lazy;
    var goal = !stay && prey ? prey : { x: p.x - 36, y: p.y - 24 };
    var gap = dist(goal, a);
    if (gap > 10) {
      a.x += (goal.x - a.x) / gap * 250 * dt;
      a.y += (goal.y - a.y) / gap * 250 * dt;
      a.walk = (a.walk || 0) + dt * 12;
      a.facing = Math.atan2(goal.y - a.y, goal.x - a.x);
    }
    if (!prey) return true;
    if ((a.type === 'dragon' || a.type === 'phoenix') && a.cool <= 0 && dist(prey, a) < 330) {
      a.cool = 1.5 - buddyLevel() * 0.25;
      var fa = Math.atan2(prey.y - a.y, prey.x - a.x);
      shots.push({ x: a.x, y: a.y, vx: Math.cos(fa) * 400, vy: Math.sin(fa) * 400, r: 6, dmg: buddyLevel() + (a.type === 'phoenix' ? 1 : 0), fire: true });
    }
    if (!stay && gap < prey.r + 18 && a.cool <= 0) {
      a.cool = a.type === 'puppy' ? 0.3 : 0.6;
      a.swing = 0.2;
      hurtMonster(prey, allyDamage(a), 120);
    }
    return true;
  });
}

function drawAllies() {
  var c = ctx;
  allies.forEach(function (a) {
    var x = a.x, y = a.y, big = 0.8 + buddyLevel() * 0.2;
    if (a.type === 'friend' || a.type === 'clone') {
      c.save();
      if (a.type === 'clone') c.globalAlpha = 0.6;
      weaponTint = a.type === 'clone' ? p.weaponColor || '' : '';
      drawHero(c, x, y, a.look, a.facing || 0, a.swing, 1, a.walk, a.lazy ? 'none' : a.type === 'clone' ? p.weapon : 'sword');
      weaponTint = '';
      c.restore();
      return;
    }
    if (a.type === 'bossfriend') {
      drawMonster({ kind: 'mini', look: myth.mini, x: x, y: y, r: 18, hp: 1, maxHp: 1, flash: 0, frozen: 0, bar: true });
      return;
    }
    c.save();
    c.translate(x, y);
    petTrickMove(c, a);    // spin and jump tricks (round2c.js)
    c.scale(big, big);
    if (drawNewPet(c, a)) { petHat(c, a); c.restore(); return; }    // turtle, fox and phoenix (round2c.js)
    var flap = Math.sin(clock * 12) * 6;
    if (a.type === 'dragon') {
      c.fillStyle = '#3fae5f';
      c.beginPath(); c.moveTo(-8, 0); c.lineTo(-22, -10 + flap); c.lineTo(-10, 6); c.fill();
      c.beginPath(); c.moveTo(8, 0); c.lineTo(22, -10 + flap); c.lineTo(10, 6); c.fill();
      c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill();
      c.fillStyle = '#f2c230'; c.beginPath(); c.arc(0, 3, 5, 0, 7); c.fill();
    } else if (a.type === 'pegasus') {
      c.fillStyle = '#f4f4ff';
      c.beginPath(); c.ellipse(0, 0, 18, 10, 0, 0, 7); c.fill();
      c.beginPath(); c.arc(16, -10, 7, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-4, -6); c.lineTo(-18, -24 + flap); c.lineTo(8, -8); c.fill();
      c.fillRect(-12, 6, 4, 10); c.fillRect(8, 6, 4, 10);
    } else if (a.type === 'puppy') {
      c.fillStyle = '#8a5a2b';
      c.beginPath(); c.ellipse(0, 4, 13, 9, 0, 0, 7); c.fill();
      for (var i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * 10, -8 + Math.abs(i) * 3, 6, 0, 7); c.fill(); }
    } else {
      c.fillStyle = '#9a6a3a';
      c.beginPath(); c.moveTo(-8, 0); c.lineTo(-20, -6 + flap); c.lineTo(-8, 8); c.fill();
      c.beginPath(); c.moveTo(8, 0); c.lineTo(20, -6 + flap); c.lineTo(8, 8); c.fill();
      c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-4, -2, 4, 0, 7); c.arc(4, -2, 4, 0, 7); c.fill();
    }
    c.fillStyle = '#222';
    if (a.type === 'puppy') { for (var j = -1; j <= 1; j++) c.fillRect(j * 10 - 1, -9 + Math.abs(j) * 3, 2, 2); }
    else if (a.type === 'pegasus') c.fillRect(17, -12, 2, 2);
    else { c.fillRect(-5, -3, 2, 2); c.fillRect(3, -3, 2, 2); }
    petHat(c, a);
    c.restore();
  });
  // the owl points the way to treasure
  if (p.buddy === 'owl' && !inCamp) {
    var goal = null;
    chests.forEach(function (ch) { if (!ch.open) goal = ch; });
    if (secretWall && !secretWall.broken && !inSecret) goal = secretWall;
    if (goal && dist(goal, p) > 60) {
      var a2 = Math.atan2(goal.y - p.y, goal.x - p.x);
      c.save(); c.translate(p.x + Math.cos(a2) * 44, p.y + Math.sin(a2) * 44); c.rotate(a2);
      c.fillStyle = '#ffd84a';
      c.beginPath(); c.moveTo(10, 0); c.lineTo(-6, -7); c.lineTo(-6, 7); c.fill();
      c.restore();
    }
  }
}

// ---------- drawing the heroes ----------

function drawHat(c, hat) {
  if (hat === 'Cap') {
    c.fillStyle = '#d9482b';
    c.beginPath(); c.arc(0, -15, 10.5, Math.PI, 0); c.fill();
    c.fillRect(0, -17, 15, 3);
  } else if (hat === 'Crown') {
    c.fillStyle = '#ffd84a';
    c.beginPath(); c.moveTo(-9, -19); c.lineTo(-9, -29); c.lineTo(-4.5, -23); c.lineTo(0, -30); c.lineTo(4.5, -23); c.lineTo(9, -29); c.lineTo(9, -19); c.fill();
  } else if (hat === 'Helmet') {
    c.fillStyle = '#9aa3b2';
    c.beginPath(); c.arc(0, -14, 11.5, Math.PI, 0); c.fill();
    c.fillRect(-11.5, -15, 23, 3);
    c.fillRect(-1.5, -15, 3, 8);
  } else if (hat === 'Wizard') {
    c.fillStyle = '#5a4fcf';
    c.beginPath(); c.moveTo(-10, -20); c.lineTo(0, -42); c.lineTo(10, -20); c.fill();
    c.fillRect(-13, -21, 26, 3);
  }
}

function drawPlayers() {
  drawOne(p, hero, true);
  if (p2) drawOne(p2, p2.look, false);
}

function drawOne(h, look, main) {
  var c = ctx;
  if (main && p.hurt > 0 && Math.floor(clock * 12) % 2 === 0) return;
  // the hero grows a little bit bigger every level
  var scale = (1 + level * 0.04) * (p.shrink > 0 ? 0.5 : 1) * (p.giant > 0 ? 1.8 : 1);
  var x = h.x, y = h.y, turn = 0;
  if (p.dancing) {
    if (hero.dance === 'Jump') y -= Math.abs(Math.sin(clock * 8)) * 20;
    else if (hero.dance === 'Wiggle') { x += Math.sin(clock * 20) * 6; turn = Math.sin(clock * 20) * 0.2; }
    else turn = clock * 10;
  }
  if (p.riding && main) y -= 10;
  c.save();
  if (p.invis > 0) c.globalAlpha = 0.35;
  weaponGlow = monsters.some(function (m) { return m.kind !== 'dummy' && m.kind !== 'tagger' && dist(m, h) < 150; });
  if (turn) { c.translate(x, y); c.rotate(turn); c.translate(-x, -y); }
  weaponTint = p.weaponColor || '';
  drawHero(c, x, y, look, h.facing, h.swing, scale, h.walk, p.weapon);
  weaponGlow = false; weaponTint = '';
  if (p.stone > 0) {
    c.fillStyle = 'rgba(150,150,165,0.7)';
    c.beginPath(); c.ellipse(x, y, 16 * scale, 30 * scale, 0, 0, 7); c.fill();
  }
  if (p.wrapped > 0) {
    c.strokeStyle = '#e6dcb8'; c.lineWidth = 3;
    for (var i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x - 12, y + i * 9); c.lineTo(x + 12, y + i * 9 + 5); c.stroke(); }
  }
  c.restore();
  if (h.shoutT > 0) drawBubble(c, h.shoutText, x, y - 40 * scale);
}

// ---------- weather and the sky ----------

function pickWeather() {
  var r = Math.random();
  return r < 0.45 ? 'sun' : r < 0.65 ? 'rain' : r < 0.82 ? 'snow' : 'storm';
}

function drawSky() {
  var c = ctx, i;
  if (inSecret) return;
  if (weather === 'rain' || weather === 'storm') {
    c.strokeStyle = 'rgba(200,220,255,0.55)'; c.lineWidth = 2;
    for (i = 0; i < 50; i++) {
      var rx = (i * 137 + clock * 180) % W, ry = (i * 71 + clock * 620) % H;
      c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 4, ry + 14); c.stroke();
    }
    if (weather === 'storm') { c.fillStyle = 'rgba(20,20,50,0.25)'; c.fillRect(0, 0, W, H); }
  }
  if (weather === 'snow') {
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (i = 0; i < 50; i++) {
      c.beginPath(); c.arc((i * 137 + Math.sin(clock + i) * 20) % W, (i * 71 + clock * 60) % H, 2.5, 0, 7); c.fill();
    }
  }
  if ((place && place.dark) || p.pathNow === 'dark') drawDark(120 + p.torch * 45);    // (the dark path is in round3b.js)
  if (inCamp) {
    // night comes and goes at camp
    var night = Math.max(0, Math.sin(clock * 0.12)) * 0.55;
    if (night > 0.02) {
      c.fillStyle = 'rgba(10,10,60,' + night + ')'; c.fillRect(0, 0, W, H);
      if (night > 0.3) {
        c.fillStyle = 'rgba(255,255,220,0.9)';
        for (i = 0; i < 24; i++) c.fillRect((i * 173) % W, (i * 97) % 150, 2, 2);
        c.beginPath(); c.arc(720, 40, 16, 0, 7); c.fill();
      }
    }
  }
}

// Dark places: you can only see a little way, like in the maze.
function drawDark(size) {
  fogCtx.globalCompositeOperation = 'source-over';
  fogCtx.clearRect(0, 0, W, H);
  fogCtx.fillStyle = 'rgba(10, 8, 20, 0.95)';
  fogCtx.fillRect(0, 0, W, H);
  fogCtx.globalCompositeOperation = 'destination-out';
  var glow = fogCtx.createRadialGradient(p.x, p.y, size * 0.3, p.x, p.y, size);
  glow.addColorStop(0, 'rgba(0,0,0,1)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  fogCtx.fillStyle = glow;
  fogCtx.beginPath(); fogCtx.arc(p.x, p.y, size, 0, 7); fogCtx.fill();
  ctx.drawImage(fog, 0, 0);
}

// ---------- the extra bits on the screen ----------

function drawHud() {
  var c = ctx;
  var light = inMaze || inSecret || (place && place.lightText);
  c.font = 'bold 16px Trebuchet MS, sans-serif';
  c.fillStyle = light ? '#fff' : 'rgba(0,0,0,0.6)';
  c.textAlign = 'right';
  c.fillText('Coins ' + p.coins + '   Gems ' + p.gems, W - 12, 46);
  var bag = [];
  if (p.potions) bag.push('Potions ' + p.potions);
  if (p.stews) bag.push('Stews ' + p.stews);
  if (bag.length) c.fillText(bag.join('   ') + '  (Q to drink)', W - 12, 66);
  if (weather !== 'sun') c.fillText('Weather: ' + weather, W - 12, 86);
  c.textAlign = 'left';
  if (!inCamp) {
    if (p.weaponName) c.fillText(p.weaponName + ' the ' + WEAPONS[p.weapon].name + '  Lv ' + weaponLevel(), 12, 94);
    // the super bar fills up as you hit monsters
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(12, 102, 120, 10);
    c.fillStyle = p.superM >= 100 ? '#ffd84a' : '#8f86ff'; c.fillRect(12, 102, 1.2 * p.superM, 10);
    if (p.superM >= 100) { c.fillStyle = light ? '#fff' : 'rgba(0,0,0,0.6)'; c.fillText('SUPER ready! Press X', 140, 112); }
  }
  drawToasts();
}

// The little pop-up lines in the middle of the screen.
function drawToasts() {
  var c = ctx;
  c.textAlign = 'center';
  c.font = 'bold 20px Trebuchet MS, sans-serif';
  toasts.forEach(function (t, i) {
    var wide = c.measureText(t.text).width + 24;
    c.fillStyle = 'rgba(20,18,40,0.85)';
    roundBox(c, W / 2 - wide / 2, 140 + i * 36, wide, 30, 10); c.fill();
    c.fillStyle = '#ffd84a';
    c.fillText(t.text, W / 2, 162 + i * 36);
  });
  c.textAlign = 'left';
}

// ---------- screens about the story ----------

function prophecyScreen() {
  var lines = PROPHECIES[Math.floor(Math.random() * PROPHECIES.length)].split(' / ');
  var parts = [el('h2', 'A prophecy for ' + hero.name), el('p', 'An old voice whispers in the wind...')];
  lines.forEach(function (line) { parts.push(el('p', line)); });
  parts.push(button('Begin!', 'big', newGame));
  show(parts);
}

function endingScreen() {
  show([
    el('h2', 'You beat ' + myth.boss.name + '!'),
    el('p', myth.boss.name + ' sits down with a bump. He does not look scary now. He looks sad. What do you do?'),
    row([
      button('Be kind and help him', 'big', function () { winScreen(true); }),
      button('Send him away', '', function () { winScreen(false); })
    ])
  ]);
}

// A present from your god parent: pick one of three magic items.
function giftScreen() {
  var ids = shuffle(Object.keys(GOD_ITEMS).filter(function (id) { return !p.items[id]; })).slice(0, 3);
  var cards = ids.map(function (id) {
    var b = button(GOD_ITEMS[id].name, 'card', function () {
      p.items[id] = true;
      p.gifted = true;
      if (id === 'helmet') p.maxHp += 1;
      startCamp();
    });
    b.appendChild(el('small', GOD_ITEMS[id].help));
    return b;
  });
  show([
    el('h2', 'A magic gift!'),
    el('p', god.name + ' is proud of you. A magic item drops out of the sky. Which one do you keep?'),
    row(cards)
  ]);
}

// ---------- round 2: hero looks, titles, weapon extras and new powers ----------

// The extra choices on the second "Make your hero" page.
var FACES = ['None', 'Stripes', 'Stars'];
var EYEWEAR = ['None', 'Glasses', 'Eye patch'];
var SHOE_COLOURS = ['#222222', '#e2572b', '#3f8fe0', '#3fae5f', '#f2c230', '#ffffff', '#e05fb5'];
var BADGE_PICS = ['None', 'Star', 'Heart', 'Bolt'];
var SIZES = ['Normal', 'Small', 'Tall'];
var WING_COLOURS = ['', '#ffffff', '#ffd84a', '#7fd6ff', '#ff9ad5'];
var TRAIL_COLOURS = ['', '#ffd84a', '#ff7fd0', '#7fd6ff', 'rainbow'];
var CRIES = ['Mixed', 'For glory!', 'Boing!', 'Yippee!', 'Watch out!'];
var FORGE_COLOURS = ['', '#e2572b', '#3f8fe0', '#3fae5f', '#8f5fe0', '#ffd84a', '#ff7fd0'];

var powerThings = [];   // walls, clouds, meteors and other things from powers
var weaponTint = '';    // the colour of the weapon being drawn right now ('' means normal)

// Gives back the weapon colour if you picked one, or the normal colour.
function bladeColour(normal) { return weaponTint || normal; }

// The "Surprise me!" button: every choice is picked by luck.
function surpriseHero() {
  function any(list) { return list[Math.floor(Math.random() * list.length)]; }
  hero.skin = any(SKINS); hero.hair = any(HAIRS); hero.style = any(STYLES);
  hero.shirt = any(SHIRTS); hero.hat = any(HATS); hero.cape = any(CAPES); hero.dance = any(DANCES);
  hero.face = any(FACES); hero.eyewear = any(EYEWEAR); hero.shoes = any(SHOE_COLOURS);
  hero.badge = any(BADGE_PICS); hero.size = any(SIZES); hero.wings = any(WING_COLOURS);
  hero.trail = any(TRAIL_COLOURS); hero.cry = any(CRIES);
}

// How big the hero looks. Small is a bit smaller and Tall a bit taller.
function sizeFactor(look) {
  return look.size === 'Small' ? 0.85 : look.size === 'Tall' ? 1.15 : 1;
}

// A little five-point star, used for face paint and badges.
function starShape(c, x, y, r) {
  c.beginPath();
  for (var i = 0; i < 10; i++) {
    var rad = i % 2 === 0 ? r : r * 0.45, ang = -Math.PI / 2 + i * Math.PI / 5;
    if (i === 0) c.moveTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
    else c.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
  }
  c.closePath();
}

// Draws the extra looks. "part" says which bit: wings (behind), badge (on the shirt) or face.
// Every field is optional, so friends and old saves still work.
function drawLookBit(c, look, part) {
  var i;
  if (part === 'wings' && look.wings) {
    var flap = Math.sin(clock * 10) * 3;
    c.fillStyle = look.wings;
    for (i = -1; i <= 1; i += 2) {
      c.beginPath(); c.moveTo(i * 7, 0); c.lineTo(i * 27, -16 + flap); c.lineTo(i * 22, 6); c.lineTo(i * 8, 10); c.fill();
    }
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1;
    for (i = -1; i <= 1; i += 2) { c.beginPath(); c.moveTo(i * 8, 2); c.lineTo(i * 25, -12 + flap); c.stroke(); }
  }
  if (part === 'badge' && look.badge && look.badge !== 'None') {
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath(); c.arc(0, 7, 6, 0, 7); c.fill();
    if (look.badge === 'Star') { c.fillStyle = '#f2a900'; starShape(c, 0, 7.5, 5); c.fill(); }
    if (look.badge === 'Heart') {
      c.fillStyle = '#e8334a';
      c.beginPath(); c.arc(-1.8, 6, 2.4, 0, 7); c.arc(1.8, 6, 2.4, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-4, 7); c.lineTo(0, 12); c.lineTo(4, 7); c.fill();
    }
    if (look.badge === 'Bolt') {
      c.fillStyle = '#2f6fe0';
      c.beginPath(); c.moveTo(1, 2); c.lineTo(-3, 8); c.lineTo(0, 8); c.lineTo(-1, 13); c.lineTo(4, 6); c.lineTo(1, 6); c.fill();
    }
  }
  if (part === 'face') {
    if (look.face === 'Stripes') {
      c.strokeStyle = '#e2572b'; c.lineWidth = 1.5; c.lineCap = 'round';
      for (i = -1; i <= 1; i += 2) {
        c.beginPath(); c.moveTo(i * 9, -9); c.lineTo(i * 5.5, -8); c.stroke();
        c.beginPath(); c.moveTo(i * 9, -6); c.lineTo(i * 5.5, -5.5); c.stroke();
      }
    }
    if (look.face === 'Stars') {
      c.fillStyle = '#ffd84a';
      starShape(c, -6.5, -7, 3); c.fill();
      starShape(c, 6.5, -7, 3); c.fill();
    }
    if (look.eyewear === 'Glasses') {
      c.strokeStyle = '#222'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(-3.5, -10.5, 4.2, 0, 7); c.stroke();
      c.beginPath(); c.arc(3.5, -10.5, 4.2, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(-0.5, -10.5); c.lineTo(0.5, -10.5); c.stroke();
    }
    if (look.eyewear === 'Eye patch') {
      c.strokeStyle = '#222'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(-9.5, -17); c.lineTo(8, -9); c.stroke();
      c.fillStyle = '#222';
      c.beginPath(); c.arc(3.5, -10.5, 4.2, 0, 7); c.fill();
    }
  }
}

// ----- titles -----

// Titles you earn by playing. The last one you have earned is the one that shows.
var TITLES = [
  { name: 'the Silly', ok: function (s) { return s.kills >= 1; } },
  { name: 'the Brave', ok: function (s) { return s.kills >= 40; } },
  { name: 'the Kind', ok: function (s) { return !!META.badges.kind; } },
  { name: 'the Clever', ok: function (s) { return !!META.badges.detective; } },
  { name: 'the Bold', ok: function (s) { return s.badges >= 5; } },
  { name: 'the Mighty', ok: function (s) { return s.kills >= 200; } },
  { name: 'Boss Beater', ok: function (s) { return !!META.badges.boss; } },
  { name: 'the Champion', ok: function (s) { return s.badges >= 10; } },
  { name: 'the Legend', ok: function (s) { return s.badges >= 15 && s.kills >= 500; } }
];

// How many monsters and badges you have ever got.
function titleStats() {
  var kills = 0, badges = 0, k;
  for (k in META.book) kills += META.book[k].n || 0;
  for (k in META.badges) if (META.badges[k]) badges += 1;
  return { kills: kills, badges: badges };
}

// The best title you have earned, or an empty word if none yet.
function heroTitle() {
  var s = titleStats(), best = '';
  TITLES.forEach(function (t) { if (t.ok(s)) best = t.name; });
  return best;
}

// ----- the hero's trail and battle cry -----

// Called every moment: leaves sparkles behind a running hero.
function sparkleTrail(dt) {
  if (!hero.trail || Math.hypot(p.vx, p.vy) < 30) return;
  p.trailT = (p.trailT || 0) - dt;
  if (p.trailT > 0) return;
  p.trailT = 0.05;
  var color = hero.trail;
  if (color === 'rainbow') color = ['#ff4a4a', '#ffa64a', '#ffe84a', '#4adf5a', '#4a9fff', '#b04aff'][Math.floor(Math.random() * 6)];
  effects.push({ type: 'bit', x: p.x + Math.random() * 10 - 5, y: p.y + 20, vx: Math.random() * 30 - 15, vy: Math.random() * 30 - 15, life: 0.5, color: color });
}

// The words the hero shouts when hitting something.
function battleCry() {
  if (hero.cry && hero.cry !== 'Mixed') return hero.cry;
  return SHOUTS[Math.floor(Math.random() * SHOUTS.length)];
}

// ----- weapon levels -----

// You level up a weapon by using it. Each level gives a bit more damage.
var WEAPON_LEVELS = [0, 25, 80, 160];

function weaponUses(id) {
  p.wxp = p.wxp || {};
  return p.wxp[id || p.weapon] || 0;
}

function weaponLevel(id) {
  var uses = weaponUses(id), lv = 1;
  WEAPON_LEVELS.forEach(function (need, i) { if (uses >= need) lv = i + 1; });
  return lv;
}

// Called each time you swing. Counts one use and cheers when a level is reached.
function useWeapon() {
  p.wxp = p.wxp || {};
  var before = weaponLevel();
  p.wxp[p.weapon] = (p.wxp[p.weapon] || 0) + 1;
  if (weaponLevel() > before) toast('Your ' + WEAPONS[p.weapon].name + ' is level ' + weaponLevel() + '!');
}

function weaponBonus() { return weaponLevel() - 1; }

// ----- what shots do when they hit -----

// Ice freezes, a bubble traps. Called when a shot has just hit a monster.
function shotHit(s, m) {
  if (s.ice) m.frozen = Math.max(m.frozen, 1.8);
  if (s.bubble) { m.bubble = 3; m.frozen = Math.max(m.frozen, 3); }
}

// BOOM. Hurts every monster near the bomb.
function explodeBomb(s) {
  shake = 0.3;
  effects.push({ type: 'ring', x: s.x, y: s.y, r: 10, max: 95, life: 0.35, color: '#ff8a2b' });
  effects.push({ type: 'ring', x: s.x, y: s.y, r: 5, max: 60, life: 0.3, color: '#ffe680' });
  beep(120, 0.2);
  smashAt(s.x, s.y, 95);
  monsters.slice().forEach(function (m) {
    if (dist(m, s) < 95 + m.r) hurtMonster(m, s.dmg + 1, 420);
  });
}

// ----- monster states from weapons and powers -----

// Burning, bubbles, chickens, charm and the magnet. Gives back true if the monster
// has used up its turn.
function monsterStatus(m, dt) {
  if (m.burn > 0) {
    m.burn -= dt;
    m.burnTick = (m.burnTick || 0) - dt;
    if (m.burnTick <= 0) {
      m.burnTick = 0.8;
      hurtMonster(m, 1, 0);
      if (monsters.indexOf(m) < 0) return true;
    }
  }
  if (m.bubble > 0) m.bubble -= dt;
  if (m.charm > 0) m.charm -= dt;
  if (m.pull > 0) {
    // the magnet drags it to one spot
    m.pull -= dt;
    var gap = dist(m, { x: m.px, y: m.py });
    if (gap > 6) {
      m.x += (m.px - m.x) / gap * Math.min(gap, 520 * dt);
      m.y += (m.py - m.y) / gap * Math.min(gap, 520 * dt);
    }
    return true;
  }
  if (m.chicken > 0) {
    // a chicken just wanders about and can not hurt anybody
    m.chicken -= dt;
    if (m.chx === undefined || dist(m, { x: m.chx, y: m.chy }) < 15) { m.chx = 40 + Math.random() * (W - 80); m.chy = 40 + Math.random() * (H - 80); }
    var cg = dist(m, { x: m.chx, y: m.chy });
    m.x += (m.chx - m.x) / cg * 70 * dt;
    m.y += (m.chy - m.y) / cg * 70 * dt;
    return true;
  }
  return false;
}

// ----- new powers -----

// Charm only works on plain monsters, so a charmed one never does a boss trick at you.
function canCharm(m) {
  return !m.charm && !m.chicken && ['small', 'mid', 'big', 'bull', 'ant', 'beetle', 'tiny'].indexOf(m.kind) >= 0;
}

// The monsters nearest to the hero that pass a test, nearest first.
function nearestMonsters(count, test) {
  return monsters.filter(test).sort(function (a, b) { return dist(a, p) - dist(b, p); }).slice(0, count);
}

// The one place all the new powers do their work. Called from doPower.
function newPower(id, lv) {
  var cx = Math.cos(p.facing), cy = Math.sin(p.facing);
  if (id === 'teleport') {
    var far = 150 + lv * 50, oldX = p.x, oldY = p.y;
    effects.push({ type: 'ring', x: p.x, y: p.y, r: 30, max: 5, life: 0.3, color: '#b98cff' });
    p.x += cx * far; p.y += cy * far;
    keepInside(p);
    if (inMaze && heroInWall(p.x, p.y)) { p.x = oldX; p.y = oldY; }
    p.shield = Math.max(p.shield, 0.4);
    effects.push({ type: 'ring', x: p.x, y: p.y, r: 5, max: 40, life: 0.3, color: '#b98cff' });
  }
  if (id === 'magnet') {
    var sx = Math.max(60, Math.min(W - 60, p.x + cx * 180)), sy = Math.max(60, Math.min(H - 60, p.y + cy * 180));
    monsters.forEach(function (m) {
      if (m.kind === 'dummy' || m.kind === 'tagger') return;
      m.pull = 1.2 + lv * 0.4; m.px = sx; m.py = sy;
    });
    powerThings.push({ type: 'magnet', x: sx, y: sy, life: 1.2 + lv * 0.4 });
  }
  if (id === 'rainbow') {
    effects.push({ type: 'beam', x: p.x, y: p.y, a: p.facing, life: 0.5 });
    monsters.slice().forEach(function (m) {
      var dx = m.x - p.x, dy = m.y - p.y;
      var along = dx * cx + dy * cy, side = Math.abs(-dx * cy + dy * cx);
      if (along > 0 && along < 800 && side < m.r + 18) hurtMonster(m, 2 + lv * 2, 300);
    });
  }
  if (id === 'stink') {
    powerThings.push({ type: 'cloud', x: p.x, y: p.y, r: 70 + lv * 12, life: 5 + lv * 2, tick: 0.3 });
  }
  if (id === 'wall') {
    // a wall in front of you. It lies across the way you are facing.
    var across = Math.abs(cx) > Math.abs(cy);
    var wx = Math.max(20, Math.min(W - 20, p.x + cx * 85)), wy = Math.max(30, Math.min(H - 30, p.y + cy * 85));
    var walls = powerThings.filter(function (t) { return t.type === 'wall'; });
    if (walls.length >= 3) powerThings.splice(powerThings.indexOf(walls[0]), 1);
    powerThings.push({ type: 'wall', x: wx, y: wy, w: across ? 26 : 140, h: across ? 140 : 26, life: 6 + lv * 2 });
  }
  if (id === 'chicken') {
    var pick = nearestMonsters(lv, function (m) { return !m.bar && m.kind !== 'dummy' && m.kind !== 'tagger' && !m.chicken; });
    pick.forEach(function (m) { m.chicken = 4 + lv * 1.5; m.pull = 0; m.frozen = 0; });
    if (pick.length) shout(p, 'Bawk bawk!');
  }
  if (id === 'meteor') {
    var near = nearestMonsters(1, function (m) { return m.kind !== 'tagger'; })[0];
    var mx = near ? near.x : Math.max(40, Math.min(W - 40, p.x + cx * 200));
    var my = near ? near.y : Math.max(40, Math.min(H - 40, p.y + cy * 200));
    powerThings.push({ type: 'meteor', x: mx, y: my, t: 1.1, r: 95 + lv * 10, dmg: 4 + lv * 2 });
  }
  if (id === 'rewind') {
    var old = p.hist && p.hist[0];
    if (old) {
      effects.push({ type: 'ring', x: p.x, y: p.y, r: 30, max: 5, life: 0.3, color: '#7fd6ff' });
      p.x = old.x; p.y = old.y;
      // you get back the hearts you had then (never fewer than you have now)
      p.hp = Math.min(p.maxHp, Math.max(p.hp, old.hp));
      p.hist = [];
      keepInside(p);
      effects.push({ type: 'ring', x: p.x, y: p.y, r: 5, max: 50, life: 0.4, color: '#7fd6ff' });
    } else {
      shout(p, 'Too soon!');
    }
  }
  if (id === 'charm') {
    var caught = nearestMonsters(lv, canCharm);
    caught.forEach(function (m) { m.charm = 5 + lv * 2; });
    if (caught.length) shout(p, 'Be my friend!');
  }
  if (id === 'ball') {
    shots.push({ x: p.x, y: p.y, vx: cx * 400, vy: cy * 400, r: 12, dmg: 2 + lv, ball: true, pierce: true, life: 5 + lv * 1.5, tick: 0 });
  }
}

// Keeps the hero's short memory for the rewind power: where you were and your hearts.
function recordHistory(dt) {
  if (!playing) return;
  p.histT = (p.histT || 0) - dt;
  if (p.histT > 0) return;
  p.histT = 0.25;
  p.hist = p.hist || [];
  p.hist.push({ x: p.x, y: p.y, hp: p.hp, t: clock });
  while (p.hist.length && p.hist[0].t < clock - 3.1) p.hist.shift();
}

// Moves walls, clouds, meteors and the magnet.
function updatePowerThings(dt) {
  powerThings = powerThings.filter(function (t) {
    if (t.type === 'meteor') {
      t.t -= dt;
      if (t.t > 0) return true;
      shake = 0.4;
      effects.push({ type: 'ring', x: t.x, y: t.y, r: 10, max: t.r, life: 0.4, color: '#ff8a2b' });
      monsters.slice().forEach(function (m) {
        if (dist(m, t) < t.r + m.r) hurtMonster(m, t.dmg, 450);
      });
      return false;
    }
    t.life -= dt;
    if (t.type === 'cloud') {
      t.tick -= dt;
      if (t.tick <= 0) {
        t.tick = 0.5;
        monsters.slice().forEach(function (m) {
          if (dist(m, t) < t.r + m.r) hurtMonster(m, 1, 0);
        });
      }
    }
    return t.life > 0;
  });
  // walls push monsters back out
  monsters.forEach(function (m) { keepOutOfWalls(m); });
}

// A wall monsters can not walk through: push the monster back out.
function keepOutOfWalls(m) {
  if (m.kind === 'dummy') return;
  powerThings.forEach(function (t) {
    if (t.type !== 'wall') return;
    var nx = Math.max(t.x - t.w / 2, Math.min(t.x + t.w / 2, m.x));
    var ny = Math.max(t.y - t.h / 2, Math.min(t.y + t.h / 2, m.y));
    var dx = m.x - nx, dy = m.y - ny, d = Math.hypot(dx, dy);
    if (d >= m.r) return;
    if (d > 0) {
      m.x = nx + dx / d * m.r; m.y = ny + dy / d * m.r;
    } else {
      // the middle of the monster is inside the wall: leave by the nearest side
      var left = m.x - (t.x - t.w / 2), right = (t.x + t.w / 2) - m.x, up = m.y - (t.y - t.h / 2), down = (t.y + t.h / 2) - m.y;
      var least = Math.min(left, right, up, down);
      if (least === left) m.x = t.x - t.w / 2 - m.r;
      else if (least === right) m.x = t.x + t.w / 2 + m.r;
      else if (least === up) m.y = t.y - t.h / 2 - m.r;
      else m.y = t.y + t.h / 2 + m.r;
    }
  });
}

// Draws walls, clouds, the magnet spot and falling meteors (under the monsters).
function drawPowerThings() {
  var c = ctx;
  powerThings.forEach(function (t) {
    if (t.type === 'wall') {
      c.save();
      c.globalAlpha = t.life < 1 ? Math.max(0.2, t.life) : 1;
      c.fillStyle = '#8f98a8';
      c.fillRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h);
      c.strokeStyle = '#5a6070'; c.lineWidth = 2;
      c.strokeRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h);
      var long = t.w > t.h;
      for (var i = 1; i < 5; i++) {
        c.beginPath();
        if (long) { c.moveTo(t.x - t.w / 2 + i * t.w / 5, t.y - t.h / 2); c.lineTo(t.x - t.w / 2 + i * t.w / 5, t.y + t.h / 2); }
        else { c.moveTo(t.x - t.w / 2, t.y - t.h / 2 + i * t.h / 5); c.lineTo(t.x + t.w / 2, t.y - t.h / 2 + i * t.h / 5); }
        c.stroke();
      }
      c.restore();
    } else if (t.type === 'cloud') {
      c.save();
      c.globalAlpha = Math.min(0.5, t.life * 0.3);
      c.fillStyle = '#7fbf3f';
      for (var j = 0; j < 7; j++) {
        var ang = j * 0.9 + clock * 0.5, rr = t.r * (0.35 + 0.1 * (j % 3));
        c.beginPath(); c.arc(t.x + Math.cos(ang) * rr, t.y + Math.sin(ang) * rr, t.r * 0.45, 0, 7); c.fill();
      }
      c.restore();
    } else if (t.type === 'magnet') {
      c.strokeStyle = '#b98cff'; c.lineWidth = 4;
      for (var k = 0; k < 3; k++) {
        c.beginPath(); c.arc(t.x, t.y, 12 + (clock * 60 + k * 25) % 75, 0, 7); c.stroke();
      }
    } else if (t.type === 'meteor') {
      var soon = Math.max(0, t.t);
      c.fillStyle = 'rgba(0,0,0,0.22)';
      c.beginPath(); c.arc(t.x, t.y, t.r * (1.1 - soon * 0.6), 0, 7); c.fill();
      c.fillStyle = '#8a5a2b';
      c.beginPath(); c.arc(t.x, t.y - soon * 420, 26, 0, 7); c.fill();
      c.fillStyle = '#ff8a2b';
      c.beginPath(); c.arc(t.x, t.y - soon * 420 - 10, 14, 0, 7); c.fill();
    }
  });
}

// Little signs on monsters: fire, a bubble, a heart when charmed. Drawn on top.
function drawMonsterStatus(m) {
  var c = ctx;
  if (m.burn > 0) {
    c.fillStyle = '#ff8a2b';
    for (var i = -1; i <= 1; i++) {
      var fl = Math.sin(clock * 15 + i) * 4;
      c.beginPath(); c.moveTo(m.x + i * m.r * 0.5 - 5, m.y - m.r * 0.5); c.lineTo(m.x + i * m.r * 0.5, m.y - m.r - 8 + fl); c.lineTo(m.x + i * m.r * 0.5 + 5, m.y - m.r * 0.5); c.fill();
    }
  }
  if (m.bubble > 0) {
    c.fillStyle = 'rgba(160,220,255,0.35)';
    c.beginPath(); c.arc(m.x, m.y, m.r + 10, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.stroke();
  }
  if (m.charm > 0) {
    drawHeart(m.x - 10 + 10, m.y - m.r - 22 + Math.sin(clock * 6) * 3, true);
  }
}

// A chicken that stands in for a monster for a few seconds.
function drawChicken(m) {
  var c = ctx, peck = Math.abs(Math.sin(clock * 8 + m.t)) * 3;
  c.save();
  c.translate(m.x, m.y);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath(); c.ellipse(0, 13, 14, 4, 0, 0, 7); c.fill();
  c.fillStyle = '#fff8e8';
  c.beginPath(); c.ellipse(0, 3, 13, 10, 0, 0, 7); c.fill();
  c.beginPath(); c.arc(11, -8 + peck, 6, 0, 7); c.fill();
  c.fillStyle = '#e8334a';
  c.beginPath(); c.arc(11, -14 + peck, 3, 0, 7); c.fill();
  c.fillStyle = '#f2a900';
  c.beginPath(); c.moveTo(16, -8 + peck); c.lineTo(22, -6 + peck); c.lineTo(16, -5 + peck); c.fill();
  c.fillStyle = '#222';
  c.fillRect(11, -10 + peck, 2, 2);
  c.strokeStyle = '#f2a900'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-3, 12); c.lineTo(-3, 17); c.moveTo(3, 12); c.lineTo(3, 17); c.stroke();
  c.restore();
}

// The long rainbow beam.
function drawBeam(e) {
  var c = ctx, cols = ['#ff4a4a', '#ffa64a', '#ffe84a', '#4adf5a', '#4a9fff', '#b04aff'];
  var nx = -Math.sin(e.a), ny = Math.cos(e.a);
  c.save();
  c.globalAlpha = Math.min(1, e.life * 3);
  c.lineWidth = 6;
  cols.forEach(function (col, i) {
    var off = (i - 2.5) * 6;
    c.strokeStyle = col;
    c.beginPath();
    c.moveTo(e.x + nx * off, e.y + ny * off);
    c.lineTo(e.x + Math.cos(e.a) * 800 + nx * off, e.y + Math.sin(e.a) * 800 + ny * off);
    c.stroke();
  });
  c.restore();
}
