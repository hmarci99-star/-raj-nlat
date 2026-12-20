import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ugyfelAjanlatHtml, belsoOsszesitoHtml, datumSzoveg, hozzaadNap, fajlnev } from '../src/sablonok.js';
import { ajanlat } from '../src/arak.js';

const munkadij = {
  sorok: [{ tetel: 'WC felszerelés', egyseg: 'db', egysegar: 20000, mennyiseg: 2, osszeg: 40000, megjegyzes: '' }],
  osszesen: 40000,
};
const anyagSorok = [{ cikk: 'Rehau PX 20 T-idom', egyseg: 'db', mennyiseg: 2 }];
const sz = (x) => new RegExp(x.replace(/ /g, '\\s'));
const a = ajanlat(munkadij, anyagSorok, { 'Rehau PX 20 T-idom|db': { bolti: 2100, kedvezmenyes: 1600 } });
const adatok = {
  vallalkozo: { nev: 'Minta Szerelő', cim: '1111 Budapest, Fő u. 1.', adoszam: '12345678-1-41' },
  ugyfel: { nev: 'Kovács <Anna>', cim: 'Szeged' },
  ajanlat: { datum: '2026-11-25', ervenyesNap: 15, szam: '2026/012' },
};

test('dátumok', () => {
  assert.equal(datumSzoveg('2026-11-25'), '2026. november 25.');
  assert.equal(hozzaadNap('2026-11-25', 15), '2026-12-10');
  assert.equal(hozzaadNap('', 15), '');
});

test('ügyfélajánlat: bolti ár és végösszeg, kedvezményes ár és haszon nélkül', () => {
  const h = ugyfelAjanlatHtml(a, adatok);
  assert.match(h, /Árajánlat/);
  assert.match(h, sz('4 200 Ft')); // anyag bolti áron
  assert.match(h, sz('44 200 Ft')); // végösszeg
  assert.match(h, /Alanyi adómentes/);
  assert.match(h, /Az ajánlat 2026\. december 10-ig érvényes/);
  assert.match(h, /a 2026\. november 25-i nagykereskedelmi árak/);
  assert.doesNotMatch(h, /1\s600|3\s200|Haszon|kedvezm/i);
  assert.match(h, /Kovács &lt;Anna&gt;/);
});

test('belső összesítő: beszerzés és haszon', () => {
  const h = belsoOsszesitoHtml(a, adatok);
  assert.match(h, /Belső összesítő/);
  assert.match(h, sz('3 200 Ft')); // beszerzés
  assert.match(h, sz('1 000 Ft')); // haszon
  assert.match(h, sz('41 000 Ft')); // profit = munkadíj + az anyagon maradó haszon
  assert.match(h, /ebből haszon az anyagon<\/td><td class="num">1\s000 Ft/);
  assert.doesNotMatch(h, /Érvényes/);
});

test('belső összesítő: a társ beállításával a saját és a társ profitrésze, ajánlatonként felülírható arány', () => {
  const tars = { sajatNev: 'Marcell', tarsNev: 'Péter', munkaSzazalek: 40, anyagSzazalek: 0 };
  // munkadíj 40 000 + anyaghaszon 1 000 = 41 000 profit: a társ a munkadíj 40%-a = 16 000, a saját rész 25 000
  const h = belsoOsszesitoHtml(a, adatok, tars);
  assert.match(h, /Marcell része<\/td><td class="num">25\s000 Ft/);
  assert.match(h, /Péter része \(a munkadíjból\)<\/td><td class="num">16\s000 Ft/);
  // ajánlatonként 0%: mind a sajátom
  const h0 = belsoOsszesitoHtml(a, { ...adatok, ajanlat: { ...adatok.ajanlat, tarsArany: '0' } }, tars);
  assert.match(h0, /Marcell része<\/td><td class="num">41\s000 Ft/);
  assert.match(h0, /Péter része \(a munkadíjból\)<\/td><td class="num">0 Ft/);
  // társ nélkül nincs megosztás
  assert.doesNotMatch(belsoOsszesitoHtml(a, adatok), /része/);
});

