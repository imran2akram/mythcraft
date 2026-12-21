// round2c.js: round 2, ideas 59-88.
// New places on the world map (59-65), the Sky Arena (66), the Fun fair with its mini-games
// (67-72, 76), friends and gifts (73-75), the wardrobe, photo spot, music box, mailbox, diary
// and fortune teller (77-82), and pets (83-88).
// The small hooks in the other files call the functions in here.

var inFair = false;       // true when you are in the Fun fair, the second part of the village
var mini = null;          // the mini-game that is running right now, or null
var mapPageNow = 0;       // which page of the world map you are looking at

// ---------- things the hero remembers (saved in p) ----------

// Called when a new hero is made. Old saves get these later, from ensure2c.
function round2cHero(h) {
  h.like = [0, 0, 0, 0, 0];   // how much each camp friend likes you
  h.chat = {};                // who you chatted to on this camp visit
  h.gave = {};                // who you gave a gift to on this camp visit
  h.bestGot = {};             // best friend presents already given
  h.partyDone = false;
  h.diary = [];
  h.mail = {};
  h.petNames = {};
  h.petHat = 'None';
  h.eggAt = -1;               // the number of fights you had when you took the egg
  h.phoenix = false;          // true when the egg has hatched
}

// Gives an old saved game any of the new things it is missing.
function ensure2c() {
  var fresh = {};
  round2cHero(fresh);
  for (var k in fresh) if (p[k] === undefined) p[k] = fresh[k];
}

// Writes a line in the hero diary. Only the last 30 lines are kept.
function diary(text) {
  if (!p) return;
  if (!p.diary) p.diary = [];
  p.diary.push(text);
  while (p.diary.length > 30) p.diary.shift();
}

// Called when you reach camp: new visit, so chatting starts again. May start the party.
function campArrive() {
  ensure2c();
  p.chat = {};
  p.gave = {};
  hatchEgg();
  refreshCampPet();
  if (level >= 3 && !p.partyDone) partyScreen();
}

// ---------- 59 to 65: the new places ----------

// Makes round patches on the floor, away from the middle where you start.
function makePatches(count, small, big) {
  var list = [];
  for (var i = 0; i < count; i++) {
    var s;
    do { s = { x: 70 + Math.random() * (W - 140), y: 80 + Math.random() * (H - 150) }; } while (Math.hypot(s.x - W / 2, s.y - H / 2) < 130);
    s.r = small + Math.random() * (big - small);
    list.push(s);
  }
  return list;
}

// Gooey and muddy patches slow the hero down. 1 means normal speed.
function placeSpeed() {
  if (!place || !place.goo || !p) return 1;
  for (var i = 0; i < place.goo.length; i++) {
    if (dist(place.goo[i], p) < place.goo[i].r) return place.gooSlow || 0.5;
  }
  return 1;
}

// Draws the goo or mud patches.
function drawGoo(c, colour, shine) {
  place.goo.forEach(function (g) {
    c.fillStyle = colour;
    c.beginPath(); c.ellipse(g.x, g.y, g.r, g.r * 0.8, 0, 0, 7); c.fill();
    c.fillStyle = shine;
    c.beginPath(); c.ellipse(g.x - g.r * 0.3, g.y - g.r * 0.25, g.r * 0.3, g.r * 0.18, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(g.x + Math.sin(clock * 2 + g.x) * g.r * 0.4, g.y + g.r * 0.2, 4 + Math.abs(Math.sin(clock + g.y)) * 3, 0, 7); c.fill();
  });
}

// A new place is added to the world map like this.
PLACES.push(
  { id: 'candy', name: 'Candy Land', blurb: 'Sticky floor. Silly sweets!', ground: '#ffd6ec',
    story: 'Everything here is made of sweets! The floor is sticky pink goo and it slows my feet. The jelly monsters wobble. Do not eat the walls.',
    wave: { small: 7, mid: 3, slime: 4 },
    furniture: { barrel: 3 },
    setup: function () { this.goo = makePatches(8, 34, 54); this.gooSlow = 0.45; },
    draw: function (c) {
      var i;
      for (i = 0; i < 7; i++) {
        var x = (i * 127 + 40) % W, y = (i * 83 + 70) % H;
        c.strokeStyle = ['#ff7ab8', '#7ac8ff', '#ffe27a'][i % 3]; c.lineWidth = 5;
        c.beginPath(); c.arc(x, y, 22, 0, 6); c.stroke();
        c.beginPath(); c.arc(x, y, 12, 0, 4); c.stroke();
      }
      drawGoo(c, 'rgba(255,100,170,0.75)', 'rgba(255,255,255,0.55)');
    } },
  { id: 'castle', name: 'Haunted Castle', blurb: 'Ghosts and flickering lights.', ground: '#4a4560', lightText: true,
    story: 'The lights keep flickering on and off! Floaty ghosts drift about. They are not mean, but they can lock your powers. A suit of armour clanks around too.',
    wave: { ghost: 6, small: 4, mid: 2, shielded: 2 },
    setup: function () { this.candles = [[60, 70], [740, 70], [60, 430], [740, 430], [400, 40]]; },
    draw: function (c) {
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2;
      for (var i = 0; i < 10; i++) {
        c.beginPath(); c.moveTo(i * 80, 0); c.lineTo(i * 80, H); c.stroke();
        c.beginPath(); c.moveTo(0, i * 60); c.lineTo(W, i * 60); c.stroke();
      }
      this.candles.forEach(function (s, k) {
        c.fillStyle = '#e8e0c8'; c.fillRect(s[0] - 5, s[1], 10, 22);
        c.fillStyle = '#ffd84a';
        c.beginPath(); c.moveTo(s[0] - 6, s[1]); c.lineTo(s[0], s[1] - 14 - Math.abs(Math.sin(clock * 9 + k * 2)) * 8); c.lineTo(s[0] + 6, s[1]); c.fill();
      });
    } },
  { id: 'jungle', name: 'Jungle', blurb: 'Bushes to hide in. Spiders!', ground: '#2f7a3a', lightText: true,
    story: 'The jungle is thick and green. You can hide in the bushes. Little spiders spin webs that slow you down. I do not like spiders. They are very small, though.',
    wave: { spider: 7, small: 4, mid: 3, muncher: 1 },
    furniture: { bush: 5 },
    draw: function (c) {
      c.fillStyle = 'rgba(20,70,30,0.5)';
      for (var i = 0; i < 9; i++) {
        c.beginPath(); c.ellipse((i * 101 + 30) % W, (i * 71 + 40) % H, 46, 22, i, 0, 7); c.fill();
      }
      c.strokeStyle = 'rgba(120,200,90,0.6)'; c.lineWidth = 4;
      for (var j = 0; j < 6; j++) {
        c.beginPath(); c.moveTo(j * 150 + 20, 0); c.quadraticCurveTo(j * 150 + 40, 50, j * 150 + 10, 90); c.stroke();
      }
    } },
  { id: 'desert', name: 'Desert', blurb: 'Sandstorm! Worms pop up.', ground: '#e8cf8a', wind: true,
    story: 'It is hot and sandy. The sandstorm pushes me about. Big worms dig under the sand and pop up to say hello.',
    wave: { worm: 4, small: 5, mid: 3 },
    furniture: { barrel: 2 },
    setup: function () { this.windA = 0; this.windT = 3; },
    draw: function (c) {
      c.fillStyle = 'rgba(190,150,70,0.35)';
      for (var i = 0; i < 6; i++) { c.beginPath(); c.ellipse((i * 157 + 60) % W, (i * 89 + 50) % H, 80, 20, 0, 0, 7); c.fill(); }
      c.fillStyle = '#4f9a4f';
      [[90, 110], [700, 380], [620, 90], [150, 400]].forEach(function (s) {
        c.fillRect(s[0] - 5, s[1] - 22, 10, 44); c.fillRect(s[0] - 16, s[1] - 12, 6, 16); c.fillRect(s[0] + 10, s[1] - 18, 6, 16);
      });
    } },
  { id: 'space', name: 'Space', blurb: 'Floaty! Meteors fall.', ground: '#1a1a3a', floaty: true, lightText: true,
    story: 'I am floating among the stars! It is hard to stop. Watch out for the red rings. A meteor is about to land there!',
    wave: { small: 6, mid: 3, bomber: 2, archer: 2 },
    setup: function () { this.rockT = 2; },
    tick: function (dt) {
      this.rockT -= dt;
      if (this.rockT <= 0) {
        this.rockT = 1.5;
        var near = Math.random() < 0.4;
        hazards.push({ type: 'rockfall', x: near ? Math.max(40, Math.min(W - 40, p.x + Math.random() * 240 - 120)) : 40 + Math.random() * (W - 80),
          y: near ? Math.max(40, Math.min(H - 40, p.y + Math.random() * 240 - 120)) : 40 + Math.random() * (H - 80), t: 1.1, r: 36 });
      }
      return false;
    },
    draw: function (c) {
      c.fillStyle = '#fff';
      for (var i = 0; i < 40; i++) {
        var tw = 1 + Math.abs(Math.sin(clock * 2 + i)) * 1.5;
        c.fillRect((i * 97) % W, (i * 53) % H, tw, tw);
      }
      c.fillStyle = '#e07a5f'; c.beginPath(); c.arc(660, 100, 46, 0, 7); c.fill();
      c.fillStyle = '#b5543a'; c.beginPath(); c.arc(645, 90, 12, 0, 7); c.fill();
    } },
  { id: 'toy', name: 'Toy Room', blurb: 'Bouncy toys everywhere.', ground: '#f6e3a8',
    story: 'I am as small as a toy! Look at the giant blocks. The bouncy mushrooms are springs. Boing! Toy monsters wind up and chase me.',
    wave: { small: 6, mid: 3, bomber: 3, archer: 2 },
    furniture: { mushroom: 4 },
    draw: function (c) {
      c.strokeStyle = 'rgba(150,100,40,0.25)'; c.lineWidth = 2;
      for (var i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, i * 60); c.lineTo(W, i * 60); c.stroke(); }
      c.fillStyle = 'rgba(230,90,90,0.4)'; roundBox(c, 250, 160, 300, 180, 30); c.fill();
      [['#e2572b', 90, 380, 'A'], ['#3f8fe0', 150, 405, 'B'], ['#3fae5f', 640, 90, 'C'], ['#f2c230', 700, 120, 'D']].forEach(function (b) {
        c.fillStyle = b[0]; c.fillRect(b[1] - 22, b[2] - 22, 44, 44);
        c.fillStyle = '#fff'; c.font = 'bold 22px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText(b[3], b[1], b[2] + 8);
      });
      c.textAlign = 'left';
    } },
  { id: 'swamp', name: 'Swamp', blurb: 'Slow mud and slimes.', ground: '#55703c', lightText: true,
    story: 'Squelch, squelch. The mud is deep and my boots are slow. The slimes love it here. They are green and wobbly and they split in two.',
    wave: { slime: 7, small: 3, mid: 3 },
    setup: function () { this.goo = makePatches(8, 36, 58); this.gooSlow = 0.5; },
    draw: function (c) {
      c.fillStyle = 'rgba(30,80,40,0.35)';
      for (var i = 0; i < 6; i++) { c.beginPath(); c.arc((i * 143 + 50) % W, (i * 97 + 60) % H, 40 + i * 4, 0, 7); c.fill(); }
      drawGoo(c, 'rgba(90,60,30,0.85)', 'rgba(170,130,80,0.6)');
    } }
);

