// round3b.js: round 3, ideas 1 to 12 (Story) and 93 to 100 (Collecting).
//
// What is in here:
//   1  a talking sidekick animal           2  side quests on the world map
//   3  treasure map pieces + Treasure Island   4  a rival hero for friendly duels
//   5  a secret story level 6              6  boss diary pages
//   7  comic pictures on the story screen  8  pick your path after a level
//   9  rescue villagers                    10 trials of the gods
//   11 the dream level                     12 visit the boss in his new home
//   93 more hats   94 weapon skins   95 cape patterns   96 monster cards
//   97 lucky wheel  98 mystery boxes  99 keys and locked boxes  100 credits
//
// This file wraps some old functions the same way round2d.js and round3a.js do: it keeps the
// old function, then makes a new one that calls the old one and adds a bit more.
// Small hooks in other files: heroScreen and drawHero (game.js), draw (game.js), drawSky (stuff.js),
// forgeScreen (camp.js).
//
// Switches for tests: set these to 0 to stop the random things turning up.
var DROP_RATE = 1;      // keys, mystery boxes and cards from monsters
var EXTRA_RATE = 1;     // diary pages, locked boxes and villagers to rescue in levels
var RIVAL_RATE = 1;     // the rival turning up at camp
var COMICS_ON = true;   // the comic pictures on the story screen

// ---------- things this file remembers ----------

var pages3b = [];       // diary pages lying on the floor
var lockBoxes = [];     // locked boxes lying on the floor
var vRescue = null;     // a villager waiting to be rescued, or null
var campRival = null;   // the rival waiting at camp, or null
var sk = { x: 0, y: 0, say: '', life: 0, gap: 6, kills: 0, started: false, lastHp: 0, seenCamp: false };    // the sidekick
var pathChoice = '';    // the path picked on the reward screen
var skinNow = null;     // the weapon skin being drawn right now
var trialBlessPick = false;
var lockToldAt = -99;

// Adds the things this file keeps on the hero. Old saves do not have them, so this fills the gaps.
function ensure3b() {
  if (!p) return;
  if (p.sideQ === undefined) p.sideQ = null;
  if (!p.sideDone) p.sideDone = 0;
  if (!p.pieces) p.pieces = {};
  if (!p.rescued) p.rescued = [];
  if (!p.vGift) p.vGift = {};
  if (!p.visit) p.visit = 0;
  if (!p.spunAt) p.spunAt = 0;
  if (!p.keys) p.keys = 0;
  if (p.path === undefined) p.path = '';
  if (p.pathAt === undefined) p.pathAt = -1;
  if (p.pathNow === undefined) p.pathNow = '';
  if (p.rivalAt === undefined) p.rivalAt = 3;
  if (!p.rivalWins) p.rivalWins = 0;
  if (!p.trialsDone) p.trialsDone = false;
  if (p.bless3b === undefined) p.bless3b = '';
  if (p.wskin === undefined) p.wskin = '';
  if (!p.visited) p.visited = false;
  if (!p.secret6) p.secret6 = false;
  if (p.trialBase === undefined) p.trialBase = null;
  if (!p.sidekick) p.sidekick = SK_ANIMALS[Math.floor(Math.random() * SK_ANIMALS.length)].id;
  if (!META.cards) META.cards = {};
  if (!META.pages) META.pages = {};
}

// New heroes start with all of these.
var oldMoreHeroStuff3b = moreHeroStuff;
moreHeroStuff = function (h) {
  oldMoreHeroStuff3b(h);
  h.sideQ = null; h.sideDone = 0; h.pieces = {}; h.rescued = []; h.vGift = {}; h.visit = 0; h.spunAt = 0;
  h.keys = 0; h.path = ''; h.pathAt = -1; h.pathNow = ''; h.rivalAt = 3; h.rivalWins = 0;
  h.trialsDone = false; h.bless3b = ''; h.wskin = ''; h.visited = false; h.secret6 = false; h.trialBase = null;
  h.sidekick = SK_ANIMALS[Math.floor(Math.random() * SK_ANIMALS.length)].id;
};

// Forget everything from the last fight, and put back anything a trial changed.
var oldClearArena3b = clearArena;
clearArena = function () {
  oldClearArena3b();
  ensure3b();
  endTrialState();
  pages3b = []; lockBoxes = []; vRescue = null; campRival = null;
  p.pathNow = '';
  sk.say = ''; sk.life = 0; sk.gap = 5; sk.kills = 0; sk.started = false; sk.won = false; sk.lastHp = p.hp; sk.seenCamp = false;
  sk.x = p.x - 30; sk.y = p.y + 20;
  pathChoice = '';
};

// A line of words added to the end of the current screen, just above the last button.
function screenNote(text) {
  var n = el('p', text);
  n.style.fontSize = '15px';
  screenEl.insertBefore(n, screenEl.lastChild);
}

// A short name for the boss, for buttons: "Apep" and not "Apep the Giant Snake".
function shortBoss() { return WORLD3B[myth.id].short; }

// New badges for this round.
BADGES.push({ id: 'treasure', name: 'Treasure Hunter', how: 'Dig up the treasure on Treasure Island.' });
BADGES.push({ id: 'rival', name: 'Duel Champion', how: 'Win a friendly duel with the rival.' });
BADGES.push({ id: 'trials', name: 'Trial Champion', how: 'Pass the three trials of the gods.' });
BADGES.push({ id: 'dream', name: 'Sleepy Hero', how: 'Finish the Dream Land.' });
BADGES.push({ id: 'secret6', name: 'Secret Hero', how: 'Beat the secret level 6.' });
BADGES.push({ id: 'pages', name: 'Page Turner', how: 'Find all four diary pages of one boss.' });
BADGES.push({ id: 'cards', name: 'Card Collector', how: 'Collect 10 different monster cards.' });
BADGES.push({ id: 'visit', name: 'Good Neighbour', how: 'Visit the boss in his new home.' });
BADGES.push({ id: 'village', name: 'Village Builder', how: 'Rescue 3 villagers.' });

// ---------- all the words for the eight myth worlds ----------
// Each world has: the boss's short name, a secret level 6 (title, story, twist, ending),
// four diary pages written by the boss, and his new home for the visit.

var WORLD3B = {
  greek: {
    short: 'the Minotaur',
    secret: { title: 'The Hedges Are Wiggling', ground: '#8fcf7f', twist: 'Hold on! A big wind blows through the maze.',
      story: 'I thought I was done. But the maze hedges are wiggling again! Monsters hop out of them. The Minotaur says it was not him. I believe him.',
      ending: 'The hedges were only sneezing. The Minotaur gave them a giant tissue. Now the garden is calm again. What a day.' },
    pages: ['Dear diary. Today I counted the maze walls. There are 412. Still nobody visits.',
      'Dear diary. A bird flew over my maze. I waved. It did not wave back.',
      'Dear diary. I made a toy bull out of clay. We played all day. Well, I played. He is clay.',
      'Dear diary. I do not want to be scary. I just want one friend to play with.'],
    home: { sign: 'Bouncy Castle', gift: 'a clay toy bull', lines: ['Welcome to my bouncy castle! Shoes off, please.', 'I have so many friends now. I count them every day.', 'Want a go? Boing, boing!'] }
  },
  norse: {
    short: 'the Frost Giant King',
    secret: { title: 'The Ice Slide Hall', ground: '#dff3ff', twist: 'Careful! The floor is slippery.',
      story: 'The Frost Giant\'s hall has frozen over again. Monsters slide about on the floor like it is a party. Nobody told me about this party.',
      ending: 'The monsters were having a slide party. The giant joined in and won. He said the prize was more ice cream.' },
    pages: ['Dear diary. The gods had a feast again. I could smell the pies from my cold hall.',
      'Dear diary. I made my own feast. I ate all of it by myself. It was not fun.',
      'Dear diary. I put on my best crown and waited by the door. Nobody came.',
      'Dear diary. I wanted everyone to feel cold like me. But that is not nice, is it?'],
    home: { sign: 'Ice Cream Hall', gift: 'a pot of ice cream', lines: ['Come in! I saved you a seat at the feast.', 'I make the ice cream myself. Brrr, my favourite job.', 'The gods say my pies are the best.'] }
  },
  egypt: {
    short: 'Apep',
    secret: { title: 'The Lights Went Out', ground: '#c9a85a', twist: 'It is dark! Find the torches.',
      story: 'Someone blew out all the torches in the pyramid. It is so dark. Strange noises come from every corner. Apep says it was a bat.',
      ending: 'It was a very sneaky bat that loves dark rooms. I gave it a tiny torch of its own. Apep says bats are good company.' },
    pages: ['Dear diary. It is dark again. It is always dark. I have forgotten what yellow looks like.',
      'Dear diary. A beetle told me the sun is warm. I would like to be warm just once.',
      'Dear diary. I tried to look at the sun. It was too bright, so I hid. But I peeked a little.',
      'Dear diary. I only want to see one sunset. Just one. Then I will go back to bed.'],
    home: { sign: 'Sunset Seat', gift: 'a tiny sun jewel', lines: ['Shh! The sun is about to set. Sit with me.', 'Orange! My favourite colour in the whole sky.', 'I used to hide from the sun. Now it says hello.'] }
  },
  chinese: {
    short: 'Nian',
    secret: { title: 'The Lantern Night', ground: '#d9a0a0', twist: 'Fireworks! Lightning zaps from the sky.',
      story: 'It is party night! But the monsters are not at the party. They are inside the lanterns! Fireworks pop all over the place. BANG!',
      ending: 'The monsters only wanted to see the fireworks up close. Nian saved them all a seat. Now there are earmuffs for everyone.' },
    pages: ['Dear diary. It is New Year! There are bangs and red lanterns. I can hear the party.',
      'Dear diary. They shouted "Go away, Nian!" again. My ears hurt and so does my heart.',
      'Dear diary. I made a paper lantern of my own. It looked nice. Nobody saw it.',
      'Dear diary. I would love some dumplings. I would even share my lantern.'],
    home: { sign: 'Party House', gift: 'a red lantern', lines: ['Come to the party! I wear my earmuffs.', 'I ate fourteen dumplings. Do not tell anyone.', 'Look, my lantern is on the wall!'] }
  },
  japanese: {
    short: 'Orochi',
    secret: { title: 'The Rice Field Pond', ground: '#9fd8c0', twist: 'The water makes you slow and floaty.',
      story: 'The rice field has turned into a big pond. Monsters splash around in it. Moving feels floaty and slow. Orochi is bringing snacks.',
      ending: 'The pond monsters were hungry, like everyone. Orochi\'s noodle stand fed them all. The pond is quiet now. Slurp.' },
    pages: ['Dear diary. Today I ate a rice ball. Eight heads, eight tummies, one rice ball. Hungry.',
      'Dear diary. My heads argued about who gets the noodles. It was a sad lunch.',
      'Dear diary. I saw a village having a big feast. I did not get invited.',
      'Dear diary. I do not want to keep the valley. I just want someone to eat with me.'],
    home: { sign: 'Noodle Stand', gift: 'a bowl of noodles', lines: ['Slurp! Welcome to the noodle stand!', 'All eight of my heads agree. You are our best customer.', 'No more fighting over bowls. We have eight.'] }
  },
  celtic: {
    short: 'Balor',
    secret: { title: 'The Fairy Ring Holes', ground: '#7fc97f', twist: 'Mind the holes! You can fall through.',
      story: 'Little holes have popped up all over the green hill. Fairy rings, I think. Monsters pop out of them! Balor says he did not dig them.',
      ending: 'The holes were a rabbit family moving in. Balor gave them his sunglasses to keep the sun out. Now they are the coolest rabbits in Ireland.' },
    pages: ['Dear diary. I opened my eye and a sheep ran away. Then the farmer ran away too.',
      'Dear diary. I tried keeping my eye shut. It is very dark in here. Not a great plan.',
      'Dear diary. A little goblin looked at me for one whole second. Best day ever. Then he fainted.',
      'Dear diary. I wish I had something to cover my eye. Something cool. With dark glass.'],
    home: { sign: 'Sunglasses Shop', gift: 'tiny sunglasses', lines: ['Nice day for a stroll in my new shades!', 'Nobody runs away now. They wave!', 'Try these on. Very cool, very round.'] }
  },
  aztec: {
    short: 'Cipactli',
    secret: { title: 'The Sun Temple Steps', ground: '#d9c27a', twist: 'Watch out for the pop-up spikes!',
      story: 'The old temple has spiky traps. Stone monsters guard the steps. Cipactli is hungry again, but this time it is not his fault. The kitchen is shut.',
      ending: 'The kitchen was only locked. We opened it and Cipactli baked taco number one thousand. The traps went back to sleep.' },
    pages: ['Dear diary. My tummy rumbled so loudly it scared a bird. Sorry, bird.',
      'Dear diary. I have been hungry since the very first day. That is a very long time.',
      'Dear diary. I smelled corn cakes on the wind. Nobody brought me one.',
      'Dear diary. Maybe I do not need the whole world. A big, big tortilla would do.'],
    home: { sign: 'Taco Stand', gift: 'a warm tortilla', lines: ['Tacos! Get your tacos here!', 'I am never hungry now. Well, only a little.', 'Extra corn for my best friend.'] }
  },
  indian: {
    short: 'Kumbhakarna',
    secret: { title: 'The Rolling Boulders', ground: '#c9b88f', twist: 'Jump away from the rolling boulders!',
      story: 'Big boulders are rolling down the hill. A herd of monsters came with them. Kumbhakarna is trying to sleep through all of it. He is very good at it.',
      ending: 'The boulders rolled because of one very big sneeze from Kumbhakarna. He said sorry in his sleep. Now the hill has a nice soft pillow.' },
    pages: ['Dear diary. Today the elephants trumpeted at breakfast. I did not get my nap.',
      'Dear diary. A drum band marched under my window. Twice. I counted.',
      'Dear diary. I am so sleepy that I yawned a bush off the hill.',
      'Dear diary. A sign saying "Shh!" would be very nice. Then I could sleep for a hundred years.'],
    home: { sign: 'Quiet Hammock', gift: 'a soft pillow', lines: ['Shh... I am only resting my eyes.', 'The sign works. Nobody makes a peep. Mostly.', 'Zzz... oh, hello. Zzz.'] }
  }
};

