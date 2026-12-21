// camp.js: talking to friends, the camp village and all its stalls.

// ---------- walking about camp ----------

// Things at camp that open when you walk into them.
var CAMP_SPOTS = [
  { id: 'fire', x: 220, y: 388, open: storyTime },
  { id: 'hall', x: 440, y: 258, open: hallScreen }    // the Hero Hall (round3b.js)
];

var MARKET_SPOTS = [
  { id: 'shop', x: 120, y: 120, name: 'Shop', color: '#e2572b', open: shopScreen },
  { id: 'forge', x: 300, y: 120, name: 'Forge', color: '#6a6a78', open: forgeScreen },
  { id: 'pot', x: 500, y: 120, name: 'Cooking pot', color: '#333333', open: potScreen },
  { id: 'board', x: 680, y: 120, name: 'Notice board', color: '#c9a36a', open: boardScreen },
  { id: 'pen', x: 120, y: 275, name: 'Pet pen', color: '#3fae5f', open: petScreen },
  { id: 'garden', x: 300, y: 275, name: 'Magic garden', color: '#7a4a1e', open: gardenScreen },
  { id: 'mix', x: 500, y: 275, name: 'Power mixer', color: '#8f5fe0', open: mixScreen },
  { id: 'shelf', x: 680, y: 275, name: 'Trophy shelf', color: '#f2c230', open: function () { badgeScreen(backToPlay); } },
  { id: 'hut', x: 120, y: 420, name: 'Your hut', color: '#9a6a3a', open: hutScreen },
  { id: 'book', x: 300, y: 420, name: 'Monster book', color: '#3f8fe0', open: function () { bookScreen(backToPlay); } },
  { id: 'flag', x: 500, y: 420, name: 'Capture the flag', color: '#d9482b', open: flagScreen },
  { id: 'maker', x: 680, y: 420, name: 'Level maker', color: '#4ad8e8', open: function () { editorScreen(backToPlay); } }
];

// A spot opens when you walk into it. Then it waits until you walk away.
function checkSpots(list) {
  for (var i = 0; i < list.length; i++) {
    var s = list[i], d = Math.hypot(p.x - s.x, p.y - s.y);
    if (p.lockSpot === s.id) {
      if (d > 75) p.lockSpot = '';
    } else if (d < 34 && !p.lockSpot) {
      p.lockSpot = s.id;
      s.open();
      return;
    }
  }
}

function campTick() {
  if (campHook()) return;    // music, and the way to the Fun fair (round2c.js)
  if (inMarket) {
    if (p.y < 34) { leaveMarket(); return; }
    checkSpots(MARKET_SPOTS);
    return;
  }
  if (p.x < 45 && Math.abs(p.y - 310) < 50 && !p.questsDone['maze' + level]) { mazeIntroScreen(); return; }
  if (p.x > W - 60 && Math.abs(p.y - H / 2) < 60) { p.x = W - 90; mapScreen(); return; }
  if (p.y > H - 34 && Math.abs(p.x - 400) < 70) { enterMarket(); return; }
  checkSpots(CAMP_SPOTS);
}

function enterMarket() {
  campItems = items;
  items = [];
  monsters = [];
  inMarket = true;
  inFair = false;
  p.x = 400; p.y = 52;
  if (p2) p2.lost = true;
}

function leaveMarket() {
  items = campItems;
  inMarket = false;
  spawn('dummy', 400, 340);
  p.x = 400; p.y = H - 56;
  if (p2) p2.lost = true;
}

// ---------- talking to friends ----------

function talkNearest() {
  for (var i = 0; i < FRIEND_SPOTS.length; i++) {
    if (Math.hypot(p.x - FRIEND_SPOTS[i][0], p.y - FRIEND_SPOTS[i][1]) < 80) { talkScreen(i); return; }
  }
}

function spyHint(i) {
  if (isSpy(i)) return 'Odd? Nothing odd. Why are you looking at me like that?';
  if (!p.spies.length) return 'Nope. Everyone was snoring. Even the training dummy.';
  if ((i + level) % 2 === 0) return 'I saw ' + myth.friends[p.spies[(i + level) % p.spies.length]] + ' sneak out of camp last night.';
  return 'I was fast asleep. Sorry!';
}

