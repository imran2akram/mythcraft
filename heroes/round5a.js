// round5a.js: round 5, ideas 1-25 (chapter two and quests).
// Everything lives behind ONE door: the "Town and quests" card in the Hero Hall (HALL_ITEMS in round3b.js),
// plus one button on the win screen that starts chapter two. No new HUD text, no title screen buttons.
// Chapter two is five levels. Each one is a "place" object (like secret level 6 in round3b.js) that this file
// builds, so the old story, saves, New Game Plus, boss rush and replay are not touched.
// Ideas that already existed in some form are built again as a close new variation:
//   the quest log reads the old quests (it never changes them), the rival race is new (the duel exists),
//   the lamb, fire and pet levels are new places, the "story so far" is a recap on the saved game button.
// This file wraps old functions the same way round4d.js does: keep the old one, call it, then add a bit.

// ---------- switches for the tests (set to 0 and the random things never happen) ----------

var TALK5A_RATE = 1;    // 1 is normal. 0 means a friend never asks a two-answer question (idea 5)
var FIND5A_RATE = 1;    // 1 is normal. 0 means apples, hats and shells never lie in fights (idea 7)
var STAR5A_RATE = 1;    // 1 is normal. 0 means star pieces are never hidden in places (idea 14)
var GUARD5A_RATE = 1;   // 1 is normal. 0 means the sneak guards never wake up (idea 16)

// ---------- things this file remembers ----------

// New hero fields live in one box called p.r5a, so old saves just get a fresh box.
function makeR5a() {
  return {
    v5a: 1,
    s1: false,                                   // chapter one (the myth story) is finished
    ch2: { open: false, at: 0, best: 0, done: false },   // chapter two: next level, levels cleared, crown found
    tq: {},                                      // town quests: { state: on / ready / done, got }
    gifts: {},                                   // thank-you gifts: { state: wait / ready / taken, at }
    town: 0,                                     // town points (they make the town stars)
    cake: { culprit: -1, clues: [false, false, false], solved: false },   // the cake mystery
    adv: { lamb: 0, fire: 0, race: 0, sneak: 0, pet: 0 },                 // adventures won
    stars: {},                                   // star pieces found, by place id
    legend: {},                                  // legend tasks done
    talks: 0,                                    // two-answer questions answered
    kinds: { kills: 0, wins: 0 }                 // counters
  };
}

// Fills in any gaps (old saves have no p.r5a at all).
function ensure5a() {
  if (!p) return;
  if (p.r5a && p.r5a.v5a === 1) return;
  if (!p.r5a || typeof p.r5a !== 'object') p.r5a = makeR5a();
  var d = makeR5a(), r = p.r5a;
  function isBox(v) { return !!v && typeof v === 'object' && !(v instanceof Array); }
  for (var k in d) {
    if (r[k] === undefined || r[k] === null || typeof r[k] !== typeof d[k]) r[k] = d[k];
    else if (isBox(d[k]) && !isBox(r[k])) r[k] = d[k];
  }
  for (var j in d.ch2) if (typeof r.ch2[j] !== typeof d.ch2[j]) r.ch2[j] = d.ch2[j];
  for (var a in d.adv) if (typeof r.adv[a] !== 'number') r.adv[a] = 0;
  if (!(r.cake.clues instanceof Array)) r.cake.clues = [false, false, false];
  if (typeof r.cake.culprit !== 'number') r.cake.culprit = -1;
  if (typeof r.kinds.kills !== 'number') r.kinds.kills = 0;
  if (typeof r.kinds.wins !== 'number') r.kinds.wins = 0;
  r.v5a = 1;
}

// Things remembered across games: should the "story so far" show when I carry on?
function meta5a() {
  if (!META.r5a || typeof META.r5a !== 'object') META.r5a = {};
  if (typeof META.r5a.recap !== 'boolean') META.r5a.recap = true;
  return META.r5a;
}

var oldMoreHeroStuff5a = moreHeroStuff;
moreHeroStuff = function (h) {
  oldMoreHeroStuff5a(h);
  h.r5a = makeR5a();
};

BADGES.push({ id: 'chapter2', name: 'Crown Finder', how: 'Finish chapter two and find the crown.' });
BADGES.push({ id: 'trickster', name: 'Trickster Tamer', how: 'Beat the Trickster King.' });
BADGES.push({ id: 'townhero', name: 'Town Hero', how: 'Get all five town stars.' });
BADGES.push({ id: 'cakedetective', name: 'Cake Detective', how: 'Find out who took the cake.' });
BADGES.push({ id: 'starfinder', name: 'Star Finder', how: 'Find all ten star pieces.' });
BADGES.push({ id: 'legend5a', name: 'Legend', how: 'Do every legend task.' });

function r5aPick(list) { return list[Math.floor(Math.random() * list.length)]; }
function r5aFriend(i) { return (myth && myth.friends && myth.friends[i]) || 'Your friend'; }
function r5aNum(v) { return typeof v === 'number' ? v : 0; }

// Has this hero beaten chapter one? (The win screen sets r.s1. Heroes who won in round 4 have an ending saved.)
function storyDone5a() {
  if (!p) return false;
  ensure5a();
  if (p.r5a.s1) return true;
  return !!(p.r4d && typeof p.r4d.endKind === 'string' && p.r4d.endKind);
}

// ---------- 9: town points and town stars ----------

var TSTAR5A = [1, 3, 6, 10, 15];    // points needed for each of the five stars

function townStars5a() {
  ensure5a();
  var n = 0;
  TSTAR5A.forEach(function (t) { if (p.r5a.town >= t) n += 1; });
  return n;
}

// The town likes you more each time you help. A new star brings a little present.
function addTown5a(n) {
  ensure5a();
  var before = townStars5a();
  p.r5a.town += n;
  var after = townStars5a();
  if (after > before) {
    p.coins += 10 * after;
    toast('The town likes you more! Star ' + after + ' of 5. Prize: ' + (10 * after) + ' coins.');
    diary('The town gave me star number ' + after + '.');
    if (after >= 5) award('townhero');
  }
}

// ---------- the town quests (7) and the thank-you gifts (24) ----------

// kind: "find" means things lie on the floor in your fights. The others count what you do.
var TQ5A = [
  { id: 'fig', who: 'Farmer Fig', first: 'Fig',  house: 'The farm', kind: 'find', thing: 'apple', need: 5, title: 'Five red apples',
    story: 'My apple tree is bare! The apples rolled into the monster fights. "Please bring me 5 apples. I will make pie!"',
    done: 'Farmer Fig makes the biggest apple pie ever. It smells like a hug.', coins: 15, potions: 1,
    gift: { text: 'two potions', potions: 2 } },
  { id: 'hattie', who: 'Hattie the hat maker', first: 'Hattie',  house: 'The hat shop', kind: 'find', thing: 'hat', need: 1, title: 'The lost hat',
    story: 'My best hat blew away! It is a big floppy one. "Please find it in one of your fights."',
    done: 'Hattie puts the hat on. It is so floppy that it covers her eyes. She loves it.', coins: 20,
    gift: { text: '30 coins', coins: 30 } },
  { id: 'bun', who: 'Baker Bun', first: 'Bun',  house: 'The bakery', kind: 'kills', need: 10, title: 'Scared customers',
    story: 'Monsters scare my customers away. "Please beat 10 monsters, then people can buy my buns again."',
    done: 'Baker Bun hands out free buns to everyone. Even the dog gets one.', coins: 15, potions: 1,
    gift: { text: 'one more heart', heart: 1 } },
  { id: 'finn', who: 'Fisher Finn', first: 'Finn',  house: 'The fish hut', kind: 'wins', need: 2, title: 'Two good days',
    story: 'I need two lucky days at the river. "Win 2 fights, and I will feel lucky too!"',
    done: 'Finn catches a fish as big as a boot. "Your luck rubbed off on me!"', coins: 20, gems: 1,
    gift: { text: '3 gems', gems: 3 } },
  { id: 'mo', who: 'Mayor Mo', first: 'Mo',  house: 'The town hall', kind: 'find', thing: 'shell', need: 3, title: 'Shiny shells',
    story: 'The town hall needs shiny shells for the party table. "Please find 3 shells in your fights."',
    done: 'The mayor puts the shells in a bowl. The town hall looks so pretty.', coins: 10, gems: 2,
    gift: { text: '2 gems and 20 coins', gems: 2, coins: 20 } }
];

function tqById5a(id) { return TQ5A.filter(function (q) { return q.id === id; })[0]; }

function tqState5a(id) {
  ensure5a();
  var t = p.r5a.tq[id];
  return t ? t.state : 'none';
}

function tqPrize5a(q) {
  var bits = [];
  if (q.coins) bits.push(q.coins + ' coins');
  if (q.gems) bits.push(q.gems + ' gem' + (q.gems > 1 ? 's' : ''));
  if (q.potions) bits.push('a potion');
  return bits.join(', ');
}

// Something happened: "kills" or "wins". Quests that count it move on.
function tick5a(kind, n) {
  if (!p) return;
  ensure5a();
  p.r5a.kinds[kind] = (p.r5a.kinds[kind] || 0) + n;
  TQ5A.forEach(function (q) {
    var t = p.r5a.tq[q.id];
    if (!t || t.state !== 'on' || q.kind !== kind) return;
    t.got = Math.min(q.need, t.got + n);
    if (t.got >= q.need) { t.state = 'ready'; toast(q.who + ': all done! Go and tell them.'); }
  });
}

// One thing was found on the floor (an apple, a hat, a shell).
function foundThing5a(id) {
  var q = tqById5a(id), t = p.r5a.tq[id];
  if (!q || !t || t.state !== 'on') return;
  t.got = Math.min(q.need, t.got + 1);
  beep(660, 0.1);
  if (t.got >= q.need) { t.state = 'ready'; toast('You have all the ' + q.thing + 's! Tell ' + q.who + '.'); }
  else toast('Found a ' + q.thing + '! ' + t.got + ' of ' + q.need + '.');
}

// Handing in a finished quest: prize, a point for the town, and a gift for later.
function finishTown5a(id) {
  var q = tqById5a(id), t = p.r5a.tq[id];
  if (!q || !t || t.state !== 'ready') return false;
  t.state = 'done';
  p.coins += q.coins || 0; p.gems += q.gems || 0; p.potions += q.potions || 0;
  p.r5a.gifts[id] = { state: 'wait', at: p.fights || 0 };
  diary('Helped ' + q.who + ': ' + q.title + '.');
  stat('jobs');
  addTown5a(1);
  return true;
}

// A gift is ready after you have had at least one more fight since the quest.
function giftReady5a(id) {
  var g = p.r5a.gifts[id];
  if (!g) return false;
  if (g.state === 'wait' && (p.fights || 0) > g.at) g.state = 'ready';
  return g.state === 'ready';
}

function takeGift5a(id) {
  var q = tqById5a(id), g = p.r5a.gifts[id];
  if (!q || !giftReady5a(id)) return false;
  g.state = 'taken';
  p.coins += q.gift.coins || 0; p.gems += q.gift.gems || 0; p.potions += q.gift.potions || 0;
  if (q.gift.heart) { p.maxHp += 1; p.hp += 1; }
  diary(q.who + ' gave me a thank-you gift.');
  return true;
}

// ---------- little pictures drawn with canvas shapes ----------