// ---------- 1: the talking sidekick ----------

var SK_ANIMALS = [
  { id: 'fox', name: 'Biscuit the Fox', color: '#e07a30' },
  { id: 'owl', name: 'Hoot the Owl', color: '#8a6a4a' },
  { id: 'frog', name: 'Bob the Frog', color: '#3fae5f' },
  { id: 'cat', name: 'Mittens the Cat', color: '#9a9aa8' }
];

var SK_LINES = {
  start: ['Ready when you are!', 'I brought snacks. They are for me.', 'Let us go beat them!', 'Do I have to fight? I will cheer.'],
  hurt: ['Ouch! That looked sore!', 'Hey! Be nice to my friend!', 'Are you okay? Say yes!', 'That monster has no manners.'],
  kill: ['Nice one!', 'Bonk! Ha ha!', 'You are so good at this!', 'I did not see that. I closed my eyes.', 'Do that again!'],
  streak: ['Look at you go!', 'Is there anything you cannot beat?', 'I am telling everyone about this.'],
  boss: ['That one is big. Very big. Not that I am scared.', 'I will cheer from over here. Loudly.'],
  low: ['Only one heart! Dodge, dodge, dodge!', 'Careful! I like you in one piece.'],
  win: ['We did it! I helped. A bit.', 'Victory! Can we have lunch now?'],
  camp: ['Nice camp! Is that soup?', 'I am going to nap. Wake me for snacks.', 'Did somebody say snack?']
};

// Which sidekick do we have?
function sidekickInfo() {
  var id = p && p.sidekick;
  for (var i = 0; i < SK_ANIMALS.length; i++) if (SK_ANIMALS[i].id === id) return SK_ANIMALS[i];
  return SK_ANIMALS[0];
}

// Is the sidekick switched on? (You can switch it off in the pause menu.)
function sidekickOn() { return !!p && !META.sidekickOff; }

// The sidekick says something short. It only talks now and then, not all the time.
function skSay(kind, force) {
  if (!sidekickOn() || playing === false) return;
  if (!force && sk.gap > 0) return;
  var list = SK_LINES[kind];
  if (!list) return;
  sk.say = list[Math.floor(Math.random() * list.length)];
  sk.life = 3;
  sk.gap = 9 + Math.random() * 8;
}

// Called every moment: the sidekick follows you, and talks when something happens.
function tickSidekick(dt) {
  if (!p) return;
  var tx = p.x - 34, ty = p.y + 22;
  sk.x += (tx - sk.x) * Math.min(1, dt * 5);
  sk.y += (ty - sk.y) * Math.min(1, dt * 5);
  sk.gap -= dt;
  if (sk.life > 0) sk.life -= dt;
  if (!sidekickOn() || inMaze || inSecret) return;
  if (inCamp && !inMarket && !sk.seenCamp) { sk.seenCamp = true; sk.gap = Math.min(sk.gap, 2); if (Math.random() < 0.6) skSay('camp'); }
  if (fighting() && !(place && place.mini)) {
    if (!sk.started) { sk.started = true; sk.gap = Math.min(sk.gap, 1.5); skSay('start'); }
    if (p.hp < sk.lastHp) { if (p.hp <= 1 && p.hp > 0) skSay('low'); else if (Math.random() < 0.6) skSay('hurt'); }
  }
  sk.lastHp = p.hp;
}

// A little animal: round body, head, ears and a tail. Each kind looks a bit different.
function drawSidekick(c, x, y, animal) {
  var wag = Math.sin(clock * 9) * 4;
  var bob = Math.abs(Math.sin(clock * 6)) * 1.5;
  c.save();
  c.translate(x, y - bob);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath(); c.ellipse(0, 11 + bob, 10, 3, 0, 0, 7); c.fill();
  c.fillStyle = animal.color;
  // tail
  if (animal.id === 'fox') {
    c.beginPath(); c.moveTo(-6, 4); c.lineTo(-20, -2 + wag); c.lineTo(-16, 8); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-19, -1 + wag, 3, 0, 7); c.fill();
  } else if (animal.id === 'cat') {
    c.strokeStyle = animal.color; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-7, 5); c.quadraticCurveTo(-18, 0, -14, -8 + wag); c.stroke();
  } else if (animal.id === 'frog') {
    c.beginPath(); c.arc(-8, 8, 3, 0, 7); c.fill();
  } else {
    c.beginPath(); c.moveTo(-6, 6); c.lineTo(-13, 10 + wag * 0.5); c.lineTo(-5, 10); c.fill();
  }
  c.fillStyle = animal.color;
  c.beginPath(); c.ellipse(0, 4, 9, 8, 0, 0, 7); c.fill();           // body
  c.beginPath(); c.arc(0, -6, 8, 0, 7); c.fill();                    // head
  if (animal.id === 'fox' || animal.id === 'cat') {                  // pointy ears
    c.beginPath(); c.moveTo(-7, -9); c.lineTo(-6, -18); c.lineTo(-1, -12); c.fill();
    c.beginPath(); c.moveTo(7, -9); c.lineTo(6, -18); c.lineTo(1, -12); c.fill();
    c.fillStyle = '#ffc0cb';
    c.beginPath(); c.moveTo(-5.5, -10); c.lineTo(-5.5, -15); c.lineTo(-3, -11.5); c.fill();
    c.beginPath(); c.moveTo(5.5, -10); c.lineTo(5.5, -15); c.lineTo(3, -11.5); c.fill();
  } else if (animal.id === 'owl') {                                  // little ear tufts and a beak
    c.beginPath(); c.moveTo(-7, -10); c.lineTo(-8, -17); c.lineTo(-2, -13); c.fill();
    c.beginPath(); c.moveTo(7, -10); c.lineTo(8, -17); c.lineTo(2, -13); c.fill();
    c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(-2, -5); c.lineTo(2, -5); c.lineTo(0, -1); c.fill();
  } else {                                                           // frog: eyes on top
    c.beginPath(); c.arc(-5, -12, 4, 0, 7); c.arc(5, -12, 4, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-5, -12, 2.4, 0, 7); c.arc(5, -12, 2.4, 0, 7); c.fill();
  }
  c.fillStyle = animal.id === 'owl' ? '#fff' : '#222';
  if (animal.id === 'owl') { c.beginPath(); c.arc(-3.5, -7, 3, 0, 7); c.arc(3.5, -7, 3, 0, 7); c.fill(); c.fillStyle = '#222'; }
  c.beginPath(); c.arc(-3.5, animal.id === 'frog' ? -12 : -7, 1.4, 0, 7); c.arc(3.5, animal.id === 'frog' ? -12 : -7, 1.4, 0, 7); c.fill();
  c.restore();
}

// ---------- story texts that need the world ----------

// The whole file uses one rule: when the hero is not in a game, nothing here draws or ticks.
function gameOn() { return !!(p && myth && level >= 0); }

// ---------- 3: treasure map pieces and Treasure Island ----------

var PIECE_COUNT = 4;

function piecesFound() {
  ensure3b();
  var n = 0;
  for (var i = 0; i < PIECE_COUNT; i++) if (p.pieces[i]) n += 1;
  return n;
}
function mapWhole() { return !!p && piecesFound() >= PIECE_COUNT; }

// You found a piece of the treasure map. (Does nothing once the map is whole.)
function givePiece() {
  ensure3b();
  if (piecesFound() >= PIECE_COUNT) return false;
  for (var i = 0; i < PIECE_COUNT; i++) {
    if (!p.pieces[i]) { p.pieces[i] = true; break; }
  }
  var n = piecesFound();
  if (n >= PIECE_COUNT) toast('The treasure map is whole! Treasure Island is open!');
  else toast('You found a piece of a treasure map! ' + n + ' of ' + PIECE_COUNT + '.');
  diary('Found a treasure map piece (' + n + ' of ' + PIECE_COUNT + ').');
  return true;
}

// A paper map drawn with shapes. Pieces you have not found are dark.
function mapPicture() {
  var cv = document.createElement('canvas');
  cv.width = 240; cv.height = 150;
  cv.style.display = 'block';
  cv.style.borderRadius = '8px';
  var c = cv.getContext('2d');
  var found = p ? p.pieces || {} : {};
  var pieces = [[0, 0], [120, 0], [0, 75], [120, 75]];
  pieces.forEach(function (o, i) {
    c.save();
    c.translate(o[0], o[1]);
    c.beginPath(); c.rect(0, 0, 120, 75); c.clip();
    if (found[i]) {
      c.fillStyle = '#f0dca0'; c.fillRect(0, 0, 120, 75);
      c.fillStyle = '#7fc0e0'; c.beginPath(); c.arc(i % 2 ? 20 : 100, i < 2 ? 60 : 15, 34, 0, 7); c.fill();    // some sea
      c.strokeStyle = '#a0522d'; c.lineWidth = 3; c.setLineDash([6, 5]);
      c.beginPath(); c.moveTo(i % 2 ? 0 : 120, 20 + i * 8); c.quadraticCurveTo(60, 20 + i * 14, i % 2 ? 120 : 0, 55); c.stroke();
      c.setLineDash([]);
      if (i === 3) {
        c.strokeStyle = '#c0392b'; c.lineWidth = 5;
        c.beginPath(); c.moveTo(84, 22); c.lineTo(104, 46); c.moveTo(104, 22); c.lineTo(84, 46); c.stroke();
      }
    } else {
      c.fillStyle = '#3a3248'; c.fillRect(0, 0, 120, 75);
      c.fillStyle = '#cfc8e0'; c.font = 'bold 30px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText('?', 60, 52);
    }
    c.restore();
    c.strokeStyle = '#6b4a2b'; c.lineWidth = 2; c.strokeRect(o[0] + 1, o[1] + 1, 118, 73);
  });
  return cv;
}

// The map screen: your pieces and how to get more.
function treasureMapScreen(back) {
  ensure3b();
  var n = piecesFound();
  show([
    el('h2', 'Treasure map: ' + n + ' of ' + PIECE_COUNT),
    mapPicture(),
    el('p', n >= PIECE_COUNT ? 'The map is whole! Treasure Island is open. Find it on the world map.' : 'Pieces hide in treasure chests, in places on the world map, and some are prizes for side jobs. Find all four to open Treasure Island.'),
    button('Back', 'big', back || backToPlay)
  ]);
}

var TREASURE = {
  id: 'treasure', name: 'Treasure Island', blurb: 'Pirate ghosts guard the big X!', ground: '#f0dca0',
  story: 'A tiny island with a big red X. Pirate ghosts float about and guard the treasure. They are not very good at it. Dig it up!',
  wave: { ghost: 4, mid: 4, bomber: 2 },
  last: 'mini',
  setup: function () {
    for (var i = 0; i < 3; i++) chests.push({ x: 120 + Math.random() * 560, y: 100 + Math.random() * 300, open: false, rich: true });
  },
  draw: function (c) {
    c.fillStyle = '#7fc0e0';
    c.fillRect(0, 0, W, 40); c.fillRect(0, H - 40, W, 40); c.fillRect(0, 0, 40, H); c.fillRect(W - 40, 0, 40, H);
    c.strokeStyle = '#c0392b'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(W / 2 - 24, H / 2 - 24); c.lineTo(W / 2 + 24, H / 2 + 24); c.moveTo(W / 2 + 24, H / 2 - 24); c.lineTo(W / 2 - 24, H / 2 + 24); c.stroke();
  }
};
PLACES.push(TREASURE);

// Shown when you tap Treasure Island before the map is whole.
function treasureLockScreen() {
  show([
    el('h2', 'Treasure Island is hidden'),
    mapPicture(),
    el('p', 'You need all four pieces of the treasure map. You have ' + piecesFound() + '. Look in chests and win places to find more!'),
    button('Back to the map', 'big', mapScreen)
  ]);
}

var oldPlaceIntro3b = placeIntro;
placeIntro = function (pl) {
  if (pl.id === 'treasure' && !mapWhole()) { treasureLockScreen(); return; }
  oldPlaceIntro3b(pl);
};

// Chests sometimes hold a map piece.
var oldOpenChest3b = openChest;
openChest = function (ch) {
  oldOpenChest3b(ch);
  if (Math.random() < 0.12 * DROP_RATE) givePiece();
};

// ---------- 2: side quests on the world map ----------

var SIDE_THINGS = ['a warm pie', 'a lost shoe', 'a big letter', 'a bag of seeds', 'a tiny drum', 'a jar of jam', 'a red kite', 'a soft blanket'];

