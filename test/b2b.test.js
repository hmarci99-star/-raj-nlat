// A bővített munkadíj-árlista és a B2B (céges) modul: árlisták beolvasása, B2B tételek számítása,
// +10% anyagkezelési felár, céges PDF-feltételek és adószám.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseMunkadijTabla } from '../src/csv.js';
import { szamolMunkadij, uresProjekt, SZERELVENY_KODOK, HOTERMELOK } from '../src/munkadij.js';
import { ajanlat } from '../src/arak.js';
import { ugyfelAjanlatHtml, munkaUtemek, B2B_FIZETES, B2B_GARANCIA, B2B_ANYAG } from '../src/sablonok.js';

const olvas = (f) => readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8');
const munkadij = parseMunkadijTabla(olvas('munkadij.csv'));
const b2bArak = parseMunkadijTabla(olvas('b2b-arak.csv'));
// ahogy az alkalmazás is használja: a két árlista összefésülve
const tabla = new Map([...munkadij, ...b2bArak]);
const sor = (e, kod) => e.sorok.find((s) => s.kod === kod);

const EREDETI_KODOK = ['radiator_kiallas', 'radiator_felszereles', 'padlofutes_kor', 'viz_alapszereles', 'kulso_viz', 'kulso_szennyviz',
  ...SZERELVENY_KODOK, ...Object.values(HOTERMELOK).filter(Boolean), 'felar_vegyes_kor', 'puffer'];

test('munkadij.csv: 80 tétel, az eredeti 25 kód megvan, minden sornak van kategóriája', () => {
  assert.equal(munkadij.size, 80);
  assert.equal(EREDETI_KODOK.length, 25);
  for (const kod of EREDETI_KODOK) assert.ok(munkadij.has(kod), kod);
  const kategoriak = new Set(['viz', 'futes', 'szerelveny', 'gerinc', 'altalanos']);
  for (const t of munkadij.values()) {
    assert.ok(kategoriak.has(t.kategoria), `${t.kod}: ${t.kategoria}`);
    assert.ok(Number.isFinite(t.egysegar) && t.egysegar >= 0, t.kod);
  }
  // az eredeti árak nem változtak
  assert.equal(munkadij.get('viz_alapszereles').egysegar, 45000);
  assert.equal(munkadij.get('hoszivattyu').egysegar, 240000);
  assert.equal(munkadij.get('mosdo_sima').tetel, 'Mosdó, sima, falra rögzített');
  // idézőjeles mező duplázott idézőjellel és vesszővel
  assert.equal(munkadij.get('foelzaro_csere').tetel, 'Főelzáró golyóscsap csere (1/2" – 1")');
  assert.equal(munkadij.get('biztonsagi_szelep').megjegyzes, '2,5 vagy 3 bar túlnyomásszelep kifolyócsővel');
  assert.equal(munkadij.get('kiszallas_helyi').egysegar, 0);
  assert.equal(munkadij.get('padlofutes_cso_m2').egyseg, 'm2');
});

test('b2b-arak.csv: 8 céges tétel, mind b2b kategóriájú, nincs ütközés a munkadíj-táblázattal', () => {
  assert.equal(b2bArak.size, 8);
  for (const t of b2bArak.values()) {
    assert.equal(t.kategoria, 'b2b');
    assert.match(t.kod, /^b2b_/);
    assert.ok(!munkadij.has(t.kod));
  }
  assert.equal(tabla.size, 88);
  assert.deepEqual(b2bArak.get('b2b_sla_4h'), {
    kod: 'b2b_sla_4h', tetel: 'B2B sürgősségi SLA 4 órán belüli kiszállás', egyseg: 'óra', egysegar: 22000,
    megjegyzes: 'Garantált kiérkezés 4 órán belül hibaelhárításra (+40% felár)', kategoria: 'b2b',
  });
});

test('a régi, 5 oszlopos táblázat is beolvasható (kategória nélkül)', () => {
  const t = parseMunkadijTabla('Kód,Tétel,Egység,Egységár (Ft),Megjegyzés\nwc,WC felszerelés,db,20000,\n');
  assert.deepEqual(t.get('wc'), { kod: 'wc', tetel: 'WC felszerelés', egyseg: 'db', egysegar: 20000, megjegyzes: '', kategoria: '' });
});

