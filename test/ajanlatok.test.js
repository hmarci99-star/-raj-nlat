import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLAPOTOK, elfogadott, osszesites, szur, evek, profit, exportAdat, importAdat, javasoltAllapot,
} from '../src/ajanlatok.js';

const aj = (id, allapot, datum, munkadij, anyagHaszon, vegosszeg, modositva = datum) =>
  ({ id, allapot, datum, letrehozva: datum, modositva, osszeg: { munkadij, anyagHaszon, vegosszeg } });

const lista = [
  aj('a', 'elfogadva', '2026-03-01', 300000, 50000, 900000),
  aj('b', 'kesz', '2026-05-10', 200000, 30000, 600000),
  aj('c', 'elkuldve', '2026-06-01', 100000, 20000, 400000),
  aj('d', 'elutasitva', '2026-07-01', 150000, 25000, 500000),
  aj('e', 'felmeres', '2026-08-01', 0, 0, 0),
  aj('f', 'kivitelezes', '2025-11-20', 400000, 80000, 1500000),
];

test('állapotok: az elfogadott, kivitelezés és kész számít elfogadottnak', () => {
  assert.equal(ALLAPOTOK.length, 8);
  assert.ok(elfogadott('elfogadva') && elfogadott('kivitelezes') && elfogadott('kesz'));
  assert.ok(!elfogadott('elkuldve') && !elfogadott('elutasitva') && !elfogadott('felmeres'));
});

test('profit = munkadíj + az anyagon maradó haszon; a két rész külön is', async () => {
  const { szef, munkaProfit, anyagProfit } = await import('../src/ajanlatok.js');
  assert.equal(profit({ munkadij: 300000, anyagHaszon: 50000 }), 350000);
  assert.equal(munkaProfit({ munkadij: 300000, anyagHaszon: 50000, egyebKoltseg: 10000 }), 290000);
  assert.equal(anyagProfit({ munkadij: 300000, anyagHaszon: 50000 }), 50000);
  assert.equal(profit({ munkadij: 300000, egyebKoltseg: 10000 }), 290000);
  assert.equal(profit(undefined), 0);
  assert.equal(szef({ munkadij: 300000, anyagHaszon: 50000 }), 50000);
  assert.equal(szef(undefined), 0);
});

test('összesítés évre és összesen', () => {
  const o26 = osszesites(lista, '2026');
  assert.equal(o26.elfogadottDb, 2);
  assert.equal(o26.profit, 300000 + 200000 + 50000 + 30000);
  assert.equal(o26.anyagHaszon, 50000 + 30000);
  assert.equal(o26.bevetel, 1500000);
  assert.equal(o26.fuggoDb, 1);
  assert.equal(o26.fuggoErtek, 400000);
  assert.equal(o26.elfogadasiArany, 2 / 3);
  const mind = osszesites(lista);
  assert.equal(mind.elfogadottDb, 3);
  assert.equal(mind.profit, 300000 + 50000 + 200000 + 30000 + 400000 + 80000);
  assert.equal(osszesites([]).elfogadasiArany, null);
});

test('szűrés és rendezés (legutóbb módosított elöl), évek', () => {
  assert.deepEqual(szur(lista, 'elfogadva').map((a) => a.id), ['b', 'a', 'f']);
  assert.deepEqual(szur(lista, 'mind', '2025').map((a) => a.id), ['f']);
  assert.deepEqual(evek(lista), ['2026', '2025']);
  assert.equal(javasoltAllapot(true), 'arak-megjottek');
});

test('mentés fájlba és vissza: összefésülés, a frissebb marad', () => {
  const fajl = exportAdat([aj('a', 'kesz', '2026-03-01', 1, 1, 1, '2026-09-01'), aj('z', 'elkuldve', '2026-09-02', 1, 1, 1)]);
  const r = importAdat(fajl, lista);
  assert.equal(r.uj, 1);
  assert.equal(r.frissitett, 1);
  assert.equal(r.ajanlatok.find((a) => a.id === 'a').allapot, 'kesz');
  assert.equal(r.ajanlatok.length, lista.length + 1);
  assert.throws(() => importAdat('{"x":1}', lista), /mentésfájl/);
  assert.throws(() => importAdat('nem json', lista), /mentésfájl/);
});

