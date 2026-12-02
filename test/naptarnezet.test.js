import { test } from 'node:test';
import assert from 'node:assert/strict';
import { honapRacs, honapLep, ajanlatEsemenyek, osszefesul } from '../src/naptarnezet.js';
import { napokraBontas } from '../src/gnaptar.js';

test('havi rács: 42 nap, hétfővel kezdve', () => {
  const r = honapRacs(2026, 12); // 2026. dec. 1. kedd
  assert.equal(r.length, 42);
  assert.deepEqual(r[0], { nap: '2026-11-30', honapban: false });
  assert.deepEqual(r[1], { nap: '2026-12-01', honapban: true });
  assert.deepEqual(r.at(-1), { nap: '2027-01-10', honapban: false });
  assert.deepEqual(honapRacs(2027, 2)[0], { nap: '2027-02-01', honapban: true }); // hétfőn kezdődik
  assert.deepEqual(honapLep({ ev: 2026, ho: 12 }, 1), { ev: 2027, ho: 1 });
  assert.deepEqual(honapLep({ ev: 2026, ho: 1 }, -1), { ev: 2025, ho: 12 });
});

test('ajánlatok a naptárban: kivitelezés napokra, felmérés órára, elutasított nem; a Google-duplikátum kimarad', () => {
  const r = (id, allapot, ajanlat) => ({ id, allapot, ugyfel: id.toUpperCase(), cim: 'Vép', adat: { adatok: { ajanlat } } });
  const e = ajanlatEsemenyek([
    r('a', 'elfogadva', { idopontTipus: 'kivitelezes', idopont: '2026-12-07', idotartam: 3 }),
    r('b', 'felmeres', { idopontTipus: 'felmeres', idopont: '2026-12-08T09:30', idotartam: 1 }),
    r('c', 'elutasitva', { idopontTipus: 'felmeres', idopont: '2026-12-08T11:00' }),
    r('d', 'elfogadva', {}),
  ]);
  assert.deepEqual(e.map((x) => [x.summary, x.start, x.end]), [
    ['Kivitelezés – A', { date: '2026-12-07' }, { date: '2026-12-10' }],
    ['Felmérés – B', { dateTime: '2026-12-08T09:30:00' }, { dateTime: '2026-12-08T10:30:00' }],
  ]);
  const minden = osszefesul(e, [
    { id: 'g1', summary: 'Fogorvos', start: { dateTime: '2026-12-08T10:00:00' }, end: { dateTime: '2026-12-08T11:00:00' } },
    { id: 'g2', summary: 'Kivitelezés – A (Google)', start: { date: '2026-12-07' }, end: { date: '2026-12-10' }, extendedProperties: { private: { arajanlatId: 'a' } } },
  ]);
  assert.deepEqual(minden.map((x) => `${x.forras}:${x.summary}`), ['ajanlat:Kivitelezés – A', 'ajanlat:Felmérés – B', 'google:Fogorvos']);
  const napok = napokraBontas(minden, '2026-12-07', 7);
  assert.deepEqual(napok.map((n) => [n.nap, n.esemenyek.length]), [['2026-12-07', 1], ['2026-12-08', 3], ['2026-12-09', 1]]);
});