test('B2B SLA, óradíj és karbantartási csomag számítása (projekt.extra)', () => {
  assert.deepEqual(uresProjekt().extra, {});
  const p = { ...uresProjekt(), extra: { b2b_oradij_normal: 2, b2b_sla_4h: 3, b2b_karb_telephely: 1, b2b_kiszallas_km: 40, b2b_vizlagyito_havi: 0 } };
  const e = szamolMunkadij(p, tabla);
  assert.equal(sor(e, 'b2b_oradij_normal').osszeg, 2 * 14500);
  assert.equal(sor(e, 'b2b_sla_4h').osszeg, 3 * 22000);
  assert.equal(sor(e, 'b2b_karb_telephely').osszeg, 85000);
  assert.equal(sor(e, 'b2b_kiszallas_km').osszeg, 40 * 260);
  assert.equal(sor(e, 'b2b_vizlagyito_havi'), undefined); // a 0 mennyiség kimarad
  assert.equal(e.osszesen, 29000 + 66000 + 85000 + 10400);
  assert.equal(sor(e, 'b2b_sla_4h').kategoria, 'b2b');
});

test('a bővített lakossági tételek is számolnak, a régi szabályok mellett', () => {
  const p = { ...uresProjekt(), kiallasok: { ...uresProjekt().kiallasok, wc_tartaly: 2 }, hotermelo: 'gaz',
    extra: { lefolyo_kiallas: 2, falhorony_maras: 12.5, iszaplevalaszto: 1, min_munkadij: 1, ismeretlen_kod: 3 } };
  const e = szamolMunkadij(p, tabla);
  assert.equal(sor(e, 'viz_alapszereles').osszeg, 2 * 45000);
  assert.equal(sor(e, 'gazkazan').osszeg, 150000);
  assert.equal(sor(e, 'lefolyo_kiallas').osszeg, 50000);
  assert.equal(sor(e, 'falhorony_maras').osszeg, 25000);
  assert.equal(sor(e, 'iszaplevalaszto').osszeg, 25000);
  assert.equal(sor(e, 'min_munkadij').osszeg, 20000);
  assert.equal(sor(e, 'ismeretlen_kod'), undefined); // ami nincs a táblázatban, kimarad
  assert.equal(e.osszesen, 90000 + 150000 + 50000 + 25000 + 25000 + 20000);
  // extra nélkül (régi mentés) ugyanúgy működik
  const regi = { ...uresProjekt(), hotermelo: 'gaz' };
  delete regi.extra;
  assert.equal(szamolMunkadij(regi, tabla).osszesen, 150000);
});

test('+10% anyagkezelési felár: a bolti összegre és a végösszegre, 0-nál változatlan', () => {
  const md = { sorok: [], osszesen: 100000, figyelmeztetesek: [] };
  const sorok = [{ cikk: 'Iszapleválasztó', mennyiseg: 1, egyseg: 'db' }, { cikk: 'Rézcső 22', mennyiseg: 3, egyseg: 'fm' }, { cikk: 'Ár nélküli', mennyiseg: 2, egyseg: 'db' }];
  const arak = { 'Iszapleválasztó|db': { bolti: 30000, kedvezmenyes: 24000 }, 'Rézcső 22|fm': { bolti: 3333, kedvezmenyes: 2500 } };
  const alap = ajanlat(md, sorok, arak);
  const nulla = ajanlat(md, sorok, arak, { anyagKezelesSzazalek: 0 });
  assert.deepEqual(nulla, alap);
  assert.equal(alap.anyagBolti, 30000 + 9999);
  const b2b = ajanlat(md, sorok, arak, { anyagKezelesSzazalek: 10 });
  assert.equal(b2b.anyag[0].boltiOsszeg, 33000);
  assert.equal(b2b.anyag[1].boltiOsszeg, Math.round(3333 * 3 * 1.1)); // 10999
  assert.equal(b2b.anyag[2].boltiOsszeg, null);
  assert.equal(b2b.anyag[0].bolti, 30000); // az egységár a bolti marad
  assert.equal(b2b.anyag[0].haszon, 33000 - 24000);
  assert.equal(b2b.anyagBolti, 33000 + 10999);
  assert.equal(b2b.vegosszeg, 100000 + 43999);
  assert.equal(b2b.haszon, 9000 + (10999 - 7500));
  assert.equal(b2b.anyagKezelesSzazalek, 10);
});

