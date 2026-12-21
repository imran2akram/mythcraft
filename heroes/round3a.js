// round3a.js: round 3, ideas 13 to 38 (Fighting and Monsters).
// New keys: B block, C hold to charge a big hit, V team attack, G ask your god for help.
// This file wraps some old functions the same way round2d.js does: it keeps the old
// function, then makes a new one that calls the old one and adds a bit more.
// Small hooks in other files: heroScreen (game.js), swingSword (game.js), draw (game.js),
// updateAllies (stuff.js), forgeScreen (camp.js).

// ---------- things this file remembers ----------

var SHOW_NUMBERS = true;    // idea 17: set this to false to switch the pop-up numbers off
var pendingClass = 'warrior';   // the hero type picked on the class screen (idea 25)
var nums3a = [];            // the pop-up damage numbers
var hitElem = '';           // the magic of the hit being dealt right now: fire, ice or bolt
var hitCrit = false;        // true while a lucky big hit is being dealt
var heroActing = 0;         // more than 0 while the hero is the one hitting things
var chargeMult = 1;         // how much bigger the next hit is (idea 14)
var streak = 0;             // monsters beaten in a row without being hit (idea 18)
var rocks = [];             // rocks lying on the ground (idea 20)
var peels = [];             // banana skins on the ground (idea 37)
var inks = [];              // ink blobs flying about (idea 31)
var splats = [];            // ink on the screen
var finish = null;          // the finishing move on a boss, or null (idea 22)
var godFx = null;           // the giant god hand, or null (idea 24)
var lastUsed = { id: '', cat: '', n: 0 };    // the last power you used (idea 32)
var comboMemo = { cat: '', id: '', t: -99 };     // the power before it (idea 23)
var told3a = {};            // hints that were already shown this game
var rageWas = false;
var CRIT_RATE = 1;      // 1 is normal. Set to 0 and there are no lucky hits (idea 15)
var ELITE_RATE = 1;     // 1 is normal. Set to 0 and no monster is ever an elite (idea 28)
var ARMOUR_RATE = 1;    // 1 is normal. Set to 0 and no armour is ever found (idea 26)

// ---------- the hero's new fields (and old saves that do not have them) ----------

// Called when a new hero is made.
var oldMoreHeroStuff = moreHeroStuff;
moreHeroStuff = function (h) {
  oldMoreHeroStuff(h);
  h.cls = '';
  h.elem = '';
  h.elems = {};
  h.armour = { boots: 0, chest: 0, helmet: 0 };
};

// Fills in the gaps. Old saves do not have these fields yet.
function ensure3a() {
  if (!p) return;
  if (p.cls === undefined) p.cls = '';
  if (p.elem === undefined) p.elem = '';
  if (!p.elems) p.elems = {};
  if (!p.armour) p.armour = { boots: 0, chest: 0, helmet: 0 };
  if (!p.block) p.block = 0;
  if (!p.blockCool) p.blockCool = 0;
  if (!p.charge) p.charge = 0;
  if (!p.teamCool) p.teamCool = 0;
  if (!p.slip) p.slip = 0;
}

// Forget everything from the last fight.
var oldClearArena = clearArena;
clearArena = function () {
  oldClearArena();
  nums3a = []; rocks = []; peels = []; inks = []; splats = [];
  finish = null; godFx = null; streak = 0; heroActing = 0; chargeMult = 1;
  hitElem = ''; hitCrit = false; rageWas = false;
  lastUsed = { id: '', cat: '', n: lastUsed.n };
  comboMemo = { cat: '', id: '', t: -99 };
  told3a = {};
  ensure3a();
  p.block = 0; p.blockCool = 0; p.charge = 0; p.teamCool = 0; p.godUsed = false; p.rock = false; p.slip = 0;
};

// ---------- 25: hero classes ----------

var CLASSES = {
  warrior:   { name: 'Warrior',   weapon: 'sword',   help: 'Starts with a sword and one extra heart.' },
  archer:    { name: 'Archer',    weapon: 'bow',     help: 'Starts with a bow. Runs a little faster.' },
  mage:      { name: 'Mage',      weapon: 'staff',   help: 'Starts with a magic staff. Powers get ready sooner.' },
  trickster: { name: 'Trickster', weapon: 'daggers', help: 'Starts with twin daggers. Can roll again very fast.' }
};

// The screen after the hero screen and before the god screen.
function classScreen() {
  var cards = Object.keys(CLASSES).map(function (id) {
    var c = CLASSES[id];
    var b = button(c.name, 'card', function () { pendingClass = id; godScreen(); });
    b.appendChild(el('small', c.help));
    return b;
  });
  show([
    el('h2', 'What kind of hero are you?'),
    el('p', 'Pick one. It is just for fun. You can still use any weapon later.'),
    row(cards)
  ]);
}

// The new game gets its class: a starting weapon and a small bonus.
var oldNewGame3a = newGame;
newGame = function () {
  oldNewGame3a();
  if (!p) return;
  ensure3a();
  var c = CLASSES[pendingClass] || CLASSES.warrior;
  p.cls = CLASSES[pendingClass] ? pendingClass : 'warrior';
  p.weapon = c.weapon;
  if (p.cls === 'warrior') p.maxHp += 1;
  p.hp = p.maxHp;
};

// ---------- small helpers ----------

// Is a fight going on right now (not camp, not a maze, not a secret room)?
function fighting() { return !!(p && arenaOn() && !rain); }

// A monster that is a real enemy (not a dummy, a decoy or a friendly one).
function isFoe(m) {
  return ['dummy', 'tagger', 'fake', 'friendly'].indexOf(m.kind) < 0;
}

// Says something once per level.
function tellOnce(id, text) {
  if (told3a[id]) return;
  told3a[id] = true;
  toast(text);
}

// The trickster can roll again very quickly.
var oldRoll = roll;
roll = function () {
  oldRoll();
  if (p && p.cls === 'trickster' && p.roll > 0) p.rollCool = 0.45;
};

// ---------- 13: block with the B key ----------

function blockNow() {
  if (!fighting()) return;
  ensure3a();
  if (p.block > 0 || p.blockCool > 0 || p.stone > 0) return;
  p.block = 0.7;
  p.blockCool = 1.1;
}

// Finds a monster or shot that is about to hit you. Gives back the nearest one, or null.
function nearThreat() {
  var best = null, far = 1e9;
  monsters.forEach(function (m) {
    if (m.dmg <= 0 || m.frozen > 0 || m.charm > 0 || !isFoe(m)) return;
    var d = dist(m, p) - m.r - heroSize();
    if (d < 30 && d < far) { best = m; far = d; }
  });
  badShots.forEach(function (s) {
    var d = dist(s, p) - s.r - heroSize();
    if (d < 30 && d < far) { best = s; far = d; }
  });
  return best;
}

// ---------- hurting the hero (13 block, 18 streak, 19 rage, 26 armour) ----------

var oldHurtHero = hurtHero;
hurtHero = function (amount) {
  if (!p) { oldHurtHero(amount); return; }
  ensure3a();
  var hp0 = p.hp;
  var open = p.hurt <= 0 && p.shield <= 0 && p.dash <= 0 && p.roll <= 0 && !(place && place.mini);
  if (open && p.block > 0) {
    var t = nearThreat();
    if (t) {
      var ta = Math.atan2(t.y - p.y, t.x - p.x);
      if (Math.abs(angleDiff(ta, p.facing)) < 1.3) {
        // CLANG: the hit bounces off your shield
        p.hurt = 0.35;
        effects.push({ type: 'ring', x: p.x + Math.cos(p.facing) * 24, y: p.y + Math.sin(p.facing) * 24, r: 4, max: 34, life: 0.25, color: '#ffffff' });
        beep(420, 0.06);
        shout(p, 'Clang!');
        if (t.kind) { t.kx += Math.cos(ta) * 260; t.ky += Math.sin(ta) * 260; }
        else { t.x = -999; t.y = -999; }
        return;
      }
    }
  }
  var chestTier = p.armour.chest;
  if (open && chestTier > 0 && Math.random() < 0.12 * chestTier) {
    p.hurt = 0.5;
    effects.push({ type: 'ring', x: p.x, y: p.y, r: 8, max: 44, life: 0.3, color: '#d9dde6' });
    shout(p, 'Armour!');
    return;
  }
  oldHurtHero(amount);
  if (p.hp < hp0) {
    streak = 0;
    if (p.armour.helmet > 0) p.hurt += 0.35 * p.armour.helmet;    // a helmet gives you a little longer to get away
  }
};

// Running speed: boots, the archer and rage make you a bit faster, charging makes you slower.
var oldMoveBonus = moveBonus;
moveBonus = function () {
  var s = oldMoveBonus();
  if (!p) return s;
  if (p.armour) s *= 1 + 0.07 * p.armour.boots;
  if (p.cls === 'archer') s *= 1.1;
  if (rageOn()) s *= 1.15;
  if (p.charge > 0.1) s *= 0.7;
  return s;
};

