// round4a.js: round 4, ideas 1 to 25 (Hero and magic).
// Everything lives behind ONE door: the "Magic tent" card in the Hero Hall (HALL_ITEMS in round3b.js).
// The tent has: rings (the jeweller), the spell book, animal shapes, mounts, charms, a second weapon,
// titles and a catchphrase.
// New keys: J hop (or ; when left-handed), Tab swap weapons, / throw your weapon, R rides the dragon or turtle.
// Shapes and spells show up as extra buttons at the end of the power bar (so they use the next number keys).
// This file wraps old functions the same way round3a.js does: keep the old one, call it, then add a bit.

// ---------- switches for the tests (set to 0 and the random things never happen) ----------

var SPELL_RATE = 1;    // 1 is normal. 0 means no spell pages are ever left lying about (ideas 8-16)
var RING_RATE = 1;     // 1 is normal. 0 means no lucky bonus from rings and charms (ideas 6, 23)

// ---------- things this file remembers ----------

var pages4 = [];       // spell pages lying on the floor
var flowers4 = [];     // healing flowers grown by the rain spell
var told4 = {};

// All the new hero fields live in one box called p.r4, so old saves just get a fresh box.
function makeR4() {
  return {
    v4: 1,
    ringsOwned: {}, rings: [],          // rings you own, and the (up to two) you wear
    shapesOwned: {}, shapePick: '',     // animal shapes you know, and the one on your power bar
    form: '', formT: 0, bearHp: 0,      // the shape you are in right now
    mounts: {}, mount: '', mounted: '', // dragon and turtle mounts
    known: {}, picks: [],               // spells you know, and the (up to two) you take with you
    charms: {}, charm: '',
    w2: '', w2Name: '', belt: false,    // the second weapon
    title: '', cry: '',
    cool: {}, hop: 0, hopCool: 0, hops: 0, rollAt: -99, throwCool: 0, spinT: 0, breathT: 0,
    rewindUsed: false, bubble: 0, rainT: 0, flowerT: 0, magnetT: 0, mirrorT: 0, heartT: 0, saidWin: false
  };
}

// Fills in any gaps (old saves have no p.r4 at all).
function ensure4a() {
  if (!p) return;
  if (p.r4 && p.r4.v4 === 1) return;
  if (!p.r4 || typeof p.r4 !== 'object') p.r4 = makeR4();
  var d = makeR4();
  for (var k in d) if (p.r4[k] === undefined || typeof p.r4[k] !== typeof d[k]) p.r4[k] = d[k];
  p.r4.v4 = 1;
}

function tell4(id, text) {
  if (told4[id]) return;
  told4[id] = true;
  toast(text);
}

var oldMoreHeroStuff4 = moreHeroStuff;
moreHeroStuff = function (h) {
  oldMoreHeroStuff4(h);
  h.r4 = makeR4();
};

// Forget the last fight: shapes, bubbles, mounts and spell timers all stop.
var oldClearArena4 = clearArena;
clearArena = function () {
  oldClearArena4();
  pages4 = []; flowers4 = [];
  if (!p) return;
  ensure4a();
  var r = p.r4;
  r.form = ''; r.formT = 0; r.bearHp = 0; r.mounted = ''; r.cool = {};
  r.hop = 0; r.hopCool = 0; r.throwCool = 0; r.spinT = 0; r.breathT = 0;
  r.rewindUsed = false; r.bubble = 0; r.rainT = 0; r.magnetT = 0; r.mirrorT = 0; r.heartT = 0; r.saidWin = false;
};

function hasRing(id) { return !!(p && p.r4 && p.r4.rings.indexOf(id) >= 0); }
function hasCharm(id) { return !!(p && p.r4 && p.r4.charm === id); }

// ---------- the data ----------

var RINGS4 = [
  { id: 'fire', name: 'Fire ring', color: '#ff7a2b', help: 'Your hits sometimes set monsters alight.', cost: 30, unit: 'coins' },
  { id: 'luck', name: 'Luck ring', color: '#3fae5f', help: 'More lucky big hits.', cost: 3, unit: 'gems' },
  { id: 'heart', name: 'Heart ring', color: '#e8334a', help: 'You slowly heal in a fight.', cost: 40, unit: 'coins' },
  { id: 'speed', name: 'Speed ring', color: '#ffd84a', help: 'You run a bit faster.', cost: 25, unit: 'coins' },
  { id: 'coin', name: 'Coin ring', color: '#f2c230', help: 'Every coin is worth one extra.', cost: 20, unit: 'coins' },
  { id: 'frost', name: 'Frost ring', color: '#7fd6ff', help: 'Your hits sometimes freeze monsters.', cost: 35, unit: 'coins' }
];

var FORMS4 = {
  wolf: { name: 'Wolf shape', cost: 25, time: 14, reach: 62, arc: 1.2, add: 1, mult: 1, wait: 0.26, push: 240, say: 'Chomp!', help: 'Fast legs and a quick bite.' },
  eagle: { name: 'Eagle shape', cost: 30, time: 14, reach: 70, arc: 1.5, add: 0, mult: 1, wait: 0.32, push: 120, say: 'Peck!', help: 'Fly over traps, webs and rivers.' },
  bear: { name: 'Bear shape', cost: 30, time: 12, reach: 60, arc: 1.4, add: 1, mult: 2, wait: 0.75, push: 500, say: 'Swipe!', help: 'Slow, big hits, and 3 bonus hearts.' }
};

var MOUNTS4 = {
  dragon: { name: 'Baby dragon', cost: 40, help: 'Press R to ride. It breathes fire and flies over traps.' },
  turtle: { name: 'Giant turtle', cost: 30, help: 'Press R to ride. Slow, but it blocks hits from the front.' }
};

var SPELLS4 = [
  { id: 'rain', name: 'Rain spell', cool: 18, help: 'Healing flowers grow on the floor.' },
  { id: 'bubble', name: 'Bubble spell', cool: 20, help: 'A bubble stops the next two hits.' },
  { id: 'magnet', name: 'Magnet spell', cool: 14, help: 'Pulls in every coin and goodie.' },
  { id: 'bouncy', name: 'Bouncy spell', cool: 22, help: 'Monsters bounce off the walls like balls.' },
  { id: 'sleep', name: 'Sleep spell', cool: 20, help: 'Monsters nearby fall asleep until hit.' },
  { id: 'mirror', name: 'Mirror spell', cool: 20, help: 'Sends their shots back to them.' },
  { id: 'paint', name: 'Paint spell', cool: 16, help: 'Splat! Monsters slip and slide slowly.' },
  { id: 'rewind4', name: 'Time rewind', cool: 1, help: 'Jump back 3 seconds. Once each level.' }
];

var CHARMS4 = [
  { id: 'feather', name: 'Feather charm', color: '#dfe9ff', help: 'You run a little faster.', cost: 10 },
  { id: 'bell', name: 'Bell charm', color: '#ffd84a', help: 'You swing a little faster.', cost: 12 },
  { id: 'star', name: 'Star charm', color: '#fff36a', help: 'Sometimes you hit extra hard.', cost: 15 },
  { id: 'coin', name: 'Coin charm', color: '#f2c230', help: 'Monsters sometimes drop a coin.', cost: 12 },
  { id: 'flame', name: 'Flame charm', color: '#ff7a2b', help: 'Sometimes sets monsters alight.', cost: 15 }
];

