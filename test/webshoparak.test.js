import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bruttoAr, tetelekBeolvasasa, afaValtas, bruttoKezi, kuldhetoTetelek, reszletek, eredmenyOsszesites, biztonsagosLink } from '../src/webshoparak.js';

test('bruttoAr: nettóból +27%, bruttó változatlan', () => {
  assert.equal(bruttoAr(1000, true), 1270);
  assert.equal(bruttoAr(1000, false), 1000);
  assert.equal(bruttoAr('333', true), 423);
});

test('tetelekBeolvasasa: a szerver tételeiből szerkeszthető lista, azonosítóval', () => {
  const l = tetelekBeolvasasa([{ name: ' Cső ', sku: '11', quantity: 5, unit: 'm', rawUnitPrice: 100, shopUnitPrice: 127 }, { name: 'X', quantity: 0, shopUnitPrice: 'x' }]);
  assert.equal(l.length, 2);
  assert.ok(l[0].id && l[0].id !== l[1].id);
  assert.deepEqual({ ...l[0], id: 0 }, { id: 0, name: 'Cső', sku: '11', quantity: 5, unit: 'm', rawUnitPrice: 100, shopUnitPrice: 127 });
  assert.deepEqual({ ...l[1], id: 0 }, { id: 0, name: 'X', sku: '', quantity: 1, unit: 'db', rawUnitPrice: null, shopUnitPrice: 0 });
  assert.deepEqual(tetelekBeolvasasa(null), []);
});

test('afaValtas: az eredeti árból számol újra, eredeti ár nélkül nem nyúl hozzá', () => {
  const l = [{ id: 'a', rawUnitPrice: 1000, shopUnitPrice: 1000 }, { id: 'b', rawUnitPrice: null, shopUnitPrice: 555 }];
  assert.deepEqual(afaValtas(l, true).map((t) => t.shopUnitPrice), [1270, 555]);
  assert.deepEqual(afaValtas(afaValtas(l, true), false).map((t) => t.shopUnitPrice), [1000, 555]);
});

test('bruttoKezi: a kézi bruttó ár után a kapcsoló nem írja vissza a régit', () => {
  const t = bruttoKezi({ id: 'a', rawUnitPrice: 1000, shopUnitPrice: 1270 }, '1 524', true);
  assert.equal(t.shopUnitPrice, 1524);
  assert.equal(t.rawUnitPrice, 1200);
  assert.equal(afaValtas([t], true)[0].shopUnitPrice, 1524);
  assert.equal(afaValtas([t], false)[0].shopUnitPrice, 1200);
  assert.equal(bruttoKezi(t, '', false).rawUnitPrice, null);
});

test('kuldhetoTetelek: a hiányos sorokat jelzi, a többit MaterialItem-ként adja', () => {
  const { items, hibak } = kuldhetoTetelek([
    { id: 'a', name: 'Cső', sku: ' 1136 ', quantity: '50', unit: 'm', rawUnitPrice: 1000, shopUnitPrice: 1270 },
    { id: 'b', name: '', quantity: 1, unit: 'db', shopUnitPrice: 10 },
    { id: 'c', name: 'Idom', sku: '', quantity: 0, unit: 'db', shopUnitPrice: 10 },
    { id: 'd', name: 'Szelep', sku: '', quantity: 2, unit: '', rawUnitPrice: null, shopUnitPrice: 0 },
    { id: 'e', name: 'Könyök', sku: '', quantity: 3, unit: '', rawUnitPrice: null, shopUnitPrice: 450 },
  ]);
  assert.deepEqual(hibak, [1, 2, 3]);
  assert.deepEqual(items, [
    { name: 'Cső', sku: '1136', quantity: 50, unit: 'm', rawUnitPrice: 1000, shopUnitPrice: 1270 },
    { name: 'Könyök', quantity: 3, unit: 'db', shopUnitPrice: 450 },
  ]);
});

test('reszletek és eredmenyOsszesites', () => {
  assert.deepEqual(reszletek([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.deepEqual(reszletek([], 2), []);
  const o = eredmenyOsszesites([
    { status: 'cheaper_online', totalSavings: 1000 }, { status: 'cheaper_online', totalSavings: 250 },
    { status: 'shop_is_best', totalSavings: 0 }, { status: 'not_found', totalSavings: 0 },
  ]);
  assert.deepEqual(o, { grandTotalSavings: 1250, olcsobbDb: 2, boltJobbDb: 1, nincsDb: 1, osszesDb: 4 });
});

test('biztonsagosLink: csak http(s)', () => {
  assert.equal(biztonsagosLink('https://bolt.hu/a?b=1'), 'https://bolt.hu/a?b=1');
  assert.equal(biztonsagosLink('javascript:alert(1)'), '');
  assert.equal(biztonsagosLink('nem link'), '');
});
