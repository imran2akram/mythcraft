// round4b.js: round 4, ideas 26 to 45 (monsters and bosses).
// New monsters (families, jelly, mole, wisp, pop bug and more), four new bosses, taming with treats,
// the monster zoo, "monster moods" and the monster of the day.
// Everything has ONE door at camp: the "Monster den" card in the Hero Hall (zoo, boss door, monster book).
// New key: full stop (.) throws a treat. On touch screens there is a "Treat" button.
// This file wraps old functions the same way round3a.js and round4a.js do:
// keep the old one, call it, then add a bit.

// ---------- switches for the tests (set to 0 and the random things never happen) ----------

var MON4_RATE = 1;     // 1 is normal. 0 means no new monsters are mixed into levels and places (ideas 33-43)
var FAMILY_RATE = 1;   // 1 is normal. 0 means no bear families (idea 26)
var SCARE_RATE = 0.4;  // chance that the last monster left gets scared and runs away (idea 44)
var TRICK_RATE = 0.2;  // chance that a treasure chest is really a trick chest (idea 36)
var DAY_RATE = 1;      // 1 is normal. 0 means no monster of the day (idea 45)
var DAY_FORCE4 = '';   // tests can put a monster kind here to pick the monster of the day

// ---------- things this file remembers ----------

var tamed4 = [];       // monsters that are your friends in this fight
var clouds4 = [];      // puffs of spores from mushrooms
var food4 = [];        // treats flying through the air
var told4b = {};

// New hero fields live in one box called p.r4b, so old saves just get a fresh box.
function makeR4b() {
  return { v4b: 1, zoo: {}, bossWins: {}, treats: 3, flip: 0, lastT: 0 };
}

// Fills in any gaps (old saves have no p.r4b at all).
function ensure4b() {
  if (!p) return;
  if (p.r4b && p.r4b.v4b === 1) return;
  if (!p.r4b || typeof p.r4b !== 'object') p.r4b = makeR4b();
  var d = makeR4b();
  for (var k in d) if (p.r4b[k] === undefined || typeof p.r4b[k] !== typeof d[k]) p.r4b[k] = d[k];
  p.r4b.v4b = 1;
}

var oldMoreHeroStuff4b = moreHeroStuff;
moreHeroStuff = function (h) {
  oldMoreHeroStuff4b(h);
  h.r4b = makeR4b();
};

// Forget the last fight: friends, spores and treats in the air.
var oldClearArena4b = clearArena;
clearArena = function () {
  oldClearArena4b();
  tamed4 = []; clouds4 = []; food4 = []; told4b = {};
  if (!p) return;
  ensure4b();
  p.r4b.flip = 0; p.r4b.lastT = 0;
  p.r4b.treats = Math.max(p.r4b.treats, 3);    // a fresh bag of treats for every fight
};

// ---------- the new monsters ----------

KINDS.splitter   = { r: 24, hp: 6, speed: 65, dmg: 1 };
KINDS.wisp       = { r: 14, hp: 5, speed: 80, dmg: 1 };
KINDS.popbug     = { r: 11, hp: 2, speed: 150, dmg: 0 };
KINDS.trickchest = { r: 18, hp: 7, speed: 120, dmg: 1 };
KINDS.nursebee   = { r: 12, hp: 5, speed: 110, dmg: 0 };
KINDS.crab       = { r: 18, hp: 9, speed: 70, dmg: 1 };
KINDS.jelly      = { r: 15, hp: 5, speed: 170, dmg: 1 };
KINDS.mole       = { r: 14, hp: 6, speed: 0, dmg: 1 };
KINDS.roller     = { r: 12, hp: 8, speed: 120, dmg: 1 };
KINDS.magnetmon  = { r: 18, hp: 9, speed: 45, dmg: 1 };
KINDS.shroom     = { r: 16, hp: 6, speed: 55, dmg: 0 };
KINDS.bearcub    = { r: 10, hp: 2, speed: 110, dmg: 0 };
KINDS.bearmum    = { r: 20, hp: 9, speed: 70, dmg: 1 };
KINDS.bearking   = { r: 28, hp: 20, speed: 55, dmg: 2 };
KINDS.giantworm  = { r: 40, hp: 50, speed: 100, dmg: 2, bar: true };
KINDS.cloudgiant = { r: 40, hp: 46, speed: 45, dmg: 1, bar: true };
KINDS.clockbot   = { r: 32, hp: 44, speed: 55, dmg: 1, bar: true };
KINDS.twinsun    = { r: 26, hp: 9999, speed: 85, dmg: 1 };
KINDS.twinmoon   = { r: 24, hp: 9999, speed: 80, dmg: 1 };

SPECIAL_LOOKS.splitter   = { name: 'Split Blob', color: '#6fd6c8' };
SPECIAL_LOOKS.wisp       = { name: 'Shy Wisp', color: '#c9e6ff' };
SPECIAL_LOOKS.popbug     = { name: 'Pop Bug', color: '#ff9ad5' };
SPECIAL_LOOKS.trickchest = { name: 'Trick Chest', color: '#a8702f' };
SPECIAL_LOOKS.nursebee   = { name: 'Nurse Bee', color: '#ffe27a', wings: true };
SPECIAL_LOOKS.crab       = { name: 'Shield Crab', color: '#e2705a' };
SPECIAL_LOOKS.jelly      = { name: 'Bouncy Jelly', color: '#ff7ad9' };
SPECIAL_LOOKS.mole       = { name: 'Dirt Mole', color: '#8a6a4a' };
SPECIAL_LOOKS.roller     = { name: 'Snowball Roller', color: '#f2f8ff' };
SPECIAL_LOOKS.magnetmon  = { name: 'Magnet Monster', color: '#d9482b' };
SPECIAL_LOOKS.shroom     = { name: 'Puffy Mushroom', color: '#d9a8ff' };
SPECIAL_LOOKS.bearcub    = { name: 'Bear Cub', color: '#b98a5a', ears: true };
SPECIAL_LOOKS.bearmum    = { name: 'Mama Bear', color: '#8a5a32', ears: true };
SPECIAL_LOOKS.bearking   = { name: 'Bear King', color: '#6a4426', ears: true };
SPECIAL_LOOKS.giantworm  = { name: 'The Great Tunnel Worm', color: '#c98f6a' };
SPECIAL_LOOKS.cloudgiant = { name: 'The Cloud Giant', color: '#e8eef8' };
SPECIAL_LOOKS.clockbot   = { name: 'The Clockwork Robot', color: '#b8a070' };
SPECIAL_LOOKS.twinsun    = { name: 'Sun Twin', color: '#ffd84a' };
SPECIAL_LOOKS.twinmoon   = { name: 'Moon Twin', color: '#aab8ff' };

var OWN4 = ['splitter', 'wisp', 'popbug', 'trickchest', 'nursebee', 'crab', 'jelly', 'mole', 'roller', 'magnetmon', 'shroom',
  'bearcub', 'bearmum', 'bearking', 'giantworm', 'cloudgiant', 'clockbot', 'twinsun', 'twinmoon'];
var BOSS4 = ['giantworm', 'cloudgiant', 'clockbot', 'twinsun', 'twinmoon'];
var GENTLE4 = ['jelly', 'popbug', 'shroom', 'nursebee'];
var ALL4 = GENTLE4.concat(['splitter', 'wisp', 'crab', 'mole', 'roller', 'magnetmon']);
var TAMEABLE4 = ['small', 'slime', 'jelly', 'bearcub', 'popbug', 'shroom', 'nursebee'];
var DAY_KINDS = ['small', 'mid', 'slime', 'ghost', 'archer', 'jelly', 'popbug', 'shroom', 'mole', 'nursebee', 'crab', 'splitter', 'bearcub', 'spider'];

// Which new monsters fit which place (added on top of the old ones in PLACE_MIX).
var PLACE4_MIX = {
  volcano: ['popbug', 'wisp'], sea: ['jelly', 'crab'], cloud: ['wisp', 'popbug'], ice: ['roller', 'crab'],
  pyramid: ['mole', 'magnetmon'], cave: ['mole', 'wisp'], boat: ['crab', 'magnetmon'], under: ['wisp', 'splitter'],
  candy: ['jelly', 'splitter'], castle: ['wisp', 'magnetmon'], jungle: ['shroom', 'nursebee'], desert: ['mole', 'popbug'],
  space: ['magnetmon', 'jelly'], toy: ['jelly', 'popbug', 'crab'], swamp: ['shroom', 'splitter']
};

// The four new bosses and the place that has each one at the end.
var BOSS4_HOME = { cloud: 'cloudgiant', toy: 'clockbot', swamp: 'giantworm', space: 'twinsun' };
var BOSS4_TEXT = {
  cloudgiant: ' The Cloud Giant waits at the end. He is sad and his lightning goes everywhere. Stay out of the red rings!',
  clockbot: ' The Clockwork Robot waits at the end. He is made of toys. Sneak round to hit his back!',
  giantworm: ' The Great Tunnel Worm waits at the end. Watch the shaking ground and wait for him to pop up.',
  twinsun: ' The Sun and Moon twins wait at the end. They share one heart bar. Hit them both!'
};
PLACES.forEach(function (pl) {
  var boss = BOSS4_HOME[pl.id];
  if (boss && !pl.last) {
    pl.last = boss;
    pl.story += BOSS4_TEXT[boss];
  }
});

