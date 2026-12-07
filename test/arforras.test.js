import { test } from 'node:test';
import assert from 'node:assert/strict';
import { becsultKitoltes, becslesTorles, arForras, becsultDb, ujBecsles } from '../src/arforras.js';

const memoria = { 'a|db': { bolti: 1000, kedvezmenyes: 800, datum: '2026-10-01' }, 'b|m': { bolti: 500 } };

test('becsultKitoltes: csak az üres mezőt tölti, és jelöli', () => {
  const arak = { 'a|db': { bolti: 1200 } };
  const r = becsultKitoltes(['a|db', 'b|m', 'c|db'], arak, memoria, ujBecsles());
  assert.equal(r.db, 2);
  assert.deepEqual(r.arak['a|db'], { bolti: 1200, kedvezmenyes: 800 });
  assert.deepEqual(r.arak['b|m'], { bolti: 500 });
  assert.equal(r.arak['c|db'], undefined);
  assert.deepEqual(r.becsles.tetelek, { 'a|db': { kedvezmenyes: true }, 'b|m': { bolti: true } });
  assert.deepEqual(arak, { 'a|db': { bolti: 1200 } }, 'a bemenet nem változik');
});

test('becsultKitoltes: kikapcsolva vagy jelölés nélkül (régi ajánlat) nem tölt', () => {
  const arak = {};
  assert.equal(becsultKitoltes(['a|db'], arak, memoria, { be: false, tetelek: {} }).db, 0);
  assert.equal(becsultKitoltes(['a|db'], arak, memoria, null).db, 0);
  assert.equal(becsultKitoltes(['a|db'], arak, memoria, null).arak, arak);
  assert.equal(becsultKitoltes(['a|db'], arak, memoria, { be: false, tetelek: {} }, { kenyszer: true }).db, 2);
});

test('becsultKitoltes: ha nincs mit, ugyanazt adja vissza', () => {
  const arak = { 'a|db': { bolti: 1, kedvezmenyes: 1 } };
  const b = ujBecsles();
  const r = becsultKitoltes(['a|db'], arak, memoria, b);
  assert.equal(r.arak, arak);
  assert.equal(r.becsles, b);
});

test('becslesTorles: mezőnként veszi le, az üres tételt törli', () => {
  const b = { be: true, tetelek: { 'a|db': { bolti: true, kedvezmenyes: true } } };
  const b1 = becslesTorles(b, 'a|db', ['bolti']);
  assert.deepEqual(b1.tetelek, { 'a|db': { kedvezmenyes: true } });
  assert.deepEqual(becslesTorles(b1, 'a|db', ['kedvezmenyes']).tetelek, {});
  assert.equal(becslesTorles(b, 'x|db'), b);
});

test('arForras: becsült, friss (PDF), kézi', () => {
  const b = { be: true, tetelek: { 'a|db': { bolti: true } } };
  const f = { kedvezmenyes: { arKulcsok: ['a|db', 'b|m'], mezok: ['kedvezmenyes'] } };
  assert.equal(arForras('a|db', 'bolti', b, f), 'becsult');
  assert.equal(arForras('a|db', 'kedvezmenyes', b, f), 'friss');
  assert.equal(arForras('b|m', 'bolti', b, f), '');
  assert.equal(arForras('c|db', 'bolti', null, null), '');
});

test('becsultDb', () => {
  assert.equal(becsultDb(['a|db', 'b|m'], { tetelek: { 'a|db': { bolti: true }, 'b|m': {} } }), 1);
  assert.equal(becsultDb(['a|db'], null), 0);
});
