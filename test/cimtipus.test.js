import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cimTipus } from '../src/naptarnezet.js';

test('cím típusa a színjelöléshez', () => {
  assert.deepEqual(cimTipus('Kivitelezés: Szabó Henrietta'), { tipus: 'kivitelezes', cim: 'Szabó Henrietta', reszlet: '' });
  assert.deepEqual(cimTipus('Kivitelezés – Molnár Eszter'), { tipus: 'kivitelezes', cim: 'Molnár Eszter', reszlet: '' });
  assert.deepEqual(cimTipus('Kivitelezés Velem 10 ora'), { tipus: 'kivitelezes', cim: 'Velem 10 ora', reszlet: '' });
  assert.deepEqual(cimTipus('Kivitelezés (2. nap / 3): Kiss Béla'), { tipus: 'kivitelezes', cim: 'Kiss Béla', reszlet: '2. nap / 3' });
  assert.deepEqual(cimTipus('felmérés: Nagy'), { tipus: 'felmeres', cim: 'Nagy', reszlet: '' });
  assert.deepEqual(cimTipus('FELMÉRÉS Kovács'), { tipus: 'felmeres', cim: 'Kovács', reszlet: '' });
  assert.deepEqual(cimTipus('Kivitelezés'), { tipus: 'kivitelezes', cim: 'Kivitelezés', reszlet: '' });
  assert.equal(cimTipus('Kivitelezési terv átnézése'), null); // nem előtag
  assert.equal(cimTipus('Utolsó nap'), null);
  assert.equal(cimTipus(undefined), null);
});
