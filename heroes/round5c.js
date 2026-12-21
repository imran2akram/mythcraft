// round5c.js: round 5, ideas 51-75 (challenges and replay).
// Everything lives behind ONE door: the "Challenge hall" card in the Hero Hall (HALL_ITEMS in round3b.js).
// The hall is a paged menu: Waves, Puzzles, Timed, Skills and Two players. The Medal case is one button away.
// No new HUD text and no title screen buttons. Every challenge is a "place" run (like Team survival or the Tower),
// so it has its own win and lose screen, a way out in the pause menu, and it never touches the story.
//   51 Endless waves, 52 upgrade cards, 53 Daily endless (same waves for everyone today), 54 mutators, 55 Boss remix,
//   56 door rooms, 57 mirror beams, 58 ice slides (the three puzzle packs, all with Reset, Undo and Hint),
//   59 obstacle course, 60 coin dash, 61 storm dodge, 62 Peaceful meadow, 63 weapon mastery, 64 mastery rewards,
//   65 power mastery, 66 bounty board, 67 combo trials, 68 rank letters, 69 medal case, 70 challenge ladder,
//   71 friend dares, 72 helper hearts, 73 revive tokens, 74 coin grab, 75 turn-taking duel.
// Ideas that already existed in some form are built again as a close new variation:
//   weapons already level up (WEAPON_LEVELS in stuff.js): mastery stars here count monsters beaten and give rewards;
//   Team survival, the Tower and the Boss rush exist: Endless has upgrade cards and a score, Remix adds a trick;
//   the daily challenge exists: the Daily endless is a new, separate one; the three-star level clear already exists:
//   rank letters are a short extra line; the push-block and rune rooms exist: these are three new puzzle packs;
//   player 2 already has hearts and can be helped up: this adds helper hearts and revive tokens.
// Things that belong to the player (bests, medals, puzzles solved, settings) are in META.r5c.
// Things that belong to this hero (ranks, bounties, mastery counts) are in p.r5c. Old saves have neither, so both are mended.
// Mutators and upgrade hearts only exist while a run is going (run5c). They are put back when the run ends or a save is made.
// Old functions are wrapped the same way round5a.js and round5b.js do it: keep the old one, call it, then add a bit.
// (The small helpers mendInto5b, copy5b, num5b, fill5b, mk5b and tapCanvas5b come from round5b.js, which loads first.)

// ---------- switches for the tests (set to 0 and the random things never happen) ----------

var STORM5C_RATE = 1;   // 1 is normal. 0 means no lightning in Storm dodge (idea 61)
var REMIX5C_RATE = 1;   // 1 is normal. 0 means the Boss remix does not pick at random: it goes through its list in order (idea 55)
var BONUS5C_RATE = 1;   // 1 is normal. 0 means no surprise hearts and coins turn up in the Endless run (ideas 51, 70)

// ---------- what this file remembers ----------

var run5c = null;       // the challenge that is going now, or null in normal play
var home5c = null;      // what to put back when a challenge ends: the myth world, the level and the hearts
var tokens5c = 0;       // revive tokens left in this fight (two players only)
var chPage5c = 0;       // which page of the Challenge hall is open

function def5c() {
  return {
    med: {},
    endless: { best: 0, wave: 0 },
    daily: { date: '', best: 0, wave: 0 },
    mut: { big: false, fast: false, coins: false, one: false, floaty: false },
    pz: { door: fill5b(8, 0), mirror: fill5b(5, 0), ice: fill5b(5, 0) },
    ladder: 0, dashN: 0, p2extra: 0, tokens: 0,
    best: { course: 0, dash: 0, storm: 0, bash: 0 }
  };
}

// The things the player has done in challenges, for every hero. (Old saves just get a fresh box.)
function m5c() {
  var r = META.r5c;
  if (r && typeof r === 'object' && !(r instanceof Array) && r.v5c === 1) return r;
  if (!r || typeof r !== 'object' || r instanceof Array) r = META.r5c = {};
  mendInto5b(r, def5c());
  r.p2extra = num5b(r.p2extra, 0, 3, 0);
  r.tokens = num5b(r.tokens, 0, 3, 0);
  r.ladder = num5b(r.ladder, 0, 20, 0);
  r.v5c = 1;
  return r;
}

// The things that belong to this hero: ranks, bounties, mastery counts, combos and dares done.
function p5c() {
  if (!p) return null;
  if (p.r5c && typeof p.r5c === 'object' && !(p.r5c instanceof Array) && p.r5c.v5c === 1) return p.r5c;
  if (!p.r5c || typeof p.r5c !== 'object' || p.r5c instanceof Array) p.r5c = {};
  mendInto5b(p.r5c, { ranks: {}, bnt: { taken: {}, done: {} }, wm: {}, pm: {}, combos: {}, dares: {} });
  p.r5c.v5c = 1;
  return p.r5c;
}

var oldMoreHeroStuff5c = moreHeroStuff;
moreHeroStuff = function (h) {
  oldMoreHeroStuff5c(h);
  h.r5c = {};
};

BADGES.push({ id: 'endless5c', name: 'Wave Rider', how: 'Beat 10 waves in Endless waves.' });
BADGES.push({ id: 'remix5c', name: 'Remix Winner', how: 'Beat a remixed boss.' });
BADGES.push({ id: 'puzzler5c', name: 'Puzzle Pal', how: 'Solve one room from every puzzle pack.' });
BADGES.push({ id: 'puzzmaster5c', name: 'Puzzle Master', how: 'Solve all 18 puzzle rooms.' });
BADGES.push({ id: 'peaceful5c', name: 'Peaceful Hero', how: 'Finish the Peaceful meadow.' });
BADGES.push({ id: 'ladder5c', name: 'Top of the Ladder', how: 'Climb all 20 rungs of the challenge ladder.' });
BADGES.push({ id: 'bounty5c', name: 'Bounty Hunter', how: 'Claim a prize from the bounty board.' });
BADGES.push({ id: 'combo5c', name: 'Combo King', how: 'Pass all three combo trials.' });
BADGES.push({ id: 'dare5c', name: 'Dare Taker', how: 'Win a friend dare.' });
BADGES.push({ id: 'wmaster5c', name: 'Weapon Master', how: 'Get 3 mastery stars with one weapon.' });
BADGES.push({ id: 'pmaster5c', name: 'Power Master', how: 'Get 3 mastery stars with one power.' });
BADGES.push({ id: 'twoplay5c', name: 'Play Together', how: 'Play a two-player challenge.' });
BADGES.push({ id: 'storm5c', name: 'Storm Dancer', how: 'Dodge the lightning for the whole storm.' });
BADGES.push({ id: 'medals5c', name: 'Medal Collector', how: 'Win 8 medals in the Medal case.' });

// ---------- ranks (68) and medals (69) ----------

var RANK5C = ['C', 'B', 'A', 'S'];
var RANKTEXT5C = ['Good try!', 'Well done!', 'Great job!', 'Superstar!'];
function stars5c(n) { return num5b(n, 0, 3, 0); }

// "Rank A: Great job!" (nought stars is a C, which says "Good try!")
function rankText5c(n) { n = stars5c(n); return 'Rank ' + RANK5C[n] + ': ' + RANKTEXT5C[n]; }

// A round medal with its rank letter. n is 0 to 3, or -1 for "not won yet".
function medal5c(c, x, y, r, n) {
  var cols = ['#7fbf7f', '#c98a4a', '#c8ccd6', '#ffd84a'];
  c.save();
  if (n < 0) {
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 3; c.setLineDash([5, 4]);
    c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    c.restore();
    return;
  }
  c.fillStyle = '#d9482b';
  c.beginPath(); c.moveTo(x - r * 0.5, y - r * 0.6); c.lineTo(x - r * 0.9, y - r * 1.5); c.lineTo(x - r * 0.1, y - r * 1.2); c.fill();
  c.beginPath(); c.moveTo(x + r * 0.5, y - r * 0.6); c.lineTo(x + r * 0.9, y - r * 1.5); c.lineTo(x + r * 0.1, y - r * 1.2); c.fill();
  c.fillStyle = cols[stars5c(n)];
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#3a2a10'; c.font = 'bold ' + Math.round(r * 1.2) + 'px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText(RANK5C[stars5c(n)], x, y + r * 0.42);
  c.restore();
}

// ---------- screen helpers ----------

// A few lines of style for the compact challenge screens (added here so index.html stays small).
(function () {
  var s = document.createElement('style');
  s.textContent = [
    '#screen.tight5c { gap: 7px; }',
    '#screen.tight5c h2 { font-size: 22px; }',
    '#screen.tight5c p { font-size: 15px; }',
    '#screen.tight5c button { font-size: 15px; padding: 6px 11px; }',
    '#screen.tight5c button.big { font-size: 18px; padding: 8px 18px; }',
    '#screen.tight5c .row { gap: 7px; }',
    '#screen.tight5c button.card { width: 168px; min-height: 56px; padding: 5px 8px; font-size: 15px; }',
    '#screen.tight5c button.card small { margin-top: 3px; font-size: 13px; }'
  ].join('\n');
  document.head.appendChild(s);
})();

function tight5c() { screenEl.classList.add('tight5c'); }

// One page: a title, some parts, and a row of buttons at the bottom.
function page5c(title, parts, buttons) {
  var all = [el('h2', title)].concat(parts);
  all.push(row(buttons));
  show(all);
  tight5c();
}

function backBtn5c(text) { return button(text || 'Back', '', function () { menu5c(); }); }

// Back to camp with the hall open (a run is finished, so camp puts everything back).
function toHall5c() { startCamp(); menu5c(); }

function hit5c(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
function pickFrom5c(list, rnd) { return list[Math.floor((rnd ? rnd() : Math.random()) * list.length) % list.length]; }

// ---------- the run: starting, ending and putting everything back ----------

// A challenge place gets the same few settings: no stars, no quest bits, a clean floor.
function place5c(o) {
  o.c5c = true; o.custom = true; o.nostars = true; o.quiet = true;
  if (!o.wave) o.wave = {};
  if (!o.story) o.story = '';
  if (!o.ground) o.ground = '#bfe0a8';
  return o;
}

// The line of words at the bottom of a challenge. A boss bar sits there too, so the words step up out of its way.
function note5c(c, pl, text) {
  var low = monsters.some(function (m) { return m.bar; });
  c.fillStyle = pl.lightText ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.7)';
  c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText(text, W / 2, low ? H - 54 : H - 10);
  c.textAlign = 'left';
}

// Starts a challenge. o.myth is a myth world to borrow, o.mut is true if the mutators count.
function startRun5c(pl, o) {
  o = o || {};
  var h = home5c || { myth: myth, level: level, maxHp: p.maxHp };
  home5c = null; run5c = null;
  if (o.myth) { myth = MYTHS[o.myth]; level = 0; }
  startPlace(pl);
  home5c = h;
  var mm = m5c().mut;
  run5c = {
    key: pl.key, up: {}, hpScale: 1, spdScale: 1, hits: 0, lastHp: p.hp, t: 0,
    mut: o.mut ? { big: !!mm.big, fast: !!mm.fast, coins: !!mm.coins, one: !!mm.one, floaty: !!mm.floaty } : {}
  };
  if (run5c.mut.one) { p.maxHp = 1; p.hp = 1; run5c.lastHp = 1; }
  if (pl.begin) pl.begin();
}

// The run is over: hearts, myth world and level go back the way they were.
function endRun5c() {
  if (home5c && p) {
    p.maxHp = home5c.maxHp;
    if (p.hp > p.maxHp) p.hp = p.maxHp;
    myth = home5c.myth; level = home5c.level;
  }
  home5c = null; run5c = null;
}

// How many mutators are on in this run? Each one makes the score a bit bigger.
function mutCount5c() {
  var n = 0;
  if (run5c) for (var k in run5c.mut) if (run5c.mut[k]) n += 1;
  return n;
}

var oldClearArena5c = clearArena;
clearArena = function () {
  if (home5c) endRun5c();
  oldClearArena5c();
  tokens5c = p && p2 && !duel2Temp && twoP ? m5c().tokens : 0;
  // idea 72: the helper hearts for player 2
  if (p && p2 && !duel2Temp && m5c().p2extra > 0) { p2.maxHp = p.maxHp + m5c().p2extra; p2.hp = p2.maxHp; }
};

// A save made in the middle of a run must not keep a changed number of hearts or a borrowed myth world.
var oldSaveGame5c = saveGame;
saveGame = function () {
  if (!home5c || !p) { oldSaveGame5c(); return; }
  var hp = p.hp, mx = p.maxHp, my = myth, lv = level;
  p.maxHp = home5c.maxHp; p.hp = Math.min(hp, p.maxHp); myth = home5c.myth; level = home5c.level;
  try { oldSaveGame5c(); } finally { p.maxHp = mx; p.hp = hp; myth = my; level = lv; }
};

// Every moment of a run: count the hits you take and the seconds that go by.
var oldUpdateExtras5c = updateExtras;
updateExtras = function (dt) {
  oldUpdateExtras5c(dt);
  if (!run5c || !p || !place || !place.c5c) return;
  run5c.t += dt;
  if (p.hp < run5c.lastHp) run5c.hits += run5c.lastHp - p.hp;
  run5c.lastHp = p.hp;
};

// The pause menu gets a way out of the challenge (the old button leaves for the title screen).
var oldOpenPause5c = openPause;
openPause = function () {
  oldOpenPause5c();
  if (!place || !place.c5c || !p) return;
  var quit = place.quit5c ? button('Finish this challenge', '', place.quit5c) : button('Leave this challenge', '', toHall5c);
  screenEl.insertBefore(row([quit]), screenEl.lastChild);
};

// When a challenge run is lost, it is never a "game over": a kind page, and another go.
var oldPlaceLostScreen5c = placeLostScreen;
placeLostScreen = function () {
  if (place && place.c5c) {
    if (place.lost5c) place.lost5c(); else lostPage5c(place);
    return;
  }
  oldPlaceLostScreen5c();
};

function lostPage5c(pl) {
  finish5c({ key: pl.key, title: pl.name + ': good try!', won: false, stars: 0, lines: ['That one was a bit tricky. Heroes always have another go.'], retry: pl.again5c });
}

// The one page every challenge ends with: a rank, some words, and buttons to go again or leave.
// o: key (medal name), title, won, stars (0 to 3), lines (list of words), coins, retry (function), extra (list of nodes)
function finish5c(o) {
  var m = m5c(), s = stars5c(o.stars);
  if (o.key) {
    if (typeof m.med[o.key] !== 'number' || s > m.med[o.key]) m.med[o.key] = s;
    if (Object.keys(m.med).length >= 8) award('medals5c');
  }
  var coins = o.coins || 0;
  if (coins > 0 && p) p.coins += coins;
  saveMeta();
  var parts = [el('p', rankText5c(s))];
  parts[0].style.color = '#ffd84a'; parts[0].style.fontWeight = 'bold';
  (o.lines || []).forEach(function (t) { parts.push(el('p', t)); });
  if (coins > 0) parts.push(el('p', 'Prize: ' + coins + ' coins.'));
  (o.extra || []).forEach(function (n) { parts.push(n); });
  var btns = [];
  if (o.retry) btns.push(button('Again', 'big', o.retry));
  btns.push(button('Challenge hall', '', toHall5c));
  btns.push(button('Back to camp', '', startCamp));
  page5c(o.title, parts, btns);
}