var CRIES4 = ['Here I come!', 'Hero time!', 'Zoom zoom!', 'Bananas!', 'Never give up!', 'Chomp chomp!', 'Boing boing!', 'I am awesome!', 'Let us go!', 'Super duper!'];

// Extra titles. The old ones are in stuff.js (TITLES). You pick which earned title to show.
var TITLES4 = [
  { name: 'Dragon Friend', ok: function () { return !!(p && p.r4 && (p.r4.mounts.dragon || p.buddy === 'dragon')); } },
  { name: 'Shape Shifter', ok: function () { return !!(p && p.r4 && Object.keys(p.r4.shapesOwned).length >= 3); } },
  { name: 'Ring Master', ok: function () { return !!(p && p.r4 && Object.keys(p.r4.ringsOwned).length >= 4); } },
  { name: 'Spell Caster', ok: function () { return !!(p && p.r4 && Object.keys(p.r4.known).length >= 4); } },
  { name: 'the Wizard', ok: function () { return !!(p && p.r4 && Object.keys(p.r4.known).length >= SPELLS4.length); } },
  { name: 'Turtle Rider', ok: function () { return !!(p && p.r4 && p.r4.mounts.turtle); } },
  { name: 'the Hopper', ok: function () { return !!(p && p.r4 && p.r4.hops >= 30); } }
];

// Every title you have earned, old and new.
function earnedTitles4() {
  var s = titleStats(), list = [];
  TITLES.forEach(function (t) { if (t.ok(s)) list.push(t.name); });
  TITLES4.forEach(function (t) { if (t.ok()) list.push(t.name); });
  return list;
}

// 24: if you picked a title and you have earned it, that one shows. Otherwise the best one.
var oldHeroTitle4 = heroTitle;
heroTitle = function () {
  if (p && p.r4 && p.r4.title && earnedTitles4().indexOf(p.r4.title) >= 0) return p.r4.title;
  return oldHeroTitle4();
};

// ---------- flying: floor traps, webs and rivers can not get you ----------

function flying4() {
  if (!p || !p.r4) return false;
  return p.r4.hop > 0 || p.r4.form === 'eagle' || p.r4.mounted === 'dragon';
}

// Runs an old function while the hero counts as "riding" (which already means flying for the floor traps).
function whileFlying(fn, dt) {
  if (!flying4()) { fn(dt); return; }
  var was = p.riding;
  p.riding = true;
  try { fn(dt); } finally { p.riding = was; }
}

var oldUpdateHazards4 = updateHazards;
updateHazards = function (dt) { whileFlying(oldUpdateHazards4, dt); };

var oldUpdateExtras4 = updateExtras;
updateExtras = function (dt) {
  whileFlying(oldUpdateExtras4, dt);
  if (!flying4()) return;
  p.webbed = 0;
  // the river pushes you along: a flyer takes that push back
  furniture.forEach(function (f) {
    if (f.type === 'river' && Math.abs(p.y - f.y) < f.h / 2) p.x -= f.dir * 130 * dt;
  });
};

// ---------- speed ----------

var oldHeroSpeed4 = heroSpeed;
heroSpeed = function () {
  var s = oldHeroSpeed4();
  if (!p || !p.r4) return s;
  var r = p.r4;
  if (r.form === 'wolf') s *= 1.6;
  if (r.form === 'eagle') s *= 1.3;
  if (r.form === 'bear') s *= 0.8;
  if (r.mounted === 'dragon') s *= 1.25;
  if (r.mounted === 'turtle') s *= 0.6;
  if (hasRing('speed')) s *= 1.12;
  if (hasCharm('feather')) s *= 1.06;
  return s;
};

// ---------- the clock of this file ----------

var oldTickHero4 = tickHero;
tickHero = function (dt) {
  oldTickHero4(dt);
  if (!p) return;
  ensure4a();
  var r = p.r4, id;
  ['hop', 'hopCool', 'throwCool', 'spinT', 'breathT'].forEach(function (name) { r[name] = Math.max(0, r[name] - dt); });
  for (id in r.cool) r.cool[id] = Math.max(0, r.cool[id] - dt);
  if (p.roll > 0) r.rollAt = clock;
  if (!fighting()) return;

  if (r.form) {
    r.formT -= dt;
    if (r.formT <= 0) endForm4();
  }
  if (hasRing('heart') && p.hp < p.maxHp) {
    r.heartT += dt;
    if (r.heartT >= 22) { r.heartT = 0; p.hp += 1; poof(p.x, p.y, '#ff8aa0', 6); }
  }
  tickSpells4(dt);

  // the victory shout when the fight is won
  if (!r.saidWin && clearTimer > 0.3 && !queue.length && !monsters.length) { r.saidWin = true; say4(); }
};

// The catchphrase comes out at big moments.
function say4() {
  if (!p || !p.r4 || !p.r4.cry) return;
  shout(p, p.r4.cry);
  p.shoutT = 1.5;
}

// ---------- 1, 2, 3: animal shapes ----------

function startForm4(id) {
  var r = p.r4, f = FORMS4[id];
  r.mounted = '';
  r.form = id; r.formT = f.time;
  r.bearHp = id === 'bear' ? 3 : 0;
  poof(p.x, p.y, '#ffffff', 12);
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 60, life: 0.4, color: '#ffffff' });
  shout(p, id === 'wolf' ? 'Howl!' : id === 'eagle' ? 'Screech!' : 'Growl!');
  say4();
}

function endForm4() {
  var r = p.r4;
  if (!r.form) return;
  r.form = ''; r.formT = 0; r.bearHp = 0;
  poof(p.x, p.y, '#ffffff', 10);
  toast('You are a hero again!');
}

// A swing while you are an animal: bite, peck or swipe.
function formAttack4() {
  var r = p.r4, f = FORMS4[r.form];
  var base = p.sword + weaponBonus();
  var dmg = base * f.mult + f.add;
  p.swing = 0.2;
  p.swingCool = f.wait;
  heroActing += 1;
  monsters.slice().forEach(function (m) {
    if (dist(m, p) > f.reach + m.r) return;
    var a = Math.atan2(m.y - p.y, m.x - p.x);
    if (Math.abs(angleDiff(a, p.facing)) < f.arc || dist(m, p) < m.r + 18) hurtMonster(m, dmg, f.push);
  });
  hitThings(p, f.reach);
  heroActing -= 1;
  effects.push({ type: 'ring', x: p.x + Math.cos(p.facing) * 30, y: p.y + Math.sin(p.facing) * 30, r: 4, max: 30, life: 0.2, color: '#ffffff' });
  if (Math.random() < 0.3) shout(p, f.say);
}

// ---------- 4, 5: the dragon and the turtle ----------

// Press R: climb on or off your dragon or turtle. With neither, R is the Pegasus as before.
var oldToggleRide4 = toggleRide;
toggleRide = function () {
  if (!p || inCamp) { oldToggleRide4(); return; }
  ensure4a();
  var r = p.r4;
  if (!r.mount) { oldToggleRide4(); return; }
  if (r.mounted) { r.mounted = ''; return; }
  if (r.form) endForm4();
  p.riding = false;
  r.mounted = r.mount;
  shout(p, r.mount === 'dragon' ? 'Up we go!' : 'Slow and steady!');
  if (r.mount === 'dragon') say4();
};