// You choose what to say. "said" is what the friend just told you.
function talkScreen(i, said) {
  var name = myth.friends[i];
  var coming = p.companion === i;
  var chatNote = said === undefined ? '' : chatBonus(i);    // chatting once a visit makes friends (round2c.js)
  show([
    el('h2', name),
    el('p', '"' + (said || 'Hi ' + hero.name + '! What is up?') + '"'),
    heartsRow(i, chatNote),
    row([
      button('Seen anything odd?', '', function () { talkScreen(i, spyHint(i)); }),
      button('Tell me a joke', '', function () {
        talkScreen(i, i === 2 ? JOKES[Math.floor(Math.random() * JOKES.length)] : 'I am not the funny one. Ask ' + myth.friends[2] + '!');
      }),
      button(coming ? 'Stay at camp' : 'Come with me!', '', function () {
        p.companion = coming ? -1 : i;
        talkScreen(i, coming ? 'OK. I will keep the soup warm.' : 'Yes! Let me get my boots.');
      }),
      button('Got anything for me?', '', function () {
        var best = bestPresent(i);    // best friends give a better present (round2c.js)
        if (best) { talkScreen(i, best); return; }
        if (p.giftFrom[level] !== i || p.giftTaken[level]) { talkScreen(i, 'Not today, sorry!'); return; }
        p.giftTaken[level] = true;
        if (Math.random() < 0.5) { p.coins += 8; talkScreen(i, 'Yes! I found 8 coins for you.'); }
        else { p.potions += 1; talkScreen(i, 'Yes! I made you a healing potion.'); }
      }),
      button('Give a gift', '', function () { giftScreen2(i); })
    ]),
    button('Bye!', 'big', backToPlay)
  ]);
}

function storyTime() {
  var story = FIRE_STORIES[Math.floor(Math.random() * FIRE_STORIES.length)];
  show([
    el('h2', 'Story by the fire'),
    el('p', story.title),
    el('p', story.text),
    row([button('Another story', '', storyTime), button('Back', 'big', backToPlay)])
  ]);
}

// ---------- the stalls in the village ----------

function purse() { return 'You have ' + p.coins + ' coins and ' + p.gems + ' gems.'; }

// A card you can buy. "unit" is coins or gems.
function buyCard(name, help, price, unit, buy, again) {
  var b = button(name, 'card', function () {
    if (p[unit] < price) return;
    p[unit] -= price;
    buy();
    again();
  });
  b.appendChild(el('small', help + ' Costs ' + price + ' ' + unit + '.'));
  if (p[unit] < price) b.style.opacity = 0.45;
  return b;
}

function shopScreen() {
  var cards = [
    buyCard('Healing potion', 'Press Q in a fight to get 3 hearts back.', 10, 'coins', function () { p.potions += 1; }, shopScreen),
    buyCard('Pet food', 'Feed it to your pet at the pet pen.', 5, 'coins', function () { p.petFood += 1; }, shopScreen),
    buyCard('One more heart', 'You can take one more hit.', 3, 'gems', function () { p.maxHp += 1; p.hp += 1; }, shopScreen)
  ];
  if (!p.items.magnet) cards.push(buyCard('Coin Magnet', GOD_ITEMS.magnet.help, 40, 'coins', function () { p.items.magnet = true; }, shopScreen));
  if (!p.items.coin) cards.push(buyCard('Lucky Coin', GOD_ITEMS.coin.help, 5, 'gems', function () { p.items.coin = true; }, shopScreen));
  show([
    el('h2', 'Camp shop'),
    el('p', purse() + ' Potions: ' + p.potions + '. Pet food: ' + p.petFood + '.'),
    row(cards),
    button('Back', 'big', backToPlay)
  ]);
}

// Tells how well you know your weapon. The more you use it, the higher its level.
function forgeLevelText() {
  var lv = weaponLevel(), uses = weaponUses();
  var next = WEAPON_LEVELS[lv];
  var text = WEAPONS[p.weapon].name + ' level ' + lv + '. ' + (weaponBonus() ? 'It hits ' + weaponBonus() + ' harder because you use it a lot.' : 'Use it a lot and it hits harder.');
  if (next !== undefined) text += ' ' + (next - uses) + ' more swings to level ' + (lv + 1) + '.';
  else text += ' That is the top level!';
  return text;
}

// A row of colour dots. Pick one to paint your weapon.
function forgeColours() {
  var buttons = FORGE_COLOURS.map(function (color) {
    var b = el('button', color ? '' : 'no', 'swatch' + ((p.weaponColor || '') === color ? ' on' : ''));
    b.style.background = color || '#555';
    b.style.fontSize = '11px';
    b.addEventListener('click', function () {
      p.weaponColor = color;
      buttons.forEach(function (x) { x.className = 'swatch'; });
      b.className = 'swatch on';
    });
    return b;
  });
  return buttons;
}

