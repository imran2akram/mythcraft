// round2b.js: round 2, ideas 31-58.
// New monsters, things on the floor of the arena (barrels, mushrooms, doors...),
// curses, the "monsters left" bar and the coin rain after the last boss.

var furniture = [];      // everything that sits on the floor: barrels, mushrooms, webs, stars...
var curse = '';          // the curse you picked on the story screen ('' means none)
var curseWon = '';       // the words about your curse prize, shown after the level
var rain = null;         // the coin rain stage after the last boss, or null
var xs = { fightT: 0, night: 0, nightOn: false, starT: 9, stars: 0, left: 0, total: 0, doorId: 0 };

// ---------- the new monsters (31 to 44) ----------

KINDS.ghost    = { r: 16, hp: 4, speed: 75, dmg: 0 };
KINDS.slime    = { r: 20, hp: 6, speed: 60, dmg: 1 };
KINDS.bomber   = { r: 15, hp: 3, speed: 95, dmg: 0 };
KINDS.healer   = { r: 14, hp: 6, speed: 75, dmg: 0 };
KINDS.shielded = { r: 20, hp: 10, speed: 55, dmg: 1 };
KINDS.worm     = { r: 22, hp: 8, speed: 140, dmg: 1 };
KINDS.mimic    = { r: 18, hp: 8, speed: 110, dmg: 1 };
KINDS.archer   = { r: 14, hp: 5, speed: 85, dmg: 0 };
KINDS.sleepy   = { r: 22, hp: 14, speed: 85, dmg: 1 };
KINDS.muncher  = { r: 15, hp: 6, speed: 90, dmg: 1 };
KINDS.spider   = { r: 12, hp: 4, speed: 95, dmg: 1 };
KINDS.nest     = { r: 24, hp: 12, speed: 0, dmg: 0 };
KINDS.golden   = { r: 14, hp: 6, speed: 150, dmg: 0 };
KINDS.fake     = { r: 46, hp: 1, speed: 70, dmg: 1 };

SPECIAL_LOOKS.ghost    = { name: 'Floaty Ghost', color: '#dfe6f5' };
SPECIAL_LOOKS.slime    = { name: 'Wobbly Slime', color: '#5fd36f' };
SPECIAL_LOOKS.bomber   = { name: 'Bomb Buddy', color: '#3a3a48' };
SPECIAL_LOOKS.healer   = { name: 'Kind Healer', color: '#ff9ad5', ears: true };
SPECIAL_LOOKS.shielded = { name: 'Shield Guard', color: '#9aa4b8' };
SPECIAL_LOOKS.worm     = { name: 'Digging Worm', color: '#c98f6a' };
SPECIAL_LOOKS.mimic    = { name: 'Chest Mimic', color: '#8a5a2b' };
SPECIAL_LOOKS.archer   = { name: 'Little Archer', color: '#5f9f4f', ears: true };
SPECIAL_LOOKS.sleepy   = { name: 'Sleepy Snorer', color: '#8f86ff' };
SPECIAL_LOOKS.muncher  = { name: 'Coin Muncher', color: '#e0b43a' };
SPECIAL_LOOKS.spider   = { name: 'Web Spider', color: '#4a3a5a' };
SPECIAL_LOOKS.nest     = { name: 'Egg Nest', color: '#a8803f' };
SPECIAL_LOOKS.golden   = { name: 'Golden Gloop', color: '#ffd84a' };
SPECIAL_LOOKS.fake     = { name: 'Fake Boss', color: '#444444' };

// The kinds that get mixed into the story levels (golden is added on its own).
var NEW_KINDS = ['ghost', 'slime', 'bomber', 'healer', 'shielded', 'worm', 'mimic', 'archer', 'sleepy', 'muncher', 'spider', 'nest'];
var GENTLE_KINDS = ['slime', 'archer', 'sleepy', 'spider', 'bomber', 'ghost'];

// The difference between two angles, always between -3.14 and 3.14.
function angleDiff(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }

// Walks a monster towards a spot.
function moveToward(m, x, y, speed, dt) {
  var d = Math.hypot(x - m.x, y - m.y);
  if (d < 1) return;
  m.x += (x - m.x) / d * Math.min(d, speed * dt);
  m.y += (y - m.y) / d * Math.min(d, speed * dt);
}

// Walks a monster away from a spot. In a corner it slides along the wall instead.
function moveAway(m, from, speed, dt) {
  var a = Math.atan2(m.y - from.y, m.x - from.x);
  var nx = m.x + Math.cos(a) * speed * dt, ny = m.y + Math.sin(a) * speed * dt;
  if (nx < m.r + 4 || nx > W - m.r - 4) ny += (m.y < H / 2 ? 1 : -1) * speed * dt;
  if (ny < m.r + 4 || ny > H - m.r - 4) nx += (m.x < W / 2 ? 1 : -1) * speed * dt;
  m.x = nx; m.y = ny;
}

// Keeps a monster inside the arena.
function keepIn(m) {
  m.x = Math.max(m.r, Math.min(W - m.r, m.x));
  m.y = Math.max(m.r, Math.min(H - m.r, m.y));
}

// Moves a monster to a random spot that is not too close to the hero.
function placeInside(m, away) {
  for (var i = 0; i < 30; i++) {
    m.x = 70 + Math.random() * (W - 140);
    m.y = 70 + Math.random() * (H - 140);
    if (dist(m, p) > away) return;
  }
}

// A little cloud of bits where something popped.
function poof(x, y, color, count) {
  for (var i = 0; i < (count || 8); i++) {
    var s = Math.random() * 6.3;
    effects.push({ type: 'bit', x: x, y: y, vx: Math.cos(s) * 120, vy: Math.sin(s) * 120, life: 0.4, color: color });
  }
}

