// Nyomtatható (PDF-be menthető) sablonok: ügyfélajánlat és belső összesítő.
// Bemenet: az ajanlat() eredménye és az ajánlat adatai (vállalkozó, ügyfél, dátum).

import { modulRovidNev } from './modulok.js';
import { IKONOK } from './ikonok.js';
import { SZERELVENY_KODOK } from './munkadij.js';
import { markaCsoportok, anyagMarka } from './anyaglista.js';
import { profitOsztas } from './bevetel.js';
import { munkanapok } from './ajanlatok.js';

const ft = new Intl.NumberFormat('hu-HU', { useGrouping: 'always' });
export const penz = (x) => (x === null || x === undefined ? '–' : `${ft.format(x)} Ft`);
const menny = (x, egyseg) => `${ft.format(x)} ${egyseg}`;

export function escape(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

// "2026-11-25" -> "2026. november 25."
export function datumSzoveg(iso) {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' }).format(d);
}

export function hozzaadNap(iso, napok) {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime()) || !(napok > 0)) return '';
  d.setDate(d.getDate() + Number(napok));
  return d.toISOString().slice(0, 10);
}

// Toldalék dátum után: "2026. december 10." + "ig" -> "2026. december 10-ig".
const datumToldalekkal = (iso, toldalek) => `${datumSzoveg(iso).replace(/\.$/, '')}-${toldalek}`;

const sorok = (...elemek) => elemek.filter(Boolean).map(escape).join('<br>');

function fejlec(cim, adatok) {
  const { vallalkozo: v = {}, ugyfel: u = {}, ajanlat: a = {} } = adatok;
  const ervenyes = hozzaadNap(a.datum, a.ervenyesNap);
  return `
    <header class="ny-fej">
      <div class="ny-vallalkozo">
        <strong>${escape(v.nev)}</strong><br>
        ${sorok(v.cim, v.adoszam && `Adószám: ${v.adoszam}`, v.telefon, v.email)}
      </div>
      <div class="ny-cim">
        <h1>${escape(cim)}</h1>
        ${a.szam ? `<div>Szám: ${escape(a.szam)}</div>` : ''}
        ${a.datum ? `<div>Kelt: ${escape(datumSzoveg(a.datum))}</div>` : ''}
        ${ervenyes ? `<div>Érvényes: ${escape(datumToldalekkal(ervenyes, 'ig'))}</div>` : ''}
      </div>
    </header>
    ${u.nev || u.cim || u.munkaHelye ? `
    <section class="ny-ugyfel">
      <div><span class="ny-cimke">Megrendelő</span><br>${sorok(u.nev, u.cim)}</div>
      ${u.munkaHelye ? `<div><span class="ny-cimke">A munka helye</span><br>${escape(u.munkaHelye)}</div>` : ''}
    </section>` : ''}`;
}

// ---- Ügyfélajánlat (profi, kompakt, a munkából generált tartalommal) ----

const SZERELVENYEK = new Set([...SZERELVENY_KODOK, 'radiator_felszereles']);
const FUTES = new Set(['gazkazan', 'vegyes_kazan', 'hoszivattyu', 'felar_vegyes_kor', 'puffer']);
const UTEMEK = [
  { kod: 'alap', cim: 'Alapszerelés – a burkolás előtt', zaro: 'Nyomáspróba a burkolás előtt' },
  { kod: 'szer', cim: 'Szerelvényezés – a burkolás után', zaro: 'Beüzemelés, tömörség-ellenőrzés' },
  { kod: 'futes', cim: 'Fűtéstechnika', zaro: '' },
  { kod: 'egyeb', cim: 'Egyéb munkák', zaro: '' },
  { kod: 'b2b', cim: 'Céges szolgáltatások és karbantartás', zaro: '' },
];
const SZAKASZ_UTEM = { gerinc: 'alap', szerelvenyek: 'szer', futes: 'futes', egyeb: 'egyeb' };
// A bővített árlista tételei a kategóriájuk szerint (a régi, beépített tételek a fenti szabályok szerint maradnak)
const KATEGORIA_UTEM = { viz: 'alap', gerinc: 'alap', szerelveny: 'szer', futes: 'futes', altalanos: 'egyeb', b2b: 'b2b' };
const BEEPITETT_ALAP = new Set(['radiator_kiallas', 'padlofutes_kor', 'viz_alapszereles', 'kulso_viz', 'kulso_szennyviz']);

function utemKod(sor, szakaszok = {}) {
  const k = sor.kod ?? '';
  // az ütem összegének kézi módosítása (az ajánlat szerkesztésekor): a saját ütemébe tartozik
  if (k.startsWith('korrekcio:')) return k.slice('korrekcio:'.length);
  if (k.startsWith('b2b_')) return 'b2b';
  if (szakaszok[k]) return SZAKASZ_UTEM[szakaszok[k]] ?? 'egyeb';
  if (SZERELVENYEK.has(k)) return 'szer';
  if (FUTES.has(k)) return 'futes';
  if (k.startsWith('kezi:')) {
    // kézzel írt munkadíj: a megnevezés alapján ("Szerelvényezés…", "Kazán…")
    const n = String(sor.tetel).toLowerCase();
    return /szerelvény|beüzem|burkolás után/.test(n) ? 'szer' : /fűtés|kazán|radiátor|hőszivatty/.test(n) ? 'futes' : /egyéb/.test(n) ? 'egyeb' : 'alap';
  }
  if (k.startsWith('sajat-') || k.startsWith('egyeb')) return 'egyeb';
  if (sor.kategoria && !BEEPITETT_ALAP.has(k) && KATEGORIA_UTEM[sor.kategoria]) return KATEGORIA_UTEM[sor.kategoria];
  return 'alap';
}

const mennySzoveg = (m, e) => ((e === 'db' || e === 'tétel') && m === 1 ? '' : ` (${ft.format(m)} ${e})`);

// A munkadíj sorai ütemekbe rendezve; a vízszerelés alapszerelés helyett a kiállások felsorolása.
export function munkaUtemek(munkadij, { szakaszok = {}, kiallasok = [] } = {}) {
  return UTEMEK.map((u) => {
    const sorok = munkadij.sorok.filter((s) => utemKod(s, szakaszok) === u.kod);
    if (!sorok.length) return null;
    const pontok = [];
    const alapszereles = sorok.filter((s) => s.kod === 'viz_alapszereles' || String(s.kod).startsWith('alapszereles:'));
    if (alapszereles.length && kiallasok.length) {
      pontok.push(`Új vízkiállások kiépítése falban, aljzatban: ${kiallasok.map((k) => `${k.nev}${k.db > 1 ? ` (${ft.format(k.db)})` : ''}`).join(', ')}`);
    }
    for (const s of sorok) {
      if (String(s.kod).startsWith('korrekcio:')) continue; // az összegben benne van, pontként nem
      // kézi munkadíj, amelynek a neve maga az ütem (pl. "Alapszerelés"): pontként fölösleges ismétlés
      if (String(s.kod).startsWith('kezi:') && kisbetu(u.cim).startsWith(kisbetu(String(s.tetel).trim()))) continue;
      if (alapszereles.includes(s) && kiallasok.length) continue;
      pontok.push(`${s.tetel}${mennySzoveg(s.mennyiseg, s.egyseg)}`);
    }
    if (u.zaro) pontok.push(u.zaro);
    return { ...u, sorok, pontok, osszeg: sorok.reduce((t, s) => t + s.osszeg, 0) };
  }).filter(Boolean);
}

// A beépülő anyag márkánként, termékcsaládokkal ("Rehau – Rautitan Stabil cső, PX toldóhüvely, RX falikorong").
export function anyagRendszerek(anyag) {
  const csoportok = markaCsoportok(anyag.map((s) => ({ cikk: s.cikk })));
  return csoportok.filter((c) => c.marka).map((c) => {
    const csaladok = [];
    for (const s of c.sorok) {
      // A márka utáni rész az első vesszőig, méretek és mértékegységek nélkül; ha hosszú, a rendszer
      // (nagybetűs szavak, pl. "RX", "Rautitan Stabil") és a termék (utolsó szó, pl. "falikorong").
      const szavak = s.cikk.slice(c.marka.length).split(',')[0]
        .replace(/\([^)]*\)/g, ' ')
        .split(/\s+/)
        .filter((w) => w && !/\d/.test(w) && !/^(mm|cm|m|col|db|fm|x|–|-)$/i.test(w));
      const elol = [];
      for (const w of szavak) { if (elol.length < 2 && /^\p{Lu}/u.test(w)) elol.push(w); else break; }
      const nev = (szavak.length <= 3 ? szavak : [...elol, szavak.at(-1)]).join(' ').trim();
      if (nev && !csaladok.includes(nev)) csaladok.push(nev);
    }
    return { marka: c.marka, csaladok: csaladok.slice(0, 5) };
  });
}

