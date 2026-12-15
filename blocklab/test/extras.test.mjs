// node blocklab/test/extras.test.mjs : send to Claude, shapes, and the stage/sounds/variables/monitors in the shared project
import assert from 'node:assert/strict';
import { buildMessage, sendProject, byteLength, MAX_BYTES, SERVER, TOOL, SESSION_ID } from '../sendclaude.js';
import { line, rect, ellipse, flip } from '../shapes.js';
import { validateDoc, docFromProject, projectFromDoc, validateMsg, applyRemote } from '../collab.js';
import { shrinkSounds, cleanMonitors } from '../projdata.js';

let passed = 0;
const test = async (n, f) => { try { await f(); passed++; } catch (e) { console.error('FAIL:', n, '\n ', e.message); process.exitCode = 1; } };
const mcp = (over = {}) => { const calls = []; return { calls, listTools: async () => ({ servers: [{ server: SERVER, tools: [{ name: TOOL }] }] }), callTool: async (s, t, i) => { calls.push([s, t, i]); return {}; }, ...over }; };

await test('send: success calls send_message once with the session id and prefixed text', async () => {
  const m = mcp(); const r = await sendProject('hello', async () => m);
  assert.deepEqual(r, { ok: true }); assert.equal(m.calls.length, 1);
  assert.equal(m.calls[0][0], SERVER); assert.equal(m.calls[0][1], TOOL); assert.equal(m.calls[0][2].session_id, SESSION_ID);
  assert.ok(m.calls[0][2].message.startsWith('🧩 Block Lab project from the coder:'));
});
await test('send: no mcp, missing tool and a rejection each give a reason and do not retry', async () => {
  assert.deepEqual(await sendProject('x', async () => null), { ok: false, reason: 'unavailable' });
  assert.deepEqual(await sendProject('x', async () => { throw new Error('no'); }), { ok: false, reason: 'unavailable' });
  const none = mcp({ listTools: async () => ({ servers: [{ server: SERVER, tools: [] }] }) });
  assert.deepEqual(await sendProject('x', async () => none), { ok: false, reason: 'no-tool' });
  let n = 0; const rej = mcp({ callTool: async () => { n++; const e = new Error('denied'); e.code = 'not_granted'; throw e; } });
  assert.deepEqual(await sendProject('x', async () => rej), { ok: false, reason: 'not_granted' }); assert.equal(n, 1);
});
await test('send: the message is capped at 60 KB without cutting an emoji', async () => {
  const msg = buildMessage('🙂'.repeat(60000));
  assert.ok(byteLength(msg) <= MAX_BYTES); assert.ok(msg.includes('[cut:')); assert.ok(!/[\ud800-\udbff]\n/.test(msg));
  assert.equal(buildMessage('hi'), '🧩 Block Lab project from the coder:\n\nhi');
});
await test('shapes: line, rect, ellipse and flip', async () => {
  const n = 8; const px = new Array(n * n).fill(0);
  line(px, n, 0, 0, 7, 7, 1); assert.equal(px[0], 1); assert.equal(px[63], 1);
  const p2 = new Array(n * n).fill(0); rect(p2, n, 1, 1, 4, 4, 2, false); assert.equal(p2[1 * n + 1], 2); assert.equal(p2[2 * n + 2], 0);
  const p3 = new Array(n * n).fill(0); rect(p3, n, 1, 1, 4, 4, 2, true); assert.equal(p3[2 * n + 2], 2);
  const p4 = new Array(n * n).fill(0); ellipse(p4, n, 0, 0, 7, 7, 3, true); assert.equal(p4[3 * n + 3], 3); assert.equal(p4[0], 0);
  const p5 = new Array(n * n).fill(0); p5[0] = 5; assert.equal(flip(p5, n, true)[7], 5); assert.equal(flip(p5, n, false)[56], 5);
});

const sprite = (id) => ({ id, name: id, x: 0, y: 0, dir: 90, size: 100, visible: true, rev: 1, code: null, costumes: [{ name: 'c', size: 16, px: new Array(256).fill(3) }], sounds: [{ name: 'mine', kind: 'speech', text: 'hi there', voice: { pitch: 1, rate: 1 }, sing: true }] });
await test('shared project keeps the stage, sounds (speech too), variables and monitors', async () => {
  const proj = { name: 'G', sprites: [sprite('s1')], stage: { name: 'Stage', code: null, costumes: [{ name: 'b', size: 16, px: new Array(256).fill(1) }], sounds: [{ name: 'p', kind: 'lib', id: 'pop' }] },
    variables: [{ id: 'v1', name: 'score', type: '' }], monitors: [{ k: 'var', name: 'score', mode: 'slider', min: 0, max: 10 }] };
  const doc = validateDoc(docFromProject(proj, 'u_a', 1000));
  assert.ok(doc, 'valid doc');
  const back = projectFromDoc(doc);
  assert.equal(back.sprites[0].sounds[0].text, 'hi there'); assert.equal(back.stage.sounds[0].id, 'pop');
  assert.equal(back.variables[0].name, 'score'); assert.equal(back.monitors[0].mode, 'slider');
});
await test('shrinkSounds drops the biggest recordings first, speech and library stay', async () => {
  const big = 'data:audio/webm;base64,' + 'A'.repeat(1000); const small = 'data:audio/webm;base64,' + 'A'.repeat(100);
  const t = { sounds: [{ name: 'big', kind: 'rec', data: big }, { name: 'small', kind: 'rec', data: small }, { name: 'say', kind: 'speech', text: 'x', voice: { pitch: 1, rate: 1 } }] };
  let calls = 0; const r = shrinkSounds([t], () => calls++ >= 1);
  assert.deepEqual(r, ['big']); assert.equal(t.sounds.find((s) => s.name === 'small').data, small); assert.equal(t.sounds.find((s) => s.name === 'say').kind, 'speech');
});
await test('monitors are cleaned', async () => {
  const m = cleanMonitors([{ k: 'var', name: 'a', mode: 'bogus', min: 5, max: 1 }, { k: 'x', name: 'b' }, 7]);
  assert.equal(m.length, 2); assert.equal(m[0].mode, 'normal'); assert.ok(m[0].max > m[0].min); assert.equal(m[1].k, 'var');
});
console.log(`extras tests passed (${passed})`);