// ---------- mutators (54): fun rules that only last as long as a run ----------

var oldSpawn5c = spawn;
spawn = function (kind, x, y) {
  var m = oldSpawn5c(kind, x, y);
  if (run5c && m && kind !== 'dummy' && kind !== 'tagger') {
    if (run5c.hpScale > 1) { m.hp = Math.ceil(m.hp * run5c.hpScale); m.maxHp = m.hp; }
    var sp = run5c.spdScale * (run5c.mut.fast ? 1.35 : 1);
    if (sp !== 1) m.speed *= sp;
  }
  return m;
};

// Giant coins are worth two.
var oldGrabPickup5c = grabPickup;
grabPickup = function (h) {
  var keep = oldGrabPickup5c(h);
  if (!keep && h.type === 'coin' && run5c && run5c.mut.coins) p.coins += 1;
  return keep;
};

var oldDrawPickup5c = drawPickup;
drawPickup = function (h) {
  oldDrawPickup5c(h);
  if (h.type === 'coin' && run5c && run5c.mut.coins) {
    var c = ctx, bob = Math.sin(clock * 5 + h.x) * 2;
    c.fillStyle = '#f2c230'; c.beginPath(); c.arc(h.x, h.y + bob, 11, 0, 7); c.fill();
    c.strokeStyle = '#b8860b'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#fff3b0'; c.fillRect(h.x - 2, h.y + bob - 6, 4, 12);
  }
};

// Floaty: you slide along as if the floor was soap.
var oldSlipperiness5c = slipperiness;
slipperiness = function () {
  var s = oldSlipperiness5c();
  if (run5c && run5c.mut.floaty) return Math.max(s, 3);
  return s;
};

// Big heads: a funny big face over every hero and monster.
function bigHead5c(c, x, y, look, scale) {
  c.save();
  c.translate(x, y); c.scale(scale, scale);
  c.fillStyle = look.skin; c.beginPath(); c.arc(0, -24, 17, 0, 7); c.fill();
  c.fillStyle = look.hair || '#333'; c.beginPath(); c.arc(0, -27, 17, Math.PI, 0); c.fill();
  c.fillStyle = '#222'; c.fillRect(-8, -25, 4, 5); c.fillRect(4, -25, 4, 5);
  c.strokeStyle = '#a33'; c.lineWidth = 2; c.beginPath(); c.arc(0, -19, 6, 0.2, Math.PI - 0.2); c.stroke();
  c.restore();
}

var oldDrawHero5c = drawHero;
drawHero = function (c, x, y, look, facing, swing, scale, walk, weapon) {
  oldDrawHero5c(c, x, y, look, facing, swing, scale, walk, weapon);
  if (run5c && run5c.mut.big && look && look.skin) bigHead5c(c, x, y, look, scale || 1);
};

var oldDrawMonster5c = drawMonster;
drawMonster = function (m) {
  oldDrawMonster5c(m);
  if (!run5c || !run5c.mut.big || !m.look || m.kind === 'dummy') return;
  var c = ctx;
  c.fillStyle = m.look.color || '#999'; c.beginPath(); c.arc(m.x, m.y - m.r * 0.95, m.r * 0.75, 0, 7); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(m.x - m.r * 0.28, m.y - m.r * 1.05, m.r * 0.18, 0, 7); c.arc(m.x + m.r * 0.28, m.y - m.r * 1.05, m.r * 0.18, 0, 7); c.fill();
  c.fillStyle = '#222'; c.fillRect(m.x - m.r * 0.3, m.y - m.r * 1.05, m.r * 0.1, m.r * 0.1); c.fillRect(m.x + m.r * 0.2, m.y - m.r * 1.05, m.r * 0.1, m.r * 0.1);
};

var oldHeroSpeed5c = heroSpeed;
heroSpeed = function () {
  var s = oldHeroSpeed5c();
  if (run5c && run5c.up.quick) s *= 1 + 0.08 * run5c.up.quick;
  return s;
};

// Things drawn on top of everything in a challenge (the place gives a "top5c" function).
var oldDrawPlaceTop5c = drawPlaceTop;
drawPlaceTop = function () {
  oldDrawPlaceTop5c();
  if (!p || !gameOn() || !place || !place.top5c) return;
  place.top5c(ctx);
};

function mutScreen5c() {
  var m = m5c(), names = [
    ['big', 'Big heads', 'Every head is huge and silly.'],
    ['fast', 'Fast monsters', 'The monsters run faster.'],
    ['coins', 'Giant coins', 'Coins are big and worth two.'],
    ['one', 'One heart', 'You only have one heart. Careful!'],
    ['floaty', 'Floaty floor', 'You slide about like on soap.']
  ];
  var cards = names.map(function (n) {
    var b = modeCard(n[1] + (m.mut[n[0]] ? ' (on)' : ' (off)'), n[2], function () { m.mut[n[0]] = !m.mut[n[0]]; saveMeta(); mutScreen5c(); });
    if (m.mut[n[0]]) b.style.outline = '3px solid #ffd84a';
    return b;
  });
  page5c('Mutators', [
    el('p', 'Pick fun rules. They only work in Endless waves, the Daily endless, Boss remix, the Coin dash and the Storm dodge. Each one makes your score bigger. They switch off when the run ends.'),
    row(cards)
  ], [backBtn5c('Back to the hall')]);
}

// ---------- 51, 52, 53: endless waves, upgrade cards and the daily endless ----------

var ENDLESS_MAX5C = 25;

var UPS5C = [
  { id: 'strong', name: 'Strong arm', help: 'Your hits are 20 percent stronger.' },
  { id: 'quick', name: 'Quick feet', help: 'You run a bit faster.' },
  { id: 'tough', name: 'Big heart', help: 'One more heart, all filled up.' },
  { id: 'heal', name: 'Yummy snack', help: 'Fill all your hearts now.' },
  { id: 'lucky', name: 'Lucky star', help: 'Your score is 25 percent bigger.' },
  { id: 'bubble', name: 'Bubble start', help: 'Safe for 4 seconds at the start of each wave.' }
];

// What the cards you picked say, for the cards page.
function upList5c() {
  var out = [];
  UPS5C.forEach(function (u) { if (run5c && run5c.up[u.id]) out.push(u.name + ' x' + run5c.up[u.id]); });
  return out.length ? out.join(', ') : 'none yet';
}

function takeUp5c(id) {
  if (!run5c) return;
  run5c.up[id] = (run5c.up[id] || 0) + 1;
  if (id === 'tough') { p.maxHp += 1; p.hp = p.maxHp; }
  if (id === 'heal') p.hp = p.maxHp;
  run5c.lastHp = p.hp;
}

// Between waves: three cards, pick one.
function upgradeScreen5c(pl) {
  var pool = UPS5C.filter(function (u) { return u.id !== 'heal' || p.hp < p.maxHp; });
  var picks = shuffle(pool.slice()).slice(0, 3);
  var cards = picks.map(function (u) {
    return modeCard(u.name, u.help, function () { takeUp5c(u.id); pl.phase = 'go'; backToPlay(); });
  });
  page5c('Wave ' + pl.waveN + ' is done!', [
    el('p', 'Pick one upgrade card for the next waves.'),
    row(cards),
    el('p', 'Your cards: ' + upList5c())
  ], []);
}

// A whole endless run. "daily" is true for the Daily endless, where the waves come from today's date.
function makeEndless5c(daily) {
  return place5c({
    id: daily ? 'dailyend5c' : 'endless5c', key: daily ? 'dailyend' : 'endless', name: daily ? 'Daily endless' : 'Endless waves',
    ground: daily ? '#d6c8f0' : '#bfe0a8',
    story: daily
      ? 'Today everybody in the world gets the same waves! Beat as many as you can. You pick an upgrade card after each wave.'
      : 'Waves of monsters come and come, and each one is a bit harder. You pick an upgrade card after every wave. How far can you get?',
    again5c: function () { startEndless5c(daily); },
    setup: function () {
      this.waveN = 0; this.cleared = 0; this.score = 0; this.beaten = 0; this.phase = 'rest'; this.rest = 1.2; this.over = false;
      this.rnd = daily ? seededRandom(dateSeed('endless' + today())) : null;
    },
    begin: function () { toast(daily ? 'Daily endless! Same waves for everyone today.' : 'Endless waves! Pick a card after each wave.'); },
    tick: endlessTick5c,
    quit5c: function () { endlessOver5c(place, 'You stopped here.'); },
    lost5c: function () { endlessOver5c(place, 'The monsters won this time.'); },
    draw: function (c) {
      c.fillStyle = 'rgba(255,255,255,0.3)';
      for (var i = 0; i < 7; i++) { c.beginPath(); c.arc((i * 131 + 60) % W, (i * 83 + 70) % H, 26, 0, 7); c.fill(); }
    },
    things: function (c) {
      var best = daily ? m5c().daily.best : m5c().endless.best;
      note5c(c, this, 'Wave ' + this.waveN + ' of ' + ENDLESS_MAX5C + '   Score: ' + this.score + '   Best: ' + Math.max(best, this.score));
    }
  });
}

var ENDLESS5C = makeEndless5c(false);
var DAILYEND5C = makeEndless5c(true);

function startEndless5c(daily) { startRun5c(daily ? DAILYEND5C : ENDLESS5C, { mut: true }); }

// What the score is worth: more for later waves, a lucky star and each mutator.
function scoreMul5c() {
  var mul = 1 + 0.2 * mutCount5c();
  if (run5c && run5c.up.lucky) mul *= 1 + 0.25 * run5c.up.lucky;
  return mul;
}

// Each monster you beat adds to the score.
var oldBeatMonster5c = beatMonster;
beatMonster = function (m) {
  oldBeatMonster5c(m);
  if (!p) return;
  if (place && place.c5c && place.score !== undefined && run5c && !place.noScore) {
    place.beaten = (place.beaten || 0) + 1;
    place.score += Math.round((10 + (place.waveN || 0)) * scoreMul5c());
  }
  bountyBeat5c(m);
  masteryBeat5c();
};

// Makes the next wave. Daily waves come from the seeded number maker, so they are the same for everybody.
function nextWave5c(pl) {
  pl.waveN += 1;
  var n = pl.waveN, kinds = arenaKinds(Math.min(9, 1 + Math.floor(n * 0.7)));
  var count = Math.min(16, 4 + Math.floor(n * 1.3));
  queue = [];
  for (var i = 0; i < count; i++) queue.push(pickFrom5c(kinds, pl.rnd));
  if (n % 5 === 0) queue.unshift('mini');
  run5c.hpScale = 1 + 0.07 * (n - 1);
  run5c.spdScale = Math.min(1.35, 1 + 0.015 * (n - 1));
  if (run5c.up.bubble) p.shield = Math.max(p.shield, 4 * run5c.up.bubble);
  toast('Wave ' + n + '!');
  if (!pl.rnd && n % 3 === 0 && BONUS5C_RATE > 0 && Math.random() < BONUS5C_RATE) pickups.push({ x: 200 + Math.random() * 400, y: 150 + Math.random() * 200 });
  pl.phase = 'fight';
}

// Run by the game every moment: fight, rest, pick a card, go.
function endlessTick5c(dt) {
  var pl = this;
  if (pl.over) return true;
  if (pl.phase === 'fight') {
    if (queue.length || monsters.length) return true;
    pl.cleared += 1;
    pl.score += Math.round(50 * pl.waveN * scoreMul5c());
    if (pl.cleared >= ENDLESS_MAX5C) { endlessOver5c(pl, 'You beat all ' + ENDLESS_MAX5C + ' waves! You are a legend!'); return true; }
    pl.phase = 'rest'; pl.rest = 1.0;
    return true;
  }
  if (pl.phase === 'rest') {
    pl.rest -= dt;
    if (pl.rest > 0) return true;
    if (pl.waveN > 0) { pl.phase = 'pick'; upgradeScreen5c(pl); } else pl.phase = 'go';
    return true;
  }
  if (pl.phase === 'go') nextWave5c(pl);
  return true;
}

// The end of a run: score, best score and a rank.
function endlessOver5c(pl, why) {
  if (pl.over) return;
  pl.over = true;
  var m = m5c(), rec = pl.key === 'dailyend' ? m.daily : m.endless;
  if (pl.key === 'dailyend' && rec.date !== today()) { rec.date = today(); rec.best = 0; rec.wave = 0; }
  var fresh = pl.score > rec.best;
  if (fresh) rec.best = pl.score;
  if (pl.cleared > rec.wave) rec.wave = pl.cleared;
  if (pl.cleared >= 10) award('endless5c');
  var stars = pl.cleared >= 20 ? 3 : pl.cleared >= 12 ? 2 : pl.cleared >= 5 ? 1 : 0;
  var lines = [why, 'You beat ' + pl.cleared + ' waves and ' + pl.beaten + ' monsters. Score: ' + pl.score + '.',
    fresh ? 'That is your best score!' : 'Your best score is ' + rec.best + '.'];
  if (pl.score > 0) diary((pl.key === 'dailyend' ? 'Daily endless: ' : 'Endless waves: ') + pl.cleared + ' waves.');
  finish5c({ key: pl.key, title: pl.name + ' over!', won: pl.cleared >= ENDLESS_MAX5C, stars: stars, lines: lines, coins: Math.min(40, pl.cleared * 2), retry: pl.again5c });
}

// ---------- 55: boss remix ----------

var TRICKS5C = [
  { id: 'shield', name: 'Bubble shield', help: 'The boss hides in a bubble now and then.' },
  { id: 'helpers', name: 'Little helpers', help: 'Small monsters pop in to help.' },
  { id: 'speedy', name: 'Speedy shoes', help: 'The boss is faster.' },
  { id: 'sparks', name: 'Spark ring', help: 'The boss sends out a ring of sparks.' },
  { id: 'giant', name: 'Giant size', help: 'The boss is bigger and tougher.' },
  { id: 'snack', name: 'Snack time', help: 'The boss eats a snack and feels better, once.' }
];
var remixAt5c = { boss: 0, trick: 0 };    // what the Remix has picked

// Picks a boss and a trick. At random, unless the switch is 0: then it just goes down the lists.
function remixRoll5c() {
  var n = rushList().length;
  if (REMIX5C_RATE > 0) {
    remixAt5c.boss = Math.floor(Math.random() * n);
    remixAt5c.trick = Math.floor(Math.random() * TRICKS5C.length);
  } else {
    remixAt5c.boss = (remixAt5c.boss + 1) % n;
    remixAt5c.trick = (remixAt5c.trick + 1) % TRICKS5C.length;
  }
}

