// Dragon Code: a coding game. Snap blocks together to tell your character what to do.

// ---- Things you can change ----
var DRAGON_COLOR = 'limegreen';   // the colour of the dragon
var STEP_TIME = 400;              // how long one step takes (smaller = faster)

// ---- The characters ----
var HEROES = [
  { name: 'dragon', goal: 'treasure', zap: 'Fire!',    zapCode: 'breatheFire();' },
  { name: 'robot',  goal: 'battery',  zap: 'Laser!',   zapCode: 'fireLaser();' },
  { name: 'cat',    goal: 'fish',     zap: 'Scratch!', zapCode: 'scratch();' },
  { name: 'bee',    goal: 'flower',   zap: 'Buzz!',    zapCode: 'buzz();' }
];

// ---- The first levels ----
// Each map is a picture made of letters:
//   D start   T goal   * gem   # rock   I ice   ~ lava   . grass
// facing: 0 up, 1 right, 2 down, 3 left.   hero: 0 dragon, 1 robot, 2 cat, 3 bee
// After these levels the game makes up new ones by itself, for ever.
var LEVELS = [
  { name: 'First steps', facing: 1, hero: 0, blocks: ['move'],
    hint: 'Click a block, or drag it into Your code. Then press Go!',
    map: ['........',
          '........',
          '.D..T...',
          '........',
          '........',
          '........'] },
  { name: 'Turn the corner', facing: 1, hero: 0, blocks: ['move', 'left', 'right'],
    hint: 'Something is in the way. Can the dragon turn?',
    map: ['........',
          '.D..#...',
          '....#...',
          '.#..T...',
          '........',
          '........'] },
  { name: 'Gem hunt', facing: 1, hero: 0, blocks: ['move', 'left', 'right'],
    hint: 'What should you pick up before the treasure?',
    map: ['........',
          '.D.*....',
          '........',
          '...*..T.',
          '........',
          '........'] },
  { name: 'Do it again', facing: 1, hero: 2, blocks: ['move', 'repeat'], maxBlocks: 2,
    hint: 'Is there a block that does things again and again?',
    map: ['........',
          '........',
          'D*.*.*.T',
          '........',
          '........',
          '........'] },
  { name: 'Stairs', facing: 1, hero: 3, blocks: ['move', 'left', 'right', 'repeat'], maxBlocks: 5,
    hint: 'Look for a pattern that happens over and over.',
    map: ['........',
          '....T...',
          '...*.#..',
          '..*.#...',
          '.D.#....',
          '........'] },
  { name: 'Ice wall', facing: 1, hero: 0, blocks: ['move', 'fire'],
    hint: 'Walking will not get through ice. What else can a dragon do?',
    map: ['........',
          '...###..',
          '.D.I*IT.',
          '...###..',
          '........',
          '........'] },
  { name: 'Round the pond', facing: 1, hero: 1, blocks: ['move', 'left', 'right', 'repeat'], maxBlocks: 5,
    hint: 'Look at the sides of the pond. Are they the same?',
    map: ['........',
          '..T..*..',
          '...##...',
          '...##...',
          '..D..*..',
          '........'] },
  { name: 'Big quest', facing: 1, hero: 0, blocks: ['move', 'fire', 'repeat'], maxBlocks: 6,
    hint: 'Can you spot the bit that happens again and again?',
    map: ['........',
          '########',
          'DI*I*I*T',
          '########',
          '........',
          '........'] },
  { name: 'Hot lava', facing: 1, hero: 2, blocks: ['move', 'left', 'right'],
    hint: 'Lava is hot! Is there a safe way to go?',
    map: ['........',
          '........',
          '.D.~.T..',
          '...~....',
          '........',
          '........'] },
  { name: 'Jump', facing: 1, hero: 1, blocks: ['move', 'jump'],
    hint: 'There is a new block. Try it and see what it does!',
    map: ['........',
          '........',
          'D.~*~.~T',
          '........',
          '........',
          '........'] }
];

var FREE_BLOCKS = ['move', 'back', 'left', 'right', 'around', 'jump', 'spin', 'home',
                   'color', 'penup', 'pendown', 'thick', 'thin', 'wipe',
                   'say', 'big', 'small', 'hero', 'stamp', 'repeat'];
var FREE_PLAY = { name: 'Free play', facing: 0, hero: 0, free: true, blocks: FREE_BLOCKS,
  hint: 'No rules here! Your character paints as it walks. Make anything you like.',
  map: ['........',
        '........',
        '........',
        '...D....',
        '........',
        '........'] };

var BLOCK_INFO = {
  move:    { label: 'Move',           code: 'move();',          group: 'motion' },
  back:    { label: 'Move back',      code: 'moveBack();',      group: 'motion' },
  jump:    { label: 'Jump',           code: 'jump();',          group: 'motion' },
  home:    { label: 'Go home',        code: 'goHome();',        group: 'motion' },
  left:    { label: 'Turn left',      code: 'turnLeft();',      group: 'turn' },
  right:   { label: 'Turn right',     code: 'turnRight();',     group: 'turn' },
  around:  { label: 'Turn around',    code: 'turnAround();',    group: 'turn' },
  spin:    { label: 'Spin',           code: 'spin();',          group: 'turn' },
  fire:    { label: 'Fire!',          code: 'breatheFire();',   group: 'zap' },
  color:   { label: 'Next colour',    code: 'nextColour();',    group: 'pen' },
  penup:   { label: 'Pen up',         code: 'penUp();',         group: 'pen' },
  pendown: { label: 'Pen down',       code: 'penDown();',       group: 'pen' },
  thick:   { label: 'Thick pen',      code: 'thickPen();',      group: 'pen' },
  thin:    { label: 'Thin pen',       code: 'thinPen();',       group: 'pen' },
  wipe:    { label: 'Wipe paint',     code: 'wipePaint();',     group: 'pen' },
  say:     { label: 'Say',            code: 'say',              group: 'looks' },
  big:     { label: 'Grow',           code: 'grow();',          group: 'looks' },
  small:   { label: 'Shrink',         code: 'shrink();',        group: 'looks' },
  hero:    { label: 'Next character', code: 'nextCharacter();', group: 'looks' },
  stamp:   { label: 'Stamp',          code: 'stamp();',         group: 'looks' },
  repeat:  { label: 'Repeat',         code: 'repeat',           group: 'control' },
  'if':    { label: 'If',             code: 'if',               group: 'control' }
};

