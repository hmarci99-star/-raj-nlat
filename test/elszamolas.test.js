import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aamHatarAlap, aamAllas, tarsElszamolas } from '../src/elszamolas.js';

const munka = (id, allapot, vegosszeg, munkadij, datum, extra = {}) => ({
  id, allapot, allapotValtozas: `${datum}T10:00:00Z`, datum,
  osszeg: { vegosszeg, munkadij, anyagHaszon: 0 },
  adat: { adatok: { ajanlat: extra } },
});

test('AAM értékhatár évenként', () => {
  assert.equal(aamHatarAlap(2024), 12_000_000);
  assert.equal(aamHatarAlap(2025), 18_000_000);
  assert.equal(aamHatarAlap(2026), 20_000_000);
  assert.equal(aamHatarAlap(2027), 20_000_000);
});

test('AAM: a teljesült munkák és a kézi bevételek számítanak, a kiadás és a más év nem', () => {
  const ajanlatok = [
    munka('a', 'kesz', 10_000_000, 4_000_000, '2026-03-10'),
    munka('b', 'kesz', 7_000_000, 3_000_000, '2025-12-10'), // tavalyi
    munka('c', 'elkuldve', 9_000_000, 3_000_000, '2026-04-01'), // nem elfogadott
    { ...munka('d', 'elfogadva', 2_500_000, 1_000_000, '2026-01-01'), adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont: '2026-11-02', idotartam: 1 } } } },
  ];
  const kezi = [{ datum: '2026-05-01', osszeg: 6_500_000 }, { datum: '2026-05-02', osszeg: -300_000 }];
  const a = aamAllas(ajanlatok, kezi, 2026, '2026-10-01');
  assert.equal(a.teny, 16_500_000);
  assert.equal(a.varhato, 2_500_000);
  assert.equal(a.hatar, 20_000_000);
  assert.equal(a.maradek, 3_500_000);
  assert.equal(a.szint, 'figyelj'); // 82,5%
  assert.equal(aamAllas(ajanlatok, kezi, 2026, '2026-10-01', 18_500_000).szint, 'varhatoan');
  assert.equal(aamAllas(ajanlatok, kezi, 2026, '2026-10-01', 16_000_000).szint, 'tullepve');
  assert.equal(aamAllas(ajanlatok, [], 2026, '2026-10-01').szint, 'rendben');
});

test('társ elszámolás: járó rész, kifizetések munkához kötve és szabadon, várható', () => {
  const tars = { tarsNev: 'Szima', munkaSzazalek: 40 };
  const ajanlatok = [
    munka('a', 'kesz', 300_000, 100_000, '2026-01-10'), // 40 000
    munka('b', 'kesz', 500_000, 200_000, '2026-02-10', { tarsArany: 50 }), // 100 000
    munka('c', 'kesz', 400_000, 150_000, '2026-03-10'), // 60 000
    { ...munka('d', 'elfogadva', 200_000, 100_000, '2026-01-01'), adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont: '2026-12-01', idotartam: 1 } } } }, // várható 40 000
  ];
  const kif = [{ id: 'k1', datum: '2026-03-12', osszeg: 60_000, ajanlatId: 'c' }, { id: 'k2', datum: '2026-02-01', osszeg: 50_000 }];
  const e = tarsElszamolas(ajanlatok, kif, tars, '2026-06-01');
  assert.equal(e.jar, 200_000);
  assert.equal(e.kifizetve, 110_000);
  assert.equal(e.fizetendo, 90_000);
  assert.equal(e.varhato, 40_000);
  const m = Object.fromEntries(e.munkak.map((x) => [x.id, x.hatra]));
  assert.deepEqual(m, { a: 0, b: 90_000, c: 0 }); // a szabad 50 000 előbb az „a” 40 000-ét, majd 10 000-et a „b”-ből fed
  assert.equal(tarsElszamolas(ajanlatok, [], null, '2026-06-01'), null);
});