// Az anyag közérthetően, az ügyfélnek: felhasználás szerinti csoportok (vízvezeték, lefolyó, szigetelés…),
// rövid, nem szakmai leírással és a gyártókkal. A szakmai terméknevek (PX T-idom, KAEM…) a tételes mellékletben maradnak.
const kisbetu = (x) => String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const ANYAG_CSOPORTOK = [
  { kod: 'wc', cim: 'WC', minta: /wc[- ]?(tartaly|szereloelem)|rapid sl|nyomolap|fali rogzito idom|beepitheto tartaly/,
    leiras: () => 'falba épített (rejtett) WC-tartály a fali WC-hez' },
  { kod: 'szigeteles', cim: 'Csőszigetelés', minta: /csohej|kaiflex|tubolit|szigetel/,
    leiras: () => 'a vízcsövek hőszigetelése' },
  { kod: 'lefolyo', cim: 'Lefolyó (szennyvíz)', minta: /lefolyo|\bka[ebr][a-z]?\b|\bkg\b|\bht\b|buzzar|szifon|folyoka|osszefolyo|rdst/,
    leiras: (n) => `tokos műanyag lefolyócsövek és idomok gumigyűrűs tömítéssel${/folyoka/.test(n) ? '; a zuhanyhoz padlóba épített folyóka' : ''}` },
  { kod: 'futes', cim: 'Fűtés', minta: /radiator|padlofut|oszto|gyujto|termosztat|termofej|kazan|puffer|tagulasi|keringeto|hoszivattyu/,
    leiras: () => 'a fűtési rendszer elemei' },
  { kod: 'szerelveny', cim: 'Elzárók és bekötések', minta: /golyoscsap|sarokszelep|kifolyoszelep|fagybiztos|szelep|szuro|nyomascsokk|visszacsap|vizora|mosogep[- ]?csatlakoz|flexibilis|csap\b/,
    leiras: (n) => {
      const reszek = [[/golyoscsap/, 'elzárócsapok'], [/sarokszelep/, 'sarokszelepek'], [/fagybiztos|kifolyoszelep/, 'fagybiztos kerti csap'],
        [/mosogep[- ]?csatlakoz/, 'mosógép-csatlakozó'], [/flexibilis/, 'bekötőcsövek'], [/szuro/, 'vízszűrő'], [/nyomascsokk/, 'nyomáscsökkentő'], [/vizora/, 'vízóra-bekötés']]
        .filter(([m]) => m.test(n)).map(([, t]) => t);
      const lista = reszek.length > 1 ? `${reszek.slice(0, -1).join(', ')} és ${reszek.at(-1)}` : (reszek[0] ?? 'csapok és szelepek');
      return lista;
    } },
  { kod: 'rogzites', cim: 'Rögzítés és segédanyagok', minta: /tarto|bilincs|beutoszeg|dubel|tipli|csavar|szalag|purhab|ragaszto|gipsz|szilikon|teflon|kender|tomit|probadugo|vagokorong/,
    leiras: () => 'csőtartók, rögzítők, tömítő- és segédanyagok', gyartoNelkul: true },
  { kod: 'viz', cim: 'Vízvezeték', minta: /rautitan|stabil|\bpx\b|\brx\+?\b|pex|otretegu|cso\b|cső|toldo|t-idom|konyok|falikorong|menetes|kozcsavar|csaphosszabbito|hollandi|csatlakozo|idom/,
    leiras: (n) => (/rautitan|stabil|otretegu|pex|\/al\//.test(n)
      ? `ötrétegű, alumínium betétes műanyag csövek préselt kötésekkel`
      : 'a hideg- és melegvíz-vezeték csövei és kötőelemei') },
];
// A márka eredete és minősége az ügyfélnek (a csoport fő gyártójánál).
export const MARKA_KIEMELES = { rehau: 'német, prémium minőségű', tece: 'német, prémium minőségű', grohe: 'német, prémium minőségű', geberit: 'svájci, prémium minőségű' };
const SORREND = ['viz', 'lefolyo', 'szigeteles', 'szerelveny', 'wc', 'futes', 'rogzites', 'egyeb'];
const NEM_GYARTO = new Set(['Vegyes', 'Egyéb']);
// Maga a cső (nem csőhéj, védőcső, idom): ennek a márkája számít a csőrendszer gyártójának.
const csoTetel = (n) => /\bcso\b/.test(n) && /otretegu|rautitan|stabil|pex|pe-?rt|\bpp-?r\b|alu/.test(n)
  && !/csohej|vedocso|flexibilis|idom|konyok|toldo|bilincs|hollander/.test(n);

export function anyagKozerthetoen(anyag) {
  const markaja = new Map();
  for (const c of markaCsoportok(anyag.map((s) => ({ cikk: s.cikk })))) for (const s of c.sorok) if (c.marka) markaja.set(s.cikk, c.marka);
  const csoportok = new Map();
  for (const s of anyag) {
    const n = kisbetu(s.cikk);
    const cs = ANYAG_CSOPORTOK.find((c) => c.minta.test(n)) ?? { kod: 'egyeb', cim: 'Egyéb anyagok', leiras: () => 'a munkához szükséges további anyagok', gyartoNelkul: true };
    if (!csoportok.has(cs.kod)) csoportok.set(cs.kod, { cs, nevek: [], gyartok: new Map() });
    const g = csoportok.get(cs.kod);
    g.nevek.push(n);
    const m = markaja.get(s.cikk);
    // a csövek márkája többet nyom, mint az idomoké (a csőrendszer gyártója a lényeg)
    if (m && !NEM_GYARTO.has(m)) g.gyartok.set(m, (g.gyartok.get(m) ?? 0) + (csoTetel(n) ? 5 : 1));
  }
  return SORREND.filter((k) => csoportok.has(k)).map((k) => {
    const { cs, nevek, gyartok } = csoportok.get(k);
    // Csak a meghatározó gyártók (a csoport tételeinek legalább negyede), hogy az apró kiegészítők márkája ne zavarjon.
    const fo = [...gyartok].filter(([, db]) => db >= Math.max(1, nevek.length / 4)).sort((x, y) => y[1] - x[1]).map(([m]) => m);
    const gy = cs.gyartoNelkul ? [] : fo.slice(0, 3);
    // a prémium gyártók kiemelve, ha ők a csoport fő gyártója (pl. "REHAU vízvezeték – német, prémium minőségű, ötrétegű…")
    const kiemeles = MARKA_KIEMELES[kisbetu(gy[0] ?? '')];
    return { cim: cs.cim, leiras: `${kiemeles ? `${kiemeles}, ` : ''}${cs.leiras(nevek.join(' | '))}`, gyartok: gy };
  });
}

// A főbb, nagy értékű tételek névvel az ügyfélnek (pl. "Hajdu villanybojler", "Geberit AP 116 WC-tartály",
// "Alföldi WC-csésze"): berendezések és szaniterek a nevük alapján, vagy bármi, aminek az egységára legalább 20 000 Ft.
// A kis tételek (idomok, csövek, rögzítők) nem kerülnek ide.
const FO_TETEL = /bojler|vizmelegito|wc[- ]?csesze|\bcsesze|wc[- ]?tartaly|szereloelem|nyomolap|\bmosdo|mosdotal|kezmoso|\bkad\b|furdokad|zuhanytalca|zuhanykabin|zuhanyfal|zuhanyrendszer|zuhanyfolyoka|csaptelep|mosogatotalca|radiator|torolkozoszarito|kazan|hoszivattyu|puffer|tagulasi tartaly|keringeto|oszto[- ]?gyujto|hazi vizmu|szivattyu|vizlagyito|vizszuro berendezes|bide|piszoar/;
const NEM_FO_TETEL = /szifon|lefolyo|buzzar|szelep|csatlakoz|tarto\b|rogzit|idom|tomit|dugo|bilincs|hollandi|konzol|csavar|szigetel|csohej|kotes|hosszabbit/;
export function foTetelek(anyag, max = 8) {
  const ar = (s) => (Number.isFinite(s.bolti) ? s.bolti : null);
  return anyag
    .filter((s) => {
      const n = kisbetu(s.cikk);
      if (NEM_FO_TETEL.test(n) && !(ar(s) >= 20000)) return false;
      return FO_TETEL.test(n) || ar(s) >= 20000;
    })
    .sort((x, y) => (y.boltiOsszeg ?? 0) - (x.boltiOsszeg ?? 0))
    .slice(0, max)
    .map((s) => {
      const marka = anyagMarka(s.cikk);
      const nev = (marka ? s.cikk.slice(marka.length) : s.cikk)
        .replace(/\(\s*[\d\s,.-]*\)/g, ' ') // cikkszám zárójelben
        .replace(/,\s*\d+\s*(db|m|cs)\s*\/\s*\w+.*$/i, '') // kiszerelés a végén ("35 db/doboz")
        .replace(/\s+/g, ' ').trim();
      return { marka, nev, mennyiseg: s.mennyiseg, egyseg: s.egyseg };
    });
}