// A five-pointed star. fill is the colour.
function star5a(c, x, y, r, fill) {
  c.fillStyle = fill;
  c.beginPath();
  for (var i = 0; i < 10; i++) {
    var rr = i % 2 === 0 ? r : r * 0.45, a = -Math.PI / 2 + i * Math.PI / 5;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath(); c.fill();
}

// A golden crown. Its middle is at x, its bottom is at y.
function crown5a(c, x, y, s) {
  c.fillStyle = '#ffd84a';
  c.beginPath();
  c.moveTo(x - 20 * s, y); c.lineTo(x - 22 * s, y - 24 * s); c.lineTo(x - 10 * s, y - 12 * s); c.lineTo(x, y - 28 * s);
  c.lineTo(x + 10 * s, y - 12 * s); c.lineTo(x + 22 * s, y - 24 * s); c.lineTo(x + 20 * s, y); c.closePath(); c.fill();
  c.fillStyle = '#e2572b'; c.beginPath(); c.arc(x, y - 8 * s, 3.5 * s, 0, 7); c.fill();
  c.fillStyle = '#4ab8ff'; c.beginPath(); c.arc(x - 12 * s, y - 6 * s, 2.5 * s, 0, 7); c.arc(x + 12 * s, y - 6 * s, 2.5 * s, 0, 7); c.fill();
}

// The Trickster King's look, also used in the cut-scenes. t is the time, for wobbling.
function jester5a(c, x, y, s, t, withCrown) {
  c.save(); c.translate(x, y); c.scale(s, s);
  var wob = Math.sin(t * 6) * 3;
  c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 28, 15, 4, 0, 0, 7); c.fill();
  c.strokeStyle = '#4a2a6a'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-5, 14); c.lineTo(-7 + wob, 25); c.moveTo(5, 14); c.lineTo(7 - wob, 25); c.stroke();
  c.fillStyle = '#b05ad8'; c.beginPath(); c.ellipse(0, 4, 14, 16, 0, 0, 7); c.fill();
  c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(0, -10); c.lineTo(10, 4); c.lineTo(0, 18); c.lineTo(-10, 4); c.closePath(); c.fill();
  c.fillStyle = '#ffe0bd'; c.beginPath(); c.arc(0, -16, 10, 0, 7); c.fill();
  c.fillStyle = '#222'; c.fillRect(-5, -19, 3, 3); c.fillRect(3, -19, 3, 3);
  c.strokeStyle = '#c0283a'; c.lineWidth = 2; c.beginPath(); c.arc(0, -14, 5, 0.2, Math.PI - 0.2); c.stroke();
  c.fillStyle = '#e05fb5'; c.beginPath(); c.moveTo(-10, -22); c.lineTo(-24, -34 + wob); c.lineTo(-4, -28); c.fill();
  c.fillStyle = '#4ab8ff'; c.beginPath(); c.moveTo(10, -22); c.lineTo(24, -34 - wob); c.lineTo(4, -28); c.fill();
  c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(-24, -34 + wob, 3, 0, 7); c.arc(24, -34 - wob, 3, 0, 7); c.fill();
  c.fillStyle = '#7fff9f'; c.beginPath(); c.moveTo(-10, -22); c.lineTo(0, -38); c.lineTo(10, -22); c.fill();
  if (withCrown) crown5a(c, 0, -40, 0.8);
  c.restore();
}

// The wise owl for "What next?".
function owl5a(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#8a5a32'; c.beginPath(); c.ellipse(0, 6, 28, 34, 0, 0, 7); c.fill();
  c.fillStyle = '#d9b27a'; c.beginPath(); c.ellipse(0, 14, 17, 22, 0, 0, 7); c.fill();
  c.fillStyle = '#8a5a32'; c.beginPath(); c.moveTo(-24, -22); c.lineTo(-22, -42); c.lineTo(-8, -28); c.moveTo(24, -22); c.lineTo(22, -42); c.lineTo(8, -28); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-11, -12, 11, 0, 7); c.arc(11, -12, 11, 0, 7); c.fill();
  c.fillStyle = '#222'; c.beginPath(); c.arc(-11, -12, 5, 0, 7); c.arc(11, -12, 5, 0, 7); c.fill();
  c.fillStyle = '#ffb02e'; c.beginPath(); c.moveTo(-5, -4); c.lineTo(5, -4); c.lineTo(0, 6); c.fill();
  c.fillStyle = '#5a3a1e'; c.fillRect(-22, 36, 14, 6); c.fillRect(8, 36, 14, 6);
  c.restore();
}

// A person for the town and the cut-scenes: any look from FRIEND_LOOKS, or the hero.
function person5a(c, x, y, look, facing, walk, scale) {
  drawHero(c, x, y, look, facing, 0, scale || 1, walk || 0, 'none');
}

// ---------- 4: the cut-scenes with walking characters ----------

// What each scene looks like and says. Scene n is shown before chapter two level n.
var CUTS5A = [
  { title: 'The crown is gone!', sky: '#f4b36a', ground: '#9a7a4a', deco: 'camp',
    lines: ['At the camp party, a giggling jester in a purple hat ran off with the golden crown!', '"Hee hee! Catch me if you can!" He ran into the dark Wobbly Woods. Follow him!'] },
  { title: 'Up Windy Hill', sky: '#bfe3f5', ground: '#7fbf5f', deco: 'hill',
    lines: ['The jester sits on top of the hill and waves the crown. "Too slow!"', 'The wind pushes you about. Hold on to your hat!'] },
  { title: 'Across Slippery Lake', sky: '#dcefff', ground: '#cfe8f5', deco: 'lake',
    lines: ['The jester zooms across the ice on his funny shoes. Wheee!', 'The ice is slippery. Plan your steps, then slide!'] },
  { title: 'The Tiny Tunnel', sky: '#c9e9a8', ground: '#7fa860', deco: 'tunnel',
    lines: ['The jester pops out from behind a giant flower. He splashes a shrinking drop on you!', 'Now you are tiny. You run fast and are hard to hit.'] },
  { title: 'The Trickster Castle', sky: '#6a4a8a', ground: '#5a4a6a', deco: 'castle',
    lines: ['At last! The jester sits on a big throne in a castle, wearing the crown.', '"I am the Trickster King!" he giggles. "I only wanted a friend to play with!"'] }
];

// Draws scene i at time t (in seconds) on canvas context c (520 by 180).
function cutDraw5a(c, i, t) {
  var s = CUTS5A[i], CW = 520, CH = 180, gy = 128, k;
  c.fillStyle = s.sky; c.fillRect(0, 0, CW, CH);
  c.fillStyle = s.ground; c.fillRect(0, gy, CW, CH - gy);
  if (s.deco === 'camp') {
    c.fillStyle = '#d9482b'; c.beginPath(); c.moveTo(380, gy); c.lineTo(430, 60); c.lineTo(480, gy); c.fill();
    c.fillStyle = '#ffd84a'; for (k = 0; k < 8; k++) { c.beginPath(); c.arc(40 + k * 62, 24 + (k % 2) * 10, 5, 0, 7); c.fill(); }
    c.fillStyle = '#e8d3a8'; c.fillRect(60, 96, 60, 32);
  } else if (s.deco === 'tunnel') {
    c.strokeStyle = 'rgba(40,120,50,0.7)'; c.lineWidth = 14; c.lineCap = 'round';
    for (k = 0; k < 8; k++) { c.beginPath(); c.moveTo(k * 70 + 10, gy + 20); c.quadraticCurveTo(k * 70 + 30, 70, k * 70 + 10 + (k % 3) * 20, 20 + (k % 4) * 14); c.stroke(); }
    c.lineCap = 'butt';
    c.fillStyle = '#ff7fd0'; c.beginPath(); c.arc(398, 70, 28, 0, 7); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(398, 70, 10, 0, 7); c.fill();
    c.fillStyle = '#3f9f3f'; c.fillRect(394, 96, 8, 34);
  } else if (s.deco === 'hill') {
    c.fillStyle = '#6ab04a'; c.beginPath(); c.ellipse(400, gy + 10, 200, 70, 0, Math.PI, 0); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2;
    for (k = 0; k < 9; k++) { var wx = (k * 61 + t * 160) % CW, wy = 20 + (k * 29) % 90; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx - 24, wy + 3); c.stroke(); }
  } else if (s.deco === 'lake') {
    c.strokeStyle = 'rgba(120,160,200,0.8)'; c.lineWidth = 2;
    for (k = 0; k < 6; k++) { c.beginPath(); c.moveTo(20 + k * 90, gy + 12 + (k % 3) * 12); c.lineTo(70 + k * 90, gy + 22 + (k % 3) * 12); c.stroke(); }
    c.fillStyle = '#fff'; for (k = 0; k < 14; k++) { c.beginPath(); c.arc((k * 41 + t * 20) % CW, (k * 23 + t * 30) % 120, 2, 0, 7); c.fill(); }
  } else if (s.deco === 'castle') {
    c.fillStyle = '#4a3a5a'; c.fillRect(330, 40, 170, gy - 40);
    c.fillRect(330, 20, 30, 30); c.fillRect(385, 20, 30, 30); c.fillRect(470, 20, 30, 30);
    c.fillStyle = '#2a1f3a'; c.fillRect(395, 88, 30, 40);
    c.fillStyle = '#ffd84a'; c.fillRect(350, 64, 12, 16); c.fillRect(470, 64, 12, 16);
  }
  // the walking hero and a friend (the hero is tiny in the tunnel once the drop lands)
  var u = Math.min(1, t / 6), walking = u < 1;
  var hx = 40 + u * (i === 0 ? 150 : 210), ph = t * 11;
  var fi = i % 5, small = i === 3 && t > 3;
  person5a(c, hx - 46, gy - 6, FRIEND_LOOKS[fi], 0, walking ? ph + 1 : 0, 0.9);
  person5a(c, hx, small ? gy + 6 : gy - 6, hero, 0, walking ? ph : 0, small ? 0.5 : 1);
  // the jester
  if (i === 0) {
    var jx = 340 - Math.min(1, t / 7) * 330 - 20;
    jester5a(c, jx + 160, gy - 10, 1, t * 2, true);
    person5a(c, 440, gy - 6, FRIEND_LOOKS[0], Math.PI, 0, 0.9);
    drawBubble(c, '"Oh no! My crown!"', 440, 56);
  } else if (i === 1) {
    jester5a(c, 410, 88 + Math.sin(t * 4) * 3, 0.9, t * 3, true);
    if (t > 2) drawBubble(c, 'Too slow!', 420, 30);
  } else if (i === 2) {
    var sx = 470 - ((t * 85) % 560);
    jester5a(c, sx, gy - 4, 0.9, t * 4, true);
    c.fillStyle = '#9fd0f0'; c.fillRect(sx - 18, gy + 22, 36, 4);
  } else if (i === 3) {
    var peek = Math.max(0, Math.min(1, (t - 1) / 1.5));
    if (peek > 0) jester5a(c, 450, gy - 10 - (1 - peek) * 40, 0.9, t * 3, false);
    if (peek >= 1) drawBubble(c, 'Splash! Now you are tiny!', 440, 36);
  } else {
    jester5a(c, 408, gy - 16, 1.1, t * 2, true);
    c.fillStyle = '#8a5a2b'; c.fillRect(384, gy - 6, 48, 6);
    if (t > 2) drawBubble(c, 'I am the Trickster King!', 410, 24);
  }
}

// A cut-scene screen. "next" runs when you press the button.
function cutscene5a(i, next) {
  var s = CUTS5A[i];
  var cv = document.createElement('canvas');
  cv.width = 520; cv.height = 180;
  cv.style.cssText = 'border-radius:10px;max-width:100%;';
  var c = cv.getContext('2d'), t = 1.5, last = 0;
  cv.draw5a = function (sec) { t = sec; cutDraw5a(c, i, t); };
  function frame(now) {
    if (!cv.isConnected) return;
    if (!last) last = now;
    t += Math.min(0.1, (now - last) / 1000); last = now;
    cutDraw5a(c, i, t);
    requestAnimationFrame(frame);
  }
  show([
    el('h2', s.title),
    cv,
    el('p', s.lines[0]),
    el('p', s.lines[1]),
    button('Next', 'big', next)
  ]);
  cutDraw5a(c, i, t);
  requestAnimationFrame(frame);
}

// ---------- 1, 3: chapter two, "The Lost Crown", five levels with a rule each ----------

var CH2_5A = [
  { name: 'The Wobbly Woods', short: 'Dark woods! Pick up torches to see further.', ground: '#2b4a35', lightText: true,
    story: 'The woods are dark and wobbly. Little monsters bounce between the trees. Find the torches to light your way.',
    rule: 'Rule: it is dark. Torches make your light bigger.', wave: { small: 6, mid: 3, sleepy: 2 } },
  { name: 'Windy Hill', short: 'Windy hill! The wind pushes you about.', ground: '#8fcf6f', lightText: false,
    story: 'Up on the hill the wind huffs and puffs. It changes direction every few seconds. Beat the monsters while you wobble.',
    rule: 'Rule: the wind pushes you. It changes direction.', wave: { small: 5, mid: 3, archer: 2, bomber: 1 } },
  { name: 'Slippery Lake', short: 'Slippery ice! You slide when you move.', ground: '#d4eaf6', lightText: false,
    story: 'The lake is frozen and very shiny. Your boots slide like soap. Beat the monsters. Try not to bump into the walls.',
    rule: 'Rule: the ice is slippery. Plan your steps.', wave: { small: 5, mid: 3, slime: 3, shielded: 1 } },
  { name: 'The Tiny Tunnel', short: 'You are tiny! Monsters look huge.', ground: '#a9cf8a', lightText: false,
    story: 'A shrinking drop splashes on you. Now you are tiny! You are quick and hard to hit, but the monsters look huge.',
    rule: 'Rule: you are tiny. You run fast and are hard to hit.', wave: { small: 6, mid: 4, spider: 2 } },
  { name: 'The Trickster Castle', short: 'The king plays mirror tricks. Left and right swap!', ground: '#6a4a8a', lightText: true,
    story: 'The Trickster King jumps about on his throne. He has three silly tricks. Beat him and win back the crown!',
    rule: 'Rule: now and then the king swaps your left and right for a short while.', wave: { small: 3, mid: 2 }, last: 'trickking' }
];

