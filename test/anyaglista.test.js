import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  parseKonyvtar, gyujtAnyaglista, idomHuvelyei, huvelyEltetesek, anyaglistaSzoveg,
} from '../src/anyaglista.js';
import { KIALLAS_TIPUSOK, uresProjekt } from '../src/munkadij.js';

const konyvtar = parseKonyvtar(readFileSync(new URL('../data/kiallas-konyvtar.csv', import.meta.url), 'utf8'));

const projekt = (kiallasok, egyeb = {}) => ({
  ...uresProjekt(),
  kiallasok: { ...uresProjekt().kiallasok, ...kiallasok },
  ...egyeb,
});
const tetel = (e, cikk) => e.sorok.find((s) => s.cikk === cikk);

test('minden kiállástípusnak van csomagja', () => {
  for (const { nev } of KIALLAS_TIPUSOK) assert.ok(konyvtar.has(nev), nev);
  assert.equal(konyvtar.size, 9);
});

test('hüvelyszabály: idomok', () => {
  assert.deepEqual(idomHuvelyei('Rehau PX 20-16-20 T-idom'), [20, 16, 20]);
  assert.deepEqual(idomHuvelyei('Rehau PX 20 T-idom'), [20, 20, 20]);
  assert.deepEqual(idomHuvelyei('Rehau RX+ 16-os falikorong (1/2 col)'), [16]);
  assert.deepEqual(idomHuvelyei('Rehau RX 20-as falikorong (1/2 col)'), [20]);
  assert.deepEqual(idomHuvelyei('Rehau PX 20 könyök'), [20, 20]);
  assert.deepEqual(idomHuvelyei('Rehau PX 20-16 toldóidom'), [20, 16]);
  assert.deepEqual(idomHuvelyei('Rehau PX 20 toldóhüvely'), []);
});

test('a könyvtár minden csomagja megfelel a hüvelyszabálynak', () => {
  for (const [nev, csomag] of konyvtar) assert.deepEqual(huvelyEltetesek(csomag), [], nev);
});

test('mennyiségek a kiállások számával szorzódnak és összeadódnak', () => {
  const e = gyujtAnyaglista(projekt({ wc_tartaly: 2, mosdo: 1 }), konyvtar);
  assert.deepEqual(e.figyelmeztetesek, []);
  // WC: 2 × 1 T-idom, mosdó: 2 T-idom
  assert.equal(tetel(e, 'Rehau PX 20-16-20 T-idom').mennyiseg, 4);
  // WC: 2 × 2 fm, mosdó: 2 fm
  assert.equal(tetel(e, 'Rehau Rautitan Stabil cső 16,2x2,6 mm').mennyiseg, 6);
  assert.equal(tetel(e, 'Grohe Rapid SL WC-tartály (nyomólap nélkül)').mennyiseg, 2);
  assert.equal(tetel(e, 'Grohe Rapid SL fali rögzítő idom').egyseg, 'pár');
});

test('gerinc: cső és csőhéj méterben, a csomagokhoz adva', () => {
  const e = gyujtAnyaglista(projekt({ mosogep: 1 }, { gerinc: { 16: 0, 20: 15 } }), konyvtar);
  assert.equal(tetel(e, 'Rehau Rautitan Stabil cső 20x2,9 mm').mennyiseg, 15);
  assert.equal(tetel(e, 'Kaiflex csőhéj 4x22 mm').mennyiseg, 15);
  assert.equal(tetel(e, 'Rehau Rautitan Stabil cső 16,2x2,6 mm').mennyiseg, 2);
});

test('felülírás: a projekt saját csomagja a könyvtári helyett, hüvely-ellenőrzéssel', () => {
  const sajat = [
    { cikk: 'Más WC-tartály', mennyiseg: 1, egyseg: 'db' },
    { cikk: 'Rehau PX 20-16-20 T-idom', mennyiseg: 1, egyseg: 'db' },
    { cikk: 'Rehau PX 20 toldóhüvely', mennyiseg: 2, egyseg: 'db' },
  ];
  const e = gyujtAnyaglista(projekt({ wc_tartaly: 1 }, { felulirasok: { 'WC-tartály': sajat } }), konyvtar);
  assert.ok(tetel(e, 'Más WC-tartály'));
  assert.equal(tetel(e, 'Grohe Rapid SL WC-tartály (nyomólap nélkül)'), undefined);
  assert.equal(e.figyelmeztetesek.length, 1);
  assert.match(e.figyelmeztetesek[0], /1 db 16-as/);
});

