// round4d.js: round 4, ideas 71 to 100 (story, friends and extras).
// Everything for camp lives behind ONE door: the "Friends and story" card in the Hero Hall (HALL_ITEMS in round3b.js).
// The Hero Hall now has more cards than fit on one screen, so it has two pages.
// Tutorial, how to play, practice arena and the weekly challenge are cards in "More modes".
// Frame themes, footstep trails and story tips are on a new Settings page ("Frames, trails and tips").
// Ideas that already existed in some form are built again as a close new variation:
//   friend quests (camp jobs exist; these are personal stories), the birthday party (the camp party exists),
//   the dragon egg (the Phoenix egg exists; this one has three growing stages), pet outfits (pet hats exist),
//   footstep trails (the hero's sparkle trail exists; these are prints on the ground).
// This file wraps old functions the same way round4a.js and round4c.js do:
// keep the old one, call it, then add a bit.

// ---------- switches for the tests (set to 0 and the random things never happen) ----------

var EGG4D_RATE = 1;     // 1 is normal. 0 means no dragon egg is ever lying in a fight (idea 80)
var HELPER4D_RATE = 1;  // 1 is normal. 0 means no boss helper ever walks in (idea 75)
var VOTE4D_RATE = 1;    // 1 is normal. 0 means the friends always vote for the first twist (idea 79)

// ---------- things this file remembers ----------

// New hero fields live in one box called p.r4d, so old saves just get a fresh box.
function makeR4d() {
  return {
    v4d: 1,
    fq: {},                 // friend quests: one little task for each friend that said yes
    gt: null,               // the task in the latest letter from your god parent
    fm: false,              // the best friend move was used in this fight
    pw: '', pwKnown: false, pwFriend: -1, club: {},   // the club house password and the chest
    vote: '', voteDone: {}, // the twist the friends voted for (for the next fight)
    bless: '',              // a blessing from the shrine, used in the next fight
    party: {}, talent: {}, trade: {},
    egg: 0, eggF: 0, hatched: false, dFights: 0, dname: 'Spark', dOn: true,
    petColour: '', petOutfit: '',
    last: null,             // what happened in the last fight (for the camp news)
    rc: { kills: 0, coins: 0, hits: 0, rolls: 0, powers: 0, wins: 0, nohit: 0 },   // the report card counters
    endKind: '', quests: 0, tipSeen: 0
  };
}

// Fills in any gaps (old saves have no p.r4d at all).
function ensure4d() {
  if (!p) return;
  if (p.r4d && p.r4d.v4d === 1) return;
  if (!p.r4d || typeof p.r4d !== 'object') p.r4d = makeR4d();
  var d = makeR4d();
  for (var k in d) {
    if (p.r4d[k] === undefined || (typeof p.r4d[k] !== typeof d[k] && !(d[k] === null))) p.r4d[k] = d[k];
  }
  for (var j in d.rc) if (typeof p.r4d.rc[j] !== 'number') p.r4d.rc[j] = 0;
  p.r4d.v4d = 1;
}

// Things remembered across games: frame, trail, tips, my monsters, ghost runs, the daily cookie.
function meta4d() {
  if (!META.r4d || typeof META.r4d !== 'object') META.r4d = {};
  var m = META.r4d;
  if (typeof m.frame !== 'string') m.frame = 'plain';
  if (typeof m.trail !== 'string') m.trail = 'off';
  if (typeof m.tips !== 'boolean') m.tips = true;
  if (!(m.mons instanceof Array)) m.mons = [];
  if (!m.ghost || typeof m.ghost !== 'object') m.ghost = {};
  if (typeof m.cookie !== 'string') m.cookie = '';
  if (typeof m.cookieText !== 'string') m.cookieText = '';
  if (typeof m.weeklyWon !== 'number') m.weeklyWon = -1;
  if (typeof m.club !== 'number') m.club = 0;
  return m;
}

var oldMoreHeroStuff4d = moreHeroStuff;
moreHeroStuff = function (h) {
  oldMoreHeroStuff4d(h);
  h.r4d = makeR4d();
};

BADGES.push({ id: 'questpal', name: 'Quest Pal', how: 'Finish all five friend quests.' });
BADGES.push({ id: 'clubhouse', name: 'Club Member', how: 'Get into the secret club house.' });
BADGES.push({ id: 'dragonfriend', name: 'Dragon Raiser', how: 'Hatch a dragon egg.' });
BADGES.push({ id: 'weekly', name: 'Weekly Hero', how: 'Win the weekly challenge.' });
BADGES.push({ id: 'partyhero', name: 'Party Hero', how: 'Go to the dance party.' });
BADGES.push({ id: 'tutorial', name: 'Good Learner', how: 'Finish the tutorial.' });

function r4dRnd(a, b) { return a + Math.random() * (b - a); }
function r4dPick(list) { return list[Math.floor(Math.random() * list.length)]; }
function r4dClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function r4dFriend(i) { return (myth && myth.friends && myth.friends[i]) || 'Your friend'; }
function r4dFill(text, i) { return text.replace(/\{n\}/g, r4dFriend(i)); }
function r4dBadgeCount() { return BADGES.filter(function (b) { return META.badges[b.id]; }).length; }

// ---------- counting what happens in a fight (for quests, letters, news and the report card) ----------

var ct4d = { kills: 0, coins: 0, hits: 0 };    // this fight only
var twist4d = '';                               // the voted twist that is working right now

// One thing happened: "kills", "coins", "wins", "nohit", "powers" or "rolls". Tasks that wait for it move on.
function tick4d(kind, n) {
  if (!p) return;
  ensure4d();
  var r = p.r4d;
  r.rc[kind] = (r.rc[kind] || 0) + n;
  if (ct4d[kind] !== undefined) ct4d[kind] += n;
  function step(t, who) {
    if (!t || t.state !== 'on' || t.kind !== kind) return;
    t.got = Math.min(t.need, t.got + n);
    if (t.got >= t.need) { t.state = 'ready'; toast(who + ': all done! Go and tell them.'); }
  }
  for (var i in r.fq) step(r.fq[i], r4dFriend(+i));
  step(r.gt, 'Your letter task');
}

var oldBeatMonster4d = beatMonster;
beatMonster = function (m) {
  oldBeatMonster4d(m);
  if (m.kind !== 'dummy' && m.kind !== 'tagger' && m.kind !== 'friendly' && !(place && place.party)) tick4d('kills', 1);
};

var oldGrabPickup4d = grabPickup;
grabPickup = function (h) {
  var before = p.coins;
  var keep = oldGrabPickup4d(h);
  var got = p.coins - before;
  if (got > 0) {
    if (twist4d === 'rich') p.coins += got;
    tick4d('coins', got);
  }
  return keep;
};

var oldUsePower4d = usePower;
usePower = function (i) {
  var id = p && p.powers[i], was = id && p.cool[id] > 0;
  oldUsePower4d(i);
  if (id && !was && p.cool[id] > 0) tick4d('powers', 1);
};

var oldHurtHero4d = hurtHero;
hurtHero = function (amount) {
  if (place && place.party) return;
  var before = p ? p.hp : 0;
  oldHurtHero4d(amount);
  if (p && p.hp < before) { ensure4d(); p.r4d.rc.hits += 1; ct4d.hits += 1; }
};

var oldHurtMonster4d = hurtMonster;
hurtMonster = function (m, amount, push) {
  if (place && place.party) return;
  if (place && place.tutorial && m.kind === 'dummy') place.hitsDone = (place.hitsDone || 0) + 1;
  oldHurtMonster4d(m, amount, push);
};

// The monsters of a "sleepy" day are slower.
var oldAfterSpawn4d = afterSpawn;
afterSpawn = function (m) {
  oldAfterSpawn4d(m);
  if (twist4d === 'sleepy' && m.kind !== 'dummy' && m.kind !== 'tagger') m.speed *= 0.75;
};

var oldHeroSpeed4d = heroSpeed;
heroSpeed = function () {
  return oldHeroSpeed4d() * (twist4d === 'zoom' ? 1.2 : 1);
};

// ---------- a fight begins and a fight is won ----------

var eggs4d = [];       // a dragon egg lying on the floor
var drake4d = null;    // my dragon, when it comes along

var oldClearArena4d = clearArena;
clearArena = function () {
  oldClearArena4d();
  eggs4d = []; drake4d = null; trail4d = []; twist4d = '';
};

// Called at the start of every story level and every place.
function beginFight4d() {
  if (!p) return;
  ensure4d();
  var r = p.r4d;
  ct4d = { kills: 0, coins: 0, hits: 0 };
  r.fm = false;
  twist4d = r.vote || '';
  if (twist4d) toast('Camp vote: ' + twistName4d(twist4d) + '!');
  r.vote = '';
  if (r.bless && typeof BLESSINGS !== 'undefined' && BLESSINGS[r.bless]) {
    p.bless = r.bless;
    if (r.bless === 'ward') p.ward = 3;
    toast('Shrine blessing: ' + BLESSINGS[r.bless] + '!');
  }
  r.bless = '';
  var skip = place && (place.tutorial || place.practice || place.party);
  if (!skip) countEgg4d();
}

var oldStartLevel4d = startLevel;
startLevel = function () {
  oldStartLevel4d();
  beginFight4d();
  var r = p.r4d;
  if (!r.egg && Math.random() < 0.3 * EGG4D_RATE) {
    var s = freeSpot(120, 50);
    eggs4d.push({ x: s.x, y: s.y });
  }
};

var oldStartPlace4d = startPlace;
startPlace = function (pl) {
  oldStartPlace4d(pl);
  beginFight4d();
  startGhost4d();
};

// A fight was won. Counts it for the tasks and keeps a note for the camp news.
function fightWon4d(what, boss) {
  if (!p) return;
  ensure4d();
  var r = p.r4d;
  r.last = { what: what, kills: ct4d.kills, coins: ct4d.coins, hits: ct4d.hits, boss: !!boss, secs: Math.round(p.runT || 0) };
  tick4d('wins', 1);
  if (ct4d.hits === 0) tick4d('nohit', 1);
}

var oldRewardScreen4d = rewardScreen;
rewardScreen = function () {
  fightWon4d(myth.levels[level] ? myth.levels[level].title : 'the level', false);
  oldRewardScreen4d();
};

var oldStartRain4d = startRain;
startRain = function () {
  fightWon4d(myth.boss.name, true);
  oldStartRain4d();
};

// ---------- the Hero Hall gets two pages ----------

var oldHallScreen4d = hallScreen;
hallScreen = function (page) {
  var per = 12, pages = Math.ceil(HALL_ITEMS.length / per);
  if (typeof page !== 'number') page = 0;
  page = r4dClamp(page, 0, pages - 1);
  var cards = HALL_ITEMS.slice(page * per, page * per + per).map(function (it) {
    var b = button(it.name, 'card', it.open);
    b.appendChild(el('small', it.help));
    return b;
  });
  var line = [];
  if (page > 0) line.push(button('< Back a page', '', function () { hallScreen(page - 1); }));
  line.push(button('Back to camp', 'big', backToPlay));
  if (page < pages - 1) line.push(button('More cards >', '', function () { hallScreen(page + 1); }));
  show([el('h2', 'The Hero Hall'), row(cards), row(line)]);
};

// ---------- the one door: "Friends and story" ----------

var storyPage4d = 0;

var STORY_ITEMS = [
  { id: 'quests', name: 'Friend quests', help: 'A little story for each friend.', open: function () { questsScreen4d(); } },
  { id: 'letters', name: 'God letters', help: 'A letter with a small task.', open: function () { letterScreen4d(); } },
  { id: 'shrine', name: 'God shrine', help: 'Leave a gift. Get a blessing.', open: function () { shrineScreen4d(); } },
  { id: 'news', name: 'Camp news', help: 'The funny paper about you.', open: function () { newsScreen4d(); } },
  { id: 'party', name: 'Birthday party', help: 'A friend has a birthday!', open: function () { birthdayScreen4d(); } },
  { id: 'talent', name: 'Talent show', help: 'Friends and pets do an act.', open: function () { talentIntro4d(); } },
  { id: 'vote', name: 'Camp vote', help: 'Friends pick a twist for next fight.', open: function () { voteScreen4d(); } },
  { id: 'dragon', name: 'My dragon', help: 'Find an egg. Grow a dragon.', open: function () { dragonScreen4d(); } },
  { id: 'club', name: 'Club house', help: 'A secret place with a password.', open: function () { clubDoor4d(); } },
  { id: 'trade', name: 'Trade cards', help: 'Swap spare monster cards.', open: function () { tradeScreen4d(); } },
  { id: 'trophy', name: 'Trophy room', help: 'Trophies for your badges.', open: function () { trophyScreen4d(); } },
  { id: 'maker', name: 'Monster maker', help: 'Design your own monster.', open: function () { monsterMaker4d(0); } },
  { id: 'petlook', name: 'Pet looks', help: 'Pet colours and outfits.', open: function () { petLookScreen4d(); } },
  { id: 'cookie', name: 'Fortune cookie', help: 'One new cookie every day.', open: function () { cookieScreen4d(); } },
  { id: 'after', name: 'After the story', help: 'Report card and dance party.', open: function () { afterScreen4d(); } }
];

// Eight cards at a time, like the games menu.
function storyMenu4d(page) {
  stopMini();
  if (p) ensure4d();
  var per = 8, pages = Math.ceil(STORY_ITEMS.length / per);
  if (typeof page !== 'number') page = storyPage4d;
  page = r4dClamp(page, 0, pages - 1);
  storyPage4d = page;
  var cards = STORY_ITEMS.slice(page * per, page * per + per).map(function (it) {
    var b = button(it.name, 'card', it.open);
    b.appendChild(el('small', it.help));
    return b;
  });
  var pager = [];
  if (page > 0) pager.push(button('< Back a page', '', function () { storyMenu4d(page - 1); }));
  pager.push(el('label', 'Page ' + (page + 1) + ' of ' + pages));
  if (page < pages - 1) pager.push(button('More things >', '', function () { storyMenu4d(page + 1); }));
  show([
    el('h2', 'Friends and story'),
    row(cards),
    row(pager),
    row([button('Back to the Hall', '', function () { hallScreen(Math.floor(HALL_ITEMS.indexOf(HALL_CARD4D) / 12)); })])
  ]);
}

var HALL_CARD4D = { name: 'Friends and story', help: 'Quests, dragon, club house and more.', open: function () { storyMenu4d(); } };
HALL_ITEMS.push(HALL_CARD4D);

// A "Back" that goes to the same menu page.
function backToStory4d() { storyMenu4d(storyPage4d); }
function backButton4d() { return button('Back', 'big', backToStory4d); }

// ---------- 71: a personal quest for each friend ----------

var FQ4D = [
  { kind: 'kills', need: 8, title: 'The lost kite', unit: 'monsters beaten',
    story: '{n} lost a kite. Monsters grabbed the string! "Please beat 8 monsters. Then my kite can fly home."',
    done: '{n} found the kite in a tree. "You are the best!"', coins: 12 },
  { kind: 'coins', need: 15, title: 'Drum money', unit: 'coins picked up',
    story: '{n} wants a big drum for the camp band. "Please pick up 15 coins in your fights. Boom boom!"',
    done: '{n} bought the drum. The whole camp goes boom boom boom.', gems: 1, coins: 5 },
  { kind: 'wins', need: 2, title: 'The soup party', unit: 'fights won',
    story: '{n} is cooking soup for a party. "Win 2 fights and I will have the soup ready when you are back."',
    done: '{n} made a giant pot of soup. It is a bit green. It is yummy.', potions: 1, coins: 8 },
  { kind: 'nohit', need: 1, title: 'Not a scratch', unit: 'fights without a hit',
    story: '{n} says nobody can win a fight without getting hit. "Show me! Win one fight with no hits."',
    done: '{n} drops a spoon. "Wow! Not even a scratch! I was wrong."', coins: 15 },
  { kind: 'powers', need: 5, title: 'Sparkle practice', unit: 'powers used',
    story: '{n} loves magic shows. "Use your god powers 5 times in your fights. Make lots of sparkles!"',
    done: '{n} claps and claps. "The sparkles were so pretty!"', berries: 2, coins: 5 }
];