test('fájlnév', () => {
  assert.equal(fajlnev('Arajanlat', { ugyfel: { nev: 'Kovács Anna' }, ajanlat: { datum: '2026-11-25' } }),
    'Arajanlat_Kovács_Anna_2026-11-25');
  assert.equal(fajlnev('Arajanlat', {}), 'Arajanlat');
});

test('e-mail az ügyfélnek: címzett, tárgy, összesítés, érvényesség, aláírás', async () => {
  const { ugyfelLevel, mailtoLink } = await import('../src/sablonok.js');
  const l = ugyfelLevel(a, {
    ...adatok,
    vallalkozo: { ...adatok.vallalkozo, telefon: '+36 30 123 4567' },
    ugyfel: { nev: 'Kovács Anna', cim: 'Szeged', email: ' anna@example.com ' },
  });
  assert.equal(l.cimzett, 'anna@example.com');
  assert.equal(l.targy, 'Árajánlat – 2026/012 – Szeged');
  assert.match(l.szoveg, /^Tisztelt Kovács Anna!/);
  assert.match(l.szoveg, /A munkadíj 40 000 Ft, az anyag 4 200 Ft, így a fizetendő végösszeg 44 200 Ft\./);
  assert.match(l.szoveg, /2026\. december 10-ig érvényes/);
  assert.match(l.szoveg, /Üdvözlettel,\nMinta Szerelő\n\+36 30 123 4567$/);
  // egy bekezdésbe olvasztva is mondatokból áll (nincs "Munkadíj: … Anyag: …" felsorolás)
  assert.doesNotMatch(l.szoveg, /Összesítve|Munkadíj:/);
  const m = mailtoLink(l);
  assert.ok(m.startsWith('mailto:anna@example.com?subject='));
  assert.equal(decodeURIComponent(m.split('&body=')[1]), l.szoveg);
  assert.match(ugyfelLevel(a, {}).szoveg, /^Tisztelt Megrendelő!/);
});

test('Google Naptár link: felmérés időpontra, kivitelezés egész napos', async () => {
  const { naptarLink, foglalasiLinkHibas } = await import('../src/sablonok.js');
  const adatok = { ugyfel: { nev: 'Kiss Anna', cim: 'Szeged, Fő u. 1.' }, ajanlat: { idopontTipus: 'felmeres', idopont: '2026-12-03T16:30', idotartam: 1.5, szam: 'A-12' } };
  const u = new URL(naptarLink(adatok, 1250000));
  assert.equal(u.searchParams.get('text'), 'Felmérés – Kiss Anna');
  assert.equal(u.searchParams.get('dates'), '20261203T163000/20261203T180000');
  assert.equal(u.searchParams.get('ctz'), 'Europe/Budapest');
  assert.equal(u.searchParams.get('location'), 'Szeged, Fő u. 1.');
  assert.match(u.searchParams.get('details'), /Végösszeg: 1\s250\s000 Ft/);
  const k = new URL(naptarLink({ ...adatok, ajanlat: { idopontTipus: 'kivitelezes', idopont: '2026-12-30T07:00', idotartam: 3 } }));
  assert.equal(k.searchParams.get('dates'), '20261230/20270102');
  assert.equal(k.searchParams.get('ctz'), null);
  assert.equal(naptarLink({ ajanlat: {} }), null);
  assert.ok(foglalasiLinkHibas('https://calendar.google.com/calendar/u/0/r/appointment?hl=hu&pli=1'));
  assert.ok(!foglalasiLinkHibas('https://calendar.app.google/AbC123'));
});

