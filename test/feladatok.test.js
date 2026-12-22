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

import { gyorsFeladat } from '../src/feladatok.js';

test('gyors feladat: holnap, időpont, név, összeg', () => {
  // 2026-12-03 csütörtök
  assert.deepEqual(gyorsFeladat('holnap 8:00 Krizsán akna 25000', '2026-12-03'), { nev: 'Krizsán akna', datum: '2026-12-04', ido: '08:00', bevetel: 25000 });
});
test('gyors feladat: dátum nélkül ma, időpont nélkül üres', () => {
  assert.deepEqual(gyorsFeladat('anyagot elhozni', '2026-12-03'), { nev: 'Anyagot elhozni', datum: '2026-12-03', ido: '', bevetel: '' });
});
test('gyors feladat: hét napja (a következő), „-kor”, ezres tagolás', () => {
  assert.deepEqual(gyorsFeladat('hétfőn 9-kor Kiss Béla csapcsere 25 000 Ft', '2026-12-03'), { nev: 'Kiss Béla csapcsere', datum: '2026-12-07', ido: '09:00', bevetel: 25000 });
  assert.equal(gyorsFeladat('csütörtök x', '2026-12-03').datum, '2026-12-10');
});
test('gyors feladat: „12.15.” és „dec 20”, „25e”, pontos időpont, du', () => {
  assert.deepEqual(gyorsFeladat('12.15. 7.30 bojlercsere Eger 25e', '2026-12-03'), { nev: 'Bojlercsere Eger', datum: '2026-12-15', ido: '07:30', bevetel: 25000 });
  assert.deepEqual(gyorsFeladat('dec 20 du 3 visszahívni Nagy Annát', '2026-12-03'), { nev: 'Visszahívni Nagy Annát', datum: '2026-12-20', ido: '15:00', bevetel: '' });
  assert.equal(gyorsFeladat('jan 5 felmérés', '2026-12-03').datum, '2027-01-05');
});
test('gyors feladat: a házszám nem összeg, nem időpont', () => {
  assert.deepEqual(gyorsFeladat('holnap Fő u. 12 szifon', '2026-12-03'), { nev: 'Fő u. 12 szifon', datum: '2026-12-04', ido: '', bevetel: '' });
});

test('Kezdőlap: a hét többi napjának feladatai (napok = 7), a nap a mikor', () => {
  const l = [{ id: 'k1', nev: 'a', datum: '2026-12-06' }, { id: 'k2', nev: 'b', datum: '2026-12-10' }, { id: 'k3', nev: 'c', datum: '2026-12-11' }];
  assert.deepEqual(kozeliFeladatok(l, '2026-12-03', 7).map((f) => `${f.id}:${f.mikor}`), ['k1:2026-12-06', 'k2:2026-12-10']);
  assert.deepEqual(kozeliFeladatok(l, '2026-12-03').map((f) => f.id), []);
});

test('kivitelezés típusú bejegyzés: narancs jel, több munkanap hétvége nélkül, Google-ben egész napos', async () => {
  const { feladatNapjai, kivitelezesFeladat } = await import('../src/feladatok.js');
  // 2026-12-10 csütörtök: 3 munkanap = csüt, pént, hétfő
  const f = { id: 'k', nev: 'Molnár Eszter WC javítás', datum: '2026-12-10', ido: '08:00', tipus: 'kivitelezes', napok: 3 };
  assert.ok(kivitelezesFeladat(f));
  assert.deepEqual(feladatNapjai(f), ['2026-12-10', '2026-12-11', '2026-12-14']);
  const e = feladatEsemeny(f);
  assert.equal(e.summary, 'Kivitelezés – Molnár Eszter WC javítás');
  assert.deepEqual([e.start, e.end], [{ date: '2026-12-10' }, { date: '2026-12-15' }]);
  assert.match(e.description, /Kezdés: 08:00/);
  const app = feladatNaptarEsemenyek([f]);
  assert.deepEqual(app.map((x) => [x.id, x.feladatTipus, x.napSzam, x.start.dateTime]), [
    ['feladat-k-1', 'kivitelezes', 1, '2026-12-10T08:00:00'], ['feladat-k-2', 'kivitelezes', 2, '2026-12-11T08:00:00'], ['feladat-k-3', 'kivitelezes', 3, '2026-12-14T08:00:00']]);
  // futás közben nem lejárt, hanem mai
  assert.deepEqual(kozeliFeladatok([f], '2026-12-11').map((x) => x.mikor), ['ma']);
  assert.deepEqual(kozeliFeladatok([f], '2026-12-15').map((x) => x.mikor), ['lejart']);
  // egynapos kivitelezés: egy esemény, a sima feladat változatlan
  assert.equal(feladatNaptarEsemenyek([{ ...f, napok: 1 }]).length, 1);
  const sima = feladatNaptarEsemenyek([{ id: 's', nev: 'Anyag', datum: '2026-12-10' }])[0];
  assert.deepEqual([sima.id, sima.feladatTipus, sima.summary], ['feladat-s', 'feladat', 'Anyag']);
  // ha a név már „Kivitelezés…”-sel kezdődik, nem duplázza
  assert.equal(feladatEsemeny({ ...f, nev: 'Kivitelezés Kiss' }).summary, 'Kivitelezés Kiss');
});

test('több napos sima feladat is: munkanapok hétvége nélkül, külön esemény naponként', async () => {
  const { feladatNapjai } = await import('../src/feladatok.js');
  const f = { id: 't', nev: 'Szabadság', datum: '2026-12-10', napok: 3 };
  assert.deepEqual(feladatNapjai(f), ['2026-12-10', '2026-12-11', '2026-12-14']);
  const app = feladatNaptarEsemenyek([f]);
  assert.deepEqual(app.map((x) => [x.id, x.feladatTipus, x.napSzam]), [['feladat-t-1', 'feladat', 1], ['feladat-t-2', 'feladat', 2], ['feladat-t-3', 'feladat', 3]]);
  const e = feladatEsemeny(f);
  assert.deepEqual([e.summary, e.start, e.end], ['Szabadság', { date: '2026-12-10' }, { date: '2026-12-15' }]);
  assert.deepEqual(kozeliFeladatok([f], '2026-12-14').map((x) => x.mikor), ['ma']);
  // régi mentés (napok nélkül) egynapos marad
  assert.deepEqual(feladatNapjai({ datum: '2026-12-10' }), ['2026-12-10']);
});
