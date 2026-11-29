// Bevétel és profit a munka teljesítésekor: egy elfogadott ajánlat akkor számít, amikor a munka megvan –
// a beírt kivitelezés utolsó napján (kezdés + napok − 1), vagy ha nincs időpont, amikor „Kész” lett.
// Addig "várható". A kézi tételek (ajánlat nélküli munka, korrekció) a saját dátumukon számítanak.
// Tiszta függvények (a "ma" kívülről jön).

import { elfogadott, profit } from './ajanlatok.js';

const nap = (iso) => String(iso || '').slice(0, 10);
const honap = (iso) => String(iso || '').slice(0, 7);

function napHozzaad(iso, n) {
  const d = new Date(`${nap(iso)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// A teljesítés (várható) napja, vagy '' ha nem tudható.
export function teljesitesNapja(a) {
  const aj = a.adat?.adatok?.ajanlat ?? {};
  if (aj.idopontTipus === 'kivitelezes' && aj.idopont) {
    return napHozzaad(aj.idopont, Math.max(1, Math.ceil(Number(aj.idotartam) || 1)) - 1);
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

// ev: '2026' vagy 'mind'
export function bevetelOsszesites(ajanlatok, kezi, ev = 'mind', ma = new Date().toISOString().slice(0, 10)) {
  const evben = (d) => ev === 'mind' || String(d).slice(0, 4) === ev;
  const honapok = new Map(); // 'ÉÉÉÉ-HH' -> { bevetel, profit, varhato, db }
  const ho = (k) => {
    if (!honapok.has(k)) honapok.set(k, { honap: k, bevetel: 0, profit: 0, varhato: 0, varhatoProfit: 0, db: 0 });
    return honapok.get(k);
  };
  let bevetel = 0; let profitOssz = 0; let varhato = 0; let varhatoProfit = 0; let datumNelkul = 0; let ajanlatokbol = 0;
  for (const a of ajanlatok) {
    if (!elfogadott(a.allapot)) continue;
    const osszeg = a.osszeg?.vegosszeg || 0;
    const p = profit(a.osszeg);
    let d = teljesitesNapja(a);
    if (a.allapot === 'kesz' && d > ma) d = nap(a.allapotValtozas || a.modositva) || d; // előbb lett kész
    if (teljesult(a, ma)) {
      if (!evben(d)) continue;
      bevetel += osszeg; profitOssz += p; ajanlatokbol += osszeg;
      const h = ho(honap(d)); h.bevetel += osszeg; h.profit += p; h.db += 1;
    } else if (d) {
      if (!evben(d)) continue;
      varhato += osszeg; varhatoProfit += p;
      const h = ho(honap(d)); h.varhato += osszeg; h.varhatoProfit += p;
    } else {
      varhato += osszeg; varhatoProfit += p; datumNelkul += osszeg;
    }
  }
  const keziTetelek = kezi.filter((k) => evben(k.datum));
  let keziOssz = 0;
  for (const k of keziTetelek) {
    const o = Number(k.osszeg) || 0;
    keziOssz += o;
    if (nap(k.datum) <= ma) { bevetel += o; profitOssz += o; const h = ho(honap(k.datum)); h.bevetel += o; h.profit += o; }
    else { varhato += o; varhatoProfit += o; const h = ho(honap(k.datum)); h.varhato += o; h.varhatoProfit += o; }
  }
  const mostHo = honapok.get(honap(ma));
  return {
    osszes: bevetel,
    profit: profitOssz,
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