// ---------- 19: rage mode on your last heart ----------

function rageOn() {
  return !!(p && p.hp === 1 && p.maxHp >= 3 && fighting());
}

// ---------- 14, 15, 16: charged hits, lucky hits and magic ----------

// The magic the weapon has right now.
function effectiveElem() {
  if (p.elem) return p.elem;
  if (p.weapon === 'firesword') return 'fire';
  if (p.weapon === 'icewand') return 'ice';
  return '';
}

// Called from swingSword with the damage so far. Gives back the damage after the extras.
function swingBoost(h, dmg) {
  if (h !== p) return dmg;
  ensure3a();
  hitElem = effectiveElem();
  hitCrit = false;
  if (chargeMult > 1) {
    dmg = Math.round(dmg * chargeMult);
    effects.push({ type: 'ring', x: h.x, y: h.y, r: 10, max: 60 + chargeMult * 20, life: 0.3, color: '#ff8a2b' });
    shake = Math.max(shake, 0.12);
    chargeMult = 1;
  }
  if (rageOn()) dmg += 1;
  var lucky = p.skills ? p.skills.lucky || 0 : 0;
  if (Math.random() < Math.min(0.25, 0.1 + 0.03 * lucky) * CRIT_RATE) {
    dmg *= 2;
    hitCrit = true;
    shout(h, 'LUCKY HIT!');
  }
  return dmg;
}

// Which monsters hate which magic. This is data, so it is easy to change.
var WEAK_TO = {
  frost: 'fire', mummy: 'fire', spider: 'fire', ant: 'fire', hydra: 'fire', tiny: 'fire', icequeen: 'fire', candygiant: 'fire', parrot: 'fire',
  firebird: 'ice', bull: 'ice', lavaking: 'ice', slime: 'ice', stacker: 'ice', monkey: 'ice', sandking: 'ice',
  shielded: 'bolt', bomber: 'bolt', ghost: 'bolt', medusa: 'bolt', kraken: 'bolt', swooper: 'bolt', squid: 'bolt', swapper: 'bolt', ghostcaptain: 'bolt'
};
var ELEM_NAMES = { fire: 'Fire', ice: 'Ice', bolt: 'Lightning' };
var ELEM_COLOURS = { fire: '#ff8a2b', ice: '#9fe0ff', bolt: '#fff36a' };

// What the magic does to a monster after a hit.
function elemEffect(m, elem) {
  if (monsters.indexOf(m) < 0) return;
  var weak = WEAK_TO[m.kind] === elem;
  effects.push({ type: 'ring', x: m.x, y: m.y, r: 4, max: m.r + 16, life: 0.25, color: ELEM_COLOURS[elem] });
  if (elem === 'fire') m.burn = Math.max(m.burn || 0, weak ? 4 : 2.5);
  if (elem === 'ice') m.frozen = Math.max(m.frozen, m.bar ? 0.5 : weak ? 2.5 : 1.3);
  if (elem === 'bolt') {
    // the zap jumps to the nearest other monster
    var next = null;
    monsters.forEach(function (o) {
      if (o !== m && isFoe(o) && dist(o, m) < 140 && (!next || dist(o, m) < dist(next, m))) next = o;
    });
    if (next) {
      effects.push({ type: 'zap', x: next.x, y: next.y, life: 0.2 });
      var keep = hitElem;
      hitElem = '';
      hurtMonster(next, 1 + (weak ? 1 : 0), 60);
      hitElem = keep;
    }
  }
}

// Hits by the hero's shots count as the hero's hits, with the magic that was on them.
var oldMakeShot = makeShot;
makeShot = function (h, weapon, dmg) {
  var s = oldMakeShot(h, weapon, dmg);
  if (h === p || h === p2) { s.hero = true; s.elem = h === p ? hitElem : ''; s.crit = h === p && hitCrit; }
  return s;
};

var oldMoveShot = moveShot;
moveShot = function (s, dt) {
  if (!s.hero) return oldMoveShot(s, dt);
  hitElem = s.elem || ''; hitCrit = !!s.crit; heroActing += 1;
  var alive = oldMoveShot(s, dt);
  hitElem = ''; hitCrit = false; heroActing -= 1;
  return alive;
};

var oldDrawShot = drawShot;
drawShot = function (s) {
  if (s.rock) {
    ctx.fillStyle = '#8a8478'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#a8a294'; ctx.beginPath(); ctx.arc(s.x - 3, s.y - 3, s.r * 0.4, 0, 7); ctx.fill();
    return;
  }
  oldDrawShot(s);
  if (s.elem) {
    ctx.strokeStyle = ELEM_COLOURS[s.elem]; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 4, 0, 7); ctx.stroke();
  }
};

// Swinging the weapon: carrying a rock throws it, and the swing counts as the hero's hit.
var oldSwingSword = swingSword;
swingSword = function (h) {
  if (h === p && p.rock && p.swingCool <= 0 && p.stone <= 0 && fighting()) { throwRock(); return; }
  heroActing += 1;
  oldSwingSword(h);
  heroActing -= 1;
  hitElem = ''; hitCrit = false;
};

// ---------- 17: damage numbers, plus the weak spots and the finishing move ----------

var oldHurtMonster = hurtMonster;
hurtMonster = function (m, amount, push) {
  if (!p || monsters.indexOf(m) < 0) { oldHurtMonster(m, amount, push); return; }
  if (finish && finish.m === m) return;      // a boss that is being finished ignores everything else
  var elem = hitElem, crit = hitCrit, weak = false;
  if (elem && WEAK_TO[m.kind] === elem) {
    amount += Math.max(2, amount);
    weak = true;
    tellOnce('weak' + m.kind, m.look.name + ' hates ' + ELEM_NAMES[elem].toLowerCase() + '!');
  }
  if (m.kind === 'candygiant') {
    // the Candy Giant is only soft on its back
    if (Math.abs(angleDiff(Math.atan2(p.y - m.y, p.x - m.x), m.face || 0)) < 2) {
      amount = 1;
      tellOnce('back', 'Its front is hard. Hit its back!');
    } else { amount *= 2; weak = true; }
  }
  if (m.bar && amount < 500 && canFinish(m) && m.hp - Math.max(1, amount) <= 0) {
    startFinish(m);
    return;
  }
  var before = m.hp;
  oldHurtMonster(m, amount, push);
  if (m.hp < before) {
    var dealt = Math.min(before - m.hp, Math.max(1, amount));
    if (SHOW_NUMBERS) addNumber(m, dealt, crit, weak);
    if (elem && !(m.hp <= 0)) elemEffect(m, elem);
  }
};

// A number that floats up from a monster. Only the newest 24 are kept, so this stays cheap.
function addNumber(m, n, crit, weak) {
  if (nums3a.length >= 24) nums3a.shift();
  nums3a.push({ x: m.x + Math.random() * 16 - 8, y: m.y - m.r, t: 0.8, n: n, crit: crit, weak: weak });
}

// ---------- 22: the finishing move on a boss ----------

// Can this boss be finished with the tapping game right now?
function canFinish(m) {
  if (finish || m.fin || m.child || m.hp <= 0 || !isFoe(m)) return false;
  if (m.kind === 'sandking' && m.mode !== 'up') return false;
  if (m.kind === 'ghostcaptain' && m.mode === 'dodge') return false;
  return true;
}

// The boss is down to its last bit of health. Tap fast to finish it. It ends by itself.
function startFinish(m) {
  finish = { m: m, t: 2.6, taps: 0, need: 6 };
  m.hp = 1;
  m.flash = 0.2;
  m.frozen = 5;
  m.fin = true;
  shake = Math.max(shake, 0.3);
  beep(300, 0.15);
}

function endFinish(won) {
  var m = finish.m;
  finish = null;
  m.frozen = 0;
  if (won) {
    for (var i = 0; i < 12; i++) pickups.push({ type: 'coin', x: m.x + Math.random() * 60 - 30, y: m.y + Math.random() * 60 - 30 });
    p.gems += 1;
    effects.push({ type: 'ring', x: m.x, y: m.y, r: 10, max: 160, life: 0.5, color: '#ffd84a' });
    shout(p, 'FINISHER!');
    toast('FINISHER! Bonus: 12 coins and a gem!');
  }
  hurtMonster(m, 999, 0);
}

// Counts taps while a boss is being finished. A tap is a new press, not a held key.
window.addEventListener('keydown', function (e) {
  if (finish && playing && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) finish.taps += 1;
});
hitEl.addEventListener('pointerdown', function () { if (finish && playing) finish.taps += 1; });

// ---------- 20: rocks to pick up and throw ----------

function addRocks(n) {
  for (var i = 0; i < n; i++) {
    var s = freeSpot(110, 50);
    rocks.push({ x: s.x, y: s.y });
  }
}