// Places that can be used for a side job: normal fights, not games or the locked island.
function sidePlaces() {
  return PLACES.filter(function (pl) {
    return !pl.mini && !pl.race && !pl.arena && !pl.custom && !pl.rush && !pl.tree && !pl.daily && pl.id !== 'treasure' && pl.wave;
  });
}

function placeName(id) {
  for (var i = 0; i < PLACES.length; i++) if (PLACES[i].id === id) return PLACES[i].name;
  return id;
}

// A villager asks you to carry something from one place to another.
function newSideQuest() {
  ensure3b();
  var list = shuffle(sidePlaces().slice());
  p.sideQ = {
    who: myth.people[Math.floor(Math.random() * myth.people.length)],
    thing: SIDE_THINGS[Math.floor(Math.random() * SIDE_THINGS.length)],
    from: list[0].id, to: list[1].id, stage: 0
  };
  diary(p.sideQ.who + ' asked me to carry ' + p.sideQ.thing + '.');
}

// The extra bit at the bottom of every world map page: the side job and the map pieces.
function sideRow() {
  ensure3b();
  var q = p.sideQ, box = el('div', '', 'col');
  box.style.alignItems = 'center'; box.style.gap = '4px';
  var text, buttons = [];
  if (q) {
    text = 'Job from ' + q.who + ': carry ' + q.thing + ' from ' + placeName(q.from) + ' to ' + placeName(q.to) + '. ' +
      (q.stage === 0 ? 'Win ' + placeName(q.from) + ' to pick it up.' : 'You have it! Win ' + placeName(q.to) + ' to give it away.');
    buttons.push(button('Give up the job', '', function () { p.sideQ = null; mapScreen(); }));
  } else {
    text = 'A villager has a job for you.';
    buttons.push(button('Take the job', '', function () { newSideQuest(); mapScreen(); }));
  }
  var line = el('p', text + '  Map pieces: ' + piecesFound() + ' of ' + PIECE_COUNT + '.');
  line.style.fontSize = '14px';
  box.appendChild(line);
  buttons.push(button('Treasure map', '', function () { treasureMapScreen(mapScreen); }));
  box.appendChild(row(buttons));
  return box;
}

// The world map gets the side job row, and Treasure Island says when it is locked.
var oldWorldMapScreen3b = worldMapScreen;
worldMapScreen = function (page) {
  oldWorldMapScreen3b(page);
  if (!p) return;
  ensure3b();
  var cards = screenEl.querySelectorAll('button.card');
  for (var i = 0; i < cards.length; i++) {
    if (cards[i].textContent.indexOf('Treasure Island') === 0) {
      if (!mapWhole()) {
        cards[i].firstChild.textContent = 'Treasure Island (locked)';
        cards[i].style.background = '#5a566e';
        cards[i].lastChild.textContent = 'Find all 4 map pieces: ' + piecesFound() + ' so far.';
      }
    }
    if (cards[i].textContent.indexOf('Dream Land') === 0 && !p.placesDone.dream) {
      cards[i].lastChild.textContent = 'A sleepy place. Everything is backwards!';
    }
  }
  screenEl.insertBefore(sideRow(), screenEl.lastChild);
};

// A place was won: side jobs, map pieces and the special prizes.
var oldPlaceWinScreen3b = placeWinScreen;
placeWinScreen = function () {
  var pl = place;
  if (pl && pl.duel) { duelWin(); return; }
  if (pl && pl.trial) { trialWin(); return; }
  if (pl && pl.secret6) { secret6Win(); return; }
  ensure3b();
  var real = pl && !pl.mini && !pl.custom && !pl.daily && !pl.arena && !pl.rush;
  var first = real && !p.placesDone[pl.id];
  oldPlaceWinScreen3b();
  if (!real) return;
  p.justWonPlace = true;    // the rival may turn up when you get back to camp
  var notes = [];
  // the side job
  var q = p.sideQ;
  if (q && q.stage === 0 && q.from === pl.id) {
    q.stage = 1;
    notes.push('You picked up ' + q.thing + '. Now take it to ' + placeName(q.to) + '!');
  } else if (q && q.stage === 1 && q.to === pl.id) {
    p.sideQ = null;
    p.sideDone += 1;
    p.coins += 30; p.gems += 3;
    notes.push(q.who + ' says thank you for ' + q.thing + '! Prize: 30 coins and 3 gems.');
    givePiece();
    stat('jobs');
    diary('Delivered ' + q.thing + ' for ' + q.who + '.');
  }
  // map pieces for a first win
  if (first && pl.id !== 'treasure' && Math.random() < 0.5 * DROP_RATE && givePiece()) notes.push('You found a piece of a treasure map in the ' + pl.name + '!');
  if (pl.id === 'treasure' && first) {
    p.coins += 50; p.gems += 10;
    award('treasure');
    notes.push('You dug up the pirate treasure! 50 coins and 10 gems!');
    diary('Dug up the treasure on Treasure Island!');
  }
  if (pl.id === 'dream') { award('dream'); notes.push('You wake up with a big yawn. What a funny dream.'); }
  notes.forEach(screenNote);
};

// ---------- 11: the Dream Land ----------

var DREAM = {
  id: 'dream', name: 'Dream Land', blurb: 'A sleepy place. Everything is backwards!', ground: '#cdb8ef', dream: true,
  story: 'I fell asleep and now the world is upside down! Left is right and right is left. Everything is giant and wobbly. Do not worry. It is only a dream.',
  wave: { small: 5, baby: 4, friendly: 2, squid: 2 },
  draw: function (c) {
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.arc(660, 90, 44, 0, 7); c.fill();
    c.fillStyle = '#cdb8ef'; c.beginPath(); c.arc(678, 80, 40, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = 'bold 22px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    for (var i = 0; i < 4; i++) c.fillText('z', 120 + i * 190 + Math.sin(clock + i) * 10, 130 + ((clock * 20 + i * 90) % 260));
    c.textAlign = 'left';
  },
  things: function (c) {
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = 'bold 15px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Dream! Your controls are backwards.', W / 2, H - 10);
    c.textAlign = 'left';
  }
};
PLACES.push(DREAM);

// Swaps left with right and up with down. The dream does this while the game moves you.
function flipControls() {
  var pairs = [['KeyA', 'KeyD'], ['KeyW', 'KeyS'], ['ArrowLeft', 'ArrowRight'], ['ArrowUp', 'ArrowDown']];
  pairs.forEach(function (pr) {
    var t = keys[pr[0]]; keys[pr[0]] = keys[pr[1]]; keys[pr[1]] = t;
  });
  stick.x = -stick.x; stick.y = -stick.y;
}

// Giants in the dream: the small monsters are huge and slow (and gentle).
var oldAfterSpawn3b = afterSpawn;
afterSpawn = function (m) {
  oldAfterSpawn3b(m);
  if (place && place.dream && m.kind === 'small') {
    m.r = Math.round(m.r * 1.9); m.speed *= 0.7; m.hp = m.maxHp = Math.ceil(m.hp * 1.4); m.dmg = 1;
  }
  if (p && p.pathNow === 'tough' && ['small', 'mid', 'big'].indexOf(m.kind) >= 0) { m.hp = m.maxHp = Math.ceil(m.hp * 1.4); }
};

// ---------- 4: the rival hero and friendly duels ----------

var RIVAL_NAMES = ['Rex', 'Zara', 'Bolt', 'Luna', 'Max', 'Nova'];
KINDS.rival = { r: 16, hp: 14, speed: 120, dmg: 0 };
SPECIAL_LOOKS.rival = { name: 'Rival Hero', color: '#999999', skin: '#f1c27d', hair: '#d9482b', shirt: '#8f5fe0', style: 'Spiky' };

// A made-up hero look for the rival. Picked fresh each time.
function rivalLook() {
  function any(list) { return list[Math.floor(Math.random() * list.length)]; }
  return { name: any(RIVAL_NAMES), color: '#999999', skin: any(SKINS), hair: any(HAIRS), shirt: any(SHIRTS), style: any(STYLES), hat: 'None', cape: any(CAPES) };
}

// At camp the rival turns up now and then. He stands by the dummy. Walk up and press E (Talk).
function maybeRival() {
  if (!p || RIVAL_RATE <= 0 || inMarket) return;
  ensure3b();
  if (p.fights < p.rivalAt) return;
  var wonPlace = !!p.justWonPlace;
  p.justWonPlace = false;
  if (Math.random() < (wonPlace ? 0.7 : 0.35) * RIVAL_RATE) {
    campRival = { x: 640, y: 330, look: rivalLook(), t: 0 };
    p.rivalAt = p.fights + 2;
  }
}

var oldStartCamp3b = startCamp;
startCamp = function () {
  oldStartCamp3b();
  ensure3b();
  p.visit += 1;
  if (inCamp && !inMarket) maybeRival();
  sk.seenCamp = false;
};

// Pressing E near the rival starts the talk. (Pressing E near a friend does what it did before.)
var oldDoAction3b = doAction;
doAction = function () {
  if (campRival && inCamp && !inMarket && dist(campRival, p) < 90) { rivalOffer(); return; }
  oldDoAction3b();
};

function rivalOffer() {
  var r = campRival;
  show([
    el('h2', r.look.name + ' the rival hero is here!'),
    el('p', '"Hello, ' + hero.name + '! Fancy a friendly duel? Nobody gets hurt. I bet I am the best!"'),
    el('p', 'A duel: three bonks and you are out, and so is the rival if you bonk him enough. Winning gives coins. Losing costs nothing.'),
    row([button('Duel!', 'big', startDuel), button('No thanks', '', function () { campRival.hide = true; campRival = null; backToPlay(); })])
  ]);
}

var DUEL = {
  id: 'duel', name: 'Friendly duel', blurb: '', ground: '#dcebb0', custom: true, duel: true, wave: {},
  story: 'A friendly duel!',
  setup: function () {
    this.hits = 3; this.over = false;
    var m = spawn('rival', 600, 250);
    m.look = campRiv().look;
    m.state = 'walk'; m.until = 1;
    delete META.book['Rival Hero'];
    allies = [];
    this.rival = m;
  },
  tick: function (dt) {
    var pl = this;
    if (pl.over) return true;
    if (monsters.indexOf(pl.rival) < 0) { pl.over = true; duelWin(); }
    return true;
  },
  things: function (c) {
    c.fillStyle = 'rgba(0,0,0,0.65)'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillText('Duel! Bonks left: ' + this.hits, W / 2, H - 10);
    c.textAlign = 'left';
  }
};
var lastRival = null;
// Which rival are we fighting? (The one from camp, or a fresh one if the duel was started by a test.)
function campRiv() {
  if (campRival) lastRival = campRival;
  if (!lastRival) lastRival = { look: rivalLook() };
  return lastRival;
}

function startDuel() {
  campRiv();
  startPlace(DUEL);
}

// The rival thinks about what to do: walk up, wind up a swing, swing, then step back.
var oldSpecial3b = special;
special = function (m, dt, tgt) {
  if (m.kind !== 'rival') return oldSpecial3b(m, dt, tgt);
  m.t += dt;
  var a = Math.atan2(tgt.y - m.y, tgt.x - m.x), d = dist(m, tgt);
  m.face = a;
  m.until -= dt;
  if (m.state === 'walk') {
    moveToward(m, tgt.x, tgt.y, m.speed, dt);
    if (d < 70 || m.until <= 0) { m.state = 'wind'; m.until = 0.55; }
  } else if (m.state === 'wind') {
    m.swing = 0;
    if (m.until <= 0) {
      m.state = 'swing'; m.until = 0.25; m.swing = 0.25;
      if (d < 85 && place && place.duel) hurtHero(1);
    }
  } else if (m.state === 'swing') {
    m.swing = Math.max(0, m.until);
    if (m.until <= 0) { m.state = 'back'; m.until = 0.9; }
  } else {
    moveAway(m, tgt, m.speed * 0.8, dt);
    if (m.until <= 0) { m.state = 'walk'; m.until = 2.5; }
  }
  keepIn(m);
  return true;
};

// The rival is drawn like a hero.
var oldDrawSpecial3b = drawSpecial;
drawSpecial = function (m) {
  if (m.kind !== 'rival') return oldDrawSpecial3b(m);
  var c = ctx, l = m.look;
  c.save();
  if (m.flash > 0) c.globalAlpha = 0.6;
  drawHero(c, m.x, m.y, l, m.face || 0, m.swing || 0, 1, m.state === 'walk' || m.state === 'back' ? clock * 10 : 0, 'sword');
  c.restore();
  c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillText(l.name, m.x, m.y + 44);
  if (m.state === 'wind') { c.fillStyle = '#e8334a'; c.fillText('!', m.x, m.y - 44); }
  c.textAlign = 'left';
  return true;
};

// In a duel nobody is hurt for real: you lose a "bonk" instead of a heart.
var oldHurtHero3b = hurtHero;
hurtHero = function (amount) {
  if (place && place.duel) {
    if (p.hurt > 0 || p.shield > 0 || p.dash > 0 || p.roll > 0 || place.over) return;
    p.hurt = 1;
    place.hits -= 1;
    shake = 0.15;
    toast('Bonk! ' + Math.max(0, place.hits) + ' left.');
    if (place.hits <= 0) { place.over = true; duelLost(); }
    return;
  }
  oldHurtHero3b(amount);
};

