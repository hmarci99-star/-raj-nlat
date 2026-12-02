// Az app saját naptárnézete: havi rács (hétfővel kezdve) és az ajánlatok időpontjai naptáreseményként
// (Google nélkül is), összefésülve a Google Naptár eseményeivel. Tiszta függvények.

import { allapotAdat } from './ajanlatok.js';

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
    let start; let end;
    if (kivitelezes) {
      const kezd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      start = { date: iso(kezd) };
      end = { date: iso(new Date(kezd.getTime() + Math.ceil(hossz) * 86400000)) };
    } else {
      const kezd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 8), +(m[5] ?? 0)));
      const vege = new Date(kezd.getTime() + hossz * 3600000);
      const ido = (d) => `${iso(d)}T${k(d.getUTCHours())}:${k(d.getUTCMinutes())}:00`;
      start = { dateTime: ido(kezd) };
      end = { dateTime: ido(vege) };
    }
    lista.push({
      id: `ajanlat-${r.id}`,
      forras: 'ajanlat',
      tipus: kivitelezes ? 'kivitelezes' : 'felmeres',
      arajanlatId: r.id,
      allapot: r.allapot,
      summary: `${kivitelezes ? 'Kivitelezés' : 'Felmérés'} – ${r.ugyfel || 'ügyfél'}`,
      location: aj.munkaHelye || r.adat?.adatok?.ugyfel?.munkaHelye || r.cim || '',
      napok: kivitelezes ? Math.ceil(hossz) : 0,
      start,
      end,
    });
  }
  return lista;
}

// Az ajánlatok eseményei + a Google Naptár többi eseménye. Az appból felvitt Google-eseményt (arajanlatId) nem
// duplázza: az ajánlat saját adata a frissebb.
export function osszefesul(sajat, google = []) {
  const idk = new Set(sajat.map((e) => e.arajanlatId));
  return [...sajat, ...google.filter((e) => !idk.has(e.extendedProperties?.private?.arajanlatId)).map((e) => ({ ...e, forras: 'google' }))];
}

// Két nap között hány nap van, mindkettőt beleszámolva ('2027-02-01', '2027-02-03' -> 3). Fordított sorrendnél is.
export function napokKozott(a, b) {
  const t = (x) => Date.parse(`${x}T12:00:00Z`);
  return Math.round(Math.abs(t(b) - t(a)) / 86400000) + 1;
}

// Az időszak utolsó napja a kezdésből és a napok számából.
export function utolsoNap(kezd, napok) {
  const d = new Date(`${kezd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Math.max(1, Number(napok) || 1) - 1);
  return d.toISOString().slice(0, 10);
}

// Időszak kiválasztása két koppintással: az első a kezdő nap, a második a befejező (ha korábbi, az lesz az új kezdés).
// Ha már kész időszak van, a következő koppintás újat kezd. Visszaad: { kezd, veg } (veg lehet null).
export function idoszakKoppintas({ kezd = null, veg = null } = {}, nap) {
  if (!kezd || veg) return { kezd: nap, veg: null };
  if (nap < kezd) return { kezd: nap, veg: null };
  return { kezd, veg: nap };
}