// ---------- 66: the Sky Arena ----------

var SKY_ARENA = { id: 'sky', name: 'Sky Arena', blurb: 'Endless waves. How many can you beat?', ground: '#9fd8ff', arena: true, wave: {},
  story: 'Waves of monsters keep coming, and each wave is a bit harder. There is no end! It is over when your hearts run out. Your score is how many monsters you beat.',
  setup: function () { this.waveN = 0; this.score = 0; this.rest = 1.5; },
  tick: arenaTick,
  draw: function (c) {
    c.fillStyle = 'rgba(255,255,255,0.8)';
    for (var i = 0; i < 6; i++) {
      var x = (i * 163 + clock * 14) % (W + 160) - 80, y = (i * 79) % H;
      c.beginPath(); c.arc(x, y, 30, 0, 7); c.arc(x + 30, y + 6, 24, 0, 7); c.arc(x - 28, y + 8, 22, 0, 7); c.fill();
    }
  },
  things: function (c) {
    c.fillStyle = 'rgba(0,0,0,0.7)'; c.font = 'bold 18px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Wave ' + this.waveN + '   Beaten: ' + this.score + '   Best: ' + Math.max(this.score, META.skyBest || 0), W / 2, H - 10);
    c.textAlign = 'left';
  } };

// Which monsters can turn up in a wave. Later waves have more kinds.
function arenaKinds(n) {
  var kinds = ['small', 'small', 'mid'];
  if (n >= 2) kinds.push('archer', 'spider');
  if (n >= 3) kinds.push('slime', 'ghost');
  if (n >= 4) kinds.push('big', 'bomber');
  if (n >= 6) kinds.push('shielded', 'worm', 'mid');
  if (n >= 8) kinds.push('sleepy', 'big');
  return kinds;
}

// Starts the next wave: more monsters each time.
function nextArenaWave() {
  place.waveN += 1;
  var n = place.waveN, kinds = arenaKinds(n);
  var count = Math.min(16, 3 + Math.floor(n * 1.6));
  queue = [];
  for (var i = 0; i < count; i++) queue.push(kinds[Math.floor(Math.random() * kinds.length)]);
  if (n % 5 === 0) queue.unshift('mini');
  toast('Wave ' + n + '!');
  if (n % 2 === 0) pickups.push({ x: 200 + Math.random() * 400, y: 150 + Math.random() * 200 });   // a heart
}

// Runs every moment in the Sky Arena. Returns true so the normal "you won" check is skipped.
function arenaTick(dt) {
  monsters.forEach(function (m) {
    if (!m.arenaFast) { m.arenaFast = true; m.speed *= Math.min(1.5, 1 + 0.03 * place.waveN); }
  });
  if (queue.length || monsters.length) { place.rest = 2; return true; }
  place.rest -= dt;
  if (place.rest <= 0) nextArenaWave();
  return true;
}

// Your hearts ran out in the Sky Arena.
function arenaOver() {
  var score = place.score, best = META.skyBest || 0, fresh = score > best;
  if (fresh) { META.skyBest = score; saveMeta(); }
  diary('Sky Arena: I beat ' + score + ' monsters.');
  show([
    el('h2', 'Out of hearts!'),
    el('p', 'You beat ' + score + ' monsters in the Sky Arena.'),
    el('p', fresh ? 'That is your best score ever!' : 'Your best score is ' + best + '.'),
    row([button('Try again', 'big', function () { startPlace(SKY_ARENA); }), button('Back to camp', '', startCamp)])
  ]);
}

// ---------- the world map, with pages ----------

// The map has too many places for one screen, so it shows eight cards at a time.
function worldMapScreen(page) {
  var all = [{ story: true }];
  PLACES.forEach(function (pl) { all.push({ pl: pl }); });
  all.push({ pl: SKY_ARENA });
  var per = 8, pages = Math.ceil(all.length / per);
  if (typeof page !== 'number') page = mapPageNow;
  page = Math.max(0, Math.min(pages - 1, page));
  mapPageNow = page;
  var cards = all.slice(page * per, page * per + per).map(function (it) {
    var b;
    if (it.story) {
      b = button('Story: Level ' + (level + 1), 'card', goStory);
      b.appendChild(el('small', myth.levels[level].title));
      b.style.background = '#e2572b';
      return b;
    }
    var pl = it.pl;
    var label = pl.arena ? pl.name + (META.skyBest ? ' (best ' + META.skyBest + ')' : '') : pl.name + (p.placesDone[pl.id] ? ' (done!)' : '');
    b = button(label, 'card', function () { placeIntro(pl); });
    b.appendChild(el('small', pl.blurb));
    return b;
  });
  var pager = [];
  if (page > 0) pager.push(button('< Back a page', '', function () { worldMapScreen(page - 1); }));
  pager.push(el('label', 'Page ' + (page + 1) + ' of ' + pages));
  if (page < pages - 1) pager.push(button('More places >', '', function () { worldMapScreen(page + 1); }));
  var bottom = [button('Level maker', '', function () { editorScreen(mapScreen); })];
  if (META.custom && META.custom.things.length) bottom.push(button('Play my level', '', playCustom));
  bottom.push(dailyButton());    // today's challenge level (round2d.js)
  bottom.push(button('Back to camp', '', backToPlay));
  show([
    el('h2', 'World map'),
    row(cards),
    row(pager),
    row(bottom)
  ]);
}

// ---------- the Fun fair: a second part of the village ----------

var FAIR_SPOTS = [
  { id: 'fish', x: 130, y: 130, name: 'Fishing pond', color: '#3f8fe0', open: fishingGame },
  { id: 'target', x: 270, y: 130, name: 'Target practice', color: '#d9482b', open: targetGame },
  { id: 'whack', x: 410, y: 130, name: 'Whack-a-monster', color: '#3fae5f', open: whackGame },
  { id: 'memory', x: 550, y: 130, name: 'Memory cards', color: '#8f5fe0', open: memoryGame },
  { id: 'rps', x: 690, y: 130, name: 'Rock Paper Scissors', color: '#e2572b', open: rpsGame },
  { id: 'race', x: 130, y: 285, name: 'Pet race', color: '#f2c230', open: raceGame },
  { id: 'chop', x: 270, y: 285, name: 'Chop wood', color: '#9a6a3a', open: chopGame },
  { id: 'wardrobe', x: 410, y: 285, name: 'Wardrobe', color: '#e05fb5', open: function () { heroScreen(0, true); } },
  { id: 'photo', x: 550, y: 285, name: 'Photo spot', color: '#4ad8e8', open: function () { photoScreen(0, 0); } },
  { id: 'music', x: 690, y: 285, name: 'Music box', color: '#b565ff', open: musicScreen },
  { id: 'mail', x: 200, y: 430, name: 'Mailbox', color: '#d9482b', open: mailScreen },
  { id: 'diary', x: 400, y: 430, name: 'Hero diary', color: '#3f6fe0', open: diaryScreen },
  { id: 'fortune', x: 600, y: 430, name: 'Fortune teller', color: '#7a3fa8', open: fortuneScreen }
];

// Called every moment at camp (from campTick). Plays the music and looks after the way
// in and out of the Fun fair. Returns true when it has dealt with this moment.
function campHook() {
  musicTick();
  if (!inMarket) return false;
  if (inFair) {
    if (p.x < 26) { leaveFair(); return true; }
    checkSpots(FAIR_SPOTS);
    return true;
  }
  if (p.x > W - 30) { enterFair(); return true; }
  return false;
}

function enterFair() {
  inFair = true;
  p.x = 52;
  p.lockSpot = '';
  if (p2) p2.lost = true;
}

function leaveFair() {
  inFair = false;
  p.x = W - 60;
  p.lockSpot = '';
  if (p2) p2.lost = true;
}

// The sign at the right-hand edge of the village.
function drawFairGate(c) {
  c.fillStyle = '#d9c79a';
  c.fillRect(W - 62, 222, 62, 70);
  c.fillStyle = 'rgba(0,0,0,0.6)';
  c.font = 'bold 13px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.fillText('Fun fair', W - 31, 252);
  c.fillText('>>', W - 31, 272);
}