function rewardText4d(q) {
  var bits = [];
  if (q.coins) bits.push(q.coins + ' coins');
  if (q.gems) bits.push(q.gems + ' gem');
  if (q.potions) bits.push('a potion');
  if (q.berries) bits.push(q.berries + ' berries');
  return bits.join(', ');
}

function questStatus4d(i) {
  var t = p.r4d.fq[i];
  if (!t) return 'not started';
  if (t.state === 'on') return t.got + ' of ' + t.need;
  if (t.state === 'ready') return 'done! Tell them';
  return 'finished';
}

function questsScreen4d() {
  ensure4d();
  var buttons = [];
  for (var i = 0; i < 5; i++) {
    (function (i) {
      var t = p.r4d.fq[i];
      var b = button(r4dFriend(i) + ': ' + questStatus4d(i), 'pick' + (t && t.state === 'ready' ? ' on' : ''), function () { questPage4d(i); });
      buttons.push(b);
    })(i);
  }
  var best = bestFriend4d();
  var bestText = best >= 0
    ? 'Best friend: ' + r4dFriend(best) + '. In a fight, press the comma key (or the Friend button) for ' + FMOVES4D[best].name + '. Once each fight!'
    : 'Make a friend like you (2 points) and they will help in fights. Chat and give gifts at camp.';
  show([
    el('h2', 'Friend quests'),
    el('p', 'Every friend has a story and a task. Pick a friend.'),
    row(buttons),
    el('p', bestText),
    backButton4d()
  ]);
}

function questPage4d(i) {
  var q = FQ4D[i], t = p.r4d.fq[i];
  var parts = [el('h2', r4dFriend(i) + ': ' + q.title), el('p', r4dFill(q.story, i)), el('p', 'Prize: ' + rewardText4d(q) + ' and a closer friend.')];
  var line = [];
  if (!t) {
    line.push(button('I will help!', 'big', function () {
      p.r4d.fq[i] = { kind: q.kind, need: q.need, got: 0, state: 'on' };
      diary('I promised to help ' + r4dFriend(i) + ': ' + q.title + '.');
      questPage4d(i);
    }));
  } else if (t.state === 'on') {
    parts.push(el('p', 'Your task: ' + t.got + ' of ' + t.need + ' ' + q.unit + '. Keep going in your fights!'));
  } else if (t.state === 'ready') {
    line.push(button('Tell ' + r4dFriend(i) + ' you did it!', 'big', function () { finishQuest4d(i); }));
  } else {
    parts.push(el('p', r4dFill(q.done, i)));
  }
  line.push(button('All friends', '', questsScreen4d));
  parts.push(row(line));
  show(parts);
}

function finishQuest4d(i) {
  var q = FQ4D[i], t = p.r4d.fq[i];
  if (!t || t.state !== 'ready') { questPage4d(i); return; }
  t.state = 'done';
  p.coins += q.coins || 0; p.gems += q.gems || 0; p.potions += q.potions || 0; p.berries += q.berries || 0;
  addLike(i, 2);
  p.r4d.quests += 1;
  diary('Finished ' + r4dFriend(i) + "'s quest: " + q.title + '.');
  var extra = '';
  if (p.r4d.quests >= 5 && !META.badges.questpal) { award('questpal'); p.maxHp += 1; p.hp += 1; extra = ' All five quests done! You get a Quest Pal badge and one more heart!'; }
  show([
    el('h2', 'Quest done!'),
    el('p', r4dFill(q.done, i)),
    el('p', 'You got ' + rewardText4d(q) + '.' + extra),
    row([button('All friends', 'big', questsScreen4d), button('Back', '', backToStory4d)])
  ]);
}

// ---------- 72: the best friend move ----------

// Each friend has a move. It is once in each fight.
var FMOVES4D = [
  { name: 'a big hug (2 hearts back)' },
  { name: 'a freezing snowball (monsters freeze)' },
  { name: 'a joke attack (monsters laugh and fly back)' },
  { name: 'a cheer shield (nothing hurts you for a while)' },
  { name: 'a stomp (a shock hits monsters)' }
];

// Who likes you the most? Needs at least one heart. Gives -1 when nobody does.
function bestFriend4d() {
  if (!p) return -1;
  var best = -1, top = 1;
  for (var i = 0; i < 5; i++) if (likeOf(i) > top) { top = likeOf(i); best = i; }
  return best;
}

function friendMove4d() {
  if (!fighting() || !p) return false;
  ensure4d();
  var r = p.r4d, i = bestFriend4d();
  if (i < 0) { toast('No best friend yet. Chat and give gifts at camp!'); return false; }
  if (r.fm) { toast(r4dFriend(i) + ' is resting. Once in each fight!'); return false; }
  r.fm = true;
  var name = r4dFriend(i);
  if (i === 0) { p.hp = Math.min(p.maxHp, p.hp + 2); poof(p.x, p.y, '#ff8ad0', 12); }
  else if (i === 1) { monsters.forEach(function (m) { if (m.kind !== 'dummy') m.frozen = Math.max(m.frozen, 3.5); }); poof(p.x, p.y, '#bfeaff', 14); }
  else if (i === 2) { monsters.slice().forEach(function (m) { if (m.kind !== 'dummy' && m.kind !== 'tagger') hurtMonster(m, 2, 220); }); poof(p.x, p.y, '#ffe680', 14); }
  else if (i === 3) { p.shield = Math.max(p.shield, 4); poof(p.x, p.y, '#8fd8ff', 12); }
  else { monsters.slice().forEach(function (m) { if (m.kind !== 'dummy' && m.kind !== 'tagger' && dist(m, p) < 220) hurtMonster(m, 3, 260); }); shake = Math.max(shake, 0.3); poof(p.x, p.y, '#c9a070', 14); }
  effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 120, life: 0.5, color: '#ffffff' });
  toast(name + ' helps with ' + FMOVES4D[i].name + '!');
  beep(660, 0.12);
  return true;
}

var oldExtraKey4d = extraKey;
extraKey = function (code) {
  if (code === 'Comma') { friendMove4d(); return; }
  oldExtraKey4d(code);
};

// A touch button for the friend move.
(function () {
  var more = document.getElementById('more');
  if (!more) return;
  var b = document.createElement('button');
  b.setAttribute('data-k', 'Comma');
  b.textContent = 'Friend';
  b.addEventListener('click', function () { if (playing) extraKey('Comma'); });
  more.appendChild(b);
})();

// ---------- 73: letters from your god parent, with a little task ----------

var LETTERS4D = [
  { kind: 'kills', need: 6, text: 'Please beat 6 monsters in your next fights.', coins: 10 },
  { kind: 'coins', need: 12, text: 'Please pick up 12 coins. A hero must save up!', coins: 8, gems: 1 },
  { kind: 'powers', need: 4, text: 'Please use the powers I gave you 4 times. They like to be used!', coins: 12 },
  { kind: 'wins', need: 1, text: 'Please win a fight. Just one. I know you can!', coins: 10, potions: 1 },
  { kind: 'rolls', need: 5, text: 'Please roll out of the way 5 times. Dodging is the best magic.', coins: 10, berries: 1 }
];

function letterSender4d() { return (god2 && level % 2 === 1) ? god2 : god; }

// The letter for this story level. A finished task from an older letter is paid first.
function letterScreen4d() {
  ensure4d();
  var r = p.r4d;
  var old = '';
  if (r.gt && r.gt.level !== level) {
    if (r.gt.state === 'ready') { old = payLetter4d(); }
    r.gt = null;
  }
  if (!r.gt) {
    var L = LETTERS4D[level % LETTERS4D.length];
    r.gt = { level: level, idx: level % LETTERS4D.length, kind: L.kind, need: L.need, got: 0, state: 'on', from: letterSender4d().name };
  }
  var t = r.gt, L2 = LETTERS4D[t.idx];
  var parts = [
    el('h2', 'A letter from ' + t.from),
    el('p', 'Dear ' + hero.name + ', I am so proud of you. ' + L2.text + ' Love, ' + t.from + '.')
  ];
  if (old) parts.push(el('p', old));
  var line = [];
  if (t.state === 'on') parts.push(el('p', 'Task: ' + t.got + ' of ' + t.need + '. Prize: ' + rewardText4d(L2) + '.'));
  else if (t.state === 'ready') line.push(button('Send a thank you note and collect', 'big', function () { var s = payLetter4d(); letterScreen4d(); screenEl.insertBefore(el('p', s), screenEl.children[2] || null); }));
  else parts.push(el('p', 'Task done. Come back after your next level for a new letter!'));
  line.push(button('Back', t.state === 'ready' ? '' : 'big', backToStory4d));
  parts.push(row(line));
  show(parts);
}

function payLetter4d() {
  var t = p.r4d.gt;
  if (!t || t.state !== 'ready') return '';
  var L = LETTERS4D[t.idx];
  t.state = 'done';
  p.coins += L.coins || 0; p.gems += L.gems || 0; p.potions += L.potions || 0; p.berries += L.berries || 0;
  diary('Did the task in a letter from ' + t.from + '.');
  return 'Prize collected: ' + rewardText4d(L) + '!';
}

// ---------- 74: the god shrine ----------

