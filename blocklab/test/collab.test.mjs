// Plain node test: node blocklab/test/collab.test.mjs  (exit code 0 = pass)
import assert from 'node:assert/strict';
import {
  pickHolder, canEditSprite, togetherPeers, validateMsg, validateDoc, applyRemote, docFromProject, projectFromDoc, spriteToWire,
  hasWork, structKey, MAX_CODE_BYTES, MAX_SPRITES,
} from '../collab.js';

let passed = 0;
const test = (name, fn) => {
  try { fn(); passed++; } catch (e) { console.error('FAIL:', name, '\n ', e.message); process.exitCode = 1; }
};

const peer = (by, sprite, since, extra) => ({ by, isMe: false, kind: 'viewer', presence: { together: true, sprite, tab: 'code', since }, ...extra });
const costume = (n = 3) => ({ name: 'c', size: 16, px: new Array(256).fill(n) });
const block = (type) => ({ blocks: { languageVersion: 0, blocks: [{ type, id: 'b1', x: 0, y: 0 }] } });
const sprite = (id, name, code, rev = 1) => ({ id, name, x: 0, y: 0, dir: 90, size: 100, visible: true, rev, code: code || null, costumes: [costume()] });
const docOf = (sprites, extra) => validateDoc({ ...docFromProject({ name: 'Game', sprites }, 'u_x', 5000), ...extra });
const project = () => ({ name: 'Game', sprites: [sprite('s1', 'Hero'), sprite('s2', 'Cat')] });

test('pickHolder: nobody there means free', () => {
  assert.equal(pickHolder([], 's1', 'u_me'), null);
  assert.equal(pickHolder([peer('u_a', 's2', 1)], 's1', 'u_me'), null);
  assert.equal(pickHolder(null, 's1', 'u_me'), null);
  assert.equal(pickHolder([peer('u_a', 's1', 1)], '', 'u_me'), null);
});
test('pickHolder: the person who arrived first holds it', () => {
  const peers = [peer('u_zed', 's1', 100), peer('u_me', 's1', 200, { isMe: true })];
  assert.equal(pickHolder(peers, 's1', 'u_me'), 'u_zed');
  assert.equal(canEditSprite(peers, 's1', 'u_me'), false);
  assert.equal(canEditSprite([peer('u_zed', 's1', 300), peer('u_me', 's1', 200, { isMe: true })], 's1', 'u_me'), true);
});
test('pickHolder: ties go to the lower user id, the same answer for everyone', () => {
  const peers = [peer('u_b', 's1', 5), peer('u_a', 's1', 5)];
  assert.equal(pickHolder(peers, 's1', 'u_a'), 'u_a');
  assert.equal(pickHolder(peers.slice().reverse(), 's1', 'u_b'), 'u_a');
});
test('pickHolder: alone on a sprite you hold it, a second tab of you does not block you', () => {
  const mine = [peer('u_me', 's1', 1, { isMe: true }), peer('u_me', 's1', 9)];
  assert.equal(pickHolder(mine, 's1', 'u_me'), 'u_me');
});
test('pickHolder: ignores agents, peers with no id, and junk presence', () => {
  const peers = [
    peer('u_agent', 's1', 0, { kind: 'agent' }), peer(null, 's1', 0), { by: 'u_x', presence: null }, { by: 'u_y', presence: { sprite: ['s1'] } },
    null, 7, peer('u_ok', 's1', 3),
  ];
  assert.equal(pickHolder(peers, 's1', 'u_me'), 'u_ok');
  assert.equal(pickHolder([peer('u_nan', 's1', 'soon'), peer('u_b', 's1', 4)], 's1', 'u_me'), 'u_b'); // a bad "since" never wins
});
test('togetherPeers keeps one valid entry per person and marks you', () => {
  const list = togetherPeers([
    peer('u_a', 's1', 1), peer('u_a', 's2', 2), peer('u_me', 's2', 3, { isMe: true }),
    { by: 'u_off', presence: { sprite: 's1' } }, peer('u_bad', '<img>', 1), peer(null, 's1', 1),
  ]);
  assert.deepEqual(list.map((p) => p.id).sort(), ['u_a', 'u_bad', 'u_me']);
  assert.equal(list.find((p) => p.id === 'u_me').isMe, true);
  assert.equal(list.find((p) => p.id === 'u_bad').sprite, null);
});