test('lista csoportokra: kezdés nélkül és utánkövetendő elöl, most zajlik, következő munkák hónaponként, befejezett', async () => {
  const { listaCsoportok, kivitelezesIdo, keres } = await import('../src/ajanlatok.js');
  const kiv = (idopont, idotartam) => ({ adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont, idotartam } } } });
  const lista = [
    { id: 'jan', ugyfel: 'Januári', allapot: 'elfogadva', ...kiv('2027-01-12T07:00', 4) },
    { id: 'dec2', ugyfel: 'Decemberi később', allapot: 'elfogadva', ...kiv('2026-12-15T07:00', 2) },
    { id: 'dec1', ugyfel: 'Decemberi korán', allapot: 'elfogadva', ...kiv('2026-12-07T07:00', 3) },
    { id: 'most', ugyfel: 'Mostani', allapot: 'elfogadva', ...kiv('2026-12-01T07:00', 3) },
    { id: 'kesz', ugyfel: 'Kész', allapot: 'kesz', ...kiv('2026-11-02T07:00', 2) },
    { id: 'lejart', ugyfel: 'Lejárt', allapot: 'elfogadva', ...kiv('2026-11-20T07:00', 1) },
    { id: 'nincs', ugyfel: 'Nincs kezdés', allapot: 'elfogadva', cim: 'Torony' },
    { id: 'kuldve', ugyfel: 'Elküldött', allapot: 'elkuldve' },
    { id: 'felm', ugyfel: 'Felmérés', allapot: 'felmeres' },
    { id: 'nem', ugyfel: 'Elutasított', allapot: 'elutasitva' },
  ];
  const cs = listaCsoportok(lista, '2026-12-02');
  assert.deepEqual(cs.map((c) => [c.cim, c.tetelek.map((a) => a.id).join(','), c.csukva]), [
    ['Kezdés nélkül', 'nincs', false],
    ['Utánkövetendő', 'kuldve', false],
    ['Most zajlik', 'most', false],
    ['Kezdés december', 'dec1,dec2', false],
    ['Kezdés 2027. január', 'jan', false],
    ['Készülő ajánlatok', 'felm', false],
    ['Befejezett munkák', 'lejart,kesz', true],
    ['Elutasított', 'nem', true],
  ]);
  assert.deepEqual(kivitelezesIdo(lista[2]), { kezd: '2026-12-07', napok: 3, vege: '2026-12-09', munkanapok: ['2026-12-07', '2026-12-08', '2026-12-09'], ido: '' });
  assert.equal(kivitelezesIdo({ adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont: '2026-12-07', idotartam: 2, kezdesIdo: '07:30' } } } }).ido, '07:30');
  assert.equal(kivitelezesIdo(lista[6]), null);
  assert.deepEqual(keres(lista, 'torony').map((a) => a.id), ['nincs']);
  assert.deepEqual(keres(lista, 'ELKULD').map((a) => a.id), ['kuldve']);
});

test('utókalkuláció: valós profit (pótmunka, tényleges anyag, egyéb költség), profit/munkanap, átlag', async () => {
  const { valosOsszeg, profitMunkanapra, atlagosNapiProfit, profit } = await import('../src/ajanlatok.js');
  const r = { allapot: 'kesz', osszeg: { munkadij: 300000, anyagBolti: 500000, anyagKedvezmenyes: 420000, anyagHaszon: 80000, vegosszeg: 800000 },
    adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont: '2026-12-03', idotartam: 3 } } } }; // csüt, pén, hétfő
  assert.equal(profit(valosOsszeg(r)), 380000); // utókalkuláció nélkül az ajánlat szerinti (munkadíj + anyag haszna)
  r.utokalk = { anyag: 450000, potmunka: 40000, egyeb: 10000 };
  const v = valosOsszeg(r);
  assert.equal(v.vegosszeg, 840000);
  assert.equal(v.munkadij, 340000);
  assert.equal(v.anyagHaszon, 500000 - 450000); // a tényleges beszerzéssel
  assert.equal(v.egyebKoltseg, 10000);
  assert.equal(profit(v), 380000); // 340 000 munkadíj + 50 000 anyag haszna − 10 000 egyéb költség
  assert.equal(profitMunkanapra(r), Math.round(380000 / 3));
  // üres tényleges anyag: az ajánlat szerinti beszerzés marad
  assert.equal(valosOsszeg({ ...r, utokalk: { anyag: '', potmunka: '', egyeb: 5000 } }).anyagHaszon, 80000);
  const atl = atlagosNapiProfit([r, { ...r, utokalk: null, adat: { adatok: { ajanlat: { idopontTipus: 'kivitelezes', idopont: '2026-12-07', idotartam: 1 } } } }], () => true);
  assert.deepEqual(atl, { munkanap: 4, profit: 380000 + 380000, atlag: 190000 });
});