function shrineScreen4d() {
  ensure4d();
  var r = p.r4d;
  var cv = document.createElement('canvas');
  cv.width = 300; cv.height = 110; cv.style.borderRadius = '10px';
  var c = cv.getContext('2d');
  c.fillStyle = '#2a2a4a'; c.fillRect(0, 0, 300, 110);
  c.fillStyle = r.bless ? 'rgba(255,230,128,0.5)' : 'rgba(255,230,128,0.2)'; c.beginPath(); c.arc(150, 60, 50, 0, 7); c.fill();
  c.fillStyle = '#9a9aa8'; c.fillRect(100, 74, 100, 22); c.fillRect(112, 50, 76, 26);
  c.fillStyle = '#c8c8d4'; c.fillRect(108, 96, 84, 8);
  c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(150, 38, 9, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText(god.name, 150, 16);
  if (r.bless) {
    show([
      el('h2', 'God shrine'),
      cv,
      el('p', 'A blessing is waiting for you: ' + (BLESSINGS[r.bless] || r.bless) + '. It works in your next fight!'),
      backButton4d()
    ]);
    return;
  }
  var gifts = [
    { name: 'Give 5 coins', ok: p.coins >= 5, pay: function () { p.coins -= 5; } },
    { name: 'Give a berry', ok: p.berries >= 1, pay: function () { p.berries -= 1; } },
    { name: 'Give a gem', ok: p.gems >= 1, pay: function () { p.gems -= 1; } }
  ];
  var buttons = gifts.map(function (g) {
    var b = button(g.name, 'card', function () { if (g.ok) shrinePick4d(g.pay); });
    if (!g.ok) b.style.opacity = 0.45;
    return b;
  });
  show([
    el('h2', 'God shrine'),
    cv,
    el('p', 'Leave a small gift for ' + god.name + '. Then pick a blessing for your next fight. ' + purse()),
    row(buttons),
    backButton4d()
  ]);
}

function shrinePick4d(pay) {
  var ids = Object.keys(BLESSINGS);
  var buttons = ids.map(function (id) {
    return button(BLESSINGS[id], 'card', function () {
      pay();
      p.r4d.bless = id;
      diary('Left a gift at the shrine and got a blessing.');
      show([
        el('h2', 'Thank you, ' + hero.name + '!'),
        el('p', god.name + ' smiles. You feel the blessing: ' + BLESSINGS[id] + '. It works in your next fight.'),
        backButton4d()
      ]);
    });
  });
  show([el('h2', 'Pick a blessing'), row(buttons), button('Back', '', shrineScreen4d)]);
}

// ---------- 76: camp news ----------

function newsScreen4d() {
  ensure4d();
  var L = p.r4d.last;
  var head, subs = [];
  if (!L) {
    head = 'NO NEWS TODAY!';
    subs.push('The only thing that happened was a sleepy snail crossing the path. Go and make some news!');
  } else {
    var where = String(L.what).toUpperCase();
    if (L.boss) head = 'HERO BEATS ' + where + '!';
    else if (L.hits === 0 && L.kills > 0) head = 'NOT A SCRATCH! HERO IS UNBEATABLE';
    else if (L.kills >= 12) head = 'HERO TICKLES ' + L.kills + ' MONSTERS!';
    else head = 'HERO WINS AT ' + where + '!';
    subs.push('At ' + L.what + ', ' + hero.name + ' beat ' + L.kills + ' monsters, picked up ' + L.coins + ' coins and got hit ' + L.hits + (L.hits === 1 ? ' time.' : ' times.'));
    subs.push(r4dFriend(Math.floor(Math.random() * 5)) + ' said: "' + r4dPick(['Wow!', 'I saw it with my own eyes!', 'I want to be like that when I grow up!', 'Can I have an autograph?', 'I dropped my soup. It was that good.']) + '"');
  }
  subs.push('Weather: ' + r4dPick(['sunny with a chance of giggles', 'cloudy with a bit of pudding', 'windy. Hold onto your hat!', 'warm. The snails are sweating']) + '.');
  if (p.buddy && PETS[p.buddy]) subs.push('Pet news: a ' + PETS[p.buddy].name + ' was seen being very good today.');
  subs.push('Joke corner: ' + r4dPick(JOKES));
  var paper = el('div', '', 'col');
  paper.style.cssText = 'background:#f4ead0;color:#222;border-radius:6px;padding:10px 16px;max-width:560px;align-items:stretch;gap:4px;font-family:Georgia,serif;border:3px double #5a4a2a;';
  var title = el('div', 'THE CAMP DAILY');
  title.style.cssText = 'font-size:22px;font-weight:bold;text-align:center;letter-spacing:2px;border-bottom:2px solid #5a4a2a;';
  var h = el('div', head);
  h.style.cssText = 'font-size:20px;font-weight:bold;text-align:center;';
  paper.appendChild(title); paper.appendChild(h);
  subs.forEach(function (s) { var d = el('div', s); d.style.cssText = 'font-size:14px;line-height:1.3;text-align:left;'; paper.appendChild(d); });
  show([paper, row([button('Read another page', '', newsScreen4d), backButton4d()])]);
}

// ---------- 77: a friend's birthday party (the birthdays are made up) ----------

var BDAYS4D = ['3rd of Pancake-ary', '17th of Marsh-ch', '9th of Mango-ust', '21st of Sprinkle-ber', '30th of Noodle-mber'];
var PRESENTS4D = [
  { id: 'cake', name: 'A big cake', like: 'something sweet with candles' },
  { id: 'balloons', name: 'Lots of balloons', like: 'something that goes pop and floats' },
  { id: 'song', name: 'A birthday song', like: 'something loud and happy to sing' }
];

// The friend who has a birthday this level.
function birthdayFriend4d() { return level % 5; }

function birthdayScreen4d() {
  ensure4d();
  var r = p.r4d, i = birthdayFriend4d(), name = r4dFriend(i);
  var list = el('p', 'Birthdays: ' + [0, 1, 2, 3, 4].map(function (k) { return r4dFriend(k) + ' (' + BDAYS4D[k] + ')'; }).join(', ') + '.');
  list.style.fontSize = '13px';
  if (r.party[level]) {
    show([el('h2', 'Birthday party'), el('p', name + "'s party is over. What a day! The next birthday is " + r4dFriend((i + 1) % 5) + "'s, after your next level."), list, backButton4d()]);
    return;
  }
  var fav = (i * 2 + level) % 3;
  var buttons = PRESENTS4D.map(function (pr, k) {
    return button(pr.name, 'card', function () {
      r.party[level] = true;
      var right = k === fav;
      addLike(i, right ? 2 : 1);
      var coins = right ? 8 : 3;
      p.coins += coins;
      diary('Went to ' + name + "'s birthday party.");
      show([
        el('h2', right ? 'The best present!' : 'A lovely present!'),
        el('p', right ? name + ' loves it! "How did you know?" There is party food for everyone.' : name + ' says thank you and shares the cake anyway.'),
        el('p', 'You got ' + coins + ' coins from the party bags.'),
        backButton4d()
      ]);
    });
  });
  show([
    el('h2', name + "'s birthday!"),
    el('p', 'Today is the ' + BDAYS4D[i] + '. ' + name + ' likes ' + PRESENTS4D[fav].like + '. What do you bring?'),
    row(buttons),
    list,
    backButton4d()
  ]);
}

// ---------- 78: the talent show ----------

var ACTS4D = ['juggles', 'spins round', 'sings', 'jumps', 'dances'];

function talentIntro4d() {
  stopMini();
  show([
    el('h2', 'Camp talent show'),
    el('p', 'Your friends and your pet do an act on the stage. Tap the stage to clap! The more you clap, the more they love it.'),
    row([button('Start the show!', 'big', talentPlay4d), button('Back', '', backToStory4d)])
  ]);
}

function talentPlay4d() {
  ensure4d();
  var cv = gameCanvas();
  var g = { t: 0, claps: 0, msg: 'Tap to clap!', bits: [] };
  var total = 6;    // five friends and then the pet
  g.step = function (dt) {
    g.t += dt;
    stepBits4c(g, dt);
    if (g.t >= total * 3 && !g.over) { g.over = true; talentEnd4d(g.claps); }
  };
  g.click = function (x, y) {
    g.claps += 1;
    confetti4c(g, x, y, 6);
    beep(500 + (g.claps % 5) * 80, 0.04);
    g.msg = r4dPick(['Clap clap!', 'Hooray!', 'More! More!', 'Bravo!']);
  };
  g.draw = function (c) {
    var act = Math.min(total - 1, Math.floor(g.t / 3)), at = g.t % 3;
    c.fillStyle = '#3a2a5a'; c.fillRect(0, 0, 480, 260);
    c.fillStyle = '#7a1f3a'; c.fillRect(0, 0, 40, 260); c.fillRect(440, 0, 40, 260);
    c.fillStyle = '#c8934a'; c.fillRect(40, 190, 400, 70);
    c.fillStyle = 'rgba(255,230,128,0.25)'; c.beginPath(); c.moveTo(210, 0); c.lineTo(160, 190); c.lineTo(320, 190); c.lineTo(270, 0); c.fill();
    // the audience (little heads) at the bottom
    for (var k = 0; k < 9; k++) { c.fillStyle = ['#d9482b', '#3f8fe0', '#3fae5f', '#e05fb5', '#f2c230'][k % 5]; c.beginPath(); c.arc(30 + k * 52, 250 + Math.sin(clock * 6 + k) * 2, 14, 0, 7); c.fill(); }
    var cx = 240, cy = 150;
    if (act < 5) {
      var look = FRIEND_LOOKS[act];
      var jump = act === 3 ? -Math.abs(Math.sin(at * 6)) * 26 : act === 4 ? Math.sin(at * 12) * 5 : 0;
      var face = act === 1 ? at * 8 : Math.PI / 2;
      drawHero(c, cx, cy + jump, look, face, act === 0 ? Math.sin(at * 10) * 0.5 + 0.5 : 0, 1.5, at * 12, 'none');
      if (act === 0) { for (var j = 0; j < 3; j++) { c.fillStyle = ['#ff7f50', '#ffd84a', '#7fd6ff'][j]; c.beginPath(); c.arc(cx - 26 + j * 26, cy - 60 - Math.abs(Math.sin(at * 8 + j * 2)) * 24, 6, 0, 7); c.fill(); } }
      if (act === 2) { c.fillStyle = '#ffd84a'; c.font = 'bold 22px Trebuchet MS, sans-serif'; c.fillText('la', cx + 24, cy - 40 - at * 6); c.fillText('la', cx - 40, cy - 30 + Math.sin(at * 9) * 6); }
      c.fillStyle = '#fff'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText(r4dFriend(act) + ' ' + ACTS4D[act] + '!', 240, 24);
    } else {
      c.fillStyle = '#fff'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      if (p.buddy && PETS[p.buddy]) {
        drawPetOn(c, p.buddy, cx, cy - Math.abs(Math.sin(at * 7)) * 20);
        c.fillText('Your ' + PETS[p.buddy].name + ' does a trick!', 240, 24);
      } else {
        drawHero(c, cx, cy, hero, Math.PI / 2, Math.sin(at * 8) * 0.5 + 0.5, 1.5, at * 12, 'none');
        c.fillText(hero.name + ' waves hello!', 240, 24);
      }
    }
    c.textAlign = 'left';
    drawBits4c(g, c);
    c.fillStyle = '#fff'; c.font = 'bold 14px Trebuchet MS, sans-serif';
    c.fillText('Claps: ' + g.claps, 50, 180);
    c.textAlign = 'right'; c.fillText(g.msg, 430, 180); c.textAlign = 'left';
  };
  show([el('h2', 'Talent show'), cv, row([button('Stop', '', backToStory4d)])]);
  startMini(cv, g);
}

function talentEnd4d(claps) {
  stopMini();
  var r = p.r4d;
  var coins = r4dClamp(2 + Math.floor(claps / 3), 2, 20);
  var first = !r.talent[level];
  r.talent[level] = true;
  p.coins += coins;
  if (first) for (var i = 0; i < 5; i++) addLike(i, 1);
  diary('Clapped ' + claps + ' times at the talent show.');
  show([
    el('h2', 'What a show!'),
    el('p', 'You clapped ' + claps + ' times. Everybody loved it.'),
    el('p', 'Prize: ' + coins + ' coins.' + (first ? ' Your friends feel closer to you!' : '')),
    row([button('Again', '', talentIntro4d), backButton4d()])
  ]);
}

// ---------- 79: the camp vote ----------

var TWISTS4D = [
  { id: 'sleepy', name: 'Sleepy monsters', help: 'The monsters are slower.' },
  { id: 'zoom', name: 'Zoom day', help: 'You run faster.' },
  { id: 'rich', name: 'Coin day', help: 'Every coin counts double.' }
];

function twistName4d(id) {
  var t = TWISTS4D.filter(function (x) { return x.id === id; })[0];
  return t ? t.name : id;
}

function voteScreen4d() {
  ensure4d();
  var r = p.r4d;
  if (r.vote) {
    show([el('h2', 'Camp vote'), el('p', 'The friends voted already: ' + twistName4d(r.vote) + '! It happens in your next fight.'), backButton4d()]);
    return;
  }
  if (r.voteDone[level]) {
    show([el('h2', 'Camp vote'), el('p', 'You had a vote this level already. Come back after your next level!'), backButton4d()]);
    return;
  }
  var cards = TWISTS4D.map(function (t, k) {
    var b = button(t.name, 'card', function () { runVote4d(k); });
    b.appendChild(el('small', t.help));
    return b;
  });
  show([
    el('h2', 'Camp vote'),
    el('p', 'Your friends vote on a twist for your next fight. Which twist do YOU want?'),
    row(cards),
    backButton4d()
  ]);
}

// You vote, then the five friends vote. The twist with the most votes wins. A tie goes to you.
function runVote4d(mine) {
  var r = p.r4d;
  var votes = [0, 0, 0], lines = [];
  votes[mine] += 1;
  for (var i = 0; i < 5; i++) {
    var pick = VOTE4D_RATE > 0 ? (Math.random() < 0.5 ? (i + level) % 3 : Math.floor(Math.random() * 3)) : 0;
    votes[pick] += 1;
    lines.push(r4dFriend(i) + ' votes ' + TWISTS4D[pick].name + '.');
  }
  var win = mine;
  for (var k = 0; k < 3; k++) if (votes[k] > votes[win]) win = k;
  r.vote = TWISTS4D[win].id;
  r.voteDone[level] = true;
  diary('The camp voted for: ' + TWISTS4D[win].name + '.');
  var box = el('p', lines.join(' '));
  box.style.fontSize = '14px';
  show([
    el('h2', TWISTS4D[win].name + ' wins!'),
    box,
    el('p', 'Votes: ' + TWISTS4D.map(function (t, k) { return t.name + ' ' + votes[k]; }).join(', ') + '. It happens in your next fight!'),
    backButton4d()
  ]);
}

// ---------- 80 and 81: the dragon egg and the growing dragon ----------

// Baby, kid and big. The dragon grows as you win more fights after it hatches.
var DSTAGES4D = [
  { name: 'Baby', from: 0, dmg: 1, cool: 1.8, size: 0.8, color: '#8fd36f' },
  { name: 'Kid', from: 6, dmg: 2, cool: 1.4, size: 1.1, color: '#3fae5f' },
  { name: 'Big', from: 14, dmg: 3, cool: 1.0, size: 1.5, color: '#2f8f6f' }
];
var DNAMES4D = ['Spark', 'Puff', 'Ember', 'Zippy', 'Nibbles', 'Blaze'];

function stage4d() {
  var n = p.r4d.dFights, s = 0;
  for (var i = 0; i < DSTAGES4D.length; i++) if (n >= DSTAGES4D[i].from) s = i;
  return s;
}

// Each fight counts for the egg, and after it hatches for the growing.
function countEgg4d() {
  var r = p.r4d;
  if (r.hatched) { r.dFights += 1; return; }
  if (!r.egg) return;
  r.eggF += 1;
  if (r.eggF >= 3) {
    r.hatched = true; r.dFights = 0;
    award('dragonfriend');
    diary('My dragon egg hatched! Its name is ' + r.dname + '.');
    toast('Your egg hatched! Say hello to ' + r.dname + '!');
  }
}

// My dragon follows the hero and spits little fireballs at monsters.
function tickDrake4d(dt) {
  var r = p.r4d;
  if (!(r.hatched && r.dOn)) { drake4d = null; return; }
  if (!drake4d) drake4d = { x: p.x - 40, y: p.y + 10, cool: 1 };
  var sd = DSTAGES4D[stage4d()];
  var gx = p.x - 46, gy = p.y - 30 + Math.sin(clock * 3) * 6;
  var gap = Math.hypot(gx - drake4d.x, gy - drake4d.y);
  if (gap > 4) {
    var step = Math.min(gap, (140 + gap * 3) * dt);
    drake4d.x += (gx - drake4d.x) / gap * step;
    drake4d.y += (gy - drake4d.y) / gap * step;
  }
  drake4d.cool -= dt;
  if (!fighting() || drake4d.cool > 0) return;
  var prey = null;
  monsters.forEach(function (m) {
    if (m.kind !== 'dummy' && m.kind !== 'tagger' && m.kind !== 'friendly' && (!prey || dist(m, drake4d) < dist(prey, drake4d))) prey = m;
  });
  if (!prey || dist(prey, drake4d) > 330) return;
  drake4d.cool = sd.cool;
  var fa = Math.atan2(prey.y - drake4d.y, prey.x - drake4d.x);
  shots.push({ x: drake4d.x, y: drake4d.y, vx: Math.cos(fa) * 400, vy: Math.sin(fa) * 400, r: 5 + stage4d() * 2, dmg: sd.dmg, fire: true });
}

// A dragon of a stage drawn at x, y. Used in fights, camp and on the dragon screen.
function drawDrake4d(c, x, y, stage, flapping) {
  var sd = DSTAGES4D[stage], s = sd.size, flap = flapping ? Math.sin(clock * 12) * 6 : 0;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = sd.color;
  c.beginPath(); c.moveTo(-8, 0); c.lineTo(-24, -12 + flap); c.lineTo(-10, 6); c.fill();
  c.beginPath(); c.moveTo(8, 0); c.lineTo(24, -12 + flap); c.lineTo(10, 6); c.fill();
  c.beginPath(); c.moveTo(-8, 6); c.lineTo(-22, 14); c.lineTo(-6, 12); c.fill();    // tail
  c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill();
  c.fillStyle = '#f2c230'; c.beginPath(); c.arc(0, 4, 6, 0, 7); c.fill();
  if (stage >= 1) { c.fillStyle = '#f2ead0'; c.beginPath(); c.moveTo(-7, -8); c.lineTo(-10, -17); c.lineTo(-3, -10); c.fill(); c.beginPath(); c.moveTo(7, -8); c.lineTo(10, -17); c.lineTo(3, -10); c.fill(); }
  if (stage >= 2) { c.fillStyle = '#ffd84a'; for (var k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(k * 6 - 3, -10); c.lineTo(k * 6, -16); c.lineTo(k * 6 + 3, -10); c.fill(); } }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-4, -2, 3, 0, 7); c.arc(4, -2, 3, 0, 7); c.fill();
  c.fillStyle = '#222'; c.fillRect(-5, -3, 2, 2); c.fillRect(3, -3, 2, 2);
  c.restore();
}

function dragonScreen4d() {
  ensure4d();
  var r = p.r4d;
  var cv = document.createElement('canvas');
  cv.width = 360; cv.height = 110; cv.style.borderRadius = '10px';
  var c = cv.getContext('2d');
  c.fillStyle = '#e8f2d8'; c.fillRect(0, 0, 360, 110);
  var stage = r.hatched ? stage4d() : -1;
  for (var k = 0; k < 3; k++) {
    var cx = 70 + k * 110, cy = 62;
    c.globalAlpha = (r.hatched && stage >= k) ? 1 : 0.28;
    drawDrake4d(c, cx, cy, k, false);
    c.globalAlpha = 1;
    c.fillStyle = '#334'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText(DSTAGES4D[k].name + (stage === k ? ' (now)' : ''), cx, 100);
  }
  c.textAlign = 'left';
  var parts = [el('h2', 'My dragon'), cv];
  if (!r.egg) {
    parts.push(el('p', 'No egg yet. Dragon eggs hide in story levels. Look for a spotty egg on the floor!'));
    parts.push(backButton4d());
  } else if (!r.hatched) {
    parts.push(el('p', 'You have a dragon egg! It is warm. It hatches after 3 fights. Fights so far: ' + r.eggF + ' of 3.'));
    parts.push(backButton4d());
  } else {
    var st = stage4d(), next = DSTAGES4D[st + 1];
    parts.push(el('p', r.dname + ' is a ' + DSTAGES4D[st].name.toLowerCase() + ' dragon and spits ' + (st === 0 ? 'small' : st === 1 ? 'strong' : 'big') + ' fireballs.' + (next ? ' It grows up after ' + Math.max(0, next.from - r.dFights) + ' more fights.' : ' It is all grown up!')));
    var names = DNAMES4D.map(function (n) {
      return button(n, 'pick' + (r.dname === n ? ' on' : ''), function () { r.dname = n; dragonScreen4d(); });
    });
    parts.push(row([el('label', 'Name')].concat(names)));
    parts.push(row([button('Comes along: ' + (r.dOn ? 'yes' : 'no'), 'pick' + (r.dOn ? ' on' : ''), function () { r.dOn = !r.dOn; dragonScreen4d(); }), backButton4d()]));
  }
  show(parts);
}

// ---------- 82: the secret club house ----------

var CLUB_WORDS4D = ['BANANA', 'PICKLE', 'WOBBLE', 'TURNIP', 'NOODLE', 'SPROUT'];

// The password and the friend who knows it are picked once for each game.
function clubInit4d() {
  ensure4d();
  var r = p.r4d;
  if (!r.pw) { r.pw = r4dPick(CLUB_WORDS4D); r.pwFriend = Math.floor(Math.random() * 5); }
}

// Friends who like you whisper the club word, in their talk screen.
// (camp.js loads after this file, so camp.js calls installCamp4d() near its end.)
function installCamp4d() {
  var oldTalkScreen4d = talkScreen;
  talkScreen = function (i, said) {
    oldTalkScreen4d(i, said);
    if (!p) return;
    clubInit4d();
    var r = p.r4d;
    if (i === r.pwFriend && heartsOf(i) >= 1) {
      var b = button(r.pwKnown ? 'Say the club word again' : 'Psst... any secrets?', '', function () {
        r.pwKnown = true;
        talkScreen(i, 'The secret club word is ' + r.pw + '. Shh! Say it at the club house door.');
      });
      screenEl.insertBefore(row([b]), screenEl.lastChild);
    }
  };
}

function clubDoor4d() {
  clubInit4d();
  var r = p.r4d;
  var buttons = CLUB_WORDS4D.map(function (w) {
    return button(w, 'pick', function () {
      if (w === r.pw) { r.pwKnown = true; clubInside4d(); }
      else clubDoorMsg4d('"' + w + '"? The door does not open. ' + (r.pwKnown ? 'Look at your notes!' : 'Maybe a friend who likes you knows the word.'));
    });
  });
  show([
    el('h2', 'Secret club house'),
    el('p', 'A little door with a sign: SECRET CLUB. Say the club word to get in.'),
    el('p', r.pwKnown ? 'Your friend told you the word: ' + r.pw + '.' : 'Which word is it? Friends who like you may know it.'),
    row(buttons),
    backButton4d()
  ]);
}