// A fresh place object for chapter two level i. (The old places are never touched.)
function ch2Place5a(i) {
  var d = CH2_5A[i];
  var pl = {
    id: 'ch2_' + i, name: 'Chapter two: ' + d.name, blurb: '', ground: d.ground, lightText: d.lightText, custom: true, nostars: true,
    r5a: 'ch2', ch2i: i, story: d.story, wave: d.wave, mirrorT: 0, mirrorCool: 7, kingSeen: false, endSay: '', king: null
  };
  if (d.last) pl.last = d.last;
  pl.make = function () { return ch2Place5a(i); };
  pl.setup = function () {
    p.noHit = true;
    this.mirrorT = 0; this.mirrorCool = 7; this.kingSeen = false; this.endSay = '';
    if (i === 0) {
      this.dark = true;
      for (var k = 0; k < 5; k++) pickups.push({ type: 'torch', x: 80 + Math.random() * (W - 160), y: 80 + Math.random() * (H - 160) });
    }
    if (i === 1) { this.wind = true; this.windA = 0; this.windT = 3; }
    if (i === 2) this.slide = true;
  };
  pl.tick = function (dt) {
    if (i === 3) p.shrink = 1;
    if (i === 4) kingWatch5a(this, dt);
    return false;
  };
  pl.draw = function (c) { ch2Floor5a(c, this, i); };
  pl.things = function (c) {
    if (i >= 1 && i <= 3) placeNote(c, this, d.short);    // (not in the dark, and not over the boss bar)
    if (i === 4) kingThings5a(c, this);
  };
  return pl;
}

// The floor pictures of the five levels.
function ch2Floor5a(c, pl, i) {
  var k;
  if (i === 0) {
    c.fillStyle = 'rgba(0,0,0,0.25)';
    for (k = 0; k < 8; k++) { c.beginPath(); c.arc(60 + k * 100, 70 + (k * 67) % 360, 36, 0, 7); c.fill(); }
  } else if (i === 1) {
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2;
    var a = pl.windA || 0;
    for (k = 0; k < 14; k++) {
      var x = (k * 97 + clock * 150 * Math.cos(a) + 8000) % W, y = (k * 53 + clock * 150 * Math.sin(a) + 8000) % H;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(a) * 26, y - Math.sin(a) * 26); c.stroke();
    }
    c.strokeStyle = 'rgba(40,110,40,0.5)';
    for (k = 0; k < 12; k++) { c.beginPath(); c.moveTo(30 + k * 66, 90 + (k * 41) % 330); c.lineTo(36 + k * 66, 76 + (k * 41) % 330); c.stroke(); }
  } else if (i === 2) {
    c.strokeStyle = 'rgba(110,150,190,0.55)'; c.lineWidth = 2;
    for (k = 0; k < 9; k++) { c.beginPath(); c.moveTo(40 + k * 85, 40 + (k * 59) % 400); c.lineTo(90 + k * 85, 70 + (k * 59) % 400); c.lineTo(70 + k * 85, 100 + (k * 59) % 400); c.stroke(); }
  } else if (i === 3) {
    c.strokeStyle = 'rgba(40,120,50,0.5)'; c.lineWidth = 14; c.lineCap = 'round';
    for (k = 0; k < 8; k++) { c.beginPath(); c.moveTo(k * 110 + 20, H + 10); c.quadraticCurveTo(k * 110 + 50, H - 150, k * 110 + 20 + (k % 3) * 20, H - 250 - (k % 4) * 40); c.stroke(); }
    c.lineCap = 'butt';
  } else {
    for (k = 0; k < 40; k++) {
      c.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.1)';
      c.fillRect((k % 10) * 80, Math.floor(k / 10) * 125, 80, 125);
    }
    c.fillStyle = '#ffd84a';
    for (k = 0; k < 4; k++) { c.beginPath(); c.moveTo(70 + k * 220, 0); c.lineTo(100 + k * 220, 0); c.lineTo(85 + k * 220, 40); c.fill(); }
  }
}

// ---------- 2, 18: the Trickster King, a boss with three phases and silly speech ----------

KINDS.trickking = { r: 34, hp: 64, speed: 70, dmg: 1, bar: true };
SPECIAL_LOOKS.trickking = { name: 'The Trickster King', color: '#b05ad8' };

var KING_LINES5A = {
  start: ['Hee hee! You found my castle!', 'Catch me if you can!'],
  p2: ['Ooh, you are good! Time for my tricks!', 'Now you see me, now you do not!'],
  p3: ['Party time! Wheee!', 'I only wanted someone to play with!'],
  hit: ['Ouch! That tickles!', 'Hey! No fair!', 'Boing!', 'Hee hee, missed!'],
  end: 'Okay, okay! You win! Can I come to the party?'
};

// The king says something. The words show over his head for a few seconds.
function kingSay5a(m, text) { m.say = text; m.sayT = 3; }

var oldSpecial5a = special;
special = function (m, dt, tgt) {
  if (m.kind !== 'trickking') return oldSpecial5a(m, dt, tgt);
  m.t += dt;
  return kingTick5a(m, dt, tgt);
};

// Phase 1: bouncy balloons. Phase 2: he pops about. Phase 3: a wild party. He is only silly, never mean.
function kingTick5a(m, dt, tgt) {
  var a = Math.atan2(tgt.y - m.y, tgt.x - m.x), i;
  var ph = m.hp > m.maxHp * 2 / 3 ? 1 : m.hp > m.maxHp / 3 ? 2 : 3;
  m.sayT = Math.max(0, (m.sayT || 0) - dt);
  m.tt = (m.tt || 0) + dt;
  if (m.phase !== ph) {
    m.phase = ph; m.tt = 0;
    kingSay5a(m, ph === 1 ? r5aPick(KING_LINES5A.start) : ph === 2 ? r5aPick(KING_LINES5A.p2) : r5aPick(KING_LINES5A.p3));
    poof(m.x, m.y, '#e05fb5', 14);
    if (typeof confetti4 === 'function') confetti4(m.x, m.y, 16);
    if (ph > 1 && monsters.length < 6) { spawn('small', m.x - 60, m.y); spawn('small', m.x + 60, m.y); }
  }
  if (ph === 1) {
    moveToward(m, tgt.x, tgt.y, m.speed, dt);
    if (m.tt > 2.8) {
      m.tt = 0;
      for (i = -1; i <= 1; i++) badShots.push({ x: m.x, y: m.y, vx: Math.cos(a + i * 0.4) * 150, vy: Math.sin(a + i * 0.4) * 150, r: 10, color: '#ff8ad0' });
    }
  } else if (ph === 2) {
    moveToward(m, tgt.x, tgt.y, m.speed * 0.6, dt);
    if (m.tt > 3) {
      m.tt = 0;
      poof(m.x, m.y, '#b98cff', 12);
      placeInside(m, 170);
      poof(m.x, m.y, '#b98cff', 12);
      a = Math.atan2(tgt.y - m.y, tgt.x - m.x);
      for (i = -2; i <= 2; i++) badShots.push({ x: m.x, y: m.y, vx: Math.cos(a + i * 0.3) * 170, vy: Math.sin(a + i * 0.3) * 170, r: 9, color: '#7fd6ff' });
    }
  } else {
    moveToward(m, tgt.x, tgt.y, m.speed * 1.5, dt);
    if (m.tt > 2.6) {
      m.tt = 0;
      for (i = 0; i < 8; i++) badShots.push({ x: m.x, y: m.y, vx: Math.cos(i * 0.785 + clock) * 160, vy: Math.sin(i * 0.785 + clock) * 160, r: 9, color: i % 2 ? '#ffd84a' : '#ff8ad0' });
    }
  }
  keepIn(m);
  touchHero(m, tgt);
  return true;
}

// A silly line when the king is hit now and then.
var oldHurtMonster5a = hurtMonster;
hurtMonster = function (m, amount, push) {
  oldHurtMonster5a(m, amount, push);
  if (m && m.kind === 'trickking' && !(m.sayT > 0) && Math.random() < 0.3) kingSay5a(m, r5aPick(KING_LINES5A.hit));
};

// Watches the king: the mirror trick, and what he says when he is beaten.
function kingWatch5a(pl, dt) {
  var king = null;
  monsters.forEach(function (m) { if (m.kind === 'trickking') king = m; });
  if (king) {
    pl.kingSeen = true;
    pl.king = { x: king.x, y: king.y, r: king.r };
    if (king.phase >= 2) {
      pl.mirrorCool -= dt;
      if (pl.mirrorT <= 0 && pl.mirrorCool <= 0) {
        pl.mirrorT = 2.5; pl.mirrorCool = 9;
        toast('Silly mirror! Your left and right swap!');
      }
    }
  } else if (pl.kingSeen && !pl.endSay) {
    pl.endSay = KING_LINES5A.end;
    pl.mirrorT = 0;
  }
  if (pl.mirrorT > 0) pl.mirrorT = Math.max(0, pl.mirrorT - dt);
}

// Drawn on top: the king's speech and the mirror swirl over your head.
function kingThings5a(c, pl) {
  monsters.forEach(function (m) {
    if (m.kind === 'trickking' && m.sayT > 0 && m.say) drawBubble(c, m.say, m.x, Math.max(24, m.y - m.r - 26));
  });
  if (pl.endSay && pl.king) drawBubble(c, pl.endSay, pl.king.x, Math.max(24, pl.king.y - pl.king.r - 26));
  if (pl.mirrorT > 0) {
    c.strokeStyle = '#c07fff'; c.lineWidth = 3;
    for (var k = 0; k < 3; k++) {
      var a = clock * 6 + k * 2.1;
      c.beginPath(); c.arc(p.x + Math.cos(a) * 16, p.y - 36 + Math.sin(a) * 5, 4, 0, 7); c.stroke();
    }
  }
}

// The king's jester hat and silly grin, drawn on top of his round body.
var oldDrawExtras5a = drawExtras;
drawExtras = function (m, c) {
  oldDrawExtras5a(m, c);
  if (m.kind !== 'trickking') return;
  var r = m.r;
  c.fillStyle = '#e05fb5'; c.beginPath(); c.moveTo(-r * 0.7, -r * 0.7); c.lineTo(-r * 1.3, -r * 1.5 + Math.sin(clock * 6) * 3); c.lineTo(-r * 0.1, -r * 0.95); c.fill();
  c.fillStyle = '#4ab8ff'; c.beginPath(); c.moveTo(r * 0.7, -r * 0.7); c.lineTo(r * 1.3, -r * 1.5 - Math.sin(clock * 6) * 3); c.lineTo(r * 0.1, -r * 0.95); c.fill();
  c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(-r * 1.3, -r * 1.5 + Math.sin(clock * 6) * 3, 4, 0, 7); c.arc(r * 1.3, -r * 1.5 - Math.sin(clock * 6) * 3, 4, 0, 7); c.fill();
  crown5a(c, 0, -r * 0.95, r / 38);
  c.strokeStyle = '#7a1030'; c.lineWidth = 3;
  c.beginPath(); c.arc(0, r * 0.15, r * 0.4, 0.15, Math.PI - 0.15); c.stroke();
};

// ---------- chapter two: start a level, win a level, lose a level ----------

// The way in: cut-scene, then the level story and rule, then the fight.
function ch2Go5a(i) {
  ensure5a();
  p.r5a.ch2.open = true;
  p.r5a.ch2.at = i;
  diary('Chapter two: off to ' + CH2_5A[i].name + '.');
  cutscene5a(i, function () { ch2Intro5a(i); });
}

function ch2Intro5a(i) {
  var d = CH2_5A[i];
  var rule = el('p', d.rule);
  rule.style.color = '#ffe680';
  show([
    el('h2', 'Chapter two, level ' + (i + 1) + ': ' + d.name),
    el('p', d.story),
    rule,
    row([button('Fight!', 'big', function () { startPlace(ch2Place5a(i)); }), button('Back to camp', '', startCamp)])
  ]);
}

