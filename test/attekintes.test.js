import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kozelgoTetelek, mozgasok, figyelmeztetesek } from '../src/attekintes.js';

const kiv = (idopont, idotartam) => ({ adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont, idotartam } } } });
const MA = '2026-12-06'; // vasárnap
const ajanlatok = [
  { id: 'jov', ugyfel: 'Jövő hét', allapot: 'elfogadva', osszeg: { vegosszeg: 400000, munkadij: 150000 }, ...kiv('2026-12-09T07:00', 2) },
  { id: 'tavol', ugyfel: 'Távoli', allapot: 'elfogadva', osszeg: { vegosszeg: 1, munkadij: 1 }, ...kiv('2027-02-01T07:00', 1) },
  { id: 'kesz', ugyfel: 'Kész munka', allapot: 'elfogadva', osszeg: { vegosszeg: 300000, munkadij: 120000 }, ...kiv('2026-12-02T07:00', 1),
    reszletek: [{ id: 'r1', nev: 'Előleg', osszeg: 100000, fizetve: '2026-11-20' }, { id: 'r2', nev: 'Végszámla', osszeg: 200000, hatarido: '2026-12-04' }] },
  { id: 'nk', ugyfel: 'Nincs kezdés', allapot: 'elfogadva', osszeg: { vegosszeg: 50000, munkadij: 50000 } },
  { id: 'kuld', ugyfel: 'Elküldve', allapot: 'elkuldve', osszeg: { vegosszeg: 90000 } },
];
const kezi = [{ id: 'k1', datum: '2026-12-01', nev: 'Csapcsere', osszeg: 25000 }, { id: 'k2', datum: '2026-12-03', nev: 'Benzin', osszeg: -8000 }, { id: 'k3', datum: '2026-12-20', osszeg: 5000 }];
const tartozasok = [
  { id: 't1', irany: 'nekem', kinek: 'Kovács', osszeg: 60000, hatarido: '2026-12-01' },
  { id: 't2', kinek: 'Bolt', osszeg: 40000, hatarido: '2026-12-10' },
  { id: 't3', irany: 'nekem', kinek: 'Fizetett', osszeg: 10000, kifizetve: true, kifizetveDatum: '2026-12-05' },
];

test('közelgő: a 14 napon belüli munkák, a nyitott részletek és tartozások határidő szerint', () => {
  const k = kozelgoTetelek(ajanlatok, tartozasok, MA);
  assert.deepEqual(k.map((x) => `${x.tipus}:${x.id}`), ['tartozas:t1', 'reszlet:r2', 'munka:jov', 'tartozas:t2']);
  assert.equal(k[0].lejart, true);
  assert.equal(k[1].ajanlatId, 'kesz');
  assert.equal(k[3].elojel, -1);
  assert.equal(k[2].osszeg, 400000);
});

test('mozgások: a legfrissebb elöl, a munkánál a profit, a részlet és a tartozás csak tájékoztató', () => {
  const m = mozgasok(ajanlatok, kezi, tartozasok, MA);
  assert.deepEqual(m.map((x) => `${x.tipus}:${x.id}`), ['tartozas:t3', 'kezi:k2', 'munka:kesz', 'kezi:k1', 'reszlet:r1']);
  assert.equal(m[1].elojel, -1); assert.equal(m[1].osszeg, 8000);
  assert.equal(m[2].osszeg, 120000); assert.equal(m[2].szamit, true);
  assert.equal(m[4].szamit, false);
  assert.equal(mozgasok(ajanlatok, kezi, tartozasok, MA, { limit: 2 }).length, 2);
});

test('figyelmeztetések: kezdés nélküli, döntésre váró, lejárt tartozás', () => {
  const f = figyelmeztetesek(ajanlatok, tartozasok, MA);
  assert.deepEqual(f.map((x) => x.kod), ['kezdes', 'dontes', 'tartozas']);
  assert.equal(f[2].osszeg, 60000);
  assert.deepEqual(figyelmeztetesek([], [], MA), []);
});

test('következő munka: a legközelebbi elfogadott kezdéssel, a zajló elöl, a kész és a lejárt nem', async () => {
  const { kovetkezoMunka } = await import('../src/attekintes.js');
  const kiv = (idopont, idotartam, extra = {}) => ({ adat: { adatok: { ugyfel: { nev: 'X', cim: 'Győr, Fő u. 1.', telefon: '+36 30 1', ...extra.u }, ajanlat: { idopontTipus: 'kivitelezes', idopont, idotartam, munkaNev: extra.mn, kezdesIdo: extra.ido } } } });
  const ma = '2026-12-07';
  const lista = [
    { id: 'kesobb', ugyfel: 'Később', allapot: 'elfogadva', ...kiv('2026-12-20', 1) },
    { id: 'kesz', ugyfel: 'Kész', allapot: 'kesz', ...kiv('2026-12-08', 1) },
    { id: 'holnap', ugyfel: 'Holnapi', allapot: 'elfogadva', ...kiv('2026-12-08', 2, { mn: 'Fürdő', ido: '07:30', u: { munkaHelye: 'Pápa, Kis u. 2.' } }) },
    { id: 'mult', ugyfel: 'Múlt', allapot: 'elfogadva', ...kiv('2026-11-02', 1) },
    { id: 'kuldve', ugyfel: 'Elküldött', allapot: 'elkuldve', ...kiv('2026-12-07', 1) },
  ];
  const k = kovetkezoMunka(lista, ma);
  assert.equal(k.id, 'holnap');
  assert.equal(k.munkaNev, 'Fürdő');
  assert.equal(k.ido, '07:30');
  assert.equal(k.cim, 'Pápa, Kis u. 2.');
  assert.equal(k.most, false);
  lista.push({ id: 'zajlik', ugyfel: 'Zajló', allapot: 'kivitelezes', ...kiv('2026-12-04', 5) });
  assert.equal(kovetkezoMunka(lista, ma).id, 'zajlik');
  assert.equal(kovetkezoMunka(lista, ma).most, true);
  assert.equal(kovetkezoMunka([], ma), null);
});