// ---------- small helpers ----------

// Swaps a plain small monster in the queue for another kind (or adds it if there is no small one).
function swapSmall4(kind) {
  var at = queue.indexOf('small');
  if (at >= 0) queue[at] = kind; else queue.push(kind);
}

function lookName4(kind) {
  var look = SPECIAL_LOOKS[kind] || (myth && myth[kind]);
  return look ? look.name : kind;
}

function clamp4(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// The nearest living monster of a kind, or null.
function nearestKind4(m, kind) {
  var best = null;
  monsters.forEach(function (o) {
    if (o !== m && o.kind === kind && (!best || dist(o, m) < dist(best, m))) best = o;
  });
  return best;
}

// A little burst of bits in lots of colours (confetti!).
function confetti4(x, y, count) {
  var cols = ['#ff5fb0', '#4ab8ff', '#ffd84a', '#7fff9f', '#b98cff'];
  for (var i = 0; i < count; i++) {
    var s = Math.random() * 6.3;
    effects.push({ type: 'bit', x: x, y: y, vx: Math.cos(s) * (60 + Math.random() * 120), vy: Math.sin(s) * (60 + Math.random() * 120), life: 0.8, color: cols[i % cols.length] });
  }
}

// ---------- mixing the new monsters into the story levels and the places ----------

var oldLevelExtras4b = levelExtras;
levelExtras = function () {
  oldLevelExtras4b();
  mixStory4b();
  trickChests4();
  addDayMonster4();
};

// Level 1 stays gentle. Later levels get a few new monsters, and sometimes a bear family.
function mixStory4b() {
  if (level < 1 || level >= WAVES.length - 1) return;
  var i;
  if (MON4_RATE > 0) {
    var pool = shuffle((level === 1 ? GENTLE4 : ALL4).slice());
    var count = level === 1 ? 1 : level === 2 ? 2 : 3;
    for (i = 0; i < count; i++) swapSmall4(pool[i]);
  }
  if (FAMILY_RATE > 0 && level >= 2 && Math.random() < 0.6) {
    swapSmall4('bearmum'); swapSmall4('bearcub'); swapSmall4('bearcub');
    if (level >= 3 && Math.random() < 0.5) swapSmall4('bearking');
  }
  shuffle(queue);
}

var oldStartPlace4b = startPlace;
startPlace = function (pl) {
  oldStartPlace4b(pl);
  if (!p || pl.mini || pl.race || pl.arena || pl.custom || pl.tree || pl.rush || pl.boss4 || pl.tiny) return;
  var mix = PLACE4_MIX[pl.id];
  if (mix && MON4_RATE > 0) {
    // (new kinds go in place of small ones, or at the end of the queue. The boss stays last out.)
    shuffle(mix.slice()).slice(0, 2).forEach(swapSmall4);
  }
  trickChests4();
};

// Some treasure chests are really trick chests (idea 36).
function trickChests4() {
  if (TRICK_RATE <= 0 || (!place && level < 1)) return;
  chests.forEach(function (ch) {
    if (!ch.open && !ch.locked && Math.random() < TRICK_RATE) ch.trick4 = true;
  });
}

var oldOpenChest4b = openChest;
openChest = function (ch) {
  if (ch.trick4 && !ch.open) {
    ch.open = true;
    ch.trick4 = false;
    spawn('trickchest', ch.x, ch.y + 8);
    toast('Whoa! The chest jumped up. It was a Trick Chest!');
    poof(ch.x, ch.y, '#ffd84a', 8);
    return;
  }
  oldOpenChest4b(ch);
};

// ---------- 45: the monster of the day ----------

// One kind of monster each real day. It wears a party hat and gives double coins.
function dayKind4() {
  if (DAY_RATE <= 0) return '';
  if (DAY_FORCE4) return DAY_FORCE4;
  var d = new Date();
  return DAY_KINDS[(d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % DAY_KINDS.length];
}

function addDayMonster4() {
  var kind = dayKind4();
  if (!kind || level < 1 || level >= WAVES.length - 1 || place) return;
  if (queue.indexOf(kind) < 0) swapSmall4(kind);
  toast('Monster of the day: ' + lookName4(kind) + '! Find the party hat for double coins.');
}

// ---------- the monsters do their tricks ----------

var oldSpecial4b = special;
special = function (m, dt, tgt) {
  if (m.scared4 > 0) return scaredMove4(m, dt);
  if (OWN4.indexOf(m.kind) < 0) return oldSpecial4b(m, dt, tgt);
  m.t += dt;
  return special4b(m, dt, tgt, Math.atan2(tgt.y - m.y, tgt.x - m.x));
};

// 44: a scared monster runs away from you. It goes home after a few seconds, so the fight can end.
function scaredMove4(m, dt) {
  m.scared4 -= dt;
  m.hid = false;
  if (m.mode === 'hide' || m.mode === 'under') m.mode = 'up';
  moveAway(m, p, Math.max(m.speed * 1.4, 130), dt);
  keepIn(m);
  if (m.scared4 <= 0) {
    poof(m.x, m.y, '#ffffff', 10);
    pickups.push({ type: 'coin', x: m.x, y: m.y });
    pickups.push({ type: 'coin', x: m.x + 14, y: m.y });
    m.gone = true;
    toast('It ran home. Phew!');
  }
  return true;
}

// Same rule as special(): give back true if the monster has done all its own moving.
function special4b(m, dt, tgt, a) {
  var k = m.kind, d = dist(m, tgt), i;
  if (!m.init4) {
    m.init4 = true;
    m.face = a;
    if (k === 'wisp') { m.mode = 'float'; m.until = 1.5 + Math.random(); }
    if (k === 'mole') {
      m.holes = [];
      for (i = 0; i < 3; i++) {
        var h = { x: 0, y: 0 };
        placeInside(h, 110);
        m.holes.push(h);
      }
      m.at = 0; m.x = m.holes[0].x; m.y = m.holes[0].y; m.mode = 'hide'; m.until = 0.8;
    }
    if (k === 'jelly') {
      m.vx = Math.cos(a) * m.speed; m.vy = Math.sin(a) * m.speed; m.steer = 2.5;
    }
    if (k === 'giantworm') { m.mode = 'under'; m.until = 2.5; placeInside(m, 160); }
    if (k === 'clockbot') { m.run = 9; m.rundown = 0; m.gearT = 2.5; }
    if (k === 'roller') { m.rvx = Math.cos(a); m.rvy = Math.sin(a); m.dirT = 2.5; }
    if (k === 'bearmum' || k === 'bearking') m.base = m.speed;
    if (k === 'splitter' && m.tier === undefined) m.tier = 2;
  }

  // 33: the split blob just chases you. The tricks happen when it is beaten.
  if (k === 'splitter') return false;

  // 34: the wisp floats about where nothing can touch it. It only gets hurt while it rushes at you.
  if (k === 'wisp') {
    m.until -= dt;
    if (m.mode === 'float') {
      moveToward(m, tgt.x, tgt.y, 50, dt);
      if (m.until <= 0) { m.mode = 'warn'; m.until = 0.6; }
    } else if (m.mode === 'warn') {
      m.x += (Math.random() - 0.5) * 3;
      if (m.until <= 0) { m.mode = 'dash'; m.until = 1.1; m.cx = Math.cos(a); m.cy = Math.sin(a); }
    } else {
      m.x += m.cx * 250 * dt; m.y += m.cy * 250 * dt;
      touchHero(m, tgt);
      if (m.until <= 0) { m.mode = 'float'; m.until = 2.4; }
    }
    if (m.x > 0 && m.x < W && m.y > 0 && m.y < H) keepIn(m);
    return true;
  }

  // 35: the pop bug runs at you, puffs up, then POPS. If you got away it is only confetti.
  if (k === 'popbug') {
    if (m.fuse === undefined) {
      moveToward(m, tgt.x, tgt.y, m.speed, dt);
      if (d < 90) m.fuse = 1.0;
      return true;
    }
    moveToward(m, tgt.x, tgt.y, 60, dt);     // it creeps closer while it puffs, so run away!
    m.fuse -= dt;
    if (m.fuse <= 0) {
      confetti4(m.x, m.y, 16);
      effects.push({ type: 'ring', x: m.x, y: m.y, r: 8, max: 62, life: 0.3, color: '#ffd84a' });
      beep(300, 0.12);
      if (heroNear(m, 62)) { hurtHero(1); toast('Pop! That one got you.'); }
      m.gone = true;
    }
    return true;
  }

  // 36: the trick chest just chases you (it hops, see the drawing)
  if (k === 'trickchest') return false;

  // 37: the nurse bee heals the monsters near it, so get it first
  if (k === 'nursebee') {
    var others = monsters.filter(function (o) { return o !== m && isFoe(o) && o.kind !== 'nursebee' && !o.bar && !o.tw; });
    m.healT = (m.healT === undefined ? 1 : m.healT) - dt;
    if (m.healT <= 0) {
      m.healT = 1.2;
      others.forEach(function (o) {
        if (dist(o, m) < 130 && o.hp < o.maxHp) {
          o.hp = Math.min(o.maxHp, o.hp + 1);
          poof(o.x, o.y, '#7fe87f', 4);
        }
      });
    }
    if (others.length) {
      var pal = others[0];
      others.forEach(function (o) { if (dist(o, m) < dist(pal, m)) pal = o; });
      m.orb = (m.orb || 0) + dt * 1.6;
      moveToward(m, pal.x + Math.cos(m.orb) * 55, pal.y + Math.sin(m.orb) * 55, m.speed, dt);
    } else if (d > 40) {
      moveToward(m, tgt.x, tgt.y, 60, dt);
    }
    keepIn(m);
    return true;
  }

  // 38: the shield crab turns slowly and walks sideways. Its shield is on the front.
  if (k === 'crab') {
    m.face += clamp4(angleDiff(a, m.face), -0.9 * dt, 0.9 * dt);
    var side = Math.floor(m.t / 3) % 2 ? 1 : -1;
    m.x += Math.cos(a + side * 1.3) * m.speed * dt;
    m.y += Math.sin(a + side * 1.3) * m.speed * dt;
    if (m.x > 0 && m.x < W && m.y > 0 && m.y < H) keepIn(m);
    touchHero(m, tgt);
    return true;
  }

  // 39: the bouncy jelly bounces round the arena like a ball
  if (k === 'jelly') {
    m.x += m.vx * dt; m.y += m.vy * dt;
    if ((m.x < m.r && m.vx < 0) || (m.x > W - m.r && m.vx > 0)) { m.vx = -m.vx; poof(m.x, m.y, '#ffb0ee', 4); }
    if ((m.y < m.r && m.vy < 0) || (m.y > H - m.r && m.vy > 0)) { m.vy = -m.vy; poof(m.x, m.y, '#ffb0ee', 4); }
    m.steer -= dt;
    if (m.steer <= 0) {
      // now and then it turns a little towards you
      m.steer = 2.5;
      var cur = Math.atan2(m.vy, m.vx);
      var nw = cur + clamp4(angleDiff(a, cur), -0.7, 0.7);
      m.vx = Math.cos(nw) * m.speed; m.vy = Math.sin(nw) * m.speed;
    }
    touchHero(m, tgt);
    return true;
  }

  // 40: the mole hides in one of three holes, pops up, throws a clod of dirt, then hides again
  if (k === 'mole') {
    m.until -= dt;
    if (m.mode === 'hide') {
      if (m.until <= 0) {
        m.at = (m.at + 1 + Math.floor(Math.random() * 2)) % 3;
        m.x = m.holes[m.at].x; m.y = m.holes[m.at].y;
        m.mode = 'peek'; m.until = 0.45;
      }
    } else if (m.mode === 'peek') {
      if (m.until <= 0) {
        m.mode = 'up'; m.until = 1.7;
        badShots.push({ x: m.x, y: m.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 7, color: '#8a6a3f' });
      }
    } else {
      touchHero(m, tgt);
      if (m.until <= 0) { m.mode = 'hide'; m.until = 1.3 + Math.random() * 0.8; poof(m.x, m.y, '#8a6a4a', 6); }
    }
    return true;
  }

  // 41: the snowball roller rolls in straight lines and gets bigger and bigger
  if (k === 'roller') {
    m.dirT -= dt;
    if (m.dirT <= 0) { m.dirT = 2.5; m.rvx = Math.cos(a); m.rvy = Math.sin(a); }
    var sp = 110 + (m.r - 12) * 3;
    m.x += m.rvx * sp * dt; m.y += m.rvy * sp * dt;
    m.r = Math.min(38, m.r + 4 * dt);
    m.dmg = m.r > 28 ? 2 : 1;
    if ((m.x < m.r && m.rvx < 0) || (m.x > W - m.r && m.rvx > 0)) { m.rvx = -m.rvx; crumble4(m); }
    if ((m.y < m.r && m.rvy < 0) || (m.y > H - m.r && m.rvy > 0)) { m.rvy = -m.rvy; crumble4(m); }
    touchHero(m, tgt);
    return true;
  }

  // 42: the magnet monster pulls you towards it, slowly. Coins too.
  if (k === 'magnetmon') {
    if (tgt === p && d < 460 && d > 45 && !(p.roll > 0) && !(p.dash > 0)) {
      p.x += (m.x - p.x) / d * 55 * dt;
      p.y += (m.y - p.y) / d * 55 * dt;
    }
    pickups.forEach(function (c) {
      var cd = dist(c, m);
      if (c.type === 'coin' && cd < 300 && cd > 4) { c.x += (m.x - c.x) / cd * 70 * dt; c.y += (m.y - c.y) / cd * 70 * dt; }
    });
    return false;
  }

  // 43: the mushroom puffs a cloud of spores. Stand in it and your controls swap round for a moment.
  if (k === 'shroom') {
    m.puff = (m.puff === undefined ? 2.5 : m.puff) - dt;
    if (m.puff <= 0 && d < 340) {
      m.puff = 5;
      clouds4.push({ x: m.x, y: m.y, r: 52, life: 3.2 });
      poof(m.x, m.y, '#d9a8ff', 8);
      tellOnce('shroom', 'Spores! In the purple cloud your left and right swap round!');
    }
    return false;
  }

  // 26: bear families. The mum stays with her cubs and is calm, until someone hits a cub.
  if (k === 'bearcub') {
    var mum = nearestKind4(m, 'bearmum');
    if (!mum) return false;        // no mum: the cub just comes to say hello (it is harmless)
    if (dist(m, mum) > 85) moveToward(m, mum.x, mum.y, m.speed, dt);
    else { m.x += Math.cos(m.t * 2 + m.x) * 20 * dt; m.y += Math.sin(m.t * 2 + m.y) * 20 * dt; }
    keepIn(m);
    return true;
  }
  if (k === 'bearmum' || k === 'bearking') {
    if (m.cross > 0) m.cross -= dt;
    m.speed = m.cross > 0 ? m.base * 1.8 : m.base;
    m.dmg = KINDS[k].dmg + (m.cross > 0 ? 1 : 0);
    if (m.cross > 0 || k === 'bearking') return false;      // cross: charge at the hero
    var cub = nearestKind4(m, 'bearcub');
    if (!cub) return false;
    if (dist(m, cub) > 70) moveToward(m, cub.x, cub.y, m.speed, dt);
    if (m.x > 0 && m.x < W && m.y > 0 && m.y < H) keepIn(m);
    touchHero(m, tgt);
    return true;
  }

  // 29: the great worm tunnels about under the ground, shakes the ground, then pops up
  if (k === 'giantworm') {
    var wp2 = m.hp < m.maxHp / 2;
    m.until -= dt;
    if (m.mode === 'under') {
      moveToward(m, tgt.x, tgt.y, wp2 ? 150 : 115, dt);
      if (m.until <= 0) { m.mode = 'warn'; m.until = wp2 ? 0.9 : 1.2; }
    } else if (m.mode === 'warn') {
      if (m.until <= 0) {
        m.mode = 'up'; m.until = wp2 ? 3 : 3.5;
        shake = Math.max(shake, 0.4);
        effects.push({ type: 'ring', x: m.x, y: m.y, r: 10, max: 120, life: 0.4, color: '#c98f6a' });
        poof(m.x, m.y, '#8a6a4a', 14);
        if (heroNear(m, m.r + 36)) hurtHero(2);
        var clods = wp2 ? 10 : 6;
        for (i = 0; i < clods; i++) {
          var ca = i * 6.283 / clods + Math.random() * 0.3;
          badShots.push({ x: m.x, y: m.y, vx: Math.cos(ca) * 150, vy: Math.sin(ca) * 150, r: 7, color: '#8a6a3f' });
        }
      }
    } else {
      touchHero(m, tgt);
      if (m.until <= 0) { m.mode = 'under'; m.until = wp2 ? 2 : 3; poof(m.x, m.y, '#8a6a4a', 8); }
    }
    keepIn(m);
    return true;
  }

  // 31: the cloud giant keeps his distance and throws lightning. Red rings show where it will land.
  if (k === 'cloudgiant') {
    var cp2 = m.hp < m.maxHp / 2;
    if (!m.p2 && cp2) { m.p2 = true; toast('The Cloud Giant is so sad that it is raining lightning!'); }
    if (d < 170) moveAway(m, tgt, m.speed * 1.6, dt);
    else if (d > 270) moveToward(m, tgt.x, tgt.y, m.speed, dt);
    keepIn(m);
    m.boltT = (m.boltT === undefined ? 2.5 : m.boltT) - dt;
    if (m.boltT <= 0) {
      m.boltT = cp2 ? 2.4 : 3.3;
      var n = cp2 ? 4 : 2;
      for (i = 0; i < n; i++) {
        var bx = tgt.x, by = tgt.y;
        if (i > 0) { bx += (Math.random() - 0.5) * 300; by += (Math.random() - 0.5) * 240; }
        bx = clamp4(bx, 40, W - 40); by = clamp4(by, 40, H - 40);
        if (dist({ x: bx, y: by }, m) > 110) hazards.push({ type: 'bolt', x: bx, y: by, t: 1.0, r: 34 });
      }
      tellOnce('cloudbolt', 'Lightning! Run out of the red rings!');
    }
    touchHero(m, tgt);
    return true;
  }

  // 32: the clockwork robot can only be hurt from behind. Its key runs down now and then.
  if (k === 'clockbot') {
    if (m.rundown > 0) {
      m.rundown -= dt;
      if (m.rundown <= 0) { m.run = 9; m.gearT = 2; }
      touchHero(m, tgt);
      return true;
    }
    m.run -= dt;
    if (m.run <= 0) {
      m.rundown = 3;
      toast('Its key ran down! Hit it from anywhere!');
      return true;
    }
    m.face += clamp4(angleDiff(a, m.face), -1.0 * dt, 1.0 * dt);
    if (d > 90) { m.x += Math.cos(m.face) * m.speed * dt; m.y += Math.sin(m.face) * m.speed * dt; }
    keepIn(m);
    m.gearT -= dt;
    if (m.gearT <= 0) {
      m.gearT = 3.6;
      for (i = -2; i <= 2; i++) {
        var ga = m.face + i * 0.3;
        badShots.push({ x: m.x, y: m.y, vx: Math.cos(ga) * 190, vy: Math.sin(ga) * 190, r: 8, color: '#b8b8c8' });
      }
    }
    touchHero(m, tgt);
    return true;
  }

  // 30: the twins. The sun twin dashes at you. The moon twin keeps away and shoots.
  if (k === 'twinsun') {
    if (!m.tw) return false;
    if (m.charge4 > 0) {
      m.charge4 -= dt;
      m.x += m.cx * 340 * dt; m.y += m.cy * 340 * dt;
      keepIn(m);
      touchHero(m, tgt);
      return true;
    }
    m.dashT = (m.dashT === undefined ? 2.5 : m.dashT) - dt;
    if (m.dashT <= 0) { m.dashT = 3.2; m.charge4 = 0.5; m.cx = Math.cos(a); m.cy = Math.sin(a); }
    return false;
  }
  if (k === 'twinmoon') {
    if (d < 170) moveAway(m, tgt, m.speed, dt);
    else if (d > 260) moveToward(m, tgt.x, tgt.y, m.speed, dt);
    keepIn(m);
    m.shootT = (m.shootT === undefined ? 2 : m.shootT) - dt;
    if (m.shootT <= 0) {
      m.shootT = 2.8;
      for (i = -1; i <= 1; i++) badShots.push({ x: m.x, y: m.y, vx: Math.cos(a + i * 0.3) * 210, vy: Math.sin(a + i * 0.3) * 210, r: 8, color: '#b8c4ff' });
    }
    touchHero(m, tgt);
    return true;
  }
  return false;
}

// The snowball breaks into bits when it hits a wall, and starts small again.
function crumble4(m) {
  poof(m.x, m.y, '#ffffff', 8);
  m.r = Math.max(12, m.r * 0.6);
}

// 26: a cross bear charges for a few seconds.
function makeCross4(kind) {
  monsters.forEach(function (o) {
    if (o.kind !== kind) return;
    if (!(o.cross > 0)) {
      effects.push({ type: 'ring', x: o.x, y: o.y, r: 8, max: 70, life: 0.35, color: '#ff6a3f' });
      tellOnce('cross' + kind, kind === 'bearmum' ? 'Oh no! Mama Bear is cross!' : 'The Bear King is cross too!');
    }
    o.cross = 6;
  });
}

// ---------- hits: shields, hiding and the shared heart bar ----------

var oldBeforeHurt4b = beforeHurt;
beforeHurt = function (m, amount, push) {
  var k = m.kind;
  if (OWN4.indexOf(k) < 0) return oldBeforeHurt4b(m, amount, push);
  var cool = m.scared4 > 0;    // a scared monster can always be hit
  if (k === 'wisp' && m.mode !== 'dash' && !cool) {
    effects.push({ type: 'ring', x: m.x, y: m.y, r: 4, max: m.r + 10, life: 0.2, color: '#dff6ff' });
    tellOnce('wisp', 'The wisp is too floaty! Hit it when it rushes at you.');
    return false;
  }
  if (k === 'mole' && m.mode === 'hide' && !cool) { tellOnce('mole', 'It is hiding. Wait for it to pop up!'); return false; }
  if (k === 'giantworm' && m.mode !== 'up' && !cool) { tellOnce('worm4', 'Wait for the worm to pop up!'); return false; }
  if (k === 'crab' && push > 0 && !(m.frozen > 0) && !cool) {
    var toHero = Math.atan2(p.y - m.y, p.x - m.x);
    if (Math.abs(angleDiff(toHero, m.face || 0)) < 1.3) {
      effects.push({ type: 'ring', x: m.x + Math.cos(m.face) * m.r, y: m.y + Math.sin(m.face) * m.r, r: 4, max: 24, life: 0.2, color: '#ffffff' });
      beep(500, 0.05);
      tellOnce('crab', 'Clang! The crab shield blocks the front. Hit it from the side!');
      return false;
    }
  }
  if (k === 'clockbot' && push > 0 && !(m.rundown > 0) && !(m.frozen > 0) && !cool) {
    var toMe = Math.atan2(p.y - m.y, p.x - m.x);
    if (Math.abs(angleDiff(toMe, m.face || 0)) < 1.9) {
      effects.push({ type: 'ring', x: m.x + Math.cos(m.face) * m.r, y: m.y + Math.sin(m.face) * m.r, r: 4, max: 30, life: 0.2, color: '#ffffff' });
      beep(420, 0.05);
      tellOnce('clock', 'Clank! Sneak round to its back, where the key is!');
      return false;
    }
  }
  if (m.tw) return hurtTwin4(m, amount, push);
  return oldBeforeHurt4b(m, amount, push);
};

// 30: the twins share one pool of hearts. Whichever twin you hit, the pool goes down.
function hurtTwin4(m, amount, push) {
  var tw = m.tw;
  if (tw.dying) return true;
  tw.hp -= Math.max(1, amount);
  if (m.kind === 'twinsun') tw.hitA = clock; else tw.hitB = clock;
  m.flash = 0.12;
  var a = Math.atan2(m.y - p.y, m.x - p.x);
  m.kx += Math.cos(a) * push * 0.4;
  m.ky += Math.sin(a) * push * 0.4;
  if (tw.hp <= 0) {
    tw.dying = true;
    tw.sun.hp = 1; tw.moon.hp = 1;
    return true;     // the normal hit does the rest
  }
  return false;
}

// Runs every frame for each pair of twins. Hit only one twin for too long and they heal each other.
function twinTick4(tw, dt) {
  var a = clock - tw.hitA < 3, b = clock - tw.hitB < 3;
  if (a !== b) tw.solo += dt; else tw.solo = Math.max(0, tw.solo - dt * 2);
  if (tw.solo > 4 && !tw.dying) {
    tw.hp = Math.min(tw.max, tw.hp + 5 * dt);
    if (!tw.told) { tw.told = true; toast('The twins heal each other! Hit BOTH of them!'); }
    if (Math.random() < dt * 4) poof(tw.hitA > tw.hitB ? tw.moon.x : tw.sun.x, tw.hitA > tw.hitB ? tw.moon.y : tw.sun.y, '#7fe87f', 3);
  }
}

// Called when a twin is made: make its partner and link them.
var oldAfterSpawn4b = afterSpawn;
afterSpawn = function (m) {
  oldAfterSpawn4b(m);
  if (m.kind !== 'twinsun' || m.tw) return;
  var moon = spawn('twinmoon');
  var mx = Math.ceil(60 * DIFFS[diff].tough);
  var tw = { hp: mx, max: mx, hitA: -99, hitB: -99, solo: 0, dying: false, told: false, sun: m, moon: moon };
  m.tw = tw; moon.tw = tw;
  m.hp = m.maxHp = 9999; moon.hp = moon.maxHp = 9999;
  m.bar = false; moon.bar = false;
};

// ---------- monsters beaten ----------

var oldMonsterDied4b = monsterDied;
monsterDied = function (m) {
  oldMonsterDied4b(m);
  var i;
  // 33: a split blob breaks into two smaller ones, twice
  if (m.kind === 'splitter' && (m.tier === undefined ? 2 : m.tier) > 0) {
    var tier = (m.tier === undefined ? 2 : m.tier) - 1;
    for (i = -1; i <= 1; i += 2) {
      var kid = spawn('splitter', m.x + i * 22, m.y);
      kid.tier = tier; kid.child = true;
      kid.r = tier === 1 ? 17 : 11;
      kid.hp = kid.maxHp = tier === 1 ? 3 : 2;
      kid.speed = m.speed * 1.2;
    }
  }
  // 36: the trick chest was full of treasure after all
  if (m.kind === 'trickchest') {
    for (i = 0; i < 12; i++) pickups.push({ type: 'coin', x: m.x + Math.random() * 60 - 30, y: m.y + Math.random() * 40 - 10 });
    if (Math.random() < 0.5) pickups.push({ type: 'gem', x: m.x, y: m.y + 10 });
  }
  // 30: when one twin falls, so does the other
  if (m.tw && m.tw.dying) {
    var other = m === m.tw.sun ? m.tw.moon : m.tw.sun;
    if (monsters.indexOf(other) >= 0) hurtMonster(other, 99, 0);
  }
  // 26: hitting the mum makes the king cross
  if (m.kind === 'bearmum') makeCross4('bearking');
};

var oldBeatMonster4b = beatMonster;
beatMonster = function (m) {
  oldBeatMonster4b(m);
  if (!p || inCamp || !isFoe(m)) return;
  var i;
  // 45: double coins for the monster of the day
  if (dayKind4() && m.kind === dayKind4() && !m.child) {
    var worth = { small: 1, mid: 2, big: 4, mini: 10 }[m.kind];
    if (worth === undefined) worth = 3;
    for (i = 0; i < Math.min(worth, 14); i++) pickups.push({ type: 'coin', x: m.x + Math.random() * 40 - 20, y: m.y + Math.random() * 40 - 20 });
    tellOnce('daydouble', 'The monster of the day! Double coins!');
  }
  // the new bosses give a prize
  if (BOSS4.indexOf(m.kind) >= 0) {
    ensure4b();
    for (i = 0; i < 8; i++) pickups.push({ type: 'coin', x: m.x + Math.random() * 60 - 30, y: m.y + Math.random() * 60 - 30 });
    if (m.kind !== 'twinmoon') pickups.push({ type: 'gem', x: m.x, y: m.y });
    p.r4b.bossWins[m.kind === 'twinmoon' ? 'twinsun' : m.kind] = true;
  }
};

// 26: when a cub or a mum is hit, the family gets cross.
var oldHurtMonster4b = hurtMonster;
hurtMonster = function (m, amount, push) {
  var hpBefore = m.hp;
  oldHurtMonster4b(m, amount, push);
  if (m.hp < hpBefore || monsters.indexOf(m) < 0) {
    if (m.kind === 'bearcub') makeCross4('bearmum');
    if (m.kind === 'bearmum') makeCross4('bearking');
  }
};

// ---------- see-through monsters ----------

var oldMonsterAlpha4b = monsterAlpha;
monsterAlpha = function (m) {
  if (m.kind === 'wisp' && !(m.scared4 > 0)) return m.mode === 'dash' || m.flash > 0 ? 1 : m.mode === 'warn' ? 0.7 : 0.4;
  if (m.kind === 'giantworm' && m.mode === 'under') return 0.3;
  return oldMonsterAlpha4b(m);
};

// ---------- 27: taming. Throw a treat at a small monster and it fights for you. ----------

var oldExtraKey4b = extraKey;
extraKey = function (code) {
  if (code === 'Period') { throwFood4(); return; }
  oldExtraKey4b(code);
};

// A touch button for treats (the other new keys have buttons too).
(function () {
  var more = document.getElementById('more');
  if (!more) return;
  var b = document.createElement('button');
  b.setAttribute('data-k', 'Period');
  b.textContent = 'Treat';
  b.addEventListener('click', function () { if (playing) extraKey('Period'); });
  more.appendChild(b);
})();

// The treat flies to the nearest small monster.
function throwFood4() {
  if (!fighting()) return;
  ensure4b();
  var r = p.r4b;
  if (tamed4.length + food4.length >= 3) { toast('You have three monster friends already!'); return; }
  if (!(r.treats > 0) && !(p.berries > 0)) { toast('No treats left. A magic berry works too!'); return; }
  var best = null;
  monsters.forEach(function (m) {
    var aimed = food4.some(function (f) { return f.target === m; });    // (a treat is already on its way)
    if (TAMEABLE4.indexOf(m.kind) >= 0 && !m.bar && !aimed && dist(m, p) < 380 && (!best || dist(m, p) < dist(best, p))) best = m;
  });
  if (!best) { toast('No small monster close enough for a treat.'); return; }
  if (r.treats > 0) r.treats -= 1; else p.berries -= 1;
  food4.push({ x: p.x, y: p.y, target: best, life: 3 });
  beep(660, 0.06);
  toast('Treat thrown! Treats left: ' + r.treats + '.');
}

// The monster likes you now. It leaves the fight and joins your side.
function tame4(m) {
  var at = monsters.indexOf(m);
  if (at < 0) return;
  monsters.splice(at, 1);
  m.tamed = true; m.scared4 = 0; m.hp = m.maxHp; m.wait = 0; m.frozen = 0; m.flash = 0;
  m.sleep4 = 0; m.bounce4 = 0; m.paint4 = 0; m.fuse = undefined; m.charm = 0;
  tamed4.push(m);
  ensure4b();
  p.r4b.zoo[m.kind] = (p.r4b.zoo[m.kind] || 0) + 1;
  bump('tame');
  for (var i = 0; i < 5; i++) effects.push({ type: 'bit', x: m.x, y: m.y, vx: (i - 2) * 30, vy: -60 - Math.random() * 40, life: 0.7, color: '#ff6a8f' });
  toast(lookName4(m.kind) + ' is your friend now! It will fight for you.');
}

// Flying treats and the friends' fighting.
function tickTamed4(dt) {
  food4 = food4.filter(function (f) {
    f.life -= dt;
    if (f.life <= 0 || monsters.indexOf(f.target) < 0) return false;
    var d = dist(f, f.target);
    if (d < f.target.r + 8) { tame4(f.target); return false; }
    f.x += (f.target.x - f.x) / d * 420 * dt;
    f.y += (f.target.y - f.y) / d * 420 * dt;
    return true;
  });
  tamed4.forEach(function (t) {
    t.wait = Math.max(0, t.wait - dt);
    t.t += dt;
    var prey = null;
    monsters.forEach(function (o) {
      var aimed = food4.some(function (f) { return f.target === o; });    // (a treat is on its way to that one)
      if (isFoe(o) && !aimed && dist(o, t) < 280 && (!prey || dist(o, t) < dist(prey, t))) prey = o;
    });
    if (prey) {
      moveToward(t, prey.x, prey.y, 140, dt);
      if (dist(t, prey) < t.r + prey.r + 6 && t.wait <= 0) { t.wait = 0.8; hurtMonster(prey, 1, 80); }
    } else if (dist(t, p) > 60) {
      moveToward(t, p.x - 30, p.y + 20, 150, dt);
    }
    keepIn(t);
  });
}

// ---------- 44: moods. The last monster left may get scared and run away. ----------

// Which monsters may get scared (not bosses, and not ones that are hiding tricks).
var SCARY4 = ['small', 'mid', 'slime', 'archer', 'spider', 'muncher', 'jelly', 'shroom', 'magnetmon', 'nursebee', 'crab', 'roller', 'splitter', 'bearcub', 'bearmum', 'popbug', 'trickchest'];

function moodOk4(m) {
  if (SCARY4.indexOf(m.kind) < 0 || m.bar || m.tw || m.charm > 0 || m.child) return false;
  if (place && (place.mini || place.race || place.arena || place.custom || place.quiet || place.nohit || place.tower || place.rush || place.tree || place.duel || place.team || place.boss4)) return false;
  // do not scare away the monster that a hunt quest is waiting for
  if (quest && quest.info.type === 'hunt' && !quest.done && m.kind === quest.info.kind) return false;
  return true;
}

function tickMood4(dt) {
  var r = p.r4b;
  if (SCARE_RATE <= 0 || queue.length || monsters.length !== 1 || !moodOk4(monsters[0])) { r.lastT = 0; return; }
  var m = monsters[0];
  r.lastT += dt;
  if (r.lastT > 2.5 && !m.moodDone) {
    m.moodDone = true;
    if (Math.random() < SCARE_RATE) {
      m.scared4 = 8;
      toast('The last monster is scared of you! It is running away.');
    }
  }
}

// ---------- the clock of this file ----------

// Mushroom spores swap your left and right. The swap happens by flipping the keys for one frame.
function flipControls4() {
  var pairs = [['KeyA', 'KeyD'], ['KeyW', 'KeyS'], ['ArrowLeft', 'ArrowRight'], ['ArrowUp', 'ArrowDown']];
  pairs.forEach(function (pr) {
    var t = keys[pr[0]]; keys[pr[0]] = keys[pr[1]]; keys[pr[1]] = t;
  });
  stick.x = -stick.x; stick.y = -stick.y;
}

var oldUpdate4b = update;
update = function (dt) {
  var flip = !!(p && p.r4b && p.r4b.flip > 0 && playing);
  if (flip) flipControls4();
  try {
    oldUpdate4b(dt);
  } finally {
    if (flip) flipControls4();
  }
  if (!p || !fighting()) return;
  ensure4b();
  var r = p.r4b;
  r.flip = Math.max(0, r.flip - dt);
  clouds4 = clouds4.filter(function (c) {
    c.life -= dt;
    if (heroNear(c, c.r)) {
      if (r.flip <= 0) toast('Wobbly! Your left and right are swapped!');
      r.flip = 2.2;
    }
    return c.life > 0;
  });
  tickTamed4(dt);
  tickMood4(dt);
  monsters.forEach(function (m) { if (m.tw && m.kind === 'twinsun') twinTick4(m.tw, dt); });
};

// ---------- drawing ----------

// Things on the floor: spores and your monster friends.
var oldDrawFloor4b = drawRound3aFloor;
drawRound3aFloor = function () {
  oldDrawFloor4b();
  var c = ctx;
  clouds4.forEach(function (cl) {
    c.globalAlpha = Math.min(0.55, cl.life * 0.4);
    c.fillStyle = '#c98cff';
    c.beginPath(); c.arc(cl.x, cl.y, cl.r, 0, 7); c.fill();
    c.fillStyle = '#ffe27a';
    for (var i = 0; i < 6; i++) {
      var sa = clock * 1.5 + i * 1.05;
      c.beginPath(); c.arc(cl.x + Math.cos(sa) * cl.r * 0.6, cl.y + Math.sin(sa) * cl.r * 0.6, 5, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  });
  tamed4.forEach(function (t) {
    drawMonster(t);
    drawHeart4(t.x, t.y - t.r - 14 + Math.sin(clock * 4 + t.x) * 2);
  });
};

// A tiny heart above a friend.
function drawHeart4(x, y) {
  var c = ctx;
  c.fillStyle = '#ff4a6e';
  c.beginPath(); c.arc(x - 4, y, 5, 0, 7); c.arc(x + 4, y, 5, 0, 7); c.fill();
  c.beginPath(); c.moveTo(x - 9, y + 2); c.lineTo(x, y + 12); c.lineTo(x + 9, y + 2); c.fill();
}

// On top of everything: treats, party hats, the twins' bar and the dizzy swirl.
var oldDrawTop4b = drawRound3aTop;
drawRound3aTop = function () {
  oldDrawTop4b();
  var c = ctx, day = dayKind4();
  food4.forEach(function (f) {
    c.fillStyle = '#e8334a'; c.beginPath(); c.arc(f.x, f.y, 6, 0, 7); c.fill();
    c.fillStyle = '#3fae5f'; c.fillRect(f.x - 1, f.y - 10, 3, 5);
  });
  monsters.forEach(function (m) {
    if (day && m.kind === day && isFoe(m) && !m.child) drawPartyHat4(m);
  });
  monsters.forEach(function (m) {
    if (!m.tw || m.kind !== 'twinsun') return;
    var tw = m.tw;
    c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(200, H - 26, 400, 14);
    c.fillStyle = '#f2b23a'; c.fillRect(200, H - 26, 200 * Math.max(0, tw.hp) / tw.max, 14);
    c.fillStyle = '#8f9fff'; c.fillRect(400, H - 26, 200 * Math.max(0, tw.hp) / tw.max, 14);
    c.fillStyle = '#fff'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Sun and Moon share one heart bar', W / 2, H - 32);
    c.textAlign = 'left';
  });
  if (p && p.r4b && p.r4b.flip > 0 && playing) {
    c.strokeStyle = '#c07fff'; c.lineWidth = 3;
    for (var i = 0; i < 3; i++) {
      var a = clock * 6 + i * 2.1;
      c.beginPath(); c.arc(p.x + Math.cos(a) * 16, p.y - 36 + Math.sin(a) * 5, 4, 0, 7); c.stroke();
    }
  }
};

// A little striped cone hat for the monster of the day.
function drawPartyHat4(m) {
  var c = ctx, x = m.x, y = m.y - m.r * 0.85 - 2;
  c.fillStyle = '#ff5fb0';
  c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x, y - 20); c.lineTo(x + 8, y); c.fill();
  c.fillStyle = '#ffd84a';
  c.beginPath(); c.moveTo(x - 4, y - 8); c.lineTo(x, y - 20); c.lineTo(x + 4, y - 8); c.fill();
  c.fillStyle = '#4ab8ff';
  c.beginPath(); c.arc(x, y - 21, 3, 0, 7); c.fill();
}

// Monsters that are drawn by hand: mole, trick chest, mushroom, tunnel worm and cloud giant.
var oldDrawSpecial4b = drawSpecial;
drawSpecial = function (m) {
  if (drawOwn4(m)) return true;
  return oldDrawSpecial4b(m);
};

function drawOwn4(m) {
  var c = ctx, x = m.x, y = m.y, r = m.r, k = m.kind, i;
  var body = m.flash > 0 ? '#ffffff' : m.frozen > 0 ? '#bfeaff' : m.look.color;
  if (k === 'mole') {
    (m.holes || []).forEach(function (h) {
      c.fillStyle = '#4a3420'; c.beginPath(); c.ellipse(h.x, h.y + 8, 21, 9, 0, 0, 7); c.fill();
      c.fillStyle = '#2a1c10'; c.beginPath(); c.ellipse(h.x, h.y + 8, 15, 6, 0, 0, 7); c.fill();
    });
    if (!m.holes || m.mode === 'hide') return true;
    var lift = m.mode === 'peek' ? 8 : 22;
    c.save();
    c.translate(x, y + 8 - lift);
    c.fillStyle = body; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.fillStyle = '#ffb0b0'; c.beginPath(); c.arc(0, 5, 6, 0, 7); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(-5, -3, 2.5, 0, 7); c.arc(5, -3, 2.5, 0, 7); c.fill();
    c.fillStyle = body;
    c.beginPath(); c.arc(-r * 0.9, r * 0.2, 5, 0, 7); c.arc(r * 0.9, r * 0.2, 5, 0, 7); c.fill();
    c.restore();
    smallBar(m);
    return true;
  }
  if (k === 'trickchest') {
    var hop = Math.abs(Math.sin(clock * 9 + m.t)) * 6;
    c.save();
    c.translate(x, y - hop);
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 18 + hop, 20, 5, 0, 0, 7); c.fill();
    c.fillStyle = body; c.fillRect(-16, -6, 32, 20);
    c.fillStyle = m.flash > 0 ? '#fff' : '#c98a3f'; c.fillRect(-16, -18, 32, 12);
    c.fillStyle = '#ffd84a'; c.fillRect(-3, -8, 6, 6);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-7, -13, 4, 0, 7); c.arc(7, -13, 4, 0, 7); c.fill();
    c.fillStyle = '#222'; c.fillRect(-8, -14, 2, 3); c.fillRect(6, -14, 2, 3);
    c.strokeStyle = '#5a3a1e'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-9, 14); c.lineTo(-9, 19 + hop); c.moveTo(9, 14); c.lineTo(9, 19 + hop); c.stroke();
    c.restore();
    smallBar(m);
    return true;
  }
  if (k === 'shroom') {
    c.save();
    c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, r * 0.9, r * 0.9, r * 0.3, 0, 0, 7); c.fill();
    c.fillStyle = m.flash > 0 ? '#fff' : '#f6ecd8'; c.fillRect(-r * 0.4, -2, r * 0.8, r * 0.95);
    c.fillStyle = body; c.beginPath(); c.arc(0, -2, r * 1.05, Math.PI, 0); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(-r * 0.5, -r * 0.55, 3, 0, 7); c.arc(r * 0.3, -r * 0.75, 4, 0, 7); c.arc(r * 0.65, -r * 0.3, 2.5, 0, 7); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(-r * 0.2, r * 0.25, 2, 0, 7); c.arc(r * 0.2, r * 0.25, 2, 0, 7); c.fill();
    c.restore();
    smallBar(m);
    return true;
  }
  if (k === 'giantworm') {
    c.save();
    c.translate(x, y);
    if (m.mode !== 'up') {
      var wob = m.mode === 'warn' ? Math.sin(clock * 40) * 4 : 0;
      c.fillStyle = 'rgba(90,60,30,0.5)'; c.beginPath(); c.ellipse(wob, 8, r * 1.1, r * 0.6, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(70,45,20,0.6)'; c.lineWidth = 4;
      c.beginPath(); c.ellipse(wob, 8, r * 0.6 + (clock * 24) % 14, r * 0.35 + (clock * 12) % 7, 0, 0, 7); c.stroke();
      if (m.mode === 'warn') {
        // the shadow grows and the red ring shrinks: it is about to pop!
        var left = Math.max(0, m.until);
        c.fillStyle = 'rgba(40,20,10,0.35)'; c.beginPath(); c.arc(0, 0, r + 36, 0, 7); c.fill();
        c.strokeStyle = 'rgba(220,30,30,0.9)'; c.lineWidth = 4;
        c.beginPath(); c.arc(0, 0, r + 36 + left * 24, 0, 7); c.stroke();
      }
    } else {
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(0, r * 0.8, r * 1.1, r * 0.4, 0, 0, 7); c.fill();
      c.fillStyle = body;
      roundBox(c, -r * 0.8, -r * 1.5, r * 1.6, r * 2.5, r * 0.7); c.fill();
      c.strokeStyle = 'rgba(100,60,40,0.5)'; c.lineWidth = 3;
      for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-r * 0.8, i * 14 - 12); c.lineTo(r * 0.8, i * 14 - 12); c.stroke(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-r * 0.3, -r * 0.8, 7, 0, 7); c.arc(r * 0.3, -r * 0.8, 7, 0, 7); c.fill();
      c.fillStyle = '#222'; c.beginPath(); c.arc(-r * 0.3, -r * 0.8, 3, 0, 7); c.arc(r * 0.3, -r * 0.8, 3, 0, 7); c.fill();
      c.fillStyle = '#7a2f2f'; c.beginPath(); c.arc(0, -r * 0.25, r * 0.3, 0, 3.14); c.fill();
    }
    c.restore();
    return true;
  }
  if (k === 'cloudgiant') {
    c.save();
    c.translate(x, y);
    var bob = Math.sin(clock * 2) * 3;
    c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(0, r * 1.1, r * 1.1, r * 0.3, 0, 0, 7); c.fill();
    c.fillStyle = m.flash > 0 ? '#fff' : (m.boltT !== undefined && m.boltT < 1 ? '#c8d0e0' : body);
    [[-26, 8, 22], [26, 8, 22], [-14, -14, 26], [14, -14, 26], [0, 4, 30], [0, 22, 22]].forEach(function (b) {
      c.beginPath(); c.arc(b[0] * r / 40, b[1] * r / 40 + bob, b[2] * r / 40, 0, 7); c.fill();
    });
    c.fillStyle = '#334'; c.beginPath(); c.arc(-9, -4 + bob, 4, 0, 7); c.arc(9, -4 + bob, 4, 0, 7); c.fill();
    c.strokeStyle = '#334'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-15, -12 + bob); c.lineTo(-5, -9 + bob); c.moveTo(15, -12 + bob); c.lineTo(5, -9 + bob); c.stroke();
    c.beginPath(); c.arc(0, 14 + bob, 7, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    c.fillStyle = '#7fb8ff'; c.beginPath(); c.arc(-13, 4 + bob, 2.5, 0, 7); c.fill();
    c.restore();
    return true;
  }
  return false;
}