function throwRock() {
  p.rock = false;
  p.swing = 0.2;
  p.swingCool = 0.4;
  var sp = 520;
  shots.push({ x: p.x, y: p.y, vx: Math.cos(p.facing) * sp, vy: Math.sin(p.facing) * sp, r: 11, dmg: 5 + (p.giant > 0 ? 2 : 0), rock: true, hero: true, elem: '', crit: false });
  shout(p, 'Take that!');
}

// The new keys: B block, V team attack, G god help. (C is held down, so it is read every frame.)
var oldExtraKey3a = extraKey;
extraKey = function (code) {
  if (code === 'KeyB') blockNow();
  else if (code === 'KeyV') teamAttack();
  else if (code === 'KeyG') godHelp();
  else oldExtraKey3a(code);
};

// ---------- 21: team attack with your friend (V) ----------

function teamAttack() {
  if (!fighting()) return;
  ensure3a();
  var mate = null;
  allies.forEach(function (a) { if (a.type === 'friend') mate = a; });
  if (!mate) { tellOnce('nomate', 'Take a friend from camp with you to team up!'); return; }
  if (p.teamCool > 0) { toast('Your team needs a little rest.'); return; }
  var target = null;
  monsters.forEach(function (m) { if (isFoe(m) && (!target || dist(m, p) < dist(target, p))) target = m; });
  if (!target) return;
  p.teamCool = 14;
  heroActing += 1;
  var a = Math.atan2(target.y - p.y, target.x - p.x);
  p.facing = a;
  p.dash = 0.22; p.dashDmg = 3;
  monsters.forEach(function (m) { m.dashed = false; });
  mate.x = target.x - Math.cos(a) * 40; mate.y = target.y - Math.sin(a) * 40;
  mate.swing = 0.3;
  poof(mate.x, mate.y, '#ffffff', 8);
  shout(p, 'TEAM ATTACK!');
  effects.push({ type: 'ring', x: target.x, y: target.y, r: 10, max: 130, life: 0.4, color: '#ff8fd8' });
  // a friend who is secretly a spy only pretends to help (the hero still dashes in)
  if (!mate.lazy) {
    monsters.slice().forEach(function (m) {
      if (isFoe(m) && dist(m, target) < 120 + m.r) hurtMonster(m, 4 + Math.floor(p.sword / 2), 400);
    });
  }
  shake = Math.max(shake, 0.25);
  heroActing -= 1;
}

// ---------- 24: your god parent helps once in each level (G) ----------

function godHelp() {
  if (!fighting() || !god) return;
  ensure3a();
  if (p.godUsed) { tellOnce('godused', god.name + ' already helped in this level.'); return; }
  if (!monsters.some(isFoe)) return;
  p.godUsed = true;
  godFx = { t: 1.5 };
  heroActing += 1;
  shake = 0.6;
  toast(god.name + ' helps you!');
  p.hp = Math.min(p.maxHp, p.hp + 2);
  monsters.slice().forEach(function (m) {
    if (!isFoe(m)) return;
    effects.push({ type: 'zap', x: m.x, y: m.y, life: 0.3 });
    m.frozen = Math.max(m.frozen, 1.5);
    hurtMonster(m, m.bar ? 6 : 7, 400);
  });
  heroActing -= 1;
}

// ---------- 23: power combos ----------

// Which kind of magic each power is. Powers not listed are "misc".
var POWER_CAT = {
  freeze: 'cold', slow: 'cold', wave: 'cold',
  fire: 'hot', meteor: 'hot',
  bolt: 'zap', storm: 'zap',
  quake: 'shake', tornado: 'shake'
};

var COMBO_NAMES = { 'cold+zap': 'SHATTER!', 'cold+hot': 'STEAM!', 'hot+zap': 'OVERLOAD!', 'hot+shake': 'LAVA QUAKE!', 'cold+shake': 'AVALANCHE!', 'shake+zap': 'THUNDERQUAKE!' };

var oldUsePower = usePower;
usePower = function (i) {
  if (!playing || !p) { oldUsePower(i); return; }
  ensure3a();
  var id = p.powers[i];
  var before = id ? p.cool[id] || 0 : 0;
  heroActing += 1;
  oldUsePower(i);
  heroActing -= 1;
  if (id && (p.cool[id] || 0) > before + 0.001) {
    if (p.cls === 'mage') p.cool[id] *= 0.8;
    noteCombo(id);
  }
};

function noteCombo(id) {
  var cat = POWER_CAT[id] || 'misc';
  lastUsed = { id: id, cat: cat, n: lastUsed.n + 1 };
  if (comboMemo.id && comboMemo.id !== id && clock - comboMemo.t < 3 && fighting()) {
    doCombo(comboMemo.cat, cat);
    comboMemo = { cat: '', id: '', t: -99 };
  } else {
    comboMemo = { cat: cat, id: id, t: clock };
  }
}

// Two different powers close together give a bonus.
function doCombo(a, b) {
  var key = [a, b].sort().join('+');
  var name = COMBO_NAMES[key];
  var foes = monsters.filter(isFoe);
  heroActing += 1;
  if (!name) {
    p.superM = Math.min(100, p.superM + 25);
    shout(p, 'POWER COMBO!');
    effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 90, life: 0.4, color: '#ffd84a' });
    heroActing -= 1;
    return;
  }
  shout(p, name);
  shake = Math.max(shake, 0.3);
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 260, life: 0.5, color: '#ffffff' });
  if (key === 'cold+zap') {
    // frozen monsters shatter
    var iced = foes.filter(function (m) { return m.frozen > 0; });
    if (!iced.length) iced = foes.slice(0, 3);
    iced.forEach(function (m) { effects.push({ type: 'zap', x: m.x, y: m.y, life: 0.25 }); hurtMonster(m, 6, 200); });
  } else if (key === 'cold+hot') {
    foes.forEach(function (m) { if (dist(m, p) < 240) m.frozen = Math.max(m.frozen, 1.5); });
  } else if (key === 'hot+zap' || key === 'hot+shake') {
    foes.forEach(function (m) { if (dist(m, p) < 230) { hurtMonster(m, 3, 150); m.burn = Math.max(m.burn || 0, 3); } });
  } else {
    foes.forEach(function (m) { if (dist(m, p) < 260) { hurtMonster(m, key === 'shake+zap' ? 4 : 3, 250); if (key === 'cold+shake') m.frozen = Math.max(m.frozen, 1); } });
  }
  heroActing -= 1;
}

// ---------- 26: armour ----------

var ARMOUR_SLOTS = ['boots', 'chest', 'helmet'];
var ARMOUR_NAMES = { boots: 'Boots', chest: 'Chest Plate', helmet: 'Helmet' };
var ARMOUR_TIERS = ['', 'Leather ', 'Iron '];
var ARMOUR_HELP = { boots: 'run faster', chest: 'sometimes blocks a hit', helmet: 'longer safe time after a hit' };

function armourName(slot) {
  var t = p.armour[slot];
  return t ? ARMOUR_TIERS[t] + ARMOUR_NAMES[slot] : 'no ' + ARMOUR_NAMES[slot].toLowerCase();
}

// A new piece (or a better one) is found. It is worn straight away.
function dropArmour() {
  ensure3a();
  var open = ARMOUR_SLOTS.filter(function (s) { return p.armour[s] < 2; });
  if (!open.length) return false;
  var low = Math.min.apply(null, open.map(function (s) { return p.armour[s]; }));
  var slots = open.filter(function (s) { return p.armour[s] === low; });
  var slot = slots[Math.floor(Math.random() * slots.length)];
  p.armour[slot] += 1;
  toast('You found ' + armourName(slot) + '! You put it on.');
  return true;
}

var oldOpenChest = openChest;
openChest = function (ch) {
  oldOpenChest(ch);
  if (Math.random() < 0.3 * ARMOUR_RATE) dropArmour();
};

function armourText() {
  var c = p.cls && CLASSES[p.cls] ? CLASSES[p.cls].name : 'Hero';
  return 'Type: ' + c + '. Wearing: ' + armourName('boots') + ', ' + armourName('chest') + ', ' + armourName('helmet') + '.';
}

// The pause menu shows the hero type and the armour.
var oldOpenPause = openPause;
openPause = function () {
  oldOpenPause();
  if (!p) return;
  ensure3a();
  var line = el('p', armourText());
  line.style.fontSize = '14px'; line.style.color = '#ffd84a';
  screenEl.insertBefore(line, screenEl.children[2] || null);
};

// ---------- beating monsters: the streak, elites and armour from bosses ----------

var BOSS_KINDS = ['lavaking', 'icequeen', 'sandking', 'candygiant', 'ghostcaptain'];