function clubDoorMsg4d(text) {
  clubDoor4d();
  screenEl.insertBefore(el('p', text), screenEl.children[2]);
}

var HANDSHAKES4D = ['Wiggle your fingers, bump elbows, then spin round twice.', 'Two high fives, one low five and a silly hop.', 'Clap three times, wave at the moon and say "boing".', 'Pat your head, rub your tummy and squeak like a mouse.'];
var shake4dN = 0;

function clubInside4d() {
  var r = p.r4d;
  if (!META.badges.clubhouse) award('clubhouse');
  var cv = document.createElement('canvas');
  cv.width = 360; cv.height = 120; cv.style.borderRadius = '10px';
  var c = cv.getContext('2d');
  c.fillStyle = '#6a4a2b'; c.fillRect(0, 0, 360, 120);
  c.fillStyle = '#8a6a3b'; c.fillRect(0, 84, 360, 36);
  c.fillStyle = '#c8473b'; c.fillRect(110, 8, 140, 28);
  c.fillStyle = '#ffe680'; c.font = 'bold 15px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText('SECRET CLUB', 180, 28);
  for (var i = 0; i < 5; i++) {
    c.fillStyle = ['#d9482b', '#3f8fe0', '#3fae5f', '#e05fb5', '#f2c230'][i];
    c.beginPath(); c.arc(40 + i * 70, 90, 14, Math.PI, 0); c.fill(); c.fillRect(26 + i * 70, 90, 28, 14);
  }
  c.fillStyle = '#ffd84a'; c.fillRect(150, 52, 60, 26); c.fillStyle = '#a07a1a'; c.fillRect(150, 62, 60, 4);
  c.textAlign = 'left';
  var opened = !!r.club[level];
  var note = el('p', opened ? 'The club chest is empty for now. A new treat comes after your next level.' : 'Welcome to the club, ' + hero.name + '! There is a treat in the club chest.');
  var buttons = [];
  if (!opened) buttons.push(button('Open the club chest', 'big', function () {
    r.club[level] = true;
    p.coins += 6;
    var s = Math.random() < 0.5 && typeof giveSticker3d === 'function' ? giveSticker3d(true) : '';
    clubInside4d();
    screenEl.insertBefore(el('p', 'You got 6 coins' + (s ? ' and a ' + s + ' sticker' : '') + '!'), screenEl.children[2]);
  }));
  buttons.push(button('Secret handshake', '', function () { shake4dN += 1; note.textContent = HANDSHAKES4D[shake4dN % HANDSHAKES4D.length]; }));
  buttons.push(button('Club rules', '', function () { note.textContent = 'Rule 1: Be kind. Rule 2: Share the snacks. Rule 3: No grown-ups (except to bring snacks).'; }));
  show([el('h2', 'Club house'), cv, note, row(buttons), backButton4d()]);
}

// ---------- 83: trade monster cards with friends ----------

// Every monster name from every myth world (the cards you can be offered).
function allMonsterNames4d() {
  var names = [];
  Object.keys(MYTHS).forEach(function (id) {
    ['small', 'mid', 'big', 'mini', 'boss'].forEach(function (k) {
      var m = MYTHS[id][k];
      if (m && m.name && names.indexOf(m.name) < 0) names.push(m.name);
    });
  });
  return names;
}

function cardColour4d(name) {
  var col = '#999';
  Object.keys(MYTHS).forEach(function (id) {
    ['small', 'mid', 'big', 'mini', 'boss'].forEach(function (k) { if (MYTHS[id][k] && MYTHS[id][k].name === name) col = MYTHS[id][k].color || col; });
  });
  return col;
}

// Cards you have two or more of.
function spareCards4d() {
  if (!META.cards) META.cards = {};
  return Object.keys(META.cards).filter(function (n) { return META.cards[n].c >= 2; });
}

function tradeScreen4d() {
  ensure4d();
  var buttons = [];
  for (var i = 0; i < 5; i++) {
    (function (i) {
      var done = p.r4d.trade[level + '.' + i];
      var b = button(r4dFriend(i) + (done ? ' (traded)' : ''), 'pick', function () { tradeWith4d(i); });
      if (done) b.style.opacity = 0.5;
      buttons.push(b);
    })(i);
  }
  show([
    el('h2', 'Trade cards'),
    el('p', 'Swap a spare card (one you have two of) for a new one. Each friend trades once in each level. Cards drop from monsters you beat.'),
    row(buttons),
    backButton4d()
  ]);
}

function tradeWith4d(i) {
  var r = p.r4d, key = level + '.' + i, name = r4dFriend(i);
  if (r.trade[key]) { show([el('h2', name), el('p', '"We already swapped today! Come back after your next level."'), button('Back', 'big', tradeScreen4d)]); return; }
  var pool = allMonsterNames4d();
  var offer = pool[(i * 7 + level * 3) % pool.length];
  var spares = spareCards4d();
  if (!META.cards) META.cards = {};
  if (META.cards[offer] && spares.indexOf(offer) < 0 && pool.length > 1) offer = pool[(i * 7 + level * 3 + 1) % pool.length];
  var swatch = el('div', '');
  swatch.style.cssText = 'width:60px;height:24px;border-radius:8px;border:2px solid #fff;background:' + cardColour4d(offer);
  var parts = [el('h2', 'Trade with ' + name), el('p', '"I have a ' + offer + ' card. I would like a spare card from you."'), swatch];
  if (!spares.length) {
    parts.push(el('p', 'You have no spare cards yet (two of the same). Beat more monsters, then come back!'));
    parts.push(button('Back', 'big', tradeScreen4d));
    show(parts);
    return;
  }
  var buttons = spares.slice(0, 8).map(function (n) {
    return button('Give ' + n, 'pick', function () {
      META.cards[n].c -= 1;
      var cd = META.cards[offer] || (META.cards[offer] = { c: 0, r: 0, s: 0, color: cardColour4d(offer) });
      cd.c += 1;
      r.trade[key] = true;
      addLike(i, 1);
      saveMeta();
      diary('Traded cards with ' + name + '.');
      show([el('h2', 'Swapped!'), el('p', name + ' gets your ' + n + ' card. You get a ' + offer + ' card.'), button('Back', 'big', tradeScreen4d)]);
    });
  });
  parts.push(row(buttons));
  parts.push(button('Not now', '', tradeScreen4d));
  show(parts);
}

// ---------- 85: the trophy room ----------

var TROPHIES4D = [
  { name: 'Bronze Boot', at: 0.05, col: '#b8743a' },
  { name: 'Silver Cup', at: 0.15, col: '#c8d0dc' },
  { name: 'Golden Cup', at: 0.3, col: '#f2c230' },
  { name: 'Star Trophy', at: 0.5, col: '#ffe34a' },
  { name: 'Big Crown', at: 0.7, col: '#e2572b' },
  { name: 'Rainbow Cup', at: 0.9, col: 'rainbow' }
];

// How many badges you need for each trophy: a share of all badges.
function trophyNeed4d(i) { return Math.max(i + 1, Math.round(BADGES.length * TROPHIES4D[i].at)); }

function trophyCount4d() {
  var n = r4dBadgeCount(), got = 0;
  for (var i = 0; i < TROPHIES4D.length; i++) if (n >= trophyNeed4d(i)) got += 1;
  return got;
}

function trophyScreen4d() {
  var n = r4dBadgeCount();
  var cv = document.createElement('canvas');
  cv.width = 420; cv.height = 130; cv.style.borderRadius = '10px';
  var c = cv.getContext('2d');
  c.fillStyle = '#4a3320'; c.fillRect(0, 0, 420, 130);
  c.fillStyle = '#7a5a3a'; c.fillRect(0, 70, 420, 8); c.fillRect(0, 124, 420, 6);
  TROPHIES4D.forEach(function (t, i) {
    var x = 40 + i * 68, got = n >= trophyNeed4d(i);
    c.globalAlpha = got ? 1 : 0.3;
    c.fillStyle = t.col === 'rainbow' ? 'hsl(' + (i * 60 + 200) % 360 + ',80%,60%)' : t.col;
    c.beginPath(); c.moveTo(x - 16, 28); c.lineTo(x + 16, 28); c.lineTo(x + 11, 54); c.lineTo(x - 11, 54); c.fill();
    c.fillRect(x - 3, 54, 6, 10); c.fillRect(x - 12, 64, 24, 6);
    c.strokeStyle = c.fillStyle; c.lineWidth = 3; c.beginPath(); c.arc(x - 17, 36, 6, 1.5, 4.7); c.stroke(); c.beginPath(); c.arc(x + 17, 36, 6, -1.6, 1.6); c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = '#fff'; c.font = '10px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText(got ? t.name : trophyNeed4d(i) + ' badges', x, 94);
  });
  var next = -1;
  for (var i = 0; i < TROPHIES4D.length; i++) if (n < trophyNeed4d(i)) { next = i; break; }
  show([
    el('h2', 'Trophy room'),
    cv,
    el('p', 'You have ' + n + ' of ' + BADGES.length + ' badges and ' + trophyCount4d() + ' of ' + TROPHIES4D.length + ' trophies.' + (next >= 0 ? ' Next: the ' + TROPHIES4D[next].name + ' at ' + trophyNeed4d(next) + ' badges.' : ' You have every trophy!')),
    backButton4d()
  ]);
}

// ---------- 97: pet colours and outfits ----------

var PETCOLS4D = [
  { id: '', name: 'Normal', c: '#cccccc' }, { id: '#e05fb5', name: 'Pink', c: '#e05fb5' }, { id: '#3f8fe0', name: 'Blue', c: '#3f8fe0' },
  { id: '#8f5fe0', name: 'Purple', c: '#8f5fe0' }, { id: '#ffd84a', name: 'Gold', c: '#ffd84a' }, { id: '#4ad8e8', name: 'Teal', c: '#4ad8e8' },
  { id: '#ff7a2b', name: 'Orange', c: '#ff7a2b' }, { id: '#ffffff', name: 'Snowy', c: '#ffffff' }
];
var PETOUTFITS4D = ['None', 'Scarf', 'Bow tie', 'Cape', 'Sunglasses', 'Medal'];

// After the hat is drawn, the colour wash and the outfit go on (the drawing is already moved to the pet).
var oldPetHat4d = petHat;
petHat = function (c, a) {
  oldPetHat4d(c, a);
  if (!p || a.type !== p.buddy || !p.r4d) return;
  var r = p.r4d, head = (typeof PET_HEADS !== 'undefined' && PET_HEADS[a.type]) || [0, -10];
  if (r.petColour) {
    c.fillStyle = r.petColour; c.globalAlpha = 0.45;
    c.beginPath(); c.ellipse(0, 2, 15, 11, 0, 0, 7); c.fill();
    c.globalAlpha = 1;
  }
  var o = r.petOutfit;
  if (o === 'Scarf') { c.fillStyle = '#d9482b'; c.fillRect(-9, head[1] + 9, 18, 4); c.fillRect(5, head[1] + 9, 4, 11); }
  else if (o === 'Bow tie') { c.fillStyle = '#e05fb5'; c.beginPath(); c.moveTo(0, head[1] + 12); c.lineTo(-8, head[1] + 7); c.lineTo(-8, head[1] + 17); c.fill(); c.beginPath(); c.moveTo(0, head[1] + 12); c.lineTo(8, head[1] + 7); c.lineTo(8, head[1] + 17); c.fill(); }
  else if (o === 'Cape') { c.fillStyle = '#c8473b'; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-22, 16); c.lineTo(-4, 12); c.fill(); }
  else if (o === 'Sunglasses') { c.fillStyle = '#111'; c.fillRect(head[0] - 8, head[1] - 3, 16, 5); }
  else if (o === 'Medal') { c.fillStyle = '#d9482b'; c.fillRect(-2, head[1] + 9, 4, 6); c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(0, head[1] + 17, 4, 0, 7); c.fill(); }
};

function petLookScreen4d() {
  ensure4d();
  var r = p.r4d;
  if (!p.buddy || !PETS[p.buddy]) {
    show([el('h2', 'Pet looks'), el('p', 'You need a pet first! Visit the pet pen in the village and pick one.'), backButton4d()]);
    return;
  }
  var cv = document.createElement('canvas');
  cv.width = 150; cv.height = 90; cv.style.borderRadius = '10px';
  var c = cv.getContext('2d');
  c.fillStyle = '#9fd68a'; c.fillRect(0, 0, 150, 90);
  drawPetOn(c, p.buddy, 75, 52);
  var cols = PETCOLS4D.map(function (k) {
    var b = el('button', '', 'swatch' + (r.petColour === k.id ? ' on' : ''));
    b.style.background = k.c;
    b.title = k.name;
    b.addEventListener('click', function () { r.petColour = k.id; petLookScreen4d(); });
    return b;
  });
  var outs = PETOUTFITS4D.map(function (o) {
    var on = (r.petOutfit || 'None') === o;
    return button(o, 'pick' + (on ? ' on' : ''), function () { r.petOutfit = o === 'None' ? '' : o; petLookScreen4d(); });
  });
  show([
    el('h2', 'Pet looks'),
    cv,
    row([el('label', 'Colour')].concat(cols)),
    row(outs),
    backButton4d()
  ]);
}

// ---------- 98: the daily fortune cookie ----------

var FORTUNES4D = [
  'You will find something yummy before lunch.', 'A very friendly bug will say hello to you.', 'Today is a good day to wear your best socks.',
  'Someone is thinking about how kind you are.', 'You will do a funny dance and nobody will mind.', 'A tiny cloud will follow you. Wave at it.',
  'Your next big idea will be shaped like a banana.', 'You are braver than a dragon in a bath.', 'A secret is hiding behind a bush. Go and look!',
  'Soon you will laugh so hard that you hiccup.', 'The best treasure is a friend who shares snacks.', 'Something round and good is coming your way.',
  'You will make a monster giggle.', 'Today your sword is extra shiny.', 'A rainbow is planning a surprise for you.',
  'You are going to learn something super cool.', 'Be kind to a snail. It has had a long day.', 'Your luckiest number comes with sprinkles.',
  'Good things come to heroes who hop.', 'A wise owl thinks you are brilliant.', 'You will have a great idea in the bath.',
  'Today a pudding will wobble just for you.', 'Wear a big smile. It goes with everything.', 'A dragon somewhere is happy because of you.'
];

function cookieScreen4d() {
  var m = meta4d();
  var cv = document.createElement('canvas');
  cv.width = 200; cv.height = 90; cv.style.borderRadius = '10px';
  var c = cv.getContext('2d');
  c.fillStyle = '#f7e9c8'; c.fillRect(0, 0, 200, 90);
  var open = m.cookie === today();
  c.fillStyle = '#d99a3a';
  if (open) {
    c.beginPath(); c.arc(70, 56, 28, Math.PI * 0.9, Math.PI * 1.9); c.lineTo(70, 56); c.fill();
    c.beginPath(); c.arc(130, 56, 28, Math.PI * 1.1, Math.PI * 2.1); c.lineTo(130, 56); c.fill();
    c.fillStyle = '#fff'; c.fillRect(80, 40, 40, 14);
  } else {
    c.beginPath(); c.ellipse(100, 52, 44, 26, 0, Math.PI, 0); c.fill();
    c.beginPath(); c.ellipse(100, 52, 44, 12, 0, 0, Math.PI); c.fill();
    c.fillStyle = '#b87a2a'; c.beginPath(); c.arc(100, 52, 14, 0, 7); c.fill();
  }
  var parts = [el('h2', 'Fortune cookie'), cv];
  if (open) {
    parts.push(el('p', 'Your fortune today: "' + m.cookieText + '"'));
    parts.push(el('p', 'Come back tomorrow for a new cookie!'));
  } else {
    parts.push(el('p', 'A fresh cookie! There is one every day. Crack it open to read your fortune and find a small prize.'));
    parts.push(button('Crack it!', 'big', function () {
      m.cookie = today();
      m.cookieText = r4dPick(FORTUNES4D);
      var n = 2 + Math.floor(Math.random() * 4);
      p.coins += n;
      saveMeta();
      beep(880, 0.1);
      cookieScreen4d();
      screenEl.insertBefore(el('p', 'Crunch! There were ' + n + ' coins inside, too.'), screenEl.children[3] || null);
    }));
  }
  parts.push(backButton4d());
  show(parts);
}