// You won a chapter two level.
function ch2Win5a() {
  ensure5a();
  var r = p.r5a, i = place.ch2i, first = i >= r.ch2.best, notes = [];
  if (typeof fightWon4d === 'function') fightWon4d(place.name, i === 4);
  p.coins += first ? 30 : 10;
  if (first) p.gems += 2;
  notes.push('Prize: ' + (first ? 30 : 10) + ' coins' + (first ? ' and 2 gems.' : '.'));
  if (first && i === 1) { p.maxHp += 1; p.hp += 1; notes.push('Bonus: one more heart!'); }
  if (first && i === 3) { p.sword += 1; notes.push('Bonus: a stronger weapon!'); }
  r.ch2.best = Math.max(r.ch2.best, i + 1);
  r.ch2.at = i < 4 ? i + 1 : 0;
  diary('Finished chapter two: ' + CH2_5A[i].name + '.');
  stat('places');
  if (i === 4) {
    if (p.noHit) legendDone5a('crown');
    r.ch2.done = true;
    crownScreen5a();
    return;
  }
  var parts = [el('h2', CH2_5A[i].name + ': done!'), el('p', 'The jester giggled away. The crown is still missing, so follow him!')];
  notes.forEach(function (n) { parts.push(el('p', n)); });
  parts.push(row([
    button('Next: ' + CH2_5A[i + 1].name, 'big', function () { ch2Go5a(i + 1); }),
    button('Back to camp', '', startCamp)
  ]));
  show(parts);
}

// You were knocked out in a chapter two level or one of the quest places. Nothing is lost.
function lost5a(text) {
  var pl = place;
  show([
    el('h2', 'Not this time!'),
    el('p', text || 'The tricks were too tricky. Never mind, heroes always have another go!'),
    row([
      button('Try again', 'big', function () { startPlace(pl.make ? pl.make() : pl); }),
      button('Back to camp', '', startCamp)
    ])
  ]);
}

// ---------- 19: the crown ceremony ----------

// Draws the ceremony at time t on a 520 by 200 canvas.
function crownDraw5a(c, t) {
  var k;
  c.fillStyle = '#f7d9a0'; c.fillRect(0, 0, 520, 200);
  c.fillStyle = '#c9a36a'; c.fillRect(0, 150, 520, 50);
  c.fillStyle = '#e2572b'; c.fillRect(190, 150, 140, 50);
  for (k = 0; k < 9; k++) {
    c.fillStyle = ['#ff5fb0', '#4ab8ff', '#ffd84a', '#7fff9f', '#b98cff'][k % 5];
    c.beginPath(); c.moveTo(20 + k * 60, 0); c.lineTo(50 + k * 60, 0); c.lineTo(35 + k * 60, 26); c.fill();
  }
  for (k = 0; k < 4; k++) person5a(c, k < 2 ? 40 + k * 70 : 340 + (k - 2) * 70, 150 + Math.abs(Math.sin(t * 5 + k)) * -10, FRIEND_LOOKS[k], k < 2 ? 0 : Math.PI, 0, 0.9);
  person5a(c, 260, 140, hero, Math.PI / 2, 0, 1.5);
  var drop = Math.min(1, t / 2.5);
  crown5a(c, 260, -10 + drop * 120, 1.1);
  jester5a(c, 470, 150, 0.8, t * 2, false);
  c.fillStyle = '#ffd84a';
  for (k = 0; k < 24; k++) { c.fillRect((k * 59 + t * 30) % 520, (k * 37 + t * 70) % 200, 5, 5); }
}

function crownScreen5a() {
  ensure5a();
  var r = p.r5a, first = !META.badges.chapter2 && !r.crowned;
  var cv = document.createElement('canvas');
  cv.width = 520; cv.height = 200;
  cv.style.cssText = 'border-radius:10px;max-width:100%;';
  var c = cv.getContext('2d'), t = 4, last = 0;
  cv.draw5a = function (sec) { t = sec; crownDraw5a(c, t); };
  function frame(now) {
    if (!cv.isConnected) return;
    if (!last) last = now;
    t += Math.min(0.1, (now - last) / 1000); last = now;
    crownDraw5a(c, t);
    requestAnimationFrame(frame);
  }
  var text = 'The Trickster King gives the crown back. "I am sorry," he says. "I just wanted to play." Everybody laughs, and he is invited to the party.';
  var prize = first ? 'Prize: one more heart, 10 gems, 100 coins and a statue of you in town!' : 'Prize: 30 coins. Your statue still stands in town.';
  if (first) { p.maxHp += 1; p.hp += 1; p.gems += 10; p.coins += 100; r.crowned = true; if (typeof ensureScore === 'function') { ensureScore(); p.score += 1000; } }
  else p.coins += 30;
  r.ch2.done = true;
  award('chapter2'); award('trickster');
  if (first) addTown5a(3);
  diary('I won back the golden crown! Crown ceremony!');
  show([
    el('h2', 'The crown ceremony'),
    cv,
    el('p', 'The Queen puts the golden crown on ' + hero.name + '. The whole camp cheers!'),
    el('p', text),
    el('p', prize),
    row([button('See the town', 'big', townScreen5a), button('Back to camp', '', startCamp)])
  ]);
  crownDraw5a(c, t);
  requestAnimationFrame(frame);
}

// ---------- the places: what happens when a chapter two level or a quest place is won or lost ----------

var oldPlaceWinScreen5a = placeWinScreen;
placeWinScreen = function () {
  if (place && place.r5a === 'ch2') { ch2Win5a(); return; }
  if (place && place.r5a) { advWin5a(); return; }
  oldPlaceWinScreen5a();
};

var oldPlaceLostScreen5a = placeLostScreen;
placeLostScreen = function () {
  if (place && place.r5a === 'ch2') { lost5a(); return; }
  if (place && place.r5a) { lost5a(place.lostText); return; }
  oldPlaceLostScreen5a();
};

// The mirror trick: swap left and right for a short while (the same trick as round4b.js).
var oldUpdate5a = update;
update = function (dt) {
  var flip = !!(p && place && place.r5a && place.mirrorT > 0 && playing);
  if (flip) flipControls();
  try {
    oldUpdate5a(dt);
  } finally {
    if (flip) flipControls();
  }
  if (p && playing && finds5a.length && fighting()) collectFinds5a();
};

// ---------- 12, 13, 15, 16, 17: the quest places (lamb, fire, rival race, sneaking, pet rescue) ----------

var ADVS5A = [
  { id: 'lamb', name: 'The lost lamb', help: 'Walk a lamb safely across.', text: 'A little lamb is lost! Walk it across the field to its pen on the right. Monsters give it a fright, so beat them first. The lamb follows you.',
    lostText: 'The lamb got too many frights and ran home. Try again!', coins: 25 },
  { id: 'fire', name: 'Guard the fire', help: 'Keep the camp fire safe.', text: 'Monsters want to stamp out the camp fire! Guard it. Each stamp takes one flame away. Do not let the last flame go out.',
    lostText: 'The fire went out. Never mind, we will light it again!', coins: 25 },
  { id: 'race', name: 'Race the rival', help: 'Get to the treasure first.', text: 'A rival hero wants the treasure too! Run to the chest before the rival gets there. Mud slows you down, so look out.',
    lostText: 'The rival got there first this time. Have another go!', coins: 30 },
  { id: 'sneak', name: 'Tiptoe past the guards', help: 'Do not wake the guards.', text: 'Sleepy guards stand in your way. When one opens its eyes, stay out of the yellow circle! If you get caught, you just go back to the start. No hearts are lost.',
    lostText: '', coins: 25 },
  { id: 'pet', name: 'Rescue your pet', help: 'Your pet is stuck in a cage.', text: 'Naughty monsters put your pet in a cage! Beat all the monsters, then run to the cage to let your pet out.',
    lostText: 'The monsters were too tough. Your pet is waiting. Try again!', coins: 30 }
];

function advById5a(id) { return ADVS5A.filter(function (a) { return a.id === id; })[0]; }

// A fresh place for one of the quest places.
function advPlace5a(id) {
  var a = advById5a(id);
  var pl = { id: 'adv5a_' + id, name: a.name, blurb: '', ground: '#9fd48f', custom: true, nostars: true, quiet: true, r5a: id, story: a.text, wave: {}, lostText: a.lostText };
  pl.make = function () { return advPlace5a(id); };
  if (id === 'lamb') {
    pl.wave = { small: 6, mid: 2 };
    pl.setup = function () {
      p.x = 80; p.y = 250; p.noHit = true;
      this.lamb = { x: 60, y: 280, r: 14, hp: 3, max: 3, hurt: 0 };
      this.goalObj = this.lamb;
    };
    pl.tick = function (dt) { lambTick5a(this, dt); return true; };
    pl.draw = function (c) { lambDraw5a(c, this); };
  } else if (id === 'fire') {
    pl.wave = { small: 8, mid: 3 };
    pl.ground = '#7fb86f';
    pl.setup = function () {
      p.x = 330; p.y = 330; p.noHit = true;
      this.fire = { x: 400, y: 250, hp: 8, max: 8, hurt: 0 };
      this.goalObj = this.fire;
    };
    pl.tick = function (dt) { fireTick5a(this, dt); return true; };
    pl.draw = function (c) { fireDraw5a(c, this); };
  } else if (id === 'race') {
    pl.wave = { small: 3 };
    pl.ground = '#c9e0a0';
    pl.setup = function () {
      p.x = 70; p.y = 250; p.noHit = true;
      this.chest = { x: 700, y: 140 + Math.random() * 220 };
      this.rival = { x: 370, y: this.chest.y < 250 ? this.chest.y + 230 : Math.max(80, this.chest.y - 230), look: { skin: '#e0ac69', hair: '#d9482b', shirt: '#2f6fd0', style: 'Spiky' } };
      this.goo = makePatches(5, 34, 50);
      this.gooSlow = 0.5;
      this.go = 1.5;     // a short wait before the rival runs, so you can see them
    };
    pl.tick = function (dt) { raceTick5a(this, dt); return true; };
    pl.draw = function (c) { raceDraw5a(c, this); };
  } else if (id === 'sneak') {
    pl.ground = '#b9a98a';
    pl.setup = function () {
      p.x = 50; p.y = 250; p.noHit = true;
      this.caught = 0; this.time = 0;
      this.exit = { x: 760, y: 250 };
      this.guards = [[240, 130], [240, 370], [430, 250], [610, 140], [610, 360]].map(function (g, k) {
        return { x: g[0], y: g[1], state: 'sleep', t: 1.5 + k * 0.9 + Math.random() * 2 };
      });
    };
    pl.tick = function (dt) { sneakTick5a(this, dt); return true; };
    pl.draw = function (c) { sneakDraw5a(c, this); };
  } else {
    pl.wave = { small: 5, mid: 3 };
    pl.ground = '#b4cf9a';
    pl.setup = function () {
      p.x = 120; p.y = 250; p.noHit = true;
      this.cage = { x: 700, y: 250, open: false };
    };
    pl.tick = function (dt) { petTick5a(this, dt); return true; };
    pl.draw = function (c) { petDraw5a(c, this); };
  }
  pl.things = function (c) { placeNote(c, this, a.help); };
  return pl;
}

// Some monsters walk to the lamb or to the fire instead of to you.
var oldAfterSpawn5a = afterSpawn;
afterSpawn = function (m) {
  oldAfterSpawn5a(m);
  if (place && (place.r5a === 'lamb' || place.r5a === 'fire') && m.kind !== 'dummy') m.goal5a = Math.random() < 0.55;
};

var oldTargetFor5a = targetFor;
targetFor = function (m) {
  if (m.goal5a && place && place.goalObj && !(m.charm > 0)) return { x: place.goalObj.x, y: place.goalObj.y };
  return oldTargetFor5a(m);
};

// A little heart row over a thing (the lamb).
function miniHearts5a(c, x, y, n, max) {
  for (var k = 0; k < max; k++) {
    c.fillStyle = k < n ? '#f23a4a' : 'rgba(0,0,0,0.3)';
    c.beginPath(); c.arc(x - (max - 1) * 7 + k * 14, y, 5, 0, 7); c.fill();
  }
}

// ---- the lost lamb ----
function lambTick5a(pl, dt) {
  var L = pl.lamb, spot = { x: p.x - Math.cos(p.facing) * 50, y: p.y - Math.sin(p.facing) * 50 + 8 }, d = dist(L, p);
  L.hurt = Math.max(0, L.hurt - dt);
  if (d > 60) moveToward(L, spot.x, spot.y, 200, dt);
  keepIn(L);
  monsters.forEach(function (m) {
    if (m.kind === 'dummy' || !isFoe(m)) return;
    if (L.hurt <= 0 && dist(m, L) < m.r + 14) {
      L.hurt = 1.2; L.hp -= 1;
      m.kx += (m.x - L.x) * 6; m.ky += (m.y - L.y) * 6;
      toast('Baa! The lamb got a fright.');
    }
  });
  if (L.hp <= 0) { lost5a(pl.lostText); return; }
  if (L.x > 715 && !monsters.length) placeWinScreen();
  else if (L.x > 715 && !pl.said) { pl.said = true; toast('Nearly home! Beat the last monsters.'); }
}