test('foglalási link az ügyfél levelében és PDF-jében, a hibás szerkesztőoldal-link nem', async () => {
  const { ugyfelLevel, ugyfelAjanlatHtml } = await import('../src/sablonok.js');
  const jo = { vallalkozo: { nev: 'Szerelő', foglalas: 'https://calendar.app.google/AbC123' }, ugyfel: {}, ajanlat: {} };
  assert.match(ugyfelLevel(a, jo).szoveg, /Időpontot itt foglalhat.*calendar\.app\.google\/AbC123/);
  const rossz = { ...jo, vallalkozo: { foglalas: 'https://calendar.google.com/calendar/u/0/r/appointment' } };
  assert.doesNotMatch(ugyfelLevel(a, rossz).szoveg, /foglalhat/);
  assert.match(ugyfelAjanlatHtml(a, jo), /Időpontfoglalás/);
  // tegező levélben végig tegez
  const tegez = ugyfelLevel(a, { ...jo, ajanlat: { megszolitas: 'tegezo' } }).szoveg;
  assert.match(tegez, /Időpontot itt tudsz foglalni/);
  assert.doesNotMatch(tegez, /foglalhat|kérdése van|keressen/);
});

test('foglalási üzenet az ügyfélnek', async () => {
  const { foglalasUzenet } = await import('../src/sablonok.js');
  const u = foglalasUzenet({ nev: 'Szerelő Sanyi', telefon: '+36 30 123 4567', foglalas: 'https://calendar.app.google/AbC' }, 'Kiss Anna');
  assert.match(u, /^Tisztelt Kiss Anna!/);
  assert.match(u, /időpontot a helyszíni felméréshez: https:\/\/calendar\.app\.google\/AbC/);
  assert.match(u, /Szerelő Sanyi\n\+36 30 123 4567$/);
  assert.match(foglalasUzenet({ foglalas: 'x' }), /^Jó napot kívánok!/);
});

test('saját foglalási üzenet: sablonná alakítás és visszatöltés más ügyfélre', async () => {
  const { foglalasSablonba, foglalasSablonbol } = await import('../src/sablonok.js');
  const link = 'https://calendar.app.google/AbC';
  const atirt = `Tisztelt Kiss Anna!\n\nKérem, itt foglaljon időpontot: ${link}\nKöszönöm!`;
  const sablon = foglalasSablonba(atirt, link, 'Kiss Anna');
  assert.equal(sablon, 'Tisztelt {nev}!\n\nKérem, itt foglaljon időpontot: {link}\nKöszönöm!');
  assert.equal(foglalasSablonbol(sablon, 'https://x.y/z', 'Nagy Béla'), 'Tisztelt Nagy Béla!\n\nKérem, itt foglaljon időpontot: https://x.y/z\nKöszönöm!');
  assert.match(foglalasSablonbol(sablon, link, ''), /^Jó napot kívánok!/);
  // név nélkül írt szöveg: a "Jó napot kívánok!" megszólítás névre cserélhető marad
  assert.equal(foglalasSablonba(`Jó napot kívánok!\n${link}`, link, ''), 'Tisztelt {nev}!\n{link}');
});