// The dragon breathes fire instead of swinging a weapon.
function dragonBreath4() {
  var r = p.r4;
  p.swing = 0.2;
  p.swingCool = 0.4;
  r.breathT = 0.3;
  var base = p.sword + weaponBonus();
  for (var i = -1; i <= 1; i++) {
    var a = p.facing + i * 0.22;
    shots.push({ x: p.x + Math.cos(a) * 22, y: p.y + Math.sin(a) * 22, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, r: 9, dmg: base, fire: true, breath: true, life4: 0.55, hero: true, elem: 'fire', crit: false });
  }
}

// ---------- the new moves: hop, dash attack, spin, ground pound, throw, swap ----------

// 17: hop over floor traps and low shots
function hopNow4() {
  if (!fighting() || p.stone > 0) return;
  ensure4a();
  var r = p.r4;
  if (r.hop > 0 || r.hopCool > 0 || r.mounted === 'turtle') return;
  r.hop = 0.6; r.hopCool = 0.9; r.hops += 1;
  poof(p.x, p.y + 12, '#d9cfa8', 5);
  tell4('hop', 'Hop! You can jump over floor traps and low shots. Hit while you are in the air for a ground pound!');
}

// 18: roll, then hit quickly for a strong lunge
function dashAttack4() {
  var r = p.r4;
  r.rollAt = -99;
  p.roll = 0;
  p.hurt = Math.max(p.hurt, 0.25);
  p.swing = 0.25;
  p.swingCool = 0.5;
  var dmg = (p.sword + weaponBonus()) * 2 + 1;
  p.x += Math.cos(p.facing) * 60; p.y += Math.sin(p.facing) * 60;
  keepInside(p);
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 70, life: 0.25, color: '#ffa64a' });
  shout(p, 'LUNGE!');
  heroActing += 1;
  monsters.slice().forEach(function (m) {
    if (dist(m, p) > 85 + m.r) return;
    if (Math.abs(angleDiff(Math.atan2(m.y - p.y, m.x - p.x), p.facing)) < 1.3 || dist(m, p) < m.r + 24) hurtMonster(m, dmg, 520);
  });
  hitThings(p, 85);
  heroActing -= 1;
}

// 19: a full charge ends with a spin that hits all around you (the second stage of charging)
function spinAttack4() {
  p.r4.spinT = 0.4;
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 110, life: 0.35, color: '#ffd84a' });
  shout(p, 'SPIN!');
  var dmg = p.sword + weaponBonus() + 2;
  heroActing += 1;
  monsters.slice().forEach(function (m) {
    if (dist(m, p) < 110 + m.r) hurtMonster(m, dmg, 400);
  });
  hitThings(p, 110);
  heroActing -= 1;
}

// 20: hit while you are in the air and you come down with a shock ring
function groundPound4() {
  var r = p.r4;
  r.hop = 0;
  p.swing = 0.2;
  p.swingCool = 0.6;
  shake = Math.max(shake, 0.3);
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 125, life: 0.4, color: '#c9a36a' });
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 4, max: 80, life: 0.3, color: '#ffffff' });
  shout(p, 'BOOM!');
  var dmg = p.sword + weaponBonus() + 2;
  heroActing += 1;
  monsters.slice().forEach(function (m) {
    if (dist(m, p) < 125 + m.r) hurtMonster(m, dmg, 450);
  });
  hitThings(p, 125);
  heroActing -= 1;
}

// All the new ways of swinging. The old swing still happens when none of them fit.
var oldSwingSword4 = swingSword;
swingSword = function (h) {
  if (h !== p || !p || !fighting() || p.swingCool > 0 || p.stone > 0 || p.rock) { oldSwingSword4(h); return; }
  ensure4a();
  var r = p.r4;
  if (r.form) { formAttack4(); return; }
  if (r.mounted === 'dragon') { dragonBreath4(); return; }
  if (r.hop > 0) { groundPound4(); return; }
  if (p.roll > 0 || clock - r.rollAt < 0.35) { dashAttack4(); return; }
  var full = chargeMult >= 2.9;
  oldSwingSword4(h);
  if (full) spinAttack4();
  if (hasCharm('bell')) p.swingCool *= 0.85;
};

// 21: throw your weapon. It spins out, then flies back to you.
function throwWeapon4() {
  if (!fighting() || p.stone > 0) return;
  ensure4a();
  var r = p.r4, w = WEAPONS[p.weapon];
  if (r.throwCool > 0 || r.form) return;
  if (!w || w.shoots || p.weapon === 'none') { tell4('throwno', 'This weapon already flies! Try throwing a sword, spear or hammer.'); return; }
  r.throwCool = 1.6;
  var dmg = p.sword + weaponBonus() + 1;
  shots.push({ x: p.x, y: p.y, vx: Math.cos(p.facing) * 500, vy: Math.sin(p.facing) * 500, r: 15, dmg: dmg, boom: true, pierce: true, t: 0, owner: p, thrown: p.weapon, hero: true, elem: '', crit: false });
  shout(p, 'Catch!');
}

// 22: swap to your second weapon (Tab)
function swapWeapon4() {
  if (!p) return;
  ensure4a();
  var r = p.r4;
  if (!r.w2 || !WEAPONS[r.w2]) { tell4('swapno', 'No second weapon yet. Get a weapon belt in the Magic tent!'); return; }
  var a = p.weapon, an = p.weaponName;
  p.weapon = r.w2; p.weaponName = r.w2Name;
  r.w2 = a; r.w2Name = an;
  p.swingCool = Math.max(p.swingCool, 0.2);
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 6, max: 40, life: 0.25, color: '#d9dde6' });
  toast('Now holding: ' + WEAPONS[p.weapon].name);
}

var oldExtraKey4 = extraKey;
extraKey = function (code) {
  var lefty = typeof setting === 'function' && setting('lefty') && !twoP;
  if (code === 'Semicolon' || (code === 'KeyJ' && !lefty)) { hopNow4(); return; }
  if (code === 'KeyJ') return;
  if (code === 'Tab') { swapWeapon4(); return; }
  if (code === 'Slash') { throwWeapon4(); return; }
  oldExtraKey4(code);
};

// Tab would move the page focus: stop that while playing.
window.addEventListener('keydown', function (e) {
  if (playing && (e.code === 'Tab' || e.code === 'Slash') && !(e.target && e.target.tagName === 'INPUT')) e.preventDefault();
});

// ---------- hits taken: hop, turtle, bubble and bear hearts ----------

function shotNear4() {
  return badShots.some(function (s) { return dist(s, p) < s.r + heroSize() + 12; });
}

var oldHurtHero4 = hurtHero;
hurtHero = function (amount) {
  if (!p || !p.r4) { oldHurtHero4(amount); return; }
  var r = p.r4;
  var open = p.hurt <= 0 && p.shield <= 0 && p.dash <= 0 && p.roll <= 0 && !(place && place.mini);
  if (open) {
    if (r.hop > 0 && shotNear4()) return;           // a hop goes over low shots
    if (r.mounted === 'turtle') {
      var t = nearThreat();
      if (t && Math.abs(angleDiff(Math.atan2(t.y - p.y, t.x - p.x), p.facing)) < 1.5) {
        p.hurt = 0.35;
        effects.push({ type: 'ring', x: p.x + Math.cos(p.facing) * 26, y: p.y + Math.sin(p.facing) * 26, r: 4, max: 36, life: 0.25, color: '#9acd7a' });
        shout(p, 'Clunk!');
        if (t.kind) { t.kx += Math.cos(p.facing) * 260; t.ky += Math.sin(p.facing) * 260; }
        else { t.x = -999; t.y = -999; }
        return;
      }
    }
    if (r.bubble > 0) {
      r.bubble -= 1;
      p.hurt = 0.5;
      effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 50, life: 0.3, color: '#bfeaff' });
      shout(p, 'Pop!');
      return;
    }
    if (r.form === 'bear' && r.bearHp > 0) {
      r.bearHp -= 1;
      p.hurt = 0.6;
      effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 46, life: 0.3, color: '#ff8aa0' });
      return;
    }
  }
  oldHurtHero4(amount);
};