// A small picture for each stall, drawn on the white panel of its roof.
function drawStallIcon(c, id, x, y) {
  c.fillStyle = '#333'; c.strokeStyle = '#333'; c.lineWidth = 2;
  if (id === 'fish') { c.fillStyle = '#e8883a'; c.beginPath(); c.ellipse(x - 2, y, 8, 5, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 5, y); c.lineTo(x + 11, y - 5); c.lineTo(x + 11, y + 5); c.fill(); }
  else if (id === 'target') { c.strokeStyle = '#d9482b'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 4, 0, 7); c.stroke(); }
  else if (id === 'whack') { c.fillStyle = '#3fae5f'; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 4, y - 3, 3, 3); c.fillRect(x + 1, y - 3, 3, 3); }
  else if (id === 'memory') { c.fillStyle = '#8f5fe0'; c.fillRect(x - 11, y - 7, 10, 14); c.fillStyle = '#f2c230'; c.fillRect(x + 1, y - 7, 10, 14); }
  else if (id === 'rps') { c.fillStyle = '#8a8a96'; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); }
  else if (id === 'race') { flagAt(c, x - 4, y + 2, '#d9482b'); }
  else if (id === 'chop') { c.fillStyle = '#9a6a3a'; c.fillRect(x - 10, y - 4, 20, 9); c.fillStyle = '#e8c68a'; c.beginPath(); c.arc(x + 10, y, 4.5, 0, 7); c.fill(); }
  else if (id === 'wardrobe') { c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x, y - 3); c.lineTo(x - 10, y + 6); c.lineTo(x + 10, y + 6); c.lineTo(x, y - 3); c.stroke(); }
  else if (id === 'photo') { c.fillRect(x - 10, y - 5, 20, 12); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y + 1, 4, 0, 7); c.fill(); }
  else if (id === 'music') { c.beginPath(); c.arc(x - 3, y + 5, 4, 0, 7); c.fill(); c.fillRect(x, y - 9, 2, 14); }
  else if (id === 'mail') { c.fillStyle = '#fff'; c.fillRect(x - 10, y - 6, 20, 13); c.strokeRect(x - 10, y - 6, 20, 13); c.beginPath(); c.moveTo(x - 10, y - 6); c.lineTo(x, y + 2); c.lineTo(x + 10, y - 6); c.stroke(); }
  else if (id === 'diary') { c.fillStyle = '#3f6fe0'; c.fillRect(x - 8, y - 9, 16, 18); c.fillStyle = '#fff'; c.fillRect(x - 4, y - 5, 10, 2); c.fillRect(x - 4, y - 1, 10, 2); }
  else if (id === 'fortune') { c.fillStyle = '#b565ff'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(x - 3, y - 3, 3, 0, 7); c.fill(); }
}

// Draws the Fun fair: bunting, a path, and all the stalls.
function drawFair() {
  var c = ctx;
  c.fillStyle = '#d9c79a';
  c.fillRect(0, 232, 80, 56);
  c.fillStyle = 'rgba(0,0,0,0.6)';
  c.font = 'bold 14px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.fillText('<< Village', 40, 264);
  // bunting across the top
  c.strokeStyle = '#4a2f1a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, 18); c.quadraticCurveTo(400, 56, W, 18); c.stroke();
  var cols = ['#e2572b', '#ffd84a', '#3f8fe0', '#3fae5f', '#e05fb5'];
  for (var i = 0; i < 16; i++) {
    var fx = 25 + i * 50, fy = 24 + Math.sin(i / 15 * Math.PI) * 17;
    c.fillStyle = cols[i % 5];
    c.beginPath(); c.moveTo(fx - 9, fy); c.lineTo(fx + 9, fy); c.lineTo(fx, fy + 16); c.fill();
  }
  c.fillStyle = 'rgba(0,0,0,0.65)';
  c.font = 'bold 20px Trebuchet MS, sans-serif';
  c.fillText('The Fun Fair', 400, 82);
  FAIR_SPOTS.forEach(function (s) {
    c.fillStyle = '#c9a36a'; c.fillRect(s.x - 36, s.y - 14, 72, 36);
    c.fillStyle = s.color;
    c.beginPath(); c.moveTo(s.x - 46, s.y - 14); c.lineTo(s.x - 30, s.y - 40); c.lineTo(s.x + 30, s.y - 40); c.lineTo(s.x + 46, s.y - 14); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.fillRect(s.x - 16, s.y - 38, 32, 24);
    drawStallIcon(c, s.id, s.x, s.y - 26);
    c.fillStyle = 'rgba(0,0,0,0.65)';
    c.font = 'bold 13px Trebuchet MS, sans-serif';
    c.fillText(s.name, s.x, s.y + 40);
  });
  c.fillText('Walk into a stall to play.', 400, 360);
  c.textAlign = 'left';
}

// ---------- helpers for the mini-games ----------

function gameCanvas(w, h) {
  var cv = document.createElement('canvas');
  cv.width = w || 480; cv.height = h || 260;
  cv.style.display = 'block';
  cv.style.width = '100%';
  cv.style.maxWidth = cv.width + 'px';
  cv.style.borderRadius = '10px';
  cv.style.touchAction = 'none';
  cv.style.cursor = 'pointer';
  return cv;
}

// Where did a mouse click or a finger land on the canvas, in canvas pixels?
function canvasPoint(cv, e) {
  var b = cv.getBoundingClientRect();
  return { x: (e.clientX - b.left) * cv.width / b.width, y: (e.clientY - b.top) * cv.height / b.height };
}

function stopMini() {
  if (mini && mini.timer) clearInterval(mini.timer);
  mini = null;
}

// Starts a mini-game. "game" has step(dt), draw(c) and click(x, y).
function startMini(cv, game) {
  stopMini();
  mini = game;
  game.cv = cv;
  game.over = false;
  cv.addEventListener('pointerdown', function (e) {
    if (mini === game && !game.over && game.click) { var pt = canvasPoint(cv, e); game.click(pt.x, pt.y); }
  });
  game.timer = setInterval(function () { miniTick(0.033); }, 33);
  miniTick(0);
}

// One moment of the running mini-game. It stops by itself if its screen has gone.
function miniTick(dt) {
  if (!mini) return;
  if (!document.body.contains(mini.cv)) { stopMini(); return; }
  if (!mini.over && dt > 0) mini.step(dt);
  if (mini) mini.draw(mini.cv.getContext('2d'));
}

window.addEventListener('keydown', function (e) {
  if (mini && mini.onKey && !mini.over) mini.onKey(e);
});

function fairBack() {
  stopMini();
  backToPlay();
}

// The first screen of a mini-game: the rule, and a Play button.
function fairIntro(title, rule, play) {
  stopMini();
  show([
    el('h2', title),
    el('p', rule),
    el('p', 'It is free to play. ' + purse()),
    row([button('Play!', 'big', play), button('Back', '', fairBack)])
  ]);
}

// The last screen: pays the prize and offers another go.
function fairResult(title, text, coins, again) {
  stopMini();
  p.coins += coins;
  if (p.coins >= 100) award('rich');
  if (coins > 0) diary('Won ' + coins + ' coins at ' + title + '.');
  show([
    el('h2', title),
    el('p', text),
    el('p', coins > 0 ? 'Prize: ' + coins + ' coins! ' + purse() : 'No prize this time. Have another go!'),
    row([button('Play again', 'big', again), button('Back', '', fairBack)])
  ]);
}

function pct(n) { return Math.max(0, Math.round(n)); }

// ---------- 67: fishing pond ----------

function fishingGame() {
  fairIntro('Fishing pond', 'Tap the fish to catch them. Small fish are worth 1 coin and the golden fish 3. You have 25 seconds.', playFishing);
}

function playFishing() {
  var cv = gameCanvas();
  var g = { time: 25, score: 0, fish: [], splashes: [], msg: '' };
  function addFish(anywhere) {
    var gold = Math.random() < 0.2, dir = Math.random() < 0.5 ? 1 : -1;
    g.fish.push({ x: anywhere ? Math.random() * 480 : dir > 0 ? -20 : 500, y: 80 + Math.random() * 160,
      vx: dir * (gold ? 120 : 45 + Math.random() * 55), gold: gold, r: gold ? 15 : 17 });
  }
  for (var i = 0; i < 6; i++) addFish(true);
  g.step = function (dt) {
    g.time -= dt;
    g.fish.forEach(function (f) {
      f.x += f.vx * dt;
      if (f.x < -30 || f.x > 510) { f.x = f.vx > 0 ? -20 : 500; f.y = 80 + Math.random() * 160; }
    });
    g.splashes = g.splashes.filter(function (s) { s.t -= dt; return s.t > 0; });
    if (g.time <= 0) finishFishing(g);
  };
  g.click = function (x, y) {
    g.splashes.push({ x: x, y: y, t: 0.4 });
    for (var k = 0; k < g.fish.length; k++) {
      var f = g.fish[k];
      if (dist(f, { x: x, y: y }) < f.r + 14) {
        g.score += f.gold ? 3 : 1;
        g.msg = f.gold ? 'A golden fish! +3' : 'Caught one! +1';
        g.fish.splice(k, 1);
        addFish(false);
        beep(f.gold ? 900 : 600, 0.08);
        return;
      }
    }
  };
  g.draw = function (c) {
    c.fillStyle = '#bfe8ff'; c.fillRect(0, 0, 480, 60);
    c.fillStyle = '#2f8fcf'; c.fillRect(0, 60, 480, 200);
    c.fillStyle = '#3fae5f';
    for (var r = 0; r < 8; r++) c.fillRect(r * 64 + 10, 40, 4, 26);
    g.fish.forEach(function (f) {
      c.fillStyle = f.gold ? '#ffd84a' : '#e8883a';
      c.beginPath(); c.ellipse(f.x, f.y, f.r, f.r * 0.6, 0, 0, 7); c.fill();
      var tail = f.vx > 0 ? -1 : 1;
      c.beginPath(); c.moveTo(f.x + tail * f.r * 0.8, f.y); c.lineTo(f.x + tail * (f.r + 9), f.y - 8); c.lineTo(f.x + tail * (f.r + 9), f.y + 8); c.fill();
      c.fillStyle = '#222'; c.fillRect(f.x - tail * f.r * 0.5 - 1, f.y - 3, 3, 3);
    });
    g.splashes.forEach(function (s) {
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3;
      c.beginPath(); c.arc(s.x, s.y, 6 + (0.4 - s.t) * 60, 0, 7); c.stroke();
    });
    c.fillStyle = '#fff'; c.font = 'bold 18px Trebuchet MS, sans-serif';
    c.fillText('Time ' + Math.ceil(Math.max(0, g.time)) + '   Coins ' + g.score, 10, 24);
    if (g.msg) c.fillText(g.msg, 300, 24);
  };
  show([el('h2', 'Fishing pond'), cv, row([button('Stop', '', fairBack)])]);
  startMini(cv, g);
}

