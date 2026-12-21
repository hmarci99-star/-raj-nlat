import { test } from 'node:test';
import assert from 'node:assert/strict';
import { varazsloTetelek, autoAlkalmaz, valaszokBeolvas, osszegzes, uresValaszok, SZERELVENYEK, FUTES } from '../src/varazslo.js';
import { readFileSync } from 'node:fs';
import { parseMunkadijTabla } from '../src/csv.js';

const tabla = parseMunkadijTabla(readFileSync(new URL('../data/munkadij.csv', import.meta.url), 'utf8'));

test('varázsló: Alapszerelés + 2 mosdó → 2 kiállás, Szerelvényezéssel a mosdók is', () => {
  const v = { ...uresValaszok(), fazisok: ['alap'], szerelvenyek: { mosdo: 2 } };
  assert.deepEqual(varazsloTetelek(v), { 'kiallasok.mosdo': 2 });
  v.fazisok = ['alap', 'szerelv', 'bontas', 'kiszallas'];
  assert.deepEqual(varazsloTetelek(v), { 'kiallasok.mosdo': 2, 'szerelvenyek.mosdo_sima': 2, 'extra.oradij_altalanos': 2, 'extra.kiszallas_helyi': 1 });
});

test('varázsló: a fűtés a fázisoktól független', () => {
  const v = { ...uresValaszok(), futes: { radiator_csere: 3, padlofutes: 2 } };
  assert.deepEqual(varazsloTetelek(v), { 'extra.radiator_csere_kotestav': 3, padlofutesKor: 2 });
});

test('varázsló: minden tétel kódja szerepel a munkadíj-táblázatban', () => {
  const kodok = [...SZERELVENYEK.flatMap((s) => [...Object.keys(s.alap), ...Object.keys(s.szerelv)]), ...FUTES.flatMap((f) => Object.keys(f.mezok)), 'extra.oradij_altalanos', 'extra.kiszallas_helyi']
    .filter((m) => /^(extra|szerelvenyek)\./.test(m)).map((m) => m.split('.')[1]);
  for (const k of kodok) assert.ok(tabla.has(k), k);
});

test('varázsló: a válasz módosítása a kézi tételeket megtartja (source: auto | manual)', () => {
  // 2 mosdó a varázslóból (auto), +1 kézzel a keresőből (manual) = 3
  const most = { 'szerelvenyek.mosdo_sima': 3, 'kiallasok.mosdo': 2 };
  const regi = { 'szerelvenyek.mosdo_sima': 2, 'kiallasok.mosdo': 2 };
  // a Szerelvényezés kikapcsolva: a varázsló mosdói eltűnnek, a kézi marad
  assert.deepEqual(autoAlkalmaz(most, regi, { 'kiallasok.mosdo': 2 }), { 'szerelvenyek.mosdo_sima': 1 });
  // 1 mosdóra csökkentve: 1 auto + 1 kézi
  assert.deepEqual(autoAlkalmaz(most, regi, { 'szerelvenyek.mosdo_sima': 1, 'kiallasok.mosdo': 1 }), { 'szerelvenyek.mosdo_sima': 2, 'kiallasok.mosdo': 1 });
  // ha kézzel kevesebb lett, mint az auto rész, nem megy nulla alá
  assert.deepEqual(autoAlkalmaz({ 'kiallasok.mosdo': 1 }, { 'kiallasok.mosdo': 2 }, {}), { 'kiallasok.mosdo': 0 });
});

test('varázsló: hibás / régi mentés beolvasása üres varázslót ad', () => {
  assert.deepEqual(valaszokBeolvas(''), uresValaszok());
  assert.deepEqual(valaszokBeolvas('{nem json'), uresValaszok());
  const v = valaszokBeolvas(JSON.stringify({ jelleg: 'csere', fazisok: ['bontas', 'xx'], szerelvenyek: { kad: '1', mosdo: 0 }, auto: { 'kiallasok.kad': 1 } }));
  assert.equal(v.jelleg, 'csere');
  assert.deepEqual(v.fazisok, ['bontas']);
  assert.deepEqual(v.szerelvenyek, { kad: 1 });
  assert.equal(osszegzes(v, 1), 'Csere / javítás');
  assert.equal(osszegzes(v, 3), '1 kád');
  assert.equal(osszegzes(v, 4), 'kihagyva');
});