function lambDraw5a(c, pl) {
  var L = pl.lamb;
  c.fillStyle = '#8a5a2b'; c.fillRect(720, 150, 10, 200); c.fillRect(720, 150, 70, 8); c.fillRect(720, 342, 70, 8);
  c.fillStyle = 'rgba(0,0,0,0.55)'; c.font = 'bold 14px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText('Lamb pen', 768, 140); c.textAlign = 'left';
  c.save(); c.translate(L.x, L.y + Math.sin(clock * 8) * (dist(L, p) > 60 ? 2 : 0));
  c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 12, 14, 4, 0, 0, 7); c.fill();
  c.fillStyle = L.hurt > 0 && Math.floor(clock * 12) % 2 ? '#ffd0d0' : '#fffdf5';
  c.beginPath(); c.arc(-6, 0, 11, 0, 7); c.arc(6, -2, 10, 0, 7); c.arc(0, 4, 10, 0, 7); c.fill();
  c.fillStyle = '#3a3a3a'; c.beginPath(); c.arc(15, -4, 6, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.fillRect(16, -6, 2, 2);
  c.fillRect(-9, 11, 3, 6); c.fillRect(4, 11, 3, 6);
  c.restore();
  miniHearts5a(c, L.x, L.y - 24, L.hp, L.max);
}

// ---- guard the fire ----
function fireTick5a(pl, dt) {
  var f = pl.fire;
  f.hurt = Math.max(0, f.hurt - dt);
  monsters.forEach(function (m) {
    if (m.kind === 'dummy' || !isFoe(m)) return;
    if (f.hurt <= 0 && dist(m, f) < m.r + 30) {
      f.hurt = 0.9; f.hp -= 1;
      m.kx += (m.x - f.x) * 8; m.ky += (m.y - f.y) * 8;
      toast('Stomp! A flame went out.');
    }
  });
  if (f.hp <= 0) { lost5a(pl.lostText); return; }
  if (!queue.length && !monsters.length) {
    clearTimer += dt;
    p.dancing = true;
    if (clearTimer > 1.6) { p.dancing = false; placeWinScreen(); }
  }
}

function fireDraw5a(c, pl) {
  var f = pl.fire, k;
  c.fillStyle = '#6a5a4a';
  for (k = 0; k < 8; k++) { c.beginPath(); c.arc(f.x + Math.cos(k * 0.785) * 34, f.y + 12 + Math.sin(k * 0.785) * 14, 8, 0, 7); c.fill(); }
  c.fillStyle = '#5a3a1e'; c.fillRect(f.x - 26, f.y + 4, 52, 8);
  for (k = 0; k < f.max; k++) {
    if (k >= f.hp) continue;
    var ang = (k / f.max) * 6.28 + 0.4, fx = f.x + Math.cos(ang) * 16, fy = f.y + 6 + Math.sin(ang) * 6;
    var h = 22 + Math.abs(Math.sin(clock * 7 + k)) * 12;
    c.fillStyle = k % 2 ? '#ff8a2a' : '#ffd84a';
    c.beginPath(); c.moveTo(fx - 7, fy); c.lineTo(fx, fy - h); c.lineTo(fx + 7, fy); c.fill();
  }
  miniHearts5a(c, f.x, f.y - 52, f.hp, f.max);
}

// ---- race the rival ----
function raceTick5a(pl, dt) {
  var R = pl.rival, C = pl.chest;
  pl.go -= dt;
  if (pl.go <= 0) moveToward(R, C.x, C.y, 140, dt);
  if (heroNear(C, 34)) { pl.lead = dist(R, C); placeWinScreen(); return; }
  if (dist(R, C) < 20) lost5a(pl.lostText);
}

function raceDraw5a(c, pl) {
  var C = pl.chest, R = pl.rival;
  if (pl.goo) drawGoo(c, 'rgba(120,80,40,0.65)', 'rgba(255,255,255,0.3)');
  c.fillStyle = '#8a5a2b'; c.fillRect(C.x - 20, C.y - 12, 40, 26);
  c.fillStyle = '#ffd84a'; c.fillRect(C.x - 20, C.y - 4, 40, 5); c.fillRect(C.x - 3, C.y - 8, 6, 12);
  star5a(c, C.x, C.y - 28 + Math.sin(clock * 4) * 3, 8, '#ffd84a');
  person5a(c, R.x, R.y, R.look, Math.atan2(C.y - R.y, C.x - R.x), pl.go <= 0 ? clock * 12 : 0, 1);
  c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText('Rival', R.x, R.y - 42); c.textAlign = 'left';
}

// ---- tiptoe past the guards ----
// A guard sleeps, then stirs for a moment (a warning), then has its eyes wide open. Stay out of its circle then.
var GUARD_R5A = 85;

function sneakTick5a(pl, dt) {
  pl.time += dt;
  pl.guards.forEach(function (g) {
    if (GUARD5A_RATE <= 0) { g.state = 'sleep'; return; }
    g.t -= dt;
    if (g.t <= 0) {
      if (g.state === 'sleep') { g.state = 'stir'; g.t = 0.7; }
      else if (g.state === 'stir') { g.state = 'awake'; g.t = 1.6; }
      else { g.state = 'sleep'; g.t = (2.4 + Math.random() * 2.6) / GUARD5A_RATE; }
    }
    if (g.state === 'awake' && dist(g, p) < GUARD_R5A) {
      pl.caught += 1;
      p.x = 50; p.y = 250;
      g.state = 'sleep'; g.t = 3;
      toast('Oops! A guard saw you. Back to the start. No hearts lost!');
    }
  });
  if (dist(pl.exit, p) < 40) placeWinScreen();
}

function sneakDraw5a(c, pl) {
  c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 205, W, 90);
  c.fillStyle = '#6aa84a'; c.fillRect(740, 200, 60, 100);
  c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = 'bold 14px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText('Start', 40, 290); c.fillText('Exit', 770, 190); c.textAlign = 'left';
  pl.guards.forEach(function (g) {
    var awake = g.state === 'awake';
    if (awake) { c.fillStyle = 'rgba(255,230,80,0.35)'; c.beginPath(); c.arc(g.x, g.y, GUARD_R5A, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,200,0,0.8)'; c.lineWidth = 2; c.stroke(); }
    else if (g.state === 'stir') { c.strokeStyle = 'rgba(255,200,0,0.5)'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.arc(g.x, g.y, GUARD_R5A, 0, 7); c.stroke(); c.setLineDash([]); }
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(g.x, g.y + 18, 16, 5, 0, 0, 7); c.fill();
    c.fillStyle = '#5a6a8a'; c.beginPath(); c.ellipse(g.x, g.y + 4, 14, 16, 0, 0, 7); c.fill();
    c.fillStyle = '#ffe0bd'; c.beginPath(); c.arc(g.x, g.y - 14, 10, 0, 7); c.fill();
    c.fillStyle = '#8a8a9a'; c.beginPath(); c.arc(g.x, g.y - 17, 11, Math.PI, 0); c.fill(); c.fillRect(g.x - 11, g.y - 18, 22, 3);
    c.fillStyle = '#222';
    if (awake) { c.beginPath(); c.arc(g.x - 4, g.y - 13, 2.5, 0, 7); c.arc(g.x + 4, g.y - 13, 2.5, 0, 7); c.fill(); }
    else { c.fillRect(g.x - 7, g.y - 13, 6, 2); c.fillRect(g.x + 1, g.y - 13, 6, 2); }
    c.font = 'bold 14px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillStyle = awake ? '#c0283a' : 'rgba(0,0,0,0.55)';
    c.fillText(awake ? '!' : g.state === 'stir' ? '?' : 'Zzz', g.x + 18, g.y - 28);
    c.textAlign = 'left';
  });
}

// ---- rescue your pet ----
function petTick5a(pl, dt) {
  if (!queue.length && !monsters.length) {
    if (!pl.cage.open) { pl.cage.open = true; toast('The cage is open! Run to your pet!'); }
    if (heroNear(pl.cage, 44)) placeWinScreen();
  }
}

function petDraw5a(c, pl) {
  var g = pl.cage;
  drawPetOn(c, p.buddy && PETS[p.buddy] ? p.buddy : 'puppy', g.x, g.y);
  c.strokeStyle = '#4a4a55'; c.lineWidth = 4;
  for (var i = -2; i <= 2; i++) {
    if (g.open && i > -2) continue;
    c.beginPath(); c.moveTo(g.x + i * 14, g.y - 38); c.lineTo(g.x + i * 14, g.y + 34); c.stroke();
  }
  c.strokeRect(g.x - 34, g.y - 38, 68, 72);
  if (!g.open) drawBubble(c, 'Help!', g.x, g.y - 50);
  else drawBubble(c, 'Thank you!', g.x, g.y - 50);
}

// ---------- winning a quest place: a prize, a point for the town, and maybe a legend task ----------

function advWin5a() {
  ensure5a();
  var pl = place, id = pl.r5a, a = advById5a(id), r = p.r5a;
  var first = !r.adv[id];
  if (typeof fightWon4d === 'function') fightWon4d(a.name, false);
  r.adv[id] += 1;
  var coins = first ? a.coins : 10;
  p.coins += coins;
  if (first) { p.gems += 2; addTown5a(1); }
  diary('Finished the quest: ' + a.name + '.');
  var extra = '';
  if (id === 'sneak') {
    if (pl.caught === 0) { legendDone5a('sneak'); extra = ' Not caught even once!'; award('sneaky'); }
    else extra = ' You were caught ' + pl.caught + ' time' + (pl.caught > 1 ? 's' : '') + '. Try for none!';
  }
  if (id === 'lamb' && pl.lamb.hp === pl.lamb.max) { legendDone5a('lamb'); extra = ' The lamb was never scared!'; }
  if (id === 'fire' && pl.fire.hp === pl.fire.max) { legendDone5a('fire'); extra = ' Not one flame went out!'; }
  if (id === 'race') {
    extra = pl.lead > 150 ? ' You were miles ahead!' : ' A close one!';
    if (pl.lead > 150) legendDone5a('race');
  }
  var text = id === 'lamb' ? 'The lamb skips into its pen. "Baa!" it says, which means thank you.'
    : id === 'fire' ? 'The camp fire crackles happily. Everyone sits round it and sings.'
    : id === 'race' ? 'You open the chest. It is full of shiny things. The rival shakes your hand. "Good race!"'
    : id === 'sneak' ? 'You tiptoe out of the gate. Behind you, the guards snore on.'
    : 'Your pet jumps out of the cage and licks your face. Hooray!';
  show([
    el('h2', a.name + ': done!'),
    el('p', text + extra),
    el('p', 'Prize: ' + coins + ' coins' + (first ? ' and 2 gems.' : '.')),
    row([button('Back to town', 'big', townScreen5a), button('Back to camp', '', startCamp)])
  ]);
}

BADGES.push({ id: 'sneaky', name: 'Tiptoe Hero', how: 'Sneak past the guards without being caught.' });

// ---------- 7, 14: things lying on the floor (apples, hats, shells and star pieces) ----------

var finds5a = [];    // { x, y, q: town quest id, thing } or { x, y, star: place id }

var oldClearArena5a = clearArena;
clearArena = function () {
  oldClearArena5a();
  finds5a = [];
};

// Which places hide a star piece? The first ten ordinary fighting places on the world map.
function starPlaces5a() {
  return sidePlaces().slice(0, 10);
}

function starCount5a() {
  ensure5a();
  return Object.keys(p.r5a.stars).length;
}

// Puts the things for open town quests on the floor, and the star piece of this place if it is still missing.
function spawnFinds5a(pl) {
  if (!p || !arenaOn()) return;
  ensure5a();
  var r = p.r5a;
  if (FIND5A_RATE > 0 && Math.random() < FIND5A_RATE) {
    TQ5A.forEach(function (q) {
      var t = r.tq[q.id];
      if (q.kind !== 'find' || !t || t.state !== 'on') return;
      for (var k = t.got; k < q.need; k++) {
        var s = freeSpot(110, 50);
        finds5a.push({ x: s.x, y: s.y, q: q.id, thing: q.thing });
      }
    });
  }
  if (pl && STAR5A_RATE > 0 && !r.stars[pl.id] && starPlaces5a().indexOf(pl) >= 0) {
    var st = freeSpot(130, 50);
    finds5a.push({ x: st.x, y: st.y, star: pl.id });
  }
}