// Every new monster does its tricks here. Same rules as special(): give back true
// if the monster has done all its own moving, false to let it chase you as normal.
// Kinds that are not ours give back undefined.
function special2(m, dt, tgt, a) {
  var k = m.kind, d = dist(m, tgt), i;
  if (NEW_KINDS.indexOf(k) < 0 && k !== 'golden' && k !== 'fake') return undefined;
  if (!m.init) {
    m.init = true;
    if (k === 'mimic') { m.hid = true; m.snooze = 10; placeInside(m, 150); }
    if (k === 'sleepy') { m.asleep = true; m.snooze = 14; placeInside(m, 200); }
    if (k === 'nest') { m.eggs = 0; m.hatch = 2.5; placeInside(m, 170); }
    if (k === 'worm') { m.mode = 'under'; m.until = 2.4; placeInside(m, 120); }
    m.face = a;
  }

  if (k === 'ghost') {
    // it floats right through you. Lock a power if it touches you.
    if (d > 140 || m.gdir === undefined) m.gdir = a;
    m.x += Math.cos(m.gdir) * m.speed * dt + Math.cos(clock * 3 + m.t) * 0.4;
    m.y += Math.sin(m.gdir) * m.speed * dt + Math.sin(clock * 3 + m.t) * 0.4;
    if (m.wait <= 0 && p.invis <= 0 && heroNear(m, m.r + 12)) { m.wait = 4; lockPower(); }
    return true;
  }

  if (k === 'bomber') {
    // when it gets close it stops, flashes red, then goes BOOM
    if (m.fuse === undefined) {
      if (d < 70) m.fuse = 1.3;
      return false;
    }
    m.fuse -= dt;
    if (m.fuse <= 0) { blastBomber(m); m.gone = true; }
    return true;
  }

  if (k === 'healer') {
    var sore = null;
    monsters.forEach(function (o) {
      if (o === m || o.kind === 'dummy' || o.kind === 'tagger' || o.kind === 'fake' || o.hp >= o.maxHp || dist(o, m) > 260) return;
      if (!sore || o.maxHp - o.hp > sore.maxHp - sore.hp) sore = o;
    });
    m.heal = (m.heal === undefined ? 2 : m.heal) - dt;
    if (m.heal <= 0 && sore) {
      m.heal = 2.2;
      sore.hp = Math.min(sore.maxHp, sore.hp + 2);
      effects.push({ type: 'ring', x: sore.x, y: sore.y, r: 8, max: sore.r + 16, life: 0.4, color: '#7fe87f' });
      poof(sore.x, sore.y, '#7fe87f', 6);
    }
    var friends = monsters.filter(function (o) { return o !== m && o.kind !== 'healer' && o.kind !== 'dummy' && o.kind !== 'tagger' && o.kind !== 'fake'; });
    if (!friends.length) return false;     // all alone, so it just wobbles up to you
    if (d < 170) moveAway(m, tgt, m.speed, dt);
    else {
      var pal = friends[0];
      friends.forEach(function (o) { if (dist(o, m) < dist(pal, m)) pal = o; });
      if (dist(pal, m) > 70) moveToward(m, pal.x, pal.y, m.speed * 0.7, dt);
    }
    keepIn(m);
    return true;
  }

  if (k === 'shielded') {
    // the shield turns slowly to face you, so walk round to its back
    var turn = angleDiff(a, m.face);
    m.face += Math.max(-1.4 * dt, Math.min(1.4 * dt, turn));
    return false;
  }

  if (k === 'worm') {
    // under the ground, then a shaky warning, then POP, then it sits up for a bit
    m.until -= dt;
    if (m.mode === 'under') {
      moveToward(m, tgt.x, tgt.y, m.speed, dt);
      if (m.until <= 0) { m.mode = 'warn'; m.until = 0.9; }
    } else if (m.mode === 'warn') {
      if (m.until <= 0) {
        m.mode = 'up'; m.until = 3.2;
        if (heroNear(m, m.r + 26)) hurtHero(1);
        effects.push({ type: 'ring', x: m.x, y: m.y, r: 10, max: 70, life: 0.35, color: '#c98f6a' });
        poof(m.x, m.y, '#8a6a4a', 10);
        shake = Math.max(shake, 0.15);
      }
    } else {
      touchHero(m, tgt);
      if (m.until <= 0) { m.mode = 'under'; m.until = 2.4; }
    }
    return true;
  }

  if (k === 'mimic') {
    // it sits still like a treasure chest until you come close
    if (m.hid) {
      m.snooze -= dt;
      if (d < 70 || m.snooze <= 0) wakeMimic(m);
      return true;
    }
    return false;
  }

  if (k === 'archer') {
    // it keeps its distance and shoots
    if (d < 190) moveAway(m, tgt, m.speed, dt);
    else if (d > 320) moveToward(m, tgt.x, tgt.y, m.speed, dt);
    else {
      var side = Math.floor(clock / 3) % 2 ? 1 : -1;
      m.x += Math.cos(a + 1.57) * side * m.speed * 0.5 * dt;
      m.y += Math.sin(a + 1.57) * side * m.speed * 0.5 * dt;
    }
    keepIn(m);
    m.aimA = a;
    m.shot = (m.shot === undefined ? 1.5 : m.shot) - dt;
    if (m.shot <= 0 && p.invis <= 0 && d < 520) {
      m.shot = 2.2;
      badShots.push({ x: m.x, y: m.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 6, color: '#8a5a2b' });
    }
    return true;
  }

  if (k === 'sleepy') {
    if (m.asleep) {
      m.snooze -= dt;
      if (d < 130 || m.snooze <= 0) { m.asleep = false; m.wait = 0.6; effects.push({ type: 'ring', x: m.x, y: m.y, r: 8, max: m.r + 20, life: 0.3, color: '#fff' }); }
      return true;
    }
    return false;
  }

  if (k === 'muncher') {
    // it runs after coins on the floor and gets bigger
    var coin = null;
    pickups.forEach(function (c) { if (c.type === 'coin' && dist(c, m) < 420 && (!coin || dist(c, m) < dist(coin, m))) coin = c; });
    if (!coin) return false;
    moveToward(m, coin.x, coin.y, m.speed * 1.1, dt);
    if (dist(coin, m) < m.r + 8) {
      pickups.splice(pickups.indexOf(coin), 1);
      m.ate = (m.ate || 0) + 1;
      if (m.ate <= 12) { m.r += 1.2; m.hp += 1; m.maxHp += 1; }
    }
    touchHero(m, tgt);
    return true;
  }

  if (k === 'spider') {
    // it leaves sticky webs behind
    m.web = (m.web === undefined ? 1.5 : m.web) - dt;
    if (m.web <= 0) {
      m.web = 2.6;
      var webs = furniture.filter(function (f) { return f.type === 'web'; });
      if (webs.length >= 10) webs[0].broken = true;
      furniture.push({ type: 'web', x: m.x, y: m.y, r: 30, life: 9 });
    }
    return false;
  }

  if (k === 'nest') {
    // it hatches a baby now and then, until you smash it
    m.hatch -= dt;
    if (m.hatch <= 0) {
      m.hatch = 4;
      if (monsters.length < 9 && m.eggs < 10) {
        m.eggs += 1;
        spawn('small', m.x + Math.random() * 30 - 15, m.y + 28);
        poof(m.x, m.y, '#fff3d0', 6);
      }
    }
    return true;
  }

  if (k === 'golden') {
    // it runs away, and after a while it is gone for good
    m.run = (m.run || 0) + dt;
    if (m.run > 14 && !m.leaving) { m.leaving = true; toast('The golden gloop is running away!'); }
    if (m.leaving) {
      m.x += (m.x < W / 2 ? -1 : 1) * m.speed * 1.3 * dt;
      if (m.x < -30 || m.x > W + 30) m.gone = true;
      return true;
    }
    moveAway(m, tgt, m.speed, dt);
    m.y += Math.sin(clock * 5 + m.t) * 40 * dt;
    keepIn(m);
    return true;
  }

  if (k === 'fake') {
    // a copy of the boss. It pops after a while.
    m.life = (m.life === undefined ? 14 : m.life) - dt;
    if (m.life <= 0) { poof(m.x, m.y, '#888', 8); m.gone = true; }
    return false;
  }
  return false;
}

// The ghost locks one of your powers for a few seconds.
function lockPower() {
  var ids = p.powers.filter(function (id) { return !(p.locked && p.locked[id] > 0); });
  if (!ids.length) { shout(p, 'Boo!'); return; }
  var id = ids[Math.floor(Math.random() * ids.length)];
  p.locked = p.locked || {};
  p.locked[id] = 6;
  toast('Ooooh! The ghost locked ' + powerName(id) + '!');
}

// Is this power locked by a ghost right now?
function powerLocked(id) {
  return !!(p.locked && p.locked[id] > 0);
}