function finishFishing(g) {
  g.over = true;
  fairResult('Fishing pond', 'You caught fish worth ' + g.score + '.', Math.min(10, g.score), playFishing);
}

// ---------- 68: target practice ----------

function targetGame() {
  fairIntro('Target practice', 'Tap the targets. The middle is worth the most. They shrink away fast! You have 20 seconds.', playTarget);
}

function playTarget() {
  var cv = gameCanvas();
  var g = { time: 20, score: 0, targets: [], spawn: 0, marks: [] };
  g.step = function (dt) {
    g.time -= dt;
    g.spawn -= dt;
    if (g.spawn <= 0 && g.targets.length < 3) {
      g.spawn = 0.5;
      g.targets.push({ x: 50 + Math.random() * 380, y: 50 + Math.random() * 170, r: 32 + Math.random() * 10, life: 1.8, max: 1.8 });
    }
    g.targets = g.targets.filter(function (t) { t.life -= dt; return t.life > 0; });
    g.marks = g.marks.filter(function (m) { m.t -= dt; return m.t > 0; });
    if (g.time <= 0) { g.over = true; fairResult('Target practice', 'Your score was ' + g.score + '.', Math.min(8, g.score > 0 ? Math.max(1, Math.floor(g.score / 2)) : 0), playTarget); }
  };
  g.click = function (x, y) {
    for (var k = g.targets.length - 1; k >= 0; k--) {
      var t = g.targets[k], d = dist(t, { x: x, y: y }), rr = t.r * (0.4 + 0.6 * t.life / t.max);
      if (d < rr) {
        var pts = d < rr * 0.33 ? 3 : d < rr * 0.66 ? 2 : 1;
        g.score += pts;
        g.marks.push({ x: t.x, y: t.y, t: 0.5, text: '+' + pts });
        g.targets.splice(k, 1);
        beep(500 + pts * 150, 0.07);
        return;
      }
    }
  };
  g.draw = function (c) {
    c.fillStyle = '#8fcf7f'; c.fillRect(0, 0, 480, 260);
    g.targets.forEach(function (t) {
      var rr = t.r * (0.4 + 0.6 * t.life / t.max);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(t.x, t.y, rr, 0, 7); c.fill();
      c.fillStyle = '#d9482b'; c.beginPath(); c.arc(t.x, t.y, rr * 0.66, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(t.x, t.y, rr * 0.4, 0, 7); c.fill();
      c.fillStyle = '#d9482b'; c.beginPath(); c.arc(t.x, t.y, rr * 0.2, 0, 7); c.fill();
    });
    c.fillStyle = '#222'; c.font = 'bold 20px Trebuchet MS, sans-serif';
    g.marks.forEach(function (m) { c.fillText(m.text, m.x - 8, m.y - 6 - (0.5 - m.t) * 40); });
    c.font = 'bold 18px Trebuchet MS, sans-serif';
    c.fillText('Time ' + Math.ceil(Math.max(0, g.time)) + '   Score ' + g.score, 10, 24);
  };
  show([el('h2', 'Target practice'), cv, row([button('Stop', '', fairBack)])]);
  startMini(cv, g);
}

// ---------- 69: whack-a-monster ----------

function whackGame() {
  fairIntro('Whack-a-monster', 'Tap the green monsters when they pop up. Do NOT tap the pink friends! You have 25 seconds.', playWhack);
}

function playWhack() {
  var cv = gameCanvas();
  var holes = [];
  for (var r = 0; r < 3; r++) for (var q = 0; q < 3; q++) holes.push({ x: 100 + q * 140, y: 85 + r * 70, up: 0, friend: false, pop: 0 });
  var g = { time: 25, score: 0, spawn: 0.5, holes: holes, msg: '' };
  g.step = function (dt) {
    g.time -= dt;
    g.spawn -= dt;
    holes.forEach(function (h) { if (h.up > 0) h.up -= dt; h.pop = Math.max(0, h.pop - dt); });
    if (g.spawn <= 0) {
      g.spawn = 0.45 + Math.random() * 0.35;
      var free = holes.filter(function (h) { return h.up <= 0; });
      if (free.length) {
        var h = free[Math.floor(Math.random() * free.length)];
        h.up = g.time > 10 ? 1.1 : 0.8;
        h.friend = Math.random() < 0.2;
      }
    }
    if (g.time <= 0) { g.over = true; fairResult('Whack-a-monster', 'Your score was ' + g.score + '.', Math.min(10, Math.max(0, Math.floor(g.score / 2))), playWhack); }
  };
  g.click = function (x, y) {
    for (var k = 0; k < holes.length; k++) {
      var h = holes[k];
      if (h.up > 0 && dist(h, { x: x, y: y - 14 }) < 36) {
        g.score += h.friend ? -2 : 1;
        g.msg = h.friend ? 'Oops, that was a friend! -2' : 'Whack! +1';
        h.up = 0; h.pop = 0.25;
        beep(h.friend ? 220 : 520, 0.08);
        return;
      }
    }
  };
  g.draw = function (c) {
    c.fillStyle = '#8fcf7f'; c.fillRect(0, 0, 480, 260);
    holes.forEach(function (h) {
      c.fillStyle = '#4a2f1a'; c.beginPath(); c.ellipse(h.x, h.y + 18, 38, 14, 0, 0, 7); c.fill();
      if (h.up > 0) {
        c.fillStyle = h.friend ? '#ff9ad5' : '#3fae5f';
        c.beginPath(); c.arc(h.x, h.y, 26, Math.PI, 0); c.fillRect(h.x - 26, h.y, 52, 18); c.fill();
        c.fillStyle = '#fff'; c.fillRect(h.x - 13, h.y - 12, 9, 9); c.fillRect(h.x + 4, h.y - 12, 9, 9);
        c.fillStyle = '#222'; c.fillRect(h.x - 10, h.y - 9, 4, 4); c.fillRect(h.x + 7, h.y - 9, 4, 4);
        if (h.friend) { c.fillStyle = '#ff9ad5'; c.beginPath(); c.moveTo(h.x - 20, h.y - 14); c.lineTo(h.x - 14, h.y - 34); c.lineTo(h.x - 6, h.y - 20); c.fill(); c.beginPath(); c.moveTo(h.x + 20, h.y - 14); c.lineTo(h.x + 14, h.y - 34); c.lineTo(h.x + 6, h.y - 20); c.fill(); }
      } else if (h.pop > 0) {
        c.fillStyle = '#fff'; c.font = 'bold 18px Trebuchet MS, sans-serif'; c.fillText('BONK', h.x - 24, h.y - 8);
      }
      c.fillStyle = '#4a2f1a'; c.fillRect(h.x - 40, h.y + 14, 80, 6);
    });
    c.fillStyle = '#222'; c.font = 'bold 18px Trebuchet MS, sans-serif';
    c.fillText('Time ' + Math.ceil(Math.max(0, g.time)) + '   Score ' + g.score, 10, 24);
    c.fillText(g.msg, 270, 24);
  };
  show([el('h2', 'Whack-a-monster'), cv, row([button('Stop', '', fairBack)])]);
  startMini(cv, g);
}

// ---------- 70: memory cards ----------

function memoryGame() {
  fairIntro('Memory cards', 'Turn over two cards. If they match, they stay up. Match all six pairs with as few turns as you can.', playMemory);
}

// Draws one of the six card pictures.
function drawSymbol(c, k, x, y, s) {
  var cols = ['#e2572b', '#3f8fe0', '#3fae5f', '#f2c230', '#e05fb5', '#8f5fe0'];
  c.fillStyle = cols[k];
  if (k === 0) { c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
  else if (k === 1) { c.fillRect(x - s, y - s, s * 2, s * 2); }
  else if (k === 2) { c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s, y + s); c.lineTo(x - s, y + s); c.fill(); }
  else if (k === 3) {
    c.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.45 : s * 1.1; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.fill();
  } else if (k === 4) {
    c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.8, y - s * 0.3, x - s * 0.6, y - s * 1.4, x, y - s * 0.4);
    c.bezierCurveTo(x + s * 0.6, y - s * 1.4, x + s * 1.8, y - s * 0.3, x, y + s * 0.9); c.fill();
  } else { c.beginPath(); c.moveTo(x, y - s * 1.1); c.lineTo(x + s, y); c.lineTo(x, y + s * 1.1); c.lineTo(x - s, y); c.fill(); }
}