function forgeScreen() {
  var nameBox = document.createElement('input');
  nameBox.type = 'text';
  nameBox.maxLength = 14;
  nameBox.value = p.weaponName;
  show([
    el('h2', 'The forge'),
    el('p', purse() + ' Your weapon hits for ' + p.sword + '.'),
    el('p', forgeLevelText()),
    row([el('label', 'Colour')].concat(forgeColours(), forgeSkinItems())),    // (the skin picker is in round3b.js)
    forgeMagicRow(),    // fire, ice and lightning (round3a.js)
    row([buyCard('Make it stronger', 'CLANG! Your weapon hits harder.', 20 + p.forge * 15, 'coins', function () { p.sword += 1; p.forge += 1; }, forgeScreen)]),
    row([el('label', 'Name'), nameBox, button('Name my weapon', '', function () { p.weaponName = nameBox.value.trim(); forgeScreen(); })]),
    button('Back', 'big', backToPlay)
  ]);
}

function potScreen() {
  var parts = [
    el('h2', 'The cooking pot'),
    el('p', 'You have ' + p.berries + ' magic berries and ' + p.stews + ' Hero Stews. Monsters drop berries, and they grow in the garden.')
  ];
  if (p.berries >= 2) {
    parts.push(button('Cook 2 berries into a Hero Stew', '', function () { p.berries -= 2; p.stews += 1; potScreen(); }));
  } else {
    parts.push(el('p', 'You need 2 berries to cook a stew.'));
  }
  parts.push(el('p', 'A Hero Stew fills up ALL your hearts. Press Q in a fight to eat it.'));
  parts.push(button('Back', 'big', backToPlay));
  show(parts);
}

function gardenScreen() {
  var parts = [el('h2', 'The magic garden')];
  if (p.seed < 0) {
    parts.push(el('p', 'The soil is empty.'));
    parts.push(button('Plant a magic seed', '', function () { p.seed = p.fights; gardenScreen(); }));
  } else if (p.fights > p.seed) {
    parts.push(el('p', 'The berry bush has grown!'));
    parts.push(button('Pick 3 berries', '', function () { p.berries += 3; p.seed = -1; gardenScreen(); }));
  } else {
    parts.push(el('p', 'A tiny green shoot is poking out. It will be ready after your next fight.'));
  }
  parts.push(el('p', 'You have ' + p.berries + ' berries.'));
  parts.push(button('Back', 'big', backToPlay));
  show(parts);
}

function boardScreen() {
  var d = daily();
  var parts = [el('h2', 'Notice board'), el('p', 'Three new jobs every day. Each one pays 2 gems.')];
  d.picks.forEach(function (n) {
    var job = DAILY[n];
    var got = Math.min(job.n, d.got[job.id] || 0);
    var line = [el('label', job.text + ': ' + got + ' of ' + job.n)];
    line[0].style.minWidth = '300px';
    if (d.claimed[job.id]) line.push(el('label', 'Paid!'));
    else if (got >= job.n) line.push(button('Get 2 gems', '', function () { d.claimed[job.id] = true; p.gems += 2; saveMeta(); boardScreen(); }));
    parts.push(row(line));
  });
  parts.push(button('Back', 'big', backToPlay));
  show(parts);
}

function petScreen() {
  hatchEgg();
  var ids = Object.keys(PETS).filter(function (id) { return id !== 'phoenix' || p.phoenix; });
  var picks = ids.map(function (id) {
    return button(PETS[id].name, 'pick' + (p.buddy === id ? ' on' : ''), function () { p.buddy = id; petScreen(); });
  });
  var parts = [el('h2', 'The pet pen: pick a pet'), row(picks)];
  if (p.buddy) {
    var nameBox = document.createElement('input');
    nameBox.type = 'text';
    nameBox.maxLength = 12;
    nameBox.value = petName();
    parts.push(el('p', petName() + ' the ' + PETS[p.buddy].name + ' is level ' + buddyLevel() + '. ' + PETS[p.buddy].help + ' Pet food: ' + p.petFood + '. Three feeds make it grow.'));
    parts.push(row([el('label', 'Name'), nameBox, button('Name my pet', '', function () { setPetName(nameBox.value); petScreen(); })]));
    parts.push(row([el('label', 'Hat')].concat(PET_HATS.map(function (h) {
      return button(h, 'pick' + ((p.petHat || 'None') === h ? ' on' : ''), function () { p.petHat = h; petScreen(); });
    }))));
    var line = [button('No pet', '', function () { p.buddy = ''; petScreen(); })];
    if (p.petFood > 0 && buddyLevel() < 3) {
      line.unshift(button('Feed it', '', function () {
        p.petFood -= 1;
        p.buddyXp += 1;
        if (buddyLevel() >= 3) award('petpal');
        petScreen();
      }));
    }
    parts.push(row(line));
  }
  parts.push(eggLine());
  parts.push(button('Back', 'big', backToPlay));
  show(parts);
}

