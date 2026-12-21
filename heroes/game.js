// Numbers you can change. Each one is a box with a label.
var START_HEARTS = 5;
var HERO_SPEED = 220;
var SWORD_DAMAGE = 2;

var W = 800, H = 500;

// What each power does. The names come from the myth you pick.
var POWERS = {
  bolt:   { cooldown: 2,  help: 'Zaps the nearest monster.' },
  wave:   { cooldown: 5,  help: 'Pushes back and hurts monsters near you.' },
  shield: { cooldown: 10, help: 'Nothing can hurt you for a few seconds.' },
  heal:   { cooldown: 14, help: 'Gives you back 2 hearts.' },
  dash:   { cooldown: 4,  help: 'Zoom forward and bash monsters.' },
  freeze: { cooldown: 12, help: 'Freezes every monster for a bit.' },
  storm:  { cooldown: 8,  help: 'Zaps five monsters at once from the sky.' },
  fire:   { cooldown: 6,  help: 'Shoots fireballs out in a ring all around you.' },
  speed:  { cooldown: 10, help: 'You run super fast for a few seconds.' },
  pet:    { cooldown: 15, help: 'Calls an animal friend to fight with you.' }
};

var MYTHS = {
  greek: {
    name: 'Greek',
    people: ['Farmer Nikos', 'Old Sailor Theo', 'Shield Maker Daphne', 'Temple Keeper Iris'],
    item: 'golden apples',
    camp: 'Olive Grove Camp',
    maze: 'The Labyrinth', treasure: 'golden thread',
    hazard: 'rolling rocks', hazardColor: '#8a8f99', guardian: 'grumpy stone lion',
    friends: ['Kora', 'Dion', 'Pip', 'Thea', 'Milo'],
    // Why the boss is bad: clues you find, what he says, and how it ends.
    clues: [
      "A harpy dropped a note. It says: \"Bring the hero to the maze. The boss is lonely.\" Lonely?!",
      "Someone scratched words on a tree: \"Nobody ever visits me. From M.\"",
      "The cyclops grumbled: \"The boss has been stuck in that maze his whole life.\"",
      "I found a tiny toy bull made of clay. Someone played with this, all alone."
    ],
    why: "The Minotaur roars: \"They locked me in this maze when I was little. Nobody ever came to play! So now EVERYONE can be scared and alone, like me!\"",
    ending: "The Minotaur sat down and sniffed. So I showed him the way out of the maze. Now he runs a bouncy castle. True story.",
    gods: [
      { name: 'Zeus', title: 'god of the sky', power: 'bolt' },
      { name: 'Poseidon', title: 'god of the sea', power: 'wave' },
      { name: 'Athena', title: 'goddess of wisdom', power: 'shield' },
      { name: 'Apollo', title: 'god of healing', power: 'heal' },
      { name: 'Hermes', title: 'the speedy god', power: 'dash' },
      { name: 'Hecate', title: 'goddess of magic', power: 'freeze' }
    ],
    powerNames: { bolt: 'Lightning Bolt', wave: 'Tidal Wave', shield: 'Wise Shield', heal: 'Golden Apple', dash: 'Winged Dash', freeze: 'Stone Stare', storm: 'Sky Storm', fire: 'Ring of Fire', speed: 'Super Speed', pet: 'Owl Friend' },
    small: { name: 'Harpy', color: '#b565c9', wings: true },
    mid: { name: 'Skeleton', color: '#e8e4d0' },
    big: { name: 'Cyclops', color: '#c9853f', oneEye: true },
    mini: { name: 'The Hydra', color: '#3f9f6f', heads: true, style: 'split' },
    boss: { name: 'The Minotaur', color: '#8a3b2a', horns: true, style: 'charge' },
    levels: [
      { title: "My Lunch Gets Stolen by a Bird Lady", ground: '#6fbf5f', story: "I was just eating my sandwich at school. Then a bird lady stole it! A voice boomed in my head: \"You are my child. Fight!\" Worst lunch break ever." },
      { title: "I Get Chased Through a Forest by Bones", ground: '#3f8f4f', story: "A talking owl told me to run to a hidden temple. It forgot to mention the skeleton warriors. Thanks a lot, owl." },
      { title: "A One-Eyed Giant Wants Me for Dinner", ground: '#8a7f72', story: "The path goes through a cave. Something BIG with one eye lives here. I really hope it only eats vegetables." },
      { title: "I Climb a Mountain in a Storm (Bad Idea)", ground: '#9fb0c0', story: "The gods live at the top of this mountain. Every monster in the world is in my way. No pressure." },
      { title: "The Bull Man Is Not Happy to See Me", ground: '#c9b27a', story: "At the top is a maze. Inside waits the Minotaur. If I beat him, I am a true hero. If not... let us not think about that." }
    ]
  },
  norse: {
    name: 'Norse',
    people: ['Fisher Olaf', 'Storyteller Ingrid', 'Smith Bjorn', 'Bridge Keeper Astrid'],
    item: 'rune stones',
    camp: 'Pine Hall Camp',
    maze: 'The Ice Caves', treasure: 'frozen crown',
    hazard: 'giant snowballs', hazardColor: '#ffffff', guardian: 'troll under the bridge',
    friends: ['Sigrid', 'Erik', 'Tove', 'Bo', 'Liv'],
    // Why the boss is bad: clues you find, what he says, and how it ends.
    clues: [
      "One wolf wore a collar. The tag says: \"Belongs to the Frost Giant King. Find the warm ones.\"",
      "A draugr dropped an invitation to the feast of the gods. The name on it is crossed out.",
      "The frost giant muttered: \"Every year the gods have a feast. Every year they forget our king.\"",
      "There is a sign on the bridge: \"No giants allowed.\" That is a bit mean."
    ],
    why: "The Frost Giant King booms: \"Every year the gods feast in their warm hall. They NEVER invite me! If I must be cold and left out, I will freeze the whole world!\"",
    ending: "I told the gods to save him a seat. Now he comes to every feast, and he brings the ice cream.",
    gods: [
      { name: 'Thor', title: 'god of thunder', power: 'bolt' },
      { name: 'Freya', title: 'goddess of magic', power: 'heal' },
      { name: 'Skadi', title: 'goddess of winter', power: 'freeze' },
      { name: 'Odin', title: 'king of the gods', power: 'shield' },
      { name: 'Tyr', title: 'god of bravery', power: 'dash' },
      { name: 'Vidar', title: 'god with the mighty boot', power: 'wave' }
    ],
    powerNames: { bolt: 'Thunder Hammer', wave: 'Giant Stomp', shield: 'Rune Shield', heal: 'Healing Light', dash: 'Wolf Dash', freeze: 'Ice Freeze', storm: 'Thunder Storm', fire: 'Flame Ring', speed: 'Horse Gallop', pet: 'Raven Friend' },
    small: { name: 'Wolf', color: '#7d8597' },
    mid: { name: 'Draugr', color: '#5fa38a' },
    big: { name: 'Frost Giant', color: '#8fd3f4' },
    mini: { name: 'Fenrir the Giant Wolf', color: '#555b6e', ears: true, style: 'pounce' },
    boss: { name: 'The Frost Giant King', color: '#4a7fd0', horns: true, style: 'shoot', shot: '#dff6ff' },
    levels: [
      { title: "My Snowman Gets Eaten by Wolves", ground: '#dfe9f2', story: "At playtime I built a snowman. Then wolves with glowing eyes ate it! A voice said: \"You are my child. Fight!\" So much for playtime." },
      { title: "A Bossy Raven Gives Me Directions", ground: '#5f8f6f', story: "A raven told me to find the rainbow bridge. It did not tell me about the spooky draugr. Ravens are terrible at directions." },
      { title: "I Go Ice Skating With a Giant", ground: '#bfe0ee', story: "The ice on the lake creaks. A frost giant is stomping across it. He does not look like he wants to play." },
      { title: "I Cross a Rainbow and Nobody Gives Me Gold", ground: '#c9a0dc', story: "The bridge to the land of the gods is right here. So are monsters, on every side. Typical." },
      { title: "The King of Cold Needs to Chill Out", ground: '#a9c9e9', story: "The Frost Giant King sits on his frozen throne. If I beat him, I am a true hero. I should have worn a warmer coat." }
    ]
  },
  egypt: {
    name: 'Egyptian',
    people: ['Baker Nefer', 'Boatman Paneb', 'Scribe Amon', 'Painter Merit'],
    item: 'lost scrolls',
    camp: 'Palm Oasis Camp',
    maze: 'The Lost Tomb', treasure: 'sun jewel',
    hazard: 'spinning sand balls', hazardColor: '#d9b45a', guardian: 'sleepy cat statue',
    friends: ['Mina', 'Omar', 'Zed', 'Nour', 'Sami'],
    // Why the boss is bad: clues you find, what he says, and how it ends.
    clues: [
      "One beetle carried a tiny scroll. It says: \"Find the sun. The boss wants it.\"",
      "A mummy mumbled: \"Our boss has never seen daylight. Not even once.\"",
      "The crocodile guard snapped: \"It is always dark where Apep lives. Always.\"",
      "On the pyramid wall is a drawing of a snake looking up at the sun. The snake looks sad."
    ],
    why: "Apep hisses: \"I have lived in the dark forever. I have never felt the warm sun. So I will swallow it and keep it all for myself!\"",
    ending: "We made a deal. Apep gets to watch every sunset from the best seat in the sky. He says orange is his favourite colour.",
    gods: [
      { name: 'Ra', title: 'god of the sun', power: 'bolt' },
      { name: 'Isis', title: 'goddess of magic', power: 'heal' },
      { name: 'Sobek', title: 'the crocodile god', power: 'dash' },
      { name: 'Set', title: 'god of desert storms', power: 'wave' },
      { name: 'Khepri', title: 'the scarab god', power: 'shield' },
      { name: 'Anubis', title: 'god of mummies', power: 'freeze' }
    ],
    powerNames: { bolt: 'Sun Beam', wave: 'Sand Storm', shield: 'Scarab Shield', heal: 'Healing Magic', dash: 'Crocodile Charge', freeze: 'Mummy Wrap', storm: 'Star Shower', fire: 'Sun Fire', speed: 'Desert Wind', pet: 'Cat Guardian' },
    small: { name: 'Scarab', color: '#2f7f8f' },
    mid: { name: 'Mummy', color: '#e6dcb8' },
    big: { name: 'Crocodile Guard', color: '#4f8f3f' },
    mini: { name: 'The Sphinx', color: '#d9b45a', ears: true, style: 'shoot', shot: '#f2d98a' },
    boss: { name: 'Apep the Giant Snake', color: '#7a2f8f', tail: true, style: 'pounce' },
    levels: [
      { title: "Beetles Wreck My Sandcastle", ground: '#ead9a0', story: "I built the best sandcastle ever in the school sandpit. Then beetles burst out of it! A voice said: \"You are my child. Fight!\" I wanted an ice cream, not a battle." },
      { title: "A Cat Takes Me for a Walk", ground: '#e6c77a', story: "A clever cat led me into the desert. Then mummies climbed out of the sand. I think the cat did that on purpose." },
      { title: "I Go Swimming With Crocodiles (Not My Idea)", ground: '#7fbf9f', story: "I have to cross the great river. The crocodile guards are snapping their jaws. And I forgot my swimming costume." },
      { title: "I Get Lost in a Very Pointy Building", ground: '#b79a5a', story: "It is very dark inside the pyramid. Monsters hide in every corner. Who turned off the lights?" },
      { title: "A Very Big Snake Wants to Eat the Sun", ground: '#8f7aa0', story: "Apep the giant snake wants to swallow the sun. If I beat him, I am a true hero. Also, we get to keep daytime." }
    ]
  }
};