function remixScreen5c() {
  var list = rushList(), s = list[remixAt5c.boss % list.length], tr = TRICKS5C[remixAt5c.trick % TRICKS5C.length];
  var look = MYTHS[s.id][s.kind];
  page5c('Boss remix', [
    el('p', 'A boss from the ' + MYTHS[s.id].name + ' myths: ' + look.name + ', the ' + (s.kind === 'mini' ? 'mini boss' : 'big boss') + '.'),
    el('p', 'Its extra trick: ' + tr.name + '. ' + tr.help),
    el('p', 'Beat it and win a rank. No need to hurry, but watch out!')
  ], [button('Fight!', 'big', function () { startRemix5c(); }), button('Mix again', '', function () { remixRoll5c(); remixScreen5c(); }), backBtn5c()]);
}

// Builds the fight for the boss and trick that are picked.
function startRemix5c() {
  var list = rushList(), s = list[remixAt5c.boss % list.length], tr = TRICKS5C[remixAt5c.trick % TRICKS5C.length];
  var look = MYTHS[s.id][s.kind];
  var pl = place5c({
    id: 'remix5c', key: 'remix', name: 'Boss remix: ' + look.name, ground: MYTHS[s.id].levels[MYTHS[s.id].levels.length - 1].ground,
    last: s.kind, sel: { kind: s.kind, trick: tr.id }, mythId: s.id, again5c: startRemix5c,
    setup: function () { this.boss = null; this.t = 0; this.cyc = 0; this.shieldT = 0; this.over = false; this.winT = 0; this.ate = false; },
    tick: remixTick5c, lost5c: function () { remixLost5c(); },
    top5c: function (c) {
      if (this.shieldT > 0 && this.boss) {
        c.strokeStyle = 'rgba(150,220,255,0.9)'; c.lineWidth = 5; c.fillStyle = 'rgba(150,220,255,0.25)';
        c.beginPath(); c.arc(this.boss.x, this.boss.y, this.boss.r + 12, 0, 7); c.fill(); c.stroke();
      }
    },
    things: function (c) { note5c(c, this, 'Boss remix. Trick: ' + tr.name); }
  });
  startRun5c(pl, { myth: s.id, mut: true });
  toast('The trick is: ' + tr.name + '!');
}

// Runs the extra trick while the boss is out.
function remixTick5c(dt) {
  var pl = this, b = pl.boss;
  if (pl.over) return true;
  pl.t += dt;
  if (!b) {
    pl.boss = monsters.filter(function (m) { return m.kind === pl.sel.kind && !m.child; })[0] || null;
    if (pl.boss) {
      if (pl.sel.trick === 'speedy') pl.boss.speed *= 1.35;
      if (pl.sel.trick === 'giant') { pl.boss.hp = Math.ceil(pl.boss.hp * 1.4); pl.boss.maxHp = pl.boss.hp; pl.boss.r *= 1.12; }
    }
    return true;
  }
  if (monsters.indexOf(b) < 0) {
    p.dancing = true;
    pl.winT += dt;
    if (pl.winT > 1.2) { p.dancing = false; remixWon5c(); }
    return true;
  }
  pl.cyc += dt;
  pl.shieldT = Math.max(0, pl.shieldT - dt);
  var t = pl.sel.trick;
  if (t === 'shield' && pl.cyc >= 7) { pl.cyc = 0; pl.shieldT = 2; toast('Bubble!'); }
  if (t === 'helpers' && pl.cyc >= 8) {
    pl.cyc = 0;
    if (monsters.length < 6) { spawn('small', b.x - 40, b.y); spawn('small', b.x + 40, b.y); }
  }
  if (t === 'sparks' && pl.cyc >= 5) {
    pl.cyc = 0;
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      badShots.push({ x: b.x, y: b.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 9, color: '#ffd84a' });
    }
  }
  if (t === 'snack' && !pl.ate && b.hp < b.maxHp * 0.5) { pl.ate = true; b.hp = Math.ceil(b.maxHp * 0.7); toast('The boss ate a snack!'); }
  return true;
}

function remixWon5c() {
  var pl = place;
  pl.over = true;
  monsters.length = 0;
  var tm = Math.round(run5c.t);
  var stars = 1 + (run5c.hits <= 1 ? 1 : 0) + (tm <= 75 ? 1 : 0);
  award('remix5c');
  diary('Beat a remixed boss.');
  finish5c({ key: 'remix', title: 'You beat the boss!', won: true, stars: stars, coins: 15 + 5 * stars, retry: pl.again5c,
    lines: ['The boss had the trick ' + (hit5c(TRICKS5C, pl.sel.trick) || {}).name + ', and you still won.', 'Time: ' + tm + ' seconds. Hits: ' + run5c.hits + '.'] });
}

function remixLost5c() {
  var pl = place;
  if (pl.over) return;
  pl.over = true;
  finish5c({ key: 'remix', title: 'The boss won this time', won: false, stars: 0, retry: pl.again5c,
    lines: ['The boss is a friendly sort. Try again, or press Mix again for another one.'] });
}

// ---------- 56, 57, 58: three puzzle packs ----------
// Each pack is a list of rooms and a few small functions: start, step (one move), won, draw and tap.
// One engine plays them all. It also has a solver, so the Hint button always knows what to say,
// and a room that has got stuck can always be put right with Reset. The packs:
//   door rooms (stand on a coloured switch to open or shut the doors of that colour),
//   mirror beams (tap a mirror to turn it so the light beam hits every target),
//   ice slides (you slide until you hit something. Reach the flag).

var DIRS5C = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
var CELL5C = 44;
var pz5c = null;    // the puzzle that is open: { pack, idx, st, hist, moves, solved, hint }

// ----- door rooms -----
// Map letters: # wall, @ you, E exit, r b g switches, R B G doors. "open" lists the colours whose doors start open.
// Stepping on a switch flips every door of its colour.

var DOORROOMS5C = [];

function doorBit5c(ch) { return { r: 1, b: 2, g: 4 }[ch.toLowerCase()] || 0; }

function doorStart5c(room) {
  for (var y = 0; y < room.map.length; y++) {
    var x = room.map[y].indexOf('@');
    if (x >= 0) return { x: x, y: y, t: 0 };
  }
  return { x: 1, y: 1, t: 0 };
}

// Is the door at this letter open right now?
function doorIsOpen5c(room, st, ch) {
  var start = (room.open || []).indexOf(ch) >= 0;
  var flipped = !!(st.t & doorBit5c(ch));
  return start !== flipped;
}

function doorStep5c(room, st, mv) {
  var d = DIRS5C[mv], nx = st.x + d[0], ny = st.y + d[1];
  var row = room.map[ny];
  if (!row || nx < 0 || nx >= row.length) return null;
  var ch = row.charAt(nx);
  if (ch === '#') return null;
  var t = st.t;
  if (ch === 'R' || ch === 'B' || ch === 'G') { if (!doorIsOpen5c(room, st, ch)) return null; }
  if (ch === 'r' || ch === 'b' || ch === 'g') t = t ^ doorBit5c(ch);
  return { x: nx, y: ny, t: t };
}

// ----- ice slides -----
// Map letters: # rock, . ice, @ you, E flag (you stop on it), s snow (you stop on it).

var ICEROOMS5C = [];

function iceStart5c(room) {
  for (var y = 0; y < room.map.length; y++) {
    var x = room.map[y].indexOf('@');
    if (x >= 0) return { x: x, y: y };
  }
  return { x: 1, y: 1 };
}

function iceStep5c(room, st, mv) {
  var d = DIRS5C[mv], x = st.x, y = st.y, moved = false;
  for (var i = 0; i < 40; i++) {
    var nx = x + d[0], ny = y + d[1], row = room.map[ny];
    if (!row || nx < 0 || nx >= row.length || row.charAt(nx) === '#') break;
    x = nx; y = ny; moved = true;
    var ch = row.charAt(x);
    if (ch === 'E' || ch === 's') break;
  }
  return moved ? { x: x, y: y } : null;
}

// ----- mirror beams -----
// Map letters: # wall, T target, > < ^ v a lamp shining that way, / and \ mirrors you can turn,
// x and y mirrors that are fixed (x is like /, y is like \).

var MIRRORROOMS5C = [];

function mirrorList5c(room) {
  if (room.list) return room.list;
  var list = [];
  room.map.forEach(function (row, y) {
    for (var x = 0; x < row.length; x++) if (row.charAt(x) === '/' || row.charAt(x) === '\\') list.push({ x: x, y: y, ch: row.charAt(x) });
  });
  room.list = list;
  return list;
}

function mirrorStart5c(room) { return { m: mirrorList5c(room).map(function () { return 0; }) }; }

// Follows every beam. Gives back the lines to draw and which targets are lit.
function beamTrace5c(room, st) {
  var lines = [], lit = {}, list = mirrorList5c(room), lamps = [];
  room.map.forEach(function (row, y) {
    for (var x = 0; x < row.length; x++) {
      var ch = row.charAt(x);
      if (ch === '>') lamps.push({ x: x, y: y, dx: 1, dy: 0 });
      if (ch === '<') lamps.push({ x: x, y: y, dx: -1, dy: 0 });
      if (ch === '^') lamps.push({ x: x, y: y, dx: 0, dy: -1 });
      if (ch === 'v') lamps.push({ x: x, y: y, dx: 0, dy: 1 });
    }
  });
  lamps.forEach(function (l) {
    var x = l.x, y = l.y, dx = l.dx, dy = l.dy, pts = [[x, y]];
    for (var i = 0; i < 80; i++) {
      x += dx; y += dy;
      var row = room.map[y];
      if (!row || x < 0 || x >= row.length) { pts.push([x, y]); break; }
      var ch = row.charAt(x);
      if (ch === '#' || ch === '>' || ch === '<' || ch === '^' || ch === 'v') { pts.push([x - dx * 0.5, y - dy * 0.5]); break; }
      pts.push([x, y]);
      if (ch === 'T') { lit[x + ',' + y] = true; break; }
      var slash = null;
      if (ch === 'x') slash = true;
      if (ch === 'y') slash = false;
      if (ch === '/' || ch === '\\') {
        for (var k = 0; k < list.length; k++) if (list[k].x === x && list[k].y === y) slash = (ch === '/') !== !!st.m[k];
      }
      if (slash !== null) { var ndx = slash ? -dy : dy, ndy = slash ? -dx : dx; dx = ndx; dy = ndy; }
    }
    lines.push(pts);
  });
  return { lines: lines, lit: lit };
}

function mirrorWon5c(room, st) {
  var t = beamTrace5c(room, st), all = true, n = 0;
  room.map.forEach(function (row, y) {
    for (var x = 0; x < row.length; x++) if (row.charAt(x) === 'T') { n += 1; if (!t.lit[x + ',' + y]) all = false; }
  });
  return all && n > 0;
}

// ----- drawing the three kinds of room -----

function floorBack5c(c, room, cols, rows, colA, colB) {
  for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
    c.fillStyle = (x + y) % 2 ? colA : colB;
    c.fillRect(x * CELL5C, y * CELL5C, CELL5C, CELL5C);
  }
}

function rock5c(c, x, y) {
  c.fillStyle = '#4a4a5a'; c.fillRect(x, y, CELL5C, CELL5C);
  c.fillStyle = '#6a6a7e'; c.fillRect(x + 3, y + 3, CELL5C - 6, 12);
  c.strokeStyle = '#2a2a38'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, CELL5C - 2, CELL5C - 2);
}

function flag5c(c, x, y) {
  c.fillStyle = '#6a4a2a'; c.fillRect(x + 14, y + 6, 4, 32);
  c.fillStyle = '#e2572b'; c.beginPath(); c.moveTo(x + 18, y + 6); c.lineTo(x + 38, y + 14); c.lineTo(x + 18, y + 22); c.fill();
}

var COL5C = { r: '#e2572b', b: '#3f8fe0', g: '#3fae5f' };

function heroOn5c(c, x, y) {
  var look = (typeof hero !== 'undefined' && hero) ? hero : { skin: '#f1c27d', hair: '#4a2f1a', shirt: '#3f8fe0', style: 'Short', hat: 'None', cape: '' };
  drawHero(c, x * CELL5C + CELL5C / 2, y * CELL5C + CELL5C / 2 + 2, look, Math.PI / 2, 0, 0.6, 0, 'none');
}

function drawDoor5c(c, room, st, cols, rows, hint) {
  floorBack5c(c, room, cols, rows, '#d8cfb8', '#cfc5ab');
  room.map.forEach(function (row, y) {
    for (var x = 0; x < row.length; x++) {
      var ch = row.charAt(x), px = x * CELL5C, py = y * CELL5C, low = ch.toLowerCase();
      if (ch === '#') { c.fillStyle = '#5a566e'; c.fillRect(px, py, CELL5C, CELL5C); c.fillStyle = '#6e6a86'; c.fillRect(px + 3, py + 3, CELL5C - 6, 10); }
      if (ch === 'E') flag5c(c, px, py);
      if (ch === 'r' || ch === 'b' || ch === 'g') {
        c.fillStyle = COL5C[ch]; c.beginPath(); c.arc(px + CELL5C / 2, py + CELL5C / 2, 14, 0, 7); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
        c.fillStyle = '#fff'; c.fillRect(px + CELL5C / 2 - 2, py + CELL5C / 2 - 8, 4, 16); c.fillRect(px + CELL5C / 2 - 8, py + CELL5C / 2 - 2, 16, 4);
      }
      if (ch === 'R' || ch === 'B' || ch === 'G') {
        var open = doorIsOpen5c(room, st, ch);
        c.fillStyle = COL5C[low];
        if (open) { c.globalAlpha = 0.35; c.fillRect(px + 4, py + 4, CELL5C - 8, CELL5C - 8); c.globalAlpha = 1; c.strokeStyle = COL5C[low]; c.lineWidth = 2; c.setLineDash([4, 4]); c.strokeRect(px + 4, py + 4, CELL5C - 8, CELL5C - 8); c.setLineDash([]); }
        else { c.fillRect(px + 2, py + 2, CELL5C - 4, CELL5C - 4); c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 3; c.beginPath(); c.moveTo(px + 14, py + 4); c.lineTo(px + 14, py + CELL5C - 4); c.moveTo(px + 30, py + 4); c.lineTo(px + 30, py + CELL5C - 4); c.stroke(); }
      }
    }
  });
  if (hint) ringCell5c(c, st.x + DIRS5C[hint][0], st.y + DIRS5C[hint][1]);
  heroOn5c(c, st.x, st.y);
}

function drawIce5c(c, room, st, cols, rows, hint) {
  floorBack5c(c, room, cols, rows, '#cfeaff', '#bfe0fa');
  room.map.forEach(function (row, y) {
    for (var x = 0; x < row.length; x++) {
      var ch = row.charAt(x), px = x * CELL5C, py = y * CELL5C;
      if (ch === '#') rock5c(c, px, py);
      if (ch === 'E') flag5c(c, px, py);
      if (ch === 's') {
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px + 22, py + 22, 17, 0, 7); c.fill();
        c.fillStyle = '#c8d8e8'; c.fillRect(px + 14, py + 16, 4, 4); c.fillRect(px + 26, py + 24, 4, 4); c.fillRect(px + 18, py + 28, 4, 4);
      }
    }
  });
  if (hint) {
    var d = DIRS5C[hint];
    ringCell5c(c, st.x + d[0], st.y + d[1]);
  }
  heroOn5c(c, st.x, st.y);
}