// Extra bits on top of the round body of the new monsters. c is already moved to the monster.
var oldDrawExtras4b = drawExtras;
drawExtras = function (m, c) {
  oldDrawExtras4b(m, c);
  var r = m.r, k = m.kind, i;
  if (m.scared4 > 0) {
    c.fillStyle = '#7fd6ff';
    c.beginPath(); c.arc(r * 0.9, -r * 0.8 + Math.sin(clock * 10) * 2, 3, 0, 7); c.arc(-r * 0.9, -r * 0.6, 3, 0, 7); c.fill();
    c.font = 'bold 16px Trebuchet MS, sans-serif'; c.fillStyle = '#fff'; c.strokeStyle = '#335'; c.lineWidth = 3;
    c.strokeText('!', -3, -r - 4); c.fillText('!', -3, -r - 4);
  }
  if (OWN4.indexOf(k) < 0) return;
  if (k === 'splitter') {
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.ellipse(-r * 0.4, -r * 0.6, r * 0.25, r * 0.14, -0.5, 0, 7); c.fill();
    if ((m.tier === undefined ? 2 : m.tier) > 0) {
      c.strokeStyle = 'rgba(30,90,80,0.6)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, -r); c.lineTo(-r * 0.15, -r * 0.3); c.lineTo(r * 0.12, r * 0.2); c.lineTo(0, r); c.stroke();
    }
  }
  if (k === 'wisp') {
    c.fillStyle = m.look.color;
    for (i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * r * 0.5, r * 0.9 + Math.sin(clock * 7 + i) * 3, r * 0.25, 0, 7); c.fill(); }
    if (m.mode === 'warn' || m.mode === 'dash') {
      c.strokeStyle = '#ff4a4a'; c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, r + 4, 0, 7); c.stroke();
    }
  }
  if (k === 'popbug') {
    c.fillStyle = '#ffe27a';
    c.beginPath(); c.arc(-r * 0.4, -r * 0.9, 3, 0, 7); c.arc(r * 0.4, -r * 0.9, 3, 0, 7); c.fill();
    if (m.fuse !== undefined) {
      // it puffs up bigger and bigger
      var puff = 1 + (1 - m.fuse) * 1.8;
      c.fillStyle = Math.floor(clock * 12) % 2 ? 'rgba(255,120,200,0.7)' : 'rgba(255,230,120,0.7)';
      c.beginPath(); c.arc(0, 0, r * puff, 0, 7); c.fill();
      c.strokeStyle = 'rgba(220,30,30,0.7)'; c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, 62, 0, 7); c.stroke();
    }
  }
  if (k === 'nursebee') {
    c.fillStyle = '#fff';
    c.fillRect(-r * 0.12, r * 0.05, r * 0.24, r * 0.6);
    c.fillRect(-r * 0.3, r * 0.23, r * 0.6, r * 0.24);
    c.strokeStyle = 'rgba(80,220,120,' + (0.25 + 0.15 * Math.sin(clock * 4)) + ')'; c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, 130, 0, 7); c.stroke();
    c.strokeStyle = '#6a4a1a'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-r * 0.6, -r * 0.1); c.lineTo(-r * 0.6, r * 0.3); c.moveTo(r * 0.6, -r * 0.1); c.lineTo(r * 0.6, r * 0.3); c.stroke();
  }
  if (k === 'crab') {
    c.save();
    c.rotate(m.face || 0);
    c.strokeStyle = m.flash > 0 ? '#fff' : '#cfd6e6'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, r + 6, -1.2, 1.2); c.stroke();
    c.strokeStyle = '#6a7388'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, r + 10, -1.2, 1.2); c.stroke();
    c.restore();
    c.fillStyle = body4(m);
    c.beginPath(); c.arc(-r * 1.1, r * 0.3, 6, 0, 7); c.arc(r * 1.1, r * 0.3, 6, 0, 7); c.fill();
  }
  if (k === 'jelly') {
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.ellipse(-r * 0.45, -r * 0.6, r * 0.28, r * 0.15, -0.5, 0, 7); c.fill();
  }
  if (k === 'roller') {
    c.fillStyle = 'rgba(150,180,220,0.5)';
    c.beginPath(); c.arc(r * 0.45, r * 0.4, r * 0.28, 0, 7); c.arc(-r * 0.55, r * 0.3, r * 0.2, 0, 7); c.fill();
    c.strokeStyle = 'rgba(120,150,200,0.7)'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, r, 0.2, 2.4); c.stroke();
  }
  if (k === 'magnetmon') {
    c.strokeStyle = '#8f98a8'; c.lineWidth = 6; c.lineCap = 'butt';
    c.beginPath(); c.arc(0, -r * 1.05, r * 0.5, Math.PI, 0); c.stroke();
    c.fillStyle = '#d9482b'; c.fillRect(-r * 0.5 - 3, -r * 1.05, 6, 8);
    c.fillStyle = '#3f6fe0'; c.fillRect(r * 0.5 - 3, -r * 1.05, 6, 8);
  }
  if (k === 'bearmum' || k === 'bearking') {
    if (k === 'bearking') crown(c, r, '#ffd84a');
    else { c.fillStyle = '#ff7aa8'; c.beginPath(); c.arc(r * 0.55, -r * 0.95, 4, 0, 7); c.arc(r * 0.8, -r * 0.8, 3, 0, 7); c.fill(); }
  }
  if (k === 'bearcub') {
    c.fillStyle = '#e8c8a0'; c.beginPath(); c.arc(0, r * 0.3, r * 0.35, 0, 7); c.fill();
  }
  if ((k === 'bearmum' || k === 'bearking') && m.cross > 0) {
    c.strokeStyle = '#d00'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-r * 0.6, -r * 0.6); c.lineTo(-r * 0.15, -r * 0.4); c.stroke();
    c.beginPath(); c.moveTo(r * 0.6, -r * 0.6); c.lineTo(r * 0.15, -r * 0.4); c.stroke();
    c.strokeStyle = 'rgba(255,80,40,0.6)'; c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, r + 5 + Math.sin(clock * 12) * 2, 0, 7); c.stroke();
  }
  if (k === 'clockbot') {
    // the front plate and the key on its back
    c.save();
    c.rotate(m.face || 0);
    c.fillStyle = m.flash > 0 ? '#fff' : '#8f98a8';
    c.beginPath(); c.arc(0, 0, r + 4, -1.3, 1.3); c.lineTo(0, 0); c.fill();
    c.fillStyle = '#ffd84a';
    var turn = m.rundown > 0 ? 0 : clock * 5;
    c.translate(-r * 0.8, 0); c.rotate(turn);
    c.fillRect(-12, -3, 24, 6); c.beginPath(); c.arc(-12, 0, 6, 0, 7); c.arc(12, 0, 6, 0, 7); c.fill();
    c.restore();
    c.strokeStyle = '#6a5a3a'; c.lineWidth = 3;
    for (i = 0; i < 6; i++) { var ga = i * 1.05 + clock; c.beginPath(); c.moveTo(Math.cos(ga) * (r - 4), Math.sin(ga) * (r - 4)); c.lineTo(Math.cos(ga) * (r + 3), Math.sin(ga) * (r + 3)); c.stroke(); }
    if (m.rundown > 0) {
      c.font = 'bold 16px Trebuchet MS, sans-serif'; c.fillStyle = '#fff'; c.strokeStyle = '#335'; c.lineWidth = 3;
      c.strokeText('Zzz', r * 0.5, -r - 6); c.fillText('Zzz', r * 0.5, -r - 6);
    }
  }
  if (k === 'twinsun') {
    c.strokeStyle = '#ffb02b'; c.lineWidth = 4;
    for (i = 0; i < 8; i++) { var sa = i * 0.785 + clock * 1.5; c.beginPath(); c.moveTo(Math.cos(sa) * (r + 3), Math.sin(sa) * (r + 3)); c.lineTo(Math.cos(sa) * (r + 12), Math.sin(sa) * (r + 12)); c.stroke(); }
  }
  if (k === 'twinmoon') {
    c.fillStyle = m.flash > 0 ? '#fff' : '#6a78d8';
    c.beginPath(); c.arc(r * 0.35, -r * 0.2, r * 0.8, 0, 7); c.fill();
    c.fillStyle = m.flash > 0 ? '#fff' : m.look.color;
    c.beginPath(); c.arc(r * 0.05, -r * 0.2, r * 0.8, 0, 7); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(-r * 0.3, -r * 0.2, r * 0.11, 0, 7); c.arc(r * 0.2, -r * 0.2, r * 0.11, 0, 7); c.fill();
  }
};

