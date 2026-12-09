// A webshop-árösszehasonlító szerveroldala: árértelmezés, keresés, a két végpont (mockolt fetch-csel, valódi hívás nélkül).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { parseHufPrice, buildSearchQuery, checkItemPrice, compareMaterialList } from '../lib/priceChecker.ts';
import { kezelo, MAX_PDF } from '../server/kezelo.ts';

const eredetiFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = eredetiFetch; });

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

// fetch-csere: a hívásokat naplózza, és útvonal szerint válaszol
function mock(valaszolo) {
  const hivasok = [];
  globalThis.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    const body = init?.body ?? (input instanceof Request ? await input.clone().text() : undefined);
    hivasok.push({ url, body: typeof body === 'string' ? body : undefined, init });
    return valaszolo(url, body);
  };
  return hivasok;
}

const serper = (shopping) => json({ shopping });

test('parseHufPrice: magyar árformátumok', () => {
  assert.equal(parseHufPrice('12 450 Ft'), 12450);
  assert.equal(parseHufPrice('12.450,00 Ft'), 12450);
  assert.equal(parseHufPrice('4 990,50 Ft'), 4991);
  assert.equal(parseHufPrice('12.450 Ft'), 12450);
  assert.equal(parseHufPrice('HUF 12,450'), 12450);
  assert.equal(parseHufPrice('1.234.567 Ft'), 1234567);
  assert.equal(parseHufPrice(''), null);
  assert.equal(parseHufPrice('ingyenes'), null);
  assert.equal(parseHufPrice(undefined), null);
});

test('buildSearchQuery: cikkszámmal márka + cikkszám, anélkül a név', () => {
  assert.equal(buildSearchQuery({ name: 'Rehau Rautitan cső 16', sku: '11360721100', quantity: 1, unit: 'm', shopUnitPrice: 1 }), 'Rehau 11360721100');
  assert.equal(buildSearchQuery({ name: '  Geberit tartály ', sku: 'AB', quantity: 1, unit: 'db', shopUnitPrice: 1 }), 'Geberit tartály');
});

test('checkItemPrice: kiszűri az irreális árakat, a legolcsóbbat és a top 3-at adja', async () => {
  const hivasok = mock(() => serper([
    { title: 'Tartozék', source: 'A', price: '300 Ft', link: 'https://a.hu' },          // túl olcsó (35% alatt)
    { title: 'Jó 1', source: 'B', price: '8 900 Ft', link: 'https://b.hu' },
    { title: 'Jó 2', source: 'C', price: '9.500 Ft', link: 'https://c.hu' },
    { title: 'Raklap', source: 'D', price: '99 000 Ft', link: 'https://d.hu' },         // túl drága (250% felett)
    { title: 'Link nélkül', source: 'E', price: '8 000 Ft' },                             // nincs link
    { title: 'Jó 3', source: 'F', price: '10 200 Ft', link: 'https://f.hu' },
    { title: 'Jó 4', source: 'G', price: '11 000 Ft', link: 'https://g.hu' },
  ]));
  const r = await checkItemPrice({ name: 'Grundfos szivattyú', quantity: 2, unit: 'db', shopUnitPrice: 10000 }, 'kulcs');
  assert.equal(hivasok[0].url, 'https://google.serper.dev/shopping');
  assert.equal(hivasok[0].init.headers['X-API-KEY'], 'kulcs');
  assert.deepEqual(JSON.parse(hivasok[0].body), { q: 'Grundfos szivattyú', gl: 'hu', hl: 'hu', num: 10 });
  assert.equal(r.status, 'cheaper_online');
  assert.equal(r.cheapestOffer.source, 'B');
  assert.deepEqual(r.topOffers.map((o) => o.source), ['B', 'C', 'F']);
  assert.equal(r.unitDifference, 1100);
  assert.equal(r.totalSavings, 2200);
});

