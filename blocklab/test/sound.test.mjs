// node blocklab/test/sound.test.mjs : the sound model (library, recordings, spoken sounds)
import assert from 'node:assert/strict';
import { cleanSound, cleanSounds, speechText, speechPlan, speechSecs, soundsForMessage, soundsKey, mergeSounds, cleanVoice } from '../projdata.js';

let passed = 0;
const test = (n, f) => { try { f(); passed++; } catch (e) { console.error('FAIL:', n, '\n ', e.message); process.exitCode = 1; } };

test('speech sounds are cleaned and kept whole', () => {
  const s = cleanSound({ name: 'hi', kind: 'speech', text: '  Hello\n  there  ', voice: { pitch: 9, rate: 0 }, sing: 1 }, 0);
  assert.deepEqual(s, { name: 'hi', kind: 'speech', text: 'Hello there', voice: { pitch: 2, rate: 0.5 }, sing: true });
  assert.equal(cleanSound({ name: 'x', kind: 'speech', text: '   ' }, 0), null);
  assert.equal(speechText('a'.repeat(500)).length, 200);
  assert.deepEqual(cleanVoice(null), { pitch: 1, rate: 1 });
  assert.equal(cleanSounds([{ kind: 'speech', text: 'yo' }, { kind: 'bogus' }]).length, 1);
});
test('speech sounds travel in messages (they are small) and compare by words', () => {
  const l = cleanSounds([{ name: 'a', kind: 'speech', text: 'hello', voice: { pitch: 1.5, rate: 1 }, sing: true }]);
  assert.deepEqual(soundsForMessage(l), l);
  const l2 = cleanSounds([{ name: 'a', kind: 'speech', text: 'hellO', voice: { pitch: 1.5, rate: 1 }, sing: true }]);
  assert.notEqual(soundsKey(l), soundsKey(l2));
  assert.deepEqual(mergeSounds(l, []), l);
});
test('speech plan: plain is one utterance, singing varies the pitch word by word', () => {
  const plain = speechPlan({ text: 'one two three', voice: { pitch: 1, rate: 1 } }, 0);
  assert.equal(plain.length, 1); assert.equal(plain[0].text, 'one two three');
  const sung = speechPlan({ text: 'one two three', voice: { pitch: 1, rate: 1 }, sing: true }, 0);
  assert.deepEqual(sung.map((p) => p.text), ['one', 'two', 'three']);
  assert.equal(new Set(sung.map((p) => p.pitch)).size, 3);
  assert.ok(sung.every((p) => p.pitch >= 0 && p.pitch <= 2));
  assert.ok(speechPlan({ text: 'hi', voice: { pitch: 1, rate: 1 } }, 120)[0].pitch > 1);
  assert.deepEqual(speechPlan({ text: '' }, 0), []);
  assert.ok(speechSecs({ text: 'a b c d', voice: { pitch: 1, rate: 1 } }) > speechSecs({ text: 'a', voice: { pitch: 1, rate: 1 } }));
});
console.log(`sound tests passed (${passed})`);