test('a könyvtár nem változik a felülírástól', () => {
  const elotte = JSON.stringify([...konyvtar]);
  gyujtAnyaglista(projekt({ wc_tartaly: 3 }, { felulirasok: { 'WC-tartály': [] } }), konyvtar);
  assert.equal(JSON.stringify([...konyvtar]), elotte);
});

test('e-mail szöveg: márkánként egy blokkban, sorszám és cím nélkül, a márka nélküliek a végén', () => {
  assert.equal(
    anyaglistaSzoveg([
      { cikk: 'Schell Polar II fagybiztos kifolyószelep', mennyiseg: 1, egyseg: 'db' },
      { cikk: 'Rehau PX 20 T-idom', mennyiseg: 3, egyseg: 'db' },
      { cikk: '1/2" csaptoldó 2cm', mennyiseg: 9, egyseg: 'db' },
      { cikk: 'Pipelife KAEM lefolyócső 50/0,5 m', mennyiseg: 4, egyseg: 'db' },
      { cikk: 'Rehau PX 16 toldóhüvely', mennyiseg: 2, egyseg: 'db' },
      { cikk: 'TDM menetes sárgaréz 1/2 közcsavar', mennyiseg: 1, egyseg: 'db' },
      { cikk: 'Avabilincs 16-27', mennyiseg: 1, egyseg: 'db' },
      { cikk: 'Pipelife KAB lefolyóív 50/45°', mennyiseg: 6, egyseg: 'db' },
    ]),
    'Pipelife KAB lefolyóív 50/45° – 6 db\nPipelife KAEM lefolyócső 50/0,5 m – 4 db\n\n'
    + 'Rehau PX 16 toldóhüvely – 2 db\nRehau PX 20 T-idom – 3 db\n\n'
    + 'Schell Polar II fagybiztos kifolyószelep – 1 db\n\n'
    + 'TDM menetes sárgaréz 1/2 közcsavar – 1 db\n\n'
    + '1/2" csaptoldó 2cm – 9 db\nAvabilincs 16-27 – 1 db',
  );
});

test('a könyvtár minden tétele értelmes csoportba kerül', async () => {
  const { anyagCsoport } = await import('../src/anyaglista.js');
  const cs = (c) => anyagCsoport(c);
  assert.equal(cs('Rehau Rautitan Stabil cső 20x2,9 mm'), 'Csövek, csőhéjak');
  assert.equal(cs('Pipelife KAB lefolyóív 50/87,5°'), 'Lefolyó');
  assert.equal(cs('Pipelife KAR szűkítő 50/32'), 'Lefolyó');
  assert.equal(cs('Rehau RX+ 16-os falikorong (1/2 col)'), 'Idomok, falikorongok');
  assert.equal(cs('Grohe Rapid SL WC-tartály (nyomólap nélkül)'), 'Szerelvények, egyéb');
});

test('egyéb munkához rendelt anyag a mennyiséggel szorozva kerül a listára', () => {
  const sajat = [{ kod: 'sajat-hocserelo', tetel: 'Hőcserélő csere', anyag: [{ cikk: 'Lemezes hőcserélő', mennyiseg: 1, egyseg: 'db' }, { cikk: 'Tömítés', mennyiseg: 2, egyseg: 'db' }] }];
  const e = gyujtAnyaglista(projekt({}, { egyeb: { 'sajat-hocserelo': 3 } }), konyvtar, sajat);
  assert.equal(tetel(e, 'Lemezes hőcserélő').mennyiseg, 3);
  assert.equal(tetel(e, 'Tömítés').mennyiseg, 6);
  assert.equal(gyujtAnyaglista(projekt({}), konyvtar, sajat).sorok.length, 0);
});

test('gerinc anyaga módosítható (1 fm-re számolva)', async () => {
  const { gerincAlapAnyag } = await import('../src/anyaglista.js');
  assert.equal(gerincAlapAnyag(20).length, 2);
  const e = gyujtAnyaglista(projekt({}, { gerinc: { 16: 0, 20: 10 } }), konyvtar, [],
    { 20: [{ cikk: 'Rehau Rautitan Stabil cső 20x2,9 mm', mennyiseg: 1, egyseg: 'fm' }, { cikk: 'Csőbilincs 20', mennyiseg: 2, egyseg: 'db' }] });
  assert.equal(tetel(e, 'Csőbilincs 20').mennyiseg, 20);
  assert.equal(tetel(e, 'Kaiflex csőhéj 4x22 mm'), undefined);
});

