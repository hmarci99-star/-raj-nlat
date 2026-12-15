import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pdfAdatok, tartozasAllapot, tartozasOsszesites, kozeliTartozasok, napHozzaad } from '../src/tartozasok.js';

const BOLTI = `Ajánlat
Ajánlatkérő:\tMINTA BÉLA EV.\tAjánlat szám:\tAJ01234/26D V:03
Cím:\t1111 Minta\tAdószám:\t12345678-2-18
Fő utca 1\tÉrvényes:\t2026.12.10
Adószám:\t87654321-1-38\tDátum:\t2026.11.25
Ügyintéző:\tMinta Béla\tFizetési mód:\tÁtutalás (20 nap)
Sz.mód/Paritás: SD\tÁFA érték:\t166 164 Ft
Nettó érték:\t615 425 Ft
1111 Minta\tBruttó érték:\t781 589 Ft
1.\tFIS_79815 Fischer beütőszeg\t200,000 db\t58\t11 684 Ft
Bruttó:\t2,00 kg
Vectory® Integrált Ügyviteli Rendszer® Vector Kft.\t2026-11-25 11:52 - Ügyintéző -Példa Kft.
Oldal: 2 / 4\tAjánlat szám:\tAJ01234/26D
Vectory® Integrált Ügyviteli Rendszer® Vector Kft.\t2026-11-25 11:52 - Ügyintéző -Példa Kft.`;

test('pdfAdatok: bolti ajánlat fejlécéből összeg, dátum, 20 napos határidő, bolt, szám', () => {
  assert.deepEqual(pdfAdatok(BOLTI), { osszeg: 781589, datum: '2026-11-25', hatarido: '2026-12-15', fizetesiNap: 20, bolt: 'Példa Kft.', szam: 'AJ01234/26D' });
});

test('pdfAdatok: számla fizetési határidővel és Fizetendő összeggel', () => {
  const r = pdfAdatok('Számla\nSzámlaszám: SZ-2026/0042\nKelt: 2026.12.01\nFizetési határidő: 2026.12.09\nNettó: 10 000 Ft\nFizetendő összeg: 12 700 Ft\nMinta Épületgépész Zrt.');
  assert.equal(r.osszeg, 12700);
  assert.equal(r.datum, '2026-12-01');
  assert.equal(r.hatarido, '2026-12-09');
  assert.equal(r.szam, 'SZ-2026/0042');
  assert.equal(r.bolt, 'Minta Épületgépész Zrt.');
});

test('pdfAdatok: üres vagy ismeretlen szövegből üres mezők', () => {
  assert.deepEqual(pdfAdatok('valami'), { osszeg: 0, datum: '', hatarido: '', fizetesiNap: 0, bolt: '', szam: '' });
  assert.equal(pdfAdatok(undefined).osszeg, 0);
});

test('napHozzaad hónap- és évváltáson át', () => {
  assert.equal(napHozzaad('2026-12-25', 20), '2027-01-14');
  assert.equal(napHozzaad('2026-02-20', 10), '2026-03-02');
});

test('tartozasAllapot', () => {
  const ma = '2026-12-05';
  assert.equal(tartozasAllapot({ hatarido: '2026-12-04' }, ma), 'lejart');
  assert.equal(tartozasAllapot({ hatarido: '2026-12-08' }, ma), 'hamarosan');
  assert.equal(tartozasAllapot({ hatarido: '2026-12-20' }, ma), 'nyitott');
  assert.equal(tartozasAllapot({}, ma), 'nyitott');
  assert.equal(tartozasAllapot({ hatarido: '2026-11-01', kifizetve: true }, ma), 'kifizetve');
});

test('tartozasOsszesites: irányonként, lejártak elöl, kifizetettek külön', () => {
  const ma = '2026-12-05';
  const o = tartozasOsszesites([
    { id: 'a', osszeg: 100, hatarido: '2026-12-20' },
    { id: 'b', osszeg: 50, hatarido: '2026-12-01' },
    { id: 'c', osszeg: 30, irany: 'nekem', hatarido: '2026-12-06' },
    { id: 'd', osszeg: 999, kifizetve: true, kifizetveDatum: '2026-12-02' },
    { id: 'e', osszeg: 10 },
  ], ma);
  assert.deepEqual(o.nyitott.map((t) => t.id), ['b', 'c', 'a', 'e']);
  assert.deepEqual(o.kifizetett.map((t) => t.id), ['d']);
  assert.equal(o.enTartozom, 160);
  assert.equal(o.nekemTartoznak, 30);
  assert.equal(o.lejart, 50);
  assert.equal(o.lejartDb, 1);
  assert.equal(o.nyitott[0].napok, -4);
});

test('kozeliTartozasok: lejárt, ma, holnap; a későbbi és a kifizetett nem', () => {
  const r = kozeliTartozasok([
    { id: 'a', hatarido: '2026-12-06' }, { id: 'b', hatarido: '2026-12-01' }, { id: 'c', hatarido: '2026-12-05' },
    { id: 'd', hatarido: '2026-12-07' }, { id: 'e', hatarido: '2026-12-01', kifizetve: true }, { id: 'f' },
  ], '2026-12-05');
  assert.deepEqual(r.map((t) => [t.id, t.mikor]), [['b', 'lejart'], ['c', 'ma'], ['a', 'holnap']]);
});

test('kozeliTartozasok: a hét többi napja (napok = 7)', () => {
  const r = kozeliTartozasok([
    { id: 'a', hatarido: '2026-12-06' }, { id: 'd', hatarido: '2026-12-07' }, { id: 'x', hatarido: '2026-12-12' }, { id: 'y', hatarido: '2026-12-13' },
  ], '2026-12-05', 7);
  assert.deepEqual(r.map((t) => [t.id, t.mikor]), [['a', 'holnap'], ['d', '2026-12-07'], ['x', '2026-12-12']]);
});
