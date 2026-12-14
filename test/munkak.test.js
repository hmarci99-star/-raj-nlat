import { test } from 'node:test';
import assert from 'node:assert/strict';
import { munkaCsoportok, munkaAllasa, hanyadikNap, SZAKASZOK } from '../src/munkak.js';

const ma = '2026-12-14'; // hétfő
const kiv = (idopont, idotartam, kezdesIdo = '') => ({ adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont, idotartam, kezdesIdo } } } });
const r = (id, allapot, extra = {}) => ({ id, allapot, ugyfel: `Ügyfél ${id}`, modositva: '2026-12-01T10:00:00Z', osszeg: { vegosszeg: 100000 }, ...extra });

test('munkák: csoportok a következő lépés szerint, a mai munka külön', () => {
  const lista = [
    r('ma', 'elfogadva', kiv('2026-12-14', 3, '08:00')),
    r('ma2', 'kivitelezes', kiv('2026-12-11', 3)), // péntek, hétfő, kedd → ma a 2. nap
    r('utem', 'elfogadva'),
    r('dont', 'elkuldve'),
    r('fiz', 'kesz', { reszletek: [{ id: '1', osszeg: 30000, fizetve: '2026-12-01' }, { id: '2', osszeg: 70000 }] }),
    r('fizetve', 'kesz', { reszletek: [{ id: '1', osszeg: 100000, fizetve: '2026-12-10' }] }),
    r('regi-kesz', 'kesz'), // részletek nélkül: nem tudjuk, nem kerül a fizetésre várók közé
    r('kov', 'elfogadva', kiv('2026-12-17', 1)),
    r('kov0', 'elfogadva', kiv('2026-12-15', 2)),
    r('lezar', 'kivitelezes', kiv('2026-12-08', 2)),
    r('keszul', 'felmeres'),
    r('el', 'elutasitva'),
    { allapot: 'elfogadva' }, // azonosító nélkül: kimarad
  ];
  const m = munkaCsoportok(lista, ma);
  assert.deepEqual(m.ma.map((x) => x.id), ['ma', 'ma2']); // az órás elöl
  assert.deepEqual(m.csoportok.map((c) => c.kod), ['lezaras', 'utemezes', 'dontes', 'fizetes', 'kovetkezo', 'keszul']);
  const cs = Object.fromEntries(m.csoportok.map((c) => [c.kod, c.tetelek.map((x) => x.id)]));
  assert.deepEqual(cs.kovetkezo, ['kov0', 'kov']);
  assert.deepEqual(cs.fizetes, ['fiz']);
  assert.deepEqual(cs.lezaras, ['lezar']);
  assert.equal(m.lezartDb, 3); // fizetve, regi-kesz, el
});

test('munkák: üres lista, üres csoportok kimaradnak', () => {
  assert.deepEqual(munkaCsoportok([], ma), { ma: [], csoportok: [], lezartDb: 0 });
  assert.deepEqual(munkaCsoportok(undefined, ma).csoportok, []);
});

test('munka szakasza és a hányadik nap', () => {
  assert.equal(SZAKASZOK.length, 6);
  assert.equal(munkaAllasa(r('a', 'felmeres'), ma), 0);
  assert.equal(munkaAllasa(r('a', 'elkuldve'), ma), 1);
  assert.equal(munkaAllasa(r('a', 'elfogadva'), ma), 2);
  assert.equal(munkaAllasa(r('a', 'elfogadva', kiv('2026-12-14', 3)), ma), 3);
  assert.equal(munkaAllasa(r('a', 'kesz'), ma), 4);
  assert.equal(munkaAllasa(r('a', 'kesz', { reszletek: [{ id: '1', osszeg: 100000, fizetve: '2026-12-10' }] }), ma), 5);
  assert.equal(munkaAllasa(r('a', 'elutasitva'), ma), -1);
  assert.deepEqual(hanyadikNap(r('a', 'elfogadva', kiv('2026-12-11', 3)), ma), { nap: 2, napok: 3 });
  assert.equal(hanyadikNap(r('a', 'elfogadva', kiv('2026-12-20', 1)), ma), null);
  assert.equal(hanyadikNap(r('a', 'elfogadva'), ma), null);
});