function playMemory() {
  var cv = gameCanvas();
  var deck = shuffle([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  var cards = deck.map(function (k, i) { return { k: k, up: false, done: false, x: 22 + (i % 4) * 112, y: 12 + Math.floor(i / 4) * 82, w: 100, h: 70 }; });
  var g = { cards: cards, moves: 0, lock: 0, end: 0 };
  g.step = function (dt) {
    if (g.lock > 0) {
      g.lock -= dt;
      if (g.lock <= 0) cards.forEach(function (cd) { if (!cd.done) cd.up = false; });
    }
    if (g.end > 0) {
      g.end -= dt;
      if (g.end <= 0) { g.over = true; fairResult('Memory cards', 'You matched them all in ' + g.moves + ' turns!', Math.max(2, Math.min(10, 18 - g.moves)), playMemory); }
    }
  };
  g.click = function (x, y) {
    if (g.lock > 0 || g.end > 0) return;
    for (var i = 0; i < cards.length; i++) {
      var cd = cards[i];
      if (!cd.up && !cd.done && x >= cd.x && x <= cd.x + cd.w && y >= cd.y && y <= cd.y + cd.h) {
        cd.up = true;
        beep(400 + cd.k * 60, 0.05);
        var open = cards.filter(function (z) { return z.up && !z.done; });
        if (open.length === 2) {
          g.moves += 1;
          if (open[0].k === open[1].k) {
            open[0].done = true; open[1].done = true;
            if (cards.every(function (z) { return z.done; })) g.end = 0.8;
          } else g.lock = 0.8;
        }
        return;
      }
    }
  };
  g.draw = function (c) {
    c.fillStyle = '#2d2a52'; c.fillRect(0, 0, 480, 260);
    cards.forEach(function (cd) {
      c.fillStyle = cd.up || cd.done ? '#fff' : '#5a4fcf';
      roundBox(c, cd.x, cd.y, cd.w, cd.h, 10); c.fill();
      if (cd.up || cd.done) drawSymbol(c, cd.k, cd.x + cd.w / 2, cd.y + cd.h / 2, 22);
      else { c.fillStyle = 'rgba(255,255,255,0.3)'; c.font = 'bold 30px Trebuchet MS, sans-serif'; c.fillText('?', cd.x + 42, cd.y + 46); }
    });
  };
  show([el('h2', 'Memory cards'), cv, row([button('Stop', '', fairBack)])]);
  startMini(cv, g);
}

// ---------- 71: rock paper scissors ----------

var RPS_NAMES = ['Rock', 'Paper', 'Scissors'];

// A little picture of a hand for the buttons.
function rpsIcon(k) {
  var cv = document.createElement('canvas');
  cv.width = 48; cv.height = 48;
  var c = cv.getContext('2d');
  if (k === 0) {
    c.fillStyle = '#8a8a96'; c.beginPath(); c.arc(24, 26, 18, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(18, 19, 6, 0, 7); c.fill();
  } else if (k === 1) {
    c.fillStyle = '#fff'; c.fillRect(10, 5, 28, 38);
    c.fillStyle = '#9aa'; c.fillRect(15, 14, 18, 3); c.fillRect(15, 23, 18, 3); c.fillRect(15, 32, 12, 3);
  } else {
    c.strokeStyle = '#e2572b'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(12, 6); c.lineTo(34, 38); c.moveTo(36, 6); c.lineTo(14, 38); c.stroke();
    c.fillStyle = '#ddd'; c.beginPath(); c.arc(24, 24, 4, 0, 7); c.fill();
  }
  return cv;
}

function rpsGame() {
  fairIntro('Rock Paper Scissors', 'Play against a camp friend. Rock beats scissors, scissors beat paper, paper beats rock. Win two rounds to win 5 coins.', function () {
    rpsRound(Math.floor(Math.random() * 5), 0, 0, '');
  });
}

// One round. "you" and "them" are the rounds won so far.
function rpsRound(friend, you, them, text) {
  var name = myth.friends[friend];
  if (you >= 2 || them >= 2) {
    if (you >= 2) fairResult('Rock Paper Scissors', 'You beat ' + name + '! Hooray!', 5, rpsGame);
    else fairResult('Rock Paper Scissors', name + ' won this time. Good game!', 0, rpsGame);
    return;
  }
  var choices = RPS_NAMES.map(function (n, k) {
    var b = el('button', '', 'card');
    b.style.width = '120px'; b.style.minHeight = '0';
    b.appendChild(rpsIcon(k));
    b.appendChild(el('small', n));
    b.addEventListener('click', function () { rpsPlay(friend, you, them, k); });
    return b;
  });
  show([
    el('h2', 'You vs ' + name),
    el('p', text || 'Pick one!'),
    el('p', 'You: ' + you + '   ' + name + ': ' + them),
    row(choices),
    button('Stop', '', fairBack)
  ]);
}

// You picked "k". The friend picks too. Works out who wins the round.
function rpsPlay(friend, you, them, k) {
  var theirs = Math.floor(Math.random() * 3);
  var name = myth.friends[friend];
  var text = 'You: ' + RPS_NAMES[k] + '. ' + name + ': ' + RPS_NAMES[theirs] + '. ';
  if (k === theirs) text += 'Same! Go again.';
  else if ((k + 1) % 3 === theirs) { text += name + ' wins the round.'; them += 1; }
  else { text += 'You win the round!'; you += 1; }
  rpsRound(friend, you, them, text);
}

// ---------- 72: pet race ----------

var PET_COLOURS = { dragon: '#3fae5f', pegasus: '#d8d8f0', puppy: '#8a5a2b', owl: '#9a6a3a', turtle: '#3f8f4f', fox: '#e8883a', phoenix: '#ff6a2b' };

function raceGame() {
  fairIntro('Pet race', 'Four pets race to the flag. Pick the one you think will win. If you are right, you win 8 coins!', raceChoose);
}

// Draws one of the real pets on a canvas, using the same drawing as in a fight.
function drawPetOn(c, type, x, y) {
  var saveCtx = ctx, saveAllies = allies;
  ctx = c;
  allies = [{ type: type, x: x, y: y, cool: 0, life: 99999, walk: 0 }];
  try { drawAllies(); } finally { ctx = saveCtx; allies = saveAllies; }
}

function raceChoose() {
  var ids = Object.keys(PETS).filter(function (id) { return id !== 'phoenix' || p.phoenix; });
  var racers = shuffle(ids).slice(0, 4);
  var picks = racers.map(function (id) {
    var b = el('button', '', 'card');
    b.style.width = '130px'; b.style.minHeight = '0';
    var cv = document.createElement('canvas');
    cv.width = 60; cv.height = 50;
    drawPetOn(cv.getContext('2d'), id, 30, 28);
    b.appendChild(cv);
    b.appendChild(el('small', PETS[id].name));
    b.addEventListener('click', function () { playRace(racers, id); });
    return b;
  });
  show([el('h2', 'Pet race'), el('p', 'Who will win?'), row(picks), button('Back', '', fairBack)]);
}

function playRace(racers, pick) {
  var cv = gameCanvas(480, 220);
  var g = { runners: racers.map(function (id) { return { id: id, x: 30, speed: 70, think: 0 }; }), done: 0, winner: '' };
  g.step = function (dt) {
    g.runners.forEach(function (r) {
      r.think -= dt;
      if (r.think <= 0) { r.think = 0.4 + Math.random() * 0.5; r.speed = 55 + Math.random() * 60; }
      r.x += r.speed * dt;
      if (r.x >= 420 && !g.winner) g.winner = r.id;
    });
    if (g.winner) {
      g.done += dt;
      if (g.done > 1.2) {
        g.over = true;
        var right = g.winner === pick;
        fairResult('Pet race', (PETS[g.winner].name) + ' won the race! ' + (right ? 'You picked the winner!' : 'You picked the ' + PETS[pick].name + '.'), right ? 8 : 0, raceChoose);
      }
    }
  };
  g.draw = function (c) {
    c.fillStyle = '#8fcf7f'; c.fillRect(0, 0, 480, 220);
    g.runners.forEach(function (r, i) {
      var y = 28 + i * 50;
      c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, y + 12, 480, 30);
      drawPetOn(c, r.id, r.x, y + 24);
      if (r.id === pick) { c.fillStyle = '#e2572b'; c.beginPath(); c.moveTo(r.x - 6, y - 4); c.lineTo(r.x + 6, y - 4); c.lineTo(r.x, y + 4); c.fill(); }
    });
    flagAt(c, 452, 120, '#d9482b');
    c.fillStyle = '#222'; c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.fillText(g.winner ? PETS[g.winner].name + ' wins!' : 'Go go go!', 10, 18);
  };
  show([el('h2', 'Pet race'), cv]);
  startMini(cv, g);
}

// ---------- 76: chop wood ----------

function chopGame() {
  fairIntro('Chop wood', 'A marker slides along the bar. Tap (or press Space) when it is in the green middle. Five swings. The closer to the middle, the more coins!', playChop);
}

function playChop() {
  var cv = gameCanvas(480, 220);
  var g = { swings: 0, total: 0, m: 0, dir: 1, msg: 'Tap when the marker is in the green!', wait: 0, chips: [], end: 0 };
  g.step = function (dt) {
    g.wait = Math.max(0, g.wait - dt);
    g.m += g.dir * dt * (1.1 + g.swings * 0.3);
    if (g.m > 1) { g.m = 1; g.dir = -1; }
    if (g.m < 0) { g.m = 0; g.dir = 1; }
    g.chips = g.chips.filter(function (ch) { ch.t -= dt; ch.x += ch.vx * dt; ch.y += ch.vy * dt; ch.vy += 400 * dt; return ch.t > 0; });
    if (g.end > 0) {
      g.end -= dt;
      if (g.end <= 0) { g.over = true; fairResult('Chop wood', 'You chopped five times!', g.total, playChop); }
    }
  };
  g.click = function () {
    if (g.wait > 0 || g.end > 0) return;
    var d = Math.abs(g.m - 0.5), coins = d < 0.08 ? 3 : d < 0.2 ? 2 : d < 0.38 ? 1 : 0;
    g.wait = 0.35;
    g.swings += 1;
    g.total += coins;
    g.msg = coins === 3 ? 'PERFECT! +3' : coins === 2 ? 'Good! +2' : coins === 1 ? 'Nearly. +1' : 'Missed! +0';
    beep(coins ? 300 + coins * 150 : 150, 0.1);
    for (var i = 0; i < 6; i++) g.chips.push({ x: 240, y: 150, vx: Math.random() * 160 - 80, vy: -100 - Math.random() * 120, t: 0.6 });
    if (g.swings >= 5) g.end = 0.9;
  };
  g.onKey = function (e) { if (e.code === 'Space') { e.preventDefault(); g.click(); } };
  g.draw = function (c) {
    c.fillStyle = '#bfe8ff'; c.fillRect(0, 0, 480, 220);
    c.fillStyle = '#8fcf7f'; c.fillRect(0, 150, 480, 70);
    c.fillStyle = '#9a6a3a'; c.fillRect(190, 120, 100, 50);
    c.fillStyle = '#e8c68a'; c.beginPath(); c.ellipse(190, 145, 12, 25, 0, 0, 7); c.fill();
    c.strokeStyle = '#7a4a1e'; c.lineWidth = 3;
    for (var s = 0; s < g.swings; s++) { c.beginPath(); c.moveTo(210 + s * 14, 122); c.lineTo(214 + s * 14, 168); c.stroke(); }
    g.chips.forEach(function (ch) { c.fillStyle = '#c9a36a'; c.fillRect(ch.x, ch.y, 6, 4); });
    // the bar and the marker
    c.fillStyle = '#555'; roundBox(c, 40, 30, 400, 30, 8); c.fill();
    c.fillStyle = '#e8c030'; c.fillRect(40 + 400 * 0.2, 30, 400 * 0.6, 30);
    c.fillStyle = '#3fae5f'; c.fillRect(40 + 400 * 0.3, 30, 400 * 0.4, 30);
    c.fillStyle = '#1f7a3f'; c.fillRect(40 + 400 * 0.42, 30, 400 * 0.16, 30);
    c.fillStyle = '#fff'; c.fillRect(40 + 400 * g.m - 3, 24, 6, 42);
    c.fillStyle = '#222'; c.font = 'bold 18px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText(g.msg, 240, 92);
    c.fillText('Swing ' + Math.min(5, g.swings + 1) + ' of 5     Coins ' + g.total, 240, 205);
    c.textAlign = 'left';
  };
  show([el('h2', 'Chop wood'), cv, row([button('Stop', '', fairBack)])]);
  startMini(cv, g);
}

// ---------- 78: photo spot ----------

var PHOTO_BACKS = [
  { sky: '#9fd8ff', ground: '#8fcf7f', sun: '#ffe27a' },
  { sky: '#ffb27a', ground: '#9a7a4a', sun: '#ff6a3f' },
  { sky: '#22234a', ground: '#2f5f4a', sun: '#f4f4d8' },
  { sky: '#ffc6e8', ground: '#c8f0a8', sun: '#ffffff' }
];

// A picture card of you and your five friends. It is only drawn on the screen.
function drawPhoto(c, style, pose) {
  var bg = PHOTO_BACKS[style % PHOTO_BACKS.length];
  c.fillStyle = bg.sky; c.fillRect(0, 0, 560, 270);
  c.fillStyle = bg.sun; c.beginPath(); c.arc(480, 60, 30, 0, 7); c.fill();
  c.fillStyle = bg.ground; c.fillRect(0, 170, 560, 100);
  var xs6 = [60, 150, 240, 330, 420, 510];
  var friendAt = [0, 1, 3, 4, 5];
  var n = 0;
  for (var i = 0; i < 6; i++) {
    if (i === 2) continue;
    var f = n++;
    drawHero(c, xs6[i], 188, FRIEND_LOOKS[f], 1.4, pose === 2 ? 0.1 : 0, 1.15, 0, 'none');
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = 'bold 12px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText(myth.friends[f], xs6[i], 240);
  }
  drawHero(c, 240, 200, hero, pose === 1 ? 0.6 : 1.45, pose === 2 ? 0.12 : 0, 1.7, 0, p.weapon || 'sword');
  if (p.buddy) drawPetOn(c, p.buddy, 300, 222);
  // the white frame and the words
  c.strokeStyle = '#fff'; c.lineWidth = 12; c.strokeRect(0, 0, 560, 270);
  c.fillStyle = '#fff'; c.fillRect(0, 246, 560, 24);
  c.fillStyle = '#333'; c.font = 'bold 15px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText(hero.name + ' and friends, at ' + myth.camp, 280, 263);
  c.textAlign = 'left';
}

function photoScreen(style, pose) {
  var cv = gameCanvas(560, 270);
  drawPhoto(cv.getContext('2d'), style, pose);
  show([
    el('h2', 'Photo spot'),
    cv,
    row([
      button('New backdrop', '', function () { photoScreen(style + 1, pose); }),
      button('Strike a pose', '', function () { photoScreen(style, (pose + 1) % 3); }),
      button('Back', 'big', backToPlay)
    ])
  ]);
}

// ---------- 79: music box ----------

// Each tune is a list of [pitch, how long] notes.
var TUNES = {
  Skippy: [[523, 0.2], [659, 0.2], [784, 0.2], [659, 0.2], [523, 0.2], [659, 0.2], [784, 0.4], [698, 0.2], [587, 0.2], [698, 0.2], [880, 0.4]],
  Sleepy: [[392, 0.5], [330, 0.5], [262, 0.5], [330, 0.5], [392, 0.5], [330, 0.5], [262, 1]],
  Marching: [[262, 0.25], [262, 0.25], [330, 0.25], [392, 0.5], [392, 0.25], [330, 0.25], [262, 0.5], [196, 0.5]],
  Silly: [[880, 0.12], [440, 0.12], [880, 0.12], [440, 0.12], [660, 0.25], [330, 0.25], [990, 0.12], [495, 0.12], [740, 0.4]]
};
var musicNow = { i: 0, next: 0, tune: '' };

// Plays the next note of the chosen tune at camp. Nothing plays when the music is off.
function musicTick() {
  var tune = META.tune;
  if (!tune || !TUNES[tune] || !inCamp) { musicNow.tune = ''; return; }
  if (musicNow.tune !== tune) { musicNow.tune = tune; musicNow.i = 0; musicNow.next = clock; }
  if (clock < musicNow.next) return;
  var note = TUNES[tune][musicNow.i];
  beep(note[0], note[1] * 0.85);
  musicNow.next = clock + note[1];
  musicNow.i += 1;
  if (musicNow.i >= TUNES[tune].length) { musicNow.i = 0; musicNow.next += 5; }   // a short rest, then again
}

function musicScreen() {
  var tunes = Object.keys(TUNES).map(function (name) {
    return button(name, 'pick' + (META.tune === name ? ' on' : ''), function () {
      META.tune = name; saveMeta(); musicNow.tune = ''; musicScreen();
    });
  });
  tunes.unshift(button('Music off', 'pick' + (!META.tune ? ' on' : ''), function () { META.tune = ''; saveMeta(); musicScreen(); }));
  show([
    el('h2', 'Music box'),
    el('p', META.tune ? 'Playing at camp: ' + META.tune + '.' : 'The music is off. Pick a little tune to hear it at camp.'),
    row(tunes),
    button('Back', 'big', backToPlay)
  ]);
}

// ---------- 80: mailbox ----------

var LETTER_TIPS = [
  'Press Shift to roll. Nothing can hurt you while you roll!',
  'Hit monsters to fill your Super bar. Then press X for a big blast.',
  'Feed your pet at the pet pen. Three feeds make it grow.',
  'Be a good detective. Listen to what your friends say at camp.',
  'Look in the corners of the arena. Chests and secret walls hide treasure.',
  'Visit the power mixer. Two powers can be stirred into one new power.',
  'The last fight is the hardest. Be brave, and be kind too.',
  'Try the places on the world map. They have lots of coins.'
];

// Letters from your god parent. What they say depends on the level and who they are.
function mailScreen(which) {
  var from = which === 2 && god2 ? god2 : god;
  var tip = LETTER_TIPS[(level + (which === 2 ? 1 : 0)) % LETTER_TIPS.length];
  var gift = !p.mail[level + '.' + from.name];
  if (gift) { p.mail[level + '.' + from.name] = true; p.coins += 2; }
  var parts = [
    el('h2', 'A letter for you!'),
    el('p', 'Dear ' + hero.name + ', I am so proud of my child. ' + tip + ' Use ' + powerName(from.power) + ' well. Love, ' + from.name + '.'),
    el('p', gift ? 'There were 2 coins in the envelope! ' + purse() : 'Read it again any time.')
  ];
  var line = [];
  if (god2 && which !== 2) line.push(button('Letter from ' + god2.name, '', function () { mailScreen(2); }));
  if (god2 && which === 2) line.push(button('Letter from ' + god.name, '', function () { mailScreen(1); }));
  line.push(button('Back', 'big', backToPlay));
  parts.push(row(line));
  show(parts);
}

// ---------- 81: hero diary ----------

function diaryScreen() {
  var list = (p.diary || []).slice().reverse();
  var box = el('div', '', 'col');
  box.style.maxHeight = '280px';
  box.style.overflow = 'auto';
  box.style.alignItems = 'stretch';
  if (!list.length) box.appendChild(el('p', 'Nothing yet. Go and do something great!'));
  list.forEach(function (line) { box.appendChild(el('p', line)); });
  show([el('h2', 'Hero diary'), box, button('Back', 'big', backToPlay)]);
}

// ---------- 82: fortune teller ----------

// A hint that is true but a bit vague.
function fortuneHint() {
  var wave = WAVES[level];
  var options = [];
  if (!p.spyDone) {
    var n = p.spies.length;
    options.push('The crystal ball shows ' + (n === 0 ? 'nobody' : n === 1 ? 'one person' : 'two people') + ' telling secrets to the boss. ' + (n === 0 ? 'Nobody is a spy!' : 'But it will not say who.'));
  }
  if (wave) {
    var big = wave.boss ? myth.boss.name + ', a very big boss' : wave.mini ? myth.mini.name + ', a mini-boss' : wave.big ? 'a ' + myth.big.name : 'lots of ' + myth.small.name + ' monsters';
    options.push('In the next story level I see ' + big + '.');
  }
  if (!options.length) options.push('I see you, happy, at the end of the story.');
  return options[Math.floor(Math.random() * options.length)];
}

function fortuneScreen(said) {
  var parts = [el('h2', 'The fortune teller')];
  parts.push(el('p', said || 'Cross my palm with 3 coins and the crystal ball will tell you a secret.'));
  parts.push(el('p', purse()));
  var line = [];
  line.push(button('Tell me a secret (3 coins)', '', function () {
    if (p.coins < 3) { fortuneScreen('You need 3 coins first. Come back soon!'); return; }
    p.coins -= 3;
    fortuneScreen(fortuneHint());
  }));
  line.push(button('Back', 'big', backToPlay));
  parts.push(row(line));
  show(parts);
}

// ---------- 73 and 74: friends, hearts and gifts ----------

function likeOf(i) { return (p.like && p.like[i]) || 0; }
function heartsOf(i) { return Math.min(5, Math.floor(likeOf(i) / 2)); }

// Makes a friend like you more. Two points make one heart.
function addLike(i, n) {
  ensure2c();
  var before = heartsOf(i);
  p.like[i] = Math.min(10, likeOf(i) + n);
  if (heartsOf(i) > before) {
    toast(myth.friends[i] + ' likes you more!');
    if (heartsOf(i) === 3) diary(myth.friends[i] + ' is now my best friend.');
  }
}

// The first time you chat to a friend on each camp visit, you get closer.
function chatBonus(i) {
  ensure2c();
  if (p.chat[i]) return '';
  p.chat[i] = true;
  addLike(i, 1);
  return 'Chatting made you closer friends!';
}

// A small heart for the friendship row.
function smallHeart(c, x, y, full) {
  c.fillStyle = full ? '#f23a4a' : 'rgba(255,255,255,0.3)';
  c.beginPath();
  c.moveTo(x, y + 8);
  c.bezierCurveTo(x - 16, y - 4, x - 7, y - 16, x, y - 6);
  c.bezierCurveTo(x + 7, y - 16, x + 16, y - 4, x, y + 8);
  c.fill();
}

// The hearts on the talk screen. Best friends (3 hearts or more) get a bit more words.
function heartsRow(i, note) {
  var cv = document.createElement('canvas');
  cv.width = 150; cv.height = 28;
  var c = cv.getContext('2d');
  var n = heartsOf(i);
  for (var k = 0; k < 5; k++) smallHeart(c, 16 + k * 29, 14, k < n);
  var text = (n >= 3 ? 'Best friends! ' : '') + (note || '');
  var items = [cv];
  if (text) items.push(el('p', text));
  return row(items);
}

// Best friends give you a better present, once for each level.
function bestPresent(i) {
  ensure2c();
  if (heartsOf(i) < 3 || p.bestGot[level + '.' + i]) return '';
  p.bestGot[level + '.' + i] = true;
  var text = 'Because you are my best friend, here is a big present: 12 coins and a healing potion!';
  p.coins += 12; p.potions += 1;
  if (heartsOf(i) >= 5) { p.gems += 1; text += ' And a shiny gem!'; }
  return text;
}

// Give a gift: 3 coins or 1 berry. One gift a visit for each friend.
function giftScreen2(i) {
  ensure2c();
  var name = myth.friends[i];
  function give(text, pay) {
    if (p.gave[i]) { talkScreen(i, 'You gave me a gift already today! Thank you!'); return; }
    if (!pay()) return;
    p.gave[i] = true;
    addLike(i, 2);
    talkScreen(i, 'Wow, a ' + text + ' for me? Thank you, ' + hero.name + '!');
  }
  var coin = button('Give 3 coins', 'card', function () {
    give('gift of coins', function () { if (p.coins < 3) return false; p.coins -= 3; return true; });
  });
  var berry = button('Give 1 magic berry', 'card', function () {
    give('magic berry', function () { if (p.berries < 1) return false; p.berries -= 1; return true; });
  });
  if (p.coins < 3) coin.style.opacity = 0.45;
  if (p.berries < 1) berry.style.opacity = 0.45;
  show([
    el('h2', 'A gift for ' + name),
    el('p', p.gave[i] ? 'You already gave ' + name + ' a gift on this visit.' : 'What would ' + name + ' like? ' + purse() + ' Berries: ' + p.berries + '.'),
    row([coin, berry]),
    button('Back', 'big', function () { talkScreen(i); })
  ]);
}

// ---------- 75: the camp party ----------

function drawCake(c) {
  c.fillStyle = '#f6e3a8'; c.fillRect(0, 0, 240, 170);
  c.fillStyle = '#e8d0e8'; c.fillRect(30, 130, 180, 8);
  c.fillStyle = '#e05fb5'; roundBox(c, 50, 90, 140, 45, 8); c.fill();
  c.fillStyle = '#fff'; roundBox(c, 70, 60, 100, 35, 8); c.fill();
  c.fillStyle = '#ffd84a';
  for (var i = 0; i < 3; i++) {
    c.fillRect(90 + i * 30, 38, 6, 24);
    c.beginPath(); c.moveTo(87 + i * 30, 38); c.lineTo(93 + i * 30, 22 + Math.sin(clock * 9 + i) * 3); c.lineTo(99 + i * 30, 38); c.fill();
  }
  c.fillStyle = '#3f8fe0';
  for (var j = 0; j < 9; j++) { c.beginPath(); c.arc(60 + j * 15, 104, 3, 0, 7); c.fill(); }
}

function partyScreen() {
  var cv = document.createElement('canvas');
  cv.width = 240; cv.height = 170;
  cv.style.borderRadius = '10px';
  drawCake(cv.getContext('2d'));
  show([
    el('h2', 'Surprise! A party!'),
    cv,
    el('p', 'All your camp friends made a cake for ' + hero.name + '. You beat three levels! Hip hip hooray!'),
    button('Eat the cake!', 'big', function () {
      p.partyDone = true;
      p.hp = p.maxHp;
      p.coins += 10;
      p.gems += 1;
      diary('My friends threw me a party with a cake.');
      show([
        el('h2', 'Yum yum yum!'),
        el('p', 'The cake was delicious. All your hearts are full again. Your friends gave you a gift: 10 coins and a gem.'),
        button('Thank you!', 'big', backToPlay)
      ]);
    })
  ]);
}

// ---------- 83 to 88: pets ----------

PETS.turtle  = { name: 'Little Turtle', help: 'Its shell blocks a hit now and then.' };
PETS.fox     = { name: 'Lucky Fox', help: 'Digs up extra coins for you.' };
PETS.phoenix = { name: 'Phoenix', help: 'Hatched from the egg! Shoots strong fireballs.' };

var PET_HATS = ['None', 'Cap', 'Crown', 'Wizard', 'Party', 'Flower'];
var PET_NAMES = { dragon: 'Ember', pegasus: 'Cloud', puppy: 'Rex', owl: 'Hoot', turtle: 'Shelly', fox: 'Rusty', phoenix: 'Blaze' };
// Where each pet's head is, so the hat sits in the right place.
var PET_HEADS = { dragon: [0, -9], pegasus: [16, -17], puppy: [0, -15], owl: [0, -9], turtle: [14, -3], fox: [11, -10], phoenix: [0, -12] };

// The name you gave your pet (or a ready-made one).
function petName() {
  return (p.petNames && p.petNames[p.buddy]) || PET_NAMES[p.buddy] || 'Pet';
}

function setPetName(text) {
  ensure2c();
  text = String(text || '').trim();
  p.petNames[p.buddy] = text || PET_NAMES[p.buddy];
  if (text) diary('I named my pet ' + text + '.');
}

// Makes sure the pet walking around camp is the one you picked.
function refreshCampPet() {
  if (!inCamp) return;
  allies = allies.filter(function (a) { return !PETS[a.type]; });
  if (p.buddy && PETS[p.buddy]) allies.push({ type: p.buddy, x: p.x - 40, y: p.y, cool: 0, life: 99999 });
}

// The mystery egg turns into a phoenix after three fights.
function hatchEgg() {
  if (p.eggAt >= 0 && !p.phoenix && p.fights >= p.eggAt + 3) {
    p.phoenix = true;
    toast('The egg hatched! A phoenix!');
    diary('My mystery egg hatched into a phoenix.');
  }
}

// The egg part of the pet pen screen.
function eggLine() {
  if (p.phoenix) return el('p', 'Your egg hatched. The Phoenix is one of your pets now!');
  if (p.eggAt >= 0) {
    var left = Math.max(0, p.eggAt + 3 - p.fights);
    return el('p', 'Your mystery egg is nice and warm. It hatches after ' + left + ' more ' + (left === 1 ? 'fight.' : 'fights.'));
  }
  return button('Take the mystery egg', '', function () { p.eggAt = p.fights; diary('I found a mystery egg.'); petScreen(); });
}

// The T key: your pet does a trick. It spins one time and jumps the next.
function petTrick() {
  for (var i = 0; i < allies.length; i++) {
    var a = allies[i];
    if (PETS[a.type] && a.type === p.buddy && !(a.type === 'pegasus' && p.riding) && !(a.trick && a.trick.t > 0)) {
      a.nextTrick = a.nextTrick === 'spin' ? 'jump' : 'spin';
      a.trick = { kind: a.nextTrick, t: 0.8, max: 0.8 };
      effects.push({ type: 'ring', x: a.x, y: a.y, r: 6, max: 34, life: 0.35, color: '#ffd84a' });
      beep(a.nextTrick === 'spin' ? 700 : 900, 0.08);
      return;
    }
  }
}

// Spin and jump: moves and turns the drawing before the pet is drawn.
function petTrickMove(c, a) {
  if (!a.trick || a.trick.t <= 0) return;
  var done = 1 - a.trick.t / a.trick.max;
  if (a.trick.kind === 'spin') c.rotate(done * Math.PI * 2);
  else c.translate(0, -Math.sin(done * Math.PI) * 34);
}

// Hats on pets.
function petHat(c, a) {
  if (a.type !== p.buddy || !p.petHat || p.petHat === 'None') return;
  var h = PET_HEADS[a.type] || [0, -10];
  c.save();
  c.translate(h[0], h[1]);
  if (p.petHat === 'Cap') {
    c.fillStyle = '#d9482b'; c.beginPath(); c.arc(0, 0, 7, Math.PI, 0); c.fill(); c.fillRect(0, -2, 10, 2.5);
  } else if (p.petHat === 'Crown') {
    c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-6, -8); c.lineTo(-3, -4); c.lineTo(0, -9); c.lineTo(3, -4); c.lineTo(6, -8); c.lineTo(6, 0); c.fill();
  } else if (p.petHat === 'Wizard') {
    c.fillStyle = '#5a4fcf'; c.beginPath(); c.moveTo(-7, 0); c.lineTo(0, -18); c.lineTo(7, 0); c.fill(); c.fillRect(-9, -1, 18, 2.5);
  } else if (p.petHat === 'Party') {
    c.fillStyle = '#e05fb5'; c.beginPath(); c.moveTo(-5, 0); c.lineTo(0, -15); c.lineTo(5, 0); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(0, -15, 2.5, 0, 7); c.fill();
  } else if (p.petHat === 'Flower') {
    c.fillStyle = '#ff7ab8';
    for (var i = 0; i < 5; i++) { c.beginPath(); c.arc(Math.cos(i * 1.256) * 4, -4 + Math.sin(i * 1.256) * 4, 3, 0, 7); c.fill(); }
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(0, -4, 2.5, 0, 7); c.fill();
  }
  c.restore();
}

// Draws the turtle, the fox and the phoenix. Returns false for the other pets.
function drawNewPet(c, a) {
  var flap = Math.sin(clock * 12) * 6;
  if (a.type === 'turtle') {
    var lit = (a.flash || 0) > 0;
    c.fillStyle = '#8fcf6f';
    c.fillRect(-10, 6, 5, 6); c.fillRect(5, 6, 5, 6);
    c.beginPath(); c.arc(14, 1, 6, 0, 7); c.fill();
    c.fillStyle = lit ? '#d8ff8a' : '#3f8f4f';
    c.beginPath(); c.ellipse(0, 2, 15, 11, 0, Math.PI, 0); c.fill();
    c.fillRect(-15, 2, 30, 4);
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-6, -8); c.lineTo(-6, 2); c.moveTo(6, -8); c.lineTo(6, 2); c.stroke();
    c.fillStyle = '#222'; c.fillRect(15, -1, 2, 2);
    if (lit) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 22, 0, 7); c.stroke(); }
    return true;
  }
  if (a.type === 'fox') {
    c.fillStyle = '#e8883a';
    c.beginPath(); c.ellipse(-14, 2, 9, 5, 0.4 + Math.sin(clock * 8) * 0.15, 0, 7); c.fill();
    c.beginPath(); c.ellipse(0, 3, 13, 8, 0, 0, 7); c.fill();
    c.fillRect(-8, 8, 4, 8); c.fillRect(5, 8, 4, 8);
    c.beginPath(); c.arc(11, -3, 7, 0, 7); c.fill();
    c.beginPath(); c.moveTo(6, -8); c.lineTo(7, -17); c.lineTo(12, -9); c.fill();
    c.beginPath(); c.moveTo(12, -9); c.lineTo(16, -17); c.lineTo(17, -7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-20, 3, 3, 2.5, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(14, -1); c.lineTo(20, 1); c.lineTo(13, 3); c.fill();
    c.fillStyle = '#222'; c.fillRect(11, -5, 2, 2); c.fillRect(19, 0, 2, 2);
    return true;
  }
  if (a.type === 'phoenix') {
    c.fillStyle = '#ffb02b';
    c.beginPath(); c.moveTo(-6, 0); c.lineTo(-24, -12 + flap); c.lineTo(-8, 8); c.fill();
    c.beginPath(); c.moveTo(6, 0); c.lineTo(24, -12 + flap); c.lineTo(8, 8); c.fill();
    c.fillStyle = '#ff4a2b';
    for (var i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 4 - 3, 8); c.lineTo(i * 8, 20 + Math.abs(Math.sin(clock * 10 + i)) * 4); c.lineTo(i * 4 + 3, 8); c.fill(); }
    c.fillStyle = '#ff6a2b'; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(-3, -9); c.lineTo(0, -17); c.lineTo(3, -9); c.fill();
    c.beginPath(); c.moveTo(8, -1); c.lineTo(14, 1); c.lineTo(8, 3); c.fill();
    c.fillStyle = '#222'; c.fillRect(3, -4, 2, 2);
    return true;
  }
  return false;
}