function duelWin() {
  var r = campRiv();
  p.coins += 10; p.rivalWins += 1;
  p.justWonPlace = false;
  award('rival');
  diary('I won a friendly duel with ' + r.look.name + '.');
  show([
    el('h2', 'You won the duel!'),
    el('p', '"Wow, you are good!" says ' + r.look.name + '. "Same time next time?"'),
    el('p', 'Prize: 10 coins. Duels won: ' + p.rivalWins + '.'),
    button('Back to camp', 'big', startCamp)
  ]);
}

function duelLost() {
  var r = campRiv();
  show([
    el('h2', 'Good try!'),
    el('p', '"Ha ha, nice try!" says ' + r.look.name + '. "Fancy another go some time?" You lost nothing at all. Nobody was hurt.'),
    row([button('Duel again', 'big', startDuel), button('Back to camp', '', startCamp)])
  ]);
}

// ---------- 5 and 12 and 100: after the win ----------

var secretOn = false;

// The win screen gets one row: the secret level 6, a visit to the boss, and the credits.
var oldWinScreen3b = winScreen;
winScreen = function (kind) {
  oldWinScreen3b(kind);
  ensure3b();
  p.kindEnding = !!kind;
  var buttons = [
    button('Secret level 6', '', secret6Intro),
    button(kind ? 'Visit ' + shortBoss() : 'Look for ' + shortBoss(), '', visitScreen),
    button('Credits', '', function () { creditsScreen(winAgain); })
  ];
  var r = row(buttons);
  screenEl.insertBefore(r, screenEl.lastChild);
};

// Back to a small win screen (used after the credits and the visit). Only the buttons, no new score.
function winAgain() {
  show([
    el('h1', 'The end... or is it?'),
    el('p', 'You are a true hero, ' + hero.name + '!'),
    row([
      button('Secret level 6', '', secret6Intro),
      button(p.kindEnding ? 'Visit ' + shortBoss() : 'Look for ' + shortBoss(), '', visitScreen),
      button('Credits', '', function () { creditsScreen(winAgain); })
    ]),
    row([button('Back to camp', '', startCamp), button('Play again', 'big', titleScreen)])
  ]);
}

// 5: the secret level 6. A harder, mixed fight with a twist for each world.
function secret6Place() {
  var w = WORLD3B[myth.id].secret, id = myth.id;
  var pl = {
    id: 'secret6', name: 'Level 6: ' + w.title, blurb: '', ground: w.ground, secret6: true, custom: true,
    story: w.story + ' ' + w.twist,
    wave: { small: 4, mid: 5, big: 2, archer: 2, spider: 2, swooper: 2, shielded: 2 },
    last: 'mini',
    setup: function () {
      if (id === 'greek') { this.wind = true; this.windA = 0; this.windT = 3; }
      if (id === 'norse') this.slide = true;
      if (id === 'egypt') {
        this.dark = true; this.lightText = true;
        for (var i = 0; i < 4; i++) pickups.push({ type: 'torch', x: 80 + Math.random() * (W - 160), y: 80 + Math.random() * (H - 160) });
      }
      if (id === 'chinese') weather = 'storm';
      if (id === 'japanese') this.floaty = true;
      if (id === 'celtic') scatter('hole', 4, 30, 40);
      if (id === 'aztec') scatter('spike', 7, 20, 22);
      if (id === 'indian') { hazards.push({ type: 'roll', x: -60, y: 150, vx: 140, r: 26 }); hazards.push({ type: 'roll', x: W + 60, y: 350, vx: -140, r: 26 }); }
    }
  };
  return pl;
}

function secret6Intro() {
  ensure3b();
  var w = WORLD3B[myth.id].secret;
  show([
    el('h2', 'Secret level 6: ' + w.title),
    el('p', w.story),
    el('p', 'Twist: ' + w.twist),
    row([button('Fight!', 'big', function () { startPlace(secret6Place()); }), button('Not now', '', winAgain)])
  ]);
}

function secret6Win() {
  ensure3b();
  var w = WORLD3B[myth.id].secret, first = !p.secret6;
  p.secret6 = true;
  p.gems += first ? 10 : 2; p.coins += 40;
  ensureScore();
  p.score += first ? 500 : 100;
  award('secret6');
  diary('Beat the secret level 6!');
  stat('secrets');
  show([
    el('h2', 'Level 6 done!'),
    el('p', w.ending),
    el('p', 'Prize: 40 coins and ' + (first ? 10 : 2) + ' gems.'),
    row([button('Credits', '', function () { creditsScreen(winAgain); }), button('Back to camp', '', startCamp), button('Play again', 'big', titleScreen)])
  ]);
}

function ensureScore() { if (!p.score) p.score = 0; }

// 12: visit the boss in his new home.
function visitScreen() {
  ensure3b();
  var w = WORLD3B[myth.id], h = w.home, boss = myth.boss.name;
  var parts = [];
  if (!p.kindEnding) {
    parts.push(el('h2', 'Looking for ' + shortBoss()));
    parts.push(el('p', 'You look behind the hills and under the bridges. But ' + shortBoss() + ' ran very far away and never came back. Nobody knows where he lives now.'));
    parts.push(el('p', 'Next time you could be kind and help him. Then you could visit him at home!'));
    parts.push(button('Back', 'big', winAgain));
    show(parts);
    return;
  }
  var cv = document.createElement('canvas');
  cv.width = 420; cv.height = 190; cv.style.borderRadius = '10px';
  var talk = el('p', '"' + h.lines[0] + '"');
  var n = 0;
  var gift = !p.visited;
  parts.push(el('h2', boss + ' at home'));
  parts.push(cv);
  parts.push(talk);
  var more = button('Say hello', '', function () {
    n += 1;
    talk.textContent = '"' + h.lines[n % h.lines.length] + '"';
    if (gift && n === 1) {
      gift = false; p.visited = true; p.gems += 3; award('visit');
      diary('Visited ' + shortBoss() + ' in his new home.');
      screenNote('He gives you ' + h.gift + ' and 3 gems!');
    }
  });
  parts.push(row([more, button('Back', '', winAgain)]));
  show(parts);
  drawVisitScene(cv);
}

// The scene: a little house with a sign, the boss outside, and you.
function drawVisitScene(cv) {
  var c = cv.getContext('2d'), h = WORLD3B[myth.id].home, id = myth.id;
  c.fillStyle = '#bfe6ff'; c.fillRect(0, 0, 420, 190);
  c.fillStyle = id === 'egypt' ? '#ffb347' : '#bfe6ff';
  if (id === 'egypt') { c.fillRect(0, 0, 420, 100); c.fillStyle = '#ff7a2b'; c.beginPath(); c.arc(330, 100, 40, Math.PI, 0); c.fill(); }
  c.fillStyle = '#8fcf7f'; c.fillRect(0, 120, 420, 70);
  // the house
  c.fillStyle = '#e8d3a8'; c.fillRect(30, 60, 130, 80);
  c.fillStyle = myth.boss.color; c.beginPath(); c.moveTo(18, 62); c.lineTo(95, 20); c.lineTo(172, 62); c.fill();
  c.fillStyle = '#6b4a2b'; c.fillRect(80, 98, 28, 42);
  c.fillStyle = '#fff'; roundBox(c, 40, 66, 110, 20, 6); c.fill();
  c.fillStyle = '#222'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText(h.sign, 95, 81);
  // flowers
  for (var i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#e05fb5' : '#ffd84a'; c.beginPath(); c.arc(40 + i * 24, 148 + (i % 2) * 6, 4, 0, 7); c.fill(); }
  // the boss, drawn small, with a smile
  var real = ctx;
  var m = { kind: 'boss', look: myth.boss, x: 0, y: 0, r: 40, hp: 5, maxHp: 5, flash: 0, frozen: 0, t: 0, heads: 8, wait: 0, style: null };
  ctx = c;
  try {
    c.save(); c.translate(260, 112); c.scale(0.9, 0.9);
    drawMonster(m);
    c.restore();
    drawHero(c, 360, 128, hero, Math.PI, 0, 1.2, 0, 'none');
  } finally { ctx = real; }
  c.strokeStyle = '#222'; c.lineWidth = 3;
  c.beginPath(); c.arc(260, 112, 14, 0.2, Math.PI - 0.2); c.stroke();    // a smile
  c.textAlign = 'left';
}

// 100: the credits.
function creditsScreen(back) {
  ensure3b(); meta2d();
  var st = META.stats || {};
  var lines = [
    ['Myth Hero', 'h'],
    ['made by ' + hero.name, 'b'],
    ['(with a little help from a friend who types fast)', 's'],
    ['', 's'],
    ['The hero', 'h'],
    [hero.name + ', child of ' + parents(), 's'],
    ['Hero level ' + (p.lv || 1) + '. Score ' + (p.score || 0) + '.', 's'],
    ['', 's'],
    ['Camp friends', 'h']
  ];
  myth.friends.forEach(function (f) { lines.push([f, 's']); });
  if (p.rescued && p.rescued.length) {
    lines.push(['', 's']); lines.push(['Village friends', 'h']);
    p.rescued.forEach(function (id) { lines.push([villagerById(id).name, 's']); });
  }
  if (p.sidekick) { lines.push(['', 's']); lines.push(['Sidekick', 'h']); lines.push([sidekickInfo().name, 's']); }
  lines.push(['', 's']);
  lines.push(['My adventure', 'h']);
  lines.push(['Monsters beaten: ' + (st.kills || 0), 's']);
  lines.push(['Coins picked up: ' + (st.coins || 0), 's']);
  lines.push(['Fights won: ' + (st.fights || 0), 's']);
  lines.push(['Chests opened: ' + (st.chests || 0), 's']);
  lines.push(['Steps walked: ' + (st.steps || 0), 's']);
  lines.push(['Badges: ' + BADGES.filter(function (b) { return META.badges[b.id]; }).length + ' of ' + BADGES.length, 's']);
  lines.push(['', 's']);
  lines.push([myth.boss.name + ' as himself', 'h']);
  lines.push(['A very good sport', 's']);
  lines.push(['', 's']);
  lines.push(['Thank you for playing!', 'h']);
  if (!document.getElementById('credstyle')) {
    var st2 = document.createElement('style');
    st2.id = 'credstyle';
    st2.textContent = '#credroll { height: 300px; width: 560px; max-width: 100%; overflow: hidden; position: relative; cursor: pointer; border-radius: 10px; background: #14122a; }' +
      '#credroll .inner { position: absolute; left: 0; right: 0; animation: credmove 40s linear forwards; }' +
      '#credroll p { margin: 4px auto; } #credroll .h { font-size: 22px; font-weight: bold; color: #ffd84a; margin-top: 12px; } #credroll .b { font-size: 26px; font-weight: bold; }' +
      '@keyframes credmove { from { transform: translateY(300px); } to { transform: translateY(-100%); } }';
    document.head.appendChild(st2);
  }
  var roll = el('div', '');
  roll.id = 'credroll';
  var inner = el('div', '', 'inner');
  lines.forEach(function (l) {
    var pp = el('p', l[0] || ' ');
    pp.className = l[1] === 'h' ? 'h' : l[1] === 'b' ? 'b' : '';
    inner.appendChild(pp);
  });
  roll.appendChild(inner);
  roll.addEventListener('click', back);    // one tap on the credits and they are over
  show([roll, button('Tap here or on the credits to stop', 'big', back)]);
}

// ---------- 6: boss diary pages ----------

// Which of this world's four pages have been found?
function pagesFound() {
  ensure3b();
  if (!META.pages[myth.id]) META.pages[myth.id] = {};
  return META.pages[myth.id];
}

// A page is lying on the floor in story levels 1 to 4, until you have found it.
function addPage() {
  if (!p || place || level > 3 || EXTRA_RATE <= 0) return;
  if (pagesFound()[level]) return;
  var s = freeSpot(120, 40);
  pages3b.push({ x: s.x, y: s.y, i: level });
}

// Pick up pages by walking over them.
function tickPages() {
  for (var i = pages3b.length - 1; i >= 0; i--) {
    if (heroNear(pages3b[i], 28)) {
      var pg = pages3b.splice(i, 1)[0];
      pagesFound()[pg.i] = true;
      saveMeta();
      var n = 0;
      for (var k = 0; k < 4; k++) if (pagesFound()[k]) n += 1;
      toast('You found a diary page of ' + shortBoss() + '! ' + n + ' of 4. Read it at the Hero Hall.');
      if (n >= 4) award('pages');
      beep(800, 0.1);
    }
  }
}

function drawPages() {
  var c = ctx;
  pages3b.forEach(function (pg) {
    var bob = Math.sin(clock * 4 + pg.x) * 2;
    c.save();
    c.translate(pg.x, pg.y + bob);
    c.rotate(0.15);
    c.shadowColor = '#fff36a'; c.shadowBlur = 10;
    c.fillStyle = '#fffbe8'; c.fillRect(-9, -12, 18, 24);
    c.shadowBlur = 0;
    c.strokeStyle = '#a08a5a'; c.lineWidth = 1.5;
    for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-6, -7 + i * 5); c.lineTo(6, -7 + i * 5); c.stroke(); }
    c.restore();
  });
}

