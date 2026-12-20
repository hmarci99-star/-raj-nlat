import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALAP_MODULOK, modulLista, valasztottModulok, modulJavaslat, modulRovidNev } from '../src/modulok.js';
import { ugyfelAjanlatHtml, menetLepesek } from '../src/sablonok.js';
import { ajanlat } from '../src/arak.js';

test('az alapmodulok: 7 modul, mindegyikben leírás, tartalmazza és nem tartalmazza', () => {
  assert.equal(ALAP_MODULOK.length, 7);
  for (const m of ALAP_MODULOK) assert.ok(m.leiras && m.tartalmazza.length && m.nemTartalmazza.length, m.kod);
});

test('modulLista: átírás, elrejtés, saját modul a végén, a pontok soronként', () => {
  const l = modulLista({
    felulirasok: { 'viz-alap': { cim: 'Vízszerelés', leiras: 'x', tartalmazza: '• egy\n\n- kettő', nemTartalmazza: [] } },
    rejtett: ['kozmu'],
    sajat: [{ kod: 'sajat-1', cim: 'Bontás', tartalmazza: ['vésés'] }],
  });
  assert.equal(l.length, 7);
  assert.equal(l[0].kod, 'viz-alap');
  assert.equal(l[0].cim, 'Vízszerelés');
  assert.ok(l[0].modositott);
  assert.deepEqual(l[0].tartalmazza, ['egy', 'kettő']);
  assert.equal(l.at(-1).kod, 'sajat-1');
  assert.ok(!l.some((m) => m.kod === 'kozmu'));
});

test('valasztottModulok: a munka sorrendjében, a kiválasztás sorrendjétől függetlenül', () => {
  const l = modulLista();
  assert.deepEqual(valasztottModulok('atadas,viz-alap,nincs-ilyen', l).map((m) => m.kod), ['viz-alap', 'atadas']);
  assert.deepEqual(valasztottModulok('', l), []);
});

test('modulJavaslat a munkadíj-sorokból', () => {
  assert.deepEqual(modulJavaslat([{ kod: 'viz_alapszereles', tetel: 'Alapszerelés' }, { kod: 'wc', tetel: 'WC felszerelése' }]).sort(), ['atadas', 'szerelvenyezes', 'viz-alap']);
  assert.deepEqual(modulJavaslat([{ kod: 'padlofutes', tetel: 'Padlófűtés' }, { kod: 'gazkazan', tetel: 'Gázkazán bekötése' }]).sort(), ['atadas', 'kazanhaz', 'padlofutes']);
  assert.deepEqual(modulJavaslat([]), []);
});

test('modulRovidNev', () => {
  assert.equal(modulRovidNev({ cim: 'Víz alapszerelés (burkolás előtt)' }), 'víz alapszerelés');
  assert.equal(modulRovidNev({ cim: 'Fűtés alapszerelés: radiátoros rendszer' }), 'fűtés alapszerelés');
  assert.equal(modulRovidNev({ cim: 'WC csere' }), 'WC csere');
});

test('ügyfélajánlat modulokkal: a munka tartalma a modulokból, a bevezetőben felsorolva', () => {
  const munkadij = { sorok: [{ kod: 'wc', tetel: 'WC felszerelés', egyseg: 'db', egysegar: 20000, mennyiseg: 2, osszeg: 40000 }], osszesen: 40000 };
  const a = ajanlat(munkadij, [], {});
  const adatok = { vallalkozo: { nev: 'Minta' }, ugyfel: { nev: 'Teszt Elek' }, ajanlat: { datum: '2026-12-05' } };
  const modulok = valasztottModulok('viz-alap,szerelvenyezes', modulLista());
  const h = ugyfelAjanlatHtml(a, adatok, { modulok });
  assert.match(h, /Víz alapszerelés \(burkolás előtt\)/);
  assert.match(h, /Mit nem tartalmaz az ár\?/);
  // a modulok kizárásai a „Mit nem tartalmaz” oszlopba kerülnek
  for (const m of modulok) for (const x of m.nemTartalmazza) assert.ok(h.includes(x.replace(/&/g, '&amp;')), x);
  assert.match(h, /class="ny2-mt"/); // a munka menete metróvonal (2+ modul)
  assert.match(h, /Burkolás, festés/); // alapszerelés és szerelvényezés között a burkolás
  assert.match(h, /A munka menete és tartalma/);
  assert.match(h, /data-ny-ikon[^>]*stroke="#1f4f8f"/); // ikon a választott színnel
  assert.match(h, /a vezetékek nyomáspróbája/);
  assert.match(h, /a következő munkákat tartalmazza: víz alapszerelés és szerelvényezés\./);
  assert.match(h, /Munkadíj összesen/);
  assert.doesNotMatch(h, /WC felszerelés \(/); // a munkadíj-sorok pontjai helyett a modulok
  // modul nélkül a régi felépítés
  assert.doesNotMatch(ugyfelAjanlatHtml(a, adatok), /ny2-modul-cimke/);
});

test('ikon színe a kézzel átírt ajánlatban is követi a színválasztást', async () => {
  const { ny2StilusCsere, nyIkon } = await import('../src/sablonok.js');
  const h = `<article class="ny2 ny2-modern" style="--ny-kek: #1f4f8f">${nyIkon('cso', '#1f4f8f')}</article>`;
  const uj = ny2StilusCsere(h, { pdfSzin: '#1f7a55' });
  assert.match(uj, /stroke="#1f7a55"/);
  assert.doesNotMatch(uj, /stroke="#1f4f8f"/);
});

test('menetLepesek: szakaszok, a burkolás a burkolás előtti és utáni munka közé kerül', () => {
  const l = modulLista();
  const m = valasztottModulok('viz-alap,padlofutes,szerelvenyezes,atadas', l);
  assert.deepEqual(menetLepesek(m).map((x) => [x.szam, x.fazis]), [[1, 'elotte'], [2, 'elotte'], [null, 'masok'], [3, 'utana'], [4, 'vege']]);
  assert.equal(menetLepesek(m, false).length, 4);
  // nincs burkolás utáni munka: nincs burkolás, a szakasz neve "Kivitelezés"
  assert.deepEqual(menetLepesek(valasztottModulok('kazanhaz,atadas', l)).map((x) => x.fazis), ['kivitelezes', 'vege']);
});

test('csomagok: alap és saját, rejtés, csak létező modulokkal', async () => {
  const { csomagLista, csomagEgyezik, ALAP_CSOMAGOK } = await import('../src/modulok.js');
  assert.ok(ALAP_CSOMAGOK.some((c) => c.nev === 'Fürdőszoba felújítás'));
  const b = { rejtett: ['kozmu'], rejtettCsomagok: ['kazancsere'], csomagok: [{ kod: 'c1', nev: 'Konyha', modulok: ['viz-alap', 'torolt-modul'] }, { kod: 'c2', nev: 'Üres', modulok: ['nincs'] }] };
  const l = csomagLista(b);
  assert.ok(!l.some((c) => c.kod === 'kazancsere'));
  assert.ok(!l.find((c) => c.kod === 'uj-haz').modulok.includes('kozmu')); // az elrejtett modul kimarad
  assert.deepEqual(l.find((c) => c.kod === 'c1').modulok, ['viz-alap']);
  assert.ok(!l.some((c) => c.kod === 'c2'));
  const furdo = l.find((c) => c.kod === 'furdo');
  assert.ok(csomagEgyezik(furdo, ['atadas', 'viz-alap', 'szerelvenyezes']));
  assert.ok(!csomagEgyezik(furdo, ['viz-alap', 'atadas']));
});
