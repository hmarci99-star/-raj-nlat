import { test } from 'node:test';
import assert from 'node:assert/strict';
import { naptarEsemeny } from '../src/sablonok.js';
import { napokraBontas, utkozesek, esemenyIdo, NAPTAR_SCOPE, DRIVE_SCOPE, multipartTorzs, mentesFajlnev } from '../src/gnaptar.js';

const adatok = (ajanlat) => ({ ugyfel: { nev: 'Kovács Anna', cim: 'Szeged, Fő u. 1.', email: 'anna@example.com' }, ajanlat: { szam: '2026/14', ...ajanlat } });

test('naptáresemény: felmérés időpontra, budapesti időzónával, órákban', () => {
  const e = naptarEsemeny(adatok({ idopontTipus: 'felmeres', idopont: '2026-12-03T09:30', idotartam: 1.5 }), 0, 'a1');
  assert.equal(e.summary, 'Felmérés – Kovács Anna');
  assert.equal(e.location, 'Szeged, Fő u. 1.');
  assert.deepEqual(e.start, { dateTime: '2026-12-03T09:30:00', timeZone: 'Europe/Budapest' });
  assert.deepEqual(e.end, { dateTime: '2026-12-03T11:00:00', timeZone: 'Europe/Budapest' });
  assert.match(e.description, /Ajánlat: 2026\/14/);
  assert.equal(e.extendedProperties.private.arajanlatId, 'a1');
});

test('naptáresemény: kivitelezés egész napos, munkanapokban (hétvége nélkül), a vége kizárólagos (hónapváltáson át)', () => {
  const e = naptarEsemeny(adatok({ idopontTipus: 'kivitelezes', idopont: '2026-12-30T07:00', idotartam: 4 }), 1016603);
  assert.equal(e.summary, 'Kivitelezés – Kovács Anna');
  assert.deepEqual(e.start, { date: '2026-12-30' });
  assert.deepEqual(e.end, { date: '2027-01-05' }); // szerda, csütörtök, péntek, hétfő
  assert.match(e.description, /4 munkanap \(hétvége nélkül\): 12\.30\., 12\.31\., 01\.01\., 01\.04\./);
  assert.match(e.description, /Végösszeg: 1\s016\s603 Ft/);
  assert.equal(e.extendedProperties, undefined);
  assert.equal(naptarEsemeny(adatok({ idopont: '' })), null);
});

const ev = (id, start, end, extra = {}) => ({ id, summary: id, start, end, ...extra });
const esemenyek = [
  ev('reggel', { dateTime: '2026-12-03T08:00:00' }, { dateTime: '2026-12-03T09:00:00' }),
  ev('delben', { dateTime: '2026-12-03T10:00:00' }, { dateTime: '2026-12-03T11:00:00' }),
  ev('haromnapos', { date: '2026-12-04' }, { date: '2026-12-07' }),
  ev('szabad', { dateTime: '2026-12-03T09:00:00' }, { dateTime: '2026-12-03T12:00:00' }, { transparency: 'transparent' }),
];

test('napokra bontás: a több napos esemény minden napján, egész naposak elöl, időrendben', () => {
  const napok = napokraBontas(esemenyek, '2026-12-03', 7);
  assert.deepEqual(napok.map((n) => n.nap), ['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  assert.deepEqual(napok[0].esemenyek.map((e) => e.id), ['reggel', 'szabad', 'delben']);
  assert.deepEqual(napok[3].esemenyek.map((e) => e.id), ['haromnapos']);
  assert.equal(esemenyIdo(esemenyek[2]).egesznapos, true);
});

test('ütközés: átfedő események, a saját esemény és a „szabad” jelölésűek kivételével', () => {
  const uj = { start: { dateTime: '2026-12-03T09:30:00' }, end: { dateTime: '2026-12-03T10:30:00' } };
  assert.deepEqual(utkozesek(uj, esemenyek).map((e) => e.id), ['delben']);
  assert.deepEqual(utkozesek(uj, esemenyek, 'delben'), []);
  // a pont a végén kezdődő nem ütközik
  assert.deepEqual(utkozesek({ start: { dateTime: '2026-12-03T09:00:00' }, end: { dateTime: '2026-12-03T10:00:00' } }, esemenyek).map((e) => e.id), []);
  // egész napos kivitelezés dec. 5-én: ütközik a háromnapossal
  assert.deepEqual(utkozesek({ start: { date: '2026-12-05' }, end: { date: '2026-12-06' } }, esemenyek).map((e) => e.id), ['haromnapos']);
});

test('csak a naptáreseményekhez kér hozzáférést', () => {
  assert.equal(NAPTAR_SCOPE, 'https://www.googleapis.com/auth/calendar.events');
  assert.equal(DRIVE_SCOPE, 'https://www.googleapis.com/auth/drive.file'); // a Drive-on csak az app saját fájljai
});

test('kivitelezés kezdési idővel: a címben és a leírásban, az esemény egész napos marad', () => {
  const e = naptarEsemeny(adatok({ idopontTipus: 'kivitelezes', idopont: '2026-12-07', idotartam: 2, kezdesIdo: '07:30' }));
  assert.equal(e.summary, 'Kivitelezés – Kovács Anna (kezdés 07:30)');
  assert.match(e.description, /^Kezdés: 07:30/);
  assert.deepEqual(e.start, { date: '2026-12-07' });
});

test('Drive mentés: fájlnév naponta, többrészes feltöltés törzse', () => {
  assert.equal(mentesFajlnev('2026-12-06'), 'arajanlat-mentes-2026-12-06.json');
  const t = multipartTorzs({ name: 'x.json', parents: ['m1'] }, '{"a":1}', 'HAT');
  assert.equal(t, '--HAT\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{"name":"x.json","parents":["m1"]}\r\n--HAT\r\nContent-Type: application/json\r\n\r\n{"a":1}\r\n--HAT--');
});