var oldBeatMonster3a = beatMonster;
beatMonster = function (m) {
  oldBeatMonster3a(m);
  if (!p || inCamp || !isFoe(m)) return;
  ensure3a();
  streak += 1;
  if (streak >= 3 && streak % 3 === 0) {
    var extra = Math.min(10, streak);
    for (var i = 0; i < extra; i++) pickups.push({ type: 'coin', x: m.x + Math.random() * 50 - 25, y: m.y + Math.random() * 50 - 25 });
    toast('Streak x' + streak + '! Bonus coins!');
  }
  if (m.elite) for (var j = 0; j < 4; j++) pickups.push({ type: 'coin', x: m.x + Math.random() * 40 - 20, y: m.y + Math.random() * 40 - 20 });
  if (BOSS_KINDS.indexOf(m.kind) >= 0) {
    for (var k = 0; k < 12; k++) pickups.push({ type: 'coin', x: m.x + Math.random() * 60 - 30, y: m.y + Math.random() * 60 - 30 });
    pickups.push({ type: 'gem', x: m.x, y: m.y });
  }
  if (m.bar && !m.child && Math.random() < (m.kind === 'mini' || m.kind === 'kraken' ? 0.4 : 1) * ARMOUR_RATE) dropArmour();
};

// ---------- 28: glowing elite monsters ----------

var ELITE_KINDS = ['small', 'mid', 'big', 'bull', 'frost', 'rocker', 'shielded', 'spider', 'muncher', 'sleepy', 'slime', 'archer'];
var ELITE_PERKS = ['fast', 'strong', 'tough'];

// Every monster gets one chance to be an elite, the first time the clock sees it.
// (Doing it here and not in spawn keeps monsters that are made on purpose plain.)
function rollElite(m) {
  m.rolled = true;
  if (ELITE_KINDS.indexOf(m.kind) < 0 || m.child || m.elite) return;
  if (!place && level < 1) return;                 // level 1 stays gentle
  if (place && (place.mini || place.race)) return;
  if (Math.random() > 0.07 * ELITE_RATE) return;
  m.elite = ELITE_PERKS[Math.floor(Math.random() * ELITE_PERKS.length)];
  if (m.elite === 'fast') m.speed *= 1.5;
  if (m.elite === 'strong') m.dmg += 1;
  if (m.elite === 'tough') { m.hp *= 2; m.maxHp = m.hp; }
}

// ---------- the new monsters (29 to 38) and the five new bosses (27) ----------

KINDS.baby        = { r: 9, hp: 2, speed: 125, dmg: 0 };
KINDS.swooper     = { r: 13, hp: 4, speed: 150, dmg: 1 };
KINDS.squid       = { r: 15, hp: 5, speed: 70, dmg: 0 };
KINDS.parrot      = { r: 15, hp: 7, speed: 85, dmg: 1 };
KINDS.stacker     = { r: 12, hp: 3, speed: 85, dmg: 1 };
KINDS.swapper     = { r: 14, hp: 5, speed: 80, dmg: 1 };
KINDS.monkey      = { r: 14, hp: 5, speed: 95, dmg: 1 };
KINDS.friendly    = { r: 16, hp: 5, speed: 55, dmg: 0 };
KINDS.lavaking    = { r: 40, hp: 48, speed: 45, dmg: 2, bar: true };
KINDS.icequeen    = { r: 34, hp: 42, speed: 55, dmg: 1, bar: true };
KINDS.sandking    = { r: 36, hp: 50, speed: 130, dmg: 1, bar: true };
KINDS.candygiant  = { r: 42, hp: 46, speed: 55, dmg: 2, bar: true };
KINDS.ghostcaptain = { r: 32, hp: 44, speed: 60, dmg: 1, bar: true };

SPECIAL_LOOKS.baby        = { name: 'Teeny Weeny', color: '#ffb5a0' };
SPECIAL_LOOKS.swooper     = { name: 'Swooping Bat', color: '#6a4f9a', wings: true, ears: true };
SPECIAL_LOOKS.squid       = { name: 'Ink Squid', color: '#7a4fb0' };
SPECIAL_LOOKS.parrot      = { name: 'Power Parrot', color: '#3fbf7f' };
SPECIAL_LOOKS.stacker     = { name: 'Stack Monster', color: '#e0a040' };
SPECIAL_LOOKS.swapper     = { name: 'Switcheroo', color: '#3fb0c0', oneEye: true };
SPECIAL_LOOKS.monkey      = { name: 'Banana Monkey', color: '#a8703a', ears: true };
SPECIAL_LOOKS.friendly    = { name: 'Shy Friend', color: '#ffd0e8', ears: true };
SPECIAL_LOOKS.lavaking    = { name: 'The Lava King', color: '#d9482b', horns: true };
SPECIAL_LOOKS.icequeen    = { name: 'The Ice Queen', color: '#9fe0ff', ears: true };
SPECIAL_LOOKS.sandking    = { name: 'The Sand Worm King', color: '#d9b45a', tail: true };
SPECIAL_LOOKS.candygiant  = { name: 'The Candy Giant', color: '#ff8fc8' };
SPECIAL_LOOKS.ghostcaptain = { name: 'The Ghost Captain', color: '#dfe6f5' };

var OWN_KINDS = ['baby', 'swooper', 'squid', 'parrot', 'stacker', 'swapper', 'monkey', 'friendly'].concat(BOSS_KINDS);

// The new monsters do their tricks here.
var oldSpecial = special;
special = function (m, dt, tgt) {
  if (OWN_KINDS.indexOf(m.kind) < 0) return oldSpecial(m, dt, tgt);
  m.t += dt;
  return special3a(m, dt, tgt, Math.atan2(tgt.y - m.y, tgt.x - m.x));
};

