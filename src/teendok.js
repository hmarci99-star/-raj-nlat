// Napi teendők az ajánlatokból: mai/közeli időpontok, felhívandó ügyfelek, a bolt válaszára várók,
// elakadt felmérések. Tiszta függvények (a "ma" kívülről jön, így tesztelhető).

import { ajanlatCimke } from './sema.js';
import { allapotAdat, munkanapok, munkaNeve } from './ajanlatok.js';

const NAP = 86400000;
const datumNap = (iso) => { const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`); return Number.isNaN(d.getTime()) ? null : d; };
const napKulonbseg = (a, b) => Math.round((datumNap(a) - datumNap(b)) / NAP);
const HONAP = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
const NAPNEV = ['vasárnap', 'hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat'];

// ajanlatok: a mentett ajánlatok; ma: 'ÉÉÉÉ-HH-NN'; elrejtve: { kulcs: 'ÉÉÉÉ-HH-NN' } (aznapra elrejtve)
export function teendok(ajanlatok, ma, elrejtve = {}) {
  const lista = [];
  // mikor: rendezési kulcs (nap és óra), hogy a teendők időrendben jöjjenek
  const add = (r, tipus, prioritas, szoveg, al = '', mikor = '') => {
    const kulcs = `${r.id}:${tipus}`;
    if (elrejtve[kulcs] === ma) return;
    lista.push({ kulcs, id: r.id, tipus, prioritas, szoveg, al, mikor, nap: mikor.slice(0, 10) });
  };
  for (const r of ajanlatok) {
    const nev = ajanlatCimke(r);
    const aj = r.adat?.adatok?.ajanlat ?? {};
    const csoport = allapotAdat(r.allapot).csoport;
    // Időpontok (felmérés vagy kivitelezés)
    if (aj.idopont && csoport !== 'elutasitva' && r.allapot !== 'kesz') {
      const nap = String(aj.idopont).slice(0, 10);
      const kivitelezes = aj.idopontTipus === 'kivitelezes';
      // felmérésnél az időpont órája; kivitelezésnél a külön megadott kezdési idő (ha van)
      const ido = kivitelezes ? (/^\d{2}:\d{2}$/.test(aj.kezdesIdo ?? '') ? aj.kezdesIdo : '') : String(aj.idopont).slice(11, 16);
      const napjai = kivitelezes ? munkanapok(nap, aj.idotartam) : [nap];
      const kulonbseg = napKulonbseg(nap, ma);
      const mi = kivitelezes ? 'Kivitelezés' : 'Felmérés';
      const hol = r.cim || aj.munkaHelye || '';
      const mikor = (n) => `${n} ${ido || '99:99'}`; // idő nélkül a nap végére
      if (kulonbseg === 0) add(r, 'idopont', 0, `Ma${ido ? ` ${ido}` : ''} – ${mi}: ${nev}`, hol, mikor(nap));
      else if (kivitelezes && kulonbseg < 0 && napjai.includes(ma)) add(r, 'idopont', 0, `Ma – Kivitelezés (${napjai.indexOf(ma) + 1}. nap / ${napjai.length}): ${nev}`, hol, `${ma} 00:00`);
      else if (kulonbseg === 1) add(r, 'idopont', 1, `Holnap${ido ? ` ${ido}` : ''} – ${mi}: ${nev}`, hol, mikor(nap));
      else if (kulonbseg > 1 && kulonbseg <= 7) {
        const d = datumNap(nap);
        add(r, 'idopont', 3, `${NAPNEV[d.getDay()]}, ${HONAP[d.getMonth()]} ${d.getDate()}.${ido ? ` ${ido}` : ''} – ${mi}: ${nev}`, hol, mikor(nap));
      }
    }
    const valtozas = String(r.allapotValtozas || r.modositva || r.letrehozva || '').slice(0, 10);
    const ota = valtozas ? napKulonbseg(ma, valtozas) : 0;
    if (r.allapot === 'elkuldve' && ota >= 3) add(r, 'hivas', 2, `Hívd fel: ${nev}`, `${ota} napja elküldve, még nincs döntés`);
    if (r.allapot === 'anyag-elkuldve' && ota >= 2) add(r, 'bolt', 2, `A bolt még nem válaszolt: ${nev}`, `az anyaglista ${ota} napja ment el`);
    if (r.allapot === 'felmeres' && ota >= 7) add(r, 'elakadt', 4, `Folyamatban maradt: ${nev}`, `${ota} napja nem változott`);
  }
  return lista.sort((a, b) => a.prioritas - b.prioritas || a.mikor.localeCompare(b.mikor) || a.szoveg.localeCompare(b.szoveg, 'hu'));
}

// Sablon / másolat egy ajánlat adataiból: a munka marad (kiállások, munkák, plusz és kézi tételek),
// az ügyfél, az ajánlat száma, dátuma, időpontja, a bolti árak és PDF-ek nem.
export function munkaSablon(adat) {
  return {
    projekt: adat?.projekt ?? {},
    plusz: (adat?.plusz ?? []).filter((t) => t.forras !== 'pdf').map((t) => ({ ...t })),
    anyagKezi: { ...(adat?.anyagKezi ?? {}) },
    sajatMunkak: adat?.sajatMunkak ?? [],
    sajatKiallasok: adat?.sajatKiallasok ?? [],
    adatok: { ajanlat: { megjegyzes: adat?.adatok?.ajanlat?.megjegyzes ?? '' } },
  };
}

// Egy mentett ajánlat mély másolata új ajánlatnak: tételek, anyagok, kézi munkadíj megmarad; az ügyfél üres,
// a dátum a mai nap, és nincs azonosítója / állapota – új (még mentetlen) piszkozatként nyílik, így az előző ügyfél adata nem maradhat benne.
export function ajanlatKlon(r, ma) {
  const forras = r?.adat ?? {};
  const adat = JSON.parse(JSON.stringify(munkaSablon(forras)));
  adat.keziMunkadij = JSON.parse(JSON.stringify(forras.keziMunkadij ?? []));
  const aj = forras.adatok?.ajanlat ?? {};
  adat.adatok = { ugyfel: {}, ajanlat: { ...adat.adatok.ajanlat, munkaNev: munkaNeve(r) || aj.munkaNev || '', ugyfelTipus: aj.ugyfelTipus === 'b2b' ? 'b2b' : 'lakossagi',
    anyagMod: aj.anyagMod === 'munkadij' ? 'munkadij' : '', datum: ma } };
  return adat;
}

// Lezárásra váró munkák: az elfogadott / kivitelezés alatti ajánlat, amelynek az utolsó munkanapja már elmúlt
// (még nincs „Kész”-re állítva). Visszaad: [{ id, nev, vege }] a legrégebben véget érttel elöl.
export function lezarandok(ajanlatok, ma) {
  const lista = [];
  for (const r of ajanlatok) {
    if (!['elfogadva', 'kivitelezes'].includes(r.allapot)) continue;
    const aj = r.adat?.adatok?.ajanlat ?? {};
    if (aj.idopontTipus !== 'kivitelezes' || !aj.idopont) continue;
    const vege = munkanapok(String(aj.idopont).slice(0, 10), aj.idotartam).at(-1);
    if (vege < ma) lista.push({ id: r.id, nev: ajanlatCimke(r), vege });
  }
  return lista.sort((a, b) => a.vege.localeCompare(b.vege));
}