test('checkItemPrice: drágább a net → shop_is_best, nincs megtakarítás; nincs találat → not_found', async () => {
  mock(() => serper([{ title: 'X', source: 'B', price: '12 000 Ft', link: 'https://b.hu' }]));
  const r = await checkItemPrice({ name: 'X', quantity: 3, unit: 'db', shopUnitPrice: 10000 }, 'k');
  assert.equal(r.status, 'shop_is_best');
  assert.equal(r.unitDifference, -2000);
  assert.equal(r.totalSavings, 0);
  mock(() => serper([]));
  const n = await checkItemPrice({ name: 'X', quantity: 3, unit: 'db', shopUnitPrice: 10000 }, 'k');
  assert.equal(n.status, 'not_found');
  assert.equal(n.cheapestOffer, null);
});

test('checkItemPrice: Serper-hiba továbbdobva', async () => {
  mock(() => new Response('Unauthorized', { status: 401 }));
  await assert.rejects(checkItemPrice({ name: 'X', quantity: 1, unit: 'db', shopUnitPrice: 1 }, 'k'), /Serper API hiba \(401\)/);
});

test('compareMaterialList: tételenként keres, összesíti a megtakarítást', async () => {
  const hivasok = mock(() => serper([{ title: 'T', source: 'W', price: '900 Ft', link: 'https://w.hu' }]));
  const { results, grandTotalSavings } = await compareMaterialList([
    { name: 'A', quantity: 10, unit: 'm', shopUnitPrice: 1000 },
    { name: 'B', quantity: 1, unit: 'db', shopUnitPrice: 800 },
  ], 'k', 0);
  assert.equal(hivasok.length, 2);
  assert.equal(results[0].totalSavings, 1000);
  assert.equal(results[1].status, 'shop_is_best');
  assert.equal(grandTotalSavings, 1000);
});

// ---- Végpontok ----

const ORIGIN = 'https://hmarci99-star.github.io';
const W_ENV = { ANTHROPIC_API_KEY: 'a', SERPER_API_KEY: 's', APP_JELSZO: 'titok' };
const pdfFajl = (tartalom = '%PDF-1.4 próba', tipus = 'application/pdf') => new File([tartalom], 'bolt.pdf', { type: tipus });
function pdfKeres(fajl, { jelszo = 'titok', origin = ORIGIN, ut = '/pdf-tetelek' } = {}) {
  const fd = new FormData();
  if (fajl) fd.set('pdf', fajl);
  return new Request(`https://w.dev${ut}`, { method: 'POST', body: fd, headers: { Origin: origin, Authorization: `Bearer ${jelszo}` } });
}
const jsonKeres = (body, { jelszo = 'titok', origin = ORIGIN } = {}) => new Request('https://w.dev/ar-osszehasonlitas', {
  method: 'POST', body: JSON.stringify(body), headers: { Origin: origin, Authorization: `Bearer ${jelszo}`, 'Content-Type': 'application/json' },
});

