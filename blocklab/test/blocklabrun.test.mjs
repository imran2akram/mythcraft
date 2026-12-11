// Plain node test: node blocklab/test/blocklabrun.test.mjs  (exit code 0 = pass)
import assert from 'node:assert/strict';
import { parseModCode, runMod, MOD_LIMITS } from '../../blocklabrun.js';
import { encodeMod, makeAction, cleanName, PREFIX } from '../modcode.js';
import { extractMod } from '../extract.js';
import { Interp } from '../interp.js';
import { describeProject } from '../summary.js';
import { WorldModel, blockColor } from '../worldmodel.js';
import { migrateCode, toData, fromData } from '../store.js';
import { cleanSprite } from '../collab.js';
import { cleanLook } from '../creatures.js';

let passed = 0;
const test = (name, fn) => {
  try { fn(); passed++; } catch (e) { console.error('FAIL:', name, '\n ', e.message); process.exitCode = 1; }
};

const WL = { blocks: ['stone', 'dirt', 'glass'], items: ['diamond', 'apple'], mobs: new Set(['cow', 'pig']) };
const code = (obj) => encodeMod(obj);
const mod = (a, trig = { on: 'start' }) => ({ v: 1, t: [{ ...trig, a }] });
const ok = (str, wl = WL) => { const r = parseModCode(str, wl); assert.equal(r.ok, true, r.error); return r.mod; };
const rejects = (str, re, wl = WL) => { const r = parseModCode(str, wl); assert.equal(r.ok, false, 'should reject'); if (re) assert.match(r.error, re); };

test('accepts every action type and all trigger kinds', () => {
  const m = ok(code({ v: 1, t: [
    { on: 'start', a: [
      { do: 'placeBlock', name: 'stone', x: 1, y: 2, z: 3 }, { do: 'giveItem', name: 'diamond', n: 5 },
      { do: 'spawnMob', name: 'cow' }, { do: 'setTime', time: 'night' }, { do: 'chat', text: 'Hi! 🙂' },
      { do: 'teleport', x: 0.5, y: 10, z: -4, d: 2 }] },
    { on: 'key', key: 'e', a: [{ do: 'chat', text: 'e pressed' }] },
    { on: 'every', secs: 5, a: [{ do: 'spawnMob', name: 'pig' }] },
  ] }));
  assert.equal(m.t.length, 3);
  assert.equal(m.t[0].a.length, 6);
  assert.equal(m.t[0].a[5].d, 2);
});
test('whitelist may be arrays or Sets', () => { ok(code(mod([{ do: 'spawnMob', name: 'pig' }]))); });
test('rejects bad prefix / non-text / garbage', () => {
  rejects('hello', /MC1/); rejects(null, /text/); rejects('MC1:', /not valid/);
  rejects('MC1:!!!!', /not valid/); rejects('MC1:abcd', /read/);
  rejects('MC2:' + code(mod([])).slice(4), /MC1/);
});
test('rejects unknown action and extra fields', () => {
  rejects(code(mod([{ do: 'eval', text: 'x' }])), /unknown action/);
  rejects(code(mod([{ do: 'chat', text: 'x', extra: 1 }])), /unknown field/);
  rejects(code({ v: 1, t: [], hack: true }), /unknown field/);
  rejects(code({ v: 1, t: [{ on: 'start', a: [], extra: 1 }] }), /unknown field/);
  rejects(code({ v: 1, t: [{ on: 'boot', a: [] }] }), /unknown trigger/);
  rejects(code({ v: 2, t: [] }), /version/);
});
test('rejects names outside the whitelist or malformed', () => {
  rejects(code(mod([{ do: 'placeBlock', name: 'bedrock', x: 0, y: 0, z: 0 }])), /unknown block/);
  rejects(code(mod([{ do: 'giveItem', name: 'sword', n: 1 }])), /unknown item/);
  rejects(code(mod([{ do: 'spawnMob', name: 'dragon' }])), /unknown mob/);
  rejects(code(mod([{ do: 'spawnMob', name: 'Cow' }])), /bad mob name/);
  rejects(code(mod([{ do: 'spawnMob', name: '__proto__' }])), /name/);
  rejects(code(mod([{ do: 'spawnMob', name: 'cow' }])), /unknown mob/, {});
  rejects(code(mod([{ do: 'spawnMob', name: 'cow' }])), /unknown mob/, null);
});
test('rejects out-of-range numbers', () => {
  const bad = (a, re) => rejects(code(mod([a])), re);
  bad({ do: 'placeBlock', name: 'stone', x: 10001, y: 0, z: 0 }, /bad x/);
  bad({ do: 'placeBlock', name: 'stone', x: 0, y: 401, z: 0 }, /bad y/);
  bad({ do: 'placeBlock', name: 'stone', x: 0, y: 0, z: 1.5 }, /bad z/);
  bad({ do: 'placeBlock', name: 'stone', x: 0, y: 0, z: '1' }, /bad z/);
  bad({ do: 'placeBlock', name: 'stone', x: NaN, y: 0, z: 0 }, /bad x/);
  bad({ do: 'giveItem', name: 'apple', n: 0 }, /count/);
  bad({ do: 'giveItem', name: 'apple', n: 65 }, /count/);
  bad({ do: 'giveItem', name: 'apple', n: 2.5 }, /count/);
  bad({ do: 'teleport', x: 0, y: 0, z: 99999 }, /bad z/);
  bad({ do: 'chat', text: 'x', d: 601 }, /delay/);
  bad({ do: 'chat', text: 'x', d: -1 }, /delay/);
  bad({ do: 'setTime', time: 'noon' }, /bad time/);
  bad({ do: 'chat', text: '' }, /bad text/);
  bad({ do: 'chat', text: 'a'.repeat(101) }, /bad text/);
  bad({ do: 'chat', text: 'bad\u0007bell' }, /bad text/);
  rejects(code({ v: 1, t: [{ on: 'every', secs: 0.5, a: [] }] }), /seconds/);
  rejects(code({ v: 1, t: [{ on: 'every', secs: 3601, a: [] }] }), /seconds/);
  rejects(code({ v: 1, t: [{ on: 'key', key: 'ab', a: [] }] }), /key/);
});
test('limits: 200 actions total, 50 triggers', () => {
  const a = (n) => Array.from({ length: n }, () => ({ do: 'spawnMob', name: 'cow' }));
  assert.equal(ok(code(mod(a(200)))).t[0].a.length, 200);
  rejects(code(mod(a(201))), /too many actions/);
  rejects(code({ v: 1, t: [{ on: 'start', a: a(100) }, { on: 'start', a: a(101) }] }), /too many actions/);
  rejects(code({ v: 1, t: Array.from({ length: 51 }, () => ({ on: 'start', a: [] })) }), /too many triggers/);
  rejects('MC1:' + 'A'.repeat(MOD_LIMITS.maxCodeLength + 1), /not valid/);
});
test('code with spaces/newlines around it is fine', () => { ok('\n  ' + code(mod([{ do: 'chat', text: 'hi' }])) + '\n'); });