// Read the pages you have found, at the Hero Hall.
function diaryPagesScreen() {
  var w = WORLD3B[myth.id], found = pagesFound(), box = el('div', '', 'col');
  box.style.alignItems = 'stretch'; box.style.maxHeight = '300px'; box.style.overflow = 'auto';
  for (var i = 0; i < 4; i++) {
    var t = found[i] ? 'Page ' + (i + 1) + ': ' + w.pages[i] : 'Page ' + (i + 1) + ': ??? (find it in story level ' + (i + 1) + ')';
    var line = el('p', t);
    line.style.textAlign = 'left';
    if (!found[i]) line.style.color = '#aaa';
    box.appendChild(line);
  }
  show([el('h2', shortBoss().replace(/^./, function (ch) { return ch.toUpperCase(); }) + '\'s diary'), box, button('Back', 'big', hallScreen)]);
}

// ---------- 9: villagers to rescue ----------

var VILLAGERS = [
  { id: 'bea', name: 'Baker Bea', gift: 'berry', text: 'a berry bun', look: { skin: '#f1c27d', hair: '#e8c15a', shirt: '#ffffff', style: 'Long' } },
  { id: 'fin', name: 'Fisher Fin', gift: 'coins', text: '4 coins', look: { skin: '#8d5524', hair: '#2b1b10', shirt: '#3f8fe0', style: 'Short' } },
  { id: 'pru', name: 'Potter Pru', gift: 'coins', text: '4 coins', look: { skin: '#ffe0c4', hair: '#d9482b', shirt: '#c9853f', style: 'Spiky' } },
  { id: 'tam', name: 'Tailor Tam', gift: 'coins', text: '3 coins', look: { skin: '#c68642', hair: '#f2f2f2', shirt: '#e05fb5', style: 'Short' } },
  { id: 'gus', name: 'Gardener Gus', gift: 'berry', text: 'a juicy berry', look: { skin: '#5a3a1e', hair: '#7a4a1e', shirt: '#3fae5f', style: 'Short' } },
  { id: 'sue', name: 'Singer Sue', gift: 'coins', text: '5 coins', look: { skin: '#f1c27d', hair: '#3f6fe0', shirt: '#8f5fe0', style: 'Long' } },
  { id: 'max', name: 'Miller Max', gift: 'coins', text: '3 coins', look: { skin: '#ffe0c4', hair: '#2b1b10', shirt: '#b08a4f', style: 'Spiky' } },
  { id: 'dee', name: 'Drummer Dee', gift: 'gem', text: 'a shiny gem', look: { skin: '#8d5524', hair: '#e05fb5', shirt: '#e2572b', style: 'Spiky' } }
];
function villagerById(id) {
  for (var i = 0; i < VILLAGERS.length; i++) if (VILLAGERS[i].id === id) return VILLAGERS[i];
  return VILLAGERS[0];
}

// Is this an ordinary fight, where extra things may lie about?
function plainFight() {
  return !place || !(place.mini || place.race || place.arena || place.custom || place.rush || place.duel || place.trial || place.daily || place.tree);
}

// Some fights have a villager tied up with vines. Stand close to them to set them free.
function addRescue() {
  if (!p || EXTRA_RATE <= 0 || !plainFight()) return;
  var left = VILLAGERS.filter(function (v) { return p.rescued.indexOf(v.id) < 0; });
  if (!left.length || Math.random() > (place ? 0.25 : level >= 1 && level <= 3 ? 0.45 : 0) * EXTRA_RATE) return;
  var s = freeSpot(150, 40), v = left[Math.floor(Math.random() * left.length)];
  vRescue = { id: v.id, x: s.x, y: s.y, t: 0, free: false, run: 0 };
}

function tickRescue(dt) {
  if (!vRescue) return;
  var v = vRescue;
  if (v.free) {
    v.run += dt;
    v.x -= 140 * dt;
    if (v.run > 3) vRescue = null;
    return;
  }
  if (heroNear(v, 46)) v.t += dt; else v.t = Math.max(0, v.t - dt * 2);
  if (v.t >= 1.2) {
    v.free = true;
    p.rescued.push(v.id);
    var info = villagerById(v.id);
    toast(info.name + ' is free! ' + info.name + ' will live in the village.');
    diary('Rescued ' + info.name + '.');
    if (p.rescued.length >= 3) award('village');
    beep(900, 0.15);
  }
}

function drawRescue() {
  if (!vRescue) return;
  var c = ctx, v = vRescue, info = villagerById(v.id);
  drawHero(c, v.x, v.y, info.look, v.free ? Math.PI : 1.5, 0, 1, v.free ? clock * 12 : 0, 'none');
  c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillText(info.name, v.x, v.y + 44);
  if (!v.free) {
    c.strokeStyle = '#3f8f3f'; c.lineWidth = 4;
    for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(v.x - 14, v.y - 4 + i * 9); c.lineTo(v.x + 14, v.y + 2 + i * 9); c.stroke(); }
    drawBubble(c, v.t > 0 ? 'Hold on...' : 'Help! Stay close to me!', v.x, v.y - 44);
    if (v.t > 0) {
      c.strokeStyle = '#ffd84a'; c.lineWidth = 5;
      c.beginPath(); c.arc(v.x, v.y, 30, -Math.PI / 2, -Math.PI / 2 + 6.28 * Math.min(1, v.t / 1.2)); c.stroke();
    }
  } else drawBubble(c, 'Thank you!', v.x, v.y - 44);
  c.textAlign = 'left';
}

// Where the rescued villagers stand in the village (between the rows of stalls).
var VILLAGER_SPOTS = [[210, 200], [390, 200], [590, 200], [760, 200], [210, 350], [390, 350], [590, 350], [760, 350]];

// In the village each villager gives a small gift once per camp visit when you walk up.
function tickVillagers() {
  if (!inCamp || !inMarket || inFair) return;
  p.rescued.forEach(function (id, i) {
    var spot = VILLAGER_SPOTS[i % VILLAGER_SPOTS.length], info = villagerById(id);
    if (dist({ x: spot[0], y: spot[1] }, p) < 50 && p.vGift[id] !== p.visit) {
      p.vGift[id] = p.visit;
      if (info.gift === 'coins') p.coins += parseInt(info.text, 10);
      else if (info.gift === 'gem') p.gems += 1;
      else p.berries += 1;
      toast(info.name + ' gives you ' + info.text + '!');
    }
  });
}

function drawVillagers() {
  if (!inCamp || !inMarket || inFair) return;
  var c = ctx;
  p.rescued.forEach(function (id, i) {
    var spot = VILLAGER_SPOTS[i % VILLAGER_SPOTS.length], info = villagerById(id);
    drawHero(c, spot[0], spot[1], info.look, 1.4, 0, 0.9, 0, 'none');
    c.font = 'bold 12px Trebuchet MS, sans-serif'; c.textAlign = 'center';
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillText(info.name, spot[0], spot[1] + 38);
    if (p.vGift[id] !== p.visit) drawBubble(c, 'Hi!', spot[0], spot[1] - 40);
  });
  c.textAlign = 'left';
}

function villagersScreen() {
  var box = el('div', '', 'col');
  box.style.alignItems = 'stretch';
  VILLAGERS.forEach(function (v) {
    var has = p.rescued.indexOf(v.id) >= 0;
    var t = el('p', has ? v.name + ' lives in the village. Visit for ' + v.text + '.' : '??? needs rescuing. Look for a villager tied up with vines in a fight.');
    t.style.fontSize = '14px'; t.style.textAlign = 'left';
    if (!has) t.style.color = '#aaa';
    box.appendChild(t);
  });
  box.style.maxHeight = '290px'; box.style.overflow = 'auto';
  show([el('h2', 'Village friends: ' + p.rescued.length + ' of ' + VILLAGERS.length), box, button('Back', 'big', hallScreen)]);
}

// ---------- 7: comic pictures on the story screen ----------

// Three little pictures for each story level. Each picture says who is in it and what they say.
// "mon" is which monster of the world turns up (small, mid, big, mini or boss).
var COMIC_PLANS = [
  [{ mon: '', say: 'Hmm? What was that?', hero: 'huh', cap: 'A quiet day...' },
   { mon: 'small', say: 'Hee hee hee!', hero: 'huh', cap: 'Something sneaky!' },
   { mon: 'small', say: 'Hey! Come back!', hero: 'ready', cap: 'Here I go!' }],
  [{ mon: '', say: 'What a long road.', hero: 'walk', cap: 'Walk, walk, walk...' },
   { mon: 'mid', say: 'BOO!', hero: 'huh', cap: 'Who is that?' },
   { mon: 'mid', say: 'Not scary at all!', hero: 'ready', cap: 'Ready!' }],
  [{ mon: '', say: 'Why is it so dark?', hero: 'huh', cap: 'A big shadow...' },
   { mon: 'big', say: 'RAAAR!', hero: 'huh', cap: 'Oh my.' },
   { mon: 'big', say: 'Gulp. Here goes!', hero: 'ready', cap: 'Be brave!' }],
  [{ mon: 'mini', say: 'You shall not pass!', hero: 'huh', cap: 'A boss appears.' },
   { mon: 'cage', say: 'Help! Over here!', hero: 'huh', cap: 'My friend!' },
   { mon: 'mini', say: 'Hold on, friend!', hero: 'ready', cap: 'To the rescue!' }],
  [{ mon: 'boss', say: '...', hero: 'huh', cap: 'The big one.' },
   { mon: 'boss', say: 'Go away!', hero: 'ready', cap: 'Stay brave.' },
   { mon: 'boss', say: 'Sniff...', hero: 'ready', cap: 'He looks sad.' }]
];

// Draws one panel on a small canvas: sky, ground, the monster, the hero, a speech bubble and a caption.
function drawComicPanel(c, ox, pw, ph, plan, info) {
  c.save();
  c.translate(ox, 0);
  c.beginPath(); c.rect(0, 0, pw, ph); c.clip();
  c.fillStyle = '#cfe9ff'; c.fillRect(0, 0, pw, ph);
  c.fillStyle = info.ground; c.fillRect(0, ph * 0.6, pw, ph * 0.4);
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.beginPath(); c.arc(40, 22, 10, 0, 7); c.arc(54, 24, 8, 0, 7); c.arc(28, 25, 8, 0, 7); c.fill();
  // the monster
  var real = ctx;
  if (plan.mon === 'cage') {
    drawHero(c, pw - 50, ph * 0.62, FRIEND_LOOKS[0], 3.1, 0, 0.8, 0, 'none');
    c.strokeStyle = '#444'; c.lineWidth = 3;
    for (var i = 0; i < 5; i++) { c.beginPath(); c.moveTo(pw - 74 + i * 12, ph * 0.62 - 24); c.lineTo(pw - 74 + i * 12, ph * 0.62 + 24); c.stroke(); }
  } else if (plan.mon) {
    var look = myth[plan.mon], k = KINDS[plan.mon];
    var scale = plan.mon === 'boss' ? 0.6 : plan.mon === 'big' ? 0.8 : plan.mon === 'mini' ? 0.8 : 1.3;
    var m = { kind: plan.mon, look: look, x: 0, y: 0, r: k.r, hp: 5, maxHp: 5, flash: 0, frozen: 0, t: 0, heads: look.heads ? 3 : 1, wait: 0, style: null };
    ctx = c;
    try {
      c.save(); c.translate(pw - 55, ph * 0.56); c.scale(scale, scale);
      drawMonster(m);
      c.restore();
    } finally { ctx = real; }
  }
  // the hero
  var hx = plan.hero === 'ready' ? 60 : 48, face = plan.hero === 'walk' ? 0 : 0.2;
  drawHero(c, hx, ph * 0.62, hero, face, plan.hero === 'ready' ? 0.1 : 0, 1.1, plan.hero === 'walk' ? 1.5 : 0, p ? p.weapon : 'sword');
  // the speech bubble (on whoever is talking)
  c.font = 'bold 12px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  var tw = c.measureText(plan.say).width + 14, bx = plan.mon ? pw - 55 : hx;
  bx = Math.max(tw / 2 + 4, Math.min(pw - tw / 2 - 4, bx));
  c.fillStyle = '#fff'; roundBox(c, bx - tw / 2, 14, tw, 22, 8); c.fill();
  c.fillStyle = '#222'; c.fillText(plan.say, bx, 29);
  // the caption at the bottom
  c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, ph - 17, pw, 17);
  c.fillStyle = '#fff'; c.font = '12px Trebuchet MS, sans-serif'; c.fillText(plan.cap, pw / 2, ph - 5);
  c.restore();
  c.strokeStyle = '#222'; c.lineWidth = 3; c.strokeRect(ox + 1.5, 1.5, pw - 3, ph - 3);
  c.textAlign = 'left';
}

// Makes the strip of three pictures for a story level.
function comicStrip(lv) {
  var cv = document.createElement('canvas');
  cv.width = 720; cv.height = 100;
  cv.style.cssText = 'width:100%;max-width:560px;height:auto;border-radius:6px;display:block';
  var c = cv.getContext('2d'), plans = COMIC_PLANS[Math.min(lv, COMIC_PLANS.length - 1)];
  var info = myth.levels[lv] || myth.levels[0];
  for (var i = 0; i < 3; i++) drawComicPanel(c, i * 240, 240, 100, plans[i], info);
  return cv;
}

// The story screen gets its comic strip above the words. Tap Fight! to carry on.
var oldStoryScreen3b = storyScreen;
storyScreen = function () {
  oldStoryScreen3b();
  if (!COMICS_ON || !p || !myth.levels[level]) return;
  screenEl.insertBefore(comicStrip(level), screenEl.children[1] || null);
};