const adatok = (ajanlatAdat = {}, ugyfel = {}, vallalkozo = {}) => ({
  vallalkozo: { nev: 'Minta Szerelő', ...vallalkozo },
  ugyfel: { nev: 'Példa Kft.', cim: 'Szombathely, Ipari út 1.', adoszam: '12345678-2-18', ...ugyfel },
  ajanlat: { datum: '2026-12-10', ervenyesNap: 15, ...ajanlatAdat },
});
const b2bSor = (kod, mennyiseg) => { const t = tabla.get(kod); return { ...t, mennyiseg, osszeg: t.egysegar * mennyiseg }; };
const pdfAjanlat = (anyagKezelesSzazalek = 0) => {
  const sorok = [b2bSor('b2b_karb_telephely', 1), b2bSor('b2b_sla_4h', 2), b2bSor('lefolyo_kiallas', 1)];
  const md = { sorok, osszesen: sorok.reduce((t, s) => t + s.osszeg, 0), figyelmeztetesek: [] };
  return ajanlat(md, [{ cikk: 'Tágulási tartály 18 l', mennyiseg: 1, egyseg: 'db' }], { 'Tágulási tartály 18 l|db': { bolti: 20000 } }, { anyagKezelesSzazalek });
};

test('B2B PDF: adószám a megrendelőnél, 8–15 napos fizetés, B2B garancia és anyagszöveg', () => {
  const h = ugyfelAjanlatHtml(pdfAjanlat(10), adatok({ ugyfelTipus: 'b2b', b2bAnyagKezeles: 'igen', anyagTetelesen: 'arakkal' }));
  assert.match(h, /Megrendelő<\/span><strong>Példa Kft\.<\/strong><div><span class="ny2-al">Helyszín:<\/span> Szombathely, Ipari út 1\.<\/div><div>Adószám: 12345678-2-18/);
  assert.ok(h.includes(B2B_FIZETES));
  assert.match(h, /8–15 napos banki átutalás/);
  assert.ok(h.includes(B2B_GARANCIA));
  assert.ok(h.includes(B2B_ANYAG));
  assert.match(h, /Céges szolgáltatások és karbantartás/);
  // a mellékletben az egységár is a felárral (20 000 → 22 000), az összeg is
  assert.match(h, /Tágulási tartály 18 l<\/td><td class="num">1 db<\/td><td class="num">22\s000 Ft<\/td><td class="num">22\s000 Ft/);
});

test('B2B PDF: a vállalkozó saját szövegei erősebbek; anyagkezelés nélkül az alap anyagszöveg', () => {
  const h = ugyfelAjanlatHtml(pdfAjanlat(), adatok({ ugyfelTipus: 'b2b' }, {}, { fizetes: 'Saját fizetési feltétel.', garancia: 'Saját garancia.' }));
  assert.ok(h.includes('Saját fizetési feltétel.'));
  assert.ok(!h.includes(B2B_FIZETES));
  assert.ok(h.includes('Saját garancia.'));
  assert.ok(!h.includes(B2B_ANYAG));
  assert.match(h, /Adószám: 12345678-2-18/);
});

test('lakossági PDF: nincs ügyfél-adószám és nincs B2B feltétel', () => {
  for (const aj of [{}, { ugyfelTipus: 'lakossagi', b2bAnyagKezeles: 'igen' }]) {
    const h = ugyfelAjanlatHtml(pdfAjanlat(), adatok(aj));
    assert.doesNotMatch(h, /Adószám: 12345678-2-18/);
    assert.ok(!h.includes(B2B_FIZETES));
    assert.ok(!h.includes(B2B_GARANCIA));
    assert.ok(!h.includes(B2B_ANYAG));
    assert.match(h, /12 hónap \(1 év\) kivitelezői garanciát/);
  }
});

test('ütemek: a b2b_ tételek külön ütemben, a bővített tételek a kategóriájuk szerint, a régiek a helyükön', () => {
  const sorok = ['b2b_oradij_normal', 'lefolyo_kiallas', 'wc_monoblokkos', 'keringeto_szivattyu', 'min_munkadij', 'kulso_viz_kpe', 'radiator_kiallas', 'radiator_felszereles']
    .map((kod) => b2bSor(kod, 1));
  const u = munkaUtemek({ sorok, osszesen: 0 });
  const hova = Object.fromEntries(u.flatMap((x) => x.sorok.map((s) => [s.kod, x.kod])));
  assert.deepEqual(hova, {
    b2b_oradij_normal: 'b2b', lefolyo_kiallas: 'alap', kulso_viz_kpe: 'alap', radiator_kiallas: 'alap',
    wc_monoblokkos: 'szer', radiator_felszereles: 'szer', keringeto_szivattyu: 'futes', min_munkadij: 'egyeb',
  });
  assert.equal(u.find((x) => x.kod === 'b2b').cim, 'Céges szolgáltatások és karbantartás');
});
