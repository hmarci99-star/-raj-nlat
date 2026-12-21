// A Kezdőlap pénzügyi áttekintése: közelgő tételek és a legutóbbi mozgások egy listában.
// Tiszta függvények (a "ma" kívülről jön); a számítás ugyanaz, mint a Bevétel oldalon.

import { ajanlatCimke } from './sema.js';
import { elfogadott, profit, valosOsszeg, kivitelezesIdo, munkaNeve } from './ajanlatok.js';
import { teljesitesNapja, teljesult } from './bevetel.js';
import { napHozzaad } from './tartozasok.js';

const nap = (iso) => String(iso || '').slice(0, 10);
const nev = (a) => ajanlatCimke(a);

// Közelgő: a következő `napok` nap munkái (kezdés szerint; a most zajlók is), a nyitott részletek és tartozások
// határidővel (a lejártak is). Visszaad: [{ tipus: 'munka'|'reszlet'|'tartozas', id, ajanlatId?, nev, al, datum, osszeg, elojel: 1|-1|0, lejart, most }]
export function kozelgoTetelek(ajanlatok, tartozasok, ma, napok = 14) {
  const ig = napHozzaad(ma, napok);
  const lista = [];
  for (const a of ajanlatok) {
    if (!elfogadott(a.allapot) || a.allapot === 'kesz') continue;
    const aj = a.adat?.adatok?.ajanlat ?? {};
    if (aj.idopontTipus === 'kivitelezes' && aj.idopont && !teljesult(a, ma)) {
      const kezd = nap(aj.idopont);
      const vege = teljesitesNapja(a) || kezd;
      if (kezd <= ig && vege >= ma) {
        lista.push({ tipus: 'munka', id: a.id, ajanlatId: a.id, nev: nev(a), al: kezd <= ma ? 'most zajlik' : 'munka kezdése',
          datum: kezd < ma ? ma : kezd, osszeg: valosOsszeg(a).vegosszeg || 0, elojel: 0, lejart: false, most: kezd <= ma });
      }
    }
  }
  for (const a of ajanlatok) {
    if (!elfogadott(a.allapot) || !Array.isArray(a.reszletek)) continue;
    for (const r of a.reszletek) {
      if (r.fizetve || !r.hatarido || nap(r.hatarido) > ig) continue;
      lista.push({ tipus: 'reszlet', id: r.id, ajanlatId: a.id, nev: nev(a), al: r.nev || 'részlet', datum: nap(r.hatarido),
        osszeg: Number(r.osszeg) || 0, elojel: 1, lejart: nap(r.hatarido) < ma, most: false });
    }
  }
  for (const t of tartozasok) {
    if (t.kifizetve || !t.hatarido || nap(t.hatarido) > ig) continue;
    const nekem = t.irany === 'nekem';
    lista.push({ tipus: 'tartozas', id: t.id, nev: t.kinek || (nekem ? 'ügyfél' : 'bolt'), al: nekem ? 'tartozik nekem' : 'fizetendő',
      datum: nap(t.hatarido), osszeg: Number(t.osszeg) || 0, elojel: nekem ? 1 : -1, lejart: nap(t.hatarido) < ma, most: false });
  }
  return lista.sort((x, y) => x.datum.localeCompare(y.datum) || (y.most ? 1 : 0) - (x.most ? 1 : 0));
}

