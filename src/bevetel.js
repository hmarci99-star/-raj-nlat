// Bevétel és profit a munka teljesítésekor: egy elfogadott ajánlat akkor számít, amikor a munka megvan –
// a beírt kivitelezés utolsó napján (kezdés + napok − 1), vagy ha nincs időpont, amikor „Kész” lett.
// Addig "várható". A kézi tételek (ajánlat nélküli munka, korrekció) a saját dátumukon számítanak.
// Tiszta függvények (a "ma" kívülről jön).

import { ajanlatCimke } from './sema.js';
import { elfogadott, profit, szef, munkanapok, valosOsszeg } from './ajanlatok.js';

const nap = (iso) => String(iso || '').slice(0, 10);
const honap = (iso) => String(iso || '').slice(0, 7);

// A teljesítés (várható) napja, vagy '' ha nem tudható.
export function teljesitesNapja(a) {
  const aj = a.adat?.adatok?.ajanlat ?? {};
  if (aj.idopontTipus === 'kivitelezes' && aj.idopont) {
    return munkanapok(nap(aj.idopont), aj.idotartam).at(-1); // az utolsó munkanap (hétvége nélkül)
  }
  if (a.allapot === 'kesz') return nap(a.allapotValtozas || a.modositva || a.datum);
  return '';
}

// Teljesült-e ma: elfogadott, és a teljesítés napja már elmúlt (vagy ma van); a "Kész" mindig teljesült.
export function teljesult(a, ma) {
  if (!elfogadott(a.allapot)) return false;
  if (a.allapot === 'kesz') return true;
  const d = teljesitesNapja(a);
  return Boolean(d) && d <= ma;
}

// A profit megosztása a társsal. tars: { munkaSzazalek: 40, anyagSzazalek: 0 } (a társ része %-ban);
// egy ajánlatnál felülírható (ajanlat.tarsArany: a munkadíjból, %). Visszaad: { en, tars }.
// A társ a munkadíjból részesül; az anyagon maradó haszon (a profit része) a tiéd.
export function profitOsztas(osszeg, tars = null, tarsArany = '') {
  const p = profit(osszeg);
  if (!tars) return { en: p, tars: 0 };
  const munkaSz = tarsArany !== '' && tarsArany !== undefined && tarsArany !== null && Number.isFinite(Number(tarsArany))
    ? Number(tarsArany) : Number(tars.munkaSzazalek) || 0;
  const t = Math.round(((osszeg?.munkadij ?? 0) * munkaSz) / 100);
  return { en: p - t, tars: t };
}

// Az anyagon maradó haszon megosztása (régi „Széf”): a társ része a beállított anyag-% (alapból 0).
export function szefOsztas(osszeg, tars = null) {
  const h = szef(osszeg);
  const t = tars ? Math.round((h * (Number(tars.anyagSzazalek) || 0)) / 100) : 0;
  return { en: h - t, tars: t };
}

// Kézi tétel megosztása: 'kozos' (a munkadíj arányában), 'en' vagy 'tars'.
function keziOsztas(o, kie, tars) {
  if (!tars || kie === 'en') return { en: o, tars: 0 };
  if (kie === 'tars') return { en: 0, tars: o };
  const t = Math.round((o * (Number(tars.munkaSzazalek) || 0)) / 100);
  return { en: o - t, tars: t };
}