test('reszletAllas és reszletJavaslat: több lépcsős kifizetés', async () => {
  const { reszletAllas, reszletJavaslat } = await import('../src/ajanlatok.js');
  const r = { osszeg: { vegosszeg: 1000000, munkadij: 400000, anyagBolti: 600000 },
    reszletek: [{ id: 'a', nev: 'Anyag', osszeg: 600000, fizetve: '2026-12-01' }, { id: 'b', nev: 'Munkadíj', osszeg: 400000 }] };
  const a = reszletAllas(r);
  assert.equal(a.fizetve, 600000); assert.equal(a.hatra, 400000); assert.equal(a.arany, 0.6);
  assert.equal(a.fizetettDb, 1); assert.equal(a.kovetkezo.id, 'b'); assert.equal(a.felosztva, 1000000);
  assert.deepEqual(reszletJavaslat(r, 'anyag-munka').map((x) => x.osszeg), [600000, 400000]);
  const h = reszletJavaslat({ osszeg: { vegosszeg: 2925448 } }, 'harom').map((x) => x.osszeg);
  assert.deepEqual(h, [878000, 1170000, 877448]);
  assert.equal(h.reduce((s, x) => s + x, 0), 2925448);
  assert.equal(reszletAllas({ osszeg: { vegosszeg: 0 } }).arany, 0);
});

test('munka rövid neve, város a címből, hány napja elküldve', async () => {
  const { munkaNeve, varosResz, elkuldveNapja } = await import('../src/ajanlatok.js');
  assert.equal(munkaNeve({ adat: { adatok: { ajanlat: { munkaNev: ' Fürdő felújítás ' } } }, kozos: { nev: 'X' } }), 'Fürdő felújítás');
  assert.equal(munkaNeve({ kozos: { nev: 'WC csere' } }), 'WC csere');
  assert.equal(munkaNeve({}), '');
  assert.equal(varosResz('9700 Szombathely, Fő u. 12.'), 'Szombathely');
  assert.equal(varosResz('Szombathely, Fő u. 12.'), 'Szombathely');
  assert.equal(varosResz('Fő utca 12., Miskolc'), 'Miskolc');
  assert.equal(varosResz('Petőfi tér 3'), '');
  assert.equal(varosResz(''), '');
  assert.equal(varosResz('Budapest XI. ker., Bartók Béla út 5.'), 'Budapest XI. ker.');
  const ma = '2026-12-07';
  assert.equal(elkuldveNapja({ allapot: 'elkuldve', kuldott: '2026-12-04T10:00:00Z' }, ma), 3);
  assert.equal(elkuldveNapja({ allapot: 'elkuldve', allapotValtozas: '2026-12-07T08:00:00Z' }, ma), 0);
  assert.equal(elkuldveNapja({ allapot: 'elfogadva', kuldott: '2026-12-04' }, ma), null);
  assert.equal(elkuldveNapja({ allapot: 'elkuldve' }, ma), null);
});

test('napokSzovegbol és belsoSzamok', async () => {
  const { napokSzovegbol, belsoSzamok } = await import('../src/ajanlatok.js');
  assert.equal(napokSzovegbol('4–5 munkanap'), 5);
  assert.equal(napokSzovegbol('kb. 2,5 nap'), 2.5);
  assert.equal(napokSzovegbol(''), null);
  assert.equal(napokSzovegbol(undefined), null);
  const b = belsoSzamok({ munkadij: 300000, anyagBolti: 200000, anyagKedvezmenyes: 170000, anyagHaszon: 30000, vegosszeg: 500000 }, 4);
  assert.deepEqual(b, { munkadij: 300000, anyagKoltseg: 170000, anyagHaszon: 30000, arresSzazalek: 15, profit: 330000, napok: 4, profitNapra: 82500 });
  const c = belsoSzamok({ munkadij: 100000, egyebKoltseg: 10000 }, 0);
  assert.equal(c.arresSzazalek, null);
  assert.equal(c.profit, 90000);
  assert.equal(c.profitNapra, null);
});