test('validateMsg accepts a sprite message with any of the three pieces', () => {
  const code = JSON.stringify(block('bl_say_now'));
  assert.deepEqual(validateMsg({ t: 'sprite', sprite: 's1', code, v: 5, extra: 1 }), { t: 'sprite', sprite: 's1', code, v: 5 });
  assert.equal(validateMsg({ t: 'sprite', sprite: 's1', code: '', v: 5 }).code, '');
  const m = validateMsg({ t: 'sprite', sprite: 's1', costumes: [{ name: 'a', size: 16, px: '0'.repeat(256) }], v: 1 });
  assert.equal(m.costumes[0].px.length, 256);
  const p = validateMsg({ t: 'sprite', sprite: 's1', props: { name: 'Hi', x: 99999, y: 'no', dir: -90, size: 5, visible: false }, v: 2 });
  assert.deepEqual(p.props, { name: 'Hi', x: 2000, y: 0, dir: 270, size: 10, visible: false });
  const all = validateMsg({ t: 'sprite', sprite: 's1', code, costumes: m.costumes, props: p.props, v: 3 });
  assert.ok(all.code && all.costumes && all.props);
});
test('validateMsg refuses wrong shapes', () => {
  const code = JSON.stringify(block('bl_say_now'));
  const px16 = '0'.repeat(256);
  const S = (o) => ({ t: 'sprite', sprite: 's1', v: 1, ...o });
  for (const bad of [
    null, 'x', [], {}, { t: 'sprite' }, S({}), { t: 'zap', sprite: 's1', v: 1, code }, S({ code, v: 'x' }), S({ code, v: -1 }), S({ code, v: 1e16 }),
    S({ code, sprite: 's 1' }), S({ code, sprite: '<b>' }), S({ code, sprite: 7 }), S({ code: '{nope' }), S({ code: '[1]' }), S({ code: '{"blocks":5}' }),
    S({ code: { blocks: {} } }), S({ code: 5 }),
    S({ costumes: [] }), S({ costumes: [{ size: 16, px: 'ab' }] }), S({ costumes: [{ size: 8, px: '0'.repeat(64) }] }), S({ costumes: [{ size: 16, px: 'z'.repeat(256) }] }),
    S({ costumes: new Array(31).fill({ size: 16, px: px16 }) }), S({ costumes: 'x' }), S({ props: 'x' }),
    S({ code, costumes: [] }), // one bad piece spoils the whole message
  ]) assert.equal(validateMsg(bad), null, JSON.stringify(bad).slice(0, 80));
});
test('validateMsg caps the code size', () => {
  const big = JSON.stringify({ blocks: { pad: 'x'.repeat(MAX_CODE_BYTES) } });
  assert.equal(validateMsg({ t: 'sprite', sprite: 's1', code: big, v: 1 }), null);
  const ok = JSON.stringify({ blocks: { pad: 'x'.repeat(MAX_CODE_BYTES - 100) } });
  assert.notEqual(validateMsg({ t: 'sprite', sprite: 's1', code: ok, v: 1 }), null);
});

test('doc round trip keeps ids, code, costumes and revs', () => {
  const p = project(); p.sprites[0].code = block('bl_say_now'); p.sprites[0].rev = 42;
  const doc = validateDoc(JSON.parse(JSON.stringify(docFromProject(p, 'u_me', 1000))));
  assert.equal(doc.updatedBy, 'u_me');
  const back = projectFromDoc(doc);
  assert.deepEqual(back.sprites, p.sprites);
  assert.equal(back.name, 'Game');
});
test('validateDoc refuses damaged docs and cleans fields', () => {
  const good = JSON.parse(JSON.stringify(docFromProject(project(), 'u_me', 1)));
  assert.notEqual(validateDoc(good), null);
  assert.equal(validateDoc(null), null);
  assert.equal(validateDoc({ ...good, v: 2 }), null);
  assert.equal(validateDoc({ ...good, sprites: [] }), null);
  assert.equal(validateDoc({ ...good, sprites: [good.sprites[0], good.sprites[0]] }), null); // duplicate id
  assert.equal(validateDoc({ ...good, sprites: new Array(MAX_SPRITES + 1).fill(0).map((_, i) => ({ ...good.sprites[0], id: 's' + i })) }), null);
  assert.equal(validateDoc({ ...good, sprites: [{ ...good.sprites[0], code: 'not json' }] }), null);
  assert.equal(validateDoc({ ...good, name: 'x'.repeat(500), updatedBy: { a: 1 } }).name.length, 40);
  assert.equal(validateDoc({ ...good, updatedBy: { a: 1 } }).updatedBy, '');
});

