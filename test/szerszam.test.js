import { test } from 'node:test';
import assert from 'node:assert/strict';
import { szerszamTisztit, szerszamLista, teljesPakolas, szerszamJavaslatok, szerszamKulcs, SZERSZAM_ALAP } from '../src/pakolas.js';
import { pipaValtas } from '../src/pakolas.js';

test('szerszámlista: tisztítás, egyszer, kis-nagybetűtől függetlenül', () => {
  assert.deepEqual(szerszamTisztit([' Létra ', 'létra', '', null, 'Fúró  gép', 'x'.repeat(50)]), ['Létra', 'Fúró gép', 'x'.repeat(40)]);
  assert.deepEqual(szerszamTisztit(undefined), []);
});

test('szerszámok a pakolásban: az anyaggal együtt számítanak, a hiányzók külön', () => {
  const sorok = [{ cikk: 'Cső', egyseg: 'm', mennyiseg: 5 }, { cikk: 'Idom', egyseg: 'db', mennyiseg: 2 }];
  let pipak = {};
  let l = teljesPakolas(sorok, ['Létra', 'Fúrógép'], pipak);
  assert.equal(l.osszes, 4); assert.equal(l.db, 0); assert.deepEqual(l.hianyzoSzerszam, ['Létra', 'Fúrógép']);
  pipak = pipaValtas(pipak, szerszamKulcs('létra'), true);
  l = teljesPakolas(sorok, ['Létra', 'Fúrógép'], pipak);
  assert.equal(l.db, 1); assert.deepEqual(l.hianyzoSzerszam, ['Fúrógép']);
  assert.deepEqual(szerszamLista(['Létra'], pipak), [{ nev: 'Létra', kulcs: 'szerszam|létra', megvan: true }]);
  // anyaglista nélkül (pl. csak munkadíjas munka) is működik
  l = teljesPakolas(null, ['Létra'], pipak);
  assert.equal(l.osszes, 1); assert.ok(l.kesz);
  // szerszám nélkül a régi viselkedés
  assert.equal(teljesPakolas(sorok, undefined, {}).osszes, 2);
  assert.equal(teljesPakolas(null, [], {}).kesz, false);
});

test('javaslatok: a használt elöl, a felvett kimarad', () => {
  const j = szerszamJavaslatok(['Szintező', 'Létra'], ['létra']);
  assert.equal(j[0], 'Szintező');
  assert.ok(!j.some((x) => x.toLowerCase() === 'létra'));
  assert.equal(j.length, 1 + SZERSZAM_ALAP.length - 1);
});
