import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kuldesElottiHianyok } from '../src/ellenorzes.js';

const kodok = (x) => kuldesElottiHianyok(x).map((h) => h.kod);

test('minden megvan: nincs hiány', () => {
  assert.deepEqual(kodok({ ugyfel: { nev: 'Kiss Béla', telefon: '+36301234567' }, anyagTetelek: 3, anyagKoltseg: 12000 }), []);
  assert.deepEqual(kodok({ ugyfel: { nev: 'Kiss Béla', email: 'a@b.hu' } }), [], 'e-mail is elég, anyag nélkül is');
});

test('hiányzó név és elérhetőség', () => {
  assert.deepEqual(kodok({ ugyfel: { nev: '  ' } }), ['nev', 'elerhetoseg']);
  assert.equal(kuldesElottiHianyok({}).find((h) => h.kod === 'nev').ugras, 'ugyfel.nev');
});

test('anyagköltség 0, pedig vannak tételek', () => {
  const h = kuldesElottiHianyok({ ugyfel: { nev: 'X', telefon: '1' }, anyagTetelek: 5, anyagKoltseg: 0 });
  assert.deepEqual(h.map((x) => x.kod), ['anyag']);
  assert.equal(h[0].ugras, 'bolt-pdf');
  assert.match(h[0].szoveg, /5 tétel/);
});

test('becsült árak: csak figyelmeztetés, és csak ha van anyagköltség', () => {
  const h = kuldesElottiHianyok({ ugyfel: { nev: 'X', telefon: '1' }, anyagTetelek: 5, anyagKoltseg: 9000, becsultArak: 2 });
  assert.deepEqual(h.map((x) => [x.kod, x.sulyos]), [['becsult', false]]);
});
