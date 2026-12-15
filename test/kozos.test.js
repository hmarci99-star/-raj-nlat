import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kozosMunkak, kozosAllas, feltoltesAdat } from '../src/kozos.js';

const kiv = (idopont, idotartam) => ({ adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont, idotartam } } } });
const MA = '2026-12-06';
const tars = { sajatNev: 'Marci', tarsNev: 'Peti', munkaSzazalek: 40, anyagSzazalek: 0 };

test('feltöltés: csak a közös, elfogadott munkák; ügyfélnév, cím, anyag nélkül', () => {
  const ajanlatok = [
    { id: 'a', ugyfel: 'Kiss Béla', cim: 'Fő u. 1.', allapot: 'elfogadva', kozos: { be: true, nev: 'Fürdő, Szombathely' }, osszeg: { vegosszeg: 900000, munkadij: 300000, anyagBolti: 600000 }, ...kiv('2026-12-01T07:00', 2) },
    { id: 'b', ugyfel: 'Nagy Éva', allapot: 'elfogadva', osszeg: { vegosszeg: 1, munkadij: 1 } },
    { id: 'c', ugyfel: 'Tóth', allapot: 'elkuldve', kozos: { be: true, nev: 'X' }, osszeg: { munkadij: 5 } },
    { id: 'd', ugyfel: 'Szabó', allapot: 'elfogadva', kozos: { be: true, nev: '' }, osszeg: { munkadij: 100000 }, adat: { adatok: { ajanlat: { tarsArany: 0 } } } },
  ];
  const f = feltoltesAdat(ajanlatok, tars, MA);
  assert.equal(f.tarsSzazalek, 40);
  assert.deepEqual(f.munkak.find((m) => m.id === 'a'), { id: 'a', nev: 'Fürdő, Szombathely', datum: '2026-12-02', munkadij: 300000, tarsResz: 120000, kesz: true });
  assert.deepEqual(f.munkak.map((m) => m.id), ['d', 'a']); // a dátum nélküli (még nincs kezdés) elöl
  assert.equal(f.munkak[0].nev, 'Közös munka');
  assert.equal(f.munkak[0].tarsResz, 0);
  assert.ok(!JSON.stringify(f).includes('Kiss') && !JSON.stringify(f).includes('Fő u'));
  assert.deepEqual(kozosMunkak([], tars, MA), []);
});

test('állás: profit, részek, és ki tartozik kinek', () => {
  const konyv = {
    tarsSzazalek: 40,
    munkak: [
      { id: 'a', datum: '2026-12-02', munkadij: 300000, tarsResz: 120000, kesz: true },
      { id: 'v', datum: '2027-01-10', munkadij: 100000, tarsResz: 40000, kesz: false },
    ],
    tetelek: [
      { tipus: 'kiadas', szerzo: 'tars', osszeg: 10000, datum: '2026-12-03' }, // Peti fizette a benzint: 6000 jár neki tőlem
      { tipus: 'kiadas', szerzo: 'en', osszeg: 5000, datum: '2026-12-03' }, // én fizettem: 2000-et ő ad
      { tipus: 'bevetel', szerzo: 'tars', osszeg: 20000, datum: '2026-12-04' }, // Peti kapta: 12000 az enyém
      { tipus: 'atadas', szerzo: 'en', osszeg: 50000, datum: '2026-12-05' }, // átadtam neki 50 000-et
    ],
  };
  const a = kozosAllas(konyv, '2026');
  assert.equal(a.profit, 300000 - 10000 - 5000 + 20000);
  assert.equal(a.tars, 120000 - 4000 - 2000 + 8000);
  assert.equal(a.en, a.profit - a.tars);
  assert.equal(a.varhatoTars, 40000);
  // 120000 (a munka) + 6000 − 2000 − 12000 − 50000
  assert.equal(a.egyenleg, 62000);
  assert.equal(kozosAllas({ munkak: [], tetelek: [{ tipus: 'atadas', szerzo: 'tars', osszeg: 1000, datum: '2026-01-01' }] }).egyenleg, 1000);
  // más évben a profit nem, az egyenleg igen
  assert.equal(kozosAllas(konyv, '2025').profit, 0);
  assert.equal(kozosAllas(konyv, '2025').egyenleg, 62000);
});
