// Block Lab interpreter: the Scratch 3 blocks added on top of the original set.  node blocklab/test/scratchblocks.test.mjs
import assert from 'node:assert/strict';
import { Interp, MATH_OPS } from '../interp.js';

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAIL:', name, '\n ', e.stack); process.exitCode = 1; } };

const num = (n) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
const txt = (s) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const B = (type, inputs, fields) => ({ type, ...(inputs ? { inputs } : {}), ...(fields ? { fields } : {}) });
const blk = (b) => ({ block: b });
const chain = (blocks) => { for (let i = blocks.length - 2; i >= 0; i--) blocks[i].next = { block: blocks[i + 1] }; return blocks[0]; };
const vref = (id) => ({ id });
const setv = (id, value) => B('variables_set', { VALUE: value }, { VAR: vref(id) });
const getv = (id) => blk(B('variables_get', null, { VAR: vref(id) }));
const flag = (...body) => chain([B('bl_when_flag'), ...body]);
const VARS = [{ name: 'a', id: 'va' }, { name: 'b', id: 'vb' }];
const LISTS = [{ name: 'L', id: 'vl', type: 'list' }];
const sprite = (name, blocks, x = 0, y = 0, extra = {}) => ({
  name, x, y, costumes: [{ name: 'c1', size: 16, px: new Array(256).fill(1) }, { name: 'c2', size: 16, px: new Array(256).fill(2) }],
  code: { blocks: { languageVersion: 0, blocks }, variables: [...VARS, ...LISTS] }, ...extra,
});
const world = (...sprites) => ({ sprites });
const run = (project, frames = 120, hooks = {}, pre = null) => {
  let t = 0;
  const I = new Interp(project, { now: () => t, random: () => 0.5, ...hooks });
  I.start();
  if (pre) pre(I);
  for (let i = 0; i < frames; i++) { t += 1 / 60; I.tick(); }
  return I;
};
const val = (I, n) => I.vars.get(n);
const calc = (expr) => run(world(sprite('S', [flag(setv('va', expr))])), 2).vars.get('a');
const mop = (op, n) => blk(B('bl_mathop', { NUM: num(n) }, { OP: op }));