// The bomb monster goes BOOM. It hurts you if you stayed close, and the monsters near it.
function blastBomber(m) {
  effects.push({ type: 'ring', x: m.x, y: m.y, r: 10, max: 85, life: 0.35, color: '#ff8a2b' });
  effects.push({ type: 'ring', x: m.x, y: m.y, r: 5, max: 55, life: 0.3, color: '#ffe680' });
  beep(110, 0.25);
  shake = Math.max(shake, 0.3);
  if (heroNear(m, 85)) hurtHero(2);
  monsters.slice().forEach(function (o) {
    if (o !== m && o.kind !== 'dummy' && dist(o, m) < 85 + o.r) hurtMonster(o, 3, 300);
  });
  smashAt(m.x, m.y, 85);
}

// A mimic stops pretending to be a chest.
function wakeMimic(m) {
  if (!m.hid) return;
  m.hid = false;
  toast('It was a mimic!');
  shake = Math.max(shake, 0.2);
  poof(m.x, m.y, '#ffd84a', 8);
}

// Called by hurtMonster before a hit counts. Give back false if the hit does nothing.
function beforeHurt(m, amount, push) {
  if (m.kind === 'fake') {
    poof(m.x, m.y, '#aaaaaa', 10);
    monsters.splice(monsters.indexOf(m), 1);
    toast('Pop! That one was a fake!');
    return false;
  }
  if (m.kind === 'worm' && m.mode !== 'up') return false;
  if (m.kind === 'mimic') wakeMimic(m);
  if (m.kind === 'sleepy') m.asleep = false;
  if (m.kind === 'shielded' && push > 0 && !(m.frozen > 0)) {
    // hits from the front bounce off the shield
    var toHero = Math.atan2(p.y - m.y, p.x - m.x);
    if (Math.abs(angleDiff(toHero, m.face || 0)) < 1.1) {
      effects.push({ type: 'ring', x: m.x + Math.cos(m.face) * m.r, y: m.y + Math.sin(m.face) * m.r, r: 4, max: 24, life: 0.2, color: '#ffffff' });
      beep(500, 0.05);
      if (!m.told) { m.told = true; toast('Clang! Hit it from behind!'); }
      m.kx += Math.cos(toHero + Math.PI) * 30;
      m.ky += Math.sin(toHero + Math.PI) * 30;
      return false;
    }
  }
  return true;
}

// Called by hurtMonster when a monster has just been beaten (before the coins).
function monsterDied(m) {
  var i;
  if (m.kind === 'slime' && !m.child) {
    // two small slimes jump out
    for (i = -1; i <= 1; i += 2) {
      var baby = spawn('slime', m.x + i * 24, m.y);
      baby.child = true; baby.r = 11; baby.hp = 2; baby.maxHp = 2; baby.speed *= 1.3;
    }
  }
  if (m.kind === 'muncher') {
    for (i = 0; i < (m.ate || 0) * 2; i++) pickups.push({ type: 'coin', x: m.x + Math.random() * 60 - 30, y: m.y + Math.random() * 60 - 30 });
  }
  if (m.kind === 'golden') {
    for (i = 0; i < 25; i++) pickups.push({ type: 'coin', x: m.x + Math.random() * 90 - 45, y: m.y + Math.random() * 90 - 45 });
    pickups.push({ type: 'gem', x: m.x, y: m.y });
    toast('You caught the golden gloop! So many coins!');
  }
  if (m.kind === 'boss') monsters = monsters.filter(function (o) { return o.kind !== 'fake'; });
}

// The last boss makes fake copies of itself when it is hurt. Only one is real.
function bossTrick(m) {
  if (m.kind !== 'boss' || place) return;
  var stage = m.hp <= m.maxHp * 0.3 ? 2 : m.hp <= m.maxHp * 0.65 ? 1 : 0;
  if (stage <= (m.fakeStage || 0)) return;
  m.fakeStage = stage;
  monsters = monsters.filter(function (o) { return o.kind !== 'fake'; });
  var spots = [], tries = 0;
  while (spots.length < stage + 3 && tries < 200) {
    tries += 1;
    var s = { x: 100 + Math.random() * (W - 200), y: 100 + Math.random() * (H - 200) };
    if (dist(s, p) > 130 && spots.every(function (o) { return dist(o, s) > 90; })) spots.push(s);
  }
  if (spots.length < 2) return;
  poof(m.x, m.y, '#ffffff', 12);
  m.x = spots[0].x; m.y = spots[0].y;
  m.charge = 0; m.timer = 1.5;
  for (var i = 1; i < spots.length; i++) {
    var f = spawn('fake', spots[i].x, spots[i].y);
    f.look = m.look; f.r = m.r; f.speed = m.speed; f.form2 = m.form2; f.hp = 1; f.maxHp = 1; f.bar = false;
    poof(f.x, f.y, '#ffffff', 8);
  }
  toast(m.look.name + ' made copies! Only one is real!');
}

// How see-through a monster is. Gives back undefined for the normal look.
function alpha2(m) {
  if (m.kind === 'ghost') return m.flash > 0 ? 0.9 : 0.55;
  if (m.kind === 'fake') return 0.8 + Math.sin(clock * 9 + m.t) * 0.12;
  return undefined;
}

// A little health bar for monsters that are drawn by hand.
function smallBar(m) {
  if (m.bar || m.hp >= m.maxHp) return;
  ctx.fillStyle = '#400'; ctx.fillRect(m.x - m.r, m.y - m.r - 10, m.r * 2, 4);
  ctx.fillStyle = '#f44'; ctx.fillRect(m.x - m.r, m.y - m.r - 10, m.r * 2 * m.hp / m.maxHp, 4);
}