function ringCell5c(c, x, y) {
  c.strokeStyle = '#ffd84a'; c.lineWidth = 4;
  c.beginPath(); c.arc(x * CELL5C + CELL5C / 2, y * CELL5C + CELL5C / 2, 18 + 2 * Math.sin(clock * 6), 0, 7); c.stroke();
}

function drawMirror5c(c, room, st, cols, rows, hint) {
  floorBack5c(c, room, cols, rows, '#2c3250', '#262b46');
  var list = mirrorList5c(room), tr = beamTrace5c(room, st);
  room.map.forEach(function (row, y) {
    for (var x = 0; x < row.length; x++) {
      var ch = row.charAt(x), px = x * CELL5C, py = y * CELL5C, cx = px + CELL5C / 2, cy = py + CELL5C / 2;
      if (ch === '#') { c.fillStyle = '#5a566e'; c.fillRect(px, py, CELL5C, CELL5C); }
      if (ch === '>' || ch === '<' || ch === '^' || ch === 'v') {
        c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(cx, cy, 15, 0, 7); c.fill();
        c.fillStyle = '#7a5a10'; c.beginPath();
        var ax = ch === '>' ? 1 : ch === '<' ? -1 : 0, ay = ch === 'v' ? 1 : ch === '^' ? -1 : 0;
        c.moveTo(cx + ax * 10, cy + ay * 10); c.lineTo(cx - ay * 7 - ax * 4, cy + ax * 7 - ay * 4); c.lineTo(cx + ay * 7 - ax * 4, cy - ax * 7 - ay * 4); c.fill();
      }
      if (ch === 'T') {
        var on = tr.lit[x + ',' + y];
        c.strokeStyle = on ? '#6fff8a' : '#e8e8f8'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 14, 0, 7); c.stroke();
        c.fillStyle = on ? '#6fff8a' : 'rgba(255,255,255,0.2)'; c.beginPath(); c.arc(cx, cy, 7, 0, 7); c.fill();
      }
    }
  });
  // the beams
  c.lineCap = 'round';
  tr.lines.forEach(function (pts) {
    c.strokeStyle = 'rgba(255,230,120,0.35)'; c.lineWidth = 11;
    c.beginPath(); pts.forEach(function (q, i) { var qx = q[0] * CELL5C + CELL5C / 2, qy = q[1] * CELL5C + CELL5C / 2; if (i) c.lineTo(qx, qy); else c.moveTo(qx, qy); }); c.stroke();
    c.strokeStyle = '#fff6b0'; c.lineWidth = 4;
    c.beginPath(); pts.forEach(function (q, i) { var qx = q[0] * CELL5C + CELL5C / 2, qy = q[1] * CELL5C + CELL5C / 2; if (i) c.lineTo(qx, qy); else c.moveTo(qx, qy); }); c.stroke();
  });
  // the mirrors go on top of the beams
  room.map.forEach(function (row, y) {
    for (var x = 0; x < row.length; x++) {
      var ch = row.charAt(x), cx = x * CELL5C + CELL5C / 2, cy = y * CELL5C + CELL5C / 2, slash = null, turn = false;
      if (ch === 'x') slash = true;
      if (ch === 'y') slash = false;
      if (ch === '/' || ch === '\\') {
        for (var k = 0; k < list.length; k++) if (list[k].x === x && list[k].y === y) { slash = (ch === '/') !== !!st.m[k]; turn = true; }
      }
      if (slash === null) continue;
      c.strokeStyle = turn ? '#9fe0ff' : '#9aa0b0'; c.lineWidth = turn ? 7 : 6;
      c.beginPath();
      if (slash) { c.moveTo(cx - 15, cy + 15); c.lineTo(cx + 15, cy - 15); } else { c.moveTo(cx - 15, cy - 15); c.lineTo(cx + 15, cy + 15); }
      c.stroke();
      if (turn) { c.strokeStyle = 'rgba(159,224,255,0.5)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 19, 0, 7); c.stroke(); }
    }
  });
  if (hint) {
    var at = list[parseInt(hint.slice(1), 10)];
    if (at) ringCell5c(c, at.x, at.y);
  }
}

// ----- the pack list -----

var PACKS5C = {
  door: {
    id: 'door', name: 'Door rooms', rooms: DOORROOMS5C, moves: true,
    help: 'Step on a coloured switch to open or shut the doors of that colour. Walk to the flag.',
    start: doorStart5c, step: doorStep5c, draw: drawDoor5c,
    won: function (room, st) { return room.map[st.y].charAt(st.x) === 'E'; },
    key: function (st) { return st.x + ',' + st.y + ',' + st.t; },
    all: function () { return ['U', 'D', 'L', 'R']; }
  },
  mirror: {
    id: 'mirror', name: 'Mirror beams', rooms: MIRRORROOMS5C, moves: false,
    help: 'Tap a blue mirror to turn it. Make the light hit every round target.',
    start: mirrorStart5c,
    step: function (room, st, mv) { var i = parseInt(mv.slice(1), 10), m = st.m.slice(); m[i] = m[i] ? 0 : 1; return { m: m }; },
    draw: drawMirror5c, won: mirrorWon5c,
    key: function (st) { return st.m.join(''); },
    all: function (room) { return mirrorList5c(room).map(function (q, i) { return 'm' + i; }); }
  },
  ice: {
    id: 'ice', name: 'Ice slides', rooms: ICEROOMS5C, moves: true,
    help: 'You slide until you hit something. Snow patches and the flag stop you. Reach the flag.',
    start: iceStart5c, step: iceStep5c, draw: drawIce5c,
    won: function (room, st) { return room.map[st.y].charAt(st.x) === 'E'; },
    key: function (st) { return st.x + ',' + st.y; },
    all: function () { return ['U', 'D', 'L', 'R']; }
  }
};

// Finds the shortest list of moves to win from a state. Gives back null if there is none (the room is stuck).
function solve5c(pack, room, st) {
  var seen = {}, queue2 = [{ st: st, path: [] }], head = 0;
  seen[pack.key(st)] = true;
  while (head < queue2.length && head < 60000) {
    var cur = queue2[head++];
    if (pack.won(room, cur.st)) return cur.path;
    var mv = pack.all(room);
    for (var i = 0; i < mv.length; i++) {
      var nx = pack.step(room, cur.st, mv[i]);
      if (!nx) continue;
      var k = pack.key(nx);
      if (seen[k]) continue;
      seen[k] = true;
      queue2.push({ st: nx, path: cur.path.concat([mv[i]]) });
    }
  }
  return null;
}

var MOVENAME5C = { U: 'Up', D: 'Down', L: 'Left', R: 'Right' };

// The page for one puzzle room.
function puzzleScreen5c(packId, idx) {
  var pack = PACKS5C[packId], room = pack.rooms[idx];
  if (!room) { packScreen5c(packId); return; }
  pz5c = { pack: packId, idx: idx, st: pack.start(room), hist: [], moves: 0, solved: false, hint: '', msg: '' };
  puzzleDraw5c();
}

function puzzleCols5c(room) {
  var cols = 0;
  room.map.forEach(function (r) { cols = Math.max(cols, r.length); });
  return cols;
}

function puzzleDraw5c() {
  var z = pz5c, pack = PACKS5C[z.pack], room = pack.rooms[z.idx];
  var cols = puzzleCols5c(room), rows = room.map.length;
  var cv = mk5b(cols * CELL5C, rows * CELL5C, cols * CELL5C);
  cv.id = 'pz5ccv';
  var c = cv.getContext('2d');
  function paint() { pack.draw(c, room, z.st, cols, rows, z.hint); }
  paint();
  var msg = el('p', z.solved ? 'Solved! ' + z.moves + ' moves.' : (z.msg || pack.help));
  msg.id = 'pz5cmsg';
  if (z.solved) { msg.style.color = '#6fff8a'; msg.style.fontWeight = 'bold'; }
  var done = m5c().pz[z.pack][z.idx] ? ' (done)' : '';
  var bottom = [];
  if (z.solved) {
    if (z.idx + 1 < pack.rooms.length) bottom.push(button('Next room', 'big', function () { puzzleScreen5c(z.pack, z.idx + 1); }));
    bottom.push(button('Again', '', function () { puzzleScreen5c(z.pack, z.idx); }));
    bottom.push(button('All rooms', '', function () { packScreen5c(z.pack); }));
  } else {
    bottom.push(button('Reset', 'big', function () { puzzleReset5c(); }));
    bottom.push(button('Undo', '', function () { puzzleUndo5c(); }));
    bottom.push(button('Hint', '', function () { puzzleHint5c(); }));
    bottom.push(button('All rooms', '', function () { packScreen5c(z.pack); }));
  }
  var parts = [msg, cv];
  if (pack.moves && !z.solved) {
    var pad = row(['L', 'U', 'D', 'R'].map(function (d) { return button(MOVENAME5C[d], '', function () { puzzleMove5c(d); }); }));
    parts.push(pad);
  }
  page5c(pack.name + ': room ' + (z.idx + 1) + ' of ' + pack.rooms.length + done, parts, bottom);
  // tap on a mirror to turn it
  if (!pack.moves && !z.solved) tapCanvas5b(cv, function (x, y) { puzzleTap5c(Math.floor(x / CELL5C), Math.floor(y / CELL5C)); });
  // tap beside the hero to walk there (a nice extra for touch screens)
  if (pack.moves && !z.solved) tapCanvas5b(cv, function (x, y) {
    var dx = Math.floor(x / CELL5C) - z.st.x, dy = Math.floor(y / CELL5C) - z.st.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) puzzleMove5c(dx > 0 ? 'R' : dx < 0 ? 'L' : dy > 0 ? 'D' : 'U');
  });
}

function puzzleApply5c(mv) {
  var z = pz5c, pack = PACKS5C[z.pack], room = pack.rooms[z.idx];
  var nx = pack.step(room, z.st, mv);
  if (!nx) { z.msg = 'Bump! You can not go that way.'; z.hint = ''; puzzleRefresh5c(); return; }
  z.hist.push(JSON.stringify(z.st));
  z.st = nx; z.moves += 1; z.hint = ''; z.msg = '';
  beep(500, 0.04);
  if (pack.won(room, z.st)) puzzleSolved5c();
  else puzzleRefresh5c();
}

// Redraws just the picture and the words (so the buttons stay where they are).
function puzzleRefresh5c() {
  var z = pz5c, pack = PACKS5C[z.pack], room = pack.rooms[z.idx];
  var cv = document.getElementById('pz5ccv'), msg = document.getElementById('pz5cmsg');
  if (!cv || !msg) { puzzleDraw5c(); return; }
  pack.draw(cv.getContext('2d'), room, z.st, puzzleCols5c(room), room.map.length, z.hint);
  msg.textContent = z.msg || pack.help;
}

function puzzleMove5c(d) { if (pz5c && !pz5c.solved && PACKS5C[pz5c.pack].moves) puzzleApply5c(d); }

function puzzleTap5c(cx, cy) {
  var z = pz5c;
  if (!z || z.solved) return;
  var room = PACKS5C[z.pack].rooms[z.idx], list = mirrorList5c(room);
  for (var i = 0; i < list.length; i++) if (list[i].x === cx && list[i].y === cy) { puzzleApply5c('m' + i); return; }
}

// Put the room back the way it started.
function puzzleReset5c() {
  var z = pz5c, pack = PACKS5C[z.pack];
  z.st = pack.start(pack.rooms[z.idx]); z.hist = []; z.moves = 0; z.hint = ''; z.msg = 'Fresh start!';
  puzzleRefresh5c();
}

function puzzleUndo5c() {
  var z = pz5c;
  if (!z.hist.length) { z.msg = 'Nothing to undo yet.'; puzzleRefresh5c(); return; }
  z.st = JSON.parse(z.hist.pop()); z.moves = Math.max(0, z.moves - 1); z.hint = ''; z.msg = '';
  puzzleRefresh5c();
}

// Works out the next step and shows it with a ring. If the room is stuck, it says to press Reset.
function puzzleHint5c() {
  var z = pz5c, pack = PACKS5C[z.pack], room = pack.rooms[z.idx];
  var path = solve5c(pack, room, z.st);
  if (!path) { z.hint = ''; z.msg = 'This one is stuck. Press Reset and try again!'; }
  else if (!path.length) { z.hint = ''; z.msg = 'You are there!'; }
  else {
    z.hint = path[0];
    z.msg = pack.moves ? 'Try going ' + MOVENAME5C[path[0]] + '. Then press Hint again.' : 'Turn the mirror with the ring.';
  }
  puzzleRefresh5c();
}

function puzzleSolved5c() {
  var z = pz5c, m = m5c(), first = !m.pz[z.pack][z.idx];
  z.solved = true;
  m.pz[z.pack][z.idx] = 1;
  if (first) { p.coins += 5; toast('Room solved! 5 coins.'); }
  if (m.pz.door.some(Boolean) && m.pz.mirror.some(Boolean) && m.pz.ice.some(Boolean)) award('puzzler5c');
  if (m.pz.door.every(Boolean) && m.pz.mirror.every(Boolean) && m.pz.ice.every(Boolean)) award('puzzmaster5c');
  saveMeta();
  beep(880, 0.15);
  puzzleDraw5c();
}

