import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anyagCsoportok, arresSzazalek, szamolasArak, arresOsszegzes } from '../src/anyagnezet.js';
import { ajanlat, tetelKulcs } from '../src/arak.js';

const sorok = [
  { cikk: 'Rehau Rautitan Stabil cső 16,2x2,6 mm', egyseg: 'fm', mennyiseg: 25 },
  { cikk: 'Rehau PX 20-16-20 T-idom', egyseg: 'db', mennyiseg: 3 },
  { cikk: 'Pipelife KAB lefolyóív 32/87°', egyseg: 'db', mennyiseg: 2 },
  { cikk: 'Sarokszelep 1/2"', egyseg: 'db', mennyiseg: 1 },
];
const arak = {
  [tetelKulcs(sorok[0])]: { bolti: 1180.4, kedvezmenyes: 900 },
  [tetelKulcs(sorok[1])]: { bolti: 2450 },
};

test('anyagCsoportok: kategóriák sorrendben, egész Ft sorösszeg, ár nélküli tétel jelölve', () => {
  const cs = anyagCsoportok(sorok, arak);
  assert.deepEqual(cs.map((c) => c.nev), ['Lefolyó', 'Csövek, csőhéjak', 'Idomok, falikorongok', 'Szerelvények, egyéb']);
  const cso = cs.find((c) => c.nev === 'Csövek, csőhéjak');
  assert.equal(cso.sorok[0].osszeg, Math.round(1180.4 * 25));
  assert.equal(cso.osszeg, 29510);
  const lef = cs.find((c) => c.nev === 'Lefolyó');
  assert.equal(lef.sorok[0].egysegar, null);
  assert.equal(lef.sorok[0].osszeg, null);
  assert.equal(lef.arazatlan, 1);
  assert.equal(lef.osszeg, 0);
  // az eredeti sorok nem változnak
  assert.equal(sorok[0].osszeg, undefined);
});

test('arresSzazalek: nincs / % / fix Ft (arányosan a bolti összegre)', () => {
  assert.equal(arresSzazalek('', 10, 1000), 0);
  assert.equal(arresSzazalek('szazalek', '12,5', 1000), 12.5);
  assert.equal(arresSzazalek('szazalek', -5, 1000), 0);
  assert.equal(arresSzazalek('ft', 5000, 50000), 10);
  assert.equal(arresSzazalek('ft', 5000, 0), 0);
  assert.equal(arresSzazalek('ft', '', 50000), 0);
});

test('saját árrés: fix Ft felár egész forintra, a haszonban is megjelenik; árrés nélkül az árak változatlanok', () => {
  const munkadij = { osszesen: 100000, sorok: [] };
  assert.equal(szamolasArak(arak, false), arak);
  const alap = ajanlat(munkadij, sorok, szamolasArak(arak, true), {}).anyagBolti;
  const sz = arresSzazalek('ft', 5000, alap);
  const a = ajanlat(munkadij, sorok, szamolasArak(arak, true), { anyagKezelesSzazalek: sz });
  assert.ok(Math.abs(a.anyagBolti - (alap + 5000)) <= 2, `${a.anyagBolti} ≈ ${alap + 5000}`);
  assert.ok(Number.isInteger(a.anyagBolti) && Number.isInteger(a.vegosszeg));
  const o = arresOsszegzes(a);
  // beszerzés: a cső kedvezményes ára + a T-idom bolti ára (nincs kedvezményes)
  assert.equal(o.beszerzes, 900 * 25 + 2450 * 3);
  assert.equal(o.ugyfelnek, a.anyagBolti);
  assert.equal(o.arres, a.anyagBolti - o.beszerzes);
  assert.equal(a.haszon, o.arres);
});

test('arresOsszegzes: árrés nélkül a bolti és a kedvezményes ár különbsége; csak munkadíjnál nulla', () => {
  const a = ajanlat({ osszesen: 0, sorok: [] }, sorok, arak, {});
  const o = arresOsszegzes(a);
  assert.equal(o.ugyfelnek, Math.round(1180.4 * 25) + 2450 * 3);
  assert.equal(o.beszerzes, 900 * 25 + 2450 * 3);
  assert.equal(o.arres, Math.round(1180.4 * 25) - 900 * 25);
  const csak = arresOsszegzes(ajanlat({ osszesen: 0, sorok: [] }, sorok, arak, { csakMunkadij: true }));
  assert.deepEqual(csak, { beszerzes: 0, arres: 0, ugyfelnek: 0, szazalek: null });
});
