import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anyagPillanat, pakoloLista, pipaValtas, pakolasElerheto } from '../src/pakolas.js';

const sorok = [
  { cikk: 'Rehau cső 16', egyseg: 'm', mennyiseg: 25, bolti: 900, plusz: false },
  { cikk: 'Sarokszelep', egyseg: 'db', mennyiseg: 4 },
  { cikk: 'Törölt', egyseg: 'db', mennyiseg: 0 },
  { cikk: 'Csaptelep', mennyiseg: 1 },
];

test('anyagPillanat: csak név, egység, mennyiség; a 0 kimarad', () => {
  assert.deepEqual(anyagPillanat(sorok), [
    { cikk: 'Rehau cső 16', egyseg: 'm', mennyiseg: 25 },
    { cikk: 'Sarokszelep', egyseg: 'db', mennyiseg: 4 },
    { cikk: 'Csaptelep', egyseg: 'db', mennyiseg: 1 },
  ]);
  assert.deepEqual(anyagPillanat(null), []);
});

test('pakoloLista: számolás, a listán már nem szereplő pipa nem számít', () => {
  const l = pakoloLista(sorok, { 'Sarokszelep|db': true, 'Régi tétel|db': true });
  assert.equal(l.osszes, 3);
  assert.equal(l.db, 1);
  assert.equal(l.kesz, false);
  assert.deepEqual(l.tetelek.map((t) => t.megvan), [false, true, false]);
  const k = pakoloLista(sorok, { 'Rehau cső 16|m': true, 'Sarokszelep|db': true, 'Csaptelep|db': true });
  assert.equal(k.kesz, true);
  assert.equal(pakoloLista([], {}).kesz, false);
});

test('pipaValtas', () => {
  const a = pipaValtas(undefined, 'x|db');
  assert.deepEqual(a, { 'x|db': true });
  assert.deepEqual(pipaValtas(a, 'x|db'), {});
  assert.deepEqual(pipaValtas(a, 'x|db', true), { 'x|db': true });
  assert.deepEqual(a, { 'x|db': true }, 'a bemenet nem változik');
});

test('pakolasElerheto: csak elfogadott, nem régi', () => {
  assert.equal(pakolasElerheto({ allapot: 'elfogadva' }), true);
  assert.equal(pakolasElerheto({ allapot: 'kivitelezes' }), true);
  assert.equal(pakolasElerheto({ allapot: 'elkuldve' }), false);
  assert.equal(pakolasElerheto({ allapot: 'elfogadva', regi: true }), false);
  assert.equal(pakolasElerheto(null), false);
});
