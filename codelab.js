// Dragon Code: a coding game. Stack blocks to tell the dragon what to do.

// ---- Things you can change ----
var DRAGON_COLOR = 'limegreen';   // the colour of the dragon
var STEP_TIME = 400;              // how long one step takes (smaller = faster)

// ---- The levels ----
// Each map is a picture made of letters:
//   D dragon   T treasure   * gem   # rock   I ice   . grass
// facing: 0 up, 1 right, 2 down, 3 left
var LEVELS = [
  { name: 'First steps', facing: 1, blocks: ['move'],
    hint: 'Click the Move block 3 times. Then press Go!',
    map: ['........',
          '........',
          '.D..T...',
          '........',
          '........',
          '........'] },
  { name: 'Turn the corner', facing: 1, blocks: ['move', 'left', 'right'],
    hint: 'A rock is in the way. Turn before you hit it!',
    map: ['........',
          '.D..#...',
          '....#...',
          '.#..T...',
          '........',
          '........'] },
  { name: 'Gem hunt', facing: 1, blocks: ['move', 'left', 'right'],
    hint: 'Grab both gems first. Then go to the treasure.',
    map: ['........',
          '.D.*....',
          '........',
          '...*..T.',
          '........',
          '........'] },
  { name: 'Do it again', facing: 1, blocks: ['move', 'repeat'], maxBlocks: 2,
    hint: 'You only get 2 blocks! Put a Move inside a Repeat.',
    map: ['........',
          '........',
          'D*.*.*.T',
          '........',
          '........',
          '........'] },
  { name: 'Stairs', facing: 1, blocks: ['move', 'left', 'right', 'repeat'], maxBlocks: 5,
    hint: 'One stair is: move, turn left, move, turn right. Now repeat it!',
    map: ['........',
          '....T...',
          '...*.#..',
          '..*.#...',
          '.D.#....',
          '........'] },
  { name: 'Ice wall', facing: 1, blocks: ['move', 'fire'],
    hint: 'Ice blocks the way. Breathe fire to melt it!',
    map: ['........',
          '...###..',
          '.D.I*IT.',
          '...###..',
          '........',
          '........'] },
  { name: 'Round the pond', facing: 1, blocks: ['move', 'left', 'right', 'repeat'], maxBlocks: 5,
    hint: 'Each side is the same: move 3 times, then turn left.',
    map: ['........',
          '..T..*..',
          '...##...',
          '...##...',
          '..D..*..',
          '........'] },
  { name: 'Big quest', facing: 1, blocks: ['move', 'fire', 'repeat'], maxBlocks: 6,
    hint: 'Fire, move, move... that happens 3 times!',
    map: ['........',
          '########',
          'DI*I*I*T',
          '########',
          '........',
          '........'] },
  { name: 'Free play', facing: 0, free: true,
    blocks: ['move', 'left', 'right', 'color', 'repeat'],
    hint: 'No rules here! The dragon paints as it walks. Make a picture.',
    map: ['........',
          '........',
          '........',
          '...D....',
          '........',
          '........'] }
];

var BLOCK_INFO = {
  move:   { label: 'Move',        code: 'move();' },
  left:   { label: 'Turn left',   code: 'turnLeft();' },
  right:  { label: 'Turn right',  code: 'turnRight();' },
  fire:   { label: 'Fire!',       code: 'breatheFire();' },
  color:  { label: 'Next colour', code: 'nextColour();' },
  repeat: { label: 'Repeat',      code: 'repeat' }
};

var PAINT_COLORS = ['#ff5252', '#ffb300', '#ffee58', '#66bb6a', '#42a5f5', '#ab47bc'];
var MAX_STEPS = 300;
var DX = [0, 1, 0, -1];
var DY = [-1, 0, 1, 0];

// ---- The rules of the game (no drawing in here) ----

// Read a level map and find where everything is.
function readLevel(level) {
  var info = { w: level.map[0].length, h: level.map.length, x: 0, y: 0, dir: level.facing,
               rocks: {}, ice: {}, gems: {}, treasure: null };
  for (var y = 0; y < info.h; y++) {
    for (var x = 0; x < info.w; x++) {
      var c = level.map[y][x];
      var key = x + ',' + y;
      if (c === 'D') { info.x = x; info.y = y; }
      if (c === '#') info.rocks[key] = true;
      if (c === 'I') info.ice[key] = true;
      if (c === '*') info.gems[key] = true;
      if (c === 'T') info.treasure = key;
    }
  }
  return info;
}