// Monsters that are drawn by hand: mimic, worm and nest. True means "I drew it".
function drawSpecial2(m) {
  var c = ctx, x = m.x, y = m.y, r = m.r, i;
  if (m.kind === 'mimic') {
    var hop = m.hid ? 0 : Math.abs(Math.sin(clock * 8)) * 5;
    c.save();
    c.translate(x, y - hop);
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 18 + hop, 20, 5, 0, 0, 7); c.fill();
    c.fillStyle = m.flash > 0 ? '#fff' : '#8a5a2b'; c.fillRect(-16, -8, 32, 20);
    if (m.hid) {
      c.fillStyle = m.flash > 0 ? '#fff' : '#a8702f'; c.fillRect(-16, -16, 32, 10);
      c.fillStyle = '#ffd84a'; c.fillRect(-3, -6, 6, 7);
    } else {
      c.fillStyle = '#3a1a1a'; c.fillRect(-16, -12, 32, 6);
      c.fillStyle = m.flash > 0 ? '#fff' : '#a8702f'; c.fillRect(-16, -28, 32, 12);
      c.fillStyle = '#fff';
      for (i = 0; i < 4; i++) {
        c.beginPath(); c.moveTo(-14 + i * 8, -12); c.lineTo(-10 + i * 8, -6); c.lineTo(-6 + i * 8, -12); c.fill();
        c.beginPath(); c.moveTo(-14 + i * 8, -16); c.lineTo(-10 + i * 8, -22); c.lineTo(-6 + i * 8, -16); c.fill();
      }
      c.fillStyle = '#ffee66'; c.beginPath(); c.arc(-7, -24, 4, 0, 7); c.arc(7, -24, 4, 0, 7); c.fill();
      c.fillStyle = '#222'; c.fillRect(-8, -25, 2, 3); c.fillRect(6, -25, 2, 3);
      c.strokeStyle = '#5a3a1e'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-10, 12); c.lineTo(-10, 18 + hop); c.moveTo(10, 12); c.lineTo(10, 18 + hop); c.stroke();
    }
    c.restore();
    smallBar(m);
    return true;
  }
  if (m.kind === 'worm') {
    c.save();
    c.translate(x, y);
    if (m.mode !== 'up') {
      // just a bumpy patch of dirt
      var shakeBy = m.mode === 'warn' ? Math.sin(clock * 40) * 3 : 0;
      c.fillStyle = 'rgba(90,60,30,0.45)'; c.beginPath(); c.ellipse(shakeBy, 6, r * 0.9, r * 0.5, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(70,45,20,0.6)'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(shakeBy, 6, r * 0.5 + (clock * 20) % 10, r * 0.3 + (clock * 10) % 5, 0, 0, 7); c.stroke();
      if (m.mode === 'warn') {
        c.strokeStyle = 'rgba(220,30,30,0.8)'; c.lineWidth = 3;
        c.beginPath(); c.arc(0, 0, r + 26, 0, 7); c.stroke();
      }
    } else {
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(0, 12, r, r * 0.35, 0, 0, 7); c.fill();
      c.fillStyle = m.flash > 0 ? '#fff' : '#c98f6a';
      roundBox(c, -r * 0.7, -r * 1.3, r * 1.4, r * 2.4, r * 0.6); c.fill();
      c.strokeStyle = 'rgba(100,60,40,0.5)'; c.lineWidth = 2;
      for (i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-r * 0.7, i * 9 - 4); c.lineTo(r * 0.7, i * 9 - 4); c.stroke(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-r * 0.25, -r * 0.7, 5, 0, 7); c.arc(r * 0.25, -r * 0.7, 5, 0, 7); c.fill();
      c.fillStyle = '#222'; c.beginPath(); c.arc(-r * 0.25, -r * 0.7, 2, 0, 7); c.arc(r * 0.25, -r * 0.7, 2, 0, 7); c.fill();
      c.fillStyle = '#7a2f2f'; c.beginPath(); c.arc(0, -r * 0.25, r * 0.25, 0, 3.14); c.fill();
    }
    c.restore();
    if (m.mode === 'up') smallBar(m);
    return true;
  }
  if (m.kind === 'nest') {
    c.save();
    c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, r * 0.7, r * 1.1, r * 0.35, 0, 0, 7); c.fill();
    c.fillStyle = m.flash > 0 ? '#fff' : '#8a6a3a';
    c.beginPath(); c.ellipse(0, 6, r * 1.15, r * 0.7, 0, 0, 7); c.fill();
    c.strokeStyle = '#5a3a1e'; c.lineWidth = 2;
    for (i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-r + i * 9, 8); c.lineTo(-r + 12 + i * 9, -2); c.stroke(); }
    var wobble = m.hatch < 0.8 ? Math.sin(clock * 30) * 2 : 0;
    [-12, 0, 12].forEach(function (ex, n) {
      c.fillStyle = m.flash > 0 ? '#fff' : '#fff3d0';
      c.beginPath(); c.ellipse(ex + (n === 1 ? wobble : 0), -4 - (n === 1 ? 5 : 0), 7, 9, 0, 0, 7); c.fill();
      c.fillStyle = '#d9b46a'; c.beginPath(); c.arc(ex + 2, -6, 2, 0, 7); c.fill();
    });
    c.restore();
    smallBar(m);
    return true;
  }
  return false;
}

// Extra bits on top of the round body of the new monsters. c is already moved to the monster.
function drawExtras2(m, c) {
  var r = m.r, i;
  if (m.kind === 'ghost') {
    c.fillStyle = m.look.color;
    for (i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * r * 0.4, r * 0.85 + Math.sin(clock * 6 + i) * 3, r * 0.22, 0, 7); c.fill(); }
    c.fillStyle = '#334'; c.beginPath(); c.arc(0, r * 0.4, r * 0.15, 0, 7); c.fill();
  }
  if (m.kind === 'slime') {
    c.fillStyle = 'rgba(255,255,255,0.5)';
    c.beginPath(); c.ellipse(-r * 0.45, -r * 0.6, r * 0.25, r * 0.14, -0.5, 0, 7); c.fill();
  }
  if (m.kind === 'bomber') {
    c.strokeStyle = '#222'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.4, -r * 1.4, r * 0.7, -r * 1.3); c.stroke();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(r * 0.7, -r * 1.3, 3 + Math.abs(Math.sin(clock * 20)) * 2, 0, 7); c.fill();
    if (m.fuse !== undefined) {
      if (Math.floor(clock * 14) % 2 === 0) { c.fillStyle = 'rgba(255,50,30,0.55)'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(220,30,30,0.75)'; c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, 85, 0, 7); c.stroke();
    }
  }
  if (m.kind === 'healer') {
    c.fillStyle = '#fff';
    c.fillRect(-r * 0.12, r * 0.05, r * 0.24, r * 0.6);
    c.fillRect(-r * 0.3, r * 0.23, r * 0.6, r * 0.24);
  }
  if (m.kind === 'shielded') {
    c.save();
    c.rotate(m.face || 0);
    c.strokeStyle = m.flash > 0 ? '#fff' : '#cfd6e6'; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, r + 6, -1.0, 1.0); c.stroke();
    c.strokeStyle = '#6a7388'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, r + 9, -1.0, 1.0); c.stroke();
    c.restore();
  }
  if (m.kind === 'archer') {
    c.save();
    c.rotate(m.aimA || 0);
    c.strokeStyle = '#6b4a2b'; c.lineWidth = 3;
    c.beginPath(); c.arc(r * 0.6, 0, r * 0.9, -1.1, 1.1); c.stroke();
    c.strokeStyle = '#ddd'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(r * 0.6 + Math.cos(-1.1) * r * 0.9, Math.sin(-1.1) * r * 0.9); c.lineTo(r * 0.6 + Math.cos(1.1) * r * 0.9, Math.sin(1.1) * r * 0.9); c.stroke();
    if (m.shot !== undefined && m.shot < 0.5) { c.strokeStyle = '#5a3a1e'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 1.8, 0); c.stroke(); }
    c.restore();
  }
  if (m.kind === 'sleepy' && m.asleep) {
    c.fillStyle = m.look.color; c.fillRect(-r * 0.65, -r * 0.5, r * 1.3, r * 0.6);
    c.strokeStyle = '#222'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-r * 0.5, -r * 0.2); c.lineTo(-r * 0.2, -r * 0.2); c.moveTo(r * 0.2, -r * 0.2); c.lineTo(r * 0.5, -r * 0.2); c.stroke();
    c.font = 'bold 16px Trebuchet MS, sans-serif'; c.fillStyle = '#fff'; c.strokeStyle = '#335'; c.lineWidth = 3;
    var zy = -r * 1.1 - (clock * 14) % 14;
    c.strokeText('Zzz', r * 0.5, zy); c.fillText('Zzz', r * 0.5, zy);
  }
  if (m.kind === 'muncher') {
    c.fillStyle = '#fff3a0'; c.beginPath(); c.arc(0, r * 0.6, r * 0.28, 0, 7); c.fill();
    c.strokeStyle = '#b8901f'; c.lineWidth = 2; c.beginPath(); c.arc(0, r * 0.6, r * 0.16, 0, 7); c.stroke();
  }
  if (m.kind === 'spider') {
    c.strokeStyle = m.look.color; c.lineWidth = 2;
    for (i = 0; i < 4; i++) {
      var legY = -r * 0.5 + i * r * 0.4 + Math.sin(clock * 12 + i) * 2;
      c.beginPath(); c.moveTo(-r * 0.8, legY * 0.6); c.lineTo(-r - 9, legY); c.stroke();
      c.beginPath(); c.moveTo(r * 0.8, legY * 0.6); c.lineTo(r + 9, legY); c.stroke();
    }
  }
  if (m.kind === 'golden') {
    c.strokeStyle = '#fff'; c.lineWidth = 2;
    var sp = 5 + Math.abs(Math.sin(clock * 6)) * 5, sx = r * 0.9, sy = -r * 0.9;
    c.beginPath(); c.moveTo(sx - sp, sy); c.lineTo(sx + sp, sy); c.moveTo(sx, sy - sp); c.lineTo(sx, sy + sp); c.stroke();
  }
}