// ---------- 89: the monster maker (three slots, used in the level maker and the practice arena) ----------

var MONSTER_COLS4D = ['#8f5fe0', '#e2572b', '#3fae5f', '#3f8fe0', '#f2c230', '#e05fb5', '#4ad8e8', '#8a8a96'];
var MONSTER_NAMES4D = ['Blobbo', 'Grumpkin', 'Wobbler', 'Snorfle', 'Zigzag', 'Pudding', 'Bumble', 'Fuzzball', 'Noodle', 'Chompy', 'Squishy', 'Tootle'];
var MONSTER_SIZES4D = [{ n: 'Small', r: 12, dmg: 1 }, { n: 'Middle', r: 18, dmg: 1 }, { n: 'Big', r: 28, dmg: 2 }];
var MONSTER_SPEEDS4D = [{ n: 'Slow', v: 50 }, { n: 'Medium', v: 85 }, { n: 'Fast', v: 130 }];
var MONSTER_LOOKS4D = ['Plain', 'Horns', 'Ears', 'Wings', 'Tail', 'One eye'];

// Makes the three kinds "mon4d0", "mon4d1" and "mon4d2" out of the saved designs, so spawn() can use them.
function registerMons4d() {
  var m = meta4d();
  m.mons.forEach(function (d, i) {
    if (!d || i > 2) return;
    var sz = MONSTER_SIZES4D[r4dClamp(d.size, 0, 2)], sp = MONSTER_SPEEDS4D[r4dClamp(d.speed, 0, 2)];
    KINDS['mon4d' + i] = { r: sz.r, hp: r4dClamp(d.hp, 1, 12), speed: sp.v, dmg: sz.dmg };
    var look = { name: String(d.name || 'My monster'), color: String(d.color || '#8f5fe0') };
    if (d.look === 'Horns') look.horns = true;
    if (d.look === 'Ears') look.ears = true;
    if (d.look === 'Wings') look.wings = true;
    if (d.look === 'Tail') look.tail = true;
    if (d.look === 'One eye') look.oneEye = true;
    SPECIAL_LOOKS['mon4d' + i] = look;
  });
}

// A monster picture on a canvas (the same drawing as in a fight).
function drawMonsterOn4d(c, x, y, kind, scale) {
  var real = ctx, k = KINDS[kind], look = SPECIAL_LOOKS[kind] || myth[kind];
  if (!k || !look) return;
  var m = { kind: kind, look: look, x: 0, y: 0, r: k.r, hp: 1, maxHp: 1, flash: 0, frozen: 0, t: 0, heads: 1, wait: 0, style: null, kx: 0, ky: 0 };
  ctx = c;
  try { c.save(); c.translate(x, y); c.scale(scale, scale); drawMonster(m); c.restore(); } finally { ctx = real; }
}

var draft4d = null;
var slot4d = 0;

function monsterMaker4d(slot) {
  var m = meta4d();
  slot4d = r4dClamp(typeof slot === 'number' ? slot : slot4d, 0, 2);
  var saved = m.mons[slot4d];
  if (!draft4d || draft4d.slot !== slot4d) {
    draft4d = saved ? { slot: slot4d, name: saved.name, color: saved.color, size: saved.size, speed: saved.speed, hp: saved.hp, look: saved.look }
      : { slot: slot4d, name: MONSTER_NAMES4D[slot4d], color: MONSTER_COLS4D[slot4d], size: 1, speed: 1, hp: 4, look: 'Plain' };
  }
  var d = draft4d;
  var again = function () { monsterMaker4d(slot4d); };
  var cv = document.createElement('canvas');
  cv.width = 150; cv.height = 76; cv.style.borderRadius = '10px';
  var c = cv.getContext('2d');
  c.fillStyle = '#9fd68a'; c.fillRect(0, 0, 150, 76);
  // draw it with a temporary kind
  var save = { k: KINDS.mon4dx, l: SPECIAL_LOOKS.mon4dx };
  var sz = MONSTER_SIZES4D[d.size], sp = MONSTER_SPEEDS4D[d.speed];
  KINDS.mon4dx = { r: sz.r, hp: d.hp, speed: sp.v, dmg: sz.dmg };
  var look = { name: d.name, color: d.color };
  if (d.look === 'Horns') look.horns = true;
  if (d.look === 'Ears') look.ears = true;
  if (d.look === 'Wings') look.wings = true;
  if (d.look === 'Tail') look.tail = true;
  if (d.look === 'One eye') look.oneEye = true;
  SPECIAL_LOOKS.mon4dx = look;
  drawMonsterOn4d(c, 75, 44, 'mon4dx', Math.min(1.2, 26 / sz.r));
  delete KINDS.mon4dx; delete SPECIAL_LOOKS.mon4dx;
  if (save.k) KINDS.mon4dx = save.k;
  c.fillStyle = "#c0283a"; c.font = "bold 12px Trebuchet MS, sans-serif"; c.fillText("Hearts: " + d.hp, 4, 72);
  function small(b) { b.style.padding = '6px 10px'; b.style.fontSize = '15px'; return b; }
  var slots = [0, 1, 2].map(function (i) { return small(button('Slot ' + (i + 1) + (m.mons[i] ? '*' : ''), 'pick' + (i === slot4d ? ' on' : ''), function () { draft4d = null; monsterMaker4d(i); })); });
  var cols = MONSTER_COLS4D.map(function (col) {
    var b = el('button', '', 'swatch' + (d.color === col ? ' on' : ''));
    b.style.background = col;
    b.addEventListener('click', function () { d.color = col; again(); });
    return b;
  });
  var sizes = MONSTER_SIZES4D.map(function (s, i) { return small(button(s.n, 'pick' + (d.size === i ? ' on' : ''), function () { d.size = i; again(); })); });
  var speeds = MONSTER_SPEEDS4D.map(function (s, i) { return small(button(s.n, 'pick' + (d.speed === i ? ' on' : ''), function () { d.speed = i; again(); })); });
  var looks = MONSTER_LOOKS4D.map(function (s) { return small(button(s, 'pick' + (d.look === s ? ' on' : ''), function () { d.look = s; again(); })); });
  show([
    el('h2', 'Monster maker'),
    row([cv, el('p', d.name + ': ' + sz.n + ', ' + sp.n.toLowerCase() + ', ' + d.hp + ' hearts, ' + d.look.toLowerCase() + '.')]),
    row(slots.concat([small(button('New name', '', function () { d.name = MONSTER_NAMES4D[(MONSTER_NAMES4D.indexOf(d.name) + 1) % MONSTER_NAMES4D.length]; again(); }))])),
    row(cols),
    row(sizes.concat(speeds)),
    row(looks),
    row([small(button('Fewer hearts', '', function () { d.hp = Math.max(1, d.hp - 1); again(); })), small(button('More hearts', '', function () { d.hp = Math.min(12, d.hp + 1); again(); })),
      button('Save it!', 'big', function () {
        m.mons[slot4d] = { name: d.name, color: d.color, size: d.size, speed: d.speed, hp: d.hp, look: d.look };
        saveMeta(); registerMons4d();
        draft4d = null;
        toast(d.name + ' is saved! Use it in the level maker.');
        monsterMaker4d(slot4d);
      }), small(button('Back', '', function () { draft4d = null; backToStory4d(); }))])
  ]);
}

// ---------- 90 and 91: the level maker with more tools, and level codes ----------

var MAKER_GROUNDS4D = MAKER_GROUNDS.concat(['#f0c8dc', '#b6e3c6']);

// Every tool: id (saved in the level), code (one letter in the level code), group and colour.
var TOOLS4D = [
  { id: 'small', code: 'S', name: 'Small', group: 'basic', color: '#b565c9' },
  { id: 'mid', code: 'M', name: 'Middle', group: 'basic', color: '#e8e4d0' },
  { id: 'big', code: 'G', name: 'Big', group: 'basic', color: '#c9853f' },
  { id: 'mini', code: 'N', name: 'Mini boss', group: 'more', color: '#c93f6f' },
  { id: 'boss', code: 'Q', name: 'Big boss', group: 'more', color: '#7a1f3a' },
  { id: 'mon4d0', code: 'X', name: 'Mine 1', group: 'more', color: '#8f5fe0' },
  { id: 'mon4d1', code: 'Y', name: 'Mine 2', group: 'more', color: '#3fae5f' },
  { id: 'mon4d2', code: 'Z', name: 'Mine 3', group: 'more', color: '#3f8fe0' },
  { id: 'lava', code: 'L', name: 'Lava', group: 'basic', color: '#ff6a1f' },
  { id: 'spike', code: 'K', name: 'Spikes', group: 'basic', color: '#d9dde6' },
  { id: 'boulder', code: 'R', name: 'Boulder', group: 'floor', color: '#8a8a96' },
  { id: 'chest', code: 'C', name: 'Chest', group: 'basic', color: '#8a5a2b' },
  { id: 'barrel', code: 'A', name: 'Barrel', group: 'floor', color: '#9a6a3a' },
  { id: 'mushroom', code: 'U', name: 'Bouncy mushroom', group: 'floor', color: '#d9482b' },
  { id: 'bush', code: 'H', name: 'Hiding bush', group: 'floor', color: '#3f8f4f' },
  { id: 'pad', code: 'P', name: 'Speed pad', group: 'floor', color: '#3f8fe0' },
  { id: 'fountain', code: 'F', name: 'Fountain', group: 'floor', color: '#4ad8e8' },
  { id: 'shrine', code: 'W', name: 'Shrine', group: 'floor', color: '#ffd84a' }
];
var GROUPS4D = [{ id: 'basic', name: 'Basics' }, { id: 'more', name: 'Bosses and mine' }, { id: 'floor', name: 'Floor things' }];

function toolById4d(id) { return TOOLS4D.filter(function (t) { return t.id === id; })[0]; }
function toolByCode4d(code) { return TOOLS4D.filter(function (t) { return t.code === code; })[0]; }
function isMonsterTool4d(id) { return ['small', 'mid', 'big', 'mini', 'boss', 'mon4d0', 'mon4d1', 'mon4d2'].indexOf(id) >= 0; }

// Makes sure the saved level is a sensible shape (old saves, or a broken one).
function levelData4d() {
  var lv = META.custom;
  if (!lv || typeof lv !== 'object') lv = META.custom = { ground: MAKER_GROUNDS4D[0], things: [] };
  if (typeof lv.ground !== 'string') lv.ground = MAKER_GROUNDS4D[0];
  if (!(lv.things instanceof Array)) lv.things = [];
  lv.things = lv.things.filter(function (t) { return t && typeof t.x === 'number' && typeof t.y === 'number' && toolById4d(t.t); });
  return lv;
}

// One thing, drawn small for the maker picture (half size).
function drawThing4d(c, t) {
  var tool = toolById4d(t.t), x = t.x / 2, y = t.y / 2;
  if (!tool) return;
  var col = tool.color;
  if (t.t.indexOf('mon4d') === 0) { var d = meta4d().mons[+t.t.slice(5)]; if (d) col = d.color; }
  c.fillStyle = col;
  if (isMonsterTool4d(t.t)) {
    var rad = t.t === 'big' ? 13 : t.t === 'mid' ? 8 : t.t === 'boss' ? 17 : t.t === 'mini' ? 12 : 6;
    c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
    c.fillStyle = '#222'; c.fillRect(x - rad * 0.4 - 1, y - 2, 2, 2); c.fillRect(x + rad * 0.4 - 1, y - 2, 2, 2);
    if (t.t === 'boss' || t.t === 'mini') { c.fillStyle = '#ffd84a'; c.fillRect(x - 5, y - rad - 4, 10, 4); }
  } else if (t.t === 'chest') { c.fillRect(x - 8, y - 6, 16, 12); }
  else if (t.t === 'spike') { c.beginPath(); c.moveTo(x, y - 10); c.lineTo(x + 9, y + 8); c.lineTo(x - 9, y + 8); c.fill(); }
  else if (t.t === 'lava') { c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); }
  else if (t.t === 'boulder') { c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.fillStyle = '#6a6a76'; c.beginPath(); c.arc(x - 3, y - 3, 3, 0, 7); c.fill(); }
  else if (t.t === 'barrel') { c.fillRect(x - 6, y - 8, 12, 16); c.fillStyle = '#5a3a1a'; c.fillRect(x - 6, y - 3, 12, 2); }
  else if (t.t === 'mushroom') { c.beginPath(); c.arc(x, y, 10, Math.PI, 0); c.fill(); c.fillStyle = '#f4ead0'; c.fillRect(x - 3, y, 6, 8); }
  else if (t.t === 'bush') { c.beginPath(); c.arc(x - 6, y, 8, 0, 7); c.arc(x + 6, y, 8, 0, 7); c.arc(x, y - 6, 8, 0, 7); c.fill(); }
  else if (t.t === 'pad') { c.fillRect(x - 11, y - 7, 22, 14); c.fillStyle = '#fff'; c.fillRect(x - 3, y - 4, 6, 8); }
  else if (t.t === 'fountain') { c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
  else if (t.t === 'shrine') { c.fillRect(x - 8, y - 4, 16, 12); c.beginPath(); c.moveTo(x - 10, y - 4); c.lineTo(x, y - 14); c.lineTo(x + 10, y - 4); c.fill(); }
  else { c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill(); }
}

function editorScreen4d(back) {
  registerMons4d();
  var lv = levelData4d();
  var tool = 'small', group = 'basic';
  var cv = document.createElement('canvas');
  cv.width = 400; cv.height = 250;
  cv.style.borderRadius = '8px'; cv.style.width = '320px'; cv.style.height = '202px'; cv.style.cursor = 'crosshair'; cv.style.touchAction = 'none';
  var c = cv.getContext('2d');
  var note = el('p', 'Pick a thing, then tap the picture to put it there. Things: ' + lv.things.length + ' of 50.');
  note.style.fontSize = '15px';
  var toolRow = row([]), tabRow = row([]);

  function redraw() {
    c.fillStyle = lv.ground; c.fillRect(0, 0, 400, 250);
    lv.things.forEach(function (t) { drawThing4d(c, t); });
    c.fillStyle = '#fff'; c.fillRect(197, 112, 6, 26);    // where the hero starts
    note.textContent = 'Pick a thing, then tap the picture to put it there. Things: ' + lv.things.length + ' of 50.';
  }
  function small(b) { b.style.padding = '6px 10px'; b.style.fontSize = '15px'; return b; }
  function drawTools() {
    toolRow.innerHTML = ''; tabRow.innerHTML = '';
    GROUPS4D.forEach(function (g) {
      tabRow.appendChild(small(button(g.name, 'pick' + (group === g.id && tool !== 'rub' ? ' on' : ''), function () { group = g.id; tool = TOOLS4D.filter(function (t) { return t.group === g.id; })[0].id; drawTools(); })));
    });
    tabRow.appendChild(small(button('Rub out', 'pick' + (tool === 'rub' ? ' on' : ''), function () { tool = 'rub'; drawTools(); })));
    TOOLS4D.filter(function (t) { return t.group === group; }).forEach(function (t) {
      var name = t.name;
      if (t.id.indexOf('mon4d') === 0) { var d = meta4d().mons[+t.id.slice(5)]; name = d ? d.name : 'Empty slot'; }
      toolRow.appendChild(small(button(name, 'pick' + (tool === t.id ? ' on' : ''), function () { tool = t.id; drawTools(); })));
    });
    if (group === 'more') toolRow.appendChild(small(button('Make monsters', '', function () { monsterMaker4d(0); })));
  }

  cv.addEventListener('pointerdown', function (e) {
    var box = cv.getBoundingClientRect();
    var x = (e.clientX - box.left) / box.width * W, y = (e.clientY - box.top) / box.height * H;
    if (tool === 'rub') {
      lv.things = lv.things.filter(function (t) { return Math.hypot(t.x - x, t.y - y) > 34; });
    } else if (tool.indexOf('mon4d') === 0 && !meta4d().mons[+tool.slice(5)]) {
      note.textContent = 'That slot is empty. Press "Make monsters" to design one!'; return;
    } else if (lv.things.length >= 50) {
      note.textContent = 'That is plenty! Rub something out to add more.'; return;
    } else if (Math.hypot(x - W / 2, y - H / 2) < 70) {
      note.textContent = 'Not on top of the hero! That is the white mark.'; return;
    } else {
      lv.things.push({ t: tool, x: Math.round(x), y: Math.round(y) });
    }
    saveMeta();
    redraw();
  });
  var grounds = MAKER_GROUNDS4D.map(function (color) {
    var b = el('button', '', 'swatch' + (lv.ground === color ? ' on' : ''));
    b.style.background = color;
    b.addEventListener('click', function () { lv.ground = color; saveMeta(); redraw(); Array.prototype.forEach.call(grounds, function (g) { g.className = 'swatch' + (g === b ? ' on' : ''); }); });
    return b;
  });
  drawTools();
  show([
    el('h2', 'Level maker'),
    note,
    cv,
    tabRow,
    toolRow,
    row(grounds),
    row([
      button('Play it!', 'big', function () {
        if (!lv.things.some(function (t) { return isMonsterTool4d(t.t); })) { note.textContent = 'Put at least one monster in first!'; return; }
        playCustom4d();
      }),
      small(button('Level code', '', function () { levelCodeScreen4d(back); })),
      small(button('Clear', '', function () { lv.things = []; saveMeta(); redraw(); })),
      small(button('Back', '', back))
    ])
  ]);
  redraw();
}
editorScreen = editorScreen4d;