function body4(m) { return m.flash > 0 ? '#ffffff' : m.look.color; }

// ---------- the Monster den: the zoo, the boss door and the monster book ----------

// A little card button with a title and a line of words.
function denCard4(title, help, fn) {
  var b = button(title, 'card', fn);
  b.appendChild(el('small', help));
  return b;
}

function denScreen4() {
  ensure4b();
  show([
    el('h2', 'Monster den'),
    row([
      denCard4('Monster zoo', 'Friends you made with treats.', zooScreen4),
      denCard4('Boss door', 'Fight the four new bosses again.', bossDoorScreen4),
      denCard4('Monster book', 'Every monster you have met.', function () { bookScreen(denScreen4); })
    ]),
    button('Back', 'big', hallScreen)
  ]);
}

// 28: the zoo shows every kind of monster you have tamed.
function zooScreen4() {
  ensure4b();
  var kinds = Object.keys(p.r4b.zoo).filter(function (k) { return p.r4b.zoo[k] > 0; });
  var parts = [el('h2', 'Monster zoo')];
  if (!kinds.length) {
    parts.push(el('p', 'Nobody lives here yet. In a fight, press the full stop key (or the Treat button) to throw a treat at a small monster. If it likes you, it moves in!'));
  } else {
    var cv = document.createElement('canvas');
    cv.width = 560; cv.height = 150;
    cv.style.borderRadius = '8px'; cv.style.maxWidth = '100%';
    var c = cv.getContext('2d');
    c.fillStyle = '#9fd68a'; c.fillRect(0, 0, 560, 150);
    c.fillStyle = '#7fbf6f'; c.fillRect(0, 108, 560, 42);
    c.strokeStyle = '#8a5a2b'; c.lineWidth = 4;
    for (var f = 0; f < 560; f += 28) { c.beginPath(); c.moveTo(f, 20); c.lineTo(f, 60); c.stroke(); }
    c.beginPath(); c.moveTo(0, 30); c.lineTo(560, 30); c.moveTo(0, 50); c.lineTo(560, 50); c.stroke();
    var shown = kinds.slice(0, 8);
    shown.forEach(function (k, i) {
      var look = SPECIAL_LOOKS[k] || (myth && myth[k]) || { color: '#cccccc' };
      var x = 40 + (i % 8) * 68, y = i % 2 ? 100 : 76, rr = Math.min(24, Math.max(12, KINDS[k] ? KINDS[k].r : 14));
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(x, y + rr * 0.9, rr * 0.9, rr * 0.3, 0, 0, 7); c.fill();
      c.fillStyle = look.color;
      if (look.ears) { c.beginPath(); c.moveTo(x - rr * 0.9, y - rr * 0.3); c.lineTo(x - rr * 0.8, y - rr * 1.35); c.lineTo(x - rr * 0.15, y - rr * 0.8); c.fill(); c.beginPath(); c.moveTo(x + rr * 0.9, y - rr * 0.3); c.lineTo(x + rr * 0.8, y - rr * 1.35); c.lineTo(x + rr * 0.15, y - rr * 0.8); c.fill(); }
      c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x - rr * 0.35, y - rr * 0.2, rr * 0.24, 0, 7); c.arc(x + rr * 0.35, y - rr * 0.2, rr * 0.24, 0, 7); c.fill();
      c.fillStyle = '#222'; c.beginPath(); c.arc(x - rr * 0.35, y - rr * 0.2, rr * 0.11, 0, 7); c.arc(x + rr * 0.35, y - rr * 0.2, rr * 0.11, 0, 7); c.fill();
      c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.arc(x, y + rr * 0.15, rr * 0.3, 0.2, 2.9); c.stroke();
      c.fillStyle = '#ff4a6e'; c.beginPath(); c.arc(x - 3, y - rr - 8, 3, 0, 7); c.arc(x + 3, y - rr - 8, 3, 0, 7); c.fill();
    });
    parts.push(el('p', 'You have made ' + kinds.length + ' kinds of monster friends.'));
    parts.push(cv);
    var list = el('div', '', 'row');
    kinds.forEach(function (k) {
      var b = el('button', lookName4(k) + ': ' + p.r4b.zoo[k], 'pick');
      var look = SPECIAL_LOOKS[k] || (myth && myth[k]) || { color: '#cccccc' };
      b.style.borderLeft = '14px solid ' + look.color;
      list.appendChild(b);
    });
    parts.push(list);
  }
  parts.push(button('Back', 'big', denScreen4));
  show(parts);
}