// How many of each monster come in each level.
var WAVES = [
  { small: 6, mid: 0, big: 0, boss: 0 },
  { small: 6, mid: 4, big: 0, boss: 0 },
  { small: 4, mid: 4, big: 1, mini: 1, boss: 0 },
  { small: 6, mid: 6, big: 3, boss: 0 },
  { small: 0, mid: 0, big: 0, boss: 1 }
];

// The quest a person gives you in each level, and the prize for doing it.
var QUESTS = [
  { type: 'fetch', count: 3, prize: 'heart' },
  { type: 'hunt', kind: 'mid', count: 3, prize: 'weapon' },
  { type: 'hunt', kind: 'big', count: 1, prize: 'star' },
  { type: 'fetch', count: 5, prize: 'heart' }
];
var PRIZES = { heart: 'one more heart', weapon: 'a stronger weapon', star: 'a power upgrade' };
var HELPER_LOOK = { skin: '#e0ac69', hair: '#888888', shirt: '#b08a4f', style: 'Short' };

var KINDS = {
  small: { r: 12, hp: 2, speed: 110, dmg: 1 },
  mid:   { r: 16, hp: 5, speed: 75, dmg: 1 },
  big:   { r: 26, hp: 12, speed: 50, dmg: 2 },
  mini:  { r: 34, hp: 28, speed: 70, dmg: 1 },
  boss:  { r: 46, hp: 60, speed: 60, dmg: 2 },
  dummy: { r: 20, hp: 9999, speed: 0, dmg: 0 }
};
var DUMMY_LOOK = { name: 'Training Dummy', color: '#c9a36a' };
var TRAINER_LOOK = { skin: '#c68642', hair: '#d9482b', shirt: '#3fae5f', style: 'Spiky' };
// Five friends live at camp. Sometimes one of them is secretly a spy for
// the boss, and sometimes nobody is. It changes each time you play.
var FRIEND_LOOKS = [
  { skin: '#8d5524', hair: '#2b1b10', shirt: '#8f5fe0', style: 'Long' },
  { skin: '#ffe0c4', hair: '#e8c15a', shirt: '#e2572b', style: 'Short' },
  { skin: '#f1c27d', hair: '#3f6fe0', shirt: '#f2c230', style: 'Spiky' },
  { skin: '#c68642', hair: '#d9482b', shirt: '#3f8fe0', style: 'Long' },
  { skin: '#5a3a1e', hair: '#f2f2f2', shirt: '#333333', style: 'Short' }
];
var FRIEND_SPOTS = [[290, 225], [680, 110], [135, 420], [560, 385], [720, 405]];
// What they say on each visit to camp. The spy says the sneaky line.
var FRIEND_LINES = [
  { good: ['I have lived at camp since I was six.', 'Nice fighting out there!', 'I can juggle three apples. Watch!', 'Do you like my hat? I am not wearing one.', 'Welcome! The soup is nearly ready.'],
    spy: 'So... what powers do you have? Just asking.' },
  { good: ['I made soup. Want some?', 'The boss scares me a LOT.', 'I am learning to whistle.', 'You are getting really strong!', 'I counted the stars. There are lots.'],
    spy: 'Which way are you going next? No reason.' },
  { good: ['I fixed your shoes for you.', 'I will guard the camp tonight.', 'I drew a picture of you fighting.', 'My tent has a hole in it.', 'We believe in you!'],
    spy: 'I was NOT out of camp last night. Who said that?' },
  { good: ['Is somebody telling the boss our plans?', 'It was not me. I promise!', 'I trust everyone here. I think.', 'Be careful in the last fight!', 'I am too sleepy to be a spy.'],
    spy: 'A spy? Here? Ha ha... how silly.' }
];
// The three huts at camp. Which hut you live in depends on your first power.
var HUTS = [
  { name: 'Storm Hut', powers: ['bolt', 'wave'], roof: '#3f8fe0', x: 150, y: 120 },
  { name: 'Guardian Hut', powers: ['shield', 'heal'], roof: '#f2c230', x: 335, y: 95 },
  { name: 'Trickster Hut', powers: ['dash', 'freeze'], roof: '#8f5fe0', x: 520, y: 115 }
];
// Riddles a guardian asks on your journey. The first answer is the right one
// here, but the game shuffles them before it shows you.
var RIDDLES = [
  { ask: 'I have hands but I can not clap. What am I?', answers: ['A clock', 'A crab', 'A glove'] },
  { ask: 'What has to be broken before you can use it?', answers: ['An egg', 'A window', 'A promise'] },
  { ask: 'What gets wetter the more it dries?', answers: ['A towel', 'A fish', 'The sun'] },
  { ask: 'I have teeth but I can not bite. What am I?', answers: ['A comb', 'A shark', 'A baby'] },
  { ask: 'What goes up but never comes down?', answers: ['Your age', 'A ball', 'A lift'] },
  { ask: 'What has legs but can not walk?', answers: ['A table', 'A spider', 'A snake'] }
];
var CLASSMATES = [
  { x: 180, y: 250, look: { skin: '#ffe0c4', hair: '#d9482b', shirt: '#3fae5f', style: 'Long' }, say: 'Psst. Want half my sandwich?' },
  { x: 540, y: 360, look: { skin: '#8d5524', hair: '#2b1b10', shirt: '#f2c230', style: 'Short' }, say: 'I bet the teacher is secretly a wizard.' },
  { x: 540, y: 250, look: { skin: '#f1c27d', hair: '#e8c15a', shirt: '#8f5fe0', style: 'Spiky' }, say: 'Did you do the homework? Me neither.' }
];
var DESKS = [[180, 250], [300, 250], [420, 250], [540, 250], [180, 360], [300, 360], [420, 360], [540, 360]];
var MY_DESK = { x: 300, y: 360 };
var TEACHER_LOOK = { skin: '#c68642', hair: '#555555', shirt: '#7a4a8f', style: 'Long' };
// Jobs your friends sometimes ask you to do at camp.
var CAMP_QUESTS = [
  { type: 'fetch', count: 8, thing: 'lost socks', prize: 'heart' },
  { type: 'bash', count: 25, prize: 'weapon' },
  { type: 'fetch', count: 10, thing: 'bits of firewood', prize: 'star' }
];
var TIPS = [
  'Bash the dummy to practise!',
  'Press 1 to use your power.',
  'Upgraded powers are ready sooner.',
  'Do quests to win prizes.',
  'Big bosses have tricks. Keep moving!'
];

// The weapons you can be handed after level 2.
var WEAPONS = {
  sword:  { name: 'Sword',  help: 'Quick and easy to use.', reach: 62, arc: 1.2, bonus: 0, wait: 0.35, push: 260 },
  spear:  { name: 'Spear',  help: 'Pokes monsters from far away.', reach: 100, arc: 0.5, bonus: 1, wait: 0.4, push: 260 },
  hammer: { name: 'Hammer', help: 'Slow, but a giant BONK.', reach: 60, arc: 1.7, bonus: 3, wait: 0.7, push: 520 },
  bow:    { name: 'Bow',    help: 'Shoots arrows across the screen.', reach: 0, arc: 0, bonus: 0, wait: 0.45, push: 150 }
};

var SKINS = ['#ffe0c4', '#f1c27d', '#c68642', '#8d5524', '#5a3a1e', '#7fd6ff'];
var HAIRS = ['#2b1b10', '#7a4a1e', '#e8c15a', '#d9482b', '#f2f2f2', '#3f6fe0', '#e05fb5'];
var SHIRTS = ['#e2572b', '#3f8fe0', '#3fae5f', '#8f5fe0', '#f2c230', '#333333'];
var STYLES = ['Short', 'Spiky', 'Long'];

var canvas = document.getElementById('game');
var ctx = canvas.getContext('2d');
var screenEl = document.getElementById('screen');
var powersEl = document.getElementById('powers');

var hero = { name: 'Hero', skin: SKINS[1], hair: HAIRS[0], shirt: SHIRTS[1], style: 'Short' };
var myth = null;
var god = null;
var level = 0;
var playing = false;
var clock = 0;

var p = null;          // the player
var monsters = [];
var shots = [];
var effects = [];
var pickups = [];
var decor = [];
var queue = [];
var spawnTimer = 0;
var clearTimer = 0;
var quest = null;    // the quest for this level
var items = [];      // things to find for a quest
var badShots = [];   // things the bosses shoot at you
var inSchool = false; // true at the very start, before you know you are a hero
var school = null;
var inCross = false;  // true on a journey where you dodge things
var cross = null;
var inMaze = false;  // true when you are inside the dark maze
var maze = null;     // the walls, the treasure and the way out
var inCamp = false;  // true when you are resting at camp
var pet = null;      // an animal friend, when you call one

var keys = {};
var stick = { x: 0, y: 0 };
var swordHeld = false;

// ---------- small helpers ----------