// The pet's name and the heart it is carrying, drawn above it (called from draw).
function drawPetLabels(c) {
  allies.forEach(function (a) {
    if (!PETS[a.type] || a.type !== p.buddy || (a.type === 'pegasus' && p.riding)) return;
    c.font = 'bold 11px Trebuchet MS, sans-serif';
    c.textAlign = 'center';
    c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.5)';
    c.strokeText(petName(), a.x, a.y - 34);
    c.fillStyle = '#fff';
    c.fillText(petName(), a.x, a.y - 34);
    if (a.carry) drawHeart(a.x + 16, a.y - 20, true);
    c.textAlign = 'left';
  });
}

// Anything that is drawn on top of the arena, after the weather.
function drawPlaceTop() {
  var c = ctx;
  if (place && place.id === 'castle') {
    // the lights flicker, and sometimes they nearly go out
    var dark = 0.3 + 0.12 * Math.abs(Math.sin(clock * 7) * Math.sin(clock * 2.3)) + (Math.sin(clock * 0.8) > 0.93 ? 0.18 : 0);
    var g = c.createRadialGradient(p.x, p.y, 90, p.x, p.y, 460);
    g.addColorStop(0, 'rgba(10,0,30,0)');
    g.addColorStop(1, 'rgba(10,0,30,' + dark + ')');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  if (place && place.id === 'desert') {
    var gust = Math.max(0, Math.sin(clock * 0.7));
    c.fillStyle = 'rgba(232,200,130,' + (0.08 + gust * 0.22) + ')';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(180,140,70,0.55)'; c.lineWidth = 2;
    var wa = place.windA || 0;
    for (var i = 0; i < 14; i++) {
      var x = (i * 71 + clock * 160 * Math.cos(wa) + 8000) % W, y = (i * 43 + clock * 160 * Math.sin(wa) + 8000) % H;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(wa) * 22, y - Math.sin(wa) * 22); c.stroke();
    }
  }
  if (allies.length && p) drawPetLabels(c);
}

