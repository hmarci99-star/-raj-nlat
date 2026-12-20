import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bevetelOsszesites, teljesitesNapja, teljesult, varhatoTetelek } from '../src/bevetel.js';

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
  // csütörtök–péntek (a vasárnapi "ma" előtt véget ért)
  { allapot: 'kivitelezes', osszeg: { vegosszeg: 50000, munkadij: 50000 }, ...kiv('2026-11-26T07:00', 2) },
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
  // a hétvége nem számít: péntektől 3 munkanap = péntek, hétfő, kedd
  assert.equal(teljesitesNapja(kiv('2026-11-27', 3)), '2026-12-01');
  assert.equal(teljesitesNapja(kiv('2026-11-23', 5)), '2026-11-27'); // hétfő–péntek
});

test('bevétel és profit csak a teljesült munkákból, havi bontásban; a többi várható', () => {
  const e = bevetelOsszesites(ajanlatok, kezi, 'mind', '2026-11-29');
  assert.equal(e.osszes, 500000 + 300000 + 50000 + 25000);
  assert.equal(e.profit, 200000 + 30000 + 100000 + 50000 + 25000); // az anyagon maradó haszon is benne
  assert.equal(e.szef, 30000); // külön is: az anyagon maradó rész (teljesült)
  assert.equal(e.szefVarhato, 50000); // januári munka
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

test('profit megosztása a társsal: munkadíj 40%, az anyag haszna a sajátom; ajánlatonként felülírható; kézi tétel kié', async () => {
  const { profitOsztas, szefOsztas } = await import('../src/bevetel.js');
  const tars = { munkaSzazalek: 40, anyagSzazalek: 0 };
  assert.deepEqual(profitOsztas({ munkadij: 500000, anyagHaszon: 95900 }, tars), { en: 395900, tars: 200000 });
  assert.deepEqual(profitOsztas({ munkadij: 500000, anyagHaszon: 95900 }, tars, 0), { en: 595900, tars: 0 });
  assert.deepEqual(profitOsztas({ munkadij: 100000, anyagHaszon: 10000 }, null), { en: 110000, tars: 0 });
  assert.deepEqual(szefOsztas({ munkadij: 500000, anyagHaszon: 95900 }, tars), { en: 95900, tars: 0 });
  assert.deepEqual(szefOsztas({ anyagHaszon: 100000 }, { munkaSzazalek: 40, anyagSzazalek: 25 }), { en: 75000, tars: 25000 });
  const e = bevetelOsszesites(ajanlatok, [...kezi, { id: 'c', datum: '2026-11-20', osszeg: 10000, kie: 'tars' }], 'mind', '2026-11-29', tars);
  // teljesült: nov 500k (munka 200k, haszon 30k), máj 300k (munka 100k), nov kivitelezés 50k (munka 50k) + kézi 25k közös + 10k társé
  assert.equal(e.tars, 80000 + 40000 + 20000 + 10000 + 10000);
  assert.equal(e.en + e.tars, e.profit);
  const nov = e.honapok.find((h) => h.honap === '2026-11');
  assert.equal(nov.en + nov.tars, nov.profit);
});

test('cél: havi és éves, ütem szerinti előny/lemaradás', async () => {
  const { celAllas } = await import('../src/bevetel.js');
  const ho = celAllas({ osszeg: 1000000, mire: 'bevetel', idoszak: 'ho' }, ajanlatok, kezi, '2026-11-15');
  // nov 15-ig teljesült: 500k (nov 5.) + kézi 25k (nov 15.) ; a nov 28–29-i még várható
  assert.equal(ho.tenyleges, 525000);
  assert.equal(ho.varhato, 50000);
  assert.equal(ho.utemSzerint, Math.round(1000000 * 14 / 30));
  assert.equal(ho.kulonbseg, 525000 - Math.round(1000000 * 14 / 30));
  const ev = celAllas({ osszeg: 2000000, mire: 'profit', idoszak: 'ev' }, ajanlatok, kezi, '2026-11-29');
  assert.equal(ev.tenyleges, 200000 + 30000 + 100000 + 50000 + 25000);
  assert.ok(ev.arany > 0.20 && ev.arany < 0.21);
});

test('cél kezdőnaptól: csak az azóta teljesült számít, az ütem is onnan indul', async () => {
  const { celAllas, celAblak } = await import('../src/bevetel.js');
  assert.deepEqual(celAblak({ idoszak: 'ev', kezdet: '2026-11-10' }, '2026-11-29'), ['2026-11-10', '2026-12-31']);
  assert.deepEqual(celAblak({ idoszak: 'egyedi', kezdet: '2026-11-10', veg: '2027-03-31' }, '2026-11-29'), ['2026-11-10', '2027-03-31']);
  const c = celAllas({ osszeg: 1000000, mire: 'bevetel', idoszak: 'ev', kezdet: '2026-11-10' }, ajanlatok, kezi, '2026-11-29');
  // nov 5-i munka kimarad; a nov 15-i kézi 25k és a nov 29-én véget ért 50k számít
  assert.equal(c.tenyleges, 75000);
  assert.equal(c.utemSzerint, Math.round(1000000 * 19 / 52));
  const e = celAllas({ osszeg: 2000000, mire: 'bevetel', idoszak: 'egyedi', kezdet: '2026-11-10', veg: '2027-03-31' }, ajanlatok, kezi, '2026-11-29');
  assert.equal(e.varhato, 800000 + 100000 + 10000); // januári munka, dátum nélküli, decemberi kézi
});

test('varhatoTetelek: a hónapban befejeződő, még nem teljesült elfogadott munkák és a jövőbeli kézi tételek', () => {
  const aj = (id, allapot, idopont, napok, vegosszeg, munkadij) => ({ id, ugyfel: id, allapot,
    osszeg: { vegosszeg, munkadij, anyagBolti: vegosszeg - munkadij, anyagKedvezmenyes: vegosszeg - munkadij, anyagHaszon: 0 },
    adat: { adatok: { ajanlat: idopont ? { idopontTipus: 'kivitelezes', idopont, idotartam: napok } : {} } } });
  const lista = [
    aj('A', 'elfogadva', '2026-12-15', 1, 200000, 90000), // decemberben fejeződik be → benne
    aj('B', 'elfogadva', '2026-12-30', 4, 500000, 300000), // január elején fejeződik be → nincs benne
    aj('C', 'elfogadva', '2026-12-01', 1, 100000, 50000), // már teljesült → nincs benne
    aj('D', 'elkuldve', '2026-12-20', 1, 100000, 50000), // nincs elfogadva → nincs benne
    aj('E', 'elfogadva', '', 1, 300000, 100000), // nincs időpont → havi ablakban nincs benne
  ];
  const kezi = [{ id: 'k1', nev: 'Csap', datum: '2026-12-20', osszeg: 15000 }, { id: 'k2', nev: 'Múlt', datum: '2026-12-02', osszeg: 9000 }];
  const t = varhatoTetelek(lista, kezi, '2026-12-01', '2026-12-31', '2026-12-06');
  assert.deepEqual(t.map((x) => [x.nev, x.vegosszeg]), [['A', 200000], ['Csap', 15000]]);
  assert.equal(varhatoTetelek(lista, [], '2026-01-01', '2026-12-31', '2026-12-06', { datumNelkul: true }).some((x) => x.nev === 'E'), true);
});