// Arrow keys and WASD walk in the door and ice rooms.
window.addEventListener('keydown', function (e) {
  if (!pz5c || !document.getElementById('pz5ccv') || screenEl.className === 'hidden') return;
  var d = { ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R' }[e.code];
  if (!d) return;
  e.preventDefault();
  puzzleMove5c(d);
}, true);

// The list of rooms in a pack, with ticks for the ones you have solved.
function packScreen5c(packId) {
  var pack = PACKS5C[packId], done = m5c().pz[packId];
  var btns = pack.rooms.map(function (room, i) {
    return button((i + 1) + (done[i] ? ' (done)' : ''), 'pick' + (done[i] ? ' on' : ''), function () { puzzleScreen5c(packId, i); });
  });
  var count = done.filter(Boolean).length;
  page5c(pack.name, [el('p', pack.help), el('p', 'Solved: ' + count + ' of ' + pack.rooms.length + '. There is a Reset, Undo and Hint button in every room.'), row(btns)], [backBtn5c('Back to the hall')]);
}

// The rooms (found with the solver, so every one can be won).
DOORROOMS5C.push({ map: ["#########", "#@.r.R.E#", "#########"], open: [] });
DOORROOMS5C.push({ map: ["#########", "#@.r..R.#", "#.#####B#", "#.b.#..E#", "#########"], open: [] });
DOORROOMS5C.push({ map: ["#########", "#.....R.#", "#E#.#.#@#", "##.r..###", "#########"], open: ["R"] });
DOORROOMS5C.push({ map: ["#########", "#.r##R.E#", "#..##.#.#", "#@...R###", "#########"], open: [] });
DOORROOMS5C.push({ map: ["#########", "##...#Rb#", "##r#B.#@#", "#ER.#...#", "#########"], open: ["R", "B"] });
DOORROOMS5C.push({ map: ["#########", "#B..@r.##", "#.##.#..#", "#RE#.#b.#", "#########"], open: [] });
DOORROOMS5C.push({ map: ["#########", "##.RE#Br#", "#@..#bBR#", "###...###", "#########"], open: ["B"] });
DOORROOMS5C.push({ map: ["#########", "#GEg#...#", "##B##.#R#", "#.@rG.#b#", "#########"], open: ["R", "G"] });
ICEROOMS5C.push({ map: ["########", "#..sE#.#", "#..#...#", "#...#.@#", "#..#.#.#", "########"] });
ICEROOMS5C.push({ map: ["########", "#.#....#", "#@...#.#", "##..##.#", "###..E.#", "########"] });
ICEROOMS5C.push({ map: ["########", "#......#", "#.s.E.##", "##...###", "#@..#..#", "########"] });
ICEROOMS5C.push({ map: ["########", "#..#...#", "#.#....#", "#...#.@#", "#.E#.#.#", "########"] });
ICEROOMS5C.push({ map: ["########", "##@#...#", "#....#.#", "#..E#..#", "##....##", "########"] });
MIRRORROOMS5C.push({ map: ["..x.T.#.", "y.......", "...>\\...", ".......#", "./......"] });
MIRRORROOMS5C.push({ map: [".y#.....", "v.......", ".y...T..", "/....\\..", "../....."] });
MIRRORROOMS5C.push({ map: ["........", "........", "....y...", "y..\\T/..", ".../...<"] });
MIRRORROOMS5C.push({ map: ["..\\T....", ".......x", "....#...", "...>/y..", ".././..."] });
MIRRORROOMS5C.push({ map: ["\\..T.y..", ".\\#.....", "..x.....", "/....../", "..\\....^"] });

// ---------- 59: the obstacle course (against the clock) ----------

var GATES5C = [[130, 380], [250, 185], [390, 380], [530, 120], [660, 380], [705, 110]];
var MOVERS5C = [
  { cx: 195, cy: 250, ax: 0, ay: 120, sp: 1.7, ph: 0 },
  { cx: 320, cy: 250, ax: 100, ay: 0, sp: 2.0, ph: 1 },
  { cx: 460, cy: 250, ax: 0, ay: 120, sp: 1.9, ph: 2 },
  { cx: 595, cy: 250, ax: 80, ay: 80, sp: 1.6, ph: 0.5 },
  { cx: 690, cy: 250, ax: 0, ay: 110, sp: 2.3, ph: 3 }
];

// Where is a moving log right now?
function moverAt5c(m) {
  return { x: m.cx + m.ax * Math.sin(clock * m.sp + m.ph), y: m.cy + m.ay * Math.sin(clock * m.sp + m.ph) };
}

var COURSE5C = place5c({
  id: 'course5c', key: 'course', name: 'Obstacle course', ground: '#d9e8a8',
  story: 'Run through the six gates in order before the clock runs out. Rolling logs sweep across the track. If one bonks you, you go back to the last gate and lose two seconds. No hearts are lost.',
  again5c: function () { startRun5c(COURSE5C); },
  setup: function () { this.at = 0; this.time = 34; this.bonks = 0; this.over = false; this.safe = 0; this.start = [70, 420]; p.x = 70; p.y = 420; },
  tick: function (dt) {
    var pl = this;
    if (pl.over) return true;
    pl.time -= dt; pl.safe = Math.max(0, pl.safe - dt);
    var g = GATES5C[pl.at];
    if (dist(p, { x: g[0], y: g[1] }) < 30) {
      pl.at += 1; beep(700, 0.1);
      if (pl.at >= GATES5C.length) { courseDone5c(true); return true; }
      toast('Gate ' + pl.at + '!');
    }
    if (pl.safe <= 0) {
      for (var i = 0; i < MOVERS5C.length; i++) {
        var q = moverAt5c(MOVERS5C[i]);
        if (dist(p, q) < 32) {
          var back = pl.at > 0 ? GATES5C[pl.at - 1] : pl.start;
          p.x = back[0]; p.y = back[1]; pl.time -= 2; pl.bonks += 1; pl.safe = 1;
          toast('Bonk! Back to the last gate.');
          break;
        }
      }
    }
    if (pl.time <= 0) courseDone5c(false);
    return true;
  },
  lost5c: function () { courseDone5c(false); },
  draw: function (c) {
    var pl = this;
    c.fillStyle = 'rgba(0,0,0,0.07)';
    for (var i = 0; i < 8; i++) c.fillRect(i * 100, 0, 50, H);
    GATES5C.forEach(function (g, i) {
      var now = i === pl.at, done = i < pl.at;
      c.strokeStyle = done ? '#3fae5f' : now ? '#ffd84a' : '#8a8478'; c.lineWidth = now ? 6 : 4;
      c.beginPath(); c.arc(g[0], g[1], now ? 26 + 2 * Math.sin(clock * 6) : 24, 0, 7); c.stroke();
      c.fillStyle = done ? '#3fae5f' : '#5a566e'; c.font = 'bold 18px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText(String(i + 1), g[0], g[1] + 6);
    });
    c.textAlign = 'left';
    MOVERS5C.forEach(function (m) {
      var q = moverAt5c(m);
      c.fillStyle = '#c9853f'; c.beginPath(); c.arc(q.x, q.y, 20, 0, 7); c.fill();
      c.strokeStyle = '#6b4a2b'; c.lineWidth = 3; c.stroke();
      c.fillStyle = '#222'; c.fillRect(q.x - 8, q.y - 5, 4, 4); c.fillRect(q.x + 4, q.y - 5, 4, 4);
    });
  },
  things: function (c) { note5c(c, this, 'Gate ' + Math.min(GATES5C.length, this.at + 1) + ' of ' + GATES5C.length + '   Time: ' + Math.max(0, Math.ceil(this.time))); }
});

function courseDone5c(won) {
  var pl = place;
  if (pl.over) return;
  pl.over = true;
  var left = Math.max(0, Math.round(pl.time));
  var stars = won ? (left >= 16 ? 3 : left >= 8 ? 2 : 1) : 0;
  var m = m5c();
  if (won && left > m.best.course) m.best.course = left;
  finish5c({ key: 'course', title: won ? 'You made it!' : 'Out of time!', won: won, stars: stars, coins: won ? 8 + 4 * stars : 2, retry: pl.again5c,
    lines: [won ? 'All ' + GATES5C.length + ' gates with ' + left + ' seconds to spare. Bonks: ' + pl.bonks + '.' : 'You got through ' + pl.at + ' of ' + GATES5C.length + ' gates. So close!'] });
}

// ---------- 60: coin dash ----------

// Three ways to lay out 24 coins. The dash cycles through them, so there is no luck in it.
function dashCoins5c(n) {
  var list = [], i, j;
  if (n === 0) {
    [[70, 6], [130, 8], [190, 10]].forEach(function (r) {
      for (i = 0; i < r[1]; i++) list.push({ x: 400 + Math.cos(i / r[1] * 6.283) * r[0] * 1.5, y: 250 + Math.sin(i / r[1] * 6.283) * r[0] * 1.1 });
    });
  } else if (n === 1) {
    for (j = 0; j < 4; j++) for (i = 0; i < 6; i++) list.push({ x: 150 + i * 100 + (j % 2) * 20, y: 90 + j * 105 });
  } else {
    [250, 550].forEach(function (cx) { for (i = 0; i < 12; i++) list.push({ x: cx + Math.cos(i / 12 * 6.283) * 110, y: 250 + Math.sin(i / 12 * 6.283) * 130 }); });
  }
  return list.map(function (q) { return { x: Math.round(Math.max(40, Math.min(W - 40, q.x))), y: Math.round(Math.max(60, Math.min(H - 60, q.y))) }; });
}

var DASH5C = place5c({
  id: 'dash5c', key: 'dash', name: 'Coin dash', ground: '#f4e7b4',
  story: 'Twenty-four coins are lying about. Grab every one before the clock runs out. They are yours to keep!',
  again5c: function () { startRun5c(DASH5C, { mut: true }); },
  setup: function () {
    var m = m5c(); this.layout = m.dashN % 3; m.dashN += 1;
    this.coins = dashCoins5c(this.layout); this.total = this.coins.length; this.time = 34; this.got = 0; this.over = false;
    p.x = 400; p.y = 250;
  },
  tick: function (dt) {
    var pl = this;
    if (pl.over) return true;
    pl.time -= dt;
    var reach = run5c && run5c.mut.coins ? 32 : 24;
    pl.coins = pl.coins.filter(function (q) {
      if (dist(p, q) > reach) return true;
      pl.got += 1; beep(600 + pl.got * 12, 0.04);
      return false;
    });
    if (!pl.coins.length) dashDone5c(true);
    else if (pl.time <= 0) dashDone5c(false);
    return true;
  },
  lost5c: function () { dashDone5c(false); },
  draw: function (c) {
    var big = run5c && run5c.mut.coins;
    this.coins.forEach(function (q) {
      var r = big ? 13 : 9, bob = Math.sin(clock * 5 + q.x) * 2;
      c.fillStyle = '#f2c230'; c.beginPath(); c.arc(q.x, q.y + bob, r, 0, 7); c.fill();
      c.strokeStyle = '#b8860b'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#fff3b0'; c.fillRect(q.x - 1, q.y + bob - r * 0.5, 2, r);
    });
  },
  things: function (c) { note5c(c, this, 'Coins: ' + this.got + ' of ' + this.total + '   Time: ' + Math.max(0, Math.ceil(this.time))); }
});

function dashDone5c(won) {
  var pl = place;
  if (pl.over) return;
  pl.over = true;
  var left = Math.max(0, Math.round(pl.time)), got = pl.got;
  var stars = won ? (left >= 8 ? 3 : 2) : got >= 18 ? 1 : 0;
  var m = m5c();
  if (got > m.best.dash) m.best.dash = got;
  var prize = got + (run5c && run5c.mut.coins ? got : 0);
  finish5c({ key: 'dash', title: won ? 'Every coin!' : 'Time is up!', won: won, stars: stars, coins: prize, retry: pl.again5c,
    lines: [won ? 'You grabbed all ' + pl.total + ' coins with ' + left + ' seconds left.' : 'You grabbed ' + got + ' of ' + pl.total + ' coins.', 'Your best is ' + m.best.dash + ' coins.'] });
}

// ---------- 61: storm dodge ----------

var STORM_SECS5C = 60;

var STORM5C = place5c({
  id: 'storm5c', key: 'storm', name: 'Storm dodge', ground: '#8fa0b8', lightText: true,
  story: 'A big storm! Lightning strikes the ground. A red ring shows where the next bolt will land. Keep out of the rings for 60 seconds. You can roll through a bolt too.',
  again5c: function () { startRun5c(STORM5C, { mut: true }); },
  setup: function () { this.time = STORM_SECS5C; this.zaps = []; this.next = 1.5; this.over = false; this.flash = 0; },
  tick: function (dt) {
    var pl = this;
    if (pl.over) return true;
    pl.time -= dt; pl.flash = Math.max(0, pl.flash - dt);
    pl.next -= dt;
    var elapsed = STORM_SECS5C - pl.time;
    if (STORM5C_RATE > 0 && pl.next <= 0) {
      pl.next = Math.max(0.5, 1.5 - elapsed * 0.014) / STORM5C_RATE;
      var near = Math.random() < 0.65, a = Math.random() * 6.283, d = 20 + Math.random() * 120;
      var x = near ? p.x + Math.cos(a) * d : 60 + Math.random() * (W - 120), y = near ? p.y + Math.sin(a) * d : 70 + Math.random() * (H - 140);
      pl.zaps.push({ x: Math.max(40, Math.min(W - 40, x)), y: Math.max(60, Math.min(H - 60, y)), t: 1.0, done: 0 });
    }
    pl.zaps.forEach(function (z) {
      if (z.t > 0) {
        z.t -= dt;
        if (z.t <= 0) {
          z.done = 0.3; pl.flash = 0.12; shake = 0.15; beep(150, 0.15);
          if (dist(p, z) < 48) hurtHero(1);
        }
      } else z.done -= dt;
    });
    pl.zaps = pl.zaps.filter(function (z) { return z.t > 0 || z.done > 0; });
    if (pl.time <= 0) stormDone5c(true);
    return true;
  },
  lost5c: function () { stormDone5c(false); },
  draw: function (c) {
    this.zaps.forEach(function (z) {
      if (z.t > 0) {
        c.strokeStyle = 'rgba(255,60,40,0.9)'; c.lineWidth = 4; c.fillStyle = 'rgba(255,200,60,' + (0.15 + 0.2 * (1 - z.t)) + ')';
        c.beginPath(); c.arc(z.x, z.y, 48 * (0.6 + 0.4 * (1 - z.t)), 0, 7); c.fill(); c.stroke();
      } else {
        c.strokeStyle = '#fff8a0'; c.lineWidth = 6; c.beginPath(); c.moveTo(z.x - 18, 0); c.lineTo(z.x + 10, z.y * 0.4); c.lineTo(z.x - 12, z.y * 0.7); c.lineTo(z.x, z.y); c.stroke();
        c.fillStyle = 'rgba(255,255,200,0.6)'; c.beginPath(); c.arc(z.x, z.y, 40, 0, 7); c.fill();
      }
    });
  },
  top5c: function (c) {
    c.fillStyle = 'rgba(20,30,60,0.22)'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(200,220,255,0.35)'; c.lineWidth = 1;
    for (var i = 0; i < 40; i++) { var x = (i * 53 + clock * 160) % W, y = (i * 97 + clock * 420) % H; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 14); c.stroke(); }
    if (this.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + this.flash * 3 + ')'; c.fillRect(0, 0, W, H); }
  },
  things: function (c) { note5c(c, this, 'Dodge the lightning!   Time left: ' + Math.max(0, Math.ceil(this.time))); }
});

function stormDone5c(won) {
  var pl = place;
  if (pl.over) return;
  pl.over = true;
  var hits = run5c ? run5c.hits : 0, survived = Math.round(STORM_SECS5C - Math.max(0, pl.time));
  var stars = won ? (hits === 0 ? 3 : hits <= 2 ? 2 : 1) : 0;
  var m = m5c();
  if (survived > m.best.storm) m.best.storm = survived;
  if (won) award('storm5c');
  finish5c({ key: 'storm', title: won ? 'The storm is over!' : 'The storm got you!', won: won, stars: stars, coins: won ? 10 + 5 * stars : 2, retry: pl.again5c,
    lines: [won ? 'You dodged the lightning for the whole minute. Hits: ' + hits + '.' : 'You lasted ' + survived + ' seconds. Your best is ' + m.best.storm + '.'] });
}

// ---------- 62: peaceful meadow (sleep, taming and friends only) ----------

