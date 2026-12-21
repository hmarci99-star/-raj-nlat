import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEMA_VERZIO, ajanlatMigralas, ajanlatokMigralas, mentesEllenorzes, mentesFajlnev, utolsoMentesSzoveg, ajanlatCimke, egeszFt } from '../src/sema.js';
import { exportAdat, importAdat } from '../src/ajanlatok.js';
import { ajanlatKlon } from '../src/teendok.js';
import { ALAP_GARANCIA, ALAP_ERVENYES_NAP, ugyfelAjanlatHtml } from '../src/sablonok.js';
import { ajanlat } from '../src/arak.js';

const regi = { id: 'r1', ugyfel: 'Kiss Anna', allapot: 'elkuldve', datum: '2026-03-02', osszeg: { vegosszeg: 100000.4, munkadij: 60000 },
  adat: { projekt: { kiallasok: { mosdo: 2 } }, plusz: [{ cikk: 'Szifon', egyseg: 'db', mennyiseg: 1 }, { cikk: 'Cső', egyseg: 'm', mennyiseg: 5, forras: 'pdf' }],
    keziMunkadij: [{ nev: 'Bontás', osszeg: 12000.6 }], adatok: { ugyfel: { nev: 'Kiss Anna' }, ajanlat: { datum: '2026-03-02' } } } };

test('schemaVersion: a verzió nélküli ajánlat migrálódik, az adat megmarad', () => {
  const { rekord, valtozott } = ajanlatMigralas(regi);
  assert.equal(valtozott, true);
  assert.equal(rekord.schemaVersion, SEMA_VERZIO);
  assert.equal(rekord.ugyfel, 'Kiss Anna');
  assert.deepEqual(rekord.adat.projekt, { kiallasok: { mosdo: 2 } });
  assert.deepEqual(rekord.adat.plusz.map((t) => t.source), ['manual', 'auto']);
  assert.deepEqual(rekord.adat.keziMunkadij, [{ nev: 'Bontás', osszeg: 12001, source: 'manual' }]);
  assert.equal(rekord.osszeg.vegosszeg, 100000);
  assert.equal(regi.schemaVersion, undefined, 'a bemenet nem változik');
  // már migrált rekord: nem nyúl hozzá
  assert.equal(ajanlatMigralas(rekord).valtozott, false);
});

test('schemaVersion: hiányos / hibás rekordok', () => {
  const m = ajanlatMigralas({ id: 'x' });
  assert.deepEqual(m.rekord.adat.plusz, []);
  assert.deepEqual(m.rekord.adat.adatok, { ugyfel: {}, ajanlat: {} });
  assert.equal(m.rekord.allapot, 'felmeres');
  const l = ajanlatokMigralas([null, { nincs: 'id' }, regi]);
  assert.equal(l.ajanlatok.length, 1);
  assert.deepEqual(ajanlatokMigralas('nem tömb'), { ajanlatok: [], valtozott: true });
});

test('JSON mentés: export → ellenőrzés → visszaállítás', () => {
  const fajl = exportAdat([regi], { vallalkozo: { nev: 'HM' } });
  assert.equal(JSON.parse(fajl).schemaVersion, SEMA_VERZIO);
  const m = mentesEllenorzes(fajl);
  assert.equal(m.ajanlatok.length, 1);
  assert.equal(m.ajanlatok[0].schemaVersion, SEMA_VERZIO);
  assert.deepEqual(m.beallitasok, { vallalkozo: { nev: 'HM' } });
  assert.match(mentesFajlnev(new Date(2026, 11, 21)), /^ajanlatok-mentes-2026-12-21\.json$/);
});

test('JSON mentés: a hibás fájlt magyar hibaüzenettel visszautasítja', () => {
  assert.throws(() => mentesEllenorzes('nem json'), /nem érvényes JSON/);
  assert.throws(() => mentesEllenorzes('[1,2]'), /nem az alkalmazás mentésfájlja/);
  assert.throws(() => mentesEllenorzes('{"tipus":"mas"}'), /nem az alkalmazás mentésfájlja/);
  assert.throws(() => mentesEllenorzes('{"tipus":"arajanlat-mentes"}'), /hiányzik az ajánlatok listája/);
  assert.throws(() => mentesEllenorzes('{"tipus":"arajanlat-mentes","ajanlatok":[{"ugyfel":"x"}]}'), /1 ajánlatnak hiányzik az azonosítója/);
  assert.throws(() => mentesEllenorzes('{"tipus":"arajanlat-mentes","schemaVersion":99,"ajanlatok":[]}'), /újabb változata/);
  assert.throws(() => mentesEllenorzes('{"tipus":"arajanlat-mentes","ajanlatok":[],"beallitasok":[1]}'), /beállítások/);
  // az összefésülő betöltés is ugyanígy ellenőriz, és nem módosítja a meglévőket
  const meglevo = [{ id: 'a', modositva: '1' }];
  assert.throws(() => importAdat('{"x":1}', meglevo), /mentésfájl/);
  assert.deepEqual(meglevo, [{ id: 'a', modositva: '1' }]);
});