function el(tag, text, cls) {
  var e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function show(parts) {
  playing = false;
  screenEl.innerHTML = '';
  for (var i = 0; i < parts.length; i++) screenEl.appendChild(parts[i]);
  screenEl.className = '';
}

function hideScreen() {
  screenEl.className = 'hidden';
}

function button(text, cls, onClick) {
  var b = el('button', text, cls);
  b.addEventListener('click', onClick);
  return b;
}

function row(items) {
  var r = el('div', '', 'row');
  for (var i = 0; i < items.length; i++) r.appendChild(items[i]);
  return r;
}

function shuffle(list) {
  for (var i = list.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = list[i]; list[i] = list[j]; list[j] = t;
  }
  return list;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// ---------- menu screens ----------

function titleScreen() {
  show([
    el('h1', 'Myth Hero'),
    el('p', 'Make your own hero. Find out your mum or dad is a god. Fight monsters level by level!'),
    button('Start', 'big', mythScreen)
  ]);
}

function mythScreen() {
  var cards = [];
  ['greek', 'norse', 'egypt'].forEach(function (id) {
    var m = MYTHS[id];
    var b = button(m.name + ' myths', 'card', function () { myth = m; heroScreen(); });
    b.appendChild(el('small', 'Fight the ' + m.small.name + ', the ' + m.big.name + ' and ' + m.boss.name + '.'));
    cards.push(b);
  });
  show([el('h2', 'Pick your myth world'), row(cards)]);
}

function heroScreen() {
  var preview = document.createElement('canvas');
  preview.width = 120; preview.height = 170;
  var pc = preview.getContext('2d');

  function redraw() {
    pc.clearRect(0, 0, 120, 170);
    drawHero(pc, 50, 92, hero, -0.6, 0, 2.6, 0, 'sword');
  }

  function swatches(list, field) {
    var buttons = list.map(function (color) {
      var b = el('button', '', 'swatch' + (hero[field] === color ? ' on' : ''));
      b.style.background = color;
      b.addEventListener('click', function () {
        hero[field] = color;
        buttons.forEach(function (x) { x.className = 'swatch'; });
        b.className = 'swatch on';
        redraw();
      });
      return b;
    });
    return buttons;
  }

  var nameBox = document.createElement('input');
  nameBox.type = 'text';
  nameBox.maxLength = 12;
  nameBox.value = hero.name;

  var styleButtons = STYLES.map(function (s) {
    var b = button(s, 'pick' + (hero.style === s ? ' on' : ''), function () {
      hero.style = s;
      styleButtons.forEach(function (x) { x.className = 'pick'; });
      b.className = 'pick on';
      redraw();
    });
    return b;
  });

  show([
    el('h2', 'Make your hero'),
    row([preview, row([el('label', 'Name'), nameBox])]),
    row([el('label', 'Skin')].concat(swatches(SKINS, 'skin'))),
    row([el('label', 'Hair')].concat(swatches(HAIRS, 'hair'))),
    row([el('label', 'Style')].concat(styleButtons)),
    row([el('label', 'Shirt')].concat(swatches(SHIRTS, 'shirt'))),
    button('Next', 'big', function () {
      hero.name = nameBox.value.trim() || 'Hero';
      godScreen();
    })
  ]);
  redraw();
}

function godScreen() {
  var cards = myth.gods.map(function (g) {
    var b = button(g.name + ', ' + g.title, 'card', function () { god = g; newGame(); });
    b.appendChild(el('small', 'Power: ' + myth.powerNames[g.power] + '. ' + POWERS[g.power].help));
    return b;
  });
  show([el('h2', 'Who is your god parent?'), el('p', 'They give you your first power.'), row(cards)]);
}

function questText(q) {
  if (q.type === 'fetch') return 'Find my ' + q.count + ' ' + (q.thing || myth.item) + '!';
  if (q.type === 'bash') return 'Hit the dummy ' + q.count + ' times!';
  var name = myth[q.kind].name;
  if (q.count > 1) name = name.slice(-1) === 'y' ? name.slice(0, -1) + 'ies' : name + 's';
  return 'Beat ' + q.count + ' ' + name + '!';
}

function storyScreen() {
  var info = myth.levels[level];
  var parts = [
    el('h2', 'Level ' + (level + 1) + ': ' + info.title),
    el('p', info.story)
  ];
  var q = QUESTS[level];
  if (q && !p.questsDone[level]) {
    parts.push(el('p', 'Quest! ' + myth.people[level] + ' says: "' + questText(q) + '" Prize: ' + PRIZES[q.prize] + '.'));
  }
  if (level === WAVES.length - 1) parts.push(el('p', myth.why));
  parts.push(button('Fight!', 'big', startLevel));
  show(parts);
}

// Call this each time you do one bit of the quest.
function questStep() {
  if (!quest || quest.done) return;
  quest.got += 1;
  if (quest.got < quest.info.count) return;
  quest.done = true;
  quest.cheer = 3;
  p.questsDone[quest.key] = true;
  var prize = quest.info.prize;
  if (prize === 'heart') { p.maxHp += 1; p.hp += 1; }
  if (prize === 'weapon') p.sword += 1;
  if (prize === 'star') {
    var canGrow = shuffle(p.powers.filter(function (id) { return powerLevel(id) < 3; }));
    if (canGrow.length) {
      p.stars[canGrow[0]] = (p.stars[canGrow[0]] || 0) + 1;
      buildPowerBar();
    } else {
      p.sword += 1;
    }
  }
}

function rewardScreen() {
  var cards = [];
  var left = shuffle(Object.keys(POWERS).filter(function (id) { return p.powers.indexOf(id) < 0; }));
  left.slice(0, 1).forEach(function (id) {
    var b = button('New power: ' + myth.powerNames[id], 'card', function () {
      p.powers.push(id);
      nextLevel();
    });
    b.appendChild(el('small', POWERS[id].help));
    cards.push(b);
  });
  var canGrow = shuffle(p.powers.filter(function (id) { return powerLevel(id) < 3; }));
  canGrow.slice(0, 1).forEach(function (id) {
    var b = button('Upgrade: ' + myth.powerNames[id], 'card', function () {
      p.stars[id] = (p.stars[id] || 0) + 1;
      nextLevel();
    });
    b.appendChild(el('small', 'Goes up to level ' + (powerLevel(id) + 1) + '. Stronger, and ready sooner.'));
    cards.push(b);
  });
  var heart = button('One more heart', 'card', function () { p.maxHp += 1; nextLevel(); });
  heart.appendChild(el('small', 'You can take one more hit.'));
  cards.push(heart);
  var sword = button('Stronger weapon', 'card', function () { p.sword += 1; nextLevel(); });
  sword.appendChild(el('small', 'Your weapon hits harder.'));
  cards.push(sword);
  show([
    el('h2', 'Level ' + (level + 1) + ' clear!'),
    el('p', 'Clue! ' + myth.clues[level]),
    el('p', 'Pick a prize, ' + hero.name + '.'),
    row(cards)
  ]);
}

function weaponScreen() {
  var cards = Object.keys(WEAPONS).map(function (id) {
    var w = WEAPONS[id];
    var b = button(w.name, 'card', function () {
      p.weapon = id;
      p.pickedWeapon = true;
      startCamp();
    });
    b.appendChild(el('small', w.help));
    return b;
  });
  show([
    el('h2', 'A gift from ' + god.name + '!'),
    el('p', 'You have been so brave that ' + god.name + ' hands you a magic weapon. Which one do you take?'),
    row(cards)
  ]);
}

// Before the last fight you have to work out who the spy is, if anyone.
function spyScreen() {
  var cards = myth.friends.map(function (name, i) {
    return button(name, '', function () { spyAnswer(i); });
  });
  cards.push(button('Nobody is a spy', '', function () { spyAnswer(-1); }));
  show([
    el('h2', 'Is there a spy at camp?'),
    el('p', 'The boss seems to know all my secrets. Is one of my friends telling him? Think about what they said to you.'),
    row(cards)
  ]);
}

function spyAnswer(guess) {
  var parts = [];
  p.spyDone = true;
  if (guess === p.spy) {
    p.maxHp += 1;
    parts.push(el('h2', p.spy < 0 ? 'You got it! Nobody is a spy!' : 'You got it! It was ' + myth.friends[p.spy] + '!'));
    parts.push(el('p', 'Great detective work. Prize: one more heart.'));
  } else if (p.spy < 0) {
    parts.push(el('h2', 'Oops! Nobody is a spy!'));
    parts.push(el('p', 'Poor ' + myth.friends[guess] + ' did nothing wrong. Sorry, ' + myth.friends[guess] + '.'));
  } else {
    parts.push(el('h2', 'Oh no! It was ' + myth.friends[p.spy] + '!'));
    if (guess >= 0) parts.push(el('p', 'Poor ' + myth.friends[guess] + ' did nothing wrong. Sorry, ' + myth.friends[guess] + '.'));
  }
  if (p.spy < 0) {
    parts.push(el('p', 'All my friends are true friends. The boss just has very big ears.'));
  } else {
    parts.push(el('p', myth.friends[p.spy] + ' looks at the floor. "The boss promised I could be the leader of the camp. I wanted everyone to listen to me for once."'));
    parts.push(el('p', 'My own friend! Now the boss knows all my moves.'));
  }
  parts.push(button('Carry on', 'big', startJourney));
  show(parts);
}

function deadScreen() {
  show([
    el('h2', 'Ouch! The monsters got you.'),
    el('p', 'Heroes never give up. Have another go!'),
    button('Try level ' + (level + 1) + ' again', 'big', startLevel)
  ]);
}

function winScreen() {
  show([
    el('h1', 'You win!'),
    el('p', hero.name + ', child of ' + god.name + ', beat ' + myth.boss.name + '. You are a true hero!'),
    el('p', myth.ending),
    el('p', p.spy < 0 ? 'And all five of my camp friends threw me a party. Best friends ever.' : myth.friends[p.spy] + ' said sorry for being a spy. Now ' + myth.friends[p.spy] + ' has to do the camp washing up for a whole year.'),
    button('Play again', 'big', titleScreen)
  ]);
}

// ---------- starting games and levels ----------

function newGame() {
  level = 0;
  p = {
    x: W / 2, y: H / 2, facing: 0,
    hp: START_HEARTS, maxHp: START_HEARTS,
    sword: SWORD_DAMAGE,
    weapon: 'sword', pickedWeapon: false, walk: 0,
    powers: [god.power],
    questsDone: {},
    spy: Math.random() < 0.3 ? -1 : Math.floor(Math.random() * 5), spyDone: false,   // -1 means nobody is a spy
    stars: {},        // how many times each power has been upgraded
    cool: {},
    swing: 0, swingCool: 0, hurt: 0, shield: 0, dash: 0,
    riddles: shuffle(RIDDLES.slice())
  };
  startSchool();
}

function nextLevel() {
  level += 1;
  if (level === 2 && !p.pickedWeapon) weaponScreen();
  else startCamp();
}

// ---------- the maze: the crazy hard quest ----------

// Builds a new maze every time. true means wall, false means floor.
function makeMaze() {
  var cols = 15, rows = 9, size = 50, grid = [];
  for (var r = 0; r < rows; r++) {
    grid.push([]);
    for (var c = 0; c < cols; c++) grid[r].push(true);
  }
  function carve(c, r) {
    grid[r][c] = false;
    shuffle([[2, 0], [-2, 0], [0, 2], [0, -2]]).forEach(function (d) {
      var nc = c + d[0], nr = r + d[1];
      if (nc > 0 && nc < cols - 1 && nr > 0 && nr < rows - 1 && grid[nr][nc]) {
        grid[r + d[1] / 2][c + d[0] / 2] = false;
        carve(nc, nr);
      }
    });
  }
  carve(1, 1);
  // knock a few holes so there is more than one way round
  for (var i = 0; i < 10; i++) {
    var hc = 1 + Math.floor(Math.random() * (cols - 2)), hr = 1 + Math.floor(Math.random() * (rows - 2));
    if ((hc + hr) % 2 === 1) grid[hr][hc] = false;
  }
  // the treasure goes in the spot that is the longest walk from the door
  var far = { c: 1, r: 1, steps: 0 }, seen = { '1,1': true }, todo = [far];
  while (todo.length) {
    var at = todo.shift();
    if (at.steps > far.steps) far = at;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      var c2 = at.c + d[0], r2 = at.r + d[1];
      if (!grid[r2][c2] && !seen[c2 + ',' + r2]) {
        seen[c2 + ',' + r2] = true;
        todo.push({ c: c2, r: r2, steps: at.steps + 1 });
      }
    });
  }
  function middle(c, r) { return { x: 25 + (c + 0.5) * size, y: 25 + (r + 0.5) * size }; }
  return { grid: grid, cols: cols, rows: rows, size: size, door: middle(1, 1), treasure: middle(far.c, far.r), got: false, timer: 3, middle: middle };
}