// ---------- things on the floor (45 to 55) ----------

var BLESSINGS = { speed: 'Speedy feet', mighty: 'Mighty hits', lucky: 'Lucky coins', ward: 'Magic shield' };
var DOOR_COLOURS = ['#b565ff', '#ff9a3f', '#3fd0ff'];

// Finds an empty spot on the floor, away from the middle where the hero starts.
function freeSpot(away, gap) {
  var s, ok, tries = 0;
  do {
    s = { x: 70 + Math.random() * (W - 140), y: 80 + Math.random() * (H - 150) };
    ok = Math.hypot(s.x - W / 2, s.y - H / 2) >= (away || 140);
    // after 40 tries we stop minding about the gap, but never about the middle
    var space = tries < 40 ? (gap || 60) : 0;
    furniture.forEach(function (f) {
      if (dist(f, s) < space || (f.type === 'river' && Math.abs(f.y - s.y) < f.h / 2 + 25)) ok = false;
    });
    tries += 1;
  } while (!ok && tries < 200);
  return s;
}

// Each of these puts "n" of one kind of thing on the floor.
var FURN_MAKERS = {
  barrel: function (n) {
    for (var i = 0; i < n; i++) { var s = freeSpot(); furniture.push({ type: 'barrel', x: s.x, y: s.y, r: 16, boom: Math.random() < 0.3 }); }
  },
  mushroom: function (n) {
    for (var i = 0; i < n; i++) { var s = freeSpot(); furniture.push({ type: 'mushroom', x: s.x, y: s.y, r: 24, cool: 0 }); }
  },
  door: function (n) {
    // doors come in pairs: step in one and you come out of the other
    for (var i = 0; i < n; i++) {
      xs.doorId += 1;
      var a = freeSpot(), b;
      furniture.push({ type: 'door', x: a.x, y: a.y, r: 22, id: xs.doorId });
      b = freeSpot(140, 200);
      furniture.push({ type: 'door', x: b.x, y: b.y, r: 22, id: xs.doorId });
    }
  },
  pad: function (n) {
    for (var i = 0; i < n; i++) { var s = freeSpot(); furniture.push({ type: 'pad', x: s.x, y: s.y, r: 30 }); }
  },
  fountain: function (n) {
    for (var i = 0; i < n; i++) { var s = freeSpot(); furniture.push({ type: 'fountain', x: s.x, y: s.y, r: 36, used: false }); }
  },
  bush: function (n) {
    for (var i = 0; i < n; i++) { var s = freeSpot(); furniture.push({ type: 'bush', x: s.x, y: s.y, r: 34, hiding: false }); }
  },
  button: function () {
    // three buttons open the gate round a rich treasure chest
    var s = freeSpot(160), ch = { x: s.x, y: s.y, open: false, rich: true, locked: true };
    chests.push(ch);
    furniture.push({ type: 'gate', x: s.x, y: s.y, r: 0, chest: ch, open: false });
    for (var i = 0; i < 3; i++) { var b = freeSpot(); furniture.push({ type: 'button', x: b.x, y: b.y, r: 24, down: false }); }
  },
  river: function () {
    furniture.unshift({ type: 'river', x: W / 2, y: Math.random() < 0.5 ? 110 : 390, h: 70, dir: Math.random() < 0.5 ? 1 : -1, r: 0 });
  },
  shrine: function (n) {
    for (var i = 0; i < n; i++) { var s = freeSpot(); furniture.push({ type: 'shrine', x: s.x, y: s.y, r: 34, used: false }); }
  }
};

// Puts things on the floor. "spec" says how many of each, like { barrel: 4, bush: 2 }.
// Level makers in PLACES use this too, with a "furniture" entry.
function addFurniture(spec) {
  if (!spec) return;
  Object.keys(spec).forEach(function (type) {
    if (FURN_MAKERS[type]) FURN_MAKERS[type](spec[type]);
  });
}

// Story levels get two or three kinds of things, picked at random.
function pickFurniture() {
  var counts = { barrel: 5, mushroom: 2, door: 1, pad: 2, fountain: 1, bush: 3, button: 1, river: 1, shrine: 1 };
  var kinds = shuffle(Object.keys(counts));
  var spec = {};
  var howMany = level === 0 ? 2 : 2 + Math.floor(Math.random() * 2);
  kinds.slice(0, howMany).forEach(function (kind) { spec[kind] = counts[kind]; });
  return spec;
}

// Mixes a few new monsters into the story levels. Level 1 stays gentle: none at all.
function mixInNewMonsters() {
  if (level < 1 || level >= WAVES.length - 1) return;
  var pool = shuffle((level === 1 ? GENTLE_KINDS : NEW_KINDS).slice());
  var count = level === 1 ? 2 : level === 2 ? 3 : 4;
  for (var i = 0; i < count; i++) {
    var at = queue.indexOf('small');    // swap a small one for a new kind (quests count middle and big ones)
    if (at >= 0) queue[at] = pool[i]; else queue.push(pool[i]);
  }
  if (Math.random() < 0.4) queue.splice(Math.floor(Math.random() * queue.length), 0, 'golden');
}

// Called by startLevel when the arena is ready.
function levelExtras() {
  mixInNewMonsters();
  addFurniture(pickFurniture());
  if (curse === 'heart') p.hp = 1;
}

// Called by clearArena: forget everything from the last fight.
function resetExtras() {
  furniture = [];
  rain = null;
  curseWon = '';
  xs = { fightT: 0, night: 0, nightOn: false, starT: 9, stars: 0, left: 0, total: 0, doorId: 0 };
  p.bless = ''; p.ward = 0; p.webbed = 0; p.locked = {}; p.doorCool = 0;
}

// Are we in a fight where the floor things and the night should work?
function arenaOn() {
  return !!(playing && p && !inCamp && !inMaze && !inSecret && !(place && place.mini));
}

// Does the curse count right now? (Curses only work in story levels.)
function curseActive() {
  return !!curse && !place && !inCamp && !inMaze;
}

// How much faster or slower you run because of blessings, webs and curses.
function moveBonus() {
  var s = 1;
  if (p.bless === 'speed') s *= 1.25;
  if ((p.webbed || 0) > 0) s *= 0.4;
  if (curseActive() && curse === 'slow') s *= 0.75;
  s *= placeSpeed();    // sticky goo and mud (round2c.js)
  return s;
}