// Puts one thing from the maker onto the floor at its spot.
function placeThing4d(t) {
  var tool = toolById4d(t.t);
  if (!tool) return;
  if (isMonsterTool4d(t.t)) {
    spawn(KINDS[t.t] ? t.t : 'small', t.x, t.y);
  } else if (t.t === 'chest') {
    chests.push({ x: t.x, y: t.y, open: false });
  } else if (t.t === 'lava' || t.t === 'spike') {
    hazards.push({ type: t.t, x: t.x, y: t.y, r: t.t === 'lava' ? 30 : 21, t: Math.random() * 3 });
  } else if (t.t === 'boulder') {
    hazards.push({ type: 'roll', x: t.x, y: t.y, vx: t.x < W / 2 ? 140 : -140, r: 26 });
  } else if (FURN_MAKERS[t.t]) {
    var n = furniture.length;
    FURN_MAKERS[t.t](1);
    for (var i = n; i < furniture.length; i++) { furniture[i].x = t.x; furniture[i].y = t.y; }
  }
}

// Plays the level you made (this version knows all the new tools).
function playCustom4d() {
  registerMons4d();
  var lv = levelData4d();
  startPlace({
    id: 'custom', name: 'My level', ground: lv.ground, custom: true, wave: {},
    lightText: lv.ground === '#6a3a30' || lv.ground === '#3a2a4a' || lv.ground === '#2f6f9f',
    setup: function () { lv.things.forEach(placeThing4d); }
  });
}
playCustom = playCustom4d;

// --- the level code: a short text for a whole level ---

// A check letter: add up all the letters and numbers.
function checkChar4d(text) {
  var n = 0;
  for (var i = 0; i < text.length; i++) n = (n * 7 + text.charCodeAt(i)) % 36;
  return n.toString(36).toUpperCase();
}

// Level to code. Example: MH2-SA1B3-... Only capital letters and numbers, so it is easy to copy.
function encodeLevel4d(lv) {
  var gi = Math.max(0, MAKER_GROUNDS4D.indexOf(lv.ground));
  var body = 'MH' + gi;
  lv.things.slice(0, 50).forEach(function (t) {
    var tool = toolById4d(t.t);
    if (!tool) return;
    var gx = r4dClamp(Math.round((t.x - 12) / 25), 0, 31), gy = r4dClamp(Math.round((t.y - 12) / 25), 0, 19);
    body += tool.code + gx.toString(36).toUpperCase() + gy.toString(36).toUpperCase();
  });
  body += checkChar4d(body);
  return body.replace(/(.{6})(?=.)/g, '$1-');
}

// Code to level. Never throws. Gives { ok: true, lv, note } or { ok: false, msg }.
function decodeLevel4d(text) {
  try {
    var s = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!s) return { ok: false, msg: 'The box is empty. Type or paste a level code first.' };
    if (s.indexOf('MH') !== 0) return { ok: false, msg: 'A level code starts with MH. Check the first letters.' };
    if (s.length < 4) return { ok: false, msg: 'That code is too short. Did the end get left off?' };
    var body = s.slice(0, -1);
    if (checkChar4d(body) !== s.slice(-1)) return { ok: false, msg: 'Some letters look wrong. Check each one carefully (is that a zero or an O?).' };
    var gi = parseInt(s.charAt(2), 10);
    if (!(gi >= 0 && gi < MAKER_GROUNDS4D.length)) return { ok: false, msg: 'The floor colour in the code is not one I know.' };
    var rest = body.slice(3);
    if (rest.length % 3 !== 0) return { ok: false, msg: 'The code has a missing letter somewhere.' };
    if (rest.length / 3 > 50) return { ok: false, msg: 'That level has too many things. The most is 50.' };
    var things = [], missing = false;
    for (var i = 0; i < rest.length; i += 3) {
      var tool = toolByCode4d(rest.charAt(i)), gx = parseInt(rest.charAt(i + 1), 36), gy = parseInt(rest.charAt(i + 2), 36);
      if (!tool) return { ok: false, msg: 'I do not know the thing "' + rest.charAt(i) + '".' };
      if (!(gx >= 0 && gx <= 31 && gy >= 0 && gy <= 19)) return { ok: false, msg: 'A thing is outside the picture.' };
      if (tool.id.indexOf('mon4d') === 0 && !meta4d().mons[+tool.id.slice(5)]) missing = true;
      things.push({ t: tool.id, x: gx * 25 + 12, y: gy * 25 + 12 });
    }
    return { ok: true, lv: { ground: MAKER_GROUNDS4D[gi], things: things }, note: missing ? 'You have not made some of the monsters in this level yet. Small monsters will stand in for them.' : '' };
  } catch (e) {
    return { ok: false, msg: 'That code did not work. Check it and try again.' };
  }
}

function levelCodeScreen4d(back) {
  var lv = levelData4d();
  var msg = el('p', 'Make a code to share your level. Or paste a friend\'s code in the box and press Load.');
  var box = document.createElement('textarea');
  box.rows = 3; box.cols = 36; box.setAttribute('spellcheck', 'false'); box.setAttribute('aria-label', 'Level code');
  box.style.cssText = 'font:inherit;font-size:16px;padding:6px 10px;border-radius:10px;border:0;width:420px;max-width:90%;resize:none;';
  box.value = '';
  show([
    el('h2', 'Level code'),
    msg,
    box,
    row([
      button('Make my code', '', function () { box.value = encodeLevel4d(lv); msg.textContent = 'Here is your code! Copy it for a friend.'; box.focus(); box.select(); }),
      button('Copy', '', function () {
        if (!box.value) box.value = encodeLevel4d(lv);
        var done = false;
        try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(box.value).catch(function () {}); done = true; } } catch (e) {}
        try { box.focus(); box.select(); } catch (e2) {}
        msg.textContent = done ? 'Copied! If it did not work, press Ctrl and C while the text is chosen.' : 'The text is chosen. Press Ctrl and C to copy it.';
      }),
      button('Load this code', 'big', function () {
        var res = decodeLevel4d(box.value);
        if (!res.ok) { msg.textContent = res.msg; return; }
        META.custom = res.lv; saveMeta();
        msg.textContent = 'Level loaded with ' + res.lv.things.length + ' things! ' + res.note;
      })
    ]),
    row([button('Back to the maker', '', function () { editorScreen4d(back); })])
  ]);
}

// ---------- 88: the practice arena ----------

var PRACTICE_KINDS4D = ['small', 'mid', 'big', 'mini', 'slime', 'ghost', 'archer', 'spider', 'bomber', 'worm', 'shielded', 'sleepy', 'mon4d0', 'mon4d1', 'mon4d2'];
var practice4d = {};

function practiceKinds4d() {
  registerMons4d();
  return PRACTICE_KINDS4D.filter(function (k) { return KINDS[k] && (SPECIAL_LOOKS[k] || (myth && myth[k])); });
}

function practiceName4d(k) { return (SPECIAL_LOOKS[k] && SPECIAL_LOOKS[k].name) || (myth && myth[k] && myth[k].name) || k; }

function practiceScreen4d() {
  var kinds = practiceKinds4d();
  var total = 0;
  kinds.forEach(function (k) { total += practice4d[k] || 0; });
  var chips = kinds.map(function (k) {
    var n = practice4d[k] || 0;
    var minus = button('-', '', function () { practice4d[k] = Math.max(0, n - 1); practiceScreen4d(); });
    var plus = button('+', '', function () { if (total < 20) practice4d[k] = n + 1; practiceScreen4d(); });
    minus.style.padding = '4px 10px'; plus.style.padding = '4px 10px';
    var label = el('span', practiceName4d(k) + ': ' + n);
    label.style.cssText = 'font-size:15px;min-width:130px;text-align:center;';
    var chip = row([minus, label, plus]);
    chip.style.cssText = 'gap:4px;background:rgba(255,255,255,0.08);border-radius:12px;padding:3px 6px;';
    return chip;
  });
  var holder = el('div', '', 'row');
  holder.style.maxWidth = '720px';
  chips.forEach(function (ch) { holder.appendChild(ch); });
  show([
    el('h2', 'Practice arena'),
    el('p', 'Pick which monsters to fight. No prizes here. It is just for practice! (' + total + ' monsters, the most is 20.)'),
    holder,
    row([button('Start practice', 'big', function () {
      if (!total) { toast('Pick at least one monster first!'); return; }
      var wave = {};
      kinds.forEach(function (k) { if (practice4d[k]) wave[k] = practice4d[k]; });
      startPlace({ id: 'practice', name: 'Practice arena', ground: '#d8e8c0', custom: true, practice: true, nostars: true, wave: wave, story: 'Practice time.' });
    }), button('Clear', '', function () { practice4d = {}; practiceScreen4d(); }), button('Back', '', function () { modesScreen(true); })])
  ]);
}

function practiceWin4d() {
  show([
    el('h2', 'Practice done!'),
    el('p', 'Nice work. Nobody was hurt and there are no prizes, just fun.'),
    row([button('Practise again', 'big', practiceScreen4d), button('Back to camp', '', startCamp)])
  ]);
}

// ---------- 86: the weekly challenge (changes by week number) ----------

var WEEK_THEMES4D = [
  { name: 'Slime party', kind: 'slime', ground: '#b6e3c6' }, { name: 'Ghost week', kind: 'ghost', ground: '#3a2a4a', dark: true },
  { name: 'Archer week', kind: 'archer', ground: '#6fbf5f' }, { name: 'Bomb buddies', kind: 'bomber', ground: '#ead9a0' },
  { name: 'Shield guards', kind: 'shielded', ground: '#dfe9f2' }, { name: 'Sleepy week', kind: 'sleepy', ground: '#f0c8dc' },
  { name: 'Spider week', kind: 'spider', ground: '#6a3a30', dark: true }, { name: 'Worm week', kind: 'worm', ground: '#c98f6a' }
];
var WEEK_TWISTS4D = [
  { id: 'fast', text: 'The monsters are a bit faster.' }, { id: 'lava', text: 'There are lava patches on the floor.' },
  { id: 'barrels', text: 'There are barrels to bump.' }, { id: 'rain', text: 'It rains all week long.' }
];

function weekNumber4d() { return Math.floor(Date.now() / 604800000); }

// This week's level. It comes from the week number, never from chance.
function weeklyPlace4d() {
  var wk = weekNumber4d();
  var rnd = seededRandom(dateSeed('week' + wk));
  var theme = WEEK_THEMES4D[Math.floor(rnd() * WEEK_THEMES4D.length)];
  var twist = WEEK_TWISTS4D[Math.floor(rnd() * WEEK_TWISTS4D.length)];
  var wave = { small: 4 + Math.floor(rnd() * 4), mid: 2 + Math.floor(rnd() * 3) };
  wave[theme.kind] = 4 + Math.floor(rnd() * 3);
  return {
    id: 'weekly4d', name: 'Weekly challenge', weekly: true, week: wk, nostars: true, ground: theme.ground, lightText: !!theme.dark,
    wave: wave, last: 'mini', fast: twist.id === 'fast', theme: theme.name,
    story: 'Week ' + wk + ': ' + theme.name + '! ' + twist.text + ' Win it to get this week\'s prize. A new challenge comes every week.',
    setup: function () {
      if (twist.id === 'lava') scatter('lava', 3, 22, 30);
      if (twist.id === 'barrels') addFurniture({ barrel: 5 });
      if (twist.id === 'rain') weather = 'rain';
    }
  };
}

var oldAfterSpawn4dw = afterSpawn;
afterSpawn = function (m) {
  oldAfterSpawn4dw(m);
  if (place && place.weekly && place.fast && m.kind !== 'dummy') m.speed *= 1.2;
};

function weeklyWin4d() {
  var m = meta4d(), wk = place.week, first = m.weeklyWon !== wk;
  var parts = [el('h2', 'Weekly challenge: done!')];
  if (first) {
    m.weeklyWon = wk;
    p.coins += 50; p.gems += 4;
    award('weekly');
    var s = typeof giveSticker3d === 'function' ? giveSticker3d(true) : '';
    diary('Won the weekly challenge.');
    parts.push(el('p', 'Prize: 50 coins and 4 gems' + (s ? ' and a ' + s + ' sticker' : '') + '! Come back next week for a new challenge.'));
  } else {
    parts.push(el('p', 'You already took this week\'s prize. This one was just for fun!'));
  }
  saveMeta();
  var again = place;
  parts.push(row([button('Back to camp', 'big', startCamp), button('Play it again', '', function () { startPlace(again); })]));
  show(parts);
}

// ---------- 92: the tutorial level ("Hero school") ----------

var pendingTut4d = false;    // true when the next new game starts with the tutorial (from the title screen)
var tutTitle4d = false;      // true when this tutorial began on the title screen

var TUT_STEPS4D = [
  'Walk to the star. Use the arrow keys or WASD (or the round stick).',
  'Hit the dummy 3 times. Press Space (or the Hit button).',
  'Roll! Press Shift (or the Roll button). You cannot be hurt while you roll.',
  'Use a power! Press 1 (or tap the green button).',
  'Beat the two little monsters!'
];

function tutorialPlace4d() {
  return {
    id: 'tutorial', name: 'Hero school', tutorial: true, custom: true, nostars: true, ground: '#9fe08a', wave: {},
    story: 'Welcome to hero school! I will show you how to move, hit, roll and use a power. It only takes a minute.',
    setup: function () {
      this.step = 0; this.hitsDone = 0; this.spawned = false; this.fin = 0;
      spawn('dummy', 420, 150);
    },
    tick: function (dt) {
      var pl = this;
      if (p.hp < 2) p.hp = p.maxHp;    // school is gentle
      var next = false;
      if (pl.step === 0 && heroNear({ x: 600, y: 330 }, 34)) next = true;
      else if (pl.step === 1 && pl.hitsDone >= 3) next = true;
      else if (pl.step === 2 && p.roll > 0) next = true;
      else if (pl.step === 3 && (Object.keys(p.cool).some(function (k) { return p.cool[k] > 0; }) || !p.powers.length)) next = true;
      if (next) { pl.step += 1; toast('Well done!'); beep(780, 0.1); }
      if (pl.step === 4) {
        if (!pl.spawned) {
          pl.spawned = true;
          [spawn('small', 150, 120), spawn('small', 650, 380)].forEach(function (m) { m.speed *= 0.6; });
        } else if (!monsters.some(function (m) { return m.kind !== 'dummy'; })) {
          pl.fin += dt;
          if (pl.fin > 1.2) { pl.step = 5; placeWinScreen(); }
        }
      }
      return true;
    },
    things: function (c) {
      var pl = this;
      if (pl.step === 0) {
        var bob = Math.sin(clock * 4) * 3;
        c.fillStyle = '#ffd84a'; c.beginPath();
        for (var k = 0; k < 10; k++) { var r = k % 2 ? 9 : 20, a = -1.57 + k * 0.628; c.lineTo(600 + Math.cos(a) * r, 330 + bob + Math.sin(a) * r); }
        c.fill();
      }
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(0, H - 40, W, 40);
      c.fillStyle = '#fff'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      var text = pl.step < 5 ? 'Step ' + (pl.step + 1) + ' of 5: ' + TUT_STEPS4D[pl.step] : 'You did it!';
      if (pl.step === 1) text = 'Step 2 of 5: Hit the dummy 3 times (' + Math.min(3, pl.hitsDone) + ' of 3). Press Space or the Hit button.';
      c.fillText(text, W / 2, H - 14);
      c.textAlign = 'left';
    }
  };
}