// Is there a wall at this spot?
function wallAt(x, y) {
  var c = Math.floor((x - 25) / maze.size), r = Math.floor((y - 25) / maze.size);
  return c < 0 || r < 0 || c >= maze.cols || r >= maze.rows || maze.grid[r][c];
}

function heroInWall(x, y) {
  return wallAt(x - 11, y - 6) || wallAt(x + 11, y - 6) || wallAt(x - 11, y + 18) || wallAt(x + 11, y + 18);
}

function mazeIntroScreen() {
  show([
    el('h2', myth.maze + ' (CRAZY HARD quest!)'),
    el('p', 'It is very dark in there. The monsters never stop coming, and they can walk through walls! Find the ' + myth.treasure + ', then run back to the door.'),
    el('p', 'Prize: one more heart AND a power upgrade.'),
    row([
      button('Go in!', 'big', startMaze),
      button('Not yet', '', function () { p.x = 140; hideScreen(); playing = true; })
    ])
  ]);
}

function startMaze() {
  inCamp = false;
  inMaze = true;
  maze = makeMaze();
  p.x = maze.door.x; p.y = maze.door.y;
  p.hp = p.maxHp;
  monsters = []; shots = []; badShots = []; effects = []; pickups = []; items = []; queue = []; decor = [];
  pet = null;
  quest = null;
  hideScreen();
  playing = true;
}

function mazeWinScreen() {
  p.questsDone['maze' + level] = true;
  p.maxHp += 1;
  var canGrow = shuffle(p.powers.filter(function (id) { return powerLevel(id) < 3; }));
  if (canGrow.length) p.stars[canGrow[0]] = (p.stars[canGrow[0]] || 0) + 1;
  else p.sword += 1;
  show([
    el('h2', 'You escaped ' + myth.maze + '!'),
    el('p', 'I found the ' + myth.treasure + ' and got out alive. I am never going in there again. Probably.'),
    el('p', 'Prize: one more heart, and ' + (canGrow.length ? myth.powerNames[canGrow[0]] + ' is now level ' + powerLevel(canGrow[0]) + '!' : 'a stronger weapon!')),
    button('Back to camp', 'big', startCamp)
  ]);
}

function mazeLostScreen() {
  show([
    el('h2', myth.maze + ' beat you this time!'),
    el('p', 'My friends dragged me back to camp by my feet. I can try again when I am ready.'),
    button('Back to camp', 'big', startCamp)
  ]);
}

// ---------- school: where the story starts ----------

function startSchool() {
  inSchool = true; inCamp = false; inMaze = false; inCross = false;
  school = { step: 0, timer: 0 };
  p.x = 60; p.y = 440;
  monsters = []; shots = []; badShots = []; effects = []; pickups = []; items = []; queue = []; decor = [];
  pet = null;
  quest = null;
  powersEl.innerHTML = '';
  hideScreen();
  playing = true;
}

// ---------- journeys: things to do on the way to the next level ----------

function startJourney() {
  if (level % 2 === 1) crossIntroScreen();
  else riddleScreen();
}

function crossIntroScreen() {
  show([
    el('h2', 'On the way to level ' + (level + 1) + '...'),
    el('p', 'Uh oh. The path is full of ' + myth.hazard + '! I have to dodge them and get to the other side. My powers might help.'),
    button('Run for it!', 'big', startCrossing)
  ]);
}

function startCrossing() {
  inCross = true; inCamp = false;
  cross = { timer: 0.5, gap: level > 2 ? 0.3 : 0.5 };
  p.x = 40; p.y = H / 2;
  p.hp = p.maxHp;
  p.hurt = 0; p.shield = 0; p.dash = 0; p.fast = 0;
  monsters = []; shots = []; badShots = []; effects = []; pickups = []; items = []; queue = []; decor = [];
  pet = null;
  quest = null;
  hideScreen();
  playing = true;
}

function crossLostScreen() {
  show([
    el('h2', 'Squashed!'),
    el('p', 'I got flattened like a pancake. Good thing heroes bounce back.'),
    button('Try again', 'big', startCrossing)
  ]);
}

function riddleScreen() {
  var riddle = p.riddles[level % p.riddles.length];
  var right = riddle.answers[0];
  var cards = shuffle(riddle.answers.slice()).map(function (answer) {
    return button(answer, 'card', function () {
      if (answer === right) {
        show([
          el('h2', 'Correct!'),
          el('p', 'The ' + myth.guardian + ' grumbles and lets me past. Brains beat muscles this time.'),
          button('Carry on', 'big', storyScreen)
        ]);
      } else {
        show([
          el('h2', 'WRONG!'),
          el('p', 'The ' + myth.guardian + ' laughs so hard it gets the hiccups. I had better think again.'),
          button('Try again', 'big', riddleScreen)
        ]);
      }
    });
  });
  show([
    el('h2', 'On the way to level ' + (level + 1) + '...'),
    el('p', 'A ' + myth.guardian + ' blocks the path. "Nobody gets past unless they answer my riddle!"'),
    el('p', riddle.ask),
    row(cards)
  ]);
}

// Camp is a safe place between levels. Walk through the gate to carry on.
function startCamp() {
  p.x = 140; p.y = H / 2;
  p.hp = p.maxHp;
  p.cool = {};
  p.swing = 0; p.swingCool = 0; p.hurt = 0; p.shield = 0; p.dash = 0; p.fast = 0;
  monsters = []; shots = []; badShots = []; effects = []; pickups = []; items = []; queue = []; decor = [];
  pet = null;
  quest = null;
  inCamp = true;
  inMaze = false;
  inCross = false;
  // sometimes a friend who is not the spy has a job for you
  if (!p.questsDone['camp' + level] && Math.random() < 0.6) {
    var asker = Math.floor(Math.random() * 5);
    if (asker === p.spy) asker = (asker + 1) % 5;
    var job = CAMP_QUESTS[Math.floor(Math.random() * CAMP_QUESTS.length)];
    quest = { info: job, key: 'camp' + level, who: myth.friends[asker], friend: asker, got: 0, done: false, cheer: 0 };
    if (job.type === 'fetch') {
      for (var j = 0; j < job.count; j++) {
        items.push({ x: 120 + Math.random() * (W - 300), y: 190 + Math.random() * (H - 300) });
      }
    }
  }
  spawn('dummy', 400, 340);
  buildPowerBar();
  hideScreen();
  playing = true;
}

function startLevel() {
  inCamp = false;
  inMaze = false;
  inSchool = false;
  inCross = false;
  badShots = [];
  p.x = W / 2; p.y = H / 2;
  p.hp = p.maxHp;
  p.cool = {};
  p.swing = 0; p.swingCool = 0; p.hurt = 0; p.shield = 0; p.dash = 0;
  monsters = []; shots = []; effects = []; pickups = [];
  pet = null;
  p.fast = 0;
  quest = null;
  items = [];
  var q = QUESTS[level];
  if (q) {
    quest = { info: q, key: level, who: myth.people[level], got: 0, done: !!p.questsDone[level], cheer: 0, x: 80, y: 210 };
    if (q.type === 'fetch' && !quest.done) {
      for (var j = 0; j < q.count; j++) {
        items.push({ x: 180 + Math.random() * (W - 260), y: 90 + Math.random() * (H - 180) });
      }
    }
  }
  queue = [];
  var wave = WAVES[level];
  ['small', 'mid', 'big', 'mini', 'boss'].forEach(function (kind) {
    for (var i = 0; i < wave[kind]; i++) queue.push(kind);
  });
  shuffle(queue);
  spawnTimer = 1;
  clearTimer = 0;
  decor = [];
  for (var i = 0; i < 26; i++) {
    decor.push({ x: Math.random() * W, y: Math.random() * H, r: 6 + Math.random() * 18 });
  }
  buildPowerBar();
  hideScreen();
  playing = true;
}

function spawn(kind, x, y) {
  var k = KINDS[kind];
  var look = kind === 'dummy' ? DUMMY_LOOK : myth[kind];
  if (x === undefined) {
    var side = Math.floor(Math.random() * 4);
    x = side === 0 ? -30 : side === 1 ? W + 30 : Math.random() * W;
    y = side === 2 ? -30 : side === 3 ? H + 30 : Math.random() * H;
  }
  monsters.push({
    kind: kind, look: look, x: x, y: y, r: k.r, hp: k.hp, maxHp: k.hp,
    speed: k.speed, dmg: k.dmg, frozen: 0, flash: 0, kx: 0, ky: 0,
    timer: 3, charge: 0, cx: 0, cy: 0, helpers: 7, dashed: false,
    style: look.style, rush: 280, child: false
  });
}

// ---------- powers ----------

function buildPowerBar() {
  powersEl.innerHTML = '';
  p.powers.forEach(function (id, i) {
    var b = el('button', '', 'power');
    var cool = el('div', '', 'cool');
    b.appendChild(cool);
    b.appendChild(el('span', (i + 1) + '  ' + myth.powerNames[id] + (powerLevel(id) > 1 ? '  Lv ' + powerLevel(id) : '')));
    b.addEventListener('click', function () { usePower(i); });
    b.coolEl = cool;
    powersEl.appendChild(b);
  });
}