// ---------- 8: pick your path ----------

var PATHS = {
  coins: { name: 'Sunny path', text: 'More coins, but more monsters.' },
  dark: { name: 'Dark path', text: 'It is dark, but there is a rich chest.' },
  quiet: { name: 'Quiet path', text: 'Fewer monsters, and some hearts to find.' },
  tough: { name: 'Rocky path', text: 'Tougher monsters, but they drop hearts.' }
};
var PATH_PAIRS = [['coins', 'dark'], ['quiet', 'tough'], ['dark', 'coins'], ['tough', 'quiet']];

// On the prize screen: choose the left or right path. It changes the next story level a bit.
var oldRewardScreen3b = rewardScreen;
rewardScreen = function () {
  oldRewardScreen3b();
  if (!p || level >= WAVES.length - 1) return;
  pathChoice = '';
  var pair = shuffle(PATH_PAIRS[level % PATH_PAIRS.length].slice());
  var info = el('p', 'Pick a path for the next level, or just go straight on.');
  info.style.fontSize = '14px';
  var buttons = [];
  ['Left', 'Right'].forEach(function (side, i) {
    var id = pair[i];
    var b = button(side + ': ' + PATHS[id].name, 'pick', function () {
      pathChoice = pathChoice === id ? '' : id;
      buttons.forEach(function (x) { x.b.className = 'pick' + (pathChoice === x.id ? ' on' : ''); });
      info.textContent = pathChoice ? PATHS[pathChoice].name + ': ' + PATHS[pathChoice].text : 'Pick a path for the next level, or just go straight on.';
    });
    buttons.push({ b: b, id: id });
  });
  var box = el('div', '', 'col');
  box.style.alignItems = 'center'; box.style.gap = '4px';
  box.appendChild(row(buttons.map(function (x) { return x.b; })));
  box.appendChild(info);
  screenEl.appendChild(box);
};

// When you pick your prize, the path you chose is kept for the next story level.
var oldNextLevel3b = nextLevel;
nextLevel = function () {
  ensure3b();
  p.path = pathChoice;
  p.pathAt = level + 1;
  pathChoice = '';
  oldNextLevel3b();
};

// The next story level starts: the path changes it a bit. (Also adds the extra things of this file.)
var oldStartLevel3b = startLevel;
startLevel = function () {
  oldStartLevel3b();
  ensure3b();
  if (p.path && p.pathAt === level) {
    p.pathNow = p.path;
    applyPath(p.pathNow);
    toast(PATHS[p.pathNow].name + ': ' + PATHS[p.pathNow].text);
  }
  p.path = ''; p.pathAt = -1;
  addPage();
  addRescue();
  addLockBox();
};

function applyPath(id) {
  var i;
  if (id === 'coins') for (i = 0; i < 4; i++) queue.push('small');
  if (id === 'quiet') {
    for (i = 0; i < 3 && queue.length > 4; i++) queue.shift();
    for (i = 0; i < 2; i++) pickups.push({ x: 120 + Math.random() * 560, y: 100 + Math.random() * 300 });    // hearts
  }
  if (id === 'dark') {
    var s = freeSpot(140, 40);
    chests.push({ x: s.x, y: s.y, open: false, rich: true });
    for (i = 0; i < 2; i++) pickups.push({ type: 'torch', x: 80 + Math.random() * (W - 160), y: 80 + Math.random() * (H - 160) });
  }
}

// The paths that give extra prizes when a monster is beaten.
var oldBeatMonster3b = beatMonster;
beatMonster = function (m) {
  oldBeatMonster3b(m);
  if (!p || m.r === undefined) return;
  ensure3b();
  if (p.pathNow === 'coins') for (var i = 0; i < 2; i++) pickups.push({ type: 'coin', x: m.x + Math.random() * 40 - 20, y: m.y + Math.random() * 40 - 20 });
  if (p.pathNow === 'tough' && Math.random() < 0.3) pickups.push({ x: m.x, y: m.y });
  if (!isFoe(m) || m.kind === 'rival' || m.child) return;
  // the sidekick cheers
  sk.kills += 1;
  if (BOSS_KINDS.indexOf(m.kind) >= 0 || m.kind === 'boss' || m.kind === 'mini') skSay('boss');
  else if (sk.kills % 5 === 0) skSay('streak');
  else if (sk.kills % 3 === 0) skSay('kill');
  dropExtras(m);
};

// ---------- 98, 99, 96: keys, mystery boxes and cards drop from monsters ----------

var CARD_NAMES = ['common', 'rare', 'shiny'];

function cardCount() { var n = 0; for (var k in META.cards) n += 1; return n; }

// A card for the monster you beat. Bosses give better cards. Shiny ones are very rare.
function dropCard(m) {
  if (!META.cards) META.cards = {};
  var name = m.look && m.look.name;
  if (!name) return;
  var big = m.bar || m.kind === 'mini' || m.kind === 'boss';
  var roll = Math.random(), rare = roll < 0.04 ? 2 : roll < (big ? 0.7 : 0.25) ? 1 : 0;
  var card = META.cards[name] || (META.cards[name] = { c: 0, r: 0, s: 0, color: m.look.color || '#999' });
  if (rare === 2) card.s += 1; else if (rare === 1) card.r += 1; else card.c += 1;
  toast('New card: ' + name + ' (' + CARD_NAMES[rare] + ')!');
  if (cardCount() >= 10) award('cards');
  saveMeta();
}

// Keys, mystery boxes and cards: now and then a beaten monster leaves one behind.
function dropExtras(m) {
  if (DROP_RATE <= 0) return;
  var big = m.bar || m.kind === 'mini';
  if (Math.random() < (big ? 1 : 0.07) * DROP_RATE) dropCard(m);
  if (Math.random() < (big ? 0.5 : 0.04) * DROP_RATE) pickups.push({ type: 'key', x: m.x, y: m.y });
  if (Math.random() < (big ? 0.4 : 0.05) * DROP_RATE) pickups.push({ type: 'box', x: m.x + 14, y: m.y + 10 });
}

// Chests sometimes hold a key too.
var oldOpenChest3b2 = openChest;
openChest = function (ch) {
  oldOpenChest3b2(ch);
  if (Math.random() < 0.3 * DROP_RATE) pickups.push({ type: 'key', x: ch.x, y: ch.y + 40 });
};

// Picking things up: keys and mystery boxes are new kinds of pickup.
var oldGrabPickup3b = grabPickup;
grabPickup = function (h) {
  if (h.type !== 'key' && h.type !== 'box') return oldGrabPickup3b(h);
  if (!heroNear(h, 26)) return true;
  ensure3b();
  if (h.type === 'key') { p.keys += 1; toast('You got a key! You have ' + p.keys + '. Look for a locked box.'); return false; }
  openMysteryBox();
  return false;
};

// A mystery box has one small surprise inside.
function openMysteryBox() {
  var r = Math.random(), text;
  if (r < 0.3) { var n = 5 + Math.floor(Math.random() * 8); p.coins += n; text = n + ' coins'; }
  else if (r < 0.5) { p.gems += 1; text = 'a shiny gem'; }
  else if (r < 0.65) { p.berries += 1; text = 'a berry'; }
  else if (r < 0.8) { p.keys += 1; text = 'a key'; }
  else if (r < 0.9) { p.hp = Math.min(p.maxHp, p.hp + 1); text = 'a little heart'; }
  else { p.potions += 1; text = 'a potion'; }
  toast('Mystery box! Inside: ' + text + '!');
  beep(1000, 0.1);
}

var oldDrawPickup3b = drawPickup;
drawPickup = function (h) {
  if (h.type !== 'key' && h.type !== 'box') { oldDrawPickup3b(h); return; }
  var c = ctx, bob = Math.sin(clock * 5 + h.x) * 2;
  c.save();
  c.translate(h.x, h.y + bob);
  if (h.type === 'key') {
    c.strokeStyle = '#f2c230'; c.lineWidth = 3;
    c.beginPath(); c.arc(-4, 0, 5, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(1, 0); c.lineTo(11, 0); c.moveTo(8, 0); c.lineTo(8, 5); c.moveTo(11, 0); c.lineTo(11, 4); c.stroke();
  } else {
    c.fillStyle = '#8f5fe0'; c.fillRect(-9, -7, 18, 16);
    c.fillStyle = '#b08aff'; c.fillRect(-10, -10, 20, 5);
    c.fillStyle = '#ffd84a'; c.fillRect(-2, -10, 4, 19);
    c.fillStyle = '#fff'; c.font = 'bold 10px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.fillText('?', 0, 5);
  }
  c.restore();
};

// Locked boxes: some levels have one. A key opens it. You never need it to win.
function addLockBox() {
  if (!p || EXTRA_RATE <= 0 || !plainFight()) return;
  if (Math.random() > (place ? 0.25 : level >= 1 ? 0.4 : 0.2) * EXTRA_RATE) return;
  var s = freeSpot(150, 40);
  lockBoxes.push({ x: s.x, y: s.y, open: false });
}

function tickLockBoxes() {
  lockBoxes.forEach(function (b) {
    if (b.open || !heroNear(b, 32)) return;
    if (p.keys > 0) {
      p.keys -= 1; b.open = true;
      p.gems += 2; p.coins += 12;
      pickups.push({ type: 'box', x: b.x, y: b.y + 30 });
      toast('Click! The box opens: 12 coins, 2 gems and a mystery box!');
      beep(900, 0.15);
    } else if (clock - lockToldAt > 6) {
      lockToldAt = clock;
      toast('It is locked! A key would open it.');
    }
  });
}

function drawLockBoxes() {
  var c = ctx;
  lockBoxes.forEach(function (b) {
    c.fillStyle = '#6b4a2b'; c.fillRect(b.x - 16, b.y - 8, 32, 20);
    c.fillStyle = b.open ? '#2a1a0a' : '#8a5a2b'; c.fillRect(b.x - 16, b.y - 16, 32, 10);
    if (!b.open) {
      c.fillStyle = '#c0c8d8'; c.fillRect(b.x - 5, b.y - 6, 10, 9);
      c.strokeStyle = '#c0c8d8'; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y - 7, 4, Math.PI, 0); c.stroke();
    }
  });
}

// ---------- the Hero Hall: one door at camp for the things in this file ----------

// Other files can add cards here: HALL_ITEMS.push({ name: '...', help: '...', open: function () { ... } }).
var HALL_ITEMS = [
  { name: 'Trials of the gods', help: 'Three hard rooms. Win a blessing!', open: function () { trialIntro(); } },
  { name: 'Lucky wheel', help: 'One free spin each visit.', open: function () { wheelScreen(); } },
  { name: 'Boss diary', help: 'Read the pages you found.', open: function () { diaryPagesScreen(); } },
  { name: 'Treasure map', help: 'Find 4 pieces.', open: function () { treasureMapScreen(hallScreen); } },
  { name: 'Village friends', help: 'The villagers you rescued.', open: function () { villagersScreen(); } }
];

function hallScreen() {
  var cards = HALL_ITEMS.map(function (it) {
    var b = button(it.name, 'card', it.open);
    b.appendChild(el('small', it.help));
    return b;
  });
  show([
    el('h2', 'The Hero Hall'),
    row(cards),
    button('Back to camp', 'big', backToPlay)
  ]);
}

// (The door itself is listed in CAMP_SPOTS in camp.js, because camp.js loads after this file.)

// The hall door at camp: a little tent with a flag.
function drawHallDoor() {
  var c = ctx, x = 440, y = 258;
  c.fillStyle = '#e8d3a8'; c.fillRect(x - 28, y - 6, 56, 32);
  c.fillStyle = '#d9482b'; c.beginPath(); c.moveTo(x - 36, y - 6); c.lineTo(x, y - 36); c.lineTo(x + 36, y - 6); c.fill();
  c.fillStyle = '#4a2f1a'; c.fillRect(x - 8, y + 6, 16, 20);
  c.strokeStyle = '#4a2f1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 36); c.lineTo(x, y - 52); c.stroke();
  c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(x, y - 52); c.lineTo(x + 16, y - 47); c.lineTo(x, y - 42); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.6)'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
  c.fillText('Hero Hall', x, y + 42);
  c.textAlign = 'left';
}

// ---------- 97: the lucky wheel ----------

var WHEEL = [
  { t: '5 coins', c: '#f2c230', f: function () { p.coins += 5; } },
  { t: 'a berry', c: '#d83a7a', f: function () { p.berries += 1; } },
  { t: '10 coins', c: '#e2572b', f: function () { p.coins += 10; } },
  { t: 'a key', c: '#9aa3b2', f: function () { p.keys += 1; } },
  { t: '1 gem', c: '#4ad8e8', f: function () { p.gems += 1; } },
  { t: 'a mystery box', c: '#8f5fe0', f: function () { openMysteryBox(); } },
  { t: '3 coins', c: '#3fae5f', f: function () { p.coins += 3; } },
  { t: 'a potion', c: '#3f8fe0', f: function () { p.potions += 1; } }
];
var wheelBusy = false;