// The boss door: fight any of the four new bosses in a plain arena.
var BOSS_DOOR4 = [
  { kind: 'giantworm', name: 'Great Tunnel Worm', help: 'Shaky ground, then POP!', ground: '#8a6a3f' },
  { kind: 'twinsun', name: 'Sun and Moon Twins', help: 'Two bodies, one heart bar.', ground: '#4a4a7a', lightText: true },
  { kind: 'cloudgiant', name: 'Cloud Giant', help: 'Lightning with red rings.', ground: '#cfe2ff' },
  { kind: 'clockbot', name: 'Clockwork Robot', help: 'Only hurt from behind.', ground: '#d8c8a0' }
];

function bossDoorScreen4() {
  ensure4b();
  var cards = BOSS_DOOR4.map(function (b) {
    var won = p.r4b.bossWins[b.kind];
    return denCard4((won ? 'Beaten: ' : '') + b.name, b.help, function () { startBoss4(b); });
  });
  show([
    el('h2', 'Boss door'),
    el('p', 'The four new bosses are sad, not bad. Pick one to play with.'),
    row(cards),
    button('Back', 'big', denScreen4)
  ]);
}

function startBoss4(b) {
  startPlace({ id: 'boss4-' + b.kind, name: b.name, ground: b.ground, lightText: !!b.lightText, boss4: true, nostars: true,
    story: '', wave: {}, last: b.kind });
}

// The boss door has its own win screen (it does not count as a place).
var oldPlaceWinScreen4b = placeWinScreen;
placeWinScreen = function () {
  if (!place || !place.boss4) { oldPlaceWinScreen4b(); return; }
  var name = place.name;
  p.coins += 10;
  show([
    el('h2', name + ' is happy again!'),
    el('p', 'Prize: 10 coins.'),
    row([button('Play again', '', function () { startPlace(place); }), button('Back to camp', 'big', startCamp)])
  ]);
};

HALL_ITEMS.push({ name: 'Monster den', help: 'Zoo, boss door and monster book.', open: denScreen4 });