test('ügyfélajánlat: ütemek, márkák, megszólítás, feltételek', async () => {
  const { munkaUtemek, anyagRendszerek, megszolitas } = await import('../src/sablonok.js');
  const md = { osszesen: 0, sorok: [
    { kod: 'viz_alapszereles', tetel: 'Vízszerelés alapszerelés', mennyiseg: 3, egyseg: 'kiállás', egysegar: 45000, osszeg: 135000 },
    { kod: 'wc', tetel: 'WC felszerelés', mennyiseg: 1, egyseg: 'db', egysegar: 20000, osszeg: 20000 },
    { kod: 'sajat-hocserelo', tetel: 'Hőcserélő csere', mennyiseg: 1, egyseg: 'db', egysegar: 35000, osszeg: 35000 },
  ] };
  const u = munkaUtemek(md, { kiallasok: [{ nev: 'WC-tartály', db: 1 }, { nev: 'Mosdó', db: 2 }], szakaszok: { 'sajat-hocserelo': 'futes' } });
  assert.deepEqual(u.map((x) => [x.kod, x.osszeg]), [['alap', 135000], ['szer', 20000], ['futes', 35000]]);
  assert.equal(u[0].pontok[0], 'Új vízkiállások kiépítése falban, aljzatban: WC-tartály, Mosdó (2)');
  assert.equal(u[0].pontok.at(-1), 'Nyomáspróba a burkolás előtt');
  const r = anyagRendszerek([{ cikk: 'Rehau PX 20 toldóhüvely' }, { cikk: 'Rehau PX 16 toldóhüvely' }, { cikk: 'Rehau Rautitan Stabil cső 20x2,9 mm' }, { cikk: 'Rehau RX+ 16-os falikorong (1/2 col)' }, { cikk: '1/2" csaptoldó' }]);
  assert.deepEqual(r, [{ marka: 'Rehau', csaladok: ['PX toldóhüvely', 'Rautitan Stabil cső', 'RX+ falikorong'] }]);
  assert.equal(megszolitas('Kiss Ádám', 'tegezo'), 'Szia Ádám!');
  assert.equal(megszolitas('Kiss Ádám'), 'Tisztelt Kiss Ádám!');
  const h = ugyfelAjanlatHtml(a, { ...adatok, vallalkozo: { ...adatok.vallalkozo, fizetes: 'Anyag a kezdéskor.' }, ajanlat: { ...adatok.ajanlat, megszolitas: 'tegezo' } });
  assert.match(h, /Szia Anna&gt;!|Szia /);
  assert.match(h, /Kérlek, nézd át/);
  assert.match(h, /<dt>Fizetés<\/dt><dd>Anyag a kezdéskor\.<\/dd>/);
  assert.match(h, /Nem tartalmazza/);
});

test('anyag közérthetően: felhasználás szerinti csoportok, egyszerű leírás, fő gyártók', async () => {
  const { anyagKozerthetoen } = await import('../src/sablonok.js');
  const r = anyagKozerthetoen([
    { cikk: 'Rehau Rautitan Stabil cső 16,2x2,6 mm' }, { cikk: 'Rehau PX 20-16-20 T-idom' }, { cikk: 'Rehau RX+ 16-os falikorong (1/2 col)' },
    { cikk: 'TDM menetes sárgaréz 3/4\'\' közcsavar' },
    { cikk: 'Pipelife KAEM lefolyócső 50/0,5 m' }, { cikk: 'Pipelife KAB lefolyóív 50/45°' },
    { cikk: 'Kaiflex csőhéj 4x18 mm' },
    { cikk: 'Giacomini DADO 3/4´´ KB golyóscsap+hollandi' },
    { cikk: 'Grohe Rapid SL WC-tartály (nyomólap nélkül)' },
    { cikk: 'RPP 1/2 col próbadugó' }, { cikk: 'Fischer ED 18 beütőszeg 200 db/doboz' },
  ]);
  assert.deepEqual(r.map((x) => x.cim), ['Vízvezeték', 'Lefolyó (szennyvíz)', 'Csőszigetelés', 'Elzárók és bekötések', 'WC', 'Rögzítés és segédanyagok']);
  assert.deepEqual(r[0].gyartok, ['Rehau']); // a TDM közcsavar nem meghatározó
  assert.match(r[0].leiras, /^német, prémium minőségű, ötrétegű/); // Rehau: kiemelve
  assert.doesNotMatch(r.map((x) => x.leiras).join(' '), /PX|KAEM|T-idom|falikorong/);
  assert.match(r[3].leiras, /elzárócsapok/);
  assert.deepEqual(r[5].gyartok, []);
});