var oldStartLevel5a = startLevel;
startLevel = function () {
  oldStartLevel5a();
  spawnFinds5a(null);
};

var oldStartPlace5a = startPlace;
startPlace = function (pl) {
  oldStartPlace5a(pl);
  if (!pl.r5a && !pl.mini && !pl.race && !pl.arena && !pl.custom && !pl.rush && !pl.daily) spawnFinds5a(pl);
};

function collectFinds5a() {
  finds5a = finds5a.filter(function (f) {
    if (!heroNear(f, 30)) return true;
    if (f.star) {
      p.r5a.stars[f.star] = true;
      beep(880, 0.15);
      var n = starCount5a();
      toast('Star piece found! ' + n + ' of 10.');
      diary('Found a star piece (' + n + ' of 10).');
      if (n >= 10) starsDone5a();
    } else foundThing5a(f.q);
    return false;
  });
}

// All ten star pieces: they make a big star.
function starsDone5a() {
  award('starfinder');
  p.gems += 5; p.coins += 50;
  addTown5a(1);
  legendDone5a('stars');
  toast('All ten star pieces! They make a big star. Prize: 5 gems and 50 coins!');
}

// Draws the things on the floor (under the monsters).
function drawFinds5a() {
  var c = ctx;
  finds5a.forEach(function (f) {
    var bob = Math.sin(clock * 4 + f.x) * 3, x = f.x, y = f.y + bob;
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(f.x, f.y + 14, 11, 4, 0, 0, 7); c.fill();
    if (f.star) {
      c.fillStyle = 'rgba(255,240,150,0.45)'; c.beginPath(); c.arc(x, y, 18 + Math.sin(clock * 6) * 3, 0, 7); c.fill();
      star5a(c, x, y, 13, '#ffd84a');
    } else if (f.thing === 'apple') {
      c.fillStyle = '#d9302b'; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill();
      c.fillStyle = '#3f9f3f'; c.beginPath(); c.ellipse(x + 4, y - 11, 6, 3, -0.5, 0, 7); c.fill();
      c.fillStyle = '#5a3a1e'; c.fillRect(x - 1, y - 14, 2, 5);
    } else if (f.thing === 'hat') {
      c.fillStyle = '#e05fb5'; c.beginPath(); c.ellipse(x, y + 3, 17, 6, 0, 0, 7); c.fill();
      c.beginPath(); c.arc(x, y, 10, Math.PI, 0); c.fill();
      c.fillStyle = '#ffd84a'; c.fillRect(x - 10, y - 2, 20, 3);
    } else {
      c.fillStyle = '#ffd0e0'; c.beginPath(); c.arc(x, y, 10, Math.PI, 0); c.lineTo(x + 10, y + 6); c.lineTo(x - 10, y + 6); c.fill();
      c.strokeStyle = '#d98aaa'; c.lineWidth = 2;
      for (var k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x + k * 5, y + 5); c.lineTo(x + k * 3, y - 8); c.stroke(); }
    }
  });
}

var oldDrawFurniture5a = drawFurniture;
drawFurniture = function () {
  oldDrawFurniture5a();
  if (finds5a.length) drawFinds5a();
};

// ---------- counting kills and wins for the town quests ----------

var oldBeatMonster5a = beatMonster;
beatMonster = function (m) {
  oldBeatMonster5a(m);
  if (m.kind !== 'dummy' && m.kind !== 'tagger' && m.kind !== 'friendly' && !(place && place.party)) tick5a('kills', 1);
};

if (typeof fightWon4d === 'function') {
  var oldFightWon5a = fightWon4d;
  fightWon4d = function (what, boss) {
    oldFightWon5a(what, boss);
    tick5a('wins', 1);
  };
}

// ---------- legend tasks (23) ----------

var LEGENDS5A = [
  { id: 'sneak', name: 'Mouse feet', how: 'Tiptoe past the guards and never get caught.' },
  { id: 'lamb', name: 'Shepherd star', how: 'Bring the lost lamb home without it getting a fright.' },
  { id: 'fire', name: 'Fire keeper', how: 'Guard the camp fire so no flame goes out.' },
  { id: 'race', name: 'Lightning feet', how: 'Beat the rival to the treasure by a long way.' },
  { id: 'crown', name: 'Gentle king tamer', how: 'Beat the Trickster King without a single hit.' },
  { id: 'stars', name: 'Star collector', how: 'Find all ten star pieces.' }
];

function legendCount5a() {
  ensure5a();
  var n = 0;
  LEGENDS5A.forEach(function (l) { if (p.r5a.legend[l.id]) n += 1; });
  return n;
}

// A legend task is done. The prize is 5 gems the first time.
function legendDone5a(id) {
  ensure5a();
  if (p.r5a.legend[id]) return;
  var l = LEGENDS5A.filter(function (x) { return x.id === id; })[0];
  if (!l) return;
  p.r5a.legend[id] = true;
  p.gems += 5;
  toast('Legend task done: ' + l.name + '! 5 gems!');
  diary('Did a legend task: ' + l.name + '.');
  if (legendCount5a() >= LEGENDS5A.length) award('legend5a');
}

function legendScreen5a() {
  ensure5a();
  var box = el('div', '', 'col');
  box.style.cssText = 'align-items:stretch;gap:4px;max-width:560px;width:100%;';
  LEGENDS5A.forEach(function (l) {
    var done = !!p.r5a.legend[l.id];
    var line = el('div', (done ? 'DONE: ' : 'Not yet: ') + l.name + '. ' + l.how);
    line.style.cssText = 'font-size:15px;text-align:left;padding:5px 10px;border-radius:8px;background:' + (done ? 'rgba(80,200,100,0.35)' : 'rgba(255,255,255,0.12)');
    box.appendChild(line);
  });
  show([
    el('h2', 'Legend tasks'),
    el('p', 'These are very hard and totally optional. Each one gives 5 gems. Done: ' + legendCount5a() + ' of ' + LEGENDS5A.length + '.'),
    box,
    button('Back', 'big', menu5a)
  ]);
}

// ---------- 6: the home town ----------

// Draws the town on a 570 by 190 canvas.
function drawTown5a(c) {
  var r = p.r5a, k;
  c.fillStyle = '#9fd8f5'; c.fillRect(0, 0, 570, 190);
  c.fillStyle = '#7fbf5f'; c.fillRect(0, 120, 570, 70);
  c.fillStyle = '#d9c9a0'; c.fillRect(0, 150, 570, 18);
  var roofs = ['#d9482b', '#8f5fe0', '#e8a02e', '#3f8fe0', '#3fae5f'];
  TQ5A.forEach(function (q, i) {
    var x = 20 + i * 100, st = tqState5a(q.id);
    c.fillStyle = '#f2e6c8'; c.fillRect(x, 80, 76, 56);
    c.fillStyle = roofs[i]; c.beginPath(); c.moveTo(x - 6, 82); c.lineTo(x + 38, 44); c.lineTo(x + 82, 82); c.fill();
    c.fillStyle = '#5a3a1e'; c.fillRect(x + 30, 104, 16, 32);
    c.fillStyle = '#9fd8f5'; c.fillRect(x + 8, 92, 14, 14); c.fillRect(x + 54, 92, 14, 14);
    c.fillStyle = 'rgba(0,0,0,0.65)'; c.font = 'bold 11px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText(q.first, x + 38, 150 + 11);
    if (st === 'none' || st === 'ready' || giftReady5a(q.id)) {
      c.fillStyle = st === 'ready' || st === 'done' ? '#4adf5a' : '#ffd84a';
      c.beginPath(); c.arc(x + 38, 34, 9, 0, 7); c.fill();
      c.fillStyle = '#222'; c.font = 'bold 14px Trebuchet MS, sans-serif'; c.fillText('!', x + 38, 39);
    }
    c.textAlign = 'left';
  });
  // the town stars across the sky
  var n = townStars5a();
  for (k = 0; k < 5; k++) star5a(c, 14 + k * 19, 11, 8, k < n ? '#ffd84a' : 'rgba(255,255,255,0.55)');
  // the statue of the hero (idea 25)
  if (r.ch2.done) {
    c.fillStyle = '#9a9aa8'; c.fillRect(522, 116, 40, 22);
    person5a(c, 542, 100, { skin: '#b6b6c4', hair: '#8a8a98', shirt: '#a4a4b4', style: hero.style || 'Short' }, Math.PI / 2, 0, 1);
    crown5a(c, 542, 74, 0.55);
    c.fillStyle = 'rgba(0,0,0,0.65)'; c.font = 'bold 10px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Statue', 542, 150 + 11); c.textAlign = 'left';
  }
}

function townScreen5a() {
  ensure5a();
  var r = p.r5a;
  var cv = document.createElement('canvas');
  cv.width = 570; cv.height = 190;
  cv.style.cssText = 'border-radius:10px;max-width:100%;';
  drawTown5a(cv.getContext('2d'));
  var buttons = TQ5A.map(function (q) {
    var st = tqState5a(q.id), tag = st === 'ready' ? ' (done!)' : st === 'on' ? ' (busy)' : st === 'done' ? (giftReady5a(q.id) ? ' (gift!)' : ' (thanks)') : ' (new)';
    return button(q.first + tag, 'pick' + (st === 'ready' || giftReady5a(q.id) ? ' on' : ''), function () { houseScreen5a(q.id); });
  });
  show([
    el('h2', 'Home town'),
    cv,
    el('p', 'Town stars: ' + townStars5a() + ' of 5. Help people and the town likes you more!' + (r.ch2.done ? ' Look, your statue!' : '')),
    row(buttons),
    button('Back', 'big', menu5a)
  ]);
}

function houseScreen5a(id) {
  ensure5a();
  var q = tqById5a(id), t = p.r5a.tq[id], st = tqState5a(id);
  var parts = [el('h2', q.house + ': ' + q.who)];
  var line = [];
  if (st === 'none') {
    parts.push(el('p', q.story));
    parts.push(el('p', 'Prize: ' + tqPrize5a(q) + '.'));
    line.push(button('I will help!', 'big', function () {
      p.r5a.tq[id] = { state: 'on', got: 0 };
      diary('I promised to help ' + q.who + ': ' + q.title + '.');
      houseScreen5a(id);
    }));
  } else if (st === 'on') {
    parts.push(el('p', q.story));
    parts.push(el('p', 'Your task: ' + t.got + ' of ' + q.need + (q.kind === 'find' ? ' ' + q.thing + 's. Look on the floor in your fights!' : q.kind === 'kills' ? ' monsters beaten.' : ' fights won.')));
  } else if (st === 'ready') {
    parts.push(el('p', 'You did it! Tell ' + q.who + '.'));
    line.push(button('Tell ' + q.first + '!', 'big', function () {
      finishTown5a(id);
      houseScreen5a(id);
    }));
  } else {
    parts.push(el('p', q.done));
    if (giftReady5a(id)) {
      line.push(button('Take the thank-you gift', 'big', function () { takeGift5a(id); houseScreen5a(id); }));
    } else if (p.r5a.gifts[id] && p.r5a.gifts[id].state === 'taken') {
      parts.push(el('p', q.first + ' says: "Thank you again! The gift was ' + q.gift.text + '."'));
    } else {
      parts.push(el('p', 'Come back after another fight. There might be a thank-you gift!'));
    }
  }
  if (id === 'bun') line.push(button(p.r5a.cake.solved ? 'The cake mystery (solved)' : 'The missing cake!', '', cakeScreen5a));
  line.push(button('Back to town', '', townScreen5a));
  parts.push(row(line));
  show(parts);
}

// ---------- 11: the detective quest, who took the cake? ----------

var SUSPECTS5A = [
  { name: 'Fizz the fox', clues: ['There is orange fur stuck on the window.', 'The paw prints have four toes and little claws.', 'A big bushy tail swept a line in the flour.'],
    sorry: 'Fizz looks at his paws. "It smelled so good. Nobody ever gave me a cake. I am sorry."' },
  { name: 'Gus the goose', clues: ['A white feather is stuck on the window.', 'The footprints are wide and flat, like little paddles.', 'The dog heard a loud HONK in the night.'],
    sorry: 'Gus ruffles his feathers. "HONK! I was so hungry. I am sorry."' },
  { name: 'Mimi the mouse', clues: ['A tiny crumb trail leads to the window.', 'The footprints are as small as buttons.', 'A long thin tail line is drawn in the icing.'],
    sorry: 'Mimi hides behind her tail. "Squeak! I only wanted a tiny bit. I am sorry."' }
];
var CLUE_SPOTS5A = ['The window', 'The floor', 'The icing bowl'];