const M = (o) => validateMsg({ t: 'sprite', v: 10, ...o });
test('applyRemote: a code message changes a sprite you are not holding', () => {
  const p = project();
  const code = JSON.stringify(block('bl_say_now'));
  const r = applyRemote(p, M({ sprite: 's2', code }), 's1');
  assert.deepEqual(r.changed, ['s2']);
  assert.equal(r.project.sprites[1].code.blocks.blocks[0].type, 'bl_say_now');
  assert.equal(r.project.sprites[1].rev, 10);
  assert.equal(p.sprites[1].code, null, 'input is not changed');
  assert.equal(r.project.sprites[0], p.sprites[0], 'untouched sprites are shared');
});
test('applyRemote: never touches the sprite you hold', () => {
  const p = project();
  const r = applyRemote(p, M({ sprite: 's1', code: JSON.stringify(block('bl_say_now')) }), 's1');
  assert.equal(r.project, p); assert.deepEqual(r.changed, []);
});
test('applyRemote: old and unknown messages are ignored', () => {
  const p = project(); p.sprites[1].rev = 50;
  const code = JSON.stringify(block('bl_say_now'));
  assert.equal(applyRemote(p, M({ sprite: 's2', code, v: 50 }), null).project, p);
  assert.equal(applyRemote(p, M({ sprite: 's2', code, v: 49 }), null).project, p);
  assert.equal(applyRemote(p, M({ sprite: 'nope', code, v: 99 }), null).project, p);
  assert.equal(applyRemote(null, { t: 'sprite' }, null).project, null);
  assert.equal(applyRemote(p, null, null).project, p);
});
test('applyRemote: the same content only moves the revision forward', () => {
  const p = project();
  const r = applyRemote(p, M({ sprite: 's2', code: '', v: 9 }), null);
  assert.deepEqual(r.changed, []); assert.equal(r.project.sprites[1].rev, 9);
});
test('applyRemote: costumes and props pieces, alone or together', () => {
  const p = project();
  const px = 'f'.repeat(256);
  let r = applyRemote(p, M({ sprite: 's2', v: 5, costumes: [{ name: 'new', size: 16, px }, { name: 'two', size: 16, px: '1'.repeat(256) }] }), null);
  assert.deepEqual(r.changed, ['s2']);
  assert.equal(r.project.sprites[1].costumes.length, 2);
  assert.equal(r.project.sprites[1].costumes[0].px[0], 15);
  assert.ok(Array.isArray(r.project.sprites[1].costumes[0].px));
  r = applyRemote(r.project, M({ sprite: 's2', v: 6, props: { name: 'Kit', x: 10, y: -5, dir: 0, size: 150, visible: false } }), null);
  assert.equal(r.project.sprites[1].name, 'Kit'); assert.equal(r.project.sprites[1].x, 10); assert.equal(r.project.sprites[1].visible, false);
  assert.equal(r.project.sprites[1].costumes.length, 2, 'costumes kept');
  r = applyRemote(r.project, M({ sprite: 's2', v: 7, code: JSON.stringify(block('bl_say')), props: { name: 'Kit', x: 0, y: 0, dir: 0, size: 150, visible: false } }), null);
  assert.equal(r.project.sprites[1].code.blocks.blocks[0].type, 'bl_say'); assert.equal(r.project.sprites[1].x, 0);
});
test('applyRemote: a dropped message is caught up from the doc (same revision, different content)', () => {
  const p = project(); p.sprites[1].rev = 20; // we heard message v20 (props) but missed an earlier code message
  const remote = sprite('s2', 'Cat', block('bl_say'), 20);
  const r = applyRemote(p, { t: 'doc', doc: docOf([sprite('s1', 'Hero'), remote]) }, null);
  assert.deepEqual(r.changed, ['s2']);
  assert.equal(r.project.sprites[1].code.blocks.blocks[0].type, 'bl_say');
});

