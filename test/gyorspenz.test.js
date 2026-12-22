import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gyorsTetel, haviKeziOsszeg, GYORS_KATEGORIAK } from '../src/gyorspenz.js';

test('gyorsTetel: egész Ft, kiadás negatív, név a kategóriából és a megjegyzésből', () => {
  assert.deepEqual(gyorsTetel({ osszeg: '12 500', elojel: 1, kategoria: 'Kisebb javítás', nev: ' Kiss Béla ', datum: '2026-12-22' }, 'b1'),
    { id: 'b1', datum: '2026-12-22', nev: 'Kisebb javítás – Kiss Béla', osszeg: 12500, kie: 'kozos' });
  const ki = gyorsTetel({ osszeg: '3499,6', elojel: -1, kategoria: 'Üzemanyag', datum: '2026-12-22', kie: 'en' }, 'b2');
  assert.equal(ki.osszeg, -3500);
  assert.equal(ki.nev, 'Üzemanyag');
  assert.equal(ki.kie, 'en');
  assert.equal(gyorsTetel({ osszeg: '800', elojel: -1, datum: '2026-12-22' }, 'b3').nev, 'Kiadás');
  assert.equal(gyorsTetel({ osszeg: '-800', elojel: 1, datum: '2026-12-22' }, 'b4').osszeg, 800);
});

test('gyorsTetel: üres vagy 0 összeg nem ment; hibás dátumnál a mai nap', () => {
  assert.equal(gyorsTetel({ osszeg: '', elojel: 1 }, 'x'), null);
  assert.equal(gyorsTetel({ osszeg: '0', elojel: -1 }, 'x'), null);
  assert.match(gyorsTetel({ osszeg: '100', datum: 'tegnap' }, 'x').datum, /^\d{4}-\d{2}-\d{2}$/);
});

test('haviKeziOsszeg: csak az adott hónap, bevétel és kiadás külön', () => {
  const t = [
    { datum: '2026-12-01', osszeg: 12500 }, { datum: '2026-12-15', osszeg: -3500 },
    { datum: '2026-12-22', osszeg: -1200 }, { datum: '2026-11-30', osszeg: 99999 },
  ];
  assert.deepEqual(haviKeziOsszeg(t, '2026-12'), { be: 12500, ki: 4700, db: 3 });
  assert.deepEqual(haviKeziOsszeg([], '2026-12'), { be: 0, ki: 0, db: 0 });
  assert.ok(GYORS_KATEGORIAK.kiadas.includes('Üzemanyag') && GYORS_KATEGORIAK.bevetel.length > 0);
});