// Legutóbbi mozgások (legfrissebb elöl): a befejezett munkák profitja, a kézi bevételek / kiadások, és tájékoztatásul
// a befizetett részletek és a rendezett tartozások. `szamit`: beleszámít-e a profitba (a részlet / tartozás csak pénzmozgás).
// Visszaad: [{ tipus: 'munka'|'kezi'|'reszlet'|'tartozas', id, ajanlatId?, nev, al, datum, osszeg, elojel, szamit }]
export function mozgasok(ajanlatok, kezi, tartozasok, ma, { limit = Infinity } = {}) {
  const lista = [];
  for (const a of ajanlatok) {
    if (!elfogadott(a.allapot)) continue;
    if (teljesult(a, ma)) {
      let d = teljesitesNapja(a);
      if (a.allapot === 'kesz' && (!d || d > ma)) d = nap(a.allapotValtozas || a.modositva) || d;
      const vo = valosOsszeg(a);
      lista.push({ tipus: 'munka', id: a.id, ajanlatId: a.id, nev: nev(a), al: 'munka kész · profit', datum: nap(d), osszeg: profit(vo), elojel: 1, szamit: true });
    }
    for (const r of Array.isArray(a.reszletek) ? a.reszletek : []) {
      if (!r.fizetve || nap(r.fizetve) > ma) continue;
      lista.push({ tipus: 'reszlet', id: r.id, ajanlatId: a.id, nev: nev(a), al: `${r.nev || 'részlet'} befizetve`, datum: nap(r.fizetve), osszeg: Number(r.osszeg) || 0, elojel: 0, szamit: false });
    }
  }
  for (const k of kezi) {
    if (nap(k.datum) > ma) continue;
    const o = Number(k.osszeg) || 0;
    lista.push({ tipus: 'kezi', id: k.id, nev: k.nev || (o < 0 ? 'Kiadás' : 'Bevétel'), al: o < 0 ? 'kiadás' : 'kézi bevétel', datum: nap(k.datum), osszeg: Math.abs(o), elojel: o < 0 ? -1 : 1, szamit: true });
  }
  for (const t of tartozasok) {
    if (!t.kifizetve) continue;
    const nekem = t.irany === 'nekem';
    const d = nap(t.kifizetveDatum || t.datum);
    if (!d || d > ma) continue;
    lista.push({ tipus: 'tartozas', id: t.id, nev: t.kinek || (nekem ? 'ügyfél' : 'bolt'), al: nekem ? 'tartozás befolyt' : 'bolti számla kifizetve', datum: d, osszeg: Number(t.osszeg) || 0, elojel: 0, szamit: false });
  }
  return lista.sort((x, y) => y.datum.localeCompare(x.datum)).slice(0, limit);
}

// Figyelmeztető kártyák: kezdés nélküli munkák, döntésre váró ajánlatok, lejárt tartozások (nekem).
// Visszaad: [{ kod, cim, al, ugras }] – csak a nem üresek.
export function figyelmeztetesek(ajanlatok, tartozasok, ma) {
  const ki = [];
  const nincsKezdes = ajanlatok.filter((a) => elfogadott(a.allapot) && !['kesz', 'kivitelezes'].includes(a.allapot) && !a.adat?.adatok?.ajanlat?.idopont);
  if (nincsKezdes.length) ki.push({ kod: 'kezdes', cim: `${nincsKezdes.length} munkának nincs kezdése`, al: 'Add meg az időpontot, hogy a naptárba és a várhatóba kerüljön.', ugras: 'ajanlatok' });
  const dontes = ajanlatok.filter((a) => a.allapot === 'elkuldve');
  if (dontes.length) ki.push({ kod: 'dontes', cim: `${dontes.length} ajánlat döntésre vár`, al: 'Érdemes rákérdezni az ügyfélnél.', ugras: 'ajanlatok' });
  const lejart = tartozasok.filter((t) => t.irany === 'nekem' && !t.kifizetve && t.hatarido && nap(t.hatarido) < ma);
  if (lejart.length) {
    const ossz = lejart.reduce((s, t) => s + (Number(t.osszeg) || 0), 0);
    ki.push({ kod: 'tartozas', cim: `${lejart.length} lejárt tartozás`, al: `${ossz.toLocaleString('hu-HU')} Ft jár neked, a határidő elmúlt.`, ugras: 'tartozasok', osszeg: ossz });
  }
  return ki;
}

// A Kezdőlap „Következő munka” kártyája: a legközelebbi (vagy épp zajló) elfogadott munka kezdéssel. Ha nincs, null.
// Visszaad: { id, ugyfel, munkaNev, kezd, vege, napok, ido, most, cim, telefon }
export function kovetkezoMunka(ajanlatok, ma) {
  let legjobb = null;
  for (const a of ajanlatok) {
    if (!elfogadott(a.allapot) || a.allapot === 'kesz') continue;
    const ido = kivitelezesIdo(a);
    if (!ido || ido.vege < ma) continue;
    const kulcs = `${ido.kezd < ma ? ma : ido.kezd} ${ido.ido || '99:99'}`;
    if (!legjobb || kulcs < legjobb.kulcs) legjobb = { a, ido, kulcs };
  }
  if (!legjobb) return null;
  const { a, ido } = legjobb;
  const u = a.adat?.adatok?.ugyfel ?? {};
  return { id: a.id, ugyfel: a.ugyfel || u.nev || '', munkaNev: munkaNeve(a), kezd: ido.kezd, vege: ido.vege, napok: ido.napok, ido: ido.ido,
    most: ido.kezd <= ma, cim: String(u.munkaHelye || u.cim || a.cim || '').trim(), telefon: String(u.telefon || '').trim() };
}