test('Worker: idegen oldal 403, előkérés 204 CORS-fejléccel, GET verzió', async () => {
  assert.equal((await kezelo(pdfKeres(pdfFajl(), { origin: 'https://gonosz.hu' }), W_ENV, 'worker')).status, 403);
  const elo = await kezelo(new Request('https://w.dev/pdf-tetelek', { method: 'OPTIONS', headers: { Origin: ORIGIN } }), W_ENV, 'worker');
  assert.equal(elo.status, 204);
  assert.equal(elo.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  assert.match(elo.headers.get('Access-Control-Allow-Headers'), /Authorization/);
  const get = await kezelo(new Request('https://w.dev/', { headers: { Origin: ORIGIN } }), W_ENV, 'worker');
  assert.deepEqual(await get.json(), { verzio: 1 });
});

test('Worker: jelszó nélkül / rossz jelszóval nem enged', async () => {
  const nincs = await kezelo(pdfKeres(pdfFajl()), { ...W_ENV, APP_JELSZO: '' }, 'worker');
  assert.equal(nincs.status, 500);
  assert.match((await nincs.json()).hiba, /APP_JELSZO/);
  const rossz = await kezelo(pdfKeres(pdfFajl(), { jelszo: 'x' }), W_ENV, 'worker');
  assert.equal(rossz.status, 401);
  assert.equal((await rossz.json()).hiba, 'Hibás jelszó.');
});

test('Hiányzó kulcsok: egyértelmű magyar hibaüzenet (helyben a .env.local-ra utal)', async () => {
  const a = await kezelo(pdfKeres(pdfFajl()), { SERPER_API_KEY: 's' }, 'helyi');
  assert.equal(a.status, 500);
  assert.match((await a.json()).hiba, /Hiányzik a\(z\) ANTHROPIC_API_KEY kulcs.*\.env\.local/);
  const s = await kezelo(jsonKeres({ items: [{ name: 'A', quantity: 1, unit: 'db', shopUnitPrice: 1 }] }), { ANTHROPIC_API_KEY: 'a' }, 'helyi');
  assert.match((await s.json()).hiba, /Hiányzik a\(z\) SERPER_API_KEY kulcs/);
  const w = await kezelo(jsonKeres({ items: [] }), { ...W_ENV, SERPER_API_KEY: '' }, 'worker');
  assert.match((await w.json()).hiba, /SERPER_API_KEY.*Variables and Secrets/);
});

test('PDF-végpont: csak PDF, max. 10 MB', async () => {
  const nemPdf = await kezelo(pdfKeres(pdfFajl('hello', 'text/plain')), W_ENV, 'worker');
  assert.equal(nemPdf.status, 415);
  assert.match((await nemPdf.json()).hiba, /Csak PDF/);
  const hamis = await kezelo(pdfKeres(pdfFajl('nem pdf tartalom')), W_ENV, 'worker');
  assert.equal(hamis.status, 415);
  const nagy = await kezelo(pdfKeres(pdfFajl(new Uint8Array(MAX_PDF + 1))), W_ENV, 'worker');
  assert.equal(nagy.status, 413);
  assert.match((await nagy.json()).hiba, /10 MB/);
  const ures = await kezelo(pdfKeres(null), W_ENV, 'worker');
  assert.equal(ures.status, 400);
});

const anthropicValasz = (szoveg, stop = 'end_turn') => json({
  id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-haiku-4-5', stop_reason: stop, stop_sequence: null,
  content: [{ type: 'text', text: szoveg }], usage: { input_tokens: 10, output_tokens: 10 },
});

test('PDF-végpont: a PDF-et dokumentumként küldi, nettó árból bruttót számol', async () => {
  const hivasok = mock(() => anthropicValasz('```json\n' + JSON.stringify({
    supplierName: 'Próba Bolt', pricesAreNet: true,
    items: [
      { name: 'Rehau cső 16', sku: '1136', quantity: 50, unit: 'm', unitPrice: 1000 },
      { name: 'Összesen', quantity: 0, unit: 'db', unitPrice: 0 },
      { name: 'Könyök', sku: null, quantity: 4, unit: '', unitPrice: 333 },
    ],
  }) + '\n```'));
  const v = await kezelo(pdfKeres(pdfFajl()), W_ENV, 'worker');
  assert.equal(v.status, 200);
  assert.equal(v.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  const adat = await v.json();
  assert.equal(adat.supplierName, 'Próba Bolt');
  assert.equal(adat.pricesAreNet, true);
  assert.deepEqual(adat.items, [
    { name: 'Rehau cső 16', sku: '1136', quantity: 50, unit: 'm', rawUnitPrice: 1000, shopUnitPrice: 1270 },
    { name: 'Könyök', quantity: 4, unit: 'db', rawUnitPrice: 333, shopUnitPrice: 423 },
  ]);
  assert.match(hivasok[0].url, /api\.anthropic\.com\/v1\/messages$/);
  const keres = JSON.parse(hivasok[0].body);
  assert.equal(keres.model, 'claude-haiku-4-5');
  assert.equal('temperature' in keres, false);
  const doc = keres.messages[0].content[0];
  assert.equal(doc.type, 'document');
  assert.equal(doc.source.media_type, 'application/pdf');
  assert.equal(Buffer.from(doc.source.data, 'base64').toString(), '%PDF-1.4 próba');
});

test('PDF-végpont: az ANTHROPIC_MODEL felülírja a modellt; rossz JSON és levágott válasz érthető hibát ad', async () => {
  const hivasok = mock(() => anthropicValasz('ez nem json'));
  const v = await kezelo(pdfKeres(pdfFajl()), { ...W_ENV, ANTHROPIC_MODEL: 'claude-sonnet-5-5' }, 'worker');
  assert.equal(JSON.parse(hivasok[0].body).model, 'claude-sonnet-5-5');
  assert.equal(v.status, 502);
  assert.match((await v.json()).hiba, /nem értelmezhető JSON/);
  mock(() => anthropicValasz('{"items": [', 'max_tokens'));
  const l = await kezelo(pdfKeres(pdfFajl()), W_ENV, 'worker');
  assert.match((await l.json()).hiba, /túl sok tételt/);
});

test('PDF-végpont: érvénytelen Anthropic-kulcs → magyar hibaüzenet', async () => {
  mock(() => json({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }, 401));
  const v = await kezelo(pdfKeres(pdfFajl()), W_ENV, 'worker');
  assert.equal(v.status, 502);
  assert.match((await v.json()).hiba, /Anthropic API-kulcs érvénytelen/);
});

test('Összehasonlító végpont: ellenőrzi a tételeket, és lefuttatja a keresést', async () => {
  const hibas = await kezelo(jsonKeres({ items: [{ name: 'A', quantity: 1, unit: 'db', shopUnitPrice: 100 }, { name: 'B', quantity: -1, shopUnitPrice: 1 }] }), W_ENV, 'worker');
  assert.equal(hibas.status, 400);
  assert.match((await hibas.json()).hiba, /2\. tétel hibás: a mennyiség/);
  const sok = await kezelo(jsonKeres({ items: Array.from({ length: 51 }, () => ({ name: 'A', quantity: 1, shopUnitPrice: 1 })) }), W_ENV, 'worker');
  assert.match((await sok.json()).hiba, /legfeljebb 50/);

  const hivasok = mock(() => serper([{ title: 'Webshop termék', source: 'Bolt.hu', price: '900 Ft', link: 'https://bolt.hu/t' }]));
  const v = await kezelo(jsonKeres({ items: [{ name: ' Rehau  cső ', sku: '', quantity: '10', unit: 'm', rawUnitPrice: 787, shopUnitPrice: 1000.4 }] }), W_ENV, 'worker');
  assert.equal(v.status, 200);
  const adat = await v.json();
  assert.equal(hivasok.length, 1);
  assert.deepEqual(adat.results[0].item, { name: 'Rehau cső', quantity: 10, unit: 'm', rawUnitPrice: 787, shopUnitPrice: 1000 });
  assert.equal(adat.results[0].cheapestOffer.title, 'Webshop termék');
  assert.equal(adat.grandTotalSavings, 1000);
});

test('Helyben jelszó nélkül is megy (ha nincs APP_JELSZO), CORS-fejléc nélkül', async () => {
  mock(() => serper([]));
  const v = await kezelo(new Request('http://localhost:3000/api/ar-osszehasonlitas', {
    method: 'POST', body: JSON.stringify({ items: [{ name: 'A', quantity: 1, unit: 'db', shopUnitPrice: 5 }] }),
  }), { SERPER_API_KEY: 's' }, 'helyi');
  assert.equal(v.status, 200);
  assert.equal(v.headers.get('Access-Control-Allow-Origin'), null);
  assert.equal((await v.json()).results[0].status, 'not_found');
});