function drawWheel(cv, angle) {
  var c = cv.getContext('2d'), r = 100, n = WHEEL.length;
  c.clearRect(0, 0, 220, 220);
  c.save(); c.translate(110, 116); c.rotate(angle);
  for (var i = 0; i < n; i++) {
    c.fillStyle = WHEEL[i].c;
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, i * 6.2832 / n, (i + 1) * 6.2832 / n); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
  }
  c.restore();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(110, 116, 10, 0, 7); c.fill();
  c.fillStyle = '#e8334a'; c.beginPath(); c.moveTo(110, 8); c.lineTo(100, -6); c.lineTo(120, -6); c.fill();    // the pointer
  c.beginPath(); c.moveTo(100, 0); c.lineTo(120, 0); c.lineTo(110, 22); c.fill();
}

// You get one free spin each time you come back to camp. It never costs anything.
function wheelScreen() {
  ensure3b();
  var cv = document.createElement('canvas');
  cv.width = 220; cv.height = 220;
  var canUse = p.spunAt !== p.visit;
  var note = el('p', canUse ? 'One free spin each time you come back to camp. Small prizes only!' : 'You already spun on this visit. Come back after your next trip!');
  var spin = button('Spin!', 'big', function () { spinWheel(false, note, cv, spin); });
  if (!canUse) { spin.disabled = true; spin.style.opacity = '0.5'; }
  show([el('h2', 'Lucky wheel'), cv, note, row([spin, button('Back', '', hallScreen)])]);
  drawWheel(cv, 0);
}

// Spins the wheel. instant is true in tests: no animation, the prize comes at once.
function spinWheel(instant, note, cv, spinBtn) {
  ensure3b();
  if (p.spunAt === p.visit || wheelBusy) return false;
  p.spunAt = p.visit;
  var n = WHEEL.length, win = Math.floor(Math.random() * n);
  // the pointer is at the top. Segment "win" has its middle at angle (win + 0.5) * 2pi / n.
  var target = -Math.PI / 2 - (win + 0.5) * 6.2832 / n + 6.2832 * 4;
  function finish() {
    wheelBusy = false;
    WHEEL[win].f();
    toast('Lucky wheel: ' + WHEEL[win].t + '!');
    diary('Spun the lucky wheel and got ' + WHEEL[win].t + '.');
    if (note) note.textContent = 'You won ' + WHEEL[win].t + '!';
    if (spinBtn) { spinBtn.disabled = true; spinBtn.style.opacity = '0.5'; }
  }
  if (instant || !cv) { finish(); return WHEEL[win].t; }
  wheelBusy = true;
  var t = 0;
  var timer = setInterval(function () {
    t += 1;
    var k = Math.min(1, t / 50), ease = 1 - Math.pow(1 - k, 3);
    drawWheel(cv, target * ease);
    if (k >= 1) { clearInterval(timer); finish(); }
  }, 30);
  return true;
}

// ---------- 10: trials of the gods ----------

var TRIALS = [
  { n: 1, name: 'Trial 1: No powers', rule: 'Your powers are asleep. Use your weapon only!', wave: { small: 6, mid: 3 } },
  { n: 2, name: 'Trial 2: Tiny weapon', rule: 'Your weapon only does tiny hits. Be patient!', wave: { small: 6, mid: 3 } },
  { n: 3, name: 'Trial 3: One heart', rule: 'You only have one heart. Do not get hit!', wave: { small: 5, mid: 2 } }
];

function trialPlace(n) {
  var t = TRIALS[n - 1];
  return {
    id: 'trial' + n, name: t.name, blurb: '', ground: '#f3e3b0', custom: true, trial: n, wave: t.wave, story: t.rule,
    setup: function () {
      ensure3b();
      p.trialBase = { sword: p.sword, maxHp: p.maxHp };
      if (n === 2) p.sword = 1;
      if (n === 3) { p.maxHp = 1; p.hp = 1; }
      toast(t.rule);
    },
    things: function (c) {
      c.fillStyle = 'rgba(0,0,0,0.65)'; c.font = 'bold 16px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillText(t.name, W / 2, H - 10);
      c.textAlign = 'left';
    }
  };
}

// Puts back anything a trial changed. (Safe to call at any time.)
function endTrialState() {
  if (!p || !p.trialBase) return;
  p.sword = p.trialBase.sword;
  p.maxHp = p.trialBase.maxHp;
  p.trialBase = null;
}

function trialIntro() {
  ensure3b();
  var parts = [el('h2', 'Trials of the gods'), el('p', 'Three rooms in a row. Each has a special rule. Win all three and a god gives you a blessing for the rest of this game.')];
  TRIALS.forEach(function (t) { var line = el('p', t.name + ': ' + t.rule); line.style.fontSize = '15px'; parts.push(line); });
  if (p.trialsDone) parts.push(el('p', 'You already have your blessing. You can still try again for fun.'));
  parts.push(row([button('Start the trials', 'big', function () { startPlace(trialPlace(1)); }), button('Back', '', hallScreen)]));
  show(parts);
}

// Room done. Go on to the next room, or get the blessing after the third.
function trialWin() {
  var n = place.trial;
  endTrialState();
  if (n < 3) {
    show([
      el('h2', 'Room ' + n + ' done!'),
      el('p', 'Well done! Next: ' + TRIALS[n].name + '. ' + TRIALS[n].rule),
      row([button('Next room', 'big', function () { startPlace(trialPlace(n + 1)); }), button('Stop here', '', startCamp)])
    ]);
    return;
  }
  if (p.trialsDone) {
    show([el('h2', 'All three trials done again!'), el('p', 'The gods clap their hands. You already have a blessing.'), button('Back to camp', 'big', startCamp)]);
    return;
  }
  trialBlessScreen();
}

function trialBlessScreen() {
  var picks = [
    { name: 'Strong arm', help: 'Your weapon hits one harder, for good.', f: function () { p.sword += 1; } },
    { name: 'Big heart', help: 'One more heart, for good.', f: function () { p.maxHp += 1; } },
    { name: 'Quick feet', help: 'You run a bit faster, for good.', f: function () { p.bless3b = 'quick'; } }
  ];
  var cards = picks.map(function (b) {
    var btn = button(b.name, 'card', function () {
      b.f();
      p.trialsDone = true;
      award('trials');
      diary('Passed the trials of the gods. Blessing: ' + b.name + '.');
      show([el('h2', 'Blessing of ' + god.name + '!'), el('p', 'You got: ' + b.name + '. ' + b.help), button('Back to camp', 'big', startCamp)]);
    });
    btn.appendChild(el('small', b.help));
    return btn;
  });
  show([el('h2', 'All three trials done!'), el('p', god.name + ' smiles and offers you a blessing. Pick one.'), row(cards)]);
}

// Trial rule 1: no powers, no super move, no god help.
var oldUsePower3b = usePower;
usePower = function (i) {
  if (place && place.trial === 1) { toast('Your powers are asleep in this trial!'); return; }
  oldUsePower3b(i);
};
var oldSuperMove3b = superMove;
superMove = function () {
  if (place && place.trial === 1) { toast('Your powers are asleep in this trial!'); return; }
  oldSuperMove3b();
};
var oldGodHelp3b = godHelp;
godHelp = function () {
  if (place && place.trial === 1) { toast('Your powers are asleep in this trial!'); return; }
  oldGodHelp3b();
};

// Trials lost: nothing is lost. Dream and secret level use the normal lost screen.
var oldPlaceLostScreen3b = placeLostScreen;
placeLostScreen = function () {
  if (place && place.trial) {
    var n = place.trial;
    endTrialState();
    show([
      el('h2', 'The trial was too tricky!'),
      el('p', 'Never mind. Nothing is lost. Heroes try again!'),
      row([button('Try ' + TRIALS[n - 1].name, 'big', function () { startPlace(trialPlace(n)); }), button('Back to camp', '', startCamp)])
    ]);
    return;
  }
  oldPlaceLostScreen3b();
};

// The blessing "Quick feet" makes you run a bit faster.
var oldHeroSpeed3b = heroSpeed;
heroSpeed = function () {
  var s = oldHeroSpeed3b();
  return p && p.bless3b === 'quick' ? s * 1.1 : s;
};

// ---------- 93 and 95: more hats and cape patterns ----------

// The five old hats stay as buttons. The twelve new ones live in a compact picker under them.
var MORE_HATS = ['Party', 'Top hat', 'Pirate', 'Chef', 'Cowboy', 'Viking', 'Flower', 'Bunny', 'Halo', 'Cat ears', 'Ice cream', 'Propeller'];
var CAPE_PATTERNS = ['Plain', 'Stripes', 'Dots', 'Stars', 'Hearts', 'Zigzag', 'Checks'];
var CAPE_MARKS = ['#ffffff', '#ffd84a', '#222222', '#ff7fd0', '#7fd6ff'];
var hatNameEl = null;    // the name in the "More hats" picker, while the hero screen is open

// A compact picker for a longer list: a button to go back, the name, and a button to go forward.
// Pick "<" or ">" and the hero puts the hat on.
function stepper(list, field, redraw) {
  var at = list.indexOf(hero[field]);
  var name = el('span', at >= 0 ? list[at] : 'Pick one >');
  name.style.cssText = 'display:inline-block;min-width:110px;text-align:center;font-weight:bold;font-size:17px';
  hatNameEl = name;
  function go(by) {
    at = at < 0 ? (by > 0 ? 0 : list.length - 1) : (at + by + list.length) % list.length;
    hero[field] = list[at];
    redraw();
  }
  return [button('<', 'pick', function () { go(-1); }), name, button('>', 'pick', function () { go(1); })];
}

// Called whenever the hero picture is redrawn: the old hat buttons and the picker agree again.
function syncHatPicker() {
  if (!hatNameEl || !document.body.contains(hatNameEl)) return;
  var at = MORE_HATS.indexOf(hero.hat);
  hatNameEl.textContent = at >= 0 ? MORE_HATS[at] : 'Pick one >';
  var all = screenEl.querySelectorAll('button.pick');
  for (var i = 0; i < all.length; i++) {
    if (HATS.indexOf(all[i].textContent) >= 0) all[i].className = 'pick' + (hero.hat === all[i].textContent ? ' on' : '');
  }
}

// Draws the new hats. The old hats are still drawn by the old function.
var oldDrawHat3b = drawHat;
drawHat = function (c, hat) {
  var i;
  if (MORE_HATS.indexOf(hat) < 0) { oldDrawHat3b(c, hat); return; }
  if (hat === 'Party') {
    c.fillStyle = '#e05fb5'; c.beginPath(); c.moveTo(-8, -20); c.lineTo(0, -41); c.lineTo(8, -20); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(-2, -28, 1.8, 0, 7); c.arc(2, -33, 1.8, 0, 7); c.arc(3, -24, 1.8, 0, 7); c.fill();
    c.beginPath(); c.arc(0, -42, 3.5, 0, 7); c.fill();
  } else if (hat === 'Top hat') {
    c.fillStyle = '#222'; c.fillRect(-13, -24, 26, 4); c.fillRect(-8, -38, 16, 15);
    c.fillStyle = '#d9482b'; c.fillRect(-8, -28, 16, 3);
  } else if (hat === 'Pirate') {
    c.fillStyle = '#222'; c.beginPath(); c.moveTo(-15, -19); c.quadraticCurveTo(0, -42, 15, -19); c.quadraticCurveTo(0, -23, -15, -19); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -27, 3, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-4, -23); c.lineTo(4, -20); c.moveTo(4, -23); c.lineTo(-4, -20); c.stroke();
  } else if (hat === 'Chef') {
    c.fillStyle = '#fff'; c.fillRect(-9, -26, 18, 7);
    c.beginPath(); c.arc(-7, -30, 6, 0, 7); c.arc(0, -34, 7, 0, 7); c.arc(7, -30, 6, 0, 7); c.fill();
    c.fillStyle = '#ddd'; c.fillRect(-9, -22, 18, 2);
  } else if (hat === 'Cowboy') {
    c.fillStyle = '#9a6a3a'; c.beginPath(); c.ellipse(0, -21, 16, 4, 0, 0, 7); c.fill();
    roundBox(c, -8, -34, 16, 14, 5); c.fill();
    c.fillStyle = '#5a3a1e'; c.fillRect(-8, -25, 16, 3);
  } else if (hat === 'Viking') {
    c.fillStyle = '#9aa3b2'; c.beginPath(); c.arc(0, -14, 11.5, Math.PI, 0); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.moveTo(-11, -17); c.lineTo(-18, -32); c.lineTo(-7, -23); c.fill();
    c.beginPath(); c.moveTo(11, -17); c.lineTo(18, -32); c.lineTo(7, -23); c.fill();
  } else if (hat === 'Flower') {
    var cols = ['#ff7fd0', '#fff', '#ffd84a', '#fff', '#ff7fd0'];
    for (i = 0; i < 5; i++) {
      var a = Math.PI + i * Math.PI / 4;
      c.fillStyle = '#3fae5f'; c.beginPath(); c.arc(Math.cos(a) * 10.5, -14 + Math.sin(a) * 10.5, 3.6, 0, 7); c.fill();
      c.fillStyle = cols[i]; c.beginPath(); c.arc(Math.cos(a) * 10.5, -14 + Math.sin(a) * 10.5, 3, 0, 7); c.fill();
    }
  } else if (hat === 'Bunny') {
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-5, -33, 3.6, 10, -0.15, 0, 7); c.ellipse(5, -33, 3.6, 10, 0.15, 0, 7); c.fill();
    c.fillStyle = '#ffb0c8'; c.beginPath(); c.ellipse(-5, -33, 1.8, 7, -0.15, 0, 7); c.ellipse(5, -33, 1.8, 7, 0.15, 0, 7); c.fill();
  } else if (hat === 'Halo') {
    c.strokeStyle = '#ffd84a'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, -30 + Math.sin(clock * 3), 9, 3, 0, 0, 7); c.stroke();
  } else if (hat === 'Cat ears') {
    c.fillStyle = '#444'; c.beginPath(); c.moveTo(-10, -19); c.lineTo(-8, -32); c.lineTo(-1, -22); c.fill();
    c.beginPath(); c.moveTo(10, -19); c.lineTo(8, -32); c.lineTo(1, -22); c.fill();
    c.fillStyle = '#ffb0c8'; c.beginPath(); c.moveTo(-8.5, -22); c.lineTo(-7.8, -28); c.lineTo(-4, -23); c.fill();
    c.beginPath(); c.moveTo(8.5, -22); c.lineTo(7.8, -28); c.lineTo(4, -23); c.fill();
  } else if (hat === 'Ice cream') {
    c.fillStyle = '#ff9ad5'; c.beginPath(); c.arc(0, -25, 8, 0, 7); c.fill();
    c.fillStyle = '#fff3d0'; c.beginPath(); c.arc(0, -33, 6.5, 0, 7); c.fill();
    c.fillStyle = '#e8334a'; c.beginPath(); c.arc(0, -40, 2.6, 0, 7); c.fill();
  } else if (hat === 'Propeller') {
    c.fillStyle = '#3f8fe0'; c.beginPath(); c.arc(0, -14, 10.5, Math.PI, 0); c.fill();
    c.fillStyle = '#e2572b'; c.fillRect(-10.5, -15, 21, 3);
    c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -24); c.lineTo(0, -29); c.stroke();
    c.save(); c.translate(0, -29); c.scale(Math.cos(clock * 14), 1);
    c.fillStyle = '#ffd84a'; c.fillRect(-11, -1.5, 22, 3);
    c.restore();
  }
};