function tutorialWin4d() {
  p.coins += 20;
  award('tutorial');
  var parts = [el('h2', 'Hero school: done!'), el('p', 'You know how to move, hit, roll and use a power. Prize: 20 coins. You are ready to be a hero!')];
  if (tutTitle4d) {
    tutTitle4d = false;
    parts.push(row([button('Start the story', 'big', function () { level = 0; storyScreen(); }), button('Back to the title', '', titleScreen)]));
  } else {
    parts.push(row([button('Back to camp', 'big', startCamp)]));
  }
  show(parts);
}

// From the title screen: make your hero first, then the school begins.
var oldNewGame4d = newGame;
newGame = function () {
  var tut = pendingTut4d;
  pendingTut4d = false;
  oldNewGame4d();
  if (tut) { tutTitle4d = true; level = 0; startPlace(tutorialPlace4d()); }
};

var oldTitleScreen4d = titleScreen;
titleScreen = function () {
  pendingTut4d = false;
  oldTitleScreen4d();
};

// ---------- 93: how to play, in pictures ----------

function lookForPictures4d() { return (typeof hero === 'object' && hero && hero.skin) ? hero : FRIEND_LOOKS[1]; }

function keyCap4d(c, x, y, text, w) {
  c.fillStyle = '#e8e8f4'; c.beginPath(); c.moveTo(x + 6, y); c.lineTo(x + w - 6, y); c.quadraticCurveTo(x + w, y, x + w, y + 6); c.lineTo(x + w, y + 30); c.quadraticCurveTo(x + w, y + 36, x + w - 6, y + 36); c.lineTo(x + 6, y + 36); c.quadraticCurveTo(x, y + 36, x, y + 30); c.lineTo(x, y + 6); c.quadraticCurveTo(x, y, x + 6, y); c.fill();
  c.fillStyle = '#223'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText(text, x + w / 2, y + 24); c.textAlign = 'left';
}

var HOWTO4D = [
  { title: 'Moving', text: 'Move with the arrow keys or W A S D. On a phone or tablet, use the round stick.',
    pic: function (c) {
      keyCap4d(c, 60, 20, 'W', 40); keyCap4d(c, 14, 62, 'A', 40); keyCap4d(c, 60, 62, 'S', 40); keyCap4d(c, 106, 62, 'D', 40);
      c.strokeStyle = '#ffd84a'; c.lineWidth = 4; c.beginPath(); c.moveTo(190, 80); c.lineTo(250, 80); c.lineTo(240, 70); c.moveTo(250, 80); c.lineTo(240, 90); c.stroke();
      drawHero(c, 300, 80, lookForPictures4d(), 0, 0, 1.6, clock * 8, 'sword');
    } },
  { title: 'Hitting', text: 'Press Space to hit with your weapon. Keep hitting until the monster is beaten. On a phone, press the Hit button.',
    pic: function (c) {
      keyCap4d(c, 20, 60, 'Space', 110);
      drawHero(c, 200, 90, lookForPictures4d(), 0, 0.6, 1.6, 0, 'sword');
      c.fillStyle = '#b565c9'; c.beginPath(); c.arc(290, 90, 16, 0, 7); c.fill();
      c.fillStyle = '#222'; c.fillRect(283, 85, 3, 3); c.fillRect(293, 85, 3, 3);
      c.fillStyle = '#ffd84a'; c.font = 'bold 20px Trebuchet MS, sans-serif'; c.fillText('POW!', 250, 56);
    } },
  { title: 'Rolling', text: 'Press Shift to roll out of the way. Nothing can hurt you while you roll. It is great for dodging!',
    pic: function (c) {
      keyCap4d(c, 20, 60, 'Shift', 90);
      c.save(); c.translate(230, 90); c.rotate(clock * 6); drawHero(c, 0, 0, lookForPictures4d(), 0, 0, 1.4, 0, 'none'); c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 3; for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(150, 70 + i * 20); c.lineTo(190, 70 + i * 20); c.stroke(); }
    } },
  { title: 'Powers', text: 'Your god parent gave you magic powers. Press the number keys (1, 2) or tap the green buttons. After each use a power needs a short rest.',
    pic: function (c) {
      c.fillStyle = '#2f8f6f'; c.fillRect(20, 50, 130, 34); c.fillRect(20, 94, 130, 34);
      c.fillStyle = '#fff'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.fillText('1  Power one', 30, 73); c.fillText('2  Power two', 30, 117);
      c.fillStyle = '#ffe34a'; c.beginPath();
      for (var k = 0; k < 10; k++) { var r = k % 2 ? 10 : 24, a = -1.57 + k * 0.628 + clock; c.lineTo(260 + Math.cos(a) * r, 90 + Math.sin(a) * r); }
      c.fill();
    } },
  { title: 'Hearts and potions', text: 'Hearts show how strong you are. When they are all gone, the fight is over. Press Q to drink a healing potion.',
    pic: function (c) {
      for (var i = 0; i < 5; i++) smallHeart(c, 40 + i * 36, 40, i < 3);
      c.fillStyle = '#3f8fe0'; c.beginPath(); c.arc(260, 100, 20, 0, 7); c.fill(); c.fillRect(252, 66, 16, 18);
      c.fillStyle = '#fff'; c.fillRect(250, 94, 20, 5);
      keyCap4d(c, 70, 84, 'Q', 40);
    } },
  { title: 'Camp', text: 'After a fight you go to camp. Walk up to a friend and press E to chat. Walk into the stalls and doors to open them. The Hero Hall has lots of extras!',
    pic: function (c) {
      c.fillStyle = '#e8d3a8'; c.fillRect(30, 70, 60, 40);
      c.fillStyle = '#d9482b'; c.beginPath(); c.moveTo(22, 70); c.lineTo(60, 36); c.lineTo(98, 70); c.fill();
      c.fillStyle = '#4a2f1a'; c.fillRect(54, 86, 12, 24);
      drawHero(c, 180, 100, FRIEND_LOOKS[0], Math.PI, 0, 1.4, 0, 'none');
      drawHero(c, 260, 100, lookForPictures4d(), 0, 0, 1.4, 0, 'sword');
      keyCap4d(c, 200, 30, 'E', 40);
    } }
];

function howToScreen4d(page, back) {
  page = r4dClamp(page || 0, 0, HOWTO4D.length - 1);
  var pg = HOWTO4D[page];
  var cv = document.createElement('canvas');
  cv.width = 360; cv.height = 150; cv.style.borderRadius = '10px';
  var c = cv.getContext('2d');
  function drawIt() {
    c.fillStyle = '#35a05a'; c.fillRect(0, 0, 360, 150);
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(0, 118, 360, 32);
    pg.pic(c);
  }
  drawIt();
  var timer = setInterval(function () { if (!document.body.contains(cv)) { clearInterval(timer); return; } drawIt(); }, 60);
  var line = [];
  if (page > 0) line.push(button('< Back', '', function () { clearInterval(timer); howToScreen4d(page - 1, back); }));
  if (page < HOWTO4D.length - 1) line.push(button('Next >', 'big', function () { clearInterval(timer); howToScreen4d(page + 1, back); }));
  line.push(button('Done', page === HOWTO4D.length - 1 ? 'big' : '', function () { clearInterval(timer); back(); }));
  show([el('h2', 'How to play: ' + pg.title + ' (' + (page + 1) + ' of ' + HOWTO4D.length + ')'), cv, el('p', pg.text), row(line)]);
}

// ---------- 99: the dance party after the story ----------

function partyPlace4d() {
  return {
    id: 'party4d', name: 'Dance party', party: true, custom: true, nostars: true, ground: '#f6d6ff', wave: {},
    story: 'The monsters do not want to fight today. They want to DANCE! Nobody fights. Walk about and dance with them.',
    setup: function () {
      this.t = 0; this.fun = 0;
      var kinds = ['small', 'mid', 'small', 'big', 'mid', 'small', 'mini', 'mid'];
      for (var i = 0; i < kinds.length; i++) {
        var a = i / kinds.length * 6.283, m = spawn(kinds[i], W / 2 + Math.cos(a) * 250, H / 2 + Math.sin(a) * 150);
        m.dmg = 0; m.speed = 0; m.hx = m.x; m.hy = m.y; m.ph = i * 1.3;
      }
    },
    tick: function (dt) {
      var pl = this;
      pl.t += dt;
      p.dancing = true;
      var near = false;
      monsters.forEach(function (m) {
        if (m.hx === undefined) return;
        m.dmg = 0; m.speed = 0; m.frozen = 0;
        m.x = m.hx + Math.sin(pl.t * 2.4 + m.ph) * 16;
        m.y = m.hy - Math.abs(Math.sin(pl.t * 4 + m.ph)) * 12;
        if (dist(m, p) < 120) near = true;
      });
      if (near) pl.fun += dt;
      if (pl.t >= 30) { p.dancing = false; placeWinScreen(); }
      return true;
    },
    draw: function (c) {
      for (var i = 0; i < 8; i++) {
        c.fillStyle = 'hsla(' + (i * 45) + ',80%,65%,0.25)';
        c.beginPath(); c.arc(60 + i * 100, 60 + Math.sin(clock * 2 + i) * 20 + (i % 2) * 360, 26, 0, 7); c.fill();
      }
    },
    things: function (c) {
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText('Dance party! Dance next to the monsters. Time left: ' + Math.max(0, Math.ceil(30 - this.t)), W / 2, H - 10);
      c.textAlign = 'left';
    }
  };
}

function partyWin4d() {
  var fun = Math.round(place.fun);
  var coins = 10 + Math.min(20, fun);
  p.coins += coins;
  award('partyhero');
  diary('Went to the dance party.');
  show([
    el('h2', 'Best party ever!'),
    el('p', 'Everybody danced. Nobody fought. You danced with the monsters for ' + fun + ' seconds.'),
    el('p', 'Prize: ' + coins + ' coins.'),
    row([button('Dance again', 'big', function () { startPlace(partyPlace4d()); }), button('Back to camp', '', startCamp)])
  ]);
}

// ---------- 84: the picnic ending, the "after the story" page, and 100: the report card ----------

var picnic4d = false;

// The ending screen gets a third choice: a picnic.
var oldEndingScreen4d = endingScreen;
endingScreen = function () {
  oldEndingScreen4d();
  var r = screenEl.querySelector('.row');
  if (r) r.appendChild(button('Have a picnic together', '', picnicEnding4d));
};

function picnicEnding4d() {
  show([
    el('h2', 'A picnic!'),
    el('p', 'You do not hit anyone. You open your bag and share your sandwiches with ' + myth.boss.name + '. Your five friends bring blankets, soup and a very big cake.'),
    el('p', 'The sad monster laughs for the first time in a hundred years. "Nobody ever asked me to a picnic," he says.'),
    button('The end... or is it?', 'big', function () { picnic4d = true; winScreen(true); })
  ]);
}

var oldWinScreen4d = winScreen;
winScreen = function (kind) {
  var pic = picnic4d;
  picnic4d = false;
  oldWinScreen4d(kind);
  ensure4d();
  p.r4d.endKind = pic ? 'picnic' : kind ? 'kind' : 'away';
  if (pic) putAfterTitle(el('p', 'You found a new ending: the picnic!'));
  screenEl.insertBefore(row([button('After the story', '', afterScreen4d)]), screenEl.lastChild);
};

// What happened next, for each ending.
function afterText4d(kind) {
  var boss = myth.boss.name;
  if (kind === 'picnic') return 'You and ' + boss + ' had a picnic on the grass. Now he runs the camp snack stall and everybody calls him Chef. The cake is always free on Fridays.';
  if (kind === 'kind') return 'You helped ' + boss + '. Now he lives in a cosy house, bakes cookies for the camp and waves at you every morning.';
  return 'You sent ' + boss + ' far away. The camp is safe and quiet. Sometimes you see a lonely shape on a faraway hill. Maybe one day you will invite him back.';
}

function afterScreen4d() {
  ensure4d();
  var r = p.r4d;
  var won = !!r.endKind || !!META.badges.boss;
  var kind = r.endKind || (META.badges.kind ? 'kind' : 'away');
  var back = inCamp ? backToStory4d : winAgain;
  var parts = [el('h2', 'After the story')];
  if (won) {
    parts.push(el('p', afterText4d(kind)));
    parts.push(el('p', 'Your ending: ' + (kind === 'picnic' ? 'the picnic' : kind === 'kind' ? 'the kind helper' : 'sent away') + '.'));
  } else {
    parts.push(el('p', 'You have not beaten the big boss yet. Finish the story, and a dance party and ending page open up here!'));
  }
  var line = [button('Hero report card', '', function () { reportScreen4d(afterScreen4d); })];
  if (won) line.unshift(button('Dance party', 'big', function () { startPlace(partyPlace4d()); }));
  parts.push(row(line));
  parts.push(button('Back', '', back));
  show(parts);
}

// Silly awards, worked out from the counters in this game.
function reportAwards4d() {
  var rc = p.r4d.rc, like = 0, i;
  for (i = 0; i < 5; i++) like += likeOf(i);
  var list = [
    { name: 'Most bananas dodged', n: rc.rolls, unit: 'rolls', joke: 'The bananas never even touched you.' },
    { name: 'Monster tickler of the year', n: rc.kills, unit: 'monsters beaten', joke: 'They are all laughing now.' },
    { name: 'Piggy bank champion', n: rc.coins, unit: 'coins picked up', joke: 'Your pockets go clink clink.' },
    { name: 'Sparkle wizard', n: rc.powers, unit: 'powers used', joke: 'So much glitter!' },
    { name: 'Bravest bumper', n: rc.hits, unit: 'bumps (and you kept going)', joke: 'Bumps are just hero kisses.' },
    { name: 'Fight finisher', n: rc.wins, unit: 'fights won', joke: 'Another one for the shelf.' },
    { name: 'Friend magnet', n: like, unit: 'friendship points', joke: 'Everybody wants to sit next to you.' },
    { name: 'Helpful helper', n: p.r4d.quests, unit: 'friend quests', joke: 'You are on everybody\'s thank you list.' }
  ];
  list.sort(function (a, b) { return b.n - a.n; });
  return list;
}

function reportScreen4d(back) {
  ensure4d();
  var list = reportAwards4d();
  var paper = el('div', '', 'col');
  paper.style.cssText = 'background:#fffbe8;color:#223;border-radius:8px;padding:10px 18px;max-width:560px;align-items:stretch;gap:3px;border:3px solid #e2572b;';
  var head = el('div', 'HERO REPORT CARD: ' + hero.name);
  head.style.cssText = 'font-size:20px;font-weight:bold;text-align:center;color:#c0283a;';
  paper.appendChild(head);
  var best = Math.min(4, list.filter(function (a) { return a.n > 0; }).length);
  for (var i = 0; i < Math.max(1, best); i++) {
    var a = list[i];
    var line = el('div', (i + 1) + '. ' + a.name + ': ' + a.n + ' ' + a.unit + '. ' + a.joke);
    line.style.cssText = 'font-size:14px;text-align:left;';
    paper.appendChild(line);
  }
  var grade = el('div', 'Overall mark: ' + ['A (Awesome!)', 'A+ (Awesome plus!)', 'A++ (Super duper!)'][Math.min(2, Math.floor(p.r4d.rc.wins / 4))] + '   Teacher says: "Keep up the heroic work!"');
  grade.style.cssText = 'font-size:14px;font-weight:bold;text-align:center;margin-top:4px;';
  paper.appendChild(grade);
  show([paper, row([button('Back', 'big', back || backToStory4d)])]);
}

// ---------- 94: tips on story screens ----------

var TIPS4D = [
  'Press Shift to roll. Nothing can hurt you while you roll.', 'Chat to your friends at camp. Friends who like you help in fights.',
  'Open chests in the corners of the arena.', 'Hit monsters to fill the Super bar, then press X.', 'Feed your pet. Pets grow stronger!',
  'Try the places on the world map for coins and gems.', 'Press Q to drink a potion when your hearts are low.',
  'The Hero Hall has lots of extra things to try.', 'Press the comma key in a fight for your best friend move.',
  'Visit the shrine for a blessing before a hard fight.', 'Dragon eggs hide in story levels. Look on the floor!',
  'Give gifts to friends to make them like you more.', 'Pause with P to see your quests and stats.'
];

