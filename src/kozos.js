// Közös könyv a társsal: mi megy fel a közös szerverre, és hogyan áll a közös munka (tiszta függvények).
//
// Feltöltésre csak a „Közös munka”-ként megjelölt, elfogadott ajánlatok kerülnek, és belőlük csak:
// rövid megnevezés (az ügyfél neve soha), a teljesítés napja, a (valós) munkadíj, a társ része, kész-e.
//
// Elszámolás: a munkák pénzét a tulajdonos kapja meg, ezért a társ része neki jár. A közösen beírt
// bevétel / kiadás közös: a társ része a beállított %-ban (a munkadíj-megosztás aránya), a többi a tiéd.
// Aki egy közös kiadást kifizetett, annak a másik a saját részét megadja; aki közös bevételt kapott, az
// a másik részét adja tovább. Az „átadás” a kettőtök közti pénzátadás (a profitot nem változtatja).

import { elfogadott, valosOsszeg } from './ajanlatok.js';
import { teljesitesNapja, teljesult, profitOsztas } from './bevetel.js';

export function kozosMunkak(ajanlatok, tars, ma) {
  return ajanlatok
    .filter((r) => r.kozos?.be && elfogadott(r.allapot))
    .map((r) => {
      const vo = valosOsszeg(r);
      const oszt = profitOsztas(vo, tars, r.adat?.adatok?.ajanlat?.tarsArany ?? '');
      return {
        id: String(r.id),
        nev: String(r.kozos.nev || '').trim() || 'Közös munka',
        datum: teljesitesNapja(r) || '',
        munkadij: Math.round(vo.munkadij || 0),
        tarsResz: Math.round(oszt.tars || 0),
        kesz: teljesult(r, ma),
      };
    })
    .sort((x, y) => (y.datum || '9999').localeCompare(x.datum || '9999') || x.nev.localeCompare(y.nev));
}

// A közös könyv állása. konyv: { munkak, tetelek, tarsSzazalek }; ev: '2026' (a profit-számokhoz) vagy 'mind'.
// Visszaad: { profit, en, tars, varhatoEn, varhatoTars, munkadij, bevetel, kiadas, egyenleg } – egyenleg > 0: a
// tulajdonos tartozik a társnak ennyivel; < 0: a társ a tulajdonosnak. Az egyenleg mindig a teljes időszakra szól.
export function kozosAllas(konyv, ev = 'mind') {
  const p = Math.max(0, Math.min(100, Number(konyv?.tarsSzazalek) || 0)) / 100;
  const evben = (d) => ev === 'mind' || String(d || '').slice(0, 4) === ev;
  const ki = { profit: 0, en: 0, tars: 0, varhatoEn: 0, varhatoTars: 0, munkadij: 0, bevetel: 0, kiadas: 0, egyenleg: 0 };
  for (const m of konyv?.munkak ?? []) {
    const md = Number(m.munkadij) || 0; const t = Number(m.tarsResz) || 0;
    if (m.kesz) {
      ki.egyenleg += t; // a munka pénzét a tulajdonos kapta
      if (evben(m.datum)) { ki.munkadij += md; ki.profit += md; ki.tars += t; ki.en += md - t; }
    } else { ki.varhatoTars += t; ki.varhatoEn += md - t; }
  }
  for (const x of konyv?.tetelek ?? []) {
    const o = Math.abs(Number(x.osszeg) || 0);
    const tarsTole = x.szerzo === 'tars';
    if (x.tipus === 'atadas') { ki.egyenleg += tarsTole ? o : -o; continue; }
    const elojel = x.tipus === 'kiadas' ? -1 : 1;
    const tarsResz = o * p;
    // aki kapta a bevételt, a másik részét adja tovább; aki kifizette a kiadást, a másiktól megkapja az ő részét
    if (tarsTole) ki.egyenleg += elojel < 0 ? o - tarsResz : -(o - tarsResz);
    else ki.egyenleg += elojel < 0 ? -tarsResz : tarsResz;
    if (!evben(x.datum)) continue;
    if (elojel > 0) ki.bevetel += o; else ki.kiadas += o;
    ki.profit += elojel * o; ki.tars += elojel * tarsResz; ki.en += elojel * (o - tarsResz);
  }
  for (const k of Object.keys(ki)) ki[k] = Math.round(ki[k]);
  return ki;
}

// A tulajdonos feltöltéséhez: a közös munkák listája és a megosztás adatai (ugyanabból mindig ugyanaz a kulcs).
export function feltoltesAdat(ajanlatok, tars, ma) {
  return {
    munkak: kozosMunkak(ajanlatok, tars, ma),
    tarsSzazalek: Number(tars?.munkaSzazalek) || 0,
    enNev: tars?.sajatNev || 'Én',
    tarsNev: tars?.tarsNev || 'Társ',
  };
}
