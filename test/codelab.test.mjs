// Checks that every Dragon Code level can be solved. Run: node test/codelab.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { LEVELS, FREE_PLAY, getLevel, simulate, countBlocks, toCode, parseCode } = require('../codelab.js');

let id = 1;
const b = (type) => ({ type, id: id++ });
const rep = (times, ...body) => ({ type: 'repeat', id: id++, times, body });
const M = () => b('move'), L = () => b('left'), R = () => b('right'), F = () => b('fire'), J = () => b('jump');

const solutions = {
  'First steps': [M(), M(), M()],
  'Turn the corner': [M(), M(), R(), M(), M(), L(), M()],
  'Gem hunt': [M(), M(), R(), M(), M(), L(), M(), M(), M()],
  'Do it again': [rep(7, M())],
  'Stairs': [rep(3, M(), L(), M(), R())],
  'Ice wall': [M(), F(), M(), M(), F(), M(), M()],
  'Round the pond': [rep(3, M(), M(), M(), L())],
  'Big quest': [rep(3, F(), M(), M()), M()],
  'Hot lava': [M(), L(), M(), R(), M(), M(), R(), M(), L(), M()],
  'Jump': [M(), J(), J(), J()],
};

for (const level of LEVELS) {
  assert.ok(level.map.every((row) => row.length === level.map[0].length), level.name + ': rows same length');
  const solution = solutions[level.name];
  assert.ok(solution, level.name + ': has a solution in this test');
  assert.equal(simulate(level, solution).result, 'win', level.name + ': solution wins');
  if (level.maxBlocks) assert.ok(countBlocks(solution) <= level.maxBlocks, level.name + ': fits the block limit');
  assert.equal(simulate(level, []).result, 'empty', level.name + ': empty program does not win');
}

// A few rule checks.
assert.equal(simulate(LEVELS[1], [M(), M(), M()]).bonk, 'rock');
assert.equal(simulate(LEVELS[5], [M(), M()]).bonk, 'ice');
assert.equal(simulate(LEVELS[2], [M(), M(), M(), M(), M(), R(), M(), M()]).result, 'gems');
assert.equal(simulate(LEVELS[3], [M(), M(), M(), M(), M(), M(), M()]).result, 'toomany');
assert.equal(simulate(FREE_PLAY, [rep(4, M(), R())]).result, 'free');
assert.equal(simulate(FREE_PLAY, [rep(9, rep(9, rep(9, M())))]).steps.length, 300);
assert.equal(simulate(LEVELS[8], [M(), M()]).result, 'ouch');
assert.equal(simulate(LEVELS[9], [M(), M()]).result, 'ouch');
assert.equal(simulate(LEVELS[9], [J()]).result, 'ouch');

// "If lava ahead" jumps only when there is lava.
const ifLava = { type: 'if', id: id++, thing: 0, body: [J()] };
const ifNot = { type: 'if', id: id++, thing: 2, body: [M(), M(), M(), M()] };
assert.equal(simulate(LEVELS[9], [M(), ifNot, rep(3, ifLava)]).result, 'win');

// Every free play block runs without breaking.
const all = FREE_PLAY.blocks.filter((t) => t !== 'repeat').map(b);
assert.equal(simulate(FREE_PLAY, [rep(3, ...all)]).steps.length, all.length * 3);
assert.ok(toCode(all).every((line) => /^\w+\(.*\);$/.test(line)));

// The made-up levels: always the same for the same number, and always solvable.
for (let n = LEVELS.length; n < LEVELS.length + 500; n++) {
  const level = getLevel(n);
  assert.ok(level, 'level ' + n + ' exists');
  assert.equal(simulate(level, level.solution).result, 'win', 'level ' + n + ' can be solved');
  assert.ok(level.solution.every((s) => level.blocks.includes(s.type)), 'level ' + n + ' offers the blocks it needs');
}
assert.deepEqual(getLevel(50).map, getLevel(50).map);
assert.deepEqual(toCode([rep(2, M()), F()]), ['repeat (2) {', '  move();', '}', 'breatheFire();']);

// Repeat for ever: stops at the goal in a puzzle, and when the steps run out in free play.
const forever = (...body) => ({ type: 'repeat', id: id++, times: 'forever', body });
assert.equal(simulate(LEVELS[3], [forever(M())]).result, 'win');
assert.equal(simulate(LEVELS[9], [M(), forever(J())]).result, 'win');
assert.equal(simulate(LEVELS[0], [forever(L())]).result, 'tired');
assert.equal(simulate(LEVELS[0], [forever()]).result, 'notyet');
assert.equal(simulate(FREE_PLAY, [forever(M(), R())]).steps.length, 300);
assert.equal(simulate(FREE_PLAY, [forever(M(), R())]).result, 'free');
assert.deepEqual(parseCode(toCode([forever(M())]).join('\n')).program, [{ type: 'repeat', times: 'forever', body: [{ type: 'move' }] }]);

// Typed code turns back into the same blocks.
const strip = (list) => list.map(({ id, body, ...rest }) => (body ? { ...rest, body: strip(body) } : rest));
const sample = [rep(4, M(), R(), { type: 'say', id: 0, word: 2 }, rep(2, J())), b('stamp'), b('color')];
assert.deepEqual(parseCode(toCode(sample).join('\n')).program, strip(sample));
assert.deepEqual(parseCode('MOVE()\n\nrepeat 3 {\n turnleft();\n}').program,
  [{ type: 'move' }, { type: 'repeat', times: 3, body: [{ type: 'left' }] }]);
assert.match(parseCode('move();\nmvoe();').error, /Line 2/);
assert.match(parseCode('repeat (2) {\nmove();').error, /missing/);
assert.match(parseCode('}').error, /nothing to close/);
assert.match(parseCode('breatheFire();', FREE_PLAY.blocks).error, /cannot use/);
assert.match(parseCode('say("Bananas")').error, /only say/);

console.log('codelab tests passed');