function addTip4d() {
  if (!meta4d().tips || !screenEl.lastChild) return;
  var t = el('p', 'Tip: ' + r4dPick(TIPS4D));
  t.style.cssText = 'font-size:14px;color:#ffe680;';
  screenEl.insertBefore(t, screenEl.lastChild);
  if (screenEl.scrollHeight > screenEl.clientHeight + 2) screenEl.removeChild(t);    // no room: no tip
}

var oldStoryScreen4d = storyScreen;
storyScreen = function () { oldStoryScreen4d(); addTip4d(); };

var oldPlaceIntro4d = placeIntro;
placeIntro = function (pl) { oldPlaceIntro4d(pl); addTip4d(); };

// ---------- the three new settings: frames (95), trails (96) and tips (94) ----------

var FRAMES4D = [
  { id: 'plain', name: 'Plain', rings: [] },
  { id: 'gold', name: 'Gold', rings: ['#f2c230', '#a07a1a'] },
  { id: 'sky', name: 'Sky', rings: ['#7fd6ff', '#3f8fe0'] },
  { id: 'candy', name: 'Candy', rings: ['#ff7fd0', '#ffffff', '#ff7fd0'] },
  { id: 'forest', name: 'Forest', rings: ['#3fae5f', '#2a6a3a'] },
  { id: 'night', name: 'Night', rings: ['#8f5fe0', '#2a2a6a'] },
  { id: 'fire', name: 'Fire', rings: ['#ff7a2b', '#d9482b'] },
  { id: 'rainbow', name: 'Rainbow', rings: ['#e2572b', '#ffd84a', '#3fae5f', '#3f8fe0'] }
];

// Paints the coloured frame round the game. Rings of colour are made with box shadows.
function applyFrame4d() {
  var stage = document.getElementById('stage');
  if (!stage) return;
  var id = meta4d().frame;
  var f = FRAMES4D.filter(function (x) { return x.id === id; })[0] || FRAMES4D[0];
  stage.style.borderRadius = '14px';
  stage.style.boxShadow = f.rings.map(function (col, i) { return '0 0 0 ' + (3 * (i + 1)) + 'px ' + col; }).join(', ');
}

var TRAILS4D = [{ id: 'off', name: 'Off' }, { id: 'sparkles', name: 'Sparkles' }, { id: 'paws', name: 'Paw prints' }, { id: 'flowers', name: 'Flowers' }, { id: 'hearts', name: 'Hearts' }];

function looksScreen4d(back) {
  var m = meta4d();
  var again = function () { looksScreen4d(back); };
  var frames = FRAMES4D.map(function (f) {
    return button(f.name, 'pick' + (m.frame === f.id ? ' on' : ''), function () { m.frame = f.id; saveMeta(); applyFrame4d(); again(); });
  });
  var trails = TRAILS4D.map(function (t) {
    return button(t.name, 'pick' + (m.trail === t.id ? ' on' : ''), function () { m.trail = t.id; saveMeta(); again(); });
  });
  show([
    el('h2', 'Settings: frames, trails and tips'),
    row([el('label', 'Frame')].concat(frames)),
    row([el('label', 'Footsteps')].concat(trails)),
    row([button('Story tips: ' + (m.tips ? 'on' : 'off'), 'pick' + (m.tips ? ' on' : ''), function () { m.tips = !m.tips; saveMeta(); again(); })]),
    el('p', 'The frame goes round the game. Footsteps leave sparkles, paws, flowers or hearts where you walk. Tips are shown on story screens.'),
    row([button('Back', 'big', function () { settingsScreen(back, 0); })])
  ]);
}

var oldSettingsScreen4d = settingsScreen;
settingsScreen = function (back, page) {
  if (page === 2) { looksScreen4d(back); return; }
  oldSettingsScreen4d(back, page);
  if (!page) {
    var rows = screenEl.querySelectorAll('.row'), last = rows[rows.length - 1];
    if (last) last.insertBefore(button('Frames, trails and tips', '', function () { settingsScreen(back, 2); }), last.firstChild);
  }
};

// ---------- 96: footstep trails, and what happens every moment ----------

var trail4d = [], trailAcc4d = 0, lastTx4d = -1, lastTy4d = -1, trailSide4d = 1, rollWas4d = false;

function tickTrail4d(dt) {
  var kind = meta4d().trail;
  trail4d = trail4d.filter(function (t) { t.age += dt; return t.age < 1.4; });
  if (kind === 'off') { lastTx4d = -1; return; }
  if (lastTx4d < 0) { lastTx4d = p.x; lastTy4d = p.y; }
  var d = Math.hypot(p.x - lastTx4d, p.y - lastTy4d);
  lastTx4d = p.x; lastTy4d = p.y;
  if (d > 80) return;
  trailAcc4d += d;
  if (trailAcc4d < 26) return;
  trailAcc4d = 0;
  trailSide4d = -trailSide4d;
  if (trail4d.length > 30) trail4d.shift();
  trail4d.push({ x: p.x, y: p.y + 14, age: 0, kind: kind, a: p.facing || 0, side: trailSide4d, h: Math.floor(Math.random() * 5) });
}

function drawTrail4d(c) {
  trail4d.forEach(function (t) {
    var fade = Math.max(0, 1 - t.age / 1.4);
    c.save();
    c.globalAlpha = fade * 0.9;
    if (t.kind === 'sparkles') {
      var sy = t.y - t.age * 10;
      c.fillStyle = t.h % 2 ? '#fff6a0' : '#ffd84a';
      c.beginPath(); c.moveTo(t.x, sy - 6); c.lineTo(t.x + 2, sy - 2); c.lineTo(t.x + 6, sy); c.lineTo(t.x + 2, sy + 2); c.lineTo(t.x, sy + 6); c.lineTo(t.x - 2, sy + 2); c.lineTo(t.x - 6, sy); c.lineTo(t.x - 2, sy - 2); c.fill();
    } else if (t.kind === 'paws') {
      var ox = Math.cos(t.a + 1.57) * 5 * t.side, oy = Math.sin(t.a + 1.57) * 5 * t.side;
      c.fillStyle = '#6a4a2a';
      c.beginPath(); c.ellipse(t.x + ox, t.y + oy, 5, 4, 0, 0, 7); c.fill();
      for (var k = -1; k <= 2; k++) { c.beginPath(); c.arc(t.x + ox + (k - 0.5) * 4, t.y + oy - 6, 1.8, 0, 7); c.fill(); }
    } else if (t.kind === 'flowers') {
      c.fillStyle = ['#ff7ab8', '#ffd84a', '#7fd6ff', '#ffffff', '#c58aff'][t.h];
      for (var j = 0; j < 5; j++) { c.beginPath(); c.arc(t.x + t.side * 4 + Math.cos(j * 1.256) * 3.4, t.y + Math.sin(j * 1.256) * 3.4, 2.4, 0, 7); c.fill(); }
      c.fillStyle = '#ffe680'; c.beginPath(); c.arc(t.x + t.side * 4, t.y, 1.8, 0, 7); c.fill();
    } else if (t.kind === 'hearts') {
      smallHeart(c, t.x + t.side * 5, t.y - t.age * 8, true);
    }
    c.restore();
  });
}

var oldTickHero4d = tickHero;
tickHero = function (dt) {
  oldTickHero4d(dt);
  if (!p) return;
  ensure4d();
  var rolling = p.roll > 0;
  if (rolling && !rollWas4d) tick4d('rolls', 1);
  rollWas4d = rolling;
  eggs4d = eggs4d.filter(function (e) {
    if (!heroNear(e, 28)) return true;
    p.r4d.egg = 1; p.r4d.eggF = 0;
    toast('You found a dragon egg! It hatches after 3 fights.');
    diary('Found a dragon egg!');
    poof(e.x, e.y, '#c58aff', 10);
    return false;
  });
  tickDrake4d(dt);
  tickTrail4d(dt);
};

// ---------- 87: the ghost of your best run (time attack and the great race) ----------

var gh4d = null;    // { id, t, acc, path, best }

function startGhost4d() {
  gh4d = null;
  if (!place || (place.id !== 'timeattack' && place.id !== 'race')) return;
  var best = meta4d().ghost[place.id];
  gh4d = { id: place.id, t: 0, acc: 0, path: [], best: best && best.path && best.path.length > 2 ? best : null };
  if (gh4d.best) toast('Race your ghost! Best time: ' + Math.round(gh4d.best.t) + ' seconds.');
}

var oldPlaceTick4d = placeTick;
placeTick = function (dt) {
  if (gh4d && place && gh4d.id === place.id) {
    gh4d.t += dt; gh4d.acc += dt;
    if (gh4d.acc >= 0.25) {
      gh4d.acc -= 0.25;
      if (gh4d.path.length < 600) gh4d.path.push([Math.round(p.x), Math.round(p.y), +(p.facing || 0).toFixed(2)]);
    }
  }
  oldPlaceTick4d(dt);
};

// You won: if this was your fastest run, the ghost learns it.
function finishGhost4d() {
  if (!gh4d || !place || gh4d.id !== place.id) { gh4d = null; return ''; }
  var m = meta4d(), best = m.ghost[gh4d.id], text = '';
  if (!best || gh4d.t < best.t) {
    m.ghost[gh4d.id] = { t: +gh4d.t.toFixed(1), path: gh4d.path };
    saveMeta();
    text = best ? 'You beat your ghost!' : 'Your first ghost is saved. Race it next time!';
    toast(text);
  } else {
    text = 'Your ghost was faster this time.';
    toast(text);
  }
  gh4d = null;
  return text;
}

function ghostPos4d() {
  if (!gh4d || !gh4d.best) return null;
  var path = gh4d.best.path, f = gh4d.t / 0.25, i = Math.floor(f);
  if (i + 1 >= path.length) return null;
  var a = path[i], b = path[i + 1], k = f - i;
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, f: a[2] };
}

// ---------- drawing: eggs, my dragon, footsteps and the ghost ----------

var oldDrawPlayers4d = drawPlayers;
drawPlayers = function () {
  var c = ctx;
  drawTrail4d(c);
  eggs4d.forEach(function (e) {
    var bob = Math.sin(clock * 3 + e.x) * 3;
    c.fillStyle = '#c58aff'; c.beginPath(); c.ellipse(e.x, e.y + bob, 10, 13, 0, 0, 7); c.fill();
    c.fillStyle = '#7a4fcf'; c.beginPath(); c.arc(e.x - 3, e.y + bob - 3, 2.5, 0, 7); c.arc(e.x + 3, e.y + bob + 4, 2.5, 0, 7); c.arc(e.x + 2, e.y + bob - 7, 2, 0, 7); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(e.x + 12, e.y - 12 + bob + Math.sin(clock * 7) * 2, 2.5, 0, 7); c.fill();
  });
  var g = ghostPos4d();
  if (g && place && playing) {
    c.save();
    c.globalAlpha = 0.38;
    drawHero(c, g.x, g.y, hero, g.f, 0, 1 + level * 0.04, clock * 10, 'none');
    c.restore();
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = 'bold 12px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Ghost', g.x, g.y - 34); c.textAlign = 'left';
  }
  oldDrawPlayers4d();
  if (drake4d && p && p.r4d && p.r4d.hatched) drawDrake4d(c, drake4d.x, drake4d.y, stage4d(), true);
};

// ---------- 92, 93, 88 and 86: new cards in "More modes" ----------

var oldModesScreen4d = modesScreen;
modesScreen = function (inGame) {
  oldModesScreen4d(inGame);
  var cards;
  if (inGame && p) {
    cards = [
      modeCard('Hero school', 'A short lesson: move, hit, roll, power.', function () { modeIntro(tutorialPlace4d(), function () { modesScreen(true); }); }),
      modeCard('How to play', 'Picture pages with the keys.', function () { howToScreen4d(0, function () { modesScreen(true); }); }),
      modeCard('Practice arena', 'Pick which monsters to fight.', practiceScreen4d),
      modeCard('Weekly challenge', 'A new level every week. Big prize!', function () { modeIntro(weeklyPlace4d(), function () { modesScreen(true); }); })
    ];
  } else {
    cards = [
      modeCard('Hero school', 'A short lesson. Make a hero, then learn.', function () { pendingTut4d = true; mythScreen(); }),
      modeCard('How to play', 'Picture pages with the keys.', function () { howToScreen4d(0, function () { modesScreen(false); }); })
    ];
  }
  screenEl.insertBefore(row(cards), screenEl.children[2] || null);
};

// ---------- the start: frame colours, saved monsters, and the hero hall card is already added ----------

var oldLoadMeta4d = loadMeta;
loadMeta = function () {
  oldLoadMeta4d();
  try { meta4d(); registerMons4d(); applyFrame4d(); } catch (e) {}
};
try { meta4d(); registerMons4d(); applyFrame4d(); } catch (e) {}

// ---------- winning a place: the special places of this file have their own screens ----------

var oldPlaceWinScreen4d = placeWinScreen;
placeWinScreen = function () {
  var pl = place;
  if (!pl) { oldPlaceWinScreen4d(); return; }
  if (pl.tutorial) { tutorialWin4d(); return; }
  if (pl.party) { partyWin4d(); return; }
  if (pl.practice) { practiceWin4d(); return; }
  var ghostText = finishGhost4d();
  fightWon4d(pl.name, false);
  if (pl.weekly) { weeklyWin4d(); return; }
  oldPlaceWinScreen4d();
  if (ghostText) putAfterTitle(el('p', ghostText));
};


// ---------- 75: the boss's helpers come back and speak ----------

var HELPERS4D = [
  { name: 'Sneaky Snib', color: '#7bb35a', lines: ['Hee hee! The boss sent me to tickle you!', 'Back again! I brought a bigger tickle!', 'Okay, okay. I just like your sword.'] },
  { name: 'Grumpy Gorp', color: '#b5733c', lines: ['Grr! Nobody tells me what to do!', 'Grr! I practised my grumpy face!', 'Fine. I will be good. Can I have a biscuit?'] },
  { name: 'Wobbly Wib', color: '#6fa8dc', lines: ['Whoa! I wobble when I run!', 'Whoa! I wobbled all the way here!', 'I am not wobbly any more. I am a bit wobbly.'] }
];

// Sometimes one named helper of the boss walks into a fight and says a line.
// Each time it comes back it says a new line. When it is beaten it says sorry.
function helperAppear4d() {
  if (!p || !playing || level < 2 || place) return;
  if (HELPER4D_RATE <= 0 || Math.random() >= 0.5 * HELPER4D_RATE) return;
  ensure4d();
  var r = p.r4d;
  if (!r.helpers) r.helpers = {};
  var h = HELPERS4D[Math.floor(Math.random() * HELPERS4D.length)];
  var seen = r.helpers[h.name] || 0;
  var look = { name: h.name, color: h.color, ears: true };
  var m = spawnHelperMonster4d(look);
  if (!m) return;
  m.helper4d = h.name;
  toast(h.name + ': ' + h.lines[Math.min(seen, h.lines.length - 1)]);
}

// Makes the small monster for a helper, with its own look and name.
function spawnHelperMonster4d(look) {
  var save = SPECIAL_LOOKS.helper4d;
  SPECIAL_LOOKS.helper4d = look;
  KINDS.helper4d = { r: KINDS.small.r, hp: KINDS.small.hp, speed: KINDS.small.speed, dmg: KINDS.small.dmg };
  var m = spawn('helper4d');
  m.kind = 'small';
  return m;
}

var oldBeatMonster4dh = beatMonster;
beatMonster = function (m) {
  oldBeatMonster4dh(m);
  if (m && m.helper4d && p) {
    ensure4d();
    if (!p.r4d.helpers) p.r4d.helpers = {};
    p.r4d.helpers[m.helper4d] = (p.r4d.helpers[m.helper4d] || 0) + 1;
    toast(m.helper4d + ': Sorry! I will be nicer next time!');
  }
};

var oldStartLevel4dh = startLevel;
startLevel = function () {
  oldStartLevel4dh();
  helperAppear4d();
};