test('főbb tételek: berendezések, szaniterek és a drága tételek névvel, márkával; kis tételek nem', async () => {
  const { foTetelek } = await import('../src/sablonok.js');
  const t = (cikk, bolti, mennyiseg = 1) => ({ cikk, mennyiseg, egyseg: 'db', bolti, boltiOsszeg: bolti * mennyiseg });
  const r = foTetelek([
    t('Rehau PX 20 T-idom', 1500, 10), t('Alföldi mosdószifon', 3000),
    t('Hajdu Z80 ERP villanybojler 80 l', 89900), t('Geberit Duofix AP116 WC-tartály (111.300.00.5)', 52000, 2),
    t('Alföldi Bázis fali WC-csésze', 21000), t('Grundfos Alpha2 25-60 keringető szivattyú', 64000),
  ]);
  assert.deepEqual(r.map((x) => `${x.marka} ${x.nev}`), ['Geberit Duofix AP116 WC-tartály', 'Hajdu Z80 ERP villanybojler 80 l', 'Grundfos Alpha2 25-60 keringető szivattyú', 'Alföldi Bázis fali WC-csésze']);
});

test('munkaleírás az anyaglistából: javaslatok, választás, beillesztés az ütemekbe és a bevezetőbe', async () => {
  const { munkaJavaslatok, utemekJavaslattal } = await import('../src/sablonok.js');
  const t = (cikk, mennyiseg = 1) => ({ cikk, mennyiseg, egyseg: 'db', bolti: 1000, boltiOsszeg: 1000 * mennyiseg });
  const anyag = [t('Rehau Rautitan Stabil cső 20x2,9 mm'), t('Rehau RX+ 16-os falikorong (1/2 col)', 4), t('Pipelife KAEM lefolyócső 50/1 m'),
    t('Grohe Rapid SL WC-tartály (nyomólap nélkül)'), t('Alföldi Bázis fali WC-csésze'), t('Mofém Junior Evo mosdó csaptelep', 2), t('Hajdu Z80 villanybojler')];
  const j = munkaJavaslatok(anyag);
  assert.deepEqual(j.map((x) => x.kod), ['viz', 'alap', 'szer']);
  const alap = j.find((x) => x.kod === 'alap').pontok.join(' | ');
  assert.match(alap, /Rehau ötrétegű csőrendszerrel/);
  assert.match(alap, /4 csatlakozási pont/);
  assert.match(alap, /Falba épített WC-tartály/);
  const szer = j.find((x) => x.kod === 'szer').pontok.join(' | ');
  assert.match(szer, /WC-csésze felszerelése/);
  assert.match(szer, /Csaptelepek felszerelése \(2 db\)/);
  assert.match(szer, /Bojler felszerelése/);
  assert.doesNotMatch(szer, /Mosdó felszerelése/); // a mosdó csaptelep nem mosdó
  // ütembe illesztés: van "alap" ütem a munkadíjból -> oda kerül (a záró pont marad a végén), a "szer" külön blokk összeg nélkül
  const utemek = [{ kod: 'alap', cim: 'Alapszerelés – a burkolás előtt', zaro: 'Nyomáspróba a burkolás előtt', sorok: [{}], osszeg: 300000, pontok: ['Új vízkiállások kiépítése', 'Nyomáspróba a burkolás előtt'] }];
  const u = utemekJavaslattal(utemek, j, ['alap', 'szer']);
  assert.deepEqual(u.map((x) => [x.kod, x.osszeg]), [['alap', 300000], ['szer', null]]);
  assert.equal(u[0].pontok.at(-1), 'Nyomáspróba a burkolás előtt');
  assert.equal(u[0].pontok.filter((p) => /Nyomáspróba/.test(p)).length, 1);
  assert.deepEqual(utemekJavaslattal(utemek, j, []), utemek);
  // a sablonban: bevezető és a munka tartalma
  const html = ugyfelAjanlatHtml({ ...a, anyag }, { ...adatok, ajanlat: { ...adatok.ajanlat, munkaLeiras: 'alap,szer' } });
  assert.match(html, /a következő munkákat tartalmazza: alapszerelés és szerelvényezés\./);
  assert.match(html, /Szerelvényezés – a burkolás után/);
  assert.match(html, /WC-csésze felszerelése/);
});

