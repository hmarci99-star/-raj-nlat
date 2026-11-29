import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bevetelOsszesites } from '../src/bevetel.js';

const ajanlatok = [
  { allapot: 'elfogadva', datum: '2026-11-03', osszeg: { vegosszeg: 500000 } },
  { allapot: 'kesz', datum: '2026-05-10', osszeg: { vegosszeg: 300000 } },
  { allapot: 'elkuldve', datum: '2026-11-20', osszeg: { vegosszeg: 900000 } },
  { allapot: 'elfogadva', datum: '2025-12-01', osszeg: { vegosszeg: 100000 } },
];
const kezi = [
  { id: 'a', datum: '2026-11-15', nev: 'Csapcsere készpénz', osszeg: 25000 },
  { id: 'b', datum: '2026-02-01', nev: 'Korrekció', osszeg: -10000 },
  { id: 'c', datum: '2025-06-01', nev: 'Régi', osszeg: 7000 },
];

test('bevétel: elfogadott ajánlatok + kézi tételek, évre és a mostani hónapra', () => {
  const e = bevetelOsszesites(ajanlatok, kezi, '2026', '2026-11-29');
  assert.equal(e.ajanlatokbol, 800000);
  assert.equal(e.kezi, 15000);
  assert.equal(e.osszes, 815000);
  assert.equal(e.honapban, 525000);
  assert.deepEqual(e.keziTetelek.map((k) => k.id), ['a', 'b']);
  assert.equal(bevetelOsszesites(ajanlatok, kezi, 'mind', '2026-11-29').osszes, 922000);
});