// ---------- 6, 23: rings and charms add small things to hits ----------

var oldSwingBoost4 = swingBoost;
swingBoost = function (h, dmg) {
  dmg = oldSwingBoost4(h, dmg);
  if (h !== p || !p || !p.r4) return dmg;
  if (!hitCrit && hasRing('luck') && Math.random() < 0.12 * RING_RATE) {
    dmg *= 2; hitCrit = true; shout(h, 'LUCKY HIT!');
  }
  if (hasCharm('star') && Math.random() < 0.15 * RING_RATE) dmg += 2;
  return dmg;
};

var oldHurtMonster4 = hurtMonster;
hurtMonster = function (m, amount, push) {
  if (!p || !p.r4 || monsters.indexOf(m) < 0) { oldHurtMonster4(m, amount, push); return; }
  m.sleep4 = 0;    // a hit wakes a sleeping monster
  var x = m.x, y = m.y;
  oldHurtMonster4(m, amount, push);
  if (heroActing <= 0 || !isFoe(m)) return;
  if (monsters.indexOf(m) >= 0) {
    if (hasRing('fire') && Math.random() < 0.3 * RING_RATE) m.burn = Math.max(m.burn || 0, 3);
    if (hasCharm('flame') && Math.random() < 0.2 * RING_RATE) m.burn = Math.max(m.burn || 0, 2);
    if (hasRing('frost') && Math.random() < 0.25 * RING_RATE) m.frozen = Math.max(m.frozen, m.bar ? 0.4 : 1.2);
  } else if (hasCharm('coin') && Math.random() < 0.3 * RING_RATE) {
    pickups.push({ type: 'coin', x: x, y: y });
  }
};

// The coin ring: every coin you pick up is worth one extra.
var oldGrabPickup4 = grabPickup;
grabPickup = function (h) {
  var before = p.coins;
  var keep = oldGrabPickup4(h);
  if (!keep && p.coins > before && hasRing('coin')) p.coins += 1;
  return keep;
};

// Big moments for the catchphrase: a boss falls, or the super move.
var oldBeatMonster4 = beatMonster;
beatMonster = function (m) {
  oldBeatMonster4(m);
  if (m && m.bar && p && p.r4) say4();
};
var oldSuperMove4 = superMove;
superMove = function () {
  var ready = p && p.superM >= 100 && !inCamp;
  oldSuperMove4();
  if (ready) say4();
};

// ---------- 8: spell pages in the levels ----------

var oldStartLevel4 = startLevel;
startLevel = function () {
  oldStartLevel4();
  if (!p) return;
  ensure4a();
  var none = Object.keys(p.r4.known).length === 0;
  var chance = (none ? 1 : 0.5) * SPELL_RATE;
  if (Math.random() < chance) {
    var s = freeSpot(120, 50);
    pages4.push({ x: s.x, y: s.y });
  }
};

// Learns a spell from a page. Gives back its name.
function learnSpell4() {
  var left = SPELLS4.filter(function (s) { return !p.r4.known[s.id]; });
  if (!left.length) { p.coins += 5; toast('You found a spell page, but you know every spell! +5 coins'); return ''; }
  var s = left[Math.floor(Math.random() * left.length)];
  p.r4.known[s.id] = true;
  if (p.r4.picks.length < 2) p.r4.picks.push(s.id);
  buildPowerBar();
  toast('New spell: ' + s.name + '! It is in your spell book.');
  return s.name;
}

// ---------- 9 to 16: the spells ----------

// What goes at the end of the power bar: your shape, then your two spells.
function extras4() {
  var list = [];
  if (!p || !p.r4) return list;
  var r = p.r4;
  if (r.shapePick && r.shapesOwned[r.shapePick]) list.push({ id: 'shape', name: FORMS4[r.shapePick].name, cool: 12 });
  r.picks.forEach(function (id) {
    SPELLS4.forEach(function (s) { if (s.id === id && r.known[id]) list.push({ id: id, name: s.name, cool: s.cool }); });
  });
  return list;
}

var oldBuildPowerBar4 = buildPowerBar;
buildPowerBar = function () {
  oldBuildPowerBar4();
  if (!p) return;
  ensure4a();
  extras4().forEach(function (ex, j) {
    var idx = p.powers.length + j;
    var b = el('button', '', 'power');
    var cool = el('div', '', 'cool');
    b.appendChild(cool);
    b.appendChild(el('span', (idx + 1) + '  ' + ex.name));
    b.style.background = '#7a4fcf';
    b.addEventListener('click', function () { usePower(idx); });
    b.coolEl = cool;
    powersEl.appendChild(b);
  });
};

// The cool-down shading, for the old buttons and the new ones.
updatePowerBar = function () {
  var buttons = powersEl.children, n = p.powers.length, ex = extras4();
  for (var i = 0; i < buttons.length; i++) {
    var left = 0, opacity = 1;
    if (i < n) {
      var id = p.powers[i];
      left = Math.min(1, (p.cool[id] || 0) / POWERS[id].cooldown);
      opacity = powerLocked(id) ? 0.35 : 1;
    } else if (ex[i - n]) {
      left = Math.min(1, (p.r4.cool[ex[i - n].id] || 0) / ex[i - n].cool);
    }
    if (buttons[i].coolEl) buttons[i].coolEl.style.width = (left * 100) + '%';
    buttons[i].style.opacity = opacity;
  }
};

var oldUsePower4 = usePower;
usePower = function (i) {
  if (!playing || !p) { oldUsePower4(i); return; }
  ensure4a();
  if (i >= p.powers.length) { castExtra4(i - p.powers.length); return; }
  oldUsePower4(i);
};

// Casts the shape or spell on a power-bar button.
function castExtra4(j) {
  var ex = extras4()[j];
  if (!ex || !fighting() || p.stone > 0) return;
  var r = p.r4;
  if ((r.cool[ex.id] || 0) > 0) return;
  var used = true;
  if (ex.id === 'shape') {
    if (r.form) endForm4(); else startForm4(r.shapePick);
  } else used = castSpell4(ex.id);
  if (used) r.cool[ex.id] = ex.cool;
}

// Foes that a spell can touch (not dummies, not friends).
function spellTargets4(bosses) {
  return monsters.filter(function (m) { return isFoe(m) && (bosses || !m.bar); });
}