// A beépülő anyagok főbb gyártói az ügyfélnek (a minőség jelzése): márkánként, a legnagyobb anyagértékű elöl
// (ár nélkül a tételszám dönt), mellette, hogy miből (pl. „REHAU – vízvezeték · német, prémium minőségű”).
export function foGyartok(anyag, max = 8) {
  const gyujto = new Map();
  for (const c of markaCsoportok(anyag.filter((s) => s.mennyiseg > 0))) {
    if (!c.marka || NEM_GYARTO.has(c.marka)) continue;
    const kategoriak = new Map();
    let ertek = 0;
    for (const s of c.sorok) {
      ertek += Number.isFinite(s.boltiOsszeg) ? s.boltiOsszeg : 0;
      const cs = ANYAG_CSOPORTOK.find((x) => x.minta.test(kisbetu(s.cikk)));
      const cim = cs && !cs.gyartoNelkul ? cs.cim : null;
      if (cim) kategoriak.set(cim, (kategoriak.get(cim) ?? 0) + 1);
    }
    const mit = [...kategoriak].sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k]) => (k === 'WC' ? k : k.charAt(0).toLowerCase() + k.slice(1)).replace(/\s*\(.*\)$/, ''));
    if (!mit.length && c.sorok.some((x) => FO_TETEL.test(kisbetu(x.cikk)))) mit.push('szaniterek, berendezések');
    if (!mit.length) continue; // csak azonosítható szerepű gyártó (a kódszerű „márkák”, pl. RPP, kimaradnak)
    gyujto.set(c.marka, { marka: c.marka, db: c.sorok.length, ertek, mit, kiemeles: MARKA_KIEMELES[kisbetu(c.marka)] ?? '' });
  }
  return [...gyujto.values()].sort((x, y) => y.ertek - x.ertek || y.db - x.db).slice(0, max);
}

// Részletes anyaglista az ajánlatba, kompaktan: márkánként, kis betűvel, két oszlopban, a márka a csoport fejében.
function reszletesAnyaglista(anyag) {
  const osszes = markaCsoportok(anyag.filter((s) => s.mennyiseg > 0));
  if (!osszes.length) return '';
  // Az egytételes márkák az "Egyéb" csoportba kerülnek, teljes névvel – így nem lesz sok egysoros fejléc.
  const egyeb = osszes.filter((c) => !c.marka || c.sorok.length < 2).flatMap((c) => c.sorok)
    .sort((x, y) => x.cikk.localeCompare(y.cikk, 'hu', { numeric: true }));
  const csoportok = [...osszes.filter((c) => c.marka && c.sorok.length >= 2), ...(egyeb.length ? [{ marka: '', sorok: egyeb }] : [])];
  return `<div class="ny2-reszletes"><h3>Részletes anyaglista <span>(${anyag.length} tétel)</span></h3>
    ${csoportok.map((c) => `<div class="ny2-rcs"><div class="ny2-rcs-fej">${c.marka ? `<span class="ny2-marka">${escape(c.marka)}</span>` : 'Egyéb'}</div>
      <ul>${c.sorok.map((s) => `<li><span>${escape((c.marka ? s.cikk.slice(c.marka.length) : s.cikk).replace(/\(\s*[\d\s,.-]*\)/g, ' ').replace(/\s+/g, ' ').trim())}</span><span class="ny2-rcs-menny">${escape(menny(s.mennyiseg, s.egyseg))}</span></li>`).join('')}</ul></div>`).join('')}
  </div>`;
}

// ---- A munka leírása az anyaglistából: javaslatok, amelyekből egyet vagy többet választhatsz ----
// Az anyaglista tételeiből kiolvassa, milyen munka készül (vízvezeték, lefolyó, falba épülő tartály, szaniterek,
// fűtés, kerti csap), és ebből ajánl munkaleírást pontokba szedve. A kiválasztottak az ügyfélajánlat „A munka
// tartalma” részébe kerülnek (a megfelelő ütembe, ha a munkadíjból már van ilyen), és a bevezetőbe.
export const MUNKA_JAVASLAT_UTEM = { viz: 'alap', alap: 'alap', szer: 'szer', futes: 'futes', kulteri: 'egyeb' };
export function munkaJavaslatok(anyag) {
  const sorok = anyag.map((s) => ({ ...s, n: kisbetu(s.cikk).replace(/\([^)]*\)/g, ' ') }));
  const van = (re) => sorok.filter((s) => re.test(s.n));
  const db = (re) => van(re).reduce((t, s) => t + (s.egyseg === 'db' ? Number(s.mennyiseg) || 0 : 0), 0);
  const csoportok = anyagKozerthetoen(anyag);
  const gyarto = (cim) => csoportok.find((c) => c.cim === cim)?.gyartok?.[0] ?? '';
  const ennyi = (n) => (n > 1 ? ` (${n} db)` : '');
  const viz = van(/rautitan|stabil|\bpx\b|\brx\+?\b|pex|otretegu|falikorong|toldo|t-idom|presidom/);
  const otretegu = viz.some((s) => /rautitan|stabil|otretegu|pex/.test(s.n));
  // A csőrendszer márkája magukból a csövekből (nem az idomokból, bilincsekből, kiegészítőkből): ha a csöveknek
  // nincs felismerhető márkája, nem írunk márkát.
  const csovek = sorok.filter((s) => csoTetel(s.n));
  const csoMarkak = new Map();
  for (const s of csovek) { const m = anyagMarka(s.cikk); if (m) csoMarkak.set(m, (csoMarkak.get(m) ?? 0) + 1); }
  const csoMarka = csovek.length ? ([...csoMarkak].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '') : gyarto('Vízvezeték');
  const lefolyo = van(/lefolyo|\bka[ebr][a-z]?\b|\bkg\b|\bht\b|osszefolyo|rdst/);
  const alap = [
    viz.length && `Hideg- és melegvíz-vezeték kiépítése ${csoMarka ? `${csoMarka} ` : ''}${otretegu ? 'ötrétegű csőrendszerrel, préselt kötésekkel' : 'csőrendszerrel'}`,
    db(/falikorong/) && `Vízkiállások kiépítése falban, aljzatban (${db(/falikorong/)} csatlakozási pont)`,
    lefolyo.length && `Szennyvíz-elvezetés kiépítése tokos lefolyócsövekkel${gyarto('Lefolyó (szennyvíz)') ? ` (${gyarto('Lefolyó (szennyvíz)')})` : ''}`,
    van(/csohej|kaiflex|tubolit/).length && 'A vízcsövek hőszigetelése',
    van(/wc[- ]?(tartaly|szereloelem)|rapid sl|beepitheto tartaly/).length && `Falba épített WC-tartály beépítése${ennyi(db(/wc[- ]?(tartaly|szereloelem)|rapid sl|beepitheto tartaly/))}`,
    van(/mosogep[- ]?csatlakoz|hl ?4/).length && 'Falba épített mosógép-csatlakozó (bűzzáras) beépítése',
    van(/folyoka|osszefolyo/).length && 'Zuhanyfolyóka / padlóösszefolyó beépítése',
  ].filter(Boolean);
  const szer = [
    van(/wc[- ]?csesze|\bcsesze/).length && `WC-csésze felszerelése${ennyi(db(/wc[- ]?csesze|\bcsesze/))}`,
    van(/nyomolap/).length && 'Nyomólap felszerelése',
    van(/^(?!.*(szifon|csaptelep|szelep|tukor|szekreny)).*(\bmosdo|kezmoso)/).length && `Mosdó felszerelése${ennyi(db(/^(?!.*(szifon|csaptelep|szelep|tukor|szekreny)).*(\bmosdo|kezmoso)/))}`,
    van(/csaptelep/).length && `Csaptelepek felszerelése${ennyi(db(/csaptelep/))}`,
    van(/zuhanyszett|zuhanyrendszer|zuhanykabin|zuhanyfal|zuhanyajto/).length && 'Zuhanyrendszer / zuhanykabin felszerelése',
    van(/bojler|vizmelegito/).length && 'Bojler felszerelése és bekötése',
    van(/sarokszelep|flexibilis|bekotocso/).length && 'Sarokszelepek és bekötőcsövek felszerelése',
    van(/szifon/).length && 'Szifonok bekötése',
    van(/mosogatotalca/).length && 'Mosogatótálca bekötése',
  ].filter(Boolean);
  const futes = [
    van(/radiator/).length && `Radiátorok felszerelése és bekötése${ennyi(db(/radiator/))}`,
    van(/padlofut/).length && 'Padlófűtés-körök kiépítése',
    van(/oszto[- ]?gyujto/).length && 'Osztó-gyűjtő beépítése',
    van(/termosztat|termofej/).length && 'Termosztatikus szelepek, fejek felszerelése',
    van(/kazan|hoszivattyu|puffer/).length && 'A hőtermelő bekötése',
    van(/tagulasi|keringeto/).length && 'Tágulási tartály, keringető szivattyú beépítése',
  ].filter(Boolean);
  const kulteri = [van(/fagybiztos|kifolyoszelep|kerti ?csap/).length && 'Fagybiztos kültéri (kerti) csap kiépítése'].filter(Boolean);
  const lista = [];
  if (alap.length || szer.length) lista.push({ kod: 'viz', cim: 'Vízszerelés', leiras: 'egyben, ütemek nélkül', pontok: [...alap, ...szer, 'Nyomáspróba, beüzemelés, tömörség-ellenőrzés'] });
  if (alap.length) lista.push({ kod: 'alap', cim: 'Alapszerelés – a burkolás előtt', leiras: 'csövek, lefolyók, falba épülő elemek', pontok: [...alap, 'Nyomáspróba a burkolás előtt'] });
  if (szer.length) lista.push({ kod: 'szer', cim: 'Szerelvényezés – a burkolás után', leiras: 'szaniterek, csaptelepek, bekötések', pontok: [...szer, 'Beüzemelés, tömörség-ellenőrzés'] });
  if (futes.length) lista.push({ kod: 'futes', cim: 'Fűtésszerelés', leiras: 'radiátorok, padlófűtés, hőtermelő', pontok: [...futes, 'A rendszer feltöltése, légtelenítése, nyomáspróba'] });
  if (kulteri.length) lista.push({ kod: 'kulteri', cim: 'Kültéri munkák', leiras: 'kerti csap', pontok: kulteri });
  return lista;
}