test('math: every operator of the Scratch "sqrt of" block', () => {
  assert.equal(calc(mop('sqrt', 49)), 7);
  assert.equal(calc(mop('abs', -3)), 3);
  assert.equal(calc(mop('floor', 2.9)), 2);
  assert.equal(calc(mop('ceiling', 2.1)), 3);
  assert.equal(calc(mop('sin', 90)), 1);
  assert.equal(calc(mop('cos', 0)), 1);
  assert.equal(calc(mop('tan', 45)), 1);
  assert.equal(calc(mop('asin', 1)), 90);
  assert.equal(calc(mop('acos', 1)), 0);
  assert.equal(calc(mop('atan', 1)), 45);
  assert.equal(calc(mop('ln', 1)), 0);
  assert.equal(calc(mop('log', 1000)), 3);
  assert.equal(calc(mop('exp', 0)), 1);
  assert.equal(calc(mop('pow10', 2)), 100);
  assert.equal(calc(mop('sqrt', -4)), 0, 'no NaN');
  assert.ok(Object.keys(MATH_OPS).length >= 14);
});
test('math: mod, round, join, letter of, length of, contains', () => {
  assert.equal(calc(blk(B('math_modulo', { DIVIDEND: num(10), DIVISOR: num(3) }))), 1);
  assert.equal(calc(blk(B('math_round', { NUM: num(2.6) }))), 3);
  assert.equal(calc(blk(B('bl_join', { A: txt('he'), B: txt('llo') }))), 'hello');
  assert.equal(calc(blk(B('bl_letter_of', { N: num(2), TEXT: txt('cat') }))), 'a');
  assert.equal(calc(blk(B('bl_length_of', { TEXT: txt('apple') }))), 5);
  assert.equal(calc(blk(B('bl_contains', { A: txt('Apple'), B: txt('PP') }))), true);
  assert.equal(calc(blk(B('bl_contains', { A: txt('apple'), B: txt('z') }))), false);
});
test('sensing: current time units, days since 2000, username', () => {
  const date = () => new Date(2026, 11, 7, 14, 35, 9); // a Monday
  const get = (u) => run(world(sprite('S', [flag(setv('va', blk(B('bl_current', null, { UNIT: u }))))])), 2, { date }).vars.get('a');
  assert.equal(get('YEAR'), 2026); assert.equal(get('MONTH'), 12); assert.equal(get('DATE'), 7);
  assert.equal(get('DAYOFWEEK'), 2); assert.equal(get('HOUR'), 14); assert.equal(get('MINUTE'), 35); assert.equal(get('SECOND'), 9);
  const d = run(world(sprite('S', [flag(setv('va', blk(B('bl_days2000'))))])), 2, { date: () => new Date(2000, 0, 2, 12, 0, 0) }).vars.get('a');
  assert.ok(Math.abs(d - 1.5) < 1e-6, String(d));
  assert.equal(run(world(sprite('S', [flag(setv('va', blk(B('bl_username'))))])), 2, { username: () => 'Mia' }).vars.get('a'), 'Mia');
});
test('motion: glide to x y takes the time asked and lands exactly', () => {
  const I = run(world(sprite('S', [flag(B('bl_glide', { SECS: num(1), X: num(100), Y: num(50) }))])), 30);
  assert.ok(I.sprites[0].x > 20 && I.sprites[0].x < 80, 'half way after half a second: ' + I.sprites[0].x);
  const J = run(world(sprite('S', [flag(B('bl_glide', { SECS: num(1), X: num(100), Y: num(50) }))])), 90);
  assert.equal(Math.round(J.sprites[0].x), 100); assert.equal(Math.round(J.sprites[0].y), 50);
});
test('motion: point towards / go to / glide to another sprite and the mouse', () => {
  const P = (n, ...b) => sprite(n, b.length ? [flag(...b)] : [], n === 'Ball' ? 100 : 0, 0);
  const I = run(world(P('Hero', B('bl_point_towards', null, { NAME: 'Ball' })), P('Ball')), 3);
  assert.equal(Math.round(I.sprites[0].dir), 90);
  const J = run(world(P('Hero', B('bl_goto_target', null, { NAME: 'Ball' })), P('Ball')), 3);
  assert.equal(J.sprites[0].x, 100);
  const K = run(world(P('Hero', B('bl_glide_target', { SECS: num(0.5) }, { NAME: 'Ball' })), P('Ball')), 60);
  assert.equal(Math.round(K.sprites[0].x), 100);
  const M = run(world(P('Hero', B('bl_point_towards', null, { NAME: '_mouse_' }))), 3, {}, (i) => i.setMouse(0, 100));
  assert.equal(Math.round(M.sprites[0].dir), 0, 'mouse straight up = direction 0');
});
test('motion: rotation style, layers, bounce at the edge', () => {
  assert.equal(run(world(sprite('S', [flag(B('bl_rotation_style', null, { STYLE: 'LR' }))])), 2).sprites[0].rot, 'lr');
  assert.equal(run(world(sprite('S', [flag(B('bl_rotation_style', null, { STYLE: 'NONE' }))])), 2).sprites[0].rot, 'none');
  const I = run(world(sprite('A', [flag(B('bl_front'))]), sprite('B', [])), 3);
  assert.equal(I.sprites[I.sprites.length - 1].name, 'A', 'go to front layer');
  const J = run(world(sprite('A', []), sprite('B', [flag(B('bl_back'))])), 3);
  assert.equal(J.sprites[0].name, 'B', 'go to back layer');
  const K = run(world(sprite('S', [flag(B('bl_forever', { DO: blk(chain([B('bl_move', { STEPS: num(20) }), B('bl_bounce')])) }))], 200, 0)), 12);
  assert.ok(K.sprites[0].x <= 241 && K.sprites[0].dir > 90, 'turned around at the edge');
});
test('looks: costume by name or number, next costume, size, effects', () => {
  assert.equal(run(world(sprite('S', [flag(B('bl_costume_to', null, { COSTUME: 'c2' }))])), 2).sprites[0].costume, 1);
  assert.equal(run(world(sprite('S', [flag(B('bl_next_costume'), B('bl_next_costume'))])), 3).sprites[0].costume, 0, 'wraps round');
  assert.equal(run(world(sprite('S', [flag(B('bl_set_size', { SIZE: num(150) }))])), 2).sprites[0].size, 150);
  const I = run(world(sprite('S', [flag(B('bl_fx_set', { VALUE: num(40) }, { FX: 'GHOST' }), B('bl_fx_change', { VALUE: num(25) }, { FX: 'GHOST' }), B('bl_fx_set', { VALUE: num(30) }, { FX: 'COLOR' }))])), 3);
  assert.equal(I.sprites[0].fx.ghost, 65); assert.equal(I.sprites[0].fx.color, 30);
  const J = run(world(sprite('S', [flag(B('bl_fx_set', { VALUE: num(40) }, { FX: 'GHOST' }), B('bl_fx_clear'))])), 3);
  assert.equal(J.sprites[0].fx.ghost, 0);
  const K = run(world(sprite('S', [flag(B('bl_fx_set', { VALUE: num(900) }, { FX: 'GHOST' }))])), 3);
  assert.ok(K.sprites[0].fx.ghost <= 100, 'effects are clamped');
});
test('sensing: touching the mouse, the edge, key any', () => {
  const t = (name) => run(world(sprite('S', [flag(setv('va', blk(B('bl_touching_sprite', null, { NAME: name }))))])), 2, {}, (i) => i.setMouse(0, 0)).vars.get('a');
  assert.equal(t('_mouse_'), true);
  assert.equal(t('_edge_'), false);
  assert.equal(run(world(sprite('S', [flag(setv('va', blk(B('bl_touching_edge'))))], 235, 0)), 2).vars.get('a'), true);
  const I = new Interp(world(sprite('S', [chain([B('bl_when_key', null, { KEY: 'any' }), B('bl_change_x', { DX: num(5) })])])), { now: () => 0 });
  I.start(); I.keyDown('q'); for (let i = 0; i < 3; i++) I.tick();
  assert.equal(I.sprites[0].x, 5, '"any" key hat fires for q');
  const J = run(world(sprite('S', [flag(B('bl_wait_until', { COND: blk(B('bl_key_pressed', null, { KEY: 'any' })) }), setv('va', num(1)))])), 3, {}, (i) => i.keyDown('x'));
  assert.equal(J.vars.get('a'), 1);
});
test('events: broadcast and wait really waits for every receiver', () => {
  const p = world(
    sprite('Sender', [flag(B('bl_broadcast_wait', null, { MSG: 'go' }), setv('vb', num(1)))]),
    sprite('Recv', [chain([B('bl_when_receive', null, { MSG: 'go' }), B('bl_wait', { SECS: num(1) }), setv('va', num(1))])]));
  const early = run(p, 30);
  assert.equal(val(early, 'b'), undefined, 'still waiting at 0.5s');
  const late = run(p, 100);
  assert.equal(val(late, 'a'), 1); assert.equal(val(late, 'b'), 1);
  assert.ok(val(late, 'a') === 1, 'receiver finished before the sender went on');
});
test('control: stop this script / other scripts / all', () => {
  const I = run(world(sprite('S', [flag(setv('va', num(1)), B('bl_stop', null, { STOP: 'THIS' }), setv('va', num(2)))])), 3);
  assert.equal(val(I, 'a'), 1);
  const J = run(world(sprite('S', [
    flag(B('bl_forever', { DO: blk(B('math_change', { DELTA: num(1) }, { VAR: vref('va') })) })),
    flag(B('bl_wait', { SECS: num(0.1) }), B('bl_stop', null, { STOP: 'OTHERS' }))])), 60);
  const a = val(J, 'a'); const J2 = run(world(sprite('S', [
    flag(B('bl_forever', { DO: blk(B('math_change', { DELTA: num(1) }, { VAR: vref('va') })) })),
    flag(B('bl_wait', { SECS: num(0.1) }), B('bl_stop', null, { STOP: 'OTHERS' }))])), 120);
  assert.equal(val(J2, 'a'), a, 'the counting script was stopped and stays stopped');
  const K = run(world(sprite('S', [flag(B('bl_forever', { DO: blk(B('math_change', { DELTA: num(1) }, { VAR: vref('va') })) })), flag(B('bl_wait', { SECS: num(0.1) }), B('bl_stop', null, { STOP: 'ALL' }))])), 120);
  assert.equal(K.running, false, 'stop all ends the program');
  assert.equal(K.threads.length, 0);
});
test('control: create clone of another sprite / myself, delete this clone', () => {
  const p = world(sprite('Hero', [flag(B('bl_clone_of', null, { NAME: 'Cat' }), B('bl_clone_of', null, { NAME: '_myself_' }))]), sprite('Cat', []));
  const I = run(p, 3);
  assert.equal(I.sprites.filter((s) => s.isClone).length, 2);
  assert.ok(I.sprites.some((s) => s.isClone && s.name === 'Cat'));
  const J = run(world(sprite('S', [flag(B('bl_clone')), chain([B('bl_when_clone'), B('bl_delete_clone')])])), 5);
  assert.equal(J.sprites.filter((s) => s.isClone).length, 0);
});
test('control: wait until and repeat until', () => {
  const I = run(world(sprite('S', [flag(B('bl_repeat_until', { COND: blk(B('logic_compare', { A: getv('va'), B: num(5) }, { OP: 'GTE' })), DO: blk(B('math_change', { DELTA: num(1) }, { VAR: vref('va') })) }), setv('vb', num(9)))])), 20);
  assert.equal(val(I, 'a'), 5); assert.equal(val(I, 'b'), 9);
});
test('lists: item, item #, contains, length, insert, replace, delete', () => {
  const L = { LIST: vref('vl') };
  const lb = (type, inputs) => B(type, inputs, L);
  const I = run(world(sprite('S', [flag(
    lb('bl_list_add', { ITEM: txt('x') }), lb('bl_list_add', { ITEM: txt('y') }), lb('bl_list_insert', { ITEM: txt('w'), INDEX: num(1) }),
    lb('bl_list_replace', { ITEM: txt('Z'), INDEX: num(3) }),
    setv('va', blk(lb('bl_list_index', { ITEM: txt('z') }))), setv('vb', blk(lb('bl_list_item', { INDEX: num(1) }))),
    lb('bl_list_delete', { INDEX: num(2) }))])), 3);
  assert.deepEqual(I.lists.get('L'), ['w', 'Z']);
  assert.equal(val(I, 'a'), 3, 'item # is 1-based and case-blind'); assert.equal(val(I, 'b'), 'w');
  const J = run(world(sprite('S', [flag(lb('bl_list_add', { ITEM: txt('x') }), setv('va', blk(lb('bl_list_contains', { ITEM: txt('X') }))), setv('vb', blk(lb('bl_list_length'))))])), 3);
  assert.equal(val(J, 'a'), true); assert.equal(val(J, 'b'), 1);
  assert.equal(calc(blk(lb('bl_list_index', { ITEM: txt('nope') }))), 0);
});
test('custom blocks: run without screen refresh does the whole loop in one frame', () => {
  const body = B('controls_repeat_ext', { TIMES: num(50), DO: blk(B('math_change', { DELTA: num(1) }, { VAR: vref('va') })) });
  const mk = (warp) => world(sprite('S', [
    { type: 'bl_define', extraState: { name: 'count', params: [], warp }, next: { block: body } },
    flag({ type: 'bl_call', extraState: { name: 'count', warp } })]));
  assert.equal(val(run(mk(true), 1), 'a'), 50, 'all 50 repeats ran in one frame');
  assert.ok(val(run(mk(false), 1), 'a') < 50, 'without warp each repeat takes a frame');
});
test('hot refresh: a script edited while running is used for later events', () => {
  const s = sprite('S', [chain([B('bl_when_key', null, { KEY: 'a' }), B('bl_change_x', { DX: num(1) })])]);
  const I = new Interp(world(s), { now: () => 0 });
  I.start(); I.keyDown('a'); I.tick(); assert.equal(I.sprites[0].x, 1);
  s.code.blocks.blocks = [chain([B('bl_when_key', null, { KEY: 'a' }), B('bl_change_x', { DX: num(10) })])];
  I.refreshScripts(); I.keyDown('a'); I.tick();
  assert.equal(I.sprites[0].x, 11);
});

if (!process.exitCode) console.log(`scratch block tests passed (${passed})`);