// The shrine's "Magic shield" blessing soaks up three hits.
function wardBlocks() {
  if (p.bless !== 'ward' || !(p.ward > 0)) return false;
  p.ward -= 1;
  p.hurt = 0.8;
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 50, life: 0.3, color: '#ffe680' });
  toast('Your magic shield took the hit! ' + p.ward + ' left.');
  return true;
}

// Called when a monster is made (see spawn): the night and the curses change it.
function afterSpawn(m) {
  if (m.kind === 'dummy' || m.kind === 'tagger') return;
  if (xs.nightOn && m.speed > 0) m.speed *= 1.15;
  if (curseActive() && m.kind !== 'fake') {
    if (curse === 'fast' && m.speed > 0) m.speed *= 1.4;
    if (curse === 'tough') { m.hp = Math.ceil(m.hp * 1.5); m.maxHp = m.hp; }
  }
}

// ---------- smashing barrels ----------

// A weapon swing hits barrels in front of the hero. True if one smashed.
function smashInFront(h, reach) {
  var hit = false;
  furniture.slice().forEach(function (f) {
    if (f.type !== 'barrel' || f.broken || dist(f, h) > reach + f.r) return;
    var a = Math.atan2(f.y - h.y, f.x - h.x);
    if (p.weapon === 'axe' || Math.abs(angleDiff(a, h.facing)) < 1.3 || dist(f, h) < f.r + 24) { smashBarrel(f); hit = true; }
  });
  return hit;
}

// Smashes every barrel near a spot (shots and bombs use this). True if one smashed.
function smashAt(x, y, reach) {
  var hit = false;
  furniture.slice().forEach(function (f) {
    if (f.type === 'barrel' && !f.broken && dist(f, { x: x, y: y }) < reach + f.r) { smashBarrel(f); hit = true; }
  });
  return hit;
}

// One barrel breaks. Coins come out. Some barrels go BOOM instead.
function smashBarrel(f) {
  if (f.broken) return;
  f.broken = true;
  var i;
  if (f.boom) {
    effects.push({ type: 'ring', x: f.x, y: f.y, r: 8, max: 80, life: 0.35, color: '#ff8a2b' });
    beep(120, 0.2);
    shake = Math.max(shake, 0.25);
    if (heroNear(f, 80)) hurtHero(1);
    monsters.slice().forEach(function (m) { if (m.kind !== 'dummy' && dist(m, f) < 80 + m.r) hurtMonster(m, 3, 350); });
    smashAt(f.x, f.y, 80);
  }
  poof(f.x, f.y, '#9a6a3a', 8);
  var coins = 4 + Math.floor(Math.random() * 4);
  for (i = 0; i < coins; i++) pickups.push({ type: 'coin', x: f.x + Math.random() * 40 - 20, y: f.y + Math.random() * 30 - 10 });
  if (Math.random() < 0.1) pickups.push({ type: 'gem', x: f.x, y: f.y + 10 });
  bump('barrel');
}

// ---------- the floor things at work ----------

function findPair(door) {
  return furniture.filter(function (f) { return f.type === 'door' && f.id === door.id && f !== door; })[0];
}

// Runs every frame (see update). Floor things, the night, falling stars, the left-over count.
function updateExtras(dt) {
  p.webbed = Math.max(0, (p.webbed || 0) - dt);
  p.doorCool = Math.max(0, (p.doorCool || 0) - dt);
  if (p.locked) for (var id in p.locked) p.locked[id] = Math.max(0, p.locked[id] - dt);
  if (!arenaOn() || rain) return;
  if (curseActive() && curse === 'heart' && p.hp > 1) p.hp = 1;

  // how many monsters are left (the bar in the corner)
  xs.left = queue.length + monsters.filter(function (m) { return m.kind !== 'dummy' && m.kind !== 'tagger' && m.kind !== 'fake'; }).length;
  if (xs.left > xs.total) xs.total = xs.left;
  if (xs.left === 0) xs.total = 0;

  // night falls in long fights, and the monsters get a bit faster
  xs.fightT += dt;
  if (xs.fightT > 40 && !(place && place.race)) {
    if (!xs.nightOn) {
      xs.nightOn = true;
      monsters.forEach(function (m) { if (m.speed > 0 && m.kind !== 'dummy') m.speed *= 1.15; });
      toast('Night falls! The monsters get faster.');
    }
    xs.night = Math.min(1, xs.night + dt / 4);
  }

  // a star falls out of the sky now and then
  xs.starT -= dt;
  if (xs.starT <= 0 && xs.stars < 4 && !(place && place.race)) {
    xs.starT = 8 + Math.random() * 6;
    xs.stars += 1;
    furniture.push({ type: 'star', x: 80 + Math.random() * (W - 160), y: 100 + Math.random() * (H - 200), fall: 1.2, life: 7, r: 14 });
  }

  var buttons = furniture.filter(function (f) { return f.type === 'button'; });
  furniture.forEach(function (f) {
    if (f.type === 'mushroom') {
      f.cool = Math.max(0, f.cool - dt);
      if (f.cool <= 0 && !(p.roll > 0) && !(p.dash > 0) && heroNear(f, f.r)) {
        f.cool = 1;
        p.roll = 0.55;
        p.rollA = dist(f, p) > 2 ? Math.atan2(p.y - f.y, p.x - f.x) : p.facing;
        beep(320, 0.12);
      }
    } else if (f.type === 'door') {
      var other = findPair(f);
      if (other && p.doorCool <= 0 && heroNear(f, f.r - 4)) {
        p.doorCool = 1;
        p.x = other.x; p.y = other.y + (other.y > H - 90 ? -40 : 40);
        poof(f.x, f.y, DOOR_COLOURS[f.id % 3], 8);
        poof(other.x, other.y, DOOR_COLOURS[f.id % 3], 8);
        beep(600, 0.1);
      }
    } else if (f.type === 'pad') {
      if (heroNear(f, f.r)) p.fast = Math.max(p.fast, 1.2);
    } else if (f.type === 'fountain') {
      if (!f.used && p.hp < (curseActive() && curse === 'heart' ? 1 : p.maxHp) && heroNear(f, f.r)) {
        f.used = true;
        p.hp = Math.min(p.maxHp, p.hp + 2);
        toast('The fountain healed you!');
        poof(f.x, f.y, '#7fd6ff', 10);
      }
    } else if (f.type === 'bush') {
      f.hiding = heroNear(f, f.r * 0.8);
      if (f.hiding) p.invis = Math.max(p.invis, 0.2);
    } else if (f.type === 'button') {
      if (!f.down && heroNear(f, f.r)) { f.down = true; beep(700, 0.08); }
    } else if (f.type === 'river') {
      if (Math.abs(p.y - f.y) < f.h / 2) p.x += f.dir * 130 * dt;
      monsters.forEach(function (m) { if (m.speed > 0 && Math.abs(m.y - f.y) < f.h / 2) m.x += f.dir * 50 * dt; });
    } else if (f.type === 'shrine') {
      if (!f.used && heroNear(f, f.r)) {
        f.used = true;
        var ids = Object.keys(BLESSINGS);
        p.bless = ids[Math.floor(Math.random() * ids.length)];
        p.ward = 3;
        toast('The shrine gives you: ' + BLESSINGS[p.bless] + '!');
        poof(f.x, f.y, '#ffe680', 12);
        beep(900, 0.15);
      }
    } else if (f.type === 'web') {
      f.life -= dt;
      if (f.life <= 0) f.broken = true;
      if (heroNear(f, f.r)) p.webbed = 0.25;
    } else if (f.type === 'star') {
      f.fall -= dt;
      if (f.fall <= 0) {
        f.life -= dt;
        if (heroNear(f, f.r + 16)) { f.broken = true; p.gems += 1; toast('Star caught! +1 gem'); beep(1000, 0.1); poof(f.x, f.y, '#ffe680', 8); }
        else if (f.life <= 0) f.broken = true;
      }
    } else if (f.type === 'gate' && !f.open) {
      if (buttons.length && buttons.every(function (b) { return b.down; })) {
        f.open = true;
        f.chest.locked = false;
        toast('The gate opens! Get the treasure!');
        beep(500, 0.2);
      }
    }
  });
  furniture = furniture.filter(function (f) { return !f.broken; });
}