// A lullaby. Press the Talk key (E) next to a monster and it falls asleep.
function lullaby5c() {
  var pl = place;
  if (!pl || !pl.peace5c || pl.over) return;
  if (pl.sing > 0) return;
  var best = null;
  monsters.forEach(function (m) { if (!m.sleep5c && dist(m, p) < 150 && (!best || dist(m, p) < dist(best, p))) best = m; });
  pl.sing = 0.6;
  if (!best) { toast('Get closer to a monster, then sing with the Talk key.'); return; }
  best.sleep5c = true; best.frozen = 99999; best.dmg = 0;
  for (var i = 0; i < 4; i++) effects.push({ type: 'bit', x: best.x, y: best.y - 10, vx: (i - 1.5) * 30, vy: -50, life: 0.6, color: '#bfe0ff' });
  beep(400, 0.2);
  toast('Zzz... it fell asleep.');
}

var PEACE5C = place5c({
  id: 'peace5c', key: 'peace', name: 'Peaceful meadow', ground: '#cfeeb8', peace5c: true,
  story: 'Five grumpy monsters wander about. Nobody gets hurt here! Weapons are asleep. Stand near a monster and press the Talk key (E) to sing it a lullaby. A treat (the Treat key) makes a monster your friend too. Put them all to sleep!',
  again5c: function () { startRun5c(PEACE5C); },
  setup: function () { this.seen = 0; this.sing = 0; this.over = false; this.told = false; this.winT = 0; },
  begin: function () { queue = ['small', 'small', 'mid', 'small', 'mid']; spawnTimer = 0.5; },
  tick: function (dt) {
    var pl = this;
    if (pl.over) return true;
    pl.sing = Math.max(0, pl.sing - dt);
    monsters.forEach(function (m) { if (!m.p5c) { m.p5c = true; m.dmg = Math.min(m.dmg, 1); pl.seen += 1; } });
    if (pl.seen >= 5 && !queue.length && monsters.every(function (m) { return m.sleep5c; })) {
      p.dancing = true; pl.winT += dt;
      if (pl.winT > 1.2) { p.dancing = false; peaceDone5c(); }
    }
    return true;
  },
  lost5c: function () {
    var pl = place;
    if (pl.over) return;
    pl.over = true;
    finish5c({ key: 'peace', title: 'Good try!', won: false, stars: 0, retry: pl.again5c, lines: ['The grumpy monsters bumped you. Sing to them from a bit further away, and keep moving.'] });
  },
  top5c: function (c) {
    monsters.forEach(function (m) {
      if (!m.sleep5c) return;
      c.fillStyle = '#e8f4ff'; c.font = 'bold 18px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText('z', m.x + m.r * 0.6, m.y - m.r - 4 - Math.sin(clock * 3) * 3);
      c.font = 'bold 13px Trebuchet MS, sans-serif'; c.fillText('z', m.x + m.r * 0.6 + 12, m.y - m.r - 16);
    });
    c.textAlign = 'left';
  },
  things: function (c) {
    var asleep = monsters.filter(function (m) { return m.sleep5c; }).length;
    note5c(c, this, 'Sing with E near a monster.   Asleep: ' + asleep + ' of ' + Math.max(this.seen, monsters.length));
  }
});

function peaceDone5c() {
  var pl = place;
  pl.over = true;
  var hits = run5c ? run5c.hits : 0;
  var stars = hits === 0 ? 3 : hits <= 2 ? 2 : 1;
  award('peaceful5c');
  diary('Sang every monster to sleep in the Peaceful meadow.');
  finish5c({ key: 'peace', title: 'A peaceful win!', won: true, stars: stars, coins: 10, retry: pl.again5c,
    lines: ['Every monster is fast asleep, and nobody was hurt. Hits taken: ' + hits + '.'] });
}

// Nothing can be hurt in the peaceful meadow, so the old hit does a friendly nudge only.
// (This is also where the other hit rules live: a boss shield, combo trials, mastery and upgrade cards.)
var oldHurtMonster5c = hurtMonster;
hurtMonster = function (m, amount, push) {
  if (place && place.peace5c) {
    if (!place.told) { place.told = true; toast('Be kind! Sing a lullaby with the Talk key (E).'); }
    return;
  }
  if (place && place.sel && place.shieldT > 0 && m === place.boss) return;
  var mul = 1;
  if (run5c && run5c.up.strong) mul += 0.2 * run5c.up.strong;
  if (place && place.combo5c && monsters.indexOf(m) >= 0) comboEvent5c('hit');
  if (push && p && p.weapon && !inCamp) push = push * (1 + 0.1 * wStars5c(p.weapon));
  oldHurtMonster5c(m, mul === 1 ? amount : Math.max(amount, Math.round(amount * mul)), push);
};

// ---------- 70: the challenge ladder (20 small challenges in a row) ----------

var LADDER_TOP5C = 20;

// What rung number i (1 to 20) asks of you.
function rungDef5c(i) {
  var t = i % 4, n;
  if (i === LADDER_TOP5C) return { type: 'boss', text: 'Beat the mini boss and its friends!' };
  if (t === 1) { n = 3 + Math.floor(i / 2); return { type: 'beat', n: n, text: 'Beat ' + n + ' monsters.' }; }
  if (t === 2) { n = 10 + i; return { type: 'survive', secs: n, text: 'Stay safe for ' + n + ' seconds.' }; }
  if (t === 3) { n = 5 + Math.floor(i / 3); return { type: 'coins', n: n, text: 'Grab ' + n + ' coins in 20 seconds.' }; }
  n = 3 + Math.floor(i / 4);
  return { type: 'clean', n: n, text: 'Beat ' + n + ' monsters without one hit.' };
}

var LADDER5C = place5c({
  id: 'ladder5c', key: 'ladder', name: 'Challenge ladder', ground: '#e4d7f2',
  story: 'Twenty small challenges, one after another. Each one is a little harder. If you stop, you can carry on from the same rung next time.',
  again5c: function () { startLadder5c(m5c().ladder); },
  setup: function () { this.rung = 1; this.over = false; this.rest = 1.0; this.phase = 'rest'; this.hitsAtStart = 0; },
  begin: function () { toast('Climb the ladder!'); },
  tick: ladderTick5c,
  lost5c: function () { ladderOver5c(false); },
  draw: function (c) {
    c.fillStyle = 'rgba(255,255,255,0.35)';
    for (var i = 0; i < 7; i++) { c.beginPath(); c.arc((i * 131 + 40) % W, (i * 83 + 60) % H, 24, 0, 7); c.fill(); }
  },
  things: function (c) {
    var d = rungDef5c(this.rung);
    var extra = d.type === 'survive' ? '   Time: ' + Math.max(0, Math.ceil(this.timeLeft || 0)) : d.type === 'coins' ? '   Time: ' + Math.max(0, Math.ceil(this.timeLeft || 0)) : '';
    note5c(c, this, 'Rung ' + this.rung + ' of ' + LADDER_TOP5C + ': ' + d.text + extra);
  }
});

// Start from rung "done + 1" (done is how many rungs you finished before).
function startLadder5c(done) {
  startRun5c(LADDER5C, { mut: false });
  LADDER5C.rung = Math.min(LADDER_TOP5C, (done || 0) + 1);
  LADDER5C.phase = 'rest'; LADDER5C.rest = 0.8;
}

// Sets up one rung: monsters, coins or a timer.
function beginRung5c(pl) {
  var d = rungDef5c(pl.rung), kinds = arenaKinds(1 + Math.floor(pl.rung / 4)), i;
  queue = []; monsters.length = 0; pickups = pickups.filter(function (q) { return q.type !== 'coin'; });
  pl.hitsAtStart = run5c.hits; pl.spawnT = 1; pl.timeLeft = 0;
  if (d.type === 'beat' || d.type === 'clean') for (i = 0; i < d.n; i++) queue.push(kinds[i % kinds.length]);
  if (d.type === 'boss') { queue = ['small', 'small', 'mid', 'small']; queue.unshift('mini'); }
  if (d.type === 'survive') pl.timeLeft = d.secs;
  if (d.type === 'coins') {
    pl.timeLeft = 20;
    for (i = 0; i < d.n; i++) { var a = i / d.n * 6.283; pickups.push({ type: 'coin', x: 400 + Math.cos(a) * 200, y: 250 + Math.sin(a) * 140 }); }
  }
  toast('Rung ' + pl.rung + ': ' + d.text);
  pl.phase = 'fight';
}

function ladderTick5c(dt) {
  var pl = this;
  if (pl.over) return true;
  if (pl.phase === 'rest') {
    pl.rest -= dt;
    if (pl.rest <= 0) beginRung5c(pl);
    return true;
  }
  var d = rungDef5c(pl.rung), done = false;
  if (d.type === 'beat' || d.type === 'boss') done = !queue.length && !monsters.length;
  if (d.type === 'clean') {
    if (run5c.hits > pl.hitsAtStart) { toast('A hit! Try this rung again.'); beginRung5c(pl); return true; }
    done = !queue.length && !monsters.length;
  }
  if (d.type === 'survive') {
    pl.timeLeft -= dt;
    pl.spawnT -= dt;
    if (pl.spawnT <= 0 && monsters.length < 3 + Math.floor(pl.rung / 8)) { pl.spawnT = 2.2; spawn(pl.rung > 10 ? 'mid' : 'small'); }
    if (pl.timeLeft <= 0) { monsters.length = 0; done = true; }
  }
  if (d.type === 'coins') {
    pl.timeLeft -= dt;
    var left = pickups.filter(function (q) { return q.type === 'coin'; }).length;
    if (!left) done = true;
    else if (pl.timeLeft <= 0) { toast('Out of time. Try this rung again.'); beginRung5c(pl); return true; }
  }
  if (done) rungDone5c(pl);
  return true;
}

function rungDone5c(pl) {
  var m = m5c();
  if (pl.rung > m.ladder) m.ladder = pl.rung;
  saveMeta();
  if (p.hp < p.maxHp) p.hp += 1;
  run5c.lastHp = p.hp;
  if (pl.rung >= LADDER_TOP5C) { ladderOver5c(true); return; }
  toast('Rung ' + pl.rung + ' done!');
  pl.rung += 1; pl.phase = 'rest'; pl.rest = 1.0;
}

function ladderOver5c(won) {
  var pl = place;
  if (pl.over) return;
  pl.over = true;
  var m = m5c(), hits = run5c ? run5c.hits : 0;
  var stars = won ? (hits <= 3 ? 3 : hits <= 8 ? 2 : 1) : (m.ladder >= 10 ? 1 : 0);
  if (won) { m.ladder = LADDER_TOP5C; award('ladder5c'); diary('Climbed the whole challenge ladder.'); }
  finish5c({ key: 'ladder', title: won ? 'You reached the top!' : 'Good try!', won: won, stars: stars, coins: won ? 40 : 3, retry: function () { startLadder5c(won ? 0 : m5c().ladder); },
    lines: [won ? 'All twenty rungs! Hits taken: ' + hits + '.' : 'You have finished ' + m.ladder + ' rungs. Next time you start on rung ' + Math.min(LADDER_TOP5C, m.ladder + 1) + '.'] });
}

function ladderScreen5c() {
  var m = m5c(), done = m.ladder;
  var lines = [el('p', 'Twenty small challenges in a row. Rungs finished: ' + done + ' of ' + LADDER_TOP5C + '.')];
  var btns = [];
  if (done > 0 && done < LADDER_TOP5C) btns.push(button('Carry on at rung ' + (done + 1), 'big', function () { startLadder5c(done); }));
  btns.push(button(done > 0 ? 'Start again at rung 1' : 'Start climbing', done > 0 && done < LADDER_TOP5C ? '' : 'big', function () { startLadder5c(0); }));
  btns.push(backBtn5c());
  page5c('Challenge ladder', lines, btns);
}

// ---------- 63, 64, 65: weapon mastery, mastery rewards and power mastery ----------
// Weapons already have 4 levels (stuff.js). Mastery is a second ladder on top: every monster you beat with a
// weapon counts, and you earn up to 5 mastery stars for it. Each star makes that weapon hit a little harder.
// Powers do the same with the number of times you use them: each star makes the power ready a bit sooner.
// Three stars earn a title and a weapon skin.

var WMASTER5C = [15, 40, 80, 150, 250];    // monsters beaten with a weapon for 1 to 5 stars
var PMASTER5C = [8, 20, 40, 80, 140];      // times a power is used for 1 to 5 stars

function starsFrom5c(list, n) {
  var s = 0;
  list.forEach(function (need, i) { if (n >= need) s = i + 1; });
  return s;
}

function wStars5c(id) { var r = p5c(); return r ? starsFrom5c(WMASTER5C, r.wm[id] || 0) : 0; }
function pStars5c(id) { var r = p5c(); return r ? starsFrom5c(PMASTER5C, r.pm[id] || 0) : 0; }

// The best star count of any weapon or any power.
function bestStars5c(map, fn) {
  var best = 0;
  if (!p) return 0;
  for (var id in map) best = Math.max(best, fn(id));
  return best;
}

// A monster was beaten: the weapon in your hand gets a point.
function masteryBeat5c() {
  if (!p || inCamp || !p.weapon) return;
  var r = p5c(), id = p.weapon, before = wStars5c(id);
  r.wm[id] = (r.wm[id] || 0) + 1;
  var after = wStars5c(id);
  if (after > before) {
    toast((WEAPONS[id] ? WEAPONS[id].name : 'Weapon') + ' mastery: ' + after + ' star' + (after > 1 ? 's' : '') + '!');
    if (after >= 3) award('wmaster5c');
  }
}

// A power was used.
function powerUsed5c(id) {
  var r = p5c(), before = pStars5c(id);
  r.pm[id] = (r.pm[id] || 0) + 1;
  var after = pStars5c(id);
  if (after > before) {
    toast(powerName(id) + ' mastery: ' + after + ' star' + (after > 1 ? 's' : '') + '!');
    if (after >= 3) award('pmaster5c');
  }
}

// Using a power: counts for mastery, comes back sooner, and some challenges say no.
var oldUsePower5c = usePower;
usePower = function (i) {
  var id = p && p.powers ? p.powers[i] : null;
  if (place && place.dare === 'nopower' && playing && id) { toast('Dare: no powers!'); return; }
  var was = id && p.cool ? p.cool[id] : 0;
  oldUsePower5c(i);
  if (id && p.cool && !(was > 0) && p.cool[id] > 0) {
    powerUsed5c(id);
    var st = pStars5c(id);
    if (st > 0) p.cool[id] *= 1 - 0.04 * st;
    if (place && place.combo5c) comboEvent5c('power');
  }
};

// No rolling in the "no rolling" dare.
var oldRoll5c = roll;
roll = function () {
  if (place && place.dare === 'noroll') { toast('Dare: no rolling!'); return; }
  oldRoll5c();
};

// The Talk key is the lullaby in the Peaceful meadow.
var oldExtraKey5c = extraKey;
extraKey = function (code) {
  if (place && place.peace5c && code === 'KeyE') { if (playing) lullaby5c(); return; }
  oldExtraKey5c(code);
};

