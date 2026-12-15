import { test } from 'node:test';
import assert from 'node:assert/strict';
import { globalKereses, legutobbiAjanlatok } from '../src/kereses.js';

const ajanlatok = [
  { id: 'a1', ugyfel: 'Krizsán Péter', cim: 'Bükkszentkereszt, Fő u. 2', modositva: '2026-11-01', adat: { adatok: { ugyfel: { telefon: '+36 30 123 4567' } } } },
  { id: 'a2', ugyfel: 'Kiss Béla', cim: 'Miskolc', modositva: '2026-11-20', allapot: 'elutasitva' },
  { id: 'a3', ugyfel: 'Nagy Anna', cim: 'Eger', modositva: '2026-11-25', allapot: 'kesz' },
  { id: 'a4', ugyfel: 'Tóth Gábor', cim: 'Miskolc, Kossuth u.', modositva: '2026-11-28', regi: true },
  { id: 'a5', ugyfel: 'Szabó Éva', cim: 'Miskolc', modositva: '2026-11-10' },
];
const feladatok = [{ id: 'f1', nev: 'Krizsán akna', datum: '2026-12-04', megjegyzes: 'kulcs a szomszédnál' }];

test('kereső: ékezet nélkül is talál ajánlatot és feladatot', () => {
  const t = globalKereses(ajanlatok, feladatok, 'krizsan');
  assert.deepEqual(t.map((x) => x.id).sort(), ['a1', 'f1']);
});
test('kereső: cím és több szó', () => {
  assert.deepEqual(globalKereses(ajanlatok, feladatok, 'bükk').map((x) => x.id), ['a1']);
  assert.deepEqual(globalKereses(ajanlatok, feladatok, 'miskolc kiss').map((x) => x.id), ['a2']);
});
test('kereső: telefonszám számjegyekkel, 06-os alakban is', () => {
  assert.deepEqual(globalKereses(ajanlatok, feladatok, '30 123').map((x) => x.id), ['a1']);
  assert.deepEqual(globalKereses(ajanlatok, feladatok, '06301234567').map((x) => x.id), ['a1']);
});
test('kereső: túl rövid vagy üres keresésre nincs találat', () => {
  assert.deepEqual(globalKereses(ajanlatok, feladatok, ''), []);
  assert.deepEqual(globalKereses(ajanlatok, feladatok, 'k'), []);
});
test('legutóbbi ajánlatok: frissebb elöl, elutasított, lezárt, régi és a megnyitott nélkül', () => {
  assert.deepEqual(legutobbiAjanlatok(ajanlatok).map((x) => x.id), ['a5', 'a1']);
  assert.deepEqual(legutobbiAjanlatok(ajanlatok, 'a5').map((x) => x.id), ['a1']);
});