function cakeScreen5a() {
  ensure5a();
  var k = p.r5a.cake;
  if (k.culprit < 0 || k.culprit > 2) k.culprit = Math.floor(Math.random() * 3);
  var S = SUSPECTS5A[k.culprit];
  if (k.solved) {
    show([
      el('h2', 'The cake mystery: solved!'),
      el('p', 'It was ' + S.name + '. Baker Bun baked a huge new cake, and everybody shared it.'),
      button('Back to the bakery', 'big', function () { houseScreen5a('bun'); })
    ]);
    return;
  }
  var parts = [
    el('h2', 'Who took the cake?'),
    el('p', 'Baker Bun made a big cake for the party. Now it is gone! Look for three clues, then pick who did it.')
  ];
  var found = 0, clueBox = el('div', '', 'col');
  clueBox.style.cssText = 'align-items:stretch;gap:3px;max-width:520px;';
  k.clues.forEach(function (got, i) {
    if (!got) return;
    found += 1;
    var l = el('div', 'Clue ' + found + ': ' + S.clues[i]);
    l.style.cssText = 'font-size:15px;text-align:left;background:rgba(255,230,128,0.25);border-radius:8px;padding:4px 10px;';
    clueBox.appendChild(l);
  });
  if (found) parts.push(clueBox);
  if (found < 3) {
    parts.push(row(CLUE_SPOTS5A.map(function (name, i) {
      return button(k.clues[i] ? name + ' (looked)' : 'Look at ' + name.toLowerCase(), 'pick' + (k.clues[i] ? ' on' : ''), function () { k.clues[i] = true; cakeScreen5a(); });
    })));
  } else {
    parts.push(el('p', 'Who did it?'));
    parts.push(row(SUSPECTS5A.map(function (s, i) { return button(s.name, 'pick', function () { guessCake5a(i); }); })));
  }
  parts.push(button('Back', '', function () { houseScreen5a('bun'); }));
  show(parts);
}

function guessCake5a(g) {
  var k = p.r5a.cake;
  if (g !== k.culprit) {
    show([
      el('h2', 'Not ' + SUSPECTS5A[g].name + '!'),
      el('p', SUSPECTS5A[g].name + ' was far away, and has a cake crumb-free tummy. Read the clues again and have another guess.'),
      button('Look at the clues', 'big', cakeScreen5a)
    ]);
    return;
  }
  var S = SUSPECTS5A[g];
  k.solved = true;
  p.coins += 30; p.gems += 2;
  award('cakedetective');
  addTown5a(1);
  diary('I solved the cake mystery. It was ' + S.name + '.');
  show([
    el('h2', 'You solved it!'),
    el('p', 'It was ' + S.name + '!'),
    el('p', S.sorry),
    el('p', 'Baker Bun smiles. "Never mind. Let us bake a new cake, all of us together!" Prize: 30 coins and 2 gems.'),
    button('Back to the bakery', 'big', function () { houseScreen5a('bun'); })
  ]);
}

// ---------- the town board: the lamb, fire, race, sneak and pet quests ----------

function boardScreen5a() {
  ensure5a();
  var cards = ADVS5A.map(function (a) {
    var n = p.r5a.adv[a.id];
    return modeCard(a.name + (n ? ' (done)' : ''), a.help, function () { advIntro5a(a.id); });
  });
  show([
    el('h2', 'Town board'),
    el('p', 'Five small adventures. Pick one!'),
    row(cards),
    button('Back', 'big', menu5a)
  ]);
}

function advIntro5a(id) {
  var a = advById5a(id);
  show([
    el('h2', a.name),
    el('p', a.text),
    row([button('Go!', 'big', function () { startPlace(advPlace5a(id)); }), button('Back', '', boardScreen5a)])
  ]);
}

// ---------- 8: the quest log, reading every open quest in the game ----------

// Builds the list of open quests. It only reads: nothing here changes a quest.
function questList5a() {
  ensure5a();
  var list = [], r = p.r5a, i;
  if (typeof QUESTS !== 'undefined' && level >= 0 && level < QUESTS.length && !(p.questsDone && p.questsDone[level]) && typeof questText === 'function' && myth) {
    list.push({ tag: 'Story', text: 'Level ' + (level + 1) + ': ' + myth.people[level] + ' asks: ' + questText(QUESTS[level]) });
  }
  if (typeof quest !== 'undefined' && quest && quest.info && !quest.done && typeof quest.key === 'string') {
    list.push({ tag: 'Camp job', text: questText(quest.info) + ' (' + quest.got + ' of ' + quest.info.count + ')' });
  }
  if (p.sideQ) {
    list.push({ tag: 'Side job', text: p.sideQ.who + ': carry ' + p.sideQ.thing + ' from ' + placeName(p.sideQ.from) + ' to ' + placeName(p.sideQ.to) + '.' });
  }
  if (typeof piecesFound === 'function' && !mapWhole()) {
    list.push({ tag: 'Treasure', text: 'Find map pieces: ' + piecesFound() + ' of ' + PIECE_COUNT + '.' });
  }
  if (typeof ensure4d === 'function' && typeof FQ4D !== 'undefined') {
    ensure4d();
    for (i = 0; i < FQ4D.length; i++) {
      var t = p.r4d.fq[i];
      if (t && (t.state === 'on' || t.state === 'ready')) list.push({ tag: 'Friend', text: r5aFriend(i) + ': ' + FQ4D[i].title + ' (' + questStatus4d(i) + ')' });
    }
    var g = p.r4d.gt;
    if (g && (g.state === 'on' || g.state === 'ready')) {
      list.push({ tag: 'God letter', text: g.from + ' asks: ' + LETTERS4D[g.idx].text + ' (' + (g.state === 'ready' ? 'done! Collect it' : g.got + ' of ' + g.need) + ')' });
    }
  }
  TQ5A.forEach(function (q) {
    var st = tqState5a(q.id), t2 = r.tq[q.id];
    if (st === 'on') list.push({ tag: 'Town', text: q.who + ': ' + q.title + ' (' + t2.got + ' of ' + q.need + ')' });
    if (st === 'ready') list.push({ tag: 'Town', text: q.who + ': done! Go and tell them.' });
    if (st === 'done' && giftReady5a(q.id)) list.push({ tag: 'Gift', text: q.who + ' has a thank-you gift for you.' });
  });
  var fresh = TQ5A.filter(function (q) { return tqState5a(q.id) === 'none'; }).length;
  if (fresh) list.push({ tag: 'Town', text: fresh + ' townsperson' + (fresh > 1 ? 's need' : ' needs') + ' help. Visit the Home town.' });
  if (!r.cake.solved) list.push({ tag: 'Mystery', text: 'Who took the cake? Clues found: ' + r.cake.clues.filter(function (x) { return x; }).length + ' of 3.' });
  var left = starPlaces5a().filter(function (pl) { return !r.stars[pl.id]; });
  if (starCount5a() < 10) list.push({ tag: 'Stars', text: 'Star pieces: ' + starCount5a() + ' of 10. Still hiding in: ' + left.slice(0, 3).map(function (pl) { return pl.name; }).join(', ') + (left.length > 3 ? ' and more' : '') + '.' });
  if (storyDone5a() && !r.ch2.done) list.push({ tag: 'Chapter two', text: r.ch2.open ? 'Carry on: level ' + (r.ch2.at + 1) + ', ' + CH2_5A[Math.min(4, r.ch2.at)].name + '.' : 'Start chapter two: The Lost Crown.' });
  var open = ADVS5A.filter(function (a) { return !r.adv[a.id]; });
  if (open.length) list.push({ tag: 'Town board', text: open.length + ' small adventure' + (open.length > 1 ? 's' : '') + ' waiting: ' + open.map(function (a) { return a.name; }).join(', ') + '.' });
  return list;
}

function logScreen5a(page) {
  var list = questList5a(), per = 6, pages = Math.max(1, Math.ceil(list.length / per));
  page = Math.max(0, Math.min(pages - 1, page || 0));
  var box = el('div', '', 'col');
  box.style.cssText = 'align-items:stretch;gap:4px;max-width:580px;width:100%;';
  var tagColours = { Story: '#ffd84a', 'Camp job': '#ffb36a', 'Side job': '#7fd6ff', Friend: '#ff9ad5', 'God letter': '#c9a0ff', Town: '#7fe87f', Gift: '#7fe87f' };
  list.slice(page * per, page * per + per).forEach(function (it) {
    var line = el('div', '');
    line.style.cssText = 'font-size:15px;text-align:left;padding:4px 10px;border-radius:8px;background:rgba(255,255,255,0.12);';
    var tag = el('span', it.tag + ': ');
    tag.style.cssText = 'font-weight:bold;color:' + (tagColours[it.tag] || '#ffe680') + ';';
    line.appendChild(tag);
    line.appendChild(document.createTextNode(it.text));
    box.appendChild(line);
  });
  if (!list.length) box.appendChild(el('p', 'No open quests. Visit the Home town to find some!'));
  var line2 = [];
  if (page > 0) line2.push(button('< Back a page', '', function () { logScreen5a(page - 1); }));
  line2.push(button('Back', 'big', menu5a));
  if (page < pages - 1) line2.push(button('More >', '', function () { logScreen5a(page + 1); }));
  show([el('h2', 'Quest log'), el('p', 'Open quests: ' + list.length + '.'), box, row(line2)]);
}

// ---------- 10: the "What next?" owl ----------

// A list of things to do, the best first.
function ideas5a() {
  ensure5a();
  var r = p.r5a, out = [], i;
  if (typeof ensure4d === 'function') {
    ensure4d();
    for (i = 0; i < 5; i++) if (p.r4d.fq[i] && p.r4d.fq[i].state === 'ready') out.push('Tell ' + r5aFriend(i) + ' you finished the quest. Look in Friends and story.');
    if (p.r4d.gt && p.r4d.gt.state === 'ready') out.push('Your god parent letter task is done. Open God letters and collect the prize!');
  }
  TQ5A.forEach(function (q) {
    if (tqState5a(q.id) === 'ready') out.push('Tell ' + q.who + ' you did it. Go to the Home town.');
    if (tqState5a(q.id) === 'done' && giftReady5a(q.id)) out.push(q.who + ' has a thank-you gift. Go to the Home town.');
  });
  if (!storyDone5a()) out.push('Go on with the story. You are at level ' + Math.min(level + 1, 5) + '. Walk through the gate on the right at camp.');
  else if (!r.ch2.open) out.push('The story is done, but the crown is missing! Start chapter two in Chapters.');
  else if (!r.ch2.done) out.push('Carry on with chapter two: level ' + (r.ch2.at + 1) + ', ' + CH2_5A[Math.min(4, r.ch2.at)].name + '.');
  TQ5A.forEach(function (q) { if (tqState5a(q.id) === 'on') out.push('Help ' + q.who + ': ' + q.title + '.'); });
  if (TQ5A.some(function (q) { return tqState5a(q.id) === 'none'; })) out.push('Visit the Home town. Somebody needs your help!');
  if (!r.cake.solved) out.push('Solve the cake mystery. Ask Baker Bun in the Home town.');
  ADVS5A.forEach(function (a) { if (!r.adv[a.id]) out.push('Try the quest "' + a.name + '" on the Town board.'); });
  if (starCount5a() < 10) out.push('Hunt for star pieces. They hide in the first places on the world map.');
  if (legendCount5a() < LEGENDS5A.length) out.push('Try a legend task. They are very hard!');
  out.push('Have fun! Visit the Fun fair, feed your pet or try a new place on the world map.');
  return out;
}

function owlScreen5a(n) {
  var list = ideas5a();
  n = (n || 0) % list.length;
  var cv = document.createElement('canvas');
  cv.width = 120; cv.height = 100;
  owl5a(cv.getContext('2d'), 60, 52, 1.1);
  var say = el('p', list[n]);
  say.style.cssText = 'background:#fffbe8;color:#223;border-radius:12px;padding:10px 16px;max-width:420px;';
  var both = row([cv, say]);
  both.style.flexWrap = 'nowrap';
  show([
    el('h2', 'What next?'),
    both,
    row([button('Another idea', '', function () { owlScreen5a(n + 1); }), button('Back', 'big', menu5a)])
  ]);
}

// ---------- 20: chapter select ----------