function countBlocks(list) {
  var n = 0;
  for (var i = 0; i < list.length; i++) {
    n += 1;
    if (list[i].type === 'repeat') n += countBlocks(list[i].body);
  }
  return n;
}

// Work out everything the dragon does. Gives back a list of steps and how it ended.
function simulate(level, program) {
  var s = readLevel(level);
  var steps = [];
  var stopped = null;
  var color = 0;

  function runList(list) {
    for (var i = 0; i < list.length && !stopped; i++) {
      var b = list[i];
      if (b.type === 'repeat') {
        for (var t = 0; t < b.times && !stopped; t++) runList(b.body);
        continue;
      }
      if (steps.length >= MAX_STEPS) { stopped = 'tired'; return; }
      var nx = s.x + DX[s.dir], ny = s.y + DY[s.dir];
      var ahead = nx + ',' + ny;
      var outside = nx < 0 || ny < 0 || nx >= s.w || ny >= s.h;
      var step = { id: b.id, kind: b.type };
      if (b.type === 'move') {
        if (outside || s.rocks[ahead] || s.ice[ahead]) {
          step.kind = 'bonk';
          step.what = outside ? 'edge' : (s.ice[ahead] ? 'ice' : 'rock');
          if (!level.free) stopped = 'bonk';
        } else {
          s.x = nx; s.y = ny;
          if (s.gems[ahead]) { delete s.gems[ahead]; step.gem = ahead; }
        }
      } else if (b.type === 'left') {
        s.dir = (s.dir + 3) % 4;
      } else if (b.type === 'right') {
        s.dir = (s.dir + 1) % 4;
      } else if (b.type === 'fire') {
        step.at = outside ? null : ahead;
        if (s.ice[ahead]) { delete s.ice[ahead]; step.melt = ahead; }
      } else if (b.type === 'color') {
        color = (color + 1) % PAINT_COLORS.length;
      }
      step.x = s.x; step.y = s.y; step.dir = s.dir; step.color = color;
      steps.push(step);
    }
  }
  runList(program);

  var gemsLeft = Object.keys(s.gems).length;
  var result;
  if (level.free) result = 'free';
  else if (stopped) result = stopped;
  else if (countBlocks(program) === 0) result = 'empty';
  else if (level.maxBlocks && countBlocks(program) > level.maxBlocks) result = 'toomany';
  else if (s.x + ',' + s.y !== s.treasure) result = 'notyet';
  else if (gemsLeft > 0) result = 'gems';
  else result = 'win';
  return { steps: steps, result: result, bonk: stopped === 'bonk' ? steps[steps.length - 1].what : null };
}

// Turn the blocks into real code words.
function toCode(list, indent) {
  indent = indent || '';
  var lines = [];
  for (var i = 0; i < list.length; i++) {
    var b = list[i];
    if (b.type === 'repeat') {
      lines.push(indent + 'repeat (' + b.times + ') {');
      lines = lines.concat(toCode(b.body, indent + '  '));
      lines.push(indent + '}');
    } else {
      lines.push(indent + BLOCK_INFO[b.type].code);
    }
  }
  return lines;
}

if (typeof module !== 'undefined') {
  module.exports = { LEVELS: LEVELS, simulate: simulate, countBlocks: countBlocks, toCode: toCode };
}

// ---- The screen: drawing, buttons and clicks ----