// A kiválasztott javaslatok beépítése a munkadíj ütemeibe: ha van ilyen ütem, a pontjai közé (ismétlés nélkül,
// a záró pont elé); ha nincs, külön blokk összeg nélkül. valasztott: ['alap', 'szer'] stb.
export function utemekJavaslattal(utemek, javaslatok, valasztott) {
  const ki = javaslatok.filter((j) => valasztott.includes(j.kod));
  if (!ki.length) return utemek;
  const lista = utemek.map((u) => ({ ...u, pontok: [...u.pontok] }));
  const sorrend = ['alap', 'szer', 'futes', 'egyeb'];
  for (const j of ki) {
    const cel = lista.find((u) => u.kod === MUNKA_JAVASLAT_UTEM[j.kod]);
    if (cel) {
      const zaro = cel.zaro && cel.pontok.at(-1) === cel.zaro ? cel.pontok.pop() : null;
      for (const pt of j.pontok) {
        if (/^(nyomasproba|beuzemeles)/i.test(kisbetu(pt)) && zaro) continue; // az ütemnek már van záró pontja
        if (!cel.pontok.some((x) => kisbetu(x) === kisbetu(pt))) cel.pontok.push(pt);
      }
      if (zaro) cel.pontok.push(zaro);
    } else {
      lista.push({ kod: j.kod === 'viz' ? 'viz' : MUNKA_JAVASLAT_UTEM[j.kod], cim: j.cim, pontok: [...j.pontok], sorok: [], osszeg: null, javaslat: true });
    }
  }
  const hely = (u) => { const i = sorrend.indexOf(u.kod === 'viz' ? 'alap' : u.kod); return i < 0 ? 9 : i; };
  return lista.sort((x, y) => hely(x) - hely(y));
}

// "Kiss Ádám" -> tegezve "Szia Ádám!", magázva "Tisztelt Kiss Ádám!"
export function megszolitas(nev, mod = 'magazo') {
  const n = String(nev ?? '').trim();
  if (mod === 'tegezo') return n ? `Szia ${n.split(/\s+/).at(-1)}!` : 'Szia!';
  return n ? `Tisztelt ${n}!` : 'Tisztelt Megrendelő!';
}

// Alapértelmezések: az ajánlat 20 napig érvényes, a garancia 12 hónap.
export const ALAP_ERVENYES_NAP = 20;
export const ALAP_GARANCIA = 'Az elvégzett szerelési munkára 12 hónap (1 év) kivitelezői garanciát vállalok; a beépített anyagokra a gyártói garancia vonatkozik.';
// A „Mit nem tartalmaz” alap pontjai (a Beállításokban / ajánlatonként soronként átírható).
const ALAP_NEM_LISTA = ['Szaniterek és csaptelepek beszerzése (a felszerelésük igen)', 'Burkolás, kőműves helyreállítás (vésések javítása)', 'Sittszállítás'];
// soronként megadott lista (üres sorok nélkül); üres szövegre null, hogy az alapértelmezés jöjjön
const lista = (szoveg) => { const l = String(szoveg ?? '').split(/\n+/).map((x) => x.replace(/^\s*[-•✓✕]\s*/, '').trim()).filter(Boolean); return l.length ? l : null; };
// B2B (céges) ajánlat alapértelmezett feltételei – ha a vállalkozó saját szöveget adott meg, az az erősebb
// Csak munkadíjas ajánlat: a Feltételek között az anyagról.
export const CSAK_MUNKADIJ = 'Az ajánlat kizárólag a munkadíjat tartalmazza; a beépítendő anyagot a megrendelő biztosítja.';
export const B2B_FIZETES = 'Szerződött B2B partnerek részére 8–15 napos banki átutalás, tételes gépészeti munkalap és fényképes teljesítésigazolás alapján; eseti céges megbízás esetén átadáskor azonnali átutalás.';
export const B2B_GARANCIA = 'Az elvégzett gépészeti szerelési munkára 12 hónap (1 év) kivitelezői garanciát vállalok; a beépített anyagokra a gyártói garancia vonatkozik.';
export const B2B_ANYAG = 'Kiterjedt nagykereskedelmi partnerkapcsolat révén kedvezményes épületgépészeti anyagbeszerzés (+10% kezelési költséggel), vagy a megbízó által biztosított anyagok beépítése.';
const ALAP_ANYAG = 'A beépülő anyagot a nagykereskedelmi partneremtől biztosítom, a helyszínre szállítva.';

const bekezdesek = (szoveg) => String(szoveg ?? '').trim().split(/\n{2,}/).filter(Boolean)
  .map((b) => `<p>${escape(b).replace(/\n/g, '<br>')}</p>`).join('');