const fake = () => {
  const calls = [];
  const rec = (n) => (...args) => calls.push([n, ...args]);
  return { calls, api: { placeBlock: rec('placeBlock'), giveItem: rec('giveItem'), spawnMob: rec('spawnMob'), setTime: rec('setTime'), chat: rec('chat'), teleport: rec('teleport') } };
};

test('runMod: start actions run immediately with the right arguments', () => {
  const m = ok(code({ v: 1, t: [{ on: 'start', a: [
    { do: 'placeBlock', name: 'stone', x: 1, y: 2, z: 3 }, { do: 'giveItem', name: 'diamond', n: 5 },
    { do: 'spawnMob', name: 'cow' }, { do: 'setTime', time: 'night' }, { do: 'chat', text: 'hi' }, { do: 'teleport', x: 1, y: 2, z: 3 }] }] }));
  const { calls, api } = fake();
  runMod(m, api);
  assert.deepEqual(calls, [['placeBlock', 'stone', 1, 2, 3], ['giveItem', 'diamond', 5], ['spawnMob', 'cow'],
    ['setTime', 'night'], ['chat', 'hi'], ['teleport', 1, 2, 3]]);
});
test('runMod: delays, key triggers and every-N-seconds', () => {
  const m = ok(code({ v: 1, t: [
    { on: 'start', a: [{ do: 'chat', text: 'now' }, { do: 'chat', text: 'later', d: 2 }] },
    { on: 'key', key: 'e', a: [{ do: 'spawnMob', name: 'pig' }] },
    { on: 'every', secs: 3, a: [{ do: 'spawnMob', name: 'cow' }] }] }));
  const { calls, api } = fake();
  const h = runMod(m, api);
  assert.equal(calls.length, 1);
  h.tick(1); assert.equal(calls.length, 1);
  h.tick(1.5); assert.deepEqual(calls[1], ['chat', 'later']);
  h.onKey('x'); assert.equal(calls.length, 2);
  h.onKey('e'); assert.deepEqual(calls[2], ['spawnMob', 'pig']);
  h.tick(1); // t=3.5 -> first 'every' fired at 3
  assert.deepEqual(calls[3], ['spawnMob', 'cow']);
  h.tick(3); // t=6.5 -> fired at 6
  assert.equal(calls.length, 5);
  h.stop(); h.tick(10); h.onKey('e');
  assert.equal(calls.length, 5);
});
test('runMod: a throwing api call does not stop the rest; missing api functions are skipped', () => {
  const m = ok(code(mod([{ do: 'chat', text: 'a' }, { do: 'spawnMob', name: 'cow' }, { do: 'chat', text: 'b' }])));
  const seen = [];
  runMod(m, { chat: (t) => { seen.push(t); if (t === 'a') throw new Error('boom'); } });
  assert.deepEqual(seen, ['a', 'b']);
});
test('runMod: ignores unknown actions and a long stall does not replay', () => {
  const { calls, api } = fake();
  runMod({ v: 1, t: [{ on: 'start', a: [{ do: 'format_disk' }] }] }, api);
  assert.equal(calls.length, 0);
  const m = ok(code({ v: 1, t: [{ on: 'every', secs: 1, a: [{ do: 'spawnMob', name: 'cow' }] }] }));
  const f = fake(); const h = runMod(m, f.api);
  h.tick(100000);
  assert.ok(f.calls.length <= 6, 'got ' + f.calls.length);
});

// ---- the app's own builders feed the same strict parser ----
test('makeAction clamps and cleans names', () => {
  assert.equal(cleanName('  Oak Log!! '), 'oak_log');
  assert.equal(makeAction('placeBlock', { name: '', x: 0, y: 0, z: 0 }), null);
  const a = makeAction('placeBlock', { name: 'Stone', x: 99999, y: -9999, z: 2.6 });
  assert.deepEqual(a, { do: 'placeBlock', name: 'stone', x: 10000, y: -100, z: 3 });
  assert.equal(makeAction('giveItem', { name: 'apple', n: 1000 }).n, 64);
});