if (typeof document !== 'undefined') (function () {
  var CELL = 64;
  var canvas = document.getElementById('stage');
  var ctx = canvas.getContext('2d');
  var el = function (id) { return document.getElementById(id); };

  var levelIndex = 0;
  var level = LEVELS[0];
  var program = [];        // the list of blocks
  var activeList = program; // where the next block goes
  var nextId = 1;
  var runToken = 0;
  var running = false;
  var view = null;         // what is drawn right now
  var done = load('dragoncode.done', {});
  var saved = load('dragoncode.programs', {});

  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  function save() {
    try {
      saved[levelIndex] = program;
      localStorage.setItem('dragoncode.programs', JSON.stringify(saved));
      localStorage.setItem('dragoncode.done', JSON.stringify(done));
    } catch (e) { /* saving is a bonus */ }
  }
  function giveIds(list) {
    for (var i = 0; i < list.length; i++) {
      list[i].id = nextId++;
      if (list[i].type === 'repeat') giveIds(list[i].body);
    }
  }

  // -- drawing --

  function resetView() {
    var s = readLevel(level);
    view = { x: s.x, y: s.y, angle: s.dir * 90, rocks: s.rocks, ice: s.ice, gems: s.gems,
             treasure: s.treasure, trail: [], color: 0, flame: null, shake: 0, confetti: [] };
    canvas.width = s.w * CELL;
    canvas.height = s.h * CELL;
    draw();
  }

  function cellXY(key) { var p = key.split(','); return [p[0] * CELL, p[1] * CELL]; }

  function draw() {
    var w = canvas.width, h = canvas.height, k, p;
    for (var y = 0; y < h / CELL; y++) {
      for (var x = 0; x < w / CELL; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#8bd35f' : '#7cc653';
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    }
    // paint trail (free play)
    ctx.lineWidth = 10; ctx.lineCap = 'round';
    for (var i = 0; i < view.trail.length; i++) {
      var t = view.trail[i];
      ctx.strokeStyle = PAINT_COLORS[t.color];
      ctx.beginPath();
      ctx.moveTo((t.x1 + 0.5) * CELL, (t.y1 + 0.5) * CELL);
      ctx.lineTo((t.x2 + 0.5) * CELL, (t.y2 + 0.5) * CELL);
      ctx.stroke();
    }
    for (k in view.rocks) { p = cellXY(k); drawRock(p[0], p[1]); }
    for (k in view.ice) { p = cellXY(k); drawIce(p[0], p[1]); }
    for (k in view.gems) { p = cellXY(k); drawGem(p[0], p[1]); }
    if (view.treasure) { p = cellXY(view.treasure); drawTreasure(p[0], p[1]); }
    if (view.flame) { p = cellXY(view.flame.at); drawFlame(p[0], p[1], view.flame.size); }
    drawDragon((view.x + 0.5) * CELL + view.shake, (view.y + 0.5) * CELL, view.angle);
    for (i = 0; i < view.confetti.length; i++) {
      var c = view.confetti[i];
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x, c.y, 8, 8);
    }
  }

  function drawRock(x, y) {
    ctx.fillStyle = '#6d6d6d';
    ctx.beginPath(); ctx.ellipse(x + 32, y + 36, 26, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8f8f8f';
    ctx.beginPath(); ctx.ellipse(x + 26, y + 28, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  function drawIce(x, y) {
    ctx.fillStyle = '#b9ecff';
    ctx.fillRect(x + 6, y + 6, 52, 52);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 16, y + 30); ctx.lineTo(x + 30, y + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 22, y + 44); ctx.lineTo(x + 44, y + 22); ctx.stroke();
  }
  function drawGem(x, y) {
    ctx.fillStyle = '#29d3ff';
    ctx.beginPath();
    ctx.moveTo(x + 32, y + 14); ctx.lineTo(x + 48, y + 30); ctx.lineTo(x + 32, y + 50); ctx.lineTo(x + 16, y + 30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b5f1ff';
    ctx.beginPath();
    ctx.moveTo(x + 32, y + 14); ctx.lineTo(x + 40, y + 30); ctx.lineTo(x + 32, y + 30);
    ctx.closePath(); ctx.fill();
  }
  function drawTreasure(x, y) {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x + 10, y + 20, 44, 32);
    ctx.fillStyle = '#a8703a';
    ctx.fillRect(x + 10, y + 14, 44, 14);
    ctx.fillStyle = '#ffd54a';
    ctx.fillRect(x + 10, y + 26, 44, 5);
    ctx.fillRect(x + 28, y + 24, 8, 12);
  }
  function drawFlame(x, y, size) {
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.arc(x + 32, y + 32, 26 * size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe14a';
    ctx.beginPath(); ctx.arc(x + 32, y + 32, 14 * size, 0, Math.PI * 2); ctx.fill();
  }
  function drawDragon(cx, cy, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle * Math.PI / 180);
    // wings
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(-30, 6); ctx.lineTo(-8, 12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(30, 6); ctx.lineTo(8, 12); ctx.closePath(); ctx.fill();
    // tail
    ctx.fillStyle = DRAGON_COLOR;
    ctx.beginPath(); ctx.moveTo(-7, 12); ctx.lineTo(0, 30); ctx.lineTo(7, 12); ctx.closePath(); ctx.fill();
    // body and head
    ctx.beginPath(); ctx.ellipse(0, 2, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -17, 11, 0, Math.PI * 2); ctx.fill();
    // spikes
    ctx.fillStyle = '#ffd54a';
    for (var i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-4, i * 8 - 2); ctx.lineTo(0, i * 8 - 8); ctx.lineTo(4, i * 8 - 2); ctx.closePath(); ctx.fill();
    }
    // eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-5, -20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5, -20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(-5, -21, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5, -21, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Change something smoothly over time, then carry on.
  function tween(ms, onFrame) {
    return new Promise(function (resolve) {
      var start = performance.now();
      function frame(now) {
        var t = Math.min(1, (now - start) / ms);
        onFrame(t);
        draw();
        if (t < 1) requestAnimationFrame(frame); else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  // -- running the program --

  function playStep(step) {
    var fromX = view.x, fromY = view.y, fromA = view.angle;
    view.color = step.color;
    if (step.kind === 'move') {
      var seg = level.free ? { x1: fromX, y1: fromY, x2: fromX, y2: fromY, color: step.color } : null;
      if (seg) view.trail.push(seg);
      return tween(STEP_TIME, function (t) {
        view.x = fromX + (step.x - fromX) * t;
        view.y = fromY + (step.y - fromY) * t;
        if (seg) { seg.x2 = view.x; seg.y2 = view.y; }
        if (t === 1 && step.gem) delete view.gems[step.gem];
      });
    }
    if (step.kind === 'left' || step.kind === 'right') {
      var turn = step.kind === 'left' ? -90 : 90;
      return tween(STEP_TIME * 0.7, function (t) { view.angle = fromA + turn * t; });
    }
    if (step.kind === 'bonk') {
      return tween(STEP_TIME, function (t) { view.shake = Math.sin(t * Math.PI * 6) * 6 * (1 - t); });
    }
    if (step.kind === 'fire' && step.at) {
      view.flame = { at: step.at, size: 0 };
      return tween(STEP_TIME, function (t) {
        view.flame.size = Math.sin(t * Math.PI);
        if (t > 0.5 && step.melt) delete view.ice[step.melt];
        if (t === 1) view.flame = null;
      });
    }
    return tween(STEP_TIME * 0.5, function () {});
  }

  function highlight(id) {
    var old = document.querySelector('.block.now');
    if (old) old.classList.remove('now');
    var b = id && document.querySelector('.block[data-id="' + id + '"]');
    if (b) b.classList.add('now');
  }

  var MESSAGES = {
    empty: 'Add some blocks first. Click one on the left!',
    toomany: 'That works, but you used too many blocks. Try a Repeat!',
    notyet: 'Not at the treasure yet. Change your blocks and try again!',
    gems: 'So close! Grab all the gems before the treasure.',
    tired: 'Phew! The dragon got tired. That was a LOT of steps.',
    free: 'Nice picture! Add more blocks and press Go again.'
  };
  var BONKS = {
    rock: 'Bonk! A rock is in the way.',
    ice: 'Brrr! Ice is in the way. Can you melt it?',
    edge: 'Whoa! The dragon nearly walked off the map.'
  };

  async function go() {
    var mine = ++runToken;
    running = true;
    el('win').hidden = true;
    resetView();
    var out = simulate(level, program);
    say('The dragon is following your code...');
    for (var i = 0; i < out.steps.length; i++) {
      highlight(out.steps[i].id);
      await playStep(out.steps[i]);
      if (mine !== runToken) return;
    }
    highlight(null);
    running = false;
    if (out.result === 'win') {
      done[levelIndex] = true;
      save();
      renderLevels();
      el('win').hidden = false;
      el('next').hidden = levelIndex >= LEVELS.length - 1;
      say('You did it! The treasure is yours!');
      confetti(mine);
    } else {
      say(out.result === 'bonk' ? BONKS[out.bonk] : MESSAGES[out.result]);
    }
  }

  function confetti(mine) {
    var bits = [];
    for (var i = 0; i < 70; i++) {
      bits.push({ x: Math.random() * canvas.width, y: -Math.random() * 200,
                  speed: 3 + Math.random() * 4, color: PAINT_COLORS[i % PAINT_COLORS.length] });
    }
    view.confetti = bits;
    tween(2500, function (t) {
      if (mine !== runToken) return;
      for (var i = 0; i < bits.length; i++) bits[i].y += bits[i].speed;
      if (t === 1) view.confetti = [];
    });
  }

  function stop() {
    runToken++;
    running = false;
    highlight(null);
    el('win').hidden = true;
    resetView();
  }

  function say(text) { el('message').textContent = text; }

  // -- building the program with blocks --

  function addBlock(type) {
    if (running) stop();
    var block = { type: type, id: nextId++ };
    if (type === 'repeat') { block.times = 3; block.body = []; }
    activeList.push(block);
    if (type === 'repeat') activeList = block.body;  // next blocks go inside it
    changed();
  }

  function removeBlock(list, index) {
    if (running) stop();
    list.splice(index, 1);
    activeList = program;
    changed();
  }

  function changed() {
    save();
    renderProgram();
  }

  function renderPalette() {
    var box = el('palette');
    box.innerHTML = '';
    level.blocks.forEach(function (type) {
      var b = document.createElement('button');
      b.className = 'block ' + type;
      b.textContent = BLOCK_INFO[type].label;
      b.onclick = function () { addBlock(type); };
      box.appendChild(b);
    });
  }

  function renderList(list, box) {
    box.classList.toggle('active', list === activeList);
    box.onclick = function (e) {
      if (e.target !== box && !e.target.classList.contains('here')) return;
      activeList = list;
      renderProgram();
    };
    list.forEach(function (block, index) {
      var row = document.createElement('div');
      row.className = 'block ' + block.type;
      row.dataset.id = block.id;
      var label = document.createElement('span');
      label.textContent = BLOCK_INFO[block.type].label;
      row.appendChild(label);
      if (block.type === 'repeat') {
        row.appendChild(smallButton('-', function () { block.times = Math.max(2, block.times - 1); changed(); }));
        var n = document.createElement('b');
        n.textContent = block.times;
        row.appendChild(n);
        row.appendChild(smallButton('+', function () { block.times = Math.min(9, block.times + 1); changed(); }));
        var times = document.createElement('span');
        times.textContent = 'times';
        row.appendChild(times);
      }
      row.appendChild(smallButton('x', function () { removeBlock(list, index); }, 'remove'));
      if (block.type === 'repeat') {
        var inner = document.createElement('div');
        inner.className = 'list inner';
        renderList(block.body, inner);
        row.appendChild(inner);
      }
      box.appendChild(row);
    });
    if (list === activeList) {
      var here = document.createElement('div');
      here.className = 'here';
      here.textContent = 'next block goes here';
      box.appendChild(here);
    } else {
      var other = document.createElement('div');
      other.className = 'here quiet';
      other.textContent = list === program ? 'click here to add at the bottom' : 'click here to add inside';
      box.appendChild(other);
    }
  }

  function smallButton(text, onclick, extra) {
    var b = document.createElement('button');
    b.className = 'small ' + (extra || '');
    b.textContent = text;
    b.onclick = function (e) { e.stopPropagation(); onclick(); };
    return b;
  }

  function renderProgram() {
    var box = el('program');
    box.innerHTML = '';
    renderList(program, box);
    var n = countBlocks(program);
    var count = el('count');
    count.textContent = level.maxBlocks ? 'Blocks: ' + n + ' of ' + level.maxBlocks : 'Blocks: ' + n;
    count.classList.toggle('over', !!level.maxBlocks && n > level.maxBlocks);
    el('code').textContent = toCode(program).join('\n') || '// your code shows up here';
  }

  function renderLevels() {
    var box = el('levels');
    box.innerHTML = '';
    LEVELS.forEach(function (lv, i) {
      var b = document.createElement('button');
      b.className = 'level' + (i === levelIndex ? ' current' : '') + (done[i] ? ' done' : '');
      b.textContent = lv.free ? 'Free play' : String(i + 1);
      b.title = lv.name;
      b.onclick = function () { openLevel(i); };
      box.appendChild(b);
    });
  }

  function openLevel(i) {
    runToken++;
    running = false;
    levelIndex = i;
    level = LEVELS[i];
    program = saved[i] || [];
    giveIds(program);
    activeList = program;
    el('win').hidden = true;
    el('title').textContent = (level.free ? '' : 'Level ' + (i + 1) + ': ') + level.name;
    say(level.hint);
    renderLevels();
    renderPalette();
    renderProgram();
    resetView();
    try { localStorage.setItem('dragoncode.level', String(i)); } catch (e) { /* fine */ }
  }

  el('go').onclick = go;
  el('reset').onclick = stop;
  el('clear').onclick = function () {
    if (running) stop();
    program = [];
    activeList = program;
    changed();
    resetView();
    say(level.hint);
  };
  el('next').onclick = function () { openLevel(levelIndex + 1); };

  var startAt = Number(load('dragoncode.level', 0)) || 0;
  openLevel(startAt < LEVELS.length ? startAt : 0);
})();