// A power starts at level 1. Each upgrade adds one level, up to 3.
function powerLevel(id) {
  return 1 + (p.stars[id] || 0);
}

function usePower(i) {
  if (!playing || inSchool) return;
  var id = p.powers[i];
  if (!id || p.cool[id] > 0) return;
  var lv = powerLevel(id);

  if (id === 'bolt') {
    var target = null;
    monsters.forEach(function (m) {
      if (!target || dist(m, p) < dist(target, p)) target = m;
    });
    var a = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.facing;
    shots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 7 + lv * 2, dmg: 2 + lv * 2 });
  }
  if (id === 'wave') {
    effects.push({ type: 'ring', x: p.x, y: p.y, r: 20, max: 120 + lv * 30, life: 0.35, color: '#7fd6ff' });
    monsters.slice().forEach(function (m) {
      if (dist(m, p) < 120 + lv * 30 + m.r) hurtMonster(m, 2 + lv, 520);
    });
  }
  if (id === 'shield') p.shield = 2 + lv * 2;
  if (id === 'heal') {
    p.hp = Math.min(p.maxHp, p.hp + 1 + lv);
    effects.push({ type: 'ring', x: p.x, y: p.y, r: 10, max: 50, life: 0.4, color: '#7fff9f' });
  }
  if (id === 'dash') {
    p.dash = 0.22;
    p.dashDmg = 2 + lv * 2;
    monsters.forEach(function (m) { m.dashed = false; });
  }
  if (id === 'freeze') {
    monsters.forEach(function (m) { m.frozen = 2 + lv * 1.5; });
    effects.push({ type: 'ring', x: p.x, y: p.y, r: 20, max: 600, life: 0.5, color: '#dff6ff' });
  }
  if (id === 'storm') {
    monsters.slice().sort(function (a, b) { return dist(a, p) - dist(b, p); }).slice(0, 3 + lv * 2).forEach(function (m) {
      effects.push({ type: 'zap', x: m.x, y: m.y, life: 0.25 });
      hurtMonster(m, 2 + lv, 100);
    });
  }
  if (id === 'fire') {
    for (var k = 0; k < 8; k++) {
      var fa = k * Math.PI / 4;
      shots.push({ x: p.x, y: p.y, vx: Math.cos(fa) * 380, vy: Math.sin(fa) * 380, r: 8, dmg: 1 + lv, fire: true });
    }
  }
  if (id === 'speed') p.fast = 3 + lv * 2;
  if (id === 'pet') pet = { x: p.x, y: p.y - 30, life: 6 + lv * 3, bite: 0, dmg: 1 + lv };
  p.cool[id] = POWERS[id].cooldown * (1.15 - lv * 0.15);
}

function swingSword() {
  if (inSchool || p.swingCool > 0) return;
  var w = WEAPONS[p.weapon];
  p.swing = 0.2;
  p.swingCool = w.wait;
  if (p.weapon === 'bow') {
    shots.push({ x: p.x, y: p.y, vx: Math.cos(p.facing) * 560, vy: Math.sin(p.facing) * 560, r: 6, dmg: p.sword, arrow: true });
    return;
  }
  monsters.slice().forEach(function (m) {
    var d = dist(m, p);
    if (d > w.reach + m.r) return;
    var a = Math.atan2(m.y - p.y, m.x - p.x);
    var diff = Math.abs(Math.atan2(Math.sin(a - p.facing), Math.cos(a - p.facing)));
    if (diff < w.arc || d < m.r + 18) hurtMonster(m, p.sword + w.bonus, w.push);
  });
}

function hurtMonster(m, amount, push) {
  m.hp -= amount;
  m.flash = 0.12;
  var a = Math.atan2(m.y - p.y, m.x - p.x);
  if (m.kind === 'dummy' && quest && quest.info.type === 'bash') questStep();
  var weight = m.kind === 'dummy' ? 0 : m.kind === 'boss' ? 0.15 : m.kind === 'mini' ? 0.3 : m.kind === 'big' ? 0.5 : 1;
  m.kx += Math.cos(a) * push * weight;
  m.ky += Math.sin(a) * push * weight;
  if (m.hp <= 0) {
    monsters.splice(monsters.indexOf(m), 1);
    for (var i = 0; i < 8; i++) {
      var s = Math.random() * 6.3;
      effects.push({ type: 'bit', x: m.x, y: m.y, vx: Math.cos(s) * 140, vy: Math.sin(s) * 140, life: 0.4, color: m.look.color });
    }
    if (Math.random() < 0.18) pickups.push({ x: m.x, y: m.y });
    if (m.style === 'split' && !m.child) {
      // beat it once and two smaller ones jump out
      for (var n = -1; n <= 1; n += 2) {
        spawn('mini', m.x + n * 30, m.y);
        var baby = monsters[monsters.length - 1];
        baby.child = true; baby.r = 22; baby.hp = 10; baby.maxHp = 10; baby.style = 'pounce';
      }
    }
    if (quest && quest.info.type === 'hunt' && m.kind === quest.info.kind) questStep();
  }
}

function hurtHero(amount) {
  if (p.hurt > 0 || p.shield > 0 || p.dash > 0) return;
  p.hp -= amount;
  p.hurt = 1;
  if (p.hp <= 0) {
    if (inMaze) mazeLostScreen();
    else if (inCross) crossLostScreen();
    else deadScreen();
  }
}

// ---------- the game loop ----------

function update(dt) {
  clock += dt;

  // move the hero
  var dx = stick.x, dy = stick.y;
  if (keys.ArrowLeft || keys.KeyA) dx -= 1;
  if (keys.ArrowRight || keys.KeyD) dx += 1;
  if (keys.ArrowUp || keys.KeyW) dy -= 1;
  if (keys.ArrowDown || keys.KeyS) dy += 1;
  var len = Math.hypot(dx, dy);
  if (len > 0.15) {
    if (len > 1) { dx /= len; dy /= len; }
    p.facing = Math.atan2(dy, dx);
  } else {
    dx = 0; dy = 0;
  }
  var oldX = p.x, oldY = p.y;
  if (p.dash > 0) {
    p.x += Math.cos(p.facing) * 900 * dt;
    p.y += Math.sin(p.facing) * 900 * dt;
    monsters.slice().forEach(function (m) {
      if (!m.dashed && dist(m, p) < m.r + 26) { m.dashed = true; hurtMonster(m, p.dashDmg, 300); }
    });
  } else {
    var run = p.fast > 0 ? 1.8 : 1;
    p.x += dx * HERO_SPEED * run * dt;
    p.y += dy * HERO_SPEED * run * dt;
    if (len > 0.15) p.walk += dt * 14;
  }
  p.x = Math.max(16, Math.min(W - 16, p.x));
  p.y = Math.max(30, Math.min(H - 30, p.y));
  if (inMaze) {
    // you can not walk through walls (but the monsters can!)
    if (heroInWall(p.x, oldY)) p.x = oldX;
    if (heroInWall(p.x, p.y)) p.y = oldY;
  }

  p.swing = Math.max(0, p.swing - dt);
  p.swingCool = Math.max(0, p.swingCool - dt);
  p.hurt = Math.max(0, p.hurt - dt);
  p.shield = Math.max(0, p.shield - dt);
  p.dash = Math.max(0, p.dash - dt);
  p.fast = Math.max(0, p.fast - dt);
  for (var id in p.cool) p.cool[id] = Math.max(0, p.cool[id] - dt);

  if (keys.Space || swordHeld) swingSword();

  // bring in new monsters
  spawnTimer -= dt;
  if (queue.length && spawnTimer <= 0 && monsters.length < 8) {
    spawn(queue.pop());
    spawnTimer = 0.9;
  }

  // move the monsters
  monsters.forEach(function (m) {
    m.flash = Math.max(0, m.flash - dt);
    m.x += m.kx * dt; m.y += m.ky * dt;
    m.kx *= Math.pow(0.02, dt); m.ky *= Math.pow(0.02, dt);
    if (m.frozen > 0) { m.frozen -= dt; return; }

    var a = Math.atan2(p.y - m.y, p.x - m.x);
    var speed = m.speed;
    if (m.style) {
      // bosses do a special trick each time their timer runs out
      m.timer -= dt;
      if (m.charge > 0) {
        m.charge -= dt;
        m.x += m.cx * m.rush * dt; m.y += m.cy * m.rush * dt;
        speed = 0;
      } else if (m.timer <= 0) {
        if (m.style === 'shoot') {
          m.timer = 2.4;
          var count = m.kind === 'boss' ? 3 : 1;
          for (var k = 0; k < count; k++) {
            var sa = a + (k - (count - 1) / 2) * 0.35;
            badShots.push({ x: m.x, y: m.y, vx: Math.cos(sa) * 230, vy: Math.sin(sa) * 230, r: 9, color: m.look.shot });
          }
        } else {
          var quick = m.style === 'pounce';
          m.timer = quick ? 2.2 : 4;
          m.charge = quick ? 0.45 : 0.9;
          m.rush = quick ? 430 : 280;
          m.cx = Math.cos(a); m.cy = Math.sin(a);
        }
        if (m.kind === 'boss' && m.helpers > 0 && monsters.length < 7) {
          m.helpers -= 1;
          spawn('small'); spawn(m.hp < m.maxHp / 2 ? 'mid' : 'small');
        }
      }
    }
    m.x += Math.cos(a) * speed * dt;
    m.y += Math.sin(a) * speed * dt;
    if (m.x > 0 && m.x < W && m.y > 0 && m.y < H) {
      m.x = Math.max(m.r, Math.min(W - m.r, m.x));
      m.y = Math.max(m.r, Math.min(H - m.r, m.y));
    }
    if (m.dmg > 0 && dist(m, p) < m.r + 13) hurtHero(m.dmg);
  });
  if (!playing) return;

  // stop monsters standing on top of each other
  for (var i = 0; i < monsters.length; i++) {
    for (var j = i + 1; j < monsters.length; j++) {
      var a1 = monsters[i], b1 = monsters[j];
      var d = dist(a1, b1), want = a1.r + b1.r;
      if (d > 0 && d < want) {
        var push = (want - d) / 2;
        var ux = (a1.x - b1.x) / d, uy = (a1.y - b1.y) / d;
        a1.x += ux * push; a1.y += uy * push;
        b1.x -= ux * push; b1.y -= uy * push;
      }
    }
  }

  // the animal friend chases the nearest monster and bites it
  if (pet) {
    pet.life -= dt;
    pet.bite -= dt;
    var prey = null;
    monsters.forEach(function (m) {
      if (!prey || dist(m, pet) < dist(prey, pet)) prey = m;
    });
    var goal = prey || { x: p.x - 30, y: p.y - 20 };
    var gap = dist(goal, pet);
    if (gap > 8) {
      pet.x += (goal.x - pet.x) / gap * 260 * dt;
      pet.y += (goal.y - pet.y) / gap * 260 * dt;
    }
    if (prey && gap < prey.r + 14 && pet.bite <= 0) {
      pet.bite = 0.45;
      hurtMonster(prey, pet.dmg, 120);
    }
    if (pet.life <= 0) pet = null;
  }

  // magic shots
  shots = shots.filter(function (s) {
    s.x += s.vx * dt; s.y += s.vy * dt;
    for (var i = 0; i < monsters.length; i++) {
      if (dist(s, monsters[i]) < monsters[i].r + s.r) {
        hurtMonster(monsters[i], s.dmg, 200);
        return false;
      }
    }
    return s.x > -20 && s.x < W + 20 && s.y > -20 && s.y < H + 20;
  });

  badShots = badShots.filter(function (s) {
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (dist(s, p) < s.r + 13) { hurtHero(1); return false; }
    return s.x > -20 && s.x < W + 20 && s.y > -20 && s.y < H + 20;
  });
  if (!playing) return;

  effects = effects.filter(function (e) {
    e.life -= dt;
    if (e.type === 'bit') { e.x += e.vx * dt; e.y += e.vy * dt; }
    if (e.type === 'ring') e.r += (e.max - e.r) * Math.min(1, dt * 12);
    return e.life > 0;
  });

  pickups = pickups.filter(function (h) {
    if (dist(h, p) < 26 && p.hp < p.maxHp) { p.hp += 1; return false; }
    return true;
  });

  items = items.filter(function (it) {
    if (dist(it, p) < 26) { questStep(); return false; }
    return true;
  });
  if (quest) quest.cheer = Math.max(0, quest.cheer - dt);

  if (inSchool) {
    // step 0: go to your desk. step 1: the teacher talks. step 2: run outside!
    if (school.step === 0 && dist(MY_DESK, p) < 34) { school.step = 1; school.timer = 4; }
    if (school.step === 1) {
      school.timer -= dt;
      if (school.timer <= 0) school.step = 2;
    }
    if (school.step === 2 && p.x > W - 50 && Math.abs(p.y - 300) < 70) storyScreen();
    return;
  }
  if (inCross) {
    cross.timer -= dt;
    if (cross.timer <= 0) {
      cross.timer = cross.gap;
      var down = Math.random() < 0.5;
      badShots.push({ x: 150 + Math.random() * (W - 270), y: down ? -15 : H + 15, vx: 0, vy: (down ? 1 : -1) * (170 + Math.random() * 150), r: 16, color: myth.hazardColor });
    }
    if (p.x > W - 50) storyScreen();
    return;
  }
  if (inMaze) {
    maze.timer -= dt;
    if (maze.timer <= 0 && monsters.length < 5) {
      maze.timer = 3.5;
      var spot;
      do {
        spot = maze.middle(1 + Math.floor(Math.random() * (maze.cols - 2)), 1 + Math.floor(Math.random() * (maze.rows - 2)));
      } while (dist(spot, p) < 220);
      spawn(Math.random() < 0.6 ? 'small' : 'mid', spot.x, spot.y);
    }
    if (!maze.got && dist(maze.treasure, p) < 26) maze.got = true;
    if (maze.got && dist(maze.door, p) < 22) mazeWinScreen();
    return;
  }
  if (inCamp) {
    if (p.x < 45 && Math.abs(p.y - 310) < 50 && !p.questsDone['maze' + level]) { mazeIntroScreen(); return; }
    monsters.forEach(function (m) { m.hp = m.maxHp; });
    if (p.x > W - 60 && Math.abs(p.y - H / 2) < 60) {
      if (level === WAVES.length - 1 && !p.spyDone) spyScreen();
      else startJourney();
    }
    return;
  }

  // is the level finished?
  if (!queue.length && !monsters.length) {
    clearTimer += dt;
    if (clearTimer > 0.9) {
      if (level === WAVES.length - 1) winScreen();
      else rewardScreen();
    }
  }
}