var SAY_WORDS = ['Hi!', 'Roar!', 'Wow!', 'Yum!', 'Ha ha!', 'Wheee!'];
var IF_THINGS = ['lava', 'ice', 'rock', 'gem'];
var PAINT_COLORS = ['#ff5252', '#ffb300', '#ffee58', '#66bb6a', '#42a5f5', '#ab47bc'];
var MAX_STEPS = 300;
var DX = [0, 1, 0, -1];
var DY = [-1, 0, 1, 0];

// ---- The rules of the game (no drawing in here) ----

// Read a level map and find where everything is.
function readLevel(level) {
  var info = { w: level.map[0].length, h: level.map.length, x: 0, y: 0, dir: level.facing,
               rocks: {}, ice: {}, gems: {}, lava: {}, treasure: null };
  for (var y = 0; y < info.h; y++) {
    for (var x = 0; x < info.w; x++) {
      var c = level.map[y][x];
      var key = x + ',' + y;
      if (c === 'D') { info.x = x; info.y = y; }
      if (c === '#') info.rocks[key] = true;
      if (c === 'I') info.ice[key] = true;
      if (c === '*') info.gems[key] = true;
      if (c === '~') info.lava[key] = true;
      if (c === 'T') info.treasure = key;
    }
  }
  return info;
}

function hasInside(block) { return block.type === 'repeat' || block.type === 'if'; }

function countBlocks(list) {
  var n = 0;
  for (var i = 0; i < list.length; i++) {
    n += 1;
    if (hasInside(list[i])) n += countBlocks(list[i].body);
  }
  return n;
}

// Work out everything the character does. Gives back a list of steps and how it ended.
function simulate(level, program) {
  var s = readLevel(level);
  var home = { x: s.x, y: s.y, dir: s.dir };
  var look = { color: 0, pen: true, width: 10, size: 1, hero: level.hero || 0 };
  var steps = [];
  var stopped = null;
  var forever = 0;

  function what(x, y) {
    var key = x + ',' + y;
    if (x < 0 || y < 0 || x >= s.w || y >= s.h) return 'edge';
    if (s.rocks[key]) return 'rock';
    if (s.ice[key]) return 'ice';
    if (s.lava[key]) return 'lava';
    if (s.gems[key]) return 'gem';
    return 'grass';
  }
  function solid(thing) { return thing === 'edge' || thing === 'rock' || thing === 'ice'; }
  function land(step, x, y) {
    var key = x + ',' + y;
    s.x = x; s.y = y;
    if (s.lava[key]) { step.kind = 'ouch'; stopped = 'ouch'; }
    if (s.gems[key]) { delete s.gems[key]; step.gem = key; }
    if (forever && key === s.treasure && !stopped) stopped = 'goal';
  }

  function runList(list) {
    for (var i = 0; i < list.length && !stopped; i++) {
      var b = list[i];
      var ax = s.x + DX[s.dir], ay = s.y + DY[s.dir];
      if (b.type === 'repeat' && b.times === 'forever') {
        // Forever stops at the goal, or when nothing happens, or when the steps run out.
        forever++;
        for (var before = -1; !stopped && steps.length > before && steps.length < MAX_STEPS;) {
          before = steps.length;
          runList(b.body);
        }
        forever--;
        if (!stopped && steps.length >= MAX_STEPS) stopped = 'tired';
        continue;
      }
      if (b.type === 'repeat') {
        for (var t = 0; t < b.times && !stopped; t++) runList(b.body);
        continue;
      }
      if (b.type === 'if') {
        if (what(ax, ay) === IF_THINGS[b.thing || 0]) runList(b.body);
        continue;
      }
      if (steps.length >= MAX_STEPS) { stopped = 'tired'; return; }
      var step = { id: b.id, kind: b.type };
      var ahead = what(ax, ay);
      if (b.type === 'move' || b.type === 'back') {
        var sign = b.type === 'move' ? 1 : -1;
        var tx = s.x + DX[s.dir] * sign, ty = s.y + DY[s.dir] * sign;
        var there = what(tx, ty);
        if (solid(there)) { step.kind = 'bonk'; step.what = there; if (!level.free) stopped = 'bonk'; }
        else { step.kind = 'move'; land(step, tx, ty); }
      } else if (b.type === 'jump') {
        var far = what(ax + DX[s.dir], ay + DY[s.dir]);
        if (solid(ahead) || solid(far)) {
          step.kind = 'bonk'; step.what = solid(ahead) ? ahead : far;
          if (!level.free) stopped = 'bonk';
        } else {
          land(step, ax + DX[s.dir], ay + DY[s.dir]);
        }
      } else if (b.type === 'left') { s.dir = (s.dir + 3) % 4; step.turn = -90; }
      else if (b.type === 'right') { s.dir = (s.dir + 1) % 4; step.turn = 90; }
      else if (b.type === 'around') { s.dir = (s.dir + 2) % 4; step.turn = 180; }
      else if (b.type === 'spin') { step.turn = 360; }
      else if (b.type === 'fire') {
        step.at = ahead === 'edge' ? null : ax + ',' + ay;
        if (ahead === 'ice') { delete s.ice[ax + ',' + ay]; step.melt = ax + ',' + ay; }
      }
      else if (b.type === 'home') { s.x = home.x; s.y = home.y; s.dir = home.dir; }
      else if (b.type === 'color') look.color = (look.color + 1) % PAINT_COLORS.length;
      else if (b.type === 'penup') look.pen = false;
      else if (b.type === 'pendown') look.pen = true;
      else if (b.type === 'thick') look.width = Math.min(34, look.width + 8);
      else if (b.type === 'thin') look.width = Math.max(2, look.width - 8);
      else if (b.type === 'big') look.size = Math.min(2.5, look.size + 0.5);
      else if (b.type === 'small') look.size = Math.max(0.5, look.size - 0.5);
      else if (b.type === 'hero') look.hero = (look.hero + 1) % HEROES.length;
      else if (b.type === 'say') step.text = SAY_WORDS[b.word || 0];
      step.x = s.x; step.y = s.y; step.dir = s.dir;
      step.color = look.color; step.pen = look.pen; step.width = look.width;
      step.size = look.size; step.hero = look.hero;
      steps.push(step);
    }
  }
  runList(program);

  var gemsLeft = Object.keys(s.gems).length;
  var result;
  if (level.free) result = 'free';
  else if (stopped && stopped !== 'goal') result = stopped;
  else if (countBlocks(program) === 0) result = 'empty';
  else if (level.maxBlocks && countBlocks(program) > level.maxBlocks) result = 'toomany';
  else if (s.x + ',' + s.y !== s.treasure) result = 'notyet';
  else if (gemsLeft > 0) result = 'gems';
  else result = 'win';
  return { steps: steps, result: result, bonk: stopped === 'bonk' ? steps[steps.length - 1].what : null };
}

