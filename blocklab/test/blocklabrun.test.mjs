// Plain node test: node blocklab/test/blocklabrun.test.mjs  (exit code 0 = pass)
import assert from 'node:assert/strict';
import { parseModCode, runMod, MOD_LIMITS } from '../../blocklabrun.js';
import { encodeMod, makeAction, cleanName, PREFIX } from '../modcode.js';
import { extractMod } from '../extract.js';
import { Interp } from '../interp.js';
import { describeProject } from '../summary.js';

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

if (!process.exitCode) console.log(`blocklabrun tests passed (${passed})`);
