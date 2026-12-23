// „Csak munkadíj” ajánlat: az anyag nem számít bele sem az összegbe, sem a haszonba; a PDF és a levél ezt jelzi,
// a munka tartalmának leírása az anyaglistából továbbra is elkészül.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ajanlat } from '../src/arak.js';
import { ugyfelAjanlatHtml, ugyfelLevel, CSAK_MUNKADIJ } from '../src/sablonok.js';

const munkadij = { sorok: [{ kod: 'viz_alapszereles', tetel: 'Vízszerelés alapszerelés', egyseg: 'db', egysegar: 45000, mennyiseg: 2, osszeg: 90000 }], osszesen: 90000, figyelmeztetesek: [] };
const anyagSorok = [{ cikk: 'Rehau Rautitan cső 16', mennyiseg: 10, egyseg: 'fm' }, { cikk: 'Geberit szerelőkeret', mennyiseg: 1, egyseg: 'db' }];
const arak = { 'Rehau Rautitan cső 16|fm': { bolti: 1200, kedvezmenyes: 900 }, 'Geberit szerelőkeret|db': { bolti: 60000, kedvezmenyes: 48000 } };
const adatok = (aj = {}) => ({ vallalkozo: { nev: 'Minta Szerelő' }, ugyfel: { nev: 'Bedi Alíz', cim: 'Sé, Fő u. 1.' }, ajanlat: { datum: '2026-12-11', ervenyesNap: 15, ...aj } });

test('csak munkadíj: a végösszeg a munkadíj, az anyag és a haszon nulla', () => {
  const teljes = ajanlat(munkadij, anyagSorok, arak);
  assert.equal(teljes.vegosszeg, 90000 + 12000 + 60000);
  const a = ajanlat(munkadij, anyagSorok, arak, { csakMunkadij: true });
  assert.equal(a.csakMunkadij, true);
  assert.deepEqual(a.anyag, []);
  assert.equal(a.anyagBolti, 0);
  assert.equal(a.anyagKedvezmenyes, 0);
  assert.equal(a.haszon, 0);
  assert.equal(a.vegosszeg, 90000);
  assert.equal(a.anyagLeiras, anyagSorok); // leírásnak megmarad
  // B2B anyagkezelési felár mellett is csak a munkadíj
  assert.equal(ajanlat(munkadij, anyagSorok, arak, { csakMunkadij: true, anyagKezelesSzazalek: 10 }).vegosszeg, 90000);
  // alapból (és false-szal) változatlan
  assert.deepEqual(ajanlat(munkadij, anyagSorok, arak, { csakMunkadij: false }), teljes);
});

test('csak munkadíj PDF: nincs anyag szakasz, a Feltételek között jelzi, a végösszeg a munkadíj', () => {
  const h = ugyfelAjanlatHtml(ajanlat(munkadij, anyagSorok, arak, { csakMunkadij: true }), adatok({ anyagTetelesen: 'arakkal' }));
  assert.ok(h.includes(CSAK_MUNKADIJ));
  assert.doesNotMatch(h, /Anyag és műszaki tartalom|Anyagköltség összesen|Melléklet: anyaglista|data-ossz="anyag"/);
  assert.match(h, /Fizetendő végösszeg<\/span><span data-ossz="vegosszeg">90\s000 Ft/);
  // a munka tartalmának pontjai az anyaglistából (pl. Rautitan vízvezeték) továbbra is elkészülnek
  const teljes = ugyfelAjanlatHtml(ajanlat(munkadij, anyagSorok, arak), adatok());
  const pontok = (x) => (x.match(/<section class="ny2-szakasz">\s*<h2><span>1<\/span>A munka tartalma[\s\S]*?<\/section>/) ?? [''])[0];
  assert.equal(pontok(h), pontok(teljes));
  // az anyaggal együtt készült ajánlatban nincs ilyen feltétel
  assert.ok(!teljes.includes(CSAK_MUNKADIJ));
});

test('csak munkadíj levél: kiírja, hogy az anyagot a megrendelő biztosítja', () => {
  const l = ugyfelLevel(ajanlat(munkadij, anyagSorok, arak, { csakMunkadij: true }), adatok()).szoveg;
  assert.match(l, /• Munkadíj \(az anyagot a megrendelő biztosítja\): 90\s000 Ft/);
  assert.doesNotMatch(l, /Anyagköltség/);
  assert.match(ugyfelLevel(ajanlat(munkadij, anyagSorok, arak), adatok()).szoveg, /• Anyagköltség: 72\s000 Ft/);
});