const num = (n) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
const chain = (blocks) => { for (let i = blocks.length - 2; i >= 0; i--) blocks[i].next = { block: blocks[i + 1] }; return blocks[0]; };
const proj = (code) => ({ sprites: [{ name: 'Hero', x: 0, y: 0, costumes: [{ name: 'c', size: 16, px: new Array(256).fill(1) }], code: { blocks: { languageVersion: 0, blocks: code } } }] });

test('extractMod: repeat/wait/forever/key become a mod the parser accepts', () => {
  const place = (x) => ({ type: 'mc_place', fields: { NAME: 'Stone' }, inputs: { X: num(x), Y: num(2), Z: num(3) } });
  const p = proj([
    chain([{ type: 'bl_when_flag' },
      { type: 'controls_repeat_ext', inputs: { TIMES: num(3), DO: { block: chain([place(1), { type: 'bl_wait', inputs: { SECS: num(1) } }]) } } },
      { type: 'mc_chat', inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'done' } } } } },
      { type: 'bl_forever', inputs: { DO: { block: chain([{ type: 'mc_spawn', fields: { NAME: 'cow' } }, { type: 'bl_wait', inputs: { SECS: num(5) } }]) } } }]),
    chain([{ type: 'bl_when_key', fields: { KEY: 'e' } }, { type: 'mc_time', fields: { TIME: 'night' } }]),
  ]);
  const { mod: m } = extractMod(p);
  assert.equal(m.t.length, 3);
  assert.equal(m.t[0].on, 'start');
  assert.equal(m.t[0].a.length, 4);
  assert.deepEqual(m.t[0].a.map((a) => a.d || 0), [0, 1, 2, 3]); // place at 0,1,2 s; chat at 3 s
  assert.equal(m.t[1].on, 'every'); assert.equal(m.t[1].secs, 5);
  assert.deepEqual(m.t[2], { on: 'key', key: 'e', a: [{ do: 'setTime', time: 'night' }] });
  const parsed = parseModCode(encodeMod(m), { blocks: ['stone'], items: [], mobs: ['cow'] });
  assert.equal(parsed.ok, true, parsed.error);
  assert.ok(encodeMod(m).startsWith(PREFIX));
});
test('extractMod: huge loops are capped at 200 actions and still parse', () => {
  const p = proj([chain([{ type: 'bl_when_flag' }, { type: 'controls_repeat_ext', inputs: { TIMES: num(100000), DO: { block: { type: 'mc_spawn', fields: { NAME: 'cow' } } } } }])]);
  const { mod: m, notes } = extractMod(p);
  assert.equal(m.t[0].a.length, 200);
  assert.ok(notes.length >= 1);
  assert.equal(parseModCode(encodeMod(m), { mobs: ['cow'] }).ok, true);
});