test('ügyfélajánlat: kivitelezés kezdési idővel a feltételeknél', () => {
  const h = ugyfelAjanlatHtml(a, { ...adatok, ajanlat: { ...adatok.ajanlat, idopontTipus: 'kivitelezes', idopont: '2026-12-07', idotartam: 3, kezdesIdo: '07:30' } });
  assert.match(h, /2026\. december 7\., 07:30 órakor, egyeztetés szerint\./);
});

test('munkaleírás: a csőrendszer márkája a csövekből jön, nem az idomokból', async () => {
  const { munkaJavaslatok } = await import('../src/sablonok.js');
  const anyag = [
    { cikk: 'TDM présidom T 20-16-20', egyseg: 'db', mennyiseg: 6 },
    { cikk: 'TDM présidom könyök 20', egyseg: 'db', mennyiseg: 8 },
    { cikk: 'TDM toldó 16', egyseg: 'db', mennyiseg: 4 },
    { cikk: 'Rehau Rautitan Stabil ötrétegű cső 20x2,9', egyseg: 'fm', mennyiseg: 50 },
  ];
  const szoveg = JSON.stringify(munkaJavaslatok(anyag));
  assert.match(szoveg, /Rehau ötrétegű csőrendszerrel/);
  assert.doesNotMatch(szoveg, /TDM ötrétegű/);
  const marka = JSON.stringify(munkaJavaslatok([{ cikk: 'TDM présidom T 20', egyseg: 'db', mennyiseg: 6 }, { cikk: 'ötrétegű cső 20x2', egyseg: 'fm', mennyiseg: 30 }]));
  assert.doesNotMatch(marka, /TDM ötrétegű/);
});

test('ügyfélajánlat kinézete: mindig Modern, szín, és a kézzel átírt változatban is cserélhető', async () => {
  const { ny2Nyito, ny2StilusCsere } = await import('../src/sablonok.js');
  assert.equal(ny2Nyito({}), '<article class="ny2 ny2-modern" style="--ny-kek: #1f4f8f; --ny-halvany: #ebeff5">');
  assert.equal(ny2Nyito({ pdfSzin: '#1f7a55' }), '<article class="ny2 ny2-modern" style="--ny-kek: #1f7a55; --ny-halvany: #ebf3f0">');
  assert.equal(ny2Nyito({ pdfSzin: 'red' }), '<article class="ny2 ny2-modern" style="--ny-kek: #1f4f8f; --ny-halvany: #ebeff5">');
  assert.equal(ny2StilusCsere('<div><article class="ny2">x</article></div>', {}), '<div><article class="ny2 ny2-modern" style="--ny-kek: #1f4f8f; --ny-halvany: #ebeff5">x</article></div>');
});

test('anyagKozerthetoen: más gyártó ötrétegű csövénél nincs "német, prémium"', async () => {
  const { anyagKozerthetoen } = await import('../src/sablonok.js');
  const r = anyagKozerthetoen([{ cikk: 'Valsir ötrétegű cső 20x2' }, { cikk: 'Valsir T-idom 20' }]);
  assert.match(r[0].leiras, /^ötrétegű/);
});

test('anyagKozerthetoen: Grohe és Geberit WC-tartály kiemelve', async () => {
  const { anyagKozerthetoen } = await import('../src/sablonok.js');
  assert.match(anyagKozerthetoen([{ cikk: 'Grohe Rapid SL WC-tartály (nyomólap nélkül)' }])[0].leiras, /^német, prémium minőségű, falba épített/);
  assert.match(anyagKozerthetoen([{ cikk: 'Geberit Duofix WC-szerelőelem' }])[0].leiras, /^svájci, prémium minőségű, falba épített/);
  assert.match(anyagKozerthetoen([{ cikk: 'Mofém EVO-Tech fali WC-szerelőelem' }])[0].leiras, /^falba épített/);
});
