// Az app saját naptárnézete: havi rács (hétfővel kezdve) és az ajánlatok időpontjai naptáreseményként
// (Google nélkül is), összefésülve a Google Naptár eseményeivel. Tiszta függvények.

import { ajanlatCimke } from './sema.js';
import { allapotAdat, munkanapok, munkanapSzam } from './ajanlatok.js';

const k = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getUTCFullYear()}-${k(d.getUTCMonth() + 1)}-${k(d.getUTCDate())}`;

// A hónap rácsa: 6 hét × 7 nap, hétfővel kezdve (az előző / következő hónap napjaival kiegészítve).
export function honapRacs(ev, ho) {
  const elso = new Date(Date.UTC(ev, ho - 1, 1));
  const eltolas = (elso.getUTCDay() + 6) % 7; // hétfő = 0
  const kezd = new Date(Date.UTC(ev, ho - 1, 1 - eltolas));
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(kezd.getTime() + i * 86400000);
    return { nap: iso(d), honapban: d.getUTCMonth() === ho - 1 };
  });
}

export const honapLep = ({ ev, ho }, lepes) => {
  const d = new Date(Date.UTC(ev, ho - 1 + lepes, 1));
  return { ev: d.getUTCFullYear(), ho: d.getUTCMonth() + 1 };
};

// Az ajánlatok időpontjai a Google Naptár eseményeinek formájában (start/end), hogy ugyanúgy kezelhetők legyenek.
// Kivitelezés: egész napos (a vége kizárólagos); felmérés: időpont órákban. Az elutasított ajánlatok kimaradnak.
export function ajanlatEsemenyek(ajanlatok) {
  const lista = [];
  for (const r of ajanlatok) {
    const aj = r.adat?.adatok?.ajanlat ?? {};
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(aj.idopont ?? '');
    if (!m || allapotAdat(r.allapot).csoport === 'elutasitva') continue;
    const kivitelezes = aj.idopontTipus === 'kivitelezes';
    const hossz = Number(aj.idotartam) > 0 ? Number(aj.idotartam) : 1;
    const alap = {
      forras: 'ajanlat',
      tipus: kivitelezes ? 'kivitelezes' : 'felmeres',
      arajanlatId: r.id,
      allapot: r.allapot,
      summary: `${kivitelezes ? 'Kivitelezés' : 'Felmérés'} – ${ajanlatCimke(r)}`,
      location: aj.munkaHelye || r.adat?.adatok?.ugyfel?.munkaHelye || r.cim || '',
    };
    if (kivitelezes) {
      // csak a munkanapokon: a hétvégénél megszakad (egybefüggő szakaszonként egy esemény)
      const napjai = munkanapok(`${m[1]}-${m[2]}-${m[3]}`, hossz);
      let szakaszKezd = napjai[0];
      napjai.forEach((d, i) => {
        const kov = napjai[i + 1];
        const egybe = kov && Date.parse(`${kov}T12:00:00Z`) - Date.parse(`${d}T12:00:00Z`) === 86400000;
        if (egybe) return;
        const vege = new Date(`${d}T12:00:00Z`); vege.setUTCDate(vege.getUTCDate() + 1);
        lista.push({ ...alap, id: `ajanlat-${r.id}-${szakaszKezd}`, napok: napjai.length, munkanapok: napjai, kezdesIdo: /^\d{2}:\d{2}$/.test(aj.kezdesIdo ?? '') ? aj.kezdesIdo : '', start: { date: szakaszKezd }, end: { date: iso(vege) } });
        szakaszKezd = kov;
      });
      continue;
    }
    let start; let end;
    {
      const kezd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 8), +(m[5] ?? 0)));
      const vege = new Date(kezd.getTime() + hossz * 3600000);
      const ido = (d) => `${iso(d)}T${k(d.getUTCHours())}:${k(d.getUTCMinutes())}:00`;
      start = { dateTime: ido(kezd) };
      end = { dateTime: ido(vege) };
    }
    lista.push({ ...alap, id: `ajanlat-${r.id}`, napok: 0, start, end });
  }
  return lista;
}

// Az ajánlatok eseményei + a Google Naptár többi eseménye. Az appból felvitt Google-eseményt (arajanlatId) nem
// duplázza: az ajánlat saját adata a frissebb.
export function osszefesul(sajat, google = []) {
  const idk = new Set(sajat.map((e) => e.arajanlatId).filter(Boolean));
  const feladatIdk = new Set(sajat.map((e) => e.feladatId).filter(Boolean));
  return [...sajat, ...google.filter((e) => !idk.has(e.extendedProperties?.private?.arajanlatId)
    && !feladatIdk.has(e.extendedProperties?.private?.arajanlatFeladat)).map((e) => ({ ...e, forras: 'google' }))];
}

// Két nap között hány munkanap van (mindkettőt beleszámolva, hétvége nélkül): csüt–hétfő -> 3. Fordított sorrendnél is.
export const napokKozott = (a, b) => munkanapSzam(a, b);

// Az időszak utolsó munkanapja a kezdésből és a munkanapok számából.
export const utolsoNap = (kezd, napok) => munkanapok(kezd, napok).at(-1);

// Időszak kiválasztása két koppintással: az első a kezdő nap, a második a befejező (ha korábbi, az lesz az új kezdés).
// Ha már kész időszak van, a következő koppintás újat kezd. Visszaad: { kezd, veg } (veg lehet null).
export function idoszakKoppintas({ kezd = null, veg = null } = {}, nap) {
  if (!kezd || veg) return { kezd: nap, veg: null };
  if (nap < kezd) return { kezd: nap, veg: null };
  return { kezd, veg: nap };
}

// A színjelöléshez: a cím elején álló „Kivitelezés” / „Felmérés” (pl. a Google Naptárban kézzel írt eseménynél,
// vagy a teendő szövegében) – a típus és a cím az előtag nélkül. Más címnél null.
// „Kivitelezés Velem 10 óra” → { tipus: 'kivitelezes', cim: 'Velem 10 óra' }; „Kivitelezés (2. nap / 3): Kiss” → { …, reszlet: '2. nap / 3' }
const TIPUS_ELOTAG = /^\s*(kivitelez[ée]s|felm[ée]r[ée]s)(?=$|[\s:–(-])\s*(?:\(([^)]*)\))?\s*[:–-]?\s*/i;
export function cimTipus(cim) {
  const s = String(cim ?? '');
  const m = TIPUS_ELOTAG.exec(s);
  if (!m) return null;
  const maradek = s.slice(m[0].length).trim();
  return { tipus: /^kiv/i.test(m[1]) ? 'kivitelezes' : 'felmeres', cim: maradek || s.trim(), reszlet: m[2]?.trim() ?? '' };
}