// Pick two of your powers and stir them into one new power.
function mixScreen() {
  var mine = p.powers.filter(function (id) { return id !== 'mix'; });
  var picked = [];
  if (mine.length < 2) {
    show([el('h2', 'The power mixer'), el('p', 'You need two powers to mix. Come back when you have won another one.'), button('Back', 'big', backToPlay)]);
    return;
  }
  var cards = mine.map(function (id) {
    var b = button(powerName(id), 'pick', function () {
      if (picked.indexOf(id) >= 0) picked.splice(picked.indexOf(id), 1);
      else if (picked.length < 2) picked.push(id);
      b.className = picked.indexOf(id) >= 0 ? 'pick on' : 'pick';
    });
    return b;
  });
  show([
    el('h2', 'The power mixer'),
    el('p', p.mix ? 'Your mixed power is ' + powerName('mix') + '. Pick two powers to mix a new one.' : 'Pick two powers. The bubbling pot mixes them into ONE button that does both!'),
    row(cards),
    row([
      button('Mix!', 'big', function () {
        if (picked.length < 2) return;
        setMix(picked[0], picked[1]);
        if (p.powers.indexOf('mix') < 0) p.powers.push('mix');
        p.cool = {};
        buildPowerBar();
        toast('New power: ' + powerName('mix') + '!');
        backToPlay();
      }),
      button('Back', '', backToPlay)
    ])
  ]);
}

function hutScreen() {
  if (!p.hut) {
    show([
      el('h2', 'An empty plot'),
      el('p', purse() + ' You could build your very own hut here.'),
      row([buyCard('Build my hut', 'Hammer, hammer, bonk.', 30, 'coins', function () {
        p.hut = { roof: '#e2572b', flag: '#ffd84a', flowers: false };
        award('builder');
      }, hutScreen)]),
      button('Back', 'big', backToPlay)
    ]);
    return;
  }
  function swatches(field) {
    return SHIRTS.concat(['#ffd84a', '#e05fb5']).map(function (color) {
      var b = el('button', '', 'swatch' + (p.hut[field] === color ? ' on' : ''));
      b.style.background = color;
      b.addEventListener('click', function () { p.hut[field] = color; hutScreen(); });
      return b;
    });
  }
  show([
    el('h2', hero.name + "'s hut"),
    el('p', 'Make it look just how you like.'),
    row([el('label', 'Roof')].concat(swatches('roof'))),
    row([el('label', 'Flag')].concat(swatches('flag'))),
    row([button(p.hut.flowers ? 'Flowers: yes' : 'Flowers: no', 'pick' + (p.hut.flowers ? ' on' : ''), function () { p.hut.flowers = !p.hut.flowers; hutScreen(); })]),
    button('Back', 'big', backToPlay)
  ]);
}

function flagScreen() {
  show([
    el('h2', 'Capture the flag'),
    el('p', FLAG_GAME.story),
    el('p', 'Prize: 15 coins.'),
    row([button('Play!', 'big', function () { startPlace(FLAG_GAME); }), button('Back', '', backToPlay)])
  ]);
}

// ---------- drawing the village ----------