// Gives back true if the monster has done all its own moving (same rule as special).
function special3a(m, dt, tgt, a) {
  var k = m.kind, d = dist(m, tgt), i;
  if (!m.init) {
    m.init = true;
    m.face = a;
    m.seen = lastUsed.n;
    m.calm = 0;
    if (!(m.scared > 0)) m.scared = 0;    // (a friendly one may have been scared before its first move)
    m.tower = 1;
    m.dodges = 0;
    m.mode = k === 'sandking' ? 'under' : '';
    m.until = k === 'sandking' ? 3 : 0;
    if (k === 'friendly') tellOnce('friendly', 'A shy monster! Leave it alone and it may give you a gift.');
  }

  // 29: babies cry and run away. They are harmless. They go home after a while.
  if (k === 'baby') {
    m.cry = d < 170;
    if (m.t > 12) m.leaving = true;
    if (m.leaving) {
      m.x += (m.x < W / 2 ? -1 : 1) * 150 * dt;
      if (m.x < -30 || m.x > W + 30) m.gone = true;
      return true;
    }
    if (m.cry) moveAway(m, tgt, m.speed, dt);
    else { m.x += Math.cos(m.t * 1.7 + m.cx) * 25 * dt; m.y += Math.sin(m.t * 1.3) * 25 * dt; }
    keepIn(m);
    return true;
  }

  // 30: a flyer that circles, then swoops at you in a straight line
  if (k === 'swooper') {
    if (!m.st) { m.st = 'orbit'; m.until = 1.5 + Math.random() * 1.5; m.ang = Math.random() * 6.3; }
    m.until -= dt;
    if (m.st === 'orbit') {
      m.ang += dt * 1.6;
      moveToward(m, tgt.x + Math.cos(m.ang) * 170, tgt.y + Math.sin(m.ang) * 170, 210, dt);
      if (m.until <= 0) { m.st = 'aim'; m.until = 0.6; }
    } else if (m.st === 'aim') {
      m.da = a;
      if (m.until <= 0) { m.st = 'dive'; m.until = 0.8; }
    } else {
      m.x += Math.cos(m.da) * 440 * dt;
      m.y += Math.sin(m.da) * 440 * dt;
      touchHero(m, tgt);
      if (m.until <= 0 || m.x < 5 || m.x > W - 5 || m.y < 5 || m.y > H - 5) { m.st = 'orbit'; m.until = 1.5 + Math.random() * 1.5; }
    }
    keepIn(m);
    return true;
  }

  // 31: the squid keeps its distance and squirts ink at you
  if (k === 'squid') {
    if (d < 190) moveAway(m, tgt, m.speed, dt);
    else if (d > 300) moveToward(m, tgt.x, tgt.y, m.speed, dt);
    m.inkT = (m.inkT === undefined ? 2.5 : m.inkT) - dt;
    if (m.inkT <= 0 && d < 450 && p.invis <= 0 && !tgt.kind) {
      m.inkT = 5.5;
      inks.push({ x: m.x, y: m.y, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, life: 2.5 });
    }
    keepIn(m);
    return true;
  }

  // 32: the parrot copies the last power you used
  if (k === 'parrot') {
    if (m.wardT > 0) m.wardT -= dt;
    m.sayT = Math.max(0, (m.sayT || 0) - dt);
    if (d < 130) moveAway(m, tgt, m.speed, dt);
    else if (d > 230) moveToward(m, tgt.x, tgt.y, m.speed, dt);
    if (lastUsed.n !== m.seen) {
      m.seen = lastUsed.n;
      if (m.wait <= 0 && !tgt.kind) { m.wait = 2; copyPower(m); }
    }
    keepIn(m);
    touchHero(m, tgt);
    return true;
  }

  // 33: stackers climb onto each other to make a tower
  if (k === 'stacker') {
    if (m.gone) return true;
    var base = KINDS.stacker.speed;
    m.speed = base * (1 - 0.13 * (m.tower - 1));
    if (!m.noStack && m.tower < 3) {
      var mate = null;
      monsters.forEach(function (o) {
        if (o !== m && o.kind === 'stacker' && !o.gone && !o.noStack && o.tower + m.tower <= 3 && (!mate || dist(o, m) < dist(mate, m))) mate = o;
      });
      if (mate) {
        if (dist(mate, m) < m.r + mate.r + 12) {
          if (monsters.indexOf(m) < monsters.indexOf(mate)) {
            mate.gone = true;
            m.tower += mate.tower;
            m.hp += mate.hp; m.maxHp += mate.maxHp;
            m.r = 12 + 5 * (m.tower - 1);
            m.dmg = m.tower >= 3 ? 2 : 1;
            poof(m.x, m.y - m.r, '#e0a040', 8);
            tellOnce('stack', 'They stacked up into a tower!');
          }
        } else if (d > 160) {
          moveToward(m, mate.x, mate.y, m.speed, dt);
          touchHero(m, tgt);
          return true;
        }
      }
    }
    return false;    // otherwise it chases you like a normal monster
  }

  // 36: the swapper swaps places with you
  if (k === 'swapper') {
    m.swapT = (m.swapT === undefined ? 3 + Math.random() * 2 : m.swapT) - dt;
    m.warn = m.swapT < 0.7 && m.swapT > 0;
    if (m.swapT <= 0) {
      var safe = m.x > 25 && m.x < W - 25 && m.y > 25 && m.y < H - 25 && d > 90 && !tgt.kind && p.stone <= 0 &&
        !hazards.some(function (h) { return (h.type === 'lava' || h.type === 'hole') && dist(h, m) < h.r + 20; });
      if (safe) {
        var sx = m.x, sy = m.y;
        poof(p.x, p.y, '#3fb0c0', 8);
        m.x = p.x; m.y = p.y;
        p.x = sx; p.y = sy; p.vx = 0; p.vy = 0;
        poof(p.x, p.y, '#3fb0c0', 8);
        tellOnce('swap', 'Whoa! You swapped places!');
        m.swapT = 5;
      } else m.swapT = 1;
    }
    return false;
  }

  // 37: the monkey runs round you and drops banana skins
  if (k === 'monkey') {
    m.peelT = (m.peelT === undefined ? 2 : m.peelT) - dt;
    if (m.peelT <= 0 && m.x > 20 && m.x < W - 20 && m.y > 20 && m.y < H - 20) {
      m.peelT = 3.2;
      if (peels.length < 8) peels.push({ x: m.x, y: m.y, life: 14 });
    }
    if (d < 200) {
      // run in a circle round the hero
      m.x += Math.cos(a + 1.57) * m.speed * dt - Math.cos(a) * m.speed * 0.2 * dt;
      m.y += Math.sin(a + 1.57) * m.speed * dt - Math.sin(a) * m.speed * 0.2 * dt;
    } else moveToward(m, tgt.x, tgt.y, m.speed, dt);
    keepIn(m);
    touchHero(m, tgt);
    return true;
  }

  // 38: the shy friend gives you a gift if you leave it alone
  if (k === 'friendly') {
    if (m.leaving) {
      m.x += (m.x < W / 2 ? -1 : 1) * 110 * dt;
      if (m.x < -30 || m.x > W + 30) m.gone = true;
      return true;
    }
    if (m.scared > 0) {
      m.scared -= dt;
      moveAway(m, tgt, 150, dt);
      keepIn(m);
      if (m.scared <= 0) m.leaving = true;
      return true;
    }
    if (m.wx === undefined || dist(m, { x: m.wx, y: m.wy }) < 12) {
      // it wanders about near you, so you can see it is shy and calm
      m.wx = Math.max(60, Math.min(W - 60, tgt.x + Math.random() * 300 - 150));
      m.wy = Math.max(60, Math.min(H - 60, tgt.y + Math.random() * 300 - 150));
    }
    moveToward(m, m.wx, m.wy, 40, dt);
    if (d < 260) m.calm += dt;
    if (m.calm >= 5) { giveGift(m); m.leaving = true; }
    if (m.t > 18) m.leaving = true;
    return true;
  }

  return bossMoves(m, dt, tgt, a, d);
}

// A thank-you gift from a friendly monster.
function giveGift(m) {
  var roll = Math.random(), i;
  if (roll < 0.4) for (i = 0; i < 8; i++) pickups.push({ type: 'coin', x: m.x + Math.random() * 40 - 20, y: m.y + Math.random() * 40 - 20 });
  else if (roll < 0.65) pickups.push({ type: 'gem', x: m.x, y: m.y });
  else if (roll < 0.85) { pickups.push({ x: m.x, y: m.y }); pickups.push({ x: m.x + 18, y: m.y }); }
  else pickups.push({ type: 'berry', x: m.x, y: m.y });
  effects.push({ type: 'ring', x: m.x, y: m.y, r: 6, max: 50, life: 0.4, color: '#ffb0d0' });
  toast('The shy friend left you a gift!');
}

// Friendly monsters can not be hurt. If you hit one on purpose, it gets scared and leaves.
// The parrot's shield, the sand worm under the sand and the ghost captain's dodge part
// can not be hurt either.
var oldBeforeHurt = beforeHurt;
beforeHurt = function (m, amount, push) {
  var k = m.kind;
  if (k === 'friendly') {
    if (heroActing > 0 && !m.leaving && !(m.scared > 0)) { m.scared = 2.5; tellOnce('scared', 'Oh no! You scared it away.'); }
    return false;
  }
  if (m.wardT > 0) {
    effects.push({ type: 'ring', x: m.x, y: m.y, r: 4, max: m.r + 10, life: 0.2, color: '#8fd3f4' });
    return false;
  }
  if (k === 'sandking' && m.mode !== 'up') { tellOnce('sand', 'Wait for it to pop up!'); return false; }
  if (k === 'ghostcaptain' && m.mode === 'dodge') { tellOnce('dodge', 'Just dodge the cannonballs!'); return false; }
  return oldBeforeHurt(m, amount, push);
};

// The parrot copies your power in its own way.
function copyPower(m) {
  var cat = lastUsed.cat, i;
  m.say = 'Copy! ' + powerName(lastUsed.id);
  m.sayT = 1.4;
  if (cat === 'cold') {
    var a = Math.atan2(p.y - m.y, p.x - m.x);
    for (i = -1; i <= 1; i++) badShots.push({ x: m.x, y: m.y, vx: Math.cos(a + i * 0.3) * 200, vy: Math.sin(a + i * 0.3) * 200, r: 8, color: '#bfeaff' });
  } else if (cat === 'zap') hazards.push({ type: 'bolt', x: p.x, y: p.y, t: 1, r: 34 });
  else if (cat === 'hot' || cat === 'shake') hazards.push({ type: 'rockfall', x: p.x, y: p.y, t: 1.1, r: 36 });
  else m.wardT = 2;
}