test('applyRemote doc: takes newer sprites, keeps the held one, adds and removes', () => {
  const p = project(); p.sprites[0].code = block('bl_say_now'); // I am on s1 with local work
  const remote = [sprite('s1', 'Hero', null, 9), sprite('s2', 'Cat', block('bl_say'), 9), sprite('s3', 'Dog', null, 9)];
  const r = applyRemote(p, { t: 'doc', doc: docOf(remote) }, 's1');
  assert.deepEqual(r.project.sprites.map((s) => s.id), ['s1', 's2', 's3']);
  assert.equal(r.project.sprites[0], p.sprites[0], 'held sprite kept as is');
  assert.equal(r.project.sprites[1].code.blocks.blocks[0].type, 'bl_say');
  assert.deepEqual(r.changed, ['s2']); assert.deepEqual(r.added, ['s3']);
});
test('applyRemote doc: an older doc does not undo newer local state', () => {
  const p = project(); p.sprites[1].code = block('bl_say_now'); p.sprites[1].rev = 100;
  const r = applyRemote(p, { t: 'doc', doc: docOf([sprite('s1', 'Hero', null, 1), sprite('s2', 'Cat', null, 50)]) }, null);
  assert.equal(r.project.sprites[1].code.blocks.blocks[0].type, 'bl_say_now');
  assert.deepEqual(r.changed, []);
});
test('applyRemote doc: a sprite deleted by someone goes away, unless you hold it or just made it', () => {
  const p = project(); p.sprites.push(sprite('s3', 'Dog', null, 1));
  const remote = docOf([sprite('s1', 'Hero', null, 1)], {});
  let r = applyRemote(p, { t: 'doc', doc: remote }, null);
  assert.deepEqual(r.project.sprites.map((s) => s.id), ['s1']); assert.deepEqual(r.removed.sort(), ['s2', 's3']);
  r = applyRemote(p, { t: 'doc', doc: remote }, 's2');
  assert.deepEqual(r.project.sprites.map((s) => s.id), ['s1', 's2']);
  const fresh = project(); fresh.sprites.push(sprite('s9', 'New', null, 9999)); // newer than the doc (updatedAt 5000)
  r = applyRemote(fresh, { t: 'doc', doc: docOf([sprite('s1', 'Hero'), sprite('s2', 'Cat')]) }, null);
  assert.deepEqual(r.project.sprites.map((s) => s.id), ['s1', 's2', 's9']);
});
test('applyRemote doc: sprites you deleted stay deleted', () => {
  const p = { name: 'Game', sprites: [sprite('s1', 'Hero')] };
  const r = applyRemote(p, { t: 'doc', doc: docOf([sprite('s1', 'Hero'), sprite('s2', 'Cat', null, 9)]) }, null, { deleted: new Set(['s2']) });
  assert.deepEqual(r.project.sprites.map((s) => s.id), ['s1']);
});
test('applyRemote doc: renames the project, follows the new order, never leaves no sprites', () => {
  const p = project();
  const r = applyRemote(p, { t: 'doc', doc: docOf([sprite('s2', 'Cat'), sprite('s1', 'Hero')], { name: 'Better' }) }, null);
  assert.equal(r.project.name, 'Better'); assert.equal(r.renamedProject, true);
  assert.deepEqual(r.project.sprites.map((s) => s.id), ['s2', 's1']);
  const same = applyRemote(p, { t: 'doc', doc: docOf([sprite('s1', 'Hero'), sprite('s2', 'Cat')]) }, null);
  assert.equal(same.project, p, 'an identical doc changes nothing');
});

test('hasWork, structKey and spriteToWire', () => {
  assert.equal(hasWork(project()), false);
  const p = project(); p.sprites[0].code = block('bl_say_now');
  assert.equal(hasWork(p), true);
  assert.notEqual(structKey(p), structKey({ ...p, name: 'Other' }));
  assert.equal(spriteToWire(p.sprites[0]).code, JSON.stringify(block('bl_say_now')));
  assert.equal(spriteToWire(p.sprites[1]).code, '');
});

console.log(passed + ' collab tests passed');