// Called every moment for each pet. Handles tricks, the turtle's shell, the fox's digging
// and fetching hearts. Returns true when it has moved the pet itself.
function petThink(a, dt) {
  if (!PETS[a.type] || a.type !== p.buddy) return false;
  if (a.trick) { a.trick.t -= dt; if (a.trick.t <= 0) a.trick = null; }
  a.flash = Math.max(0, (a.flash || 0) - dt);
  a.shell = Math.max(0, (a.shell || 0) - dt);
  if (a.type === 'fox' && !inCamp) foxDig(a, dt);
  return fetchHeart(a, dt);
}

// The fox digs up a coin every few seconds.
function foxDig(a, dt) {
  a.dig = (a.dig === undefined ? 4 : a.dig) - dt;
  if (a.dig > 0) return;
  a.dig = 9 - buddyLevel() * 1.5;
  pickups.push({ type: 'coin', x: Math.max(30, Math.min(W - 30, a.x + Math.random() * 120 - 60)), y: Math.max(40, Math.min(H - 40, a.y + Math.random() * 100 - 50)) });
  effects.push({ type: 'ring', x: a.x, y: a.y + 10, r: 4, max: 24, life: 0.3, color: '#f2c230' });
}

// A turtle pet can soak up a hit (called from hurtHero). Returns true if it did.
function petBlocks() {
  for (var i = 0; i < allies.length; i++) {
    var a = allies[i];
    if (a.type === 'turtle' && p.buddy === 'turtle' && (a.shell || 0) <= 0) {
      a.shell = 7 - buddyLevel() * 1.5;
      a.flash = 0.5;
      p.hurt = 0.6;
      effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 46, life: 0.4, color: '#8fcf6f' });
      beep(300, 0.12);
      toast('Shell block!');
      return true;
    }
  }
  return false;
}

// The pet walks to a heart lying on the ground and picks it up. When you are hurt,
// it brings the heart to you. Returns true while it is busy with a heart.
function fetchHeart(a, dt) {
  var speed = 280 * dt;
  function walkTo(x, y) {
    var d = Math.hypot(x - a.x, y - a.y);
    if (d > 1) { a.x += (x - a.x) / d * Math.min(d, speed); a.y += (y - a.y) / d * Math.min(d, speed); a.facing = Math.atan2(y - a.y, x - a.x); }
  }
  if (a.carry) {
    if (p.hp >= p.maxHp) return false;
    walkTo(p.x, p.y);
    if (dist(a, p) < 24) {
      p.hp += 1;
      a.carry = false;
      effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 50, life: 0.4, color: '#ff8aa0' });
      toast(petName() + ' brought you a heart!');
    }
    return true;
  }
  var best = null;
  pickups.forEach(function (h) {
    if (!h.type && dist(h, a) < 300 && (!best || dist(h, a) < dist(best, a))) best = h;
  });
  if (!best) return false;
  walkTo(best.x, best.y);
  if (dist(a, best) < 16) {
    pickups.splice(pickups.indexOf(best), 1);
    a.carry = true;
  }
  return true;
}