// ---------- curses (56) ----------

var CURSES = [
  { id: '', name: 'No curse' },
  { id: 'heart', name: 'One heart', text: 'You only have one heart.', coins: 30, gems: 3 },
  { id: 'fast', name: 'Fast monsters', text: 'The monsters run much faster.', coins: 20, gems: 2 },
  { id: 'tough', name: 'Tough monsters', text: 'The monsters need more hits.', coins: 25, gems: 2 },
  { id: 'slow', name: 'Slow feet', text: 'You run slower.', coins: 15, gems: 1 }
];

function curseInfo(id) {
  return CURSES.filter(function (c) { return c.id === id; })[0] || CURSES[0];
}

function prizeText(c) { return c.coins + ' coins and ' + c.gems + (c.gems === 1 ? ' gem.' : ' gems.'); }

// The curse picker on the story screen. Picking one sets "curse".
function curseBox() {
  curse = '';
  var note = el('p', 'Feeling brave? Pick a curse for a bigger prize. Or pick none.');
  var buttons = [];
  CURSES.forEach(function (cu) {
    var b = button(cu.name, 'pick' + (cu.id === '' ? ' on' : ''), function () {
      curse = cu.id;
      buttons.forEach(function (x) { x.className = 'pick'; });
      b.className = 'pick on';
      note.textContent = cu.id ? 'Curse: ' + cu.text + ' Prize when you win: ' + prizeText(cu) : 'No curse. A plain fight.';
    });
    buttons.push(b);
  });
  var box = el('div');
  box.appendChild(note);
  box.appendChild(row(buttons));
  return box;
}

// When the level is cleared, a curse pays out.
function payCurse() {
  if (!curseActive()) { curse = ''; return; }
  var cu = curseInfo(curse);
  p.coins += cu.coins; p.gems += cu.gems;
  curseWon = 'Curse prize: ' + prizeText(cu);
  award('curse');
  curse = '';
}

// ---------- the coin rain after the last boss (58) ----------

function startRain() {
  badShots = []; hazards = []; effects = []; pickups = []; shots = []; furniture = [];
  rain = { time: 15, got: 0, next: 0 };
  p.dancing = false;
  toast('COIN RAIN! Catch the coins!');
}

// Coins fall from the sky for fifteen seconds. Run about and catch them.
function rainTick(dt) {
  rain.time -= dt;
  rain.next -= dt;
  if (rain.next <= 0) {
    rain.next = 0.12;
    furniture.push({ type: 'raincoin', x: 30 + Math.random() * (W - 60), y: -10, vy: 170 + Math.random() * 130, big: Math.random() < 0.12, r: 12 });
  }
  furniture = furniture.filter(function (f) {
    f.y += f.vy * dt;
    if (heroNear(f, f.big ? 32 : 26)) {
      var n = f.big ? 5 : 1;
      rain.got += n; p.coins += n;
      if (p.coins >= 100) award('rich');
      return false;
    }
    return f.y < H + 20;
  });
  if (rain.time <= 0) endRain();
}

function endRain() {
  var got = rain.got;
  rain = null;
  furniture = [];
  var parts = [el('h2', 'Coin rain is over!'), el('p', 'You caught ' + got + ' coins!')];
  if (curseWon) parts.push(el('p', curseWon));
  parts.push(button('Onward!', 'big', endingScreen));
  show(parts);
}

// ---------- drawing the floor things ----------

// Things that lie on the floor, drawn under the monsters.
function drawFurniture() {
  if (inSecret || !furniture.length) return;
  var c = ctx;
  furniture.forEach(function (f) {
    var x = f.x, y = f.y, i;
    if (f.type === 'river') {
      c.fillStyle = 'rgba(70,150,230,0.7)'; c.fillRect(0, y - f.h / 2, W, f.h);
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 3;
      for (i = 0; i < 12; i++) {
        var ax = ((i * 71 + clock * 60 * f.dir) % W + W) % W, ay = y + ((i * 37) % 50) - 25;
        c.beginPath(); c.moveTo(ax - 8 * f.dir, ay - 6); c.lineTo(ax, ay); c.lineTo(ax - 8 * f.dir, ay + 6); c.stroke();
      }
    } else if (f.type === 'web') {
      c.save();
      c.globalAlpha = Math.min(1, f.life / 2) * 0.85;
      c.strokeStyle = '#ffffff'; c.lineWidth = 1.5;
      for (i = 1; i <= 3; i++) { c.beginPath(); c.arc(x, y, f.r * i / 3, 0, 7); c.stroke(); }
      for (i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(i * 1.047) * f.r, y + Math.sin(i * 1.047) * f.r); c.stroke(); }
      c.restore();
    } else if (f.type === 'pad') {
      c.fillStyle = 'rgba(255,215,60,0.85)'; c.beginPath(); c.ellipse(x, y, f.r, f.r * 0.7, 0, 0, 7); c.fill();
      c.strokeStyle = '#7a5a00'; c.lineWidth = 4;
      for (i = -1; i <= 1; i++) {
        var cx = x + i * 14 + Math.sin(clock * 8) * 3;
        c.beginPath(); c.moveTo(cx - 5, y - 8); c.lineTo(cx + 3, y); c.lineTo(cx - 5, y + 8); c.stroke();
      }
    } else if (f.type === 'door') {
      var col = DOOR_COLOURS[f.id % 3];
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x, y + 22, 24, 7, 0, 0, 7); c.fill();
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y, 22, 30, 0, 0, 7); c.fill();
      c.fillStyle = '#1a1030'; c.beginPath(); c.ellipse(x, y, 15, 23, 0, 0, 7); c.fill();
      c.strokeStyle = col; c.lineWidth = 3;
      c.beginPath(); c.ellipse(x, y, 4 + (clock * 14) % 10, 6 + (clock * 20) % 14, 0, 0, 7); c.stroke();
    } else if (f.type === 'fountain') {
      c.fillStyle = '#9aa0ab'; c.beginPath(); c.ellipse(x, y + 4, f.r, f.r * 0.6, 0, 0, 7); c.fill();
      c.fillStyle = f.used ? '#c9ced8' : '#6fc3ff'; c.beginPath(); c.ellipse(x, y + 2, f.r - 7, f.r * 0.6 - 6, 0, 0, 7); c.fill();
      c.fillStyle = '#9aa0ab'; c.fillRect(x - 5, y - 20, 10, 24);
      if (!f.used) {
        c.strokeStyle = '#bfe6ff'; c.lineWidth = 3;
        for (i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x, y - 20); c.quadraticCurveTo(x + i * 16, y - 36 + Math.sin(clock * 6 + i) * 3, x + i * 24, y - 6); c.stroke(); }
      }
    } else if (f.type === 'mushroom') {
      var squash = f.cool > 0.7 ? 0.7 : 1;
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(x, y + 14, 22, 6, 0, 0, 7); c.fill();
      c.fillStyle = '#f4ecd6'; c.fillRect(x - 7, y - 4, 14, 18);
      c.fillStyle = '#e2432b'; c.beginPath(); c.ellipse(x, y - 4, 26, 20 * squash, 0, Math.PI, 2 * Math.PI); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(x - 10, y - 12 * squash, 4, 0, 7); c.arc(x + 8, y - 15 * squash, 5, 0, 7); c.arc(x + 14, y - 6, 3, 0, 7); c.fill();
    } else if (f.type === 'barrel') {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(x, y + 16, 18, 5, 0, 0, 7); c.fill();
      c.fillStyle = '#9a6a3a'; roundBox(c, x - 14, y - 18, 28, 34, 8); c.fill();
      c.strokeStyle = f.boom ? '#d8301f' : '#5a3a1e'; c.lineWidth = f.boom ? 5 : 3;
      c.beginPath(); c.moveTo(x - 14, y - 8); c.lineTo(x + 14, y - 8); c.moveTo(x - 14, y + 6); c.lineTo(x + 14, y + 6); c.stroke();
      if (f.boom) {
        c.fillStyle = '#ffb02b';
        c.beginPath(); c.moveTo(x - 4, y - 18); c.lineTo(x, y - 30 + Math.sin(clock * 14) * 3); c.lineTo(x + 4, y - 18); c.fill();
      }
    } else if (f.type === 'button') {
      c.fillStyle = '#6a6f7a'; c.beginPath(); c.ellipse(x, y, f.r, f.r * 0.65, 0, 0, 7); c.fill();
      c.fillStyle = f.down ? '#4fd36a' : '#e2432b'; c.beginPath(); c.ellipse(x, y + (f.down ? 2 : -2), f.r - 7, (f.r - 7) * 0.65, 0, 0, 7); c.fill();
    } else if (f.type === 'gate') {
      if (!f.open) {
        c.strokeStyle = '#5a6070'; c.lineWidth = 4;
        for (i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 9, y - 26); c.lineTo(x + i * 9, y + 18); c.stroke(); }
        c.strokeRect(x - 24, y - 28, 48, 46);
      }
    } else if (f.type === 'shrine') {
      c.fillStyle = '#9aa0ab'; c.fillRect(x - 22, y + 4, 44, 14); c.fillRect(x - 12, y - 16, 24, 22);
      c.fillStyle = f.used ? '#777' : '#ffe680'; c.beginPath(); c.arc(x, y - 24 + Math.sin(clock * 3) * 2, 9, 0, 7); c.fill();
      if (!f.used) { c.strokeStyle = 'rgba(255,230,128,0.6)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 24, 14 + Math.sin(clock * 5) * 2, 0, 7); c.stroke(); }
    }
  });
}