// 27: the five bosses. Each one has its own simple trick. Same rule as special().
function bossMoves(m, dt, tgt, a, d) {
  var k = m.kind, i;

  // The Lava King stamps. The fire pools pop up round him, so move away!
  if (k === 'lavaking') {
    if (!m.p2 && m.hp < m.maxHp / 2) { m.p2 = true; m.speed *= 1.4; toast('The Lava King is so cross his crown is glowing!'); }
    if (m.warn > 0) {
      m.warn -= dt;
      if (m.warn <= 0) {
        shake = Math.max(shake, 0.4);
        effects.push({ type: 'ring', x: m.x, y: m.y, r: 10, max: 150, life: 0.4, color: '#ff8a2b' });
        for (i = 0; i < 6; i++) {
          var fa = i * 1.05 + Math.random() * 0.4;
          hazards.push({ type: 'fire', x: m.x + Math.cos(fa) * (80 + i % 2 * 35), y: m.y + Math.sin(fa) * (80 + i % 2 * 35), r: 15, life: 3 });
        }
      }
      touchHero(m, tgt);
      return true;
    }
    m.stomp = (m.stomp === undefined ? 3 : m.stomp) - dt;
    if (m.stomp <= 0) { m.stomp = m.p2 ? 3.2 : 4.5; m.warn = 0.8; }
    return false;
  }

  // The Ice Queen throws ice and blinks to a new spot
  if (k === 'icequeen') {
    m.shootT = (m.shootT === undefined ? 2 : m.shootT) - dt;
    m.blinkT = (m.blinkT === undefined ? 7 : m.blinkT) - dt;
    if (d < 150) moveAway(m, tgt, m.speed, dt);
    else if (d > 260) moveToward(m, tgt.x, tgt.y, m.speed, dt);
    if (m.shootT <= 0) {
      m.shootT = 2.6;
      for (i = -1; i <= 1; i++) {
        badShots.push({ x: m.x, y: m.y, vx: Math.cos(a + i * 0.35) * 210, vy: Math.sin(a + i * 0.35) * 210, r: 9, color: '#9fe0ff', ice: i === 0 });
      }
    }
    if (m.blinkT <= 0) {
      m.blinkT = 7;
      poof(m.x, m.y, '#dff6ff', 12);
      placeInside(m, 160);
      poof(m.x, m.y, '#dff6ff', 12);
    }
    keepIn(m);
    touchHero(m, tgt);
    return true;
  }

  // The Sand Worm King digs under the sand, then pops up for a few seconds
  if (k === 'sandking') {
    m.until -= dt;
    if (m.mode === 'under') {
      m.pop = m.until < 0.6;
      if (!m.pop) moveToward(m, tgt.x, tgt.y, 170, dt);
      if (m.until <= 0) {
        m.mode = 'up'; m.until = 3.2; m.pop = false;
        shake = Math.max(shake, 0.3);
        effects.push({ type: 'ring', x: m.x, y: m.y, r: 10, max: 110, life: 0.35, color: '#c9a36a' });
        if (heroNear(m, m.r + 40)) hurtHero(1);
      }
    } else {
      if (m.until <= 0) { m.mode = 'under'; m.until = 3; poof(m.x, m.y, '#c9a36a', 10); }
      else touchHero(m, tgt);
    }
    keepIn(m);
    return true;
  }

  // The Candy Giant turns slowly, so you can get round to its soft back (idea 34)
  if (k === 'candygiant') {
    var turn = angleDiff(a, m.face);
    m.face += Math.max(-1.0 * dt, Math.min(1.0 * dt, turn));
    m.beanT = (m.beanT === undefined ? 3 : m.beanT) - dt;
    if (m.beanT <= 0) {
      m.beanT = 3.4;
      for (i = -1; i <= 1; i++) {
        badShots.push({ x: m.x, y: m.y, vx: Math.cos(m.face + i * 0.4) * 200, vy: Math.sin(m.face + i * 0.4) * 200, r: 8, color: ['#ff5f8f', '#7fd6ff', '#ffe27a'][i + 1] });
      }
    }
    return false;
  }

  // The Ghost Captain: now and then he stops fighting and fires a pattern of cannonballs.
  // You can not hurt him then. You only dodge. It ends by itself (idea 35).
  if (k === 'ghostcaptain') {
    if (m.mode === 'dodge') {
      m.until -= dt;
      moveToward(m, W - 60, H / 2, 220, dt);
      m.wallT = (m.wallT === undefined ? 0.6 : m.wallT) - dt;
      if (m.wallT <= 0 && m.until > 1) {
        m.wallT = 1.15;
        var gap = 1 + Math.floor(Math.random() * 9);
        for (i = 0; i < 11; i++) {
          if (Math.abs(i - gap) <= 1) continue;
          badShots.push({ x: W + 16, y: 30 + i * 44, vx: -215, vy: 0, r: 11, color: '#3a3a48' });
        }
      }
      if (m.until <= 0) { m.mode = ''; toast('Phew! The cannons are empty.'); }
      return true;
    }
    if (!m.fin && m.dodges < 2 && m.hp <= m.maxHp * (m.dodges === 0 ? 0.66 : 0.33)) {
      m.dodges += 1;
      m.mode = 'dodge';
      m.until = 7;
      m.wallT = 0.6;
      toast('Cannons! Dodge the cannonballs!');
      return true;
    }
    m.shootT = (m.shootT === undefined ? 2 : m.shootT) - dt;
    if (d < 140) moveAway(m, tgt, m.speed, dt);
    else if (d > 220) moveToward(m, tgt.x, tgt.y, m.speed, dt);
    if (m.shootT <= 0) {
      m.shootT = 2.6;
      badShots.push({ x: m.x, y: m.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 10, color: '#3a3a48' });
    }
    keepIn(m);
    touchHero(m, tgt);
    return true;
  }
  return false;
}

// A fallen tower breaks into little stackers that do not stack again.
var oldMonsterDied = monsterDied;
monsterDied = function (m) {
  oldMonsterDied(m);
  if (m.kind === 'stacker' && m.tower > 1) {
    for (var i = 0; i < m.tower; i++) {
      var s = spawn('stacker', m.x + (i - 1) * 22, m.y + 8);
      s.noStack = true; s.hp = 2; s.maxHp = 2; s.init = true; s.face = 0; s.seen = 0; s.calm = 0; s.scared = 0; s.tower = 1; s.dodges = 0; s.mode = '';
    }
  }
};

// The sand worm is nearly invisible under the sand.
var oldMonsterAlpha = monsterAlpha;
monsterAlpha = function (m) {
  if (m.kind === 'sandking' && m.mode === 'under') return 0.25;
  return oldMonsterAlpha(m);
};

// Friendly monsters stay out of the pets' way: the pets leave them alone (hook in updateAllies).

// ---------- drawing the new monsters ----------

function crown(c, r, colour) {
  c.fillStyle = colour;
  c.beginPath();
  c.moveTo(-r * 0.6, -r * 0.8);
  c.lineTo(-r * 0.6, -r * 1.3); c.lineTo(-r * 0.3, -r * 1.05); c.lineTo(0, -r * 1.4);
  c.lineTo(r * 0.3, -r * 1.05); c.lineTo(r * 0.6, -r * 1.3); c.lineTo(r * 0.6, -r * 0.8);
  c.fill();
}