// Draws the pattern on the cape (called by drawHero). The cape shape is the clip.
function drawCapePattern(c, look, step) {
  var pat = look.capePattern;
  if (!pat || pat === 'Plain') return;
  var mark = look.capeMark || '#ffffff', i, j;
  c.save();
  c.beginPath(); c.moveTo(-9, -2); c.lineTo(9, -2); c.lineTo(14 + step * 0.5, 21); c.lineTo(-14 + step * 0.5, 21); c.clip();
  c.fillStyle = mark; c.strokeStyle = mark; c.lineWidth = 2;
  if (pat === 'Stripes') {
    for (i = -15; i <= 15; i += 6) c.fillRect(i, -2, 2.5, 24);
  } else if (pat === 'Dots') {
    for (i = -12; i <= 12; i += 7) for (j = 2; j <= 20; j += 7) { c.beginPath(); c.arc(i + (j % 14 ? 3 : 0), j, 1.8, 0, 7); c.fill(); }
  } else if (pat === 'Stars') {
    for (i = -9; i <= 9; i += 9) for (j = 3; j <= 18; j += 8) { starShape(c, i, j, 3); c.fill(); }
  } else if (pat === 'Hearts') {
    for (i = -8; i <= 8; i += 8) for (j = 4; j <= 18; j += 7) {
      c.beginPath(); c.arc(i - 1.4, j - 1, 1.8, 0, 7); c.arc(i + 1.4, j - 1, 1.8, 0, 7); c.fill();
      c.beginPath(); c.moveTo(i - 3.2, j); c.lineTo(i, j + 4); c.lineTo(i + 3.2, j); c.fill();
    }
  } else if (pat === 'Zigzag') {
    for (j = 2; j <= 20; j += 7) {
      c.beginPath(); c.moveTo(-16, j);
      for (i = -16; i <= 16; i += 5) c.lineTo(i, j + ((i / 5) % 2 === 0 ? 0 : 4));
      c.stroke();
    }
  } else if (pat === 'Checks') {
    for (i = -16; i < 16; i += 6) for (j = -2; j < 22; j += 6) if (((i + 16) / 6 + (j + 2) / 6) % 2 === 0) c.fillRect(i, j, 6, 6);
  }
  c.restore();
}

// "Surprise me!" picks a cape pattern too.
var oldSurpriseHero3b = surpriseHero;
surpriseHero = function () {
  oldSurpriseHero3b();
  hero.hat = Math.random() < 0.5 ? hero.hat : MORE_HATS[Math.floor(Math.random() * MORE_HATS.length)];
  hero.capePattern = CAPE_PATTERNS[Math.floor(Math.random() * CAPE_PATTERNS.length)];
  hero.capeMark = CAPE_MARKS[Math.floor(Math.random() * CAPE_MARKS.length)];
};

// ---------- 94: weapon skins ----------

var WSKINS = [
  { id: '', name: 'Plain' },
  { id: 'gold', name: 'Golden', badge: 'rich', colour: '#ffd84a', glow: '#fff3a0' },
  { id: 'rainbow', name: 'Rainbow', badge: 'kind', colour: 'rainbow', glow: '#ffffff' },
  { id: 'flame', name: 'Flame', badge: 'boss', colour: '#ff6a1f', glow: '#ffb347' },
  { id: 'frost', name: 'Frosty', badge: 'explorer', colour: '#bfeaff', glow: '#7fd6ff' },
  { id: 'shadow', name: 'Shadow', badge: 'secret', colour: '#2a2438', glow: '#9a6aff' },
  { id: 'star', name: 'Starry', badge: 'nohit', colour: 'star', glow: '#ffffff' },
  { id: 'leaf', name: 'Leafy', badge: 'petpal', colour: '#5fcf6f', glow: '#b8ff8a' },
  { id: 'candy', name: 'Candy', badge: 'detective', colour: '#ff8fc8', glow: '#ffffff' }
];

function skinUnlocked(s) { return !s.badge || !!META.badges[s.badge]; }
function skinById(id) {
  for (var i = 0; i < WSKINS.length; i++) if (WSKINS[i].id === id) return WSKINS[i];
  return WSKINS[0];
}
function badgeName(id) {
  var b = BADGES.filter(function (x) { return x.id === id; })[0];
  return b ? b.name : id;
}

// The forge shows the skins as a small picker next to the colours: < name >. A skin is locked until you win its badge.
function forgeSkinItems() {
  ensure3b();
  var at = WSKINS.indexOf(skinById(p.wskin));
  var name = el('span', '');
  name.style.cssText = 'display:inline-block;min-width:150px;text-align:center;font-weight:bold;font-size:15px';
  function show1() {
    var s = WSKINS[at];
    name.textContent = skinUnlocked(s) ? s.name + (p.wskin === s.id ? ' (on)' : '') : s.name + ' (locked)';
    name.title = skinUnlocked(s) ? '' : 'Win the ' + badgeName(s.badge) + ' badge to unlock this.';
    if (!skinUnlocked(s)) toast('Win the ' + badgeName(s.badge) + ' badge to unlock ' + s.name + '.');
    name.style.opacity = skinUnlocked(s) ? '1' : '0.6';
  }
  function go(by) {
    at = (at + by + WSKINS.length) % WSKINS.length;
    var s = WSKINS[at];
    if (skinUnlocked(s)) p.wskin = s.id;
    show1();
  }
  show1();
  return [el('label', 'Skin'), button('<', 'pick', function () { go(-1); }), name, button('>', 'pick', function () { go(1); })];
}

// While the hero is drawn, "skinNow" holds the skin and the weapon takes its colour and glow.
var oldDrawOne3b = drawOne;
drawOne = function (h, look, main) {
  var s = main && p && p.wskin ? skinById(p.wskin) : null;
  skinNow = s && s.id && skinUnlocked(s) ? s : null;
  try { oldDrawOne3b(h, look, main); } finally { skinNow = null; }
};

var oldBladeColour3b = bladeColour;
bladeColour = function (normal) {
  if (!skinNow) return oldBladeColour3b(normal);
  if (skinNow.colour === 'rainbow') return 'hsl(' + Math.floor(clock * 160) % 360 + ', 90%, 60%)';
  if (skinNow.colour === 'star') return Math.floor(clock * 6) % 2 ? '#fff36a' : '#ffffff';
  return skinNow.colour;
};

var oldDrawWeapon3b = drawWeapon;
drawWeapon = function (c, weapon, a, swing) {
  if (!skinNow) { oldDrawWeapon3b(c, weapon, a, swing); return; }
  c.save();
  c.shadowColor = skinNow.glow; c.shadowBlur = 12;
  oldDrawWeapon3b(c, weapon, a, swing);
  c.restore();
};

// ---------- 96: the card album, reached from the monster book ----------

var oldBookScreen3b = bookScreen;
bookScreen = function (back) {
  oldBookScreen3b(back);
  var all = screenEl.lastChild;
  if (all && all.tagName === 'BUTTON') {
    var r = row([button('Card album (' + cardCount() + ')', '', function () { albumScreen(0, back); }), all]);
    screenEl.appendChild(r);
  }
};

function albumScreen(page, back) {
  var names = Object.keys(META.cards || {}).sort();
  var per = 10, pages = Math.max(1, Math.ceil(names.length / per));
  page = Math.max(0, Math.min(pages - 1, page));
  var parts = [el('h2', 'Card album'), el('p', names.length ? 'You have cards for ' + names.length + ' monsters. Gold ones are shiny!' : 'No cards yet. Monsters drop them now and then. Bosses nearly always do!')];
  var box = el('div', '', 'row');
  box.style.maxWidth = '720px';
  names.slice(page * per, page * per + per).forEach(function (name) {
    var cd = META.cards[name];
    var b = el('button', name + ': common ' + cd.c + ', rare ' + cd.r + ', shiny ' + cd.s, 'pick');
    b.style.borderLeft = '14px solid ' + (cd.color || '#999');
    b.style.fontSize = '14px';
    if (cd.s > 0) b.style.background = '#9a7a10';
    else if (cd.r > 0) b.style.background = '#2f6fa8';
    box.appendChild(b);
  });
  parts.push(box);
  var pager = [];
  if (page > 0) pager.push(button('< Back a page', '', function () { albumScreen(page - 1, back); }));
  if (page < pages - 1) pager.push(button('More cards >', '', function () { albumScreen(page + 1, back); }));
  pager.push(button('Back to the book', 'big', function () { bookScreen(back); }));
  parts.push(row(pager));
  show(parts);
}

// ---------- the pause menu: sidekick switch and keys ----------

var oldOpenPause3b = openPause;
openPause = function () {
  oldOpenPause3b();
  if (!p) return;
  ensure3b();
  var line = el('p', 'Keys: ' + p.keys + '. Sidekick: ' + sidekickInfo().name + '.');
  line.style.fontSize = '14px'; line.style.color = '#ffd84a';
  screenEl.insertBefore(line, screenEl.children[2] || null);
  var kids = screenEl.children;
  for (var i = 0; i < kids.length; i++) {
    if (kids[i].className === 'row' && kids[i].textContent.indexOf('Resume') >= 0) {
      kids[i].appendChild(button(META.sidekickOff ? 'Sidekick: off' : 'Sidekick: on', META.sidekickOff ? 'pick' : 'pick on', function () {
        META.sidekickOff = !META.sidekickOff;
        sk.say = ''; sk.life = 0;
        saveMeta();
        openPause();
      }));
    }
  }
};

// ---------- the hooks that run every moment and draw every frame ----------

// The dream flips your controls while the game moves you.
var oldUpdate3b = update;
update = function (dt) {
  var flip = !!(place && place.dream && playing);
  if (flip) flipControls();
  try { oldUpdate3b(dt); } finally { if (flip) flipControls(); }
};

var oldUpdateExtras3b = updateExtras;
updateExtras = function (dt) {
  oldUpdateExtras3b(dt);
  if (!gameOn()) return;
  ensure3b();
  tickSidekick(dt);
  if (!inMaze && !inSecret) {
    tickPages(); tickRescue(dt); tickLockBoxes();
    if (inCamp && !inMarket && campRival) campRival.t += dt;
    tickVillagers();
  }
  if (rain && !sk.won) { sk.won = true; skSay('win', true); }
};

// Under the monsters: the things on the floor.
function drawRound3bFloor() {
  if (!gameOn()) return;
  if (inCamp && !inMarket) {
    drawHallDoor();
    if (campRival) {
      var r = campRival, c = ctx;
      drawHero(c, r.x, r.y, r.look, 2.9, 0, 1, 0, 'sword');
      c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center';
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillText(r.look.name + ' the rival', r.x, r.y + 44);
      c.textAlign = 'left';
      drawBubble(c, dist(r, p) < 90 ? 'A duel? Press E!' : 'Fancy a duel?', r.x, r.y - 44);
    }
  }
  drawPages(); drawLockBoxes(); drawRescue(); drawVillagers();
  if (sidekickOn() && !inMaze && !inSecret && !(place && place.mini) && !(inCamp && inMarket && inFair)) {
    drawSidekick(ctx, sk.x, sk.y, sidekickInfo());
  }
}

// On top of everything: what the sidekick says.
function drawRound3bTop() {
  if (!gameOn() || !sidekickOn() || sk.life <= 0 || !sk.say) return;
  drawBubble(ctx, sk.say, sk.x, sk.y - 24);
}