// Things drawn on top of the hero: bushes, falling stars, coin rain and the night.
function drawFurnitureTop() {
  if (inSecret) return;
  var c = ctx;
  furniture.forEach(function (f) {
    var x = f.x, y = f.y, i;
    if (f.type === 'bush') {
      c.save();
      c.globalAlpha = f.hiding ? 0.8 : 1;
      c.fillStyle = '#2f8f45';
      [[-18, 6, 20], [16, 8, 20], [0, -6, 24], [-6, 12, 18], [10, -4, 18]].forEach(function (b) {
        c.beginPath(); c.arc(x + b[0], y + b[1], b[2], 0, 7); c.fill();
      });
      c.fillStyle = '#58b868';
      c.beginPath(); c.arc(x - 6, y - 10, 8, 0, 7); c.arc(x + 14, y - 2, 6, 0, 7); c.fill();
      c.restore();
    } else if (f.type === 'star') {
      if (f.fall > 0) {
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x, y, 16 * (1.2 - f.fall * 0.5), 6, 0, 0, 7); c.fill();
        c.fillStyle = '#ffe680'; starShape(c, x, y - f.fall * 350, 14); c.fill();
      } else {
        c.fillStyle = 'rgba(255,230,128,0.35)'; c.beginPath(); c.arc(x, y, 22 + Math.sin(clock * 6) * 3, 0, 7); c.fill();
        c.fillStyle = f.life < 2 && Math.floor(clock * 8) % 2 ? '#fff' : '#ffd84a'; starShape(c, x, y + Math.sin(clock * 4) * 3, 14); c.fill();
        c.strokeStyle = '#b8901f'; c.lineWidth = 2; c.stroke();
      }
    } else if (f.type === 'raincoin') {
      c.fillStyle = f.big ? '#ffb02b' : '#ffd84a';
      c.beginPath(); c.arc(x, y, f.big ? 15 : 10, 0, 7); c.fill();
      c.strokeStyle = '#b8901f'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#fff3a0'; c.beginPath(); c.arc(x - 3, y - 3, f.big ? 5 : 3, 0, 7); c.fill();
    }
  });
  if (xs.night > 0.01 && !rain) {
    c.fillStyle = 'rgba(10,10,60,' + (xs.night * 0.4) + ')'; c.fillRect(0, 0, W, H);
    if (xs.night > 0.5) {
      c.fillStyle = 'rgba(255,255,220,0.9)';
      for (var s = 0; s < 24; s++) c.fillRect((s * 173) % W, (s * 97) % 150, 2, 2);
      c.beginPath(); c.arc(720, 60, 14, 0, 7); c.fill();
    }
  }
}

// The monsters-left bar, curse and blessing notes, and the coin rain clock.
function drawExtrasHud() {
  if (!p || inCamp || inMaze || inSecret) return;
  var c = ctx;
  var light = place && place.lightText;
  var ink = light ? '#fff' : 'rgba(0,0,0,0.6)';
  c.font = 'bold 14px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  if (rain) {
    c.font = 'bold 22px Trebuchet MS, sans-serif';
    c.fillStyle = ink;
    c.fillText('Coin rain!  Time ' + Math.ceil(Math.max(0, rain.time)) + '   Caught ' + rain.got, W / 2, H - 14);
  } else if (xs.total > 0 && !(place && place.mini)) {
    // the bar has its words inside it
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(320, 6, 160, 18);
    c.fillStyle = '#ff8a2b'; c.fillRect(320, 6, 160 * Math.min(1, xs.left / xs.total), 18);
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1; c.strokeRect(320, 6, 160, 18);
    c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 3;
    c.strokeText('Monsters left: ' + xs.left, W / 2, 20);
    c.fillText('Monsters left: ' + xs.left, W / 2, 20);
  }
  // notes on the right, under the weather
  c.textAlign = 'right';
  var y = 108;
  if (curseActive() && curse) { c.fillStyle = ink; c.fillText('Curse: ' + curseInfo(curse).name, W - 12, y); y += 18; }
  if (p.bless) {
    c.fillStyle = ink;
    c.fillText('Blessing: ' + BLESSINGS[p.bless] + (p.bless === 'ward' ? ' (' + p.ward + ')' : ''), W - 12, y); y += 18;
  }
  if (xs.nightOn && !rain) { c.fillStyle = '#ffe680'; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 3; c.strokeText('Night time: monsters are faster', W - 12, y); c.fillText('Night time: monsters are faster', W - 12, y); }
  c.textAlign = 'left';
}
