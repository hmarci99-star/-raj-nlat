import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feladatEsemeny, feladatNaptarEsemenyek, kozeliFeladatok } from '../src/feladatok.js';
import { osszefesul } from '../src/naptarnezet.js';

const feladatok = [
  { id: 'f1', nev: 'Anyagot elhozni', datum: '2026-12-03', ido: '08:30' },
  { id: 'f2', nev: 'Visszahívni Kiss Bélát', datum: '2026-12-04' },
  { id: 'f3', nev: 'Számlát kiküldeni', datum: '2026-12-01' },
  { id: 'f4', nev: 'Kész dolog', datum: '2026-12-03', kesz: true },
  { id: 'f5', nev: 'Jövő heti', datum: '2026-12-10' },
];

test('feladat a Google Naptárba: időponttal órára, anélkül egész napos; saját jelöléssel', () => {
  const e = feladatEsemeny(feladatok[0]);
  assert.deepEqual(e.start, { dateTime: '2026-12-03T08:30:00', timeZone: 'Europe/Budapest' });
  assert.deepEqual(e.end, { dateTime: '2026-12-03T09:30:00', timeZone: 'Europe/Budapest' });
  assert.equal(e.extendedProperties.private.arajanlatFeladat, 'f1');
  const n = feladatEsemeny(feladatok[1]);
  assert.deepEqual([n.start, n.end], [{ date: '2026-12-04' }, { date: '2026-12-05' }]);
  assert.equal(feladatEsemeny(feladatok[3]).summary, '✓ Kész dolog');
});

test('Kezdőlap: lejárt, mai, holnapi nem kész feladatok időrendben', () => {
  assert.deepEqual(kozeliFeladatok(feladatok, '2026-12-03').map((f) => `${f.id}:${f.mikor}`), ['f3:lejart', 'f1:ma', 'f2:holnap']);
});

test('az app naptárában megjelennek, a Google-ben felvitt példányuk nem duplázódik', () => {
  const sajat = feladatNaptarEsemenyek(feladatok);
  assert.equal(sajat.length, 5);
  assert.deepEqual(sajat[0].start, { dateTime: '2026-12-03T08:30:00' });
  const minden = osszefesul(sajat, [{ id: 'g', summary: 'Anyagot elhozni', start: { dateTime: '2026-12-03T08:30:00+01:00' }, end: { dateTime: '2026-12-03T09:30:00+01:00' }, extendedProperties: { private: { arajanlatFeladat: 'f1' } } }]);
  assert.equal(minden.length, 5);
});