function castSpell4(id) {
  var r = p.r4, i;
  var colours = { rain: '#7fb8ff', bubble: '#bfeaff', magnet: '#ff6a6a', bouncy: '#7fff9f', sleep: '#b98cff', mirror: '#e8f0ff', paint: '#ff5fb0', rewind4: '#ffd84a' };
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: id === 'sleep' ? 260 : 90, life: 0.5, color: colours[id] });
  if (id === 'rain') { r.rainT = 6; r.flowerT = 0; shout(p, 'Rain, rain!'); }
  if (id === 'bubble') { r.bubble = 2; shout(p, 'Bubble!'); }
  if (id === 'magnet') { r.magnetT = 3; shout(p, 'Come here!'); }
  if (id === 'bouncy') {
    spellTargets4(false).forEach(function (m) {
      var a = Math.random() * 6.28;
      m.bounce4 = 5; m.bvx = Math.cos(a) * 260; m.bvy = Math.sin(a) * 260;
    });
    shout(p, 'Boing!');
  }
  if (id === 'sleep') {
    spellTargets4(false).forEach(function (m) { if (dist(m, p) < 260) m.sleep4 = 10; });
    shout(p, 'Sleepy time!');
  }
  if (id === 'mirror') { r.mirrorT = 5; shout(p, 'Mirror!'); }
  if (id === 'paint') {
    spellTargets4(true).forEach(function (m) { m.paint4 = 6; m.slideT = 0; });
    shout(p, 'Splat!');
  }
  if (id === 'rewind4') {
    if (r.rewindUsed) { toast('Time rewind is used up for this level.'); return false; }
    var back = null;
    for (i = 0; i < p.hist.length; i++) if (p.hist[i].t >= clock - 3.2) { back = p.hist[i]; break; }
    if (!back) { toast('Not enough time has passed to rewind.'); return false; }
    r.rewindUsed = true;
    p.x = back.x; p.y = back.y;
    p.hp = Math.max(p.hp, Math.min(p.maxHp, back.hp));
    p.vx = 0; p.vy = 0;
    effects.push({ type: 'ring', x: p.x, y: p.y, r: 40, max: 5, life: 0.4, color: '#ffd84a' });
    shout(p, 'Back in time!');
  }
  return true;
}

// The spell clocks: flowers, magnet, mirror, and the page pick-up.
function tickSpells4(dt) {
  var r = p.r4, i;
  if (r.rainT > 0) {
    r.rainT -= dt; r.flowerT -= dt;
    if (r.flowerT <= 0 && flowers4.length < 6) {
      r.flowerT = 0.5;
      var a = Math.random() * 6.28, d = 50 + Math.random() * 150;
      flowers4.push({ x: Math.max(30, Math.min(W - 30, p.x + Math.cos(a) * d)), y: Math.max(50, Math.min(H - 40, p.y + Math.sin(a) * d)), life: 14, grow: 0 });
    }
  }
  flowers4 = flowers4.filter(function (f) {
    f.life -= dt; f.grow = Math.min(1, f.grow + dt * 2);
    if (p.hp < p.maxHp && f.grow >= 1 && heroNear(f, 24)) {
      p.hp += 1;
      poof(f.x, f.y, '#ff8ad0', 6);
      toast('A flower healed you!');
      return false;
    }
    return f.life > 0;
  });
  if (r.magnetT > 0) {
    r.magnetT -= dt;
    pickups.forEach(function (h) {
      var g = dist(h, p);
      if (g > 1) { var step = Math.min(g, 650 * dt); h.x += (p.x - h.x) / g * step; h.y += (p.y - h.y) / g * step; }
    });
  }
  if (r.mirrorT > 0) {
    r.mirrorT -= dt;
    badShots = badShots.filter(function (s) {
      if (dist(s, p) > 70) return true;
      shots.push({ x: s.x, y: s.y, vx: -s.vx * 1.2, vy: -s.vy * 1.2, r: s.r + 1, dmg: 2, hero: true, elem: '', crit: false, mirror: true, life4: 3 });
      effects.push({ type: 'ring', x: s.x, y: s.y, r: 4, max: 24, life: 0.2, color: '#ffffff' });
      return false;
    });
  }
  pages4 = pages4.filter(function (pg) {
    if (!heroNear(pg, 26)) return true;
    learnSpell4();
    return false;
  });
}

// Shots with a short life (dragon fire) and the mirror shots stop after a while.
var oldMoveShot4 = moveShot;
moveShot = function (s, dt) {
  if (s.life4 !== undefined) {
    s.life4 -= dt;
    if (s.life4 <= 0) return false;
  }
  return oldMoveShot4(s, dt);
};

// What happens to monsters under a spell: asleep, bouncing, or covered in paint.
var oldMonsterStatus4 = monsterStatus;
monsterStatus = function (m, dt) {
  var done = oldMonsterStatus4(m, dt);
  if (done) return true;
  if (m.sleep4 > 0) { m.sleep4 -= dt; return true; }
  if (m.bounce4 > 0 && m.bvx !== undefined) {
    m.bounce4 -= dt;
    m.x += m.bvx * dt; m.y += m.bvy * dt;
    if ((m.x < m.r && m.bvx < 0) || (m.x > W - m.r && m.bvx > 0)) m.bvx = -m.bvx;
    if ((m.y < m.r && m.bvy < 0) || (m.y > H - m.r && m.bvy > 0)) m.bvy = -m.bvy;
    m.x = Math.max(m.r, Math.min(W - m.r, m.x));
    m.y = Math.max(m.r, Math.min(H - m.r, m.y));
    return true;
  }
  if (m.paint4 > 0) {
    m.paint4 -= dt;
    if (!m.paintOn) { m.paintOn = true; m.paintSpeed = m.speed; m.speed *= m.bar ? 0.7 : 0.45; }
    m.slideT -= dt;
    if (m.slideT <= 0) {
      m.slideT = 0.8;
      var a = Math.random() * 6.28;
      m.kx += Math.cos(a) * 170; m.ky += Math.sin(a) * 170;
    }
    if (m.paint4 <= 0) { m.paintOn = false; m.speed = m.paintSpeed; }
  }
  return false;
};

// ---------- drawing ----------