// ---------- drawing ----------

function roundBox(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawWeapon(c, weapon, a, swing) {
  var hx = Math.cos(a), hy = Math.sin(a);
  function line(from, to, color, width) {
    c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round';
    c.beginPath(); c.moveTo(hx * from, 6 + hy * from); c.lineTo(hx * to, 6 + hy * to); c.stroke();
  }
  if (weapon === 'none') return;
  if (weapon === 'spear') {
    line(6, 50, '#8a5a2b', 3);
    line(50, 60, '#d9dde6', 5);
  } else if (weapon === 'hammer') {
    line(10, 34, '#8a5a2b', 4);
    c.save();
    c.translate(hx * 38, 6 + hy * 38); c.rotate(a);
    c.fillStyle = '#8f98a8'; c.fillRect(-7, -12, 14, 24);
    c.restore();
  } else if (weapon === 'bow') {
    c.save();
    c.translate(hx * 14, 6 + hy * 14); c.rotate(a);
    c.strokeStyle = '#8a5a2b'; c.lineWidth = 3;
    c.beginPath(); c.arc(-4, 0, 16, -1.2, 1.2); c.stroke();
    c.strokeStyle = '#eee'; c.lineWidth = 1;
    var pull = swing > 0 ? 2 : -6;
    c.beginPath(); c.moveTo(2, -15); c.lineTo(pull, 0); c.lineTo(2, 15); c.stroke();
    c.restore();
  } else {
    line(18, 42, '#d9dde6', 4);
    line(11, 17, '#8a5a2b', 5);
  }
}

function drawHero(c, x, y, look, facing, swing, scale, walk, weapon) {
  var step = Math.sin(walk || 0) * 5;
  c.save();
  c.translate(x, y);
  c.scale(scale || 1, scale || 1);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath(); c.ellipse(0, 27, 13, 4, 0, 0, 7); c.fill();
  // legs and shoes
  c.strokeStyle = '#3a3a55'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-5, 14); c.lineTo(-5 + step, 24); c.stroke();
  c.beginPath(); c.moveTo(5, 14); c.lineTo(5 - step, 24); c.stroke();
  c.strokeStyle = '#222'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-5 + step, 25); c.lineTo(-4 + step, 25); c.stroke();
  c.beginPath(); c.moveTo(5 - step, 25); c.lineTo(6 - step, 25); c.stroke();
  // the arm that is not holding the weapon
  var a = facing + (swing > 0 && weapon !== 'bow' ? (swing / 0.2 - 0.5) * 2.2 : 0);
  var side = Math.cos(a) >= 0 ? -1 : 1;
  c.strokeStyle = look.skin; c.lineWidth = 5;
  c.beginPath(); c.moveTo(side * 9, 1); c.lineTo(side * 13, 11 - step * 0.6); c.stroke();
  // body
  c.fillStyle = look.shirt;
  roundBox(c, -10, -3, 20, 20, 6); c.fill();
  if (look.style === 'Long') {
    c.fillStyle = look.hair;
    roundBox(c, -12, -18, 24, 22, 8); c.fill();
  }
  c.fillStyle = look.skin;
  c.beginPath(); c.arc(0, -12, 10, 0, 7); c.fill();
  c.fillStyle = look.hair;
  if (look.style === 'Spiky') {
    for (var i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(i * 4.5 - 4, -17); c.lineTo(i * 4.5, -29); c.lineTo(i * 4.5 + 4, -17);
      c.fill();
    }
  }
  c.beginPath(); c.arc(0, -14, 10, Math.PI, 0); c.fill();
  c.fillStyle = '#222';
  c.fillRect(-5, -12, 3, 3); c.fillRect(2, -12, 3, 3);
  // the weapon, then the arm and hand holding it
  drawWeapon(c, weapon || 'sword', a, swing);
  c.strokeStyle = look.skin; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-side * 8, 2); c.lineTo(Math.cos(a) * 13, 6 + Math.sin(a) * 13); c.stroke();
  c.restore();
}

function drawMonster(m) {
  var c = ctx, look = m.look, r = m.r;
  c.save();
  c.translate(m.x, m.y);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath(); c.ellipse(0, r * 0.9, r * 0.9, r * 0.3, 0, 0, 7); c.fill();
  var body = m.flash > 0 ? '#ffffff' : m.frozen > 0 ? '#bfeaff' : look.color;
  c.fillStyle = body;
  if (look.tail) {
    var back = Math.atan2(m.y - p.y, m.x - p.x);
    for (var i = 5; i >= 1; i--) {
      var wig = Math.sin(clock * 6 + i) * 10;
      c.beginPath();
      c.arc(Math.cos(back) * i * r * 0.6 - Math.sin(back) * wig, Math.sin(back) * i * r * 0.6 + Math.cos(back) * wig, r * (1 - i * 0.13), 0, 7);
      c.fill();
    }
  }
  if (look.wings) {
    var flap = Math.sin(clock * 14) * 6;
    c.beginPath(); c.moveTo(-r, 0); c.lineTo(-r - 14, -8 + flap); c.lineTo(-r - 4, 8); c.fill();
    c.beginPath(); c.moveTo(r, 0); c.lineTo(r + 14, -8 + flap); c.lineTo(r + 4, 8); c.fill();
  }
  if (look.horns) {
    c.fillStyle = '#f2ead0';
    c.beginPath(); c.moveTo(-r * 0.8, -r * 0.5); c.lineTo(-r * 1.1, -r * 1.4); c.lineTo(-r * 0.3, -r * 0.9); c.fill();
    c.beginPath(); c.moveTo(r * 0.8, -r * 0.5); c.lineTo(r * 1.1, -r * 1.4); c.lineTo(r * 0.3, -r * 0.9); c.fill();
    c.fillStyle = body;
  }
  if (look.ears) {
    c.beginPath(); c.moveTo(-r * 0.9, -r * 0.3); c.lineTo(-r * 0.8, -r * 1.35); c.lineTo(-r * 0.15, -r * 0.8); c.fill();
    c.beginPath(); c.moveTo(r * 0.9, -r * 0.3); c.lineTo(r * 0.8, -r * 1.35); c.lineTo(r * 0.15, -r * 0.8); c.fill();
  }
  if (look.heads) {
    for (var side = -1; side <= 1; side += 2) {
      c.fillStyle = body;
      c.beginPath(); c.arc(side * r, -r * 0.8 + Math.sin(clock * 5 + side) * 3, r * 0.5, 0, 7); c.fill();
      c.fillStyle = '#222';
      c.beginPath(); c.arc(side * r, -r * 0.85, r * 0.1, 0, 7); c.fill();
    }
    c.fillStyle = body;
  }
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.fillStyle = '#fff';
  if (look.oneEye) {
    c.beginPath(); c.arc(0, -r * 0.2, r * 0.38, 0, 7); c.fill();
    c.fillStyle = '#222';
    c.beginPath(); c.arc(0, -r * 0.2, r * 0.17, 0, 7); c.fill();
  } else {
    c.beginPath(); c.arc(-r * 0.35, -r * 0.2, r * 0.24, 0, 7); c.arc(r * 0.35, -r * 0.2, r * 0.24, 0, 7); c.fill();
    c.fillStyle = '#222';
    c.beginPath(); c.arc(-r * 0.35, -r * 0.2, r * 0.11, 0, 7); c.arc(r * 0.35, -r * 0.2, r * 0.11, 0, 7); c.fill();
  }
  c.strokeStyle = '#222'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-r * 0.3, r * 0.45); c.lineTo(r * 0.3, r * 0.45); c.stroke();
  c.restore();
  if ((!m.style || m.child) && m.hp < m.maxHp) {
    c.fillStyle = '#400'; c.fillRect(m.x - r, m.y - r - 10, r * 2, 4);
    c.fillStyle = '#f44'; c.fillRect(m.x - r, m.y - r - 10, r * 2 * m.hp / m.maxHp, 4);
  }
}