// Turn the blocks into real code words.
function toCode(list, indent, hero) {
  indent = indent || '';
  var lines = [];
  for (var i = 0; i < list.length; i++) {
    var b = list[i];
    if (hasInside(b)) {
      var top = b.type === 'if' ? 'if (' + IF_THINGS[b.thing || 0] + 'Ahead()) {' :
        b.times === 'forever' ? 'forever {' : 'repeat (' + b.times + ') {';
      lines.push(indent + top);
      lines = lines.concat(toCode(b.body, indent + '  ', hero));
      lines.push(indent + '}');
    } else if (b.type === 'say') {
      lines.push(indent + 'say("' + SAY_WORDS[b.word || 0] + '");');
    } else if (b.type === 'fire') {
      lines.push(indent + HEROES[hero || 0].zapCode);
    } else {
      lines.push(indent + BLOCK_INFO[b.type].code);
    }
  }
  return lines;
}

// Turn typed code words back into blocks. Gives back the blocks, or a message about the mistake.
function parseCode(words, allowed) {
  var names = {};
  for (var type in BLOCK_INFO) names[BLOCK_INFO[type].code.replace('();', '').toLowerCase()] = type;
  for (var h = 0; h < HEROES.length; h++) names[HEROES[h].zapCode.replace('();', '').toLowerCase()] = 'fire';
  var program = [], stack = [program];
  var lines = words.split('\n');
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim().replace(/;$/, '').trim();
    var where = 'Line ' + (i + 1) + ': ';
    var block = null, m;
    if (!line || line.indexOf('//') === 0) continue;
    if (line === '}') {
      if (stack.length < 2) return { error: where + 'there is a } with nothing to close.' };
      stack.pop();
      continue;
    }
    if (/^forever\s*\{$/i.test(line)) {
      block = { type: 'repeat', times: 'forever', body: [] };
    } else if ((m = /^repeat\s*\(?\s*(\d+)\s*\)?\s*\{$/i.exec(line))) {
      block = { type: 'repeat', times: Math.max(2, Math.min(9, Number(m[1]))), body: [] };
    } else if ((m = /^if\s*\(\s*(\w+)ahead\s*\(\s*\)\s*\)\s*\{$/i.exec(line))) {
      var thing = IF_THINGS.indexOf(m[1].toLowerCase());
      if (thing < 0) return { error: where + 'I can only check for: ' + IF_THINGS.join(', ') + '.' };
      block = { type: 'if', thing: thing, body: [] };
    } else if ((m = /^say\s*\(\s*["'](.*)["']\s*\)$/i.exec(line))) {
      var word = SAY_WORDS.indexOf(m[1]);
      if (word < 0) return { error: where + 'I can only say: ' + SAY_WORDS.join('  ') };
      block = { type: 'say', word: word };
    } else if ((m = /^(\w+)\s*\(\s*\)$/.exec(line)) && names[m[1].toLowerCase()] &&
               !BLOCK_INFO[names[m[1].toLowerCase()]].code.match(/^(say|repeat|if)$/)) {
      block = { type: names[m[1].toLowerCase()] };
    } else {
      return { error: where + 'I do not know "' + lines[i].trim() + '". Check the spelling!' };
    }
    if (allowed && allowed.indexOf(block.type) < 0) {
      return { error: where + 'you cannot use ' + BLOCK_INFO[block.type].label + ' here.' };
    }
    stack[stack.length - 1].push(block);
    if (block.body) stack.push(block.body);
  }
  if (stack.length > 1) return { error: 'A { is missing its } at the end.' };
  return { program: program };
}

// ---- Making new levels for ever ----

// A dice that rolls the same way every time for the same level number.
function makeDice(seed) {
  var a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Walk a random path, then build the level around it. So it can always be solved.
function tryMakeLevel(n, attempt) {
  var roll = makeDice(n * 7919 + attempt * 104729 + 17);
  var W = 8, H = 6;
  var grid = [];
  for (var gy = 0; gy < H; gy++) { grid.push([]); for (var gx = 0; gx < W; gx++) grid[gy].push('.'); }
  var x = Math.floor(roll() * W), y = Math.floor(roll() * H), dir = Math.floor(roll() * 4);
  var facing = dir;
  var used = {};
  used[x + ',' + y] = true;
  grid[y][x] = 'D';
  var wanted = 5 + Math.min(10, Math.floor((n - LEVELS.length) / 2)) + Math.floor(roll() * 3);
  var solution = [], moves = 0, sinceTurn = 0, fails = 0, guard = 0;
  var path = [], hasLava = false, hasIce = false;

  function free(cx, cy) { return cx >= 0 && cy >= 0 && cx < W && cy < H && !used[cx + ',' + cy]; }
  function turn() {
    var left = roll() < 0.5;
    dir = (dir + (left ? 3 : 1)) % 4;
    solution.push({ type: left ? 'left' : 'right' });
    sinceTurn = 0;
  }

  while (moves < wanted && fails < 8 && guard++ < 200) {
    var p = roll();
    var ax = x + DX[dir], ay = y + DY[dir], bx = ax + DX[dir], by = ay + DY[dir];
    if (sinceTurn > 0 && p < 0.28) { turn(); continue; }
    if (p < 0.46 && free(ax, ay) && free(bx, by)) {
      grid[ay][ax] = '~'; used[ax + ',' + ay] = true; used[bx + ',' + by] = true;
      solution.push({ type: 'jump' });
      x = bx; y = by; hasLava = true;
    } else if (p < 0.6 && free(ax, ay)) {
      grid[ay][ax] = 'I'; used[ax + ',' + ay] = true;
      solution.push({ type: 'fire' }, { type: 'move' });
      x = ax; y = ay; hasIce = true;
    } else if (free(ax, ay)) {
      used[ax + ',' + ay] = true;
      solution.push({ type: 'move' });
      x = ax; y = ay;
      path.push([x, y]);
    } else { fails++; turn(); continue; }
    moves++; sinceTurn++;
  }
  if (moves < 4) return null;
  if (grid[y][x] !== '.' && path.length) path.pop();
  grid[y][x] = 'T';
  for (var i = 0; i < path.length; i++) {
    var c = path[i];
    if (grid[c[1]][c[0]] === '.' && roll() < 0.3) grid[c[1]][c[0]] = '*';
  }
  for (gy = 0; gy < H; gy++) {
    for (gx = 0; gx < W; gx++) {
      if (used[gx + ',' + gy]) continue;
      var q = roll();
      if (q < 0.12) grid[gy][gx] = '#';
      else if (q < 0.24) { grid[gy][gx] = '~'; hasLava = true; }
    }
  }
  var hero = n % HEROES.length;
  var blocks = ['move', 'back', 'left', 'right', 'around'];
  if (hasLava) blocks.push('jump');
  if (hasIce) blocks.push('fire');
  blocks.push('repeat', 'if');
  var hint = 'Trace the path with your finger first. Then build it bit by bit.';
  for (i = 0; i < solution.length; i++) solution[i].id = i + 1;
  var level = { name: 'Puzzle ' + (n + 1), facing: facing, hero: hero, blocks: blocks, hint: hint,
                map: grid.map(function (row) { return row.join(''); }), solution: solution, made: true };
  return simulate(level, solution).result === 'win' ? level : null;
}

var madeLevels = {};
function getLevel(n) {
  if (n < LEVELS.length) return LEVELS[n];
  if (madeLevels[n]) return madeLevels[n];
  var level = null;
  for (var attempt = 0; attempt < 200 && !level; attempt++) level = tryMakeLevel(n, attempt);
  madeLevels[n] = level;
  return level;
}

if (typeof module !== 'undefined') {
  module.exports = { LEVELS: LEVELS, FREE_PLAY: FREE_PLAY, getLevel: getLevel, simulate: simulate,
                     countBlocks: countBlocks, toCode: toCode, parseCode: parseCode };
}

// ---- The screen: drawing, buttons and clicks ----

if (typeof document !== 'undefined') (function () {
  var CELL = 64;
  var canvas = document.getElementById('stage');
  var ctx = canvas.getContext('2d');
  var el = function (id) { return document.getElementById(id); };

  var levelIndex = 0;      // a number, or 'free' for free play
  var level = LEVELS[0];
  var program = [];        // the list of blocks
  var activeList = program; // where a clicked block goes
  var nextId = 1;
  var runToken = 0;
  var running = false;
  var view = null;         // what is drawn right now
  var viewSteps = 0;       // how many steps the picture shows so far
  var instant = false;     // true = skip the animation
  var mode = 'blocks';     // free play mode: blocks, drive or type
  var driving = false;
  var done = load('dragoncode.done', {});
  var saved = load('dragoncode.programs', {});

  // Older saves kept free play in slot 8. Move it to its own slot.
  if (!load('dragoncode.version', 0)) {
    if (saved[8]) { saved.free = saved[8]; delete saved[8]; }
    delete done[8];
    if (load('dragoncode.level', 0) === 8) store('dragoncode.level', 'free');
    store('dragoncode.version', 2);
    store('dragoncode.programs', saved);
    store('dragoncode.done', done);
  }

  function load(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v === null ? fallback : v; } catch (e) { return fallback; }
  }
  function store(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* saving is a bonus */ }
  }
  function save() {
    saved[levelIndex] = program;
    store('dragoncode.programs', saved);
    store('dragoncode.done', done);
  }
  function giveIds(list) {
    for (var i = 0; i < list.length; i++) {
      list[i].id = nextId++;
      if (hasInside(list[i])) giveIds(list[i].body);
    }
  }
  function hero() { return HEROES[level.hero || 0]; }
  function labelFor(type) { return type === 'fire' ? hero().zap : BLOCK_INFO[type].label; }

  // -- drawing --

  function resetView() {
    var s = readLevel(level);
    view = { x: s.x, y: s.y, angle: s.dir * 90, rocks: s.rocks, ice: s.ice, gems: s.gems, lava: s.lava,
             treasure: s.treasure, trail: [], stamps: [], flame: null, shake: 0, hop: 0, bubble: null,
             size: 1, hero: level.hero || 0, confetti: [] };
    canvas.width = s.w * CELL;
    canvas.height = s.h * CELL;
    viewSteps = 0;
    draw();
  }

  function cellXY(key) { var p = key.split(','); return [p[0] * CELL, p[1] * CELL]; }
  function blob(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  function shape(color, points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (var i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath(); ctx.fill();
  }

  function draw() {
    var w = canvas.width, h = canvas.height, k, p, i;
    for (var y = 0; y < h / CELL; y++) {
      for (var x = 0; x < w / CELL; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#8bd35f' : '#7cc653';
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    }
    ctx.lineCap = 'round';
    for (i = 0; i < view.trail.length; i++) {
      var t = view.trail[i];
      ctx.strokeStyle = PAINT_COLORS[t.color];
      ctx.lineWidth = t.width;
      ctx.beginPath();
      ctx.moveTo((t.x1 + 0.5) * CELL, (t.y1 + 0.5) * CELL);
      ctx.lineTo((t.x2 + 0.5) * CELL, (t.y2 + 0.5) * CELL);
      ctx.stroke();
    }
    for (k in view.lava) { p = cellXY(k); drawLava(p[0], p[1]); }
    for (k in view.rocks) { p = cellXY(k); drawRock(p[0], p[1]); }
    for (k in view.ice) { p = cellXY(k); drawIce(p[0], p[1]); }
    for (k in view.gems) { p = cellXY(k); drawGem(p[0], p[1]); }
    if (view.treasure) { p = cellXY(view.treasure); GOALS[hero().goal](p[0], p[1]); }
    for (i = 0; i < view.stamps.length; i++) {
      var st = view.stamps[i];
      drawHero(st.hero, (st.x + 0.5) * CELL, (st.y + 0.5) * CELL, st.angle, st.size);
    }
    if (view.flame) { p = cellXY(view.flame.at); drawFlame(p[0], p[1], view.flame.size); }
    var hx = (view.x + 0.5) * CELL + view.shake, hy = (view.y + 0.5) * CELL;
    drawHero(view.hero, hx, hy, view.angle, view.size * (1 + view.hop * 0.5));
    if (view.bubble) drawBubble(hx, hy - 34 * view.size, view.bubble);
    for (i = 0; i < view.confetti.length; i++) {
      ctx.fillStyle = view.confetti[i].color;
      ctx.fillRect(view.confetti[i].x, view.confetti[i].y, 8, 8);
    }
  }

  function drawRock(x, y) {
    blob(x + 32, y + 36, 26, 22, '#6d6d6d');
    blob(x + 26, y + 28, 12, 8, '#8f8f8f');
  }
  function drawLava(x, y) {
    blob(x + 32, y + 33, 28, 25, '#d8361a');
    blob(x + 32, y + 33, 20, 17, '#ff8a1f');
    blob(x + 24, y + 28, 5, 5, '#ffe66b');
    blob(x + 40, y + 38, 4, 4, '#ffe66b');
    blob(x + 36, y + 24, 3, 3, '#ffe66b');
  }
  function drawIce(x, y) {
    ctx.fillStyle = '#b9ecff';
    ctx.fillRect(x + 6, y + 6, 52, 52);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 16, y + 30); ctx.lineTo(x + 30, y + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 22, y + 44); ctx.lineTo(x + 44, y + 22); ctx.stroke();
  }
  function drawGem(x, y) {
    shape('#29d3ff', [x + 32, y + 14, x + 48, y + 30, x + 32, y + 50, x + 16, y + 30]);
    shape('#b5f1ff', [x + 32, y + 14, x + 40, y + 30, x + 32, y + 30]);
  }
  function drawFlame(x, y, size) {
    blob(x + 32, y + 32, 26 * size, 26 * size, '#ff7a1a');
    blob(x + 32, y + 32, 14 * size, 14 * size, '#ffe14a');
  }
  function drawBubble(x, y, text) {
    ctx.font = 'bold 18px sans-serif';
    var w = ctx.measureText(text).width + 20;
    var left = Math.max(4, Math.min(canvas.width - w - 4, x - w / 2));
    var top = Math.max(4, y - 34);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.roundRect(left, top, w, 30, 10); ctx.fill();
    shape('#fff', [x - 6, top + 29, x + 6, top + 29, x, top + 40]);
    ctx.fillStyle = '#222';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, left + 10, top + 16);
  }

  // What each character wants to reach.
  var GOALS = {
    treasure: function (x, y) {
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x + 10, y + 20, 44, 32);
      ctx.fillStyle = '#a8703a'; ctx.fillRect(x + 10, y + 14, 44, 14);
      ctx.fillStyle = '#ffd54a'; ctx.fillRect(x + 10, y + 26, 44, 5); ctx.fillRect(x + 28, y + 24, 8, 12);
    },
    battery: function (x, y) {
      ctx.fillStyle = '#333'; ctx.fillRect(x + 20, y + 14, 24, 40); ctx.fillRect(x + 27, y + 8, 10, 8);
      ctx.fillStyle = '#4be06a'; ctx.fillRect(x + 23, y + 26, 18, 25);
      shape('#ffe14a', [x + 34, y + 28, x + 27, y + 40, x + 32, y + 40, x + 30, y + 49, x + 38, y + 36, x + 33, y + 36]);
    },
    fish: function (x, y) {
      shape('#2f8fe8', [x + 44, y + 32, x + 56, y + 22, x + 56, y + 42]);
      blob(x + 30, y + 32, 19, 12, '#4aa8ff');
      blob(x + 20, y + 29, 3, 3, '#fff');
      blob(x + 20, y + 29, 1.5, 1.5, '#111');
    },
    flower: function (x, y) {
      for (var i = 0; i < 6; i++) {
        var a = i * Math.PI / 3;
        blob(x + 32 + Math.cos(a) * 14, y + 32 + Math.sin(a) * 14, 9, 9, '#ff6fb1');
      }
      blob(x + 32, y + 32, 9, 9, '#ffd54a');
    }
  };

  // How each character looks, seen from above, facing up.
  var HERO_ART = [
    function dragon() {
      shape('#2e7d32', [-8, -6, -30, 6, -8, 12]);
      shape('#2e7d32', [8, -6, 30, 6, 8, 12]);
      shape(DRAGON_COLOR, [-7, 12, 0, 30, 7, 12]);
      blob(0, 2, 13, 17, DRAGON_COLOR);
      blob(0, -17, 11, 11, DRAGON_COLOR);
      for (var i = 0; i < 3; i++) shape('#ffd54a', [-4, i * 8 - 2, 0, i * 8 - 8, 4, i * 8 - 2]);
      eyes(-5, 5, -20, 4);
    },
    function robot() {
      ctx.fillStyle = '#555'; ctx.fillRect(-24, -6, 8, 26); ctx.fillRect(16, -6, 8, 26);
      ctx.fillStyle = '#b8c2cc'; ctx.fillRect(-16, -8, 32, 32);
      ctx.fillStyle = '#dfe6ee'; ctx.fillRect(-12, -26, 24, 18);
      ctx.fillStyle = '#ff5252'; ctx.fillRect(-2, -32, 4, 6);
      blob(0, -33, 4, 4, '#ff5252');
      blob(-5, -18, 4, 4, '#18c8ff'); blob(5, -18, 4, 4, '#18c8ff');
      ctx.fillStyle = '#ffd54a'; ctx.fillRect(-8, 2, 16, 10);
    },
    function cat() {
      ctx.strokeStyle = '#e08a2c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(14, 30, 6, 34); ctx.stroke();
      blob(0, 4, 13, 17, '#f59c3c');
      shape('#f59c3c', [-12, -20, -10, -32, -3, -25]);
      shape('#f59c3c', [12, -20, 10, -32, 3, -25]);
      blob(0, -16, 12, 11, '#f59c3c');
      ctx.fillStyle = '#c9731c'; ctx.fillRect(-9, 0, 18, 3); ctx.fillRect(-9, 8, 18, 3);
      eyes(-5, 5, -19, 3.5);
      blob(0, -26, 2, 1.5, '#ff8fa3');
    },
    function bee() {
      blob(-16, 0, 13, 8, 'rgba(255,255,255,.85)');
      blob(16, 0, 13, 8, 'rgba(255,255,255,.85)');
      blob(0, 4, 12, 18, '#ffd21f');
      ctx.fillStyle = '#222'; ctx.fillRect(-11, -2, 22, 5); ctx.fillRect(-11, 8, 22, 5);
      shape('#222', [-3, 20, 0, 28, 3, 20]);
      blob(0, -16, 10, 10, '#ffd21f');
      eyes(-4, 4, -19, 3.5);
    }
  ];
  function eyes(x1, x2, y, r) {
    blob(x1, y, r, r, '#fff'); blob(x2, y, r, r, '#fff');
    blob(x1, y - 1, r / 2, r / 2, '#111'); blob(x2, y - 1, r / 2, r / 2, '#111');
  }
  function drawHero(which, cx, cy, angle, size) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle * Math.PI / 180);
    ctx.scale(size, size);
    HERO_ART[which]();
    ctx.restore();
  }

  // Change something smoothly over time, then carry on.
  function tween(ms, onFrame) {
    if (instant) { onFrame(1); return Promise.resolve(); }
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
    var fromX = view.x, fromY = view.y, fromA = view.angle, fromSize = view.size;
    view.bubble = null;
    view.hero = step.hero;
    if (step.kind === 'move' || step.kind === 'jump' || step.kind === 'ouch') {
      var seg = null;
      if (level.free && step.pen && step.kind === 'move') {
        seg = { x1: fromX, y1: fromY, x2: fromX, y2: fromY, color: step.color, width: step.width };
        view.trail.push(seg);
      }
      var far = Math.abs(step.x - fromX) + Math.abs(step.y - fromY) > 1;
      return tween(STEP_TIME * (far ? 1.4 : 1), function (t) {
        view.x = fromX + (step.x - fromX) * t;
        view.y = fromY + (step.y - fromY) * t;
        view.hop = far ? Math.sin(t * Math.PI) : 0;
        if (seg) { seg.x2 = view.x; seg.y2 = view.y; }
        if (t === 1 && step.gem) delete view.gems[step.gem];
        if (t === 1 && step.kind === 'ouch') view.size = 0.6;
      });
    }
    if (step.turn) {
      return tween(STEP_TIME * (step.turn === 360 ? 1.5 : 0.7), function (t) {
        view.angle = fromA + step.turn * t;
        if (t === 1 && step.turn === 360) view.angle = fromA;
      });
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
    if (step.kind === 'home') { view.x = step.x; view.y = step.y; view.angle = step.dir * 90; }
    if (step.kind === 'wipe') { view.trail = []; view.stamps = []; }
    if (step.kind === 'stamp') view.stamps.push({ x: view.x, y: view.y, angle: view.angle, hero: view.hero, size: view.size });
    if (step.kind === 'say') {
      view.bubble = step.text;
      return tween(STEP_TIME * 1.5, function () {});
    }
    return tween(STEP_TIME * 0.5, function (t) { view.size = fromSize + (step.size - fromSize) * t; });
  }

  function highlight(id) {
    var old = document.querySelector('.block.now');
    if (old) old.classList.remove('now');
    var b = id && document.querySelector('.block[data-id="' + id + '"]');
    if (b) b.classList.add('now');
  }

  var MESSAGES = {
    empty: 'Add some blocks first. Click one or drag it across!',
    toomany: 'That works, but you used too many blocks. Try a Repeat!',
    notyet: 'Not there yet. Change your blocks and try again!',
    gems: 'So close! Grab all the gems first.',
    tired: 'Phew! That was a LOT of steps. Time for a rest.',
    ouch: 'Ouch! Hot lava! Go round it or jump over it.',
    free: 'Nice! Add more blocks and press Go again.'
  };
  var BONKS = {
    rock: 'Bonk! A rock is in the way.',
    ice: 'Brrr! Ice is in the way. Can you break it?',
    edge: 'Whoa! That is the edge of the map.'
  };

  async function go() {
    var mine = ++runToken;
    running = true;
    el('win').hidden = true;
    resetView();
    var out = simulate(level, program);
    say('The ' + hero().name + ' is following your code...');
    for (var i = 0; i < out.steps.length; i++) {
      highlight(out.steps[i].id);
      await playStep(out.steps[i]);
      if (mine !== runToken) return;
      viewSteps = i + 1;
    }
    highlight(null);
    running = false;
    if (out.result === 'win') {
      done[levelIndex] = true;
      save();
      renderLevels();
      el('win').hidden = false;
      say('You did it! The ' + hero().goal + ' is yours!');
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
  function sayGoal() {
    say(level.free ? level.hint : 'Get the ' + hero().name + ' to the ' + hero().goal + '!' +
      (levelIndex === 0 ? ' ' + level.hint : ''));
  }

  // -- building the program with blocks --

  function newBlock(type) {
    var block = { type: type, id: nextId++ };
    if (type === 'repeat') { block.times = 3; block.body = []; }
    if (type === 'if') { block.thing = 0; block.body = []; }
    if (type === 'say') block.word = 0;
    return block;
  }

  function addBlock(type) {
    if (running) stop();
    var block = newBlock(type);
    activeList.push(block);
    if (hasInside(block)) activeList = block.body;  // next blocks go inside it
    changed();
  }

  function changed() {
    save();
    renderProgram();
  }

  function blockClass(type) { return 'block ' + type + ' g-' + BLOCK_INFO[type].group; }

  function renderPalette() {
    var box = el('palette');
    box.innerHTML = '';
    box.classList.toggle('lots', level.blocks.length > 9);
    level.blocks.forEach(function (type) {
      var b = document.createElement('button');
      b.className = blockClass(type);
      b.textContent = labelFor(type);
      b.onclick = function () { if (!justDragged) addBlock(type); };
      b.onpointerdown = function (e) { watchDrag(e, b, { type: type }); };
      box.appendChild(b);
    });
  }

  function renderList(list, box) {
    box.blockList = list;
    box.classList.toggle('active', list === activeList);
    box.onclick = function (e) {
      if (e.target !== box && !e.target.classList.contains('here')) return;
      activeList = list;
      renderProgram();
    };
    list.forEach(function (block, index) {
      var row = document.createElement('div');
      row.className = blockClass(block.type);
      row.dataset.id = block.id;
      row.onpointerdown = function (e) { e.stopPropagation(); watchDrag(e, row, { list: list, index: index, block: block }); };
      var label = document.createElement('span');
      label.textContent = labelFor(block.type);
      row.appendChild(label);
      if (block.type === 'repeat') {
        var isForever = block.times === 'forever';
        row.appendChild(smallButton('-', function () { block.times = isForever ? 9 : Math.max(2, block.times - 1); changed(); }));
        var n = document.createElement('b');
        n.textContent = isForever ? 'for ever' : block.times;
        row.appendChild(n);
        row.appendChild(smallButton('+', function () { block.times = block.times >= 9 ? 'forever' : block.times + 1; changed(); }));
        if (!isForever) row.appendChild(text('times'));
      }
      if (block.type === 'if') {
        row.appendChild(smallButton(IF_THINGS[block.thing], function () {
          block.thing = (block.thing + 1) % IF_THINGS.length; changed();
        }, 'wide'));
        row.appendChild(text('ahead'));
      }
      if (block.type === 'say') {
        row.appendChild(smallButton(SAY_WORDS[block.word], function () {
          block.word = (block.word + 1) % SAY_WORDS.length; changed();
        }, 'wide'));
      }
      row.appendChild(smallButton('x', function () {
        if (running) stop();
        list.splice(index, 1);
        activeList = program;
        changed();
      }, 'remove'));
      if (hasInside(block)) {
        var inner = document.createElement('div');
        inner.className = 'list inner';
        renderList(block.body, inner);
        row.appendChild(inner);
      }
      box.appendChild(row);
    });
    var here = document.createElement('div');
    here.className = 'here' + (list === activeList ? '' : ' quiet');
    here.textContent = list === activeList ? 'next block goes here' :
      (list === program ? 'click here to add at the bottom' : 'click here to add inside');
    box.appendChild(here);
  }

  function text(words) {
    var s = document.createElement('span');
    s.textContent = words;
    return s;
  }
  function smallButton(words, onclick, extra) {
    var b = document.createElement('button');
    b.className = 'mini ' + (extra || '');
    b.textContent = words;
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
    el('code').textContent = toCode(program, '', level.hero).join('\n') || '// your code shows up here';
  }

  // -- dragging blocks so they snap into place --

  var justDragged = false;
  var marker = document.createElement('div');
  marker.className = 'marker';

  function watchDrag(e, element, from) {
    if (e.target.closest('.mini') || e.button > 0) return;
    var startX = e.clientX, startY = e.clientY;
    var ghost = null, drop = null;

    function findDrop(x, y) {
      var under = document.elementFromPoint(x, y);
      var listEl = under && under.closest('.list');
      if (!listEl || (from.block && element.contains(listEl))) return null;
      var index = 0, before = null;
      for (var i = 0; i < listEl.children.length; i++) {
        var child = listEl.children[i];
        if (!child.classList.contains('block')) continue;
        var r = child.getBoundingClientRect();
        if (y > r.top + Math.min(r.height, 44) / 2) index++; else if (!before) before = child;
      }
      return { el: listEl, list: listEl.blockList, index: index, before: before };
    }
    function move(ev) {
      if (!ghost) {
        if (Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) < 8) return;
        if (running) stop();
        ghost = element.cloneNode(true);
        ghost.classList.add('ghost');
        ghost.style.width = element.offsetWidth + 'px';
        document.body.appendChild(ghost);
        if (from.block) element.classList.add('dragging');
      }
      ghost.style.left = (ev.clientX - 30) + 'px';
      ghost.style.top = (ev.clientY - 20) + 'px';
      drop = findDrop(ev.clientX, ev.clientY);
      if (drop) drop.el.insertBefore(marker, drop.before || drop.el.querySelector(':scope > .here'));
      else marker.remove();
    }
    function up() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      marker.remove();
      if (!ghost) return;
      ghost.remove();
      justDragged = true;
      setTimeout(function () { justDragged = false; }, 50);
      if (from.block) {
        from.list.splice(from.index, 1);
        if (drop && drop.list === from.list && from.index < drop.index) drop.index--;
      }
      if (drop) {
        drop.list.splice(drop.index, 0, from.block || newBlock(from.type));
        activeList = drop.list;
      } else {
        activeList = program;   // dragged out of the code: it is thrown away
      }
      changed();
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  // -- free play modes: blocks, drive, or type the code --

  function setMode(m) {
    mode = level.free ? m : 'blocks';
    if (level.free) store('dragoncode.mode', mode);
    el('modes').hidden = !level.free;
    ['blocks', 'drive', 'type'].forEach(function (name) {
      el('mode-' + name).classList.toggle('current', name === mode);
    });
    el('palette').hidden = mode !== 'blocks';
    el('drivePad').hidden = mode !== 'drive';
    el('typeBox').hidden = mode !== 'type';
    el('paletteCard').classList.toggle('wide', mode === 'type');
    el('paletteTitle').textContent = mode === 'drive' ? 'Drive' : mode === 'type' ? 'Type code' : 'Blocks';
    if (mode === 'type') el('typed').value = toCode(program, '', level.hero).join('\n');
    if (level.free) {
      say(mode === 'drive' ? 'Press the buttons or the arrow keys. Every move turns into a block!' :
          mode === 'type' ? 'Type code words, one on each line. Then press Make blocks.' : level.hint);
    }
  }
  ['blocks', 'drive', 'type'].forEach(function (name) {
    el('mode-' + name).onclick = function () { if (running) stop(); setMode(name); };
  });

  // Show the picture as it is at the end of the program, with no waiting.
  function jumpToEnd(steps) {
    instant = true;
    resetView();
    for (var i = 0; i < steps.length; i++) playStep(steps[i]);
    instant = false;
    viewSteps = steps.length;
    draw();
  }

  // Drive mode: do one thing right now, and remember it as a block.
  async function drive(type) {
    if (driving || mode !== 'drive') return;
    if (running) stop();
    driving = true;
    var before = simulate(level, program).steps;
    if (viewSteps !== before.length) jumpToEnd(before);
    program.push(newBlock(type));
    activeList = program;
    changed();
    var after = simulate(level, program).steps;
    for (var i = before.length; i < after.length; i++) await playStep(after[i]);
    viewSteps = after.length;
    driving = false;
  }
  Array.prototype.forEach.call(document.querySelectorAll('#drivePad button'), function (b) {
    b.onclick = function () { drive(b.dataset.block); };
  });
  var KEYS = { ArrowUp: 'move', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right', ' ': 'jump' };
  window.addEventListener('keydown', function (e) {
    if (mode !== 'drive' || !KEYS[e.key] || !el('welcome').hidden) return;
    e.preventDefault();
    drive(KEYS[e.key]);
  });

  // Type mode: read the typed words and turn them into blocks.
  el('makeBlocks').onclick = function () {
    if (running) stop();
    var out = parseCode(el('typed').value, level.blocks);
    if (out.error) { say(out.error); return; }
    program = out.program;
    giveIds(program);
    activeList = program;
    changed();
    go();
  };

  // -- picking levels --

  function renderLevels() {
    var box = el('levels');
    box.innerHTML = '';
    var here = levelIndex === 'free' ? load('dragoncode.puzzle', 0) : levelIndex;
    var first = Math.max(0, here - 4);
    function button(words, target, title) {
      var b = document.createElement('button');
      b.className = 'level' + (target === levelIndex ? ' current' : '') + (done[target] ? ' done' : '');
      b.textContent = words;
      b.title = title;
      b.onclick = function () { openLevel(target); };
      box.appendChild(b);
    }
    if (first > 0) button('<', first - 1, 'Earlier levels');
    for (var i = first; i < first + 10; i++) button(String(i + 1), i, getLevel(i).name);
    button('>', first + 10, 'More levels');
    button('Free play', 'free', 'Free play');
  }

  function openLevel(i) {
    runToken++;
    running = false;
    levelIndex = i;
    level = i === 'free' ? FREE_PLAY : getLevel(i);
    program = saved[i] || [];
    giveIds(program);
    activeList = program;
    el('win').hidden = true;
    el('title').textContent = (level.free ? '' : 'Level ' + (i + 1) + ': ') + level.name;
    el('hint').hidden = !!level.free;
    sayGoal();
    store('dragoncode.level', i);
    if (i !== 'free') store('dragoncode.puzzle', i);
    renderLevels();
    renderPalette();
    renderProgram();
    resetView();
    setMode(load('dragoncode.mode', 'blocks'));
  }

  el('go').onclick = go;
  el('reset').onclick = stop;
  el('clear').onclick = function () {
    if (running) stop();
    program = [];
    activeList = program;
    changed();
    resetView();
    sayGoal();
    if (mode === 'type') el('typed').value = '';
  };
  el('hint').onclick = function () { say('Hint: ' + level.hint); };
  el('next').onclick = function () { openLevel(levelIndex + 1); };

  // -- welcome back: carry on, or start again --

  function hasSavedGame() {
    for (var k in done) return true;
    for (k in saved) if (saved[k] && saved[k].length) return true;
    return false;
  }
  el('carryOn').onclick = function () { el('welcome').hidden = true; };
  el('startAgain').onclick = function () { el('welcomeAsk').hidden = true; el('welcomeSure').hidden = false; };
  el('sureNo').onclick = function () { el('welcomeAsk').hidden = false; el('welcomeSure').hidden = true; };
  el('sureYes').onclick = function () {
    done = {};
    saved = {};
    store('dragoncode.done', done);
    store('dragoncode.programs', saved);
    store('dragoncode.puzzle', 0);
    el('welcome').hidden = true;
    openLevel(0);
  };

  var startAt = load('dragoncode.level', 0);
  openLevel(startAt === 'free' || (typeof startAt === 'number' && startAt >= 0) ? startAt : 0);
  if (hasSavedGame()) {
    var solved = Object.keys(done).length;
    el('welcomeText').textContent = 'You have finished ' + solved + (solved === 1 ? ' level' : ' levels') +
      ' so far. Your blocks are saved.';
    el('welcome').hidden = false;
  }
})();
