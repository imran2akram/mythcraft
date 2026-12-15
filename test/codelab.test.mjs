// Checks that every Dragon Code level can be solved. Run: node test/codelab.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { LEVELS, simulate, countBlocks, toCode } = require('../codelab.js');

let id = 1;
const b = (type) => ({ type, id: id++ });
const rep = (times, ...body) => ({ type: 'repeat', id: id++, times, body });
const M = () => b('move'), L = () => b('left'), R = () => b('right'), F = () => b('fire');

const solutions = {
  'First steps': [M(), M(), M()],
  'Turn the corner': [M(), M(), R(), M(), M(), L(), M()],
  'Gem hunt': [M(), M(), R(), M(), M(), L(), M(), M(), M()],
  'Do it again': [rep(7, M())],
  'Stairs': [rep(3, M(), L(), M(), R())],
  'Ice wall': [M(), F(), M(), M(), F(), M(), M()],
  'Round the pond': [rep(3, M(), M(), M(), L())],
  'Big quest': [rep(3, F(), M(), M()), M()],
};

for (const level of LEVELS) {
  assert.ok(level.map.every((row) => row.length === level.map[0].length), level.name + ': rows same length');
  if (level.free) {
    assert.equal(simulate(level, [rep(4, M(), R())]).result, 'free');
    continue;
  }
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
assert.equal(simulate(LEVELS[8], [rep(9, rep(9, rep(9, M())))]).steps.length, 300);
assert.deepEqual(toCode([rep(2, M()), F()]), ['repeat (2) {', '  move();', '}', 'breatheFire();']);

console.log('codelab tests passed');