function drawMaze() {
  var c = ctx;
  c.fillStyle = '#2f2b3a';
  for (var r = 0; r < maze.rows; r++) {
    for (var col = 0; col < maze.cols; col++) {
      if (maze.grid[r][col]) c.fillRect(25 + col * maze.size, 25 + r * maze.size, maze.size + 1, maze.size + 1);
    }
  }
  c.fillRect(0, 0, W, 25); c.fillRect(0, H - 25, W, 25); c.fillRect(0, 0, 25, H); c.fillRect(W - 25, 0, 25, H);
  // the door you came in by
  c.strokeStyle = maze.got ? '#7fff9f' : '#c9a36a'; c.lineWidth = 5;
  c.beginPath(); c.arc(maze.door.x, maze.door.y, 18, 0, 7); c.stroke();
  // the treasure
  if (!maze.got) {
    var bob = Math.sin(clock * 4) * 3;
    c.fillStyle = '#ffd84a';
    c.beginPath(); c.arc(maze.treasure.x, maze.treasure.y + bob, 12, 0, 7); c.fill();
    c.fillStyle = '#fff8c0';
    c.beginPath(); c.arc(maze.treasure.x - 4, maze.treasure.y + bob - 4, 5, 0, 7); c.fill();
  }
}

// In the maze you can only see a little way around you.
var fog = document.createElement('canvas');
fog.width = W; fog.height = H;
var fogCtx = fog.getContext('2d');
function drawFog() {
  fogCtx.globalCompositeOperation = 'source-over';
  fogCtx.clearRect(0, 0, W, H);
  fogCtx.fillStyle = 'rgba(10, 8, 20, 0.94)';
  fogCtx.fillRect(0, 0, W, H);
  fogCtx.globalCompositeOperation = 'destination-out';
  var glow = fogCtx.createRadialGradient(p.x, p.y, 50, p.x, p.y, 160);
  glow.addColorStop(0, 'rgba(0,0,0,1)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  fogCtx.fillStyle = glow;
  fogCtx.beginPath(); fogCtx.arc(p.x, p.y, 160, 0, 7); fogCtx.fill();
  ctx.drawImage(fog, 0, 0);
}

function drawSchool() {
  var c = ctx;
  // the wall and the board
  c.fillStyle = '#c9b48a';
  c.fillRect(0, 0, W, 150);
  c.fillStyle = '#2f5f4a';
  c.fillRect(250, 30, 300, 80);
  c.fillStyle = '#e8f2e8';
  c.font = 'bold 22px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.fillText('MYTHS', 400, 62);
  c.font = '14px Trebuchet MS, sans-serif';
  c.fillText('(just old stories... right?)', 400, 88);
  // the desks. Yours is the yellow one.
  DESKS.forEach(function (d) {
    var mine = d[0] === MY_DESK.x && d[1] === MY_DESK.y;
    c.fillStyle = mine ? '#f2c230' : '#a9753f';
    roundBox(c, d[0] - 34, d[1] + 8, 68, 30, 5); c.fill();
  });
  // the door, on the right
  c.fillStyle = school.step === 2 ? '#bfeaff' : '#7a4a2b';
  c.fillRect(W - 22, 230, 22, 140);
  // classmates and the teacher
  CLASSMATES.forEach(function (kid) {
    drawHero(c, kid.x, kid.y - 12, kid.look, 1.2, 0, 1, 0, 'none');
    if (school.step === 2) drawBubble(c, 'AAAH!', kid.x, kid.y - 56);
    else if (Math.hypot(p.x - kid.x, p.y - kid.y) < 80) drawBubble(c, kid.say, kid.x, kid.y - 56);
  });
  drawHero(c, 400, 160, TEACHER_LOOK, 1.2, 0, 1, 0, 'none');
  var say = school.step === 0 ? 'Sit at your desk, please. The yellow one!'
    : school.step === 1 ? 'Today we learn about myths. They are NOT real.'
    : 'Everybody stay calm! ...What IS that?';
  drawBubble(c, say, 400, 205);
  c.fillStyle = 'rgba(0,0,0,0.65)';
  c.font = 'bold 18px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  var hint = school.step === 0 ? 'Walk to the yellow desk.'
    : school.step === 1 ? 'Shh. Listen to the teacher...'
    : 'SCREECH! Something is outside! Run out of the door! >>';
  c.fillText(hint, W / 2, H - 16);
  c.textAlign = 'left';
}

function drawCross() {
  var c = ctx;
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.fillRect(W - 50, 0, 50, H);
  c.fillStyle = 'rgba(0,0,0,0.65)';
  c.font = 'bold 18px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.fillText('Dodge the ' + myth.hazard + '! Get to the other side! >>', W / 2, H - 16);
  c.textAlign = 'left';
}

function drawBubble(c, text, x, y) {
  c.font = 'bold 13px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  var wide = c.measureText(text).width + 16;
  var left = Math.max(6, Math.min(W - wide - 6, x - wide / 2));
  c.fillStyle = '#fff';
  roundBox(c, left, y - 17, wide, 24, 8); c.fill();
  c.fillStyle = '#222';
  c.fillText(text, left + wide / 2, y);
}

function drawFriends() {
  var c = ctx;
  var lines = FRIEND_LINES[Math.min(level - 1, FRIEND_LINES.length - 1)];
  var goodOnes = 0;
  myth.friends.forEach(function (name, i) {
    var x = FRIEND_SPOTS[i][0], y = FRIEND_SPOTS[i][1];
    var line = i === p.spy ? lines.spy : lines.good[goodOnes++];
    var asking = quest && quest.friend === i;
    drawHero(c, x, y, FRIEND_LOOKS[i], 1.2, 0, 1, 0, 'none');
    c.font = 'bold 13px Trebuchet MS, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = 'rgba(0,0,0,0.6)';
    c.fillText(name, x, y + 44);
    c.font = '12px Trebuchet MS, sans-serif';
    c.fillText('child of ' + myth.gods[i].name, x, y + 58);
    // walk up to a friend to hear what they say
    if (asking && quest.cheer > 0) drawBubble(c, 'Thank you!', x, y - 45);
    else if (asking && !quest.done) drawBubble(c, 'Quest! ' + questText(quest.info), x, y - 45);
    else if (Math.hypot(p.x - x, p.y - y) < 80) drawBubble(c, line, x, y - 45);
    else drawBubble(c, '...', x, y - 45);
  });
}

function drawCamp() {
  var c = ctx;
  // the huts, with a flag on the one you live in
  HUTS.forEach(function (hut) {
    var mine = hut.powers.indexOf(god.power) >= 0;
    c.fillStyle = '#9a6a3a';
    c.fillRect(hut.x - 42, hut.y - 10, 84, 50);
    c.fillStyle = hut.roof;
    c.beginPath(); c.moveTo(hut.x - 54, hut.y - 10); c.lineTo(hut.x, hut.y - 48); c.lineTo(hut.x + 54, hut.y - 10); c.fill();
    c.fillStyle = '#4a2f1a';
    c.fillRect(hut.x - 9, hut.y + 12, 18, 28);
    c.fillStyle = '#dff1ff';
    c.fillRect(hut.x + 18, hut.y + 2, 14, 14);
    if (mine) {
      c.strokeStyle = '#4a2f1a'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(hut.x, hut.y - 48); c.lineTo(hut.x, hut.y - 74); c.stroke();
      c.fillStyle = hero.shirt;
      c.beginPath(); c.moveTo(hut.x, hut.y - 74); c.lineTo(hut.x + 20, hut.y - 67); c.lineTo(hut.x, hut.y - 60); c.fill();
    }
    c.fillStyle = 'rgba(0,0,0,0.6)';
    c.font = 'bold 13px Trebuchet MS, sans-serif';
    c.textAlign = 'center';
    c.fillText(hut.name + (mine ? ' (yours!)' : ''), hut.x, hut.y + 56);
  });
  // camp fire
  c.fillStyle = '#6b4a2b'; c.fillRect(196, 396, 48, 8);
  c.fillStyle = '#ff8a2b';
  c.beginPath(); c.moveTo(204, 398); c.lineTo(220, 362 + Math.sin(clock * 9) * 5); c.lineTo(236, 398); c.fill();
  c.fillStyle = '#ffd84a';
  c.beginPath(); c.moveTo(212, 398); c.lineTo(220, 378 + Math.sin(clock * 13) * 4); c.lineTo(228, 398); c.fill();
  // the trainer and a tip
  drawHero(c, 560, 250, TRAINER_LOOK, 2.4, 0, 1, 0, 'none');
  var tip = TIPS[level % TIPS.length];
  c.font = 'bold 13px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  var wide = c.measureText(tip).width + 16;
  c.fillStyle = '#fff';
  roundBox(c, 560 - wide / 2, 188, wide, 24, 8); c.fill();
  c.fillStyle = '#222';
  c.fillText(tip, 560, 205);
  c.fillStyle = 'rgba(0,0,0,0.6)';
  c.fillText('Trainer', 560, 294);
  c.fillText('Training Dummy', 400, 384);
  drawFriends();
  // the dark door to the maze
  c.fillStyle = '#2f2b3a';
  roundBox(c, -20, 260, 56, 100, 18); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.6)';
  c.font = 'bold 13px Trebuchet MS, sans-serif';
  c.textAlign = 'left';
  c.fillText(p.questsDone['maze' + level] ? myth.maze + ': done!' : '<< ' + myth.maze, 42, 306);
  if (!p.questsDone['maze' + level]) c.fillText('CRAZY HARD quest', 42, 324);
  c.textAlign = 'center';
  // the gate to the next level
  c.fillStyle = '#6b4a2b';
  c.fillRect(W - 62, H / 2 - 70, 12, 140);
  c.fillRect(W - 62, H / 2 - 70, 62, 12);
  c.fillRect(W - 62, H / 2 + 58, 62, 12);
  c.fillStyle = 'rgba(0,0,0,0.6)';
  c.font = 'bold 15px Trebuchet MS, sans-serif';
  c.fillText('Level ' + (level + 1), W - 100, H / 2 - 6);
  c.fillText('this way >>', W - 100, H / 2 + 14);
  c.font = 'bold 14px Trebuchet MS, sans-serif';
  c.fillText('Walk up to friends to talk.', 340, 470);
  c.fillText('The gate goes to the next level.', 340, 488);
  c.textAlign = 'left';
}