// ev: '2026' vagy 'mind'
export function bevetelOsszesites(ajanlatok, kezi, ev = 'mind', ma = new Date().toISOString().slice(0, 10), tars = null) {
  const evben = (d) => ev === 'mind' || String(d).slice(0, 4) === ev;
  const honapok = new Map(); // 'ÉÉÉÉ-HH' -> { bevetel, profit, varhato, db }
  const ho = (k) => {
    if (!honapok.has(k)) honapok.set(k, { honap: k, bevetel: 0, profit: 0, varhato: 0, varhatoProfit: 0, db: 0, en: 0, tars: 0, varhatoEn: 0, varhatoTars: 0, szef: 0, szefVarhato: 0 });
    return honapok.get(k);
  };
  let bevetel = 0; let profitOssz = 0; let varhato = 0; let varhatoProfit = 0; let datumNelkul = 0; let ajanlatokbol = 0;
  const reszek = { en: 0, tars: 0, varhatoEn: 0, varhatoTars: 0 };
  const sz = { szef: 0, szefVarhato: 0, szefEn: 0, szefTars: 0 }; // a profitból az anyagon maradó rész (külön kimutatva)
  for (const a of ajanlatok) {
    if (!elfogadott(a.allapot)) continue;
    const vo = valosOsszeg(a); // utókalkuláció után a valós számok
    const osszeg = vo.vegosszeg || 0;
    const p = profit(vo);
    const oszt = profitOsztas(vo, tars, a.adat?.adatok?.ajanlat?.tarsArany ?? '');
    const h0 = szef(vo); const szo = szefOsztas(vo, tars);
    let d = teljesitesNapja(a);
    if (a.allapot === 'kesz' && d > ma) d = nap(a.allapotValtozas || a.modositva) || d; // előbb lett kész
    if (teljesult(a, ma)) {
      if (!evben(d)) continue;
      bevetel += osszeg; profitOssz += p; ajanlatokbol += osszeg; reszek.en += oszt.en; reszek.tars += oszt.tars;
      const h = ho(honap(d)); h.bevetel += osszeg; h.profit += p; h.db += 1; h.en += oszt.en; h.tars += oszt.tars;
      h.szef += h0; sz.szef += h0; sz.szefEn += szo.en; sz.szefTars += szo.tars;
    } else if (d) {
      if (!evben(d)) continue;
      varhato += osszeg; varhatoProfit += p; reszek.varhatoEn += oszt.en; reszek.varhatoTars += oszt.tars;
      const h = ho(honap(d)); h.varhato += osszeg; h.varhatoProfit += p; h.varhatoEn += oszt.en; h.varhatoTars += oszt.tars;
      h.szefVarhato += h0; sz.szefVarhato += h0;
    } else {
      sz.szefVarhato += h0;
      varhato += osszeg; varhatoProfit += p; datumNelkul += osszeg; reszek.varhatoEn += oszt.en; reszek.varhatoTars += oszt.tars;
    }
  }
  const keziTetelek = kezi.filter((k) => evben(k.datum));
  let keziOssz = 0;
  for (const k of keziTetelek) {
    const o = Number(k.osszeg) || 0;
    keziOssz += o;
    const oszt = keziOsztas(o, k.kie ?? 'kozos', tars);
    if (nap(k.datum) <= ma) {
      bevetel += o; profitOssz += o; reszek.en += oszt.en; reszek.tars += oszt.tars;
      const h = ho(honap(k.datum)); h.bevetel += o; h.profit += o; h.en += oszt.en; h.tars += oszt.tars;
    } else {
      varhato += o; varhatoProfit += o; reszek.varhatoEn += oszt.en; reszek.varhatoTars += oszt.tars;
      const h = ho(honap(k.datum)); h.varhato += o; h.varhatoProfit += o; h.varhatoEn += oszt.en; h.varhatoTars += oszt.tars;
    }
  }
  const mostHo = honapok.get(honap(ma));
  return {
    osszes: bevetel,
    profit: profitOssz,
    ...reszek,
    ...sz,
    ajanlatokbol,
    kezi: keziOssz,
    varhato,
    varhatoProfit,
    datumNelkul,
    honapban: mostHo?.bevetel ?? 0,
    honapok: [...honapok.values()].sort((x, y) => y.honap.localeCompare(x.honap)),
    keziTetelek: [...keziTetelek].sort((x, y) => String(y.datum).localeCompare(String(x.datum))),
  };
}

// A cél időablaka: havi / éves cél az adott hónapra / évre, a kezdőnaptól (ha az később van);
// egyedi célnál a kezdő- és a zárónap között. Visszaad: [tól, ig] 'ÉÉÉÉ-HH-NN'.
export function celAblak(cel, ma) {
  const ev = ma.slice(0, 4);
  const hoVege = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };
  let tol; let ig;
  if (cel.idoszak === 'egyedi') { tol = nap(cel.kezdet) || ma; ig = nap(cel.veg) || `${ev}-12-31`; }
  else if (cel.idoszak === 'ho') { tol = `${ma.slice(0, 7)}-01`; ig = hoVege(ma.slice(0, 7)); }
  else { tol = `${ev}-01-01`; ig = `${ev}-12-31`; }
  if (cel.kezdet && nap(cel.kezdet) > tol && cel.idoszak !== 'egyedi') tol = nap(cel.kezdet);
  return [tol, ig];
}