// opciok: { szakaszok: { munkakód: szakasz }, kiallasok: [{ nev, db }] } – az appból
// Az ügyfélajánlat kinézete (Ajánlat → Ügyfélajánlat → Kinézet): felépítés és szín. Minden ajánlatra érvényes.
// Egy stílus van: a Modern (színes fejléc-sáv, kártyák, színes összesítő). A szín és a felépítés választható.
export const PDF_STILUSOK = [{ kod: 'modern', nev: 'Modern' }];
export const PDF_FELEPITESEK = [
  { kod: 'reszletes', nev: 'Munka → anyag → összesítő → feltételek' },
  { kod: 'osszeg-elol', nev: 'Végösszeg elöl (a bevezető után), utána a részletek' },
];
export const PDF_SZINEK = [
  { kod: '#1f4f8f', nev: 'Kék' }, { kod: '#1f7a55', nev: 'Zöld' }, { kod: '#c2560c', nev: 'Narancs' },
  { kod: '#8f1f3a', nev: 'Bordó' }, { kod: '#2f3a48', nev: 'Grafit' },
];
// A nyitó <article> a kinézettel (a kézzel átírt ajánlatnál is ezt cseréljük, így a szín ott is vált).
export function ny2Nyito(v = {}) {
  const stilus = 'modern';
  const szin = ny2Szin(v);
  return `<article class="ny2 ny2-${stilus}" style="--ny-kek: ${szin}; --ny-halvany: ${halvany(szin)}">`;
}
// a kiemelő szín halvány árnyalata (hátterekhez): 9% szín, a többi fehér
function halvany(hex) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((x) => Math.round(255 - (255 - x) * 0.09));
  return `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}
const ny2Szin = (v = {}) => (PDF_SZINEK.some((x) => x.kod === v.pdfSzin) ? v.pdfSzin : PDF_SZINEK[0].kod);
// Ikon az ügyfélajánlatba: a szín attribútumként (a PDF-készítő képként rajzolja az SVG-t, oda a CSS nem ér el).
export function nyIkon(nev, szin) {
  const t = IKONOK[nev] ?? IKONOK.csavarkulcs;
  return `<svg class="ny2-ikon" data-ny-ikon viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="${szin}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${t}</svg>`;
}
// A kézzel átírt ajánlatnál is cserélődik a szín (a fejléc stílusa és az ikonok vonala).
export const ny2StilusCsere = (html, v) => String(html).replace(/<article class="ny2[^"]*"(?: style="[^"]*")?>/, ny2Nyito(v))
  .replace(/(<svg class="ny2-ikon" data-ny-ikon[^>]*?stroke=")[^"]*"/g, `$1${ny2Szin(v)}"`);
// A munka menete metróvonalként: állomások (ikon + sorszám) egy vonalon, nyilakkal; fölötte a szakaszok.
// A szakasz a modul helyéből adódik (a 7. hely előtt burkolás előtti, 7–9 között burkolás utáni, utána befejezés);
// ha van burkolás előtti és utáni munka is, közéjük kerül a burkolás (más szakember, nem része az ajánlatnak).
export const MENET_FAZISOK = { elotte: 'Burkolás előtt', kivitelezes: 'Kivitelezés', masok: 'Más szakember', utana: 'Burkolás után', vege: 'Befejezés' };
export function menetLepesek(modulok, burkolas = true) {
  const fazis = (m) => (m.sorrend < 7 ? 'elotte' : m.sorrend < 9 ? 'utana' : 'vege');
  const l = modulok.map((m, i) => ({ ikon: m.ikon, nev: nagyKezdo(modulRovidNev(m)), szam: i + 1, fazis: fazis(m) }));
  const elso = l.findIndex((x) => x.fazis === 'utana');
  if (burkolas && elso > 0 && l.slice(0, elso).some((x) => x.fazis === 'elotte')) {
    l.splice(elso, 0, { ikon: 'kalapacs', nev: 'Burkolás, festés', szam: null, fazis: 'masok', masok: true });
  }
  if (!l.some((x) => x.fazis === 'utana' || x.masok)) for (const x of l) if (x.fazis === 'elotte') x.fazis = 'kivitelezes';
  return l;
}
function menetHtml(modulok, szin, burkolas) {
  const l = menetLepesek(modulok, burkolas);
  const fazisok = [];
  l.forEach((x, i) => { if (fazisok.at(-1)?.f === x.fazis) fazisok.at(-1).db += 1; else fazisok.push({ f: x.fazis, db: 1, kezd: i + 1 }); });
  const racs = `grid-template-columns: repeat(${l.length}, minmax(0, 1fr))`;
  return `<div class="ny2-mt">
      <div class="ny2-mt-fazis" style="${racs}">${fazisok.map((f) => `<div class="${f.f === 'masok' ? 'm' : ''}" style="grid-column: ${f.kezd} / span ${f.db}">${escape(MENET_FAZISOK[f.f])}</div>`).join('')}</div>
      <div class="ny2-mt-sor" style="${racs}">${l.map((x, i) => `<div class="ny2-mt-all${x.masok ? ' m' : ''}">
        <div class="ny2-mt-kor">${nyIkon(x.ikon, x.masok ? '#8a94a3' : szin)}${x.szam ? `<span class="ny2-mt-szam">${x.szam}</span>` : ''}</div>
        ${i < l.length - 1 ? `<span class="ny2-mt-kot${x.masok || l[i + 1].masok ? ' m' : ''}"><i></i><b></b></span>` : ''}
        <div class="ny2-mt-nev">${escape(x.nev)}</div>${x.masok ? '<div class="ny2-mt-al">nem része az ajánlatnak</div>' : ''}</div>`).join('')}</div>
    </div>`;
}
const UTEM_IKON = { alap: 'cso', viz: 'cso', szer: 'csaptelep', futes: 'radiator', egyeb: 'csavarkulcs', b2b: 'aktataska' };
const nagyKezdo = (x) => x.charAt(0).toUpperCase() + x.slice(1);

export function ugyfelAjanlatHtml(a, adatok, opciok = {}) {
  const { vallalkozo: v = {}, ugyfel: u = {}, ajanlat: aj = {} } = adatok;
  const tegez = aj.megszolitas === 'tegezo';
  const b2b = aj.ugyfelTipus === 'b2b';
  const fizetes = v.fizetes || (b2b ? B2B_FIZETES : '');
  const garancia = v.garancia || (b2b ? B2B_GARANCIA : ALAP_GARANCIA);
  const anyagSzoveg = v.anyagSzoveg || (b2b && aj.b2bAnyagKezeles === 'igen' ? B2B_ANYAG : ALAP_ANYAG);
  // az anyag egységára az ügyfélnek: B2B anyagkezelési felárral együtt (az összeg is így számolódik)
  const kezeles = Number(a.anyagKezelesSzazalek) > 0 ? 1 + Number(a.anyagKezelesSzazalek) / 100 : 1;
  const egysegBolti = (s) => (Number.isFinite(s.bolti) ? Math.round(s.bolti * kezeles) : s.bolti);
  const ervenyes = hozzaadNap(aj.datum, aj.ervenyesNap);
  const hely = u.munkaHelye || u.cim;
  // csak munkadíjas ajánlatnál az anyaglista nem része az árnak, de a munka tartalmának leírásához felhasználható
  const javaslatok = munkaJavaslatok(a.anyagLeiras ?? a.anyag);
  const valasztottMunkak = String(aj.munkaLeiras ?? '').split(',').filter(Boolean);
  const utemek = utemekJavaslattal(munkaUtemek(a.munkadij, opciok), javaslatok, valasztottMunkak);
  // a kiválasztott ajánlat-modulok (szöveges blokkok): ha vannak, ezek adják a munka tartalmát és a bevezető felsorolását
  const modulok = opciok.modulok ?? [];
  const szin = ny2Szin(v);
  const munkaNevek = modulok.length ? modulok.map(modulRovidNev)
    : javaslatok.filter((j) => valasztottMunkak.includes(j.kod)).map((j) => j.cim.split(' – ')[0].toLowerCase());
  const tetelesMunka = aj.munkadijTetelesen === 'igen';
  // 'igen': kompakt részletes lista (tételek, mennyiség) az anyag részben; 'arakkal': tételes melléklet árakkal, külön oldalon
  const reszletesAnyag = aj.anyagTetelesen === 'igen';
  const tetelesAnyag = aj.anyagTetelesen === 'arakkal';
  const rendszerek = anyagKozerthetoen(a.anyag);
  const gyartok = foGyartok(a.anyag);
  const kivitelezes = aj.idopontTipus === 'kivitelezes' && aj.idopont;
  const napok = kivitelezes ? Math.ceil(Number(aj.idotartam) || 0) : 0;
  const kezdesIdo = /^\d{2}:\d{2}$/.test(aj.kezdesIdo ?? '') ? aj.kezdesIdo : '';
  const kezdes = kivitelezes ? `${datumSzoveg(String(aj.idopont).slice(0, 10))}${kezdesIdo ? `, ${kezdesIdo} órakor` : ''}, egyeztetés szerint.`
    : 'Az ajánlat elfogadása és a munkaterület átadása után, előre egyeztetett időpontban.';
  const idotartam = aj.kivitelezesiIdo || (napok ? `${napok} munkanap` : '');
  const bevezeto = aj.bevezeto?.trim()
    || `Köszönöm a megkeresést. A helyszíni felmérés és a megbeszéltek alapján ${tegez ? 'elküldöm' : 'az alábbiakban küldöm'} az ajánlatot${hely ? ` a(z) ${hely} címen végzendő munkára` : ''}.${munkaNevek.length
      ? ` Az ajánlat a következő munkákat tartalmazza: ${munkaNevek.length > 1 ? `${munkaNevek.slice(0, -1).join(', ')}${munkaNevek.some((n) => / és /.test(n)) ? ', valamint' : ' és'} ${munkaNevek.at(-1)}` : munkaNevek[0]}.` : ''}`;
  const zaras = tegez
    ? 'Kérlek, nézd át az ajánlatot. Ha a tartalom és az ütemezés megfelel, jelezz vissza, és egyeztetjük a kezdés időpontját.'
    : 'Kérem, tekintse át az ajánlatot. Ha a tartalom és az ütemezés megfelel, jelezzen vissza, és egyeztetjük a kezdés időpontját.';
  const anyagDatum = a.anyag.length && aj.datum ? ` Az anyagárak a ${datumToldalekkal(aj.datum, 'i')} nagykereskedelmi árak.` : '';
  const feltetelek = [
    ['Kezdés', kezdes],
    idotartam && ['Kivitelezési idő', `${idotartam}${utemek.some((x) => x.kod === 'alap') && utemek.some((x) => x.kod === 'szer') ? ', két ütemben (alapszerelés és nyomáspróba a burkolás előtt, szerelvényezés utána)' : ''}.`.replace(/\.\.$/, '.')],
    a.csakMunkadij && ['Anyag', CSAK_MUNKADIJ],
    fizetes && ['Fizetés', fizetes],
    ['Garancia', garancia],
    ervenyes && ['Érvényesség', `Az ajánlat ${datumToldalekkal(ervenyes, 'ig')} érvényes${Number(aj.ervenyesNap) > 0 ? ` (${Number(aj.ervenyesNap)} nap)` : ''}.`],
  ].filter(Boolean);
  const munkaTabla = (x) => `<table class="ny2-tabla"><thead><tr><th>Tétel</th><th class="num">Mennyiség</th><th class="num">Egységár</th><th class="num">Összeg</th></tr></thead>
    <tbody>${x.sorok.map((s) => `<tr><td>${escape(s.tetel)}</td><td class="num">${escape(menny(s.mennyiseg, s.egyseg))}</td><td class="num">${penz(s.egysegar)}</td><td class="num">${penz(s.osszeg)}</td></tr>`).join('')}</tbody></table>`;
  const osszegElol = v.pdfFelepites === 'osszeg-elol';
  // részletes bontás (ütemek, anyag, végösszeg): a „Végösszeg elöl” felépítésnél rögtön a kiemelt sáv alatt
  const osszesito = `<section class="ny2-osszesito${osszegElol ? ' ny2-osszesito-elol' : ''}">
      ${utemek.filter((x) => x.osszeg !== null).map((x) => `<div><span>${escape(x.cim.split(' – ')[0])}</span><span data-ossz="utem:${x.kod}">${penz(x.osszeg)}</span></div>`).join('')}
      ${a.anyag.length ? `<div><span>Anyag</span><span data-ossz="anyag">${penz(a.anyagBolti)}</span></div>` : ''}
      <div class="ny2-vegosszeg"><span>Fizetendő végösszeg</span><span data-ossz="vegosszeg">${penz(a.vegosszeg)}</span></div>
    </section>`;
  // Mit tartalmaz / mit nem tartalmaz az ár: ajánlatonként (Szöveg fiók), különben a Beállítások, különben alap
  const tartalmazLista = lista(aj.tartalmaz || v.tartalmaz) ?? [
    ...(a.csakMunkadij ? [] : ['Az anyag beszerzése és helyszínre szállítása']),
    'A teljes kivitelezés szakszerűen', 'Nyomáspróba, beüzemelés', 'Takarítás a munka után'];
  const nemLista = [...new Set([...(lista(aj.nemTartalmaz || v.nemTartalmaz) ?? ALAP_NEM_LISTA),
    ...(a.csakMunkadij ? ['Az anyag (a megrendelő biztosítja)'] : []),
    ...modulok.flatMap((m) => m.nemTartalmazza ?? [])])];
  // bizalmi jelvények a végösszeg mellett (Beállítások, soronként); alapból a garancia hossza a garancia szövegéből
  const garanciaHo = /(\d+)\s*hónap/.exec(garancia)?.[1];
  const jelvenyek = lista(v.jelvenyek) ?? [garanciaHo ? `${garanciaHo} hónap garancia` : 'Garancia', 'Felelősségbiztosítás', 'Fix áras garancia'];
  // ütemterv: előkészítés → kivitelezés → nyomáspróba és átadás; a napok a becsült munkanapból / a kivitelezés idejéből
  const nap = Math.ceil(Number(String(aj.becsultNap ?? '').replace(',', '.')) || napok || Number(/(\d+)/.exec(aj.kivitelezesiIdo ?? '')?.[1]) || 0);
  const napSzoveg = !nap ? ['', '', ''] : nap === 1 ? ['1. nap', '1. nap', '1. nap'] : nap === 2 ? ['1. nap', '1–2. nap', '2. nap']
    : ['1. nap', nap === 3 ? '2. nap' : `2–${nap - 1}. nap`, `${nap}. nap`];
  const ido = ['Előkészítés &amp; anyagok', 'Kivitelezés', 'Nyomáspróba &amp; átadás'];
  const telepules = String(v.cim ?? '').split(',')[0].replace(/^\s*\d{4}\s*/, '').trim();
  const monogram = String(v.nev ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x.charAt(0).toUpperCase()).join('');
  const munkaJelleg = aj.munkaNev || (munkaNevek.length ? nagyKezdo(munkaNevek.join(', ')) : '');
  const sorszam = (i) => `${i + 1}.`;
  return `
  ${ny2Nyito(v)}
    <header class="ny2-fej">
      <div class="ny2-ceg">
        ${monogram ? `<svg class="ny2-monogram" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><rect x="1.5" y="1.5" width="45" height="45" rx="11" fill="#ffffff" stroke="#0D6E6E" stroke-width="3"/><text x="24" y="31" text-anchor="middle" font-family="Segoe UI, Roboto, Arial, sans-serif" font-size="18" font-weight="800" fill="#0F172A">${escape(monogram)}</text></svg>` : ''}
        <div>
          <div class="ny2-cegnev">${escape(v.nev)}</div>
          ${v.titulus ? `<div class="ny2-titulus">${escape(v.titulus)}</div>` : ''}
        </div>
      </div>
      <div class="ny2-cim">
        <h1>Árajánlat</h1>
        <dl>
          ${aj.szam ? `<div><dt>Azonosító</dt><dd>${escape(aj.szam)}</dd></div>` : ''}
          ${aj.datum ? `<div><dt>Kelt</dt><dd>${escape(datumSzoveg(aj.datum))}</dd></div>` : ''}
          ${ervenyes ? `<div><dt>Érvényes</dt><dd>${escape(datumToldalekkal(ervenyes, 'ig'))}${Number(aj.ervenyesNap) > 0 ? ` (${Number(aj.ervenyesNap)} nap)` : ''}</dd></div>` : ''}
        </dl>
      </div>
    </header>
    <div class="ny2-elerhetoseg">${[v.telefon, v.email, telepules, v.adoszam && `Adószám: ${v.adoszam}`].filter(Boolean).map(escape).join('<span class="ny2-pont">·</span>')}</div>

    <section class="ny2-felek">
      <div><span class="ny2-cimke">Megrendelő</span><strong>${escape(u.nev || 'Megrendelő')}</strong>${hely ? `<div><span class="ny2-al">Helyszín:</span> ${escape(hely)}</div>` : ''}${b2b && u.adoszam ? `<div>Adószám: ${escape(u.adoszam)}</div>` : ''}</div>
      <div><span class="ny2-cimke">Munka jellege</span>${munkaJelleg ? `<strong>${escape(munkaJelleg)}</strong>` : '<span class="ny2-al">Vízszerelési munka</span>'}</div>
    </section>

    <section class="ny2-hero">
      <div class="ny2-hero-osszeg">
        <span class="ny2-hero-cimke">Fizetendő végösszeg:</span>
        <span class="ny2-hero-ft" data-ossz="vegosszeg">${penz(a.vegosszeg)}</span>
        <span class="ny2-hero-al">Alanyi adómentes (AAM) · Bruttó fizetendő összeg · Nincsenek rejtett költségek</span>
      </div>
      ${jelvenyek.length ? `<ul class="ny2-jelvenyek">${jelvenyek.map((x) => `<li><span class="ny2-pipa">✓</span>${escape(x)}</li>`).join('')}</ul>` : ''}
    </section>
    ${osszegElol ? osszesito : ''}

    <section class="ny2-bevezeto">
      <p class="ny2-megszolitas">${escape(megszolitas(u.nev, aj.megszolitas))}</p>
      ${bekezdesek(bevezeto)}
      ${bekezdesek(aj.megjegyzes)}
    </section>

    ${modulok.length ? `<section class="ny2-szakasz ny2-modulok">
      <h2><span>1</span>${modulok.length > 1 ? 'A munka menete és tartalma' : 'A munka tartalma'}</h2>
      ${modulok.length > 1 ? menetHtml(modulok, szin, aj.menetBurkolas !== 'nem') : ''}
      ${modulok.map((m, i) => `<div class="ny2-utem ny2-modul ny2-kartya">
        <span class="ny2-kartya-ikon">${nyIkon(m.ikon, szin)}</span>
        <div class="ny2-kartya-test">
          <h3>${sorszam(i)} ${escape(m.cim)}</h3>
          ${m.leiras ? `<p class="ny2-modul-leiras">${escape(m.leiras)}</p>` : ''}
          ${m.tartalmazza.length ? `<ul class="ny2-modul-igen">${m.tartalmazza.map((x) => `<li>${escape(x)}</li>`).join('')}</ul>` : ''}
        </div>
      </div>`).join('')}
      ${tetelesMunka ? utemek.filter((x) => x.sorok.length).map((x) => `<div class="ny2-utem ny2-kartya ny2-kartya-tabla"><div class="ny2-kartya-test"><div class="ny2-utem-fej"><h3>${escape(x.cim)}</h3></div>${munkaTabla(x)}<div class="ny2-ar">Ár: <span class="ny2-osszeg" data-ossz="utem:${x.kod}">${penz(x.osszeg)}</span></div></div></div>`).join('') : ''}
      ${a.munkadij.osszesen ? `<div class="ny2-reszosszeg"><span>Munkadíj összesen</span><span data-ossz="munkadij">${penz(a.munkadij.osszesen)}</span></div>` : ''}
    </section>` : utemek.length ? `<section class="ny2-szakasz">
      <h2><span>1</span>A munka tartalma</h2>
      ${utemek.map((x, i) => `<div class="ny2-utem ny2-kartya">
        <span class="ny2-kartya-ikon">${nyIkon(UTEM_IKON[x.kod] ?? 'csavarkulcs', szin)}</span>
        <div class="ny2-kartya-test">
          <div class="ny2-utem-fej"><h3>${sorszam(i)} ${escape(x.cim)}</h3></div>
          ${tetelesMunka && x.sorok.length ? munkaTabla(x) : `<ul>${x.pontok.map((pt) => `<li>${escape(pt)}</li>`).join('')}</ul>`}
          ${x.osszeg === null ? '' : `<div class="ny2-ar">Ár: <span class="ny2-osszeg" data-ossz="utem:${x.kod}">${penz(x.osszeg)}</span></div>`}
        </div>
      </div>`).join('')}
      <div class="ny2-reszosszeg"><span>Munkadíj összesen</span><span data-ossz="munkadij">${penz(a.munkadij.osszesen)}</span></div>
    </section>` : ''}

    ${a.anyag.length ? `<section class="ny2-szakasz">
      <h2><span>${utemek.length || modulok.length ? 2 : 1}</span>Anyag és műszaki tartalom</h2>
      <div class="ny2-utem ny2-kartya ny2-anyag">
        <span class="ny2-kartya-ikon">${nyIkon('doboz', szin)}</span>
        <div class="ny2-kartya-test">
      <p>${escape(anyagSzoveg)}${escape(anyagDatum)}</p>
      ${rendszerek.length ? `<ul class="ny2-rendszerek">${rendszerek.map((r) =>
        // egységesen: a kategória kéken elöl, utána a gyártó(k) sötéten: "Vízvezeték · REHAU – …"
        `<li><strong class="ny2-rcim">${escape(r.cim)}</strong>${r.gyartok.length ? ` <span class="ny2-gyarto">·</span> <span class="ny2-marka">${escape(r.gyartok.join(', '))}</span>` : ''} – ${escape(r.leiras)}.</li>`).join('')}</ul>` : ''}
      ${gyartok.length ? `<div class="ny2-fotetelek ny2-gyartok"><h3>A beépülő anyagok főbb gyártói</h3>
        <p class="ny2-gyartok-al">Ismert gyártók minőségi termékeit építjük be.</p>
        <ul>${gyartok.map((g) => `<li><span class="ny2-marka">${escape(g.marka)}</span>${g.mit.length || g.kiemeles ? ` <span class="ny2-gyarto">– ${escape([g.mit.join(', '), g.kiemeles].filter(Boolean).join(' · '))}</span>` : ''}</li>`).join('')}</ul></div>` : ''}
      ${reszletesAnyag ? reszletesAnyaglista(a.anyag) : ''}
          <div class="ny2-ar">Anyagköltség összesen: <span class="ny2-osszeg" data-ossz="anyag">${penz(a.anyagBolti)}</span></div>
        </div>
      </div>
    </section>` : ''}

    ${osszegElol ? '' : osszesito}

    <section class="ny2-tartalom">
      <div class="ny2-igen-oszlop"><div class="ny2-tartalom-cim igen">Mit tartalmaz az ár? <span>✓</span></div>
        <ul>${tartalmazLista.map((x) => `<li>${escape(x)}</li>`).join('')}</ul></div>
      <div class="ny2-nem-oszlop"><div class="ny2-tartalom-cim nem">Mit nem tartalmaz az ár? <span>✕</span></div>
        <ul>${nemLista.map((x) => `<li>${escape(x)}</li>`).join('')}</ul></div>
    </section>

    <section class="ny2-szakasz ny2-utemterv">
      <h2><span>${(utemek.length || modulok.length ? 1 : 0) + (a.anyag.length ? 1 : 0) + 1}</span>Ütemterv</h2>
      <ol class="ny2-idovonal">${ido.map((x, i) => `<li><span class="ny2-iv-szam">${i + 1}</span><b>${i + 1}. ${x}</b>${napSzoveg[i] ? `<small>${napSzoveg[i]}</small>` : ''}</li>`).join('')}</ol>
    </section>

    <section class="ny2-szakasz ny2-feltetelek">
      <h2><span>${(utemek.length || modulok.length ? 1 : 0) + (a.anyag.length ? 1 : 0) + 2}</span>Feltételek</h2>
      <dl>${feltetelek.map(([c, t]) => `<div><dt>${escape(c)}</dt><dd>${escape(t)}</dd></div>`).join('')}</dl>
    </section>

    <section class="ny2-zaras">
      <p>${escape(zaras)}</p>
      <div class="ny2-alairasok">
        <div><span class="ny2-al">Készítette:</span> <strong>${escape(v.nev)}</strong>${v.telefon ? `<div class="ny2-al">${escape(v.telefon)}</div>` : ''}</div>
        <div class="ny2-jovahagyas"><span class="ny2-al">Megrendelő jóváhagyása:</span><span class="ny2-vonal"></span></div>
      </div>
    </section>

    ${tetelesAnyag && a.anyag.length ? `<section class="ny2-melleklet">
      <h2>Melléklet: anyaglista</h2>
      <table class="ny2-tabla"><thead><tr><th>Megnevezés</th><th class="num">Mennyiség</th><th class="num">Egységár</th><th class="num">Összeg</th></tr></thead>
      <tbody>${a.anyag.map((s) => `<tr><td>${escape(s.cikk)}</td><td class="num">${escape(menny(s.mennyiseg, s.egyseg))}</td><td class="num">${penz(egysegBolti(s))}</td><td class="num">${penz(s.boltiOsszeg)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td colspan="3">Anyag összesen</td><td class="num">${penz(a.anyagBolti)}</td></tr></tfoot></table>
    </section>` : ''}
  </article>`;
}

// tars: { sajatNev, tarsNev, munkaSzazalek, anyagSzazalek } vagy null – ha van, a profit megosztása is látszik
// (az ajánlatonkénti ajanlat.tarsArany felülírja a munkadíjból járó részt, ahogy a képernyőn).
export function belsoOsszesitoHtml(a, adatok, tars = null) {
  const oszt = tars ? profitOsztas({ munkadij: a.munkadij.osszesen, anyagHaszon: a.haszon ?? 0 }, tars, adatok.ajanlat?.tarsArany ?? '') : null;
  const tetelek = a.anyag.map((s) => `
    <tr>
      <td>${escape(s.cikk)}</td>
      <td class="num">${escape(menny(s.mennyiseg, s.egyseg))}</td>
      <td class="num">${penz(s.kedvezmenyes)}</td>
      <td class="num">${penz(s.bolti)}</td>
      <td class="num">${penz(s.kedvOsszeg)}</td>
      <td class="num">${penz(s.boltiOsszeg)}</td>
      <td class="num">${penz(s.haszon)}</td>
    </tr>`).join('');
  const hiany = [
    a.hianyzoBolti && `${a.hianyzoBolti} tételnek nincs bolti ára.`,
    a.hianyzoKedvezmenyes && `${a.hianyzoKedvezmenyes} tételnek nincs kedvezményes ára.`,
  ].filter(Boolean);
  return `
    <article class="ny-lap ny-belso">
      ${fejlec('Belső összesítő', { ...adatok, ajanlat: { ...adatok.ajanlat, ervenyesNap: 0 } })}
      <p class="ny-bizalmas">Belső használatra, az ügyfélnek nem adható ki.</p>
      ${hiany.length ? `<p class="ny-hiany">${hiany.map(escape).join(' ')}</p>` : ''}
      <table class="ny-osszesites ny-kpi">
        <tr class="ny-vegosszeg"><td>Profit</td><td class="num">${penz(a.munkadij.osszesen + (a.haszon ?? 0))}</td></tr>
        <tr><td>– ebből munkadíj</td><td class="num">${penz(a.munkadij.osszesen)}</td></tr>
        <tr><td>– ebből haszon az anyagon</td><td class="num">${penz(a.haszon ?? 0)}</td></tr>
        ${oszt ? `<tr><td>${escape(tars.sajatNev || 'Én')} része</td><td class="num">${penz(oszt.en)}</td></tr>
        <tr><td>${escape(tars.tarsNev || 'Társ')} része (a munkadíjból)</td><td class="num">${penz(oszt.tars)}</td></tr>` : ''}
        <tr><td>Az ügyfél fizet</td><td class="num">${penz(a.vegosszeg)}</td></tr>
        <tr><td>Anyagbeszerzés (kedvezményes bruttó áron)</td><td class="num">${penz(a.anyagKedvezmenyes)}</td></tr>
      </table>
      ${a.anyag.length ? `
      <h2>Anyag tételesen</h2>
      <table class="ny-suru">
        <thead><tr><th>Cikk</th><th class="num">Menny.</th><th class="num">Kedv. egységár</th><th class="num">Bolti egységár</th>
          <th class="num">Beszerzés</th><th class="num">Bolti összeg</th><th class="num">Haszon</th></tr></thead>
        <tbody>${tetelek}</tbody>
        <tfoot><tr><td colspan="4">Összesen</td><td class="num">${penz(a.anyagKedvezmenyes)}</td>
          <td class="num">${penz(a.anyagBolti)}</td><td class="num">${penz(a.haszon)}</td></tr></tfoot>
      </table>` : ''}
    </article>`;
}

// Javasolt fájlnév (a böngésző a dokumentum címét ajánlja fel PDF-mentéskor).
export function fajlnev(tipus, adatok) {
  const nev = (adatok.ugyfel?.nev || '').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_');
  return [tipus, nev, adatok.ajanlat?.datum].filter(Boolean).join('_');
}

// E-mail az ügyfélnek: tárgy és szöveg (a PDF-et a felhasználó csatolja).
// a: az ajanlat() eredménye, adatok: { vallalkozo, ugyfel, ajanlat }
export function ugyfelLevel(a, adatok) {
  const { vallalkozo: v = {}, ugyfel: u = {}, ajanlat: aj = {} } = adatok;
  const f = (x) => `${ft.format(Math.round(x ?? 0)).replace(/ /g, ' ')} Ft`;
  const hely = u.munkaHelye || u.cim;
  const ervenyes = hozzaadNap(aj.datum, aj.ervenyesNap);
  const tegez = aj.megszolitas === 'tegezo';
  // Tagolt levél: megszólítás, rövid bevezető, a fő számok felsorolva, érvényesség és a következő lépés, aláírás.
  // Felsorolásjellel, hogy akkor is olvasható maradjon, ha egy levelező egy bekezdésbe olvasztja.
  const pontok = a.csakMunkadij
    ? [`Munkadíj (az anyagot a megrendelő biztosítja): ${f(a.vegosszeg)}`]
    : a.anyagBolti > 0
    ? [`Munkadíj: ${f(a.munkadij.osszesen)}`, `Anyagköltség: ${f(a.anyagBolti)}`, `Fizetendő végösszeg: ${f(a.vegosszeg)}`]
    : [`Fizetendő végösszeg: ${f(a.vegosszeg)}`];
  const alairas = [
    v.nev, v.titulus,
    v.telefon && `Tel.: ${v.telefon}`,
    v.email && `E-mail: ${v.email}`,
  ].filter(Boolean);
  const sorok = [
    megszolitas(u.nev, aj.megszolitas),
    '',
    tegez
      ? `Köszönöm a megkeresést! Mellékelten küldöm az árajánlatot${hely ? ` (${hely})` : ''}.`
      : `Köszönöm megkeresését! Mellékelten küldöm az árajánlatot${hely ? ` (${hely})` : ''}.`,
    '',
    'Az ajánlat főbb adatai:',
    ...pontok.map((x) => `• ${x}`),
    'Alanyi adómentes vállalkozóként az árak ÁFA-t nem tartalmaznak.',
    '',
    ...(ervenyes ? [`Az ajánlat ${datumToldalekkal(ervenyes, 'ig')} érvényes.`] : []),
    tegez ? 'Ha megfelel, elég erre a levélre válaszolnod, és egyeztetjük a kezdés időpontját.'
      : 'Elfogadás esetén elegendő erre a levélre válaszolnia, és egyeztetjük a kezdés időpontját.',
    tegez ? 'Ha bármi kérdésed van, keress nyugodtan.' : 'Ha bármilyen kérdése van, keressen bizalommal.',
    '',
    tegez ? 'Üdv,' : 'Üdvözlettel:',
    ...alairas,
  ];
  return {
    cimzett: (u.email ?? '').trim(),
    targy: `Árajánlat${aj.szam ? ` – ${aj.szam}` : ''}${hely ? ` – ${hely}` : ''}`,
    szoveg: sorok.join('\n'),
  };
}

export const mailtoLink = ({ cimzett, targy, szoveg }) =>
  `mailto:${encodeURIComponent(cimzett).replace(/%40/g, '@')}?subject=${encodeURIComponent(targy)}&body=${encodeURIComponent(szoveg)}`;

// ---- Naptár ----

// Google Naptár "esemény létrehozása" link (bejelentkezés és beállítás nélkül működik).
// ajanlat: { idopontTipus: 'felmeres' | 'kivitelezes', idopont: 'ÉÉÉÉ-HH-NNTÓÓ:PP', idotartam }
// Felmérés: időpontra, órában (alapból 1). Kivitelezés: egész napos, napokban (alapból 1).
export function naptarLink(adatok, vegosszeg = 0) {
  const { ugyfel: u = {}, ajanlat: aj = {} } = adatok;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(aj.idopont ?? '');
  if (!m) return null;
  const kivitelezes = aj.idopontTipus === 'kivitelezes';
  const hossz = Number(aj.idotartam) > 0 ? Number(aj.idotartam) : 1;
  const ketjegy = (n) => String(n).padStart(2, '0');
  const nap = (d) => `${d.getUTCFullYear()}${ketjegy(d.getUTCMonth() + 1)}${ketjegy(d.getUTCDate())}`;
  let datumok;
  if (kivitelezes) {
    const kezd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    // az utolsó munkanap utáni nap (a vége nem számít bele); a hétvége a munkanapokba nem számít
    const vege = new Date(`${munkanapok(`${m[1]}-${m[2]}-${m[3]}`, hossz).at(-1)}T00:00:00Z`); vege.setUTCDate(vege.getUTCDate() + 1);
    datumok = `${nap(kezd)}/${nap(vege)}`;
  } else {
    // Helyi (budapesti) idő: a ctz paraméter mondja meg a naptárnak, így nincs időzóna-átszámítás.
    const kezd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 8), +(m[5] ?? 0)));
    const vege = new Date(kezd.getTime() + hossz * 3600000);
    const ido = (d) => `${nap(d)}T${ketjegy(d.getUTCHours())}${ketjegy(d.getUTCMinutes())}00`;
    datumok = `${ido(kezd)}/${ido(vege)}`;
  }
  const hely = u.munkaHelye || u.cim || '';
  const cim = `${kivitelezes ? 'Kivitelezés' : 'Felmérés'} – ${u.nev || 'ügyfél'}`;
  const reszletek = [
    u.nev && `Ügyfél: ${u.nev}`,
    u.email && `E-mail: ${u.email}`,
    hely && `Cím: ${hely}`,
    aj.szam && `Ajánlat: ${aj.szam}`,
    vegosszeg > 0 && `Végösszeg: ${ft.format(Math.round(vegosszeg))} Ft`,
    aj.megjegyzes && `\n${aj.megjegyzes}`,
  ].filter(Boolean).join('\n');
  const p = new URLSearchParams({ action: 'TEMPLATE', text: cim, dates: datumok, details: reszletek, location: hely });
  if (!kivitelezes) p.set('ctz', 'Europe/Budapest');
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