function drawHeart(x, y, full) {
  var c = ctx;
  c.fillStyle = full ? '#f23a4a' : 'rgba(0,0,0,0.35)';
  c.beginPath();
  c.moveTo(x, y + 6);
  c.bezierCurveTo(x - 14, y - 4, x - 6, y - 14, x, y - 5);
  c.bezierCurveTo(x + 6, y - 14, x + 14, y - 4, x, y + 6);
  c.fill();
}

function draw() {
  var c = ctx;
  var info = myth ? myth.levels[level] : null;
  c.fillStyle = !info ? '#333' : inSchool ? '#ead9b0' : inMaze ? '#7d7788' : inCamp ? '#8fcf7f' : info.ground;
  c.fillRect(0, 0, W, H);
  if (!p || !info) return;

  c.fillStyle = 'rgba(0,0,0,0.08)';
  decor.forEach(function (d) {
    c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill();
  });

  items.forEach(function (it) {
    var bob = Math.sin(clock * 4 + it.x) * 3;
    c.fillStyle = '#f2c230';
    c.beginPath(); c.arc(it.x, it.y + bob, 10, 0, 7); c.fill();
    c.fillStyle = '#fff3b0';
    c.beginPath(); c.arc(it.x - 3, it.y + bob - 3, 4, 0, 7); c.fill();
  });
  if (quest && !inCamp) {
    drawHero(c, quest.x, quest.y, HELPER_LOOK, 0.6, 0, 1, 0, 'none');
    var say = quest.cheer > 0 ? 'Thank you!' : quest.done ? '' : questText(quest.info);
    c.font = 'bold 13px Trebuchet MS, sans-serif';
    c.textAlign = 'center';
    if (say) {
      var wide = c.measureText(say).width + 16;
      c.fillStyle = '#fff';
      roundBox(c, quest.x - wide / 2 + 20, quest.y - 62, wide, 24, 8); c.fill();
      c.fillStyle = '#222';
      c.fillText(say, quest.x + 20, quest.y - 45);
    }
    c.fillStyle = 'rgba(0,0,0,0.6)';
    c.fillText(quest.who, quest.x + 20, quest.y + 44);
    c.textAlign = 'left';
  }
  if (inCamp) drawCamp();
  if (inMaze) drawMaze();
  if (inSchool) drawSchool();
  if (inCross) drawCross();
  pickups.forEach(function (h) { drawHeart(h.x, h.y + Math.sin(clock * 5) * 2, true); });
  monsters.forEach(drawMonster);

  if (pet) {
    c.fillStyle = '#f2c230';
    c.beginPath(); c.arc(pet.x, pet.y, 10, 0, 7); c.fill();
    c.beginPath(); c.moveTo(pet.x - 9, pet.y - 4); c.lineTo(pet.x - 7, pet.y - 15); c.lineTo(pet.x - 1, pet.y - 8); c.fill();
    c.beginPath(); c.moveTo(pet.x + 9, pet.y - 4); c.lineTo(pet.x + 7, pet.y - 15); c.lineTo(pet.x + 1, pet.y - 8); c.fill();
    c.fillStyle = '#222';
    c.fillRect(pet.x - 5, pet.y - 3, 3, 3); c.fillRect(pet.x + 2, pet.y - 3, 3, 3);
  }
  if (p.shield > 0) {
    c.strokeStyle = '#ffe680'; c.lineWidth = 4;
    c.beginPath(); c.arc(p.x, p.y, 28, 0, 7); c.stroke();
  }
  if (!(p.hurt > 0 && Math.floor(clock * 12) % 2 === 0)) {
    drawHero(c, p.x, p.y, hero, p.facing, p.swing, 1, p.walk, inSchool ? 'none' : p.weapon);
  }

  shots.forEach(function (s) {
    if (s.arrow) {
      var len = Math.hypot(s.vx, s.vy);
      c.strokeStyle = '#5a3a1e'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(s.x - s.vx / len * 18, s.y - s.vy / len * 18); c.lineTo(s.x, s.y); c.stroke();
      c.fillStyle = '#d9dde6';
    } else {
      c.fillStyle = s.fire ? '#ff8a2b' : '#fff36a';
    }
    c.beginPath(); c.arc(s.x, s.y, s.arrow ? 3 : s.r, 0, 7); c.fill();
  });
  badShots.forEach(function (s) {
    c.fillStyle = s.color;
    c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 2; c.stroke();
  });
  effects.forEach(function (e) {
    if (e.type === 'ring') {
      c.strokeStyle = e.color; c.lineWidth = 5;
      c.beginPath(); c.arc(e.x, e.y, e.r, 0, 7); c.stroke();
    } else if (e.type === 'zap') {
      c.strokeStyle = '#fff36a'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(e.x - 30, e.y - 300); c.lineTo(e.x + 12, e.y - 150); c.lineTo(e.x - 12, e.y - 120); c.lineTo(e.x, e.y); c.stroke();
    } else {
      c.fillStyle = e.color; c.fillRect(e.x - 3, e.y - 3, 6, 6);
    }
  });

  if (inMaze) {
    drawFog();
    c.fillStyle = '#fff';
    c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.textAlign = 'center';
    c.fillText(maze.got ? 'You have the ' + myth.treasure + '! Run back to the door!' : 'Find the ' + myth.treasure + '!', W / 2, H - 8);
    c.textAlign = 'left';
  }

  // hearts, level name and boss health
  for (var i = 0; i < p.maxHp; i++) drawHeart(22 + i * 26, 22, i < p.hp);
  c.fillStyle = inMaze ? '#fff' : 'rgba(0,0,0,0.6)';
  c.font = 'bold 16px Trebuchet MS, sans-serif';
  c.textAlign = 'right';
  c.fillText(inSchool ? 'School' : inCross ? 'On the way to level ' + (level + 1) : inMaze ? myth.maze : inCamp ? myth.camp : 'Level ' + (level + 1) + ': ' + info.title, W - 12, 24);
  c.textAlign = 'left';
  c.fillText(inSchool ? hero.name : hero.name + ', child of ' + god.name, 12, 50);
  if (quest) {
    c.fillText(quest.done ? 'Quest done! You got ' + PRIZES[quest.info.prize] + '.' : 'Quest: ' + quest.got + ' of ' + quest.info.count, 12, 72);
    if (quest.cheer > 0) {
      c.font = 'bold 30px Trebuchet MS, sans-serif';
      c.textAlign = 'center';
      c.fillStyle = '#fff';
      c.fillText('Quest done! Prize: ' + PRIZES[quest.info.prize], W / 2, 120);
      c.textAlign = 'left';
      c.font = 'bold 16px Trebuchet MS, sans-serif';
    }
  }
  monsters.forEach(function (m) {
    if (!m.style || m.child) return;
    c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(200, H - 26, 400, 14);
    c.fillStyle = '#f23a4a'; c.fillRect(200, H - 26, 400 * Math.max(0, m.hp) / m.maxHp, 14);
    c.fillStyle = '#fff'; c.textAlign = 'center';
    c.fillText(m.look.name, W / 2, H - 32);
    c.textAlign = 'left';
  });
}

function updatePowerBar() {
  var buttons = powersEl.children;
  for (var i = 0; i < buttons.length; i++) {
    var id = p.powers[i];
    var left = Math.min(1, (p.cool[id] || 0) / POWERS[id].cooldown);
    buttons[i].coolEl.style.width = (left * 100) + '%';
  }
}

var last = 0;
function frame(time) {
  var dt = Math.min(0.05, (time - last) / 1000 || 0);
  last = time;
  if (playing) {
    update(dt);
    updatePowerBar();
  }
  draw();
  requestAnimationFrame(frame);
}

// ---------- keys and touch ----------

window.addEventListener('keydown', function (e) {
  if (e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (playing) {
    if (e.code.indexOf('Digit') === 0) usePower(Number(e.code.slice(5)) - 1);
    if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
  }
});
window.addEventListener('keyup', function (e) { keys[e.code] = false; });
window.addEventListener('blur', function () { keys = {}; });

var stickEl = document.getElementById('stick');
var knobEl = document.getElementById('knob');
var hitEl = document.getElementById('hit');

function moveStick(e) {
  var box = stickEl.getBoundingClientRect();
  var x = (e.clientX - box.left - box.width / 2) / (box.width / 2);
  var y = (e.clientY - box.top - box.height / 2) / (box.height / 2);
  var len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }
  stick.x = x; stick.y = y;
  knobEl.style.left = (38 + x * 38) + 'px';
  knobEl.style.top = (38 + y * 38) + 'px';
}
function dropStick() {
  stick.x = 0; stick.y = 0;
  knobEl.style.left = '38px'; knobEl.style.top = '38px';
}
stickEl.addEventListener('pointerdown', function (e) { stickEl.setPointerCapture(e.pointerId); moveStick(e); });
stickEl.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'touch') moveStick(e); });
stickEl.addEventListener('pointerup', dropStick);
stickEl.addEventListener('pointercancel', dropStick);
hitEl.addEventListener('pointerdown', function () { swordHeld = true; });
hitEl.addEventListener('pointerup', function () { swordHeld = false; });
hitEl.addEventListener('pointercancel', function () { swordHeld = false; });
hitEl.addEventListener('pointerleave', function () { swordHeld = false; });

if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  document.getElementById('touch').className = 'on';
}

titleScreen();
requestAnimationFrame(frame);