function chaptersScreen5a() {
  ensure5a();
  var r = p.r5a, done = storyDone5a(), parts = [el('h2', 'Chapters')];
  parts.push(el('p', 'Chapter one: ' + myth.name + ' myths. ' + (done ? 'Finished!' : 'You are at level ' + Math.min(level + 1, 5) + ' of 5.')));
  if (typeof replayScreen === 'function' && level > 0) parts.push(row([button('Play a story level again', '', replayScreen)]));
  if (!done) {
    parts.push(el('p', 'Chapter two: The Lost Crown. Locked! Beat the last boss of chapter one to open it.'));
  } else {
    parts.push(el('p', 'Chapter two: The Lost Crown. ' + (r.ch2.done ? 'You found the crown!' : r.ch2.open ? 'Levels done: ' + r.ch2.best + ' of 5.' : 'A jester stole the golden crown!')));
    var picks = CH2_5A.map(function (d, i) {
      var ok = i <= r.ch2.best;
      var b = button(i < r.ch2.best ? 'Level ' + (i + 1) + ' (done)' : 'Level ' + (i + 1), 'pick' + (i < r.ch2.best ? ' on' : ''), function () { if (ok) ch2Go5a(i); });
      if (!ok) { b.style.background = '#5a566e'; b.style.opacity = '0.6'; }
      return b;
    });
    parts.push(row(picks));
    parts.push(el('p', CH2_5A.map(function (d, i) { return (i + 1) + ' ' + d.name; }).join(', ') + '.'));
    parts.push(row([button(r.ch2.open && !r.ch2.done ? 'Carry on: level ' + (r.ch2.at + 1) : 'Start chapter two', 'big', function () { ch2Go5a(r.ch2.open && !r.ch2.done ? r.ch2.at : 0); })]));
  }
  parts.push(button('Back', '', menu5a));
  show(parts);
}

// The win screen button: chapter two starts from here.
function chapterTwoStart5a() {
  ensure5a();
  var r = p.r5a;
  if (r.ch2.done) chaptersScreen5a();
  else ch2Go5a(r.ch2.open ? r.ch2.at : 0);
}

// ---------- 22: the story book ----------

function bookLines5a(page) {
  ensure5a();
  var r = p.r5a, lines = [], i;
  if (page === 0) {
    var end = p.r4d && p.r4d.endKind;
    var cleared = storyDone5a() ? 5 : Math.min(level, 5);
    var likes = 0;
    for (i = 0; i < 5; i++) if (likeOf(i) > 0) likes += 1;
    lines.push('Hero: ' + hero.name + ', child of ' + parents() + '.');
    lines.push('World: ' + myth.name + ' myths. The big boss: ' + myth.boss.name + '.');
    lines.push('Story levels cleared: ' + cleared + ' of 5.');
    lines.push('The ending: ' + (end === 'picnic' ? 'a picnic with the boss.' : end === 'kind' ? 'you helped the boss.' : end === 'away' ? 'you sent the boss away.' : storyDone5a() ? 'you beat the boss.' : 'not yet. Keep going!'));
    lines.push('Friends who like you: ' + likes + ' of 5.');
    lines.push('Places won on the world map: ' + Object.keys(p.placesDone || {}).length + ' of ' + PLACES.length + '.');
    lines.push('Secret level 6: ' + (p.secret6 ? 'beaten!' : 'not yet.'));
  } else if (page === 1) {
    lines.push('Chapter two: The Lost Crown.');
    if (!storyDone5a()) lines.push('It is locked. Beat the last boss of chapter one first.');
    else {
      CH2_5A.forEach(function (d, k) { lines.push('Level ' + (k + 1) + ', ' + d.name + ': ' + (k < r.ch2.best ? 'done.' : 'not yet.')); });
      lines.push('The Trickster King: ' + (r.ch2.done ? 'beaten, and invited to the party!' : 'still has the crown.'));
      lines.push('Crown ceremony: ' + (r.ch2.done ? 'yes! The camp cheered.' : 'not yet.'));
    }
  } else {
    var helped = TQ5A.filter(function (q) { return tqState5a(q.id) === 'done'; }).length;
    var advs = ADVS5A.filter(function (a) { return r.adv[a.id]; }).length;
    lines.push('Your town: ' + townStars5a() + ' of 5 stars.');
    lines.push('People helped: ' + helped + ' of ' + TQ5A.length + '.');
    lines.push('Cake mystery: ' + (r.cake.solved ? 'solved!' : 'not solved yet.'));
    lines.push('Small adventures won: ' + advs + ' of ' + ADVS5A.length + '.');
    lines.push('Star pieces: ' + starCount5a() + ' of 10.');
    lines.push('Legend tasks: ' + legendCount5a() + ' of ' + LEGENDS5A.length + '.');
    lines.push('Statue in town: ' + (r.ch2.done ? 'yes, of you!' : 'not yet. Finish chapter two.'));
  }
  return lines;
}

function bookScreen5a(page) {
  page = Math.max(0, Math.min(2, page || 0));
  var titles = ['Chapter one', 'Chapter two', 'Your town'];
  var paper = el('div', '', 'col');
  paper.style.cssText = 'background:#fffbe8;color:#223;border-radius:8px;padding:10px 18px;max-width:560px;align-items:stretch;gap:3px;border:3px solid #8a5a2b;';
  var head = el('div', titles[page]);
  head.style.cssText = 'font-size:20px;font-weight:bold;text-align:center;color:#8a3a1e;';
  paper.appendChild(head);
  bookLines5a(page).forEach(function (t) {
    var l = el('div', t);
    l.style.cssText = 'font-size:15px;text-align:left;';
    paper.appendChild(l);
  });
  var line = [];
  if (page > 0) line.push(button('< Back a page', '', function () { bookScreen5a(page - 1); }));
  line.push(button('Back', 'big', menu5a));
  if (page < 2) line.push(button('Next page >', '', function () { bookScreen5a(page + 1); }));
  var recap = button('Story so far when I carry on: ' + (meta5a().recap ? 'On' : 'Off'), 'pick', function () { meta5a().recap = !meta5a().recap; saveMeta(); bookScreen5a(page); });
  show([el('h2', 'The story book'), paper, row(line), page === 2 ? recap : el('p', 'Page ' + (page + 1) + ' of 3.')]);
}

// ---------- 21: the story so far, when you carry on a saved game ----------

function recapScreen5a() {
  ensure5a();
  var r = p.r5a, lines = [];
  lines.push(hero.name + ', child of ' + parents() + ', fights in the ' + myth.name + ' myths.');
  if (!storyDone5a()) lines.push('You are on story level ' + Math.min(level + 1, 5) + ' of 5. The big boss ' + myth.boss.name + ' is waiting at the end.');
  else lines.push('You beat ' + myth.boss.name + '. The story is done!');
  if (r.ch2.done) lines.push('You also won back the golden crown from the Trickster King.');
  else if (r.ch2.open) lines.push('The Trickster King stole the golden crown. You are chasing him, at chapter two level ' + (r.ch2.at + 1) + '.');
  else if (storyDone5a()) lines.push('A new adventure is waiting: the crown is missing!');
  lines.push('Town stars: ' + townStars5a() + ' of 5.');
  var paper = el('div', '', 'col');
  paper.style.cssText = 'background:#fffbe8;color:#223;border-radius:8px;padding:10px 18px;max-width:560px;align-items:stretch;gap:5px;border:3px solid #8a5a2b;';
  lines.forEach(function (t) { var l = el('div', t); l.style.cssText = 'font-size:16px;text-align:left;'; paper.appendChild(l); });
  show([
    el('h2', 'The story so far'),
    paper,
    row([button('Go to camp', 'big', function () {
      if (p.skillPts > 0 && typeof skillThen === 'function') skillThen(backToPlay); else backToPlay();
    }), button('Do not show this again', '', function () { meta5a().recap = false; saveMeta(); backToPlay(); })])
  ]);
}

// The saved game button on the title screen shows the recap after loading.
var oldTitleScreen5a = titleScreen;
titleScreen = function () {
  oldTitleScreen5a();
  var buttons = screenEl.querySelectorAll('button'), i;
  for (i = 0; i < buttons.length; i++) {
    if (buttons[i].textContent === 'Carry on my saved game') {
      var nb = button('Carry on my saved game', '', function () {
        loadGame();
        if (meta5a().recap && p && (p.fights > 0 || level > 0)) recapScreen5a();
      });
      buttons[i].parentNode.replaceChild(nb, buttons[i]);
      break;
    }
  }
};

// ---------- 5: talk choices, sometimes two answers when you talk to a friend ----------

var CHOICES5A = [
  { q: 'Would you rather have a pet dragon or a pet cloud?', a: ['A dragon!', 'A cloud!'], like: ['dragon', 'cloud'] },
  { q: 'What is better for lunch: soup or sandwiches?', a: ['Soup!', 'Sandwiches!'], like: ['soup', 'sandwiches'] },
  { q: 'Which is funnier: a silly hat or silly shoes?', a: ['A silly hat!', 'Silly shoes!'], like: ['hats', 'shoes'] },
  { q: 'Would you rather fly like a bird or swim like a fish?', a: ['Fly!', 'Swim!'], like: ['flying', 'swimming'] },
  { q: 'Would you rather have a day of snow or a day of sun?', a: ['Snow!', 'Sun!'], like: ['snow', 'sun'] },
  { q: 'What is the best noise: boing or splat?', a: ['Boing!', 'Splat!'], like: ['boing', 'splat'] }
];

// Each friend secretly likes one answer more. That answer gives 2 friendship points, the other gives 1.
function askChoice5a(i) {
  ensure5a();
  var n = (p.r5a.talks + i) % CHOICES5A.length, C = CHOICES5A[n], fav = (i + n) % 2;
  p.chat['q5a' + i] = true;
  var qEl = screenEl.querySelector('p');
  if (qEl) qEl.textContent = '"' + C.q + '"';
  var answers = row([0, 1].map(function (k) {
    return button(C.a[k], 'pick', function () {
      var gain = k === fav ? 2 : 1;
      addLike(i, gain);
      p.r5a.talks += 1;
      talkScreen(i, k === fav ? 'Yes! I love ' + C.like[k] + ' too! We think the same.' : 'Ha, I like ' + C.like[fav] + ' better, but ' + C.like[k] + ' is fun too!');
    });
  }));
  screenEl.insertBefore(answers, screenEl.children[3] || null);
}

// (camp.js loads after this file, so camp.js calls installCamp5a() near its end.)
function installCamp5a() {
  var oldTalkScreen5a = talkScreen;
  talkScreen = function (i, said) {
    oldTalkScreen5a(i, said);
    if (said !== undefined || !p || !p.chat) return;
    ensure5a();
    if (p.chat['q5a' + i]) return;
    if (Math.random() < 0.5 * TALK5A_RATE) askChoice5a(i);
  };
}

// ---------- the win screen button, and the one Hero Hall card ----------

// After you beat the last boss: chapter one is done, and chapter two can start.
var oldWinScreen5a = winScreen;
winScreen = function (kind) {
  oldWinScreen5a(kind);
  ensure5a();
  p.r5a.s1 = true;
  var last = screenEl.lastChild, line = null;
  var btns = screenEl.querySelectorAll('.row');
  for (var k = 0; k < btns.length; k++) {
    if (btns[k].textContent.indexOf('After the story') >= 0) line = btns[k];
  }
  var b = button('Chapter two: The Lost Crown', 'big', chapterTwoStart5a);
  if (line) line.appendChild(b);
  else screenEl.insertBefore(row([b]), last);
};

var CARD5A = { name: 'Town and quests', help: 'Town, quest log, chapter two and more.', open: function () { menu5a(); } };

function hallBack5a() { hallScreen(Math.floor(HALL_ITEMS.indexOf(CARD5A) / 12)); }

function menu5a() {
  ensure5a();
  var cards = [
    modeCard('Home town', 'Visit the houses and help people.', townScreen5a),
    modeCard('Town board', 'Lamb, fire, race, sneak and pet quests.', boardScreen5a),
    modeCard('Quest log', 'Every open quest in one list.', function () { logScreen5a(0); }),
    modeCard('Chapters', storyDone5a() ? 'Chapter two: The Lost Crown.' : 'Chapter one and a locked chapter two.', chaptersScreen5a),
    modeCard('Story book', 'What you did, chapter by chapter.', function () { bookScreen5a(0); }),
    modeCard('Legend tasks', 'Very hard tasks for real legends.', legendScreen5a),
    modeCard('What next?', 'The owl has an idea for you.', function () { owlScreen5a(0); })
  ];
  show([el('h2', 'Town and quests'), row(cards), button('Back to the Hall', '', hallBack5a)]);
}

HALL_ITEMS.push(CARD5A);