// Ugyanez az esemény a Google Naptár API-hoz (events.insert / patch). Felmérés: időpontra, órában, budapesti időben;
// kivitelezés: egész napos, napokban (a vége kizárólagos). ajanlatId: a saját jelölés, ebből tudja az app, melyik ajánlathoz tartozik.
export function naptarEsemeny(adatok, vegosszeg = 0, ajanlatId = '') {
  const { ugyfel: u = {}, ajanlat: aj = {} } = adatok;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(aj.idopont ?? '');
  if (!m) return null;
  const kivitelezes = aj.idopontTipus === 'kivitelezes';
  const hossz = Number(aj.idotartam) > 0 ? Number(aj.idotartam) : 1;
  const k = (n) => String(n).padStart(2, '0');
  const napStr = (d) => `${d.getUTCFullYear()}-${k(d.getUTCMonth() + 1)}-${k(d.getUTCDate())}`;
  let start; let end;
  if (kivitelezes) {
    const kezd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    start = { date: napStr(kezd) };
    const utolso = new Date(`${munkanapok(napStr(kezd), hossz).at(-1)}T00:00:00Z`);
    end = { date: napStr(new Date(utolso.getTime() + 86400000)) };
  } else {
    // a "fali óra" szerinti idő + időzóna: a Google számolja át, nincs nyári/téli időszámítási hiba
    const kezd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 8), +(m[5] ?? 0)));
    const vege = new Date(kezd.getTime() + hossz * 3600000);
    const ido = (d) => `${napStr(d)}T${k(d.getUTCHours())}:${k(d.getUTCMinutes())}:00`;
    start = { dateTime: ido(kezd), timeZone: 'Europe/Budapest' };
    end = { dateTime: ido(vege), timeZone: 'Europe/Budapest' };
  }
  const hely = u.munkaHelye || u.cim || '';
  return {
    // a több napos, egész napos eseménynek nincs órája: a kezdési idő a címbe és a leírásba kerül
    summary: `${kivitelezes ? 'Kivitelezés' : 'Felmérés'} – ${u.nev || 'ügyfél'}${kivitelezes && /^\d{2}:\d{2}$/.test(aj.kezdesIdo ?? '') ? ` (kezdés ${aj.kezdesIdo})` : ''}`,
    location: hely,
    description: [
      kivitelezes && /^\d{2}:\d{2}$/.test(aj.kezdesIdo ?? '') && `Kezdés: ${aj.kezdesIdo}`,
      u.nev && `Ügyfél: ${u.nev}`,
      u.email && `E-mail: ${u.email}`,
      hely && `Cím: ${hely}`,
      aj.szam && `Ajánlat: ${aj.szam}`,
      kivitelezes && hossz > 1 && `Időtartam: ${Math.ceil(hossz)} munkanap (hétvége nélkül): ${munkanapok(start.date, hossz).map((d) => d.slice(5).replace('-', '.') + '.').join(', ')}`,
      vegosszeg > 0 && `Végösszeg: ${ft.format(Math.round(vegosszeg))} Ft`,
      aj.megjegyzes && `\n${aj.megjegyzes}`,
    ].filter(Boolean).join('\n'),
    start,
    end,
    ...(ajanlatId ? { extendedProperties: { private: { arajanlatId: String(ajanlatId) } } } : {}),
  };
}