test('saját kiállás: a csomagja a mennyiséggel szorozva, és alapszerelés jár utána', async () => {
  const { szamolMunkadij } = await import('../src/munkadij.js');
  const { parseMunkadijTabla } = await import('../src/csv.js');
  const tabla = parseMunkadijTabla(readFileSync(new URL('../data/munkadij.csv', import.meta.url), 'utf8'));
  const k = new Map(konyvtar);
  k.set('Bidé', [{ cikk: 'Bidé csaptelep bekötő', mennyiseg: 1, egyseg: 'db' }]);
  const p = projekt({ 'sajat-k-bide': 2 });
  const e = gyujtAnyaglista(p, k, [], {}, [{ kod: 'sajat-k-bide', nev: 'Bidé' }]);
  assert.equal(tetel(e, 'Bidé csaptelep bekötő').mennyiseg, 2);
  assert.equal(szamolMunkadij(p, tabla).osszesen, 2 * 45000);
});

test('csoRendszerre: TECE-nél a Rehau helyett TECE, a toldóhüvely és a tartó megmarad', async () => {
  const { csoRendszerre, teceTetel } = await import('../src/anyaglista.js');
  const sorok = [
    { cikk: 'Rehau Rautitan Stabil cső 16,2x2,6 mm', egyseg: 'fm', mennyiseg: 4 },
    { cikk: 'Rehau PX 20-16-20 T-idom', egyseg: 'db', mennyiseg: 2 },
    { cikk: 'Rehau PX 20 toldóhüvely', egyseg: 'db', mennyiseg: 6 },
    { cikk: 'Rehau O falikorong tartó 75/150', egyseg: 'db', mennyiseg: 1 },
    { cikk: 'Rehau RX+ 16-os falikorong (1/2 col)', egyseg: 'db', mennyiseg: 2 },
    { cikk: 'Rehau RX 16-os falikorong (1/2 col)', egyseg: 'db', mennyiseg: 1 },
    { cikk: 'Pipelife KAB lefolyóív 50/45°', egyseg: 'db', mennyiseg: 3 },
  ];
  assert.deepEqual(csoRendszerre(sorok, 'tece').map((s) => [s.cikk, s.mennyiseg]), [
    ['TECE TECElogo ötrétegű cső 16x2,2 mm', 4],
    ['TECE TECElogo szűkített T-idom 20-16-20', 2],
    ['TECE TECElogo toldóhüvely 20', 6],
    ['TECE falikorong tartó 75/150', 1],
    ['TECE TECElogo falikorong 16x1/2 col', 3],
    ['Pipelife KAB lefolyóív 50/45°', 3],
  ]);
  assert.equal(teceTetel('Rehau PX 20 T-idom'), 'TECE TECElogo T-idom 20');
  assert.equal(teceTetel('Rehau PX 20 könyök'), 'TECE TECElogo könyök 20');
});

test('csoRendszerre: Comapnál cső és idomok cseréje, toldóhüvely és O-tartó nélkül, összevonva', async () => {
  const { csoRendszerre, comapTetel } = await import('../src/anyaglista.js');
  const sorok = [
    { cikk: 'Rehau Rautitan Stabil cső 16,2x2,6 mm', egyseg: 'fm', mennyiseg: 4 },
    { cikk: 'Rehau PX 20-16-20 T-idom', egyseg: 'db', mennyiseg: 2 },
    { cikk: 'Rehau PX 20 toldóhüvely', egyseg: 'db', mennyiseg: 6 },
    { cikk: 'Rehau O falikorong tartó 75/150', egyseg: 'db', mennyiseg: 1 },
    { cikk: 'Rehau O 100 hosszú tartó', egyseg: 'db', mennyiseg: 1 },
    { cikk: 'Rehau RX+ 16-os falikorong (1/2 col)', egyseg: 'db', mennyiseg: 2 },
    { cikk: 'Rehau RX 16-os falikorong (1/2 col)', egyseg: 'db', mennyiseg: 1 },
    { cikk: 'Pipelife KAB lefolyóív 50/45°', egyseg: 'db', mennyiseg: 3 },
  ];
  assert.equal(csoRendszerre(sorok, 'rehau'), sorok);
  assert.deepEqual(csoRendszerre(sorok, 'comap').map((s) => [s.cikk, s.mennyiseg]), [
    ['Comap MultiSkin ötrétegű cső 16x2 mm', 4],
    ['Comap SkinPress szűkített T-idom 20-16-20', 2],
    ['Comap SkinPress falikorong 16x1/2 col', 3],
    ['Pipelife KAB lefolyóív 50/45°', 3],
  ]);
  assert.equal(comapTetel('Rehau Rautitan Stabil cső 20x2,9 mm'), 'Comap MultiSkin ötrétegű cső 20x2 mm');
  assert.equal(comapTetel('Rehau PX 20 T-idom'), 'Comap SkinPress T-idom 20');
});