function drawMarket() {
  var c = ctx;
  if (inFair) { drawFair(); return; }
  // the path back up to camp
  c.fillStyle = '#d9c79a';
  c.fillRect(370, 0, 60, 70);
  c.fillStyle = 'rgba(0,0,0,0.6)';
  c.font = 'bold 14px Trebuchet MS, sans-serif';
  c.textAlign = 'center';
  c.fillText('^^ Back to camp ^^', 400, 84);
  MARKET_SPOTS.forEach(function (s) {
    var x = s.x, y = s.y;
    if (s.id === 'hut' && !p.hut) {
      c.strokeStyle = '#7a4a1e'; c.lineWidth = 3; c.setLineDash([8, 6]);
      c.strokeRect(x - 40, y - 36, 80, 60); c.setLineDash([]);
    } else if (s.id === 'hut') {
      c.fillStyle = '#9a6a3a'; c.fillRect(x - 40, y - 18, 80, 44);
      c.fillStyle = p.hut.roof;
      c.beginPath(); c.moveTo(x - 50, y - 18); c.lineTo(x, y - 52); c.lineTo(x + 50, y - 18); c.fill();
      c.strokeStyle = '#4a2f1a'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x, y - 52); c.lineTo(x, y - 76); c.stroke();
      c.fillStyle = p.hut.flag;
      c.beginPath(); c.moveTo(x, y - 76); c.lineTo(x + 20, y - 69); c.lineTo(x, y - 62); c.fill();
      if (p.hut.flowers) {
        for (var f = -2; f <= 2; f++) {
          c.fillStyle = f % 2 ? '#e05fb5' : '#ffd84a';
          c.beginPath(); c.arc(x + f * 16, y + 30, 5, 0, 7); c.fill();
        }
      }
    } else if (s.id === 'garden') {
      c.fillStyle = '#7a4a1e'; roundBox(c, x - 40, y - 24, 80, 46, 8); c.fill();
      if (p.seed >= 0) {
        var grown = p.fights > p.seed;
        c.fillStyle = '#3fae5f';
        c.beginPath(); c.arc(x, y - (grown ? 12 : 2), grown ? 18 : 6, 0, 7); c.fill();
        if (grown) {
          c.fillStyle = '#d83a7a';
          c.beginPath(); c.arc(x - 8, y - 14, 4, 0, 7); c.arc(x + 7, y - 8, 4, 0, 7); c.arc(x, y - 20, 4, 0, 7); c.fill();
        }
      }
    } else if (s.id === 'pot') {
      c.fillStyle = '#333'; c.beginPath(); c.arc(x, y - 4, 24, 0, Math.PI); c.fill();
      c.fillRect(x - 28, y - 8, 56, 6);
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 3;
      c.beginPath(); c.arc(x - 6, y - 24 - (clock * 20 % 14), 5, 0, 5); c.stroke();
    } else if (s.id === 'pen') {
      c.strokeStyle = '#7a4a1e'; c.lineWidth = 4;
      c.strokeRect(x - 40, y - 26, 80, 48);
      c.beginPath(); c.moveTo(x - 40, y - 2); c.lineTo(x + 40, y - 2); c.stroke();
    } else if (s.id === 'shelf') {
      c.fillStyle = '#7a4a1e'; c.fillRect(x - 40, y - 30, 80, 6); c.fillRect(x - 40, y - 4, 80, 6); c.fillRect(x - 40, y + 20, 80, 6);
      var got = BADGES.filter(function (b) { return META.badges[b.id]; }).length;
      c.fillStyle = '#ffd84a';
      for (var t = 0; t < got; t++) { c.beginPath(); c.arc(x - 32 + (t % 6) * 13, y - 38 + Math.floor(t / 6) * 26, 5, 0, 7); c.fill(); }
    } else if (s.id === 'flag') {
      flagAt(c, x - 20, y, '#3f8fe0');
      flagAt(c, x + 14, y, '#d9482b');
    } else {
      // a plain stall with a striped roof
      c.fillStyle = '#c9a36a'; c.fillRect(x - 36, y - 14, 72, 36);
      c.fillStyle = s.color;
      c.beginPath(); c.moveTo(x - 46, y - 14); c.lineTo(x - 30, y - 40); c.lineTo(x + 30, y - 40); c.lineTo(x + 46, y - 14); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.fillRect(x - 12, y - 40, 24, 26);
    }
    c.fillStyle = 'rgba(0,0,0,0.65)';
    c.font = 'bold 13px Trebuchet MS, sans-serif';
    c.textAlign = 'center';
    c.fillText(s.name, x, y + 48);
  });
  c.fillText('Walk into a stall to use it.', 400, 360);
  drawFairGate(c);
  c.textAlign = 'left';
}

// ---------- start the game ----------

Object.keys(MYTHS).forEach(function (id) { MYTHS[id].id = id; });
Object.keys(MORE_POWER_NAMES).forEach(function (id) {
  for (var k in MORE_POWER_NAMES[id]) MYTHS[id].powerNames[k] = MORE_POWER_NAMES[id][k];
});
if (typeof installCamp3d === "function") installCamp3d();
if (typeof installCamp4d === "function") installCamp4d();
if (typeof installCamp5a === "function") installCamp5a();
if (typeof installCamp5b === "function") installCamp5b();
if (typeof installCamp5d === "function") installCamp5d();
loadMeta();
titleScreen();
requestAnimationFrame(frame);
