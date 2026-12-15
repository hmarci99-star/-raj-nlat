import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teendok, munkaSablon } from '../src/teendok.js';

const ma = '2026-11-30'; // hétfő
const r = (id, allapot, extra = {}) => ({ id, allapot, ugyfel: `Ügyfél ${id}`, modositva: '2026-11-29T10:00:00Z', ...extra });

test('teendők: időpontok, felhívandók, bolt, elakadt – fontossági sorrendben, elrejtéssel', () => {
  const lista = [
    r('a', 'felmeres', { adat: { adatok: { ajanlat: { idopont: '2026-11-30T16:30', idopontTipus: 'felmeres' } } } }),
    r('b', 'elfogadva', { adat: { adatok: { ajanlat: { idopont: '2026-12-01T07:00', idopontTipus: 'kivitelezes', idotartam: 3, kezdesIdo: '07:30' } } } }),
    r('c', 'kivitelezes', { adat: { adatok: { ajanlat: { idopont: '2026-11-28T07:00', idopontTipus: 'kivitelezes', idotartam: 5 } } } }),
    r('d', 'elkuldve', { allapotValtozas: '2026-11-25T09:00:00Z' }),
    r('e', 'elkuldve', { allapotValtozas: '2026-11-29T09:00:00Z' }),
    r('f', 'anyag-elkuldve', { allapotValtozas: '2026-11-27T09:00:00Z' }),
    r('g', 'felmeres', { modositva: '2026-11-10T09:00:00Z' }),
    r('h', 'elutasitva', { adat: { adatok: { ajanlat: { idopont: '2026-11-30T10:00' } } } }),
    r('i', 'felmeres', { adat: { adatok: { ajanlat: { idopont: '2026-12-03T09:00' } } } }),
  ];
  const t = teendok(lista, ma);
  assert.deepEqual(t.map((x) => x.szoveg), [
    'Ma – Kivitelezés (2. nap / 5): Ügyfél c', // szombati kezdés, a vasárnap kimarad
    'Ma 16:30 – Felmérés: Ügyfél a',
    'Holnap 07:30 – Kivitelezés: Ügyfél b', // a megadott kezdési idővel
    'A bolt még nem válaszolt: Ügyfél f',
    'Hívd fel: Ügyfél d',
    'csütörtök, dec. 3. 09:00 – Felmérés: Ügyfél i',
    'Folyamatban maradt: Ügyfél g',
  ]);
  assert.equal(teendok(lista, ma, { 'd:hivas': ma }).some((x) => x.id === 'd'), false);
  assert.equal(teendok(lista, ma, { 'd:hivas': '2026-11-29' }).some((x) => x.id === 'd'), true);
});

test('sablon: a munka marad, az ügyfél, a bolti árak és a PDF-ből jött tételek nem', () => {
  const s = munkaSablon({
    projekt: { kiallasok: { wc_tartaly: 2 } }, arak: { x: { bolti: 1 } }, feltoltesek: { bolti: {} },
    plusz: [{ cikk: 'A', forras: 'pdf' }, { cikk: 'B' }, { cikk: 'C', forras: 'ai' }], anyagKezi: { 'K|db': 0 },
    adatok: { ugyfel: { nev: 'Kiss Anna' }, ajanlat: { szam: '12', megjegyzes: 'ásás nincs benne', idopont: '2026-12-01T10:00' } },
  });
  assert.deepEqual(s.plusz.map((t) => t.cikk), ['B', 'C']);
  assert.equal(s.arak, undefined);
  assert.deepEqual(s.adatok, { ajanlat: { megjegyzes: 'ásás nincs benne' } });
  assert.deepEqual(s.anyagKezi, { 'K|db': 0 });
});

test('lezárásra váró munkák: elfogadott, a kivitelezés utolsó munkanapja elmúlt, még nem kész', async () => {
  const { lezarandok } = await import('../src/teendok.js');
  const kiv = (idopont, idotartam) => ({ adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont, idotartam } } } });
  const lista = [
    { id: 'a', ugyfel: 'Véget ért', allapot: 'elfogadva', ...kiv('2026-11-26', 2) }, // csüt–pén
    { id: 'b', ugyfel: 'Hétvégén át', allapot: 'kivitelezes', ...kiv('2026-11-27', 2) }, // pén, hétfő (nov. 30.) – ma még tart
    { id: 'c', ugyfel: 'Kész', allapot: 'kesz', ...kiv('2026-11-20', 1) },
    { id: 'd', ugyfel: 'Nincs időpont', allapot: 'elfogadva' },
    { id: 'e', ugyfel: 'Régebbi', allapot: 'elfogadva', ...kiv('2026-11-16', 1) },
  ];
  assert.deepEqual(lezarandok(lista, '2026-11-30').map((x) => `${x.id}:${x.vege}`), ['e:2026-11-16', 'a:2026-11-27']);
});

test('teendők: azonos csoportban időrendben (nem betűrendben)', () => {
  const ma = '2026-12-09'; // szerda
  const ki = (id, idopont, kezdesIdo = '') => ({ id, ugyfel: id, allapot: 'elfogadva',
    adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont, idotartam: 1, kezdesIdo } } } });
  const lista = [
    ki('Szabó', '2026-12-15', '08:00'), // kedd
    ki('Molnár', '2026-12-11', '14:00'), // péntek
    ki('Horváth', '2026-12-16'), // szerda
    ki('Kiss', '2026-12-11', '09:00'), // péntek, korábban
  ];
  assert.deepEqual(teendok(lista, ma).map((t) => t.id), ['Kiss', 'Molnár', 'Szabó', 'Horváth']);
});