// ---- the interpreter never hangs: forever yields every frame ----
test('interp: repeat 10 move 10 + say, and forever yields each frame', () => {
  let t = 0;
  const p = proj([chain([{ type: 'bl_when_flag' },
    { type: 'controls_repeat_ext', inputs: { TIMES: num(10), DO: { block: { type: 'bl_move', inputs: { STEPS: num(10) } } } } },
    { type: 'bl_say', inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Hi' } } }, SECS: num(2) } }])]);
  const I = new Interp(p, { now: () => t });
  I.start();
  for (let i = 0; i < 12; i++) I.tick();
  assert.equal(Math.round(I.sprites[0].x), 100);
  assert.equal(I.sprites[0].say.text, 'Hi');
  t = 3; I.tick(); I.tick();
  assert.equal(I.sprites[0].say, null);
  assert.equal(I.threads.length, 0);

  const q = proj([chain([{ type: 'bl_when_flag' }, { type: 'bl_forever', inputs: { DO: { block: { type: 'bl_turn', fields: { DIR: 'RIGHT' }, inputs: { DEG: num(1) } } } } }])]);
  const J = new Interp(q, { now: () => 0 });
  J.start();
  const t0 = Date.now();
  for (let i = 0; i < 100; i++) J.tick();
  assert.equal(Math.round(J.sprites[0].dir), 190); // 90 + 100 turns, one per frame
  assert.ok(Date.now() - t0 < 1000);
  assert.match(describeProject(q), /forever \[turn right 1 degrees\]/);
});

// ---- Scratch-style blocks: clones, broadcast, pen, operators, wait until, gravity, world ----
const txt = (s) => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const B = (type, inputs, fields) => ({ type, ...(inputs ? { inputs } : {}), ...(fields ? { fields } : {}) });
const blk = (b) => ({ block: b });
const vref = (id) => ({ id });
const setv = (id, value) => B('variables_set', { VALUE: value }, { VAR: vref(id) });
const getv = (id) => blk(B('variables_get', null, { VAR: vref(id) }));
const sprite = (name, blocks, x = 0, y = 0) => ({
  name, x, y, costumes: [{ name: 'c', size: 16, px: new Array(256).fill(1) }],
  code: { blocks: { languageVersion: 0, blocks }, variables: [{ name: 'a', id: 'va' }, { name: 'b', id: 'vb' }, { name: 'score', id: 'vs' }] },
});
const world = (...sprites) => ({ sprites });
const run = (project, frames, hooks = {}) => {
  let t = 0;
  const I = new Interp(project, { now: () => t, random: () => 0.5, ...hooks });
  I.start();
  for (let i = 0; i < frames; i++) { t += 1 / 60; I.tick(); }
  return I;
};
const repeat = (n, ...inner) => B('controls_repeat_ext', { TIMES: num(n), DO: blk(chain(inner)) });

test('clones: create/start-as-clone/delete, capped at 50', () => {
  const p = world(sprite('Hero', [
    chain([B('bl_when_flag'), B('bl_forever', { DO: blk(B('bl_clone')) })]),
    chain([B('bl_when_clone'), B('bl_forever', { DO: blk(B('bl_change_y', { DY: num(1) })) })]),
  ]));
  const I = run(p, 200);
  assert.equal(I.sprites.filter((s) => s.isClone).length, 50);
  assert.equal(I.sprites.length, 51);
  assert.ok(I.sprites[1].y > 100, 'clones run their own script');
  // delete this clone removes it and ends its script
  const q = world(sprite('Hero', [
    chain([B('bl_when_flag'), repeat(5, B('bl_clone')), B('bl_wait', { SECS: num(100) })]),
    chain([B('bl_when_clone'), B('bl_wait', { SECS: num(0.5) }), B('bl_delete_clone')]),
  ]));
  const J = run(q, 20);
  assert.equal(J.sprites.length, 6);
  const K = run(q, 120);
  assert.equal(K.sprites.length, 1);
  // delete this clone on the original does nothing
  const L = run(world(sprite('Hero', [chain([B('bl_when_flag'), B('bl_delete_clone'), B('bl_move', { STEPS: num(5) })])])), 3);
  assert.equal(L.sprites[0].x, 5);
});

test('broadcast and when I receive', () => {
  const p = world(
    sprite('A', [chain([B('bl_when_flag'), B('bl_broadcast', null, { MSG: 'go' }), B('bl_broadcast', null, { MSG: 'other' })])]),
    sprite('B', [chain([B('bl_when_receive', null, { MSG: 'go' }), setv('vs', num(7))])]),
    sprite('C', [chain([B('bl_when_receive', null, { MSG: 'go' }), B('bl_move', { STEPS: num(30) })])]));
  const I = run(p, 4);
  assert.equal(I.vars.get('score'), 7);
  assert.equal(I.sprites[2].x, 30);
  assert.equal(I.sprites[0].x, 0);
});

test('pen: draws segments while down, colour and size, erase all', () => {
  const ev = [];
  const p = world(sprite('P', [chain([B('bl_when_flag'),
    B('bl_pen_color', null, { COLOR: '#ff0000' }), B('bl_pen_size', { SIZE: num(4) }), B('bl_pen_down'),
    repeat(36, B('bl_move', { STEPS: num(10) }), B('bl_turn_right', { DEG: num(10) })), B('bl_pen_up'),
    B('bl_move', { STEPS: num(50) })])]));
  const I = run(p, 60, { onPen: (e) => ev.push(e) });
  const lines = ev.filter((e) => e.x1 !== undefined);
  assert.equal(lines.length, 37); // a dot plus 36 moves; nothing after pen up
  assert.equal(lines[5].color, '#ff0000'); assert.equal(lines[5].size, 4);
  assert.equal(I.penSegs, 37);
  assert.ok(Math.abs(I.sprites[0].dir - 90) < 1e-6 || Math.abs(I.sprites[0].dir - 450 % 360) < 1e-6);
  const q = world(sprite('P', [chain([B('bl_when_flag'), B('bl_pen_down'), B('bl_pen_clear')])]));
  const ev2 = []; run(q, 3, { onPen: (e) => ev2.push(e) });
  assert.equal(ev2.filter((e) => e.clear).length, 2); // start clears, then erase all
});

test('operators, strings, variables, rounding', () => {
  const arith = (op, a, b) => blk(B('math_arithmetic', { A: num(a), B: num(b) }, { OP: op }));
  const p = world(sprite('O', [chain([B('bl_when_flag'),
    setv('va', arith('ADD', 2, 3)), setv('vb', arith('MULTIPLY', 4, 5)), setv('vs', arith('DIVIDE', 9, 3)),
    setv('vs', blk(B('math_arithmetic', { A: getv('vs'), B: arith('MINUS', 10, 4) }, { OP: 'ADD' })))])]));
  let I = run(p, 3);
  assert.deepEqual([I.vars.get('a'), I.vars.get('b'), I.vars.get('score')], [5, 20, 9]);
  const q = world(sprite('O', [chain([B('bl_when_flag'),
    setv('va', blk(B('bl_join', { A: txt('ab'), B: txt('cd') }))),
    setv('vb', blk(B('bl_letter_of', { N: num(2), TEXT: txt('hello') }))),
    setv('vs', blk(B('bl_length_of', { TEXT: txt('hello') }))),
    B('bl_say_now', { TEXT: blk(B('math_modulo', { DIVIDEND: num(10), DIVISOR: num(4) })) })])]));
  I = run(q, 3);
  assert.deepEqual([I.vars.get('a'), I.vars.get('b'), I.vars.get('score')], ['abcd', 'e', 5]);
  const r = world(sprite('O', [chain([B('bl_when_flag'),
    setv('va', blk(B('math_round', { NUM: num(2.5) }, { OP: 'ROUND' }))), setv('vb', blk(B('math_round', { NUM: num(2.1) }, { OP: 'ROUNDUP' }))),
    setv('vs', blk(B('math_random_int', { FROM: num(1), TO: num(10) })))])]));
  I = run(r, 3);
  assert.deepEqual([I.vars.get('a'), I.vars.get('b'), I.vars.get('score')], [3, 3, 6]);
  const cmp = (op, a, b) => blk(B('logic_compare', { A: num(a), B: num(b) }, { OP: op }));
  const s = world(sprite('O', [chain([B('bl_when_flag'),
    B('controls_if', { IF0: cmp('GT', 3, 2), DO0: blk(setv('va', num(1))) }),
    B('controls_if', { IF0: blk(B('logic_negate', { BOOL: cmp('LT', 3, 2) })), DO0: blk(setv('vb', num(2))) }),
    B('controls_if', { IF0: blk(B('logic_operation', { A: cmp('EQ', 1, 1), B: cmp('EQ', 1, 2) }, { OP: 'OR' })), DO0: blk(setv('vs', num(3))) })])]));
  I = run(s, 3);
  assert.deepEqual([I.vars.get('a'), I.vars.get('b'), I.vars.get('score')], [1, 2, 3]);
});

test('wait until, repeat until, stop all, timer, key, ask', () => {
  const p = world(sprite('W', [
    chain([B('bl_when_flag'), B('bl_wait_until', { COND: blk(B('logic_compare', { A: getv('va'), B: num(3) }, { OP: 'GTE' })) }), setv('vb', num(99))]),
    chain([B('bl_when_flag'), B('bl_repeat_until', { COND: blk(B('logic_compare', { A: getv('va'), B: num(5) }, { OP: 'GTE' })), DO: blk(B('math_change', { DELTA: num(1) }, { VAR: vref('va') })) }), setv('vs', num(1))]),
  ]));
  const I = new Interp(p, { now: () => 0 });
  I.start();
  I.tick();
  assert.equal(I.vars.get('vb'), undefined);
  for (let i = 0; i < 3; i++) I.tick();
  assert.equal(I.vars.get('b'), 99);
  for (let i = 0; i < 6; i++) I.tick();
  assert.equal(I.vars.get('a'), 5); assert.equal(I.vars.get('score'), 1);
  const q = world(sprite('S', [
    chain([B('bl_when_flag'), B('bl_forever', { DO: blk(B('bl_change_x', { DX: num(1) })) })]),
    chain([B('bl_when_flag'), repeat(3, B('bl_wait', { SECS: num(0) })), B('bl_stop_all'), B('bl_move', { STEPS: num(500) })]),
  ]));
  const J = run(q, 30);
  assert.equal(J.running, false); assert.equal(J.threads.length, 0);
  assert.ok(J.sprites[0].x < 10 && J.sprites[0].x < 500);
  // timer, key pressed?, mouse, ask and wait with an answer
  let t = 0;
  const r = world(sprite('T', [chain([B('bl_when_flag'), B('bl_wait', { SECS: num(2) }), B('bl_reset_timer'),
    B('bl_ask', { TEXT: txt('name?') }), setv('va', blk(B('bl_answer'))), setv('vb', blk(B('bl_timer')))]),
    chain([B('bl_when_key', null, { KEY: 'space' }), setv('vs', blk(B('bl_key_pressed', null, { KEY: 'space' })))])]));
  let asked = null;
  const K = new Interp(r, { now: () => t, onAsk: (qq) => { asked = qq; } });
  K.start(); K.keyDown('space'); K.tick();
  assert.equal(K.vars.get('score'), true); K.keyUp('space'); assert.equal(K.keys.has('space'), false);
  t = 2.1; K.tick(); K.tick();
  assert.equal(asked, 'name?');
  t = 3.0; K.tick(); K.submitAnswer('Sam'); K.tick(); K.tick();
  assert.equal(K.vars.get('a'), 'Sam'); assert.equal(K.vars.get('b'), 0.9);
});

test('motion: move direction, x/y, point, bounce, random, front, size, costumes', () => {
  const p = world(sprite('M', [chain([B('bl_when_flag'),
    B('bl_move_dir', { STEPS: num(10) }, { DIR: 'LEFT' }), B('bl_move_dir', { STEPS: num(7) }, { DIR: 'UP' }),
    B('bl_point', { DIR: num(180) }), B('bl_move', { STEPS: num(5) }), B('bl_change_x', { DX: num(3) }), B('bl_set_y', { Y: num(50) }),
    B('bl_set_size', { SIZE: num(200) }), B('bl_front'), B('bl_think', { TEXT: txt('hm') })])]));
  const I = run(p, 3);
  const sp = I.sprites[0];
  assert.deepEqual([Math.round(sp.x), sp.y, sp.dir, sp.size], [-7, 50, 180, 200]);
  assert.equal(sp.say.think, true);
  const q = world(sprite('M', [chain([B('bl_when_flag'), B('bl_set_x', { X: num(239) }), B('bl_point', { DIR: num(90) }), B('bl_move', { STEPS: num(50) }), B('bl_bounce')])]));
  const J = run(q, 3).sprites[0];
  assert.ok(J.x + 32 <= 240 + 1e-9 && Math.round(J.dir) === 270, 'bounced: ' + J.x + ' ' + J.dir);
  const R = run(world(sprite('M', [chain([B('bl_when_flag'), B('bl_goto_random')])])), 3).sprites[0];
  assert.equal(R.x, 0); // random() = 0.5 -> centre
});

test('gravity: falls to the floor, jump only when standing, lands on solid sprites', () => {
  const p = world(sprite('G', [chain([B('bl_when_flag'), B('bl_goto', { X: num(0), Y: num(100) }), B('bl_gravity', null, { ON: 'ON' })])]));
  let I = run(p, 5);
  assert.ok(I.sprites[0].y < 100 && I.sprites[0].y > -180, 'falling');
  assert.equal(I.standing(I.sprites[0]), false);
  I = run(p, 120);
  assert.equal(I.sprites[0].y, -180 + 32); // bottom edge of the stage, sprite is 64px tall
  assert.equal(I.standing(I.sprites[0]), true);
  // jump: goes up, comes back; mid-air jump does nothing
  const j = world(sprite('G', [chain([B('bl_when_flag'), B('bl_gravity', null, { ON: 'ON' }), B('bl_wait', { SECS: num(1) }), B('bl_jump', { POWER: num(10) })])]));
  const ys = []; let t = 0;
  const J = new Interp(j, { now: () => t }); J.start();
  for (let i = 0; i < 160; i++) { t += 1 / 60; J.tick(); ys.push(J.sprites[0].y); }
  const floor = -180 + 32; const peak = Math.max(...ys.slice(70));
  assert.ok(peak > floor + 60 && peak < floor + 140, 'jumped to ' + peak);
  assert.equal(ys[ys.length - 1], floor);
  // solid platform: land on it, not fall through; not solid -> fall through
  const plat = (solid) => world(
    sprite('Plat', [chain([B('bl_when_flag'), B('bl_set_solid', null, { SOLID: solid ? 'SOLID' : 'NOT' })])], 0, -100),
    sprite('Hero', [chain([B('bl_when_flag'), B('bl_goto', { X: num(0), Y: num(100) }), B('bl_gravity', null, { ON: 'ON' }), B('bl_set_gravity', { STR: num(2) })])], 0, 100));
  I = run(plat(true), 200);
  assert.equal(I.sprites[1].y, -100 + 32 + 32);
  assert.equal(I.standing(I.sprites[1]), true);
  I = run(plat(false), 200);
  assert.equal(I.sprites[1].y, -180 + 32);
  // gravity is per sprite and off by default; a fresh start resets everything
  const other = run(world(sprite('G', [chain([B('bl_when_flag'), B('bl_gravity', null, { ON: 'ON' })])]), sprite('N', [], 0, 50)), 60);
  assert.equal(other.sprites[1].y, 50);
  other.start(); assert.equal(other.sprites[0].gravity, false);
});

test('Mythcraft world model: blocks, gravity, jump, move player, sky, teleport; nothing moves by itself', () => {
  const w = new WorldModel();
  w.apply({ do: 'placeBlock', name: 'stone', x: 1, y: 1, z: 1 });
  w.apply({ do: 'placeBlock', name: 'stone', x: 1, y: 2, z: 1 });
  w.apply({ do: 'spawnMob', name: 'cow' }); w.apply({ do: 'setTime', time: 'night' });
  assert.equal(w.blocks.size, 2); assert.equal(w.night, true);
  const m0 = JSON.stringify(w.mobs); const p0 = JSON.stringify(w.player);
  for (let i = 0; i < 300; i++) w.step();
  assert.equal(JSON.stringify(w.mobs), m0); assert.equal(JSON.stringify(w.player), p0);
  w.apply({ do: 'teleport', x: 1, y: 10, z: 1 });
  for (let i = 0; i < 300; i++) w.step();
  assert.equal(w.player.y, 10, 'gravity is off until a block turns it on');
  w.applyWorld({ do: 'gravity', on: true });
  for (let i = 0; i < 300; i++) w.step();
  assert.equal(w.player.y, 2, 'lands on top of the stack (top of block at y=2)');
  assert.equal(w.onGround(), true);
  w.applyWorld({ do: 'jump', power: 5 });
  let peak = 0; for (let i = 0; i < 200; i++) { w.step(); peak = Math.max(peak, w.player.y); }
  assert.ok(peak > 3.5 && w.player.y === 2);
  w.applyWorld({ do: 'move', n: 3, dir: 'FORWARD' });
  assert.equal(w.player.z, -2);
  for (let i = 0; i < 300; i++) w.step();
  assert.equal(w.player.y, 0, 'walked off the stack, falls to the ground');
  w.applyWorld({ do: 'jump', power: 5 }); w.applyWorld({ do: 'jump', power: 5 });
  assert.equal(blockColor('stone'), '#8d9096'); assert.equal(blockColor('oak_planks'), blockColor('planks')); assert.equal(blockColor('xyzzy'), '#9a9a9a');
});

test('world blocks are now normal mod actions, accepted by the strict parser', () => {
  const acts = [];
  run(world(sprite('W', [chain([B('bl_when_flag'),
    B('mc_place', { X: num(1), Y: num(1), Z: num(1) }, { NAME: 'stone' }), B('mc_world_gravity', null, { ON: 'OFF' }),
    B('mc_player_jump', { POWER: num(50) }), B('mc_player_move', { STEPS: num(-200) }, { DIR: 'LEFT' })])])), 3,
  { onMc: (a) => acts.push(a) });
  assert.deepEqual(acts, [{ do: 'placeBlock', name: 'stone', x: 1, y: 1, z: 1 }, { do: 'setGravity', on: false }, { do: 'jump', power: 20 }, { do: 'movePlayer', n: -100, dir: 'left' }]);
  const { mod: m } = extractMod(world(sprite('W', [chain([B('bl_when_flag'), B('mc_world_gravity', null, { ON: 'ON' }), B('mc_player_move', { STEPS: num(3) }, { DIR: 'BACK' }), B('mc_chat', { TEXT: txt('hi') })])])));
  assert.equal(m.t[0].a.length, 3);
  assert.deepEqual(m.t[0].a[0], { do: 'setGravity', on: true });
  ok(code(m));
  assert.equal(makeAction('movePlayer', { n: 5, dir: 'sideways' }).dir, 'forward');
  assert.equal(makeAction('jump', { power: -3 }).power, 0);
});

test('old projects: the single turn block maps to turn left/right; summary covers every new block', () => {
  const code = { blocks: { languageVersion: 0, blocks: [chain([B('bl_when_flag'), B('bl_turn', { DEG: num(5) }, { DIR: 'LEFT' }), B('bl_turn', { DEG: num(5) }, { DIR: 'RIGHT' })])] } };
  migrateCode(code);
  const chainTypes = []; for (let b = code.blocks.blocks[0]; b; b = b.next && b.next.block) chainTypes.push(b.type);
  assert.deepEqual(chainTypes, ['bl_when_flag', 'bl_turn_left', 'bl_turn_right']);
  const I = run(world({ ...sprite('T', []), code }), 3);
  assert.equal(I.sprites[0].dir, 90);
  const types = ['bl_move_dir', 'bl_gravity', 'bl_set_gravity', 'bl_jump', 'bl_set_solid', 'bl_goto_random', 'bl_point', 'bl_change_x', 'bl_set_x', 'bl_change_y', 'bl_set_y', 'bl_bounce',
    'bl_say_now', 'bl_think_for', 'bl_think', 'bl_set_size', 'bl_front', 'bl_note', 'bl_volume', 'bl_broadcast', 'bl_wait_until', 'bl_repeat_until', 'bl_stop_all', 'bl_clone', 'bl_delete_clone',
    'bl_ask', 'bl_reset_timer', 'bl_show_var', 'bl_hide_var', 'bl_pen_down', 'bl_pen_up', 'bl_pen_color', 'bl_pen_size', 'bl_pen_clear', 'mc_world_gravity', 'mc_player_jump', 'mc_player_move'];
  const text = describeProject(world(sprite('S', [chain([B('bl_when_receive', null, { MSG: 'go' }), ...types.map((t) => B(t))])])));
  assert.doesNotMatch(text, /\bbl_|\bmc_/);
  assert.match(text, /when I receive go/);
});

test('play sound until done waits for a spoken sound; start sound does not', () => {
  const mk = (type) => { const sp = sprite('S', [chain([B('bl_when_flag'), B(type, null, { SOUND: 'mine' }), B('bl_say_now', { TEXT: txt('after') })])]);
    sp.sounds = [{ name: 'mine', kind: 'speech', text: 'one two three', voice: { pitch: 1, rate: 1 }, sing: false }]; return sp; };
  const heard = [];
  const hooks = { onSound: (e) => { heard.push(e.sound.text); return 1; } };
  let I = run(world(mk('bl_sound_play')), 30, hooks);
  assert.deepEqual(heard, ['one two three']); assert.equal(I.sprites[0].say, null, 'still waiting for the words to finish');
  I = run(world(mk('bl_sound_play')), 90, hooks);
  assert.equal(I.sprites[0].say.text, 'after');
  I = run(world(mk('bl_sound_start')), 5, hooks);
  assert.equal(I.sprites[0].say.text, 'after');
});

test('click-to-run: runStack runs just that stack, from a hat or a plain block', () => {
  const sp = sprite('S', [chain([B('bl_when_flag'), B('bl_say_now', { TEXT: txt('flag') })])]);
  const I = new Interp(world(sp), { now: () => 0, random: () => 0.5 });
  I.reset();
  const target = I.sprites[0];
  I.runStack(target, { type: 'bl_say_now', inputs: { TEXT: txt('clicked') } });
  I.tick();
  assert.equal(target.say.text, 'clicked'); assert.equal(I.running, true);
  I.runStack(target, { type: 'bl_when_flag', next: { block: { type: 'bl_say_now', inputs: { TEXT: txt('from hat') } } } });
  I.tick();
  assert.equal(target.say.text, 'from hat');
});

test('sound hook: notes are quiet by default and change volume works', () => {
  const notes = [];
  run(world(sprite('S', [chain([B('bl_when_flag'), B('bl_note', { NOTE: num(60), BEATS: num(0.5) }), B('bl_volume', { CHANGE: num(-20) }), B('bl_note', { NOTE: num(64), BEATS: num(1) })])])), 120,
    { onNote: (n, s, v) => notes.push([n, s, v]) });
  assert.deepEqual(notes, [[60, 0.25, 0.3], [64, 0.5, 0.1]]);
});

// ---- sprites keep their look all the way into Mythcraft (MC1 "s" list) ----
const lookSprite = (name, look, blocks, extra = {}) => ({
  name, x: 0, y: 0, dir: 90, size: 100, visible: true, ...(look ? { look } : {}),
  costumes: [{ name: 'c', size: 16, px: new Array(256).fill(3) }, { name: 'd', size: 16, px: new Array(256).fill(4) }],
  code: { blocks: { languageVersion: 0, blocks } }, ...extra,
});
const moveRight = (n) => chain([{ type: 'bl_when_key', fields: { KEY: 'd' } }, { type: 'bl_move', inputs: { STEPS: num(n) } }]);
const MOBS_WL = { mobs: ['cow', 'zombie'] };

test('MC1 sprites: each sprite sends its creature, colour, size and place', () => {
  const p = { sprites: [
    lookSprite('Moo', { kind: 'mob', mob: 'cow', color: '#Aa5500' }, [moveRight(10)], { size: 150, x: -40, y: 20, dir: 45 }),
    lookSprite('Painted', null, [moveRight(5)]),
  ] };
  const { mod: m } = extractMod(p, { sprites: 'always' });
  assert.equal(m.s.length, 2);
  assert.deepEqual(m.s[0].look, { kind: 'mob', mob: 'cow', color: '#aa5500' });
  assert.equal(m.s[0].size, 150); assert.equal(m.s[0].x, -40); assert.equal(m.s[0].y, 20); assert.equal(m.s[0].dir, 45);
  assert.equal(m.s[1].look.kind, 'pixels'); assert.equal(m.s[1].look.px.length, 2);
  assert.equal(m.s[1].look.px[0].length, 256); assert.equal(m.s[1].look.px[0][0], '3');
  const r = parseModCode(encodeMod(m), MOBS_WL);
  assert.equal(r.ok, true, r.error);
  assert.deepEqual(r.mod.s.map((x) => x.look.kind), ['mob', 'pixels']);
  assert.equal(r.mod.s[0].look.mob, 'cow');
});
test('MC1 sprites: every sprite\'s scripts are tagged with its own index and run on its own entity', () => {
  const p = { sprites: [lookSprite('A', { kind: 'mob', mob: 'cow' }, [moveRight(10)]), lookSprite('B', { kind: 'mob', mob: 'zombie' }, [moveRight(3)])] };
  const { mod: m } = extractMod(p, { sprites: 'always' });
  assert.deepEqual(m.t.map((t) => t.sp).sort(), [0, 1]);
  const r = parseModCode(encodeMod(m), MOBS_WL); assert.equal(r.ok, true, r.error);
  const got = [];
  const h = runMod(r.mod, { sprite: (i, a) => got.push([i, a.do, a.n]) });
  h.onKey('d');
  h.tick(0.1);
  assert.deepEqual(got.sort((x, y) => x[0] - y[0]), [[0, 'spMove', 10], [1, 'spMove', 3]]);
  h.stop();
});
test('MC1 sprites: a mod without sprites is still the old format (backward compatible)', () => {
  const place = { type: 'mc_place', fields: { NAME: 'Stone' }, inputs: { X: num(1), Y: num(2), Z: num(3) } };
  const { mod: m } = extractMod(proj([chain([{ type: 'bl_when_flag' }, place])]));
  assert.equal(m.s, undefined);
  assert.equal(parseModCode(encodeMod(m), WL).ok, true);
  const old = parseModCode(code({ v: 1, t: [{ on: 'start', a: [{ do: 'chat', text: 'hi' }] }] }), WL);
  assert.equal(old.ok, true); assert.equal(old.mod.s, undefined);
});
test('MC1 sprites: a creature sprite is sent even when its scripts only talk to the world', () => {
  const p = { sprites: [lookSprite('Moo', { kind: 'mob', mob: 'cow' }, [chain([{ type: 'bl_when_flag' }, { type: 'mc_spawn', fields: { NAME: 'cow' } }])])] };
  const { mod: m } = extractMod(p);
  assert.ok(m.s && m.s[0].look.mob === 'cow', 'the game gets to show the cow');
});
test('MC1 sprites: bad looks and stray fields are refused', () => {
  const base = (s) => code({ v: 1, t: [{ on: 'start', sp: 0, a: [{ do: 'spShow', on: true }] }], s: [s] });
  assert.equal(parseModCode(base({ name: 'x', look: { kind: 'mob', mob: 'cow' } }), MOBS_WL).ok, true);
  for (const bad of [
    { name: 'x', look: { kind: 'mob', mob: 'Cow!' } }, { name: 'x', look: { kind: 'mob', mob: 'cow', color: 'red' } },
    { name: 'x', look: { kind: 'nope' } }, { name: 'x', look: { kind: 'pixels', px: ['zz'] } }, { name: 'x', look: { kind: 'pixels', px: [] } },
    { name: 'x', look: { kind: 'mob', mob: 'cow' }, evil: 1 }, { name: 'x', look: { kind: 'mob', mob: 'cow' }, size: 9999 },
  ]) assert.equal(parseModCode(base(bad), MOBS_WL).ok, false, JSON.stringify(bad));
  assert.equal(parseModCode(code({ v: 1, t: [{ on: 'start', sp: 3, a: [{ do: 'spShow', on: true }] }], s: [{ name: 'x', look: { kind: 'mob', mob: 'cow' } }] }), MOBS_WL).ok, false, 'sp must point at a sprite');
  assert.equal(parseModCode(code({ v: 1, t: [{ on: 'start', a: [{ do: 'spShow', on: true }] }] }), MOBS_WL).ok, false, 'sprite action with no sprite');
});
test('sprite look survives save/load, the shared doc and cleanLook', () => {
  const p = { name: 'P', sprites: [{ id: 's1', ...lookSprite('Moo', { kind: 'mob', mob: 'cow', color: '#112233' }, []) }, { id: 's2', ...lookSprite('Plain', null, []) }] };
  const back = fromData(JSON.parse(JSON.stringify(toData(p))));
  assert.deepEqual(back.sprites[0].look, { kind: 'mob', mob: 'cow', color: '#112233' });
  assert.ok(!back.sprites[1].look);
  const shared = cleanSprite({ id: 's1', name: 'Moo', x: 0, y: 0, dir: 90, size: 100, visible: true, rev: 1, look: { kind: 'mob', mob: 'cow' }, code: JSON.stringify({ blocks: { languageVersion: 0, blocks: [] } }), costumes: [{ name: 'c', size: 16, px: '0'.repeat(256) }] });
  assert.ok(shared, 'shared sprite accepted');
  assert.deepEqual(shared.look, { kind: 'mob', mob: 'cow' });
  assert.equal(cleanLook({ kind: 'mob', mob: '../etc' }), null);
  assert.equal(cleanLook('cow'), null);
});

if (!process.exitCode) console.log(`blocklabrun tests passed (${passed})`);