// Titles and skins for mastery (the old lists are in round4a.js and round3b.js).
TITLES4.push({ name: 'Weapon Master', ok: function () { return bestStars5c(WEAPONS, wStars5c) >= 3; } });
TITLES4.push({ name: 'Power Master', ok: function () { return bestStars5c(POWERS, pStars5c) >= 3; } });
TITLES4.push({ name: 'Master of Masters', ok: function () { return bestStars5c(WEAPONS, wStars5c) >= 5 && bestStars5c(POWERS, pStars5c) >= 5; } });
WSKINS.push({ id: 'master5c', name: 'Master blue', badge: 'wmaster5c', colour: '#4a90ff', glow: '#cfe6ff' });
WSKINS.push({ id: 'arcane5c', name: 'Arcane purple', badge: 'pmaster5c', colour: '#b565c9', glow: '#f0d0ff' });

function starShape5c(c, x, y, r, on) {
  c.fillStyle = on ? '#ffd84a' : 'rgba(255,255,255,0.25)';
  c.beginPath();
  for (var i = 0; i < 10; i++) {
    var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    if (i) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath(); c.fill();
}

var masteryTab5c = 0;

function masteryScreen5c(tab) {
  if (typeof tab === 'number') masteryTab5c = tab;
  var r = p5c(), isW = masteryTab5c === 0, map = isW ? r.wm : r.pm, needs = isW ? WMASTER5C : PMASTER5C;
  var ids = Object.keys(map).filter(function (id) { return map[id] > 0 && (isW ? WEAPONS[id] : POWERS[id]); });
  ids.sort(function (a, b) { return map[b] - map[a]; });
  ids = ids.slice(0, 6);
  if (isW && p.weapon && ids.indexOf(p.weapon) < 0 && WEAPONS[p.weapon]) ids.push(p.weapon);
  var cv = mk5b(520, Math.max(1, ids.length) * 36 + 6, 520), c = cv.getContext('2d');
  c.font = 'bold 15px Trebuchet MS, sans-serif';
  if (!ids.length) { c.fillStyle = '#fff'; c.fillText('Nothing yet. Beat monsters with a weapon, or use a power, to start.', 8, 24); }
  ids.forEach(function (id, i) {
    var n = map[id] || 0, st = starsFrom5c(needs, n), y = i * 36 + 20;
    c.fillStyle = '#fff'; c.textAlign = 'left';
    c.fillText((isW ? WEAPONS[id].name : powerName(id)).slice(0, 18), 8, y + 5);
    for (var k = 0; k < 5; k++) starShape5c(c, 210 + k * 30, y, 11, k < st);
    c.fillStyle = '#ccc'; c.font = '13px Trebuchet MS, sans-serif';
    var next = st < 5 ? needs[st] : 0;
    c.fillText(st < 5 ? n + ' of ' + next + ' for the next star' : 'Mastered! ' + n + ' ' + (isW ? 'beaten' : 'uses'), 370, y + 5);
    c.font = 'bold 15px Trebuchet MS, sans-serif';
  });
  var unlocked = [];
  if (META.badges.wmaster5c) unlocked.push('Weapon Master title and Master blue skin');
  if (META.badges.pmaster5c) unlocked.push('Power Master title and Arcane purple skin');
  page5c('Mastery', [
    row([button('Weapons', 'pick' + (isW ? ' on' : ''), function () { masteryScreen5c(0); }), button('Powers', 'pick' + (!isW ? ' on' : ''), function () { masteryScreen5c(1); })]),
    el('p', isW ? 'Every monster you beat with a weapon counts. Each star makes that weapon knock monsters back 10 percent more.' : 'Every time you use a power it counts. Each star makes the power ready 4 percent sooner.'),
    cv,
    el('p', 'Rewards at 3 stars: a title and a weapon skin (pick them in the forge and the hero page). ' + (unlocked.length ? 'You have: ' + unlocked.join(', ') + '.' : ''))
  ], [backBtn5c('Back to the hall')]);
}

// ---------- 66: the bounty board ----------

var BOUNTIES5C = [
  { id: 'b1', kind: 'small', n: 10, text: 'Beat 10 little monsters', coins: 12, gems: 0 },
  { id: 'b2', kind: 'mid', n: 6, text: 'Beat 6 middle monsters', coins: 16, gems: 0 },
  { id: 'b3', kind: 'big', n: 3, text: 'Beat 3 big monsters', coins: 20, gems: 1 },
  { id: 'b4', kind: 'archer', n: 4, text: 'Beat 4 archers', coins: 16, gems: 0 },
  { id: 'b5', kind: 'slime', n: 5, text: 'Beat 5 slimes', coins: 16, gems: 0 },
  { id: 'b6', kind: 'ghost', n: 4, text: 'Beat 4 ghosts', coins: 18, gems: 1 }
];

// A monster was beaten: every bounty for that kind that you took moves on one.
function bountyBeat5c(m) {
  if (!p || !m) return;
  var r = p5c();
  BOUNTIES5C.forEach(function (b) {
    if (b.kind === m.kind && typeof r.bnt.taken[b.id] === 'number' && r.bnt.taken[b.id] < b.n) r.bnt.taken[b.id] += 1;
  });
}

function bountyScreen5c() {
  var r = p5c();
  var rows = BOUNTIES5C.map(function (b) {
    var prog = r.bnt.taken[b.id], taken = typeof prog === 'number', ready = taken && prog >= b.n;
    var text = el('p', b.text + (taken ? ' (' + Math.min(prog, b.n) + ' of ' + b.n + ')' : '') + '. Prize: ' + b.coins + ' coins' + (b.gems ? ' and a gem' : '') + '.');
    text.style.margin = '0'; text.style.flex = '1'; text.style.textAlign = 'left';
    var act;
    if (ready) act = button('Claim!', 'big', function () { claimBounty5c(b); });
    else if (taken) act = button('Taken', 'pick on', function () {});
    else act = button('Take it', '', function () { r.bnt.taken[b.id] = 0; bountyScreen5c(); });
    var line = row([text, act]);
    line.style.flexWrap = 'nowrap'; line.style.alignItems = 'center';
    return line;
  });
  var done = 0;
  for (var k in r.bnt.done) done += r.bnt.done[k];
  page5c('Bounty board', [el('p', 'Take a bounty, then beat the monsters in any fight. Come back to claim the prize. Prizes claimed: ' + done + '.')].concat(rows), [backBtn5c('Back to the hall')]);
}

function claimBounty5c(b) {
  var r = p5c();
  if (typeof r.bnt.taken[b.id] !== 'number' || r.bnt.taken[b.id] < b.n) return;
  delete r.bnt.taken[b.id];
  r.bnt.done[b.id] = (r.bnt.done[b.id] || 0) + 1;
  p.coins += b.coins; p.gems += b.gems;
  award('bounty5c');
  toast('Bounty prize: ' + b.coins + ' coins!');
  bountyScreen5c();
}

// ---------- 67: combo trials ----------

var COMBOS5C = [
  { id: 'rollwhack', name: 'Roll and whack', text: 'Roll (Shift), then hit a dummy straight away.' },
  { id: 'triple', name: 'Triple whack', text: 'Hit the dummies three times in a row, quickly.' },
  { id: 'powerwhack', name: 'Power and whack', text: 'Use a power (a number key), then hit a dummy straight away.' }
];
var comboEv5c = [];    // what you did a moment ago: { t, n }

// Takes the newest event of a kind that is not too old. Gives true if there was one.
function comboTake5c(name, within) {
  for (var i = comboEv5c.length - 1; i >= 0; i--) {
    if (comboEv5c[i].n === name && clock - comboEv5c[i].t <= within) { comboEv5c.splice(i, 1); return true; }
  }
  return false;
}

// Something happened ("hit", "roll" or "power"). If it finishes the combo, it counts.
function comboEvent5c(name) {
  var pl = place;
  if (!pl || !pl.combo5c || pl.over) return;
  if (name === 'hit') {
    var last = comboEv5c.filter(function (e) { return e.n === 'hit'; }).pop();
    if (last && clock - last.t < 0.12) return;    // one swing that hit two dummies is one hit
  }
  comboEv5c.push({ t: clock, n: name });
  comboEv5c = comboEv5c.filter(function (e) { return clock - e.t < 3; });
  if (name !== 'hit') return;
  var ok = false;
  if (pl.trial === 'rollwhack') ok = comboTake5c('roll', 1.3);
  if (pl.trial === 'powerwhack') ok = comboTake5c('power', 1.5);
  if (pl.trial === 'triple') {
    var hits = comboEv5c.filter(function (e) { return e.n === 'hit' && clock - e.t <= 1.6; });
    if (hits.length >= 3) { ok = true; comboEv5c = comboEv5c.filter(function (e) { return e.n !== 'hit'; }); }
  }
  if (!ok) return;
  pl.got += 1; beep(880, 0.12);
  toast('Combo! ' + pl.got + ' of ' + pl.need);
  if (pl.got >= pl.need) comboDone5c(pl);
}

function startCombo5c(id) {
  var def = hit5c(COMBOS5C, id);
  var pl = place5c({
    id: 'combo5c', key: 'combo', name: 'Combo trial: ' + def.name, ground: '#e8dcc0', combo5c: true, trial: id, need: 3,
    story: 'Two training dummies stand here. ' + def.text + ' Do it three times to pass. Dummies never hit back.',
    again5c: function () { startCombo5c(id); },
    setup: function () { this.got = 0; this.over = false; this.wasRoll = false; comboEv5c = []; },
    begin: function () { spawn('dummy', 280, 250); spawn('dummy', 520, 250); },
    tick: function () {
      var pl2 = this;
      if (pl2.over) return true;
      if (p.roll > 0 && !pl2.wasRoll) comboEvent5c('roll');
      pl2.wasRoll = p.roll > 0;
      if (monsters.length < 2) spawn('dummy', 280 + monsters.length * 240, 250);
      return true;
    },
    lost5c: function () { p.hp = p.maxHp; backToPlay(); },
    things: function (c) { note5c(c, this, def.name + ': ' + this.got + ' of ' + this.need + '. ' + def.text); }
  });
  startRun5c(pl);
}

function comboDone5c(pl) {
  pl.over = true;
  var r = p5c(), first = !r.combos[pl.trial];
  r.combos[pl.trial] = 1;
  var n = Object.keys(r.combos).length;
  if (n >= COMBOS5C.length) award('combo5c');
  finish5c({ key: 'combo', title: 'Combo done!', won: true, stars: n, coins: first ? 10 : 3, retry: pl.again5c,
    lines: ['You did the ' + hit5c(COMBOS5C, pl.trial).name + ' combo three times.', 'Combos passed: ' + n + ' of ' + COMBOS5C.length + '.'] });
}

function comboScreen5c() {
  var r = p5c();
  var cards = COMBOS5C.map(function (cb) {
    return modeCard(cb.name + (r.combos[cb.id] ? ' (done)' : ''), cb.text, function () {
      modeIntro({ name: 'Combo trial: ' + cb.name, story: 'Two training dummies stand here. ' + cb.text + ' Do it three times to pass. Dummies never hit back.' }, comboScreen5c, function () { startCombo5c(cb.id); });
    });
  });
  page5c('Combo trials', [el('p', 'Do a named combo three times in the training yard to pass.'), row(cards)], [backBtn5c('Back to the hall')]);
}

// ---------- 71: friend dares ----------

var DARES5C = [
  { id: 'noroll', text: 'win without rolling', rule: 'No rolling! The roll key is asleep.' },
  { id: 'nopower', text: 'win without using a power', rule: 'No powers! They are asleep.' },
  { id: 'nohit', text: 'win without getting hit', rule: 'One hit and the dare is over.' },
  { id: 'quick', text: 'win in 40 seconds', rule: 'Be quick! 40 seconds only.' }
];

function dareFriend5c(i) {
  var list = myth && myth.friends ? myth.friends : ['Pip'];
  return list[i % list.length];
}

function startDare5c(i) {
  var d = DARES5C[i], friend = dareFriend5c(i);
  var pl = place5c({
    id: 'dare5c', key: 'dare', name: 'Dare from ' + friend, ground: '#f0dcc8', dare: d.id, dareI: i, friend: friend,
    story: friend + ' dares you to ' + d.text + '! ' + d.rule,
    again5c: function () { startDare5c(i); },
    setup: function () { this.over = false; },
    begin: function () { queue = ['small', 'small', 'mid', 'small', 'small', 'mid', 'small', 'mid']; toast(friend + ' dares you: ' + d.text + '!'); },
    tick: function () {
      var pl2 = this;
      if (pl2.over) return true;
      if (d.id === 'nohit' && run5c.hits > 0) { dareFail5c('You got hit.'); return true; }
      if (d.id === 'quick' && run5c.t > 40) { dareFail5c('The 40 seconds ran out.'); return true; }
      if (!queue.length && !monsters.length) dareWon5c();
      return true;
    },
    lost5c: function () { dareFail5c('The monsters were too busy.'); },
    things: function (c) { note5c(c, this, 'Dare: ' + d.text + (d.id === 'quick' ? '   Time: ' + Math.max(0, Math.ceil(40 - (run5c ? run5c.t : 0))) : '')); }
  });
  startRun5c(pl);
}

function dareFail5c(why) {
  var pl = place;
  if (pl.over) return;
  pl.over = true;
  finish5c({ key: 'dare', title: 'Oops, so close!', won: false, stars: 0, retry: pl.again5c,
    lines: [why, pl.friend + ' says: "Never mind! Have another go."'] });
}

function dareWon5c() {
  var pl = place;
  pl.over = true;
  var r = p5c(), first = !r.dares[pl.dare], hits = run5c.hits;
  r.dares[pl.dare] = 1;
  if (first) p.gems += 1;
  award('dare5c');
  var n = Object.keys(r.dares).length;
  finish5c({ key: 'dare', title: 'Dare won!', won: true, stars: n >= 4 ? 3 : n >= 2 ? 2 : 1, coins: 8, retry: pl.again5c,
    lines: [pl.friend + ' cheers: "You did it! You ' + DARES5C[pl.dareI].text + '!"', first ? 'A gem for your first win of this dare.' : '', 'Dares won: ' + n + ' of ' + DARES5C.length + '.'].filter(Boolean) });
}

function dareScreen5c() {
  var r = p5c();
  var cards = DARES5C.map(function (d, i) {
    return modeCard(dareFriend5c(i) + ' dares you' + (r.dares[d.id] ? ' (done)' : ''), 'Try to ' + d.text + '.', function () { modeIntro(darePlace5c(i), function () { dareScreen5c(); }, function () { startDare5c(i); }); });
  });
  page5c('Friend dares', [el('p', 'Your friends set you a dare. Win a fight in a special way!'), row(cards)], [backBtn5c('Back to the hall')]);
}

// (A tiny stand-in place, only so the intro page can show the dare's words.)
function darePlace5c(i) { var d = DARES5C[i], f = dareFriend5c(i); return { name: 'Dare from ' + f, story: f + ' dares you to ' + d.text + '! ' + d.rule }; }

// ---------- 68: rank letters at the end of a level ----------
// The level-clear screen already counts three stars (fast, no hits, all coins). The rank is the same count as a letter:
// 3 stars is S, 2 is A, 1 is B and none is C ("Good try!"). One short line is added under the title.

function rankLine5c(n, key) {
  if (!p || screenEl.className === 'hidden') return;
  var r = p5c(), s = stars5c(n);
  if (typeof r.ranks[key] !== 'number' || s > r.ranks[key]) r.ranks[key] = s;
  var line = el('p', rankText5c(s));
  line.style.color = '#ffd84a'; line.style.fontWeight = 'bold'; line.style.margin = '0';
  screenEl.insertBefore(line, screenEl.children[1] || null);
}

var oldRewardScreen5c = rewardScreen;
rewardScreen = function () {
  var s = p && gameOn() ? starsNow() : null, key = 'L' + level;
  oldRewardScreen5c();
  if (s) rankLine5c(s.n, key);
};

var oldPlaceWinScreen5c = placeWinScreen;
placeWinScreen = function () {
  var pl = place;
  var count = pl && PLACES.indexOf(pl) >= 0 && !pl.nostars && !pl.custom && !pl.mini && !pl.arena;
  var s = count ? starsNow() : null;
  oldPlaceWinScreen5c();
  if (s) rankLine5c(s.n, 'P' + pl.id);
};

// ---------- 69: the medal case ----------

var MEDALS5C = [
  ['endless', 'Endless waves'], ['dailyend', 'Daily endless'], ['remix', 'Boss remix'], ['peace', 'Peaceful'], ['ladder', 'Ladder'],
  ['course', 'Obstacle course'], ['dash', 'Coin dash'], ['storm', 'Storm dodge'], ['combo', 'Combo trials'], ['dare', 'Friend dares'],
  ['pz:door', 'Door rooms'], ['pz:mirror', 'Mirror beams'], ['pz:ice', 'Ice slides'], ['story', 'Story ranks']
];

// Which medal is in the case for this challenge? -1 for none yet, or 0 to 3.
function medalFor5c(key) {
  var m = m5c(), r = p5c();
  if (key.indexOf('pz:') === 0) {
    var list = m.pz[key.slice(3)], n = list.filter(Boolean).length;
    return n === 0 ? -1 : n === list.length ? 3 : n * 2 >= list.length ? 2 : 1;
  }
  if (key === 'story') {
    var best = -1;
    for (var k in r.ranks) best = Math.max(best, r.ranks[k]);
    return best;
  }
  return typeof m.med[key] === 'number' ? m.med[key] : -1;
}

function medalCase5c() {
  var cv = mk5b(540, 276, 540), c = cv.getContext('2d'), count = 0;
  c.fillStyle = '#3a2f4a'; c.fillRect(0, 0, 540, 276);
  MEDALS5C.forEach(function (it, i) {
    var col = i % 5, rw = Math.floor(i / 5), x = col * 108 + 54, y = rw * 86 + 38, n = medalFor5c(it[0]);
    if (n >= 0) count += 1;
    medal5c(c, x, y, 22, n);
    c.fillStyle = n >= 0 ? '#fff' : 'rgba(255,255,255,0.5)'; c.font = '13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText(it[1], x, y + 46);
  });
  if (count >= 8) award('medals5c');
  page5c('Medal case', [
    cv,
    el('p', 'Medals won: ' + count + ' of ' + MEDALS5C.length + '.  S is best. C means "Good try!". Every medal is a win for you.')
  ], [backBtn5c('Back to the hall')]);
}

// ---------- 72, 73: helper hearts and revive tokens for two players ----------

var oldHurtHero5c = hurtHero;
hurtHero = function (amount) {
  if (!(tokens5c > 0 && twoP && p2 && p && !(place && place.duel2))) { oldHurtHero5c(amount); return; }
  // let the old code run with plenty of hearts, then look at what is left
  var before = p.hp;
  p.hp += 99;
  oldHurtHero5c(amount);
  var left = p.hp - 99;
  if (left <= 0 && left < before) {
    tokens5c -= 1;
    p.hp = Math.min(2, p.maxHp);
    toast('A revive token saved you! Tokens left: ' + tokens5c);
    return;
  }
  p.hp = left;
};

var oldHurtTwo5c = hurtTwo;
hurtTwo = function (n) {
  var was = !!(p2 && p2.down);
  oldHurtTwo5c(n);
  if (p2 && !was && p2.down && tokens5c > 0) {
    tokens5c -= 1;
    p2.down = false; p2.hp = Math.min(2, p2.maxHp); p2.hurtT = 1.5; p2.revive = 0;
    toast('A revive token stood player 2 up! Tokens left: ' + tokens5c);
  }
};

var oldStartPlace5c = startPlace;
startPlace = function (pl) {
  oldStartPlace5c(pl);
  if (tokens5c > 0 && twoP && p2 && !duel2Temp) toast('Revive tokens for this fight: ' + tokens5c);
};

function helpersScreen5c() {
  var m = m5c();
  page5c('Two-player helpers', [
    el('p', 'For two-player games. These work in every fight, not only in challenges.'),
    row([el('label', 'Player 2 extra hearts'), button('+' + m.p2extra, 'pick on', function () { m.p2extra = (m.p2extra + 1) % 4; saveMeta(); helpersScreen5c(); })]),
    row([el('label', 'Revive tokens per fight'), button(String(m.tokens), 'pick on', function () { m.tokens = (m.tokens + 1) % 4; saveMeta(); helpersScreen5c(); })]),
    el('p', 'Extra hearts help the younger player. A revive token stands up a hero who would be knocked out, for free. Both heroes share the tokens and the super bar.')
  ], [backBtn5c('Back to the hall')]);
}

// ---------- 74: two-player coin grab ----------

// Borrows the second player for a challenge (the same way the two-player duel does). Camp gives it back.
function borrowTwo5c() {
  if (!duel2Temp) { duel2Temp = true; duel2Was = twoP; }
  twoP = true;
  if (!p2) p2 = makeHeroTwo();
  p2.lost = false; p2.down = false; p2.hurtT = 0; p2.hp = p2.maxHp;
}

var GRAB5C = place5c({
  id: 'grab5c', key: '', name: 'Coin grab', ground: '#f6ecc0',
  story: 'Two heroes, one pile of coins! Player 1 uses W A S D. Player 2 uses the arrow keys. Grab more coins than your friend before the time is up.',
  again5c: function () { startRun5c(GRAB5C); },
  setup: function () {
    this.coins = []; this.s1 = 0; this.s2 = 0; this.time = 30; this.over = false;
    for (var i = 0; i < 20; i++) this.coins.push({ x: 130 + (i % 5) * 135, y: 90 + Math.floor(i / 5) * 105 });
  },
  begin: function () { borrowTwo5c(); p.x = 150; p.y = 250; p2.x = 650; p2.y = 250; },
  tick: function (dt) {
    var pl = this;
    if (pl.over) return true;
    pl.time -= dt;
    pl.coins = pl.coins.filter(function (q) {
      if (dist(p, q) < 26) { pl.s1 += 1; beep(600, 0.04); return false; }
      if (p2 && dist(p2, q) < 26) { pl.s2 += 1; beep(760, 0.04); return false; }
      return true;
    });
    if (!pl.coins.length || pl.time <= 0) grabDone5c(pl);
    return true;
  },
  lost5c: function () { grabDone5c(place); },
  draw: function (c) {
    this.coins.forEach(function (q) {
      var bob = Math.sin(clock * 5 + q.x) * 2;
      c.fillStyle = '#f2c230'; c.beginPath(); c.arc(q.x, q.y + bob, 10, 0, 7); c.fill();
      c.strokeStyle = '#b8860b'; c.lineWidth = 2; c.stroke();
    });
  },
  things: function (c) { note5c(c, this, 'Player 1: ' + this.s1 + '    Player 2: ' + this.s2 + '    Time: ' + Math.max(0, Math.ceil(this.time))); }
});

function grabDone5c(pl) {
  if (pl.over) return;
  pl.over = true;
  award('twoplay5c');
  var w = pl.s1 > pl.s2 ? 'Player 1 wins!' : pl.s2 > pl.s1 ? 'Player 2 wins!' : 'A tie! You are both great.';
  page5c('Coin grab: ' + w, [
    el('p', 'Player 1 grabbed ' + pl.s1 + ' coins. Player 2 grabbed ' + pl.s2 + ' coins.'),
    el('p', 'Well played, both of you!')
  ], [button('Again', 'big', pl.again5c), button('Challenge hall', '', toHall5c), button('Back to camp', '', startCamp)]);
}

// ---------- 75: take-turns monster bash (one keyboard, one turn each) ----------

var turn5c = { who: 1, s1: 0, s2: 0 };

var BASH5C = place5c({
  id: 'bash5c', key: '', name: 'Monster bash', ground: '#e0d4f4',
  story: 'Each player has one turn of 25 seconds. Monsters keep coming. Beat as many as you can! Then the other player has a go.',
  again5c: function () { startTurn5c(true); },
  setup: function () { this.time = 25; this.score = 0; this.beaten = 0; this.waveN = 0; this.over = false; this.spawnT = 0.3; },
  tick: function (dt) {
    var pl = this;
    if (pl.over) return true;
    pl.time -= dt; pl.spawnT -= dt;
    if (pl.spawnT <= 0 && monsters.length < 5) { pl.spawnT = 0.9; spawn(Math.random() < 0.3 ? 'mid' : 'small'); }
    if (pl.time <= 0) bashEnd5c();
    return true;
  },
  lost5c: function () { bashEnd5c(); },
  things: function (c) { note5c(c, this, 'Player ' + turn5c.who + ': ' + this.beaten + ' beaten   Time: ' + Math.max(0, Math.ceil(this.time))); }
});

// Starts a turn. fresh is true for a brand new duel (Player 1 first).
function startTurn5c(fresh) {
  if (fresh) turn5c = { who: 1, s1: 0, s2: 0 };
  startRun5c(BASH5C);
  toast('Player ' + turn5c.who + ', go!');
}

function bashEnd5c() {
  var pl = place;
  if (pl.over) return;
  pl.over = true;
  monsters.length = 0; queue = [];
  award('twoplay5c');
  if (turn5c.who === 1) {
    turn5c.s1 = pl.beaten;
    page5c('Player 1 beat ' + pl.beaten + '!', [
      el('p', 'Great turn! Now pass the keyboard to Player 2.'),
      el('p', 'Player 2 needs more than ' + pl.beaten + ' to win.')
    ], [button('Player 2: I am ready!', 'big', function () { turn5c.who = 2; startTurn5c(false); }), button('Challenge hall', '', toHall5c)]);
    return;
  }
  turn5c.s2 = pl.beaten;
  var w = turn5c.s1 > turn5c.s2 ? 'Player 1 wins!' : turn5c.s2 > turn5c.s1 ? 'Player 2 wins!' : 'A tie! You are both great.';
  page5c('Monster bash: ' + w, [
    el('p', 'Player 1 beat ' + turn5c.s1 + ' monsters. Player 2 beat ' + turn5c.s2 + ' monsters.'),
    el('p', 'Well played, both of you!')
  ], [button('Play again', 'big', function () { startTurn5c(true); }), button('Challenge hall', '', toHall5c), button('Back to camp', '', startCamp)]);
}

// ---------- the Challenge hall menu ----------

function intro5c(pl, go) { modeIntro(pl, function () { menu5c(); }, go); }

function pzCount5c(id) { var l = m5c().pz[id]; return l.filter(Boolean).length + ' of ' + l.length; }

function chPages5c() {
  var m = m5c();
  return [
    { tab: 'Waves', cards: [
      ['Endless waves', 'Harder and harder. Best: ' + m.endless.best + '.', function () { intro5c(ENDLESS5C, function () { startEndless5c(false); }); }],
      ['Daily endless', 'Same waves for everyone today.', function () { intro5c(DAILYEND5C, function () { startEndless5c(true); }); }],
      ['Boss remix', 'A boss with a surprise trick.', function () { remixRoll5c(); remixScreen5c(); }],
      ['Mutators', 'Big heads, fast monsters and more.', mutScreen5c],
      ['Peaceful meadow', 'Sing monsters to sleep.', function () { intro5c(PEACE5C, function () { startRun5c(PEACE5C); }); }]
    ] },
    { tab: 'Puzzles', cards: [
      ['Door rooms', 'Switches and doors. Solved ' + pzCount5c('door') + '.', function () { packScreen5c('door'); }],
      ['Mirror beams', 'Turn mirrors. Solved ' + pzCount5c('mirror') + '.', function () { packScreen5c('mirror'); }],
      ['Ice slides', 'Slide to the flag. Solved ' + pzCount5c('ice') + '.', function () { packScreen5c('ice'); }]
    ] },
    { tab: 'Timed', cards: [
      ['Obstacle course', 'Six gates and rolling logs.', function () { intro5c(COURSE5C, function () { startRun5c(COURSE5C); }); }],
      ['Coin dash', 'Grab all 24 coins in time.', function () { intro5c(DASH5C, function () { startRun5c(DASH5C, { mut: true }); }); }],
      ['Storm dodge', 'Dodge lightning for a minute.', function () { intro5c(STORM5C, function () { startRun5c(STORM5C, { mut: true }); }); }],
      ['Challenge ladder', '20 small challenges. Done: ' + m.ladder + '.', ladderScreen5c]
    ] },
    { tab: 'Skills', cards: [
      ['Mastery', 'Weapons and powers get stars.', function () { masteryScreen5c(0); }],
      ['Bounty board', 'Beat some monsters for a prize.', bountyScreen5c],
      ['Combo trials', 'Do a named combo three times.', comboScreen5c],
      ['Friend dares', 'Win in a special way.', dareScreen5c]
    ] },
    { tab: 'Two players', cards: [
      ['Coin grab', 'Who grabs the most coins?', function () { intro5c(GRAB5C, function () { startRun5c(GRAB5C); }); }],
      ['Turn duel', 'One keyboard. A turn each.', function () { intro5c(BASH5C, function () { startTurn5c(true); }); }],
      ['Helpers', 'Extra hearts and revive tokens.', helpersScreen5c]
    ] }
  ];
}

function menu5c(page) {
  if (typeof page === 'number') chPage5c = page;
  var pages = chPages5c();
  chPage5c = num5b(chPage5c, 0, pages.length - 1, 0);
  var pg = pages[chPage5c];
  var tabs = pages.map(function (w, i) { return button(w.tab, 'pick' + (i === chPage5c ? ' on' : ''), function () { menu5c(i); }); });
  var cards = pg.cards.map(function (cd) { return modeCard(cd[0], cd[1], cd[2]); });
  show([
    el('h2', 'The Challenge hall'),
    row(tabs),
    row(cards),
    row([button('Medal case', 'big', medalCase5c), button('Back to the Hall', '', hallBack5c)])
  ]);
  tight5c();
}

var CARD5C = { name: 'Challenge hall', help: 'Endless waves, puzzles, ranks and dares.', open: function () { menu5c(); } };

function hallBack5c() { hallScreen(Math.floor(HALL_ITEMS.indexOf(CARD5C) / 12)); }

HALL_ITEMS.push(CARD5C);