// Extra bits drawn on top of a monster's round body.
var oldDrawExtras = drawExtras;
drawExtras = function (m, c) {
  oldDrawExtras(m, c);
  var r = m.r, k = m.kind, i, ga = c.globalAlpha;
  if (m.elite) {
    c.strokeStyle = m.elite === 'fast' ? '#4ad8ff' : m.elite === 'strong' ? '#ff4a4a' : '#ffd84a';
    c.lineWidth = 3;
    c.globalAlpha = 0.5 + 0.4 * Math.sin(clock * 8);
    c.beginPath(); c.arc(0, 0, r + 5, 0, 7); c.stroke();
    c.globalAlpha = ga;
  }
  if (OWN_KINDS.indexOf(k) < 0) return;
  if (k === 'baby') {
    c.strokeStyle = '#7a4a2a'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.5, -r * 1.6, r * 0.2, -r * 1.7); c.stroke();
    if (m.cry) {
      c.fillStyle = '#7fd6ff';
      for (i = -1; i <= 1; i += 2) { c.beginPath(); c.arc(i * r * 0.4, r * 0.1 + (clock * 30 + i * 4) % 12, 2.5, 0, 7); c.fill(); }
    }
  }
  if (k === 'swooper' && m.st === 'aim') {
    c.fillStyle = '#e22'; c.font = 'bold 22px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('!', 0, -r - 8);
    c.textAlign = 'left';
  }
  if (k === 'squid') {
    c.strokeStyle = m.look.color; c.lineWidth = 4; c.lineCap = 'round';
    for (i = -2; i <= 2; i++) {
      c.beginPath(); c.moveTo(i * r * 0.35, r * 0.7);
      c.quadraticCurveTo(i * r * 0.5 + Math.sin(clock * 6 + i) * 4, r * 1.3, i * r * 0.4 + Math.sin(clock * 5 + i) * 5, r * 1.7); c.stroke();
    }
  }
  if (k === 'parrot') {
    c.fillStyle = '#ff9a2b';
    c.beginPath(); c.moveTo(-r * 0.2, r * 0.1); c.lineTo(r * 0.5, r * 0.3); c.lineTo(-r * 0.2, r * 0.6); c.fill();
    c.fillStyle = '#e2572b';
    c.beginPath(); c.moveTo(-r * 0.3, -r); c.lineTo(0, -r * 1.6); c.lineTo(r * 0.3, -r); c.fill();
    if (m.wardT > 0) { c.strokeStyle = '#8fd3f4'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r + 5, 0, 7); c.stroke(); }
    if (m.sayT > 0) {
      c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      var wide = c.measureText(m.say).width + 12;
      c.fillStyle = '#fff'; roundBox(c, -wide / 2, -r - 40, wide, 20, 7); c.fill();
      c.fillStyle = '#222'; c.fillText(m.say, 0, -r - 25);
      c.textAlign = 'left';
    }
  }
  if (k === 'stacker') {
    for (i = 1; i < m.tower; i++) {
      var ty = -i * r * 1.05, tr = r * (1 - 0.14 * i);
      c.fillStyle = m.flash > 0 ? '#fff' : m.look.color;
      c.beginPath(); c.arc(0, ty, tr, 0, 7); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(-tr * 0.35, ty - tr * 0.15, tr * 0.22, 0, 7); c.arc(tr * 0.35, ty - tr * 0.15, tr * 0.22, 0, 7); c.fill();
      c.fillStyle = '#222';
      c.beginPath(); c.arc(-tr * 0.35, ty - tr * 0.15, tr * 0.1, 0, 7); c.arc(tr * 0.35, ty - tr * 0.15, tr * 0.1, 0, 7); c.fill();
    }
  }
  if (k === 'swapper') {
    c.strokeStyle = '#fff'; c.lineWidth = 2;
    c.beginPath();
    for (i = 0; i < 30; i++) { var sa = i * 0.5 + clock * 4, sr = r * 0.03 * i; c.lineTo(Math.cos(sa) * sr, r * 0.3 + Math.sin(sa) * sr * 0.6); }
    c.stroke();
    if (m.warn) { c.strokeStyle = '#ff3a8f'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r + 8, 0, 7); c.stroke(); }
  }
  if (k === 'monkey') {
    c.strokeStyle = m.look.color; c.lineWidth = 4;
    c.beginPath(); c.moveTo(r * 0.8, r * 0.3); c.quadraticCurveTo(r * 1.8, r * 0.2, r * 1.5, -r * 0.8); c.stroke();
    c.strokeStyle = '#ffe14a'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.arc(-r * 0.9, r * 0.5, 7, 3.5, 5.6); c.stroke();
  }
  if (k === 'friendly') {
    drawHeart(0, -r - 14, true);
    c.strokeStyle = '#7fff9f'; c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, r + 6, -1.57, -1.57 + 6.28 * Math.min(1, m.calm / 5)); c.stroke();
  }
  if (k === 'lavaking') {
    crown(c, r, '#ffd84a');
    if (m.warn > 0) { c.strokeStyle = 'rgba(255,60,20,0.8)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 90 + (0.8 - m.warn) * 40, 0, 7); c.stroke(); }
    c.fillStyle = 'rgba(255,200,60,0.5)'; c.beginPath(); c.arc(0, r * 0.2, r * 0.5, 0, 7); c.fill();
  }
  if (k === 'icequeen') {
    c.fillStyle = '#ffffff';
    for (i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * r * 0.28 - 5, -r * 0.8); c.lineTo(i * r * 0.28, -r * (1.5 - Math.abs(i) * 0.15)); c.lineTo(i * r * 0.28 + 5, -r * 0.8); c.fill(); }
  }
  if (k === 'sandking') {
    crown(c, r, '#b5651d');
    if (m.mode === 'under') {
      c.fillStyle = 'rgba(190,150,70,0.6)';
      for (i = 0; i < 5; i++) { c.beginPath(); c.arc(Math.cos(clock * 6 + i) * r, Math.sin(clock * 7 + i * 2) * r * 0.5 + r * 0.6, 5, 0, 7); c.fill(); }
      if (m.pop) { c.strokeStyle = 'rgba(220,30,30,0.85)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r + 40, 0, 7); c.stroke(); }
    }
  }
  if (k === 'candygiant') {
    // the soft spot on its back glows
    var bx = Math.cos(m.face + Math.PI) * r * 0.7, by = Math.sin(m.face + Math.PI) * r * 0.7;
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(bx, by, 11 + Math.sin(clock * 8) * 2, 0, 7); c.fill();
    c.strokeStyle = '#e22'; c.lineWidth = 3; c.beginPath(); c.arc(bx, by, 7, 0, 7); c.stroke();
    c.beginPath(); c.arc(bx, by, 2, 0, 7); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.beginPath(); c.arc(0, r * 0.35, r * 0.4, 0, 3.5); c.stroke();
    // a hard shell at the front
    c.strokeStyle = '#8f2f5f'; c.lineWidth = 6;
    c.beginPath(); c.arc(0, 0, r - 3, m.face - 0.9, m.face + 0.9); c.stroke();
  }
  if (k === 'ghostcaptain') {
    c.fillStyle = '#222';
    c.beginPath(); c.moveTo(-r * 0.9, -r * 0.7); c.lineTo(0, -r * 1.55); c.lineTo(r * 0.9, -r * 0.7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -r * 0.95, 4, 0, 7); c.fill();
    if (m.mode === 'dodge') { c.strokeStyle = 'rgba(120,220,255,0.8)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r + 6 + Math.sin(clock * 10) * 2, 0, 7); c.stroke(); }
  }
};

// ---------- drawing the extras on the floor and on top ----------

// Rocks and banana skins lie on the floor.
function drawRound3aFloor() {
  var c = ctx, i;
  for (i = 0; i < rocks.length; i++) {
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(rocks[i].x, rocks[i].y + 8, 12, 4, 0, 0, 7); c.fill();
    c.fillStyle = '#8a8478'; c.beginPath(); c.arc(rocks[i].x, rocks[i].y, 11, 0, 7); c.fill();
    c.fillStyle = '#a8a294'; c.beginPath(); c.arc(rocks[i].x - 3, rocks[i].y - 3, 4, 0, 7); c.fill();
  }
  for (i = 0; i < peels.length; i++) {
    c.strokeStyle = '#ffe14a'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.arc(peels[i].x, peels[i].y, 8, 0.4, 2.8); c.stroke();
    c.strokeStyle = '#a8803a'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(peels[i].x - 4, peels[i].y + 4); c.lineTo(peels[i].x - 8, peels[i].y + 9); c.stroke();
  }
}

// Everything that floats above the fight: the block shield, the charge ring, rage, ink,
// the finishing move, the god's hand and the pop-up numbers.
function drawRound3aTop() {
  var c = ctx, i;
  if (!p) return;
  if (p.rock) {
    c.fillStyle = '#8a8478'; c.beginPath(); c.arc(p.x, p.y - 30, 9, 0, 7); c.fill();
  }
  if (p.block > 0) {
    c.strokeStyle = 'rgba(143,211,244,0.9)'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.arc(p.x, p.y, 30, p.facing - 1.2, p.facing + 1.2); c.stroke();
  }
  if (p.charge > 0.1) {
    var full = p.charge >= 1.2;
    c.strokeStyle = full ? '#ffd84a' : '#ff8a2b'; c.lineWidth = 4;
    c.beginPath(); c.arc(p.x, p.y, 34 - Math.min(1, p.charge / 1.2) * 16, 0, 7); c.stroke();
  }
  if (rageOn()) {
    c.strokeStyle = 'rgba(255,40,40,' + (0.4 + 0.3 * Math.sin(clock * 10)) + ')'; c.lineWidth = 5;
    c.beginPath(); c.arc(p.x, p.y, 26, 0, 7); c.stroke();
  }
  for (i = 0; i < inks.length; i++) {
    c.fillStyle = '#2a1a4a'; c.beginPath(); c.arc(inks[i].x, inks[i].y, 8, 0, 7); c.fill();
  }
  for (i = 0; i < splats.length; i++) {
    var s = splats[i];
    c.globalAlpha = Math.min(1, s.life) * 0.9;
    c.fillStyle = '#1a0f33';
    c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.arc(s.x + s.r * 0.7, s.y + s.r * 0.3, s.r * 0.5, 0, 7); c.arc(s.x - s.r * 0.6, s.y - s.r * 0.4, s.r * 0.45, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  if (finish) {
    var bm = finish.m;
    drawBubble(c, 'TAP fast! ' + finish.taps + '/' + finish.need, bm.x, bm.y - bm.r - 24);
  }
  if (godFx) {
    var gt = 1 - godFx.t / 1.5;
    var gy = -120 + Math.min(1, gt * 2.2) * 260;
    c.globalAlpha = Math.min(0.7, godFx.t * 1.5);
    c.fillStyle = '#ffe680';
    c.beginPath(); c.ellipse(W / 2, gy, 90, 70, 0, 0, 7); c.fill();
    for (i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(W / 2 + i * 38, gy + 78 - Math.abs(i) * 6, 17, 48, i * 0.08, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 4;
    c.font = 'bold 30px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.strokeText(god.name + ' helps!', W / 2, 90); c.fillText(god.name + ' helps!', W / 2, 90);
    c.textAlign = 'left';
  }
  if (SHOW_NUMBERS && nums3a.length) {
    c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.7)';
    for (i = 0; i < nums3a.length; i++) {
      var n = nums3a[i];
      c.font = n.crit ? 'bold 26px Trebuchet MS, sans-serif' : 'bold 17px Trebuchet MS, sans-serif';
      c.fillStyle = n.crit ? '#ffd84a' : n.weak ? '#ff9a3f' : '#ffffff';
      var text = n.crit ? n.n + '!' : String(n.n);
      var ny = n.y - (0.8 - n.t) * 50;
      c.strokeText(text, n.x, ny); c.fillText(text, n.x, ny);
    }
    c.textAlign = 'left';
  }
}

// ---------- the clock of this file: runs every frame (hooked into updateExtras) ----------

var oldUpdateExtras3a = updateExtras;
updateExtras = function (dt) {
  oldUpdateExtras3a(dt);
  tick3a(dt);
};

function tick3a(dt) {
  if (!p) return;
  ensure3a();
  var i;
  for (i = nums3a.length - 1; i >= 0; i--) {
    nums3a[i].t -= dt;
    if (nums3a[i].t <= 0) nums3a.splice(i, 1);
  }
  if (!fighting()) { p.charge = 0; return; }
  for (i = 0; i < monsters.length; i++) if (!monsters[i].rolled) rollElite(monsters[i]);
  p.block = Math.max(0, p.block - dt);
  p.blockCool = Math.max(0, p.blockCool - dt);
  var hadCool = p.teamCool > 0;
  p.teamCool = Math.max(0, p.teamCool - dt);
  if (hadCool && p.teamCool <= 0 && allies.some(function (a) { return a.type === 'friend'; })) toast('Team attack ready! Press V.');

  // 14: hold C to charge, let go to hit. A full charge is three times as strong.
  if (keys.KeyC && p.stone <= 0) {
    p.charge = Math.min(1.2, p.charge + dt);
  } else if (p.charge > 0) {
    if (p.charge >= 0.35) {
      chargeMult = 1 + 2 * p.charge / 1.2;
      p.swingCool = 0;
      swingSword(p);
      chargeMult = 1;
    }
    p.charge = 0;
  }

  // 19: rage
  var rage = rageOn();
  if (rage && !rageWas) { toast('RAGE MODE! You hit harder and run faster!'); shout(p, 'GRRR!'); }
  rageWas = rage;

  // 20: pick up rocks
  if (!p.rock) {
    for (i = 0; i < rocks.length; i++) {
      if (heroNear(rocks[i], 24)) {
        rocks.splice(i, 1);
        p.rock = true;
        tellOnce('rock', 'You picked up a rock! Hit to throw it.');
        break;
      }
    }
  }

  // 37: banana skins
  var flying = p.riding || p.dash > 0 || p.roll > 0;
  peels = peels.filter(function (pl) {
    pl.life -= dt;
    if (!flying && p.slip <= 0 && dist(pl, p) < 18) {
      p.slip = 0.7; p.slipA = p.facing;
      tellOnce('banana', 'Whoa! A banana skin!');
      return false;
    }
    return pl.life > 0;
  });
  if (p.slip > 0) {
    p.slip -= dt;
    p.x += Math.cos(p.slipA) * 300 * dt;
    p.y += Math.sin(p.slipA) * 300 * dt;
    keepInside(p);
  }

  // 31: ink blobs fly at you and splat on the screen
  inks = inks.filter(function (ink) {
    ink.x += ink.vx * dt; ink.y += ink.vy * dt; ink.life -= dt;
    if (dist(ink, p) < 20) {
      for (var j = 0; j < 7; j++) splats.push({ x: 60 + Math.random() * (W - 120), y: 60 + Math.random() * (H - 120), r: 22 + Math.random() * 28, life: 2.5 });
      tellOnce('ink', 'Splat! Ink! Wait for it to dry.');
      return false;
    }
    return ink.life > 0 && ink.x > -20 && ink.x < W + 20 && ink.y > -20 && ink.y < H + 20;
  });
  for (i = splats.length - 1; i >= 0; i--) {
    splats[i].life -= dt;
    if (splats[i].life <= 0) splats.splice(i, 1);
  }

  // 22: the finishing move
  if (finish) {
    var fm = finish.m;
    if (monsters.indexOf(fm) < 0) finish = null;
    else {
      finish.t -= dt;
      fm.frozen = Math.max(fm.frozen, 0.3);
      if (finish.taps >= finish.need) endFinish(true);
      else if (finish.t <= 0) endFinish(false);
    }
  }

  // 24: the god's hand
  if (godFx) { godFx.t -= dt; if (godFx.t <= 0) godFx = null; }
}

// ---------- the monsters mixed into the story levels and the places ----------

// Called by startLevel (through levelExtras): rocks, and a few new monsters from level 2.
var oldLevelExtras = levelExtras;
levelExtras = function () {
  oldLevelExtras();
  addRocks(2);
  mixRound3a();
};

// Swaps a few plain small monsters in the queue for new kinds.
function addKinds(kinds) {
  kinds.forEach(function (kind) {
    var count = kind === 'stacker' ? 3 : 1;
    for (var n = 0; n < count; n++) {
      var at = queue.indexOf('small');
      if (at >= 0) queue[at] = kind; else queue.push(kind);
    }
  });
  shuffle(queue);
}

function mixRound3a() {
  if (level < 1 || level >= WAVES.length - 1) return;
  var pool = shuffle((level === 1 ? ['baby', 'friendly', 'monkey', 'squid'] : ['baby', 'friendly', 'monkey', 'squid', 'swooper', 'parrot', 'stacker', 'swapper']).slice());
  addKinds(pool.slice(0, level === 1 ? 1 : level === 2 ? 2 : 3));
}

// Which new monsters fit which place.
var PLACE_MIX = {
  volcano: ['swooper', 'monkey'], sea: ['squid', 'friendly'], cloud: ['swooper', 'baby'], ice: ['swapper', 'stacker'],
  pyramid: ['parrot', 'swooper'], cave: ['swooper', 'baby'], boat: ['squid', 'monkey'], under: ['swapper', 'parrot'],
  candy: ['baby', 'friendly', 'stacker'], castle: ['swapper', 'parrot'], jungle: ['monkey', 'stacker'],
  desert: ['stacker', 'swooper'], space: ['swooper', 'squid'], toy: ['stacker', 'baby', 'monkey'], swamp: ['squid', 'friendly']
};

// The boss at the end of five places: the last one out of the queue.
var PLACE_BOSS = { volcano: 'lavaking', ice: 'icequeen', desert: 'sandking', candy: 'candygiant', castle: 'ghostcaptain' };
var PLACE_BOSS_TEXT = {
  lavaking: ' The Lava King waits at the end. He is very hot and a bit grumpy.',
  icequeen: ' The Ice Queen waits at the end. She is lonely and throws snowballs.',
  sandking: ' The Sand Worm King waits at the end. He pops up out of the sand.',
  candygiant: ' The Candy Giant waits at the end. His back is soft and squishy.',
  ghostcaptain: ' The Ghost Captain waits at the end. Watch out for his cannons.'
};
PLACES.forEach(function (pl) {
  if (PLACE_BOSS[pl.id] && !pl.last) {
    pl.last = PLACE_BOSS[pl.id];
    pl.story += PLACE_BOSS_TEXT[pl.last];
  }
});

var oldStartPlace3a = startPlace;
startPlace = function (pl) {
  oldStartPlace3a(pl);
  if (pl.mini || pl.race || pl.arena || pl.custom || pl.tree || pl.rush) return;
  if (!p) return;
  addRocks(2);
  var mix = PLACE_MIX[pl.id];
  if (!mix) return;
  var boss = pl.last ? queue.shift() : null;    // the boss must stay the last one out of the queue
  addKinds(shuffle(mix.slice()).slice(0, 2));
  if (boss) queue.unshift(boss);
};

// ---------- the forge: fire, ice and lightning magic (idea 16) ----------

// A row for the forge screen (camp.js asks for it). Pick a magic for your weapon, or buy one.
function forgeMagicRow() {
  ensure3a();
  var items = [el('label', 'Magic')];
  items.push(button('None', 'pick' + (p.elem === '' ? ' on' : ''), function () { p.elem = ''; forgeScreen(); }));
  ['fire', 'ice', 'bolt'].forEach(function (id) {
    var own = !!p.elems[id];
    var text = own ? ELEM_NAMES[id] : ELEM_NAMES[id] + ' (30 coins)';
    items.push(button(text, 'pick' + (p.elem === id ? ' on' : ''), function () {
      if (!own) {
        if (p.coins < 30) { toast('You need 30 coins.'); return; }
        p.coins -= 30;
        p.elems[id] = true;
      }
      p.elem = id;
      forgeScreen();
    }));
  });
  var box = el('div', '', 'col');
  box.style.alignItems = 'center';
  box.appendChild(row(items));
  var hint = el('p', p.elem ? ELEM_NAMES[p.elem] + ' magic is on. Some monsters hate it and take extra hits!' : 'Magic makes your weapon burn, freeze or zap. Some monsters hate one kind.');
  hint.style.fontSize = '14px';
  box.appendChild(hint);
  return box;
}

// ---------- the draw hooks ----------
// game.js calls drawRound3aFloor() and drawRound3aTop() from draw().

// The touch button for charging: hold it down, let go to hit (idea 14).
var chargeBtn = document.getElementById('chargeBtn');
chargeBtn.addEventListener('pointerdown', function () { keys.KeyC = true; });
['pointerup', 'pointercancel', 'pointerleave'].forEach(function (name) {
  chargeBtn.addEventListener(name, function () { keys.KeyC = false; });
});
