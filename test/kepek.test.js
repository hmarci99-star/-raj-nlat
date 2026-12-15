import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kepMeret, base64Resz, elferoKepek, MAX_KEP, MAX_OLDAL, JPEG_MINOSEG } from '../src/kepek.js';
import { AI_RENDSZER } from '../src/ai.js';

test('képméret: a hosszabbik oldal legfeljebb 1200 px, arányosan; kisebbet nem nagyít', () => {
  assert.equal(MAX_OLDAL, 1200);
  assert.equal(JPEG_MINOSEG, 0.78);
  assert.deepEqual(kepMeret(4032, 3024), { szel: 1200, mag: 900 }); // fekvő telefonfotó
  assert.deepEqual(kepMeret(3024, 4032), { szel: 900, mag: 1200 }); // álló
  assert.deepEqual(kepMeret(800, 600), { szel: 800, mag: 600 });
  assert.deepEqual(kepMeret(1200, 1200), { szel: 1200, mag: 1200 });
  assert.deepEqual(kepMeret(5000, 10), { szel: 1200, mag: 2 });
});

test('base64: a data URL előtagja levágva, a Worker formátumához', () => {
  assert.equal(base64Resz('data:image/jpeg;base64,/9j/4AAQ'), '/9j/4AAQ');
  assert.equal(base64Resz('/9j/4AAQ'), '/9j/4AAQ');
});

test('legfeljebb 6 kép: csak annyi fér be, amennyi még hiányzik', () => {
  assert.equal(MAX_KEP, 6);
  assert.deepEqual(elferoKepek(['a', 'b', 'c'], 0), ['a', 'b', 'c']);
  assert.deepEqual(elferoKepek(['a', 'b', 'c'], 4), ['a', 'b']);
  assert.deepEqual(elferoKepek(['a'], 6), []);
});

test('az AI rendszerszövege kitér a helyszíni fotókra', () => {
  assert.match(AI_RENDSZER, /fotó/i);
  assert.match(AI_RENDSZER, /átalakító/);
});
