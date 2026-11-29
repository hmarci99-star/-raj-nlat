import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bevetelOsszesites, teljesitesNapja, teljesult } from '../src/bevetel.js';

const kiv = (idopont, idotartam) => ({ adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont, idotartam } } } });
const ajanlatok = [
  // elfogadva, a munka nov. 3–5. között megvolt
  { allapot: 'elfogadva', osszeg: { vegosszeg: 500000, munkadij: 200000, anyagHaszon: 30000 }, ...kiv('2026-11-03T07:00', 3) },
  // kész, időpont nélkül: a kész állapot napján
  { allapot: 'kesz', allapotValtozas: '2026-05-10T09:00:00Z', osszeg: { vegosszeg: 300000, munkadij: 100000, anyagHaszon: 0 } },
  // januári munka: még várható
  { allapot: 'elfogadva', osszeg: { vegosszeg: 800000, munkadij: 400000, anyagHaszon: 50000 }, ...kiv('2027-01-12T07:00', 4) },
  // elfogadva, de nincs időpont: várható, dátum nélkül
  { allapot: 'elfogadva', osszeg: { vegosszeg: 100000, munkadij: 60000 } },
  // elküldve: nem számít
  { allapot: 'elkuldve', osszeg: { vegosszeg: 900000 } , ...kiv('2026-10-01T07:00', 1) },
  // ma ér véget
  { allapot: 'kivitelezes', osszeg: { vegosszeg: 50000, munkadij: 50000 }, ...kiv('2026-11-28T07:00', 2) },
];
const kezi = [
  { id: 'a', datum: '2026-11-15', nev: 'Csapcsere', osszeg: 25000 },
  { id: 'b', datum: '2026-12-20', nev: 'Előre beírt', osszeg: 10000 },
];

test('teljesítés napja: a kivitelezés utolsó napja, különben a Kész napja', () => {
  assert.equal(teljesitesNapja(ajanlatok[0]), '2026-11-05');
  assert.equal(teljesitesNapja(ajanlatok[1]), '2026-05-10');
  assert.equal(teljesitesNapja(ajanlatok[3]), '');
  assert.equal(teljesult(ajanlatok[2], '2026-11-29'), false);
  assert.equal(teljesult(ajanlatok[5], '2026-11-29'), true);
});

test('bevétel és profit csak a teljesült munkákból, havi bontásban; a többi várható', () => {
  const e = bevetelOsszesites(ajanlatok, kezi, 'mind', '2026-11-29');
  assert.equal(e.osszes, 500000 + 300000 + 50000 + 25000);
  assert.equal(e.profit, 230000 + 100000 + 50000 + 25000);
  assert.equal(e.varhato, 800000 + 100000 + 10000);
  assert.equal(e.datumNelkul, 100000);
  assert.equal(e.honapban, 500000 + 50000 + 25000);
  assert.deepEqual(e.honapok.map((h) => [h.honap, h.bevetel, h.profit, h.varhato]), [
    ['2027-01', 0, 0, 800000],
    ['2026-12', 0, 0, 10000],
    ['2026-11', 575000, 305000, 0],
    ['2026-05', 300000, 100000, 0],
  ]);
  const ev = bevetelOsszesites(ajanlatok, kezi, '2026', '2026-11-29');
  assert.equal(ev.osszes, 875000);
  assert.equal(ev.honapok.some((h) => h.honap === '2027-01'), false);
});