var oldDrawMonsterStatus4 = drawMonsterStatus;
drawMonsterStatus = function (m) {
  oldDrawMonsterStatus4(m);
  var c = ctx;
  if (m.paint4 > 0) {
    var cols = ['#ff5fb0', '#4ab8ff', '#ffd84a'];
    for (var i = 0; i < 3; i++) {
      c.fillStyle = cols[i]; c.globalAlpha = 0.7;
      c.beginPath(); c.arc(m.x + (i - 1) * m.r * 0.55, m.y + m.r * 0.2 + (i % 2) * 6, m.r * 0.32, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }
  if (m.sleep4 > 0) {
    c.fillStyle = '#ffffff'; c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 3;
    c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'left';
    var bob = Math.sin(clock * 3 + m.x) * 3;
    c.strokeText('z', m.x + m.r * 0.5, m.y - m.r - 4 + bob); c.fillText('z', m.x + m.r * 0.5, m.y - m.r - 4 + bob);
    c.font = 'bold 22px Trebuchet MS, sans-serif';
    c.strokeText('Z', m.x + m.r * 0.5 + 12, m.y - m.r - 16 - bob); c.fillText('Z', m.x + m.r * 0.5 + 12, m.y - m.r - 16 - bob);
  }
  if (m.bounce4 > 0 && m.bvx !== undefined) {
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3;
    c.beginPath(); c.arc(m.x, m.y, m.r + 4, clock * 8, clock * 8 + 3); c.stroke();
  }
};

var oldDrawShot4 = drawShot;
drawShot = function (s) {
  var c = ctx;
  if (s.breath) {
    c.fillStyle = 'rgba(255,140,40,0.85)'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,230,90,0.9)'; c.beginPath(); c.arc(s.x, s.y, s.r * 0.55, 0, 7); c.fill();
    return;
  }
  if (s.mirror) {
    c.fillStyle = '#e8f0ff'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
    c.strokeStyle = '#7fb8ff'; c.lineWidth = 3; c.stroke();
    return;
  }
  if (s.thrown) {
    c.save(); c.translate(s.x, s.y); c.rotate(clock * 18);
    c.scale(0.8, 0.8); c.translate(-14, -6);
    drawWeapon(c, s.thrown, 0, 0);
    c.restore();
    return;
  }
  oldDrawShot4(s);
};

// Draws a top-down animal: a wolf, a bear or an eagle, turned to face the way you go.
function drawBeast4(c, x, y, form, f, walk, sc) {
  var body, dark, len, wid, hr;
  if (form === 'wolf') { body = '#8d93a3'; dark = '#5d6272'; len = 19; wid = 10; hr = 9; }
  else if (form === 'bear') { body = '#8a5a34'; dark = '#5e3a1e'; len = 25; wid = 16; hr = 12; }
  else { body = '#8a5a2b'; dark = '#5e3a1e'; len = 12; wid = 8; hr = 7; }
  var step = Math.sin(walk) * 4;
  c.save();
  c.translate(x, y); c.scale(sc, sc);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath(); c.ellipse(0, 12, len, 7, 0, 0, 7); c.fill();
  c.rotate(f);
  if (form !== 'eagle') {
    // four little legs
    c.fillStyle = dark;
    [[-0.5, 1, step], [-0.5, -1, -step], [0.5, 1, -step], [0.5, -1, step]].forEach(function (leg) {
      c.beginPath(); c.ellipse(leg[0] * len + leg[2], leg[1] * (wid - 1), 5, 3.5, 0, 0, 7); c.fill();
    });
  }
  // tail
  c.fillStyle = form === 'wolf' ? '#a7adbd' : body;
  c.beginPath(); c.ellipse(-len - (form === 'wolf' ? 7 : 2), 0, form === 'wolf' ? 11 : 6, form === 'eagle' ? 7 : 5, 0, 0, 7); c.fill();
  if (form === 'eagle') {
    // two big wings that flap
    var flap = 10 + Math.sin(clock * 14) * 5;
    c.fillStyle = dark;
    c.beginPath(); c.ellipse(-2, -flap - 6, 15, 8 + flap * 0.3, 0.4, 0, 7); c.fill();
    c.beginPath(); c.ellipse(-2, flap + 6, 15, 8 + flap * 0.3, -0.4, 0, 7); c.fill();
  }
  // body and head
  c.fillStyle = body;
  c.beginPath(); c.ellipse(0, 0, len, wid, 0, 0, 7); c.fill();
  c.fillStyle = form === 'eagle' ? '#fffaf0' : body;
  c.beginPath(); c.arc(len * 0.85, 0, hr, 0, 7); c.fill();
  if (form === 'wolf') {
    c.fillStyle = dark;
    c.beginPath(); c.moveTo(len * 0.8, -hr + 1); c.lineTo(len * 0.5, -hr - 7); c.lineTo(len * 0.5, -hr + 4); c.fill();
    c.beginPath(); c.moveTo(len * 0.8, hr - 1); c.lineTo(len * 0.5, hr + 7); c.lineTo(len * 0.5, hr - 4); c.fill();
    c.fillStyle = '#d9dde6';
    c.beginPath(); c.ellipse(len * 0.85 + hr * 0.7, 0, 6, 4.5, 0, 0, 7); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(len * 0.85 + hr + 3, 0, 2, 0, 7); c.fill();
  } else if (form === 'bear') {
    c.fillStyle = dark;
    c.beginPath(); c.arc(len * 0.65, -hr + 1, 4.5, 0, 7); c.fill();
    c.beginPath(); c.arc(len * 0.65, hr - 1, 4.5, 0, 7); c.fill();
    c.fillStyle = '#d9b48a';
    c.beginPath(); c.ellipse(len * 0.85 + hr * 0.6, 0, 6, 5, 0, 0, 7); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(len * 0.85 + hr * 0.6 + 3, 0, 2.2, 0, 7); c.fill();
  } else {
    c.fillStyle = '#ffc230';
    c.beginPath(); c.moveTo(len * 0.85 + hr - 1, -3.5); c.lineTo(len * 0.85 + hr + 9, 0); c.lineTo(len * 0.85 + hr - 1, 3.5); c.fill();
  }
  c.fillStyle = '#222';
  c.beginPath(); c.arc(len * 0.85 + 3, -hr * 0.45, 1.8, 0, 7); c.fill();
  c.beginPath(); c.arc(len * 0.85 + 3, hr * 0.45, 1.8, 0, 7); c.fill();
  c.restore();
}

// The mount sits under the hero.
function drawMount4(c, x, y, kind, f, sc) {
  c.save();
  c.translate(x, y + 12 * sc); c.scale(sc, sc);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath(); c.ellipse(0, 10, 26, 8, 0, 0, 7); c.fill();
  c.rotate(f);
  if (kind === 'dragon') {
    var flap = 12 + Math.sin(clock * 12) * 6;
    c.fillStyle = '#2f8f4f';
    c.beginPath(); c.ellipse(-4, -flap - 6, 14, 9, 0.4, 0, 7); c.fill();
    c.beginPath(); c.ellipse(-4, flap + 6, 14, 9, -0.4, 0, 7); c.fill();
    c.fillStyle = '#3fae5f';
    c.beginPath(); c.moveTo(-18, -6); c.lineTo(-42, 0); c.lineTo(-18, 6); c.fill();
    c.beginPath(); c.ellipse(0, 0, 22, 12, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(24, 0, 9, 0, 7); c.fill();
    c.fillStyle = '#ffd84a';
    c.beginPath(); c.moveTo(22, -8); c.lineTo(28, -15); c.lineTo(28, -6); c.fill();
    c.beginPath(); c.moveTo(22, 8); c.lineTo(28, 15); c.lineTo(28, 6); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(29, -3, 1.8, 0, 7); c.fill(); c.beginPath(); c.arc(29, 3, 1.8, 0, 7); c.fill();
    if (p.r4.breathT > 0) {
      c.fillStyle = 'rgba(255,150,40,0.9)';
      c.beginPath(); c.moveTo(33, -5); c.lineTo(55, 0); c.lineTo(33, 5); c.fill();
    }
  } else {
    c.fillStyle = '#9acd7a';
    c.beginPath(); c.arc(30, 0, 7, 0, 7); c.fill();
    [[-16, -17], [-16, 17], [16, -17], [16, 17]].forEach(function (leg) {
      c.beginPath(); c.ellipse(leg[0], leg[1], 6, 4, 0, 0, 7); c.fill();
    });
    c.fillStyle = '#4a8f4a';
    c.beginPath(); c.ellipse(0, 0, 26, 19, 0, 0, 7); c.fill();
    c.strokeStyle = '#2d6a2d'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(0, 0, 16, 11, 0, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(-26, 0); c.lineTo(26, 0); c.moveTo(0, -19); c.lineTo(0, 19); c.stroke();
    c.fillStyle = '#222'; c.beginPath(); c.arc(33, -3, 1.6, 0, 7); c.fill(); c.beginPath(); c.arc(33, 3, 1.6, 0, 7); c.fill();
  }
  c.restore();
}

// How high the hop has lifted the hero (0 to 28).
function hopLift4() {
  if (!p.r4 || p.r4.hop <= 0) return 0;
  return Math.sin((1 - p.r4.hop / 0.6) * Math.PI) * 28;
}

var oldDrawOne4 = drawOne;
drawOne = function (h, look, main) {
  if (!main || !p || !p.r4 || !fighting()) { oldDrawOne4(h, look, main); return; }
  var r = p.r4, c = ctx;
  var lift = hopLift4();
  var scale = (1 + level * 0.04) * (p.shrink > 0 ? 0.5 : 1) * (p.giant > 0 ? 1.8 : 1);
  if (lift > 0) {
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath(); c.ellipse(h.x, h.y + 14, 14 - lift * 0.15, 5, 0, 0, 7); c.fill();
  }
  if (r.mounted) drawMount4(c, h.x, h.y - lift, r.mounted, h.facing, scale);
  if (r.form) {
    if (!(p.hurt > 0 && Math.floor(clock * 12) % 2 === 0)) drawBeast4(c, h.x, h.y - lift, r.form, h.facing, h.walk, scale);
    if (h.shoutT > 0) drawBubble(c, h.shoutText, h.x, h.y - lift - 40 * scale);
    if (r.form === 'bear') {
      for (var i = 0; i < r.bearHp; i++) {
        c.fillStyle = '#7fb8ff'; c.strokeStyle = '#fff'; c.lineWidth = 1.5;
        c.beginPath(); c.arc(h.x - 14 + i * 14, h.y - lift - 30 * scale, 5, 0, 7); c.fill(); c.stroke();
      }
    }
  } else {
    h.y -= lift + (r.mounted ? 8 : 0);
    oldDrawOne4(h, look, main);
    h.y += lift + (r.mounted ? 8 : 0);
    drawCharm4(c, h.x, h.y - lift - (r.mounted ? 8 : 0), h.facing, scale);
  }
  if (r.spinT > 0) {
    c.strokeStyle = 'rgba(255,216,74,0.9)'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.arc(h.x, h.y, 50, clock * 30, clock * 30 + 4); c.stroke();
  }
};

// 23: the charm hangs on the weapon
function drawCharm4(c, x, y, f, sc) {
  var ch = p.r4.charm;
  if (!ch || p.weapon === 'none') return;
  var col = '#fff';
  CHARMS4.forEach(function (k) { if (k.id === ch) col = k.color; });
  var tx = x + Math.cos(f) * 36 * sc, ty = y + 6 + Math.sin(f) * 36 * sc + 6 + Math.sin(clock * 6) * 2;
  c.strokeStyle = '#6a543a'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(tx, ty - 6); c.lineTo(tx, ty); c.stroke();
  c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(tx, ty + 3, 4, 0, 7); c.fill(); c.stroke();
}

// Things on the floor and the glow around the hero: spell pages, flowers, bubble, mirror, rain.
var oldDrawPlayers4 = drawPlayers;
drawPlayers = function () {
  var c = ctx;
  flowers4.forEach(function (f) {
    var s = f.grow;
    c.strokeStyle = '#3fae5f'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(f.x, f.y + 10); c.lineTo(f.x, f.y + 10 - 14 * s); c.stroke();
    c.fillStyle = '#ff8ad0';
    for (var i = 0; i < 5; i++) {
      var a = i * 1.2566;
      c.beginPath(); c.arc(f.x + Math.cos(a) * 6 * s, f.y - 4 * s + Math.sin(a) * 6 * s, 4.5 * s, 0, 7); c.fill();
    }
    c.fillStyle = '#ffe680'; c.beginPath(); c.arc(f.x, f.y - 4 * s, 3.5 * s, 0, 7); c.fill();
  });
  pages4.forEach(function (pg) {
    var bob = Math.sin(clock * 4 + pg.x) * 3;
    c.fillStyle = '#5a4fcf'; c.fillRect(pg.x - 11, pg.y - 9 + bob, 22, 18);
    c.fillStyle = '#fff3d0'; c.fillRect(pg.x - 8, pg.y - 7 + bob, 16, 14);
    c.fillStyle = '#7a4fcf';
    c.beginPath(); c.arc(pg.x, pg.y + bob, 4, 0, 7); c.fill();
    c.fillStyle = '#ffd84a';
    c.beginPath(); c.arc(pg.x + 13, pg.y - 12 + bob + Math.sin(clock * 7) * 2, 2.5, 0, 7); c.fill();
  });
  oldDrawPlayers4();
  if (!p || !p.r4 || !fighting()) return;
  var r = p.r4;
  if (r.bubble > 0) {
    for (var b = 0; b < r.bubble; b++) {
      c.fillStyle = 'rgba(160,220,255,0.25)';
      c.beginPath(); c.arc(p.x, p.y, 32 + b * 6, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2; c.stroke();
    }
  }
  if (r.mirrorT > 0) {
    c.strokeStyle = 'rgba(232,240,255,' + (0.5 + Math.sin(clock * 10) * 0.3) + ')'; c.lineWidth = 4;
    c.beginPath(); c.arc(p.x, p.y, 54, 0, 7); c.stroke();
    c.beginPath(); c.arc(p.x, p.y, 62, clock * 4, clock * 4 + 1.2); c.stroke();
  }
  if (r.magnetT > 0) {
    c.strokeStyle = 'rgba(255,106,106,0.6)'; c.lineWidth = 3;
    c.beginPath(); c.arc(p.x, p.y, 40 + (1 - (r.magnetT % 1)) * 40, 0, 7); c.stroke();
  }
  if (r.rainT > 0) {
    c.strokeStyle = 'rgba(160,200,255,0.7)'; c.lineWidth = 2;
    for (var i = 0; i < 40; i++) {
      var rx = (i * 191 + clock * 90) % W, ry = (i * 83 + clock * 700) % H;
      c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 12); c.stroke();
    }
  }
};

// ---------- the Magic tent (one card in the Hero Hall) ----------

// Small cards, so a whole page fits.
function smallRow(cards) {
  var r = row(cards);
  r.className += ' badges';
  return r;
}

function card4(name, help, fn, faded) {
  var b = button(name, 'card', fn);
  b.appendChild(el('small', help));
  if (faded) b.style.opacity = 0.5;
  return b;
}

function tentScreen() {
  ensure4a();
  var r = p.r4, n = Object.keys(r.known).length;
  show([
    el('h2', 'The Magic tent'),
    el('p', 'Rings, spells, animal shapes, mounts and more.'),
    smallRow([
      card4('Jeweller', 'Wearing ' + r.rings.length + ' of 2 rings.', ringScreen4),
      card4('Spell book', n + ' of ' + SPELLS4.length + ' spells found.', spellScreen4),
      card4('Shapes', 'Turn into an animal.', shapeScreen4),
      card4('Mounts', 'Ride a dragon or turtle.', mountScreen4),
      card4('Charms', 'A little charm for your weapon.', charmScreen4),
      card4('Second weapon', 'Swap with Tab.', beltScreen4),
      card4('Titles', 'Pick the title you show.', titleScreen4),
      card4('Catchphrase', 'What you shout at big moments.', cryScreen4)
    ]),
    button('Back', 'big', hallScreen)
  ]);
}

// 6, 7: the jeweller. Buy rings, wear up to two.
function ringScreen4() {
  var r = p.r4;
  var cards = RINGS4.map(function (k) {
    if (r.ringsOwned[k.id]) {
      var on = r.rings.indexOf(k.id) >= 0;
      return card4((on ? 'Wearing: ' : 'Wear: ') + k.name, k.help, function () {
        if (on) r.rings.splice(r.rings.indexOf(k.id), 1);
        else { r.rings.push(k.id); if (r.rings.length > 2) r.rings.shift(); }
        ringScreen4();
      }, !on);
    }
    return buyCard(k.name, k.help, k.cost, k.unit, function () {
      r.ringsOwned[k.id] = true;
      if (r.rings.length < 2) r.rings.push(k.id);
    }, ringScreen4);
  });
  show([
    el('h2', 'The Jeweller'),
    el('p', purse() + ' You can wear two rings.'),
    smallRow(cards),
    button('Back', 'big', tentScreen)
  ]);
}

// 8: the spell book. Pick two spells to take into a fight.
function spellScreen4() {
  var r = p.r4;
  var cards = SPELLS4.map(function (s) {
    if (!r.known[s.id]) return card4('???', 'Find a spell page in a level.', function () {}, true);
    var on = r.picks.indexOf(s.id) >= 0;
    return card4((on ? 'Taking: ' : 'Take: ') + s.name, s.help, function () {
      if (on) r.picks.splice(r.picks.indexOf(s.id), 1);
      else { r.picks.push(s.id); if (r.picks.length > 2) r.picks.shift(); }
      buildPowerBar();
      spellScreen4();
    }, !on);
  });
  show([
    el('h2', 'The Spell book'),
    el('p', 'Spell pages are hidden in the levels. Pick two spells to take with you. They are the purple buttons.'),
    smallRow(cards),
    button('Back', 'big', tentScreen)
  ]);
}

// 1, 2, 3: learn animal shapes and pick which one is on your power bar.
function shapeScreen4() {
  var r = p.r4;
  var cards = Object.keys(FORMS4).map(function (id) {
    var f = FORMS4[id];
    if (!r.shapesOwned[id]) {
      return buyCard(f.name, f.help, f.cost, 'coins', function () { r.shapesOwned[id] = true; if (!r.shapePick) r.shapePick = id; buildPowerBar(); }, shapeScreen4);
    }
    var on = r.shapePick === id;
    return card4((on ? 'Taking: ' : 'Take: ') + f.name, f.help, function () { r.shapePick = id; buildPowerBar(); shapeScreen4(); }, !on);
  });
  show([
    el('h2', 'Animal shapes'),
    el('p', purse() + ' The shape you pick is a purple button in a fight.'),
    smallRow(cards),
    button('Back', 'big', tentScreen)
  ]);
}

// 4, 5: buy a mount and pick which one R uses.
function mountScreen4() {
  var r = p.r4;
  var cards = Object.keys(MOUNTS4).map(function (id) {
    var m = MOUNTS4[id];
    if (!r.mounts[id]) return buyCard(m.name, m.help, m.cost, 'coins', function () { r.mounts[id] = true; r.mount = id; }, mountScreen4);
    var on = r.mount === id;
    return card4((on ? 'Riding: ' : 'Ride: ') + m.name, m.help, function () { r.mount = id; mountScreen4(); }, !on);
  });
  cards.push(card4('No mount', p.buddy === 'pegasus' ? 'R rides your Pegasus.' : 'R does nothing.', function () { r.mount = ''; r.mounted = ''; mountScreen4(); }, !!r.mount));
  show([
    el('h2', 'Mounts'),
    el('p', purse() + ' Press R in a fight to climb on and off.'),
    smallRow(cards),
    button('Back', 'big', tentScreen)
  ]);
}

// 23: charms for the weapon
function charmScreen4() {
  var r = p.r4;
  var cards = CHARMS4.map(function (k) {
    if (!r.charms[k.id]) return buyCard(k.name, k.help, k.cost, 'coins', function () { r.charms[k.id] = true; r.charm = k.id; }, charmScreen4);
    var on = r.charm === k.id;
    return card4((on ? 'Hanging: ' : 'Hang: ') + k.name, k.help, function () { r.charm = on ? '' : k.id; charmScreen4(); }, !on);
  });
  show([
    el('h2', 'Weapon charms'),
    el('p', purse() + ' One charm hangs on your weapon.'),
    smallRow(cards),
    button('Back', 'big', tentScreen)
  ]);
}

// 22: a belt with a second weapon. The Next button goes through all the weapons.
function beltScreen4() {
  var r = p.r4;
  if (!r.belt) {
    show([
      el('h2', 'Weapon belt'),
      el('p', purse() + ' A belt holds a second weapon. Press Tab in a fight to swap.'),
      row([buyCard('Weapon belt', 'Carry two weapons.', 20, 'coins', function () { r.belt = true; r.w2 = pickOther4(p.weapon, ''); }, beltScreen4)]),
      button('Back', 'big', tentScreen)
    ]);
    return;
  }
  var w = WEAPONS[r.w2];
  show([
    el('h2', 'Weapon belt'),
    el('p', 'Now: ' + WEAPONS[p.weapon].name + '.  On the belt: ' + (w ? w.name + '. ' + w.help : 'nothing.')),
    row([
      button('Next weapon for the belt', '', function () { r.w2 = pickOther4(p.weapon, r.w2); r.w2Name = ''; beltScreen4(); }),
      button('Swap now', '', function () { swapWeapon4(); beltScreen4(); })
    ]),
    button('Back', 'big', tentScreen)
  ]);
}

// The next weapon in the list that is not the one in your hand.
function pickOther4(held, after) {
  var ids = Object.keys(WEAPONS).filter(function (id) { return id !== 'none' && id !== held; });
  var i = ids.indexOf(after);
  return ids[(i + 1) % ids.length];
}

// 24: pick the title that shows next to your name
function titleScreen4() {
  var r = p.r4, list = earnedTitles4();
  var buttons = list.map(function (t) {
    return button((r.title === t ? '* ' : '') + t, 'pick' + (r.title === t ? ' on' : ''), function () { r.title = t; titleScreen4(); });
  });
  buttons.unshift(button('Best one', 'pick' + (!r.title ? ' on' : ''), function () { r.title = ''; titleScreen4(); }));
  show([
    el('h2', 'Hero titles'),
    el('p', 'You show: ' + (heroTitle() || 'no title yet') + '. Earn more by playing!'),
    row(buttons),
    button('Back', 'big', tentScreen)
  ]);
}

// 25: your catchphrase
function cryScreen4() {
  var r = p.r4;
  var buttons = CRIES4.map(function (t) {
    return button(t, 'pick' + (r.cry === t ? ' on' : ''), function () { r.cry = t; cryScreen4(); });
  });
  buttons.unshift(button('Say nothing', 'pick' + (!r.cry ? ' on' : ''), function () { r.cry = ''; cryScreen4(); }));
  show([
    el('h2', 'Your catchphrase'),
    el('p', 'You shout it when you win a fight, beat a boss or turn into an animal.'),
    row(buttons),
    button('Back', 'big', tentScreen)
  ]);
}

HALL_ITEMS.push({ name: 'Magic tent', help: 'Rings, spells, shapes, mounts and more.', open: tentScreen });