// A „várható még” összetétele az időablakban [tol, ig]: az elfogadott, még nem teljesült munkák (a teljesítés
// napja az ablakban; dátum nélkül csak ha datumNelkul) és a jövőbeli kézi tételek. Időrendben.
export function varhatoTetelek(ajanlatok, kezi, tol, ig, ma, { datumNelkul = false } = {}) {
  const lista = [];
  for (const a of ajanlatok) {
    if (!elfogadott(a.allapot) || teljesult(a, ma)) continue;
    const d = teljesitesNapja(a);
    if (d ? d < tol || d > ig : !datumNelkul) continue;
    const vo = valosOsszeg(a);
    lista.push({ id: a.id, nev: ajanlatCimke(a), datum: d, vegosszeg: vo.vegosszeg || 0, profit: profit(vo), anyag: vo.anyagBolti ?? 0 });
  }
  for (const k of kezi) {
    const d = nap(k.datum); const o = Number(k.osszeg) || 0;
    if (d > ma && d >= tol && d <= ig) lista.push({ id: k.id, nev: k.nev || 'Kézi tétel', datum: d, vegosszeg: o, profit: o, anyag: 0, kezi: true });
  }
  return lista.sort((x, y) => (x.datum || '9999').localeCompare(y.datum || '9999'));
}

// Cél állása a teljesült munkákból az időablakban; az ütem a kezdőnaptól a zárónapig egyenletes.
// cel: { osszeg, mire: 'bevetel'|'profit'|'en'|'tars', idoszak: 'ho'|'ev'|'egyedi', kezdet?, veg? }
export function celAllas(cel, ajanlatok, kezi, ma, tars = null) {
  const [tol, ig] = celAblak(cel, ma);
  const ertek = (osszeg, oszt) => ({ bevetel: osszeg, profit: oszt.en + oszt.tars, en: oszt.en, tars: oszt.tars }[cel.mire] ?? osszeg);
  let tenyleges = 0; let varhato = 0;
  for (const a of ajanlatok) {
    if (!elfogadott(a.allapot)) continue;
    const vo = valosOsszeg(a);
    const oszt = profitOsztas(vo, tars, a.adat?.adatok?.ajanlat?.tarsArany ?? '');
    const e = ertek(vo.vegosszeg || 0, oszt);
    let d = teljesitesNapja(a);
    if (a.allapot === 'kesz' && d > ma) d = nap(a.allapotValtozas || a.modositva) || d;
    if (teljesult(a, ma)) { if (d >= tol && d <= ig) tenyleges += e; }
    else if (d ? d >= tol && d <= ig : cel.idoszak !== 'ho' && ig >= ma) varhato += e; // dátum nélküli: havi célba nem
  }
  for (const k of kezi) {
    const o = Number(k.osszeg) || 0;
    const d = nap(k.datum);
    if (d < tol || d > ig) continue;
    const e = ertek(o, keziOsztas(o, k.kie ?? 'kozos', tars));
    if (d <= ma) tenyleges += e; else varhato += e;
  }
  const napok = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000) + 1;
  // az ütem a mai nappal együtt eltelt napokból (a kezdőnapon még 0, hogy induláskor ne mutasson lemaradást)
  const eltelt = ma <= tol ? 0 : ma > ig ? 1 : (napok(tol, ma) - 1) / napok(tol, ig);
  const osszeg = Number(cel.osszeg) || 0;
  const utemSzerint = Math.round(osszeg * eltelt);
  return {
    osszeg, tol, ig, tenyleges, varhato,
    arany: osszeg ? tenyleges / osszeg : 0,
    varhatoArany: osszeg ? Math.min(1, (tenyleges + varhato) / osszeg) : 0,
    utemSzerint, kulonbseg: tenyleges - utemSzerint, hatravan: Math.max(0, osszeg - tenyleges),
  };
}
