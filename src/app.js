import { parseMunkadijTabla } from './csv.js';
import { KIALLAS_TIPUSOK, SZERELVENY_KODOK, HOTERMELOK, szamolMunkadij, uresProjekt } from './munkadij.js';
import { parseKonyvtar, gyujtAnyaglista, csoRendszerre, CSO_RENDSZEREK, anyaglistaSzoveg, gerincAlapAnyag, markaCsoportok } from './anyaglista.js';
import { boltValaszBeolvasas, ajanlat, tetelKulcs, parseSzam, nemTetelNev, anyagListaBeolvasas, pdfOsszevetes } from './arak.js';
import { bovitettKonyvtar, bennVanAzAlapban, konyvtarCsv, felulirtKonyvtar } from './konyvtar.js';
import { ALAP_ERVENYES_NAP, ugyfelAjanlatHtml, ny2StilusCsere, PDF_FELEPITESEK, PDF_SZINEK, munkaUtemek, belsoOsszesitoHtml, fajlnev, ugyfelLevel, mailtoLink, naptarLink, naptarEsemeny, munkaJavaslatok } from './sablonok.js';
import { pdfSzoveg } from './pdfszoveg.js';
import { ikon, MEZO_IKON } from './ikonok.js';
import { csempekInit, csempekFrissit } from './elrendezes.js';
import { hasonloNevek } from './nevek.js';
import { AI_RENDSZER, AI_SEMA, aiUzenet, aiUtofeldolgozas } from './ai.js';
import { aamHatarAlap, aamAllas, tarsElszamolas } from './elszamolas.js';
import { bevetelOsszesites, teljesitesNapja, teljesult, profitOsztas, celAllas, varhatoTetelek, celAblak as celIdoablak } from './bevetel.js';
import { teendok, munkaSablon, lezarandok, ajanlatKlon as ajanlatKlonozas } from './teendok.js';
import { pdfKeszit, pdfLetoltes, pdfMegoszthato, elonezetDoboz, ELONEZET_SZELES } from './pdfgen.js';
import { MAX_KEP, kepTomorites, elferoKepek } from './kepek.js';
import { frissitesFigyeles, frissites } from './frissites.js';
import { feladatEsemeny, feladatNaptarEsemenyek, kozeliFeladatok, gyorsFeladat, kivitelezesFeladat, feladatNapjai } from './feladatok.js';
import { globalKereses } from './kereses.js';
import { szinkronTeendo } from './gszinkron.js';
import { ALAP_MODULOK, ALAP_CSOMAGOK, MODUL_IKONOK, csomagLista, csomagEgyezik, modulLista, valasztottModulok, modulJavaslat, modulRovidNev } from './modulok.js';
import { kozelgoTetelek, mozgasok, figyelmeztetesek, kovetkezoMunka } from './attekintes.js';
import { kozosAllas, feltoltesAdat } from './kozos.js';
import { munkaNeve, varosResz, elkuldveNapja, napokSzovegbol, belsoSzamok } from './ajanlatok.js';
import { anyagPillanat, pakolasElerheto } from './pakolas.js';
import { becsultKitoltes, becslesTorles, arForras, becsultDb, ujBecsles } from './arforras.js';
import { kuldesElottiHianyok } from './ellenorzes.js';
import { SEMA_VERZIO, ajanlatokMigralas, mentesEllenorzes, mentesFajlnev, utolsoMentesSzoveg, ajanlatCimke, egeszFt } from './sema.js';
import { GYORS_KATEGORIAK, gyorsTetel, haviKeziOsszeg } from './gyorspenz.js';
import { anyagCsoportok, arresSzazalek, szamolasArak, arresOsszegzes } from './anyagnezet.js';
import { JELLEGEK, FAZISOK, SZERELVENYEK, FUTES, valaszokBeolvas, varazsloTetelek, autoAlkalmaz, osszegzes } from './varazslo.js';
import { tetelekBeolvasasa, afaValtas, bruttoKezi, kuldhetoTetelek, reszletek, eredmenyOsszesites, biztonsagosLink, ujId as ujWsId } from './webshoparak.js';
import { pdfAdatok, tartozasOsszesites, kozeliTartozasok, napokKulonbseg } from './tartozasok.js';
import { fajlMentes, fajlBetoltes, fajlTorles } from './fajltar.js';
import { honapRacs, honapLep, ajanlatEsemenyek as ajanlatNaptarEsemenyek, osszefesul, napokKozott, utolsoNap, idoszakKoppintas, cimTipus } from './naptarnezet.js';
import { driveMentes, driveMentesek, driveLetoltes } from './gnaptar.js';
import { gisElotoltes, csatlakozas, kijelentkezes, vanToken, voltCsatlakozva, BelepesKell, esemenyekLista, esemenyLetrehoz, esemenyFrissit, esemenyTorol, napokraBontas, utkozesek, esemenyIdo } from './gnaptar.js';
import { osszevetes, memoriaRogzit, dragulasok, dragulasJel, becsles, mentesEsedekes } from './boltok.js';
import {
  ALLAPOTOK, allapotAdat, elfogadott, osszesites, evek, profit, munkaProfit, anyagProfit, ujAzonosito, javasoltAllapot, exportAdat, importAdat,
  kivitelezesIdo, listaCsoportok, keres, valosOsszeg, profitMunkanapra, reszletAllas, reszletJavaslat,
} from './ajanlatok.js';

const MENTES_KULCS = 'arajanlat.projekt';
const ARAK_KULCS = 'arajanlat.arak';
const BOLTOK_KULCS = 'arajanlat.boltok';
const SABLON_KULCS = 'arajanlat.sablonok'; // [{ id, nev, adat }]
const TEENDO_REJTVE_KULCS = 'arajanlat.teendo-rejtve'; // { kulcs: 'ÉÉÉÉ-HH-NN' } – aznapra elrejtve
const BEVETEL_KULCS = 'arajanlat.bevetelek';
const CEL_KULCS = 'arajanlat.celok'; // [{ id, osszeg, mire, idoszak }]
const KOZOS_KULCS = 'arajanlat.kozos'; // { url, kod, szerep: 'en'|'tars' } – a közös könyv szervere és a belépőkód (csak ezen az eszközön)
const KOZOS_KONYV_KULCS = 'arajanlat.kozos-konyv'; // a legutóbb letöltött közös könyv (offline is látszódjon)
const KOZOS_FEL_KULCS = 'arajanlat.kozos-feltoltve'; // a legutóbb feltöltött munkalista (csak változáskor töltünk fel)
const TARS_KULCS = 'arajanlat.tars'; // { sajatNev, tarsNev, munkaSzazalek, anyagSzazalek }
const TARS_KIFIZETES_KULCS = 'arajanlat.tars-kifizetesek'; // [{ id, datum, osszeg, ajanlatId?, megj? }] – amit a társnak kifizettél
const AAM_KULCS = 'arajanlat.aam'; // { ki: true|false, hatar: '' | szám } – az alanyi adómentesség figyelése (üresen a törvényi határ)
const PROFIL_KULCS = 'arajanlat.profil'; // 'kozos' | 'en' | 'tars' // kézi bevételtételek: [{ id, datum, nev, osszeg }]
const REJTETT_KULCS = 'arajanlat.rejtett-tetelek';
const SZERSZAM_KULCS = 'arajanlat.szerszamok'; // a korábban felvett szerszámok nevei (javaslatnak), a legutóbbi elöl
const FELADAT_KULCS = 'arajanlat.feladatok'; // saját feladatok: [{ id, nev, datum, ido?, megjegyzes?, kesz?, naptarEsemeny? }]
const TARTOZAS_KULCS = 'arajanlat.tartozasok'; // [{ id, irany: 'en'|'nekem', kinek, osszeg, datum, hatarido, ajanlatId?, megjegyzes?, kifizetve?, kifizetveDatum?, pdf?: { id, nev, meret } } – a PDF maga az IndexedDB-ben]
const MODUL_KULCS = 'arajanlat.modulok'; // ajánlat-modulok: { felulirasok: { [kod]: modul }, rejtett: [kod], sajat: [modul] }
const DRIVE_KULCS = 'arajanlat.drive'; // { mappaId, utolso: ms, fajl, auto }
const GNAPTAR_KULCS = 'arajanlat.gnaptar'; // { clientId, naptarId } – a Google Naptár összekötés beállítása (nem titkos)
const AI_KULCS = 'arajanlat.ai'; // { url, jelszo, modell } – csak ezen az eszközön, a mentésbe nem kerül
const AI_ELUTASITOTT_KULCS = 'arajanlat.ai-elutasitott'; // a be nem pipált javaslatok neve, hogy ne jöjjenek újra
const ARMEMORIA_KULCS = 'arajanlat.armemoria';
const MENTES_IDO_KULCS = 'arajanlat.utolso-mentes';
const MENTES_HALASZT_KULCS = 'arajanlat.mentes-halasztva';
const ADATOK_KULCS = 'arajanlat.adatok';
const PLUSZ_KULCS = 'arajanlat.plusz';
const PDF_MENNY_KULCS = 'arajanlat.pdf-mennyiseg';
const UTEM_OSSZEG_KULCS = 'arajanlat.utem-korrekcio'; // az ajánlaton átírt ütem-összegek eltérése a számolttól: { alap: 20000, … }
const UGYFEL_SZOVEG_KULCS = 'arajanlat.ugyfel-szerkesztett'; // kézzel átírt ügyfélajánlat: { html, alap }
const KEZI_MUNKA_KULCS = 'arajanlat.kezi-munkadij'; // ennél az ajánlatnál kézzel írt munkadíj: [{ nev, osszeg }]
const ANYAG_KEZI_KULCS = 'arajanlat.anyag-kezi'; // ennél az ajánlatnál kézzel átírt mennyiségek: { kulcs: mennyiség }, 0 = törölve
const FELTOLTES_KULCS = 'arajanlat.feltoltesek';
const AJANLATOK_KULCS = 'arajanlat.ajanlatok';
const AKTUALIS_KULCS = 'arajanlat.aktualis-ajanlat';
const ARBECSLES_KULCS = 'arajanlat.ar-becsles'; // melyik ár becsült (korábbi bolti árból): { be, tetelek: { kulcs: { bolti, kedvezmenyes } } } – lásd arforras.js
// A munka adatai: ha ezek változnak és az ajánlat már el van mentve, magától frissül a mentés.
const MUNKA_KULCSOK = new Set([MENTES_KULCS, ARAK_KULCS, ADATOK_KULCS, PLUSZ_KULCS, PDF_MENNY_KULCS, FELTOLTES_KULCS,
  BOLTOK_KULCS, ANYAG_KEZI_KULCS, KEZI_MUNKA_KULCS, UTEM_OSSZEG_KULCS, UGYFEL_SZOVEG_KULCS, ARBECSLES_KULCS]);
const BOVITES_KULCS = 'arajanlat.konyvtar-bovites';
const SAJAT_MUNKA_KULCS = 'arajanlat.sajat-munkak';
const KONYVTAR_FELULIR_KULCS = 'arajanlat.konyvtar-felulirasok';
const MUNKADIJ_FELULIR_KULCS = 'arajanlat.munkadij-felulirasok';
const GERINC_ANYAG_KULCS = 'arajanlat.gerinc-anyag';
const SAJAT_KIALLAS_KULCS = 'arajanlat.sajat-kiallasok';
const KIALLAS_NEV_KULCS = 'arajanlat.kiallas-nevek';
const KIALLAS_AR_KULCS = 'arajanlat.kiallas-arak';
const NEZET_KULCS = 'arajanlat.nezet';
const ft = new Intl.NumberFormat('hu-HU', { useGrouping: 'always' });
const $ = (id) => document.getElementById(id);
const form = $('projekt');
// 2. lépés (Anyag): melyik sor szerkesztője nyitott, a kategóriák nyitva/csukva, a feltöltött, még nem alkalmazott PDF.
const AN_RESZLETES_KULCS = 'arajanlat.anyag-reszletes';
const AN = { nyitott: null, csoportok: {}, fuggo: null, csakHianyzo: false,
  reszletes: (() => { try { return localStorage.getItem(AN_RESZLETES_KULCS) === '1'; } catch { return false; } })() };
const VZ = { nyitott: null, utolso: '' }; // a harmonika: melyik kérdés nyitott (null: az első megválaszolatlan, 0: egyik sem)

const allapot = {
  keziMunkadij: [],
  aiKepek: [], // helyszíni fotók az AI-hoz: [{ media_type, data, elonezet, nev }] – csak memóriában, nem kerül localStorage-ba
  utemOsszegek: {},
  ugyfelSzerkesztett: null, // { html: a kézzel átírt ajánlat, alap: a generált változat az átíráskor }
  bevetelek: [],
  anyagKezi: {}, // az anyaglistán kézzel átírt / törölt tételek (ajánlatonként)
  rejtett: [], // a listából eltávolított beépített tételek mezőnevei (pl. 'szerelvenyek.mosdo_dupla')
  boltok: [], // más boltok árajánlatai összevetéshez: [{ id, nev, fajl, arak: { kulcs: egységár }, datum }]
  armemoria: {}, // korábban látott árak: { kulcs: { bolti, kedvezmenyes, datum, elozo } }
  tabla: null,
  alapKonyvtar: null,
  konyvtar: null,
  bovitesek: [], // a könyvtárhoz a felületen hozzáadott sorok (az eszközön tárolva)
  // Egyéb (saját) munkák: { kod, tetel, egyseg, egysegar, megjegyzes, anyag: [{ cikk, mennyiseg, egyseg }] }
  sajatMunkak: [],
  konyvtarFelulirasok: {}, // a felületen szerkesztett kiállás-csomagok: { kiállás neve: [sorok] }
  munkadijFelulirasok: {}, // munkadíj-tételek módosítása: { kód: { tetel, egysegar, megjegyzes, anyag } }
  gerincAnyag: {}, // a gerinc anyaga 1 fm-re: { 16: [sorok], 20: [sorok] }
  sajatKiallasok: [], // a felületen felvett kiállástípusok: [{ kod, nev }]; csomagjuk a konyvtarFelulirasok-ban
  kiallasNevek: {}, // a beépített kiállások átnevezése: { kód: megjelenített név } (a csomag a régi néven marad)
  kiallasArak: {}, // kiállásonkénti saját munkadíj: { kód: Ft / kiállás } (alapból a vízszerelés alapszerelés ára)
  plusz: [], // az ajánlathoz kézzel vagy a bolt PDF-jéből hozzáadott tételek
  pdfMennyiseg: {}, // tétel -> a bolt PDF-je szerinti mennyiség, ha eltér a listától (ez az irányadó)
  // Feltöltésenként (bolti / kedvezmenyes / szoveg) mit írt be, hogy vissza lehessen vonni:
  // { fajl, mezok, arKulcsok, mennyisegek, pluszKulcsok, tetelek }
  feltoltesek: {},
  ajanlatok: [], // mentett ajánlatok
  aktualisId: null, // a most szerkesztett ajánlat azonosítója, ha el van mentve
  kezdoMind: false, // a Kezdőlapon a „Teendők” összes sora látszik
  kezdoLejart: false, // a lejárt teendők kinyitva (alapból egy sorba összecsukva)
  ajanlatKereses: '',
  adatlapId: null, // az ügyfél-adatlapon mutatott ajánlat
  ajanlatCsoportAllapot: {}, // csoportonként: true = csukva, false = nyitva (a felhasználó állította)
  ajanlatEv: 'mind',
  penzIdoszak: null, // a Pénz áttekintés időszaka: 'ÉÉÉÉ-HH' (alapból az aktuális hónap), 'ÉÉÉÉ' vagy 'mind'
  projekt: null,
  konyvtarbaNyitva: null,
  munkadij: null,
  anyag: { sorok: [], figyelmeztetesek: [] },
  arak: {},
  arBecsles: null, // null: nincs magától kitöltés (régi, mentett ajánlat)
  arTablaAlairas: '',
  adatok: {},
};

function escape(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}
const penz = (x) => (x === null || x === undefined ? '–' : `${ft.format(x)} Ft`);
// Forint beviteli mezők ezres tagolással ("1 000 000"): szöveges mező számbillentyűzettel, gépelés közben tagol.
const ftSzam = (v) => Number(String(v ?? '').replace(/[\s\u00a0]/g, '').replace(',', '.'));
const ezres = (v) => {
  if (v === '' || v === null || v === undefined) return '';
  const [egesz, tizedes] = String(v).replace(/[\s\u00a0]/g, '').replace(',', '.').split('.');
  const t = egesz.replace(/(?<=\d)(?=(\d{3})+$)/g, ' ');
  return tizedes === undefined ? t : `${t},${tizedes}`;
};
const FT_MEZO = 'type="text" inputmode="numeric" autocomplete="off" data-ft';
document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (!el.matches?.('input[data-ft]')) return;
  const eloJel = el.value.trim().startsWith('-') ? '-' : '';
  const tiszta = el.value.replace(/[^\d,.]/g, '');
  const kurzor = el.selectionStart ?? el.value.length;
  const szamjegyElotte = el.value.slice(0, kurzor).replace(/[^\d,.]/g, '').length;
  const uj = eloJel + ezres(tiszta);
  if (uj === el.value) return;
  el.value = uj;
  let i = 0; let db = 0;
  while (i < uj.length && db < szamjegyElotte) { if (/[\d,.]/.test(uj[i])) db += 1; i += 1; }
  el.setSelectionRange?.(i, i);
}, true);
// Rövid értesítés alul (toast); tipus: 'info' | 'hiba'
let toastIdozito = 0;
function uzenetToast(szoveg, tipus = 'info') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = szoveg;
  t.dataset.tipus = tipus;
  t.hidden = false;
  clearTimeout(toastIdozito);
  toastIdozito = setTimeout(() => { t.hidden = true; }, tipus === 'hiba' ? 5000 : 2600);
}
const figyelmeztetesHtml = (lista) => lista.map((f) => `<p class="warn">${escape(f)}</p>`).join('');

function ment(kulcs, ertek) {
  try { localStorage.setItem(kulcs, JSON.stringify(ertek)); } catch (err) {
    // Megtelt a böngésző tárhelye: ne csendben vesszen el az adat, legyen látható figyelmeztetés.
    if (err?.name === 'QuotaExceededError' || err?.code === 22 || err?.code === 1014) tarhelyMegteltJelzes();
    else tarhelyHibaJelzes();
  }
  if (MUNKA_KULCSOK.has(kulcs)) automentesUtemez();
}
function tarhelyMegteltJelzes() {
  const sav = document.getElementById('mentes-emlekezteto');
  const szoveg = document.getElementById('mentes-emlekezteto-szoveg');
  if (!sav || !szoveg) return;
  szoveg.textContent = 'Megtelt a böngésző tárhelye, az utolsó módosítás nem mentődött el! Készíts most biztonsági mentést (Mentés letöltése), és törölj régi ajánlatokat.';
  uzenetToast('Megtelt a böngésző tárhelye – a módosítás nem mentődött el.', 'hiba');
  sav.hidden = false;
  sav.classList.add('mentes-sav-hiba');
}
function betoltMentett(kulcs) {
  let szoveg = null;
  try { szoveg = localStorage.getItem(kulcs); } catch { tarhelyHibaJelzes(); return null; }
  try { return JSON.parse(szoveg); } catch { return null; }
}
// A böngésző nem engedi a helyi tárolást (pl. privát mód): egyszer szól, az app tovább működik.
let tarhelyHibaVolt = false;
function tarhelyHibaJelzes() {
  if (tarhelyHibaVolt) return;
  tarhelyHibaVolt = true;
  setTimeout(() => uzenetToast('A böngésző nem engedi a helyi mentést (privát mód?). A módosítások nem maradnak meg újraindítás után.', 'hiba'), 0);
}

// ---- Nézetek (lépések) ----

// Egyszerre egy lépés látszik: Projekt, Anyag, Árak, Ajánlat. A fülek és a
// "Tovább" gombok váltanak; az utoljára nyitott lépést megjegyzi.
const NEZETEK = ['kezdolap', 'naptar', 'projekt', 'anyag', 'ajanlat', 'ajanlatok', 'adatlap', 'bevetel', 'tartozasok', 'kozos', 'webshop', 'beallitasok'];
// A lebegő alsó menüsáv fülei (a fejléc profil ikonja a Beállításokat nyitja).
const FO_FULEK = ['kezdolap', 'ajanlatok', 'naptar', 'penz'];
// Melyik fül alá tartozik a nézet (ha nincs itt, a nézet neve egyben a fül neve).
const NEZET_FUL = { bevetel: 'penz', tartozasok: 'penz', kozos: 'penz', beallitasok: 'profil', webshop: 'profil', adatlap: 'ajanlatok' };
// A fül melyik nézetet nyitja: a Pénz a legutóbb nézett fülét, a profil a Beállításokat.
// A fejléc címe nézetenként (a projekt / anyag / ajánlat lépésnél a szerkesztesCim felülírja).
const OLDAL_CIMEK = { kezdolap: 'Kezdőlap', naptar: 'Naptár', projekt: 'Projekt', anyag: 'Anyag és árak', ajanlat: 'Ajánlat', ajanlatok: 'Ajánlatok',
  bevetel: 'Pénz', kozos: 'Közös könyv', tartozasok: 'Tartozások', webshop: 'Webshop árak', beallitasok: 'Beállítások', adatlap: 'Ügyfél' };
const fulNezete = (ful) => (ful === 'profil' ? 'beallitasok' : ful === 'penz' ? allapot.penzFul ?? 'bevetel' : ful);

function oldalAlcim(nev = document.body.dataset.nezet) {
  if (!$('oldal-al')) return;
  const v = nev === 'kezdolap' ? olvasAdatok().vallalkozo ?? {} : {};
  const al = [v.nev, v.titulus].map((x) => String(x ?? '').trim()).filter(Boolean).join(' • ');
  $('oldal-al').textContent = al;
  $('oldal-al').hidden = !al;
}

// Az alsó sáv jobb oldali gombja: 1. lépés → „Tovább: Anyag →” (csak munkadíjnál az Ajánlatra), 2. lépés → „Tovább: Ajánlat →”.
function alsoTovabbFrissites(nev = document.body.dataset.nezet) {
  const kov = { projekt: csakMunkadijMod() ? ['ajanlat', 'Tovább: Ajánlat →'] : ['anyag', 'Tovább: Anyag →'], anyag: ['ajanlat', 'Tovább: Ajánlat →'] }[nev];
  $('also-tovabb').hidden = !kov;
  $('also-tetelek').hidden = nev !== 'projekt';
  $('also-anyag').hidden = nev !== 'anyag';
  if (kov) { $('also-tovabb').dataset.cel = kov[0]; $('also-tovabb').textContent = kov[1]; }
}
// A 3. lépés alulról felúszó fiókjai (bottom sheet): Belső 🔒 | Beállítás ⚙️ | Szöveg ✎. Egyszerre egy van nyitva.
let aoFiokNyito = null;
function aoFiokNyit(nev, nyito = document.activeElement) {
  const fiok = document.querySelector(`[data-ao-fiok="${nev}"]`);
  if (!fiok) return;
  for (const f of document.querySelectorAll('[data-ao-fiok]')) f.hidden = f !== fiok;
  $('ao-fiok-hatter').hidden = false;
  document.body.classList.add('fiok-nyitva');
  aoFiokNyito = nyito;
  fiok.querySelector('.ao-fiok-tartalom').scrollTop = 0;
  fiok.querySelector('[data-ao-fiok-zar]').focus({ preventScroll: true });
}
function aoFiokZar() {
  if (!document.body.classList.contains('fiok-nyitva')) return;
  for (const f of document.querySelectorAll('[data-ao-fiok]')) f.hidden = true;
  $('ao-fiok-hatter').hidden = true;
  document.body.classList.remove('fiok-nyitva');
  if (aoFiokNyito?.isConnected) aoFiokNyito.focus({ preventScroll: true });
  aoFiokNyito = null;
}
// ha egy elem valamelyik fiókban van, azt a fiókot nyitja
function aoFiokElemhez(el) {
  const f = el?.closest('[data-ao-fiok]');
  if (f && f.hidden) aoFiokNyit(f.dataset.aoFiok);
}
function nezetValtas(nev, gorget = true) {
  if (nev === 'arak') nev = 'anyag'; // az Árak az Anyag oldalra került
  if (!NEZETEK.includes(nev)) nev = 'projekt';
  if (document.body.classList.contains('tars-mod')) nev = 'kozos'; // a társ csak a közös könyvet látja
  for (const n of NEZETEK) $(`nezet-${n}`).hidden = n !== nev;
  try { localStorage.setItem(NEZET_KULCS, nev); } catch { /* nem kötelező */ }
  kiir('oldal-cim', OLDAL_CIMEK[nev] || 'Árajánlat');
  // a Kezdőlap címe alatt a saját név és a titulus (Beállítások → Saját adataim), pl. „Horváth Marcell • Víz- és fűtésszerelés”
  oldalAlcim(nev);
  if ($('ertesites-gomb')) $('ertesites-gomb').hidden = nev !== 'kezdolap';
  $('bevetel-ev').hidden = nev !== 'bevetel'; // a Pénz áttekintésnél a fejlécben az év választó
  if (['projekt', 'anyag', 'ajanlat'].includes(nev)) szerkesztesCim();
  szakaszOsszegzes();
  if (nev === 'ajanlatok') naptarBetoltes();
  if (nev === 'kezdolap') megjelenitKezdolap();
  if (nev === 'naptar') { megjelenitKezdolap(); naptarNezetFrissites(true); } // a Teendők kártya is itt van
  if (nev === 'tartozasok') megjelenitTartozasok();
  // a fejlécben a házikó csak az ajánlat szerkesztése közben (ott nincs alsó menüsor): vissza a Kezdőlapra
  $('haz-gomb').hidden = !['projekt', 'anyag', 'ajanlat'].includes(nev);
  $('profil-gomb').hidden = ['projekt', 'anyag', 'ajanlat', 'beallitasok'].includes(nev); // szerkesztés közben a bezárás (×) van ott; a Beállításokon fölösleges
  // az alsó menüsoron az aktuális fül (a Bevétel és a Tartozások a Pénz alatt)
  const tab = NEZET_FUL[nev] ?? nev;
  if (nev === 'adatlap') megjelenitAdatlap();
  for (const t of document.querySelectorAll('[data-tab]')) {
    if (t.dataset.tab === tab) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  }
  if (['bevetel', 'tartozasok', 'kozos'].includes(nev)) allapot.penzFul = nev;
  if (nev === 'kozos') megjelenitKozos();
  for (const g of document.querySelectorAll('[data-penz]')) g.setAttribute('aria-pressed', String(g.dataset.penz === nev));
  $('kereses-gomb').hidden = !['kezdolap', 'ajanlatok'].includes(nev); // a fejléc nagyítója: keresés (Kezdőlap, Ajánlatok)
  $('kereses-gomb').setAttribute('aria-controls', nev === 'ajanlatok' ? 'ajanlat-kereses-sor' : 'kezdo-kereses-doboz');
  $('felvetel-gomb').hidden = nev !== 'ajanlatok'; // az Ajánlatoknál egy kis +: ajánlat felvétele
  document.querySelector('.felso').dataset.nezet = nev; // a fejléc alján az oldal színe
  document.body.dataset.nezet = nev;
  $('vissza-gomb').hidden = nev !== 'adatlap';
  // az alsó Munka / Anyag / Össz. sáv csak az ajánlat készítése közben (Projekt, Anyag, Árak, Ajánlat)
  document.body.classList.toggle('osszegek-nelkul', !['projekt', 'anyag', 'ajanlat'].includes(nev));
  $('also-kuldes').hidden = nev !== 'ajanlat'; // az Ajánlat oldalon az alsó sávban a fő gomb
  // a többi lépésnél az alsó sávban a Tovább gomb (mindig a hüvelykujj alatt)
  kiir('sum-vegosszeg-cim', { projekt: 'Összesen (AAM)', ajanlat: 'Össz. (AAM)' }[nev] ?? 'Össz.');
  alsoTovabbFrissites(nev);
  aoFiokZar(); // nézetváltáskor a nyitott fiók bezárul
  lepesjelzoFrissites(nev);
  if (gorget) window.scrollTo({ top: 0 });
}

// ---- Ügyfél gyorssáv a Projekt lépés tetején: név, a munka rövid neve, cím (+ helymeghatározás), fotó és jegyzet ----
// A mezők az Ajánlat adatai űrlap (#adatok) mezőit tükrözik: oda írnak (input eseménnyel), onnan frissülnek.
function adatMezoIras(nev, ertek) {
  const el = adatokForm.elements[nev];
  if (!el) return;
  el.value = ertek;
  // az űrlapon kívüli (form="adatok") mezők eseménye nem buborékol az űrlapig
  (adatokForm.contains(el) ? el : adatokForm).dispatchEvent(new Event('input', { bubbles: true }));
}
function munkaNevBeallitas(nev) { adatMezoIras('ajanlat.munkaNev', nev); }
// ---- Lakossági / B2B (céges) ajánlat ----
const b2bMod = () => adatokForm.elements['ajanlat.ugyfelTipus']?.value === 'b2b';
// Az ajánlat() opciói: B2B módban, bekapcsolt nagykereskedelmi anyagbeszerzésnél +10% anyagkezelési költség.
// A saját árrés (Anyag lépés → Árrés 🔒): % vagy fix Ft felár a bolti anyagösszegre, a tételárakba építve (az ügyfél nem látja külön).
function ajanlatOpciok() {
  const aj = olvasAdatok().ajanlat;
  const b2b = aj.ugyfelTipus === 'b2b' && aj.b2bAnyagKezeles === 'igen' ? 10 : 0;
  const csakMunkadij = aj.anyagMod === 'munkadij';
  let sajat = 0;
  if (!csakMunkadij && aj.anyagArresMod) {
    const alap = aj.anyagArresMod === 'ft'
      ? ajanlat({ osszesen: 0, sorok: [] }, ajanlatSorok(), szamolasArak(allapot.arak, true), { anyagKezelesSzazalek: b2b }).anyagBolti : 0;
    sajat = arresSzazalek(aj.anyagArresMod, aj.anyagArres, alap);
  }
  return { anyagKezelesSzazalek: b2b + sajat, csakMunkadij, sajatArres: sajat };
}
// Az aktuális ajánlat számítása (munkadíj + anyag); saját árrésnél a kedvezményes ár nélküli tételek beszerzése a bolti ár.
function aktAjanlat() {
  const op = ajanlatOpciok();
  return ajanlat(allapot.munkadij, ajanlatSorok(), szamolasArak(allapot.arak, op.sajatArres > 0), op);
}
// „Csak munkadíj”: az ajánlat nem tartalmazza az anyagot (az anyaglista megmarad, de nem számít bele).
const csakMunkadijMod = () => adatokForm.elements['ajanlat.anyagMod']?.value === 'munkadij';
function anyagModFelulet() {
  const csak = csakMunkadijMod();
  for (const g of document.querySelectorAll('[data-anyag-mod]')) g.setAttribute('aria-pressed', String((g.dataset.anyagMod === 'munkadij') === csak));
  // a lépésjelzőn az Anyag lépés halványan (kihagyható); a Projekt utáni Tovább egyből az Ajánlatra visz
  document.querySelector('#lepesjelzo [data-lepes="anyag"]')?.classList.toggle('kihagyva', csak);
  alsoTovabbFrissites();
  anRajzol();
}
function anyagModAllit(mod) {
  if ((mod === 'munkadij') === csakMunkadijMod()) return;
  adatMezoIras('ajanlat.anyagMod', mod === 'munkadij' ? 'munkadij' : '');
  anyagModFelulet();
  frissit();
}
// A váltó állása, az adószám mezők és a B2B szakasz láthatósága az ajánlat adatai szerint.
function b2bFelulet() {
  const b2b = b2bMod();
  for (const g of document.querySelectorAll('#ugyfel-sav [data-ugyfel-tipus]')) g.setAttribute('aria-pressed', String((g.dataset.ugyfelTipus === 'b2b') === b2b));
  for (const el of document.querySelectorAll('.b2b-csak')) el.hidden = !b2b;
  const pipa = $('b2b-anyagkezeles');
  if (pipa) pipa.checked = adatokForm.elements['ajanlat.b2bAnyagKezeles']?.value === 'igen';
}
function ugyfelTipusAllit(tipus) {
  if ((tipus === 'b2b') === b2bMod()) return;
  adatMezoIras('ajanlat.ugyfelTipus', tipus === 'b2b' ? 'b2b' : 'lakossagi');
  b2bFelulet();
  frissit();
}

// Az ügyfélsáv alapból csukva (Gyors kalkulációnál az ügyfél a végén jön); a fejére koppintva nyílik.
function ugyfelSavNyitas(nyitva) {
  $('ugyfel-sav').classList.toggle('nyitva', nyitva);
  $('us-fej').setAttribute('aria-expanded', String(nyitva));
}

function ugyfelSavFrissites() {
  b2bFelulet();
  anyagModFelulet();
  for (const el of document.querySelectorAll('#ugyfel-sav [data-tukor]')) {
    const v = adatokForm.elements[el.dataset.tukor]?.value ?? '';
    if (el !== document.activeElement && el.value !== v) el.value = v;
  }
  const d = olvasAdatok();
  const a = d.ajanlat;
  // a csukott fej: név · munka (név nélkül „Ügyfél megadása”), alatta cím · típus
  $('us-fej-nev').innerHTML = `${escape(d.ugyfel.nev || 'Ügyfél megadása')}${a.munkaNev ? `<span class="muted"> · ${escape(a.munkaNev)}</span>` : ''}`;
  kiir('us-fej-al', [d.ugyfel.cim || 'nincs cím', a.ugyfelTipus === 'b2b' ? 'B2B céges' : 'lakossági', a.anyagMod === 'munkadij' ? 'csak munkadíj' : 'anyaggal együtt'].join(' · '));
  const db = fotoIdk(a.fotok).length + (a.jegyzet ? 1 : 0);
  $('jegyzet-db').hidden = !db;
  $('jegyzet-db').textContent = String(db);
}
const fotoIdk = (s) => String(s ?? '').split(',').map((x) => x.trim()).filter(Boolean);

// A cím a telefon helyéből: a koordinátát az OpenStreetMap (Nominatim) fordítja címre; ha az nem megy, a koordináta kerül be.
async function gpsCim() {
  const uz = $('ugyfel-gps-uzenet');
  const jelez = (sz) => { uz.textContent = sz; uz.hidden = !sz; };
  if (!navigator.geolocation) { jelez('Ezen a készüléken nem érhető el a helymeghatározás.'); return; }
  const gomb = $('ugyfel-gps');
  gomb.disabled = true;
  jelez('Hely keresése…');
  try {
    const pos = await new Promise((ok, hiba) => navigator.geolocation.getCurrentPosition(ok, hiba, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }));
    const { latitude: lat, longitude: lon } = pos.coords;
    let cim = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
    let talalt = false;
    try {
      const v = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1&accept-language=hu`);
      const a = v.ok ? (await v.json())?.address : null;
      const telepules = a && (a.city || a.town || a.village || a.municipality);
      if (telepules) {
        const utca = [a.road, a.house_number && `${a.house_number}.`].filter(Boolean).join(' ');
        cim = [[a.postcode, telepules].filter(Boolean).join(' '), utca].filter(Boolean).join(', ');
        talalt = true;
      }
    } catch { /* marad a koordináta */ }
    adatMezoIras('ugyfel.cim', cim);
    jelez(!talalt ? 'Csak a koordinátát sikerült beírni – javítsd ki a címet.' : 'Beírtam a címet a mostani helyed alapján – ellenőrizd.');
  } catch (err) {
    jelez(err?.code === 1 ? 'A helymeghatározás nincs engedélyezve (böngésző beállítás).' : 'Nem sikerült meghatározni a helyet.');
  } finally {
    gomb.disabled = false;
  }
}

// Fotók és jegyzet a helyszínről: csak ezen a készüléken (a fotók a böngésző tárhelyén), nem kerülnek az ügyfélajánlatba.
const FOTO_FAJL = (id) => `foto:${id}`;
async function jegyzetAblak() {
  const a = olvasAdatok().ajanlat;
  let fotok = fotoIdk(a.fotok);
  const torlendo = [];
  const ujak = []; // { id, blob }
  const hatter = document.createElement('div');
  hatter.className = 'parbeszed-hatter';
  hatter.innerHTML = `<form class="parbeszed munka-urlap jegyzet-ablak" role="dialog" aria-modal="true" aria-labelledby="jz-cim">
    <h2 id="jz-cim">Fotó, jegyzet</h2>
    <p class="muted" style="margin:0">Csak neked: nem kerül az ügyfélajánlatba, és csak ezen a készüléken van (a fotók a biztonsági mentésbe sem kerülnek).</p>
    <label class="mezo"><span>Jegyzet a helyszínről</span><textarea name="jegyzet" rows="4" placeholder="Pl. a főelzáró a pincében, a fal csempézett…"></textarea></label>
    <div class="jz-fotok" id="jz-fotok"></div>
    <label class="button kicsi jz-foto-gomb">${ikon('feltolt')}Fotó hozzáadása<input type="file" accept="image/*" multiple hidden></label>
    <div class="parbeszed-gombok"><button type="submit">Mentés</button><button type="button" class="button mu-megse">Mégse</button></div>
  </form>`;
  const urlap = hatter.querySelector('form');
  urlap.elements.jegyzet.value = a.jegyzet ?? '';
  const urlek = [];
  const kepUrl = (blob) => { const u = URL.createObjectURL(blob); urlek.push(u); return u; };
  const rajzol = async () => {
    const hol = urlap.querySelector('#jz-fotok');
    const elemek = await Promise.all(fotok.map(async (id) => {
      const uj = ujak.find((x) => x.id === id);
      let blob = uj?.blob;
      if (!blob) { try { blob = await fajlBetoltes(FOTO_FAJL(id)); } catch { blob = null; } }
      const u = blob ? kepUrl(blob) : '';
      return `<figure class="jz-foto">${u ? `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="Fotó"></a>` : '<span class="muted">nincs meg</span>'}
        <button type="button" class="jz-torol" data-foto-torol="${escape(id)}" aria-label="Fotó törlése">×</button></figure>`;
    }));
    hol.innerHTML = elemek.join('');
  };
  const zar = () => { hatter.remove(); urlek.forEach((u) => URL.revokeObjectURL(u)); };
  hatter.addEventListener('click', (ev) => {
    if (ev.target === hatter || ev.target.closest('.mu-megse')) { zar(); return; }
    const t = ev.target.closest('[data-foto-torol]');
    if (t) { const id = t.dataset.fotoTorol; fotok = fotok.filter((x) => x !== id); if (!ujak.some((x) => x.id === id)) torlendo.push(id); rajzol(); }
  });
  urlap.querySelector('input[type=file]').addEventListener('change', async (ev) => {
    for (const f of [...ev.target.files].slice(0, 12)) {
      try {
        const k = await kepTomorites(f, 1600);
        const blob = await (await fetch(k.elonezet)).blob();
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        ujak.push({ id, blob });
        fotok.push(id);
      } catch { /* nem kép */ }
    }
    ev.target.value = '';
    rajzol();
  });
  urlap.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    try {
      for (const u of ujak) if (fotok.includes(u.id)) await fajlMentes(FOTO_FAJL(u.id), u.blob);
    } catch (err) {
      await kerdes({ cim: 'A fotó nem mentődött el', szoveg: err?.message || 'Kevés a tárhely?', gombok: [{ felirat: 'Rendben', ertek: 'ok' }] });
      return;
    }
    for (const id of torlendo) fajlTorles(FOTO_FAJL(id)).catch(() => {});
    adatMezoIras('ajanlat.jegyzet', urlap.elements.jegyzet.value.trim());
    adatMezoIras('ajanlat.fotok', fotok.join(','));
    zar();
  });
  document.body.append(hatter);
  await rajzol();
  urlap.elements.jegyzet.focus();
}

function ugyfelSavInit() {
  $('ugyfel-sav').addEventListener('input', (ev) => {
    const el = ev.target.closest('[data-tukor]');
    if (el) adatMezoIras(el.dataset.tukor, el.value);
  });
  $('us-fej').addEventListener('click', () => ugyfelSavNyitas(!$('ugyfel-sav').classList.contains('nyitva')));
  $('ugyfel-sav').addEventListener('click', (ev) => {
    const g = ev.target.closest('[data-ugyfel-tipus]');
    if (g) ugyfelTipusAllit(g.dataset.ugyfelTipus);
  });
  // az 'input' a pipán fut le először (az űrlap saját frissítése előtt), így az már az új állapottal számol
  // Anyaggal együtt / Csak munkadíj (az ügyfélsávban és az Ajánlat lépésen; az Új ajánlat ablaknak saját váltója van)
  document.addEventListener('click', (ev) => {
    const g = ev.target.closest('[data-anyag-mod]');
    if (g && !g.closest('.parbeszed')) anyagModAllit(g.dataset.anyagMod);
  });
  $('b2b-anyagkezeles').addEventListener('input', (ev) => {
    adatMezoIras('ajanlat.b2bAnyagKezeles', ev.target.checked ? 'igen' : '');
  });
  $('ugyfel-gps').addEventListener('click', gpsCim);
  $('jegyzet-gomb').addEventListener('click', jegyzetAblak);
}

// ---- iPhone: elcsúszott alsó menü és fejléc ----
// Az iOS (főleg a kezdőképernyős app) a billentyűzet bezárása után néha a billentyűzetes, rövidebb méretben ragad:
// a rögzített alsó menü a képernyő közepén marad (ahol a billentyűzet teteje volt), a fejléc kicsúszik felül.
// Ilyenkor először visszaigazítjuk a görgetést; ha ez nem elég, a látható terület (visualViewport) szerint
// eltoljuk az alsó sávokat és a fejlécet (--vv-lent, --vv-fent), amíg az iOS magától helyre nem áll.
function nezetablakIgazitas() {
  const gyoker = document.documentElement.style;
  const mezoFokuszban = () => Boolean(document.activeElement?.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea, select, [contenteditable="true"]'));
  // Csak billentyűzet bezárása / a látható terület átméretezése után igazítunk: a sima görgetésnél (az oldal alján az iOS
  // „rugózó” túlgörgetésénél is) a visualViewport eltolása átmeneti, arra nem szabad a fejlécet lejjebb tolni.
  // figyelIg: a billentyűzet bezárása / átméretezés utáni néhány másodperc; ragadt: ekkor elcsúszást találtunk (helyreállásig igazítunk)
  let figyelIg = 0;
  let ragadt = false;
  const kiegyenlit = () => {
    const vv = window.visualViewport;
    let lent = 0; let fent = 0;
    // gépelés közben (nyitott billentyűzetnél) és ránagyításnál nem nyúlunk hozzá
    if ((ragadt || Date.now() < figyelIg) && vv && !mezoFokuszban() && Math.abs(vv.scale - 1) < 0.01) {
      lent = Math.round(vv.offsetTop + vv.height - window.innerHeight);
      fent = Math.round(vv.offsetTop);
    }
    lent = Math.abs(lent) > 2 ? lent : 0;
    fent = fent > 2 ? fent : 0;
    ragadt = Boolean(lent || fent); // helyreállt: a további görgetés már nem tol semmit
    gyoker.setProperty('--vv-lent', `${lent}px`);
    gyoker.setProperty('--vv-fent', `${fent}px`);
  };
  const igazit = () => {
    if (!mezoFokuszban()) {
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (window.scrollY > max) window.scrollTo(0, max);
      else if (window.visualViewport?.offsetTop > 2) window.scrollTo(0, window.scrollY);
    }
    requestAnimationFrame(kiegyenlit);
  };
  let idozito = 0;
  const kesobb = (ms = 60) => { clearTimeout(idozito); idozito = setTimeout(igazit, ms); };
  const figyelj = () => { figyelIg = Date.now() + 2500; };
  document.addEventListener('focusout', () => { figyelj(); kesobb(120); setTimeout(igazit, 600); }); // a billentyűzet bezárása után (az animáció végén is)
  document.addEventListener('focusin', () => kiegyenlit());
  window.visualViewport?.addEventListener('resize', () => { figyelj(); kiegyenlit(); kesobb(); });
  window.visualViewport?.addEventListener('scroll', kiegyenlit);
  window.addEventListener('scroll', kiegyenlit, { passive: true });
  window.addEventListener('resize', () => kesobb());
  window.addEventListener('orientationchange', () => kesobb(300));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kesobb(); });
  if (window.ResizeObserver) new ResizeObserver(() => kesobb(30)).observe(document.body); // a lap rövidült (csoport csukva, sor törölve)
  kiegyenlit();
}

// Az ügyfélajánlat kinézete (mindig Modern): felépítés (lista), szín (minták). A vállalkozó adataival mentődik.
function kinezetInit() {
  $('pdf-felepites').innerHTML = PDF_FELEPITESEK.map((x) => `<option value="${x.kod}">${escape(x.nev)}</option>`).join('');
  $('szin-gombok').innerHTML = PDF_SZINEK.map((x) => `<button type="button" class="szin-minta-gomb" data-pdf-szin="${x.kod}" style="background:${x.kod}" aria-label="${escape(x.nev)}" title="${escape(x.nev)}"></button>`).join('');
  $('kinezet-reszlet').addEventListener('click', (ev) => {
    const sz = ev.target.closest('[data-pdf-szin]');
    if (!sz) return;
    $('pdf-szin').value = sz.dataset.pdfSzin;
    kinezetValtozas();
  });
  $('pdf-felepites').addEventListener('change', kinezetValtozas);
}
function kinezetValtozas() {
  ment(ADATOK_KULCS, olvasAdatok());
  kinezetFrissites();
  megjelenitKimenetek();
}
function kinezetFrissites() {
  if (!$('pdf-szin')) return;
  const v = olvasAdatok().vallalkozo;
  const szin = PDF_SZINEK.find((x) => x.kod === v.pdfSzin) ?? PDF_SZINEK[0];
  if (!$('pdf-felepites').value) $('pdf-felepites').value = 'reszletes';
  for (const b of document.querySelectorAll('[data-pdf-szin]')) b.setAttribute('aria-pressed', String(b.dataset.pdfSzin === szin.kod));
  kiir('kinezet-osszegzes', `${szin.nev.toLowerCase()}${v.pdfFelepites === 'osszeg-elol' ? ', végösszeg elöl' : ''}`);
}

// A fejléc alatti lépésjelző: a kész lépések pipát kapnak, az aktuális kiemelve, bármelyikre koppintva oda ugrik.
function lepesjelzoFrissites(nev = document.querySelector('.felso')?.dataset.nezet) {
  const sav = $('lepesjelzo');
  if (!sav) return;
  const sorok = allapot.anyag?.sorok ?? [];
  const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
  const sorrend = ALLAPOTOK.map((a) => a.kod);
  const tart = (kod) => r && r.allapot !== 'elutasitva' && sorrend.indexOf(r.allapot) >= sorrend.indexOf(kod);
  const kesz = {
    projekt: Boolean(allapot.munkadij?.osszesen),
    anyag: (sorok.length > 0 && sorok.some(boltiArVan)) || Boolean(tart('arak-megjottek')),
    ajanlat: Boolean(tart('elkuldve')),
  };
  for (const b of sav.querySelectorAll('[data-lepes]')) {
    b.classList.toggle('kesz', kesz[b.dataset.lepes] && b.dataset.lepes !== nev);
    if (b.dataset.lepes === nev) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  }
}

// A „Külön PDF vagy szöveg bemásolása” blokk magától nyitva, ha abból már van feltöltés (látszódjon a visszavonás).
function kulonFeltoltesNyitas() {
  const d = $('kulon-feltoltes');
  if (d && ['eredmeny-bolti', 'eredmeny-kedvezmenyes', 'beolvasas-eredmeny'].some((id) => $(id)?.textContent.trim())) d.open = true;
}

// A fő oldalak az alsó menüsoron vannak.
function nezetek() {
  // alsó menüsor: a fő oldalak egy koppintással; a Pénz a legutóbbi fülét (Bevétel / Tartozások) nyitja
  for (const el of document.querySelectorAll('[data-tab-ikon]')) el.innerHTML = ikon(el.dataset.tabIkon);
  $('also-menu').addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-tab]');
    if (!t) return;
    nezetValtas(fulNezete(t.dataset.tab));
  });
  $('profil-gomb').addEventListener('click', () => nezetValtas('beallitasok')); // jobb felső profil ikon: Beállítások
  // csengő: a mai és lejárt teendők (a Kezdőlap Teendők kártyája)
  $('ertesites-gomb')?.addEventListener('click', () => {
    if ($('kezdo-ma').classList.contains('kk-csukott')) $('kezdo-ma').querySelector('.kezdo-ma-fej h3')?.click(); // csukva volt: kinyitja
    requestAnimationFrame(() => $('kezdo-ma')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  });
  for (const g of document.querySelectorAll('[data-penz]')) g.addEventListener('click', () => nezetValtas(g.dataset.penz));
  // Pénz áttekintés: a Kintlévőség csempe a Tartozásokat, a Várható az elfogadott ajánlatokat nyitja
  $('penz-attekintes')?.addEventListener('click', (ev) => {
    const u = ev.target.closest('[data-penz-ugras]');
    if (!u) return;
    if (u.dataset.penzUgras === 'tartozasok') { nezetValtas('tartozasok'); return; }
    nezetValtas('ajanlatok');
  });
  // a jelvények másolatai (alsó menüsor, Pénz fülek) követik az eredetit
  const jelvenyMasolas = () => { for (const m of document.querySelectorAll('[data-jelveny-masol]')) m.textContent = $(m.dataset.jelvenyMasol)?.textContent ?? ''; };
  for (const id of new Set([...document.querySelectorAll('[data-jelveny-masol]')].map((m) => m.dataset.jelvenyMasol))) {
    if ($(id)) new MutationObserver(jelvenyMasolas).observe($(id), { childList: true, characterData: true, subtree: true });
  }
  jelvenyMasolas();
  // a szerkesztés bezárása: a mentett ajánlatnál vissza az adatlapjára, különben a Kezdőlapra (a munka megmarad)
  $('haz-gomb').addEventListener('click', () => {
    const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
    if (r) adatlapNyitas(r.id); else nezetValtas('kezdolap');
  });
  $('also-kuldes').addEventListener('click', () => $('ajanlat-kesz').click());
  kinezetInit();
  nezetablakIgazitas();
  ugyfelSavInit();
  ajanlatOsszefoglaloInit();
  $('also-tovabb').addEventListener('click', (ev) => nezetValtas(ev.currentTarget.dataset.cel));
  $('lepesjelzo').addEventListener('click', (ev) => { const b = ev.target.closest('[data-lepes]'); if (b) nezetValtas(b.dataset.lepes); });
  // új verzió: sáv a lap tetején, egy koppintással frissít (a mentett adatok megmaradnak)
  frissitesFigyeles((uj) => {
    $('frissites-sav').hidden = false;
    $('frissites-most').onclick = () => frissites(uj);
  });
  naptarHuzas();
  gnaptarAutoUtemez(4000); // induláskor: ami elfogadott és még nincs fent (vagy változott), felkerül
  for (const b of document.querySelectorAll('[data-ugras]')) b.addEventListener('click', () => nezetValtas(b.dataset.ugras));
  // az app mindig a Kezdőlappal indul
  nezetValtas('kezdolap', false);
}

const kiir = (id, szoveg) => { const el = $(id); if (el) el.textContent = szoveg; };
// A Kezdőlap (Bento) vagy a Naptár (havi rács + Teendők) látszik: adatváltozáskor ezeket kell újrarajzolni.
const kezdoLathato = () => !$('nezet-kezdolap')?.hidden || !$('nezet-naptar')?.hidden;

// ---- Naptár: a havi rácson oldalra húzva a következő / előző hónap ----
// (A fő fülek közti csúsztatós lapozás megszűnt: a lebegő alsó menüsáv vált.)
function naptarHuzas() {
  let kezd = null;
  document.addEventListener('touchstart', (ev) => {
    const t = ev.touches[0];
    kezd = ev.touches.length === 1 && ev.target.closest('#naptar-nezet') && !document.querySelector('.parbeszed-hatter')
      ? { x: t.clientX, y: t.clientY, ido: Date.now() } : null;
  }, { passive: true });
  document.addEventListener('touchend', (ev) => {
    if (!kezd) return;
    const t = ev.changedTouches[0];
    const dx = t.clientX - kezd.x;
    const dy = t.clientY - kezd.y;
    const ido = Date.now() - kezd.ido;
    kezd = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.5 || ido > 700) return;
    document.querySelector(`#naptar-nezet [data-nn-lep="${dx < 0 ? 1 : -1}"]`)?.click();
  }, { passive: true });
}

// ---- Összecsukható mezőlisták ----

// A hosszú listákban (Szerelvények, Egyéb munkák) csukott állapotban csak a kitöltött sorok
// látszanak. Hogy szerkesztés közben ne tűnjön el egy sor, a becsukáskor kitöltött sorok
// ("marad") a következő becsukásig láthatók maradnak.
function listaAllitas(id, csukva) {
  const lista = $(id);
  const gomb = document.querySelector(`.tobb-gomb[data-lista="${id}"]`);
  if (!lista || !gomb) return;
  const sorok = [...lista.querySelectorAll(':scope > label')];
  if (csukva) for (const l of sorok) l.classList.toggle('marad', l.classList.contains('kitoltott'));
  lista.classList.toggle('csukva', csukva);
  const rejtett = sorok.filter((l) => !l.classList.contains('marad')).length;
  gomb.hidden = sorok.length === 0 || (csukva && rejtett === 0);
  gomb.setAttribute('aria-expanded', String(!csukva));
  const felirat = !csukva ? 'Kevesebb'
    : rejtett === sorok.length ? `${lista.dataset.cim} megadása (${sorok.length})` : `Továbbiak (${rejtett})`;
  gomb.innerHTML = `${escape(felirat)}<span class="nyil" aria-hidden="true"></span>`;
}

function listakCsukasa() {
  for (const id of ['kiallasok', 'viz-lista', 'futes-lista', 'gerinc-lista', 'szerelvenyek', 'egyeb', 'altalanos-lista', 'b2b-lista', 'anyagcsomag-lista',
    ...sajatCsoportok().map((c) => `${c.kod}-lista`)]) if ($(id)) listaAllitas(id, true);
}

// ---- Egyéb (saját) munkák ----

// A munkadíj-táblázat a saját munkákkal kiegészítve.
function munkadijTabla() {
  const t = new Map(allapot.tabla);
  for (const [kod, f] of Object.entries(allapot.munkadijFelulirasok)) {
    const alap = t.get(kod);
    if (!alap) continue;
    t.set(kod, {
      ...alap,
      tetel: f.tetel || alap.tetel,
      egysegar: Number.isFinite(Number(f.egysegar)) && f.egysegar !== '' ? Number(f.egysegar) : alap.egysegar,
      megjegyzes: f.megjegyzes ?? alap.megjegyzes,
    });
  }
  // Kiállásonkénti saját munkadíj: külön sor "Vízszerelés alapszerelés – <kiállás>" néven.
  const alap = t.get('viz_alapszereles');
  for (const [kod, ar] of Object.entries(allapot.kiallasArak)) {
    const k = osszesKiallas().find((x) => x.kod === kod);
    if (!k || !alap) continue;
    t.set(`alapszereles:${kod}`, { kod: `alapszereles:${kod}`, tetel: `${alap.tetel} – ${kiallasCimke(k.nev)}`, egyseg: alap.egyseg, egysegar: Number(ar) || 0, megjegyzes: alap.megjegyzes ?? '' });
  }
  for (const m of allapot.sajatMunkak) {
    t.set(m.kod, { kod: m.kod, tetel: m.tetel, egyseg: m.egyseg, egysegar: Number(m.egysegar) || 0, megjegyzes: m.megjegyzes ?? '' });
  }
  return t;
}

const MUNKA_EGYSEGEK = ['db', 'óra', 'fm', 'm²', 'kör', 'alkalom', 'kiállás', 'nap'];
const ANYAG_EGYSEGEK = ['db', 'fm', 'pár', 'csomag', 'szett', 'kg', 'tekercs', 'doboz'];

// Az "Egyéb munkák" sorai a Projekt lépésben. ertekek: a megtartandó mennyiségek (alapból a mostaniak).
// A saját tételek kártyánként: egyéb munkák, fűtés, szerelvények, gerinc és külső szerelés.
const SAJAT_SZAKASZOK = {
  egyeb: { lista: 'egyeb', uj: 'Új munka', szerk: 'Munka szerkesztése', pelda: 'Pl. Hőcserélő csere', ikon: 'kalapacs' },
  futes: { lista: 'futes-lista', uj: 'Új fűtési tétel', szerk: 'Fűtési tétel szerkesztése', pelda: 'Pl. Termosztát bekötése', ikon: 'radiator' },
  szerelvenyek: { lista: 'szerelvenyek', uj: 'Új szerelvény', szerk: 'Szerelvény szerkesztése', pelda: 'Pl. Bidé csaptelep', ikon: 'csavarkulcs' },
  gerinc: { lista: 'gerinc-lista', uj: 'Új tétel', szerk: 'Tétel szerkesztése', pelda: 'Pl. Vízóraakna bekötés', ikon: 'cso' },
  // csak anyaglista, munkadíj nélkül: a darabszám csak az anyaglistát szorozza, az ajánlaton nem lesz belőle munkadíj-sor
  anyagcsomag: { lista: 'anyagcsomag-lista', uj: 'Új anyagcsomag', szerk: 'Anyagcsomag szerkesztése', pelda: 'Pl. Fürdőszoba apróanyag', ikon: 'doboz', csakAnyag: true },
};
// Anyagcsomag-e a saját tétel (kód szerint): ezek nem kerülnek a munkadíjba.
const anyagcsomagKod = (kod) => SAJAT_SZAKASZOK[munkaSzakasz(allapot.sajatMunkak.find((m) => m.kod === kod))]?.csakAnyag === true;
const munkaSzakasz = (m) => (SAJAT_SZAKASZOK[m?.szakasz] ? m.szakasz : 'egyeb');

// A saját tételek sorai a kártyájuk végén (a beépített sorok után). ertekek: a megtartandó mennyiségek.
function egyebFelepit(ertekek = olvas().egyeb) {
  for (const [szakasz, sz] of Object.entries(SAJAT_SZAKASZOK)) {
    const lista = $(sz.lista);
    if (!lista) continue;
    const voltCsukva = lista.classList.contains('csukva');
    lista.querySelectorAll(':scope > label[data-munka], :scope > .egyeb-ures').forEach((el) => el.remove());
    const sorok = allapot.sajatMunkak.filter((m) => munkaSzakasz(m) === szakasz).map((m) => `
    <label data-munka="${m.kod}"><span>${escape(m.tetel)}<small class="munka-ar">${sz.csakAnyag ? `csak anyag · ${m.anyag?.length ?? 0} tétel`
      : `${ft.format(Number(m.egysegar) || 0)} Ft / ${escape(m.egyseg)}${m.anyag?.length ? ` · ${m.anyag.length} anyag` : ''}`}</small></span>
      <input type="number" min="0" step="any" name="egyeb.${m.kod}" value="${Number(ertekek?.[m.kod]) > 0 ? ertekek[m.kod] : ''}">
    </label>`).join('');
    if (sorok) lista.insertAdjacentHTML('beforeend', sorok);
    else if (szakasz === 'egyeb') lista.insertAdjacentHTML('beforeend', '<p class="muted egyeb-ures" style="margin:4px 0 0">Itt veheted fel a táblázatban nem szereplő munkákat (pl. hőcserélő csere) saját egységárral. Minden ajánlatnál használhatók.</p>');
    else if (sz.csakAnyag) lista.insertAdjacentHTML('beforeend', '<p class="muted egyeb-ures" style="margin:4px 0 0">Csak anyagot tartalmazó csomagok (pl. fürdőszoba apróanyag, radiátor-bekötő szett): a darabszámmal szorozva az anyaglistába kerülnek, munkadíj nélkül. Minden ajánlatnál használhatók.</p>');
    listaAllitas(sz.lista, voltCsukva);
  }
  leptetok();
  ikonozas();
  kitoltesJelolese();
  for (const sz of Object.values(SAJAT_SZAKASZOK)) {
    const lista = $(sz.lista);
    if (lista) listaAllitas(sz.lista, lista.classList.contains('csukva'));
  }
}

function ujMunkaKod(nev) {
  const alap = `sajat-${nev.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'munka'}`;
  let kod = alap;
  for (let i = 2; allapot.sajatMunkak.some((m) => m.kod === kod); i++) kod = `${alap}-${i}`;
  return kod;
}

// ---- Anyagsorok szerkesztése (egyéb munka és kiállás-csomag ablakában közös) ----

const anyagSor = (a = {}) => {
  const egysegek = ANYAG_EGYSEGEK.includes(a.egyseg ?? 'db') ? ANYAG_EGYSEGEK : [...ANYAG_EGYSEGEK, a.egyseg];
  return `<div class="anyag-sor">
      <input class="as-cikk" placeholder="Anyag megnevezése" aria-label="Anyag megnevezése" value="${escape(a.cikk ?? '')}">
      <input class="as-menny" type="number" min="0" step="any" aria-label="Mennyiség" value="${a.mennyiseg ?? 1}">
      <select class="as-egyseg" aria-label="Egység">${egysegek.map((e) => `<option${e === (a.egyseg ?? 'db') ? ' selected' : ''}>${escape(e)}</option>`).join('')}</select>
      <button type="button" class="kicsi button as-torles" aria-label="Anyag törlése">×</button>
    </div>`;
};

const anyagSzerkesztoHtml = (sorok) => `
      <div class="anyag-sorok">${sorok.map(anyagSor).join('')}</div>
      <div class="actions kicsi-gombok">
        <button type="button" class="kicsi button as-uj">+ Anyag</button>
        <label class="button kicsi fajl-gomb-kicsi" for="mu-pdf" data-ikon="feltolt">Anyag PDF-ből</label>
        <input type="file" id="mu-pdf" accept="application/pdf,.pdf" class="rejtett-fajl">
      </div>
      <p class="muted mu-pdf-uzenet" aria-live="polite"></p>`;

function anyagSorokOlvasasa(urlap) {
  return [...urlap.querySelectorAll('.anyag-sor')].map((sor) => ({
    cikk: sor.querySelector('.as-cikk').value.trim().replace(/\s+/g, ' '),
    mennyiseg: Number(sor.querySelector('.as-menny').value) || 0,
    egyseg: sor.querySelector('.as-egyseg').value,
  })).filter((a) => a.cikk && a.mennyiseg > 0);
}

// "+ Anyag", "×" és "Anyag PDF-ből" kezelése egy ablakban. Igaz, ha az eseményt kezelte.
function anyagSzerkesztoKattintas(ev, urlap) {
  if (ev.target.closest('.as-uj')) {
    urlap.querySelector('.anyag-sorok').insertAdjacentHTML('beforeend', anyagSor());
    urlap.querySelector('.anyag-sor:last-child .as-cikk').focus();
    return true;
  }
  if (ev.target.closest('.as-torles')) { ev.target.closest('.anyag-sor').remove(); return true; }
  return false;
}

function anyagPdfBekotes(urlap) {
  urlap.querySelector('#mu-pdf').addEventListener('change', async (ev) => {
    const fajl = ev.target.files?.[0];
    ev.target.value = '';
    if (!fajl) return;
    const uzenet = urlap.querySelector('.mu-pdf-uzenet');
    uzenet.textContent = `${fajl.name} beolvasása…`;
    try {
      const szoveg = await pdfSzoveg(fajl);
      const tetelek = anyagListaBeolvasas(szoveg);
      if (!tetelek.length) {
        uzenet.textContent = szoveg.trim()
          ? 'Nem találtam benne mennyiséggel megadott tételt (pl. „2 db”, „12 fm”).'
          : 'Ebben a PDF-ben nincs kiolvasható szöveg (valószínűleg szkennelt kép).';
        return;
      }
      const sorokEl = urlap.querySelector('.anyag-sorok');
      let uj = 0;
      for (const t of tetelek) {
        const egyseg = ANYAG_EGYSEGEK.includes(t.egyseg) ? t.egyseg : 'db';
        const meglevo = [...sorokEl.querySelectorAll('.anyag-sor')].find((sor) =>
          sor.querySelector('.as-cikk').value.trim().toLowerCase() === t.cikk.toLowerCase() && sor.querySelector('.as-egyseg').value === egyseg);
        if (meglevo) {
          const m = meglevo.querySelector('.as-menny');
          m.value = Math.round(((Number(m.value) || 0) + t.mennyiseg) * 1000) / 1000;
        } else {
          sorokEl.insertAdjacentHTML('beforeend', anyagSor({ ...t, egyseg }));
          uj += 1;
        }
      }
      uzenet.textContent = `${tetelek.length} tétel beolvasva (${uj} új sor). Nézd át, és ami nem kell, töröld az × gombbal.`;
    } catch (err) {
      uzenet.textContent = `A PDF nem olvasható be: ${err.message}`;
    }
  });
}

// ---- Munkadíj-tételek és gerinc szerkesztése ----

// A Projekt mezők és a munkadíj-táblázat kódjai.
const MEZO_KOD = {
  radiatorKiallas: 'radiator_kiallas', radiatorFelszereles: 'radiator_felszereles', padlofutesKor: 'padlofutes_kor',
  kulsoVizFm: 'kulso_viz', kulsoSzennyvizFm: 'kulso_szennyviz',
};
function mezoKod(nev) {
  if (nev.startsWith('szerelvenyek.')) return nev.split('.')[1];
  if (nev.startsWith('extra.')) return nev.slice('extra.'.length);
  if (nev === 'hotermelo') return HOTERMELOK[form.elements.hotermelo.value] ?? null;
  return MEZO_KOD[nev] ?? null;
}

// ---- Beépített tételek eltávolítása a listából (visszaállítható) ----

async function tetelElrejtese(mezo, nev) {
  const v = await kerdes({
    cim: 'Törlés a listából',
    szoveg: `A(z) „${nev}” nem jelenik meg többé a listában (minden további ajánlatnál). A kártya alján az „Eltávolított tételek” gombbal bármikor visszaállítható.`,
    gombok: [{ felirat: 'Törlés', ertek: 'igen', stilus: 'veszelyes' }, { felirat: 'Vissza', ertek: 'vissza', stilus: 'masodlagos' }],
  });
  if (v !== 'igen') return false;
  const el = form.elements[mezo];
  if (el && Number(el.value) > 0) el.value = '';
  if (!allapot.rejtett.includes(mezo)) allapot.rejtett.push(mezo);
  ment(REJTETT_KULCS, allapot.rejtett);
  frissit();
  return true;
}

// A rejtett tételek sorai eltűnnek (így a csempék közül is), és kártyánként
// megjelenik az „Eltávolított tételek (n)” gomb a visszaállításhoz.
function rejtettAlkalmaz() {
  for (const label of form.querySelectorAll('.mezolista > label')) {
    const el = label.querySelector('input, select');
    // Ha egy (pl. régebbi) ajánlatban mégis van mennyisége, látszik, hogy ne számoljon láthatatlanul.
    label.hidden = Boolean(el?.name && allapot.rejtett.includes(el.name) && !(Number(el.value) > 0));
  }
  for (const kartya of form.querySelectorAll('.kartya')) {
    const rejtettek = [...kartya.querySelectorAll('.mezolista > label[hidden]')];
    let gomb = kartya.querySelector('.rejtett-gomb');
    if (!rejtettek.length) { gomb?.remove(); continue; }
    if (!gomb) {
      gomb = document.createElement('button');
      gomb.type = 'button';
      gomb.className = 'kicsi button rejtett-gomb';
      (kartya.querySelector('.actions') ?? kartya).append(gomb);
    }
    gomb.textContent = `Eltávolított tételek (${rejtettek.length})`;
  }
}

function rejtettVisszaallitas(kartya) {
  const sorok = [...kartya.querySelectorAll('.mezolista > label[hidden]')].map((l) => {
    const nevEl = l.querySelector('.mezo-nev')?.cloneNode(true);
    nevEl?.querySelector('small')?.remove();
    return { mezo: l.querySelector('input, select').name, nev: (nevEl?.textContent ?? '').trim() };
  });
  szerkesztoAblak({
    cim: 'Eltávolított tételek',
    leiras: 'Pipáld be, amelyiket vissza szeretnéd tenni a listába.',
    torzs: `<div class="rejtett-lista">${sorok.map((r) => `<label class="check"><input type="checkbox" name="vissza" value="${escape(r.mezo)}"><span>${escape(r.nev)}</span></label>`).join('')}</div>`,
    mentes: (urlap) => {
      const vissza = [...urlap.querySelectorAll('[name="vissza"]:checked')].map((x) => x.value);
      allapot.rejtett = allapot.rejtett.filter((m) => !vissza.includes(m));
      ment(REJTETT_KULCS, allapot.rejtett);
      return true;
    },
  });
}

// Egy szerkesztőablak váza (cím, magyarázat, mezők, Mentés / Visszaállítás / Mégse).
// mentes(urlap) és visszaallitas() a gombokhoz; a mezők HTML-je a torzs.
function szerkesztoAblak({ cim, leiras, torzs, modositott, mentes, visszaallitas, torles, elrejtes }) {
  const hatter = document.createElement('div');
  hatter.className = 'parbeszed-hatter';
  hatter.innerHTML = `<form class="parbeszed munka-urlap" role="dialog" aria-modal="true" aria-labelledby="sz-cim">
    <h2 id="sz-cim">${escape(cim)}</h2>
    ${leiras ? `<p class="muted" style="margin:0">${escape(leiras)}</p>` : ''}
    ${torzs}
    <div class="parbeszed-gombok">
      <button type="submit">Mentés</button>
      ${modositott ? '<button type="button" class="button ks-alap">Eredeti visszaállítása</button>' : ''}
      ${torles ? `<button type="button" class="veszelyes sz-torles">${escape(torles.felirat)}</button>` : ''}
      ${elrejtes ? '<button type="button" class="veszelyes sz-elrejt">Törlés a listából</button>' : ''}
      <button type="button" class="button mu-megse">Mégse</button>
    </div>
  </form>`;
  const urlap = hatter.querySelector('form');
  const zar = () => { hatter.remove(); document.removeEventListener('keydown', esc); };
  const esc = (ev) => { if (ev.key === 'Escape') zar(); };
  document.addEventListener('keydown', esc);
  const utana = () => { zar(); cimkekFrissitese(); frissit(); megjelenitPlusz(); megjelenitArTabla(true); };
  hatter.addEventListener('click', async (ev) => {
    if (!elrejtes || !ev.target.closest('.sz-elrejt')) return;
    hatter.hidden = true;
    if (await tetelElrejtese(elrejtes.mezo, elrejtes.nev)) zar();
    else hatter.hidden = false;
  });
  hatter.addEventListener('click', async (ev) => {
    if (!torles || !ev.target.closest('.sz-torles')) return;
    hatter.hidden = true;
    const v = await kerdes({
      cim: torles.felirat, szoveg: torles.kerdes,
      gombok: [{ felirat: 'Törlés', ertek: 'igen', stilus: 'veszelyes' }, { felirat: 'Vissza', ertek: 'vissza', stilus: 'masodlagos' }],
    });
    if (v !== 'igen') { hatter.hidden = false; return; }
    torles.vegrehajt();
    utana();
  });
  hatter.addEventListener('click', async (ev) => {
    if (ev.target === hatter || ev.target.closest('.mu-megse')) { zar(); return; }
    if (anyagSzerkesztoKattintas(ev, urlap)) return;
    if (ev.target.closest('.ks-alap')) {
      hatter.hidden = true;
      const v = await kerdes({
        cim: 'Eredeti visszaállítása',
        szoveg: 'A módosításaid törlődnek, és az alkalmazás eredeti beállítása érvényes újra.',
        gombok: [{ felirat: 'Visszaállítás', ertek: 'igen', stilus: 'veszelyes' }, { felirat: 'Vissza', ertek: 'vissza', stilus: 'masodlagos' }],
      });
      if (v !== 'igen') { hatter.hidden = false; return; }
      visszaallitas();
      utana();
    }
  });
  urlap.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (mentes(urlap) === false) return;
    utana();
  });
  // a mentéskor jelzett hiba (setCustomValidity) a mező javításakor törlődjön, különben a böngésző nem engedi újra menteni
  urlap.addEventListener('input', (ev) => ev.target.setCustomValidity?.(''));
  if (urlap.querySelector('#mu-pdf')) anyagPdfBekotes(urlap);
  document.body.append(hatter);
  ikonozas();
  urlap.querySelector('input, button')?.focus();
}

// Egy munkadíj-tétel (szerelvény, fűtés, külső szerelés) módosítása: név, ár, megjegyzés, anyag.
function tetelSzerkeszto(kod) {
  const alap = allapot.tabla.get(kod);
  if (!alap) return;
  const f = allapot.munkadijFelulirasok[kod] ?? {};
  const most = munkadijTabla().get(kod);
  const mezoNev = [...form.elements].find((el) => el.name && el.type === 'number' && mezoKod(el.name) === kod)?.name;
  szerkesztoAblak({
    elrejtes: mezoNev ? { mezo: mezoNev, nev: most?.tetel ?? alap.tetel } : null,
    cim: alap.tetel,
    leiras: 'A változás minden további ajánlatra érvényes ezen az eszközön.',
    modositott: Boolean(allapot.munkadijFelulirasok[kod]),
    torzs: `
      <label class="mezo"><span>Megnevezés az ajánlaton</span><input name="tetel" required value="${escape(most.tetel)}"></label>
      <div class="ketoszlop">
        <label class="mezo"><span>Egységár (Ft)</span><input name="egysegar" type="number" min="0" step="any" inputmode="numeric" required value="${most.egysegar}"></label>
        <label class="mezo"><span>Egység</span><input value="${escape(alap.egyseg)}" disabled></label>
      </div>
      <label class="mezo"><span>Megjegyzés az ajánlaton</span><input name="megjegyzes" value="${escape(most.megjegyzes ?? '')}"></label>
      <div class="mezo"><span>Anyag ehhez a tételhez (nem kötelező) – 1 ${escape(alap.egyseg)}-ra számolva</span>${anyagSzerkesztoHtml(f.anyag ?? [])}</div>`,
    mentes: (urlap) => {
      const e = urlap.elements;
      const uj = {
        tetel: e.tetel.value.trim().replace(/\s+/g, ' '),
        egysegar: Number(e.egysegar.value),
        megjegyzes: e.megjegyzes.value.trim(),
        anyag: anyagSorokOlvasasa(urlap),
      };
      if (!uj.tetel || !(uj.egysegar >= 0)) return false;
      const valtozatlan = uj.tetel === alap.tetel && uj.egysegar === alap.egysegar && uj.megjegyzes === (alap.megjegyzes ?? '') && !uj.anyag.length;
      if (valtozatlan) delete allapot.munkadijFelulirasok[kod];
      else allapot.munkadijFelulirasok[kod] = uj;
      ment(MUNKADIJ_FELULIR_KULCS, allapot.munkadijFelulirasok);
      return true;
    },
    visszaallitas: () => {
      delete allapot.munkadijFelulirasok[kod];
      ment(MUNKADIJ_FELULIR_KULCS, allapot.munkadijFelulirasok);
    },
  });
}

// A gerinc anyaga 1 folyóméterre (alapból a cső és a csőhéj).
function gerincSzerkeszto(atmero) {
  szerkesztoAblak({
    elrejtes: { mezo: `gerinc.${atmero}`, nev: `Gerinc, ${atmero}-${atmero === '20' ? 'as' : 'os'} cső` },
    cim: `Gerinc, ${atmero}-${atmero === '20' ? 'as' : 'os'} cső – anyag`,
    leiras: '1 folyóméter gerincre számolva. A változás minden további ajánlatra érvényes ezen az eszközön.',
    modositott: Boolean(allapot.gerincAnyag[atmero]),
    torzs: `<div class="mezo">${anyagSzerkesztoHtml(allapot.gerincAnyag[atmero] ?? gerincAlapAnyag(atmero))}</div>`,
    mentes: (urlap) => {
      const uj = anyagSorokOlvasasa(urlap);
      if (azonosCsomag(uj, gerincAlapAnyag(atmero))) delete allapot.gerincAnyag[atmero];
      else allapot.gerincAnyag[atmero] = uj;
      ment(GERINC_ANYAG_KULCS, allapot.gerincAnyag);
      return true;
    },
    visszaallitas: () => {
      delete allapot.gerincAnyag[atmero];
      ment(GERINC_ANYAG_KULCS, allapot.gerincAnyag);
    },
  });
}


// A szerelvények feliratai a (módosított) munkadíj-táblázat szerint.
function cimkekFrissitese() {
  const t = munkadijTabla();
  for (const kod of SZERELVENY_KODOK) {
    const el = form.elements[`szerelvenyek.${kod}`]?.closest('label')?.querySelector('.mezo-nev');
    if (el && t.get(kod)) el.textContent = t.get(kod).tetel;
  }
  // A bővített árlista tételei a (módosított) táblázat szerint.
  for (const kod of extraKodok()) {
    const el = form.elements[`extra.${kod}`]?.closest('label')?.querySelector('.mezo-nev');
    if (el && t.get(kod)) el.textContent = t.get(kod).tetel;
  }
  // A fűtés és a külső szerelés sorai: az eredeti felirat, vagy ha átnevezted, az új név.
  for (const [mezo, kod] of Object.entries(MEZO_KOD)) {
    const el = form.elements[mezo]?.closest('label')?.querySelector('.mezo-nev');
    if (!el) continue;
    el.dataset.eredeti ??= el.textContent;
    el.textContent = allapot.munkadijFelulirasok[kod]?.tetel || el.dataset.eredeti;
  }
}

// A módosított sorok ceruzája kiemelve.
function modositottJeloles() {
  for (const label of form.querySelectorAll('.mezolista > label')) {
    const el = label.querySelector('input, select');
    if (!el) continue;
    let mod = false;
    if (el.name.startsWith('kiallasok.')) {
      const nev = osszesKiallas().find((t) => `kiallasok.${t.kod}` === el.name)?.nev;
      const kod = el.name.split('.')[1];
      const beepitett = KIALLAS_TIPUSOK.some((t) => t.kod === kod);
      mod = beepitett && (Boolean(allapot.konyvtarFelulirasok[nev]) || allapot.bovitesek.some((b) => b.kiallas === nev)
        || Boolean(allapot.kiallasNevek[kod]) || allapot.kiallasArak[kod] !== undefined);
    } else if (el.name.startsWith('gerinc.')) {
      mod = Boolean(allapot.gerincAnyag[el.name.split('.')[1]]);
    } else if (!el.name.startsWith('egyeb.')) {
      const kod = mezoKod(el.name);
      mod = Boolean(kod && allapot.munkadijFelulirasok[kod]);
    }
    label.classList.toggle('modositott', mod);
  }
}

// Saját (új) kiállás felvétele vagy szerkesztése: név és anyagcsomag (egy kiállásra).
// minta: duplikáláskor az előtöltött { nev, ar, csomag }.
function sajatKiallasSzerkeszto(kod = null, minta = null) {
  const k = allapot.sajatKiallasok.find((x) => x.kod === kod);
  const regiNev = k?.nev ?? '';
  szerkesztoAblak({
    cim: k ? 'Kiállás szerkesztése' : minta ? 'Kiállás duplikálása' : 'Új kiállás',
    leiras: minta ? 'Új, külön kiállás lesz a másolt munkadíjjal és anyagcsomaggal – nevezd át, és módosítsd, amit kell. Az eredeti nem változik.'
      : 'Utána ugyanúgy használható, mint a többi kiállás; minden kiállás után vízszerelés alapszerelés jár.',
    torzs: `
      <label class="mezo"><span>Megnevezés</span><input name="nev" required placeholder="Pl. Bidé, Piszoár, Mosogatógép" value="${escape(regiNev || minta?.nev || '')}"></label>
      ${kiallasArMezo(kod, minta?.ar ?? null)}
      <div class="mezo"><span>Anyagcsomag – egy kiállásra számolva</span>${anyagSzerkesztoHtml(k ? allapot.konyvtar.get(regiNev) ?? [] : minta?.csomag ?? [])}</div>
      ${k ? KIALLAS_DUPLA_GOMB : ''}`,
    mentes: (urlap) => {
      const nev = urlap.elements.nev.value.trim().replace(/\s+/g, ' ');
      if (!nev) return false;
      if (osszesKiallas().some((t) => t.kod !== kod && (t.nev.toLowerCase() === nev.toLowerCase() || kiallasCimke(t.nev).toLowerCase() === nev.toLowerCase()))) {
        urlap.elements.nev.setCustomValidity('Már van ilyen nevű kiállás.');
        urlap.elements.nev.reportValidity();
        urlap.elements.nev.addEventListener('input', () => urlap.elements.nev.setCustomValidity(''), { once: true });
        return false;
      }
      const ertekek = olvas().kiallasok;
      if (k) {
        kiallasArMentese(urlap, kod);
        if (regiNev !== nev) delete allapot.konyvtarFelulirasok[regiNev];
        k.nev = nev;
      } else {
        let uj = `sajat-k-${nev.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'kiallas'}`;
        for (let i = 2; osszesKiallas().some((t) => t.kod === uj); i++) uj = uj.replace(/-\d+$/, '') + `-${i}`;
        allapot.sajatKiallasok.push({ kod: uj, nev });
        kiallasArMentese(urlap, uj);
      }
      allapot.konyvtarFelulirasok[nev] = anyagSorokOlvasasa(urlap);
      ment(SAJAT_KIALLAS_KULCS, allapot.sajatKiallasok);
      konyvtarFrissites();
      kiallasFelepit(ertekek);
      listaAllitas('kiallasok', false);
      return true;
    },
    torles: k ? {
      felirat: 'Kiállás törlése',
      kerdes: `Törlöd a(z) „${regiNev}” kiállást? A már elmentett ajánlatokban a mentett összegük megmarad.`,
      vegrehajt: () => {
        const ertekek = olvas().kiallasok;
        allapot.sajatKiallasok = allapot.sajatKiallasok.filter((x) => x.kod !== kod);
        delete allapot.kiallasArak[kod];
        ment(KIALLAS_AR_KULCS, allapot.kiallasArak);
        delete allapot.konyvtarFelulirasok[regiNev];
        ment(SAJAT_KIALLAS_KULCS, allapot.sajatKiallasok);
        konyvtarFrissites();
        delete ertekek[kod];
        kiallasFelepit(ertekek);
      },
    } : null,
  });
}

// Két anyaglista azonos-e (név, mennyiség, egység; sorrendtől függetlenül).
function azonosCsomag(a = [], b = []) {
  const kulcs = (l) => l.map((t) => `${String(t.cikk).trim()}|${Number(t.mennyiseg)}|${t.egyseg}`).sort().join('\n');
  return kulcs(a) === kulcs(b);
}

// A beépített kiállás eredeti csomagja (az alkalmazás könyvtára szerint).
const eredetiCsomag = (nev) => allapot.alapKonyvtar.get(nev) ?? [];

// A változtatás nélkül elmentett (az eredetivel azonos) felülírások törlése, hogy ne jelölje módosítottnak.
function feleslegesFelulirasokTorlese() {
  let valtozott = false;
  for (const t of KIALLAS_TIPUSOK) {
    const f = allapot.konyvtarFelulirasok[t.nev];
    if (f && azonosCsomag(f, eredetiCsomag(t.nev))) { delete allapot.konyvtarFelulirasok[t.nev]; valtozott = true; }
  }
  for (const atmero of Object.keys(allapot.gerincAnyag)) {
    if (azonosCsomag(allapot.gerincAnyag[atmero], gerincAlapAnyag(atmero))) { delete allapot.gerincAnyag[atmero]; valtozott = true; }
  }
  if (valtozott) { ment(KONYVTAR_FELULIR_KULCS, allapot.konyvtarFelulirasok); ment(GERINC_ANYAG_KULCS, allapot.gerincAnyag); }
  return valtozott;
}

// A kiállás munkadíja (Ft / kiállás): a saját ár, vagy a vízszerelés alapszerelés ára.
const alapszerelesAr = () => {
  const f = allapot.munkadijFelulirasok.viz_alapszereles;
  return Number.isFinite(Number(f?.egysegar)) && f?.egysegar !== '' && f ? Number(f.egysegar) : allapot.tabla.get('viz_alapszereles')?.egysegar ?? 0;
};
const kiallasAr = (kod) => allapot.kiallasArak[kod] ?? alapszerelesAr();
const kiallasArMezo = (kod, ertek = null) => `<label class="mezo"><span>Munkadíj (Ft / kiállás) – alapból ${ft.format(alapszerelesAr())} Ft</span>
  <input name="ar" type="number" min="0" step="any" inputmode="numeric" required value="${ertek ?? (kod ? kiallasAr(kod) : alapszerelesAr())}"></label>`;
// Duplikálás: az ablakban éppen látható név, munkadíj és anyagcsomag egy új saját kiállásba („… (másolat)”); az eredeti nem változik.
const KIALLAS_DUPLA_GOMB = '<button type="button" class="button ks-duplikal">Duplikálás</button>';
document.addEventListener('click', (ev) => {
  const g = ev.target.closest('.parbeszed .ks-duplikal');
  if (!g) return;
  const urlap = g.closest('form');
  const alap = urlap.elements.nev.value.trim().replace(/\s+/g, ' ') || 'Kiállás';
  const foglalt = (n) => osszesKiallas().some((t) => t.nev.toLowerCase() === n.toLowerCase() || kiallasCimke(t.nev).toLowerCase() === n.toLowerCase());
  let nev = `${alap} (másolat)`;
  for (let i = 2; foglalt(nev); i++) nev = `${alap} (másolat ${i})`;
  const ar = Number(urlap.elements.ar?.value);
  const minta = { nev, ar: ar >= 0 ? ar : null, csomag: anyagSorokOlvasasa(urlap) };
  urlap.querySelector('.mu-megse')?.click(); // az eredeti ablak mentés nélkül bezárul
  sajatKiallasSzerkeszto(null, minta);
});
function kiallasArMentese(urlap, kod) {
  const ar = Number(urlap.elements.ar.value);
  if (!(ar >= 0) || ar === alapszerelesAr()) delete allapot.kiallasArak[kod];
  else allapot.kiallasArak[kod] = ar;
  ment(KIALLAS_AR_KULCS, allapot.kiallasArak);
}

// Egy kiállás anyagcsomagjának szerkesztése (pl. WC-tartály). Minden további ajánlatra érvényes.
function kiallasSzerkeszto(nev) {
  const sorok = allapot.konyvtar.get(nev) ?? [];
  const kod = KIALLAS_TIPUSOK.find((t) => t.nev === nev)?.kod;
  const felulirt = Boolean(allapot.konyvtarFelulirasok[nev] && !azonosCsomag(allapot.konyvtarFelulirasok[nev], eredetiCsomag(nev)))
    || allapot.bovitesek.some((b) => b.kiallas === nev) || Boolean(allapot.kiallasNevek[kod]) || allapot.kiallasArak[kod] !== undefined;
  const hatter = document.createElement('div');
  hatter.className = 'parbeszed-hatter';
  hatter.innerHTML = `<form class="parbeszed munka-urlap" role="dialog" aria-modal="true" aria-labelledby="ks-cim">
    <h2 id="ks-cim">Kiállás szerkesztése</h2>
    <p class="muted" style="margin:0">A változás minden további ajánlatra érvényes ezen az eszközön${
      felulirt ? '; ez a kiállás már módosítva van' : ''}.</p>
    <label class="mezo"><span>Megnevezés</span><input name="nev" required value="${escape(kiallasCimke(nev))}"></label>
    ${kiallasArMezo(kod)}
    <div class="mezo"><span>Anyagcsomag – egy kiállásra számolva</span>${anyagSzerkesztoHtml(sorok)}</div>
    <div class="parbeszed-gombok">
      <button type="submit">Mentés</button>
      ${KIALLAS_DUPLA_GOMB}
      ${felulirt ? '<button type="button" class="button ks-alap">Eredeti visszaállítása</button>' : ''}
      <button type="button" class="veszelyes ks-elrejt">Törlés a listából</button>
      <button type="button" class="button mu-megse">Mégse</button>
    </div>
  </form>`;
  const urlap = hatter.querySelector('form');
  const zar = () => { hatter.remove(); document.removeEventListener('keydown', esc); };
  const esc = (ev) => { if (ev.key === 'Escape') zar(); };
  document.addEventListener('keydown', esc);
  hatter.addEventListener('click', async (ev) => {
    if (!ev.target.closest('.ks-elrejt')) return;
    hatter.hidden = true;
    if (await tetelElrejtese(`kiallasok.${kod}`, kiallasCimke(nev))) zar();
    else hatter.hidden = false;
  });
  const kesz = () => {
    konyvtarFrissites();
    ment(KIALLAS_NEV_KULCS, allapot.kiallasNevek);
    zar();
    kiallasFelepit();
    frissit();
    megjelenitPlusz();
    megjelenitArTabla(true);
  };
  hatter.addEventListener('click', async (ev) => {
    if (ev.target === hatter || ev.target.closest('.mu-megse')) { zar(); return; }
    if (anyagSzerkesztoKattintas(ev, urlap)) return;
    if (ev.target.closest('.ks-alap')) {
      hatter.hidden = true;
      const v = await kerdes({
        cim: 'Eredeti visszaállítása',
        szoveg: `A(z) ${kiallasCimke(nev)} neve, munkadíja és anyagcsomagja visszaáll az alkalmazás eredetijére; a módosításaid törlődnek.`,
        gombok: [{ felirat: 'Visszaállítás', ertek: 'igen', stilus: 'veszelyes' }, { felirat: 'Vissza', ertek: 'vissza', stilus: 'masodlagos' }],
      });
      if (v !== 'igen') { hatter.hidden = false; return; }
      delete allapot.konyvtarFelulirasok[nev];
      delete allapot.kiallasNevek[kod];
      delete allapot.kiallasArak[kod];
      ment(KIALLAS_AR_KULCS, allapot.kiallasArak);
      allapot.bovitesek = allapot.bovitesek.filter((b) => b.kiallas !== nev);
      kesz();
    }
  });
  urlap.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const ujNev = urlap.elements.nev.value.trim().replace(/\s+/g, ' ');
    if (!ujNev) return;
    if (osszesKiallas().some((t) => t.nev !== nev && kiallasCimke(t.nev).toLowerCase() === ujNev.toLowerCase())) {
      urlap.elements.nev.setCustomValidity('Már van ilyen nevű kiállás.');
      urlap.elements.nev.reportValidity();
      urlap.elements.nev.addEventListener('input', () => urlap.elements.nev.setCustomValidity(''), { once: true });
      return;
    }
    if (ujNev === nev) delete allapot.kiallasNevek[kod];
    else allapot.kiallasNevek[kod] = ujNev;
    kiallasArMentese(urlap, kod);
    const ujCsomag = anyagSorokOlvasasa(urlap);
    if (azonosCsomag(ujCsomag, allapot.konyvtar.get(nev) ?? [])) {
      // a csomag nem változott: a meglévő állapot marad (nem lesz belőle "módosított")
    } else if (azonosCsomag(ujCsomag, eredetiCsomag(nev))) {
      delete allapot.konyvtarFelulirasok[nev];
      allapot.bovitesek = allapot.bovitesek.filter((b) => b.kiallas !== nev);
    } else {
      allapot.konyvtarFelulirasok[nev] = ujCsomag;
      // a korábbi "Könyvtárba…" bővítések ennél a kiállásnál már a csomag részei
      allapot.bovitesek = allapot.bovitesek.filter((b) => b.kiallas !== nev);
    }
    kesz();
  });
  anyagPdfBekotes(urlap);
  document.body.append(hatter);
  ikonozas();
  urlap.querySelector('.as-cikk, button')?.focus();
}

// Szerkesztőablak egy egyéb munkához (új vagy meglévő).
function munkaSzerkeszto(kod = null, ujSzakasz = 'egyeb') {
  const m = allapot.sajatMunkak.find((x) => x.kod === kod) ?? { tetel: '', egyseg: 'db', egysegar: '', megjegyzes: '', anyag: [], szakasz: ujSzakasz };
  const sz = SAJAT_SZAKASZOK[munkaSzakasz(m)];
  const csak = sz.csakAnyag === true;
  const hatter = document.createElement('div');
  hatter.className = 'parbeszed-hatter';
  hatter.innerHTML = `<form class="parbeszed munka-urlap" role="dialog" aria-modal="true" aria-labelledby="mu-cim">
    <h2 id="mu-cim">${kod ? sz.szerk : sz.uj}</h2>
    ${csak ? '<p class="muted" style="margin:0">Csak anyaglista, munkadíj nélkül: a Projektben megadott darabszámmal szorozva kerül az anyaglistába.</p>' : ''}
    <label class="mezo"><span>Megnevezés</span><input name="tetel" required placeholder="${escape(sz.pelda)}" value="${escape(m.tetel)}"></label>
    ${csak ? `<input type="hidden" name="egysegar" value="0"><input type="hidden" name="egyseg" value="db"><input type="hidden" name="megjegyzes" value="">
    <div class="mezo"><span>Anyaglista – egy csomagra számolva</span>${anyagSzerkesztoHtml(m.anyag ?? [])}</div>` : `<div class="ketoszlop">
      <label class="mezo"><span>Egységár (Ft)</span><input name="egysegar" type="number" min="0" step="any" required inputmode="numeric" value="${m.egysegar}"></label>
      <label class="mezo"><span>Egység</span><select name="egyseg">${MUNKA_EGYSEGEK.map((e) => `<option${e === m.egyseg ? ' selected' : ''}>${e}</option>`).join('')}</select></label>
    </div>
    <label class="mezo"><span>Megjegyzés az ajánlaton (nem kötelező)</span><input name="megjegyzes" placeholder="Pl. a régi hőcserélő elszállításával" value="${escape(m.megjegyzes ?? '')}"></label>
    <div class="mezo"><span>Anyag ehhez a munkához (nem kötelező) – egy munkára számolva</span>${anyagSzerkesztoHtml(m.anyag ?? [])}
    </div>`}
    <div class="parbeszed-gombok">
      <button type="submit">Mentés</button>
      ${kod ? `<button type="button" class="veszelyes mu-torles">${csak ? 'Anyagcsomag törlése' : 'Munka törlése'}</button>` : ''}
      <button type="button" class="button mu-megse">Mégse</button>
    </div>
  </form>`;
  const urlap = hatter.querySelector('form');
  const zar = () => { hatter.remove(); document.removeEventListener('keydown', esc); };
  const esc = (ev) => { if (ev.key === 'Escape') zar(); };
  document.addEventListener('keydown', esc);
  hatter.addEventListener('click', async (ev) => {
    if (ev.target === hatter || ev.target.closest('.mu-megse')) { zar(); return; }
    if (anyagSzerkesztoKattintas(ev, urlap)) return;
    if (ev.target.closest('.mu-torles')) {
      hatter.hidden = true;
      const v = await kerdes({
        cim: csak ? 'Anyagcsomag törlése' : 'Munka törlése',
        szoveg: csak ? `Törlöd a(z) „${m.tetel}” anyagcsomagot? A már elmentett ajánlatok anyaglistája megmarad.`
          : `Törlöd a(z) „${m.tetel}” munkát? A már elmentett ajánlatokban a mentett összegük megmarad.`,
        gombok: [{ felirat: 'Törlés', ertek: 'torles', stilus: 'veszelyes' }, { felirat: 'Vissza', ertek: 'vissza', stilus: 'masodlagos' }],
      });
      if (v !== 'torles') { hatter.hidden = false; return; }
      allapot.sajatMunkak = allapot.sajatMunkak.filter((x) => x.kod !== kod);
      ment(SAJAT_MUNKA_KULCS, allapot.sajatMunkak);
      zar();
      egyebFelepit();
      frissit();
    }
  });
  urlap.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = urlap.elements;
    const tetel = f.tetel.value.trim().replace(/\s+/g, ' ');
    const egysegar = Number(f.egysegar.value);
    if (!tetel || !(egysegar >= 0)) return;
    const anyag = anyagSorokOlvasasa(urlap);
    const adat = { tetel, egyseg: f.egyseg.value, egysegar, megjegyzes: f.megjegyzes.value.trim(), anyag };
    const ertekek = olvas().egyeb;
    if (kod) Object.assign(allapot.sajatMunkak.find((x) => x.kod === kod), adat);
    else allapot.sajatMunkak.push({ kod: ujMunkaKod(tetel), szakasz: munkaSzakasz(m), ...adat });
    ment(SAJAT_MUNKA_KULCS, allapot.sajatMunkak);
    zar();
    egyebFelepit(ertekek);
    listaAllitas(sz.lista, false); // az új/szerkesztett tétel látszódjon
    frissit();
  });
  anyagPdfBekotes(urlap);
  document.body.append(hatter);
  ikonozas();
  urlap.elements.tetel.focus();
}

// ---- Projekt űrlap ----

function szamMezo(nev, cimke) {
  return `<label><span>${escape(cimke)}</span><input type="number" min="0" name="${nev}"></label>`;
}

// Az összes kiállástípus: az alkalmazás kilenc típusa és a felületen felvettek.
const osszesKiallas = () => [...KIALLAS_TIPUSOK, ...allapot.sajatKiallasok];
// A kiállás neve a felületen (a beépítettek átnevezhetők; a csomagjuk az eredeti néven marad).
const kiallasCimke = (nev) => {
  const t = KIALLAS_TIPUSOK.find((x) => x.nev === nev);
  return (t && allapot.kiallasNevek[t.kod]) || nev;
};

// A kiállás-sorok (a saját kiállásokkal). ertekek: a megtartandó mennyiségek.
function kiallasFelepit(ertekek = olvas().kiallasok) {
  const voltCsukva = $('kiallasok').classList.contains('csukva');
  $('kiallasok').innerHTML = osszesKiallas().map((t) => `<label data-kiallas="${escape(t.nev)}"${KIALLAS_TIPUSOK.includes(t) ? '' : ` data-sajat="${t.kod}"`}>
    <span>${escape(kiallasCimke(t.nev))}${allapot.kiallasArak[t.kod] !== undefined
      ? `<small class="munka-ar">${ft.format(allapot.kiallasArak[t.kod])} Ft / kiállás</small>` : ''}</span>
    <input type="number" min="0" name="kiallasok.${t.kod}" value="${Number(ertekek?.[t.kod]) > 0 ? ertekek[t.kod] : ''}">
  </label>`).join('');
  leptetok();
  ikonozas();
  kitoltesJelolese();
  listaAllitas('kiallasok', voltCsukva);
}

function felepit() {
  kiallasFelepit({});
  $('szerelvenyek').innerHTML = SZERELVENY_KODOK
    .map((kod) => szamMezo(`szerelvenyek.${kod}`, allapot.tabla.get(kod).tetel)).join('');
  extraFelepit();
  leptetok();
  ikonozas();
}

// ---- A bővített árlista és a B2B árlista tételei (extra.<kód>) ----
// A munkadíj-táblázat kategóriája szerint a megfelelő kártya listájába kerülnek; a régi, beépített tételeknek
// (szerelvények, fűtés, gerinc, hőtermelő…) saját mezőjük van, azok itt kimaradnak.
const EXTRA_LISTA = { viz: 'viz-lista', futes: 'futes-lista', szerelveny: 'szerelvenyek', gerinc: 'gerinc-lista', altalanos: 'altalanos-lista', b2b: 'b2b-lista' };
const EXTRA_IKON = { viz: 'csepp', futes: 'radiator', szerelveny: 'csaptelep', gerinc: 'cso', altalanos: 'cimke', b2b: 'aktataska' };
const TORT_EGYSEGEK = new Set(['fm', 'm2', 'm²', 'km', 'óra']); // ezeknél a mennyiség a csempén írható be (fél egységenként)
const beepitettTetel = (kod) => SZERELVENY_KODOK.includes(kod) || Object.values(MEZO_KOD).includes(kod) || Object.values(HOTERMELOK).includes(kod)
  || ['viz_alapszereles', 'felar_vegyes_kor', 'puffer'].includes(kod);
const extraKodok = () => [...allapot.tabla.values()].filter((t) => EXTRA_LISTA[t.kategoria] && !beepitettTetel(t.kod)).map((t) => t.kod);
function extraFelepit() {
  for (const kod of extraKodok()) {
    const t = allapot.tabla.get(kod);
    const lista = $(EXTRA_LISTA[t.kategoria]);
    if (!lista || form.elements[`extra.${kod}`]) continue;
    lista.insertAdjacentHTML('beforeend', `<label data-extra="${escape(kod)}" data-egyseg="${escape(t.egyseg === 'm2' ? 'm²' : t.egyseg)}"><span>${escape(t.tetel)}</span><input type="number" min="0" ${TORT_EGYSEGEK.has(t.egyseg) ? 'step="0.5" inputmode="decimal"' : ''} name="extra.${escape(kod)}"></label>`);
  }
}

// Piktogramok: minden mezősor elé a tárgy ikonja, a kártyafejlécekbe és a gombokba
// a data-ikon szerinti ikon.
function ikonozas() {
  for (const label of form.querySelectorAll('.mezolista label')) {
    if (label.querySelector('.mezo-ikon')) continue;
    const mezo = label.querySelector('input, select');
    const nev = label.querySelector(':scope > span:not(.lepteto)');
    nev?.classList.add('mezo-nev');
    const sajatIkon = Object.values(SAJAT_SZAKASZOK).find((sz) => sz.lista === label.parentElement?.id)?.ikon ?? 'kalapacs';
    const extraIk = mezo?.name?.startsWith('extra.') ? EXTRA_IKON[allapot.tabla.get(mezo.name.slice(6))?.kategoria] : null;
    const ik = MEZO_IKON[mezo?.name] ?? extraIk ?? (mezo?.name?.startsWith('egyeb.') ? sajatIkon : mezo?.name?.startsWith('kiallasok.') ? 'csaptelep' : null);
    if (ik) label.insertAdjacentHTML('afterbegin', `<span class="mezo-ikon">${ikon(ik)}</span>`);
  }
  for (const el of document.querySelectorAll('[data-ikon]')) {
    if (el.querySelector(':scope > .ikon, :scope > .fej-ikon')) continue;
    const svg = ikon(el.dataset.ikon);
    el.insertAdjacentHTML('afterbegin', el.tagName === 'H2' ? `<span class="fej-ikon">${svg}</span>` : svg);
  }
}

// A kitöltött sorok (nem nulla érték, kiválasztott hőtermelő) kiemelve.
function kitoltesJelolese() {
  for (const label of form.querySelectorAll('.mezolista label')) {
    const el = label.querySelector('input, select');
    if (!el) continue;
    const kitoltott = el.tagName === 'SELECT' ? el.value !== 'nincs' : Number(el.value) > 0;
    label.classList.toggle('kitoltott', kitoltott);
  }
}

// − és + gomb minden számmező mellé. A lépés a mező step értéke (alapból 1), nulla alá nem megy.
function leptetok() {
  for (const input of form.querySelectorAll('input[type=number]')) {
    if (input.parentElement.classList.contains('lepteto')) continue;
    const cimke = input.closest('label')?.querySelector('span')?.textContent ?? '';
    const doboz = document.createElement('span');
    doboz.className = 'lepteto';
    input.replaceWith(doboz);
    const gomb = (jel, irany, felirat) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lepes';
      b.textContent = jel;
      b.setAttribute('aria-label', `${felirat}: ${cimke}`);
      b.addEventListener('click', (ev) => {
        ev.preventDefault();
        const lepes = Number(input.step) || 1;
        const uj = Math.max(0, Math.round(((Number(input.value) || 0) + irany * lepes) / lepes) * lepes);
        input.value = uj ? String(uj) : '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      return b;
    };
    doboz.append(gomb('−', -1, 'Csökkentés'), input, gomb('+', 1, 'Növelés'));
  }
}

function olvas() {
  const p = uresProjekt();
  for (const el of form.elements) {
    if (!el.name) continue;
    const ertek = el.type === 'checkbox' ? el.checked
      : el.type === 'number' ? Number(el.value || 0)
      : el.value;
    const [a, b] = el.name.split('.');
    if (b) p[a][b] = ertek; else p[a] = ertek;
  }
  return p;
}

function kitolt(p) {
  for (const el of form.elements) {
    if (!el.name) continue;
    const [a, b] = el.name.split('.');
    const ertek = b ? p[a]?.[b] : p[a];
    if (ertek === undefined) continue;
    if (el.type === 'checkbox') el.checked = Boolean(ertek);
    else if (el.type === 'number') el.value = ertek ? ertek : '';
    else el.value = ertek;
  }
}

// ---- Munkadíj ----

function munkadijHtml(e) {
  if (e.sorok.length === 0) return '<p class="muted">Adj meg legalább egy tételt.</p>';
  const sorok = e.sorok.map((s) => `
    <tr>
      <td>${escape(s.tetel)}${s.megjegyzes ? `<div class="muted">${escape(s.megjegyzes)}</div>` : ''}</td>
      <td class="num">${ft.format(s.mennyiseg)} ${escape(s.egyseg)}</td>
      <td class="num hide-sm">${ft.format(s.egysegar)}</td>
      <td class="num">${penz(s.osszeg)}</td>
    </tr>`).join('');
  return `
    <table>
      <thead><tr><th>Tétel</th><th class="num">Menny.</th><th class="num hide-sm">Egységár</th><th class="num">Összeg</th></tr></thead>
      <tbody>${sorok}</tbody>
      <tfoot><tr><td colspan="2">Munkadíj összesen</td><td class="hide-sm"></td><td class="num">${penz(e.osszesen)}</td></tr></tfoot>
    </table>`;
}

// ---- Lenyitható tétellisták ----

// A hosszú listák alapból csukva vannak; a sávon a darabszám és az összeg látszik.
// Ami nyitva van, újrarajzoláskor is nyitva marad (oldal-újratöltésig).
const nyitottListak = new Set();
const zartListak = new Set(); // amit a felhasználó kifejezetten becsukott

// alapNyitva: rövid listáknál alapból nyitva (amíg be nem csukják).
function lenyilo(kulcs, cim, osszegzes, tartalom, alapNyitva = false) {
  const nyitva = nyitottListak.has(kulcs) || (alapNyitva && !zartListak.has(kulcs));
  return `<div class="lenyilo">
    <button type="button" class="lenyilo-gomb" data-lenyilo="${kulcs}" aria-expanded="${nyitva}">
      <span class="nyil" aria-hidden="true"></span><span class="lenyilo-cim">${cim}</span>
      <span class="lenyilo-ossz">${osszegzes ?? ''}</span>
    </button>
    <div class="lenyilo-tartalom"${nyitva ? '' : ' hidden'}>${tartalom}</div>
  </div>`;
}

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('.lenyilo-gomb');
  if (!b) return;
  const nyit = b.getAttribute('aria-expanded') !== 'true';
  b.setAttribute('aria-expanded', String(nyit));
  b.nextElementSibling.hidden = !nyit;
  if (nyit) { nyitottListak.add(b.dataset.lenyilo); zartListak.delete(b.dataset.lenyilo); }
  else { nyitottListak.delete(b.dataset.lenyilo); zartListak.add(b.dataset.lenyilo); }
});

// ---- Anyaglista ----

const levelSzoveg = (lista) => `Szia!

A következő tételekről szeretnék kérni árajánlatot.
Köszönöm szépen előre is.

${lista}
`;

function csoRendszerGombok() {
  const v = form.elements.csoRendszer?.value || 'rehau';
  for (const g of document.querySelectorAll('[data-cso-rendszer]')) g.setAttribute('aria-pressed', String(g.dataset.csoRendszer === v));
  kiir('cso-rendszer-leiras', CSO_RENDSZEREK.find((r) => r.kod === v)?.leiras ?? '');
  kiir('an-cso-leiras', CSO_RENDSZEREK.find((r) => r.kod === v)?.leiras ?? '');
}

function megjelenitAnyag() {
  csoRendszerGombok();
  const e = allapot.anyag;
  kiir('jelveny-anyag', e.sorok.length ? String(e.sorok.length) : '');
  const szoveg = anyaglistaSzoveg(e.sorok);
  $('email').href = `mailto:?subject=${encodeURIComponent('Árajánlatkérés – anyaglista')}`
    // A levelezők egy része csak a CRLF sortörést tartja meg (RFC 6068), különben egybefolyik a lista.
    + `&body=${encodeURIComponent(levelSzoveg(szoveg).replace(/\r?\n/g, '\r\n'))}`;
  $('anyag-gombok').hidden = e.sorok.length === 0;
  $('bolt-kuldes').hidden = e.sorok.length === 0;
  boltVarakozasFrissites();
  if (e.sorok.length === 0) {
    $('anyaglista').innerHTML = figyelmeztetesHtml(e.figyelmeztetesek)
      + '<p class="muted">Adj meg kiállást vagy gerincet.</p>';
    e.duplaDb = 0;
    anRajzol();
    return;
  }
  const dupla = duplikaltak(e.sorok);
  e.duplaDb = dupla.size;
  anRajzol();
  // Ugyanúgy, mint a boltnak küldött levélben: márkánként (Rehau, Pipelife…) egy blokkban, ábécérendben.
  const csoportok = markaCsoportok(e.sorok).map((cs) => [cs.marka || 'Egyéb', cs.sorok]);
  const sorHtml = (s) => `
    <tr${s.keziElotte !== undefined ? ' class="kezi"' : ''}>
      <td class="cikk-oszlop">${escape(s.cikk)}${s.plusz ? ` <span class="cimke">${s.forras === 'pdf' ? 'bolt' : s.forras === 'ai' ? 'AI' : 'plusz'}</span>` : ''}</td>
      <td class="num"><span class="anyag-menny"><input type="number" min="0" step="any" inputmode="decimal" class="anyag-menny-mezo"
          data-kulcs="${escape(tetelKulcs(s))}" value="${s.mennyiseg}" aria-label="Mennyiség: ${escape(s.cikk)}"> ${escape(s.egyseg)}</span>${
        s.keziElotte !== undefined ? `<div class="muted">kézzel; lista: ${ft.format(s.keziElotte)} <button type="button" class="link-gomb anyag-vissza"
          data-anyag-vissza="${escape(tetelKulcs(s))}">visszaállít</button></div>`
        : s.listaMennyiseg !== undefined ? `<div class="muted">PDF szerint; lista: ${ft.format(s.listaMennyiseg)}</div>` : ''}</td>
      <td class="torles-oszlop"><button type="button" class="sor-torles" ${s.plusz ? 'data-plusz-torles' : 'data-anyag-torles'}="${escape(tetelKulcs(s))}"
        aria-label="Törlés: ${escape(s.cikk)}" title="Törlés">×</button></td>
    </tr>`;
  const sorok = csoportok.map(([nev, lista]) => `<tr class="csoport-sor"><th colspan="3">${escape(nev)} <span class="muted">(${lista.length})</span></th></tr>${lista.map(sorHtml).join('')}`).join('');
  const torolt = e.torolt ?? [];
  // A valószínűleg azonos tételek egy helyen, a lista fölött (nagy listánál ne kelljen végiggörgetni).
  const sorMenny = (x) => `${ft.format(x.mennyiseg)} ${escape(x.egyseg)}`;
  const duplaHtml = dupla.size ? `<div class="duplika-doboz">
      <div class="duplika-fej"><strong>Valószínűleg ugyanaz a tétel, két néven (${dupla.size})</strong>
        <button type="button" class="kicsi" id="mind-osszevon">Mind összevonása</button></div>
      <ul class="duplika-lista">${[...dupla].map(([kulcs, cel]) => {
        const dup = e.sorok.find((x) => tetelKulcs(x) === kulcs);
        return `<li><div class="duplika-nevek"><span>${escape(dup.cikk)} <span class="muted">(${sorMenny(dup)})</span></span>
            <span class="duplika-nyil">→ ${escape(cel.cikk)} <span class="muted">(${sorMenny(cel)})</span></span></div>
          <span class="duplika-gombok"><button type="button" class="kicsi" data-osszevon="${escape(kulcs)}" data-cel="${escape(tetelKulcs(cel))}">Összevonás</button>
          <button type="button" class="kicsi button" data-nem-ugyanaz="${escape(kulcs)}" data-cel="${escape(tetelKulcs(cel))}">Nem ugyanaz</button></span></li>`;
      }).join('')}</ul></div>` : '';
  $('anyaglista').innerHTML = figyelmeztetesHtml(e.figyelmeztetesek) + duplaHtml + lenyilo('anyaglista', `Tételek (${e.sorok.length})`, '', `
    <table>
      <thead><tr><th>Cikk</th><th class="num">Mennyiség</th><th class="torles-oszlop"></th></tr></thead>
      <tbody>${sorok}</tbody>
    </table>`) + (torolt.length ? `<details class="reszlet torolt-anyag"><summary>Törölt tételek ennél az ajánlatnál (${torolt.length})</summary>
      <ul class="jeloltek">${torolt.map((s) => `<li><span>${escape(s.cikk)} <span class="muted">– lista: ${ft.format(s.keziElotte)} ${escape(s.egyseg)}</span></span>
        <button type="button" class="kicsi button" data-anyag-vissza="${escape(tetelKulcs(s))}">Vissza</button></li>`).join('')}</ul></details>` : '');
}

// ---- Kétszer, más néven szereplő tételek (pl. "Rehau 20-as cső" és "Rehau Rautitan Stabil cső 20x2,9 mm") ----

const NEM_UGYANAZ_KULCS = 'arajanlat.nem-ugyanaz';
const egysegEgyezik = (a, b) => a === b || (['m', 'fm'].includes(a) && ['m', 'fm'].includes(b));

// Map(kulcs -> a sor, amivel valószínűleg azonos). A "duplikátum" lehetőleg a plusz tétel / a későbbi sor,
// a megmaradó a csomagból jövő / korábbi sor.
function duplikaltak(sorok) {
  const nemUgyanaz = new Set(betoltMentett(NEM_UGYANAZ_KULCS) ?? []);
  // Az alapkönyvtár tételei egymás között nem duplikátumok (pl. "PX 20 T-idom" és "PX 20-16-20 T-idom" két külön idom);
  // a gyanús sor mindig plusz tétel (kézi, AI, bolt) vagy saját nevű (szerkesztett csomag, munka, gerinc) tétel.
  const alapNevek = new Set([...(allapot.alapKonyvtar?.values() ?? [])].flat().map((t) => t.cikk));
  const gyanus = (s) => s.plusz || !alapNevek.has(s.cikk);
  const eredmeny = new Map();
  const kesz = new Set();
  sorok.forEach((s, i) => {
    if (!gyanus(s) || kesz.has(tetelKulcs(s))) return;
    const tobbi = sorok.filter((t, j) => j !== i && egysegEgyezik(t.egyseg, s.egyseg) && !kesz.has(tetelKulcs(t))
      && !nemUgyanaz.has(`${tetelKulcs(s)}=${tetelKulcs(t)}`));
    const nev = hasonloNevek(s.cikk, tobbi.map((t) => t.cikk), 1)[0];
    if (!nev) return;
    const t = tobbi.find((x) => x.cikk === nev);
    // melyik maradjon: a nem gyanús (alapkönyvtári), különben a nem plusz, különben a korábbi
    const marad = !gyanus(t) ? t : (!t.plusz && s.plusz) ? t : (t.plusz === s.plusz && sorok.indexOf(t) < i) ? t : s;
    const megy = marad === t ? s : t;
    eredmeny.set(tetelKulcs(megy), marad);
    kesz.add(tetelKulcs(megy)).add(tetelKulcs(marad));
  });
  return eredmeny;
}

document.addEventListener('click', (ev) => {
  const ossze = ev.target.closest('[data-osszevon]');
  const nem = ev.target.closest('[data-nem-ugyanaz]');
  if (nem) {
    const lista = betoltMentett(NEM_UGYANAZ_KULCS) ?? [];
    lista.push(`${nem.dataset.nemUgyanaz}=${nem.dataset.cel}`, `${nem.dataset.cel}=${nem.dataset.nemUgyanaz}`);
    ment(NEM_UGYANAZ_KULCS, lista.slice(-400));
    megjelenitAnyag();
    return;
  }
  if (ev.target.closest('#mind-osszevon')) {
    for (const [kulcs, cel] of duplikaltak(allapot.anyag.sorok)) osszevonas(kulcs, tetelKulcs(cel));
  } else if (ossze) {
    osszevonas(ossze.dataset.osszevon, ossze.dataset.cel);
  } else return;
  frissit();
  megjelenitPlusz();
  megjelenitArTabla(true);
});

// Egy két néven szereplő tétel összevonása a megmaradóval (a frissítést a hívó végzi).
function osszevonas(dupKulcs, celKulcs0) {
  const dup = allapot.anyag.sorok.find((s) => tetelKulcs(s) === dupKulcs);
  const cel = allapot.anyag.sorok.find((s) => tetelKulcs(s) === celKulcs0);
  if (!dup || !cel) return;
  const celKulcs = tetelKulcs(cel);
  const p = dup.plusz && allapot.plusz.find((t) => tetelKulcs(t) === tetelKulcs(dup));
  if (p && p.forras === 'pdf' && !cel.plusz) {
    // A bolt PDF-jéből jött tétel a listán lévő másik nevén: olyan, mintha a bolt azt árazta volna be –
    // a listatétel megkapja az árát, és a bolt mennyisége az irányadó (nem adódik hozzá a sajátunkhoz).
    const ar = allapot.arak[tetelKulcs(dup)];
    if (ar) allapot.arak[celKulcs] = { ...allapot.arak[celKulcs], ...ar };
    const elozo = allapot.pdfMennyiseg[celKulcs];
    allapot.pdfMennyiseg[celKulcs] = Math.round(((elozo ?? 0) + p.mennyiseg) * 1000) / 1000;
    allapot.plusz = allapot.plusz.filter((t) => t !== p);
    // A PDF eltávolításakor ez is visszaálljon.
    for (const f of Object.values(allapot.feltoltesek)) {
      if (!f.pluszKulcsok?.includes(tetelKulcs(dup))) continue;
      if (!f.arKulcsok.includes(celKulcs)) f.arKulcsok.push(celKulcs);
      f.mennyisegek = { ...f.mennyisegek, [celKulcs]: allapot.pdfMennyiseg[celKulcs] };
    }
    for (const [k, v] of [[PLUSZ_KULCS, allapot.plusz], [ARAK_KULCS, allapot.arak], [PDF_MENNY_KULCS, allapot.pdfMennyiseg], [FELTOLTES_KULCS, allapot.feltoltesek]]) ment(k, v);
  } else if (p) {
    // A plusz tétel átnevezése a megmaradó nevére: így a listán magától összeadódik vele, és az ára is átkerül, ha ott még nincs.
    const ar = allapot.arak[tetelKulcs(dup)];
    if (ar) allapot.arak[celKulcs] = { ...ar, ...allapot.arak[celKulcs] };
    p.cikk = cel.cikk;
    p.egyseg = cel.egyseg;
    const masik = allapot.plusz.find((t) => t !== p && tetelKulcs(t) === celKulcs);
    if (masik) { masik.mennyiseg = Math.round((masik.mennyiseg + p.mennyiseg) * 1000) / 1000; allapot.plusz = allapot.plusz.filter((t) => t !== p); }
    ment(PLUSZ_KULCS, allapot.plusz);
    ment(ARAK_KULCS, allapot.arak);
  } else {
    // Mindkettő csomagból jön: ennél az ajánlatnál az egyik viszi az összeget, a másik törölve.
    allapot.anyagKezi[celKulcs] = Math.round((cel.mennyiseg + dup.mennyiseg) * 1000) / 1000;
    allapot.anyagKezi[tetelKulcs(dup)] = 0;
    ment(ANYAG_KEZI_KULCS, allapot.anyagKezi);
  }
}

// Az anyaglistán: mennyiség átírása, törlés és visszaállítás (csak ennél az ajánlatnál; a csomag nem változik).
function anyagKeziMentes() {
  ment(ANYAG_KEZI_KULCS, allapot.anyagKezi);
  frissit();
  megjelenitArTabla(true);
}
document.addEventListener('change', (ev) => {
  const el = ev.target.closest?.('.anyag-menny-mezo');
  if (!el) return;
  const kulcs = el.dataset.kulcs;
  const uj = Math.max(0, Number(String(el.value).replace(',', '.')) || 0);
  const plusz = allapot.plusz.find((t) => tetelKulcs(t) === kulcs);
  const sor = allapot.anyag.sorok.find((s) => tetelKulcs(s) === kulcs);
  if (plusz && sor?.plusz) {
    if (uj === 0) allapot.plusz = allapot.plusz.filter((t) => t !== plusz); else plusz.mennyiseg = uj;
    ment(PLUSZ_KULCS, allapot.plusz);
    frissit();
    megjelenitPlusz();
    megjelenitArTabla(true);
    return;
  }
  // Ha visszaírja az eredetire, nincs mit megjegyezni.
  if (sor?.keziElotte !== undefined && uj === sor.keziElotte) delete allapot.anyagKezi[kulcs];
  else allapot.anyagKezi[kulcs] = uj;
  anyagKeziMentes();
});
document.addEventListener('click', (ev) => {
  const torles = ev.target.closest('[data-anyag-torles]');
  const vissza = ev.target.closest('[data-anyag-vissza]');
  if (torles) { allapot.anyagKezi[torles.dataset.anyagTorles] = 0; anyagKeziMentes(); }
  else if (vissza) { delete allapot.anyagKezi[vissza.dataset.anyagVissza]; anyagKeziMentes(); }
});

// Plusz tétel törlése közvetlenül az anyaglistából (× gomb).
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-plusz-torles]');
  if (!b) return;
  const kulcs = b.dataset.pluszTorles;
  const t = allapot.plusz.find((x) => tetelKulcs(x) === kulcs);
  if (!t) return;
  const v = await kerdes({
    cim: 'Tétel törlése',
    szoveg: `Törlöd az anyaglistáról: „${t.cikk}” (${ft.format(t.mennyiseg)} ${t.egyseg})?`,
    gombok: [{ felirat: 'Törlés', ertek: 'torles', stilus: 'veszelyes' }, { felirat: 'Vissza', ertek: 'vissza', stilus: 'masodlagos' }],
  });
  if (v !== 'torles') return;
  allapot.plusz = allapot.plusz.filter((x) => tetelKulcs(x) !== kulcs);
  ment(PLUSZ_KULCS, allapot.plusz);
  frissit();
  megjelenitPlusz();
  megjelenitArTabla(true);
});

// ---- Árak ----

const AR_FORRAS_NEV = { becsult: 'becsült ár', friss: 'friss ár' };
const arMezo = (kulcs, mezo, ertek) => {
  const forras = Number.isFinite(ertek) ? arForras(kulcs, mezo, allapot.arBecsles, allapot.feltoltesek) : '';
  return `<input type="text" inputmode="decimal" class="ar${forras === 'becsult' ? ' becsult' : ''}"
  data-kulcs="${escape(kulcs)}" data-mezo="${mezo}" value="${ertek ?? ''}" aria-label="${mezo === 'bolti' ? 'Bolti ár' : 'Kedvezményes ár'}${forras ? ` (${AR_FORRAS_NEV[forras]})` : ''}">${
    forras ? `<span class="ar-forras ${forras}">${AR_FORRAS_NEV[forras]}</span>` : ''}`;
};

const dragJelHtml = (k, mezo, ar) => {
  const d = dragulasJel(allapot.armemoria[k], mezo, ar);
  return d ? `<div class="dragulas" title="korábban ${penz(d.elozo)}">▲ ${Math.round(d.arany * 100)}%</div>` : '';
};

// Csak akkor rajzolja újra, ha a tételek változtak, hogy gépelés közben ne vesszen el a fókusz.
function megjelenitArTabla(kenyszer = false) {
  const sorok = allapot.anyag.sorok;
  // Anyaglista nélkül is feltölthető a bolt PDF-je: a tételei új tételként kerülnek be az ajánlatba.
  const ures = sorok.length === 0;
  $('ar-ures').hidden = !ures;
  for (const k of ['boltok', 'egysegarak']) { const sz = document.querySelector(`.szakasz[data-szakasz="${k}"]`); if (sz) sz.hidden = ures; }
  const alairas = sorok.map((s) => `${tetelKulcs(s)}=${s.mennyiseg}`).join('\n');
  if (!kenyszer && alairas === allapot.arTablaAlairas) return;
  allapot.arTablaAlairas = alairas;
  const arazott = sorok.filter((s) => Number.isFinite(allapot.arak[tetelKulcs(s)]?.bolti)).length;
  const becsult = becsultDb(sorok.map(tetelKulcs), allapot.arBecsles);
  $('ar-tabla').innerHTML = lenyilo('artabla', `Tételek (${sorok.length})`, `${arazott}/${sorok.length} bolti ár${becsult ? ` · ${becsult} becsült` : ''}`, `
    <table class="ar-tabla">
      <thead><tr><th>Cikk</th><th class="num">Bolti ár<br>(bruttó)</th><th class="num">Kedv. ár<br>(bruttó)</th></tr></thead>
      <tbody>${sorok.map((s) => {
        const k = tetelKulcs(s);
        const ar = allapot.arak[k] ?? {};
        return `<tr>
          <td>${escape(s.cikk)}<div class="muted">${ft.format(s.mennyiseg)} ${escape(s.egyseg)}${s.listaMennyiseg !== undefined
            ? ` (PDF szerint; lista: ${ft.format(s.listaMennyiseg)})` : ''}</div></td>
          <td class="num">${arMezo(k, 'bolti', ar.bolti)}${dragJelHtml(k, 'bolti', ar.bolti)}</td>
          <td class="num">${arMezo(k, 'kedvezmenyes', ar.kedvezmenyes)}${dragJelHtml(k, 'kedvezmenyes', ar.kedvezmenyes)}</td>
        </tr>`;
      }).join('')}</tbody>
    </table>`);
}

const MEZO_NEV = { bolti: 'bolti', kedvezmenyes: 'kedvezményes' };

// Beolvasott árak beírása. mezo: null (mindkét ár a szövegben) vagy 'bolti' / 'kedvezmenyes'.
function arakAtvetele(szoveg, mezo, fajl = '') {
  const forras = mezo ?? 'szoveg';
  // Ugyanabba a helyre új feltöltés: az előző hatását előbb visszavonjuk.
  if (allapot.feltoltesek[forras]) { visszavon(forras); frissit(); }
  // Üres anyaglistánál is: a PDF minden tétele új tételként kerül be (a bolt listája lesz az anyaglista).
  // A bolt válasza az irányadó: az árak mellett az eltérő mennyiségek és a
  // listán nem szereplő tételek is bekerülnek az ajánlatba.
  // A mennyiséget az eredeti listához hasonlítjuk (nem a másik PDF által már átírthoz),
  // így mindkét PDF nyilvántartja a saját eltérő mennyiségeit.
  const listaSorok = allapot.anyag.sorok.map((s) => (s.listaMennyiseg !== undefined ? { ...s, mennyiseg: s.listaMennyiseg } : s));
  const { arak, mennyisegek, jeloltek, nemIllesztett } = boltValaszBeolvasas(szoveg, listaSorok, mezo);
  // „Árak alkalmazása a listára” kikapcsolva: a meglévő árakat nem írja felül, csak a hiányzókat tölti ki.
  if (AN.csakHianyzo) for (const k of [...arak.keys()]) if (Number.isFinite(allapot.arak[k]?.[mezo ?? 'bolti'])) arak.delete(k);
  allapot.feltoltesek[forras] = {
    fajl,
    mezok: mezo ? [mezo] : ['bolti', 'kedvezmenyes'],
    arKulcsok: [...arak.keys(), ...jeloltek.map(tetelKulcs)], // minden tétel, ami ebben a PDF-ben szerepel
    mennyisegek: Object.fromEntries(mennyisegek),
    pluszKulcsok: jeloltek.map(tetelKulcs),
    tetelek: arak.size + jeloltek.length,
  };
  ment(FELTOLTES_KULCS, allapot.feltoltesek);
  const eltero = [...mennyisegek].map(([k, m]) => {
    const s = allapot.anyag.sorok.find((x) => tetelKulcs(x) === k);
    return { cikk: s.cikk, egyseg: s.egyseg, lista: s.listaMennyiseg ?? s.mennyiseg, pdf: m };
  });
  const ujArak = Object.fromEntries([...arak, ...jeloltek.map((j) => [tetelKulcs(j), j.ar])]);
  const dragult = dragulasok(allapot.armemoria, ujArak);
  for (const [k, ar] of arak) arBeiras(k, ar);
  for (const [k, m] of mennyisegek) allapot.pdfMennyiseg[k] = m;
  armemoriaRogzites(ujArak);
  for (const j of jeloltek) pluszHozzaad({ ...j, forras: 'pdf' }, true);
  ment(ARAK_KULCS, allapot.arak);
  ment(PDF_MENNY_KULCS, allapot.pdfMennyiseg);
  frissit();
  megjelenitPlusz();
  megjelenitArTabla(true);
  megjelenitKimenetek();

  const hianyzik = (m) => allapot.anyag.sorok.filter((s) => !Number.isFinite(allapot.arak[tetelKulcs(s)]?.[m])).length;
  const hianyok = (mezo ? [mezo] : ['bolti', 'kedvezmenyes'])
    .map((m) => [m, hianyzik(m)]).filter(([, n]) => n > 0)
    .map(([m, n]) => `${n} tételnek még nincs ${MEZO_NEV[m]} ára.`).join(' ');
  const reszek = [];
  if (arak.size === 0 && jeloltek.length === 0) {
    reszek.push(`<p class="warn">Egy tétel árát sem találtam. Nézd meg a kiolvasott szöveget. Ha abban látszanak a tételek és az árak,
      küldd el a PDF-et, és hozzáigazítom a beolvasást.</p>`);
  } else {
    const tobbi = [
      jeloltek.length ? `${jeloltek.length} új tétel felvéve az ajánlatba.` : '',
      eltero.length ? `${eltero.length} tételnél a PDF szerinti mennyiséggel számolok.` : '',
    ].filter(Boolean).join(' ');
    reszek.push(`<p><strong>${arak.size + jeloltek.length} tétel</strong> ára beolvasva. ${tobbi}${hianyok ? ` ${hianyok}` : ''}</p>`);
  }
  // A részletek alapból csukva vannak, csak a darabszám látszik.
  if (jeloltek.length) reszek.push(`<details class="reszlet"><summary>Új tételek, felvéve (${jeloltek.length})</summary>
    <ul class="jeloltek">${jeloltek.map(jeloltHtml).join('')}</ul></details>`);
  if (eltero.length) reszek.push(`<details class="reszlet"><summary>Eltérő mennyiség (${eltero.length})</summary>
    <ul class="jeloltek">${eltero.map((e) => `<li><span><strong>${escape(e.cikk)}</strong><br>
      <span class="muted">PDF: ${ft.format(e.pdf)} ${escape(e.egyseg)}, a lista szerint ${ft.format(e.lista)}</span></span></li>`).join('')}</ul></details>`);
  if (dragult.length) reszek.push(`<details class="reszlet dragult"><summary>Drágult tételek (${dragult.length})</summary>
    <ul class="jeloltek">${dragult.map((d) => `<li><span><strong>${escape(cikkNev(d.kulcs))}</strong><br>
      <span class="muted">${MEZO_NEV[d.mezo]}: ${penz(d.regi)} → ${penz(d.uj)} (<span class="dragulas">+${Math.round(d.arany * 100)}%</span>)${d.datum ? `, előző: ${escape(datumRovid(d.datum))}` : ''}</span></span></li>`).join('')}</ul></details>`);
  if (nemIllesztett.length) reszek.push(`<details class="reszlet"><summary>Nem értelmezett sorok (${nemIllesztett.length})</summary>
    <ul class="nem-illesztett">${nemIllesztett.map((s) => `<li>${escape(s)}</li>`).join('')}</ul></details>`);
  return reszek.join('') + eltavolitGomb(forras);
}

const FORRAS_NEV = { bolti: 'bolti árak PDF', kedvezmenyes: 'kedvezményes árak PDF', szoveg: 'bemásolt szöveg' };
const eltavolitGomb = (forras) => `<div class="actions kicsi-gombok"><button type="button" class="kicsi button feltoltes-torles"
  data-forras="${forras}">${forras === 'szoveg' ? 'Beolvasás visszavonása' : 'PDF eltávolítása'}</button></div>`;

// Egy feltöltés hatásának visszavonása: az általa beírt árak (csak a saját oszlopában),
// mennyiségek és felvett tételek törlése. Amit a másik feltöltés is tartalmaz, megmarad.
function visszavon(forras) {
  const f = allapot.feltoltesek[forras];
  if (!f) return;
  delete allapot.feltoltesek[forras];
  const masok = Object.values(allapot.feltoltesek);
  for (const k of f.arKulcsok) {
    const ar = allapot.arak[k];
    if (!ar) continue;
    for (const m of f.mezok) delete ar[m];
    if (!Object.keys(ar).length) delete allapot.arak[k];
    allapot.arBecsles = becslesTorles(allapot.arBecsles, k, f.mezok);
  }
  ment(ARBECSLES_KULCS, allapot.arBecsles);
  // A mennyiség: ha a másik PDF-ben is eltér, annak az értéke marad, különben vissza a listához.
  for (const k of Object.keys(f.mennyisegek ?? {})) {
    const masik = masok.find((o) => o.mennyisegek?.[k] !== undefined);
    if (masik) allapot.pdfMennyiseg[k] = masik.mennyisegek[k];
    else delete allapot.pdfMennyiseg[k];
  }
  // A felvett tétel csak akkor törlődik, ha a másik PDF-ben nem szerepel.
  allapot.plusz = allapot.plusz.filter((t) => !(t.forras === 'pdf' && f.pluszKulcsok.includes(tetelKulcs(t))
    && !masok.some((o) => o.arKulcsok.includes(tetelKulcs(t)))));
  ment(ARAK_KULCS, allapot.arak);
  ment(PDF_MENNY_KULCS, allapot.pdfMennyiseg);
  ment(PLUSZ_KULCS, allapot.plusz);
  ment(FELTOLTES_KULCS, allapot.feltoltesek);
}

// Újratöltés után a feltöltő helyén: melyik fájl van betöltve, és eltávolítható.
function feltoltesAllapotHtml(forras) {
  const f = allapot.feltoltesek[forras];
  if (!f) return '';
  return `${f.fajl ? `<p class="muted fajlnev">${escape(f.fajl)}</p>` : ''}
    <p>Betöltve: <strong>${f.tetelek} tétel</strong> ára (${FORRAS_NEV[forras]}).</p>${eltavolitGomb(forras)}`;
}

function arBeiras(kulcs, ar) {
  const uj = { ...allapot.arak[kulcs] };
  const mezok = [];
  // egész forintos bruttó egységár (a tört forintos bolti ár is kerekítve kerül a listára)
  for (const [m, v] of Object.entries(ar)) if (v !== null && v !== undefined) { uj[m] = Number.isFinite(v) ? Math.round(v) : v; mezok.push(m); }
  allapot.arak[kulcs] = uj;
  becslesLevetel(kulcs, mezok); // a bolt PDF-jéből jött: friss ár
}

// ---- Becsült árak (korábbi bolti árakból, magától) ----
function becslesLevetel(kulcs, mezok) {
  const uj = becslesTorles(allapot.arBecsles, kulcs, mezok);
  if (uj === allapot.arBecsles) return;
  allapot.arBecsles = uj;
  ment(ARBECSLES_KULCS, allapot.arBecsles);
}
function becsultArakKitoltese(kenyszer = false) {
  const r = becsultKitoltes(allapot.anyag.sorok.map(tetelKulcs), allapot.arak, allapot.armemoria,
    allapot.arBecsles ?? (kenyszer ? { be: false, tetelek: {} } : null), { kenyszer });
  if (!r.db) return 0;
  allapot.arak = r.arak;
  allapot.arBecsles = r.becsles;
  ment(ARBECSLES_KULCS, allapot.arBecsles);
  ment(ARAK_KULCS, allapot.arak);
  allapot.arTablaAlairas = ''; // újrarajzolás a jelölésekkel
  return r.db;
}

const cikkNev = (kulcs) => allapot.anyag.sorok.find((s) => tetelKulcs(s) === kulcs)?.cikk
  ?? allapot.plusz.find((t) => tetelKulcs(t) === kulcs)?.cikk ?? kulcs.split('|')[0];

function armemoriaRogzites(arak, datum = maISO()) {
  const uj = memoriaRogzit(allapot.armemoria, arak, datum);
  if (uj === allapot.armemoria) return;
  allapot.armemoria = uj;
  ment(ARMEMORIA_KULCS, allapot.armemoria);
}

// Becsült anyagköltség a korábbi árakból, és a hiányzó árak kitöltése belőlük.
function becslesAdat() {
  const sorok = allapot.anyag.sorok.map((s) => ({ kulcs: tetelKulcs(s), mennyiseg: s.mennyiseg }));
  return becsles(sorok, allapot.arak, allapot.armemoria, 'bolti');
}

function megjelenitBecsles() {
  const b = becslesAdat();
  const n = allapot.anyag.sorok.length;
  const anyagEl = $('anyag-becsles');
  if (anyagEl) {
    anyagEl.hidden = !n || (b.jelenlegi === 0 && b.korabbi === 0);
    anyagEl.innerHTML = `Becsült anyagköltség (bolti): <strong>~${penz(b.osszeg)}</strong>
      <span class="muted">· ${b.jelenlegi + b.korabbi}/${n} tételre van ár${b.korabbi ? `, ebből ${b.korabbi} korábbi ajánlatból` : ''}</span>`;
  }
  const arEl = $('ar-becsles');
  if (!arEl) return;
  const potolhato = allapot.anyag.sorok.filter((s) => {
    const k = tetelKulcs(s);
    const m = allapot.armemoria[k];
    return m && ['bolti', 'kedvezmenyes'].some((f) => !Number.isFinite(allapot.arak[k]?.[f]) && Number.isFinite(m[f]));
  }).length;
  arEl.hidden = potolhato === 0;
  arEl.innerHTML = potolhato ? `<p><strong>${potolhato} tételnek</strong> nincs még ára, de korábbról ismert.
    Becsült anyagköltség a korábbi árakkal: <strong>~${penz(b.osszeg)}</strong> (bolti).</p>
    <div class="actions kicsi-gombok"><button type="button" class="kicsi button" id="korabbi-arak">Korábbi árak beírása</button></div>` : '';
}

function korabbiArakBeirasa() {
  becsultArakKitoltese(true);
  megjelenitArTabla(true);
  megjelenitKimenetek();
}

// ---- Más boltok összevetése ----

function boltOszlopok() {
  const kedv = Object.fromEntries(Object.entries(allapot.arak).map(([k, a]) => [k, a?.kedvezmenyes]));
  return [{ nev: 'Jelenlegi beszerzési ár', arak: kedv }, ...allapot.boltok];
}

function megjelenitBoltok() {
  const hol = $('bolt-osszevetes');
  if (!hol) return;
  if (!allapot.boltok.length) { hol.innerHTML = ''; return; }
  const sorok = allapot.anyag.sorok.map((s) => ({ kulcs: tetelKulcs(s), cikk: s.cikk, mennyiseg: s.mennyiseg, egyseg: s.egyseg }));
  const oszl = boltOszlopok();
  const e = osszevetes(sorok, oszl);
  const jelenlegi = e.osszesek[0];
  const nyeres = jelenlegi.osszeg - e.legolcsobbOsszeg;
  const kartyak = e.osszesek.map((o, i) => `<div class="bolt-kartya${i === 0 ? ' alap' : ''}">
      ${i === 0 ? `<strong>${escape(o.nev)}</strong>` : `<input class="bolt-nev" data-bolt="${allapot.boltok[i - 1].id}" value="${escape(o.nev)}" aria-label="Bolt neve">`}
      <div class="bolt-osszeg">${penz(o.osszeg)}</div>
      <div class="muted">${o.db}/${sorok.length} tétel${e.kozosDb && e.osszesek.length > 1 ? ` · közös ${e.kozosDb} tétel: ${penz(o.kozosOsszeg)}` : ''}</div>
      ${i === 0 ? '' : `<div class="actions kicsi-gombok">
        <button type="button" class="kicsi button" data-bolt-hasznal="${allapot.boltok[i - 1].id}">Ezt használom</button>
        <button type="button" class="kicsi button" data-bolt-torol="${allapot.boltok[i - 1].id}" aria-label="Eltávolítás: ${escape(o.nev)}">×</button></div>`}
    </div>`).join('');
  const fej = oszl.map((o, i) => `<th class="num">${escape(i === 0 ? 'Jelenlegi' : o.nev)}</th>`).join('');
  const tabla = e.tetelek.filter((t) => t.arak.some((a) => a !== null)).map((t) => `<tr>
      <td>${escape(t.cikk)}<div class="muted">${ft.format(t.mennyiseg)} ${escape(t.egyseg)}</div></td>
      ${t.arak.map((a, i) => `<td class="num${t.legolcsobb[i] ? ' legolcsobb' : ''}">${a === null ? '–' : ft.format(a)}</td>`).join('')}
    </tr>`).join('');
  hol.innerHTML = `<div class="bolt-kartyak">${kartyak}</div>
    <p>Ha minden tételt a legolcsóbb helyről veszel: <strong>${penz(e.legolcsobbOsszeg)}</strong> (${e.legolcsobbDb} tétel)${
      nyeres > 0 && jelenlegi.db ? `, <span class="ok-szoveg">${penz(nyeres)}-tal kevesebb</span>, mint a jelenlegi beszerzési áron` : ''}.</p>
    <div class="actions kicsi-gombok"><button type="button" class="kicsi" id="legolcsobb-arak">Legolcsóbb árak átvétele</button></div>
    ${lenyilo('boltok-tabla', `Tételenként (${e.tetelek.filter((t) => t.arak.some((a) => a !== null)).length})`, 'egységár, bruttó', `
      <div class="tabla-gorgeto"><table class="bolt-tabla"><thead><tr><th>Cikk</th>${fej}</tr></thead><tbody>${tabla}</tbody></table></div>`)}`;
}

// Mielőtt egy másik bolt árai felülírják a beszerzési árakat, a mostaniak külön oszlopba
// kerülnek ("Eredeti beszerzési ár"), így az összevetésben megmaradnak és visszaállíthatók.
function eredetiArakMegorzese() {
  if (allapot.boltok.some((b) => b.id === 'eredeti')) return;
  const arak = Object.fromEntries(Object.entries(allapot.arak).map(([k, a]) => [k, a?.kedvezmenyes]).filter(([, v]) => v > 0));
  if (!Object.keys(arak).length) return;
  allapot.boltok.unshift({ id: 'eredeti', nev: allapot.feltoltesek.kedvezmenyes?.fajl?.replace(/\.pdf$/i, '') || 'Eredeti beszerzési ár', arak, datum: maISO() });
  ment(BOLTOK_KULCS, allapot.boltok);
}

function boltArakAtvetele(arak) {
  const lista = new Set(allapot.anyag.sorok.map(tetelKulcs));
  const atvett = {};
  for (const [k, v] of Object.entries(arak)) {
    if (!lista.has(k) || !(v > 0)) continue;
    allapot.arak[k] = { ...allapot.arak[k], kedvezmenyes: v };
    becslesLevetel(k, ['kedvezmenyes']);
    atvett[k] = { kedvezmenyes: v };
  }
  ment(ARAK_KULCS, allapot.arak);
  armemoriaRogzites(atvett);
  megjelenitArTabla(true);
  megjelenitKimenetek();
  return Object.keys(atvett).length;
}

async function boltPdfFeltoltes(fajl) {
  const uz = $('bolt-uzenet');
  uz.innerHTML = `<p class="muted">${escape(fajl.name)} beolvasása…</p>`;
  try {
    const szoveg = await pdfSzoveg(fajl);
    if (!szoveg.trim()) { uz.innerHTML = '<p class="warn">Ebben a PDF-ben nincs kiolvasható szöveg.</p>'; return; }
    const listaSorok = allapot.anyag.sorok.map((s) => (s.listaMennyiseg !== undefined ? { ...s, mennyiseg: s.listaMennyiseg } : s));
    const { arak } = boltValaszBeolvasas(szoveg, listaSorok, 'kedvezmenyes');
    const boltArak = Object.fromEntries([...arak].map(([k, a]) => [k, a.kedvezmenyes]).filter(([, v]) => v > 0));
    if (!Object.keys(boltArak).length) { uz.innerHTML = '<p class="warn">Egy listatétel árát sem találtam ebben a PDF-ben.</p>'; return; }
    const nev = fajl.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 40) || 'Másik bolt';
    allapot.boltok.push({ id: `b${Date.now().toString(36)}`, nev, fajl: fajl.name, arak: boltArak, datum: maISO() });
    ment(BOLTOK_KULCS, allapot.boltok);
    uz.innerHTML = `<p><strong>${Object.keys(boltArak).length} tétel</strong> ára beolvasva (${escape(fajl.name)}). A bolt nevét lent átírhatod.</p>`;
    megjelenitBoltok();
  } catch (err) {
    uz.innerHTML = `<p class="error">A PDF nem olvasható be: ${escape(err.message)}</p>`;
  }
}

function boltEsemenyek() {
  $('pdf-masik-bolt').addEventListener('change', (ev) => {
    const fajl = ev.target.files?.[0];
    ev.target.value = '';
    if (fajl) boltPdfFeltoltes(fajl);
  });
  $('bolt-osszevetes').addEventListener('change', (ev) => {
    const b = allapot.boltok.find((x) => x.id === ev.target.dataset?.bolt);
    if (!b) return;
    b.nev = ev.target.value.trim() || b.nev;
    ment(BOLTOK_KULCS, allapot.boltok);
    megjelenitBoltok();
  });
  $('bolt-osszevetes').addEventListener('click', async (ev) => {
    const hasznal = ev.target.closest('[data-bolt-hasznal]');
    const torol = ev.target.closest('[data-bolt-torol]');
    if (hasznal) {
      const b = allapot.boltok.find((x) => x.id === hasznal.dataset.boltHasznal);
      eredetiArakMegorzese();
      const n = boltArakAtvetele(b.arak);
      kiir('bolt-uzenet', `${n} tétel beszerzési ára átírva (${b.nev}).`);
    } else if (torol) {
      const b = allapot.boltok.find((x) => x.id === torol.dataset.boltTorol);
      const v = await kerdes({ cim: 'Eltávolítod?', szoveg: `${b.nev} árai kikerülnek az összevetésből. A már átvett beszerzési árak maradnak.`,
        gombok: [{ felirat: 'Mégse', ertek: 'nem', stilus: 'masodlagos' }, { felirat: 'Eltávolítás', ertek: 'igen', stilus: 'veszelyes' }] });
      if (v !== 'igen') return;
      allapot.boltok = allapot.boltok.filter((x) => x.id !== b.id);
      ment(BOLTOK_KULCS, allapot.boltok);
      megjelenitBoltok();
    } else if (ev.target.closest('#legolcsobb-arak')) {
      eredetiArakMegorzese();
      const legolcsobb = {};
      for (const s of allapot.anyag.sorok) {
        const k = tetelKulcs(s);
        const arak = allapot.boltok.map((b) => b.arak[k]).filter((v) => v > 0);
        const most = allapot.arak[k]?.kedvezmenyes;
        if (arak.length && (!Number.isFinite(most) || Math.min(...arak) < most)) legolcsobb[k] = Math.min(...arak);
      }
      const n = boltArakAtvetele(legolcsobb);
      kiir('bolt-uzenet', n ? `${n} tételnél olcsóbb beszerzési ár lett beírva.` : 'A jelenlegi beszerzési árak már a legolcsóbbak.');
    }
  });
}

// Megerősítés az app saját ablakával (a böngésző confirm() ablakát a telefonos böngészők és a
// kezdőképernyőről indított app gyakran csendben letiltja, ilyenkor a gomb "nem csinált semmit").
async function megerosit(cim, szoveg, felirat = 'Törlés') {
  return (await kerdes({ cim, szoveg, gombok: [{ felirat, ertek: 'igen', stilus: 'veszelyes' }, { felirat: 'Vissza', ertek: 'vissza', stilus: 'masodlagos' }] })) === 'igen';
}

// ---- Biztonsági mentés emlékeztető ----

const szamKulcs = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };

function mentesEmlekezteto() {
  const sav = $('mentes-emlekezteto');
  if (!sav) return;
  // a tárhely-figyelmeztetés addig marad, amíg a mentés újra sikerül
  if (sav.classList.contains('mentes-sav-hiba')) {
    try { localStorage.setItem('arajanlat.tarhely-proba', '1'); localStorage.removeItem('arajanlat.tarhely-proba'); sav.classList.remove('mentes-sav-hiba'); } catch { return; }
  }
  const utolso = szamKulcs(MENTES_IDO_KULCS);
  const esedekes = mentesEsedekes({ vanAdat: allapot.ajanlatok.length > 0, utolso, halasztva: szamKulcs(MENTES_HALASZT_KULCS) });
  sav.hidden = !esedekes;
  if (esedekes) {
    kiir('mentes-emlekezteto-szoveg', utolso
      ? `Utolsó mentés: ${Math.floor((Date.now() - utolso) / 86400000)} napja`
      : 'Nincs még biztonsági mentés');
  }
  // ha van Google-kapcsolat, egy koppintással a Drive-ra (ilyenkor csak ez a gomb látszik, hogy elférjen egy sorban)
  $('mentes-drive-sav').hidden = !gnaptarBe();
  $('mentes-most').hidden = gnaptarBe();
}

function jeloltHtml(j) {
  const arak = Object.entries(j.ar).filter(([, v]) => v !== null)
    .map(([m, v]) => `${MEZO_NEV[m]} ${penz(v)}`).join(', ');
  return `<li>
    <span><strong>${escape(j.cikk)}</strong><br>
      <span class="muted">${ft.format(j.mennyiseg)} ${escape(j.egyseg)} · ${arak}</span></span>
  </li>`;
}

function beolvas() {
  $('beolvasas-eredmeny').innerHTML = arakAtvetele($('bolt-valasz').value, null);
}

const pdfKiolvasas = (fajl) => Promise.race([
  pdfSzoveg(fajl),
  new Promise((_, elutasit) => setTimeout(() => elutasit(new Error('40 másodperc alatt sem sikerült (lassú kapcsolat vagy túl nagy fájl).')), 40000)),
]);

// Két PDF egyszerre: összeveti őket, az olcsóbb lesz a kedvezményes, a drágább a bolti.
async function pdfEgyuttFeltoltes(fajlok) {
  const el = $('eredmeny-egyutt');
  const lista = [...fajlok].filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf');
  if (!lista.length) { el.innerHTML = '<p class="warn">Ez nem PDF.</p>'; return; }
  if (lista.length > 2) { el.innerHTML = '<p class="warn">Legfeljebb 2 PDF-et jelölj ki (bolti és kedvezményes).</p>'; return; }
  if (lista.length === 1) { el.innerHTML = '<p class="muted">Egy PDF: bolti árként olvasom be.</p>'; await pdfFeltoltes('bolti', lista[0]); return; }
  el.innerHTML = '<p class="muted">A két PDF beolvasása és összevetése…</p>';
  let szovegek;
  try { szovegek = await Promise.all(lista.map(pdfKiolvasas)); } catch (err) { el.innerHTML = `<p class="error">A PDF nem olvasható be: ${escape(err.message)}</p>`; return; }
  if (szovegek.some((x) => !x.trim())) { el.innerHTML = '<p class="warn">Az egyik PDF-ben nincs kiolvasható szöveg (valószínűleg szkennelt kép). Töltsd fel külön, vagy írd be az árakat kézzel.</p>'; return; }
  const listaSorok = allapot.anyag.sorok.map((s) => (s.listaMennyiseg !== undefined ? { ...s, mennyiseg: s.listaMennyiseg } : s));
  const e = pdfOsszevetes(szovegek, listaSorok);
  const kedvI = e.olcsobb;
  const boltiI = 1 - kedvI;
  await pdfFeltoltes('bolti', lista[boltiI], szovegek[boltiI]);
  await pdfFeltoltes('kedvezmenyes', lista[kedvI], szovegek[kedvI]);
  el.innerHTML = `<p class="ok">Kedvezményes: <strong>${escape(lista[kedvI].name)}</strong>${e.arany > 0 ? ` (${Math.round(e.arany * 100)}%-kal olcsóbb${e.kozos ? `, ${e.kozos} közös tétel alapján` : ''})` : ''}<br>
    Bolti: <strong>${escape(lista[boltiI].name)}</strong></p>
    ${e.arany === 0 ? '<p class="warn">A két PDF ugyanannyiba kerül – ellenőrizd, jó fájlokat jelöltél-e ki.</p>' : ''}
    <button type="button" class="link-gomb" id="pdf-csere">Fordítva van? Csere</button>`;
  $('pdf-csere').addEventListener('click', async () => {
    el.innerHTML = '<p class="muted">Csere…</p>';
    await pdfFeltoltes('bolti', lista[kedvI], szovegek[kedvI]);
    await pdfFeltoltes('kedvezmenyes', lista[boltiI], szovegek[boltiI]);
    el.innerHTML = `<p class="ok">Felcserélve. Kedvezményes: <strong>${escape(lista[boltiI].name)}</strong>, bolti: <strong>${escape(lista[kedvI].name)}</strong></p>`;
  });
}

async function pdfFeltoltes(mezo, fajl, kesz = null) {
  const el = $(`eredmeny-${mezo}`);
  el.innerHTML = `<p class="muted">${escape(fajl.name)} beolvasása…</p>`;
  try {
    const szoveg = kesz ?? await pdfKiolvasas(fajl);
    if (!szoveg.trim()) {
      el.innerHTML = '<p class="warn">Ebben a PDF-ben nincs kiolvasható szöveg (valószínűleg szkennelt kép). Írd be az árakat kézzel.</p>';
      uzenetToast('A PDF-ben nincs kiolvasható szöveg (valószínűleg szkennelt kép).', 'hiba');
      return false;
    }
    el.innerHTML = `<p class="muted fajlnev">${escape(fajl.name)}</p>${arakAtvetele(szoveg, mezo, fajl.name)}
      <details class="reszlet"><summary>Kiolvasott szöveg</summary><pre>${escape(szoveg)}</pre></details>`;
    return true;
  } catch (err) {
    el.innerHTML = `<p class="error">A PDF nem olvasható be: ${escape(err.message)}</p>`;
    uzenetToast(`A PDF nem olvasható be: ${err.message}`, 'hiba');
    return false;
  }
}

// ---- Plusz tételek és a könyvtár bővítése ----

const EGYSEG_VALASZTEK = ['db', 'fm', 'pár', 'csomag', 'szett', 'kg', 'tekercs'];

// mennyisegFrissit: ha már szerepel, a mennyiséget is átveszi (a bolt PDF-jéből újratöltéskor).
function pluszHozzaad(t, mennyisegFrissit = false) {
  const k = tetelKulcs(t);
  const meglevo = allapot.plusz.find((p) => tetelKulcs(p) === k);
  if (!meglevo) {
    allapot.plusz.push({ cikk: t.cikk, egyseg: t.egyseg, mennyiseg: t.mennyiseg, ...(t.forras && { forras: t.forras }), source: t.forras ? 'auto' : 'manual' });
  } else if (mennyisegFrissit) {
    meglevo.mennyiseg = t.mennyiseg;
  }
  if (t.ar) arBeiras(k, t.ar);
  ment(PLUSZ_KULCS, allapot.plusz);
  ment(ARAK_KULCS, allapot.arak);
}

function kiallasDarab(nev) {
  const kod = osszesKiallas().find((t) => t.nev === nev)?.kod;
  return Number(allapot.projekt?.kiallasok?.[kod]) || 0;
}

function javasoltMennyiseg(t, kiallas) {
  const db = kiallasDarab(kiallas);
  return db > 0 ? Math.round((t.mennyiseg / db) * 100) / 100 : t.mennyiseg;
}

function megjelenitPlusz() {
  const sorok = allapot.plusz.map((t, i) => {
    const nyitva = allapot.konyvtarbaNyitva === i;
    const alapKiallas = osszesKiallas().find((k) => kiallasDarab(k.nev) > 0)?.nev ?? KIALLAS_TIPUSOK[0].nev;
    return `<li class="plusz-sor">
      <div class="plusz-fej">
        <span class="plusz-nev">${escape(t.cikk)}${t.forras === 'pdf' ? '<br><span class="muted">a bolt PDF-jéből</span>' : t.forras === 'ai' ? ' <span class="ai-cimke">AI</span>' : ''}</span>
        <span class="plusz-menny"><input type="number" min="0" step="any" class="plusz-mennyiseg" data-i="${i}"
          value="${t.mennyiseg}" aria-label="Mennyiség: ${escape(t.cikk)}"> ${escape(t.egyseg)}</span>
      </div>
      <div class="actions kicsi-gombok">
        <button type="button" class="kicsi button plusz-konyvtarba" data-i="${i}" aria-expanded="${nyitva}">Könyvtárba…</button>
        <button type="button" class="kicsi button plusz-torles" data-i="${i}">Törlés</button>
      </div>
      ${nyitva ? `<div class="konyvtarba">
        <label>Melyik kiálláshoz?
          <select id="kb-kiallas">${osszesKiallas().map((k) => `<option value="${escape(k.nev)}"${k.nev === alapKiallas ? ' selected' : ''}>${escape(kiallasCimke(k.nev))}</option>`).join('')}</select></label>
        <label>Mennyiség kiállásonként
          <span class="nowrap"><input id="kb-mennyiseg" type="number" min="0" step="any" value="${javasoltMennyiseg(t, alapKiallas)}"> ${escape(t.egyseg)}</span></label>
        <div class="actions">
          <button type="button" class="kicsi" id="kb-mentes" data-i="${i}">Mentés a könyvtárba</button>
          <button type="button" class="kicsi button" id="kb-megse">Mégse</button>
        </div>
      </div>` : ''}
    </li>`;
  }).join('');

  const bovitesek = allapot.bovitesek.map((b, i) => `<li>
      <span><strong>${escape(kiallasCimke(b.kiallas))}:</strong> ${escape(b.cikk)} – ${ft.format(b.mennyiseg)} ${escape(b.egyseg)}
        ${bennVanAzAlapban(allapot.alapKonyvtar, b) ? ' <span class="muted">(már benne van az alapkönyvtárban, törölhető)</span>' : ''}</span>
      <button type="button" class="kicsi button bovites-torles" data-i="${i}" aria-label="Törlés: ${escape(b.cikk)}">×</button>
    </li>`).join('');

  $('plusz').innerHTML = `
    ${allapot.plusz.some((t) => t.forras === 'ai') ? `<div class="actions kicsi-gombok"><button type="button" class="kicsi button" id="ai-tetelek-torles">AI által felvett tételek törlése (${allapot.plusz.filter((t) => t.forras === 'ai').length})</button></div>` : ''}
    ${allapot.plusz.length ? lenyilo('plusz', `Plusz tételek (${allapot.plusz.length})`, '', `<ul class="plusz-lista">${sorok}</ul>`, allapot.plusz.length <= 5)
      : '<p class="muted">A bolt PDF-jében talált új tételek, vagy amit kézzel adsz hozzá. A „Könyvtárba…” gombbal egy kiállás csomagjába is elmenthető, így legközelebb magától benne lesz.</p>'}
    <form id="plusz-uj" class="plusz-uj">
      <input id="plusz-uj-cikk" placeholder="Új tétel megnevezése" aria-label="Új tétel megnevezése" required>
      <input id="plusz-uj-menny" type="number" min="0" step="any" value="1" aria-label="Mennyiség">
      <select id="plusz-uj-egyseg" aria-label="Egység">${EGYSEG_VALASZTEK.map((e) => `<option>${e}</option>`).join('')}</select>
      <button type="submit" class="kicsi">Hozzáadás</button>
    </form>
    <details class="bovitesek"${allapot.bovitesek.length ? '' : ' hidden'}>
      <summary>A könyvtárhoz hozzáadott tételek (${allapot.bovitesek.length})</summary>
      <p class="muted">Ezek csak ezen az eszközön vannak meg. Töltsd le a teljes könyvtárat, és küldd el, hogy bekerüljön az alkalmazásba, és minden eszközön meglegyen.</p>
      <ul class="bovites-lista">${bovitesek}</ul>
      <button type="button" class="kicsi" id="konyvtar-letoltes">Könyvtár letöltése (CSV)</button>
    </details>
    <p id="plusz-uzenet" class="muted" aria-live="polite"></p>`;
  szakaszOsszegzes();
}

function konyvtarFrissites() {
  allapot.konyvtar = felulirtKonyvtar(bovitettKonyvtar(allapot.alapKonyvtar, allapot.bovitesek), allapot.konyvtarFelulirasok);
  ment(BOVITES_KULCS, allapot.bovitesek);
  ment(KONYVTAR_FELULIR_KULCS, allapot.konyvtarFelulirasok);
}

function pluszEsemenyek() {
  const doboz = $('plusz');
  doboz.addEventListener('input', (ev) => {
    if (!ev.target.classList.contains('plusz-mennyiseg')) return;
    const t = allapot.plusz[Number(ev.target.dataset.i)];
    t.mennyiseg = Math.max(0, Number(ev.target.value) || 0);
    ment(PLUSZ_KULCS, allapot.plusz);
    frissit();
  });
  doboz.addEventListener('change', (ev) => {
    if (ev.target.id !== 'kb-kiallas') return;
    const t = allapot.plusz[allapot.konyvtarbaNyitva];
    if (t) $('kb-mennyiseg').value = javasoltMennyiseg(t, ev.target.value);
  });
  doboz.addEventListener('submit', (ev) => {
    if (ev.target.id !== 'plusz-uj') return;
    ev.preventDefault();
    const cikk = $('plusz-uj-cikk').value.trim().replace(/\s+/g, ' ');
    if (!cikk) return;
    pluszHozzaad({ cikk, mennyiseg: Math.max(0, Number($('plusz-uj-menny').value) || 1), egyseg: $('plusz-uj-egyseg').value });
    frissit();
    megjelenitPlusz();
    megjelenitArTabla(true);
  });
  doboz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const i = Number(b.dataset.i);
    if (b.id === 'ai-tetelek-torles') {
      allapot.plusz = allapot.plusz.filter((t) => t.forras !== 'ai');
      allapot.konyvtarbaNyitva = null;
      ment(PLUSZ_KULCS, allapot.plusz);
      frissit();
      megjelenitPlusz();
      megjelenitArTabla(true);
      return;
    }
    if (b.classList.contains('plusz-torles')) {
      allapot.plusz.splice(i, 1);
      allapot.konyvtarbaNyitva = null;
      ment(PLUSZ_KULCS, allapot.plusz);
      frissit();
      megjelenitPlusz();
    } else if (b.classList.contains('plusz-konyvtarba')) {
      allapot.konyvtarbaNyitva = allapot.konyvtarbaNyitva === i ? null : i;
      megjelenitPlusz();
    } else if (b.id === 'kb-megse') {
      allapot.konyvtarbaNyitva = null;
      megjelenitPlusz();
    } else if (b.id === 'kb-mentes') {
      const t = allapot.plusz[i];
      const kiallas = $('kb-kiallas').value;
      const mennyiseg = Number($('kb-mennyiseg').value);
      if (!(mennyiseg > 0)) { $('kb-mennyiseg').focus(); return; }
      allapot.bovitesek.push({ kiallas, cikk: t.cikk, mennyiseg, egyseg: t.egyseg });
      konyvtarFrissites();
      // Ha a projektben van ilyen kiállás, a tételt mostantól a csomag adja, plusz tételként már nem kell.
      const db = kiallasDarab(kiallas);
      if (db > 0) allapot.plusz.splice(i, 1);
      ment(PLUSZ_KULCS, allapot.plusz);
      allapot.konyvtarbaNyitva = null;
      frissit();
      megjelenitPlusz();
      $('plusz-uzenet').textContent = db > 0
        ? `Elmentve: ${kiallas} – ${t.cikk}. Az anyaglistán mostantól a csomag adja (${db} kiállás × ${ft.format(mennyiseg)} ${t.egyseg}).`
        : `Elmentve: ${kiallas} – ${t.cikk}. Ebben az ajánlatban plusz tételként marad, mert nincs ${kiallas} kiállás.`;
    } else if (b.classList.contains('bovites-torles')) {
      allapot.bovitesek.splice(i, 1);
      konyvtarFrissites();
      frissit();
      megjelenitPlusz();
      $('plusz').querySelector('details.bovitesek')?.setAttribute('open', '');
    } else if (b.id === 'konyvtar-letoltes') {
      const blob = new Blob(['\uFEFF', konyvtarCsv(allapot.konyvtar)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'kiallas-konyvtar.csv';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
  });

}

// ---- 2. lépés (Anyag): kompakt nézet – kategóriás lista, sor-szerkesztő, Bolti PDF / + Anyag / Árrés fiókok ----
// Csak megjelenítés és vezérlés: a számítás az ajanlat() (arak.js), az anyaglista a gyujtAnyaglista() dolga.

// Anyag változott (mennyiség, tétel, ár): minden nézet frissül, a 3. lépés előnézete is.
function anyagValtozott() {
  frissit();
  megjelenitPlusz();
  megjelenitArTabla(true);
  megjelenitKimenetek();
}

// Egy tétel mennyiségének beállítása (0 = törlés). A plusz tétel kézi lesz; a listatétel ennél az ajánlatnál módosul
// (a csomag nem változik); ami még nincs a listán, plusz tételként (kézi) kerül be.
function anyagMennyisegBeallit(kulcs, uj0) {
  const uj = Math.max(0, Math.round((Number(uj0) || 0) * 1000) / 1000);
  const plusz = allapot.plusz.find((t) => tetelKulcs(t) === kulcs);
  const sor = allapot.anyag.sorok.find((s) => tetelKulcs(s) === kulcs)
    ?? allapot.anyag.torolt?.find((s) => tetelKulcs(s) === kulcs);
  if (plusz && (!sor || sor.plusz)) {
    if (uj === 0) allapot.plusz = allapot.plusz.filter((t) => t !== plusz);
    else { plusz.mennyiseg = uj; plusz.source = 'manual'; }
    ment(PLUSZ_KULCS, allapot.plusz);
  } else if (sor) {
    if (sor.keziElotte !== undefined && uj === sor.keziElotte) delete allapot.anyagKezi[kulcs];
    else allapot.anyagKezi[kulcs] = uj;
    ment(ANYAG_KEZI_KULCS, allapot.anyagKezi);
  } else if (uj > 0) {
    const i = kulcs.lastIndexOf('|');
    pluszHozzaad({ cikk: kulcs.slice(0, i), egyseg: kulcs.slice(i + 1), mennyiseg: uj });
  }
  anyagValtozott();
}

// Bruttó egységár kézzel (egész Ft); üresen hagyva törlődik.
function anyagArBeallit(kulcs, ertek) {
  const szoveg = String(ertek ?? '').trim();
  const n = parseSzam(szoveg);
  const ar = { ...allapot.arak[kulcs] };
  if (szoveg === '' || Number.isNaN(n)) delete ar.bolti; else ar.bolti = Math.max(0, Math.round(n));
  if (Object.keys(ar).length) allapot.arak[kulcs] = ar; else delete allapot.arak[kulcs];
  becslesLevetel(kulcs, ['bolti']);
  ment(ARAK_KULCS, allapot.arak);
  if (Number.isFinite(ar.bolti)) armemoriaRogzites({ [kulcs]: ar });
  const p = allapot.plusz.find((t) => tetelKulcs(t) === kulcs);
  if (p) { p.source = 'manual'; ment(PLUSZ_KULCS, allapot.plusz); }
  allapot.arTablaAlairas = '';
  megjelenitArTabla(true);
  megjelenitKimenetek();
}

const anSzam = (x) => ft.format(Math.round(Number(x) || 0));

function anSorHtml(s) {
  const k = tetelKulcs(s);
  const nyitva = AN.nyitott === k;
  const egys = escape(s.egyseg);
  const ar = s.egysegar;
  const becsult = ar !== null && arForras(k, 'bolti', allapot.arBecsles, allapot.feltoltesek) === 'becsult';
  const cimke = s.plusz ? `<span class="an-cimke">${s.forras === 'pdf' ? 'bolt' : s.forras === 'ai' ? 'AI' : 'kézi'}</span>`
    : s.keziElotte !== undefined ? '<span class="an-cimke">módosítva</span>' : '';
  const reszlet = ar === null ? `${ft.format(s.mennyiseg)} ${egys} · nincs ár`
    : `${ft.format(s.mennyiseg)} ${egys} · ${anSzam(ar)} Ft/${egys}${becsult ? ' (becsült)' : ''}`;
  return `<li class="an-sor${nyitva ? ' nyitva' : ''}">
    <button type="button" data-an-sor="${escape(k)}" aria-expanded="${nyitva}">
      <span class="an-sor-nev"><b>${escape(s.cikk)}${cimke}</b><small${ar === null ? ' class="nincs-ar"' : ''}>${reszlet}</small></span>
      <span class="an-sor-osszeg">${s.osszeg === null ? '–' : penz(s.osszeg)}</span>
    </button>
    ${nyitva ? `<form class="an-szerk" data-an-szerk="${escape(k)}">
      <div class="an-szerk-ket">
        <label class="mezo"><span>Mennyiség (${egys})</span><input name="mennyiseg" type="number" min="0" step="any" inputmode="decimal" value="${s.mennyiseg}"></label>
        <label class="mezo"><span>Bruttó egységár (Ft)</span><input name="ar" type="text" inputmode="decimal" value="${ar ?? ''}" placeholder="nincs ár"></label>
      </div>
      <div class="an-szerk-gombok">
        <button type="button" class="button" data-an-torles="${escape(k)}">Törlés</button>
        <button type="submit">Kész</button>
      </div>
    </form>` : ''}
  </li>`;
}

// A teljes Anyag nézet (lista, állapotsor, üres állapot, alsó sáv) és a nyitott fiókok frissítése.
function anRajzol() {
  if (!$('an')) return;
  $('nezet-anyag').classList.toggle('an-reszletes', AN.reszletes);
  $('an-reszletes').textContent = AN.reszletes ? 'Egyszerű nézet' : 'Részletes anyaglista és árak (haladó)';
  $('an-reszletes').setAttribute('aria-expanded', String(AN.reszletes));
  const csak = csakMunkadijMod();
  $('an-csak-munka').hidden = !csak;
  const sorok = allapot.anyag?.sorok ?? [];
  const ures = sorok.length === 0;
  $('an-ures').hidden = !ures;
  $('an-lista-fej').hidden = ures;
  $('an-cso').hidden = ures;
  kiir('an-lista-cim', `Anyaglista · ${sorok.length} tétel`);
  // állapotsor a feltöltött bolti árajánlatról
  const f = allapot.feltoltesek ?? {};
  const fo = f.bolti ?? f.szoveg ?? f.kedvezmenyes;
  // elküldve a boltnak, de még nincs válasz: várakozás jelzése (koppintva a PDF fiók nyílik)
  const kuldve = !fo && !ures && olvasAdatok().ajanlat.anyagKuldve;
  $('an-statusz').hidden = !fo && !kuldve;
  $('an-statusz').classList.toggle('varakozik', Boolean(kuldve));
  $('an-statusz').querySelector('.an-statusz-pipa').textContent = kuldve ? '✉' : '✓';
  if (fo) kiir('an-statusz-szoveg', `${fo.fajl || 'Bemásolt árak'} · ${sorok.filter(boltiArVan).length}/${sorok.length} ár frissítve`);
  else if (kuldve) {
    const d = new Date(kuldve);
    const mikor = Number.isNaN(d.getTime()) ? '' : ` ${d.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' })}`;
    kiir('an-statusz-szoveg', `Elküldve a boltnak${mikor} · várjuk az árajánlatot`);
  }
  // alsó sáv: ANYAG: X Ft / Munka: Y Ft
  const a = allapot.munkadij ? aktAjanlat() : null;
  $('also-anyag-osszeg').innerHTML = `<span>Anyag:</span> ${penz(a?.anyagBolti ?? 0)}`;
  kiir('also-anyag-munka', `Munka: ${penz(allapot.munkadij?.osszesen ?? 0)}`);
  anArresRajzol(a);
  anPdfRajzol();
  // gépelés közben (sor-szerkesztő) a lista nem rajzolódik újra, hogy a fókusz ne vesszen el
  if ($('an-lista').contains(document.activeElement) && document.activeElement.matches('input')) return;
  const dupla = allapot.anyag?.duplaDb ?? 0;
  $('an-figy').innerHTML = figyelmeztetesHtml(allapot.anyag?.figyelmeztetesek ?? [])
    + (dupla ? `<p class="warn">${dupla} tétel valószínűleg két néven szerepel. <button type="button" class="link-gomb" data-an-reszletes-nyit>Összevonás a részletes nézetben</button></p>` : '');
  const csoportok = anyagCsoportok(sorok, allapot.arak);
  const torolt = allapot.anyag?.torolt ?? [];
  $('an-lista').innerHTML = csoportok.map((cs) => {
    const nyitva = AN.csoportok[cs.nev] ?? sorok.length <= 12;
    return `<details class="an-csoport" data-an-csoport="${escape(cs.nev)}"${nyitva ? ' open' : ''}>
      <summary><span class="an-csoport-nev">${escape(cs.nev)} <small>(${cs.sorok.length})</small></span>
        <span class="an-csoport-osszeg">${cs.arazatlan === cs.sorok.length ? '<span class="muted">nincs ár</span>' : penz(cs.osszeg)}</span></summary>
      <ul class="an-sorok">${cs.sorok.map(anSorHtml).join('')}</ul>
    </details>`;
  }).join('') + (torolt.length ? `<details class="an-torolt"><summary>Törölt tételek (${torolt.length})</summary>
      <ul class="jeloltek">${torolt.map((s) => `<li><span>${escape(s.cikk)} <span class="muted">– lista: ${ft.format(s.keziElotte)} ${escape(s.egyseg)}</span></span>
        <button type="button" class="kicsi button" data-anyag-vissza="${escape(tetelKulcs(s))}">Vissza</button></li>`).join('')}</ul></details>` : '');
}

// Bolti PDF fiók: a feltöltött (még nem alkalmazott) és az alkalmazott fájlok kártyái.
function anPdfRajzol() {
  const el = $('an-pdf-fajlok');
  if (!el) return;
  const kartyak = [];
  const g = AN.fuggo;
  if (g) {
    kartyak.push(g.betolt ? `<div class="an-fajl"><div class="an-fajl-fo"><b>${escape(g.nev)}</b><span class="muted">Beolvasás…</span></div></div>`
      : `<div class="an-fajl an-fajl-fuggo"><div class="an-fajl-fo"><b>${escape(g.nev)}</b>
          <span class="an-fajl-ok">✓ ${g.frissul} tétel ára frissül</span>${g.uj ? `<span class="an-fajl-uj">+ ${g.uj} új tétel felismerve</span>` : ''}
          <span class="muted">${g.fajlok.length === 2 ? 'Két PDF: az olcsóbb a beszerzési (kedvezményes) ár · ' : ''}még nincs alkalmazva</span></div>
        <button type="button" class="an-fajl-torles" data-an-fuggo-torles aria-label="Feltöltés elvetése" title="Elvetés">${ikon('kuka')}</button></div>`);
  }
  const NEV = { bolti: 'bolti árak', kedvezmenyes: 'kedvezményes (beszerzési) árak', szoveg: 'bemásolt szöveg' };
  for (const forras of ['bolti', 'kedvezmenyes', 'szoveg']) {
    const f = allapot.feltoltesek?.[forras];
    if (!f) continue;
    const uj = f.pluszKulcsok?.length ?? 0;
    kartyak.push(`<div class="an-fajl"><div class="an-fajl-fo"><b>${escape(f.fajl || FORRAS_NEV[forras])}</b>
        <span class="an-fajl-ok">✓ ${Math.max(0, (f.tetelek ?? 0) - uj)} tétel ára frissült</span>${uj ? `<span class="an-fajl-uj">+ ${uj} új tétel felismerve</span>` : ''}
        <span class="muted">${NEV[forras]}</span></div>
      <button type="button" class="an-fajl-torles" data-an-pdf-torles="${forras}" aria-label="Eltávolítás: ${escape(f.fajl || FORRAS_NEV[forras])}" title="Eltávolítás">${ikon('kuka')}</button></div>`);
  }
  el.innerHTML = kartyak.join('');
  $('an-alkalmaz-gomb').disabled = !(g && !g.betolt);
}

// PDF kiválasztása a fiókban: beolvasás és előnézet (hány ár frissül, hány új tétel), alkalmazás csak a gombra.
async function anPdfValaszt(fajlok) {
  const lista = [...fajlok].filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf');
  if (!lista.length) { uzenetToast('Ez nem PDF fájl.', 'hiba'); return; }
  if (lista.length > 2) { uzenetToast('Legfeljebb 2 PDF-et jelölj ki (bolti és kedvezményes).', 'hiba'); return; }
  const nev = lista.map((f) => f.name).join(' + ');
  AN.fuggo = { betolt: true, nev };
  anPdfRajzol();
  try {
    const szovegek = await Promise.all(lista.map(pdfKiolvasas));
    if (szovegek.some((x) => !x.trim())) throw new Error('nincs benne kiolvasható szöveg (valószínűleg szkennelt kép)');
    const listaSorok = allapot.anyag.sorok.map((s) => (s.listaMennyiseg !== undefined ? { ...s, mennyiseg: s.listaMennyiseg } : s));
    const boltiI = lista.length === 2 ? 1 - pdfOsszevetes(szovegek, listaSorok).olcsobb : 0;
    const { arak, jeloltek } = boltValaszBeolvasas(szovegek[boltiI], listaSorok, 'bolti');
    if (!arak.size && !jeloltek.length) uzenetToast('Ebben a PDF-ben egy tétel árát sem találtam.', 'hiba');
    AN.fuggo = { nev, fajlok: lista, szovegek, boltiI, frissul: arak.size, uj: jeloltek.length };
  } catch (err) {
    AN.fuggo = null;
    uzenetToast(`A PDF nem olvasható be: ${err.message}`, 'hiba');
  }
  anPdfRajzol();
}

async function anPdfAlkalmaz() {
  const g = AN.fuggo;
  if (!g || g.betolt) return;
  $('an-alkalmaz-gomb').disabled = true;
  AN.csakHianyzo = !$('an-alkalmaz').checked;
  let ok = false;
  try {
    if (g.fajlok.length === 1) ok = await pdfFeltoltes('bolti', g.fajlok[0], g.szovegek[0]);
    else {
      const k = 1 - g.boltiI;
      ok = await pdfFeltoltes('bolti', g.fajlok[g.boltiI], g.szovegek[g.boltiI]);
      ok = (await pdfFeltoltes('kedvezmenyes', g.fajlok[k], g.szovegek[k])) && ok;
    }
  } catch (err) {
    uzenetToast(`Az árak átvétele nem sikerült: ${err.message}`, 'hiba');
  } finally {
    AN.csakHianyzo = false;
  }
  AN.fuggo = null;
  anRajzol();
  if (ok) { uzenetToast('Árak alkalmazva a listára.'); aoFiokZar(); }
}

// Egy feltöltés (PDF vagy bemásolt szöveg) eltávolítása megerősítés után: az árai, mennyiségei és felvett tételei törlődnek.
async function feltoltesTorles(forras) {
  const nev = allapot.feltoltesek[forras]?.fajl || FORRAS_NEV[forras];
  if (!(await megerosit('PDF eltávolítása', `Eltávolítod: ${nev}? Az általa beírt árak, mennyiségek és felvett tételek törlődnek.`, 'Eltávolítás'))) return;
  visszavon(forras);
  const el = $(forras === 'szoveg' ? 'beolvasas-eredmeny' : `eredmeny-${forras}`);
  if (el) el.innerHTML = '<p class="muted">Eltávolítva.</p>';
  anyagValtozott();
}

// + Anyag fiók: keresés az ismert tételnevek között (könyvtár, plusz tételek, ármemória…), − db + léptetővel.
function anKeresoRajzol() {
  const el = $('an-talalatok');
  if (!el) return;
  const q = normalSzoveg($('an-kereso').value.trim());
  const most = new Map((allapot.anyag?.sorok ?? []).map((s) => [tetelKulcs(s), s.mennyiseg]));
  let lista = [...ismertNevek()].map(([cikk, egyseg]) => ({ cikk, egyseg, k: tetelKulcs({ cikk, egyseg }) }));
  if (q) {
    const szavak = q.split(/\s+/);
    lista = lista.filter((t) => { const n = normalSzoveg(t.cikk); return szavak.every((w) => n.includes(w)); });
  } else lista = lista.filter((t) => most.has(t.k));
  const rend = new Intl.Collator('hu', { numeric: true, sensitivity: 'base' });
  lista.sort((a, b) => (most.has(b.k) - most.has(a.k)) || rend.compare(a.cikk, b.cikk));
  const tobb = lista.length > 40;
  lista = lista.slice(0, 40);
  el.innerHTML = (q ? '' : `<li class="muted bp-ures">${lista.length ? 'Gépelj be egy anyagnevet, vagy állítsd a listán lévő tételeket:' : 'Gépelj be egy anyagnevet (pl. csőhéj, szifon, flexibilis).'}</li>`)
    + lista.map((t) => {
      const db = most.get(t.k) ?? 0;
      const ar = allapot.arak[t.k]?.bolti ?? allapot.armemoria[t.k]?.bolti;
      return `<li class="an-talalat${db ? ' van' : ''}">
        <span class="bp-sor-nev"><b>${escape(t.cikk)}</b><small>${escape(t.egyseg)}${Number.isFinite(ar) ? ` · ${anSzam(ar)} Ft/${escape(t.egyseg)}` : ''}</small></span>
        <span class="bp-lepteto"><button type="button" data-an-lep="${escape(t.k)}" data-d="-1" aria-label="Kevesebb: ${escape(t.cikk)}"${db ? '' : ' disabled'}>−</button>
          <b aria-live="polite">${ft.format(db)}</b>
          <button type="button" data-an-lep="${escape(t.k)}" data-d="1" aria-label="Több: ${escape(t.cikk)}">+</button></span>
      </li>`;
    }).join('')
    + (q && !lista.length ? '<li class="muted bp-ures">Nincs ilyen ismert tétel – vedd fel lent kézzel.</li>' : '')
    + (tobb ? '<li class="muted bp-ures">Több találat is van – pontosíts a keresésen.</li>' : '');
}

// Árrés fiók: mód (bolti listaár / + % / + fix Ft), érték és élő összesítő.
function anArresRajzol(a = allapot.munkadij ? aktAjanlat() : null) {
  if (!$('an-arres-osszeg')) return;
  const mod = adatokForm.elements['ajanlat.anyagArresMod']?.value || '';
  for (const g of document.querySelectorAll('[data-an-arres-mod]')) g.setAttribute('aria-pressed', String(g.dataset.anArresMod === mod));
  $('an-arres-mezo').hidden = !mod;
  kiir('an-arres-cimke', mod === 'ft' ? 'Felár az anyagra összesen (Ft)' : 'Felár a bolti árra (%)');
  const inp = $('an-arres-ertek');
  if (document.activeElement !== inp) inp.value = adatokForm.elements['ajanlat.anyagArres']?.value ?? '';
  const o = arresOsszegzes(a);
  kiir('an-arres-magyar', csakMunkadijMod() ? 'Csak munkadíjas ajánlat: az anyag nem kerül az árba.'
    : mod ? 'A felár a tételek bruttó egységárába épül be – az ügyfél csak a végső egységárat látja.'
      : 'Az ügyfél a bolti (lista) árat fizeti; az árrés a bolti és a kedvezményes (beszerzési) ár különbsége.');
  $('an-arres-osszeg').innerHTML = `<div><dt>Beszerzési költség</dt><dd>${penz(o.beszerzes)}</dd></div>
    <div class="an-arres-fo"><dt>Árrés${o.szazalek !== null ? ` (${String(o.szazalek).replace('.', ',')}%)` : ''}</dt><dd>${penz(o.arres)}</dd></div>
    <div class="an-arres-ugyfel"><dt>Ügyfélnek számolt anyag</dt><dd>${penz(o.ugyfelnek)}</dd></div>`;
}

function anyagNezetBekotes() {
  const nezet = $('nezet-anyag');
  $('an-reszletes').addEventListener('click', () => {
    AN.reszletes = !AN.reszletes;
    try { localStorage.setItem(AN_RESZLETES_KULCS, AN.reszletes ? '1' : '0'); } catch { /* nem kötelező */ }
    anRajzol();
    if (AN.reszletes) megjelenitArTabla(true);
  });
  $('an-bolt-kuldes').addEventListener('click', () => boltKuldes());
  $('an-pdf-kuldes').addEventListener('click', () => { aoFiokZar(); boltKuldes(); });
  // a lista: sor koppintás → szerkesztő; kategória nyitás/csukás; törlés; duplikátum → részletes nézet
  const lista = $('an-lista');
  lista.addEventListener('toggle', (ev) => {
    const d = ev.target.closest?.('[data-an-csoport]');
    if (d) AN.csoportok[d.dataset.anCsoport] = d.open;
  }, true);
  nezet.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-an-reszletes-nyit]')) {
      AN.reszletes = true;
      try { localStorage.setItem(AN_RESZLETES_KULCS, '1'); } catch { /* nem kötelező */ }
      anRajzol();
      megjelenitArTabla(true);
      return;
    }
    const sor = ev.target.closest('[data-an-sor]');
    if (sor) {
      AN.nyitott = AN.nyitott === sor.dataset.anSor ? null : sor.dataset.anSor;
      anRajzol();
      lista.querySelector('.an-szerk input[name="mennyiseg"]')?.focus({ preventScroll: true });
      return;
    }
    const torles = ev.target.closest('[data-an-torles]');
    if (torles) {
      const k = torles.dataset.anTorles;
      const p = allapot.plusz.find((t) => tetelKulcs(t) === k);
      const s = allapot.anyag.sorok.find((x) => tetelKulcs(x) === k);
      // a plusz tétel végleg törlődik (megerősítéssel); a listatétel a „Törölt tételek” közül visszahozható
      if (p && s?.plusz && !(await megerosit('Tétel törlése', `Törlöd az anyaglistáról: „${p.cikk}”?`))) return;
      AN.nyitott = null;
      anyagMennyisegBeallit(k, 0);
    }
  });
  lista.addEventListener('submit', (ev) => {
    const f = ev.target.closest('[data-an-szerk]');
    if (!f) return;
    ev.preventDefault();
    const k = f.dataset.anSzerk;
    const s = allapot.anyag.sorok.find((x) => tetelKulcs(x) === k);
    const menny = Number(String(f.elements.mennyiseg.value).replace(',', '.'));
    const arMost = allapot.arak[k]?.bolti;
    const arUj = f.elements.ar.value.trim();
    AN.nyitott = null;
    document.activeElement?.blur?.();
    if (arUj !== String(arMost ?? '')) anyagArBeallit(k, arUj);
    if (s && Number.isFinite(menny) && menny !== s.mennyiseg) anyagMennyisegBeallit(k, menny);
    else anRajzol();
  });
  // Bolti PDF fiók
  $('an-pdf').addEventListener('change', (ev) => {
    const fajlok = [...(ev.target.files ?? [])];
    ev.target.value = '';
    if (fajlok.length) anPdfValaszt(fajlok);
  });
  $('an-alkalmaz-gomb').addEventListener('click', anPdfAlkalmaz);
  $('an-pdf-fajlok').addEventListener('click', (ev) => {
    if (ev.target.closest('[data-an-fuggo-torles]')) { AN.fuggo = null; anPdfRajzol(); return; }
    const b = ev.target.closest('[data-an-pdf-torles]');
    if (b) feltoltesTorles(b.dataset.anPdfTorles);
  });
  // + Anyag fiók
  $('an-kereso').addEventListener('input', anKeresoRajzol);
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-ao-fiok-nyit="ananyag"]')) anKeresoRajzol();
    if (ev.target.closest('[data-ao-fiok-nyit="anarres"]')) anArresRajzol();
    if (ev.target.closest('[data-ao-fiok-nyit="anpdf"]')) anPdfRajzol();
  });
  $('an-talalatok').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-an-lep]');
    if (!b) return;
    const k = b.dataset.anLep;
    const most = allapot.anyag.sorok.find((s) => tetelKulcs(s) === k)?.mennyiseg ?? 0;
    anyagMennyisegBeallit(k, Math.max(0, most + Number(b.dataset.d)));
    anKeresoRajzol();
  });
  $('an-kezi-urlap').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const cikk = f.elements.cikk.value.trim().replace(/\s+/g, ' ');
    if (!cikk) return;
    const egyseg = f.elements.egyseg.value || 'db';
    const menny = Math.max(0, Number(String(f.elements.mennyiseg.value).replace(',', '.')) || 1);
    const k = tetelKulcs({ cikk, egyseg });
    const meglevo = allapot.plusz.find((t) => tetelKulcs(t) === k);
    if (meglevo) { meglevo.mennyiseg = Math.round((meglevo.mennyiseg + menny) * 1000) / 1000; meglevo.source = 'manual'; ment(PLUSZ_KULCS, allapot.plusz); }
    else pluszHozzaad({ cikk, egyseg, mennyiseg: menny });
    const ar = f.elements.ar.value.trim();
    if (ar !== '' && !Number.isNaN(parseSzam(ar))) {
      allapot.arak[k] = { ...allapot.arak[k], bolti: Math.max(0, Math.round(parseSzam(ar))) };
      becslesLevetel(k, ['bolti']);
      ment(ARAK_KULCS, allapot.arak);
      armemoriaRogzites({ [k]: allapot.arak[k] });
    }
    f.reset();
    anyagValtozott();
    anKeresoRajzol();
    uzenetToast(`Felvéve: ${cikk}`);
  });
  // Árrés fiók
  $('ao-fiok-anarres').addEventListener('click', (ev) => {
    const g = ev.target.closest('[data-an-arres-mod]');
    if (!g) return;
    adatMezoIras('ajanlat.anyagArresMod', g.dataset.anArresMod);
    megjelenitKimenetek();
    if (g.dataset.anArresMod) $('an-arres-ertek').focus({ preventScroll: true });
  });
  $('an-arres-ertek').addEventListener('input', (ev) => {
    adatMezoIras('ajanlat.anyagArres', ev.target.value);
    megjelenitKimenetek();
  });
}

// ---- Kimenetek ----

// Ha már van bolti árajánlat (PDF vagy bemásolt szöveg), az az irányadó: a lista azon
// tételei, amiknek nincs bolti áruk (nem szerepelnek a bolt válaszában), kimaradnak az
// ajánlatból. Ha kézzel árat kapnak, visszakerülnek.
const boltiArVan = (s) => Number.isFinite(allapot.arak[tetelKulcs(s)]?.bolti);
const boltValaszVan = () => Boolean(allapot.feltoltesek.bolti || allapot.feltoltesek.szoveg);
function ajanlatSorok() {
  return boltValaszVan() ? allapot.anyag.sorok.filter(boltiArVan) : allapot.anyag.sorok;
}

// Az "E-mail az ügyfélnek" gomb címe: előre megírt levél az ügyfél címére.
// ---- Ismert tételnevek: javaslat gépeléskor, hogy ugyanaz a tétel ne legyen kétféle néven ----

// Minden név, ami már előfordult: könyvtár, plusz tételek, munkák és gerinc anyaga, anyaglista, ármemória.
function ismertNevek() {
  const m = new Map();
  const add = (cikk, egyseg) => { if (cikk && !m.has(cikk)) m.set(cikk, egyseg || 'db'); };
  for (const s of allapot.anyag?.sorok ?? []) add(s.cikk, s.egyseg);
  for (const sorok of allapot.konyvtar?.values() ?? []) for (const s of sorok) add(s.cikk, s.egyseg);
  for (const t of allapot.plusz) add(t.cikk, t.egyseg);
  for (const mu of allapot.sajatMunkak) for (const a of mu.anyag ?? []) add(a.cikk, a.egyseg);
  for (const f of Object.values(allapot.munkadijFelulirasok)) for (const a of f?.anyag ?? []) add(a.cikk, a.egyseg);
  for (const sorok of Object.values(allapot.gerincAnyag)) for (const a of sorok ?? []) add(a.cikk, a.egyseg);
  for (const k of Object.keys(allapot.armemoria)) { const [c, e] = k.split('|'); add(c, e); }
  return m;
}

function nevJavaslatBekotes() {
  const lista = document.createElement('datalist');
  lista.id = 'ismert-nevek';
  document.body.append(lista);
  const mezo = (el) => el?.matches?.('.as-cikk, #plusz-uj-cikk');
  const javaslatHely = (el) => el.closest('.anyag-sor') ?? el.closest('form');
  // Fókuszra: a böngésző saját listája (gépelés közben szűkül).
  document.addEventListener('focusin', (ev) => {
    if (!mezo(ev.target)) return;
    lista.innerHTML = [...ismertNevek().keys()].sort((a, b) => a.localeCompare(b, 'hu')).map((n) => `<option value="${escape(n)}">`).join('');
    ev.target.setAttribute('list', 'ismert-nevek');
  });
  let idozito = null;
  document.addEventListener('input', (ev) => {
    if (!mezo(ev.target)) return;
    clearTimeout(idozito);
    const el = ev.target;
    idozito = setTimeout(() => {
      const hely = javaslatHely(el);
      let doboz = hely.nextElementSibling?.classList.contains('nev-javaslat') ? hely.nextElementSibling : null;
      const ismertek = ismertNevek();
      const talalat = hasonloNevek(el.value, [...ismertek.keys()]);
      if (!talalat.length) { doboz?.remove(); return; }
      if (!doboz) {
        doboz = document.createElement('div');
        doboz.className = 'nev-javaslat';
        hely.after(doboz);
      }
      doboz.innerHTML = `<span>Már van hasonló a listában, így írd, hogy egynek számítson:</span>
        ${talalat.map((n) => `<button type="button" class="kicsi button" data-nev="${escape(n)}" data-egyseg="${escape(ismertek.get(n))}">${escape(n)}</button>`).join('')}`;
      doboz.javaslatMezo = el;
    }, 250);
  });
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('.nev-javaslat [data-nev]');
    if (!b) return;
    ev.preventDefault();
    const doboz = b.closest('.nev-javaslat');
    const el = doboz.javaslatMezo;
    if (!el) return;
    el.value = b.dataset.nev;
    // Az egység is igazodjon a meglévőhöz (különben két külön tétel lenne: db és fm).
    const egysegMezo = el.closest('.anyag-sor')?.querySelector('.as-egyseg') ?? (el.id === 'plusz-uj-cikk' ? $('plusz-uj-egyseg') : null);
    if (egysegMezo && b.dataset.egyseg) {
      if (![...egysegMezo.options].some((o) => o.value === b.dataset.egyseg)) egysegMezo.append(new Option(b.dataset.egyseg));
      egysegMezo.value = b.dataset.egyseg;
    }
    doboz.remove();
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

// ---- Webshop árak: bolti PDF árösszehasonlító ----
// A PDF-et a saját szerver (Cloudflare Worker: worker/webshop-arak.js, vagy helyben: npm run szerver) dolgozza fel,
// és ott fut a webshop-keresés is; az API-kulcsok csak ott vannak. Itt a szerkeszthető lista és az eredmény van.

const WS_KULCS = 'arajanlat.webshop'; // a legutóbbi lista és eredmény – csak ezen az eszközön
const WS_SZERVER_KULCS = 'arajanlat.webshop-szerver'; // { url, jelszo } – csak ezen az eszközön, a mentésbe nem kerül
const WS_MAX_PDF = 10 * 1024 * 1024;
const ws = { szallito: '', fajl: '', netto: false, aiNetto: null, tetelek: [], eredmeny: null, elavult: false, hibas: [], fut: false };

const wsHelyi = () => ['localhost', '127.0.0.1'].includes(location.hostname);
const wsBeallitas = () => ({ url: '', jelszo: '', ...(betoltMentett(WS_SZERVER_KULCS) ?? {}) });
const wsCim = () => wsBeallitas().url || (wsHelyi() ? '/api' : '');
const wsMentes = () => ment(WS_KULCS, {
  szallito: ws.szallito, fajl: ws.fajl, netto: ws.netto, aiNetto: ws.aiNetto, tetelek: ws.tetelek, eredmeny: ws.eredmeny, elavult: ws.elavult,
});
const wsToltes = (szoveg, arany = null) => `<div class="ws-toltes"><span class="ws-porgo" aria-hidden="true"></span><span>${escape(szoveg)}</span></div>
  ${arany === null ? '' : `<div class="ws-sav" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(arany * 100)}"><span style="width:${Math.round(arany * 100)}%"></span></div>`}`;

function wsBeallitasAblak(utana) {
  const b = wsBeallitas();
  szerkesztoAblak({
    cim: 'Webshop árak – kapcsolat',
    leiras: `A webshop-árösszehasonlító Cloudflare Workerének címe (worker/webshop-arak.js) és az ott APP_JELSZO néven megadott jelszó. Csak ezen a telefonon tárolódik.${wsHelyi() ? ' Helyi fejlesztésnél (npm run szerver) a cím üresen hagyható.' : ''}`,
    torzs: `<label class="mezo"><span>Worker címe</span><input name="url" type="url" inputmode="url"${wsHelyi() ? '' : ' required'}
        placeholder="https://webshop-arak.….workers.dev" value="${escape(b.url)}"></label>
      <label class="mezo"><span>Jelszó</span><input name="jelszo" type="password" autocomplete="off"${wsHelyi() ? '' : ' required'} value="${escape(b.jelszo)}"></label>`,
    mentes: (urlap) => {
      const url = urlap.elements.url.value.trim().replace(/\/+$/, '');
      const jo = !url || /^https:\/\//.test(url) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(url);
      if (!jo) { urlap.elements.url.setCustomValidity('https:// kezdetű cím kell.'); urlap.elements.url.reportValidity(); return false; }
      ment(WS_SZERVER_KULCS, { url, jelszo: urlap.elements.jelszo.value });
      if (utana) setTimeout(() => utana(), 0);
      return true;
    },
  });
}

async function wsKeres(ut, init, idoKorlat) {
  const cim = wsCim();
  const b = wsBeallitas();
  const megszakit = new AbortController();
  const idozito = setTimeout(() => megszakit.abort(), idoKorlat);
  try {
    const v = await fetch(`${cim}${ut}`, {
      ...init, signal: megszakit.signal,
      headers: { ...(init.headers ?? {}), ...(b.jelszo ? { Authorization: `Bearer ${b.jelszo}` } : {}) },
    });
    const adat = await v.json().catch(() => ({ hiba: `Váratlan válasz a szervertől (HTTP ${v.status}).` }));
    if (!v.ok || adat.hiba) {
      throw new Error(`${adat.hiba ?? `HTTP ${v.status}`}${v.status === 401 ? ' Ellenőrizd a jelszót (Kapcsolat beállítása).' : ''}`);
    }
    return adat;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Túl sokáig tartott, próbáld újra.');
    if (err instanceof TypeError) throw new Error(`Nem sikerült elérni a szervert (${cim}). Nézd meg a címet a Kapcsolat beállításánál, és hogy van-e internet.`);
    throw err;
  } finally {
    clearTimeout(idozito);
  }
}

async function wsPdfFeltoltes(fajl) {
  const hol = $('ws-pdf-allapot');
  if (!fajl || ws.fut) return;
  if (fajl.type !== 'application/pdf' && !/\.pdf$/i.test(fajl.name)) { hol.innerHTML = '<p class="error">Csak PDF fájl tölthető fel.</p>'; return; }
  if (fajl.size > WS_MAX_PDF) { hol.innerHTML = '<p class="error">A PDF legfeljebb 10 MB lehet.</p>'; return; }
  if (!wsCim()) { wsBeallitasAblak(() => wsPdfFeltoltes(fajl)); return; }
  if (ws.tetelek.length) {
    const v = await kerdes({
      cim: 'Új PDF beolvasása',
      szoveg: `A mostani lista (${ws.tetelek.length} tétel) és az eredmény helyére az új PDF tételei kerülnek.`,
      gombok: [{ felirat: 'Beolvasás', ertek: 'igen', stilus: 'fo' }, { felirat: 'Mégse', ertek: 'nem', stilus: 'masodlagos' }],
    });
    if (v !== 'igen') return;
  }
  ws.fut = true;
  $('ws-pdf').disabled = true;
  hol.innerHTML = wsToltes(`${fajl.name} feldolgozása… (általában 10–40 másodperc)`);
  try {
    const fd = new FormData();
    fd.append('pdf', new File([fajl], fajl.name, { type: 'application/pdf' }));
    const adat = await wsKeres('/pdf-tetelek', { method: 'POST', body: fd }, 180000);
    Object.assign(ws, {
      tetelek: tetelekBeolvasasa(adat.items), netto: Boolean(adat.pricesAreNet), aiNetto: Boolean(adat.pricesAreNet),
      szallito: String(adat.supplierName ?? ''), fajl: fajl.name, eredmeny: null, elavult: false, hibas: [],
    });
    wsMentes();
    csukAllit('ws-feltoltes', false); // az új lista látsszon
    hol.innerHTML = ws.tetelek.length
      ? `<p class="ok-szoveg">${ws.tetelek.length} tétel beolvasva. Nézd át, javítsd, ha kell, aztán keresd meg a legolcsóbb árakat.</p>`
      : '<p class="warn">A PDF-ben nem talált megvásárolható tételt. Ha szkennelt vagy nagyon kusza a PDF, próbáld erősebb modellel (ANTHROPIC_MODEL), vagy vedd fel a sorokat kézzel.</p>';
    wsMegjelenit();
  } catch (err) {
    hol.innerHTML = `<p class="error">${escape(err.message)}</p>`;
  } finally {
    ws.fut = false;
    $('ws-pdf').disabled = false;
    $('ws-pdf').value = '';
  }
}

function wsEredetiSzoveg(t) {
  return t.rawUnitPrice > 0 ? `PDF-ben: ${ft.format(Math.round(t.rawUnitPrice * 100) / 100)} Ft ${ws.netto ? 'nettó' : 'bruttó'}` : '';
}

function wsTetelekHtml() {
  if (!ws.tetelek.length) {
    return ws.fajl ? `<div class="actions kicsi-gombok"><button type="button" class="kicsi button" id="ws-uj-sor" data-ikon="plusz">Sor hozzáadása</button></div>` : '';
  }
  const hibas = new Set(ws.hibas);
  const sorok = ws.tetelek.map((t) => `<tr data-ws-id="${escape(t.id)}"${hibas.has(t.id) ? ' class="ws-hibas"' : ''}>
      <td class="ws-teljes ws-nev-cella" data-cim="Megnevezés"><input data-ws-mezo="name" value="${escape(t.name)}" aria-label="Megnevezés" autocomplete="off"></td>
      <td data-cim="Cikkszám"><input data-ws-mezo="sku" value="${escape(t.sku)}" aria-label="Cikkszám" autocomplete="off"></td>
      <td class="ws-szam" data-cim="Mennyiség"><input data-ws-mezo="quantity" type="text" inputmode="decimal" value="${escape(String(t.quantity).replace('.', ','))}" aria-label="Mennyiség" autocomplete="off"></td>
      <td data-cim="Egység"><input data-ws-mezo="unit" value="${escape(t.unit)}" aria-label="Egység" autocomplete="off"></td>
      <td class="ws-szam" data-cim="Bruttó egységár (Ft)"><input data-ws-mezo="shopUnitPrice" ${FT_MEZO} value="${t.shopUnitPrice ? ezres(t.shopUnitPrice) : ''}" aria-label="Bruttó bolti egységár (Ft)"><span class="ws-eredeti">${escape(wsEredetiSzoveg(t))}</span></td>
      <td class="ws-torol-cella"><button type="button" class="kicsi button ws-torol" data-ws-torol aria-label="Sor törlése: ${escape(t.name || 'üres sor')}" title="Sor törlése">×</button></td>
    </tr>`).join('');
  return `<div class="ws-fej">
      <div><strong>${escape(ws.szallito || 'Kiolvasott tételek')}</strong> <span class="muted">${ws.tetelek.length} tétel${ws.fajl ? ` · ${escape(ws.fajl)}` : ''}</span></div>
      <label class="check"><input type="checkbox" id="ws-netto"${ws.netto ? ' checked' : ''}><span>A PDF árai nettók (+27% ÁFA)</span></label>
    </div>
    ${ws.aiNetto === null ? '' : `<p class="megj" style="margin-top:0">Az AI szerint a PDF árai ${ws.aiNetto ? 'nettók' : 'bruttók'}. Átkapcsoláskor a bruttó ár a PDF-ben álló eredeti árból számolódik újra.</p>`}
    <div class="ws-reszp"><table class="ws-tabla">
      <thead><tr><th>Megnevezés</th><th class="ws-o-cikk">Cikkszám</th><th class="num ws-o-menny">Menny.</th><th class="ws-o-egys">Egység</th><th class="num ws-o-ar">Bruttó egységár (Ft)</th><th class="ws-o-torol"><span class="vh">Törlés</span></th></tr></thead>
      <tbody>${sorok}</tbody>
    </table></div>
    <div class="actions kicsi-gombok"><button type="button" class="kicsi button" id="ws-uj-sor" data-ikon="plusz">Sor hozzáadása</button>
      <button type="button" class="kicsi button" id="ws-lista-torol">Lista törlése</button></div>`;
}

function wsKulonbseg(r) {
  if (r.status === 'not_found') return '–';
  const d = Number(r.unitDifference) || 0;
  if (d === 0) return 'ugyanannyi';
  return `${ft.format(Math.abs(d))} Ft-tal ${d > 0 ? 'olcsóbb' : 'drágább'}`;
}

function wsAjanlatHtml(o) {
  const link = biztonsagosLink(o.link);
  const nev = escape(o.source);
  return `${link ? `<a href="${escape(link)}" target="_blank" rel="noopener noreferrer">${nev}</a>` : nev}`;
}

function wsEredmenyHtml() {
  const e = ws.eredmeny;
  if (!e?.results?.length) return '';
  const o = eredmenyOsszesites(e.results);
  const sorok = e.results.map((r) => {
    const t = r.item ?? {};
    const c = r.cheapestOffer;
    const top = (r.topOffers ?? []).length > 1 ? `<details><summary>Top ${r.topOffers.length} találat</summary><ol>${r.topOffers.map((x) => `<li>${wsAjanlatHtml(x)} – <b>${penz(x.price)}</b><span class="ws-termek">${escape(x.title)}</span></li>`).join('')}</ol></details>` : '';
    const bolt = c
      ? `<span class="ws-bolt">${wsAjanlatHtml(c)}</span> · <b>${penz(c.price)}</b><span class="ws-termek">${escape(c.title)}</span>${top}`
      : '<span class="muted">Nincs megbízható találat</span>';
    return `<tr class="${r.status === 'cheaper_online' ? 'ws-olcsobb' : ''}">
      <td class="ws-teljes" data-cim="Tétel"><b>${escape(t.name ?? '')}</b>${t.sku ? `<span class="ws-termek">Cikkszám: ${escape(t.sku)}</span>` : ''}</td>
      <td class="num" data-cim="Mennyiség">${ft.format(Number(t.quantity) || 0)} ${escape(t.unit ?? '')}</td>
      <td class="num" data-cim="Bolti egységár">${penz(t.shopUnitPrice)}</td>
      <td class="ws-teljes" data-cim="Legolcsóbb webshop">${bolt}</td>
      <td class="num ws-kul" data-cim="Egységár-különbség">${wsKulonbseg(r)}</td>
      <td class="num ws-megt" data-cim="Megtakarítás a tételen">${r.totalSavings > 0 ? penz(r.totalSavings) : '–'}</td>
    </tr>`;
  }).join('');
  const datum = e.datum ? new Date(e.datum).toLocaleString('hu-HU', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  return `<h2 id="ws-cim-3" class="csuk-fej"><span class="ws-lepes">3</span>Eredmény</h2>
    ${ws.elavult ? '<p class="warn">A lista azóta módosult. A friss eredményhez keress újra.</p>' : ''}
    <p>Online olcsóbb: <b class="ok-szoveg">${o.olcsobbDb} tétel</b> · a bolt a jobb: <b>${o.boltJobbDb}</b> · nincs találat: <b>${o.nincsDb}</b>${datum ? ` <span class="muted">(${escape(datum)})</span>` : ''}</p>
    <div class="ws-reszp"><table class="ws-eredmeny-tabla">
      <thead><tr><th>Tétel</th><th class="num">Mennyiség</th><th class="num">Bolti egységár</th><th class="ws-o-bolt">Legolcsóbb webshop</th><th class="num">Egységár-különbség</th><th class="num">Megtakarítás</th></tr></thead>
      <tbody>${sorok}</tbody>
      <tfoot><tr><td colspan="5">Összes megtakarítható összeg</td><td class="num ws-megt">${penz(e.grandTotalSavings ?? o.grandTotalSavings)}</td></tr></tfoot>
    </table></div>
    <p class="megj">A webshop-árak a Google Shopping találatai, szállítási díj nélkül; az irreálisan olcsó vagy drága (más kiszerelésű) találatokat az app kiszűri. Vásárlás előtt a linken ellenőrizd, hogy pontosan ugyanaz a termék-e.</p>`;
}

function wsMegjelenit() {
  $('ws-tetelek').innerHTML = wsTetelekHtml();
  $('ws-kereses').hidden = !ws.tetelek.length;
  const eredmeny = wsEredmenyHtml();
  $('ws-eredmeny').innerHTML = eredmeny;
  $('ws-eredmeny').hidden = !eredmeny;
  csukGombok($('nezet-webshop'));
}

function wsModosult() {
  if (ws.eredmeny && !ws.elavult) {
    ws.elavult = true;
    $('ws-eredmeny').innerHTML = wsEredmenyHtml();
    csukGombok($('nezet-webshop'));
  }
  wsMentes();
}

async function wsOsszehasonlitas() {
  if (ws.fut) return;
  const hol = $('ws-kereses-allapot');
  const { items, hibak } = kuldhetoTetelek(ws.tetelek);
  ws.hibas = hibak.map((i) => ws.tetelek[i].id);
  if (hibak.length) {
    $('ws-tetelek').innerHTML = wsTetelekHtml();
    hol.innerHTML = `<p class="error">${hibak.length} sor hiányos (megnevezés, mennyiség vagy bruttó ár nélkül) – pirossal jelölve. Javítsd vagy töröld őket.</p>`;
    return;
  }
  if (!items.length) return;
  if (!wsCim()) { wsBeallitasAblak(wsOsszehasonlitas); return; }
  const gomb = $('ws-keres');
  ws.fut = true;
  gomb.disabled = true;
  $('ws-tetelek').innerHTML = wsTetelekHtml();
  const results = [];
  try {
    for (const darab of reszletek(items)) {
      hol.innerHTML = wsToltes(`Keresés a webshopokban: ${results.length} / ${items.length} tétel…`, results.length / items.length);
      const adat = await wsKeres('/ar-osszehasonlitas', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: darab }),
      }, 120000);
      results.push(...(adat.results ?? []));
    }
    ws.eredmeny = { results, grandTotalSavings: eredmenyOsszesites(results).grandTotalSavings, datum: new Date().toISOString() };
    ws.elavult = false;
    wsMentes();
    hol.innerHTML = '';
    csukAllit('ws-eredmeny', false); // a friss eredmény látsszon
    wsMegjelenit();
    $('ws-eredmeny').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    hol.innerHTML = `<p class="error">${escape(err.message)}</p>`;
  } finally {
    ws.fut = false;
    gomb.disabled = false;
  }
}

function wsInit() {
  const mentett = betoltMentett(WS_KULCS);
  if (mentett && Array.isArray(mentett.tetelek)) {
    Object.assign(ws, {
      szallito: String(mentett.szallito ?? ''), fajl: String(mentett.fajl ?? ''), netto: Boolean(mentett.netto),
      aiNetto: typeof mentett.aiNetto === 'boolean' ? mentett.aiNetto : null,
      tetelek: mentett.tetelek.filter((t) => t && typeof t.id === 'string'),
      eredmeny: mentett.eredmeny && Array.isArray(mentett.eredmeny.results) ? mentett.eredmeny : null,
      elavult: Boolean(mentett.elavult),
    });
  }
  wsMegjelenit();
  $('ws-beallitas').addEventListener('click', () => wsBeallitasAblak());
  $('ws-pdf').addEventListener('change', (ev) => wsPdfFeltoltes(ev.target.files?.[0]));
  $('ws-keres').addEventListener('click', wsOsszehasonlitas);
  document.addEventListener('click', (ev) => { if (ev.target.closest('[data-ws-nyit]')) nezetValtas('webshop'); });
  const tabla = $('ws-tetelek');
  tabla.addEventListener('input', (ev) => {
    const el = ev.target.closest('[data-ws-mezo]');
    const sor = el?.closest('tr[data-ws-id]');
    const i = sor ? ws.tetelek.findIndex((t) => t.id === sor.dataset.wsId) : -1;
    if (i < 0) return;
    const mezo = el.dataset.wsMezo;
    const t = ws.tetelek[i];
    if (mezo === 'shopUnitPrice') {
      ws.tetelek[i] = bruttoKezi(t, el.value, ws.netto);
      sor.querySelector('.ws-eredeti').textContent = wsEredetiSzoveg(ws.tetelek[i]);
    } else if (mezo === 'quantity') {
      ws.tetelek[i] = { ...t, quantity: ftSzam(el.value) };
    } else {
      ws.tetelek[i] = { ...t, [mezo]: el.value };
    }
    if (ws.hibas.includes(t.id)) { ws.hibas = ws.hibas.filter((x) => x !== t.id); sor.classList.remove('ws-hibas'); }
    wsModosult();
  });
  tabla.addEventListener('change', (ev) => {
    if (ev.target.id !== 'ws-netto') return;
    ws.netto = ev.target.checked;
    ws.tetelek = afaValtas(ws.tetelek, ws.netto);
    $('ws-tetelek').innerHTML = wsTetelekHtml();
    wsModosult();
  });
  tabla.addEventListener('click', async (ev) => {
    const torol = ev.target.closest('[data-ws-torol]');
    if (torol) {
      const id = torol.closest('tr[data-ws-id]')?.dataset.wsId;
      ws.tetelek = ws.tetelek.filter((t) => t.id !== id);
      ws.hibas = ws.hibas.filter((x) => x !== id);
      $('ws-tetelek').innerHTML = wsTetelekHtml();
      $('ws-kereses').hidden = !ws.tetelek.length;
      wsModosult();
      return;
    }
    if (ev.target.closest('#ws-uj-sor')) {
      const uj = { id: ujWsId(), name: '', sku: '', quantity: 1, unit: 'db', rawUnitPrice: null, shopUnitPrice: 0 };
      ws.tetelek.push(uj);
      $('ws-tetelek').innerHTML = wsTetelekHtml();
      $('ws-kereses').hidden = false;
      tabla.querySelector(`tr[data-ws-id="${uj.id}"] [data-ws-mezo="name"]`)?.focus();
      wsModosult();
      return;
    }
    if (ev.target.closest('#ws-lista-torol')) {
      const v = await kerdes({
        cim: 'Lista törlése',
        szoveg: 'A kiolvasott tételek és az összehasonlítás eredménye törlődik.',
        gombok: [{ felirat: 'Törlés', ertek: 'igen', stilus: 'fo' }, { felirat: 'Mégse', ertek: 'nem', stilus: 'masodlagos' }],
      });
      if (v !== 'igen') return;
      Object.assign(ws, { szallito: '', fajl: '', netto: false, aiNetto: null, tetelek: [], eredmeny: null, elavult: false, hibas: [] });
      $('ws-pdf-allapot').innerHTML = '';
      $('ws-kereses-allapot').innerHTML = '';
      wsMentes();
      wsMegjelenit();
    }
  });
}

// ---- AI anyagjavaslat (a saját Cloudflare Workeren át; a kulcs ott van, nem az appban) ----

const AI_MODELLEK = [
  { kod: 'claude-opus-5-5', nev: 'Claude Opus 5.5 – a legalaposabb', ar: [4, 20] },
  { kod: 'claude-sonnet-5-5', nev: 'Claude Sonnet 5.5 – olcsóbb', ar: [2, 10] },
];
const aiBeallitas = () => ({ url: '', jelszo: '', modell: AI_MODELLEK[0].kod, ...betoltMentett(AI_KULCS) });
const FT_PER_DOLLAR = 370;

function aiBeallitasAblak(utana) {
  const b = aiBeallitas();
  szerkesztoAblak({
    cim: 'AI anyagjavaslat – beállítás',
    leiras: 'A Cloudflare Worker címe és a jelszó, amit ott APP_JELSZO néven adtál meg. Csak ezen a telefonon tárolódik.',
    torzs: `<label class="mezo"><span>Worker címe</span><input name="url" type="url" inputmode="url" required
        placeholder="https://ai-javaslat.….workers.dev" value="${escape(b.url)}"></label>
      <label class="mezo"><span>Jelszó</span><input name="jelszo" type="password" required autocomplete="off" value="${escape(b.jelszo)}"></label>
      <label class="mezo"><span>Modell</span><select name="modell">${AI_MODELLEK.map((m) => `<option value="${m.kod}"${m.kod === b.modell ? ' selected' : ''}>${escape(m.nev)}</option>`).join('')}</select></label>
      ${aiElutasitott().length ? `<label class="check"><input type="checkbox" name="felejt"><span>Elutasított javaslatok elfelejtése (${aiElutasitott().length}) – újra javasolhatja őket</span></label>` : ''}`,
    mentes: (urlap) => {
      const url = urlap.elements.url.value.trim().replace(/\/$/, '');
      if (!/^https:\/\//.test(url)) { urlap.elements.url.setCustomValidity('https:// kezdetű cím kell.'); urlap.elements.url.reportValidity(); return false; }
      ment(AI_KULCS, { url, jelszo: urlap.elements.jelszo.value, modell: urlap.elements.modell.value });
      if (urlap.elements.felejt?.checked) ment(AI_ELUTASITOTT_KULCS, []);
      setTimeout(() => utana?.(), 0);
      return true;
    },
  });
}

const aiElutasitott = () => (betoltMentett(AI_ELUTASITOTT_KULCS) ?? []).filter((x) => typeof x === 'string');

// A kéréshez csak a munka adatai mennek: kitöltött tételek, csomagok, anyaglista, ismert tételnevek, leírás.
function aiKeresAdat() {
  const p = olvas();
  const projekt = [];
  for (const label of form.querySelectorAll('.mezolista > label')) {
    const el = label.querySelector('input, select');
    if (!el) continue;
    const nevEl = label.querySelector('.mezo-nev')?.cloneNode(true);
    nevEl?.querySelector('small')?.remove();
    const nev = (nevEl?.textContent ?? el.name).trim();
    if (el.tagName === 'SELECT') { if (el.value !== 'nincs') projekt.push(`${nev}: ${el.selectedOptions[0]?.textContent}`); }
    else if (Number(el.value) > 0) projekt.push(`${nev}: ${el.value}`);
  }
  if (form.elements.puffer?.checked) projekt.push('Puffertartály: igen');
  const csomagok = osszesKiallas().filter((t) => Number(p.kiallasok?.[t.kod]) > 0)
    .map((t) => ({ nev: kiallasCimke(t.nev), db: Number(p.kiallasok[t.kod]), anyag: allapot.konyvtar.get(t.nev) ?? [] }));
  const munkak = (allapot.munkadij?.sorok ?? []).map((m) => ({
    nev: m.tetel, mennyiseg: m.mennyiseg, egyseg: m.egyseg,
    anyag: allapot.munkadijFelulirasok[m.kod]?.anyag ?? allapot.sajatMunkak.find((x) => x.kod === m.kod)?.anyag ?? [],
  })).filter((m) => m.anyag.length);
  for (const at of ['16', '20']) {
    if (Number(p.gerinc?.[at]) > 0) munkak.push({ nev: `Gerinc ${at}-os cső`, mennyiseg: Number(p.gerinc[at]), egyseg: 'fm', anyag: allapot.gerincAnyag[at] ?? gerincAlapAnyag(at) });
  }
  const adat = {
    leiras: $('ai-leiras').value,
    projekt,
    csomagok,
    munkak,
    anyaglista: allapot.anyag.sorok.map((s) => ({ cikk: s.cikk, mennyiseg: s.mennyiseg, egyseg: s.egyseg })),
    ismertNevek: [...ismertNevek()].slice(0, 500).map(([cikk, egyseg]) => ({ cikk, egyseg })),
    elutasitott: aiElutasitott(),
  };
  // A régi (1.) Worker-változat ezekből a mezőkből dolgozik; az újabb a rendszer/uzenet/sema mezőket használja.
  return { ...adat, rendszer: AI_RENDSZER, uzenet: aiUzenet(adat), sema: AI_SEMA, erofeszites: 'high' };
}

async function aiJavaslatKeres() {
  const b = aiBeallitas();
  if (!b.url || !b.jelszo) { aiBeallitasAblak(aiJavaslatKeres); return; }
  const hol = $('ai-eredmeny');
  const gomb = $('ai-keres');
  if (!allapot.anyag.sorok.length && !$('ai-leiras').value.trim() && !allapot.aiKepek.length) {
    hol.innerHTML = '<p class="warn">Adj meg kiállást, munkát, írd le röviden a munkát, vagy csatolj fotót.</p>';
    return;
  }
  gomb.disabled = true;
  hol.innerHTML = `<p class="muted">Az AI dolgozik rajta${allapot.aiKepek.length ? ` (${allapot.aiKepek.length} fotóval)` : ''}… (általában 20–60 másodperc)</p>`;
  const megszakit = new AbortController();
  const idozito = setTimeout(() => megszakit.abort(), 150000);
  try {
    const v = await fetch(b.url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: megszakit.signal,
      body: JSON.stringify({
        ...aiKeresAdat(), jelszo: b.jelszo, modell: b.modell,
        ...(allapot.aiKepek.length ? { kepek: allapot.aiKepek.map(({ media_type, data }) => ({ media_type, data })) } : {}),
      }),
    });
    const adat = await v.json().catch(() => ({ hiba: `Váratlan válasz (HTTP ${v.status}).` }));
    if (!v.ok || adat.hiba) {
      hol.innerHTML = `<p class="error">${escape(adat.hiba ?? `HTTP ${v.status}`)}</p>${v.status === 401 ? '<p class="muted">Ellenőrizd a jelszót a Beállításnál.</p>' : ''}`;
      return;
    }
    const e = adat.eredmeny ?? adat; // a régi Worker közvetlenül adja vissza
    allapot.aiJavaslatok = aiUtofeldolgozas(e.javaslatok, ismertNevek(), aiElutasitott());
    allapot.aiRegiWorker = !adat.verzio;
    const m = AI_MODELLEK.find((x) => adat.modell?.startsWith(x.kod)) ?? AI_MODELLEK.find((x) => x.kod === b.modell);
    const t = adat.tokenek ?? {};
    const koltseg = m ? ((t.input_tokens ?? 0) * m.ar[0] + (t.output_tokens ?? 0) * m.ar[1]) / 1e6 * FT_PER_DOLLAR : 0;
    megjelenitAiJavaslat(e.megjegyzes, koltseg);
  } catch (err) {
    hol.innerHTML = `<p class="error">${err.name === 'AbortError' ? 'Túl sokáig tartott, próbáld újra.' : `Nem sikerült elérni a Workert: ${escape(err.message)}`}</p>
      <p class="muted">Nézd meg a Worker címét a Beállításnál, és hogy van-e internet.</p>`;
  } finally {
    clearTimeout(idozito);
    gomb.disabled = false;
  }
}

function megjelenitAiJavaslat(megjegyzes, koltseg) {
  const lista = allapot.aiJavaslatok ?? [];
  $('ai-eredmeny').innerHTML = `${megjegyzes ? `<p>${escape(megjegyzes)}</p>` : ''}
    ${lista.length ? `<ul class="ai-lista">${lista.map((j, i) => `<li>
        <input type="checkbox"${j.biztos === 'biztos' ? ' checked' : ''} data-ai-i="${i}" aria-label="Felvétel: ${escape(j.cikk)}">
        <span class="ai-nev">${escape(j.cikk)}${j.biztos === 'biztos' ? '<span class="ai-cimke">biztosan kell</span>' : '<span class="ai-cimke ai-talan">talán</span>'}${j.ismert ? '' : '<span class="ai-cimke">új tétel</span>'}</span>
        <span class="ai-menny"><input type="number" min="0" step="any" data-ai-menny="${i}" value="${j.mennyiseg}" aria-label="Mennyiség"> ${escape(j.egyseg)}</span>
        <span class="ai-indok">${escape(j.indok ?? '')}</span>
        <button type="button" class="ai-elvet" data-ai-elvet="${i}" aria-label="Nem kell: ${escape(j.cikk)}" title="Nem kell">×</button>
      </li>`).join('')}</ul>
      <p class="muted" style="font-size:.78rem;margin:0">A „talán” javaslatok nincsenek bepipálva. Ami bepipálatlan marad, azt az AI legközelebb nem javasolja.</p>
      <div class="actions"><button type="button" id="ai-felvesz">Kijelöltek felvétele</button></div>`
      : '<p class="ok-szoveg">Az AI szerint nem hiányzik semmi a listáról.</p>'}
    ${koltseg ? `<p class="muted" style="font-size:.78rem">A kérés becsült ára: kb. ${Math.max(1, Math.round(koltseg))} Ft.</p>` : ''}
    ${allapot.aiRegiWorker ? '<p class="warn" style="font-size:.82rem">A Cloudflare Worker még a régi kódot futtatja, ezért a javaslatok pontatlanabbak. Cseréld le a Worker kódját az új változatra.</p>' : ''}`;
  szakaszOsszegzes();
}

// A listából: egy elfogadott munka kezdése és hossza (napokban). Ha a Google Naptár csatlakoztatva van, ott is frissül.
// ertek: { kezd, napok, kezdesIdo } – a Munkává alakítás így adja át (ott nincsenek mezők a lapon)
async function ajanlatIdoMentes(id, ertek = null) {
  const r = allapot.ajanlatok.find((x) => x.id === id);
  if (!r) return;
  const kezd = ertek ? ertek.kezd : document.querySelector(`[data-ak-kezd="${id}"]`)?.value ?? '';
  const napok = Math.max(1, Math.round(Number(ertek ? ertek.napok : document.querySelector(`[data-ak-napok="${id}"]`)?.value) || 1));
  r.adat ??= {};
  r.adat.adatok ??= {};
  const aj = { ...(r.adat.adatok.ajanlat ?? {}) };
  const kezdesIdo = ertek ? ertek.kezdesIdo ?? aj.kezdesIdo ?? '' : document.querySelector(`[data-ak-kezdes-ido="${id}"]`)?.value ?? aj.kezdesIdo ?? '';
  if (kezd) Object.assign(aj, { idopontTipus: 'kivitelezes', idopont: kezd, idotartam: napok, kezdesIdo });
  else if (aj.idopontTipus === 'kivitelezes') Object.assign(aj, { idopont: '', idotartam: '' });
  r.adat.adatok.ajanlat = aj;
  r.modositva = mostISO();
  let uzenet = kezd ? 'Elmentve.' : 'A kezdés törölve.';
  if (kezd && gnaptarBe() && vanToken()) {
    try {
      const esemeny = naptarEsemeny({ ugyfel: r.adat.adatok.ugyfel ?? { nev: r.ugyfel, cim: r.cim }, ajanlat: aj }, r.osszeg?.vegosszeg ?? 0, r.id);
      const naptarId = gnaptarBeallitas().naptarId;
      let kesz;
      if (aj.naptarEsemeny) {
        try { kesz = await esemenyFrissit(naptarId, aj.naptarEsemeny, esemeny); } catch (err) { if (!err.nincsMeg) throw err; kesz = await esemenyLetrehoz(naptarId, esemeny); }
      } else kesz = await esemenyLetrehoz(naptarId, esemeny);
      aj.naptarEsemeny = kesz.id;
      uzenet = 'Elmentve, a Google Naptárban is.';
      naptarCache.mikor = 0;
    } catch (err) {
      uzenet = `Elmentve, de a Google Naptárba nem került: ${err instanceof BelepesKell ? 'csatlakozz újra.' : err.message}`;
    }
  }
  ajanlatokMentese();
  // ha épp ez az ajánlat van megnyitva, a mezők is frissülnek (különben az automatikus mentés felülírná)
  if (r.id === allapot.aktualisId) {
    kitoltAdatok({ ajanlat: aj });
    adatokForm.dispatchEvent(new Event('input'));
  }
  megjelenitAjanlatok();
  naptarNezetFrissites();
  const allapotEl = document.querySelector(`[data-ak-ido-ment="${id}"]`);
  if (allapotEl) allapotEl.insertAdjacentHTML('afterend', `<span class="muted ak-ido-uzenet">${escape(uzenet)}</span>`);
  return uzenet;
}

// Munkává alakítás: elfogadott, időpont nélküli ajánlatnál a kivitelezés napja(i) és kezdési ideje.
// Mentés után a munka a Naptárban (és ha csatlakozva vagy, a Google Naptárban) látszik, az adatlapon
// a pakolólistával együtt nyílik meg.
async function munkavaAlakitas(id) {
  const r = allapot.ajanlatok.find((x) => x.id === id);
  if (!r) return;
  const most = kivitelezesIdo(r);
  const v = await idoszakValaszto({ kezd: most?.kezd ?? '', napok: most?.napok ?? 1, cim: `${r.ugyfel || 'A munka'} – munkává alakítás`, kizarId: id });
  if (!v) return;
  const kezdesIdo = await kezdesIdoKerdes(most?.ido ?? r.adat?.adatok?.ajanlat?.kezdesIdo ?? '');
  if (kezdesIdo === null) return;
  const uzenet = await ajanlatIdoMentes(id, { kezd: v.kezd, napok: v.napok, kezdesIdo });
  adatlapNyitas(id);
  const hely = document.querySelector('#nezet-adatlap .adatlap-kartya');
  hely?.insertAdjacentHTML('afterend', `<p class="munkava-uzenet ok-szoveg" role="status">Munka ütemezve – a Naptárban látszik. ${escape(uzenet === 'Elmentve.' ? '' : uzenet)}</p>`);
}

// A kezdés ideje (nem kötelező): '' = nincs megadva, null = mégse
function kezdesIdoKerdes(alap = '') {
  return new Promise((kesz) => {
    const hatter = document.createElement('div');
    hatter.className = 'parbeszed-hatter';
    hatter.innerHTML = `<form class="parbeszed munka-urlap munkava-ablak" role="dialog" aria-modal="true" aria-labelledby="mv-cim">
      <h2 id="mv-cim">Mikor kezdesz?</h2>
      <p class="muted" style="margin:0">A kezdés ideje nem kötelező – üresen egész naposként kerül a naptárba.</p>
      <label class="mezo"><span>Kezdés ideje</span><input name="ido" type="time" value="${escape(alap)}"></label>
      <div class="parbeszed-gombok"><button type="submit">Munkává alakítás</button><button type="button" class="button mu-megse">Mégse</button></div>
    </form>`;
    const vege = (v) => { hatter.remove(); document.removeEventListener('keydown', esc); kesz(v); };
    const esc = (ev) => { if (ev.key === 'Escape') vege(null); };
    document.addEventListener('keydown', esc);
    hatter.addEventListener('click', (ev) => { if (ev.target === hatter || ev.target.closest('.mu-megse')) vege(null); });
    hatter.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); vege(ev.target.elements.ido.value); });
    document.body.append(hatter);
  });
}

// ---- Naptár nézet: havi rács, a kiválasztott nap teendői (ajánlatok + Google Naptár) ----
let naptarNezetAllapot = null; // { ev, ho, valasztott: 'ÉÉÉÉ-HH-NN' }
const googleHonapok = new Map(); // 'ÉÉÉÉ-HH' -> { mikor, esemenyek }
const HETNAPOK = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];

// „Csak munka” kapcsoló a naptár tetején: a személyes (Google Naptár) események elrejtése egy koppintással
const CSAK_MUNKA_KULCS = 'arajanlat.naptar-csak-munka';
const csakMunka = () => betoltMentett(CSAK_MUNKA_KULCS) === true;

async function naptarNezetFrissites(googleBetoltes = false) {
  if (!naptarNezetAllapot) { const m = maNap(); naptarNezetAllapot = { ev: +m.slice(0, 4), ho: +m.slice(5, 7), valasztott: m }; }
  const { ev, ho, valasztott } = naptarNezetAllapot;
  const racs = honapRacs(ev, ho);
  const kulcs = `${ev}-${String(ho).padStart(2, '0')}`;
  const google = csakMunka() ? [] : googleHonapok.get(kulcs)?.esemenyek ?? []; // „Csak munka”: a Google-események rejtve
  const esemenyek = osszefesul([...ajanlatNaptarEsemenyek(allapot.ajanlatok), ...feladatNaptarEsemenyek(feladatok())], google);
  const napok = new Map(napokraBontas(esemenyek, racs[0].nap, 42).map((n) => [n.nap, n.esemenyek]));
  const ma = maNap();
  const honapNev = new Intl.DateTimeFormat('hu-HU', { year: 'numeric', month: 'long' }).format(new Date(Date.UTC(ev, ho - 1, 15)));
  const jelek = (lista) => {
    const tipus = (e) => (e.forras === 'ajanlat' ? e.tipus : e.forras === 'feladat' ? e.feladatTipus ?? 'feladat' : cimTipus(e.summary)?.tipus ?? 'google');
    const mutat = lista.slice(0, 3).map((e) => `<span class="nn-jel ${tipus(e)}"></span>`).join('');
    return mutat + (lista.length > 3 ? `<span class="nn-tobb">+${lista.length - 3}</span>` : '');
  };
  const be = gnaptarBe();
  $('naptar-nezet').innerHTML = `<div class="nn-fej">
      <button type="button" class="kicsi button nn-lep" data-nn-lep="-1" aria-label="Előző hónap">‹</button>
      <h2>${escape(honapNev)}</h2>
      <button type="button" class="kicsi button" data-nn-lep="0">Ma</button>
      <button type="button" class="kicsi button nn-lep" data-nn-lep="1" aria-label="Következő hónap">›</button>
    </div>
    ${be ? `<div class="nn-szuro"><button type="button" class="nn-csak-munka" data-nn-csak-munka aria-pressed="${csakMunka()}">${ikon('aktataska')}Csak munka</button>
      <span class="muted">${csakMunka() ? 'Google-események rejtve' : 'Google-események is'}</span></div>` : ''}
    <div class="nn-racs">${HETNAPOK.map((n) => `<div class="nn-hetnap">${n}</div>`).join('')}
      ${racs.map((d, i) => {
        const l = napok.get(d.nap) ?? [];
        const osztaly = [!d.honapban && 'kivul', d.nap === ma && 'ma', d.nap === valasztott && 'valasztott', i % 7 >= 5 && 'hetvege'].filter(Boolean).join(' ');
        return `<button type="button" class="nn-nap ${osztaly}" data-nn-nap="${d.nap}" aria-label="${d.nap}${l.length ? `, ${l.length} bejegyzés` : ''}">
          <span class="nn-szam">${Number(d.nap.slice(8))}</span>${jelek(l)}</button>`;
      }).join('')}</div>
    <div class="nn-jelmagyarazat"><span><i class="nn-jel kivitelezes"></i>Kivitelezés</span><span><i class="nn-jel felmeres"></i>Felmérés</span><span><i class="nn-jel feladat"></i>Feladat</span>${be ? '<span><i class="nn-jel google"></i>Google Naptár</span>' : ''}</div>
    ${be && !vanToken() ? `<div class="actions kicsi-gombok"><button type="button" class="kicsi" data-gnaptar="csatlakozas" data-ikon="naptar">Csatlakozás a Google Naptárhoz</button>
      <span class="muted">${escape(naptarCache.hiba || 'a többi eseményed is itt látszik')}</span></div>` : ''}`;
  // a kiválasztott nap
  // időrendben: elöl az időpont nélküli (egész napos) bejegyzések, utána kezdési idő szerint – az ajánlat
  // kivitelezése a kezdés napján a megadott kezdési időnél áll (nem az egész naposak között)
  const napPerc = (e) => {
    if (e.forras === 'ajanlat' && /^\d{2}:\d{2}$/.test(e.kezdesIdo ?? '') && e.munkanapok?.[0] === valasztott) return Number(e.kezdesIdo.slice(0, 2)) * 60 + Number(e.kezdesIdo.slice(3));
    const { kezd, egesznapos } = esemenyIdo(e);
    if (egesznapos || !Number.isFinite(kezd)) return -1;
    const d = new Date(kezd);
    const nap = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return nap < valasztott ? -1 : d.getHours() * 60 + d.getMinutes(); // előző napról átnyúló: a nap elején
  };
  const napLista = (napok.get(valasztott) ?? []).map((e, i) => [napPerc(e), i, e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
  const cim = new Intl.DateTimeFormat('hu-HU', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date(`${valasztott}T12:00:00`));
  const sor = (e) => {
    const { kezd, vege, egesznapos } = esemenyIdo(e);
    let ido = egesznapos ? 'egész nap' : `${oraPerc(kezd)}–${oraPerc(vege)}`;
    if (e.forras === 'ajanlat' && e.napok > 1) {
      ido = `${e.munkanapok.indexOf(valasztott) + 1}. nap / ${e.napok}`; // munkanap szerint, hétvége nélkül
    }
    // a több napos kivitelezés (saját bejegyzés): hányadik nap, az elsőn a kezdés ideje
    if (e.forras === 'feladat' && e.napok > 1) ido = `${!egesznapos && e.napSzam === 1 ? `${oraPerc(kezd)}-tól\n` : ''}${e.napSzam}. nap / ${e.napok}`;
    if (e.forras === 'ajanlat' && e.kezdesIdo && e.munkanapok?.[0] === valasztott) {
      ido = e.napok > 1 ? `${e.kezdesIdo}-tól\n1. nap / ${e.napok}` : e.kezdesIdo;
    }
    // a kivitelezést a narancs szín jelzi, a „Kivitelezés – ” előtag itt felesleges (a Google Naptárban marad);
    // az „Elfogadva” címke is, hiszen kivitelezés csak elfogadott ajánlatból lesz (a „Kész” látszik)
    // a Google-eseménynél is: ha a címe „Kivitelezés…” / „Felmérés…”, ugyanazt a színt kapja, előtag nélkül
    const gTipus = !e.forras ? cimTipus(e.summary) : null;
    const kiv = (e.forras === 'ajanlat' && e.tipus === 'kivitelezes') || e.feladatTipus === 'kivitelezes';
    const cimSzoveg = gTipus ? gTipus.cim : kiv ? String(e.summary ?? '').replace(/^Kivitelezés\s*[–-]\s*/, '') : e.summary;
    const belso = `<span class="naptar-ido">${escape(ido)}</span><span class="naptar-cim">${escape(cimSzoveg || '(nincs cím)')}
      ${e.location ? `<span class="naptar-hely">${escape(e.location)}</span>` : ''}${e.forras === 'ajanlat' && !(kiv && e.allapot !== 'kesz') ? allapotCimke(e.allapot) : ''}</span>`;
    if (e.forras === 'feladat') {
      return `<li><button type="button" class="naptar-esemeny feladat${e.feladatTipus === 'kivitelezes' ? ' kivitelezes' : ''}${e.kesz ? ' kesz' : ''}" data-feladat-szerk="${escape(e.feladatId)}" title="${e.feladatTipus === 'kivitelezes' ? 'Kivitelezés szerkesztése' : 'Feladat szerkesztése'}">${belso}</button></li>`;
    }
    return e.forras === 'ajanlat'
      ? `<li class="kapcsolattal"><button type="button" class="naptar-esemeny sajat ${e.tipus}" data-teendo-nyit="${escape(e.arajanlatId)}" title="Az ajánlat megnyitása">${belso}</button>${kapcsolatGombok(e.arajanlatId)}</li>`
      : `<li><div class="naptar-esemeny${gTipus ? ` ${gTipus.tipus}` : ''}">${belso}</div></li>`;
  };
  $('naptar-nap').innerHTML = `<div class="nn-nap-fej"><h2 class="kartya-fej" style="text-transform:none">${escape(valasztott === ma ? `Ma, ${cim}` : cim)}</h2>
      <button type="button" class="kicsi button" data-nn-uj data-ikon="plusz">Hozzáadás</button></div>
    ${napLista.length ? `<ul class="naptar-nap-lista">${napLista.map(sor).join('')}</ul>` : '<p class="muted" style="margin:0">Erre a napra nincs bejegyzés. Koppints még egyszer a napra, vagy a Hozzáadás gombra.</p>'}`;
  ikonozas();
  // a hónap Google-eseményei (ha csatlakozva vagy), 2 percig gyorsítótárazva
  if (googleBetoltes && be && vanToken()) {
    const regi = googleHonapok.get(kulcs);
    if (regi && Date.now() - regi.mikor < 120000) return;
    try {
      const tol = new Date(`${racs[0].nap}T00:00:00`);
      const ig = new Date(`${racs.at(-1).nap}T00:00:00`); ig.setDate(ig.getDate() + 1);
      googleHonapok.set(kulcs, { mikor: Date.now(), esemenyek: await esemenyekLista(gnaptarBeallitas().naptarId, tol.toISOString(), ig.toISOString()) });
      naptarCache.hiba = '';
    } catch (err) {
      naptarCache.hiba = err instanceof BelepesKell ? 'Lejárt a belépés, csatlakozz újra.' : err.message;
    }
    naptarNezetFrissites(false);
  }
}

function idoszakGombEsemeny() {
  $('idoszak-gomb').addEventListener('click', async () => {
    const a = olvasAdatok().ajanlat;
    const most = kivitelezesIdo({ adat: { adatok: { ajanlat: a } } });
    const v = await idoszakValaszto({ kezd: most?.kezd ?? '', napok: most?.napok ?? 1, kizarId: allapot.aktualisId });
    if (!v) return;
    adatokForm.elements['ajanlat.idopontTipus'].value = 'kivitelezes';
    idopontMezoIgazitas(v.kezd);
    adatokForm.elements['ajanlat.idotartam'].value = v.napok;
    adatokForm.dispatchEvent(new Event('input'));
  });
}

function naptarNezetEsemenyek() {
  idoszakGombEsemeny();
  const naptarKattintas = (ev) => {
    if (ev.target.closest('[data-nn-csak-munka]')) {
      ment(CSAK_MUNKA_KULCS, !csakMunka());
      naptarNezetFrissites();
      megjelenitKezdolap(); // a Teendők listájában is
      return;
    }
    const lep = ev.target.closest('[data-nn-lep]');
    if (lep) {
      const n = Number(lep.dataset.nnLep);
      if (n === 0) naptarNezetAllapot = null;
      else {
        const uj = honapLep(naptarNezetAllapot, n);
        const elso = `${uj.ev}-${String(uj.ho).padStart(2, '0')}-01`;
        naptarNezetAllapot = { ...uj, valasztott: maNap().slice(0, 7) === elso.slice(0, 7) ? maNap() : elso };
      }
      naptarNezetFrissites(true);
      return;
    }
    const nap = ev.target.closest('[data-nn-nap]');
    if (nap) {
      const d = nap.dataset.nnNap;
      // a már kiválasztott napra újra koppintva: hozzáadás arra a napra (a nap előre ki van töltve)
      if (d === naptarNezetAllapot?.valasztott) { naptarHozzaadas(d); return; }
      const kulon = d.slice(0, 7) !== `${naptarNezetAllapot.ev}-${String(naptarNezetAllapot.ho).padStart(2, '0')}`;
      naptarNezetAllapot = kulon ? { ev: +d.slice(0, 4), ho: +d.slice(5, 7), valasztott: d } : { ...naptarNezetAllapot, valasztott: d };
      naptarNezetFrissites(kulon);
      napPanelLathatova();
      return;
    }
    if (ev.target.closest('[data-nn-uj]')) { naptarHozzaadas(naptarNezetAllapot.valasztott); return; }
    if (ev.target.closest('[data-gnaptar="csatlakozas"]')) gnaptarCsatlakozas();
  };
  // a két kártya a Naptár oldal és a Kezdőlap között vándorol, ezért az esemény rajtuk van, nem az oldalon
  $('naptar-nezet').addEventListener('click', naptarKattintas);
  $('naptar-nap').addEventListener('click', naptarKattintas);
}

// Napra koppintva a nap kártyája (fejléc a Hozzáadás gombbal + az első bejegyzések) feljön, ha a képernyő alján kilógna
// (az alsó sáv alá); a naptár közben a lehető legtöbbet látszik.
function napPanelLathatova() {
  const panel = $('naptar-nap');
  if (!panel || panel.offsetParent === null) return;
  let alja = window.innerHeight;
  for (const el of document.querySelectorAll('.also-menu, .also-osszeg')) {
    const r = el.getBoundingClientRect();
    if (r.height && r.top > 0 && r.top < alja) alja = r.top;
  }
  const r = panel.getBoundingClientRect();
  const kell = r.top + Math.min(r.height, 190) + 12;
  if (kell > alja) window.scrollBy({ top: kell - alja, behavior: 'smooth' });
}

// A naptár (havi rács + a kiválasztott nap) a Naptár oldalon és a Kezdőlapon is látszik: mindig oda kerül, amelyik nyitva van.

// Gyors hozzáadás a Naptárban a kiválasztott napra: megnevezés, időpont, összeg (nem kötelező) – feladatként mentődik
// (a naptárban, a Kezdőlap teendői között és, ha csatlakozva vagy, a Google Naptárban is megjelenik).
function naptarHozzaadas(nap) {
  const napNev = /^\d{4}-\d{2}-\d{2}$/.test(nap ?? '') ? new Intl.DateTimeFormat('hu-HU', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date(`${nap}T12:00:00`)) : '';
  szerkesztoAblak({
    cim: napNev ? `Hozzáadás – ${napNev}` : 'Hozzáadás',
    torzs: `${feladatTipusMezok({})}
      <label class="mezo"><span>Megnevezés</span><input name="nev" required autocomplete="off" placeholder="Pl. csapcsere Kiss Bélánál"></label>
      ${feladatIdoMezok({ datum: nap })}
      <label class="mezo"><span>Összeg (Ft, nem kötelező)</span><input name="bevetel" ${FT_MEZO} placeholder="Pl. 25 000"></label>
      <p class="megj" style="margin:0">Az összeg a kipipáláskor kerül a bevételek közé.</p>`,
    mentes: (urlap) => {
      const e = urlap.elements;
      const nev = e.nev.value.trim().replace(/\s+/g, ' ');
      if (!nev || !e.datum.value) return false;
      const uj = feladatTipusOlvas({ id: `f${ujAzonosito()}`, nev, datum: e.datum.value, ido: e.ido.value, megjegyzes: '', kesz: false,
        bevetel: e.bevetel.value.trim() === '' ? '' : Math.round(ftSzam(e.bevetel.value)), kie: 'kozos' }, urlap);
      feladatokMentese([...feladatok(), uj]);
      feladatFrissites();
      feladatGoogle(uj).then((hiba) => { if (hiba) kerdes({ cim: 'Google Naptár', szoveg: hiba, gombok: [{ felirat: 'Rendben', ertek: 'ok', stilus: 'fo' }] }); feladatFrissites(); });
      setTimeout(() => naptarNezetFrissites(false), 0);
      return true;
    },
  });
  feladatNapokFrissit();
}

// Feladat vagy kivitelezés (ajánlat nélküli munka, pl. egy gyors javítás): a kivitelezés narancssárgán látszik a naptárban.
// Mindkettő lehet több napos (munkanapok, hétvége nélkül). A két ablakban (Hozzáadás, Feladat) ugyanaz a váltó és ugyanazok a mezők.
const feladatTipusMezok = (f) => {
  const kiv = kivitelezesFeladat(f);
  return `<div class="szegmens feladat-tipus" role="group" aria-label="Típus">
      <button type="button" data-ft-tipus="feladat" aria-pressed="${!kiv}">Feladat</button><button type="button" data-ft-tipus="kivitelezes" aria-pressed="${kiv}">Kivitelezés</button></div>
    <input type="hidden" name="tipus" value="${kiv ? 'kivitelezes' : 'feladat'}">`;
};
// Nap · Időpont · Hány napos (− / + léptető), alatta az időszak: „jan. 18. – jan. 22. · 5 munkanap, hétvége nélkül”.
// A Nap az app saját naptáras választójával (idoszakValaszto): látszanak a foglalt napok, és ott a befejező nap is kijelölhető.
const feladatIdoMezok = (f) => `<div class="mezo"><span id="ft-nap-cim">Nap</span>
      <button type="button" class="ft-nap-gomb" data-ft-nap aria-labelledby="ft-nap-cim ft-nap-szoveg"${f.id ? ` data-ft-id="${escape(f.id)}"` : ''}>
        ${ikon('naptar')}<span id="ft-nap-szoveg"></span><span class="ft-nap-nyil" aria-hidden="true">›</span></button>
      <input type="hidden" name="datum" value="${escape(f.datum || maISO())}"></div>
    <div class="ft-ido-sor">
      <label class="mezo"><span>Időpont (nem kötelező)</span><input name="ido" type="time" step="300" value="${escape(f.ido ?? '')}"></label>
      <div class="mezo ft-napok"><span id="ft-napok-cim">Hány napos?</span>
        <div class="ft-lepteto" role="group" aria-labelledby="ft-napok-cim">
          <button type="button" class="button" data-ft-napok="-1" aria-label="Egy nappal kevesebb">−</button>
          <input name="napok" type="number" min="1" max="60" step="1" inputmode="numeric" aria-label="Napok száma" value="${Math.max(1, Math.round(Number(f.napok) || 1))}">
          <button type="button" class="button" data-ft-napok="1" aria-label="Egy nappal több">+</button></div></div>
    </div>
    <p class="ft-idoszak muted" aria-live="polite"></p>`;
function feladatNapokFrissit(urlap = document.querySelector('.parbeszed .ft-napok')?.closest('form')) {
  const kiir = urlap?.querySelector('.ft-idoszak');
  if (!kiir) return;
  const datum = urlap.elements.datum.value;
  const n = Math.min(60, Math.max(1, Math.round(Number(urlap.elements.napok.value) || 1)));
  const napGomb = urlap.querySelector('#ft-nap-szoveg');
  if (napGomb) napGomb.textContent = /^\d{4}-\d{2}-\d{2}$/.test(datum) ? new Intl.DateTimeFormat('hu-HU', { year: 'numeric', month: 'short', day: 'numeric', weekday: 'long' }).format(new Date(`${datum}T12:00:00`)) : 'Válassz napot';
  const napjai = /^\d{4}-\d{2}-\d{2}$/.test(datum) ? feladatNapjai({ datum, napok: n }) : [];
  const d = (x) => new Intl.DateTimeFormat('hu-HU', { month: 'short', day: 'numeric' }).format(new Date(`${x}T12:00:00`));
  kiir.textContent = napjai.length > 1 ? `${d(napjai[0])} – ${d(napjai.at(-1))} · ${napjai.length} munkanap, hétvége nélkül` : 'Egynapos';
  urlap.querySelector('[data-ft-napok="-1"]').disabled = n <= 1;
}
function feladatTipusOlvas(f, urlap) {
  const e = urlap.elements;
  const uj = { ...f };
  if (e.tipus?.value === 'kivitelezes') uj.tipus = 'kivitelezes'; else delete uj.tipus;
  const napok = Math.min(60, Math.max(1, Math.round(Number(e.napok?.value) || 1)));
  if (napok > 1) uj.napok = napok; else delete uj.napok;
  return uj;
}
function feladatTipusEsemeny() {
  document.addEventListener('click', (ev) => {
    const g = ev.target.closest('.parbeszed [data-ft-tipus]');
    if (!g) return;
    const urlap = g.closest('form');
    const kiv = g.dataset.ftTipus === 'kivitelezes';
    for (const x of urlap.querySelectorAll('[data-ft-tipus]')) x.setAttribute('aria-pressed', String(x === g));
    urlap.elements.tipus.value = kiv ? 'kivitelezes' : 'feladat';
    const nev = urlap.elements.nev;
    if (nev) nev.placeholder = kiv ? 'Pl. Molnár Eszter, WC javítás' : 'Pl. csapcsere Kiss Bélánál';
  });
  // Nap: az app naptára (foglalt napok pöttyel); két koppintással a befejező nap is megadható (ez a napok számát is beállítja)
  document.addEventListener('click', async (ev) => {
    const g = ev.target.closest('.parbeszed [data-ft-nap]');
    if (!g) return;
    const urlap = g.closest('form');
    const hatter = urlap.closest('.parbeszed-hatter');
    hatter.hidden = true;
    const v = await idoszakValaszto({ kezd: urlap.elements.datum.value, napok: Number(urlap.elements.napok.value) || 1,
      cim: urlap.elements.nev.value.trim() || (urlap.elements.tipus?.value === 'kivitelezes' ? 'Kivitelezés' : 'Feladat'), kizarFeladatId: g.dataset.ftId ?? null, torolheto: false });
    hatter.hidden = false;
    if (v?.kezd) { urlap.elements.datum.value = v.kezd; urlap.elements.napok.value = Math.min(60, Math.max(1, v.napok || 1)); }
    feladatNapokFrissit(urlap);
    g.focus();
  });
  // Hány napos: − / + léptető és kézi beírás; a dátum változásakor is frissül az időszak
  document.addEventListener('click', (ev) => {
    const g = ev.target.closest('.parbeszed [data-ft-napok]');
    if (!g) return;
    const urlap = g.closest('form');
    const m = urlap.elements.napok;
    m.value = Math.min(60, Math.max(1, (Math.round(Number(m.value)) || 1) + Number(g.dataset.ftNapok)));
    feladatNapokFrissit(urlap);
  });
  document.addEventListener('input', (ev) => {
    if (ev.target.matches?.('.parbeszed [name="napok"], .parbeszed [name="datum"]') && ev.target.form?.querySelector('.ft-napok')) feladatNapokFrissit(ev.target.form);
  });
}

// ---- Google Naptár ----
const gnaptarBeallitas = () => ({ clientId: '', naptarId: '', ...betoltMentett(GNAPTAR_KULCS) });
const gnaptarBe = () => Boolean(gnaptarBeallitas().clientId.trim());
let naptarCache = { mikor: 0, esemenyek: [], hiba: '' };
let gnaptarUzenet = ''; // az Ajánlat lépés naptár-sorában az utolsó művelet eredménye (HTML)
const maNap = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const oraPerc = (ms) => new Intl.DateTimeFormat('hu-HU', { hour: '2-digit', minute: '2-digit' }).format(new Date(ms));

function gnaptarAllapotFrissites(uzenet = '') {
  const be = gnaptarBe();
  $('gnaptar-csatlakozas').disabled = !be;
  $('gnaptar-csatlakozas').lastChild.textContent = vanToken() ? 'Újracsatlakozás' : 'Csatlakozás';
  $('gnaptar-kilepes').hidden = !vanToken();
  kiir('gnaptar-allapot', uzenet || (!be ? 'Add meg a kliensazonosítót.' : vanToken() ? 'Csatlakozva.' : 'Nincs csatlakozva.'));
}

async function naptarBetoltes(eroltetett = false) {
  if (!gnaptarBe()) return;
  if (!vanToken()) return;
  if (!eroltetett && Date.now() - naptarCache.mikor < 120000) return;
  const tol = new Date(`${maNap()}T00:00:00`);
  const ig = new Date(tol.getFullYear(), tol.getMonth(), tol.getDate() + 7);
  try {
    naptarCache = { mikor: Date.now(), esemenyek: await esemenyekLista(gnaptarBeallitas().naptarId, tol.toISOString(), ig.toISOString()), hiba: '' };
  } catch (err) {
    naptarCache = { ...naptarCache, mikor: 0, hiba: err instanceof BelepesKell ? 'Lejárt a belépés, csatlakozz újra.' : err.message };
  }
  gnaptarAllapotFrissites();
}

async function gnaptarCsatlakozas() {
  try {
    await csatlakozas(gnaptarBeallitas().clientId.trim());
    naptarCache.hiba = '';
    gnaptarAllapotFrissites('Csatlakozva.');
    await naptarBetoltes(true);
    naptarNezetFrissites(true);
    { const d = driveAllapot(); if (d.auto && new Date(d.utolso || 0).toDateString() !== new Date().toDateString()) driveMentesMost(); }
    driveAllapotKiir();
    naptarFrissites();
    gnaptarAutoSzinkron();
    return true;
  } catch (err) {
    naptarCache.hiba = err.message;
    gnaptarAllapotFrissites(err.message);
    return false;
  }
}

// Ütközés az Ajánlat lépésnél beírt időponttal (csak ha csatlakozva vagy; nem kér belépést).
let utkozesIdozito = null;
let utkozesKulcs = '';
function utkozesUtemez() {
  // ha az időpont változott, a régi figyelmeztetés azonnal eltűnik; az új ellenőrzés után jön vissza, ha kell
  const a = olvasAdatok().ajanlat;
  const kulcs = `${a.idopontTipus}|${a.idopont}|${a.idotartam}`;
  if (kulcs !== utkozesKulcs) { utkozesKulcs = kulcs; $('gnaptar-utkozes').hidden = true; }
  clearTimeout(utkozesIdozito);
  utkozesIdozito = setTimeout(utkozesEllenorzes, 600);
}
async function utkozesekKeres(esemeny, sajatId) {
  const { kezd, vege } = esemenyIdo(esemeny);
  const lista = await esemenyekLista(gnaptarBeallitas().naptarId, new Date(kezd).toISOString(), new Date(vege).toISOString());
  return utkozesek(esemeny, lista, sajatId);
}
const utkozesSzoveg = (e) => { const x = esemenyIdo(e); return `${x.egesznapos ? 'egész nap' : `${oraPerc(x.kezd)}–${oraPerc(x.vege)}`}: ${e.summary || '(nincs cím)'}`; };
async function utkozesEllenorzes() {
  const hol = $('gnaptar-utkozes');
  const adatok = olvasAdatok();
  const esemeny = naptarEsemeny(adatok);
  if (!gnaptarBe() || !vanToken() || !esemeny) { hol.hidden = true; return; }
  try {
    const ut = await utkozesekKeres(esemeny, adatok.ajanlat.naptarEsemeny);
    hol.hidden = !ut.length;
    hol.innerHTML = ut.length ? `Ebben az időben már van a naptáradban:<ul>${ut.map((e) => `<li>${escape(utkozesSzoveg(e))}</li>`).join('')}</ul>` : '';
  } catch { hol.hidden = true; }
}

async function gnaptarMentes() {
  const gomb = $('gnaptar-mentes');
  if (!vanToken() && !(await gnaptarCsatlakozas())) {
    gnaptarUzenet = `<span class="error">${escape(naptarCache.hiba || 'A belépés nem sikerült.')}</span>`;
    naptarFrissites();
    return;
  }
  if (!allapot.aktualisId) ajanlatMentese(); // így az esemény az ajánlathoz kötődik, a naptárból megnyitható
  const adatok = olvasAdatok();
  const osszeg = allapot.munkadij ? aktAjanlat().vegosszeg : 0;
  const esemeny = naptarEsemeny(adatok, osszeg, allapot.aktualisId);
  if (!esemeny) return;
  const naptarId = gnaptarBeallitas().naptarId;
  const regiId = adatok.ajanlat.naptarEsemeny;
  gomb.disabled = true;
  try {
    const ut = await utkozesekKeres(esemeny, regiId);
    if (ut.length) {
      const v = await kerdes({
        cim: 'Ütközés a naptárban',
        szoveg: `Ebben az időben már van: ${ut.map(utkozesSzoveg).join('; ')}. Mégis felviszed?`,
        gombok: [{ felirat: 'Mégis felviszem', ertek: 'igen', stilus: 'fo' }, { felirat: 'Mégse', ertek: 'nem', stilus: 'masodlagos' }],
      });
      if (v !== 'igen') return;
    }
    let kesz;
    if (regiId) {
      try { kesz = await esemenyFrissit(naptarId, regiId, esemeny); } catch (err) { if (!err.nincsMeg) throw err; kesz = await esemenyLetrehoz(naptarId, esemeny); }
    } else kesz = await esemenyLetrehoz(naptarId, esemeny);
    adatokForm.elements['ajanlat.naptarEsemeny'].value = kesz.id;
    gnaptarUzenet = `<span class="ok-szoveg">${regiId ? 'Frissítve' : 'Bekerült'} a Google Naptárba.</span>${kesz.htmlLink ? ` <a href="${escape(kesz.htmlLink)}" target="_blank" rel="noopener">Megnyitás</a>` : ''}`;
    naptarCache.mikor = 0;
    adatokForm.dispatchEvent(new Event('input'));
  } catch (err) {
    gnaptarUzenet = `<span class="error">${escape(err instanceof BelepesKell ? 'Lejárt a belépés: nyomd meg újra a gombot.' : err.message)}</span>`;
    naptarFrissites();
  } finally {
    gomb.disabled = false;
  }
}

// ---- Elfogadott ajánlatok automatikusan a Google Naptárba ----
// Minden mentés után (kis késleltetéssel) végignézi az ajánlatokat: az elfogadott, időponttal rendelkezőket felviszi,
// ha az időpont vagy az adatok változtak, frissíti; ha az időpontot törlöd vagy az ajánlat már nem elfogadott, az
// automatikusan felvitt eseményt törli. Belépést nem kér magától: ha nincs csatlakozva, a Kezdőlapon szól.
let gszIdozito = null;
let gszFut = false;
let gszUjra = false;
function gnaptarAutoUtemez(kesleltetes = 2500) {
  if (!gnaptarBe()) return;
  clearTimeout(gszIdozito);
  gszIdozito = setTimeout(gnaptarAutoSzinkron, kesleltetes);
}
function gszTeendok() {
  const lista = [];
  for (const r of allapot.ajanlatok) {
    const adatok = r.id === allapot.aktualisId ? olvasAdatok() : r.adat?.adatok;
    if (!adatok?.ajanlat) continue;
    const esemeny = naptarEsemeny(adatok, Number(r.osszeg) || 0, r.id);
    const t = szinkronTeendo({ elfogadva: elfogadott(r.allapot), esemeny, esemenyId: adatok.ajanlat.naptarEsemeny, utolsoKulcs: r.gnaptarKulcs });
    if (t) lista.push({ r, t, esemeny, esemenyId: adatok.ajanlat.naptarEsemeny });
  }
  return lista;
}
function gszEsemenyIdBeallit(r, id) {
  if (r.adat?.adatok?.ajanlat) r.adat.adatok.ajanlat.naptarEsemeny = id;
  if (r.id === allapot.aktualisId) {
    adatokForm.elements['ajanlat.naptarEsemeny'].value = id;
    ment(ADATOK_KULCS, olvasAdatok());
  }
}
async function gnaptarAutoSzinkron() {
  if (!gnaptarBe()) return;
  if (gszFut) { gszUjra = true; return; }
  const teendok = gszTeendok();
  allapot.gszFuggo = teendok.filter((x) => x.t.tipus !== 'torol').length;
  if (!teendok.length || !vanToken()) { gszSavFrissites(); return; }
  gszFut = true;
  allapot.gszHiba = '';
  const naptarId = gnaptarBeallitas().naptarId;
  let valtozott = false;
  try {
    for (const { r, t, esemeny, esemenyId } of teendok) {
      try {
        if (t.tipus === 'torol') {
          await esemenyTorol(naptarId, esemenyId).catch((err) => { if (!err.nincsMeg) throw err; });
          gszEsemenyIdBeallit(r, '');
          delete r.gnaptarKulcs;
        } else {
          let kesz;
          if (t.tipus === 'frissit') {
            try { kesz = await esemenyFrissit(naptarId, esemenyId, esemeny); } catch (err) { if (!err.nincsMeg) throw err; kesz = await esemenyLetrehoz(naptarId, esemeny); }
          } else kesz = await esemenyLetrehoz(naptarId, esemeny);
          gszEsemenyIdBeallit(r, kesz.id);
          r.gnaptarKulcs = t.kulcs;
        }
        valtozott = true;
      } catch (err) {
        if (err instanceof BelepesKell) break;
        allapot.gszHiba = `${r.ugyfel || 'Egy ajánlat'}: ${err.message}`;
      }
    }
  } finally {
    gszFut = false;
  }
  if (valtozott) {
    naptarCache.mikor = 0;
    ment(AJANLATOK_KULCS, allapot.ajanlatok);
    driveAutoUtemez();
    naptarFrissites();
  }
  allapot.gszFuggo = gszTeendok().filter((x) => x.t.tipus !== 'torol').length;
  gszSavFrissites();
  if (gszUjra) { gszUjra = false; gnaptarAutoUtemez(500); }
}
// A Kezdőlapon: ha van elfogadott munka, ami még nincs fent (mert nincs csatlakozva), egy koppintással felkerül.
function gszSavFrissites() {
  const sav = $('gszinkron-sav');
  if (!sav) return;
  const n = gnaptarBe() ? allapot.gszFuggo ?? 0 : 0;
  sav.hidden = !(n > 0 && !vanToken()) && !allapot.gszHiba;
  sav.innerHTML = allapot.gszHiba
    ? `<span>A Google Naptár frissítése nem sikerült – ${escape(allapot.gszHiba)}</span><button type="button" class="kicsi" data-gsz-csatlakozas>Újra</button>`
    : `<span><strong>${n} elfogadott munka</strong> időpontja még nincs a Google Naptárban.</span><button type="button" class="kicsi" data-gsz-csatlakozas data-ikon="naptar">Csatlakozás és feltöltés</button>`;
  ikonozas();
}

async function gnaptarTorles() {
  const id = olvasAdatok().ajanlat.naptarEsemeny;
  if (!id || !(await megerosit('Törlés a naptárból', 'Az esemény törlődik a Google Naptáradból.', 'Törlés'))) return;
  if (!vanToken() && !(await gnaptarCsatlakozas())) return;
  try {
    await esemenyTorol(gnaptarBeallitas().naptarId, id).catch((err) => { if (!err.nincsMeg) throw err; });
    adatokForm.elements['ajanlat.naptarEsemeny'].value = '';
    gnaptarUzenet = '<span class="muted">Törölve a Google Naptárból.</span>';
    naptarCache.mikor = 0;
    adatokForm.dispatchEvent(new Event('input'));
  } catch (err) {
    gnaptarUzenet = `<span class="error">${escape(err.message)}</span>`;
    naptarFrissites();
  }
}

function gnaptarEsemenyek() {
  const g = gnaptarBeallitas();
  $('gnaptar-client').value = g.clientId;
  $('gnaptar-naptar').value = g.naptarId;
  const mentes = () => {
    ment(GNAPTAR_KULCS, { clientId: $('gnaptar-client').value.trim(), naptarId: $('gnaptar-naptar').value.trim() });
    gnaptarAllapotFrissites();
    naptarCache = { mikor: 0, esemenyek: [], hiba: '' };
    naptarFrissites();
    if (gnaptarBe()) gisElotoltes().catch(() => {});
  };
  $('gnaptar-client').addEventListener('change', mentes);
  $('gnaptar-naptar').addEventListener('change', mentes);
  $('gnaptar-csatlakozas').addEventListener('click', gnaptarCsatlakozas);
  $('gnaptar-kilepes').addEventListener('click', () => {
    kijelentkezes();
    naptarCache = { mikor: 0, esemenyek: [], hiba: '' };
    gnaptarAllapotFrissites('Kijelentkezve.');
  });
  $('gnaptar-mentes').addEventListener('click', gnaptarMentes);
  $('gnaptar-torles').addEventListener('click', gnaptarTorles);

  // Az állandó szövegeknél a halvány alapszöveg is szerkeszthető: belekoppintva beíródik a mezőbe;
  // ha változatlanul hagyod el, újra üres lesz (így továbbra is az alapszöveg / a „kimarad” érvényes).
  const alapMezo = (el) => el?.matches?.('.beallitas-mezok textarea[placeholder]') ? el : null;
  const alapSzoveg = (el) => el.placeholder.replace(/^Pl\.\s*/, '');
  document.addEventListener('focusin', (ev) => {
    const el = alapMezo(ev.target);
    if (!el || el.value) return;
    el.value = alapSzoveg(el);
    el.dataset.alapKitoltve = '1';
    requestAnimationFrame(() => el.setSelectionRange(el.value.length, el.value.length));
  });
  document.addEventListener('focusout', (ev) => {
    const el = alapMezo(ev.target);
    if (!el || !el.dataset.alapKitoltve) return;
    delete el.dataset.alapKitoltve;
    if (el.value.trim() === alapSzoveg(el)) { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  // Ha korábban már csatlakozott, a lejárt token helyett az első koppintásra csendben újat kér
  // (a felugró ablakhoz koppintás kell; a beleegyezést nem kérdezi újra, magától bezárul).
  let csendesUtolso = 0;
  document.addEventListener('click', (ev) => {
    if (!gnaptarBe() || vanToken() || !voltCsatlakozva() || Date.now() - csendesUtolso < 10 * 60000) return;
    if (ev.target.closest('[data-gnaptar], [data-gsz-csatlakozas], #gnaptar-csatlakozas, #gnaptar-kilepes')) return;
    csendesUtolso = Date.now();
    gnaptarCsatlakozas();
  }, true);
  gnaptarAllapotFrissites();
  // a belépő ablakhoz a Google szkriptnek előre betöltve kell lennie (különben a böngésző letiltja a felugró ablakot)
  if (gnaptarBe()) gisElotoltes().catch(() => {});
  naptarBetoltes();
}

// ---- Helyszíni fotók az AI anyagjavaslathoz (csak memóriában) ----
function megjelenitAiKepek(uzenet = '') {
  const n = allapot.aiKepek.length;
  $('ai-foto-racs').innerHTML = allapot.aiKepek.map((k, i) => `<li><img src="${k.elonezet}" alt="${escape(k.nev || `${i + 1}. fotó`)}">
    <button type="button" class="ai-foto-torles" data-ai-foto-torol="${i}" aria-label="Fotó törlése" title="Törlés">×</button></li>`).join('');
  const tele = n >= MAX_KEP;
  $('ai-foto').disabled = tele;
  $('ai-foto-gomb').setAttribute('aria-disabled', String(tele));
  $('ai-foto-allapot').textContent = uzenet || (tele ? `Megvan a ${MAX_KEP} fotó, többet nem lehet hozzáadni.` : n ? `${n}/${MAX_KEP} fotó` : '');
  szakaszOsszegzes();
}

function aiFotoEsemenyek() {
  $('ai-foto').addEventListener('change', async (ev) => {
    const fajlok = [...(ev.target.files ?? [])].filter((f) => !f.type || f.type.startsWith('image/'));
    ev.target.value = '';
    if (!fajlok.length) return;
    const fer = elferoKepek(fajlok, allapot.aiKepek.length);
    const kimaradt = fajlok.length - fer.length;
    if (!fer.length) { megjelenitAiKepek(`Megvan a ${MAX_KEP} fotó, többet nem lehet hozzáadni.`); return; }
    $('ai-foto-allapot').textContent = `${fer.length} fotó feldolgozása…`;
    let hibas = 0;
    for (const f of fer) {
      try { allapot.aiKepek.push(await kepTomorites(f)); } catch { hibas += 1; }
    }
    const reszek = [
      kimaradt && `${kimaradt} fotó nem fért bele (legfeljebb ${MAX_KEP}).`,
      hibas && `${hibas} fájl nem olvasható képként.`,
    ].filter(Boolean);
    megjelenitAiKepek(reszek.length ? `${allapot.aiKepek.length}/${MAX_KEP} fotó. ${reszek.join(' ')}` : '');
    if (allapot.aiKepek.length && $('ai-eredmeny').querySelector('.warn')) $('ai-eredmeny').innerHTML = '';
  });
  $('ai-foto-racs').addEventListener('click', (ev) => {
    const g = ev.target.closest('[data-ai-foto-torol]');
    if (!g) return;
    allapot.aiKepek.splice(Number(g.dataset.aiFotoTorol), 1);
    megjelenitAiKepek();
  });
}

function aiEsemenyek() {
  aiFotoEsemenyek();
  $('ai-keres').addEventListener('click', aiJavaslatKeres);
  $('ai-beallitas').addEventListener('click', () => aiBeallitasAblak());
  document.addEventListener('click', (ev) => { if (ev.target.closest('[data-ai-beallitas]')) aiBeallitasAblak(); });
  $('ai-eredmeny').addEventListener('click', (ev) => {
    const elvet = ev.target.closest('[data-ai-elvet]');
    if (elvet) {
      // Egy javaslat elvetése: eltűnik, és legközelebb sem jön.
      const li = elvet.closest('li');
      const j = allapot.aiJavaslatok[Number(elvet.dataset.aiElvet)];
      const elutasitott = aiElutasitott();
      if (j && !elutasitott.includes(j.cikk)) { elutasitott.push(j.cikk); ment(AI_ELUTASITOTT_KULCS, elutasitott.slice(-200)); }
      li.remove();
      if (!$('ai-eredmeny').querySelector('.ai-lista li')) $('ai-eredmeny').innerHTML = '<p class="muted">Minden javaslatot elvetettél.</p>';
      return;
    }
    if (!ev.target.closest('#ai-felvesz')) return;
    let n = 0;
    const elutasitott = aiElutasitott();
    for (const doboz of $('ai-eredmeny').querySelectorAll('[data-ai-i]')) {
      if (!doboz.checked) {
        const j = allapot.aiJavaslatok[Number(doboz.dataset.aiI)];
        if (j && !elutasitott.includes(j.cikk)) elutasitott.push(j.cikk);
        continue;
      }
      const j = allapot.aiJavaslatok[Number(doboz.dataset.aiI)];
      const menny = Number($('ai-eredmeny').querySelector(`[data-ai-menny="${doboz.dataset.aiI}"]`).value) || 0;
      if (!j || !(menny > 0)) continue;
      pluszHozzaad({ cikk: j.cikk.trim(), mennyiseg: menny, egyseg: j.egyseg || 'db', forras: 'ai' });
      n += 1;
    }
    ment(AI_ELUTASITOTT_KULCS, elutasitott.slice(-200));
    frissit();
    megjelenitPlusz();
    megjelenitArTabla(true);
    $('ai-eredmeny').innerHTML = `<p class="ok-szoveg">${n} tétel felvéve a plusz tételek közé.</p>`;
    allapot.aiJavaslatok = [];
  });
}

// "Google Naptárba" gomb.
function naptarFrissites() {
  const adatok = olvasAdatok();
  const kivitelezes = adatok.ajanlat.idopontTipus === 'kivitelezes';
  kiir('idotartam-cimke', kivitelezes ? 'Hány munkanap?' : 'Hány óra?');
  kiir('kezdes-cimke', kivitelezes ? 'Kezdés napja' : 'Kezdés (nap és óra)');
  $('idoszak-gomb').hidden = !kivitelezes;
  $('kezdes-ido-sor').hidden = !kivitelezes;
  // kivitelezésnél kiírja az utolsó napot is
  const ido = kivitelezesIdo({ adat: { adatok } });
  const vege = $('idopont-vege');
  vege.hidden = !ido;
  if (ido) {
    const n = (iso) => new Intl.DateTimeFormat('hu-HU', { month: 'short', day: 'numeric', weekday: 'long' }).format(new Date(`${iso}T12:00:00`));
    vege.textContent = ido.napok > 1 ? `${n(ido.kezd)} – ${n(ido.vege)} (${ido.napok} munkanap, hétvége nélkül)` : `${n(ido.kezd)} (1 munkanap)`;
  }
  const osszeg = allapot.munkadij ? aktAjanlat().vegosszeg : 0;
  const link = naptarLink(adatok, osszeg);
  const a = $('naptar-link');
  a.href = link ?? '#';
  a.setAttribute('aria-disabled', String(!link));
  // Google Naptár összekötéssel: közvetlen mentés / frissítés / törlés a link helyett
  const be = gnaptarBe();
  const esemenyId = adatok.ajanlat.naptarEsemeny;
  a.hidden = be;
  $('gnaptar-mentes').hidden = !be;
  $('gnaptar-mentes').disabled = !link;
  $('gnaptar-mentes').lastChild.textContent = esemenyId ? 'Frissítés a Google Naptárban' : 'Mentés a Google Naptárba';
  $('gnaptar-torles').hidden = !be || !esemenyId;
  if (be && gnaptarUzenet) $('naptar-tipp').innerHTML = gnaptarUzenet;
  else kiir('naptar-tipp', !link ? 'Adj meg kezdést, és egy koppintással bekerül a naptáradba.'
    : be && aktualisElfogadott() ? (esemenyId ? 'Elfogadott ajánlat: benne van a Google Naptáradban, és ha módosítod az időpontot vagy az adatokat, magától frissül.'
      : vanToken() ? 'Elfogadott ajánlat: néhány másodpercen belül magától bekerül a Google Naptáradba.' : 'Elfogadott ajánlat: amint csatlakozol a Google-höz, magától bekerül a naptáradba.')
    : be && esemenyId ? 'Benne van a Google Naptáradban. Ha elfogadják az ajánlatot, ezután magától frissül; addig a gombbal frissítheted.'
      : `${kivitelezes ? 'Egész napos esemény' : 'Időpont'}, címmel és az ajánlat adataival.`);
  if (be) utkozesUtemez(); else $('gnaptar-utkozes').hidden = true;
}

const aktualisElfogadott = () => { const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId); return Boolean(r && elfogadott(r.allapot)); };

function ugyfelEmailFrissites() {
  naptarFrissites();
  if (!allapot.munkadij) return;
  const level = ugyfelLevel(aktAjanlat(), olvasAdatok());
  $('email-ugyfel').href = mailtoLink(level);
  $('email-ugyfel').title = level.cimzett ? `Címzett: ${level.cimzett}` : 'Az ügyfél e-mail címét az Ajánlat adatainál adhatod meg';
}

// ---- Ajánlat-modulok: kiválasztható szöveges blokkok a „Munka tartalma” részbe ----
const modulBeallitas = () => betoltMentett(MODUL_KULCS) ?? {};
const aktivModulok = () => modulLista(modulBeallitas());
const modulKodok = () => String(adatokForm.elements['ajanlat.modulok']?.value || '').split(',').filter(Boolean);

function modulKodokBeallit(kodok) {
  adatokForm.elements['ajanlat.modulok'].value = [...new Set(kodok)].join(',');
  adatokForm.dispatchEvent(new Event('input'));
  megjelenitKimenetek();
}

function megjelenitModulValaszto() {
  const hol = $('modul-valaszto');
  if (!hol) return;
  const lista = aktivModulok();
  const valasztott = modulKodok();
  const javasolt = modulJavaslat(allapot.munkadij?.sorok ?? []).filter((k) => lista.some((m) => m.kod === k));
  const hianyzo = javasolt.filter((k) => !valasztott.includes(k));
  hol.innerHTML = `<div class="munka-javaslat"><h3>Ajánlat-modulok</h3>
    <p class="megj">Jelöld be, mely munkák kerüljenek az ajánlatba (mit tartalmaz, mit nem) – a munka sorrendjében jelennek meg.</p>
    <div class="csomagok"><span class="csomag-cim">Csomagok</span><div class="csomag-sor">${csomagLista(modulBeallitas(), lista).map((c) => `<span class="csomag${csomagEgyezik(c, valasztott) ? ' aktiv' : ''}">
      <button type="button" class="csomag-gomb" data-csomag="${c.kod}" aria-pressed="${csomagEgyezik(c, valasztott)}" title="${escape(c.modulok.map((k) => lista.find((m) => m.kod === k)?.cim).join(', '))}">${ikon(c.ikon)}<span>${escape(c.nev)}</span><span class="csomag-db">${c.modulok.length}</span></button>
      <button type="button" class="csomag-torol" data-csomag-torol="${c.kod}" aria-label="${c.alap ? 'Elrejtés' : 'Törlés'}: ${escape(c.nev)}">×</button></span>`).join('')}
      ${valasztott.length > 1 && !csomagLista(modulBeallitas(), lista).some((c) => csomagEgyezik(c, valasztott)) ? '<button type="button" class="csomag-gomb csomag-uj" data-csomag-uj>+ Kijelöltek mentése csomagként</button>' : ''}</div></div>
    ${hianyzo.length ? `<button type="button" class="kicsi modul-javasolt-gomb" data-modul-javasolt data-ikon="szikra">A projekt alapján javasolt: ${escape(lista.filter((m) => hianyzo.includes(m.kod)).map((m) => modulRovidNev(m)).join(', '))} – bejelölöm</button>` : ''}
    <div class="mj-lista">${lista.map((m) => {
      const be = valasztott.includes(m.kod);
      return `<div class="mj-opcio modul-opcio${be ? ' valasztva' : ''}"><label class="modul-cimke"><input type="checkbox" data-modul="${m.kod}"${be ? ' checked' : ''}><span class="modul-ikon">${ikon(m.ikon ?? 'csavarkulcs')}</span>
        <span><b>${escape(m.cim)}${javasolt.includes(m.kod) ? ' <span class="modul-jel">javasolt</span>' : ''}${m.modositott || !m.alap ? ' <span class="modul-jel sajat">saját</span>' : ''}</b>
        <span class="muted">${escape(m.leiras || '')}</span></span></label>
        <button type="button" class="link-gomb modul-szerk" data-modul-szerk="${m.kod}" aria-label="Szöveg szerkesztése: ${escape(m.cim)}">${ikon('ceruza')}</button></div>`;
    }).join('')}</div>
    ${valasztott.length > 1 ? `<label class="check modul-burkolas"><input type="checkbox" data-menet-burkolas${adatokForm.elements['ajanlat.menetBurkolas'].value !== 'nem' ? ' checked' : ''}><span>A munka menetében a burkolás (más szakember) is látszódjon</span></label>` : ''}
    <div class="modul-lab"><button type="button" class="kicsi button" data-modul-uj data-ikon="plusz">Saját modul</button>
      ${valasztott.length ? `<button type="button" class="link-gomb" data-modul-mind-ki>Kijelölés törlése</button>` : ''}</div></div>`;
  ikonozas();
}

function modulAblak(kod = null) {
  const b = modulBeallitas();
  const m = kod ? aktivModulok().find((x) => x.kod === kod) : { cim: '', leiras: '', tartalmazza: [], nemTartalmazza: [], alap: false };
  if (!m) return;
  szerkesztoAblak({
    cim: kod ? 'Modul szövege' : 'Saját modul',
    leiras: 'Egy mondat arról, mi a munka, majd mit tartalmaz és mit nem. Árat nem tartalmaz. Minden ajánlatra érvényes.',
    torzs: `<label class="mezo"><span>Cím</span><input name="cim" required value="${escape(m.cim)}" placeholder="Pl. Bontás és előkészítés"></label>
      <label class="mezo"><span>Ikon az ajánlaton</span><select name="ikon">${MODUL_IKONOK.map(([k, n]) => `<option value="${k}"${(m.ikon ?? 'csavarkulcs') === k ? ' selected' : ''}>${escape(n)}</option>`).join('')}</select></label>
      <label class="mezo"><span>Mi a munka? (egy mondat)</span><textarea name="leiras" rows="2">${escape(m.leiras ?? '')}</textarea></label>
      <label class="mezo"><span>Tartalmazza (soronként egy pont)</span><textarea name="tartalmazza" rows="5">${escape(m.tartalmazza.join('\n'))}</textarea></label>
      <label class="mezo"><span>Nem tartalmazza (soronként egy pont)</span><textarea name="nemTartalmazza" rows="4">${escape(m.nemTartalmazza.join('\n'))}</textarea></label>
      ${m.alap ? '' : `<label class="mezo"><span>Helye az ajánlatban</span><select name="hely"><option value="0">Elsőként</option>
        ${aktivModulok().filter((x) => x.kod !== kod).map((x) => `<option value="${x.sorrend + 0.1}"${(m.sorrend === undefined ? x.kod === aktivModulok().filter((y) => y.kod !== kod).at(-1)?.kod : x.sorrend < m.sorrend && !aktivModulok().some((y) => y.kod !== kod && y.sorrend > x.sorrend && y.sorrend < m.sorrend)) ? ' selected' : ''}>${escape(x.cim)} után</option>`).join('')}</select></label>`}`,
    modositott: Boolean(m.alap && m.modositott),
    visszaallitas: () => { const fel = { ...(b.felulirasok ?? {}) }; delete fel[kod]; ment(MODUL_KULCS, { ...b, felulirasok: fel }); modulValtozas(); },
    torles: kod ? { felirat: m.alap ? 'Modul elrejtése' : 'Modul törlése', kerdes: m.alap ? 'Elrejted ezt a modult a listából? (A Beállításokban visszahozható.)' : 'Törlöd ezt a saját modult?', vegrehajt: () => {
      if (m.alap) ment(MODUL_KULCS, { ...b, rejtett: [...new Set([...(b.rejtett ?? []), kod])] });
      else ment(MODUL_KULCS, { ...b, sajat: (b.sajat ?? []).filter((x) => x.kod !== kod) });
      modulKodokBeallit(modulKodok().filter((k) => k !== kod));
      modulValtozas();
    } } : null,
    mentes: (urlap) => {
      const e = urlap.elements;
      const uj = { cim: e.cim.value.trim(), ikon: e.ikon.value, leiras: e.leiras.value.trim(), tartalmazza: e.tartalmazza.value.split('\n'), nemTartalmazza: e.nemTartalmazza.value.split('\n') };
      if (!uj.cim) return false;
      if (m.alap) ment(MODUL_KULCS, { ...b, felulirasok: { ...(b.felulirasok ?? {}), [kod]: uj } });
      else {
        const sajat = [...(b.sajat ?? [])];
        const i = sajat.findIndex((x) => x.kod === kod);
        // a helye: a választott modul után (köztes sorszám), így a munka sorrendjében jelenik meg
        const hely = Number(e.hely?.value);
        const sorrend = (Number.isFinite(hely) && hely > 0 ? hely : 0.5) + 0.001 * (i >= 0 ? i : sajat.length);
        if (i >= 0) sajat[i] = { ...sajat[i], ...uj, sorrend }; else sajat.push({ kod: `sajat-${ujAzonosito()}`, ...uj, sorrend });
        ment(MODUL_KULCS, { ...b, sajat });
        if (i < 0) modulKodokBeallit([...modulKodok(), sajat.at(-1).kod]);
      }
      modulValtozas();
      return true;
    },
  });
}

// A mostani kijelölés mentése saját csomagként (név bekérésével).
function csomagMentes() {
  const kodok = modulKodok();
  szerkesztoAblak({
    cim: 'Új csomag',
    leiras: `A kijelölt ${kodok.length} modul egy koppintással bejelölhető lesz minden ajánlatnál.`,
    torzs: `<label class="mezo"><span>A csomag neve</span><input name="nev" required placeholder="Pl. Konyha felújítás"></label>
      <label class="mezo"><span>Ikon</span><select name="ikon">${MODUL_IKONOK.map(([k, n]) => `<option value="${k}">${escape(n)}</option>`).join('')}</select></label>`,
    mentes: (urlap) => {
      const nev = urlap.elements.nev.value.trim();
      if (!nev) return false;
      const b = modulBeallitas();
      ment(MODUL_KULCS, { ...b, csomagok: [...(b.csomagok ?? []), { kod: `csomag-${ujAzonosito()}`, nev, ikon: urlap.elements.ikon.value, modulok: kodok }] });
      modulValtozas();
      return true;
    },
  });
}

async function csomagTorles(kod) {
  const b = modulBeallitas();
  const alap = ALAP_CSOMAGOK.some((c) => c.kod === kod);
  const c = csomagLista(b).find((x) => x.kod === kod);
  if (!c || !await megerosit(alap ? 'Csomag elrejtése' : 'Csomag törlése', `${alap ? 'Elrejted' : 'Törlöd'} a(z) „${c.nev}” csomagot?${alap ? ' (A Beállításokban visszahozható.)' : ''} A modulok megmaradnak.`, alap ? 'Elrejtés' : 'Törlés')) return;
  if (alap) ment(MODUL_KULCS, { ...b, rejtettCsomagok: [...new Set([...(b.rejtettCsomagok ?? []), kod])] });
  else ment(MODUL_KULCS, { ...b, csomagok: (b.csomagok ?? []).filter((x) => x.kod !== kod) });
  modulValtozas();
}

function modulValtozas() {
  driveAutoUtemez();
  megjelenitKimenetek();
  megjelenitModulBeallitas();
}

// Beállítások: az elrejtett alapmodulok visszahozása.
function megjelenitModulBeallitas() {
  const hol = $('modul-rejtett');
  if (!hol) return;
  const rejtett = ALAP_MODULOK.filter((m) => (modulBeallitas().rejtett ?? []).includes(m.kod));
  const rejtettCs = ALAP_CSOMAGOK.filter((c) => (modulBeallitas().rejtettCsomagok ?? []).includes(c.kod));
  hol.innerHTML = `${rejtett.length ? `<p class="megj" style="margin:6px 0 4px">Elrejtett ajánlat-modulok:</p>${rejtett.map((m) => `<button type="button" class="kicsi button" data-modul-vissza="${m.kod}" data-ikon="plusz">${escape(m.cim)}</button>`).join(' ')}` : ''}
    ${rejtettCs.length ? `<p class="megj" style="margin:6px 0 4px">Elrejtett csomagok:</p>${rejtettCs.map((c) => `<button type="button" class="kicsi button" data-csomag-vissza="${c.kod}" data-ikon="plusz">${escape(c.nev)}</button>`).join(' ')}` : ''}`;
  ikonozas();
}

function modulEsemenyek() {
  $('modul-valaszto').addEventListener('change', (ev) => {
    const mb = ev.target.closest('[data-menet-burkolas]');
    if (mb) {
      adatokForm.elements['ajanlat.menetBurkolas'].value = mb.checked ? '' : 'nem';
      adatokForm.dispatchEvent(new Event('input'));
      megjelenitKimenetek();
      return;
    }
    const cb = ev.target.closest('[data-modul]');
    if (!cb) return;
    const lista = modulKodok().filter((k) => k !== cb.dataset.modul);
    if (cb.checked) lista.push(cb.dataset.modul);
    modulKodokBeallit(lista);
  });
  $('modul-valaszto').addEventListener('click', (ev) => {
    if (ev.target.closest('[data-modul-javasolt]')) { modulKodokBeallit([...modulKodok(), ...modulJavaslat(allapot.munkadij?.sorok ?? [])]); return; }
    if (ev.target.closest('[data-modul-uj]')) { modulAblak(); return; }
    const cs = ev.target.closest('[data-csomag]');
    if (cs) {
      const c = csomagLista(modulBeallitas(), aktivModulok()).find((x) => x.kod === cs.dataset.csomag);
      // a csomag a kijelölést cseréli; ha már ez van kijelölve, a koppintás törli
      if (c) modulKodokBeallit(csomagEgyezik(c, modulKodok()) ? [] : c.modulok);
      return;
    }
    if (ev.target.closest('[data-csomag-uj]')) { csomagMentes(); return; }
    const ct = ev.target.closest('[data-csomag-torol]');
    if (ct) { csomagTorles(ct.dataset.csomagTorol); return; }
    if (ev.target.closest('[data-modul-mind-ki]')) { modulKodokBeallit([]); return; }
    const sz = ev.target.closest('[data-modul-szerk]');
    if (sz) modulAblak(sz.dataset.modulSzerk);
  });
  document.addEventListener('click', (ev) => {
    const cv = ev.target.closest('[data-csomag-vissza]');
    if (cv) {
      const b = modulBeallitas();
      ment(MODUL_KULCS, { ...b, rejtettCsomagok: (b.rejtettCsomagok ?? []).filter((k) => k !== cv.dataset.csomagVissza) });
      modulValtozas();
      return;
    }
    const v = ev.target.closest('[data-modul-vissza]');
    if (!v) return;
    const b = modulBeallitas();
    ment(MODUL_KULCS, { ...b, rejtett: (b.rejtett ?? []).filter((k) => k !== v.dataset.modulVissza) });
    modulValtozas();
  });
  megjelenitModulBeallitas();
}

// Az anyaglista alapján javasolt munkaleírások (Vízszerelés, Alapszerelés, Szerelvényezés…), egy vagy több választható.
function megjelenitMunkaJavaslat(a) {
  const hol = $('munka-javaslat');
  const javaslatok = munkaJavaslatok(a.anyagLeiras ?? a.anyag);
  if (!javaslatok.length || modulKodok().length) { hol.innerHTML = ''; return; } // modulokkal a munka tartalmát azok adják
  const valasztott = String(adatokForm.elements['ajanlat.munkaLeiras'].value || '').split(',').filter(Boolean);
  // modulok helyett: összecsukva, csak ha már választottál belőle, nyitva
  hol.innerHTML = `<details class="reszlet doboz-reszlet"${valasztott.length ? ' open' : ''}><summary>Modulok nélkül: leírás az anyaglistából <span class="muted">${javaslatok.length} javaslat</span></summary><div class="munka-javaslat">
    <p class="megj">Az anyaglistából ezeket a munkákat ismertem fel. A bejelöltek pontjai a „Munka tartalma” részbe és a bevezetőbe kerülnek.</p>
    <div class="mj-lista">${javaslatok.map((j) => {
      const be = valasztott.includes(j.kod);
      return `<label class="mj-opcio${be ? ' valasztva' : ''}"><input type="checkbox" data-mj="${j.kod}"${be ? ' checked' : ''}>
        <span><b>${escape(j.cim)}</b><span class="muted">${escape(j.leiras)}</span>
        <span class="mj-elonezet">${escape(j.pontok.slice(0, 3).join(' · '))}${j.pontok.length > 3 ? ` · +${j.pontok.length - 3}` : ''}</span></span></label>`;
    }).join('')}</div></div></details>`;
}

function munkaJavaslatEsemeny() {
  $('munka-javaslat').addEventListener('change', (ev) => {
    const cb = ev.target.closest('[data-mj]');
    if (!cb) return;
    const mezo = adatokForm.elements['ajanlat.munkaLeiras'];
    let lista = String(mezo.value || '').split(',').filter(Boolean).filter((k) => k !== cb.dataset.mj);
    if (cb.checked) {
      // a „Vízszerelés (egyben)” és az ütemenkénti leírás (alap-, szerelvényezés) kizárja egymást, hogy ne ismétlődjön
      if (cb.dataset.mj === 'viz') lista = lista.filter((k) => !['alap', 'szer'].includes(k));
      if (['alap', 'szer'].includes(cb.dataset.mj)) lista = lista.filter((k) => k !== 'viz');
      lista.push(cb.dataset.mj);
    }
    mezo.value = lista.join(',');
    adatokForm.dispatchEvent(new Event('input'));
    megjelenitKimenetek();
  });
}

function megjelenitKimenetek() {
  anRajzol();
  megjelenitBecsles();
  kuldesEllenorzes();
  megjelenitBoltok();
  $('anyag-ures').hidden = Boolean(allapot.anyag?.sorok?.length) || allapot.plusz.length > 0;
  if (!allapot.munkadij) return;
  const a = aktAjanlat();
  megjelenitAjanlatOsszefoglalo(a);
  megjelenitModulValaszto();
  megjelenitMunkaJavaslat(a);
  ugyfelEmailFrissites();
  // A fülön: hány tételnek van már bolti ára (a teljes listából).
  const n = allapot.anyag.sorok.length;
  kiir('jelveny-arak', n ? `${allapot.anyag.sorok.filter(boltiArVan).length}/${n}` : '');
  const kimaradt = boltValaszVan() && !csakMunkadijMod() ? allapot.anyag.sorok.filter((s) => !boltiArVan(s)) : [];
  const kimaradtHtml = kimaradt.length ? `<details class="reszlet kimaradt"><summary>${kimaradt.length} listatétel nincs a bolt
    árajánlatában, ezért kimaradt</summary><p class="muted">Ha mégis kell, írd be az árát az Árak lépésnél, és visszakerül.</p>
    <ul class="nem-illesztett">${kimaradt.map((s) => `<li>${escape(s.cikk)} – ${ft.format(s.mennyiseg)} ${escape(s.egyseg)}</li>`).join('')}</ul></details>` : '';
  kiir('sum-anyag', a.csakMunkadij ? '–' : penz(a.anyagBolti || 0));
  lepesjelzoFrissites();
  kiir('sum-vegosszeg', penz(a.vegosszeg || 0));

  const anyagSorok = a.anyag.map((s) => `
    <tr>
      <td>${escape(s.cikk)}</td>
      <td class="num">${ft.format(s.mennyiseg)} ${escape(s.egyseg)}</td>
      <td class="num hide-sm">${penz(s.bolti)}</td>
      <td class="num">${penz(s.boltiOsszeg)}</td>
    </tr>`).join('');
  $('ugyfel').innerHTML = `
    ${a.hianyzoBolti ? `<p class="warn">${a.hianyzoBolti} anyagtételnek nincs bolti ára, az összeg hiányos.</p>` : ''}
    ${kimaradtHtml}
    ${lenyilo('ugyfel-munkadij', `Munkadíj (${a.munkadij.sorok.length} tétel)`, penz(a.munkadij.osszesen), munkadijHtml(a.munkadij))}
    ${a.anyag.length ? lenyilo('ugyfel-anyag', `Anyag (${a.anyag.length} tétel)`, penz(a.anyagBolti), `
    <table>
      <thead><tr><th>Cikk</th><th class="num">Menny.</th><th class="num hide-sm">Egységár</th><th class="num">Összeg</th></tr></thead>
      <tbody>${anyagSorok}</tbody>
      <tfoot><tr><td colspan="2">Anyag összesen</td><td class="hide-sm"></td><td class="num">${penz(a.anyagBolti)}</td></tr></tfoot>
    </table>`) : ''}
    <p class="vegosszeg"><span>Végösszeg</span><span>${penz(a.vegosszeg)}</span></p>
    <p class="muted">Alanyi adómentes, ÁFA nélkül.</p>`;
  kinezetFrissites();
  megjelenitUgyfelElonezet(ugyfelAjanlatHtml(a, olvasAdatok(), ugyfelAjanlatOpciok()));

  const belsoSorok = a.anyag.map((s) => `
    <tr>
      <td>${escape(s.cikk)}<div class="muted">${ft.format(s.mennyiseg)} ${escape(s.egyseg)}</div></td>
      <td class="num">${penz(s.kedvOsszeg)}</td>
      <td class="num hide-sm">${penz(s.boltiOsszeg)}</td>
      <td class="num">${penz(s.haszon)}</td>
    </tr>`).join('');
  $('belso').innerHTML = a.anyag.length === 0 ? '<p class="muted">Nincs anyagtétel.</p>' : `
    ${a.hianyzoKedvezmenyes ? `<p class="warn">${a.hianyzoKedvezmenyes} tételnek nincs kedvezményes ára, a haszon hiányos.</p>` : ''}
    <dl class="osszesito">
      <dt class="profit">Profit</dt><dd class="profit">${penz(a.munkadij.osszesen + (a.haszon || 0))}</dd>
      <dt>– munkadíj</dt><dd>${penz(a.munkadij.osszesen)}</dd>
      <dt>– haszon az anyagon</dt><dd class="anyag-haszon">${penz(a.haszon || 0)}</dd>
      ${(() => { const t = tarsBeallitas(); if (!t) return ''; const o = profitOsztas({ munkadij: a.munkadij.osszesen, anyagHaszon: a.haszon }, t, olvasAdatok().ajanlat.tarsArany ?? '');
        return `<dt>${escape(t.sajatNev)} része</dt><dd>${penz(o.en)}</dd><dt>${escape(t.tarsNev)} része <small>(a munkadíjból)</small></dt><dd>${penz(o.tars)}</dd>`; })()}
      <dt>Ügyfél fizet</dt><dd>${penz(a.vegosszeg)}</dd>
      <dt>Anyagbeszerzés</dt><dd>${penz(a.anyagKedvezmenyes)}</dd>
    </dl>
    ${lenyilo('belso-anyag', `Tételesen (${a.anyag.length})`, `haszon ${penz(a.haszon)}`, `
    <table>
      <thead><tr><th>Cikk</th><th class="num">Beszerzés</th><th class="num hide-sm">Bolti</th><th class="num">Haszon</th></tr></thead>
      <tbody>${belsoSorok}</tbody>
      <tfoot><tr><td>Összesen</td><td class="num">${penz(a.anyagKedvezmenyes)}</td><td class="num hide-sm">${penz(a.anyagBolti)}</td><td class="num">${penz(a.haszon)}</td></tr></tfoot>
    </table>`)}`;
  szakaszOsszegzes();
}

// ---- Mentett ajánlatok ----

const klon = (x) => JSON.parse(JSON.stringify(x));

// ---- Az ügyfélajánlat szövegének kézi átírása az előnézetben ----
// A "Szerkesztés" gombbal az előnézet bármely szövege átírható; a PDF ezt a változatot használja.
// Ha utána az ajánlat adatai (tételek, árak, szövegek) változnak, a kézzel írt változat nem frissül:
// erre figyelmeztet, és az "Eredeti visszaállítása" újra a számolt ajánlatot adja.
let ugyfelSzerkesztes = false;
let szerkesztesElotte = null; // a "Szöveg szerkesztése" megnyomásakori állapot a "Mégse"-hez
function ugyfelSzerkesztettMentes() { ment(UGYFEL_SZOVEG_KULCS, allapot.ugyfelSzerkesztett); automentesUtemez(); }
function megjelenitUgyfelElonezet(generalt) {
  const tarolo = $('ugyfel-elonezet');
  // Gépelés közben ne rajzolódjon újra (elveszne a kurzor); az eltérés-jelzés a végén frissül.
  if (ugyfelSzerkesztes && tarolo.querySelector('.ny2-papir[contenteditable]')) { tarolo.dataset.generalt = generalt; return; }
  tarolo.dataset.generalt = generalt;
  const sz = allapot.ugyfelSzerkesztett;
  const elavult = sz && sz.alap !== generalt;
  const gombok = `<div class="actions kicsi-gombok szerk-gombok"${ugyfelSzerkesztes ? '' : ' hidden'}>
      ${ugyfelSzerkesztes
        ? '<button type="button" class="kicsi" data-ugyfel-szerk="kesz" data-ikon="mentes">Kész</button><button type="button" class="kicsi button" data-ugyfel-szerk="megse">Mégse – mostani módosítások elvetése</button>'
        : '<button type="button" class="kicsi button" data-ugyfel-szerk="be" data-ikon="ceruza">Szöveg szerkesztése</button>'}
      ${sz || Object.keys(allapot.utemOsszegek).length ? '<button type="button" class="kicsi button" data-ugyfel-szerk="vissza">Újrakezdés az eredetiből</button>' : ''}
    </div>
    ${ugyfelSzerkesztes ? '<p class="megj szerk-tipp">Koppints bármelyik szövegre, és írd át. Az összegekre (pontozott aláhúzás) koppintva az ár módosítható – a többi összeg magától újraszámolódik. A PDF és a küldés ezt a változatot használja.</p>' : ''}
    ${sz && !ugyfelSzerkesztes ? `<p class="${elavult ? 'warn' : 'megj'}">${elavult
      ? 'Kézzel átírt ajánlat – az adatai azóta változtak (tételek, árak vagy szövegek), de a kézzel írt változat nem frissül. Ha az újat szeretnéd, állítsd vissza az eredetit, és írd át újra.'
      : 'Kézzel átírt ajánlat: a PDF ezt a változatot használja.'}</p>` : ''}`;
  // az Előnézet fülön a papír mindig látszik (nem lenyíló)
  tarolo.innerHTML = `<div class="ny2-papir${ugyfelSzerkesztes ? ' szerkesztheto' : ''}"${ugyfelSzerkesztes ? ' contenteditable="true" spellcheck="true"' : ''}>${sz ? ny2StilusCsere(sz.html, olvasAdatok().vallalkozo) : generalt}</div>` + gombok;
  // Szerkesztéskor az összegek nem gépelhetők szabadon: koppintásra bekéri az újat, és mindent újraszámol.
  if (ugyfelSzerkesztes) for (const el of tarolo.querySelectorAll('.ny2-papir [data-ossz]')) el.contentEditable = 'false';
  ikonozas();
}

// A kézzel átírt szövegben az összegek frissítése a számolt ajánlatból (a data-ossz jelölésű helyeken).
function osszegekSzinkron(gyoker, generalt) {
  const uj = document.createElement('template');
  uj.innerHTML = generalt;
  for (const el of gyoker.querySelectorAll('[data-ossz]')) {
    const forras = uj.content.querySelector(`[data-ossz="${el.dataset.ossz}"]`);
    if (forras) el.textContent = forras.textContent;
  }
}

async function utemOsszegAblak(kulcs) {
  const tarolo = $('ugyfel-elonezet');
  const opciok = ugyfelAjanlatOpciok();
  const utemek = munkaUtemek(allapot.munkadij, opciok);
  // A "Munkadíj összesen": ha egy ütem van, az; több ütemnél melyiket írja át, azt meg kell mondani.
  if (kulcs === 'munkadij') {
    if (utemek.length === 1) kulcs = `utem:${utemek[0].kod}`;
    else { await kerdes({ cim: 'Munkadíj összesen', szoveg: 'Ezt az ütemek összegéből számolja. Koppints arra az ütemre (pl. Alapszerelés), amelyiknek az árát módosítanád – az összes és a végösszeg magától követi.', gombok: [{ felirat: 'Rendben', ertek: 'ok', stilus: 'fo' }] }); return; }
  }
  if (!kulcs.startsWith('utem:')) {
    await kerdes({ cim: 'Számolt összeg', szoveg: kulcs === 'anyag' ? 'Az anyag összege a bolti árakból jön – az Árak lépésnél módosítható.' : 'A végösszeg a munkadíj és az anyag összege. Az ütemek összegére koppintva módosíthatod a munkadíjat, és ez is magától követi.', gombok: [{ felirat: 'Rendben', ertek: 'ok', stilus: 'fo' }] });
    return;
  }
  const kod = kulcs.slice(5);
  const u = utemek.find((x) => x.kod === kod);
  if (!u) return;
  const korrekcio = u.sorok.filter((x) => String(x.kod).startsWith('korrekcio:')).reduce((t, x) => t + x.osszeg, 0);
  const szamolt = u.osszeg - korrekcio;
  szerkesztoAblak({
    cim: u.cim.split(' – ')[0],
    leiras: `Számolt munkadíj: ${penz(szamolt)}. Írd be, mennyi legyen az ajánlaton – a munkadíj összesen, az összesítő, a végösszeg és a profit is ehhez igazodik.`,
    torzs: `<label class="mezo"><span>Összeg az ajánlaton (Ft)</span><input name="osszeg" ${FT_MEZO} value="${ezres(u.osszeg)}"></label>`,
    modositott: allapot.utemOsszegek[kod] !== undefined,
    visszaallitas: () => { delete allapot.utemOsszegek[kod]; ment(UTEM_OSSZEG_KULCS, allapot.utemOsszegek); },
    mentes: (urlap) => {
      const v = Math.round(ftSzam(urlap.elements.osszeg.value));
      if (!(v >= 0) || urlap.elements.osszeg.value.trim() === '') { urlap.elements.osszeg.setCustomValidity('Adj meg összeget.'); urlap.elements.osszeg.reportValidity(); return false; }
      if (v === szamolt) delete allapot.utemOsszegek[kod]; else allapot.utemOsszegek[kod] = v - szamolt;
      ment(UTEM_OSSZEG_KULCS, allapot.utemOsszegek);
      return true;
    },
  });
  // mentés / visszaállítás után a szerkesztőablak frissit()-et hív; utána a kézzel írt szövegben is frissülnek az összegek
  const hatter = [...document.querySelectorAll('.parbeszed-hatter')].at(-1);
  new MutationObserver((_, figyelo) => {
    if (hatter.isConnected) return;
    figyelo.disconnect();
    const generalt = tarolo.dataset.generalt;
    const papir = tarolo.querySelector('.ny2-papir[contenteditable]');
    if (papir && !allapot.ugyfelSzerkesztett) {
      // szöveget nem írt át: a számolt ajánlat rajzolódik újra (szerkesztő módban maradva)
      papir.removeAttribute('contenteditable');
      megjelenitUgyfelElonezet(generalt);
    } else if (papir) {
      osszegekSzinkron(papir, generalt);
      allapot.ugyfelSzerkesztett = { html: papir.innerHTML, alap: generalt };
      ugyfelSzerkesztettMentes();
    } else if (allapot.ugyfelSzerkesztett) {
      const t = document.createElement('div');
      t.innerHTML = allapot.ugyfelSzerkesztett.html;
      osszegekSzinkron(t, generalt);
      allapot.ugyfelSzerkesztett = { html: t.innerHTML, alap: generalt };
      ugyfelSzerkesztettMentes();
      megjelenitUgyfelElonezet(generalt);
    }
    automentesUtemez();
  }).observe(document.body, { childList: true });
}

function ugyfelSzerkesztesEsemenyek() {
  const tarolo = $('ugyfel-elonezet');
  tarolo.addEventListener('click', async (ev) => {
    const osszeg = ev.target.closest('.ny2-papir[contenteditable] [data-ossz]');
    if (osszeg) { ev.preventDefault(); utemOsszegAblak(osszeg.dataset.ossz); return; }
    const g = ev.target.closest('[data-ugyfel-szerk]');
    if (!g) return;
    const mit = g.dataset.ugyfelSzerk;
    if (mit === 'be') {
      // a szerkesztés előtti állapot, hogy a "Mégse" visszahozza
      szerkesztesElotte = { sz: allapot.ugyfelSzerkesztett ? klon(allapot.ugyfelSzerkesztett) : null, utem: klon(allapot.utemOsszegek) };
      ugyfelSzerkesztes = true;
      nyitottListak.add('ugyfel-elonezet');
      megjelenitUgyfelElonezet(tarolo.dataset.generalt);
      tarolo.querySelector('.ny2-papir')?.focus();
    } else if (mit === 'kesz') {
      ugyfelSzerkesztes = false;
      megjelenitUgyfelElonezet(tarolo.dataset.generalt);
    } else if (mit === 'megse') {
      // a mostani szerkesztés minden módosítása (szöveg és összeg) elvész, a kezdés előtti állapot jön vissza
      if (!(await megerosit('Módosítások elvetése', 'Az ajánlat visszaáll arra, ahogy a „Szöveg szerkesztése” megnyomása előtt volt.', 'Elvetés'))) return;
      ugyfelSzerkesztes = false;
      allapot.ugyfelSzerkesztett = szerkesztesElotte?.sz ?? null;
      allapot.utemOsszegek = szerkesztesElotte?.utem ?? allapot.utemOsszegek;
      ment(UTEM_OSSZEG_KULCS, allapot.utemOsszegek);
      ugyfelSzerkesztettMentes();
      frissit();
    } else if (mit === 'vissza') {
      const vanOsszeg = Object.keys(allapot.utemOsszegek).length > 0;
      const v = await kerdes({
        cim: 'Újrakezdés az eredetiből',
        szoveg: vanOsszeg
          ? 'Az ajánlat újra a számolt változat lesz. A kézzel átírt szöveg mindenképp elvész – az átírt munkadíj-összegek maradjanak?'
          : 'A kézzel átírt szöveg elvész, és újra a számolt ajánlat lesz érvényes.',
        gombok: vanOsszeg
          ? [{ felirat: 'Mindent az eredetire', ertek: 'minden', stilus: 'veszelyes' }, { felirat: 'Csak a szöveget, az összegek maradnak', ertek: 'szoveg', stilus: 'masodlagos' }, { felirat: 'Vissza', ertek: 'vissza', stilus: 'masodlagos' }]
          : [{ felirat: 'Újrakezdés', ertek: 'szoveg', stilus: 'veszelyes' }, { felirat: 'Vissza', ertek: 'vissza', stilus: 'masodlagos' }],
      });
      if (v !== 'minden' && v !== 'szoveg') return;
      allapot.ugyfelSzerkesztett = null;
      if (v === 'minden') { allapot.utemOsszegek = {}; ment(UTEM_OSSZEG_KULCS, allapot.utemOsszegek); }
      ugyfelSzerkesztes = false;
      ugyfelSzerkesztettMentes();
      frissit();
    }
  });
  // Beillesztéskor csak sima szöveg: idegen HTML/stílus (pl. weboldalról, levélből) ne rontsa el a PDF-et.
  tarolo.addEventListener('paste', (ev) => {
    if (!ev.target.closest?.('.ny2-papir[contenteditable]')) return;
    ev.preventDefault();
    const szoveg = ev.clipboardData?.getData('text/plain') ?? '';
    if (!szoveg) return;
    const sel = window.getSelection();
    if (!sel?.rangeCount) return;
    const r = sel.getRangeAt(0);
    r.deleteContents();
    const csomopont = document.createTextNode(szoveg);
    r.insertNode(csomopont);
    r.setStartAfter(csomopont);
    r.collapse(true);
    sel.removeAllRanges();
    sel.addRange(r);
    csomopont.parentElement?.closest('.ny2-papir')?.dispatchEvent(new Event('input', { bubbles: true }));
  });
  tarolo.addEventListener('input', (ev) => {
    const papir = ev.target.closest?.('.ny2-papir[contenteditable]');
    if (!papir) return;
    // az "alap" az átírás kezdetekor érvényes számolt változat marad, ehhez mérjük, változott-e azóta
    allapot.ugyfelSzerkesztett = { html: papir.innerHTML, alap: allapot.ugyfelSzerkesztett?.alap ?? tarolo.dataset.generalt };
    ugyfelSzerkesztettMentes();
  });
}

// A munka teljes állapota (amiből az ajánlat később újra megnyitható).
function pillanatkep() {
  const adatok = olvasAdatok();
  return {
    projekt: olvas(),
    arak: allapot.arak,
    ...(allapot.arBecsles ? { arBecsles: allapot.arBecsles } : {}),
    plusz: allapot.plusz,
    pdfMennyiseg: allapot.pdfMennyiseg,
    anyagKezi: allapot.anyagKezi,
    keziMunkadij: allapot.keziMunkadij,
    ugyfelSzerkesztett: allapot.ugyfelSzerkesztett,
    utemOsszegek: allapot.utemOsszegek,
    feltoltesek: allapot.feltoltesek,
    boltok: allapot.boltok,
    // a kész anyaglista (a pakolólistához, az ajánlat betöltése nélkül)
    anyagLista: anyagPillanat(allapot.anyag?.sorok),
    adatok: { ugyfel: adatok.ugyfel, ajanlat: adatok.ajanlat },
    // a felhasznált egyéb munkák leírása, hogy másik eszközön is megnyitható legyen
    sajatMunkak: allapot.sajatMunkak.filter((m) => Number(olvas().egyeb?.[m.kod]) > 0),
    sajatKiallasok: allapot.sajatKiallasok.filter((k) => Number(olvas().kiallasok?.[k.kod]) > 0)
      .map((k) => ({ ...k, csomag: allapot.konyvtar.get(k.nev) ?? [] })),
  };
}

function ajanlatOsszeg() {
  if (!allapot.munkadij) return { munkadij: 0, anyagBolti: 0, anyagKedvezmenyes: 0, anyagHaszon: 0, vegosszeg: 0 };
  const a = aktAjanlat();
  return { munkadij: egeszFt(a.munkadij.osszesen), anyagBolti: egeszFt(a.anyagBolti), anyagKedvezmenyes: egeszFt(a.anyagKedvezmenyes), anyagHaszon: egeszFt(a.haszon), vegosszeg: egeszFt(a.vegosszeg) };
}

const mostISO = () => new Date().toISOString();

function rekordFrissites(r) {
  const adatok = olvasAdatok();
  Object.assign(r, {
    schemaVersion: SEMA_VERZIO,
    modositva: mostISO(),
    ugyfel: adatok.ugyfel.nev,
    cim: adatok.ugyfel.cim,
    szam: adatok.ajanlat.szam,
    datum: adatok.ajanlat.datum,
    osszeg: ajanlatOsszeg(),
    adat: pillanatkep(),
  });
}

function ajanlatokMentese() {
  ment(AJANLATOK_KULCS, allapot.ajanlatok);
  kozosFeltoltesUtemez();
  ment(AKTUALIS_KULCS, allapot.aktualisId);
  driveAutoUtemez();
  lepesjelzoFrissites();
  gnaptarAutoUtemez();
}

function ajanlatMentese() {
  let r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
  if (!r) {
    r = { id: ujAzonosito(), letrehozva: mostISO(), allapot: javasoltAllapot(boltValaszVan()) };
    allapot.ajanlatok.push(r);
    allapot.aktualisId = r.id;
  }
  rekordFrissites(r);
  ajanlatokMentese();
  megjelenitAjanlatAllapot();
  megjelenitAjanlatok();
}

let automentesIdozito = null;
let betoltesAlatt = false; // munka betöltése közben a mentések nem szerkesztések
let indulasAlatt = true; // az app indulása közbeni mentések sem (különben minden megnyitás „módosítaná” az ajánlatot)
// Automatikus mentés (késleltetve). Az új, még nem mentett munka az első érdemi szerkesztéskor (ügyfél, tétel)
// magától az Ajánlatok közé kerül piszkozatként; utána minden változás frissíti.
function automentesUtemez() {
  if (betoltesAlatt || indulasAlatt) return;
  clearTimeout(automentesIdozito);
  automentesIdozito = setTimeout(() => {
    if (!allapot.aktualisId) {
      if (vanMentetlenMunka()) ajanlatMentese();
      return;
    }
    const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
    if (!r) return;
    rekordFrissites(r);
    ajanlatokMentese();
    megjelenitAjanlatAllapot();
    megjelenitAjanlatok();
  }, 700);
}

// Van-e a mostani (még nem mentett) munkában valami, ami elveszne.
function vanMentetlenMunka() {
  if (allapot.aktualisId) return false;
  const p = olvas();
  const szam = (o) => Object.values(o ?? {}).some((v) => Number(v) > 0);
  const u = olvasAdatok().ugyfel;
  return szam(p.kiallasok) || szam(p.szerelvenyek) || szam(p.egyeb) || p.radiatorKiallas > 0 || p.padlofutesKor > 0 || allapot.plusz.length > 0
    || allapot.keziMunkadij.length > 0 || [u.nev, u.cim, u.telefon, u.email].some((x) => String(x ?? '').trim());
}

// Saját párbeszédablak egyértelmű gombokkal (a böngésző "OK / Mégse" ablaka helyett).
// gombok: [{ felirat, ertek, stilus: 'fo' | 'veszelyes' | 'masodlagos' }] -> a választott ertek
// Időszak kiválasztása a naptárban: koppintás a kezdő, majd a befejező napra; a napok száma magától jön.
// A foglalt napokon (más munka, felmérés, saját feladat / kivitelezés, Google-esemény) pötty. Visszaad: { kezd, napok } vagy null (Mégse).
// kizarId: a szerkesztett ajánlat, kizarFeladatId: a szerkesztett saját bejegyzés (az nem számít foglaltnak); torolheto: „Időpont törlése” gomb.
function idoszakValaszto({ kezd = '', napok = 1, cim = 'A munka időszaka', kizarId = null, kizarFeladatId = null, torolheto = true } = {}) {
  return new Promise((kesz) => {
    let sel = kezd ? { kezd, veg: utolsoNap(kezd, napok) } : { kezd: null, veg: null };
    const alap = kezd || maNap();
    let ho = { ev: +alap.slice(0, 4), ho: +alap.slice(5, 7) };
    const foglalt = osszefesul([...ajanlatNaptarEsemenyek(allapot.ajanlatok.filter((r) => r.id !== kizarId)),
      ...feladatNaptarEsemenyek(feladatok().filter((f) => f.id !== kizarFeladatId))],
      [...googleHonapok.values()].flatMap((x) => x.esemenyek).filter((e) => e.extendedProperties?.private?.arajanlatId !== kizarId
        && (!kizarFeladatId || e.extendedProperties?.private?.arajanlatFeladat !== String(kizarFeladatId))));
    const hatter = document.createElement('div');
    hatter.className = 'parbeszed-hatter';
    const napSzoveg = (d) => new Intl.DateTimeFormat('hu-HU', { month: 'short', day: 'numeric', weekday: 'long' }).format(new Date(`${d}T12:00:00`));
    const rajzol = () => {
      const racs = honapRacs(ho.ev, ho.ho);
      const napok2 = new Map(napokraBontas(foglalt, racs[0].nap, 42).map((n) => [n.nap, n.esemenyek]));
      const ma = maNap();
      const vege = sel.veg ?? sel.kezd;
      const honapNev = new Intl.DateTimeFormat('hu-HU', { year: 'numeric', month: 'long' }).format(new Date(Date.UTC(ho.ev, ho.ho - 1, 15)));
      const allapotSzoveg = !sel.kezd ? 'Koppints a kezdő napra.'
        : !sel.veg ? `${napSzoveg(sel.kezd)} – koppints a befejező napra (vagy Kész, ha 1 napos).`
          : `${napSzoveg(sel.kezd)}${sel.veg !== sel.kezd ? ` – ${napSzoveg(sel.veg)}` : ''} · ${napokKozott(sel.kezd, sel.veg)} munkanap`;
      hatter.innerHTML = `<div class="parbeszed idoszak-valaszto" role="dialog" aria-modal="true" aria-labelledby="iv-cim">
        <h2 id="iv-cim">${escape(cim)}</h2>
        <div class="nn-fej">
          <button type="button" class="kicsi button nn-lep" data-iv-lep="-1" aria-label="Előző hónap">‹</button>
          <h2>${escape(honapNev)}</h2>
          <button type="button" class="kicsi button nn-lep" data-iv-lep="1" aria-label="Következő hónap">›</button>
        </div>
        <div class="nn-racs iv-racs">${HETNAPOK.map((n) => `<div class="nn-hetnap">${n}</div>`).join('')}
          ${racs.map((d) => {
            const szunet = [0, 6].includes(new Date(`${d.nap}T12:00:00Z`).getUTCDay()) && d.nap !== sel.kezd;
            const benne = sel.kezd && d.nap >= sel.kezd && d.nap <= vege;
            const o = [!d.honapban && 'kivul', d.nap === ma && 'ma', benne && (szunet ? 'kozte szunet' : 'kozte'), d.nap === sel.kezd && 'iv-kezd', d.nap === vege && 'iv-veg', napok2.has(d.nap) && 'foglalt'].filter(Boolean).join(' ');
            const mi = (napok2.get(d.nap) ?? []).map((e) => e.summary).join(', ');
            return `<button type="button" class="iv-nap ${o}" data-iv-nap="${d.nap}" aria-pressed="${Boolean(benne)}" title="${escape(mi)}">${Number(d.nap.slice(8))}</button>`;
          }).join('')}</div>
        <p class="iv-allapot" aria-live="polite">${escape(allapotSzoveg)}</p>
        ${(() => { // ami a kijelölt napokon már van (legfeljebb 3 név)
          if (!sel.kezd) return '';
          const nevek = [...new Set([...napok2.entries()].filter(([n]) => n >= sel.kezd && n <= vege).flatMap(([, es]) => es.map((e) => e.summary)).filter(Boolean))];
          return nevek.length ? `<p class="iv-foglalt">Ezen a napon már: ${escape(nevek.slice(0, 3).join(', '))}${nevek.length > 3 ? ` +${nevek.length - 3}` : ''}</p>` : '';
        })()}
        <p class="muted iv-jel"><span class="iv-pont"></span> foglalt nap (más munka, felmérés, feladat vagy esemény)</p>
        <div class="parbeszed-gombok">
          <button type="button" data-iv="kesz"${sel.kezd ? '' : ' disabled'}>Kész</button>
          ${kezd && torolheto ? '<button type="button" class="button" data-iv="torol">Időpont törlése</button>' : ''}
          <button type="button" class="button" data-iv="megse">Mégse</button>
        </div>
      </div>`;
    };
    const zar = (ertek) => { hatter.remove(); document.removeEventListener('keydown', esc); kesz(ertek); };
    const esc = (ev) => { if (ev.key === 'Escape') zar(null); };
    hatter.addEventListener('click', (ev) => {
      if (ev.target === hatter) { zar(null); return; }
      const lep = ev.target.closest('[data-iv-lep]');
      if (lep) { ho = honapLep(ho, Number(lep.dataset.ivLep)); rajzol(); return; }
      const nap = ev.target.closest('[data-iv-nap]');
      if (nap) {
        sel = idoszakKoppintas(sel, nap.dataset.ivNap);
        const d = nap.dataset.ivNap;
        if (+d.slice(5, 7) !== ho.ho) ho = { ev: +d.slice(0, 4), ho: +d.slice(5, 7) };
        rajzol();
        return;
      }
      const g = ev.target.closest('[data-iv]');
      if (!g) return;
      if (g.dataset.iv === 'megse') zar(null);
      else if (g.dataset.iv === 'torol') zar({ kezd: '', napok: '' });
      else if (sel.kezd) zar({ kezd: sel.kezd, napok: napokKozott(sel.kezd, sel.veg ?? sel.kezd) });
    });
    document.addEventListener('keydown', esc);
    rajzol();
    document.body.append(hatter);
  });
}

function kerdes({ cim, szoveg, gombok }) {
  return new Promise((kesz) => {
    const hatter = document.createElement('div');
    hatter.className = 'parbeszed-hatter';
    hatter.innerHTML = `<div class="parbeszed" role="alertdialog" aria-modal="true" aria-labelledby="pb-cim" aria-describedby="pb-szoveg">
      <h2 id="pb-cim">${escape(cim)}</h2>
      <p id="pb-szoveg">${escape(szoveg)}</p>
      <div class="parbeszed-gombok">${gombok.map((g, i) => `<button type="button" data-i="${i}"
        class="${g.stilus === 'fo' ? '' : g.stilus === 'veszelyes' ? 'veszelyes' : 'button'}">${escape(g.felirat)}</button>`).join('')}</div>
    </div>`;
    const elozoFokusz = document.activeElement;
    const vissza = gombok.find((g) => g.stilus === 'masodlagos')?.ertek ?? null;
    const billentyu = (ev) => { if (ev.key === 'Escape') zar(vissza); };
    function zar(ertek) {
      hatter.remove();
      document.removeEventListener('keydown', billentyu);
      elozoFokusz?.focus?.();
      kesz(ertek);
    }
    hatter.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-i]');
      if (b) zar(gombok[Number(b.dataset.i)].ertek);
      else if (ev.target === hatter) zar(vissza);
    });
    document.addEventListener('keydown', billentyu);
    document.body.append(hatter);
    hatter.querySelector('button')?.focus();
  });
}

// Mentetlen munka esetén megkérdezi, mi legyen vele. Igaz, ha mehet tovább.
// mire: a gombokon szereplő folytatás ("új ajánlat" / "megnyitás").
async function mentetlenKezelese(mire) {
  if (!vanMentetlenMunka()) return true;
  const nev = olvasAdatok().ugyfel.nev;
  const valasz = await kerdes({
    cim: 'Az ajánlat nincs elmentve',
    szoveg: `${nev ? `A(z) „${nev}” ajánlat` : 'A mostani ajánlat'} még nincs az Ajánlatok között. Ha elveted, a beírt adatok elvesznek.`,
    gombok: [
      { felirat: `Mentés, és ${mire}`, ertek: 'mentes', stilus: 'fo' },
      { felirat: `Elvetés, és ${mire}`, ertek: 'elvetes', stilus: 'veszelyes' },
      { felirat: 'Vissza', ertek: 'vissza', stilus: 'masodlagos' },
    ],
  });
  if (valasz === 'mentes') ajanlatMentese();
  return valasz === 'mentes' || valasz === 'elvetes';
}

// Egy mentett ajánlat (vagy üres, új ajánlat) betöltése a munkaterületre.
function munkaBetoltes(adat, id) {
  betoltesAlatt = true;
  try { munkaBetoltesBelso(adat, id); } finally { betoltesAlatt = false; }
}
function munkaBetoltesBelso(adat, id) {
  clearTimeout(automentesIdozito);
  allapot.aktualisId = null; // betöltés közben ne mentse a régit az újra
  const ures = uresProjekt();
  const p = adat?.projekt ?? {};
  // Az ajánlatban használt, de itt még nem ismert egyéb munkák felvétele.
  const ujMunkak = (adat?.sajatMunkak ?? []).filter((m) => m?.kod && !allapot.sajatMunkak.some((x) => x.kod === m.kod));
  if (ujMunkak.length) { allapot.sajatMunkak.push(...ujMunkak); ment(SAJAT_MUNKA_KULCS, allapot.sajatMunkak); }
  const ujKiallasok = (adat?.sajatKiallasok ?? []).filter((k) => k?.kod && !allapot.sajatKiallasok.some((x) => x.kod === k.kod));
  for (const k of ujKiallasok) {
    allapot.sajatKiallasok.push({ kod: k.kod, nev: k.nev });
    if (!allapot.konyvtarFelulirasok[k.nev]) allapot.konyvtarFelulirasok[k.nev] = k.csomag ?? [];
  }
  if (ujKiallasok.length) { ment(SAJAT_KIALLAS_KULCS, allapot.sajatKiallasok); konyvtarFrissites(); }
  kiallasFelepit({});
  egyebFelepit({});
  kitolt({
    ...ures, ...p,
    kiallasok: { ...ures.kiallasok, ...Object.fromEntries(allapot.sajatKiallasok.map((k) => [k.kod, 0])), ...p.kiallasok },
    szerelvenyek: { ...ures.szerelvenyek, ...p.szerelvenyek },
    gerinc: { ...ures.gerinc, ...p.gerinc },
    egyeb: Object.fromEntries(allapot.sajatMunkak.map((m) => [m.kod, p.egyeb?.[m.kod] ?? 0])),
    extra: Object.fromEntries(extraKodok().map((kod) => [kod, p.extra?.[kod] ?? 0])),
    varazslo: typeof p.varazslo === 'string' ? p.varazslo : '',
  });
  VZ.nyitott = null;
  AN.nyitott = null;
  AN.fuggo = null;
  allapot.arak = klon(adat?.arak ?? {});
  // becsült árak: új ajánlatnál magától; a régi, mentett ajánlat árai nem változnak meg csendben
  allapot.arBecsles = adat?.arBecsles ? klon(adat.arBecsles) : (id ? null : ujBecsles());
  allapot.plusz = klon(adat?.plusz ?? []);
  allapot.pdfMennyiseg = klon(adat?.pdfMennyiseg ?? {});
  allapot.anyagKezi = klon(adat?.anyagKezi ?? {});
  allapot.keziMunkadij = klon(adat?.keziMunkadij ?? []);
  allapot.ugyfelSzerkesztett = adat?.ugyfelSzerkesztett ? klon(adat.ugyfelSzerkesztett) : null;
  ment(UGYFEL_SZOVEG_KULCS, allapot.ugyfelSzerkesztett);
  allapot.utemOsszegek = klon(adat?.utemOsszegek ?? {});
  ment(UTEM_OSSZEG_KULCS, allapot.utemOsszegek);
  megjelenitKeziMunkadij();
  allapot.feltoltesek = klon(adat?.feltoltesek ?? {});
  allapot.boltok = klon(adat?.boltok ?? []);
  $('bolt-uzenet').innerHTML = '';
  // Az előző munka AI-javaslatai, leírása és fotói ne maradjanak itt.
  allapot.aiJavaslatok = [];
  allapot.aiKepek = [];
  megjelenitAiKepek();
  $('ai-eredmeny').innerHTML = '';
  $('ai-leiras').value = '';
  const vallalkozo = olvasAdatok().vallalkozo;
  const ugyfel = { nev: '', cim: '', munkaHelye: '', email: '', telefon: '', adoszam: '', ...adat?.adatok?.ugyfel };
  const ajanlatAdat = { szam: '', datum: maISO(), ervenyesNap: ALAP_ERVENYES_NAP, megjegyzes: '', idopontTipus: 'felmeres', idopont: '', idotartam: '',
    megszolitas: 'magazo', bevezeto: '', kivitelezesiIdo: '', munkadijTetelesen: 'nem', anyagTetelesen: 'igen', tarsArany: '', naptarEsemeny: '', munkaLeiras: '', modulok: '', menetBurkolas: '', kezdesIdo: '', munkaNev: '', jegyzet: '', fotok: '', anyagKuldve: '', becsultNap: '', ugyfelTipus: 'lakossagi', b2bAnyagKezeles: '', anyagMod: '', anyagArresMod: '', anyagArres: '', tartalmaz: '', nemTartalmaz: '', ...adat?.adatok?.ajanlat };
  gnaptarUzenet = '';
  kitoltAdatok({ vallalkozo, ugyfel, ajanlat: ajanlatAdat });
  ugyfelSavNyitas(false); // csukva: az ügyfél a végén (küldés előtt) vagy a sáv fejére koppintva adható meg
  $('bolt-valasz').value = '';
  $('eredmeny-bolti').innerHTML = feltoltesAllapotHtml('bolti');
  $('eredmeny-kedvezmenyes').innerHTML = feltoltesAllapotHtml('kedvezmenyes');
  $('beolvasas-eredmeny').innerHTML = feltoltesAllapotHtml('szoveg');
  kulonFeltoltesNyitas();
  for (const [k, v] of [[ARAK_KULCS, allapot.arak], [PLUSZ_KULCS, allapot.plusz], [PDF_MENNY_KULCS, allapot.pdfMennyiseg], [ANYAG_KEZI_KULCS, allapot.anyagKezi], [KEZI_MUNKA_KULCS, allapot.keziMunkadij],
    [FELTOLTES_KULCS, allapot.feltoltesek], [BOLTOK_KULCS, allapot.boltok], [ARBECSLES_KULCS, allapot.arBecsles], [ADATOK_KULCS, olvasAdatok()]]) ment(k, v);
  frissit();
  megjelenitPlusz();
  megjelenitArTabla(true);
  megjelenitKimenetek();
  allapot.aktualisId = id ?? null;
  ajanlatokMentese();
  megjelenitAjanlatAllapot();
  megjelenitAjanlatok();
  listakCsukasa();
}

async function ajanlatMegnyitasa(id) {
  if (id === allapot.aktualisId) { nezetValtas('ajanlat'); return; }
  const r = allapot.ajanlatok.find((x) => x.id === id);
  if (!r) return;
  if (r.regi) { regiAjanlatSzerkeszto(r); return; } // régi (beolvasott) ajánlat: saját szerkesztő
  if (!(await mentetlenKezelese('megnyitás'))) return;
  munkaBetoltes(r.adat, r.id);
  nezetValtas('ajanlat');
}

function allapotValasztoHtml(r) {
  return `<select class="allapot-valaszto" data-id="${r.id}" aria-label="Állapot: ${escape(ajanlatCimke(r))}">
    ${ALLAPOTOK.map((a) => `<option value="${a.kod}"${a.kod === r.allapot ? ' selected' : ''}>${a.nev}</option>`).join('')}</select>`;
}

const allapotCimke = (kod) => `<span class="allapot allapot-${allapotAdat(kod).csoport}">${allapotAdat(kod).nev}</span>`;

// Szerkesztés közben a fejlécben az ügyfél neve (melyik ajánlaton dolgozol).
function szerkesztesCim() {
  if (!['projekt', 'anyag', 'ajanlat'].some((n) => !$(`nezet-${n}`).hidden)) return;
  const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
  kiir('oldal-cim', olvasAdatok().ugyfel.nev || r?.ugyfel || 'Új ajánlat');
}

// Az Ajánlat lépés tetején: mentve van-e, milyen állapotban.
function megjelenitAjanlatAllapot() {
  szerkesztesCim();
  const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
  ugyfelSavFrissites();
  // nincs külön mentés: a munka magától mentődik; itt csak az állapot váltható
  $('ajanlat-allapot').hidden = !r;
  $('ajanlat-allapot').innerHTML = r ? `<span class="ajanlat-allapot-cim">Állapot</span>${allapotValasztoHtml(r)}
    <span class="ajanlat-mentve" title="A módosítások magától mentődnek"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Mentve</span>` : '';
  kuldesEllenorzes();
  szakaszOsszegzes();
}

// Az Ajánlatok lépés: összesítés, szűrők, lista.
// ---- Kézi munkadíj ennél az ajánlatnál (Projekt lépés alja) ----

// ---- Projekt: a szakaszok nagy csempék, alapból csukva (rákoppintva nyílnak) ----
// Megjegyzi, melyiket hogyan hagytad (nyitva / csukva), és a következő indításkor is úgy nyílik meg.
try { for (const k of ['arajanlat.nyitott-csempek', 'arajanlat.alaprajz-ful']) localStorage.removeItem(k); } catch { /* régi, már nem használt kulcsok */ }
const SZAKASZ_ALLAS_KULCS = 'arajanlat.szakaszok'; // { szakasz kódja: true = nyitva, false = csukva }
let szakaszAllas = null;
function szakaszAllit(sz, nyitva) {
  sz.classList.toggle('nyitva', nyitva);
  sz.classList.toggle('csukva', !nyitva);
  sz.querySelector(':scope > h2')?.setAttribute('aria-expanded', String(nyitva));
  racsArvaJeloles();
  szakaszAllas ??= { ...(betoltMentett(SZAKASZ_ALLAS_KULCS) ?? {}) };
  const kod = sz.dataset.szakasz;
  if (kod && szakaszAllas[kod] !== nyitva) { szakaszAllas[kod] = nyitva; ment(SZAKASZ_ALLAS_KULCS, szakaszAllas); }
}
// Lecsukható nagy kártyák (Kezdőlap, Webshop árak): [data-csuk] kártya, a fejlécére koppintva csukódik / nyílik.
// A lecsukottakat megjegyzi; a fejléc az első .csuk-fej / .km-fej / .kezdo-ma-fej / .mozgas-fej / .honap-fej elem.
const CSUK_KULCS = 'arajanlat.csukott-kartyak'; // { kártya kulcsa: true } – csak a lecsukottak
const CSUK_FEJ = '.csuk-fej, .km-fej, .kezdo-ma-fej, .mozgas-fej, .honap-fej';
const csukottKartyak = () => betoltMentett(CSUK_KULCS) ?? {};
function csukGombok(gyoker = document) {
  const allas = csukottKartyak();
  for (const k of gyoker.querySelectorAll('[data-csuk]')) {
    const fej = k.querySelector(CSUK_FEJ);
    if (!fej) continue;
    const csukva = Boolean(allas[k.dataset.csuk]);
    k.classList.toggle('kk-csukott', csukva);
    fej.classList.add('kk-fej');
    let g = fej.querySelector(':scope > .csuk-gomb');
    if (!g) {
      fej.insertAdjacentHTML('beforeend', '<button type="button" class="csuk-gomb"><span class="nyil" aria-hidden="true"></span></button>');
      g = fej.lastElementChild;
    }
    const cim = (fej.querySelector('h2, h3') ?? fej).textContent.trim();
    g.setAttribute('aria-expanded', String(!csukva));
    g.setAttribute('aria-label', `${cim}: ${csukva ? 'kinyitás' : 'lecsukás'}`);
  }
}
function csukAllit(kulcs, csukva) {
  const allas = csukottKartyak();
  if (csukva) allas[kulcs] = true; else delete allas[kulcs];
  ment(CSUK_KULCS, allas);
  for (const k of document.querySelectorAll(`[data-csuk="${kulcs}"]`)) csukGombok(k.parentElement);
}
// a fejlécre (vagy a nyílra) koppintva; a fejléc többi gombja (pl. „+”) a saját dolgát végzi.
// Elkapva fut, hogy a kártya saját koppintása (pl. a hónap kártyája → Bevétel) ne induljon el.
document.addEventListener('click', (ev) => {
  const fej = ev.target.closest?.('.kk-fej');
  const k = fej?.closest('[data-csuk]');
  if (!k) return;
  const masik = ev.target.closest('button, a, input, select, textarea, label');
  if (masik && !masik.classList.contains('csuk-gomb')) {
    // a fejléc egy másik gombja (pl. „+” új feladat) a csukott kártyát ki is nyitja, hogy látsszon, amit nyit
    if (k.classList.contains('kk-csukott')) csukAllit(k.dataset.csuk, false);
    return;
  }
  ev.stopPropagation();
  ev.preventDefault();
  csukAllit(k.dataset.csuk, !k.classList.contains('kk-csukott'));
}, true);
// A Projekt fő csoportjainak (csempéinek) saját neve: { szakasz kódja: név } – minden ajánlatra érvényes, a mentésbe is bekerül.
const SZAKASZ_NEV_KULCS = 'arajanlat.szakasz-nevek';
const szakaszNevek = () => betoltMentett(SZAKASZ_NEV_KULCS) ?? {};
function szakaszNevekAlkalmaz() {
  const nevek = szakaszNevek();
  for (const el of document.querySelectorAll('.szakasz-nev[data-alap]')) {
    const kod = el.closest('[data-szakasz]')?.dataset.szakasz;
    el.textContent = nevek[kod] || el.dataset.alap;
    el.closest('.szakasz')?.querySelector('.szakasz-atnevez')?.setAttribute('aria-label', `Csoport átnevezése: ${el.textContent}`);
  }
}
// ---- Projekt fő csoportjai: saját csoport felvétele / törlése, beépített csoport eltávolítása / visszahozása ----
// Saját csoport: { kod: 'csop-…', nev, csakAnyag? } – a tételei saját munkák (szakasz: kod); csakAnyag: munkadíj nélkül, csak anyaglista.
// Eltávolított beépített csoport: csak elrejtve (az adat marad); ha az ajánlatban van benne megadott tétel, látszik.
const SAJAT_CSOPORT_KULCS = 'arajanlat.sajat-csoportok';
const REJTETT_SZAKASZ_KULCS = 'arajanlat.rejtett-szakaszok';
const sajatCsoportok = () => (betoltMentett(SAJAT_CSOPORT_KULCS) ?? []).filter((c) => c?.kod && c?.nev);
const rejtettSzakaszok = () => (betoltMentett(REJTETT_SZAKASZ_KULCS) ?? []).filter((x) => typeof x === 'string');
function sajatCsoportRegisztral(c) {
  SAJAT_SZAKASZOK[c.kod] = { lista: `${c.kod}-lista`, uj: 'Új tétel', szerk: 'Tétel szerkesztése', pelda: c.csakAnyag ? 'Pl. Bekötő szett' : 'Pl. Hőcserélő csere',
    ikon: c.csakAnyag ? 'doboz' : 'kalapacs', ...(c.csakAnyag ? { csakAnyag: true } : {}), sajatCsoport: true };
}
const sajatCsoportHtml = (c) => `<section class="kartya szakasz sajat-csoport" data-szakasz="${escape(c.kod)}">
        <h2 data-ikon="${c.csakAnyag ? 'doboz' : 'kalapacs'}">${escape(c.nev)}</h2>
        <div class="mezolista osszecsukhato" id="${escape(c.kod)}-lista" data-cim="${escape(c.nev)}"></div>
        <button type="button" class="tobb-gomb" data-lista="${escape(c.kod)}-lista" aria-controls="${escape(c.kod)}-lista"></button>
        <div class="actions"><button type="button" class="kicsi button" data-uj-tetel="${escape(c.kod)}" data-ikon="plusz">Új tétel</button></div>
      </section>`;
// a saját csoport kártyájának eseményei (új tétel, a tételre koppintva szerkesztés)
function sajatCsoportBekot(sec) {
  sec.querySelector('[data-uj-tetel]')?.addEventListener('click', (ev) => munkaSzerkeszto(null, ev.currentTarget.dataset.ujTetel));
  sec.querySelector('.mezolista')?.addEventListener('click', (ev) => {
    const cel = ev.target.closest('.mezo-nev, .mezo-ikon');
    if (!cel) return;
    ev.preventDefault();
    const kod = cel.closest('label')?.dataset.munka;
    if (kod) munkaSzerkeszto(kod);
  });
}
// induláskor: a saját csoportok kártyái az „Általános díjak” elé
function sajatCsoportokFelepit() {
  const hova = document.querySelector('#projekt > [data-szakasz="altalanos"]');
  for (const c of sajatCsoportok()) {
    if (!hova || document.querySelector(`.szakasz[data-szakasz="${CSS.escape(c.kod)}"]`)) continue;
    sajatCsoportRegisztral(c);
    hova.insertAdjacentHTML('beforebegin', sajatCsoportHtml(c));
    sajatCsoportBekot(hova.previousElementSibling);
  }
}
// van-e megadott érték a kártyában (ilyenkor az eltávolított csoport is látszik)
const szakaszVanErtek = (sz) => [...sz.querySelectorAll('input, select')].some((el) => el.name && (el.type === 'checkbox' ? el.checked
  : el.tagName === 'SELECT' ? el.value && el.value !== 'nincs' : el.type === 'number' && Number(el.value) > 0));
function rejtettCsoportokAlkalmaz() {
  const rejtett = rejtettSzakaszok();
  let db = 0;
  for (const sz of document.querySelectorAll('#nezet-projekt .szakasz-racs > .szakasz[data-szakasz], #projekt > .szakasz[data-szakasz]')) {
    const r = rejtett.includes(sz.dataset.szakasz);
    if (r) db += 1;
    sz.classList.toggle('csoport-rejtett', r && !szakaszVanErtek(sz));
  }
  const g = $('rejtett-csoportok');
  if (g) { g.hidden = !db; g.textContent = `Eltávolított csoportok (${db})`; }
}
const csoportNeve = (kod) => {
  const el = document.querySelector(`.szakasz[data-szakasz="${CSS.escape(kod)}"] .szakasz-nev`);
  return szakaszNevek()[kod] || el?.dataset.alap || kod;
};
async function rejtettCsoportokAblak() {
  const rejtett = rejtettSzakaszok().filter((k) => document.querySelector(`.szakasz[data-szakasz="${CSS.escape(k)}"]`));
  if (!rejtett.length) return;
  const v = await kerdes({
    cim: 'Eltávolított csoportok',
    szoveg: 'Melyik csoportot hozzam vissza a Projekt lépésbe?',
    gombok: [...rejtett.map((k) => ({ felirat: csoportNeve(k), ertek: k, stilus: 'masodlagos' })), { felirat: 'Mégse', ertek: '', stilus: 'masodlagos' }],
  });
  if (!v) return;
  ment(REJTETT_SZAKASZ_KULCS, rejtettSzakaszok().filter((k) => k !== v));
  rejtettCsoportokAlkalmaz();
  const sz = document.querySelector(`.szakasz[data-szakasz="${CSS.escape(v)}"]`);
  if (sz) { szakaszAllit(sz, true); sz.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  uzenetToast(`„${csoportNeve(v)}” visszakerült.`);
}
function ujCsoportAblak() {
  szerkesztoAblak({
    cim: 'Új csoport',
    leiras: 'Saját fő csoport a Projekt lépésben (pl. Klíma, Csatornatisztítás). A tételeit utána az „Új tétel” gombbal veszed fel; minden ajánlatnál használható.',
    torzs: `<label class="mezo"><span>Név</span><input name="nev" required maxlength="60" autocomplete="off" placeholder="Pl. Klíma"></label>
      <div class="mezo"><span>Tételek</span>
        <label class="check"><input type="radio" name="fajta" value="munka" checked><span>Munka munkadíjjal (és anyaggal)</span></label>
        <label class="check"><input type="radio" name="fajta" value="anyag"><span>Csak anyag (anyagcsomagok, munkadíj nélkül)</span></label></div>`,
    mentes: (urlap) => {
      const nev = urlap.elements.nev.value.trim().replace(/\s+/g, ' ');
      if (!nev) return false;
      const lista = sajatCsoportok();
      const alap = `csop-${nev.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'csoport'}`;
      let kod = alap;
      for (let i = 2; lista.some((c) => c.kod === kod) || SAJAT_SZAKASZOK[kod] || document.querySelector(`[data-szakasz="${CSS.escape(kod)}"]`); i++) kod = `${alap}-${i}`;
      const c = { kod, nev, ...(urlap.elements.fajta.value === 'anyag' ? { csakAnyag: true } : {}) };
      ment(SAJAT_CSOPORT_KULCS, [...lista, c]);
      sajatCsoportokFelepit();
      const sec = document.querySelector(`.szakasz[data-szakasz="${CSS.escape(kod)}"]`);
      if (sec) {
        szakaszBekotes(sec);
        egyebFelepit();
        ikonozas();
        szakaszAllit(sec, true);
        setTimeout(() => sec.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
      }
      uzenetToast(`„${nev}” csoport létrehozva.`);
      return true;
    },
  });
}
// saját csoport törlése: a tételei (mennyiséggel együtt) az Egyéb munkák / Anyagcsomagok közé kerülnek
function sajatCsoportTorles(kod) {
  const c = sajatCsoportok().find((x) => x.kod === kod);
  if (!c) return;
  const ertekek = olvas().egyeb;
  for (const m of allapot.sajatMunkak) if (m.szakasz === kod) m.szakasz = c.csakAnyag ? 'anyagcsomag' : 'egyeb';
  ment(SAJAT_MUNKA_KULCS, allapot.sajatMunkak);
  ment(SAJAT_CSOPORT_KULCS, sajatCsoportok().filter((x) => x.kod !== kod));
  const n = szakaszNevek(); if (n[kod]) { delete n[kod]; ment(SZAKASZ_NEV_KULCS, n); }
  delete SAJAT_SZAKASZOK[kod];
  document.querySelector(`.szakasz[data-szakasz="${CSS.escape(kod)}"]`)?.remove();
  egyebFelepit(ertekek);
  uzenetToast(`„${c.nev}” csoport törölve.`);
}

function szakaszAtnevezes(sz) {
  const kod = sz.dataset.szakasz;
  const el = sz.querySelector('.szakasz-nev');
  if (!kod || !el) return;
  const nevek = szakaszNevek();
  const sajat = sajatCsoportok().find((c) => c.kod === kod);
  const nevNow = nevek[kod] || el.dataset.alap;
  szerkesztoAblak({
    cim: 'Csoport szerkesztése',
    leiras: sajat ? 'Saját csoport. Minden ajánlatnál így látszik.' : `Eredeti név: ${el.dataset.alap}. Minden ajánlatnál így látszik.`,
    torles: kod === 'b2b' ? null : sajat ? {
      felirat: 'Csoport törlése',
      kerdes: `Törlöd a(z) „${nevNow}” csoportot? A benne lévő tételek nem vesznek el: átkerülnek ide: ${sajat.csakAnyag ? 'Anyagcsomagok' : 'Egyéb munkák'}.`,
      vegrehajt: () => sajatCsoportTorles(kod),
    } : {
      felirat: 'Csoport eltávolítása',
      kerdes: `Eltávolítod a(z) „${nevNow}” csoportot a Projekt lépésből? Az „Eltávolított csoportok” gombbal visszahozható. Ha egy ajánlatban van benne megadott tétel, ott továbbra is látszik.`,
      vegrehajt: () => { ment(REJTETT_SZAKASZ_KULCS, [...new Set([...rejtettSzakaszok(), kod])]); szakaszAllit(sz, false); rejtettCsoportokAlkalmaz(); uzenetToast(`„${nevNow}” eltávolítva.`); },
    },
    torzs: `<label class="mezo"><span>Név</span><input name="nev" required maxlength="60" autocomplete="off" value="${escape(nevek[kod] || el.dataset.alap)}"></label>`,
    modositott: Boolean(nevek[kod]),
    visszaallitas: () => { const n = szakaszNevek(); delete n[kod]; ment(SZAKASZ_NEV_KULCS, n); szakaszNevekAlkalmaz(); },
    mentes: (urlap) => {
      const uj = urlap.elements.nev.value.trim().replace(/\s+/g, ' ');
      if (!uj) return false;
      const n = szakaszNevek();
      if (uj === el.dataset.alap) delete n[kod]; else n[kod] = uj;
      ment(SZAKASZ_NEV_KULCS, n);
      szakaszNevekAlkalmaz();
      return true;
    },
  });
}
function szakaszokInit() {
  // a téma vagy a mentés gombja után frissül a csempe összegzése
  document.addEventListener('click', (ev) => { if (ev.target.closest('.tema-gomb, #mentes-fajlba')) setTimeout(szakaszOsszegzes, 300); });
  sajatCsoportokFelepit();
  for (const sz of document.querySelectorAll('.szakasz[data-szakasz]')) szakaszBekotes(sz);
  szakaszNevekAlkalmaz();
  rejtettCsoportokAlkalmaz();
  szakaszOsszegzes();
  $('uj-csoport')?.addEventListener('click', () => ujCsoportAblak());
  $('rejtett-csoportok')?.addEventListener('click', () => rejtettCsoportokAblak());
}
// Egy csempe (szakasz) bekötése: nyitás / csukás, a Projekt csempéinél a ceruza (átnevezés, eltávolítás).
function szakaszBekotes(sz) {
  {
    if (sz.hasAttribute('data-mindig-nyitva')) { sz.classList.add('nyitva'); return; } // nem csukható (pl. az ügyfélajánlat)
    const h2 = sz.querySelector(':scope > h2');
    // a Projekt csempéinek neve átírható: a cím szövege külön span-be, mellé ceruza (csak nyitott csempén látszik)
    if (sz.closest('#nezet-projekt .szakasz-racs')) {
      const szoveg = [...h2.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
      if (szoveg.length) {
        const alap = szoveg.map((n) => n.textContent).join('').trim();
        const span = document.createElement('span');
        span.className = 'szakasz-nev';
        span.dataset.alap = alap;
        span.textContent = alap;
        szoveg[0].replaceWith(span);
        for (const n of szoveg.slice(1)) n.remove();
        span.insertAdjacentHTML('afterend', `<button type="button" class="szakasz-atnevez" aria-label="Csoport átnevezése: ${escape(alap)}">${ikon('ceruza')}</button>`);
      }
    }
    h2.classList.add('szakasz-fej');
    h2.setAttribute('role', 'button');
    h2.tabIndex = 0;
    h2.insertAdjacentHTML('beforeend', '<span class="szakasz-osszegzes"></span>');
    szakaszAllit(sz, Boolean((szakaszAllas ??= { ...(betoltMentett(SZAKASZ_ALLAS_KULCS) ?? {}) })[sz.dataset.szakasz]));
    sz.addEventListener('click', (ev) => {
      if (ev.target.closest('.szakasz-atnevez')) { ev.stopPropagation(); szakaszAtnevezes(sz); return; }
      // csukott csempe: bárhova koppintva nyílik; nyitottnál a fejléc csukja
      if (sz.classList.contains('csukva')) { szakaszAllit(sz, true); sz.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
      if (ev.target.closest('h2.szakasz-fej') === h2) szakaszAllit(sz, false);
    });
    h2.addEventListener('keydown', (ev) => {
      if (ev.target !== h2) return; // a ceruza gomb saját maga kezeli
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); szakaszAllit(sz, !sz.classList.contains('nyitva')); }
    });
  }
}
// Csukott csempén az összegzés: mennyi van megadva benne (vagy „nincs megadva”).
// Kétoszlopos rácsokban a sorban egyedül maradt csempe kitölti a sort (ne lógjon fél szélességben).
function racsPotlas() {
  for (const racs of document.querySelectorAll('.szakasz-racs, .kpi-racs, .kezdo-racs')) {
    if (!racs.offsetParent) continue;
    const elemek = [...racs.children].filter((x) => !x.hidden && getComputedStyle(x).display !== 'none');
    const szeles = racs.clientWidth * 0.75;
    const egyedul = new Set();
    let fel = null; // a sor elején álló fél szélességű elem
    for (const x of elemek) {
      // a már kiszélesített elem magától fél szélességű lenne
      if (x.offsetWidth > szeles && !x.classList.contains('racs-egyedul')) { if (fel) egyedul.add(fel); fel = null; continue; }
      fel = fel ? null : x;
    }
    if (fel) egyedul.add(fel);
    // csak a tényleges változás módosít (különben a figyelő újra és újra lefutna)
    for (const x of racs.children) x.classList.toggle('racs-egyedul', egyedul.has(x));
  }
}
let racsIdozito = 0;
new MutationObserver(() => { cancelAnimationFrame(racsIdozito); racsIdozito = requestAnimationFrame(racsPotlas); })
  .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });

function szakaszOsszegzes() {
  for (const sz of document.querySelectorAll('.szakasz[data-szakasz]')) {
    const hol = sz.querySelector('.szakasz-osszegzes');
    if (!hol) continue;
    const kod = sz.dataset.szakasz;
    let szoveg = '';
    const tetelek = allapot.anyag?.sorok ?? [];
    const kedvVan = (t) => Number.isFinite(allapot.arak[tetelKulcs(t)]?.kedvezmenyes);
    const aktualis = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
    const kalk = allapot.munkadij ? aktAjanlat() : null;
    const v = kod.startsWith('sajat') || ['szovegek', 'gnaptar', 'kapcsolatok', 'mentes', 'kinezet', 'pdfkinezet', 'adatok'].includes(kod) ? olvasAdatok() : null;
    if (kod === 'bolt-pdf' || kod === 'egysegarak') {
      const b = tetelek.filter(boltiArVan).length;
      const k2 = tetelek.filter(kedvVan).length;
      const becsult = becsultDb(tetelek.map(tetelKulcs), allapot.arBecsles);
      if (kod === 'bolt-pdf') {
        // csak a bolt PDF-jéből jött (friss) árak számítanak; a becsült nem feltöltés
        const friss = (m) => tetelek.filter((t) => arForras(tetelKulcs(t), m, allapot.arBecsles, allapot.feltoltesek) === 'friss').length;
        const fb = friss('bolti'); const fk = friss('kedvezmenyes');
        if (tetelek.length && (fb || fk)) szoveg = `Bolti ${fb}/${tetelek.length} · kedvezményes ${fk}/${tetelek.length}`;
        else if (becsult) szoveg = `Még nincs feltöltve · ${becsult} becsült ár`;
        else if (tetelek.length && olvasAdatok().ajanlat.anyagKuldve) szoveg = 'Lista elküldve · a bolt válaszára vár';
      } else if (tetelek.length && (b || k2)) szoveg = `${b}/${tetelek.length} tételnek van ára${becsult ? ` · ${becsult} becsült` : ''}`;
    } else if (kod === 'boltok') {
      if (allapot.boltok.length) szoveg = `${allapot.boltok.length} bolt összevetve`;
    } else if (kod === 'adatok') {
      const ido = kivitelezesIdo({ adat: { adatok: v } });
      szoveg = [v.ugyfel.nev, ido && `kezdés ${datumRovid(ido.kezd)}`].filter(Boolean).join(' · ');
    } else if (kod === 'ugyfelajanlat') {
      if (kalk?.vegosszeg) szoveg = `${penz(kalk.vegosszeg)}${allapot.ugyfelSzerkesztett ? ' · átírva' : ''}`;
    } else if (kod === 'belso') {
      if (kalk) szoveg = `Profit ${penz(kalk.munkadij.osszesen)}`;
    } else if (kod === 'sajat') {
      szoveg = v.vallalkozo.nev || '';
    } else if (kod === 'szovegek') {
      const n = ['titulus', 'anyagSzoveg', 'fizetes', 'garancia', 'tartalmaz', 'nemTartalmaz', 'jelvenyek'].filter((x) => v.vallalkozo[x]).length;
      szoveg = n ? `${n} saját szöveg` : '';
    } else if (kod === 'gnaptar') {
      szoveg = vanToken() ? 'Csatlakozva' : gnaptarBe() ? 'Beállítva, nincs csatlakozva' : '';
    } else if (kod === 'kapcsolatok') {
      szoveg = 'Munkasablonok, társ';
    } else if (kod === 'mentes') {
      const t = szamKulcs(MENTES_IDO_KULCS);
      szoveg = t ? `Utolsó: ${datumRovid(new Date(t).toISOString().slice(0, 10))}` : '';
    } else if (kod === 'kinezet') {
      szoveg = { vilagos: 'Világos', auto: 'Automatikus' }[document.documentElement.dataset.szin] ?? 'Sötét üveg';
    } else if (kod === 'anyaglista') {
      const n = allapot.anyag?.sorok?.length ?? 0;
      const arazott = n ? allapot.anyag.sorok.filter(boltiArVan).length : 0;
      const becsult = n ? becsultDb(allapot.anyag.sorok.map(tetelKulcs), allapot.arBecsles) : 0;
      if (n) szoveg = `${n} tétel${arazott ? ` · ${arazott} bolti árral` : ''}${becsult ? ` (${becsult} becsült)` : ''}`;
      if (allapot.plusz.length) szoveg = `${szoveg || 'Nincs listatétel'} · ${allapot.plusz.length} plusz`;
    } else if (kod === 'ai') {
      const j = allapot.aiJavaslatok?.length ?? 0;
      const f = allapot.aiKepek?.length ?? 0;
      if (j) szoveg = `${j} javaslat vár`;
      else if (f) szoveg = `${f} fotó csatolva`;
    } else if (kod === 'plusz') {
      if (allapot.plusz.length) szoveg = `${allapot.plusz.length} tétel`;
    } else if (kod === 'pdfkinezet') {
      const szin = PDF_SZINEK.find((x) => x.kod === v.vallalkozo.pdfSzin) ?? PDF_SZINEK[0];
      szoveg = `${szin.nev}${v.vallalkozo.pdfFelepites === 'osszeg-elol' ? ' · végösszeg elöl' : ''}`;
    } else if (kod === 'kezi') {
      const ossz = allapot.keziMunkadij.reduce((t, m) => t + (Math.round(Number(m.osszeg) || 0)), 0);
      if (ossz) szoveg = `${allapot.keziMunkadij.filter((m) => Number(m.osszeg) > 0).length} sor · ${penz(ossz)}`;
    } else if (kod === 'munkadij') {
      if (allapot.munkadij?.osszesen) szoveg = `Összesen ${penz(allapot.munkadij.osszesen)}`;
    } else {
      const szamok = [...sz.querySelectorAll('input[type=number]')].filter((el) => el.name && Number(el.value) > 0);
      const pipak = [...sz.querySelectorAll('input[type=checkbox]')].filter((el) => el.name && el.checked && !el.closest('[hidden]'));
      const valasztas = [...sz.querySelectorAll('select')].filter((el) => el.name && el.value && el.value !== 'nincs');
      // a lényeg kiírva: „2 WC-tartály, 1 mosdó, 1 zuhanyzó”, 3 fölött „+N”
      const cimke = (el) => (el.closest('label')?.querySelector('.mezo-nev, :scope > span:not(.lepteto):not(.mezo-ikon)')?.childNodes[0]?.textContent ?? '').trim();
      const reszek = [
        ...szamok.map((el) => { const c = cimke(el); return c ? `${ft.format(Number(el.value))} ${/^\p{Lu}\p{Ll}/u.test(c) ? c.charAt(0).toLowerCase() + c.slice(1) : c}` : ''; }),
        ...valasztas.map((el) => el.selectedOptions?.[0]?.textContent?.trim() ?? ''),
        ...pipak.map((el) => cimke(el)),
      ].filter(Boolean);
      const n = szamok.length + pipak.length + valasztas.length;
      if (reszek.length) szoveg = reszek.length > 3 ? `${reszek.slice(0, 3).join(', ')} +${reszek.length - 3}` : reszek.join(', ');
      else if (n) szoveg = `${n} tétel megadva`;
    }
    hol.textContent = szoveg || ({ ai: 'Még nem kértél javaslatot', plusz: 'Nincs plusz tétel', anyaglista: 'Még nincs tétel',
      'bolt-pdf': 'Még nincs feltöltve', boltok: 'Nincs másik bolt', egysegarak: 'Még nincs ár', allapot: 'Még nincs mentve',
      ugyfelajanlat: 'Még nincs összeg', belso: '–', gnaptar: 'Nincs beállítva', mentes: 'Még nem készült', sajat: 'nincs megadva', szovegek: 'Alapszövegek' }[kod] ?? 'nincs megadva');
    hol.classList.toggle('ures', !szoveg || ['kapcsolatok', 'kinezet'].includes(kod)); // ezek mindig ugyanazt mutatják, nem jelölnek kitöltést
    // a biztonsági mentés csukva is szól, ha még nem volt, vagy több mint 7 napja (borostyán)
    if (kod === 'mentes') hol.classList.toggle('mentes-regi', utolsoMentesSzoveg(szamKulcs(MENTES_IDO_KULCS)).regi);
  }
  racsArvaJeloles();
}
// 2 oszlopos csemperács: ha egy egyoszlopos csempe egyedül maradna a sorában (páratlan darab, vagy utána
// teljes szélességű elem jön), teljes szélességű lesz, így nem marad mellette üres hely.
function racsArvaJeloles() {
  for (const racs of document.querySelectorAll('.szakasz-racs')) {
    let oszlop = 0;
    let elozo = null;
    for (const el of racs.querySelectorAll(':scope > .kartya, :scope > #projekt > .kartya')) {
      el.classList.remove('racs-arva');
      const st = getComputedStyle(el);
      if (el.hidden || st.display === 'none') continue;
      if (st.gridColumnEnd === '-1') { if (oszlop === 1) elozo.classList.add('racs-arva'); oszlop = 0; continue; }
      oszlop = oszlop === 1 ? 0 : 1;
      elozo = el;
    }
    if (oszlop === 1 && elozo) elozo.classList.add('racs-arva');
  }
}

function megjelenitKeziMunkadij() {
  const hol = $('kezi-munkadij-sorok');
  if (!hol) return;
  hol.innerHTML = allapot.keziMunkadij.map((m, i) => `<div class="regi-munka kezi-munka">
      <input class="km-nev" data-i="${i}" placeholder="Pl. Alapszerelés" value="${escape(m.nev ?? '')}" aria-label="Munka megnevezése">
      <input class="km-osszeg" data-i="${i}" ${FT_MEZO} placeholder="Ft" value="${ezres(m.osszeg ?? '')}" aria-label="Munkadíj (Ft)">
      <button type="button" class="sor-torles" data-km-torol="${i}" aria-label="Törlés">×</button>
    </div>`).join('');
}

// Munkadíj gyors szerkesztése (az Ajánlat oldal Munkadíj csempéjéről és az alsó sáv „Munka” összegéről):
// a kézi munkadíj sorai (ugyanazok, mint a Projekt lépés alján), a tételekből számolt rész változatlan marad.
function munkadijAblak() {
  if (!allapot.munkadij) return;
  const keziOssz = () => allapot.keziMunkadij.reduce((t, m) => t + Math.round(Number(m.osszeg) || 0), 0);
  const szamolt = (allapot.munkadij.osszesen || 0) - keziOssz(); // a csempékből / tételekből (a kézi sorok nélkül)
  if (!allapot.keziMunkadij.length) allapot.keziMunkadij.push({ nev: '', osszeg: '', source: 'manual' });
  const hatter = document.createElement('div');
  hatter.className = 'parbeszed-hatter';
  const nev = olvasAdatok().ugyfel.nev;
  const rajzol = () => {
    hatter.innerHTML = `<div class="parbeszed munkadij-ablak" role="dialog" aria-modal="true" aria-labelledby="mda-cim">
      <div><h2 id="mda-cim">Munkadíj</h2>${nev ? `<p class="pk-al muted">${escape(nev)}</p>` : ''}</div>
      <div class="mda-sor"><span>A tételekből számolva</span><b>${penz(szamolt)}</b></div>
      <div class="mda-kezi">${allapot.keziMunkadij.map((m, i) => `<div class="regi-munka kezi-munka">
        <input class="md-nev" data-i="${i}" placeholder="Pl. Alapszerelés" value="${escape(m.nev ?? '')}" aria-label="Munka megnevezése">
        <input class="md-osszeg" data-i="${i}" ${FT_MEZO} placeholder="Ft" value="${ezres(m.osszeg ?? '')}" aria-label="Munkadíj (Ft)">
        <button type="button" class="sor-torles" data-md-torol="${i}" aria-label="Sor törlése">×</button></div>`).join('')}</div>
      <button type="button" class="link-gomb mda-uj" data-md-uj>+ Új sor</button>
      <div class="mda-sor mda-ossz"><span>Munkadíj összesen</span><b id="mda-ossz">${penz(szamolt + keziOssz())}</b></div>
      <p class="megj" style="margin:0">A kézzel írt sorok hozzáadódnak a tételekből számolt munkadíjhoz (a Projekt lépés alján is látszanak).</p>
      <div class="parbeszed-gombok"><button type="button" class="mda-kesz">Kész</button></div></div>`;
  };
  const zar = () => {
    allapot.keziMunkadij = allapot.keziMunkadij.filter((m) => String(m.nev ?? '').trim() || Number(m.osszeg));
    ment(KEZI_MUNKA_KULCS, allapot.keziMunkadij);
    hatter.remove(); document.removeEventListener('keydown', esc, true);
    megjelenitKeziMunkadij();
    frissit();
  };
  const esc = (ev) => { if (ev.key === 'Escape') { ev.stopImmediatePropagation(); zar(); } };
  hatter.addEventListener('input', (ev) => {
    const m = allapot.keziMunkadij[Number(ev.target.dataset.i)];
    if (!m) return;
    if (ev.target.classList.contains('md-nev')) m.nev = ev.target.value;
    if (ev.target.classList.contains('md-osszeg')) m.osszeg = ftSzam(ev.target.value) || 0;
    kiir('mda-ossz', penz(szamolt + keziOssz()));
  });
  hatter.addEventListener('click', (ev) => {
    if (ev.target === hatter || ev.target.closest('.mda-kesz')) { zar(); return; }
    if (ev.target.closest('[data-md-uj]')) {
      allapot.keziMunkadij.push({ nev: '', osszeg: '', source: 'manual' }); rajzol();
      hatter.querySelector('.kezi-munka:last-child .md-nev')?.focus(); return;
    }
    const t = ev.target.closest('[data-md-torol]');
    if (t) { allapot.keziMunkadij.splice(Number(t.dataset.mdTorol), 1); rajzol(); }
  });
  rajzol();
  document.addEventListener('keydown', esc, true);
  document.body.append(hatter);
  ikonozas();
  const ures = [...hatter.querySelectorAll('.md-osszeg')].find((x) => !x.value);
  (ures ?? hatter.querySelector('.md-osszeg'))?.focus();
}
function keziMunkadijEsemenyek() {
  const kartya = $('kezi-munkadij');
  if (!kartya) return;
  const mentes = () => { ment(KEZI_MUNKA_KULCS, allapot.keziMunkadij); frissit(); };
  kartya.addEventListener('input', (ev) => {
    const i = Number(ev.target.dataset.i);
    if (!allapot.keziMunkadij[i]) return;
    if (ev.target.classList.contains('km-nev')) allapot.keziMunkadij[i].nev = ev.target.value;
    if (ev.target.classList.contains('km-osszeg')) allapot.keziMunkadij[i].osszeg = ftSzam(ev.target.value) || 0;
    mentes();
  });
  kartya.addEventListener('click', (ev) => {
    if (ev.target.closest('#kezi-munka-uj')) {
      allapot.keziMunkadij.push({ nev: '', osszeg: '', source: 'manual' });
      megjelenitKeziMunkadij();
      kartya.querySelector('.kezi-munka:last-child .km-nev')?.focus();
      mentes();
    }
    const t = ev.target.closest('[data-km-torol]');
    if (t) { allapot.keziMunkadij.splice(Number(t.dataset.kmTorol), 1); megjelenitKeziMunkadij(); mentes(); }
  });
}

// ---- Régi ajánlat felvétele (PDF-ből beolvasott anyag + kézi munkadíj) ----

const regiAnyagSor = (t = {}) => `<div class="regi-sor"${t.eredeti ? ` data-eredeti="${escape(t.eredeti)}"` : ''}>
    <label class="regi-pipa"><input type="checkbox" class="rs-be" ${t.be === false ? '' : 'checked'} aria-label="Benne van"></label>
    <input class="rs-cikk" placeholder="Megnevezés" value="${escape(t.cikk ?? '')}" aria-label="Megnevezés">
    <input class="rs-menny" type="number" min="0" step="any" value="${t.mennyiseg ?? 1}" aria-label="Mennyiség" title="Mennyiség">
    <input class="rs-egyseg" value="${escape(t.egyseg ?? 'db')}" aria-label="Egység" title="Egység">
    <input class="rs-ar" type="number" min="0" step="any" placeholder="bolti ár" value="${t.ar ?? ''}" aria-label="Bolti bruttó egységár" title="Bolti bruttó egységár (Ft) – ezen kapja az ügyfél">
    <input class="rs-kedv" type="number" min="0" step="any" placeholder="kedv. ár" value="${t.kedv ?? ''}" aria-label="Kedvezményes egységár" title="Kedvezményes (beszerzési) bruttó egységár (Ft)">
  </div>`;
const regiMunkaSor = (m = {}) => `<div class="regi-munka">
    <input class="rm-nev" placeholder="Pl. Alapszerelés" value="${escape(m.nev ?? '')}" aria-label="Munka megnevezése">
    <input class="rm-osszeg" ${FT_MEZO} placeholder="Ft" value="${ezres(m.osszeg ?? '')}" aria-label="Munkadíj (Ft)">
  </div>`;

function regiAjanlatSzerkeszto(r = null) {
  const adat = r?.adat ?? {};
  const regi = adat.regi ?? {};
  const tetelek = regi.anyag ?? (adat.plusz ?? []).map((t) => ({ cikk: t.cikk, mennyiseg: t.mennyiseg, egyseg: t.egyseg, ar: adat.arak?.[tetelKulcs(t)]?.bolti, kedv: adat.arak?.[tetelKulcs(t)]?.kedvezmenyes }));
  const munkak = regi.munkadij?.length ? regi.munkadij : [{ nev: 'Munkadíj', osszeg: '' }];
  szerkesztoAblak({
    cim: r ? 'Felvett ajánlat' : 'Ajánlat felvétele kézzel vagy PDF-ből',
    leiras: 'Egy máshol készült vagy korábban elfogadott ajánlat: elég az ügyfél, a munkadíj és az anyag összege – vagy az anyag tételesen, akár PDF-ből beolvasva.',
    torzs: `<div class="harmas">
        <label class="mezo"><span>Ügyfél neve</span><input name="nev" value="${escape(r?.ugyfel ?? '')}"></label>
        <label class="mezo"><span>Dátum</span><input name="datum" type="date" required value="${escape(r?.datum ?? maISO())}"></label>
        <label class="mezo"><span>Állapot</span><select name="allapot">${ALLAPOTOK.map((a) => `<option value="${a.kod}"${a.kod === (r?.allapot ?? 'elfogadva') ? ' selected' : ''}>${a.nev}</option>`).join('')}</select></label>
      </div>
      <label class="mezo"><span>Cím / a munka helye</span><input name="cim" value="${escape(r?.cim ?? '')}"></label>
      <label class="mezo"><span>Felvétel módja</span><select name="mod">
        <option value="teljes">Teljes ajánlat – szerkeszthető, PDF, naptár (pl. elfogadott, még kivitelezendő munka)</option>
        <option value="lezart"${r ? ' selected' : ''}>Lezárt munka – csak nyilvántartás (statisztika, bevétel)</option></select></label>
      <div class="harmas regi-kivitelezes">
        <label class="mezo"><span>Kivitelezés kezdete (nem kötelező)</span><input name="kezdes" type="date"></label>
        <label class="mezo"><span>Hány munkanap?</span><input name="napok" type="number" min="1" step="1" placeholder="pl. 4"></label>
      </div>
      <label class="mezo"><span>Anyag összesen, bruttó (a tételek bolti árából számolja, felülírható)</span>
        <input name="anyagOsszeg" ${FT_MEZO} placeholder="pl. 615 900" value="${escape(ezres(regi.anyagOsszeg ?? ''))}"${regi.anyagOsszegKezi ? ' data-kezi="1"' : ''}></label>
      <div class="mezo"><span>Anyag tételesen (nem kötelező)</span>
        <div class="actions kicsi-gombok"><label class="button kicsi fajl-gomb-kicsi" for="regi-pdf" data-ikon="feltolt">Bolti / ajánlat PDF</label>
          <input type="file" id="regi-pdf" accept="application/pdf,.pdf" class="rejtett-fajl">
          <label class="button kicsi fajl-gomb-kicsi" for="regi-kedv-pdf" data-ikon="feltolt">Kedvezményes PDF</label>
          <input type="file" id="regi-kedv-pdf" accept="application/pdf,.pdf" class="rejtett-fajl">
          <button type="button" class="kicsi button" id="regi-uj-sor">+ Tétel</button></div>
        <p class="muted regi-uzenet" aria-live="polite" style="margin:0"></p>
        <div class="regi-fej muted"><span></span><span>Megnevezés</span><span>Menny.</span><span>Egys.</span><span>Bolti ár</span><span>Kedv. ár</span></div>
        <div class="regi-sorok">${tetelek.map(regiAnyagSor).join('')}</div>
      </div>
      <div class="mezo"><span>Munkadíj</span>
        <div class="regi-munkak">${munkak.map(regiMunkaSor).join('')}</div>
        <div class="actions kicsi-gombok"><button type="button" class="kicsi button" id="regi-uj-munka">+ Munkadíj sor</button></div>
      </div>
      <label class="mezo"><span>Anyag beszerzési ára összesen (a kedvezményes árakból számolja, felülírható)</span>
        <input name="beszerzes" ${FT_MEZO} value="${escape(ezres(regi.beszerzes ?? ''))}"${regi.beszerzesKezi ? ' data-kezi="1"' : ''}></label>
      <label class="check"><input type="checkbox" name="tudastar" ${r ? '' : 'checked'}><span>A tételek nevének és árának mentése a tudástárba (ármemória, névjavaslatok, AI)</span></label>
      <p class="regi-osszeg"></p>`,
    mentes: (urlap) => {
      const anyag = [...urlap.querySelectorAll('.regi-sor')].map((sor) => ({
        be: sor.querySelector('.rs-be').checked,
        cikk: sor.querySelector('.rs-cikk').value.trim().replace(/\s+/g, ' '),
        mennyiseg: Number(sor.querySelector('.rs-menny').value) || 0,
        egyseg: sor.querySelector('.rs-egyseg').value.trim() || 'db',
        ar: sor.querySelector('.rs-ar').value === '' ? null : Number(sor.querySelector('.rs-ar').value),
        kedv: sor.querySelector('.rs-kedv').value === '' ? null : Number(sor.querySelector('.rs-kedv').value),
        ...(sor.dataset.eredeti ? { eredeti: sor.dataset.eredeti } : {}),
      })).filter((t) => t.cikk);
      const munkadij = [...urlap.querySelectorAll('.regi-munka')].map((sor) => ({
        nev: sor.querySelector('.rm-nev').value.trim() || 'Munkadíj', osszeg: Math.round(ftSzam(sor.querySelector('.rm-osszeg').value) || 0),
      })).filter((m) => m.osszeg > 0);
      const anyagOsszeg = Math.round(ftSzam(urlap.elements.anyagOsszeg.value) || 0);
      const tetelesen = anyag.filter((t) => t.be && t.mennyiseg > 0);
      // Ha nincs tételes anyag, az összeg egy "Anyag" tételként kerül be (így a teljes ajánlatban is számol).
      const benne = tetelesen.length || !anyagOsszeg ? tetelesen
        : [{ be: true, cikk: 'Anyag (az elfogadott ajánlat szerint)', mennyiseg: 1, egyseg: 'tétel', ar: anyagOsszeg, osszesitett: true }];
      // Kézzel átírt anyagösszeg (pl. kerekített régi ajánlat) felülírja a tételek összegét.
      const anyagKezi = Boolean(urlap.elements.anyagOsszeg.dataset.kezi) && anyagOsszeg > 0;
      const anyagBolti = anyagKezi ? anyagOsszeg : Math.round(benne.reduce((ö, t) => ö + (t.ar ?? 0) * t.mennyiseg, 0));
      const munkaOssz = munkadij.reduce((ö, m) => ö + m.osszeg, 0);
      const beszerzes = urlap.elements.beszerzes.value === '' ? null : Math.round(ftSzam(urlap.elements.beszerzes.value));
      const datum = urlap.elements.datum.value || maISO();
      // Tételenként a kedvezményes ár is (így a teljes ajánlatban tételes a haszon); összesített anyagnál a beírt beszerzés.
      const arak = Object.fromEntries(benne.filter((t) => t.ar > 0 || t.kedv > 0).map((t) => [tetelKulcs(t), {
        ...(t.ar > 0 ? { bolti: t.ar } : {}),
        ...(t.kedv > 0 ? { kedvezmenyes: t.kedv } : t.osszesitett && beszerzes !== null ? { kedvezmenyes: beszerzes } : {}) }]));
      const tudastarba = Object.fromEntries(Object.entries(arak).filter(([k]) => !benne.find((t) => t.osszesitett && tetelKulcs(t) === k)));
      const rekord = r ?? { id: ujAzonosito(), letrehozva: `${datum}T12:00:00.000Z`, regi: true };
      Object.assign(rekord, {
        modositva: mostISO(),
        allapotValtozas: rekord.allapot === urlap.elements.allapot.value ? rekord.allapotValtozas : mostISO(),
        allapot: urlap.elements.allapot.value,
        ugyfel: urlap.elements.nev.value.trim(),
        cim: urlap.elements.cim.value.trim(),
        datum,
        osszeg: {
          munkadij: munkaOssz, anyagBolti,
          anyagKedvezmenyes: beszerzes ?? anyagBolti, anyagHaszon: beszerzes === null ? 0 : anyagBolti - beszerzes,
          vegosszeg: munkaOssz + anyagBolti,
        },
        adat: {
          projekt: uresProjekt(),
          plusz: benne.map((t) => ({ cikk: t.cikk, egyseg: t.egyseg, mennyiseg: t.mennyiseg, forras: 'regi' })),
          arak,
          adatok: { ugyfel: { nev: urlap.elements.nev.value.trim(), cim: urlap.elements.cim.value.trim() }, ajanlat: { datum } },
          regi: { anyag, munkadij, beszerzes, beszerzesKezi: Boolean(urlap.elements.beszerzes.dataset.kezi), anyagOsszeg: anyagOsszeg || '', anyagOsszegKezi: anyagKezi },
        },
      });
      if (urlap.elements.tudastar.checked) armemoriaRogzites(tudastarba, datum);
      if (urlap.elements.mod.value === 'teljes') {
        // Teljes értékű ajánlat: betöltés a szerkesztőbe (anyag plusz tételként a PDF áraival, kézi munkadíj),
        // mentés a kiválasztott állapottal; a régi nyilvántartási rekord helyére kerül.
        const kezdes = urlap.elements.kezdes.value;
        const teljes = {
          projekt: uresProjekt(),
          plusz: rekord.adat.plusz.map((t) => ({ ...t, forras: 'regi' })),
          arak,
          keziMunkadij: munkadij,
          adatok: {
            ugyfel: rekord.adat.adatok.ugyfel,
            ajanlat: { datum, ...(kezdes ? { idopontTipus: 'kivitelezes', idopont: kezdes, idotartam: Number(urlap.elements.napok.value) || 1 } : {}) },
          },
        };
        const allapotKod = rekord.allapot;
        setTimeout(async () => {
          if (!(await mentetlenKezelese('régi ajánlat'))) return;
          if (r) allapot.ajanlatok = allapot.ajanlatok.filter((x) => x.id !== r.id);
          munkaBetoltes(teljes, null);
          ajanlatMentese();
          const uj = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
          if (uj) { uj.allapot = allapotKod; uj.allapotValtozas = mostISO(); uj.letrehozva = `${datum}T12:00:00.000Z`; }
          ajanlatokMentese();
          megjelenitAjanlatAllapot();
          megjelenitAjanlatok();
          nezetValtas('ajanlat');
        }, 0);
        return true;
      }
      if (!r) allapot.ajanlatok.push(rekord);
      ajanlatokMentese();
      megjelenitAjanlatok();
      return true;
    },
    torles: r ? { felirat: 'Ajánlat törlése', kerdes: 'Törlöd ezt a régi ajánlatot? Nem vonható vissza.', vegrehajt: () => {
      allapot.ajanlatok = allapot.ajanlatok.filter((x) => x.id !== r.id);
      ajanlatokMentese();
      megjelenitAjanlatok();
    } } : null,
  });
  const hatter = [...document.querySelectorAll('.parbeszed-hatter')].at(-1);
  const urlap = hatter.querySelector('form');
  urlap.classList.add('regi-urlap');
  const beszerzesMezo = urlap.elements.beszerzes;
  const osszegFrissit = () => {
    let anyag = 0; let kedv = 0; let vanKedv = false;
    for (const sor of urlap.querySelectorAll('.regi-sor')) {
      if (!sor.querySelector('.rs-be').checked) continue;
      const q = Number(sor.querySelector('.rs-menny').value) || 0;
      const b = Number(sor.querySelector('.rs-ar').value) || 0;
      const k = sor.querySelector('.rs-kedv').value;
      anyag += b * q;
      // ahol nincs kedvezményes ár, ott a bolti számít beszerzésnek (azon nincs haszon)
      if (k !== '') vanKedv = true;
      kedv += (k === '' ? b : Number(k) || 0) * q;
    }
    // A bruttó anyagösszeg a bolti árakból számolódik, amíg kézzel át nem írod (üresre törölve újra számol).
    const anyagMezo = urlap.elements.anyagOsszeg;
    if (!anyagMezo.dataset.kezi && urlap.querySelector('.regi-sor')) anyagMezo.value = anyag > 0 ? ezres(Math.round(anyag)) : '';
    if (anyagMezo.dataset.kezi || !anyag) anyag = ftSzam(anyagMezo.value) || 0;
    // A beszerzés a kedvezményes árakból számolódik, amíg kézzel át nem írod (üresre törölve újra számol).
    if (vanKedv && !beszerzesMezo.dataset.kezi) beszerzesMezo.value = ezres(Math.round(kedv));
    const munka = [...urlap.querySelectorAll('.rm-osszeg')].reduce((ö, el) => ö + (ftSzam(el.value) || 0), 0);
    const besz = beszerzesMezo.value === '' ? null : ftSzam(beszerzesMezo.value);
    urlap.querySelector('.regi-osszeg').innerHTML = `Anyag <strong>${penz(Math.round(anyag))}</strong> + munkadíj <strong>${penz(munka)}</strong> = <strong>${penz(Math.round(anyag + munka))}</strong>`
      + (besz !== null ? `<br><span class="muted">Beszerzés ${penz(Math.round(besz))} · anyaghaszon <strong>${penz(Math.round(anyag - besz))}</strong> · profit <strong>${penz(Math.round(anyag - besz + munka))}</strong></span>` : '');
  };
  urlap.elements.anyagOsszeg.addEventListener('input', (ev) => {
    if (ev.target.value === '') delete ev.target.dataset.kezi; else ev.target.dataset.kezi = '1';
  });
  beszerzesMezo.addEventListener('input', () => {
    if (beszerzesMezo.value === '') delete beszerzesMezo.dataset.kezi; else beszerzesMezo.dataset.kezi = '1';
  });
  urlap.addEventListener('input', osszegFrissit);
  urlap.addEventListener('change', osszegFrissit);
  urlap.addEventListener('click', (ev) => {
    if (ev.target.closest('#regi-uj-sor')) { urlap.querySelector('.regi-sorok').insertAdjacentHTML('beforeend', regiAnyagSor()); osszegFrissit(); }
    if (ev.target.closest('#regi-uj-munka')) urlap.querySelector('.regi-munkak').insertAdjacentHTML('beforeend', regiMunkaSor({ osszeg: '' }));
  });
  urlap.querySelector('#regi-pdf').addEventListener('change', async (ev) => {
    const fajl = ev.target.files?.[0];
    ev.target.value = '';
    if (!fajl) return;
    const uz = urlap.querySelector('.regi-uzenet');
    uz.textContent = `${fajl.name} beolvasása…`;
    try {
      const szoveg = await pdfSzoveg(fajl);
      // Árakkal (bolti árajánlat, régi ügyfélajánlat), vagy ha nincs ár, csak a tételek mennyiséggel.
      const { jeloltek } = boltValaszBeolvasas(szoveg, [], 'bolti');
      let uj = jeloltek.filter((j) => !nemTetelNev(j.cikk)).map((j) => ({ cikk: j.cikk, mennyiseg: j.mennyiseg, egyseg: j.egyseg, ar: j.ar?.bolti ?? null }));
      if (!uj.length) uj = anyagListaBeolvasas(szoveg).map((t) => ({ ...t, ar: null }));
      // Ismert névre igazítás, hogy a tudástárban ne legyen kétféle név.
      const ismertek = ismertNevek();
      for (const t of uj) {
        const h = hasonloNevek(t.cikk, [...ismertek.keys()], 1)[0];
        if (h && egysegEgyezik(ismertek.get(h), t.egyseg)) { t.eredeti = t.cikk; t.cikk = h; t.egyseg = ismertek.get(h); }
      }
      if (!urlap.elements.nev.value && !r) urlap.elements.nev.value = '';
      urlap.querySelector('.regi-sorok').insertAdjacentHTML('beforeend', uj.map(regiAnyagSor).join(''));
      uz.textContent = uj.length ? `${uj.length} tétel beolvasva (${uj.filter((t) => t.ar).length} árral). Nézd át, a nem odaillőt vedd ki a pipával.` : 'Nem találtam tételt ebben a PDF-ben.';
      osszegFrissit();
    } catch (err) {
      uz.textContent = `A PDF nem olvasható be: ${err.message}`;
    }
  });
  // Kedvezményes PDF: a sorokhoz (bolti vagy ismert név alapján) beírja a kedvezményes egységárat.
  urlap.querySelector('#regi-kedv-pdf').addEventListener('change', async (ev) => {
    const fajl = ev.target.files?.[0];
    ev.target.value = '';
    if (!fajl) return;
    const uz = urlap.querySelector('.regi-uzenet');
    uz.textContent = `${fajl.name} beolvasása…`;
    try {
      const szoveg = await pdfSzoveg(fajl);
      const sorElemek = [...urlap.querySelectorAll('.regi-sor')].filter((s) => s.querySelector('.rs-cikk').value.trim());
      // Minden sor kétszer: az eredeti bolti néven (ez van a kedvezményes PDF-ben is) és az átírt néven.
      const sorok = sorElemek.flatMap((el, i) => [el.dataset.eredeti, el.querySelector('.rs-cikk').value.trim()]
        .filter((n, j, t) => n && t.indexOf(n) === j)
        .map((cikk) => ({ cikk, egyseg: el.querySelector('.rs-egyseg').value.trim() || 'db', mennyiseg: Number(el.querySelector('.rs-menny').value) || 1, i })));
      const { arak, jeloltek } = boltValaszBeolvasas(szoveg, sorok, 'kedvezmenyes');
      const talalt = new Set();
      for (const s of sorok) {
        const ar = arak.get(tetelKulcs(s));
        if (!ar || talalt.has(s.i)) continue;
        const k = ar.kedvezmenyes ?? ar.bolti;
        if (!(k > 0)) continue;
        sorElemek[s.i].querySelector('.rs-kedv').value = Math.round(k * 100) / 100;
        talalt.add(s.i);
      }
      // Amit a sorillesztés nem talált (pl. kétsoros tétel), azt a PDF tételnevei között keresi: azonos vagy hasonló név, azonos egység.
      const kisNev = (x) => String(x ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
      const jeloltNevek = jeloltek.map((j) => j.cikk);
      sorElemek.forEach((el, i) => {
        if (talalt.has(i)) return;
        const egyseg = el.querySelector('.rs-egyseg').value.trim() || 'db';
        const nevek = [el.dataset.eredeti, el.querySelector('.rs-cikk').value.trim()].filter(Boolean);
        const j = jeloltek.find((x) => nevek.some((n) => kisNev(n) === kisNev(x.cikk)))
          ?? nevek.map((n) => hasonloNevek(n, jeloltNevek, 2)).map((h) => (h.length === 1 ? jeloltek.find((x) => x.cikk === h[0]) : null)).find(Boolean);
        const k = j?.ar?.kedvezmenyes ?? j?.ar?.bolti;
        if (!j || !(k > 0) || !egysegEgyezik(j.egyseg, egyseg)) return;
        el.querySelector('.rs-kedv').value = Math.round(k * 100) / 100;
        talalt.add(i);
      });
      // Ha még nincs tétel, a kedvezményes PDF tételei kerülnek be (a bolti ár később is beírható).
      let ujDb = 0;
      if (!sorElemek.length) {
        const uj = jeloltek.filter((j) => !nemTetelNev(j.cikk)).map((j) => ({ cikk: j.cikk, mennyiseg: j.mennyiseg, egyseg: j.egyseg, ar: null, kedv: j.ar?.kedvezmenyes ?? j.ar?.bolti ?? null }));
        urlap.querySelector('.regi-sorok').insertAdjacentHTML('beforeend', uj.map(regiAnyagSor).join(''));
        ujDb = uj.length;
      }
      const hiany = sorElemek.length - talalt.size;
      uz.textContent = ujDb ? `${ujDb} tétel beolvasva kedvezményes árral – a bolti árat a bolti PDF-fel vagy kézzel add meg.`
        : talalt.size ? `${talalt.size} tételnél beírtam a kedvezményes árat${hiany ? `, ${hiany} tételnél nem találtam (ott a bolti ár számít beszerzésnek – kézzel is beírhatod)` : ''}.`
          : 'Nem találtam egyező tételt a kedvezményes PDF-ben.';
      osszegFrissit();
    } catch (err) {
      uz.textContent = `A PDF nem olvasható be: ${err.message}`;
    }
  });
  osszegFrissit();
  ikonozas();
}

// ---- Napi teendők (az Ajánlatok tetején) ----

function megjelenitTeendok() {
  const kartya = $('teendok-kartya');
  if (!kartya) return; // a duplázott Teendők kártya megszűnt (a teendők a Naptárnál / Kezdőlapon vannak)
  const lista = teendok(allapot.ajanlatok, maISO(), betoltMentett(TEENDO_REJTVE_KULCS) ?? {});
  kartya.hidden = !lista.length;
  if (!lista.length) { kartya.innerHTML = ''; return; }
  kartya.innerHTML = `<h2 class="kartya-fej"><span class="fej-ikon">${ikon('naptar')}</span>Teendők <span class="muted">(${lista.length})</span></h2>
    <ul class="teendo-lista">${lista.map((t) => `<li class="teendo teendo-${t.tipus}">
      <button type="button" class="teendo-szoveg" data-teendo-nyit="${t.id}"><span>${escape(t.szoveg)}</span>${t.al ? `<span class="muted">${escape(t.al)}</span>` : ''}</button>
      <button type="button" class="sor-torles teendo-rejt" data-teendo-rejt="${escape(t.kulcs)}" aria-label="Mára elrejtés" title="Mára elrejtés">×</button>
    </li>`).join('')}</ul>`;
}

// ---- Sablonok és másolás ----

const sablonok = () => (betoltMentett(SABLON_KULCS) ?? []).filter((x) => x?.id && x?.adat);

// Új (még nem mentett) ajánlat egy sablonból vagy egy korábbi ajánlat másolatából.
async function sablonBetoltes(adat, nev, { munkaNev = true } = {}) {
  if (!(await mentetlenKezelese('sablon'))) return;
  munkaBetoltes(adat, null);
  nezetValtas('projekt');
  if (munkaNev && !olvasAdatok().ajanlat.munkaNev) munkaNevBeallitas(nev);
}

function sablonAblak() {
  const lista = sablonok();
  szerkesztoAblak({
    cim: 'Sablonok',
    leiras: 'Egy sablon kitölti a kiállásokat, munkákat, plusz és kézzel átírt tételeket; az ügyfél és a bolti árak üresen maradnak.',
    torzs: `${lista.length ? `<ul class="sablon-lista">${lista.map((x) => `<li>
        <button type="button" class="kicsi sablon-betolt" data-sablon-betolt="${x.id}">${escape(x.nev)}</button>
        <button type="button" class="sor-torles" data-sablon-torol="${x.id}" aria-label="Sablon törlése: ${escape(x.nev)}">×</button></li>`).join('')}</ul>`
      : '<p class="muted" style="margin:0">Még nincs sablon.</p>'}
      <label class="mezo"><span>A mostani munka mentése sablonként – név</span><input name="nev" placeholder="Pl. Panel fürdő, Kazáncsere"></label>`,
    mentes: (urlap) => {
      const nev = urlap.elements.nev.value.trim();
      if (!nev) { urlap.elements.nev.setCustomValidity('Adj nevet a sablonnak.'); urlap.elements.nev.reportValidity(); return false; }
      const uj = sablonok().filter((x) => x.nev.toLowerCase() !== nev.toLowerCase());
      uj.push({ id: `s${Date.now().toString(36)}`, nev, adat: munkaSablon(pillanatkep()) });
      ment(SABLON_KULCS, uj);
      return true;
    },
  });
  [...document.querySelectorAll('.parbeszed-hatter')].at(-1)?.querySelector('button[type=submit]')?.replaceChildren('Mentés sablonként');
}

document.addEventListener('click', async (ev) => {
  const betolt = ev.target.closest('[data-sablon-betolt]');
  const torol = ev.target.closest('[data-sablon-torol]');
  if (!betolt && !torol) return;
  const s = sablonok().find((x) => x.id === (betolt ?? torol).dataset[betolt ? 'sablonBetolt' : 'sablonTorol']);
  if (!s) return;
  const hatter = ev.target.closest('.parbeszed-hatter');
  if (torol) {
    ment(SABLON_KULCS, sablonok().filter((x) => x.id !== s.id));
    torol.closest('li')?.remove();
    return;
  }
  hatter?.remove();
  await sablonBetoltes(s.adat, s.nev);
});

// ---- „Kész: PDF és küldés” – mentés, Elküldve állapot, PDF, majd a levél az ügyfélnek ----

// ---- Ellenőrzés küldés előtt: a „PDF és küldés” fölött sáv, ha hiányzik valami ----
function kuldesHianyok() {
  const kulcsok = (allapot.anyag?.sorok ?? []).map(tetelKulcs);
  return kuldesElottiHianyok({ ugyfel: olvasAdatok().ugyfel, anyagTetelek: csakMunkadijMod() ? 0 : kulcsok.length,
    anyagKoltseg: ajanlatOsszeg().anyagBolti, becsultArak: becsultDb(kulcsok, allapot.arBecsles) });
}
// A hiányokat (ügyfélnév, bolti árak) nem állandó sáv jelzi: a „PDF és küldés” kérdezi meg (ajanlatKeszKuldes).
// Itt csak a fiókok apró jelzései frissülnek: kiválasztott modulok száma, „Újrakezdés az eredetiből” gomb.
function kuldesEllenorzes() {
  const db = document.querySelectorAll('#modul-valaszto input[type=checkbox]:checked').length;
  kiir('ao-modulok-db', db ? `· ${db} kiválasztva` : '');
  const vissza = $('ao-szerk-vissza');
  if (vissza) vissza.hidden = !(allapot.ugyfelSzerkesztett || Object.keys(allapot.utemOsszegek).length);
}
// ---- Az Ajánlat lépés összefoglalója: ügyfél és munka, belső számok (profit / munkanap), az ajánlat formája ----
function alapNapok(adatok = olvasAdatok()) {
  return kivitelezesIdo({ adat: { adatok } })?.napok ?? napokSzovegbol(adatok.ajanlat.kivitelezesiIdo);
}
function megjelenitAjanlatOsszefoglalo(a) {
  const d = olvasAdatok();
  const u = d.ugyfel;
  const ido = kivitelezesIdo({ adat: { adatok: d } });
  const idopont = ido ? `Kezdés: ${datumRovid(ido.kezd)}${ido.ido ? ` ${ido.ido}` : ''}${ido.napok > 1 ? ` · ${ido.napok} munkanap` : ''}`
    : d.ajanlat.idopont ? `Felmérés: ${datumRovid(d.ajanlat.idopont.slice(0, 10))}${d.ajanlat.idopont.length > 10 ? ` ${d.ajanlat.idopont.slice(11, 16)}` : ''}` : '';
  const sorok = [
    u.munkaHelye || u.cim ? escape(u.munkaHelye || u.cim) : '',
    [u.telefon, u.email].filter(Boolean).map(escape).join(' · ') || '<span class="hiany-jel">nincs telefon, e-mail</span>',
    idopont && escape(idopont),
    d.ajanlat.szam ? `Ajánlat #${escape(d.ajanlat.szam)}${d.ajanlat.datum ? ` · ${escape(datumRovid(d.ajanlat.datum))}` : ''}` : '',
  ].filter(Boolean);
  $('ao-ugyfel').innerHTML = `<div class="ao-ugyfel-fej"><div><b>${u.nev ? escape(u.nev) : '<span class="hiany-jel">Nincs megadva az ügyfél neve</span>'}</b>
      ${d.ajanlat.munkaNev ? `<span class="ao-munka">${escape(d.ajanlat.munkaNev)}</span>` : ''}</div>
      <button type="button" class="kicsi button" data-ao-nyit="adatok" data-ikon="ceruza">Ügyféladatok szerkesztése</button></div>
    <ul>${sorok.map((x) => `<li${x.includes('hiany-jel') ? ' class="hiany"' : ''}>${x}</li>`).join('')}</ul>`;
  ikonozas();
  const o = { munkadij: a.munkadij.osszesen, anyagBolti: a.anyagBolti, anyagKedvezmenyes: a.anyagKedvezmenyes, anyagHaszon: a.haszon, vegosszeg: a.vegosszeg };
  const b = belsoSzamok(o, Number(String(d.ajanlat.becsultNap).replace(',', '.')) || alapNapok(d));
  kiir('ao-profit', penz(b.profit));
  $('ao-szamok-lista').innerHTML = `
    <div class="ao-szerk" data-munkadij-szerk role="button" tabindex="0" aria-label="Munkadíj: ${penz(b.munkadij)} – szerkesztés"><dt>Munkadíj <span class="ao-ceruza" data-ikon="ceruza" aria-hidden="true"></span></dt><dd>${penz(b.munkadij)}</dd></div>
    <div><dt>Anyagköltség <small>(beszerzés)</small></dt><dd>${a.anyag.length ? penz(b.anyagKoltseg) : '–'}</dd></div>
    <div><dt>Anyag árrés</dt><dd>${b.arresSzazalek === null ? '–' : `${String(b.arresSzazalek).replace('.', ',')}% <small>${penz(b.anyagHaszon)}</small>`}</dd></div>`;
  ikonozas();
  aoPmnFrissites(b);
  // az ajánlat formája: csomagáras (összesítve) vagy tételes
  const md = adatokForm.elements['ajanlat.munkadijTetelesen'];
  const an = adatokForm.elements['ajanlat.anyagTetelesen'];
  const teteles = md.value === 'igen';
  for (const g of document.querySelectorAll('[data-ao-mod]')) g.setAttribute('aria-pressed', String((g.dataset.aoMod === 'teteles') === teteles));
  kiir('ao-mod-leiras', `Munkadíj: ${md.selectedOptions[0]?.textContent.toLowerCase() ?? ''} · anyag: ${an.selectedOptions[0]?.textContent.toLowerCase() ?? ''}`);
  aoAamFrissites();
  kiir('ao-forma-leiras', teteles ? 'Részletes: a munkadíj tételesen, az anyag részletes listával.' : 'Csomagáras: a munkadíj ütemenként összesítve, anyaglista nélkül.');
}
// Az ajánlat lépésben: ha ezzel a munkával idén átlépnéd az AAM-határt (vagy már át is lépted), szól.
function aoAamFrissites() {
  const hol = $('ao-aam');
  if (!hol) return;
  const a = aamMost();
  const kalk = a && allapot.munkadij ? aktAjanlat() : null;
  const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
  const ez = kalk && !(r && elfogadott(r.allapot)) ? Math.round(kalk.vegosszeg || 0) : 0; // az elfogadott már benne van a várhatóban
  const ossz = a ? a.teny + a.varhato + ez : 0;
  hol.hidden = !a || ossz <= a.hatar;
  if (!hol.hidden) hol.textContent = `⚠ AAM-határ: ezzel a munkával idén ${rovidM(ossz)} lenne a bevételed (határ: ${rovidM(a.hatar)}). Ha átléped, ÁFA-t kell felszámítanod – egyeztess a könyvelőddel, mielőtt elküldöd.`;
}
function aoPmnFrissites(b) {
  const d = olvasAdatok();
  const alap = alapNapok(d);
  const el = adatokForm.elements['ajanlat.becsultNap'];
  el.placeholder = alap ? String(alap).replace('.', ',') : 'pl. 3';
  if (!b) {
    const kalk = allapot.munkadij ? aktAjanlat() : null;
    if (!kalk) return;
    b = belsoSzamok({ munkadij: kalk.munkadij.osszesen, anyagBolti: kalk.anyagBolti, anyagKedvezmenyes: kalk.anyagKedvezmenyes, anyagHaszon: kalk.haszon },
      Number(String(d.ajanlat.becsultNap).replace(',', '.')) || alap);
  }
  kiir('ao-pmn', b.profitNapra === null ? '–' : penz(b.profitNapra));
  kiir('ao-nap-tipp', d.ajanlat.becsultNap ? '' : alap ? `A kivitelezés ideje alapján ${String(alap).replace('.', ',')} nap – átírhatod.` : 'Add meg, hány nap a munka: így látod, mennyit hoz egy nap.');
}
function ajanlatOsszefoglaloInit() {
  // a Szöveg fiók mezői az űrlapon kívül vannak (form="adatok"): az eseményüket továbbadja
  $('ao-szoveg').addEventListener('input', () => adatokForm.dispatchEvent(new Event('input', { bubbles: true })));
  $('ao-szamok').addEventListener('input', (ev) => {
    if (ev.target.name !== 'ajanlat.becsultNap') return;
    adatokForm.dispatchEvent(new Event('input', { bubbles: true }));
    aoPmnFrissites();
  });
  $('nezet-ajanlat').addEventListener('click', (ev) => {
    const ny = ev.target.closest('[data-ao-nyit]');
    if (ny) {
      const sz = document.querySelector(`.szakasz[data-szakasz="${ny.dataset.aoNyit}"]`);
      aoFiokElemhez(sz);
      sz?.closest('details')?.setAttribute('open', '');
      if (sz) { szakaszAllit(sz, true); setTimeout(() => sz.scrollIntoView({ block: 'start', behavior: 'smooth' }), 30); }
      return;
    }
    const m = ev.target.closest('[data-ao-mod]');
    if (m) {
      const teteles = m.dataset.aoMod === 'teteles';
      const an = adatokForm.elements['ajanlat.anyagTetelesen'];
      adatMezoIras('ajanlat.munkadijTetelesen', teteles ? 'igen' : 'nem');
      adatMezoIras('ajanlat.anyagTetelesen', teteles ? (an.value === 'nem' ? 'igen' : an.value) : 'nem');
      for (const g of document.querySelectorAll('[data-ao-mod]')) g.setAttribute('aria-pressed', String(g === m));
      megjelenitKimenetek();
    }
  });
}

// ---- Anyaglista küldése a boltnak: megosztás / e-mail / másolás, utána a bolt válaszának (PDF) feltöltése ----
async function boltKuldes() {
  const sorok = allapot.anyag?.sorok ?? [];
  if (!sorok.length) return;
  const szoveg = levelSzoveg(anyaglistaSzoveg(sorok));
  const v = await kerdes({
    cim: 'Küldés a boltnak',
    szoveg: `${sorok.length} tételes anyaglista. Hogyan küldöd?`,
    gombok: [
      ...(navigator.share ? [{ felirat: 'Megosztás (Viber, Messenger…)', ertek: 'megoszt', stilus: 'fo' }] : []),
      { felirat: 'E-mail', ertek: 'email', stilus: navigator.share ? 'masodlagos-gomb' : 'fo' },
      { felirat: 'Másolás a vágólapra', ertek: 'masol', stilus: 'masodlagos-gomb' },
      { felirat: 'Mégse', ertek: null, stilus: 'masodlagos' },
    ],
  });
  if (!v) return;
  $('masol-uzenet').textContent = '';
  if (v === 'megoszt') {
    try { await navigator.share({ title: 'Árajánlatkérés – anyaglista', text: szoveg }); } catch { return; }
  } else if (v === 'masol') {
    try { await navigator.clipboard.writeText(szoveg); } catch { $('masol-uzenet').textContent = 'A másolás nem sikerült; használd az E-mailt.'; return; }
  } else {
    window.location.href = $('email').href;
  }
  adatMezoIras('ajanlat.anyagKuldve', mostISO());
  boltVarakozasFrissites();
  szakaszOsszegzes();
  anRajzol();
  // tovább: a bolt válaszának feltöltése (az egyszerű nézetben az állapotsor jelzi, a fiókban tölthető fel)
  const sz = document.querySelector('.szakasz[data-szakasz="bolt-pdf"]');
  if (!sz || !AN.reszletes) return;
  szakaszAllit(sz, true);
  sz.classList.add('kiemelt');
  setTimeout(() => sz.classList.remove('kiemelt'), 2600);
  setTimeout(() => sz.scrollIntoView({ block: 'start', behavior: 'smooth' }), 50);
}
function boltVarakozasFrissites() {
  const ki = olvasAdatok().ajanlat.anyagKuldve;
  const vanFriss = Object.values(allapot.feltoltesek ?? {}).some((f) => f?.arKulcsok?.length);
  const el = $('bolt-varakozas');
  el.hidden = !ki || vanFriss || !(allapot.anyag?.sorok?.length);
  if (!el.hidden) {
    const d = new Date(ki);
    const mikor = Number.isNaN(d.getTime()) ? '' : ` (${d.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' })} ${d.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' })})`;
    el.textContent = `Anyaglista elküldve${mikor}. Ha megjött a bolt válasza, töltsd fel itt a PDF-et – az árak a listához kerülnek.`;
  }
}

// A hiányzó adathoz ugrik: az ügyfél mezőjéhez (Ajánlat → Ajánlat adatai) vagy az árakhoz (Anyag és árak).
function hianyUgras(ugras) {
  if ((ugras === 'bolt-pdf' || ugras === 'egysegarak') && !AN.reszletes) {
    nezetValtas('anyag');
    if (ugras === 'bolt-pdf') { aoFiokNyit('anpdf'); return; }
    // becsült / hiányzó árak: a kategóriák kinyitva, az első ilyen sorhoz görget
    for (const cs of anyagCsoportok(allapot.anyag?.sorok ?? [], allapot.arak)) AN.csoportok[cs.nev] = true;
    anRajzol();
    $('an-lista').querySelector('.nincs-ar, .an-sor small')?.closest('.an-sor')?.scrollIntoView({ block: 'center' });
    return;
  }
  if (ugras === 'bolt-pdf' || ugras === 'egysegarak') {
    nezetValtas('anyag');
    const sz = document.querySelector(`.szakasz[data-szakasz="${ugras}"]`);
    if (sz) { szakaszAllit(sz, true); sz.scrollIntoView({ block: 'start' }); }
    return;
  }
  nezetValtas('ajanlat');
  const sz = document.querySelector('.szakasz[data-szakasz="adatok"]');
  aoFiokElemhez(sz);
  if (sz) szakaszAllit(sz, true);
  const el = document.querySelector(`#adatok [name="${ugras}"]`);
  el?.scrollIntoView({ block: 'center' });
  el?.focus();
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-hiany-ugras]');
  if (b) hianyUgras(b.dataset.hianyUgras);
  const ny = ev.target.closest('[data-ao-fiok-nyit]');
  if (ny) aoFiokNyit(ny.dataset.aoFiokNyit, ny);
  if (ev.target.closest('[data-ao-fiok-zar]') || ev.target.id === 'ao-fiok-hatter') aoFiokZar();
  // Szöveg fiók: közvetlen átírás a PDF-en / újrakezdés – az előnézet (rejtett) gombjait használja
  const sg = ev.target.closest('[data-ao-szerk]');
  if (sg) {
    aoFiokZar();
    $('ugyfel-elonezet').querySelector(`[data-ugyfel-szerk="${sg.dataset.aoSzerk}"]`)?.click();
  }
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && document.body.classList.contains('fiok-nyitva') && !document.querySelector('.parbeszed-hatter')) aoFiokZar(); });

// „Ügyfél a végén”: ha a Gyors kalkulációnál még nincs ügyfél, a PDF előtt egy rövid ablakban megadható.
function ugyfelVegenAblak() {
  return new Promise((kesz) => {
    const u = olvasAdatok().ugyfel;
    const hatter = document.createElement('div');
    hatter.className = 'parbeszed-hatter';
    hatter.innerHTML = `<form class="parbeszed munka-urlap ugyfel-vegen" role="dialog" aria-modal="true" aria-labelledby="uve-cim" autocomplete="off">
      <h2 id="uve-cim">Kinek szól az ajánlat?</h2>
      <p class="muted" style="margin:0">A PDF-re ez kerül. Később az ügyfélsávban is módosítható.</p>
      <label class="mezo"><span>Ügyfél neve</span><input name="nev" required value="${escape(u.nev || '')}" placeholder="Pl. Kiss Béla"></label>
      <label class="mezo"><span>Cím</span><input name="cim" value="${escape(u.cim || '')}" placeholder="Pl. Szombathely, Fő u. 12."></label>
      <label class="mezo"><span>Telefon <small class="muted">(nem kötelező)</small></span><input name="telefon" type="tel" value="${escape(u.telefon || '')}" placeholder="Pl. +36 30 123 4567"></label>
      <div class="parbeszed-gombok"><button type="submit">Tovább a PDF-hez</button><button type="button" class="button uve-megse">Vissza</button></div>
    </form>`;
    const zar = (ok) => { hatter.remove(); document.removeEventListener('keydown', esc); kesz(ok); };
    const esc = (ev) => { if (ev.key === 'Escape') zar(false); };
    document.addEventListener('keydown', esc);
    hatter.addEventListener('click', (ev) => { if (ev.target === hatter || ev.target.closest('.uve-megse')) zar(false); });
    hatter.querySelector('form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const e = ev.target.elements;
      for (const n of ['nev', 'cim', 'telefon']) {
        const mezo = adatokForm.elements[`ugyfel.${n}`];
        if (mezo) mezo.value = e[n].value.trim();
      }
      adatokForm.dispatchEvent(new Event('input', { bubbles: true }));
      megjelenitAjanlatAllapot();
      zar(true);
    });
    document.body.append(hatter);
    hatter.querySelector('[name=nev]').focus({ preventScroll: true });
  });
}

async function ajanlatKeszKuldes(pdf) {
  if (!olvasAdatok().ugyfel.nev?.trim() && !(await ugyfelVegenAblak())) return;
  const sulyos = kuldesHianyok().filter((h) => h.sulyos);
  if (sulyos.length) {
    const v = await kerdes({
      cim: 'Hiányos az ajánlat',
      szoveg: sulyos.map((h) => h.szoveg).join(' '),
      gombok: [
        { felirat: 'Kitöltöm', ertek: 'javit', stilus: 'fo' },
        { felirat: 'Küldés így is', ertek: 'kuld', stilus: 'masodlagos-gomb' },
        { felirat: 'Vissza', ertek: 'vissza', stilus: 'masodlagos' },
      ],
    });
    if (v === 'javit') { hianyUgras(sulyos[0].ugras); return; }
    if (v !== 'kuld') return;
  }
  ajanlatMentese();
  const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
  if (r && allapotAdat(r.allapot).csoport === 'folyamatban') {
    r.allapot = 'elkuldve';
    r.allapotValtozas = mostISO();
    ajanlatokMentese();
    megjelenitAjanlatAllapot();
    megjelenitAjanlatok();
  }
  ugyfelEmailFrissites();
  const fajl = await pdf('ugyfel', $('also-kuldes'));
  const cimzett = olvasAdatok().ugyfel.email;
  const megoszthato = fajl && pdfMegoszthato(fajl) && matchMedia('(pointer: coarse)').matches;
  const v = await kerdes({
    cim: 'Most küldd el az ügyfélnek',
    szoveg: `Az ajánlat el van mentve, az állapota „Ajánlat elküldve”. ${megoszthato
      ? `E-mail: a PDF csatolva nyílik meg a levelezőben (pl. Gmail), a tagolt levélszöveg pedig a vágólapra kerül – a levél szövegébe nyomj hosszan → Beillesztés${cimzett ? `. Címzett: ${cimzett}` : ''}. Viber, Messenger: a PDF a levél szövegével együtt megy.`
      : `A PDF ${fajl ? 'letöltve' : 'a nyomtatás menüből menthető'}; nyisd meg a levelet${cimzett ? ` (${cimzett})` : ''}, és csatold.`}`,
    gombok: [
      ...(megoszthato ? [{ felirat: 'E-mail (PDF csatolva)', ertek: 'megoszt-email', stilus: 'fo' },
        { felirat: 'Viber, Messenger, más', ertek: 'megoszt', stilus: 'masodlagos-gomb' }] : []),
      { felirat: megoszthato ? 'E-mail PDF nélkül' : 'E-mail megnyitása', ertek: 'email', stilus: megoszthato ? 'masodlagos-gomb' : 'fo' },
      { felirat: 'Bezárás', ertek: 'mégse', stilus: 'masodlagos' },
    ],
  });
  if (v === 'megoszt-email') {
    // A levelezők (pl. a Gmail app) a megosztott szöveg sortöréseit eldobják: a PDF szöveg nélkül megy,
    // a tagolt levél a vágólapról illeszthető be (így nem kell a bekezdésbe olvasztott szöveget törölni).
    const level = ugyfelLevel(aktAjanlat(), olvasAdatok());
    let masolva = false;
    try { await navigator.clipboard.writeText(level.szoveg); masolva = true; } catch { /* nincs vágólap-hozzáférés */ }
    uzenetToast(masolva ? 'A levél szövege a vágólapon: a levél szövegébe nyomj hosszan → Beillesztés.' : 'A PDF csatolva megy; a levél szövegét az „E-mail PDF nélkül” gombbal is megnyithatod.');
    try { await navigator.share({ files: [fajl], title: level.targy }); } catch { /* megszakítva */ }
  } else if (v === 'megoszt') {
    // üzenetküldőbe: a PDF a levél szövegével (ott a sortörés megmarad)
    const level = ugyfelLevel(aktAjanlat(), olvasAdatok());
    try { await navigator.share({ files: [fajl], title: level.targy, text: level.szoveg }); } catch { /* megszakítva */ }
  } else if (v === 'email') {
    if (fajl && !megoszthato) pdfLetoltes(fajl);
    window.location.href = $('email-ugyfel').href;
  } else if (fajl && !megoszthato) pdfLetoltes(fajl);
}

// ---- Társ: a profit megosztása (pl. munkadíj 60–40%) ----

const tarsBeallitas = () => {
  const t = betoltMentett(TARS_KULCS);
  return t?.tarsNev ? { sajatNev: 'Én', anyagSzazalek: 0, munkaSzazalek: 40, ...t } : null;
};
const profilNezet = () => { const t = tarsBeallitas(); const p = betoltMentett(PROFIL_KULCS); return t && ['en', 'tars'].includes(p) ? p : 'kozos'; };
// ---- Alanyi adómentesség (AAM) figyelése és a társ kifizetései ----
const aamBeallitas = () => ({ ki: true, hatar: '', ...(betoltMentett(AAM_KULCS) ?? {}) });
const aamMost = (ev = maISO().slice(0, 4)) => {
  const b = aamBeallitas();
  return b.ki === false ? null : aamAllas(allapot.ajanlatok, allapot.bevetelek, ev, maISO(), Number(b.hatar) || aamHatarAlap(ev));
};
const tarsKifizetesek = () => { const l = betoltMentett(TARS_KIFIZETES_KULCS); return Array.isArray(l) ? l : []; };
const tarsElszamolasMost = () => tarsElszamolas(allapot.ajanlatok, tarsKifizetesek(), tarsBeallitas(), maISO());
const AAM_SZOVEG = {
  rendben: 'A teljesült munkák végösszege és a kézi bevételek alapján.',
  figyelj: 'Közelítesz az értékhatárhoz. Ha átléped, az átlépést okozó munkától ÁFA-t kell felszámítanod – egyeztess a könyvelőddel.',
  kozel: 'Nagyon közel vagy az értékhatárhoz. Újabb munka előtt egyeztess a könyvelőddel (ÁFA-kötelezettség, árazás).',
  varhatoan: 'Az elfogadott munkákkal együtt idén várhatóan átléped az értékhatárt. Egyeztess a könyvelőddel, mielőtt újabb munkát vállalsz.',
  tullepve: 'Átlépted az értékhatárt: ÁFA-fizetési kötelezettség keletkezhetett. Mielőbb egyeztess a könyvelőddel.',
};
const rovidM = (x) => (Math.abs(x) >= 1e6 ? `${(x / 1e6).toFixed(1).replace('.', ',').replace(/,0$/, '')}M Ft` : penzRovid(x));

function aamKartyaHtml(ev) {
  const a = aamMost(ev);
  if (!a) return '';
  const pct = (v) => `${Math.min(100, Math.max(0, (v / a.hatar) * 100)).toFixed(1)}%`;
  return `<section class="kartya pa-aam aam-${a.szint}" aria-labelledby="pa-aam-cim">
    <div class="pa-kartya-fej"><h2 id="pa-aam-cim">Alanyi adómentesség · ${escape(a.ev)}</h2>
      <button type="button" class="link-gomb" data-aam-beallit aria-label="Az értékhatár beállítása">Határ ✎</button></div>
    <div class="aam-sav" role="img" aria-label="${escape(`${penz(a.teny)} a ${penz(a.hatar)} értékhatárból (${Math.round(a.szazalek)}%)${a.varhato ? `, várható még ${penz(a.varhato)}` : ''}`)}">
      <span class="aam-teny" style="width:${pct(a.teny)}"></span>${a.varhato ? `<span class="aam-varhato" style="width:${pct(Math.min(a.varhato, Math.max(0, a.hatar - a.teny)))}"></span>` : ''}</div>
    <div class="aam-szamok"><span><b>${escape(rovidM(a.teny))}</b> / ${escape(rovidM(a.hatar))} · ${Math.round(a.szazalek)}%</span>
      <span>${a.maradek > 0 ? `Még <b>${escape(rovidM(a.maradek))}</b> fér bele` : `<b>${escape(rovidM(-a.maradek))}</b> a határ felett`}</span></div>
    ${a.varhato ? `<p class="megj aam-varhato-sor">Elfogadott, idén teljesülő munkák: +${escape(rovidM(a.varhato))}</p>` : ''}
    <p class="megj">${escape(AAM_SZOVEG[a.szint])} <span class="muted">Becslés – a pontos számítást a könyvelőd végzi.</span></p>
  </section>`;
}

function aamAblak() {
  const b = aamBeallitas();
  const ev = maISO().slice(0, 4);
  szerkesztoAblak({
    cim: 'Alanyi adómentesség',
    leiras: `Az éves bevételed (a teljesült munkák végösszege és a kézi bevételek) az értékhatárhoz képest. ${ev}-ben a törvényi határ ${penz(aamHatarAlap(ev))}.`,
    torzs: `<label class="check"><input type="checkbox" name="ki"${b.ki !== false ? ' checked' : ''}><span>Alanyi adómentes vagyok – figyelje az app az értékhatárt</span></label>
      <label class="mezo"><span>Értékhatár (Ft) – üresen a törvényi határ</span><input name="hatar" ${FT_MEZO} placeholder="${ft.format(aamHatarAlap(ev))}" value="${b.hatar ? ft.format(b.hatar) : ''}"></label>`,
    mentes: (urlap) => {
      const h = Math.round(ftSzam(urlap.elements.hatar.value) || 0);
      ment(AAM_KULCS, { ki: urlap.elements.ki.checked, hatar: h > 0 ? h : '' });
      megjelenitAjanlatok();
      return true;
    },
  });
}

// Kifizetés a társnak: összeg, dátum, és (ha egy munkához tartozik) melyik munka. id: meglévő szerkesztése.
function tarsKifizetesAblak(id = null, ajanlatId = '') {
  const t = tarsBeallitas();
  if (!t) return;
  const lista = tarsKifizetesek();
  const k = id ? lista.find((x) => x.id === id) : null;
  const e = tarsElszamolasMost();
  const munkaId = k?.ajanlatId ?? ajanlatId;
  const munka = e.munkak.find((m) => m.id === munkaId);
  const alap = k ? k.osszeg : munka ? munka.hatra : Math.max(0, e.fizetendo);
  const valaszthato = e.munkak.filter((m) => m.hatra > 0 || m.id === munkaId).reverse();
  const nev = (mid) => { const r = allapot.ajanlatok.find((x) => x.id === mid); return r ? ajanlatCimke(r) : 'Munka'; };
  szerkesztoAblak({
    cim: k ? `Kifizetés – ${t.tarsNev}` : `Kifizetés ${t.tarsNev} részére`,
    leiras: `Még fizetendő összesen: ${penz(Math.max(0, e.fizetendo))}.`,
    torzs: `<label class="mezo"><span>Összeg (Ft)</span><input name="osszeg" ${FT_MEZO} required value="${alap ? ft.format(alap) : ''}"></label>
      <label class="mezo"><span>Dátum</span><input name="datum" type="date" required value="${escape(k?.datum || maISO())}"></label>
      <label class="mezo"><span>Melyik munkáért?</span><select name="ajanlatId"><option value="">Nem kötöm munkához (a legrégebbi nyitottakra számít)</option>
        ${valaszthato.map((m) => `<option value="${m.id}"${m.id === munkaId ? ' selected' : ''}>${escape(nev(m.id))} · ${escape(penz(m.hatra || m.resz))}</option>`).join('')}</select></label>
      <label class="mezo"><span>Megjegyzés (nem kötelező)</span><input name="megj" value="${escape(k?.megj ?? '')}" placeholder="Pl. készpénz, utalás"></label>`,
    mentes: (urlap) => {
      const osszeg = Math.round(ftSzam(urlap.elements.osszeg.value) || 0);
      if (osszeg <= 0) { urlap.elements.osszeg.setCustomValidity('Adj meg összeget.'); urlap.elements.osszeg.reportValidity(); return false; }
      const uj = { id: k?.id ?? `tk${Date.now().toString(36)}`, datum: urlap.elements.datum.value || maISO(), osszeg,
        ajanlatId: urlap.elements.ajanlatId.value || '', megj: urlap.elements.megj.value.trim() };
      ment(TARS_KIFIZETES_KULCS, k ? lista.map((x) => (x.id === k.id ? uj : x)) : [...lista, uj]);
      megjelenitAjanlatok();
      uzenetToast(`Rögzítve: ${penz(osszeg)} – ${t.tarsNev}`);
      return true;
    },
    torles: k ? { felirat: 'Törlés', kerdes: 'Törlöd ezt a kifizetést?', vegrehajt: () => {
      ment(TARS_KIFIZETES_KULCS, tarsKifizetesek().filter((x) => x.id !== k.id));
      megjelenitAjanlatok();
    } } : null,
  });
}

function tarsKartyaHtml() {
  const t = tarsBeallitas();
  const e = t && tarsElszamolasMost();
  if (!e) return '';
  const nev = (mid) => { const r = allapot.ajanlatok.find((x) => x.id === mid); return r ? ajanlatCimke(r) : 'Munka'; };
  const nyitott = e.munkak.filter((m) => m.hatra > 0).reverse();
  const kif = [...tarsKifizetesek()].sort((x, y) => String(y.datum).localeCompare(String(x.datum)));
  return `<section class="kartya pa-tarsszamla" aria-labelledby="pa-tarsszamla-cim">
    <div class="pa-kartya-fej"><h2 id="pa-tarsszamla-cim">${escape(t.tarsNev)} elszámolás</h2><span class="muted">összesen</span></div>
    <div class="ts-szamok">
      <div><span>Jár neki</span><b>${escape(penzRovid(e.jar))}</b></div>
      <div><span>Kifizetve</span><b>${escape(penzRovid(e.kifizetve))}</b></div>
      <div class="ts-fo${e.fizetendo < 0 ? ' tobb' : ''}"><span>${e.fizetendo < 0 ? 'Többet fizettél' : 'Még fizetendő'}</span><b>${escape(penzRovid(Math.abs(e.fizetendo)))}</b></div>
    </div>
    ${e.varhato ? `<p class="megj">Folyamatban lévő munkákból még várható: <b class="tars-szin">${escape(penz(e.varhato))}</b></p>` : ''}
    ${nyitott.length ? `<ul class="ts-lista">${nyitott.slice(0, 5).map((m) => `<li><button type="button" class="ts-munka" data-tars-kifizet="${m.id}">
        <span><b>${escape(nev(m.id))}</b><small class="muted">${escape(datumRovid(m.datum))}${m.kifizetve ? ` · ebből kifizetve ${escape(penz(m.kifizetve))}` : ''}</small></span>
        <span class="ts-hatra">${escape(penz(m.hatra))}<small>Kifizetem ›</small></span></button></li>`).join('')}</ul>
      ${nyitott.length > 5 ? `<p class="megj">+ még ${nyitott.length - 5} munka</p>` : ''}` : e.jar ? '<p class="megj ts-rendben">✓ Minden teljesült munka része ki van fizetve.</p>' : ''}
    <button type="button" class="kicsi ts-uj" data-tars-kifizet="">+ Kifizetés rögzítése</button>
    ${kif.length ? lenyilo('tars-kifizetesek', `Kifizetések (${kif.length})`, penz(e.kifizetve), `<ul class="bevetel-lista">${kif.map((k) => `<li class="bevetel-tetel">
        <button type="button" class="bevetel-nev" data-tars-kifizetes-szerk="${k.id}"><span>${escape(k.ajanlatId ? nev(k.ajanlatId) : k.megj || 'Kifizetés')}</span>
          <span class="muted">${escape(datumRovid(k.datum))}${k.ajanlatId && k.megj ? ` · ${escape(k.megj)}` : ''}</span></button>
        <span class="bevetel-osszeg tars-szin">${escape(penz(k.osszeg))}</span></li>`).join('')}</ul>`) : ''}
  </section>`;
}

// Egy ajánlat profitja a társ kifizetése után: ami neked marad (a társ nézetében a társ része). Társ nélkül a teljes profit.
function sajatProfit(r) {
  const vo = valosOsszeg(r);
  const t = tarsBeallitas();
  if (!t) return profit(vo);
  const o = profitOsztas(vo, t, r.adat?.adatok?.ajanlat?.tarsArany ?? '');
  return profilNezet() === 'tars' ? o.tars : o.en;
}

function tarsAblak() {
  const t = tarsBeallitas() ?? { sajatNev: olvasAdatok().vallalkozo.nev?.split(/\s+/).at(-1) || '', tarsNev: '', munkaSzazalek: 40, anyagSzazalek: 0 };
  szerkesztoAblak({
    cim: 'Társ és a profit megosztása',
    leiras: 'A teljesült munkák profitja e szerint oszlik meg; ajánlatonként a társ része felülírható (Ajánlat adatai).',
    torzs: `<div class="harmas">
        <label class="mezo"><span>A te neved</span><input name="sajatNev" value="${escape(t.sajatNev ?? '')}" placeholder="Pl. Marcell"></label>
        <label class="mezo"><span>A társ neve</span><input name="tarsNev" required value="${escape(t.tarsNev ?? '')}" placeholder="Pl. Péter"></label>
      </div>
      <label class="mezo"><span>A társ része a munkadíjból (%)</span><input name="munka" type="number" min="0" max="100" step="1" value="${escape(t.munkaSzazalek)}"></label>
      <p class="megj">Pl. 60–40% munkadíj-megosztásnál a társ része 40%. Az anyagon szerzett haszon nem oszlik meg, az teljes egészében a tiéd.</p>`,
    mentes: (urlap) => {
      ment(TARS_KULCS, {
        sajatNev: urlap.elements.sajatNev.value.trim() || 'Én', tarsNev: urlap.elements.tarsNev.value.trim(),
        munkaSzazalek: Math.min(100, Math.max(0, Number(urlap.elements.munka.value) || 0)),
        anyagSzazalek: 0,
      });
      megjelenitAjanlatok();
      megjelenitKimenetek();
      return true;
    },
    torles: tarsBeallitas() ? { felirat: 'Megosztás kikapcsolása', kerdes: 'Kikapcsolod a profit megosztását? (A beállítás törlődik.)', vegrehajt: () => {
      try { localStorage.removeItem(TARS_KULCS); } catch { /* nem kötelező */ }
      megjelenitAjanlatok();
      megjelenitKimenetek();
    } } : null,
  });
}

// ---- Célok (havi / éves bevétel vagy profit), haladás az ütemhez képest ----

const celok = () => (betoltMentett(CEL_KULCS) ?? []).filter((c) => c?.id && Number(c.osszeg) > 0);

function celCim(c) {
  const t = tarsBeallitas();
  const mi = { bevetel: 'bevétel', profit: 'profit', en: `${t?.sajatNev ?? 'saját'} profitja`, tars: `${t?.tarsNev ?? 'társ'} profitja` }[c.mire] ?? 'bevétel';
  const ma = maISO();
  const ho = ['januári', 'februári', 'márciusi', 'áprilisi', 'májusi', 'júniusi', 'júliusi', 'augusztusi', 'szeptemberi', 'októberi', 'novemberi', 'decemberi'][Number(ma.slice(5, 7)) - 1];
  if (c.idoszak === 'egyedi') return `${mi} (${datumRovid(c.kezdet || ma)} – ${c.veg ? datumRovid(c.veg) : 'év vége'})`;
  const ido = c.idoszak === 'ho' ? ho : `${ma.slice(0, 4)}. évi`;
  const tolRag = (iso) => { const n = Number(String(iso).slice(8, 10)); const t = n % 10 === 0 ? (n === 10 ? 'től' : 'tól') : [3, 6, 8].includes(n % 10) ? 'tól' : 'től';
    return `${datumRovid(iso).replace(/\.$/, '')}-${t}`; };
  const tol = c.kezdet && c.kezdet > (c.idoszak === 'ho' ? `${ma.slice(0, 7)}-01` : `${ma.slice(0, 4)}-01-01`) ? `, ${tolRag(c.kezdet)}` : '';
  return `${ido} ${mi}${tol}`;
}

// Kör alakú mutató (Kezdőlap, Bevétel): kész ív, halványan a várható, fehér pöcök az ütem; középen a szám.
function korHtml({ kesz = 0, varhato = 0, utem = null, szam = '', cimke = '', kicsi = false }) {
  const iv = (oszt, hossz) => (hossz > 0 ? `<circle class="${oszt}" cx="59" cy="59" r="50" fill="none" stroke-width="12" pathLength="100" stroke-dasharray="${hossz} 100" stroke-linecap="${hossz >= 100 ? 'butt' : 'round'}"/>` : '');
  return `<div class="honap-kor${kicsi ? ' kicsi' : ''}" aria-hidden="true"><svg viewBox="0 0 118 118">
      <circle class="kor-palya" cx="59" cy="59" r="50" fill="none" stroke-width="12"/>${iv('kor-varhato', varhato)}${iv('kor-kesz', kesz)}
      ${utem !== null ? `<line class="kor-utem" x1="59" y1="3" x2="59" y2="17" stroke-width="2.5" transform="rotate(${utem * 3.6 + 90} 59 59)"/>` : ''}</svg>
    <div class="honap-kor-szoveg"><b>${escape(szam)}</b>${cimke ? `<span>${escape(cimke)}</span>` : ''}</div></div>`;
}

// A célok körökkel (Bevétel oldal): mindegyik rákoppintva szerkeszthető.
function celKorokHtml(lista, t) {
  const korlat = (x) => Math.max(0, Math.min(100, Math.round(x)));
  return lista.map((c) => {
    const a = celAllas(c, allapot.ajanlatok, allapot.bevetelek, maISO(), t);
    return `<button type="button" class="cel-kor" data-cel-szerk="${c.id}">
      ${korHtml({ kesz: korlat(a.arany * 100), varhato: korlat(a.varhatoArany * 100), utem: a.osszeg ? korlat((a.utemSzerint / a.osszeg) * 100) : null, szam: `${Math.round(a.arany * 100)}%`, kicsi: true })}
      <span class="cel-kor-szoveg"><b>Cél: ${escape(celCim(c))}</b>
        <span class="muted">${penz(a.tenyleges)} / ${penz(a.osszeg)}${a.hatravan ? '' : ' · teljesítve!'}</span>
        ${a.varhato ? `<span class="muted">várható még ${penz(a.varhato)}</span>` : ''}</span>
    </button>`;
  }).join('');
}

// A „várható még” összetétele (a Kezdőlap hónap-kártyájáról): melyik munka mennyivel számít bele.
function varhatoReszletAblak() {
  const t = tarsBeallitas();
  const ma = maISO();
  const c = kezdoCel();
  const hoVege = new Date(Number(ma.slice(0, 4)), Number(ma.slice(5, 7)), 0).getDate();
  const [tol, ig] = c ? celIdoablak(c, ma) : [`${ma.slice(0, 7)}-01`, `${ma.slice(0, 7)}-${String(hoVege).padStart(2, '0')}`];
  const lista = varhatoTetelek(allapot.ajanlatok, allapot.bevetelek, tol, ig, ma, { datumNelkul: Boolean(c) && c.idoszak !== 'ho' && ig >= ma });
  const profitban = true; // a Kezdőlap a profitot mutatja
  // az ajánlatoknál a neked maradó profit (a társ kifizetése után), mint a Kezdőlap havi számában
  if (t) for (const e of lista) { const r = !e.kezi && allapot.ajanlatok.find((x) => x.id === e.id); if (r) e.profit = sajatProfit(r); }
  const ossz = lista.reduce((x, e) => x + (profitban ? e.profit : e.vegosszeg), 0);
  const hatter = document.createElement('div');
  hatter.className = 'parbeszed-hatter';
  hatter.innerHTML = `<div class="parbeszed varhato-ablak" role="dialog" aria-modal="true" aria-labelledby="vr-cim">
    <h2 id="vr-cim">Várható profit: ${penz(ossz)}</h2>
    <p class="muted" style="margin:0">${escape(`${datumRovid(tol)} – ${datumRovid(ig)}`)} · az elfogadott, még nem befejezett munkák a befejezés napja szerint: a tényleges profit (munkadíj + az anyagon maradó haszon, az egyéb költségek nélkül, utókalkulációnál a valós).</p>
    ${lista.length ? `<ul class="varhato-lista">${lista.map((e) => `<li>
      <button type="button" class="varhato-tetel"${e.kezi ? '' : ` data-varhato-nyit="${escape(e.id)}"`}>
        <span><b>${escape(e.nev)}</b><span class="muted">${e.datum ? `befejezés: ${escape(datumRovid(e.datum))}` : 'nincs időpont'}${e.kezi ? ' · kézi tétel' : ` · végösszeg ${penz(e.vegosszeg)}`}</span></span>
        <b>${penz(profitban ? e.profit : e.vegosszeg)}</b></button></li>`).join('')}</ul>` : '<p class="muted">Nincs ilyen munka ebben az időszakban.</p>'}
    <div class="parbeszed-gombok"><button type="button" class="button vr-zar">Bezárás</button></div></div>`;
  const zar = () => hatter.remove();
  hatter.addEventListener('click', (ev) => {
    if (ev.target === hatter || ev.target.closest('.vr-zar')) { zar(); return; }
    const ny = ev.target.closest('[data-varhato-nyit]');
    if (ny) { zar(); adatlapNyitas(ny.dataset.varhatoNyit); }
  });
  document.body.append(hatter);
}

// A Kezdőlap hónap-kártyája: kör alakú mutató (az első cél állása, cél nélkül a teljesült arány), mellette a számok.
// A Kezdőlap hónap-kártyája a profitra kihegyezve: a munkáknál a tényleges (utókalkulációnál a valós) profit számít,
// nem a végösszeg. A kör az első cél állása (profitban); a cél összege csak a Bevétel oldalon látszik.
const kezdoCel = () => {
  const t = tarsBeallitas();
  const c = celok().filter((x) => t || !['en', 'tars'].includes(x.mire))[0];
  return c ? { ...c, mire: c.mire === 'bevetel' ? 'profit' : c.mire } : null;
};

function celAblak(id = null, alap = {}) {
  const c = celok().find((x) => x.id === id) ?? { osszeg: '', mire: 'profit', idoszak: 'ho', kezdet: maISO(), ...alap };
  const t = tarsBeallitas();
  const mik = [['profit', 'Profit (közös)'], ['bevetel', 'Bevétel (végösszeg, anyaggal)'], ...(t ? [['en', `${t.sajatNev} profitja`], ['tars', `${t.tarsNev} profitja`]] : [])];
  szerkesztoAblak({
    cim: id ? 'Cél' : 'Új cél',
    leiras: 'A teljesült munkák alapján mutatja, hol tartotok, és hogy az eltelt időhöz képest előrébb vagytok-e vagy lemaradtatok.',
    torzs: `<div class="harmas">
        <label class="mezo"><span>Mire?</span><select name="mire">${mik.map(([v, n]) => `<option value="${v}"${v === c.mire ? ' selected' : ''}>${escape(n)}</option>`).join('')}</select></label>
        <label class="mezo"><span>Időszak</span><select name="idoszak"><option value="ho"${c.idoszak === 'ho' ? ' selected' : ''}>Havi</option>
          <option value="ev"${c.idoszak === 'ev' ? ' selected' : ''}>Éves</option><option value="egyedi"${c.idoszak === 'egyedi' ? ' selected' : ''}>Egyedi időszak</option></select></label>
        <label class="mezo"><span>Cél összeg (Ft)</span><input name="osszeg" ${FT_MEZO} required value="${escape(ezres(c.osszeg ?? ''))}"></label>
      </div>
      <div class="harmas">
        <label class="mezo"><span>Számolás kezdete</span><input name="kezdet" type="date" value="${escape(c.kezdet ?? maISO())}"></label>
        <label class="mezo cel-veg"><span>Záró nap (egyedi időszaknál)</span><input name="veg" type="date" value="${escape(c.veg ?? '')}"></label>
      </div>
      <p class="megj">A kezdőnap előtt teljesült munkák nem számítanak bele, és az ütem is ettől a naptól indul. Üresen a hónap / év elejétől számol.</p>`,
    mentes: (urlap) => {
      const uj = { id: id ?? `c${Date.now().toString(36)}`, mire: urlap.elements.mire.value, idoszak: urlap.elements.idoszak.value, osszeg: Math.round(ftSzam(urlap.elements.osszeg.value) || 0),
        kezdet: urlap.elements.kezdet.value || '', veg: urlap.elements.idoszak.value === 'egyedi' ? urlap.elements.veg.value || '' : '' };
      if (!uj.osszeg) return false;
      ment(CEL_KULCS, id ? celok().map((x) => (x.id === id ? uj : x)) : [...celok(), uj]);
      megjelenitAjanlatok();
      return true;
    },
    torles: id ? { felirat: 'Cél törlése', kerdes: 'Törlöd ezt a célt?', vegrehajt: () => { ment(CEL_KULCS, celok().filter((x) => x.id !== id)); megjelenitAjanlatok(); } } : null,
  });
}

const HONAPNEV = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
const honapSzoveg = (k) => `${k.slice(0, 4)}. ${HONAPNEV[Number(k.slice(5, 7)) - 1] ?? ''}`;

// ---- Biztonsági mentés a Google Drive-ra (ugyanazzal a Google-kapcsolattal, mint a naptár) ----
const driveAllapot = () => ({ mappaId: '', utolso: 0, fajl: '', auto: true, ...betoltMentett(DRIVE_KULCS) });
function driveAllapotKiir(uzenet = '') {
  const d = driveAllapot();
  const el = $('drive-allapot');
  if (!el) return;
  $('drive-auto').checked = d.auto;
  const mikor = d.utolso ? new Intl.DateTimeFormat('hu-HU', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(d.utolso)) : '';
  el.textContent = uzenet || (!gnaptarBe() ? 'Előbb állítsd be a Google-kapcsolatot (Beállítások → Google Naptár).'
    : d.utolso ? `Utolsó Drive-mentés: ${mikor}${d.fajl ? ` (${d.fajl})` : ''}.` : 'Még nem készült mentés a Drive-ra.');
}
let driveFut = false;
async function driveMentesMost({ kezi = false } = {}) {
  if (driveFut) return false;
  if (!gnaptarBe()) { driveAllapotKiir('Előbb állítsd be a Google-kapcsolatot (Beállítások → Google Naptár).'); return false; }
  if (!vanToken() && !kezi) return false; // automatikusan nem kér belépést
  driveFut = true; // már a csatlakozás előtt, hogy a csatlakozás utáni automatikus mentés ne fusson vele párhuzamosan
  if (!vanToken() && !(await gnaptarCsatlakozas())) { driveFut = false; driveAllapotKiir('A Drive-mentéshez csatlakozz a Google-hoz.'); return false; }
  if (kezi) driveAllapotKiir('Mentés a Drive-ra…');
  try {
    const d = driveAllapot();
    const r = await driveMentes(mentesTartalom(), maISO(), d.mappaId);
    ment(DRIVE_KULCS, { ...d, mappaId: r.mappaId, utolso: Date.now(), fajl: r.fajl?.name ?? '' });
    try { localStorage.setItem(MENTES_IDO_KULCS, String(Date.now())); localStorage.removeItem(MENTES_HALASZT_KULCS); } catch { /* nem kötelező */ }
    mentesEmlekezteto();
    driveAllapotKiir(kezi ? `Elmentve a Drive-ra: ${allapot.ajanlatok.length} ajánlat (${r.fajl?.name ?? ''}).` : '');
    szakaszOsszegzes();
    if (kezdoLathato()) megjelenitKezdolap();
    return true;
  } catch (err) {
    driveAllapotKiir(`A Drive-mentés nem sikerült: ${err instanceof BelepesKell ? 'csatlakozz újra.' : err.message}`);
    return false;
  } finally {
    driveFut = false;
  }
}
// automatikus mentés: ha csatlakozva vagy, a változás után fél perccel, legfeljebb óránként
let driveIdozito = null;
function driveAutoUtemez() {
  const d = driveAllapot();
  if (!d.auto || !gnaptarBe() || !vanToken() || Date.now() - d.utolso < 3600000) return;
  clearTimeout(driveIdozito);
  driveIdozito = setTimeout(() => driveMentesMost(), 30000);
}
async function driveVisszatoltes() {
  if (!gnaptarBe()) { driveAllapotKiir('Előbb állítsd be a Google-kapcsolatot (Beállítások → Google Naptár).'); return; }
  if (!vanToken() && !(await gnaptarCsatlakozas())) return;
  try {
    driveAllapotKiir('A Drive-on lévő mentések lekérése…');
    const d = driveAllapot();
    const { mappaId, fajlok } = await driveMentesek(d.mappaId);
    ment(DRIVE_KULCS, { ...d, mappaId });
    const lista = fajlok.filter((f) => /^arajanlat-mentes-\d{4}-\d{2}-\d{2}\.json$/.test(f.name)).slice(0, 8);
    if (!lista.length) { driveAllapotKiir('A Drive-on még nincs mentés.'); return; }
    driveAllapotKiir();
    const v = await kerdes({
      cim: 'Visszatöltés a Drive-ról',
      szoveg: 'Melyik mentést töltsem vissza? Az ajánlatok összefésülődnek a mostaniakkal (azonos ajánlatnál a frissebb marad), semmi nem törlődik.',
      gombok: [...lista.map((f, i) => ({ felirat: `${datumRovid(f.name.slice(17, 27))}${f.size ? ` · ${Math.max(1, Math.round(Number(f.size) / 1024))} kB` : ''}`, ertek: String(i), stilus: i === 0 ? 'fo' : 'masodlagos-gomb' })),
        { felirat: 'Mégse', ertek: 'megse', stilus: 'masodlagos' }],
    });
    if (v === null || v === 'megse') return;
    const f = lista[Number(v)];
    const r = mentesBetoltese(await driveLetoltes(f.id));
    driveAllapotKiir(`Visszatöltve (${f.name}): ${r.uj} új és ${r.frissitett} frissített ajánlat.`);
  } catch (err) {
    driveAllapotKiir(`A visszatöltés nem sikerült: ${err instanceof BelepesKell ? 'csatlakozz újra.' : err.message}`);
  }
}
function driveEsemenyek() {
  $('drive-mentes').addEventListener('click', () => driveMentesMost({ kezi: true }));
  $('drive-visszatoltes').addEventListener('click', driveVisszatoltes);
  $('mentes-drive-sav').addEventListener('click', () => driveMentesMost({ kezi: true }));
  $('drive-auto').addEventListener('change', (ev) => { ment(DRIVE_KULCS, { ...driveAllapot(), auto: ev.target.checked }); driveAutoUtemez(); });
  driveAllapotKiir();
  // ha a munkamenetben már van belépés és ma még nem volt mentés: most
  const d = driveAllapot();
  if (d.auto && gnaptarBe() && vanToken() && new Date(d.utolso || 0).toDateString() !== new Date().toDateString()) setTimeout(() => driveMentesMost(), 5000);
}

// ---- Utókalkuláció: a munka után a tényleges anyagköltség, a pótmunka és az egyéb költség ----
function utokalkAblak(id) {
  const r = allapot.ajanlatok.find((x) => x.id === id);
  if (!r) return;
  const o = r.osszeg ?? {};
  const u = r.utokalk ?? {};
  const ido = kivitelezesIdo(r);
  szerkesztoAblak({
    cim: `Utókalkuláció – ${r.ugyfel || 'ajánlat'}`,
    leiras: 'A munka után a valós számok: ezekkel számol a bevétel, a profit, a társ része és a cél is. Ami üres, ott az ajánlat szerinti érték marad.',
    torzs: `<table class="uk-tabla"><tbody>
        <tr><td>Munkadíj az ajánlatban</td><td class="num">${penz(o.munkadij ?? 0)}</td></tr>
        <tr><td>Anyag (az ügyfél fizeti)</td><td class="num">${penz(o.anyagBolti ?? 0)}</td></tr>
        <tr><td>Anyag beszerzése az ajánlat szerint</td><td class="num">${penz(o.anyagKedvezmenyes ?? o.anyagBolti ?? 0)}</td></tr>
        <tr class="uk-fo"><td>Profit az ajánlat szerint</td><td class="num">${penz(profit(o))}</td></tr></tbody></table>
      <label class="mezo"><span>Tényleges anyagköltség (a boltnak fizetett, bruttó)</span>
        <input name="anyag" ${FT_MEZO} placeholder="${ezres(o.anyagKedvezmenyes ?? o.anyagBolti ?? 0)}" value="${ezres(u.anyag ?? '')}"></label>
      <label class="mezo"><span>Pótmunka (amit az ügyfél pluszban fizet)</span><input name="potmunka" ${FT_MEZO} placeholder="0" value="${ezres(u.potmunka ?? '')}"></label>
      <label class="mezo"><span>Egyéb költség (fuvar, gépbérlés, segítő…)</span><input name="egyeb" ${FT_MEZO} placeholder="0" value="${ezres(u.egyeb ?? '')}"></label>
      <label class="mezo"><span>Megjegyzés</span><input name="megjegyzes" value="${escape(u.megjegyzes ?? '')}" placeholder="Pl. +1 radiátor, a csempe miatt több idom kellett"></label>
      <p class="uk-eredmeny" aria-live="polite"></p>`,
    torles: r.utokalk ? { felirat: 'Utókalkuláció törlése', kerdes: 'Visszaáll az ajánlat szerinti profit.', vegrehajt: () => {
      delete r.utokalk; r.modositva = mostISO(); ajanlatokMentese(); megjelenitAjanlatok();
    } } : null,
    mentes: (urlap) => {
      const ertek = (n) => (urlap.elements[n].value.trim() === '' ? '' : Math.round(ftSzam(urlap.elements[n].value)));
      r.utokalk = { anyag: ertek('anyag'), potmunka: ertek('potmunka'), egyeb: ertek('egyeb'), megjegyzes: urlap.elements.megjegyzes.value.trim() };
      r.modositva = mostISO();
      ajanlatokMentese();
      megjelenitAjanlatok();
      return true;
    },
  });
  // élő számolás: valós profit, eltérés, profit/munkanap
  const urlap = [...document.querySelectorAll('.parbeszed-hatter')].at(-1).querySelector('form');
  const szamol = () => {
    const ertek = (n) => (urlap.elements[n].value.trim() === '' ? '' : ftSzam(urlap.elements[n].value));
    const vo = valosOsszeg({ ...r, utokalk: { anyag: ertek('anyag'), potmunka: ertek('potmunka'), egyeb: ertek('egyeb') } });
    const v = profit(vo);
    const kul = v - profit(o);
    urlap.querySelector('.uk-eredmeny').innerHTML = `Valós profit: <b>${penz(v)}</b> <span class="${kul >= 0 ? 'ok-szoveg' : 'cel-lemarad'}">(${kul >= 0 ? '+' : ''}${penz(kul)})</span><br><span class="muted">munka ${penz(munkaProfit(vo))} + anyag haszna ${penz(anyagProfit(vo))}</span>${ido ? `<br>${ido.napok} munkanap → <b>${penz(Math.round(v / ido.napok))}</b> / munkanap` : ''}`;
  };
  urlap.addEventListener('input', szamol);
  szamol();
}

// ---- Hívás és útvonal: egy koppintással hívható az ügyfél, és a munka helye megnyílik a térképen ----
function ugyfelAdatai(id) {
  // a megnyitott ajánlatnál a mezők a frissebbek
  if (id && id === allapot.aktualisId) return olvasAdatok().ugyfel;
  const r = allapot.ajanlatok.find((x) => x.id === id);
  return { nev: r?.ugyfel, cim: r?.cim, ...(r?.adat?.adatok?.ugyfel ?? {}) };
}
function kapcsolatGombok(id) {
  const u = ugyfelAdatai(id);
  const tel = String(u.telefon ?? '').replace(/[^\d+]/g, '');
  const hely = (u.munkaHelye || u.cim || '').trim();
  if (!tel && !hely) return '';
  return `<span class="kapcsolat-gombok">${tel ? `<a class="kapcsolat-gomb hivas" href="tel:${escape(tel)}" aria-label="Hívás: ${escape(u.nev || '')}" title="Hívás">${ikon('telefon')}</a>` : ''}${hely
    ? `<a class="kapcsolat-gomb" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(hely)}" target="_blank" rel="noopener" aria-label="Útvonal: ${escape(hely)}" title="Útvonal a térképen">${ikon('terkep')}</a>` : ''}</span>`;
}

// ---- Saját feladatok ----
const feladatok = () => (betoltMentett(FELADAT_KULCS) ?? []).filter((f) => f?.id && f.nev);
const feladatokMentese = (lista) => ment(FELADAT_KULCS, lista);
function feladatFrissites() {
  if (kezdoLathato()) megjelenitKezdolap(); // a Kezdőlapon a naptárat is frissíti
}

// A Google Naptárba (ha be van állítva): létrehozás / frissítés / törlés. Belépést kérhet (gombnyomásból hívva).
async function feladatGoogle(f, { torles = false } = {}) {
  if (!gnaptarBe()) return '';
  if (!vanToken() && !(await gnaptarCsatlakozas())) return 'A Google Naptárba nem került: nem sikerült csatlakozni.';
  const naptarId = gnaptarBeallitas().naptarId;
  try {
    if (torles) { if (f.naptarEsemeny) await esemenyTorol(naptarId, f.naptarEsemeny).catch((err) => { if (!err.nincsMeg) throw err; }); return ''; }
    let kesz;
    if (f.naptarEsemeny) {
      try { kesz = await esemenyFrissit(naptarId, f.naptarEsemeny, feladatEsemeny(f)); } catch (err) { if (!err.nincsMeg) throw err; kesz = await esemenyLetrehoz(naptarId, feladatEsemeny(f)); }
    } else kesz = await esemenyLetrehoz(naptarId, feladatEsemeny(f));
    const lista = feladatok();
    const x = lista.find((y) => y.id === f.id);
    if (x) { x.naptarEsemeny = kesz.id; feladatokMentese(lista); }
    googleHonapok.clear();
    naptarCache.mikor = 0;
    return '';
  } catch (err) {
    return `A Google Naptárba nem került: ${err instanceof BelepesKell ? 'csatlakozz újra.' : err.message}`;
  }
}

function feladatAblak(id = null) {
  const f = feladatok().find((x) => x.id === id) ?? { nev: '', datum: maISO(), ido: '', megjegyzes: '' };
  const google = gnaptarBe();
  szerkesztoAblak({
    cim: id ? (kivitelezesFeladat(f) ? 'Kivitelezés' : 'Feladat') : 'Új feladat',
    leiras: google ? 'Megjelenik a Kezdőlapon (ma / holnap), az app naptárában és a Google Naptáradban is.' : 'Megjelenik a Kezdőlapon (ma / holnap) és az app naptárában.',
    torzs: `${feladatTipusMezok(f)}
      <label class="mezo"><span>Mit kell csinálni?</span><input name="nev" required value="${escape(f.nev)}" placeholder="Pl. anyagot elhozni a boltból, visszahívni Kiss Bélát"></label>
      ${feladatIdoMezok(f)}
      <label class="mezo"><span>Megjegyzés (nem kötelező)</span><input name="megjegyzes" value="${escape(f.megjegyzes ?? '')}" placeholder="Pl. hely, telefonszám"></label>
      <div class="harmas">
        <label class="mezo"><span>Bevétel, ha elkészül (Ft, nem kötelező)</span><input name="bevetel" ${FT_MEZO} placeholder="Pl. 25 000" value="${ezres(f.bevetel ?? '')}"></label>
        ${tarsBeallitas() ? `<label class="mezo"><span>Kié?</span><select name="kie">${[['kozos', 'Közös'], ['en', tarsBeallitas().sajatNev], ['tars', tarsBeallitas().tarsNev]].map(([k, n]) => `<option value="${k}"${(f.kie ?? 'kozos') === k ? ' selected' : ''}>${escape(n)}</option>`).join('')}</select></label>` : ''}
      </div>
      <p class="megj" style="margin:0">Ha megadsz összeget, a feladat kipipálásakor (a pipálás napjával) bekerül a bevételek közé.</p>
      ${id ? `<label class="check"><input type="checkbox" name="kesz"${f.kesz ? ' checked' : ''}><span>Kész</span></label>` : ''}`,
    torles: id ? { felirat: 'Feladat törlése', kerdes: 'Törlöd ezt a feladatot?', vegrehajt: () => {
      feladatokMentese(feladatok().filter((x) => x.id !== id));
      feladatGoogle(f, { torles: true });
      feladatFrissites();
    } } : null,
    mentes: (urlap) => {
      const lista = feladatok();
      const uj = feladatTipusOlvas({ ...f, id: f.id ?? `f${ujAzonosito()}`, nev: urlap.elements.nev.value.trim(), datum: urlap.elements.datum.value || maISO(),
        ido: urlap.elements.ido.value, megjegyzes: urlap.elements.megjegyzes.value.trim(), kesz: urlap.elements.kesz?.checked ?? false,
        bevetel: urlap.elements.bevetel.value.trim() === '' ? '' : Math.round(ftSzam(urlap.elements.bevetel.value)), kie: urlap.elements.kie?.value ?? f.kie ?? 'kozos' }, urlap);
      // a kész-dátum: amikor kipipálták (szerkesztéskor megmarad, visszavéve törlődik)
      if (uj.kesz && !uj.keszDatum) uj.keszDatum = maISO();
      if (!uj.kesz) delete uj.keszDatum;
      if (!uj.nev) return false;
      const i = lista.findIndex((x) => x.id === uj.id);
      if (i >= 0) lista[i] = uj; else lista.push(uj);
      feladatokMentese(lista);
      feladatBevetel(uj);
      feladatFrissites();
      feladatGoogle(uj).then((hiba) => { if (hiba) kerdes({ cim: 'Google Naptár', szoveg: hiba, gombok: [{ felirat: 'Rendben', ertek: 'ok', stilus: 'fo' }] }); feladatFrissites(); });
      return true;
    },
  });
  feladatNapokFrissit();
}

// A kész feladat bevétele a kézi bevételek közé kerül (a pipálás napjával), saját azonosítóval, így ha a feladatot
// visszaveszik vagy az összeg változik, a bevétel is követi. Ha a kész feladatot törlik, a bevétel megmarad.
function feladatBevetel(f) {
  const id = `feladat-${f.id}`;
  const elotte = allapot.bevetelek.length;
  allapot.bevetelek = allapot.bevetelek.filter((b) => b.id !== id);
  const kell = f.kesz && Number(f.bevetel) > 0;
  if (kell) allapot.bevetelek.push({ id, datum: f.keszDatum || maISO(), nev: f.nev, osszeg: Number(f.bevetel), kie: f.kie || 'kozos', feladatId: f.id });
  if (kell || allapot.bevetelek.length !== elotte) { ment(BEVETEL_KULCS, allapot.bevetelek); megjelenitAjanlatok(); }
}

function feladatKesz(id) {
  const lista = feladatok();
  const f = lista.find((x) => x.id === id);
  if (!f) return;
  f.kesz = true;
  f.keszDatum = maISO();
  feladatokMentese(lista);
  feladatBevetel(f);
  feladatFrissites();
  if (f.naptarEsemeny && vanToken()) feladatGoogle(f); // a Google-ben „✓” kerül a cím elé
}

function feladatEsemenyekBekotes() {
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-feladat-uj]')) { feladatAblak(); return; }
    const k = ev.target.closest('[data-feladat-kesz]');
    if (k) { feladatKesz(k.dataset.feladatKesz); return; }
    const sz = ev.target.closest('[data-feladat-szerk]');
    if (sz) feladatAblak(sz.dataset.feladatSzerk);
  });
}

// ---- Tartozások: átutalásos anyagszámlák (bolti PDF-fel) és a nekem járó, még ki nem fizetett összegek ----
const tartozasok = () => (betoltMentett(TARTOZAS_KULCS) ?? []).filter((t) => t?.id);
const tartozasokMentese = (lista) => { ment(TARTOZAS_KULCS, lista); driveAutoUtemez(); };

function tartozasFrissites() {
  const o = tartozasOsszesites(tartozasok(), maISO());
  const surgos = o.nyitott.filter((t) => t.allapot === 'lejart' || t.allapot === 'hamarosan').length;
  kiir('jelveny-tartozasok', surgos ? String(surgos) : '');
  if (!$('nezet-tartozasok').hidden) megjelenitTartozasok();
  if (kezdoLathato()) megjelenitKezdolap();
}

function hataridoSzoveg(t) {
  if (t.kifizetve) return `kifizetve ${t.kifizetveDatum ? datumRovid(t.kifizetveDatum) : ''}`.trim();
  if (!t.hatarido) return 'nincs határidő';
  const n = t.napok ?? napokKulonbseg(maISO(), t.hatarido);
  if (n < 0) return `${-n} napja lejárt (${datumRovid(t.hatarido)})`;
  if (n === 0) return 'ma esedékes';
  if (n === 1) return 'holnap esedékes';
  return `határidő ${datumRovid(t.hatarido)} · ${n} nap múlva`;
}

function tartozasSor(t) {
  const ajanlatNev = t.ajanlatId ? allapot.ajanlatok.find((a) => a.id === t.ajanlatId)?.ugyfel : '';
  const al = [hataridoSzoveg(t), t.irany === 'nekem' ? '' : 'bolti számla', ajanlatNev && ajanlatNev !== t.kinek && `munka: ${ajanlatNev}`, t.megjegyzes].filter(Boolean);
  return `<li class="tartozas-sor">
      <button type="button" class="tartozas-nev" data-tartozas-szerk="${t.id}"><b>${escape(t.kinek || (t.irany === 'nekem' ? 'Ügyfél' : 'Bolt'))}</b>
        <span class="muted"><span class="tartozas-hatarido ${t.allapot}">${escape(al[0])}</span>${al.slice(1).map((x) => ` · ${escape(x)}`).join('')}</span></button>
      <span class="tartozas-jobb"><span class="tartozas-osszeg${t.irany === 'nekem' ? ' nekem' : ''}">${penz(Number(t.osszeg) || 0)}</span>
        <span class="tartozas-muveletek">${t.pdf ? `<button type="button" class="kicsi button" data-tartozas-pdf-nyit="${t.id}" aria-label="Csatolmány megnyitása">${csatolmanyKep({ name: t.pdf.nev }) ? 'Fotó' : 'PDF'}</button>` : ''}
          ${t.kifizetve ? `<button type="button" class="kicsi button" data-tartozas-vissza="${t.id}">Visszavon</button>` : `<button type="button" class="kicsi" data-tartozas-fizet="${t.id}">Kifizetve</button>`}</span></span>
    </li>`;
}

function megjelenitTartozasok() {
  const o = tartozasOsszesites(tartozasok(), maISO());
  $('tartozas-osszeg').innerHTML = `<div class="kpi-racs tartozas-kpi">
      <div class="kpi"><span class="kpi-cim">Nekem tartoznak</span><span class="kpi-ertek nekem">${penz(o.nekemTartoznak)}</span><span class="kpi-al">${o.nyitott.filter((t) => t.irany === 'nekem').length} ügyfél még nem fizetett</span></div>
      <div class="kpi${o.lejart ? ' lejart' : ''}"><span class="kpi-cim">Lejárt</span><span class="kpi-ertek">${penz(o.lejart)}</span><span class="kpi-al">${o.lejartDb ? `${o.lejartDb} tétel` : 'nincs lejárt'}</span></div>
      ${o.enTartozom ? `<div class="kpi"><span class="kpi-cim">Én tartozom</span><span class="kpi-ertek">${penz(o.enTartozom)}</span><span class="kpi-al">${o.nyitott.filter((t) => (t.irany ?? 'en') === 'en').length} bolti számla</span></div>` : ''}
    </div>`;
  $('tartozas-lista').innerHTML = `<h2 class="kartya-fej"><span class="fej-ikon">${ikon('dokumentum')}</span>Nyitott tartozások</h2>
    ${o.nyitott.length ? `<ul class="lista-ures-nelkul" style="list-style:none;margin:0;padding:0">${o.nyitott.map(tartozasSor).join('')}</ul>`
      : '<p class="muted" style="margin:4px 0">Senki nem tartozik. Ha egy ügyfél még nem fizetett, vedd fel az „Ügyfél tartozik” gombbal: a határidő előtt és lejárat után a Kezdőlapon szól.</p>'}
    ${o.kifizetett.length ? `<details class="tartozas-kifizetett"><summary class="muted">Kifizetve (${o.kifizetett.length})</summary>
      <ul style="list-style:none;margin:0;padding:0">${o.kifizetett.map(tartozasSor).join('')}</ul></details>` : ''}`;
}

async function tartozasPdfNyit(id) {
  const t = tartozasok().find((x) => x.id === id);
  if (!t?.pdf) return;
  let blob;
  try { blob = await fajlBetoltes(t.pdf.id); } catch { blob = null; }
  if (!blob) {
    kerdes({ cim: 'A csatolmány nincs meg', szoveg: 'Ezen a készüléken nincs meg a csatolt PDF / fotó (ezek csak azon a telefonon vannak, ahol feltöltötted, a biztonsági mentésbe nem kerülnek). Szerkesztésnél újra csatolhatod.', gombok: [{ felirat: 'Rendben', ertek: 'ok', stilus: 'fo' }] });
    return;
  }
  const tipus = blob instanceof Blob && blob.type ? blob.type : csatolmanyKep({ name: t.pdf.nev }) ? 'image/jpeg' : 'application/pdf';
  csatolmanyNezo(blob instanceof Blob && blob.type ? blob : new Blob([blob], { type: tipus }), t.pdf.nev || 'csatolmány');
}

// Csatolmány megnézése az appon belül (a telepített iPhone-os app nem nyit új lapot a betöltés után):
// fotó képként, PDF beágyazva; a „Megosztás / mentés” a telefon megosztó menüjét nyitja.
function csatolmanyNezo(blob, nev) {
  const url = URL.createObjectURL(blob);
  const kep = /^image\//.test(blob.type);
  const fajl = new File([blob], nev, { type: blob.type });
  const megoszthato = Boolean(navigator.canShare?.({ files: [fajl] }));
  const hatter = document.createElement('div');
  hatter.className = 'csatolmany-nezo';
  hatter.setAttribute('role', 'dialog');
  hatter.setAttribute('aria-modal', 'true');
  hatter.setAttribute('aria-label', nev);
  hatter.innerHTML = `<div class="cs-nezo-fej"><span class="cs-nezo-nev">${escape(nev)}</span>
      ${megoszthato ? '<button type="button" class="kicsi button cs-nezo-megoszt">Megosztás / mentés</button>' : `<a class="kicsi button" href="${url}" download="${escape(nev)}">Letöltés</a>`}
      <button type="button" class="cs-nezo-zar" aria-label="Bezárás">×</button></div>
    <div class="cs-nezo-tartalom">${kep ? `<img src="${url}" alt="${escape(nev)}">` : `<iframe src="${url}" title="${escape(nev)}"></iframe>`}</div>`;
  const zar = () => { hatter.remove(); document.removeEventListener('keydown', bill); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  const bill = (ev) => { if (ev.key === 'Escape') zar(); };
  document.addEventListener('keydown', bill);
  hatter.addEventListener('click', (ev) => {
    if (ev.target.closest('.cs-nezo-zar')) { zar(); return; }
    if (ev.target.closest('.cs-nezo-megoszt')) navigator.share({ files: [fajl], title: nev }).catch(() => {});
  });
  document.body.append(hatter);
}

function tartozasFizet(id, kifizetve) {
  const lista = tartozasok();
  const t = lista.find((x) => x.id === id);
  if (!t) return;
  t.kifizetve = kifizetve;
  if (kifizetve) t.kifizetveDatum = maISO(); else delete t.kifizetveDatum;
  tartozasokMentese(lista);
  tartozasFrissites();
}

// Csatolmány: PDF marad, a fotó (számla, papír) JPEG-re tömörítve (2000 px), hogy kevés helyet foglaljon.
const csatolmanyKep = (f) => /^image\//.test(f?.type ?? '') || /\.(jpe?g|png|heic|heif|webp)$/i.test(f?.name ?? '');
async function csatolmanyElokeszites(f) {
  if (!csatolmanyKep(f)) return f;
  try {
    const k = await kepTomorites(f, 2000);
    const blob = await (await fetch(k.elonezet)).blob();
    return new File([blob], `${(f.name || 'foto').replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' });
  } catch { return f; } // ha nem tömöríthető (pl. HEIC), az eredeti marad
}

// Új vagy meglévő tartozás. A PDF kiválasztásakor a kiolvasott adatok kitöltik az üres mezőket.
function tartozasAblak(id = null, elore = {}) {
  const t = tartozasok().find((x) => x.id === id) ?? { irany: 'nekem', kinek: '', osszeg: '', datum: maISO(), hatarido: '', megjegyzes: '', ajanlatId: allapot.aktualisId ?? '', ...elore };
  let ujPdf = elore.fajl ?? null; // a mentésre váró új PDF
  let pdfTorles = false;
  const ajanlatLista = [...allapot.ajanlatok].sort((a, b) => String(b.modositva).localeCompare(String(a.modositva))).slice(0, 40);
  if (t.ajanlatId && !ajanlatLista.some((a) => a.id === t.ajanlatId)) t.ajanlatId = '';
  const pdfSor = () => {
    const nev = ujPdf?.name ?? (!pdfTorles && t.pdf?.nev);
    return nev ? `<span class="muted">${csatolmanyKep(ujPdf ?? { name: nev }) ? 'Fotó' : 'PDF'}: <b>${escape(nev)}</b></span>${!ujPdf && t.pdf ? `<button type="button" class="kicsi button" data-tartozas-pdf-nyit="${t.id}">Megnyitás</button>` : ''}
        <label class="kicsi button fajl-gomb" for="tartozas-ablak-pdf">Csere</label><button type="button" class="kicsi button" data-pdf-levesz>Levesz</button>`
      : `<span class="muted">Nincs csatolmány.</span><label class="kicsi button fajl-gomb" for="tartozas-ablak-pdf" data-ikon="feltolt">PDF vagy fotó</label>`;
  };
  szerkesztoAblak({
    cim: id ? 'Tartozás' : 'Új tartozás',
    leiras: 'A határidő előtti napon és a lejárat után a Kezdőlapon szól, amíg nincs kifizetve.',
    torzs: `<div class="harmas">
        <label class="mezo"><span>Ki kinek?</span><select name="irany"><option value="nekem"${t.irany === 'nekem' ? ' selected' : ''}>Nekem tartozik (ügyfél)</option><option value="en"${t.irany !== 'nekem' ? ' selected' : ''}>Én tartozom (bolt)</option></select></label>
        <label class="mezo"><span>Ki?</span><input name="kinek" required value="${escape(t.kinek ?? '')}" placeholder="${t.irany === 'nekem' ? 'Pl. az ügyfél neve' : 'Pl. a bolt neve'}"></label>
      </div>
      <label class="mezo"><span>Melyik munka? (nem kötelező – kitölti a nevet)</span><select name="ajanlatId"><option value="">–</option>
        ${ajanlatLista.map((a) => `<option value="${a.id}"${a.id === t.ajanlatId ? ' selected' : ''}>${escape([ajanlatCimke(a), a.cim].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>
      <div class="harmas">
        <label class="mezo"><span>Összeg (Ft)</span><input name="osszeg" ${FT_MEZO} required value="${ezres(t.osszeg ?? '')}" placeholder="Pl. 120 000"></label>
        <label class="mezo"><span>Dátum</span><input name="datum" type="date" value="${escape(t.datum ?? '')}"></label>
        <label class="mezo"><span>Fizetési határidő</span><input name="hatarido" type="date" value="${escape(t.hatarido ?? '')}"></label>
      </div>
      <label class="mezo"><span>Megjegyzés (nem kötelező)</span><input name="megjegyzes" value="${escape(t.megjegyzes ?? '')}" placeholder="Pl. ajánlatszám, számlaszám"></label>
      <div class="tartozas-pdf-sor" id="tartozas-pdf-sor">${pdfSor()}</div>
      <input type="file" id="tartozas-ablak-pdf" accept="application/pdf,.pdf,image/*" class="rejtett-fajl">
      <p class="muted" id="tartozas-pdf-info" style="margin:0" role="status"></p>
      ${id ? `<label class="check"><input type="checkbox" name="kifizetve"${t.kifizetve ? ' checked' : ''}><span>Kifizetve</span></label>` : ''}`,
    torles: id ? { felirat: 'Tartozás törlése', kerdes: 'Törlöd ezt a tartozást (a csatolt PDF-fel együtt)?', vegrehajt: () => {
      tartozasokMentese(tartozasok().filter((x) => x.id !== id));
      if (t.pdf) fajlTorles(t.pdf.id).catch(() => {});
      tartozasFrissites();
    } } : null,
    mentes: (urlap) => {
      const e = urlap.elements;
      const osszeg = Math.round(ftSzam(e.osszeg.value));
      if (!e.kinek.value.trim() || !(osszeg > 0)) return false;
      const lista = tartozasok();
      const uj = { ...t, id: t.id ?? `t${ujAzonosito()}`, irany: e.irany.value, kinek: e.kinek.value.trim(), osszeg, datum: e.datum.value, hatarido: e.hatarido.value,
        ajanlatId: e.ajanlatId.value, megjegyzes: e.megjegyzes.value.trim(), kifizetve: e.kifizetve?.checked ?? Boolean(t.kifizetve) };
      delete uj.fajl;
      if (uj.kifizetve && !uj.kifizetveDatum) uj.kifizetveDatum = maISO();
      if (!uj.kifizetve) delete uj.kifizetveDatum;
      const regiPdf = t.pdf;
      if (pdfTorles || ujPdf) delete uj.pdf;
      if (ujPdf) uj.pdf = { id: `pdf-${uj.id}-${ujAzonosito()}`, nev: ujPdf.name, meret: ujPdf.size };
      const i = lista.findIndex((x) => x.id === uj.id);
      if (i >= 0) lista[i] = uj; else lista.push(uj);
      tartozasokMentese(lista);
      tartozasFrissites();
      const fajl = ujPdf;
      (async () => {
        if (fajl) {
          try { await fajlMentes(uj.pdf.id, fajl); } catch (err) {
            const l = tartozasok(); const x = l.find((y) => y.id === uj.id); if (x) { delete x.pdf; tartozasokMentese(l); tartozasFrissites(); }
            kerdes({ cim: 'A PDF nem menthető', szoveg: `A tartozás elmentve, de a PDF nem: ${err?.message ?? err}`, gombok: [{ felirat: 'Rendben', ertek: 'ok', stilus: 'fo' }] });
            return;
          }
        }
        if (regiPdf && (pdfTorles || fajl)) fajlTorles(regiPdf.id).catch(() => {});
      })();
      return true;
    },
  });
  const urlap = [...document.querySelectorAll('.parbeszed-hatter')].pop().querySelector('.parbeszed');
  const sor = urlap.querySelector('#tartozas-pdf-sor');
  const frissitSor = () => { sor.innerHTML = pdfSor(); ikonozas(); };
  ikonozas();
  // a kiolvasott adatok az üres mezőkbe (a bolt neve, összeg, dátumok, ajánlatszám)
  const kitolt = (a) => {
    const e = urlap.elements;
    const ures = (m) => !m.value.trim() || (m.name === 'osszeg' && !(ftSzam(m.value) > 0));
    if (a.bolt && ures(e.kinek)) e.kinek.value = a.bolt;
    if (a.osszeg && ures(e.osszeg)) e.osszeg.value = ezres(a.osszeg);
    if (a.datum && (ures(e.datum) || e.datum.value === maISO())) e.datum.value = a.datum;
    if (a.hatarido && ures(e.hatarido)) e.hatarido.value = a.hatarido;
    if (a.szam && ures(e.megjegyzes)) e.megjegyzes.value = a.szam;
    const talalt = [a.osszeg && `összeg ${penz(a.osszeg)}`, a.hatarido && `határidő ${datumRovid(a.hatarido)}${a.fizetesiNap ? ` (${a.fizetesiNap} nap)` : ''}`, a.bolt].filter(Boolean);
    kiir('tartozas-pdf-info', talalt.length ? `A PDF-ből: ${talalt.join(' · ')}. Ellenőrizd!` : 'A PDF-ből nem sikerült adatot kiolvasni, töltsd ki kézzel.');
  };
  if (elore.adatok) kitolt(elore.adatok);
  // ügyfél tartozásnál a munka kiválasztása kitölti az üres nevet; az irány váltásakor a minta is vált
  urlap.elements.ajanlatId.addEventListener('change', () => {
    const e = urlap.elements;
    const a = allapot.ajanlatok.find((x) => x.id === e.ajanlatId.value);
    if (a?.ugyfel && e.irany.value === 'nekem' && !e.kinek.value.trim()) e.kinek.value = a.ugyfel;
  });
  urlap.elements.irany.addEventListener('change', () => {
    urlap.elements.kinek.placeholder = urlap.elements.irany.value === 'nekem' ? 'Pl. az ügyfél neve' : 'Pl. a bolt neve';
  });
  urlap.querySelector('#tartozas-ablak-pdf').addEventListener('change', async (ev) => {
    const f = ev.target.files?.[0];
    ev.target.value = '';
    if (!f) return;
    if (csatolmanyKep(f)) {
      kiir('tartozas-pdf-info', 'Fotó előkészítése…');
      ujPdf = await csatolmanyElokeszites(f); pdfTorles = false; frissitSor();
      kiir('tartozas-pdf-info', 'Fotó csatolva. Az adatokat írd be kézzel.');
      return;
    }
    ujPdf = f; pdfTorles = false; frissitSor();
    kiir('tartozas-pdf-info', 'PDF beolvasása…');
    try { kitolt(pdfAdatok(await pdfKiolvasas(f))); } catch { kiir('tartozas-pdf-info', 'A PDF szövege nem olvasható; a fájl csatolva marad, az adatokat írd be kézzel.'); }
  });
  sor.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-pdf-levesz]')) { ujPdf = null; pdfTorles = true; frissitSor(); kiir('tartozas-pdf-info', ''); }
  });
}

// A Tartozások oldal fő gombja: PDF kiválasztása, kiolvasás, és a kitöltött ablak.
async function tartozasPdfFeltoltes(f) {
  if (!f) return;
  if (csatolmanyKep(f)) { // fotóból nem olvas ki adatot, csak csatolja
    const kep = await csatolmanyElokeszites(f);
    tartozasAblak(null, { irany: 'en', fajl: kep, ajanlatId: '' });
    kiir('tartozas-pdf-info', 'Fotó csatolva. Az adatokat írd be kézzel.');
    return;
  }
  kiir('tartozas-allapot', 'PDF beolvasása…');
  let adatok = null;
  try { adatok = pdfAdatok(await pdfKiolvasas(f)); } catch { adatok = null; }
  kiir('tartozas-allapot', '');
  tartozasAblak(null, { irany: 'en', fajl: f, adatok: adatok ?? {}, ajanlatId: '' }); // a bolti PDF: én tartozom
  if (!adatok) kiir('tartozas-pdf-info', 'A PDF szövege nem olvasható; a fájl csatolva marad, az adatokat írd be kézzel.');
}

function tartozasEsemenyekBekotes() {
  $('tartozas-pdf').addEventListener('change', (ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; tartozasPdfFeltoltes(f); });
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-tartozas-uj]')) { tartozasAblak(null, { ajanlatId: '' }); return; }
    const ny = ev.target.closest('[data-tartozas-pdf-nyit]');
    if (ny) { tartozasPdfNyit(ny.dataset.tartozasPdfNyit); return; }
    const f = ev.target.closest('[data-tartozas-fizet]');
    if (f) { tartozasFizet(f.dataset.tartozasFizet, true); return; }
    const v = ev.target.closest('[data-tartozas-vissza]');
    if (v) { tartozasFizet(v.dataset.tartozasVissza, false); return; }
    const sz = ev.target.closest('[data-tartozas-szerk]');
    if (sz) tartozasAblak(sz.dataset.tartozasSzerk);
  });
  tartozasFrissites();
}

// ---- Kezdőlap: ma és holnap, a hónap bevétele, csempék minden funkcióhoz ----
// Áttekintés a Kezdőlapon: lapozható figyelmeztető kártyák, Közelgő (14 nap) és Legutóbbi mozgások.
// A számok ugyanazok, mint a Bevétel / Tartozások oldalon.
const mozgasDatum = (d) => {
  const dt = new Date(`${d}T12:00:00`);
  const ev = d.slice(0, 4) === maISO().slice(0, 4);
  return new Intl.DateTimeFormat('hu-HU', ev ? { month: 'short', day: 'numeric' } : { year: 'numeric', month: 'short', day: 'numeric' }).format(dt);
};
function mozgasSorHtml(m) {
  const attr = m.tipus === 'kezi' ? `data-bevetel-szerk="${escape(m.id)}"` : m.tipus === 'tartozas' ? `data-tartozas-szerk="${escape(m.id)}"` : `data-teendo-nyit="${escape(m.ajanlatId)}"`;
  const jel = m.elojel > 0 ? '+' : m.elojel < 0 ? '−' : '';
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ik = m.tipus === 'munka' && !m.most && m.elojel ? svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>')
    : m.tipus === 'munka' ? ikon('naptar')
    : m.elojel > 0 ? svg('<path d="M12 19V5M6 11l6-6 6 6"/>') : m.elojel < 0 ? svg('<path d="M12 5v14M6 13l6 6 6-6"/>') : ikon('vegosszeg');
  return `<li><button type="button" class="mozgas-sor${m.lejart ? ' lejart' : ''}" ${attr}>
    <span class="mozgas-ikon ${m.elojel > 0 ? 'be' : m.elojel < 0 ? 'ki' : ''}${m.tipus === 'munka' && !(!m.most && m.elojel) ? ' munka' : ''}">${ik}</span>
    <span class="mozgas-szoveg"><b>${escape(m.nev)}</b><span class="muted">${m.most ? 'ma · ' : m.datum ? `${escape(mozgasDatum(m.datum))} · ` : ''}${m.lejart ? '<span class="mozgas-lejart">lejárt</span> · ' : ''}${escape(m.al)}</span></span>
    <b class="mozgas-osszeg ${m.elojel > 0 ? 'be' : m.elojel < 0 ? 'ki' : ''}">${jel}${penz(m.osszeg)}</b></button></li>`;
}

function kezdoAttekintes(ma) {
  if (!$('kezdo-kozelgo')) return;
  const tl = tartozasok();
  const rejtve = allapot.figyeljRejtve ?? new Set();
  const f = figyelmeztetesek(allapot.ajanlatok, tl, ma).filter((x) => !rejtve.has(x.kod));
  $('kezdo-figyelj').innerHTML = f.length ? `<div class="figyelj-sav">${f.map((x) => `<div class="figyelj-kartya figyelj-${x.kod}">
      <button type="button" class="figyelj-tartalom" data-kezdo-ugras="${x.ugras}"><b>${escape(x.cim)}</b><span>${escape(x.kod === 'tartozas' ? `${penz(x.osszeg)} jár neked, a határidő elmúlt.` : x.al)}</span></button>
      <button type="button" class="figyelj-x" data-figyelj-rejt="${x.kod}" aria-label="Elrejtés">×</button></div>`).join('')}</div>
    ${f.length > 1 ? `<div class="figyelj-pontok" aria-hidden="true">${f.map(() => '<i></i>').join('')}</div>` : ''}` : '';
  const k = kozelgoTetelek(allapot.ajanlatok, tl, ma);
  const kOssz = k.reduce((s, x) => s + (x.elojel > 0 ? x.osszeg : 0), 0);
  $('kezdo-kozelgo').innerHTML = `<div class="mozgas-fej"><h3>Közelgő · 2 hét</h3>${kOssz ? `<span class="muted">+${penz(kOssz)} jár</span>` : ''}</div>
    ${k.length ? `<ul class="mozgas-lista">${k.slice(0, 4).map(mozgasSorHtml).join('')}</ul>${k.length > 4 ? `<button type="button" class="link-gomb mozgas-osszes" data-mozgas-osszes="kozelgo">Összes (${k.length})</button>` : ''}`
      : '<p class="muted mozgas-ures">A következő két hétben nincs munka vagy esedékes fizetés.</p>'}`;
  const m = mozgasok(allapot.ajanlatok, allapot.bevetelek, tl, ma, { limit: 4 });
  $('kezdo-mozgasok').innerHTML = `<div class="mozgas-fej"><h3>Legutóbbi mozgások</h3></div>
    ${m.length ? `<ul class="mozgas-lista">${m.map(mozgasSorHtml).join('')}</ul><button type="button" class="link-gomb mozgas-osszes" data-mozgas-osszes="mozgasok">Összes</button>`
      : '<p class="muted mozgas-ures">Még nincs befejezett munka vagy beírt tétel.</p>'}`;
  // a lapozó pöttyök követik a görgetést
  const sav = $('kezdo-figyelj').querySelector('.figyelj-sav');
  if (sav) {
    const pontok = [...$('kezdo-figyelj').querySelectorAll('.figyelj-pontok i')];
    const jelol = () => { const i = Math.round(sav.scrollLeft / Math.max(1, sav.clientWidth)); pontok.forEach((p, j) => p.classList.toggle('akt', j === i)); };
    sav.addEventListener('scroll', jelol, { passive: true }); jelol();
  }
  csukGombok($('nezet-kezdolap'));
}

function mozgasOsszesAblak(mit) {
  const ma = maISO();
  const kozelgo = mit === 'kozelgo';
  const lista = kozelgo ? kozelgoTetelek(allapot.ajanlatok, tartozasok(), ma) : mozgasok(allapot.ajanlatok, allapot.bevetelek, tartozasok(), ma, { limit: 200 });
  const hatter = document.createElement('div');
  hatter.className = 'parbeszed-hatter';
  hatter.innerHTML = `<div class="parbeszed mozgas-ablak" role="dialog" aria-modal="true" aria-labelledby="mo-cim">
    <h2 id="mo-cim">${kozelgo ? 'Közelgő · 2 hét' : 'Mozgások'}</h2>
    <p class="muted" style="margin:0">${kozelgo ? 'A következő két hét munkái (végösszeggel), és a határidős részletek, tartozások – a lejártak is.' : 'A befejezett munkák profitja és a kézi tételek számítanak a profitba; a befizetett részletek és a rendezett tartozások csak tájékoztatásul (előjel nélkül) látszanak.'}</p>
    ${lista.length ? `<ul class="mozgas-lista">${lista.map(mozgasSorHtml).join('')}</ul>` : '<p class="muted">Nincs tétel.</p>'}
    <div class="parbeszed-gombok"><button type="button" class="button mo-zar">Bezárás</button></div></div>`;
  hatter.addEventListener('click', (ev) => {
    if (ev.target === hatter || ev.target.closest('.mo-zar') || ev.target.closest('.mozgas-sor')) setTimeout(() => hatter.remove(), 0);
  });
  document.body.append(hatter);
}

function megjelenitKezdolap() {
  if (!$('nezet-kezdolap')) return;
  gszSavFrissites();
  const ma = maISO();
  const maNev = new Intl.DateTimeFormat('hu-HU', { weekday: 'long', month: 'short', day: 'numeric' }).formatToParts(new Date());
  const resz = (t) => maNev.find((x) => x.type === t)?.value ?? '';
  kiir('kezdo-datum', `${resz('weekday').charAt(0).toUpperCase()}${resz('weekday').slice(1)}, ${resz('month')} ${resz('day')}.`.replace('..', '.'));
  // Ma és holnap: csoportokban (lezárásra / döntésre vár, lejárt, ma, holnap), az időpontosak elöl időrendben
  const lista = teendok(allapot.ajanlatok, ma, betoltMentett(TEENDO_REJTVE_KULCS) ?? {});
  const HET_NAPOK = 7; // ma után ennyi nap teendői látszanak (holnap + a hét többi napja)
  const napUtan = (n) => { const d = new Date(`${ma}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const holnapIso = napUtan(1);
  const elemek = []; // { csoport, datum, ido, html } – a csoporton belül dátum, majd óra szerint (időrendben)
  // a döntést kérő soroknál (Kész / Elfogadta) a gombok külön sorba kerülnek, hogy a szöveg elférjen
  // jel: a naptárral azonos színjelölés a sor bal szélén (kivitelezes kék, felmeres barna, feladat / google szürke)
  const sor = ({ csoport, datum = '', ido = '', cim, al = '', attr = '', elotte = '', utana = '', jel = '' }) => elemek.push({ csoport, datum, ido, html: `<li class="kezdo-elem${jel ? ` jel jel-${jel}` : ''}${utana ? ' kapcsolattal' : ''}${/kezdo-dontes/.test(utana) ? ' ketsoros' : ''}">${elotte}
      <button type="button" class="kezdo-sor" ${attr}><span class="kezdo-ido">${escape(ido)}</span><span class="kezdo-szoveg"><b>${escape(cim)}</b>${al ? `<span class="muted">${al}</span>` : ''}</span></button>${utana ? `<span class="kezdo-muveletek">${utana}</span>` : ''}</li>` });
  // a munkák, amelyek véget értek, de még nincsenek lezárva
  for (const z of lezarandok(allapot.ajanlatok, ma)) {
    sor({ csoport: 'lezar', datum: z.vege, cim: `${z.nev} – a munka véget ért`, al: `${escape(datumRovid(z.vege))} · lezárod?`, attr: `data-teendo-nyit="${z.id}"`,
      utana: `<span class="kezdo-dontes"><button type="button" class="kicsi" data-lezar-kesz="${z.id}">Kész</button><button type="button" class="kicsi button" data-ak-utokalk="${z.id}">Utókalk.</button></span>` });
  }
  for (const t of lista) {
    // a hét többi napjának időpontjai: napok szerinti csoportban (a szövegből a nap neve kimarad, az a csoport címe)
    if (t.prioritas === 3 && t.tipus === 'idopont') {
      const h = /^[^–]*?(?: (\d{2}:\d{2}))? – (.*)$/.exec(t.szoveg);
      const ct = cimTipus(h ? h[2] : t.szoveg); // a „Kivitelezés:” / „Felmérés:” helyett a szín jelzi
      sor({ csoport: t.nap, ido: h?.[1] ?? '', cim: ct ? ct.cim : h ? h[2] : t.szoveg, al: [ct?.reszlet, t.al].filter(Boolean).map(escape).join(' · '),
        attr: `data-teendo-nyit="${t.id}"`, utana: kapcsolatGombok(t.id), jel: ct?.tipus ?? '' });
      continue;
    }
    if (t.prioritas > 2) continue;
    if (t.tipus === 'hivas') {
      // régóta elküldött ajánlat: hívás, és egy koppintással rögzíthető a döntés
      sor({ csoport: 'lezar', cim: t.szoveg, al: escape(t.al), attr: `data-teendo-nyit="${t.id}"`,
        utana: `${kapcsolatGombok(t.id)}<span class="kezdo-dontes"><button type="button" class="kicsi" data-dontes="${t.id}" data-allapot="elfogadva">Elfogadta</button><button type="button" class="kicsi button" data-dontes="${t.id}" data-allapot="elutasitva">Nem</button></span>` });
      continue;
    }
    const m = /^(Ma|Holnap)(?: (\d{2}:\d{2}))? – (.*)$/.exec(t.szoveg);
    const ct = t.tipus === 'idopont' ? cimTipus(m ? m[3] : t.szoveg) : null;
    sor({ csoport: t.tipus === 'idopont' && t.prioritas === 1 ? 'holnap' : 'ma', ido: m?.[2] ?? '', cim: ct ? ct.cim : m ? m[3] : t.szoveg,
      al: [ct?.reszlet, t.al].filter(Boolean).map(escape).join(' · '), attr: `data-teendo-nyit="${t.id}"`, utana: kapcsolatGombok(t.id), jel: ct?.tipus ?? '' });
  }
  for (const f of kozeliFeladatok(feladatok(), ma, HET_NAPOK)) {
    // kivitelezés: a narancs pipa-kör jelzi (felirat nélkül); több napnál (feladat és kivitelezés is) a napok száma
    const al = [Number(f.napok) > 1 && `<span class="feladat-kiv">${Number(f.napok)} munkanap</span>`,
      f.mikor === 'lejart' && escape(datumRovid(f.datum)), Number(f.bevetel) > 0 && `<span class="feladat-bevetel">+${escape(penz(Number(f.bevetel)))}</span>`, f.megjegyzes && escape(f.megjegyzes)].filter(Boolean).join(' · ');
    sor({ csoport: f.mikor, datum: f.datum || '', ido: f.ido || '', cim: f.nev, al, attr: `data-feladat-szerk="${f.id}"`, jel: kivitelezesFeladat(f) ? 'kivitelezes' : 'feladat',
      elotte: `<button type="button" class="feladat-pipa${kivitelezesFeladat(f) ? ' kivitelezes' : ''}" data-feladat-kesz="${f.id}" aria-label="Kész: ${escape(f.nev)}" title="Kész"></button>` });
  }
  for (const t of kozeliTartozasok(tartozasok(), ma, HET_NAPOK)) {
    const nekem = t.irany === 'nekem';
    sor({ csoport: t.mikor, datum: t.hatarido || '', cim: `${nekem ? 'Pénz jár' : 'Fizetni'}: ${t.kinek || (nekem ? 'ügyfél' : 'bolt')}`,
      al: `<b>${escape(penz(Number(t.osszeg) || 0))}</b>${t.mikor === 'lejart' ? ` · lejárt ${escape(datumRovid(t.hatarido))}` : ' · fizetési határidő'}`, attr: `data-tartozas-szerk="${t.id}"`,
      elotte: `<button type="button" class="feladat-pipa" data-tartozas-fizet="${t.id}" aria-label="Kifizetve: ${escape(t.kinek || '')}" title="Kifizetve"></button>` });
  }
  if (gnaptarBe() && vanToken() && !csakMunka()) {
    for (const n of napokraBontas(naptarCache.esemenyek, ma, HET_NAPOK + 1)) {
      for (const e of n.esemenyek.filter((x) => !x.extendedProperties?.private?.arajanlatId && !x.extendedProperties?.private?.arajanlatFeladat)) {
        const { kezd, egesznapos } = esemenyIdo(e);
        const ct = cimTipus(e.summary);
        sor({ csoport: n.nap === ma ? 'ma' : n.nap === holnapIso ? 'holnap' : n.nap, ido: egesznapos ? '' : oraPerc(kezd), cim: ct ? ct.cim : e.summary || '(nincs cím)',
          al: `${e.location ? `${escape(e.location)} · ` : ''}Google Naptár`, jel: ct?.tipus ?? 'google' });
      }
    }
  }
  const datumSzovegRovid = (d) => new Intl.DateTimeFormat('hu-HU', { month: 'long', day: 'numeric', weekday: 'long' }).format(d);
  const holnapD = new Date(); holnapD.setDate(holnapD.getDate() + 1);
  const nagyKezdo = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const kesobbiNapok = Array.from({ length: HET_NAPOK - 1 }, (_, i) => napUtan(i + 2))
    .map((n) => { const d = new Date(`${n}T12:00:00`);
      return [n, escape(`${nagyKezdo(new Intl.DateTimeFormat('hu-HU', { weekday: 'long' }).format(d))} · ${new Intl.DateTimeFormat('hu-HU', { month: 'long', day: 'numeric' }).format(d)}`)]; });
  const CSOPORTOK = [['lezar', 'Lezárásra, döntésre vár'], ['lejart', 'Lejárt'], ['ma', 'Ma'], ['holnap', `Holnap · ${escape(datumSzovegRovid(holnapD))}`], ...kesobbiNapok];
  const MAX = 8;
  let mutatott = 0;
  let rejtett = 0;
  const csoportHtml = CSOPORTOK.map(([kod, cim0]) => {
    let cim = cim0;
    // időrendben: a korábbi nap elöl, napon belül az órás elöl óra szerint; dátum nélküli (pl. felhívandó) a csoport végén
    // (a napok csoportjaiban mind ugyanaz a nap, ott csak az óra számít)
    const nap = (x) => (kod === 'lejart' || kod === 'lezar' ? x.datum || '9999' : '');
    const benne = elemek.filter((x) => x.csoport === kod).sort((a, b) => nap(a).localeCompare(nap(b))
      || (a.ido ? 0 : 1) - (b.ido ? 0 : 1) || a.ido.localeCompare(b.ido));
    if (!benne.length) return '';
    // a lejártak egy sorba összecsukva, hogy a mai teendők látszódjanak
    if (kod === 'lejart' && !allapot.kezdoLejart) {
      return `<li><button type="button" class="kezdo-lejart-sav" data-kezdo-lejart><span class="db">${benne.length}</span><b>lejárt teendő</b><span class="muted">megnézem ›</span></button></li>`;
    }
    if (kod === 'lejart') cim = `${cim}<button type="button" class="link-gomb" data-kezdo-lejart>Elrejtés</button>`;
    const latszik = allapot.kezdoMind ? benne : benne.filter(() => (mutatott < MAX ? (mutatott += 1, true) : (rejtett += 1, false)));
    return latszik.length ? `<li class="kezdo-csoport${kod === 'lezar' ? ' figyelem' : ''}">${cim}</li>${latszik.map((x) => x.html).join('')}` : '';
  }).join('');
  $('kezdo-ma-lista').innerHTML = `${elemek.length ? `<ul class="kezdo-lista">${csoportHtml}</ul>
      ${rejtett ? `<button type="button" class="link-gomb kezdo-tobb" data-kezdo-mind>+${rejtett} további</button>` : allapot.kezdoMind && elemek.length > MAX ? '<button type="button" class="link-gomb kezdo-tobb" data-kezdo-mind>Kevesebb</button>' : ''}`
      : '<p class="muted" style="margin:4px 0 0">A héten nincs bejegyzés, és nincs sürgős teendő.</p>'}`;
  kezdoBento(ma);
  const surgos = elemek.filter((e) => ['lezar', 'lejart', 'ma'].includes(e.csoport)).length;
  const jel = $('ertesites-db');
  if (jel) { jel.textContent = surgos ? String(surgos) : ''; jel.hidden = !surgos; }
  oldalAlcim();
  $('ertesites-gomb')?.setAttribute('aria-label', surgos ? `Teendők: ${surgos} mára vagy lejárt` : 'Teendők');
  naptarNezetFrissites(false);
  ikonozas();
  csukGombok($('nezet-naptar'));
}

// ---- Bento kezdőlap (lásd .claude/skills/app-architektura) ----
// 1. Hero (mély palakék): a legközelebbi ütemezett munka – időpont, név, utca / város, térkép ikon, mentazöld „Pakolás X%”.
// 2. Széles, lapos „+ Új ajánlat” (a heti munkák a Hero kis naptárán látszanak).
// 3. Két statisztika csempe: az e havi profit és bevétel (koppintva a Pénz fül) · „Függő ajánlatok”.
// 4. Gyors bevétel / kiadás (kézi tételek) és az e havi kézi tételek összege.
const ALAP_HAVI_CEL = 1000000;
// A Hero és a csempék saját (dekoratív) ikonjai (inline SVG, offline is működik)
const BH_IKON = {
  ora: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  pin: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  pipa: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  ujDok: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9 14h6"/></svg>',
  cel: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12l7-7M16 5h3v3"/></svg>',
  fuggo: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6l5 5v2"/><path d="M13 3v5h5"/><circle cx="17" cy="17" r="4"/><path d="M17 15v2l1.4 1"/></svg>',
};
// A Hero jobb oldalán kis naptár: a mostani héttől 5 hét. A következő munka napjai kiemelve,
// a többi kivitelezés halványabban, más bejegyzésnél pötty. Koppintva a Naptár fül.
function heroMiniNaptar(ma, k) {
  const k2 = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${k2(d.getMonth() + 1)}-${k2(d.getDate())}`;
  const elso = new Date(`${ma}T12:00:00`);
  elso.setDate(elso.getDate() - ((elso.getDay() + 6) % 7));
  const napok = Array.from({ length: 35 }, (_, i) => new Date(elso.getFullYear(), elso.getMonth(), elso.getDate() + i, 12));
  const google = csakMunka() ? [] : [...googleHonapok.values()].flatMap((x) => x.esemenyek);
  const esemenyek = osszefesul([...ajanlatNaptarEsemenyek(allapot.ajanlatok), ...feladatNaptarEsemenyek(feladatok())], google);
  const naponta = new Map(napokraBontas(esemenyek, iso(napok[0]), 35).map((n) => [n.nap, n.esemenyek]));
  const munka = (e) => (e.forras === 'ajanlat' && e.tipus === 'kivitelezes') || (e.forras === 'feladat' && e.feladatTipus === 'kivitelezes');
  const hoRovid = (d) => new Intl.DateTimeFormat('hu-HU', { month: 'short' }).format(d).replace(/\.$/, '');
  const fej = hoRovid(napok[0]) === hoRovid(napok[34]) ? hoRovid(napok[0]) : `${hoRovid(napok[0])} – ${hoRovid(napok[34])}`;
  let kovDb = 0;
  const cellak = napok.map((d) => {
    const n = iso(d);
    const ezen = naponta.get(n) ?? [];
    const kov = k && ezen.some((e) => munka(e) && e.arajanlatId === k.id);
    if (kov) kovDb += 1;
    const o = [n < ma && 'mult', n === ma && 'ma', kov ? 'kov' : ezen.some(munka) ? 'munka' : ezen.length && 'esemeny', d.getDate() === 1 && 'ho1'].filter(Boolean).join(' ');
    return `<span${o ? ` class="${o}"` : ''}>${d.getDate()}</span>`;
  }).join('');
  return `<button type="button" class="bh-mini" data-kezdo-ugras="naptar" aria-label="Naptár: a következő 5 hét${kovDb ? `, a következő munka ${kovDb} napja kiemelve` : ''} – koppintva a Naptár fül">
      <span class="bhm-fej">${escape(fej)}</span>
      <span class="bhm-racs" aria-hidden="true">${['H', 'K', 'Sz', 'Cs', 'P', 'Sz', 'V'].map((x) => `<i>${x}</i>`).join('')}${cellak}</span></button>`;
}

function kezdoBento(ma) {
  const hol = $('kezdo-bento');
  if (!hol) return;
  // 1. sor: Hero
  const k = kovetkezoMunka(allapot.ajanlatok, ma);
  const r = k && allapot.ajanlatok.find((x) => x.id === k.id);
  const holnap = (() => { const d = new Date(`${ma}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); })();
  const nap = k ? (k.most ? 'Ma' : k.kezd === holnap ? 'Holnap'
    : new Intl.DateTimeFormat('hu-HU', { month: 'short', day: 'numeric' }).format(new Date(`${k.kezd}T12:00:00`)).replace(/\.$/, '')) : '';
  const hely = k ? (varosResz(k.cim) && !k.cim.startsWith(varosResz(k.cim)) ? `${k.cim.split(',').at(-1).trim()}, ${varosResz(k.cim)}` : k.cim) : '';
  const when = k ? (k.most && k.ido ? k.ido : `${nap}${k.ido ? ` · ${k.ido}` : ''}`) : '';
  const utca = k?.cim ? (k.cim.split(',').map((x) => x.trim()).filter((x) => x && !/^\d{4}\b/.test(x)).at(-1) || k.cim) : '';
  // gyorsgombok: Navigáció (Google Térkép az ügyfél címével) és Hívás (csak ha van telefonszám)
  const u = k ? ugyfelAdatai(k.id) : {};
  const tel = String(u.telefon ?? '').replace(/[^\d+]/g, '');
  const celCim = k ? (u.munkaHelye || k.cim || u.cim || '').trim() : '';
  const mini = heroMiniNaptar(ma, k);
  const hero = k ? `<section class="bento-hero van-mini" aria-label="Következő munka">${mini}
      <button type="button" class="bh-fo" data-teendo-nyit="${k.id}">
        <span class="bh-cimke">${BH_IKON.ora}<span>Következő · ${escape(when)}${k.napok > 1 ? ` · ${k.napok} nap` : ''}</span></span>
        <b class="bh-nev">${escape(ajanlatCimke(k))}</b>
        <span class="bh-cim">${BH_IKON.pin}<span>${escape(utca || k.munkaNev || 'nincs megadva cím')}</span></span></button>
      <div class="bh-also">
        ${celCim ? `<a class="bh-gyors" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(celCim)}" target="_blank" rel="noopener" aria-label="Navigáció: ${escape(celCim)}">${ikon('terkep')}<span>Navigáció</span></a>` : ''}
        ${tel ? `<a class="bh-gyors" href="tel:${escape(tel)}" aria-label="Hívás: ${escape(k.ugyfel || '')}">${ikon('telefon')}<span>Hívás</span></a>` : ''}
      </div>
    </section>`
    : `<section class="bento-hero ures van-mini" aria-label="Következő munka">${mini}
        <div class="bh-fo"><span class="bh-cimke">${BH_IKON.ora}<span>Következő munka</span></span>
        <b class="bh-nev">Nincs ütemezett munka</b><span class="bh-cim"><span>Az elfogadott ajánlatnál add meg a kezdés napját.</span></span></div></section>`;
  // 2. sor: Új ajánlat (széles, lapos; a Naptár csempe helyett a Hero kis naptára)
  const aktualis = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
  const felkesz = aktualis && allapotAdat(aktualis.allapot).csoport === 'folyamatban';
  const sor2 = `<button type="button" class="bento-csempe bc-uj bc-lapos" data-ajanlat-muvelet="uj">
      <span class="bc-ikon">${BH_IKON.ujDok}</span><span class="bc-szoveg"><b>+ Új ajánlat</b><span class="bc-al">${escape(felkesz ? `Folytatás: ${ajanlatCimke(aktualis)}` : 'Új felmérés & kalkuláció')}</span></span>
      <span class="bc-nyil" aria-hidden="true">›</span></button>`;
  // 3. sor: E havi profit és bevétel · Függő ajánlatok
  const tars = tarsBeallitas();
  const hoKulcs = ma.slice(0, 7);
  const havi = bevetelOsszesites(allapot.ajanlatok, allapot.bevetelek, ma.slice(0, 4), ma, tars).honapok.find((h) => h.honap === hoKulcs)
    ?? { bevetel: 0, profit: 0, en: 0, tars: 0 };
  const haviProfit = tars ? havi.en : havi.profit;
  const hoNev = new Intl.DateTimeFormat('hu-HU', { month: 'long' }).format(new Date(`${ma}T12:00:00`)).replace(/^./, (x) => x.toUpperCase());
  const rovid = (x) => { const a = Math.abs(x); const t = a >= 1e6 ? `${(a / 1e6).toFixed(1).replace('.', ',')}M` : a >= 1e3 ? `${Math.round(a / 1e3)}e` : String(Math.round(a)); return x < 0 && t !== '0' ? `−${t}` : t; };
  const o = osszesites(allapot.ajanlatok, 'mind');
  const tartozas = tartozasOsszesites(tartozasok(), ma);
  const kintDb = tartozas.nyitott.filter((x) => x.irany === 'nekem').length;
  const fuggoCsempe = o.fuggoDb || !tartozas.nekemTartoznak
    ? `<button type="button" class="bento-csempe bc-fuggo${o.fuggoDb ? '' : ' halvany'}" data-bento-fuggo>
      <span class="bc-fej">${BH_IKON.fuggo}Függő ajánlatok</span>
      <span class="bc-szam">${o.fuggoDb} db</span><span class="bc-al">${escape(o.fuggoDb ? 'Döntésre vár' : 'Nincs döntésre váró')}</span></button>`
    : `<button type="button" class="bento-csempe bc-fuggo bc-kint" data-kezdo-ugras="tartozasok">
      <span class="bc-fej">${BH_IKON.fuggo}Kintlévőség</span>
      <span class="bc-szam">${escape(rovid(tartozas.nekemTartoznak))} Ft</span><span class="bc-al">${kintDb} ügyfél tartozik</span></button>`;
  const sor3 = `<button type="button" class="bento-csempe bc-profit" data-kezdo-ugras="bevetel" aria-label="${escape(`${hoNev}: profit ${penz(haviProfit)}${tars ? `, ${tars.tarsNev} része ${penz(havi.tars)}` : ''}, bevétel ${penz(havi.bevetel)} – koppintva a Pénz fül`)}">
      <span class="bc-fej">${ikon('vegosszeg')}${escape(hoNev)}</span>
      <span class="bc-szam${haviProfit < 0 ? ' minusz' : haviProfit > 0 ? ' plusz' : ''}">${escape(rovid(haviProfit))} Ft</span>
      <span class="bc-al">${tars ? 'saját profit' : 'profit'}</span>
      ${tars ? `<span class="bc-bev bc-tars">${escape(tars.tarsNev)} <b>${escape(rovid(havi.tars))} Ft</b></span>` : ''}
      <span class="bc-bev">Bevétel <b>${escape(rovid(havi.bevetel))} Ft</b></span></button>
    ${fuggoCsempe}`;
  // 4. sor: gyors bevétel / kiadás (kézi tételek), alatta az e havi kézi tételek összege
  const hk = haviKeziOsszeg(allapot.bevetelek, ma.slice(0, 7));
  const honapNev = new Intl.DateTimeFormat('hu-HU', { month: 'long' }).format(new Date(`${ma}T12:00:00`)).replace(/^./, (x) => x.toUpperCase());
  const sor4 = `<section class="bento-penz" aria-label="Gyors bevétel és kiadás">
      <div class="gyp-gombok">
        <button type="button" class="gyp-gomb gyp-be" data-gyors-penz="1"><span class="gyp-jel" aria-hidden="true">+</span>Bevétel</button>
        <button type="button" class="gyp-gomb gyp-ki" data-gyors-penz="-1"><span class="gyp-jel" aria-hidden="true">−</span>Kiadás</button>
      </div>
      ${hk.db ? `<button type="button" class="gyp-honap" data-kezdo-ugras="bevetel"><span>${escape(honapNev)} · kézi tételek</span>
        <span>${hk.be ? `<b class="gyp-plusz">+${ft.format(hk.be)}</b>` : ''}${hk.be && hk.ki ? ' · ' : ''}${hk.ki ? `<b class="gyp-minusz">−${ft.format(hk.ki)}</b>` : ''} Ft ›</span></button>` : ''}
    </section>`;
  const aam = aamMost();
  const aamSav = aam && aam.szint !== 'rendben' ? `<button type="button" class="aam-figyelo aam-${aam.szint}" data-kezdo-ugras="bevetel">
      <span class="aam-f-cim">${aam.szint === 'tullepve' ? 'AAM-határ átlépve' : aam.szint === 'varhatoan' ? 'AAM-határ: idén várhatóan átléped' : 'AAM-határ közel'}</span>
      <span class="aam-f-al">${escape(rovidM(aam.teny))} / ${escape(rovidM(aam.hatar))} (${Math.round(aam.szazalek)}%)${aam.maradek > 0 ? ` · még ${escape(rovidM(aam.maradek))} fér bele` : ''} ›</span></button>` : '';
  hol.innerHTML = `${hero}<div class="bento-sor bento-sor-egy">${sor2}</div>${aamSav}<div class="bento-sor">${sor3}</div>${sor4}`;
}

// Gyors bevétel / kiadás: az összeg az első mező (számbillentyűzet), egy koppintásos kategóriák, megnevezés és dátum.
// Ugyanoda kerül, ahová a Pénz fül „+ Bevétel / − Kiadás” gombja ment (kézi tételek: bevétel, profit, cél).
function gyorsPenzAblak(elojel0 = 1) {
  let elojel = elojel0 < 0 ? -1 : 1;
  const tars = tarsBeallitas();
  const hatter = document.createElement('div');
  hatter.className = 'parbeszed-hatter';
  hatter.innerHTML = `<form class="parbeszed munka-urlap gyors-penz" role="dialog" aria-modal="true" aria-labelledby="gyp-cim" autocomplete="off">
    <h2 id="gyp-cim"></h2>
    <div class="szegmens gyp-tipus" role="group" aria-label="Típus">
      <button type="button" data-gyp-elojel="1">+ Bevétel</button><button type="button" data-gyp-elojel="-1">− Kiadás</button></div>
    <label class="mezo gyp-osszeg"><span>Összeg (Ft)</span><input name="osszeg" ${FT_MEZO} required placeholder="0" enterkeyhint="done"></label>
    <div class="fk-chipek gyp-chipek" role="group" aria-label="Kategória"></div>
    <label class="mezo"><span>Megjegyzés (nem kötelező)</span><input name="nev" placeholder="Pl. Kiss Béla, csapcsere" enterkeyhint="done"></label>
    <div class="gyp-also">
      <label class="mezo"><span>Dátum</span><input name="datum" type="date" required value="${maISO()}"></label>
      ${tars ? `<label class="mezo"><span>Kié?</span><select name="kie">${[['kozos', 'Közös'], ['en', tars.sajatNev], ['tars', tars.tarsNev]]
        .map(([v, n]) => `<option value="${v}">${escape(n)}</option>`).join('')}</select></label>` : ''}
    </div>
    <div class="parbeszed-gombok">
      <button type="submit" class="gyp-mentes">Mentés</button>
      <button type="button" class="button gyp-ujabb">Mentés és újabb</button>
      <button type="button" class="button mu-megse">Mégse</button>
    </div>
  </form>`;
  const urlap = hatter.querySelector('form');
  let kategoria = '';
  const rajzol = () => {
    urlap.classList.toggle('kiadas', elojel < 0);
    urlap.querySelector('#gyp-cim').textContent = elojel < 0 ? 'Gyors kiadás' : 'Gyors bevétel';
    for (const g of urlap.querySelectorAll('[data-gyp-elojel]')) g.setAttribute('aria-pressed', String(Number(g.dataset.gypElojel) === elojel));
    const lista = GYORS_KATEGORIAK[elojel < 0 ? 'kiadas' : 'bevetel'];
    if (!lista.includes(kategoria)) kategoria = '';
    urlap.querySelector('.gyp-chipek').innerHTML = lista.map((k) => `<button type="button" data-gyp-kat="${escape(k)}" aria-pressed="${k === kategoria}">${escape(k)}</button>`).join('');
  };
  const zar = () => { hatter.remove(); document.removeEventListener('keydown', esc); };
  const esc = (ev) => { if (ev.key === 'Escape') zar(); };
  const mentes = (ujabb) => {
    const t = gyorsTetel({ osszeg: urlap.elements.osszeg.value, elojel, nev: urlap.elements.nev.value, kategoria,
      datum: urlap.elements.datum.value, kie: urlap.elements.kie?.value }, `b${Date.now().toString(36)}`);
    if (!t) { urlap.elements.osszeg.setCustomValidity('Adj meg összeget.'); urlap.elements.osszeg.reportValidity(); return; }
    allapot.bevetelek = [...allapot.bevetelek, t];
    ment(BEVETEL_KULCS, allapot.bevetelek);
    megjelenitAjanlatok();
    if (kezdoLathato()) megjelenitKezdolap();
    uzenetToast(`${t.osszeg < 0 ? 'Kiadás' : 'Bevétel'} rögzítve: ${t.osszeg < 0 ? '−' : '+'}${penz(Math.abs(t.osszeg))}`);
    if (!ujabb) { zar(); return; }
    urlap.elements.osszeg.value = '';
    urlap.elements.nev.value = '';
    kategoria = '';
    rajzol();
    urlap.elements.osszeg.focus();
  };
  hatter.addEventListener('click', (ev) => {
    if (ev.target === hatter || ev.target.closest('.mu-megse')) { zar(); return; }
    const e = ev.target.closest('[data-gyp-elojel]');
    if (e) { elojel = Number(e.dataset.gypElojel); rajzol(); urlap.elements.osszeg.focus(); return; }
    const k = ev.target.closest('[data-gyp-kat]');
    if (k) { kategoria = kategoria === k.dataset.gypKat ? '' : k.dataset.gypKat; rajzol(); return; }
    if (ev.target.closest('.gyp-ujabb')) mentes(true);
  });
  urlap.addEventListener('submit', (ev) => { ev.preventDefault(); mentes(false); });
  urlap.addEventListener('input', (ev) => ev.target.setCustomValidity?.(''));
  document.addEventListener('keydown', esc);
  rajzol();
  document.body.append(hatter);
  urlap.elements.osszeg.focus();
}
document.addEventListener('click', (ev) => {
  const g = ev.target.closest('[data-gyors-penz]');
  if (g) gyorsPenzAblak(Number(g.dataset.gyorsPenz));
});


// Az anyag beszerzésének jelölése (r.anyagBeszerezve) kikerült a felületről; a mező a régi mentésekben megmarad.


// „Naptárban”: a Naptár fülre vált, és ott kijelöli a napot.
function kezdoNaptarNap(nap) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nap)) return;
  naptarNezetAllapot = { ev: +nap.slice(0, 4), ho: +nap.slice(5, 7), valasztott: nap };
  nezetValtas('naptar');
}

// Kereső a Kezdőlapon: ajánlatok és feladatok egyszerre.
function kezdoKereses() {
  const mezo = $('kezdo-kereses');
  const hol = $('kezdo-talalatok');
  const szoveg = mezo.value;
  if (szoveg.trim().length < 2) { hol.hidden = true; hol.innerHTML = ''; return; }
  const t = globalKereses(allapot.ajanlatok, feladatok(), szoveg);
  hol.hidden = false;
  hol.innerHTML = t.length ? t.map((x) => {
    if (x.tipus === 'feladat') {
      const f = x.elem;
      return `<li class="kezdo-elem"><button type="button" class="kezdo-sor" data-feladat-szerk="${f.id}"><span class="kezdo-szoveg"><b>${escape(f.nev)}</b>
        <span class="muted">${escape(datumRovid(f.datum))}${f.ido ? ` ${escape(f.ido)}` : ''}${f.kesz ? ' · kész' : ''}${f.megjegyzes ? ` · ${escape(f.megjegyzes)}` : ''}</span></span></button><span class="kezdo-talalat-tipus">Feladat</span></li>`;
    }
    const r = x.elem;
    return `<li class="kezdo-elem kapcsolattal"><button type="button" class="kezdo-sor" data-adatlap="${r.id}"><span class="kezdo-szoveg"><b>${escape(ajanlatCimke(r))}</b>
      <span class="muted">${[r.cim, allapotAdat(r.allapot).nev].filter(Boolean).map(escape).join(' · ')}</span></span></button>${kapcsolatGombok(r.id)}</li>`;
  }).join('') : '<li class="ures muted">Nincs találat.</li>';
}

// Gyors feladat egy sorból: gépelés közben előnézet, Enterre felvétel.
function napCimke(iso) {
  const ma = maISO();
  const kul = Math.round((new Date(`${iso}T12:00:00`) - new Date(`${ma}T12:00:00`)) / 86400000);
  const d = new Date(`${iso}T12:00:00`);
  const het = new Intl.DateTimeFormat('hu-HU', { weekday: 'long' }).format(d);
  if (kul === 0) return 'ma';
  if (kul === 1) return `holnap, ${het}`;
  if (kul === 2) return `holnapután, ${het}`;
  return `${new Intl.DateTimeFormat('hu-HU', { month: 'short', day: 'numeric' }).format(d)}, ${het}`;
}
// „Ma / Holnap” chip: ha a szövegben nincs nap, ez dönti el a dátumot (alapból holnap, megjegyzi).
const GYORS_NAP_KULCS = 'arajanlat.gyors-nap';
function gyorsNapValasztas() {
  try { return localStorage.getItem(GYORS_NAP_KULCS) === 'ma' ? 'ma' : 'holnap'; } catch { return 'holnap'; }
}
function holnapISO() {
  const d = new Date(`${maISO()}T12:00:00`); d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function gyorsErtelmez(v) {
  const ma = maISO(); const holnap = holnapISO();
  const f = gyorsFeladat(v, ma);
  const vanNap = f.datum !== ma || gyorsFeladat(v, holnap).datum !== holnap || /(^|\s)ma[,.;!]?(\s|$)/i.test(v);
  if (!vanNap && gyorsNapValasztas() === 'holnap') f.datum = holnap;
  return f;
}
function gyorsNapGombok() {
  const nap = gyorsNapValasztas();
  document.querySelectorAll('[data-gyors-nap]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.gyorsNap === nap)));
}
function gyorsElonezet() {
  const v = $('gyors-feladat-mezo').value.trim();
  const hol = $('gyors-elonezet');
  if (!v) { hol.innerHTML = ''; return; }
  const f = gyorsErtelmez(v);
  hol.innerHTML = `<b>${escape(napCimke(f.datum))}${f.ido ? ` ${escape(f.ido)}` : ''}</b> · ${escape(f.nev || '(adj nevet a feladatnak)')}${f.bevetel !== '' ? ` · <span class="feladat-bevetel">+${escape(penz(f.bevetel))}</span>` : ''}`;
}
function gyorsFelvetel(ev) {
  ev.preventDefault();
  const mezo = $('gyors-feladat-mezo');
  const v = mezo.value.trim();
  if (!v) { feladatAblak(); return; }
  const g = gyorsErtelmez(v);
  if (!g.nev) { mezo.focus(); return; }
  const uj = { id: `f${ujAzonosito()}`, nev: g.nev, datum: g.datum, ido: g.ido, megjegyzes: '', kesz: false, bevetel: g.bevetel, kie: 'kozos' };
  feladatokMentese([...feladatok(), uj]);
  mezo.value = '';
  const kesobbi = g.datum > holnapISO();
  feladatFrissites();
  $('gyors-elonezet').innerHTML = `Felvéve: <b>${escape(napCimke(g.datum))}${g.ido ? ` ${escape(g.ido)}` : ''}</b> · ${escape(g.nev)}${kesobbi ? ' – a Naptárban látod' : ''} · <button type="button" class="link-gomb" data-feladat-szerk="${uj.id}">Módosítás</button>`;
  feladatGoogle(uj).then((hiba) => { if (hiba) kerdes({ cim: 'Google Naptár', szoveg: hiba, gombok: [{ felirat: 'Rendben', ertek: 'ok', stilus: 'fo' }] }); feladatFrissites(); });
}

// Állapot beállítása egy koppintással (Kezdőlap: Kész / Elfogadta / Nem).
function ajanlatAllapotAllit(id, uj) {
  const r = allapot.ajanlatok.find((x) => x.id === id);
  if (!r) return;
  r.allapot = uj;
  r.allapotValtozas = mostISO();
  r.modositva = mostISO();
  ajanlatokMentese();
  megjelenitAjanlatAllapot();
  megjelenitAjanlatok();
  megjelenitKezdolap();
}

function kezdolapEsemenyek() {
  $('kezdo-kereses').addEventListener('input', kezdoKereses);
  // keresés a fejléc nagyítójával: megjelenik a mező; üresen, máshova koppintva újra elrejtőzik
  const keresesMutat = (be) => {
    $('kezdo-kereses-doboz').hidden = !be;
    $('kereses-gomb').setAttribute('aria-expanded', String(be));
    if (be) $('kezdo-kereses').focus();
    else { $('kezdo-kereses').value = ''; kezdoKereses(); }
  };
  $('kereses-gomb').addEventListener('click', () => {
    if (document.querySelector('.felso').dataset.nezet === 'ajanlatok') { ajanlatKeresesMutat(!allapot.ajanlatKeresoNyitva); return; }
    keresesMutat($('kezdo-kereses-doboz').hidden);
  });
  $('kezdo-kereses').addEventListener('blur', () => setTimeout(() => {
    if (!$('kezdo-kereses').value.trim() && !$('kezdo-kereses-doboz').contains(document.activeElement)) keresesMutat(false);
  }, 150));
  // új feladat a „+” gombbal: a gyors mező csak ilyenkor látszik
  $('gyors-nyit').addEventListener('click', () => {
    const f = $('gyors-feladat');
    f.hidden = !f.hidden;
    $('gyors-nyit').setAttribute('aria-expanded', String(!f.hidden));
    if (!f.hidden) $('gyors-feladat-mezo').focus();
    else { $('gyors-feladat-mezo').value = ''; $('gyors-elonezet').innerHTML = ''; }
  });
  $('gyors-feladat-mezo').addEventListener('input', gyorsElonezet);
  gyorsNapGombok();
  document.querySelectorAll('[data-gyors-nap]').forEach((b) => b.addEventListener('click', () => {
    try { localStorage.setItem(GYORS_NAP_KULCS, b.dataset.gyorsNap); } catch { /* privát mód */ }
    gyorsNapGombok(); gyorsElonezet(); $('gyors-feladat-mezo').focus();
  }));
  // Kezdőlap: a fejléc átlátszó, görgetéskor kap hátteret (ne fedje egymást a cím és a kártyák)
  const fejGorget = () => document.querySelector('.felso')?.classList.toggle('gorgetve', window.scrollY > 4);
  window.addEventListener('scroll', fejGorget, { passive: true }); fejGorget();
  $('gyors-feladat').addEventListener('submit', gyorsFelvetel);
  const kezdoKattintas = (ev) => {
    if (ev.target.closest('[data-bento-fuggo]')) { nezetValtas('ajanlatok'); return; } // a „Lépni kell” szakasz van legfelül
    const fr = ev.target.closest('[data-figyelj-rejt]');
    if (fr) { (allapot.figyeljRejtve ??= new Set()).add(fr.dataset.figyeljRejt); kezdoAttekintes(maISO()); return; }
    const kn = ev.target.closest('[data-km-naptar]');
    if (kn) { kezdoNaptarNap(kn.dataset.kmNaptar); return; }
    const mo = ev.target.closest('[data-mozgas-osszes]');
    if (mo) { mozgasOsszesAblak(mo.dataset.mozgasOsszes); return; }
    if (ev.target.closest('[data-varhato-reszlet]')) { varhatoReszletAblak(); return; }
    if (ev.target.closest('[data-kezdo-mind]')) { allapot.kezdoMind = !allapot.kezdoMind; megjelenitKezdolap(); return; }
    if (ev.target.closest('[data-kezdo-lejart]')) { allapot.kezdoLejart = !allapot.kezdoLejart; megjelenitKezdolap(); return; }
    const lz = ev.target.closest('[data-lezar-kesz]');
    if (lz) { ajanlatAllapotAllit(lz.dataset.lezarKesz, 'kesz'); return; }
    const d = ev.target.closest('[data-dontes]');
    if (d) { ajanlatAllapotAllit(d.dataset.dontes, d.dataset.allapot); return; }
    if (ev.target.closest('[data-gsz-csatlakozas]')) { allapot.gszHiba = ''; (vanToken() ? gnaptarAutoSzinkron() : gnaptarCsatlakozas()); return; }
    // a legközelebbi gomb dönt; a gombon kívül a kártya maga (pl. a hónap kártyája → Bevétel)
    const u = ev.target.closest('button, a, input, select, textarea, label, [data-kezdo-ugras]');
    if (u?.dataset.kezdoUgras) nezetValtas(u.dataset.kezdoUgras);
  };
  $('nezet-kezdolap').addEventListener('click', kezdoKattintas);
  $('nezet-naptar').addEventListener('click', kezdoKattintas); // a Teendők kártya a Naptár fülön van
}

// ---- Közös könyv a társsal (saját Cloudflare Worker + D1; worker/kozos-konyv.js) ----
// A társ a saját kódjával csak a közös részt látja (ezt a szerver ellenőrzi): a közösnek jelölt munkák rövid
// megnevezése, munkadíja és az ő része, és a közösen beírt bevételek / kiadások / átadások. Minden más ezen az eszközön marad.

const kozosBeallitas = () => betoltMentett(KOZOS_KULCS);
const kozosKonyv = () => betoltMentett(KOZOS_KONYV_KULCS);

async function kozosApi(modszer, ut, adat = null, b = kozosBeallitas()) {
  if (!b?.url || !b?.kod) throw new Error('A közös könyv nincs beállítva.');
  let v;
  try {
    v = await fetch(`${b.url}${ut}`, { method: modszer, headers: { Authorization: `Bearer ${b.kod}`, ...(adat ? { 'Content-Type': 'application/json' } : {}) }, body: adat ? JSON.stringify(adat) : undefined });
  } catch { throw new Error('Nem érhető el a közös szerver (nincs internet?).'); }
  let j = null;
  try { j = await v.json(); } catch { /* nem JSON */ }
  if (!v.ok) throw new Error(j?.hiba || `A közös szerver hibát jelzett (${v.status}).`);
  if (j?.munkak) ment(KOZOS_KONYV_KULCS, j);
  return j;
}

let kozosIdozito = null;
function kozosFeltoltesUtemez() {
  if (kozosBeallitas()?.szerep !== 'en') return;
  clearTimeout(kozosIdozito);
  kozosIdozito = setTimeout(() => kozosFeltoltes().catch(() => {}), 1500);
}
// A tulajdonos feltölti a közös munkák listáját – csak ha változott (vagy kérésre).
async function kozosFeltoltes(eroltetett = false) {
  if (kozosBeallitas()?.szerep !== 'en') return false;
  const adat = feltoltesAdat(allapot.ajanlatok, tarsBeallitas(), maISO());
  const kulcs = JSON.stringify(adat);
  let utolsoFel = null;
  try { utolsoFel = localStorage.getItem(KOZOS_FEL_KULCS); } catch { /* privát mód */ }
  if (!eroltetett && utolsoFel === kulcs) return false;
  await kozosApi('PUT', '/munkak', adat);
  try { localStorage.setItem(KOZOS_FEL_KULCS, kulcs); } catch { /* nem kötelező */ }
  if (!$('nezet-kozos').hidden) megjelenitKozos(false);
  return true;
}

function kozosInit() {
  const b = kozosBeallitas();
  document.body.classList.toggle('tars-mod', b?.szerep === 'tars');
  // meghívó link: ?kozos=<a szerver címe> – a beállítás a címmel kitöltve nyílik (a kódot a társ külön kapja)
  const q = new URLSearchParams(location.search).get('kozos');
  if (q) {
    history.replaceState(null, '', location.pathname + location.hash);
    if (!b?.kod) { kozosBeallitasAblak(q, true); return; }
  }
  if (b?.szerep === 'tars') nezetValtas('kozos');
  else kozosFeltoltesUtemez();
}

function kozosBeallitasAblak(url0 = '', meghivo = false) {
  const b = kozosBeallitas() ?? {};
  szerkesztoAblak({
    cim: meghivo ? 'Közös könyv – belépés' : 'Közös könyv a társsal',
    leiras: meghivo
      ? 'Add meg a belépőkódot, amit a társadtól kaptál. Ezután az app csak a közös munkákat és a közös bevételeket / kiadásokat mutatja.'
      : 'A közös szerver (Cloudflare Worker) címe és a belépőkód. A te kódoddal mindent látsz; a társ a saját kódjával csak a közös részt. Csak ezen az eszközön tárolódik.',
    torzs: `<label class="mezo"><span>Szerver címe</span><input name="url" type="url" inputmode="url" required placeholder="https://kozos-konyv.….workers.dev" value="${escape(url0 || b.url || '')}"></label>
      <label class="mezo"><span>Belépőkód</span><input name="kod" type="password" required autocomplete="off" value="${escape(meghivo ? '' : b.kod || '')}"></label>
      ${b.kod && !meghivo ? '<label class="check"><input type="checkbox" name="kilep"><span>Kijelentkezés (a kód törlése erről az eszközről)</span></label>' : ''}`,
    mentes: (urlap) => {
      if (urlap.elements.kilep?.checked) { kozosKilepes(); return true; }
      const url = urlap.elements.url.value.trim().replace(/\/+$/, '');
      if (!/^https:\/\//.test(url)) { urlap.elements.url.setCustomValidity('https:// kezdetű cím kell.'); urlap.elements.url.reportValidity(); return false; }
      const uj = { url, kod: urlap.elements.kod.value.trim() };
      setTimeout(async () => {
        try {
          const j = await kozosApi('GET', '/', null, uj);
          ment(KOZOS_KULCS, { ...uj, szerep: j.szerep });
          try { localStorage.removeItem(KOZOS_FEL_KULCS); } catch { /* nem kötelező */ }
          document.body.classList.toggle('tars-mod', j.szerep === 'tars');
          if (j.szerep === 'en') await kozosFeltoltes(true).catch(() => {});
          nezetValtas('kozos');
        } catch (err) {
          await kerdes({ cim: 'Nem sikerült a belépés', szoveg: err.message, gombok: [{ felirat: 'Rendben', ertek: 'ok', stilus: 'fo' }] });
          kozosBeallitasAblak(url, meghivo);
        }
      }, 0);
      return true;
    },
  });
}

function kozosKilepes() {
  for (const k of [KOZOS_KULCS, KOZOS_KONYV_KULCS, KOZOS_FEL_KULCS]) { try { localStorage.removeItem(k); } catch { /* nem kötelező */ } }
  document.body.classList.remove('tars-mod');
  setTimeout(() => nezetValtas('kezdolap'), 0);
}

// A közös könyv oldala: elszámolás (ki ad kinek), a közös profit és a részek, a munkák és a tételek.
function megjelenitKozos(letolt = true) {
  const hol = $('kozos-tartalom');
  const b = kozosBeallitas();
  if (!b?.szerep) {
    hol.innerHTML = `<section class="kartya kozos-ures"><h3>Közös könyv a társsal</h3>
      <p class="muted">Egy közös felület, ahol a társad is látja a közös munkák munkadíját és a saját részét, és ő is beírhatja a közös bevételeket, kiadásokat. Minden más (ügyfelek, anyag, árak, a többi munkád) csak nálad marad – ezt a szerver ellenőrzi.</p>
      <p class="muted">Kell hozzá egy saját, ingyenes közös szerver (Cloudflare Worker): a címét és a belépőkódodat a Beállításnál adod meg. A társ a meghívó linkkel és a saját kódjával lép be.${tarsBeallitas() ? '' : ' Előbb állítsd be a társat (Beállítások → Társ / profitmegosztás).'}</p>
      <button type="button" class="button kicsi" data-kozos-beallit>Beállítás</button></section>`;
    return;
  }
  const k = kozosKonyv();
  const en = b.szerep === 'en';
  const nevEn = k?.enNev || 'Én'; const nevTars = k?.tarsNev || 'Társ';
  const enNevem = en ? nevEn : nevTars;
  const ev = maISO().slice(0, 4);
  const a = k ? kozosAllas(k, ev) : null;
  const e = a?.egyenleg ?? 0;
  const elsz = !a ? 'Betöltés…' : Math.abs(e) < 1 ? 'Kvittek vagytok' : `${escape(e > 0 ? nevEn : nevTars)} → ${escape(e > 0 ? nevTars : nevEn)}: <b>${penz(Math.abs(e))}</b>`;
  const tipusNev = { bevetel: 'bevétel', kiadas: 'kiadás', atadas: 'átadás' };
  const munkaNev = new Map((k?.munkak ?? []).map((m) => [m.id, m.nev]));
  const tetelSor = (x) => {
    const sajat = en || x.szerzo === 'tars';
    const ki = x.szerzo === 'tars' ? nevTars : nevEn;
    const jel = x.tipus === 'bevetel' ? '+' : x.tipus === 'kiadas' ? '−' : '';
    const al = [mozgasDatum(x.datum), x.tipus === 'atadas' ? `${ki} → ${x.szerzo === 'tars' ? nevEn : nevTars}` : `${tipusNev[x.tipus]} · ${ki}`, x.munkaId && munkaNev.get(x.munkaId)].filter(Boolean).map(escape).join(' · ');
    return `<li><button type="button" class="mozgas-sor"${sajat ? ` data-kozos-tetel="${escape(x.id)}"` : ' disabled'}>
      <span class="mozgas-ikon ${x.tipus === 'bevetel' ? 'be' : x.tipus === 'kiadas' ? 'ki' : ''}">${x.tipus === 'atadas' ? '⇄' : x.tipus === 'bevetel' ? '↑' : '↓'}</span>
      <span class="mozgas-szoveg"><b>${escape(x.nev)}</b><span class="muted">${al}</span></span>
      <b class="mozgas-osszeg ${x.tipus === 'bevetel' ? 'be' : ''}">${jel}${penz(x.osszeg)}</b></button></li>`;
  };
  const munkaSor = (m) => `<li class="kozos-munka"><span class="mozgas-szoveg"><b>${escape(m.nev)}</b>
      <span class="muted">${m.datum ? escape(mozgasDatum(m.datum)) : 'nincs időpont'} · ${m.kesz ? 'kész' : 'várható'}</span></span>
      <span class="kozos-munka-szam"><b>${penz(m.munkadij)}</b><span class="muted">${escape(en ? nevTars : 'a te részed')}: ${penz(m.tarsResz)}</span></span></li>`;
  hol.innerHTML = `
    <section class="kartya kozos-elszamolas">
      <h3>Elszámolás</h3>
      <p class="kozos-egyenleg">${elsz}</p>
      ${a && Math.abs(e) >= 1 ? `<p class="muted">ennyit kell még átadni (a kész munkák és a közös tételek alapján)</p>` : ''}
    </section>
    ${a ? `<section class="kartya kozos-profit">
      <div class="honap-sor nagy"><span>Közös profit · ${escape(ev)}</span><b>${penz(a.profit)}</b></div>
      <div class="honap-sor"><span>${escape(nevEn)} része</span><b>${penz(a.en)}</b></div>
      <div class="honap-sor"><span>${escape(nevTars)} része</span><b>${penz(a.tars)}</b></div>
      ${a.varhatoEn + a.varhatoTars ? `<div class="honap-sor"><span>várható még</span><b>${penz(a.varhatoEn + a.varhatoTars)} <span class="muted">(${escape(nevTars)}: ${penz(a.varhatoTars)})</span></b></div>` : ''}
    </section>` : ''}
    <div class="kozos-gombok">
      <button type="button" class="kicsi" data-kozos-uj="bevetel">+ Bevétel</button>
      <button type="button" class="kicsi button" data-kozos-uj="kiadas">− Kiadás</button>
      <button type="button" class="kicsi button" data-kozos-uj="atadas">⇄ Átadás</button>
    </div>
    ${allapot.kozosHiba ? `<p class="warn">${escape(allapot.kozosHiba)}</p>` : ''}
    <section class="kartya"><div class="mozgas-fej"><h3>Közös tételek</h3></div>
      ${k?.tetelek?.length ? `<ul class="mozgas-lista">${k.tetelek.map(tetelSor).join('')}</ul>` : '<p class="muted mozgas-ures">Még nincs beírt közös bevétel, kiadás vagy átadás.</p>'}
      <p class="megj">A bevétel és a kiadás közös: ${escape(nevTars)} része ${escape(String(k?.tarsSzazalek ?? 0))}%. Az „átadás” a kettőtök közti pénzátadás. ${en ? 'A tételeket te mind módosíthatod.' : 'Csak a saját beírásaidat módosíthatod.'}</p></section>
    <section class="kartya"><div class="mozgas-fej"><h3>Közös munkák</h3>${k ? `<span class="muted">${k.munkak.length} db</span>` : ''}</div>
      ${k?.munkak?.length ? `<ul class="mozgas-lista">${k.munkak.map(munkaSor).join('')}</ul>` : `<p class="muted mozgas-ures">${en ? 'Még nincs közösnek jelölt munka. Az ügyfél adatlapján a „Közös munka” kapcsolóval jelölheted.' : 'Még nincs közös munka.'}</p>`}
      ${en ? '<p class="megj">A társ ebből csak a rövid megnevezést, a dátumot, a munkadíjat és a saját részét látja.</p>' : ''}</section>
    <div class="adatlap-lab">
      ${en ? '<button type="button" class="link-gomb" data-kozos-meghivo>Meghívó a társnak</button>' : `<span class="muted">Belépve: ${escape(enNevem)}</span>`}
      <button type="button" class="link-gomb" data-kozos-beallit>${en ? 'Beállítás' : 'Kijelentkezés'}</button>
    </div>`;
  if (letolt) {
    (async () => {
      try { if (en) await kozosFeltoltes(); await kozosApi('GET', '/'); allapot.kozosHiba = ''; }
      catch (err) { allapot.kozosHiba = `${err.message} – a legutóbb letöltött állapot látszik.`; if (err.message.includes('belépőkód')) allapot.kozosHiba = err.message; }
      if (!$('nezet-kozos').hidden) megjelenitKozos(false);
    })();
  }
}

function kozosTetelAblak(id = null, tipus0 = 'kiadas') {
  const k = kozosKonyv();
  const x = id ? k?.tetelek?.find((t) => t.id === id) : null;
  if (id && !x) return;
  const t = x ?? { tipus: tipus0, datum: maISO(), nev: '', osszeg: '', munkaId: '' };
  const en = kozosBeallitas()?.szerep === 'en';
  const masik = en ? (k?.tarsNev || 'a társ') : (k?.enNev || 'a társ');
  szerkesztoAblak({
    cim: x ? 'Közös tétel' : { bevetel: 'Közös bevétel', kiadas: 'Közös kiadás', atadas: 'Átadás' }[t.tipus],
    leiras: t.tipus === 'atadas' ? `Pénz, amit te adtál át ${masik} részére (elszámolás). A profitot nem változtatja.` : 'Közös tétel: a megosztás arányában mindkettőtök részét érinti. Ha te fizetted / te kaptad, az elszámolásban ez is látszik.',
    torzs: `<div class="harmas">
        <label class="mezo"><span>Típus</span><select name="tipus">${[['bevetel', 'Bevétel (+)'], ['kiadas', 'Kiadás (−)'], ['atadas', `Átadás: ${masik} kapta`]].map(([v, n]) => `<option value="${v}"${v === t.tipus ? ' selected' : ''}>${escape(n)}</option>`).join('')}</select></label>
        <label class="mezo"><span>Dátum</span><input name="datum" type="date" required value="${escape(t.datum)}"></label>
        <label class="mezo"><span>Összeg (Ft)</span><input name="osszeg" ${FT_MEZO} required value="${escape(ezres(t.osszeg))}"></label></div>
      <label class="mezo"><span>Megnevezés</span><input name="nev" required maxlength="80" placeholder="Pl. benzin, csapcsere készpénzzel" value="${escape(t.nev)}"></label>
      ${k?.munkak?.length ? `<label class="mezo"><span>Melyik munkához? (nem kötelező)</span><select name="munkaId"><option value="">–</option>${k.munkak.map((m) => `<option value="${escape(m.id)}"${m.id === t.munkaId ? ' selected' : ''}>${escape(m.nev)}</option>`).join('')}</select></label>` : ''}`,
    torles: x ? { felirat: 'Törlés', kerdes: `Törlöd: ${x.nev} (${penz(x.osszeg)})?`, vegrehajt: () => kozosMuvelet('DELETE', `/tetelek/${encodeURIComponent(x.id)}`) } : null,
    mentes: (urlap) => {
      const adat = { tipus: urlap.elements.tipus.value, datum: urlap.elements.datum.value, nev: urlap.elements.nev.value.trim(), osszeg: Math.round(Math.abs(ftSzam(urlap.elements.osszeg.value)) || 0), munkaId: urlap.elements.munkaId?.value || '' };
      if (!adat.osszeg) { urlap.elements.osszeg.setCustomValidity('Adj meg egy összeget.'); urlap.elements.osszeg.reportValidity(); return false; }
      kozosMuvelet(x ? 'PUT' : 'POST', x ? `/tetelek/${encodeURIComponent(x.id)}` : '/tetelek', adat);
      return true;
    },
  });
}

async function kozosMuvelet(modszer, ut, adat = null) {
  try { await kozosApi(modszer, ut, adat); allapot.kozosHiba = ''; }
  catch (err) { await kerdes({ cim: 'Nem sikerült', szoveg: err.message, gombok: [{ felirat: 'Rendben', ertek: 'ok', stilus: 'fo' }] }); }
  if (!$('nezet-kozos').hidden) megjelenitKozos(false);
}

async function kozosMeghivo() {
  const b = kozosBeallitas();
  const link = `${location.origin}${location.pathname}?kozos=${encodeURIComponent(b.url)}`;
  const szoveg = `Közös könyv – nyisd meg ezt a linket: ${link}\nHa a kezdőképernyőre tett appból lépsz be: Pénz → Közös → Beállítás, a szerver címe: ${b.url}\nA belépőkódot külön küldöm.`;
  const v = await kerdes({
    cim: 'Meghívó a társnak',
    szoveg: `Küldd el neki a linket. A belépőkódot (amit a Workerben KOZOS_TARS_KOD néven adtál meg) külön üzenetben vagy szóban add meg – a linkben nincs benne.\n\n${szoveg}`,
    gombok: [...(navigator.share ? [{ felirat: 'Megosztás', ertek: 'megoszt', stilus: 'fo' }] : []), { felirat: 'Másolás', ertek: 'masol', stilus: navigator.share ? 'masodlagos-gomb' : 'fo' }, { felirat: 'Bezárás', ertek: 'mégse', stilus: 'masodlagos' }],
  });
  if (v === 'megoszt') navigator.share({ title: 'Közös könyv', text: szoveg }).catch(() => {});
  else if (v === 'masol') navigator.clipboard?.writeText(szoveg).catch(() => {});
}

function kozosEsemenyek() {
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-kozos-beallit]')) {
      if (kozosBeallitas()?.szerep === 'tars') {
        kerdes({ cim: 'Kijelentkezés', szoveg: 'Törlöd a belépőkódot erről az eszközről? Újra belépni a kóddal lehet.', gombok: [{ felirat: 'Kijelentkezés', ertek: 'igen', stilus: 'veszelyes' }, { felirat: 'Vissza', ertek: 'nem', stilus: 'masodlagos' }] })
          .then((v) => { if (v === 'igen') { kozosKilepes(); setTimeout(() => kozosBeallitasAblak('', true), 50); } });
      } else kozosBeallitasAblak();
      return;
    }
    if (ev.target.closest('[data-kozos-meghivo]')) { kozosMeghivo(); return; }
    const u = ev.target.closest('[data-kozos-uj]');
    if (u) { kozosTetelAblak(null, u.dataset.kozosUj); return; }
    const t = ev.target.closest('[data-kozos-tetel]');
    if (t) kozosTetelAblak(t.dataset.kozosTetel);
  });
  // az adatlapon: közös munka kapcsoló és a rövid megnevezés
  document.addEventListener('change', (ev) => {
    const el = ev.target.closest('[data-kozos-be], [data-kozos-nev]');
    if (!el) return;
    const sav = el.closest('.kozos-sav');
    const r = allapot.ajanlatok.find((x) => x.id === sav?.dataset.id);
    if (!r) return;
    const be = sav.querySelector('[data-kozos-be]').checked;
    const nev = sav.querySelector('[data-kozos-nev]').value.trim();
    r.kozos = { be, nev };
    sav.querySelector('.kozos-nev-mezo').hidden = !be;
    ajanlatokMentese();
  });
}

// ---- Pénz áttekintés (a mintaterv szerint): 3 csempe (Zsebben, Kintlévőség, Várható), havi előrejelzés, elosztás ----
// Csak megjelenítés: a számok a bevetelOsszesites és a tartozasOsszesites eredményei.
const HO_ROVID = ['Jan', 'Feb', 'Már', 'Ápr', 'Máj', 'Jún', 'Júl', 'Aug', 'Szep', 'Okt', 'Nov', 'Dec'];
const penzRovid = (x) => {
  const v = Math.round(Number(x) || 0); const a = Math.abs(v);
  const sz = a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '').replace('.', ',')}M` : a >= 1e3 ? `${Math.round(a / 1e3)}e` : String(a);
  return `${v < 0 ? '−' : ''}${sz} Ft`;
};
const PENZ_IKON = {
  zseb: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="15" height="10" rx="2"/><path d="M6 4h14a1 1 0 0 1 1 1v9"/><circle cx="10.5" cy="12" r="2.2"/></svg>',
  kint: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5"/><path d="M14 3v5h5M14 3l5 5v3"/><path d="M8.5 11h5M8.5 15h3"/><circle cx="17.5" cy="17.5" r="3.5"/><path d="M17.5 16v1.7l1.1.8"/></svg>',
  varhato: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
};

function penzAttekintes(b, profilok = '') {
  const hol = $('penz-attekintes');
  if (!hol) return;
  const tars = tarsBeallitas();
  const nezet = profilNezet();
  const ma = maISO();
  // a saját rész: társ nélkül a profit, társsal a választott fél része (alapból a sajátod)
  const sajat = (h) => (nezet === 'tars' ? h.tars : tars ? h.en : h.profit);
  const sajatVarhato = (h) => (nezet === 'tars' ? h.varhatoTars : tars ? h.varhatoEn : h.varhatoProfit);
  const kiNeve = nezet === 'tars' ? tars?.tarsNev : tars?.sajatNev;
  const mind = bevetelOsszesites(allapot.ajanlatok, allapot.bevetelek, 'mind', ma, tars);
  const t = tartozasOsszesites(tartozasok(), ma);
  const kintDb = t.nyitott.filter((x) => x.irany === 'nekem').length;
  // a Várható a választott időszakra szól (hónap / év / összes): ami ebben az időszakban teljesül még
  const ip = allapot.penzIdoszak ?? ma.slice(0, 7);
  const varhatoAl = ip === 'mind' ? 'Folyamatban' : ip.length === 7
    ? (ip === ma.slice(0, 7) ? 'E hónapban' : `${ip.slice(0, 4) !== ma.slice(0, 4) ? `${ip.slice(0, 4)}. ` : ''}${HO_ROVID[Number(ip.slice(5, 7)) - 1]}.`)
    : ip === ma.slice(0, 4) ? 'Idén' : `${ip}. évben`;
  // a társ része (pl. Szima) lila kiemeléssel a csempe alján – a saját és a közös nézetben
  const tarsAl = (v) => (tars && nezet !== 'tars' && v > 0 ? `<span class="pa-al pa-tars-al">${escape(tars.tarsNev)}: ${escape(penzRovid(v))}</span>` : '');
  const csempe = (osztaly, ikonSvg, cim, ertek, al, attr = '', extra = '') => `<${attr ? 'button type="button"' : 'div'} class="pa-csempe ${osztaly}"${attr}>
      <span class="pa-ikon">${ikonSvg}</span><span class="pa-cim">${escape(cim)}</span>
      <b class="pa-ertek">${escape(penzRovid(ertek))}</b><span class="pa-al">${escape(al)}</span>${extra}</${attr ? 'button' : 'div'}>`;
  const csempek = `<div class="pa-csempek">
    ${csempe('pa-zseb', PENZ_IKON.zseb, 'Zsebben', sajat(b), nezet !== 'tars' && b.szef > 0 ? `anyag ${penzRovid(b.szef)}` : tars ? `${kiNeve} része` : 'Teljesült', '', tarsAl(b.tars))}
    ${csempe('pa-kint', PENZ_IKON.kint, 'Kintlévőség', t.nekemTartoznak, kintDb ? `Tartozás · ${kintDb} db` : 'Tartozás', ` data-penz-ugras="tartozasok" aria-label="Kintlévőség: ${penz(t.nekemTartoznak)} – Tartozások megnyitása"`)}
    ${csempe('pa-varhato', PENZ_IKON.varhato, 'Várható', sajatVarhato(b), varhatoAl, ` data-penz-ugras="elfogadva" aria-label="Várható ${escape(varhatoAl)}: ${penz(sajatVarhato(b))} – elfogadott ajánlatok"`, tarsAl(b.varhatoTars))}
  </div>`;

  // Havi előrejelzés: az előző két hónap, ez a hónap és a következő (tény: teljesült, terv: várható)
  const bm = mind;
  const hoMap = new Map(bm.honapok.map((h) => [h.honap, h]));
  const [ev0, ho0] = ma.slice(0, 7).split('-').map(Number);
  const honapok = [-2, -1, 0, 1].map((d) => {
    const dt = new Date(Date.UTC(ev0, ho0 - 1 + d, 1));
    const kulcs = dt.toISOString().slice(0, 7);
    const h = hoMap.get(kulcs);
    return { kulcs, d, nev: HO_ROVID[dt.getUTCMonth()], teny: h ? Math.max(0, sajat(h)) : 0, terv: h ? Math.max(0, sajatVarhato(h)) : 0 };
  });
  const max = Math.max(0, ...honapok.map((h) => h.teny + h.terv));
  const lepesek = [1, 2, 2.5, 5];
  let lepes = 50000;
  if (max > 0) {
    const nyers = max / 2; const k = 10 ** Math.floor(Math.log10(nyers));
    lepes = (lepesek.map((x) => x * k).find((x) => x >= nyers) ?? 10 * k);
  }
  const teto = Math.max(lepes * 2, Math.ceil(max / lepes) * lepes);
  const jelek = []; for (let v = 0; v <= teto + 1; v += lepes) jelek.push(v);
  const pct = (v) => `${((v / teto) * 100).toFixed(2)}%`;
  const oszlop = (h) => {
    const most = h.d === 0; const jovo = h.d > 0;
    const cimke = most && h.teny ? `<span class="pa-oszlop-cimke teny">${escape(penzRovid(h.teny))}</span>`
      : (jovo || most) && h.terv ? `<span class="pa-oszlop-cimke terv">${escape(penzRovid(h.terv + (most ? h.teny : 0)))}</span>` : '';
    return `<div class="pa-oszlop${most ? ' most' : ''}${jovo ? ' jovo' : ''}" role="img" aria-label="${escape(h.nev)}: tény ${penz(h.teny)}${h.terv ? `, várható ${penz(h.terv)}` : ''}">
      <div class="pa-sav-hely">${h.teny ? `<span class="pa-sav teny" style="height:${pct(h.teny)}"></span>` : ''}${h.terv ? `<span class="pa-sav terv" style="height:${pct(h.terv)}"></span>` : ''}${cimke}</div>
      <span class="pa-ho">${escape(h.nev)}</span></div>`;
  };
  const grafikon = `<section class="kartya pa-grafikon" aria-labelledby="pa-grafikon-cim">
    <div class="pa-kartya-fej"><h2 id="pa-grafikon-cim">Havi előrejelzés</h2><span class="muted">Terv &amp; tény</span></div>
    <div class="pa-rajz">
      <div class="pa-racs" aria-hidden="true">${jelek.map((v) => `<span class="pa-jel" style="bottom:${pct(v)}"><i>${v ? escape(penzRovid(v).replace(' Ft', '')) : '0'}</i></span>`).join('')}</div>
      <div class="pa-oszlopok">${honapok.map(oszlop).join('')}</div>
    </div>
  </section>`;

  // Elosztás: a profit két része külön (munkadíj és az anyagon maradó haszon); társsal a társ része, nélküle az anyag / költség
  const anyagH = Math.max(0, b.szef || 0);
  const reszek = tars ? [[tars.sajatNev || 'Én', b.en - anyagH, 'zold'], ['Anyag haszna', anyagH, 'arany'], [tars.tarsNev || 'Társ', b.tars, 'lila']]
    : [['Munkadíj', b.profit - anyagH, 'zold'], ['Anyag haszna', anyagH, 'arany'], ['Anyag, költség', Math.max(0, b.osszes - b.profit), 'kek']];
  const teljes = reszek.reduce((s, r) => s + Math.max(0, r[1]), 0);
  const szaz = (v) => (teljes > 0 ? (Math.max(0, v) / teljes) * 100 : 0);
  const szazSzoveg = (v) => `${szaz(v).toFixed(1).replace('.', ',')}%`;
  const elosztas = `<section class="kartya pa-elosztas" aria-labelledby="pa-elosztas-cim">
    <h2 id="pa-elosztas-cim">Elosztás (Teljes: ${escape(penz(teljes))})</h2>
    ${teljes > 0 ? `<div class="pa-elosztas-sav">${reszek.filter((r) => r[1] > 0).map(([n, v, sz]) => `<span class="pa-resz ${sz}" style="flex-grow:${szaz(v).toFixed(2)}">
        ${szaz(v) >= 60 ? `<b>${escape(n)} · ${escape(penzRovid(v))}</b><small>${escape(szazSzoveg(v))}</small>`
          : szaz(v) >= 18 ? `<b>${escape(szaz(v) < 35 ? n.split(' ')[0] : n)}</b><small>${escape(penzRovid(v))} · ${Math.round(szaz(v))}%</small>` : ''}</span>`).join('')}</div>`
      : '<p class="muted pa-ures">Még nincs teljesült munka ebben az időszakban.</p>'}
    <div class="pa-jelmagyarazat">${reszek.map(([n, v, sz]) => `<span><i class="pa-pont ${sz}"></i>${escape(n)} (${Math.round(szaz(v))}%) · ${escape(penz(v))}</span>`).join('')}</div>
    ${profilok}
  </section>`;
  hol.innerHTML = csempek + grafikon + elosztas + tarsKartyaHtml() + aamKartyaHtml(ip === 'mind' ? ma.slice(0, 4) : ip.slice(0, 4));
}

// A Pénz időszaka: hónapnál az adott év összesítőjéből a hónap sora (a számítás ugyanaz, csak szűkítve).
function penzOsszesites(idoszak, tars) {
  const ma = maISO();
  if (!/^\d{4}-\d{2}$/.test(idoszak)) return bevetelOsszesites(allapot.ajanlatok, allapot.bevetelek, idoszak, ma, tars);
  const ev = bevetelOsszesites(allapot.ajanlatok, allapot.bevetelek, idoszak.slice(0, 4), ma, tars);
  const h = ev.honapok.find((x) => x.honap === idoszak)
    ?? { bevetel: 0, profit: 0, varhato: 0, varhatoProfit: 0, en: 0, tars: 0, varhatoEn: 0, varhatoTars: 0, szef: 0, szefVarhato: 0 };
  return { ...ev, osszes: h.bevetel, profit: h.profit, en: h.en, tars: h.tars, varhato: h.varhato, varhatoProfit: h.varhatoProfit,
    varhatoEn: h.varhatoEn, varhatoTars: h.varhatoTars, szef: h.szef, szefVarhato: h.szefVarhato, honapban: h.bevetel,
    keziTetelek: ev.keziTetelek.filter((k) => String(k.datum).startsWith(idoszak)) };
}

function megjelenitBevetel() {
  const tars = tarsBeallitas();
  const nezet = profilNezet();
  const ip = allapot.penzIdoszak ??= maISO().slice(0, 7);
  const b = penzOsszesites(ip, tars);
  const idoszak = ip === 'mind' ? 'összesen' : ip.length === 7 ? honapSzoveg(ip) : `${ip}-ben`;
  const kieNev = { kozos: 'közös', en: tars?.sajatNev, tars: tars?.tarsNev };
  const kezi = b.keziTetelek.map((k) => `<li class="bevetel-tetel">
      <button type="button" class="bevetel-nev" data-bevetel-szerk="${k.id}"><span>${escape(k.nev || 'Kézi tétel')}</span>
        <span class="muted">${escape(datumRovid(k.datum))}${tars ? ` · ${escape(kieNev[k.kie ?? 'kozos'] ?? 'közös')}` : ''}</span></button>
      <span class="bevetel-osszeg${k.osszeg < 0 ? ' minusz' : ''}">${k.osszeg > 0 ? '+' : ''}${penz(k.osszeg)}</span>
      <button type="button" class="sor-torles" data-bevetel-torol="${k.id}" aria-label="Törlés: ${escape(k.nev || 'kézi tétel')}">×</button>
    </li>`).join('');
  const sajat = nezet !== 'kozos';
  const resz = (h, varhato = false) => (nezet === 'en' ? (varhato ? h.varhatoEn : h.en) : (varhato ? h.varhatoTars : h.tars));
  const nev = nezet === 'en' ? tars.sajatNev : tars?.tarsNev;
  const max = Math.max(1, ...b.honapok.map((h) => (sajat ? Math.max(resz(h), resz(h, true)) : Math.max(h.bevetel, h.varhato))));
  const mostHo = maISO().slice(0, 7);
  const sav = (ertek, varh) => `<div class="havi-sav"><span style="width:${Math.round((ertek / max) * 100)}%"></span>${varh ? `<span class="varhato" style="width:${Math.round((varh / max) * 100)}%"></span>` : ''}</div>`;
  const honapok = b.honapok.map((h) => `<tr${h.honap === mostHo ? ' class="ez-a-ho"' : ''}>
      <td>${escape(honapSzoveg(h.honap))}${h.honap > mostHo ? '<div class="muted">előre</div>' : ''}</td>
      ${sajat ? `<td class="num">${resz(h) ? penz(resz(h)) : '–'}${resz(h, true) ? `<div class="muted">várható ${penz(resz(h, true))}</div>` : ''}${sav(resz(h), resz(h, true))}</td>
        <td class="num">${h.profit ? penz(h.profit) : '–'}</td>`
      : `<td class="num">${h.bevetel ? penz(h.bevetel) : '–'}${h.varhato ? `<div class="muted">várható ${penz(h.varhato)}</div>` : ''}${sav(h.bevetel, h.varhato)}</td>
        <td class="num">${h.profit ? penz(h.profit) : '–'}${h.szef ? `<div class="muted anyag-haszon">ebből anyag ${penz(h.szef)}</div>` : ''}${h.varhatoProfit ? `<div class="muted">várható ${penz(h.varhatoProfit)}</div>` : ''}${tars ? `<div class="muted">${escape(tars.sajatNev)} ${penz(h.en)} · <span class="tars-szin">${escape(tars.tarsNev)} ${penz(h.tars)}</span></div>` : ''}</td>`}
    </tr>`).join('');
  const profilok = tars ? `<div class="szurok profil-valto" role="group" aria-label="Kinek a számai">${[['kozos', 'Közös'], ['en', tars.sajatNev], ['tars', tars.tarsNev]]
    .map(([k, n]) => `<button type="button" class="szuro${k === nezet ? ' aktiv' : ''}" aria-pressed="${k === nezet}" data-profil="${k}">${escape(n)}</button>`).join('')}</div>` : '';
  penzAttekintes(b, profilok);
  $('bevetel-kartya').innerHTML = `
    <h2 class="kartya-fej"><span class="fej-ikon">${ikon('cimke')}</span>Célok és tételek <span class="muted">${escape(idoszak)}</span></h2>
    ${(() => { const lista = celok().filter((c) => tars || !['en', 'tars'].includes(c.mire)); return lista.length ? `<div class="cel-korok">${celKorokHtml(lista, tars)}</div>` : ''; })()}
    <div class="actions kicsi-gombok bevetel-gombok">
      <button type="button" class="kicsi" data-bevetel-uj="1">+ Bevétel</button>
      <button type="button" class="kicsi button" data-bevetel-uj="-1">− Kiadás</button>
      <button type="button" class="kicsi button" data-cel-uj>+ Cél</button>
    </div>
    ${honapok ? lenyilo('havi-bevetel', 'Havi bontás', '', `<table class="havi-tabla"><thead><tr><th>Hónap</th>${sajat ? `<th class="num">${escape(nev)}</th><th class="num">Teljes profit</th>` : '<th class="num">Bevétel</th><th class="num">Profit</th>'}</tr></thead>
      <tbody>${honapok}</tbody></table>`) : ''}
    ${kezi ? lenyilo('bevetelek', `Kézi tételek (${b.keziTetelek.length})`, '', `<ul class="bevetel-lista">${kezi}</ul>`) : ''}
    <div class="bevetel-lab"><span class="megj">Egy munka a kivitelezés utolsó napján (vagy amikor „Kész” lesz) számít be.</span>
      <button type="button" class="link-gomb" data-tars-beallitas>${tars ? 'Megosztás a társsal' : 'Társ beállítása'}</button></div>`;
  return b;
}

function bevetelSzerkeszto(id, elojel = 1) {
  const k = allapot.bevetelek.find((x) => x.id === id);
  szerkesztoAblak({
    cim: k ? 'Kézi tétel' : elojel < 0 ? 'Kiadás' : 'Bevétel',
    leiras: elojel < 0 && !k ? 'Pl. üzemanyag, szerszám, apró anyag – levonódik a hónap bevételéből.' : 'Pl. ajánlat nélküli munka, készpénzes javítás vagy korrekció. Csak a bevételszámlálóban jelenik meg.',
    torzs: `<label class="mezo"><span>Megnevezés</span><input name="nev" placeholder="Pl. csapcsere, Kiss Anna" value="${escape(k?.nev ?? '')}"></label>
      <div class="harmas">
        <label class="mezo"><span>Dátum</span><input name="datum" type="date" required value="${escape(k?.datum ?? maISO())}"></label>
        <label class="mezo"><span>Összeg (Ft)</span><input name="osszeg" ${FT_MEZO} required
          value="${k ? ezres(Math.abs(k.osszeg)) : ''}"></label>
        <label class="mezo"><span>Típus</span><select name="elojel"><option value="1"${(k ? k.osszeg >= 0 : elojel > 0) ? ' selected' : ''}>Bevétel (+)</option>
          <option value="-1"${(k ? k.osszeg < 0 : elojel < 0) ? ' selected' : ''}>Kiadás (−)</option></select></label>
      </div>
      ${tarsBeallitas() ? `<label class="mezo"><span>Kié?</span><select name="kie">${[['kozos', `Közös (a munkadíj arányában)`], ['en', tarsBeallitas().sajatNev], ['tars', tarsBeallitas().tarsNev]]
        .map(([v, n]) => `<option value="${v}"${(k?.kie ?? 'kozos') === v ? ' selected' : ''}>${escape(n)}</option>`).join('')}</select></label>` : ''}`,
    mentes: (urlap) => {
      const osszeg = Math.abs(Math.round(ftSzam(urlap.elements.osszeg.value) || 0)) * Number(urlap.elements.elojel.value);
      if (!osszeg) { urlap.elements.osszeg.setCustomValidity('Adj meg összeget.'); urlap.elements.osszeg.reportValidity(); return false; }
      const uj = { id: k?.id ?? `b${Date.now().toString(36)}`, datum: urlap.elements.datum.value || maISO(), nev: urlap.elements.nev.value.trim(), osszeg,
        kie: urlap.elements.kie?.value ?? k?.kie ?? 'kozos' };
      allapot.bevetelek = k ? allapot.bevetelek.map((x) => (x.id === k.id ? uj : x)) : [...allapot.bevetelek, uj];
      ment(BEVETEL_KULCS, allapot.bevetelek);
      megjelenitAjanlatok();
      return true;
    },
    torles: k ? { felirat: 'Törlés', kerdes: 'Törlöd ezt a kézi tételt?', vegrehajt: () => {
      allapot.bevetelek = allapot.bevetelek.filter((x) => x.id !== k.id);
      ment(BEVETEL_KULCS, allapot.bevetelek);
      megjelenitAjanlatok();
    } } : null,
  });
}

// Az Ajánlatok keresője: a fejléc nagyítójával nyílik / csukódik (csukáskor a keresés törlődik).
function ajanlatKeresesMutat(be) {
  allapot.ajanlatKeresoNyitva = be;
  if (!be) { allapot.ajanlatKereses = ''; $('ajanlat-kereses').value = ''; }
  megjelenitAjanlatok();
  if (be) $('ajanlat-kereses').focus();
}

// Ennyi nap válasz nélkül után kerül az elküldött ajánlat a „Lépni kell” közé (Rákérdezés).
const RAKERDEZES_NAP = 3;
const HARANG_IKON = '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';

// Rákérdezés: hívás, SMS vagy e-mail az ügyfélnek (a telefon saját alkalmazásával, előre megírt szöveggel), vagy a döntés rögzítése.
async function rakerdezesAblak(id) {
  const r = allapot.ajanlatok.find((x) => x.id === id);
  if (!r) return;
  const u = ugyfelAdatai(id);
  const tel = String(u.telefon ?? '').replace(/[^\d+]/g, '');
  const email = String(u.email ?? '').trim();
  const v = olvasAdatok().vallalkozo ?? {};
  const munka = munkaNeve(r);
  const szoveg = `Kedves ${u.nev || r.ugyfel || 'Ügyfelem'}! ${elkuldveNapja(r, maISO()) ?? 'Néhány'} napja küldtem árajánlatot${munka ? ` (${munka})` : ''}. Sikerült átnézni? Ha kérdés van, szívesen segítek.${v.nev ? ` Üdvözlettel: ${v.nev}` : ''}`;
  const valasz = await kerdes({
    cim: `Rákérdezés: ${r.ugyfel || 'ügyfél'}`,
    szoveg: tel || email ? 'Hívd fel, vagy küldj egy rövid üzenetet – a szöveg előre megírva nyílik meg. Ha már döntött, itt rögzítheted.' : 'Nincs megadva telefonszám vagy e-mail. Ha már döntött, itt rögzítheted.',
    gombok: [
      ...(tel ? [{ felirat: 'Hívás', ertek: 'hivas', stilus: 'fo' }, { felirat: 'SMS', ertek: 'sms', stilus: 'masodlagos-gomb' }] : []),
      ...(email ? [{ felirat: 'E-mail', ertek: 'email', stilus: 'masodlagos-gomb' }] : []),
      { felirat: 'Elfogadta', ertek: 'elfogadva', stilus: tel || email ? 'masodlagos-gomb' : 'fo' },
      { felirat: 'Nem fogadta el', ertek: 'elutasitva', stilus: 'masodlagos-gomb' },
      { felirat: 'Mégse', ertek: null, stilus: 'masodlagos' },
    ],
  });
  if (valasz === 'hivas') location.href = `tel:${tel}`;
  else if (valasz === 'sms') location.href = `sms:${tel}?&body=${encodeURIComponent(szoveg)}`;
  else if (valasz === 'email') location.href = `mailto:${email}?subject=${encodeURIComponent(`Árajánlat${munka ? ` – ${munka}` : ''}`)}&body=${encodeURIComponent(szoveg)}`;
  else if (valasz === 'elfogadva' || valasz === 'elutasitva') ajanlatAllapotAllit(id, valasz);
}

function megjelenitAjanlatok() {
  const lista = allapot.ajanlatok;
  const evLista = evek([...lista, ...allapot.bevetelek.map((k) => ({ datum: k.datum })), ...lista.map((a) => ({ datum: teljesitesNapja(a) })).filter((x) => x.datum)]);
  if (allapot.ajanlatEv !== 'mind' && !evLista.includes(allapot.ajanlatEv)) allapot.ajanlatEv = 'mind';
  const o = osszesites(lista, allapot.ajanlatEv);
  kiir('jelveny-ajanlatok', o.fuggoDb ? String(o.fuggoDb) : '');
  megjelenitTeendok();
  megjelenitBevetel();
  if (!$('nezet-adatlap').hidden) megjelenitAdatlap();
  const ip = allapot.penzIdoszak ??= maISO().slice(0, 7);
  const ezHo = maISO().slice(0, 7);
  const elozoHo = (() => { const d = new Date(`${ezHo}-15T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() - 1); return d.toISOString().slice(0, 7); })();
  // Időszak: gyors választás (ez / előző hónap, összes év), alatta évenként az egész év és a 12 hónapja
  const opt = ([v, n]) => `<option value="${v}"${v === ip ? ' selected' : ''}>${escape(n)}</option>`;
  const evekP = [...new Set([...evLista, ezHo.slice(0, 4), ...(/^\d{4}/.test(ip) ? [ip.slice(0, 4)] : [])])].sort().reverse();
  // az ez / előző hónap a fenti gyors választásnál van kijelölve, az évek alatt nem (ugyanaz az érték kétszer szerepel)
  const gyors = [ezHo, elozoHo, 'mind'];
  const HO_TELJES = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
  $('bevetel-ev').innerHTML = `<label class="ev-valaszto"><span class="lathatatlan">Időszak</span>
      <select id="penz-idoszak">${[[ezHo, 'Ez a hónap'], [elozoHo, 'Előző hónap'], ['mind', 'Összes év']].map(opt).join('')}
        ${evekP.map((e) => `<optgroup label="${e}">${[[e, `${e} – egész év`], ...Array.from({ length: 12 }, (_, i) => `${e}-${String(i + 1).padStart(2, '0')}`).map((k, i) => [k, `${e}. ${HO_TELJES[i]}`])]
          .map(([v, n]) => `<option value="${v}"${v === ip && !gyors.includes(v) ? ' selected' : ''}>${escape(n)}</option>`).join('')}</optgroup>`).join('')}</select>
    </label>`;
  // Teendő-központú lista: fent „Lépni kell”, alatta „Rendben · Közelgő” idővonal, legalul a többi ajánlat.
  const kereses = allapot.ajanlatKereses ?? '';
  const keresett = keres(lista, kereses);
  $('ajanlat-kereses-sor').hidden = !allapot.ajanlatKeresoNyitva && !kereses; // a fejléc nagyítójával nyílik
  $('kereses-gomb').setAttribute('aria-expanded', String(!$('ajanlat-kereses-sor').hidden));
  // Letisztult kártya, 3 adatpont: bal felül az ügyfél (· munka, B2B jelvény), bal alul egy halvány sor
  // (kezdés / elküldve / kelte · település · végösszeg), jobb oldalt középen a profit zölden. A többi az adatlapon.
  const sor = (r) => {
    const ido = kivitelezesIdo(r);
    const elf = elfogadott(r.allapot);
    // rövid dátum: „dec. 12.”, más évben „2025. dec. 12.”
    const napNev = (iso) => new Intl.DateTimeFormat('hu-HU', { month: 'short', day: 'numeric', ...(String(iso).slice(0, 4) === maISO().slice(0, 4) ? {} : { year: 'numeric' }) })
      .format(new Date(`${String(iso).slice(0, 10)}T12:00:00`));
    const nincsKezdes = elf && !ido && !['kesz', 'kivitelezes'].includes(r.allapot);
    const kuldve = elkuldveNapja(r, maISO());
    const mikor = elf && ido ? `${napNev(ido.kezd)}${ido.ido ? ` ${ido.ido}` : ''}`
      : nincsKezdes ? '' // a „Kezdés nélkül” csoportban ezt már a csoport neve mondja
        : kuldve !== null ? (kuldve ? `${kuldve} napja elküldve` : 'ma elküldve')
          : r.datum ? napNev(r.datum) : '';
    const varos = varosResz(r.cim) || r.cim || '';
    const mn = munkaNeve(r);
    const o = valosOsszeg(r);
    const p = sajatProfit(r); // a társ kifizetése után neked maradó profit
    const b2b = r.adat?.adatok?.ajanlat?.ugyfelTipus === 'b2b';
    // szűk kijelzőn a település rövidül (…), a dátum és a végösszeg mindig egészében látszik
    const info = [mikor && `<span>${escape(mikor)}</span>`, varos && `<span class="ak-hely">${escape(varos)}</span>`, `<span>${escape(penz(o.vegosszeg ?? 0))}</span>`]
      .filter(Boolean).join('<span class="ak-pont"> · </span>');
    return `<li class="ajanlat-kartya${r.id === allapot.aktualisId ? ' aktualis' : ''}${nincsKezdes ? ' nincs-kezdes' : ''}" data-csoport="${allapotAdat(r.allapot).csoport}">
      <button type="button" class="ak-sor" data-ak-nyit="${r.id}" aria-label="${escape(ajanlatCimke(r))} – adatlap">
        <span class="ak-nev"><strong>${escape(ajanlatCimke(r))}</strong>${mn ? `<span class="ak-munka"> · ${escape(mn)}</span>` : ''}${b2b ? ' <span class="ak-b2b">B2B</span>' : ''}</span>
        <span class="ak-osszeg ak-profit-fo${p < 0 ? ' negativ' : ''}" title="${r.utokalk ? 'Valós profit (utókalkuláció)' : 'Profit'}">${p > 0 ? '+ ' : ''}${penz(p)}</span>
        <span class="ak-info">${info || '&nbsp;'}</span>
      </button>
      ${r.regi ? '' : `<button type="button" class="ak-pdf" data-adatlap-pdf="${r.id}" aria-label="PDF / küldés: ${escape(ajanlatCimke(r))}" title="PDF / küldés">${ikon('dokumentum')}</button>`}
      ${nincsKezdes ? `<button type="button" class="munkava-gomb" data-munkava="${r.id}" data-ikon="naptar">Munkává alakítás</button>` : ''}
    </li>`;
  };
  const ma = maISO();
  const csoportHtml = (c, alapCsukva = true) => {
    const csukva = allapot.ajanlatCsoportAllapot?.[c.kod] ?? alapCsukva;
    const ossz = c.tetelek.reduce((t, a) => t + sajatProfit(a), 0); // a csoport fején a (valós) profit összege
    return `<li class="ak-csoport">
      <button type="button" class="ak-csoport-fej" data-ak-csoport="${c.kod}" aria-expanded="${!csukva}">
        <span class="nyil" aria-hidden="true"></span><span>${escape(c.cim)}</span><span class="ak-csoport-db">${c.tetelek.length} db · profit <b>${penz(ossz)}</b></span></button>
      ${csukva ? '' : `<ul class="ajanlat-lista">${c.tetelek.map(sor).join('')}</ul>`}
    </li>`;
  };
  if (kereses) {
    // keresés közben egyszerű találati lista
    $('ajanlat-lista').innerHTML = keresett.length ? `<li class="ak-szakasz"><h3 class="ak-szakasz-cim">Találatok (${keresett.length})</h3><ul class="ajanlat-lista">${keresett.map(sor).join('')}</ul></li>`
      : `<li class="ures-lista">Nincs találat erre: „${escape(kereses)}”.</li>`;
    if (kezdoLathato()) megjelenitKezdolap();
    return;
  }
  if (!lista.length) {
    $('ajanlat-lista').innerHTML = '<li class="ures-lista">Még nincs ajánlat. A fenti + gombbal kezdhetsz – az első beírt adat után magától ide kerül.</li>';
    if (kezdoLathato()) megjelenitKezdolap();
    return;
  }
  const cs = new Map(listaCsoportok(lista, ma).map((c) => [c.kod, c]));
  const tetelek = (kod) => cs.get(kod)?.tetelek ?? [];
  // 1. Lépni kell: elfogadott, időpont nélküli munkák, majd a legalább 3 napja válasz nélküli elküldött ajánlatok (a legrégebbi elöl)
  const nap = (r) => elkuldveNapja(r, ma) ?? 0;
  const rakerdez = tetelek('dontes').filter((r) => nap(r) >= RAKERDEZES_NAP).sort((x, y) => nap(y) - nap(x));
  const frissElkuldve = tetelek('dontes').filter((r) => nap(r) < RAKERDEZES_NAP);
  const lkKartya = (r, tipus) => {
    const varos = varosResz(r.cim) || '';
    const p = sajatProfit(r);
    const al = tipus === 'idopont' ? 'Elfogadva · Időpont kell' : `Elküldve · ${nap(r)} napja nincs válasz`;
    const gomb = tipus === 'idopont'
      ? `<button type="button" class="lk-gomb" data-munkava="${r.id}">${ikon('naptar')}Ütemezés</button>`
      : `<button type="button" class="lk-gomb" data-rakerdez="${r.id}">${HARANG_IKON}Rákérdezés</button>`;
    return `<li class="lk-kartya ${tipus}">
      <button type="button" class="lk-fo" data-ak-nyit="${r.id}" aria-label="${escape(ajanlatCimke(r))} – adatlap">
        <b class="lk-nev">${escape(ajanlatCimke(r))}${varos ? ` · ${escape(varos)}` : ''}</b><span class="lk-al">${escape(al)}</span></button>
      <span class="lk-jobb"><b class="lk-profit${p < 0 ? ' negativ' : ''}">${p > 0 ? '+' : ''}${escape(penzRovid(p))}</b>${gomb}</span></li>`;
  };
  const lepni = [...tetelek('nincs-kezdes').map((r) => lkKartya(r, 'idopont')), ...rakerdez.map((r) => lkKartya(r, 'rakerdez'))];
  const lepniHtml = `<li class="ak-szakasz lepni-kell"><h3 class="ak-szakasz-cim"><i class="lk-pont" aria-hidden="true"></i>Lépni kell (${lepni.length})</h3>
    ${lepni.length ? `<ul class="lk-lista">${lepni.join('')}</ul>` : '<p class="muted ak-szakasz-ures">Nincs teendő – minden ajánlat rendben van.</p>'}</li>`;
  // 2. Rendben · Közelgő: idővonal (most zajló, majd hónaponként az ütemezett munkák)
  const HO = ['Jan.', 'Febr.', 'Márc.', 'Ápr.', 'Máj.', 'Jún.', 'Júl.', 'Aug.', 'Szept.', 'Okt.', 'Nov.', 'Dec.'];
  const kozelgo = [...cs.values()].filter((c) => c.kod === 'most' || c.kod.startsWith('ho-'));
  const idovonal = kozelgo.map((c, i) => {
    const elso = kivitelezesIdo(c.tetelek[0]);
    const [y, h, d] = (elso?.kezd ?? ma).split('-');
    const cimke = c.kod === 'most' ? 'Most' : `${HO[Number(h) - 1]}${i === 0 || (kozelgo[0].kod === 'most' && i === 1) ? ` ${Number(d)}.` : ''}`;
    const ev = c.kod !== 'most' && y !== ma.slice(0, 4) ? `<small>${escape(y)}</small>` : '';
    // a profit (munkadíj + anyag haszna − egyéb költség), nem a végösszeg: az anyag beszerzési ára nem a vállalkozó pénze
    const ertek = c.tetelek.reduce((t, a) => t + sajatProfit(a), 0);
    const allas = c.kod === 'most' ? 'Most zajlik' : 'Ütemezve';
    const nyitva = allapot.ajanlatCsoportAllapot?.[c.kod] === false;
    return `<li class="kz-sor">
      <button type="button" class="kz-fo" data-ak-csoport="${c.kod}" aria-expanded="${nyitva}">
        <span class="kz-datum">${ev}${escape(cimke)}</span><span class="kz-pont" aria-hidden="true"></span>
        <span class="kz-szoveg"><b>${c.tetelek.length} munka · <span class="kz-profit${ertek < 0 ? ' negativ' : ''}">${ertek > 0 ? '+' : ''}${escape(penzRovid(ertek))}</span></b><small>${escape(allas)}</small></span></button>
      ${nyitva ? `<ul class="ajanlat-lista kz-munkak">${c.tetelek.map(sor).join('')}</ul>` : ''}</li>`;
  }).join('');
  const kozelgoHtml = `<li class="ak-szakasz"><h3 class="ak-szakasz-cim"><span class="kz-pipa" aria-hidden="true">✓</span>Rendben · Közelgő</h3>
    ${idovonal ? `<ul class="kz-idovonal">${idovonal}</ul>` : '<p class="muted ak-szakasz-ures">Nincs ütemezett munka.</p>'}</li>`;
  // 3. A többi ajánlat (lecsukható csoportok): készülő, friss elküldött, befejezett, elutasított
  const tobbi = [
    cs.get('folyamatban'),
    frissElkuldve.length ? { kod: 'friss-elkuldve', cim: 'Elküldve, válaszra vár', tetelek: frissElkuldve } : null,
    cs.get('befejezett'),
    cs.get('elutasitva'),
  ].filter((c) => c?.tetelek.length);
  const tobbiHtml = tobbi.length ? `<li class="ak-szakasz"><h3 class="ak-szakasz-cim">Többi ajánlat</h3><ul class="ak-csoportok">${tobbi.map((c) => csoportHtml(c)).join('')}</ul></li>` : '';
  $('ajanlat-lista').innerHTML = lepniHtml + kozelgoHtml + tobbiHtml;
  if (kezdoLathato()) megjelenitKezdolap();
}

// ---- Ügyfél-adatlap: egy ajánlat minden adata egy helyen (a szerkesztés innen indul) ----
function adatlapNyitas(id) {
  const r = allapot.ajanlatok.find((x) => x.id === id);
  if (!r) return;
  if (r.regi) { regiAjanlatSzerkeszto(r); return; } // régi (beolvasott) ajánlat: saját szerkesztő
  allapot.adatlapId = id;
  // a vissza gomb oda visz, ahonnan jöttél (Kezdőlap, Naptár, Pénz…), alapból az Ajánlatokhoz
  const most = document.body.dataset.nezet;
  if (most && most !== 'adatlap') allapot.adatlapHonnan = ['projekt', 'anyag', 'ajanlat'].includes(most) ? 'ajanlatok' : most;
  nezetValtas('adatlap');
}


// ---- Részletfizetés az ügyfél adatlapján: hol tart a kifizetés (pl. előleg, részszámla, végszámla) ----
function fizetesKartyaHtml(r) {
  const f = reszletAllas(r);
  const lista = r.reszletek ?? [];
  const szazalek = Math.round(f.arany * 100);
  const sorok = lista.map((x) => `<li class="reszlet-sor${x.fizetve ? ' fizetve' : ''}">
      <button type="button" class="reszlet-pipa" data-reszlet-fizet="${r.id}" data-reszlet="${escape(x.id)}" aria-pressed="${Boolean(x.fizetve)}"
        aria-label="${escape(x.nev)}: ${x.fizetve ? 'kifizetve – visszavonás' : 'kifizetettnek jelölés'}">${x.fizetve ? '✓' : ''}</button>
      <button type="button" class="reszlet-nev" data-reszlet-szerk="${r.id}" data-reszlet="${escape(x.id)}"><b>${escape(x.nev || 'Részlet')}</b>
        <span class="muted">${x.fizetve ? `kifizetve ${escape(datumRovid(x.fizetve))}` : x.hatarido ? `határidő ${escape(datumRovid(x.hatarido))}` : 'még nincs kifizetve'}</span></button>
      <b class="reszlet-osszeg">${penz(Number(x.osszeg) || 0)}</b></li>`).join('');
  const elteres = lista.length && f.felosztva !== f.osszes
    ? `<p class="megj" style="margin:4px 0 0">A részletek összege ${penz(f.felosztva)}, a végösszeg ${penz(f.osszes)} (${f.felosztva > f.osszes ? 'több' : 'kevesebb'} ${penz(Math.abs(f.felosztva - f.osszes))}-tal).</p>` : '';
  return `<section class="kartya adatlap-kartya fizetes-kartya"><h3>Fizetés${lista.length ? ` <span class="muted">${f.fizetettDb}/${f.db} részlet</span>` : ''}</h3>
    ${lista.length ? `<div class="fizetes-sav" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${szazalek}"><span style="width:${szazalek}%"></span></div>
      <div class="fizetes-szamok"><span>Kifizetve <b class="ok-szoveg">${penz(f.fizetve)}</b> · ${szazalek}%</span><span>Hátra <b>${penz(f.hatra)}</b></span></div>
      <ul class="reszlet-lista">${sorok}</ul>${elteres}
      <div class="actions kicsi-gombok"><button type="button" class="kicsi button" data-reszlet-uj="${r.id}" data-ikon="plusz">Részlet</button></div>`
    : `<p class="muted" style="margin:0 0 8px">Nagyobb munkánál oszd fel a kifizetést lépcsőkre, és pipáld, ami megjött – itt mindig látszik, hol tartotok.</p>
      <div class="actions kicsi-gombok reszlet-javaslat">
        <button type="button" class="kicsi button" data-reszlet-javaslat="${r.id}" data-tipus="anyag-munka">Anyag + munkadíj</button>
        <button type="button" class="kicsi button" data-reszlet-javaslat="${r.id}" data-tipus="harom">30 / 40 / 30 %</button>
        <button type="button" class="kicsi button" data-reszlet-uj="${r.id}" data-ikon="plusz">Saját</button></div>`}
  </section>`;
}

function reszletekMentese(r) {
  r.modositva = mostISO();
  ajanlatokMentese();
  megjelenitAdatlap();
  megjelenitAjanlatok();
}

function reszletAblak(r, id = null) {
  const x = (r.reszletek ?? []).find((y) => y.id === id) ?? { nev: '', osszeg: '', hatarido: '', fizetve: '' };
  const f = reszletAllas(r);
  szerkesztoAblak({
    cim: id ? 'Részlet' : 'Új részlet',
    leiras: `${r.ugyfel || 'Az ajánlat'} · végösszeg ${penz(f.osszes)}${f.felosztva && !id ? ` · eddig felosztva ${penz(f.felosztva)}` : ''}`,
    torzs: `<label class="mezo"><span>Megnevezés</span><input name="nev" value="${escape(x.nev ?? '')}" placeholder="Pl. előleg, 2. részlet, végszámla"></label>
      <div class="harmas">
        <label class="mezo"><span>Összeg (Ft)</span><input name="osszeg" ${FT_MEZO} required value="${ezres(x.osszeg || (id ? '' : Math.max(0, f.osszes - f.felosztva) || ''))}"></label>
        <label class="mezo"><span>Határidő (nem kötelező)</span><input name="hatarido" type="date" value="${escape(x.hatarido ?? '')}"></label>
      </div>
      <label class="check"><input type="checkbox" name="fizetve"${x.fizetve ? ' checked' : ''}><span>Kifizetve</span></label>
      <label class="mezo"><span>A kifizetés napja</span><input name="fizetveNap" type="date" value="${escape(x.fizetve || maISO())}"></label>`,
    mentes: (urlap) => {
      const e = urlap.elements;
      const osszeg = Math.round(ftSzam(e.osszeg.value) || 0);
      if (!(osszeg > 0)) { e.osszeg.setCustomValidity('Adj meg összeget.'); e.osszeg.reportValidity(); return false; }
      const uj = { id: x.id ?? `r${ujAzonosito()}`, nev: e.nev.value.trim() || `${(r.reszletek?.length ?? 0) + 1}. részlet`, osszeg,
        hatarido: e.hatarido.value, fizetve: e.fizetve.checked ? (e.fizetveNap.value || maISO()) : '' };
      r.reszletek = id ? r.reszletek.map((y) => (y.id === id ? uj : y)) : [...(r.reszletek ?? []), uj];
      reszletekMentese(r);
      return true;
    },
    torles: id ? { felirat: 'Részlet törlése', kerdes: 'Törlöd ezt a részletet?', vegrehajt: () => {
      r.reszletek = r.reszletek.filter((y) => y.id !== id);
      reszletekMentese(r);
    } } : null,
  });
}

function megjelenitAdatlap() {
  const hol = $('adatlap');
  const r = allapot.ajanlatok.find((x) => x.id === allapot.adatlapId);
  if (!r) { hol.innerHTML = '<p class="muted">Ez az ajánlat már nincs meg.</p>'; return; }
  const u = ugyfelAdatai(r.id);
  const ido = kivitelezesIdo(r);
  const elf = elfogadott(r.allapot);
  const vo = valosOsszeg(r);
  const csoport = allapotAdat(r.allapot).csoport;
  const sor = (cim, ertek, oszt = '') => (ertek ? `<div class="adatlap-sor"><span>${escape(cim)}</span><b class="${oszt}">${ertek}</b></div>` : '');
  const napNev = (iso) => new Intl.DateTimeFormat('hu-HU', { month: 'short', day: 'numeric', weekday: 'long' }).format(new Date(`${iso}T12:00:00`));
  const tartozasLista = tartozasok().filter((t) => t.ajanlatId === r.id && !t.kifizetve);
  // profit / munkanap is a neked maradó részből (a társ kifizetése után)
  const pmn = (() => { const x = profitMunkanapra(r); const pv = profit(vo); return x === null || !pv ? x : Math.round((x * sajatProfit(r)) / pv); })();
  kiir('oldal-cim', ajanlatCimke(r));
  hol.innerHTML = `
    <button type="button" class="link-gomb adatlap-vissza" data-adatlap-vissza>‹ Ajánlatok</button>
    <section class="kartya adatlap-kartya">
      <div class="adatlap-fej"><div><h2>${escape(ajanlatCimke(r))}</h2>
        <span class="muted adatlap-al">${[u.munkaHelye || u.cim || r.cim, u.telefon].filter(Boolean).map((x) => `<span>${escape(x)}</span>`).join(' · ')}</span></div>${allapotCimke(r.allapot)}</div>
      ${kapcsolatGombok(r.id) ? `<div class="adatlap-kapcsolat">${kapcsolatGombok(r.id)}</div>` : ''}
    </section>
    ${csoport === 'elkuldve' ? `<div class="adatlap-dontes"><button type="button" data-adatlap-dontes="${r.id}" data-allapot="elfogadva">Elfogadta</button>
      <button type="button" class="button" data-adatlap-dontes="${r.id}" data-allapot="elutasitva">Nem fogadta el</button></div>` : ''}
    ${elf && !ido && !['kesz', 'kivitelezes'].includes(r.allapot) ? `<button type="button" class="munkava-gomb munkava-nagy" data-munkava="${r.id}" data-ikon="naptar">Munkává alakítás<span>időpont → Naptár és pakolólista</span></button>` : ''}
    <section class="kartya adatlap-kartya">
      <h3>Ajánlat${r.szam ? ` <span class="muted">#${escape(r.szam)}</span>` : ''}</h3>
      ${sor('Végösszeg', penz(vo.vegosszeg ?? 0))}
      ${sor(r.utokalk ? 'Profit (valós)' : 'Profit', penz(sajatProfit(r)), 'ok-szoveg')}
      ${(() => { // a társ része a munkadíjból (pl. Szima 40%), külön színnel; alatta, ami neked marad
        const t = tarsBeallitas(); if (!t) return '';
        const ta = r.adat?.adatok?.ajanlat?.tarsArany ?? '';
        const o = profitOsztas(vo, t, ta);
        if (!o.tars) return '';
        const sz = ta !== '' && Number.isFinite(Number(ta)) ? Number(ta) : Number(t.munkaSzazalek) || 0;
        const em = teljesult(r, maISO()) ? tarsElszamolasMost()?.munkak.find((m) => m.id === r.id) : null;
        const kifSor = !em ? '' : em.hatra > 0
          ? `<div class="adatlap-sor adatlap-tars-kif"><span>${em.kifizetve ? `Kifizetve ${penz(em.kifizetve)}, még ${penz(em.hatra)}` : 'Még nincs kifizetve'}</span><button type="button" class="kicsi" data-tars-kifizet="${r.id}">Kifizetem</button></div>`
          : '<div class="adatlap-sor adatlap-tars-kif"><span class="ok-szoveg">✓ Kifizetve</span></div>';
        return `<div class="adatlap-sor adatlap-tars"><span>${escape(t.tarsNev)} része <small>${String(sz).replace('.', ',')}% munkadíj</small></span><b>${penz(o.tars)}</b></div>${kifSor}
          <div class="adatlap-sor adatlap-kozos"><span>Közös profit <small>a kifizetés előtt</small></span><b>${penz(o.en + o.tars)}</b></div>`; })()}
      ${pmn !== null ? sor('Profit / munkanap', penz(pmn)) : ''}
      ${sor('Kelte', r.datum ? escape(datumRovid(r.datum)) : '')}
      ${sor('Kivitelezés', ido ? escape(`${napNev(ido.kezd)}${ido.ido ? ` ${ido.ido}` : ''}${ido.napok > 1 ? ` · ${ido.napok} munkanap` : ''}`) : elf ? '<span class="ak-hiany">még nincs megadva</span>' : '')}
      <label class="mezo adatlap-allapot"><span>Állapot</span>${allapotValasztoHtml(r)}</label>
      <button type="button" class="kicsi button adatlap-elonezet" data-adatlap-elonezet="${r.id}" data-ikon="dokumentum">Ajánlat előnézete${r.kuldott ? `<span class="muted elonezet-datum">kiküldve ${escape(mozgasDatum(r.kuldott.slice(0, 10)))}</span>` : ''}</button>
    </section>
    ${elf ? `<section class="kartya adatlap-kartya"><h3>Kivitelezés</h3><div class="ak-ido">
        <div class="mezo"><span>Időszak</span><input type="hidden" data-ak-kezd="${r.id}" value="${escape(ido?.kezd ?? '')}">
          <button type="button" class="button iv-gomb" data-ak-idoszak="${r.id}" data-ikon="naptar">${ido ? escape(idoszakRovid(ido.kezd, ido.vege)) : 'Kiválasztás'}</button></div>
        <label class="mezo"><span>Kezdés ideje</span><input type="time" data-ak-kezdes-ido="${r.id}" value="${escape(ido?.ido ?? '')}"></label>
        <label class="mezo"><span>Hány munkanap?</span><input type="number" min="1" step="1" inputmode="numeric" data-ak-napok="${r.id}" value="${ido?.napok ?? ''}" placeholder="pl. 3"></label>
        <button type="button" class="kicsi" data-ak-ido-ment="${r.id}">Mentés</button></div>
      <div class="ak-utokalk"><span>${r.utokalk
        ? `Ajánlott profit ${penz(profit(r.osszeg))} → <b>valós ${penz(profit(vo))}</b>`
        : 'A munka után írd be a valós számokat (tényleges anyag, pótmunka, egyéb költség).'}</span>
        <button type="button" class="kicsi button" data-ak-utokalk="${r.id}" data-ikon="vegosszeg">Utókalkuláció</button></div></section>` : ''}
    ${elf ? fizetesKartyaHtml(r) : ''}
    ${elf && kozosBeallitas()?.szerep === 'en' ? `<section class="kartya adatlap-kartya kozos-sav" data-id="${r.id}"><h3>Közös munka</h3>
      <label class="check"><input type="checkbox" data-kozos-be${r.kozos?.be ? ' checked' : ''}><span>Közös munka a társsal – a közös könyvben ${escape(tarsBeallitas()?.tarsNev || 'a társ')} is látja</span></label>
      <label class="mezo kozos-nev-mezo"${r.kozos?.be ? '' : ' hidden'}><span>Rövid megnevezés (ezt látja; az ügyfél neve nem megy fel)</span><input data-kozos-nev maxlength="60" placeholder="Pl. Fürdőszoba, Szombathely" value="${escape(r.kozos?.nev ?? '')}"></label>
      <p class="megj">Csak ennyi megy fel: megnevezés, dátum, munkadíj és ${escape(tarsBeallitas()?.tarsNev || 'a társ')} része.</p></section>` : ''}
    <div class="adatlap-gombok">
      <button type="button" data-ajanlat-muvelet="megnyit" data-id="${r.id}" data-ikon="ceruza">Szerkesztés</button>
      <button type="button" class="button" data-adatlap-pdf="${r.id}" data-ikon="level">PDF és küldés</button>
    </div>
    ${tartozasLista.length ? `<section class="kartya adatlap-kartya"><h3>Hozzá tartozik</h3>
      ${tartozasLista.map((t) => `<button type="button" class="adatlap-sor adatlap-gomb-sor" data-tartozas-szerk="${t.id}"><span>${escape(t.irany === 'nekem' ? `Pénz jár: ${t.kinek || 'ügyfél'}` : `Fizetni: ${t.kinek || 'bolt'}`)}</span>
        <b>${penz(Number(t.osszeg) || 0)}${t.hatarido ? ` <span class="muted">· ${escape(datumRovid(t.hatarido))}</span>` : ''}</b></button>`).join('')}</section>` : ''}
    <div class="adatlap-lab">
      <button type="button" class="link-gomb" data-ajanlat-muvelet="masol" data-id="${r.id}">Másolás új ajánlatként</button>
      <button type="button" class="link-gomb ak-torles" data-ajanlat-muvelet="torol" data-id="${r.id}">Törlés</button>
    </div>`;
  ikonozas();
}

// Rövid időszak: "febr. 1–3.", "febr. 26. – márc. 2.", egy napnál "febr. 1."
function idoszakRovid(kezd, vege) {
  const f = (d, o) => new Intl.DateTimeFormat('hu-HU', o).format(new Date(`${d}T12:00:00`));
  if (!vege || vege === kezd) return f(kezd, { month: 'short', day: 'numeric' });
  if (kezd.slice(0, 7) === vege.slice(0, 7)) return `${f(kezd, { month: 'short' })} ${Number(kezd.slice(8))}–${Number(vege.slice(8))}.`;
  return `${f(kezd, { month: 'short', day: 'numeric' })} – ${f(vege, { month: 'short', day: 'numeric' })}`;
}

const datumRovid = (iso) => {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? iso : new Intl.DateTimeFormat('hu-HU', { year: 'numeric', month: 'short', day: 'numeric' }).format(d);
};

function ajanlatEsemenyek() {
  $('ajanlat-kereses').addEventListener('input', (ev) => { allapot.ajanlatKereses = ev.target.value; megjelenitAjanlatok(); });
  // üresen, máshova koppintva a keresőmező újra elrejtőzik
  $('ajanlat-kereses').addEventListener('blur', () => setTimeout(() => {
    if (!$('ajanlat-kereses').value.trim() && document.activeElement !== $('ajanlat-kereses')) ajanlatKeresesMutat(false);
  }, 150));
  document.addEventListener('click', async (ev) => {
    const tNyit = ev.target.closest('[data-teendo-nyit]');
    const tRejt = ev.target.closest('[data-teendo-rejt]');
    if (tNyit) { adatlapNyitas(tNyit.dataset.teendoNyit); return; }
    if (tRejt) {
      const rejtve = Object.fromEntries(Object.entries(betoltMentett(TEENDO_REJTVE_KULCS) ?? {}).filter(([, d]) => d === maISO()));
      rejtve[tRejt.dataset.teendoRejt] = maISO();
      ment(TEENDO_REJTVE_KULCS, rejtve);
      megjelenitTeendok();
      return;
    }
    const rsz = ev.target.closest('[data-reszlet-fizet], [data-reszlet-szerk], [data-reszlet-uj], [data-reszlet-javaslat]');
    if (rsz) {
      const r = allapot.ajanlatok.find((x) => x.id === (rsz.dataset.reszletFizet ?? rsz.dataset.reszletSzerk ?? rsz.dataset.reszletUj ?? rsz.dataset.reszletJavaslat));
      if (!r) return;
      if ('reszletFizet' in rsz.dataset) {
        const x = r.reszletek?.find((y) => y.id === rsz.dataset.reszlet);
        if (x) { x.fizetve = x.fizetve ? '' : maISO(); reszletekMentese(r); }
      } else if ('reszletSzerk' in rsz.dataset) reszletAblak(r, rsz.dataset.reszlet);
      else if ('reszletJavaslat' in rsz.dataset) {
        r.reszletek = reszletJavaslat(r, rsz.dataset.tipus).map((x) => ({ id: `r${ujAzonosito()}`, ...x, hatarido: '', fizetve: '' }));
        reszletekMentese(r);
      } else reszletAblak(r);
      return;
    }
    if (ev.target.closest('[data-sablonok]')) { sablonAblak(); return; }
    if (ev.target.closest('[data-regi-uj]')) { regiAjanlatSzerkeszto(); return; }
    if (ev.target.closest('[data-tars-beallitas]')) { tarsAblak(); return; }
    if (ev.target.closest('[data-aam-beallit]')) { aamAblak(); return; }
    const tkif = ev.target.closest('[data-tars-kifizet]');
    if (tkif) { tarsKifizetesAblak(null, tkif.dataset.tarsKifizet); return; }
    const tkSz = ev.target.closest('[data-tars-kifizetes-szerk]');
    if (tkSz) { tarsKifizetesAblak(tkSz.dataset.tarsKifizetesSzerk); return; }
    if (ev.target.closest('[data-cel-uj]')) { celAblak(); return; }
    const celHavi = ev.target.closest('[data-cel-havi]');
    if (celHavi) { celAblak(celHavi.dataset.celHavi || null, { osszeg: ALAP_HAVI_CEL }); return; }
    const celSz = ev.target.closest('[data-cel-szerk]');
    if (celSz) { celAblak(celSz.dataset.celSzerk); return; }
    const prof = ev.target.closest('[data-profil]');
    if (prof) { ment(PROFIL_KULCS, prof.dataset.profil); megjelenitAjanlatok(); return; }
    const uj = ev.target.closest('[data-bevetel-uj]');
    const szerk = ev.target.closest('[data-bevetel-szerk]');
    const torol = ev.target.closest('[data-bevetel-torol]');
    if (uj) { bevetelSzerkeszto(null, Number(uj.dataset.bevetelUj)); return; }
    if (szerk) { bevetelSzerkeszto(szerk.dataset.bevetelSzerk); return; }
    if (torol) {
      const k = allapot.bevetelek.find((x) => x.id === torol.dataset.bevetelTorol);
      if (!k || !(await megerosit('Kézi tétel törlése', `Törlöd: ${k.nev || 'kézi tétel'} (${penz(k.osszeg)})?`))) return;
      allapot.bevetelek = allapot.bevetelek.filter((x) => x.id !== k.id);
      ment(BEVETEL_KULCS, allapot.bevetelek);
      megjelenitAjanlatok();
      return;
    }
    const b = ev.target.closest('[data-ajanlat-muvelet]');
    if (b) {
      const m = b.dataset.ajanlatMuvelet;
      if (m === 'mentes') ajanlatMentese();
      else if (m === 'uj') ujAjanlat();
      else if (m === 'lista') nezetValtas('ajanlatok');
      else if (m === 'megnyit') ajanlatMegnyitasa(b.dataset.id);
      else if (m === 'masol') {
        const r = allapot.ajanlatok.find((x) => x.id === b.dataset.id);
        if (!r) return;
        await sablonBetoltes(ajanlatKlon(r), `${ajanlatCimke(r)} másolata`, { munkaNev: false });
      }
      else if (m === 'torol') {
        const r = allapot.ajanlatok.find((x) => x.id === b.dataset.id);
        if (!r || !(await megerosit('Ajánlat törlése', `Törlöd ezt az ajánlatot: ${ajanlatCimke(r)}? Nem vonható vissza.`))) return;
        // az automatikusan felvitt naptár-esemény is törlődik (ha csatlakozva vagy)
        const eid = r.adat?.adatok?.ajanlat?.naptarEsemeny;
        if (eid && r.gnaptarKulcs && gnaptarBe() && vanToken()) esemenyTorol(gnaptarBeallitas().naptarId, eid).catch(() => {}).finally(() => { naptarCache.mikor = 0; });
        allapot.ajanlatok = allapot.ajanlatok.filter((x) => x.id !== r.id);
        for (const id of fotoIdk(r.adat?.adatok?.ajanlat?.fotok)) fajlTorles(FOTO_FAJL(id)).catch(() => {});
        // a törölt ajánlat a munkaterületről is lekerül, különben az automatikus mentés piszkozatként visszahozná
        if (allapot.aktualisId === r.id) munkaBetoltes({}, null);
        if (allapot.adatlapId === r.id) { allapot.adatlapId = null; nezetValtas('ajanlatok'); }
        ajanlatokMentese();
        megjelenitAjanlatAllapot();
        megjelenitAjanlatok();
      }
      return;
    }
    const mv = ev.target.closest('[data-munkava]');
    if (mv) { await munkavaAlakitas(mv.dataset.munkava); return; }
    const iv = ev.target.closest('[data-ak-idoszak]');
    if (iv) {
      const id = iv.dataset.akIdoszak;
      const r = allapot.ajanlatok.find((x) => x.id === id);
      const most = r ? kivitelezesIdo(r) : null;
      const v = await idoszakValaszto({ kezd: most?.kezd ?? '', napok: most?.napok ?? 1, cim: `${r?.ugyfel || 'A munka'} – időszak`, kizarId: id });
      if (!v) return;
      document.querySelector(`[data-ak-kezd="${id}"]`).value = v.kezd;
      document.querySelector(`[data-ak-napok="${id}"]`).value = v.napok;
      await ajanlatIdoMentes(id); // kiválasztás után azonnal mentődik
      return;
    }
    const uk = ev.target.closest('[data-ak-utokalk]');
    if (uk) { utokalkAblak(uk.dataset.akUtokalk); return; }
    const idoMent = ev.target.closest('[data-ak-ido-ment]');
    if (idoMent) { await ajanlatIdoMentes(idoMent.dataset.akIdoMent); return; }
    const ny = ev.target.closest('[data-ak-nyit]');
    if (ny) { adatlapNyitas(ny.dataset.akNyit); return; }
    const al = ev.target.closest('[data-adatlap]');
    if (al) { adatlapNyitas(al.dataset.adatlap); return; }
    const ad = ev.target.closest('[data-adatlap-dontes]');
    if (ad) { ajanlatAllapotAllit(ad.dataset.adatlapDontes, ad.dataset.allapot); megjelenitAdatlap(); return; }
    const ae = ev.target.closest('[data-adatlap-elonezet]');
    if (ae) { kuldottElonezet(ae.dataset.adatlapElonezet); return; }
    const ap = ev.target.closest('[data-adatlap-pdf]');
    if (ap) { await ajanlatMegnyitasa(ap.dataset.adatlapPdf); if (allapot.aktualisId === ap.dataset.adatlapPdf) $('also-kuldes').click(); return; }
    if (ev.target.closest('[data-adatlap-vissza]')) { nezetValtas(allapot.adatlapHonnan || 'ajanlatok'); return; }
    const rk = ev.target.closest('[data-rakerdez]');
    if (rk) { rakerdezesAblak(rk.dataset.rakerdez); return; }
    const cs = ev.target.closest('[data-ak-csoport]');
    if (cs) { allapot.ajanlatCsoportAllapot[cs.dataset.akCsoport] = cs.getAttribute('aria-expanded') === 'true'; megjelenitAjanlatok(); }
  });
  document.addEventListener('change', (ev) => {
    if (ev.target.classList.contains('allapot-valaszto')) {
      const r = allapot.ajanlatok.find((x) => x.id === ev.target.dataset.id);
      if (!r) return;
      r.allapot = ev.target.value;
      r.modositva = mostISO();
      r.allapotValtozas = mostISO();
      ajanlatokMentese();
      megjelenitAjanlatAllapot();
      megjelenitAjanlatok();
    } else if (ev.target.id === 'penz-idoszak') {
      allapot.penzIdoszak = ev.target.value;
      megjelenitAjanlatok();
    } else if (ev.target.id === 'ajanlat-ev') {
      allapot.ajanlatEv = ev.target.value;
      megjelenitAjanlatok();
    }
  });
  // Biztonsági mentés: letöltés JSON-ba és visszaállítás (a fájl ellenőrzése után, megerősítéssel; felülírja a jelenlegi adatokat)
  $('mentes-fajlba').addEventListener('click', () => {
    let tartalom;
    try { tartalom = mentesTartalom(); } catch (err) { uzenetToast(`A mentés nem készült el: ${err.message}`, 'hiba'); return; }
    const nev = mentesFajlnev();
    const kesz = () => {
      try { localStorage.setItem(MENTES_IDO_KULCS, String(Date.now())); localStorage.removeItem(MENTES_HALASZT_KULCS); } catch { /* nem kötelező */ }
      kiir('mentes-uzenet', `${allapot.ajanlatok.length} ajánlat elmentve: ${nev}`);
      uzenetToast('Biztonsági mentés kész.');
      mentesEmlekezteto();
      utolsoMentesKiir();
    };
    // Telefonon a megosztás menüből a Fájlokba, iCloudba, Google Drive-ba vagy e-mailbe menthető.
    const fajl = typeof File === 'function' ? new File([tartalom], nev, { type: 'application/json' }) : null;
    if (fajl && navigator.canShare?.({ files: [fajl] }) && matchMedia('(pointer: coarse)').matches) {
      navigator.share({ files: [fajl], title: 'Árajánlatok – biztonsági mentés' }).then(kesz).catch(() => {});
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([tartalom], { type: 'application/json' }));
    a.download = nev;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    kesz();
  });
  $('betoltes-fajlbol').addEventListener('change', async (ev) => {
    const fajl = ev.target.files?.[0];
    ev.target.value = '';
    if (!fajl) return;
    let mentes;
    try { mentes = mentesEllenorzes(await fajl.text()); } catch (err) {
      kiir('mentes-uzenet', err.message);
      uzenetToast(err.message, 'hiba');
      return;
    }
    const v = await kerdes({ cim: 'Visszaállítás', szoveg: `A jelenlegi adatok felülíródnak. Folytatod? (A mentésben ${mentes.ajanlatok.length} ajánlat van${mentes.keszult ? `, készült: ${String(mentes.keszult).slice(0, 10)}` : ''}.)`,
      gombok: [{ felirat: 'Visszaállítás', ertek: 'igen', stilus: 'veszelyes' }, { felirat: 'Mégse', ertek: 'nem', stilus: 'masodlagos' }] });
    if (v !== 'igen') return;
    try { mentesVisszaallitas(mentes); } catch (err) { uzenetToast(`A visszaállítás nem sikerült: ${err.message}`, 'hiba'); return; }
    uzenetToast('Visszaállítva. Újratöltés…');
    setTimeout(() => location.reload(), 600);
  });
  utolsoMentesKiir();
}

// „Utolsó mentés: 2026. dec. 21.” – ha még nem volt, vagy több mint 7 napja, borostyán jelzéssel.
function utolsoMentesKiir() {
  const el = $('utolso-mentes');
  if (!el) return;
  const u = utolsoMentesSzoveg(szamKulcs(MENTES_IDO_KULCS));
  el.textContent = u.regi ? `${u.szoveg} Ideje menteni.` : u.szoveg;
  el.classList.toggle('mentes-regi', u.regi);
}

// Teljes visszaállítás egy ellenőrzött mentésből: az ajánlatok és a mentésben szereplő beállítások felülírják a jelenlegieket.
// Előbb mindent kiír (ha a tárhely megtelt, dob), a felület az újratöltéskor áll be.
function mentesVisszaallitas(mentes) {
  const b = mentes.beallitasok ?? {};
  const irasok = [[AJANLATOK_KULCS, mentes.ajanlatok]];
  const kulcsok = { bovitesek: BOVITES_KULCS, sajatMunkak: SAJAT_MUNKA_KULCS, konyvtarFelulirasok: KONYVTAR_FELULIR_KULCS, munkadijFelulirasok: MUNKADIJ_FELULIR_KULCS,
    gerincAnyag: GERINC_ANYAG_KULCS, sajatKiallasok: SAJAT_KIALLAS_KULCS, kiallasNevek: KIALLAS_NEV_KULCS, kiallasArak: KIALLAS_AR_KULCS, armemoria: ARMEMORIA_KULCS,
    rejtett: REJTETT_KULCS, bevetelek: BEVETEL_KULCS, sablonok: SABLON_KULCS, tars: TARS_KULCS, celok: CEL_KULCS, feladatok: FELADAT_KULCS, tartozasok: TARTOZAS_KULCS, modulok: MODUL_KULCS, szakaszNevek: SZAKASZ_NEV_KULCS,
    sajatCsoportok: SAJAT_CSOPORT_KULCS, rejtettSzakaszok: REJTETT_SZAKASZ_KULCS, tarsKifizetesek: TARS_KIFIZETES_KULCS, aam: AAM_KULCS };
  for (const [nev, kulcs] of Object.entries(kulcsok)) if (b[nev] !== undefined && b[nev] !== null) irasok.push([kulcs, b[nev]]);
  if (b.vallalkozo && typeof b.vallalkozo === 'object') { const a = olvasAdatok(); irasok.push([ADATOK_KULCS, { ...a, vallalkozo: { ...a.vallalkozo, ...b.vallalkozo } }]); }
  if (!mentes.ajanlatok.some((r) => r.id === allapot.aktualisId)) irasok.push([AKTUALIS_KULCS, null]);
  for (const [kulcs, ertek] of irasok) localStorage.setItem(kulcs, JSON.stringify(ertek)); // a hibát a hívó jelzi
  localStorage.setItem(MENTES_IDO_KULCS, String(Date.now()));
}

// A teljes biztonsági mentés tartalma (ajánlatok + beállítások), fájlba és a Google Drive-ra is ez megy.
function mentesTartalom() {
  if (allapot.aktualisId) { const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId); if (r) rekordFrissites(r); }
  return exportAdat(allapot.ajanlatok, { vallalkozo: olvasAdatok().vallalkozo, bovitesek: allapot.bovitesek, sajatMunkak: allapot.sajatMunkak, konyvtarFelulirasok: allapot.konyvtarFelulirasok,
      munkadijFelulirasok: allapot.munkadijFelulirasok, gerincAnyag: allapot.gerincAnyag, sajatKiallasok: allapot.sajatKiallasok, kiallasNevek: allapot.kiallasNevek, kiallasArak: allapot.kiallasArak, armemoria: allapot.armemoria, rejtett: allapot.rejtett, bevetelek: allapot.bevetelek, sablonok: sablonok(), tars: betoltMentett(TARS_KULCS), celok: celok(), feladatok: feladatok(), tartozasok: tartozasok(), modulok: modulBeallitas(), szakaszNevek: szakaszNevek(),
    sajatCsoportok: sajatCsoportok(), rejtettSzakaszok: rejtettSzakaszok(), tarsKifizetesek: tarsKifizetesek(), aam: betoltMentett(AAM_KULCS) });
}

// Biztonsági mentés visszatöltése (fájlból vagy a Google Drive-ról): az ajánlatok összefésülve, a beállítások
// csak ott, ahol itt még nincsenek meg. Visszaad: { uj, frissitett }.
function mentesBetoltese(szoveg) {
  const r = importAdat(szoveg, allapot.ajanlatok);
  allapot.ajanlatok = r.ajanlatok;
  // Saját adatok és a könyvtár bővítései, ha itt még nincsenek meg.
  const v = olvasAdatok().vallalkozo;
  if (!v.nev && r.beallitasok.vallalkozo) {
    kitoltAdatok({ vallalkozo: r.beallitasok.vallalkozo });
    ment(ADATOK_KULCS, olvasAdatok());
  }
  const kulcs = (b) => `${b.kiallas}|${b.cikk}|${b.egyseg}`;
  const meglevo = new Set(allapot.bovitesek.map(kulcs));
  const ujBovites = (r.beallitasok.bovitesek ?? []).filter((b) => b?.kiallas && !meglevo.has(kulcs(b)));
  const ujMunka = (r.beallitasok.sajatMunkak ?? []).filter((m) => m?.kod && !allapot.sajatMunkak.some((x) => x.kod === m.kod));
  if (ujMunka.length) { allapot.sajatMunkak.push(...ujMunka); ment(SAJAT_MUNKA_KULCS, allapot.sajatMunkak); egyebFelepit(); frissit(); }
  const ujFelul = Object.entries(r.beallitasok.konyvtarFelulirasok ?? {}).filter(([n]) => !allapot.konyvtarFelulirasok[n]);
  for (const [n, sorok] of ujFelul) allapot.konyvtarFelulirasok[n] = sorok;
  if (ujBovites.length) allapot.bovitesek.push(...ujBovites);
  for (const [k, v] of Object.entries(r.beallitasok.munkadijFelulirasok ?? {})) if (!allapot.munkadijFelulirasok[k]) allapot.munkadijFelulirasok[k] = v;
  for (const [k, v] of Object.entries(r.beallitasok.gerincAnyag ?? {})) if (!allapot.gerincAnyag[k]) allapot.gerincAnyag[k] = v;
  ment(MUNKADIJ_FELULIR_KULCS, allapot.munkadijFelulirasok);
  ment(GERINC_ANYAG_KULCS, allapot.gerincAnyag);
  const ujK = (r.beallitasok.sajatKiallasok ?? []).filter((k) => k?.kod && !allapot.sajatKiallasok.some((x) => x.kod === k.kod));
  if (ujK.length) { allapot.sajatKiallasok.push(...ujK); ment(SAJAT_KIALLAS_KULCS, allapot.sajatKiallasok); }
  for (const [k, v] of Object.entries(r.beallitasok.kiallasNevek ?? {})) if (!allapot.kiallasNevek[k]) allapot.kiallasNevek[k] = v;
  ment(KIALLAS_NEV_KULCS, allapot.kiallasNevek);
  for (const [k, v] of Object.entries(r.beallitasok.kiallasArak ?? {})) if (allapot.kiallasArak[k] === undefined) allapot.kiallasArak[k] = v;
  for (const [k, v] of Object.entries(r.beallitasok.armemoria ?? {})) {
    if (!allapot.armemoria[k] || String(v?.datum) > String(allapot.armemoria[k].datum)) allapot.armemoria[k] = v;
  }
  ment(ARMEMORIA_KULCS, allapot.armemoria);
  for (const m of r.beallitasok.rejtett ?? []) if (typeof m === 'string' && !allapot.rejtett.includes(m)) allapot.rejtett.push(m);
  ment(REJTETT_KULCS, allapot.rejtett);
  for (const k of r.beallitasok.bevetelek ?? []) if (k?.id && !allapot.bevetelek.some((x) => x.id === k.id)) allapot.bevetelek.push(k);
  if (r.beallitasok.tars?.tarsNev && !tarsBeallitas()) ment(TARS_KULCS, r.beallitasok.tars);
  // a társ kifizetései összefésülve (azonosító szerint), az AAM-beállítás csak ha itt még nincs
  if (Array.isArray(r.beallitasok.tarsKifizetesek)) {
    const l = tarsKifizetesek();
    const uj = r.beallitasok.tarsKifizetesek.filter((k) => k?.id && Number(k.osszeg) > 0 && !l.some((x) => x.id === k.id));
    if (uj.length) ment(TARS_KIFIZETES_KULCS, [...l, ...uj]);
  }
  if (r.beallitasok.aam && typeof r.beallitasok.aam === 'object' && !betoltMentett(AAM_KULCS)) ment(AAM_KULCS, r.beallitasok.aam);
  if (Array.isArray(r.beallitasok.celok) && !celok().length) ment(CEL_KULCS, r.beallitasok.celok);
  if (Array.isArray(r.beallitasok.feladatok) && !feladatok().length) ment(FELADAT_KULCS, r.beallitasok.feladatok);
  if (r.beallitasok.modulok && typeof r.beallitasok.modulok === 'object' && !betoltMentett(MODUL_KULCS)) ment(MODUL_KULCS, r.beallitasok.modulok);
  if (r.beallitasok.szakaszNevek && typeof r.beallitasok.szakaszNevek === 'object') {
    const n = szakaszNevek();
    for (const [k, v] of Object.entries(r.beallitasok.szakaszNevek)) if (!n[k] && typeof v === 'string' && v.trim()) n[k] = v.trim();
    ment(SZAKASZ_NEV_KULCS, n);
    szakaszNevekAlkalmaz();
  }
  // saját csoportok (a hiányzók felvéve); az eltávolított csoportokat a betöltés nem írja felül
  { const meglevo = sajatCsoportok(); const uj = (r.beallitasok.sajatCsoportok ?? []).filter((c) => c?.kod && c?.nev && !meglevo.some((x) => x.kod === c.kod));
    if (uj.length) {
      ment(SAJAT_CSOPORT_KULCS, [...meglevo, ...uj]);
      sajatCsoportokFelepit();
      for (const c of uj) { const sec = document.querySelector(`.szakasz[data-szakasz="${CSS.escape(c.kod)}"]`); if (sec) szakaszBekotes(sec); }
      szakaszNevekAlkalmaz(); ikonozas(); egyebFelepit();
    } }
  { const meglevo = tartozasok(); const uj = (r.beallitasok.tartozasok ?? []).filter((x) => x?.id && !meglevo.some((y) => y.id === x.id)); if (uj.length) ment(TARTOZAS_KULCS, [...meglevo, ...uj]); }
  { const meglevo = sablonok(); for (const x of r.beallitasok.sablonok ?? []) if (x?.id && !meglevo.some((y) => y.id === x.id)) meglevo.push(x); ment(SABLON_KULCS, meglevo); }
  ment(BEVETEL_KULCS, allapot.bevetelek);
  ment(KIALLAS_AR_KULCS, allapot.kiallasArak);
  kiallasFelepit();
  cimkekFrissitese();
  if (ujBovites.length || ujFelul.length) { konyvtarFrissites(); frissit(); megjelenitPlusz(); }
  ajanlatokMentese();
  megjelenitAjanlatok();
  return r;
}

// ---- Ajánlat adatai és PDF ----

const adatokForm = $('adatok');
const maISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function olvasAdatok() {
  const adatok = { vallalkozo: {}, ugyfel: {}, ajanlat: {} };
  for (const el of adatokForm.elements) {
    if (!el.name) continue;
    const [a, b] = el.name.split('.');
    adatok[a][b] = el.type === 'number' ? Number(el.value || 0) : el.value.trim();
  }
  return adatok;
}

function kitoltAdatok(adatok) {
  for (const el of adatokForm.elements) {
    if (!el.name || el.name === 'ajanlat.idopont') continue;
    const [a, b] = el.name.split('.');
    const ertek = adatok?.[a]?.[b];
    if (ertek !== undefined && ertek !== null) el.value = ertek;
  }
  const ido = adatok?.ajanlat?.idopont;
  if (ido !== undefined && ido !== null) idopontMezoIgazitas(String(ido));
}

// Kivitelezésnél a kezdés egy nap (dátum), felmérésnél időpont (dátum + óra). A mező típusa a "Mi lesz?" szerint vált,
// az érték átalakul (a napból 8:00 lesz, az időpontból a nap marad).
function idopontMezoIgazitas(ertek = null) {
  const el = adatokForm.elements['ajanlat.idopont'];
  const kivitelezes = adatokForm.elements['ajanlat.idopontTipus'].value === 'kivitelezes';
  const v = ertek ?? el.value;
  const tipus = kivitelezes ? 'date' : 'datetime-local';
  if (el.type !== tipus) el.type = tipus;
  const nap = String(v).slice(0, 10);
  el.value = !/^\d{4}-\d{2}-\d{2}/.test(v) ? '' : kivitelezes ? nap : (String(v).length > 10 ? String(v).slice(0, 16) : `${nap}T08:00`);
}

const eredetiCim = document.title;
// Az ügyfélajánlathoz: melyik saját munka melyik ütembe tartozik, és a kitöltött kiállások neve, darabszáma.
function ugyfelAjanlatOpciok(p = allapot.projekt ?? olvas()) {
  return {
    szakaszok: Object.fromEntries(allapot.sajatMunkak.map((m) => [m.kod, munkaSzakasz(m)])),
    kiallasok: osszesKiallas().filter((t) => Number(p.kiallasok?.[t.kod]) > 0).map((t) => ({ nev: kiallasCimke(t.nev), db: Number(p.kiallasok[t.kod]) })),
    modulok: valasztottModulok(adatokForm.elements['ajanlat.modulok']?.value, aktivModulok()),
  };
}

// Az ügyfélnek kimenő ajánlat HTML-je most (a kézzel átírt változat, ha van).
function ugyfelHtmlMost() {
  const a = aktAjanlat();
  const adatok = olvasAdatok();
  return allapot.ugyfelSzerkesztett ? ny2StilusCsere(allapot.ugyfelSzerkesztett.html, adatok.vallalkozo) : ugyfelAjanlatHtml(a, adatok, ugyfelAjanlatOpciok());
}

// Az ügyfélnek kiküldött változat elmentése (IndexedDB, ezen a készüléken), hogy az adatlapon később megnézhető legyen.
const KULDOTT_FAJL = (id) => `kuldott-${id}`;
async function kuldottMentes() {
  const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
  if (!r || !allapot.munkadij) return;
  try {
    await fajlMentes(KULDOTT_FAJL(r.id), new Blob([ugyfelHtmlMost()], { type: 'text/html' }));
    r.kuldott = mostISO();
    ajanlatokMentese();
  } catch (err) { console.warn('A kiküldött ajánlat mentése nem sikerült', err); }
}

// Adatlap → Előnézet: az elmentett kiküldött változat (ha nincs, a szerkesztés alatt állónál a mostani).
async function kuldottElonezet(id) {
  const r = allapot.ajanlatok.find((x) => x.id === id);
  if (!r) return;
  let html = null; let cim = '';
  try {
    const b = await fajlBetoltes(KULDOTT_FAJL(id));
    if (b) { html = await b.text(); cim = `Kiküldve: ${r.kuldott ? datumRovid(r.kuldott.slice(0, 10)) : ''}`; }
  } catch { /* nincs mentve */ }
  if (!html && id === allapot.aktualisId && allapot.munkadij && !r.regi) { html = ugyfelHtmlMost(); cim = 'A mostani változat (PDF még nem készült belőle)'; }
  if (!html) {
    const v = await kerdes({
      cim: 'Nincs elmentett előnézet',
      szoveg: 'Ez az ajánlat még a funkció bevezetése előtt ment ki (vagy más eszközön), ezért a kiküldött változat nincs elmentve. Megnyitva a szerkesztőben látod, hogyan néz ki most – ha azóta nem módosítottad, ugyanez ment ki. Mostantól minden PDF-készítéskor és küldéskor elmentődik.',
      gombok: [{ felirat: 'Megnyitás', ertek: 'nyit', stilus: 'fo' }, { felirat: 'Mégse', ertek: 'mégse', stilus: 'masodlagos' }],
    });
    if (v === 'nyit') await ajanlatMegnyitasa(id);
    return;
  }
  const nev = `${['Arajanlat', (r.ugyfel || '').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_')].filter(Boolean).join('_')}.pdf`;
  const hatter = document.createElement('div');
  hatter.className = 'csatolmany-nezo kuldott-nezo';
  hatter.setAttribute('role', 'dialog');
  hatter.setAttribute('aria-modal', 'true');
  hatter.setAttribute('aria-label', cim);
  hatter.innerHTML = `<div class="cs-nezo-fej"><span class="cs-nezo-nev">${escape(cim)}</span>
      <button type="button" class="kicsi button cs-nezo-pdf">PDF</button>
      <button type="button" class="cs-nezo-zar" aria-label="Bezárás">×</button></div>
    <div class="cs-nezo-tartalom kuldott-tartalom"><div class="kuldott-lap">${elonezetDoboz(html)}</div></div>`;
  const zar = () => { hatter.remove(); document.removeEventListener('keydown', bill); removeEventListener('resize', meret); };
  const bill = (ev) => { if (ev.key === 'Escape') zar(); };
  const lap = hatter.querySelector('.kuldott-lap');
  const meret = () => { lap.style.zoom = String(Math.min(1, (hatter.clientWidth - 16) / (ELONEZET_SZELES + 48))); };
  document.addEventListener('keydown', bill);
  addEventListener('resize', meret);
  hatter.addEventListener('click', async (ev) => {
    if (ev.target.closest('.cs-nezo-zar')) { zar(); return; }
    const g = ev.target.closest('.cs-nezo-pdf');
    if (!g || g.disabled) return;
    g.disabled = true; g.textContent = 'PDF készül…';
    try {
      const fajl = await pdfKeszit(html, nev.replace(/\.pdf$/, ''));
      if (fajl && pdfMegoszthato(fajl) && matchMedia('(pointer: coarse)').matches) await navigator.share({ files: [fajl], title: fajl.name }).catch(() => {});
      else if (fajl) pdfLetoltes(fajl);
    } catch (err) { await kerdes({ cim: 'A PDF nem készült el', szoveg: err.message, gombok: [{ felirat: 'Rendben', ertek: 'ok', stilus: 'fo' }] }); }
    finally { g.disabled = false; g.textContent = 'PDF'; }
  });
  document.body.append(hatter);
  meret();
}

function nyomtat(tipus) {
  if (!allapot.munkadij) return;
  const a = aktAjanlat();
  const adatok = olvasAdatok();
  $('nyomtat').innerHTML = tipus === 'belso' ? belsoOsszesitoHtml(a, adatok, tarsBeallitas()) : (allapot.ugyfelSzerkesztett ? ny2StilusCsere(allapot.ugyfelSzerkesztett.html, adatok.vallalkozo) : ugyfelAjanlatHtml(a, adatok, ugyfelAjanlatOpciok()));
  document.title = fajlnev(tipus === 'belso' ? 'Belso_osszesito' : 'Arajanlat', adatok);
}

// ---- Frissítés ----

// ---- 1. lépés: kérdés-felelet harmonika, extra tétel kereső és tétellista (src/varazslo.js) ----
// A varázsló, a kereső és a tétellista ugyanazokat a (rejtett) Projekt űrlap mezőket állítja, mint a
// részletes tétellista, így a számítás és a mentés változatlan. A varázsló saját része a „varazslo”
// mezőben (JSON, auto) van számon tartva: a válaszok módosítása a kézzel hozzáadott tételeket nem írja felül.
const TETELLISTA_KULCS = 'arajanlat.tetellista-nyitva';
const TETEL_FM = new Set(['kulsoVizFm', 'kulsoSzennyvizFm']); // a folyóméteres mezők beírhatók
const normalSzoveg = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// a mező címkéje (a lista szövege) és ikonja; null, ha ebben az ajánlatban nincs ilyen mező
function tetelMezo(nev) {
  const el = form.elements[nev];
  if (!el || !el.closest?.('.mezolista')) return null;
  const label = el.closest('label');
  const kartya = el.closest('.kartya');
  const ertek = el.tagName === 'SELECT' ? el.value : Number(String(el.value).replace(',', '.')) || 0;
  const van = el.tagName === 'SELECT' ? el.value !== 'nincs' && el.value !== '' : ertek > 0;
  // a listából eltávolított tétel (és a nem látható, pl. B2B szakasz) csak akkor, ha van mennyisége
  if (!van && (allapot.rejtett.includes(nev) || kartya?.hidden)) return null;
  const nevEl = (label?.querySelector('.mezo-nev') ?? label?.querySelector('span:not(.mezo-ikon)'))?.cloneNode(true);
  nevEl?.querySelector('small')?.remove();
  return { nev, el, ertek, van, cimke: (nevEl?.textContent ?? nev).trim(), ikon: label?.querySelector('.mezo-ikon')?.innerHTML ?? '',
    lepes: Number(el.step) || 1, egyseg: label?.dataset.egyseg || (TETEL_FM.has(nev) ? 'fm' : ''), select: el.tagName === 'SELECT' };
}
// egységár a munkadíj-táblázatból (a saját árakkal)
function tetelAr(nev) {
  const [cs, kod] = nev.split('.');
  if (cs === 'kiallasok') return { ar: kiallasAr(kod), egyseg: 'kiállás' };
  if (cs === 'egyeb' && anyagcsomagKod(kod)) return null; // anyagcsomag: nincs munkadíja
  if (nev === 'hotermelo') { const t = munkadijTabla().get(HOTERMELOK[form.elements.hotermelo.value]); return t ? { ar: t.egysegar, egyseg: t.egyseg } : null; }
  const t = munkadijTabla().get(['extra', 'szerelvenyek', 'egyeb'].includes(cs) ? kod : MEZO_KOD[nev]);
  return t ? { ar: t.egysegar, egyseg: t.egyseg } : null;
}
// a mező beállítása (a kereső / a tétellista azonnal ír); ha a varázsló részénél kevesebb marad, a varázsló része is csökken
function tetelBeallit(nev, ertek) {
  const el = form.elements[nev];
  if (!el) return;
  if (el.tagName === 'SELECT') el.value = ertek;
  else {
    const uj = Math.max(0, Math.round((Number(String(ertek).replace(',', '.')) || 0) * 100) / 100);
    el.value = uj ? String(uj) : '';
    const v = vzAllapot();
    if ((v.auto[nev] ?? 0) > uj) {
      if (uj) v.auto[nev] = uj; else delete v.auto[nev];
      form.elements.varazslo.value = JSON.stringify(v);
    }
  }
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
// egy tétel sora (kereső és tétellista): + Hozzáad, kiválasztva − db +; fm-nél beírható, a hőtermelő legördülő
function tetelSorHtml(m, torles = false) {
  const ar = tetelAr(m.nev);
  const arSzoveg = ar ? `${penz(ar.ar)} / ${ar.egyseg}` : '';
  let vezerlo;
  if (m.select) {
    vezerlo = `<select class="bp-valaszt" data-t-valaszt aria-label="${escape(m.cimke)}">${[...m.el.options].map((o) => `<option value="${escape(o.value)}"${o.value === m.el.value ? ' selected' : ''}>${escape(o.textContent)}</option>`).join('')}</select>`;
  } else if (m.lepes !== 1 || m.egyseg === 'fm') {
    vezerlo = `<label class="bp-fm"><input type="number" min="0" step="${m.lepes}" inputmode="decimal" data-t-ertek value="${m.ertek || ''}" placeholder="0" aria-label="${escape(m.cimke)}"> ${escape(m.egyseg || '')}</label>`;
  } else if (m.ertek > 0) {
    vezerlo = `<span class="bp-lepteto"><button type="button" data-t-lep="-1" aria-label="Egyet elvesz: ${escape(m.cimke)}">−</button><b>${m.ertek}</b><button type="button" data-t-lep="1" aria-label="Még egy: ${escape(m.cimke)}">+</button></span>`;
  } else vezerlo = `<button type="button" class="vz-hozzaad" data-t-lep="1" aria-label="Hozzáadás: ${escape(m.cimke)}">+ Hozzáad</button>`;
  const ikonHtml = m.ikon ? `<span class="bp-sor-ikon"><svg class="ikon" viewBox="0 0 24 24" aria-hidden="true">${m.ikon.replace(/^\s*<svg[^>]*>|<\/svg>\s*$/g, '')}</svg></span>` : '';
  return `<li class="bp-sor${m.van ? ' van' : ''}" data-t-nev="${escape(m.nev)}">${ikonHtml}
    <span class="bp-sor-nev"><b>${escape(m.cimke)}</b>${arSzoveg ? `<small>${escape(arSzoveg)}</small>` : ''}</span>${vezerlo}
    ${torles ? `<button type="button" class="ft-torol" data-t-torol aria-label="Törlés: ${escape(m.cimke)}">×</button>` : ''}</li>`;
}
const tetelMezoNevek = () => [...new Set([...form.querySelectorAll('.mezolista input[type=number][name], .mezolista select[name]')].map((el) => el.name))];
const keziSorok = () => allapot.keziMunkadij.map((m, i) => ({ m, i })).filter(({ m }) => String(m.nev ?? '').trim() || Number(m.osszeg));

// ---- a harmonika ----
const vzAllapot = () => valaszokBeolvas(form.elements.varazslo?.value);
const VZ_CIM = { 1: 'Munka jellege', 2: 'Mely fázisok kellenek?', 3: 'Válaszd ki a szerelvényeket', 4: 'Fűtés és kazánház' };
const VZ_ROVID = { 1: 'Munka jellege', 2: 'Fázisok', 3: 'Szerelvények', 4: 'Fűtés' };
const vzValaszolt = (v) => ({ 1: Boolean(v.jelleg), 2: Boolean(v.kesz[2]), 3: Boolean(v.kesz[3]), 4: Boolean(v.kesz[4]) });
const vzElso = (v) => { const a = vzValaszolt(v); return [1, 2, 3, 4].find((n) => !a[n]) ?? 0; };
function vzSorok(csop, tomb, forras) {
  return `<ul class="vz-sorok">${tomb.map((x) => {
    const n = Number(forras[x.kod]) || 0;
    const k = `${csop}:${x.kod}`;
    return `<li class="vz-sor${n ? ' van' : ''}">
      <label class="vz-sor-nev"><input type="checkbox" data-vz-pipa="${k}"${n ? ' checked' : ''}><span class="bp-sor-ikon">${ikon(x.ikon)}</span><b>${escape(x.nev)}</b>${x.egyseg && x.egyseg !== 'db' ? `<small>${escape(x.egyseg)}</small>` : ''}</label>
      ${n ? `<span class="bp-lepteto"><button type="button" data-vz-lep="${k}:-1" data-fokusz="${k}:-1" aria-label="Egyet elvesz: ${escape(x.nev)}">−</button><b>${n}</b><button type="button" data-vz-lep="${k}:1" data-fokusz="${k}:1" aria-label="Még egy: ${escape(x.nev)}">+</button></span>`
        : `<button type="button" class="vz-hozzaad" data-vz-lep="${k}:1" data-fokusz="${k}:1" aria-label="Hozzáadás: ${escape(x.nev)}">+ Hozzáad</button>`}
    </li>`;
  }).join('')}</ul>`;
}
function vzTartalom(n, v) {
  if (n === 1) return `<div class="vz-chipek" role="radiogroup" aria-label="Munka jellege">${JELLEGEK.map((j) => `<button type="button" role="radio" aria-checked="${v.jelleg === j.kod}" data-vz-jelleg="${j.kod}" data-fokusz="j:${j.kod}">${escape(j.nev)}</button>`).join('')}</div>`;
  if (n === 2) return `<div class="vz-chipek" role="group" aria-label="Fázisok">${FAZISOK.map((f) => `<button type="button" aria-pressed="${v.fazisok.includes(f.kod)}" data-vz-fazis="${f.kod}" data-fokusz="f:${f.kod}">${escape(f.nev)}</button>`).join('')}</div>
    <button type="button" class="vz-tovabb" data-vz-tovabb="2">Tovább</button>`;
  if (n === 3) return `${vzSorok('szerelvenyek', SZERELVENYEK, v.szerelvenyek)}<button type="button" class="vz-tovabb" data-vz-tovabb="3">Tovább</button>`;
  const ures = !Object.values(v.futes).some((x) => Number(x) > 0);
  return `${vzSorok('futes', FUTES, v.futes)}<button type="button" class="vz-tovabb${ures ? ' button' : ''}" data-vz-tovabb="4">${ures ? 'Kihagyom' : 'Kész'}</button>`;
}
function varazsloRajzol(kenyszer = false) {
  const hely = $('vz-kerdesek');
  if (!hely || !form.elements.varazslo) return;
  const v = vzAllapot();
  const nyitott = VZ.nyitott ?? vzElso(v);
  const kulcs = `${form.elements.varazslo.value}|${nyitott}`;
  if (!kenyszer && kulcs === VZ.utolso) return;
  VZ.utolso = kulcs;
  const fokusz = document.activeElement?.closest?.('#vz-kerdesek [data-fokusz]')?.dataset.fokusz;
  const a = vzValaszolt(v);
  hely.innerHTML = [1, 2, 3, 4].map((n) => {
    const ny = n === nyitott;
    const kesz = a[n] && !ny;
    const halvany = n === 4 && !a[3] && !ny;
    const fej = kesz
      ? `<span class="vz-pipa" aria-hidden="true">✓</span><span class="vz-fej-szoveg"><b>${VZ_ROVID[n]}:</b> ${escape(osszegzes(v, n))}</span>`
      : `<span class="vz-szam" aria-hidden="true">${n}</span><span class="vz-fej-szoveg">${n}. ${VZ_CIM[n]}${n === 4 ? ' <small>(opcionális)</small>' : ''}</span>`;
    return `<div class="vz-kerdes${ny ? ' nyitva' : ''}${kesz ? ' kesz' : ''}${halvany ? ' halvany' : ''}" data-vz="${n}">
      <button type="button" class="vz-fej" data-vz-nyit="${n}" data-fokusz="fej${n}" aria-expanded="${ny}">${fej}<span class="vz-nyil" aria-hidden="true">›</span></button>
      ${ny ? `<div class="vz-tartalom">${vzTartalom(n, v)}</div>` : ''}
    </div>`;
  }).join('');
  if (fokusz) hely.querySelector(`[data-fokusz="${CSS.escape(fokusz)}"]`)?.focus({ preventScroll: true });
}
// a válaszok mentése: a varázsló régi része helyére az új kerül, a kézi rész marad
function vzMent(v) {
  const uj = Object.fromEntries(Object.entries(varazsloTetelek(v)).filter(([m]) => form.elements[m]));
  const most = {};
  for (const m of new Set([...Object.keys(v.auto), ...Object.keys(uj)])) most[m] = Number(String(form.elements[m]?.value ?? '').replace(',', '.')) || 0;
  for (const [m, x] of Object.entries(autoAlkalmaz(most, v.auto, uj))) { const el = form.elements[m]; if (el) el.value = x ? String(x) : ''; }
  v.auto = uj;
  form.elements.varazslo.value = JSON.stringify(v);
  form.dispatchEvent(new Event('input'));
  varazsloRajzol(true);
}
$('varazslo')?.addEventListener('click', (ev) => {
  const v = vzAllapot();
  const ny = ev.target.closest('[data-vz-nyit]');
  if (ny) {
    const n = Number(ny.dataset.vzNyit);
    VZ.nyitott = (VZ.nyitott ?? vzElso(v)) === n ? 0 : n;
    varazsloRajzol(true);
    return;
  }
  const j = ev.target.closest('[data-vz-jelleg]');
  if (j) {
    v.jelleg = j.dataset.vzJelleg;
    if (!v.kesz[2]) v.fazisok = [...(JELLEGEK.find((x) => x.kod === v.jelleg)?.fazisok ?? [])];
    VZ.nyitott = 2;
    vzMent(v);
    $('vz-kerdesek').querySelector('[data-vz="2"] [data-vz-fazis]')?.focus({ preventScroll: true });
    return;
  }
  const f = ev.target.closest('[data-vz-fazis]');
  if (f) {
    const k = f.dataset.vzFazis;
    v.fazisok = v.fazisok.includes(k) ? v.fazisok.filter((x) => x !== k) : [...v.fazisok, k];
    vzMent(v);
    return;
  }
  const t = ev.target.closest('[data-vz-tovabb]');
  if (t) {
    const n = Number(t.dataset.vzTovabb);
    v.kesz[n] = true;
    VZ.nyitott = [n + 1, n + 2, n + 3].find((k) => k <= 4 && !vzValaszolt(v)[k]) ?? 0;
    vzMent(v);
    $('vz-kerdesek').querySelector('.vz-kerdes.nyitva .vz-fej, [data-vz="4"] .vz-fej')?.focus({ preventScroll: true });
    return;
  }
  const l = ev.target.closest('[data-vz-lep]');
  if (l) {
    const [csop, kod, d] = l.dataset.vzLep.split(':');
    v[csop][kod] = Math.max(0, (Number(v[csop][kod]) || 0) + Number(d));
    if (!v[csop][kod]) delete v[csop][kod];
    vzMent(v);
  }
});
$('varazslo')?.addEventListener('change', (ev) => {
  const p = ev.target.closest('[data-vz-pipa]');
  if (!p) return;
  const v = vzAllapot();
  const [csop, kod] = p.dataset.vzPipa.split(':');
  if (p.checked) v[csop][kod] = Math.max(1, Number(v[csop][kod]) || 0); else delete v[csop][kod];
  vzMent(v);
  $('vz-kerdesek').querySelector(`[data-vz-pipa="${CSS.escape(p.dataset.vzPipa)}"]`)?.focus({ preventScroll: true });
});

// ---- extra tétel kereső (fiók) ----
const FK_KAT = { kiallasok: 'alap', 'viz-lista': 'alap', 'gerinc-lista': 'alap', szerelvenyek: 'szerelv', 'futes-lista': 'futes' };
let fkKat = '';
function keresoRajzol() {
  const ul = $('fk-lista');
  if (!ul) return;
  const q = normalSzoveg($('fk-kereso').value.trim());
  const lista = tetelMezoNevek()
    .filter((n) => !fkKat || (FK_KAT[form.elements[n].closest('.mezolista')?.id] ?? 'egyeb') === fkKat)
    .map(tetelMezo).filter(Boolean)
    .filter((m) => !q || normalSzoveg(m.cimke).includes(q));
  ul.innerHTML = lista.length ? lista.map((m) => tetelSorHtml(m)).join('') : '<li class="muted bp-ures">Nincs ilyen tétel. Lent kézi tételt is felvehetsz.</li>';
}
$('fk-kereso')?.addEventListener('input', keresoRajzol);
$('ao-fiok-kereso')?.addEventListener('click', (ev) => {
  const k = ev.target.closest('[data-fk-kat]');
  if (!k) return;
  fkKat = k.dataset.fkKat;
  for (const b of document.querySelectorAll('[data-fk-kat]')) b.setAttribute('aria-pressed', String(b === k));
  keresoRajzol();
});
$('fk-kezi-urlap')?.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const f = ev.target.elements;
  const nev = f.nev.value.trim().replace(/\s+/g, ' ');
  const mennyiseg = Math.round((Number(String(f.mennyiseg.value).replace(',', '.')) || 0) * 100) / 100;
  const egysegar = Math.round(Number(f.egysegar.value) || 0);
  if (!nev || !(mennyiseg > 0)) return;
  allapot.keziMunkadij.push({ nev, mennyiseg, egysegar, osszeg: Math.round(mennyiseg * egysegar), source: 'manual' });
  ment(KEZI_MUNKA_KULCS, allapot.keziMunkadij);
  megjelenitKeziMunkadij();
  frissit();
  ev.target.reset();
  f.mennyiseg.value = '1';
  uzenetToast(`Hozzáadva: ${nev}`);
});

// ---- az ajánlat tételei (alsó sáv kapszula + fiók) ----
function tetelekRajzol() {
  const ul = $('ft-lista');
  if (!ul) return;
  const mezok = tetelMezoNevek().map(tetelMezo).filter((m) => m?.van);
  const kezi = keziSorok();
  kiir('ft-al', `Munkadíj összesen: ${penz(allapot.munkadij?.osszesen ?? 0)}`);
  $('ft-figy').innerHTML = figyelmeztetesHtml(allapot.munkadij?.figyelmeztetesek ?? []);
  ul.innerHTML = mezok.map((m) => tetelSorHtml(m, true)).join('') + kezi.map(({ m, i }) => {
    const q = Number(m.mennyiseg) || 0;
    return `<li class="bp-sor van" data-kezi="${i}"><span class="bp-sor-ikon">${ikon('ceruza')}</span>
      <span class="bp-sor-nev"><b>${escape(m.nev || 'Munkadíj')}</b><small>Kézi tétel · ${penz(Math.round(Number(m.osszeg) || 0))}</small></span>
      ${q && Number(m.egysegar) >= 0 && m.egysegar !== undefined ? `<span class="bp-lepteto"><button type="button" data-kezi-lep="-1" aria-label="Egyet elvesz">−</button><b>${String(q).replace('.', ',')}</b><button type="button" data-kezi-lep="1" aria-label="Még egy">+</button></span>` : ''}
      <button type="button" class="ft-torol" data-kezi-torol aria-label="Törlés: ${escape(m.nev || 'Munkadíj')}">×</button></li>`;
  }).join('') || '<li class="muted bp-ures">Még nincs tétel. Válaszolj a kérdésekre, vagy keress egy tételt.</li>';
}
function tetelSavFrissit() {
  const db = tetelMezoNevek().map(tetelMezo).filter((m) => m?.van).length + keziSorok().length;
  kiir('also-tetelek-szoveg', `${db} tétel · ${penz(allapot.munkadij?.osszesen ?? 0)}`);
  if (!$('ao-fiok-tetelek')?.hidden) tetelekRajzol();
  if (!$('ao-fiok-kereso')?.hidden) keresoRajzol();
}
// a kereső és a tétellista sorai: azonnal írnak a Projekt mezőibe
for (const id of ['fk-lista', 'ft-lista']) {
  $(id)?.addEventListener('click', (ev) => {
    const li = ev.target.closest('[data-t-nev]');
    if (li) {
      const nev = li.dataset.tNev;
      const lep = ev.target.closest('[data-t-lep]');
      if (lep) {
        tetelBeallit(nev, (Number(String(form.elements[nev].value).replace(',', '.')) || 0) + Number(lep.dataset.tLep));
        $(id).querySelector(`[data-t-nev="${CSS.escape(nev)}"] [data-t-lep="1"]`)?.focus({ preventScroll: true });
      }
      if (ev.target.closest('[data-t-torol]')) tetelBeallit(nev, form.elements[nev].tagName === 'SELECT' ? 'nincs' : 0);
      return;
    }
    const k = ev.target.closest('[data-kezi]');
    if (!k) return;
    const m = allapot.keziMunkadij[Number(k.dataset.kezi)];
    if (!m) return;
    if (ev.target.closest('[data-kezi-torol]')) allapot.keziMunkadij.splice(Number(k.dataset.kezi), 1);
    const kl = ev.target.closest('[data-kezi-lep]');
    if (kl) {
      const q = Math.max(0, (Number(m.mennyiseg) || 0) + Number(kl.dataset.keziLep));
      if (q) { m.mennyiseg = q; m.osszeg = Math.round(q * (Number(m.egysegar) || 0)); } else allapot.keziMunkadij.splice(Number(k.dataset.kezi), 1);
    }
    ment(KEZI_MUNKA_KULCS, allapot.keziMunkadij);
    megjelenitKeziMunkadij();
    frissit();
  });
  $(id)?.addEventListener('change', (ev) => {
    const li = ev.target.closest('[data-t-nev]');
    if (li && ev.target.matches('[data-t-valaszt], [data-t-ertek]')) tetelBeallit(li.dataset.tNev, ev.target.value);
  });
}
document.addEventListener('click', (ev) => {
  const ny = ev.target.closest('[data-ao-fiok-nyit="kereso"], [data-ao-fiok-nyit="tetelek"]');
  if (!ny) return;
  if (ny.dataset.aoFiokNyit === 'kereso') { keresoRajzol(); setTimeout(() => $('fk-kereso')?.focus({ preventScroll: true }), 0); } else tetelekRajzol();
}, true);
// „Részletes tétellista (haladó)”: a régi, kategóriás tétellista (saját kiállás, új munka, gerinc…) – alapból rejtve
function tetellistaAllit() {
  const nyitva = betoltMentett(TETELLISTA_KULCS) === true;
  $('nezet-projekt').classList.toggle('bp-lista-rejtve', !nyitva);
  const lg = document.querySelector('[data-bp-lista]');
  if (lg) { lg.setAttribute('aria-expanded', String(nyitva)); lg.textContent = nyitva ? 'Részletes tétellista elrejtése' : 'Részletes tétellista (haladó)'; }
  racsArvaJeloles();
}
document.querySelector('[data-bp-lista]')?.addEventListener('click', () => { ment(TETELLISTA_KULCS, betoltMentett(TETELLISTA_KULCS) !== true); tetellistaAllit(); });

// ---- Új ajánlat: „Hogyan kezdjük?” (Gyors kalkuláció · Felmérés rögzítése · sablonok · korábbi ajánlat másolása) ----
// A gyorssablonok néhány tipikus tételt töltenek be (a munkadíj-táblázat / kiállás-könyvtár meglévő kódjaival).
const GYORS_SABLONOK = [
  { id: 'gy-panel', nev: 'Panel alap', adat: { projekt: { kiallasok: { wc_tartaly: 1, zuhanyzo: 1, mosdo: 1, mosogep: 1 } } } },
  { id: 'gy-kad', nev: 'Kádcsere', adat: { projekt: { szerelvenyek: { kad_hagyomanyos: 1, csaptelep: 1 }, extra: { sarokszelep_csere: 2 } } } },
  { id: 'gy-radiator', nev: 'Radiátorcsere', adat: { projekt: { extra: { radiator_csere_kotestav: 1, radiatorszelep_csere: 1, termofej_szereles: 1, futes_nyomasproba_uzem: 1 } } } },
];
function ajanlatKlon(r) { return ajanlatKlonozas(r, maISO()); } // src/teendok.js
const tetelSzam = (adat) => {
  let n = 0;
  const bejar = (o) => { for (const v of Object.values(o ?? {})) { if (v && typeof v === 'object') bejar(v); else if (Number(v) > 0) n++; } };
  bejar(adat?.projekt);
  return n + (adat?.plusz?.length ?? 0) + (adat?.keziMunkadij?.length ?? 0);
};
// „Hogyan kezdjük?” – fordított logika: előbb a tételek és az ár, az ügyfél a végén (vagy felmérés rögzítése).
const UV_IKON = {
  racs: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h7v12M10 14h11M15 3v6h6"/></svg>',
  naptarTu: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="15" height="14" rx="2"/><path d="M3 10h15M7.5 3v4M13.5 3v4"/><path d="M19 13.5a2.6 2.6 0 0 0-2.6 2.6c0 2 2.6 4.4 2.6 4.4s2.6-2.4 2.6-4.4a2.6 2.6 0 0 0-2.6-2.6z"/><circle cx="19" cy="16.1" r=".8"/></svg>',
  nyil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  vissza: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
};
function ujAjanlat() {
  const sajat = sablonok();
  const sablonLista = [...GYORS_SABLONOK, ...sajat];
  let anyagMod = ''; // '' = anyaggal együtt, 'munkadij' = csak munkadíj
  let lap = 'fo';
  const hatter = document.createElement('div');
  hatter.className = 'parbeszed-hatter bp-lap-hatter uv-hatter';
  hatter.innerHTML = `<div class="bp-lap uj-valaszto" role="dialog" aria-modal="true" aria-labelledby="uv-cim">
      <div class="uv-fej"><button type="button" class="uv-fej-gomb uv-vissza" data-uv-vissza aria-label="Vissza" hidden>${UV_IKON.vissza}</button>
        <h2 id="uv-cim">Új ajánlat</h2><button type="button" class="uv-fej-gomb uv-zar" data-uv-zar aria-label="Bezárás">×</button></div>
      <div class="uv-tartalom"></div>
    </div>`;
  const tartalom = hatter.querySelector('.uv-tartalom');
  const lista = allapot.ajanlatok.filter((r) => !r.regi && r.adat).sort((a, b) => String(b.modositva ?? b.letrehozva ?? '').localeCompare(String(a.modositva ?? a.letrehozva ?? '')));
  const foHtml = () => `<h3 class="uv-focim">Hogyan kezdjük?</h3>
      <div class="szegmens uv-anyag" role="group" aria-label="Mit tartalmaz az ajánlat">
        <button type="button" data-uv-anyag="" aria-pressed="${anyagMod === ''}">Anyaggal együtt</button><button type="button" data-uv-anyag="munkadij" aria-pressed="${anyagMod === 'munkadij'}">Csak munkadíj</button></div>
      <button type="button" class="uv-kartya kiemelt" data-uv-gyors><span class="uv-k-ikon">${UV_IKON.racs}</span>
        <span class="uv-k-szoveg"><b>Gyors kalkuláció</b><small>Előbb a tételek és az ár, ügyfél a végén</small></span><span class="uv-k-nyil">${UV_IKON.nyil}</span></button>
      <button type="button" class="uv-kartya" data-uv-felmeres><span class="uv-k-ikon">${UV_IKON.naptarTu}</span>
        <span class="uv-k-szoveg"><b>Felmérés rögzítése</b><small>Név, cím és időpont felvétele a naptárba</small></span><span class="uv-k-nyil">${UV_IKON.nyil}</span></button>
      <p class="uv-valaszto-vonal"><span>Vagy másolás sablonból</span></p>
      <div class="uv-sablonok" role="group" aria-label="Sablonok">${sablonLista.map((x) => `<button type="button" class="uv-kapszula" data-uv-sablon="${escape(x.id)}">${escape(x.nev)}</button>`).join('')}</div>
      <button type="button" class="link-gomb uv-link" data-uv-masolas>Korábbi ajánlat másolása →</button>
      <button type="button" class="link-gomb uv-regi" data-uv-regi>Kész ajánlat felvétele PDF-ből</button>`;
  const felmeresHtml = () => `<form class="uv-felmeres" autocomplete="off">
      <label class="mezo"><span>Ügyfél neve</span><input name="nev" required placeholder="Pl. Kiss Béla"></label>
      <label class="mezo"><span>Cím</span><input name="cim" required placeholder="Pl. Szombathely, Fő u. 12."></label>
      <label class="mezo"><span>Telefon <small class="muted">(nem kötelező)</small></span><input name="telefon" type="tel" placeholder="Pl. +36 30 123 4567"></label>
      <label class="mezo"><span>Felmérés időpontja</span><input name="idopont" type="datetime-local" required></label>
      <button type="submit" class="button fo-gomb uv-mentes">Felmérés mentése</button>
    </form>`;
  const masolasHtml = () => `<input type="search" class="uv-kereso" placeholder="Keresés: ügyfél, település, munka…" aria-label="Keresés korábbi ajánlatra">
      <p class="muted uv-megj">A tételek átjönnek; a dátum a mai nap, az ügyfél üres, új piszkozatként nyílik.</p>
      <ul class="uv-lista"></ul>`;
  const rajzolLista = () => {
    const ker = hatter.querySelector('.uv-kereso');
    if (!ker) return;
    const q = normalSzoveg(ker.value.trim());
    const talalat = (q ? lista.filter((r) => normalSzoveg([r.ugyfel, r.cim, munkaNeve(r)].join(' ')).includes(q)) : lista).slice(0, q ? 30 : 12);
    hatter.querySelector('.uv-lista').innerHTML = talalat.length ? talalat.map((r) => {
      const mn = munkaNeve(r);
      const varos = varosResz(r.cim) || r.cim || '';
      const db = tetelSzam(r.adat);
      return `<li><button type="button" class="uv-sor" data-uv-masol="${r.id}" aria-label="Másolás új ajánlatként: ${escape(mn || ajanlatCimke(r))}">
        <span class="uv-sor-fo"><b>${escape(mn || ajanlatCimke(r))}</b><small>${escape([mn ? r.ugyfel : '', varos].filter(Boolean).join(' · ') || '–')}</small>
          <small>${db} tétel · ${escape(r.datum ? datumRovid(r.datum) : String(r.letrehozva ?? '').slice(0, 10))}</small></span>
        <span class="uv-sor-jobb"><b>${escape(penz(valosOsszeg(r).vegosszeg ?? 0))}</b><span class="uv-masol" aria-hidden="true">${ikon('masol')}</span></span></button></li>`;
    }).join('') : `<li class="muted bp-ures">${lista.length ? 'Nincs találat.' : 'Még nincs mentett ajánlat.'}</li>`;
  };
  const CIMEK = { fo: 'Új ajánlat', felmeres: 'Felmérés rögzítése', masolas: 'Korábbi ajánlat másolása' };
  const mutat = (uj) => {
    lap = uj;
    hatter.querySelector('#uv-cim').textContent = CIMEK[lap];
    hatter.querySelector('[data-uv-vissza]').hidden = lap === 'fo';
    tartalom.innerHTML = lap === 'felmeres' ? felmeresHtml() : lap === 'masolas' ? masolasHtml() : foHtml();
    if (lap === 'masolas') { rajzolLista(); hatter.querySelector('.uv-kereso').focus({ preventScroll: true }); }
    else if (lap === 'felmeres') hatter.querySelector('[name=nev]').focus({ preventScroll: true });
    else hatter.querySelector('[data-uv-gyors]').focus({ preventScroll: true });
  };
  const zar = () => { hatter.remove(); document.removeEventListener('keydown', esc); };
  const esc = (ev) => { if (ev.key !== 'Escape') return; if (lap !== 'fo') mutat('fo'); else zar(); };
  document.addEventListener('keydown', esc);
  // új munka indítása: mindig lakossági (a B2B az ügyfélsávban állítható), a választott anyag-móddal, ügyfél nélkül
  const indit = async (adat, nev = '') => {
    zar();
    if (!(await mentetlenKezelese('új ajánlat'))) return;
    const a = klon(adat ?? {});
    a.adatok = { ugyfel: {}, ajanlat: { ...(a.adatok?.ajanlat ?? {}), ugyfelTipus: 'lakossagi', anyagMod } };
    munkaBetoltes(a, null);
    nezetValtas('projekt');
    if (nev && !olvasAdatok().ajanlat.munkaNev) munkaNevBeallitas(nev);
  };
  hatter.addEventListener('input', (ev) => { if (ev.target.matches('.uv-kereso')) rajzolLista(); });
  hatter.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const e = ev.target.elements;
    const ugyfel = { nev: e.nev.value.trim(), cim: e.cim.value.trim(), telefon: e.telefon.value.trim() };
    const idopont = e.idopont.value;
    zar();
    if (!(await mentetlenKezelese('új felmérés'))) return;
    munkaBetoltes({ adatok: { ugyfel, ajanlat: { idopontTipus: 'felmeres', idopont, ugyfelTipus: 'lakossagi', anyagMod } } }, null);
    ajanlatMentese();
    const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
    if (r) { r.allapot = 'felmeres'; r.allapotValtozas = mostISO(); ajanlatokMentese(); megjelenitAjanlatAllapot(); megjelenitAjanlatok(); }
    megjelenitKezdolap();
    if (r) adatlapNyitas(r.id); else nezetValtas('naptar');
  });
  hatter.addEventListener('click', async (ev) => {
    if (ev.target === hatter || ev.target.closest('[data-uv-zar]')) { zar(); return; }
    if (ev.target.closest('[data-uv-vissza]')) { mutat('fo'); return; }
    const am = ev.target.closest('[data-uv-anyag]');
    if (am) { anyagMod = am.dataset.uvAnyag; for (const x of hatter.querySelectorAll('[data-uv-anyag]')) x.setAttribute('aria-pressed', String(x === am)); return; }
    if (ev.target.closest('[data-uv-gyors]')) { await indit({}); return; }
    if (ev.target.closest('[data-uv-felmeres]')) { mutat('felmeres'); return; }
    if (ev.target.closest('[data-uv-masolas]')) { mutat('masolas'); return; }
    if (ev.target.closest('[data-uv-regi]')) { zar(); regiAjanlatSzerkeszto(); return; }
    const s = ev.target.closest('[data-uv-sablon]');
    if (s) { const x = sablonLista.find((y) => y.id === s.dataset.uvSablon); if (x) await indit(x.adat, x.nev); return; }
    const m = ev.target.closest('[data-uv-masol]');
    if (m) {
      const r = allapot.ajanlatok.find((x) => x.id === m.dataset.uvMasol);
      if (!r) return;
      zar();
      await sablonBetoltes(ajanlatKlon(r), `${ajanlatCimke(r)} másolata`, { munkaNev: false });
    }
  });
  document.body.append(hatter);
  mutat('fo');
}

function frissit() {
  const p = olvas();
  $('puffer-sor').hidden = p.hotermelo !== 'vegyes';
  $('felar-hsz-sor').hidden = p.hotermelo !== 'hoszivattyu';
  ment(MENTES_KULCS, p);
  b2bFelulet();
  try {
    // lakossági ajánlatnál a B2B tételek nem számítanak (a beírt mennyiség megmarad, ha visszaváltasz)
    const szamolt0 = b2bMod() ? p : { ...p, extra: Object.fromEntries(Object.entries(p.extra ?? {}).filter(([kod]) => allapot.tabla.get(kod)?.kategoria !== 'b2b')) };
    // az anyagcsomagok csak az anyaglistába számítanak, a munkadíjba nem
    const szamolt = { ...szamolt0, egyeb: Object.fromEntries(Object.entries(szamolt0.egyeb ?? {}).filter(([kod]) => !anyagcsomagKod(kod))) };
    allapot.munkadij = szamolMunkadij(szamolt, munkadijTabla());
    // egész forint tételszinten (pl. tört egységárú saját tételnél se csússzon a végösszeg)
    for (const sor of allapot.munkadij.sorok) sor.osszeg = egeszFt(sor.osszeg);
    allapot.munkadij.osszesen = allapot.munkadij.sorok.reduce((t, sor) => t + sor.osszeg, 0);
    // Kézzel írt munkadíj (pl. régebben elfogadott ajánlatból átvéve): külön sorok a munkadíjban.
    for (const [i, m] of allapot.keziMunkadij.entries()) {
      const osszeg = Math.round(Number(m.osszeg) || 0);
      if (!osszeg) continue;
      allapot.munkadij.sorok.push({ kod: `kezi:${i}`, tetel: m.nev || 'Munkadíj', mennyiseg: 1, egyseg: 'tétel', egysegar: osszeg, osszeg, megjegyzes: '' });
      allapot.munkadij.osszesen += osszeg;
    }
    // Az ajánlaton átírt ütem-összeg (pl. alapszerelés 100 000 helyett 120 000): a különbség (+20 000) egy
    // "Egyeztetett módosítás" sor az ütemben, így a munkadíj, az összesítő, a végösszeg és a profit is egyezik.
    // A különbség marad meg, így ha később új tétel kerül az ütembe, annak ára is hozzáadódik.
    const utemek = munkaUtemek(allapot.munkadij, ugyfelAjanlatOpciok(p));
    for (const [kod, elteres] of Object.entries(allapot.utemOsszegek)) {
      const u = utemek.find((x) => x.kod === kod);
      if (!u) continue;
      const kulonbseg = Math.round(Number(elteres) || 0);
      if (!kulonbseg) continue;
      allapot.munkadij.sorok.push({ kod: `korrekcio:${kod}`, tetel: `Egyeztetett módosítás (${u.cim.split(' – ')[0].toLowerCase()})`, mennyiseg: 1, egyseg: 'tétel', egysegar: kulonbseg, osszeg: kulonbseg, megjegyzes: '' });
      allapot.munkadij.osszesen += kulonbseg;
    }
    $('eredmeny').innerHTML = figyelmeztetesHtml(allapot.munkadij.figyelmeztetesek) + munkadijHtml(allapot.munkadij);
    kiir('sum-munkadij', penz(allapot.munkadij.osszesen || 0));
  } catch (err) {
    allapot.munkadij = null;
    $('eredmeny').innerHTML = `<p class="error">${escape(err.message)}</p>`;
  }
  allapot.projekt = p;
  rejtettCsoportokAlkalmaz();
  kitoltesJelolese();
  modositottJeloles();
  rejtettAlkalmaz();
  csempekFrissit();
  varazsloRajzol();
  tetelSavFrissit();
  tetellistaAllit();
  try {
    allapot.anyag = gyujtAnyaglista(p, allapot.konyvtar, allapot.sajatMunkak, allapot.gerincAnyag, allapot.sajatKiallasok);
    // A munkadíj-tételekhez rendelt anyag (pl. WC felszerelés -> nyomólap), a mennyiséggel szorozva.
    for (const m of allapot.munkadij?.sorok ?? []) {
      for (const a of allapot.munkadijFelulirasok[m.kod]?.anyag ?? []) {
        const t = { cikk: a.cikk, egyseg: a.egyseg || 'db' };
        const q = Math.round((Number(a.mennyiseg) || 0) * m.mennyiseg * 1000) / 1000;
        if (!(q > 0)) continue;
        const meglevo = allapot.anyag.sorok.find((s) => tetelKulcs(s) === tetelKulcs(t));
        if (meglevo) meglevo.mennyiseg = Math.round((meglevo.mennyiseg + q) * 1000) / 1000;
        else allapot.anyag.sorok.push({ ...t, mennyiseg: q });
      }
    }
    // a választott csőrendszer (TECE: a Rehau helyett TECE, toldóhüvellyel; Comap: Comap, toldóhüvely és O-tartó nélkül)
    allapot.anyag.sorok = csoRendszerre(allapot.anyag.sorok, p.csoRendszer);
    for (const t of allapot.plusz) {
      if (!(t.mennyiseg > 0)) continue;
      const meglevo = allapot.anyag.sorok.find((s) => tetelKulcs(s) === tetelKulcs(t));
      if (meglevo) meglevo.mennyiseg = Math.round((meglevo.mennyiseg + t.mennyiseg) * 100) / 100;
      else allapot.anyag.sorok.push({ ...t, plusz: true });
    }
    // A bolt PDF-je szerinti mennyiség az irányadó, ha eltér a listától.
    for (const s of allapot.anyag.sorok) {
      const m = allapot.pdfMennyiseg[tetelKulcs(s)];
      if (m !== undefined && !s.plusz && m !== s.mennyiseg) {
        s.listaMennyiseg = s.mennyiseg;
        s.mennyiseg = m;
      }
    }
    // Kézi módosítás az anyaglistán (ennél az ajánlatnál): az az irányadó; 0 = törölve.
    allapot.anyag.torolt = [];
    for (const s of allapot.anyag.sorok) {
      const k = allapot.anyagKezi[tetelKulcs(s)];
      if (k === undefined || s.plusz) continue;
      s.keziElotte = s.mennyiseg;
      s.mennyiseg = k;
    }
    allapot.anyag.torolt = allapot.anyag.sorok.filter((s) => s.mennyiseg === 0 && s.keziElotte !== undefined);
    allapot.anyag.sorok = allapot.anyag.sorok.filter((s) => !(s.mennyiseg === 0 && s.keziElotte !== undefined));
    megjelenitAnyag();
    becsultArakKitoltese();
  } catch (err) {
    allapot.anyag = { sorok: [], figyelmeztetesek: [] };
    $('anyaglista').innerHTML = `<p class="error">${escape(err.message)}</p>`;
  }
  megjelenitArTabla();
  megjelenitKimenetek();
  szakaszOsszegzes();
  if (kezdoLathato()) megjelenitKezdolap();
}

async function betolt(utvonal, nev) {
  // Mindig ellenőrzi, van-e frissebb változat (a táblázatok a webről jönnek, gyorsítótárazva).
  let valasz;
  try { valasz = await fetch(utvonal, { cache: 'no-cache' }); } catch { throw new Error(`A(z) ${nev} nem tölthető be (nincs internetkapcsolat?).`); }
  if (!valasz.ok) throw new Error(`A(z) ${nev} nem tölthető be (${valasz.status}).`);
  return valasz.text();
}

// A cikkszám már nem használt: a korábban mentett adatokból (plusz tételek, csomagok,
// munkák anyaga, ajánlatok) egyszer kitöröljük.
function cikkszamokTorlese() {
  const tisztit = (x) => {
    if (Array.isArray(x)) return x.reduce((v, e) => tisztit(e) || v, false);
    if (!x || typeof x !== 'object') return false;
    let valtozott = 'cikkszam' in x;
    delete x.cikkszam;
    for (const v of Object.values(x)) valtozott = tisztit(v) || valtozott;
    return valtozott;
  };
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const kulcs = localStorage.key(i);
      if (!kulcs?.startsWith('arajanlat.')) continue;
      const szoveg = localStorage.getItem(kulcs);
      if (!szoveg?.includes('cikkszam')) continue;
      const adat = JSON.parse(szoveg);
      if (tisztit(adat)) localStorage.setItem(kulcs, JSON.stringify(adat));
    }
  } catch { /* nem kötelező */ }
}

async function indit() {
  try { await inditBelso(); } finally { indulasAlatt = false; }
}
async function inditBelso() {
  cikkszamokTorlese();
  try { navigator.storage?.persist?.().catch(() => {}); } catch { /* nem kötelező */ }
  // egyszeri: a célok a profitra (a munkáknál a tényleges profit számít, nem a végösszeg)
  try {
    if (!localStorage.getItem('arajanlat.cel-profit-v1')) {
      const l = betoltMentett(CEL_KULCS);
      if (Array.isArray(l) && l.some((c) => c?.mire === 'bevetel')) ment(CEL_KULCS, l.map((c) => (c?.mire === 'bevetel' ? { ...c, mire: 'profit' } : c)));
      localStorage.setItem('arajanlat.cel-profit-v1', '1');
    }
  } catch { /* nem kötelező */ }
  nezetek();
  szakaszokInit();
  try {
    const [tablaCsv, konyvtarCsv, b2bCsv] = await Promise.all([
      betolt('data/munkadij.csv', 'munkadíj-táblázat'),
      betolt('data/kiallas-konyvtar.csv', 'kiállás-könyvtár'),
      betolt('data/b2b-arak.csv', 'B2B árlista').catch(() => ''), // ha nem érhető el, a lakossági rész attól még működik
    ]);
    // a B2B árlista a munkadíj-táblázattal összefésülve (így a munkadijTabla() és a szerkesztés is kezeli)
    allapot.tabla = new Map([...parseMunkadijTabla(tablaCsv), ...(b2bCsv ? parseMunkadijTabla(b2bCsv) : [])]);
    allapot.alapKonyvtar = parseKonyvtar(konyvtarCsv);
  } catch (err) {
    $('eredmeny').innerHTML = `<p class="error">${escape(err.message)}</p>`;
    $('anyaglista').innerHTML = '';
    uzenetToast(`${err.message} Töltsd újra az oldalt.`, 'hiba');
    return;
  }
  allapot.sajatKiallasok = (betoltMentett(SAJAT_KIALLAS_KULCS) ?? []).filter((k) => k?.kod && k?.nev);
  allapot.kiallasNevek = betoltMentett(KIALLAS_NEV_KULCS) ?? {};
  allapot.kiallasArak = betoltMentett(KIALLAS_AR_KULCS) ?? {};
  felepit();
  allapot.sajatMunkak = (betoltMentett(SAJAT_MUNKA_KULCS) ?? []).filter((m) => m?.kod && m?.tetel);
  egyebFelepit({});
  $('uj-munka').addEventListener('click', () => munkaSzerkeszto(null, 'egyeb'));
  for (const b of document.querySelectorAll('#projekt > :not(.sajat-csoport) [data-uj-tetel]')) b.addEventListener('click', () => munkaSzerkeszto(null, b.dataset.ujTetel));
  cimkekFrissitese();
  // Fűtés, szerelvények, gerinc és külső szerelés: a ceruzára, a névre vagy az ikonra koppintva.
  for (const id of ['viz-lista', 'futes-lista', 'szerelvenyek', 'gerinc-lista', 'altalanos-lista', 'b2b-lista', 'anyagcsomag-lista']) {
    $(id).addEventListener('click', async (ev) => {
      const cel = ev.target.closest('.mezo-nev, .mezo-ikon');
      if (!cel) return;
      ev.preventDefault();
      if (cel.closest('label').dataset.munka) { munkaSzerkeszto(cel.closest('label').dataset.munka); return; }
      const nev = cel.closest('label').querySelector('input, select').name;
      if (nev.startsWith('gerinc.')) { gerincSzerkeszto(nev.split('.')[1]); return; }
      const kod = mezoKod(nev);
      if (!kod) {
        await kerdes({ cim: 'Előbb válassz hőtermelőt', szoveg: 'A hőtermelő gépészetének árát és anyagát a kiválasztott típusnál tudod módosítani.',
          gombok: [{ felirat: 'Rendben', ertek: 'ok', stilus: 'masodlagos' }] });
        return;
      }
      tetelSzerkeszto(kod);
    });
  }
  // Kiállás anyagcsomagja: a ceruzára, a névre vagy az ikonra koppintva.
  $('kiallasok').addEventListener('click', (ev) => {
    const cel = ev.target.closest('.mezo-nev, .mezo-ikon');
    if (!cel) return;
    ev.preventDefault();
    const sor = cel.closest('label');
    if (sor.dataset.sajat) sajatKiallasSzerkeszto(sor.dataset.sajat);
    else kiallasSzerkeszto(sor.dataset.kiallas);
  });
  $('uj-kiallas').addEventListener('click', () => sajatKiallasSzerkeszto());
  $('egyeb').addEventListener('click', (ev) => {
    const cel = ev.target.closest('.mezo-nev, .mezo-ikon');
    if (!cel) return;
    ev.preventDefault();
    munkaSzerkeszto(cel.closest('label').dataset.munka);
  });
  allapot.rejtett = (betoltMentett(REJTETT_KULCS) ?? []).filter((x) => typeof x === 'string');
  form.addEventListener('click', (ev) => {
    const g = ev.target.closest('.rejtett-gomb');
    if (g) rejtettVisszaallitas(g.closest('.kartya'));
  });
  csempekInit(form);
  nevJavaslatBekotes();
  aiEsemenyek();
  // munkadíj gyors szerkesztése: az Ajánlat oldal Munkadíj csempéje és az alsó sáv „Munka” összege
  document.addEventListener('click', (ev) => { if (ev.target.closest('[data-munkadij-szerk]')) munkadijAblak(); });
  document.addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches?.('[data-munkadij-szerk]')) { ev.preventDefault(); munkadijAblak(); } });
  const mentett = betoltMentett(MENTES_KULCS);
  if (mentett) kitolt(mentett);
  allapot.arak = betoltMentett(ARAK_KULCS) ?? {};
  allapot.boltok = (betoltMentett(BOLTOK_KULCS) ?? []).filter((b) => b?.id && b?.arak);
  // A PDF-ből korábban tévesen felvett összesítő sorok (nettó/bruttó végösszeg, ÁFA…) törlése.
  allapot.plusz = (betoltMentett(PLUSZ_KULCS) ?? [])
    .filter((t) => t?.cikk && t?.egyseg)
    .filter((t) => !(t.forras === 'pdf' && nemTetelNev(t.cikk)))
    .map((t) => (t.source ? t : { ...t, source: t.forras ? 'auto' : 'manual' })); // sémaverzió 1: auto (bolti PDF) / manual
  ment(PLUSZ_KULCS, allapot.plusz);
  allapot.pdfMennyiseg = betoltMentett(PDF_MENNY_KULCS) ?? {};
  allapot.anyagKezi = betoltMentett(ANYAG_KEZI_KULCS) ?? {};
  allapot.keziMunkadij = (betoltMentett(KEZI_MUNKA_KULCS) ?? []).filter((m) => m && typeof m === 'object').map((m) => ({ ...m, source: m.source ?? 'manual' }));
  { const u = betoltMentett(UGYFEL_SZOVEG_KULCS); allapot.ugyfelSzerkesztett = u?.html ? u : null; }
  { const u = betoltMentett(UTEM_OSSZEG_KULCS); allapot.utemOsszegek = u && typeof u === 'object' ? u : {}; }
  megjelenitKeziMunkadij();
  keziMunkadijEsemenyek();
  allapot.feltoltesek = betoltMentett(FELTOLTES_KULCS) ?? {};
  $('eredmeny-bolti').innerHTML = feltoltesAllapotHtml('bolti');
  $('eredmeny-kedvezmenyes').innerHTML = feltoltesAllapotHtml('kedvezmenyes');
  $('beolvasas-eredmeny').innerHTML = feltoltesAllapotHtml('szoveg');
  kulonFeltoltesNyitas();
  allapot.bovitesek = (betoltMentett(BOVITES_KULCS) ?? []).filter((b) => b?.kiallas && b?.cikk && b?.egyseg && b.mennyiseg > 0);
  allapot.konyvtarFelulirasok = betoltMentett(KONYVTAR_FELULIR_KULCS) ?? {};
  allapot.munkadijFelulirasok = betoltMentett(MUNKADIJ_FELULIR_KULCS) ?? {};
  allapot.gerincAnyag = betoltMentett(GERINC_ANYAG_KULCS) ?? {};
  if (feleslegesFelulirasokTorlese()) konyvtarFrissites();
  cimkekFrissitese(); // a mentett átnevezésekkel
  allapot.konyvtar = felulirtKonyvtar(bovitettKonyvtar(allapot.alapKonyvtar, allapot.bovitesek), allapot.konyvtarFelulirasok);
  pluszEsemenyek();
  anyagNezetBekotes();
  // sémaverzió: a régi (verzió nélküli) ajánlatok kiegészülnek (schemaVersion, tételek source jelölése, egész forint)
  { const m = ajanlatokMigralas(betoltMentett(AJANLATOK_KULCS) ?? []); allapot.ajanlatok = m.ajanlatok; if (m.valtozott && allapot.ajanlatok.length) ment(AJANLATOK_KULCS, allapot.ajanlatok); }
  allapot.bevetelek = (betoltMentett(BEVETEL_KULCS) ?? []).filter((k) => k?.id && Number.isFinite(Number(k.osszeg)));
  allapot.aktualisId = betoltMentett(AKTUALIS_KULCS);
  if (!allapot.ajanlatok.some((a) => a.id === allapot.aktualisId)) allapot.aktualisId = null;
  allapot.arBecsles = betoltMentett(ARBECSLES_KULCS) ?? (allapot.aktualisId ? null : ujBecsles());
  ajanlatEsemenyek();
  gnaptarEsemenyek();
  driveEsemenyek();
  munkaJavaslatEsemeny();
  modulEsemenyek();
  kezdolapEsemenyek();
  feladatEsemenyekBekotes();
  feladatTipusEsemeny();
  tartozasEsemenyekBekotes();
  kozosEsemenyek();
  naptarNezetEsemenyek();
  ugyfelSzerkesztesEsemenyek();
  // Ármemória: ha még üres, a mentett ajánlatok áraiból (régebbitől az újabb felé) és a mostaniakból.
  allapot.armemoria = betoltMentett(ARMEMORIA_KULCS) ?? {};
  if (!Object.keys(allapot.armemoria).length) {
    for (const r of [...allapot.ajanlatok].sort((a, b) => String(a.modositva).localeCompare(String(b.modositva)))) {
      armemoriaRogzites(r.adat?.arak ?? {}, String(r.modositva ?? '').slice(0, 10) || maISO());
    }
    armemoriaRogzites(allapot.arak);
  }
  mentesEmlekezteto();
  navigator.storage?.persist?.().catch(() => {});

  form.addEventListener('input', frissit);
  // Rehau / TECE / Comap: a részletes nézetben és a kompakt Anyag nézet tetején is
  for (const hol of [$('cso-rendszer'), $('an-cso')]) hol.addEventListener('click', (ev) => {
    const g = ev.target.closest('[data-cso-rendszer]');
    if (!g) return;
    form.elements.csoRendszer.value = g.dataset.csoRendszer;
    form.dispatchEvent(new Event('input')); // mint a többi mező: frissítés és automatikus mentés
  });
  $('bolt-kuldes').addEventListener('click', (ev) => { ev.stopPropagation(); boltKuldes(); });
  $('beolvas').addEventListener('click', beolvas);
  $('pdf-egyutt').addEventListener('change', (ev) => {
    const fajlok = [...(ev.target.files ?? [])];
    ev.target.value = '';
    if (fajlok.length) pdfEgyuttFeltoltes(fajlok);
  });
  for (const mezo of ['bolti', 'kedvezmenyes']) {
    $(`pdf-${mezo}`).addEventListener('change', (ev) => {
      const fajl = ev.target.files?.[0];
      ev.target.value = '';
      if (fajl) pdfFeltoltes(mezo, fajl);
    });
  }
  $('ar-tabla').addEventListener('input', (ev) => {
    const el = ev.target;
    if (!el.dataset.kulcs) return;
    const n = parseSzam(el.value);
    const ar = { ...allapot.arak[el.dataset.kulcs] };
    if (el.value.trim() === '' || Number.isNaN(n)) delete ar[el.dataset.mezo];
    else ar[el.dataset.mezo] = n;
    allapot.arak[el.dataset.kulcs] = ar;
    becslesLevetel(el.dataset.kulcs, [el.dataset.mezo]);
    el.closest('td')?.querySelector('.ar-forras')?.remove();
    el.classList.remove('becsult');
    el.classList.toggle('hibas', el.value.trim() !== '' && Number.isNaN(n));
    ment(ARAK_KULCS, allapot.arak);
    megjelenitKimenetek();
  });
  $('ar-tabla').addEventListener('change', (ev) => {
    const k = ev.target.dataset?.kulcs;
    if (k && allapot.arak[k]) armemoriaRogzites({ [k]: allapot.arak[k] });
  });
  $('ar-szakasz').addEventListener('click', (ev) => { if (ev.target.closest('#korabbi-arak')) korabbiArakBeirasa(); });
  boltEsemenyek();
  $('mentes-most').addEventListener('click', () => { nezetValtas('beallitasok'); $('mentes-fajlba').click(); });
  $('mentes-kesobb').addEventListener('click', () => {
    try { localStorage.setItem(MENTES_HALASZT_KULCS, String(Date.now() + 3 * 86400000)); } catch { /* nem kötelező */ }
    mentesEmlekezteto();
  });
  $('ar-szakasz').addEventListener('click', (ev) => {
    const b = ev.target.closest('.feltoltes-torles');
    if (b) feltoltesTorles(b.dataset.forras);
  });
  $('arak-torlese').addEventListener('click', async () => {
    if (!(await megerosit('Árak törlése', 'Törlöd az összes beírt árat és a PDF szerinti mennyiségeket? A PDF-ből felvett plusz tételek megmaradnak, azokat a Plusz tételeknél törölheted.'))) return;
    allapot.arak = {};
    allapot.pdfMennyiseg = {};
    allapot.feltoltesek = {};
    allapot.arBecsles = allapot.arBecsles ? { be: false, tetelek: {} } : null; // a „Korábbi árak beírása” gombbal visszahozható
    ment(ARBECSLES_KULCS, allapot.arBecsles);
    ment(FELTOLTES_KULCS, allapot.feltoltesek);
    ment(ARAK_KULCS, allapot.arak);
    ment(PDF_MENNY_KULCS, allapot.pdfMennyiseg);
    frissit();
    for (const id of ['beolvasas-eredmeny', 'eredmeny-bolti', 'eredmeny-kedvezmenyes']) $(id).innerHTML = '';
    megjelenitArTabla(true);
    megjelenitKimenetek();
  });
  const mentettAdatok = betoltMentett(ADATOK_KULCS) ?? {};
  kitoltAdatok({ ...mentettAdatok, ajanlat: { datum: maISO(), ervenyesNap: ALAP_ERVENYES_NAP, ...mentettAdatok.ajanlat } });
  let elonezetIdozito = null;
  const adatokValtozas = () => {
    idopontMezoIgazitas();
    ment(ADATOK_KULCS, olvasAdatok());
    ugyfelEmailFrissites();
    ugyfelSavFrissites();
    clearTimeout(elonezetIdozito);
    elonezetIdozito = setTimeout(megjelenitKimenetek, 300);
  };
  adatokForm.addEventListener('input', adatokValtozas);
  // A saját adatok és az állandó szövegek a Beállításokban vannak (form="adatok"), az eseményük oda buborékol.
  $('nezet-beallitasok').addEventListener('input', (ev) => { if (ev.target.form === adatokForm) adatokValtozas(); });
  // Az ügyfélnek küldött e-mail után a mentett ajánlat "Ajánlat elküldve" állapotba kerül (ha még folyamatban volt).
  $('email-ugyfel').addEventListener('click', () => {
    ugyfelEmailFrissites();
    kuldottMentes();
    const r = allapot.ajanlatok.find((x) => x.id === allapot.aktualisId);
    if (r && allapotAdat(r.allapot).csoport === 'folyamatban') {
      r.allapot = 'elkuldve';
      r.modositva = mostISO();
      r.allapotValtozas = mostISO();
      ajanlatokMentese();
      megjelenitAjanlatAllapot();
      megjelenitAjanlatok();
    }
  });
  adatokForm.addEventListener('submit', (ev) => ev.preventDefault());

  // A böngésző saját Nyomtatás menüjéből az ügyfélajánlat készül.
  let gombbol = false;
  // PDF: az app maga készíti el a fájlt (a kezdőképernyős appban a nyomtatás nem működik); ha nem sikerül, nyomtatás.
  const pdf = async (tipus, gomb = null) => {
    gombbol = true;
    nyomtat(tipus);
    if (tipus === 'ugyfel') kuldottMentes();
    const felirat = gomb?.lastChild?.textContent;
    if (gomb) { gomb.disabled = true; gomb.lastChild.textContent = 'PDF készül…'; }
    try {
      const fajl = await pdfKeszit($('nyomtat').innerHTML, fajlnev(tipus === 'belso' ? 'Belso_osszesito' : 'Arajanlat', olvasAdatok()));
      return fajl;
    } catch (err) {
      console.warn(err);
      uzenetToast(`A PDF nem készült el (${err?.message || 'ismeretlen hiba'}). Megnyílik a nyomtatás.`, 'hiba');
      window.print();
      return null;
    } finally {
      gombbol = false;
      document.title = eredetiCim;
      if (gomb) { gomb.disabled = false; gomb.lastChild.textContent = felirat; }
    }
  };
  const pdfAtadas = async (fajl) => {
    if (!fajl) return;
    if (!pdfMegoszthato(fajl) || !matchMedia('(pointer: coarse)').matches) { pdfLetoltes(fajl); return; }
    // Telefonon: a megosztás menüből a Fájlokba menthető vagy közvetlenül e-mailhez csatolható.
    const v = await kerdes({
      cim: 'Kész a PDF',
      szoveg: `${fajl.name} (${Math.max(1, Math.round(fajl.size / 1024))} kB). A Megosztás menüben a „Mentés a Fájlokba” vagy közvetlenül a Mail / Gmail / Viber választható.`,
      gombok: [{ felirat: 'Megosztás / mentés', ertek: 'megoszt', stilus: 'fo' }, { felirat: 'Letöltés', ertek: 'letolt', stilus: 'masodlagos' }],
    });
    if (v === 'megoszt') { try { await navigator.share({ files: [fajl], title: fajl.name }); } catch { /* megszakítva */ } }
    else if (v === 'letolt') pdfLetoltes(fajl);
  };
  $('pdf-ugyfel').addEventListener('click', async () => pdfAtadas(await pdf('ugyfel', $('pdf-ugyfel'))));
  $('ajanlat-kesz').addEventListener('click', () => ajanlatKeszKuldes(pdf));
  $('pdf-belso').addEventListener('click', async () => pdfAtadas(await pdf('belso', $('pdf-belso'))));
  window.addEventListener('beforeprint', () => { if (!gombbol) nyomtat('ugyfel'); });
  window.addEventListener('afterprint', () => { gombbol = false; document.title = eredetiCim; });

  frissit();
  megjelenitPlusz();
  megjelenitAjanlatAllapot();
  megjelenitAjanlatok();
  listakCsukasa();
  kozosInit();
  wsInit();
  document.addEventListener('click', (ev) => {
    const g = ev.target.closest('.tobb-gomb');
    if (g) listaAllitas(g.dataset.lista, g.getAttribute('aria-expanded') === 'true');
  });

}

indit();