test('utolsó mentés kijelzése: 7 napnál régebbi vagy hiányzó mentésnél emlékeztet', () => {
  const most = new Date(2026, 11, 21, 12).getTime();
  assert.deepEqual(utolsoMentesSzoveg(0, most), { szoveg: 'Még nem készült mentés.', regi: true });
  assert.deepEqual(utolsoMentesSzoveg(most - 86400000, most), { szoveg: 'Utolsó mentés: 2026. dec. 20.', regi: false });
  assert.equal(utolsoMentesSzoveg(most - 8 * 86400000, most).regi, true);
});

test('egész forint: kerekítés tételszinten, nem szám → 0', () => {
  assert.equal(egeszFt(0.1 + 0.2), 0);
  assert.equal(egeszFt(1180 * 25.5), 30090);
  assert.equal(egeszFt(12000.5), 12001);
  assert.equal(egeszFt('abc'), 0);
  assert.equal(egeszFt(undefined), 0);
  const sorok = [0.1, 0.2, 0.3].map((x) => egeszFt(x * 1000));
  assert.equal(sorok.reduce((a, b) => a + b, 0), 600);
});

test('névtelen piszkozat egységes címkéje', () => {
  assert.equal(ajanlatCimke({ ugyfel: 'Kiss Anna' }), 'Kiss Anna');
  assert.equal(ajanlatCimke({ ugyfel: '', datum: '2026-12-21' }), 'Névtelen kalkuláció · dec. 21.');
  assert.equal(ajanlatCimke({ ugyfel: '  ', letrehozva: '2026-03-05T10:00:00Z' }), 'Névtelen kalkuláció · márc. 5.');
  assert.equal(ajanlatCimke({}), 'Névtelen kalkuláció');
});

test('ajánlat klónozása: ügyféladatok ürítve, dátum ma, mentetlen piszkozat', () => {
  const r = { ...regi, adat: { ...regi.adat, adatok: { ugyfel: { nev: 'Kiss Anna', cim: 'Sé', telefon: '+36' }, ajanlat: { datum: '2026-03-02', szam: '2026-012', munkaNev: 'Fürdő', idopont: '2026-04-01' } } } };
  const k = ajanlatKlon(r, '2026-12-21');
  assert.deepEqual(k.adatok.ugyfel, {});
  assert.equal(k.adatok.ajanlat.datum, '2026-12-21');
  assert.equal(k.adatok.ajanlat.munkaNev, 'Fürdő');
  assert.equal(k.adatok.ajanlat.szam, undefined);
  assert.equal(k.adatok.ajanlat.idopont, undefined);
  assert.equal(k.id, undefined);
  assert.equal(k.allapot, undefined);
  assert.deepEqual(k.projekt, { kiallasok: { mosdo: 2 } });
  k.projekt.kiallasok.mosdo = 9;
  assert.equal(r.adat.projekt.kiallasok.mosdo, 2, 'mély másolat');
  assert.deepEqual(k.plusz.map((t) => t.cikk), ['Szifon'], 'a bolti PDF tétele nem jön át');
});

test('alapértelmezés: 20 napos érvényesség és 12 hónapos garancia', () => {
  assert.equal(ALAP_ERVENYES_NAP, 20);
  assert.match(ALAP_GARANCIA, /12 hónap/);
  const a = ajanlat({ sorok: [], osszesen: 0 }, [], {});
  const html = ugyfelAjanlatHtml(a, { vallalkozo: { nev: 'HM' }, ugyfel: { nev: 'Kiss Anna' }, ajanlat: { datum: '2026-12-01', ervenyesNap: ALAP_ERVENYES_NAP } });
  assert.match(html, /\(20 nap\)/);
  assert.match(html, /12 hónap/);
});
