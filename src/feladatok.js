// Saját feladatok (pl. „anyagot elhozni a boltból”, „visszahívni X-et”): nap, opcionálisan időpont.
// Megjelennek a Kezdőlapon (lejárt, ma, holnap), az app naptárában és – ha csatlakoztatva van – a Google Naptárban.
// Tiszta függvények.

const kovNap = (iso, n = 1) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// feladat: { id, nev, datum: 'ÉÉÉÉ-HH-NN', ido?: 'ÓÓ:PP', perc?: 60, megjegyzes?, kesz?: bool, naptarEsemeny? }
// A naptárhoz (app és Google) eseményként: időponttal órára, anélkül egész napos.
export function feladatEsemeny(f) {
  const ido = /^\d{2}:\d{2}$/.test(f.ido ?? '') ? f.ido : '';
  let start; let end;
  if (ido) {
    const kezd = new Date(`${f.datum}T${ido}:00Z`);
    const vege = new Date(kezd.getTime() + (Number(f.perc) > 0 ? Number(f.perc) : 60) * 60000);
    const s = (d) => d.toISOString().slice(0, 19);
    start = { dateTime: s(kezd), timeZone: 'Europe/Budapest' };
    end = { dateTime: s(vege), timeZone: 'Europe/Budapest' };
  } else {
    start = { date: f.datum };
    end = { date: kovNap(f.datum) };
  }
  return {
    summary: `${f.kesz ? '✓ ' : ''}${f.nev}`,
    description: f.megjegyzes || '',
    start,
    end,
    extendedProperties: { private: { arajanlatFeladat: String(f.id) } },
  };
}

// Az app naptárába (a többi eseménnyel azonos formában).
export const feladatNaptarEsemenyek = (feladatok) => feladatok.filter((f) => f.datum).map((f) => {
  const e = feladatEsemeny(f);
  // az app naptára helyi időként kezeli a dátumot (az időzóna csak a Google-nek kell)
  const helyi = (x) => (x.dateTime ? { dateTime: x.dateTime } : x);
  return { ...e, start: helyi(e.start), end: helyi(e.end), id: `feladat-${f.id}`, forras: 'feladat', feladatId: f.id, kesz: Boolean(f.kesz) };
});

// A Kezdőlapra: a nem kész feladatok közül a lejártak, a maiak, a holnapiak (és napok > 1 esetén a későbbiek), időrendben.
// Visszaad: [{ ...feladat, mikor: 'lejart' | 'ma' | 'holnap' | 'ÉÉÉÉ-HH-NN' (a későbbi nap) }]
export function kozeliFeladatok(feladatok, ma, napok = 1) {
  const holnap = kovNap(ma);
  const utolso = kovNap(ma, Math.max(1, napok));
  return feladatok
    .filter((f) => !f.kesz && f.datum && f.datum <= utolso)
    .map((f) => ({ ...f, mikor: f.datum < ma ? 'lejart' : f.datum === ma ? 'ma' : f.datum === holnap ? 'holnap' : f.datum }))
    .sort((a, b) => a.datum.localeCompare(b.datum) || String(a.ido || '99').localeCompare(String(b.ido || '99')));
}

// ---- Gyors felvétel egy sorból: „holnap 8:00 Krizsán akna 25000” ----
// Kiszedi a napot (ma, holnap, holnapután, hét napja, „12.5.”, „dec 5”), az időpontot („8:00”, „8.30”, „8-kor”,
// „8 órakor”), és az összeget („25000”, „25 000”, „25e”, „25 ezer”, „25000 Ft”); a maradék a feladat neve.
// Visszaad: { nev, datum, ido, bevetel } (bevetel: szám vagy '').
const HET_NAPJAI = [
  [/^vas[aá]rnap$/, 0], [/^h[eé]tf[oő]n?$/, 1], [/^kedd(en)?$/, 2], [/^szerd[aá]n?$/, 3],
  [/^cs[uü]t[oö]rt[oö]k([oö]n)?$/, 4], [/^p[eé]ntek(en)?$/, 5], [/^szombat(on)?$/, 6],
];
const HONAPOK = ['jan', 'feb', 'm[aá]r', '[aá]pr', 'm[aá]j', 'j[uú]n', 'j[uú]l', 'aug', 'szep', 'okt', 'nov', 'dec'];
const hetNapja = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();

// Az év nélküli dátum: idén, vagy ha már elmúlt, jövőre.
function evNelkul(ho, nap, ma) {
  if (!(ho >= 1 && ho <= 12 && nap >= 1 && nap <= 31)) return '';
  const k = (ev) => `${ev}-${String(ho).padStart(2, '0')}-${String(nap).padStart(2, '0')}`;
  const ev = Number(ma.slice(0, 4));
  return k(ev) >= ma ? k(ev) : k(ev + 1);
}

export function gyorsFeladat(szoveg, ma) {
  let s = ` ${String(szoveg ?? '').replace(/\s+/g, ' ').trim()} `;
  let datum = '';
  let ido = '';
  let bevetel = '';
  const kivesz = (re, fn) => { s = s.replace(re, (...m) => { const r = fn(m); return r === false ? m[0] : ' '; }); };

  // összeg: „25 000”, „25.000”, „25000”, „25e”, „25 ezer”, „25k”, opcionálisan Ft-tal
  kivesz(/\s(\d+(?:[.,]\d+)?)\s?(?:e|ezer|k)(?:\s?ft|\s?forint)?(?=[\s,.;!]|$)/i, (m) => { if (bevetel !== '') return false; bevetel = Math.round(Number(m[1].replace(',', '.')) * 1000); });
  kivesz(/\s(\d{1,3}(?:[ .]\d{3})+|\d{4,})(?:\s?ft|\s?forint)?(?=[\s,;!]|\.?$|\.\s)/i, (m) => { if (bevetel !== '') return false; bevetel = Number(m[1].replace(/[ .]/g, '')); });
  kivesz(/\s(\d{1,3})\s?(?:ft|forint)(?=[\s,.;!]|$)/i, (m) => { if (bevetel !== '') return false; bevetel = Number(m[1]); });

  // dátum: ISO, „12.5.” / „12. 5.”, „dec 5”, „december 5.”
  kivesz(/\s(\d{4})-(\d{2})-(\d{2})(?=\s)/, (m) => { datum = `${m[1]}-${m[2]}-${m[3]}`; });
  if (!datum) kivesz(/\s(\d{1,2})\.\s?(\d{1,2})\.(?:-?(?:[aáeé]n|[aáeé]))?(?=\s)/, (m) => { const d = evNelkul(+m[1], +m[2], ma); if (!d) return false; datum = d; });
  if (!datum) {
    kivesz(new RegExp(`\\s(${HONAPOK.join('|')})[a-zőúéáí]*\\.?\\s(\\d{1,2})\\.?(?:-?(?:[aáeé]n|[aáeé]))?(?=\\s)`, 'i'), (m) => {
      const ho = HONAPOK.findIndex((h) => new RegExp(`^${h}`, 'i').test(m[1])) + 1;
      const d = evNelkul(ho, +m[2], ma); if (!d) return false; datum = d;
    });
  }
  // napnevek: ma, holnap, holnapután, hét napjai (a következő ilyen nap, a mai nap nem számít)
  s = s.split(' ').filter((szo) => {
    const w = szo.toLowerCase().replace(/[,.;!]$/, '');
    if (datum || !w) return true;
    if (w === 'ma') { datum = ma; return false; }
    if (w === 'holnap') { datum = kovNap(ma); return false; }
    if (w === 'holnapután' || w === 'holnaputan') { datum = kovNap(ma, 2); return false; }
    const hn = HET_NAPJAI.find(([re]) => re.test(w));
    if (hn) { datum = kovNap(ma, ((hn[1] - hetNapja(ma) + 6) % 7) + 1); return false; }
    return true;
  }).join(' ');
  s = ` ${s.trim()} `;

  // időpont: „8:00”, „8.30”, „8-kor”, „8 órakor”, „8h”, „de 8”, „du 3” (délután +12)
  const ora = (h, p = 0, du = false) => { let o = +h; if (du && o < 12) o += 12; if (o > 23 || +p > 59) return false; ido = `${String(o).padStart(2, '0')}:${String(p).padStart(2, '0')}`; };
  kivesz(/\s(?:(de|du|délelőtt|délután)\s)?(\d{1,2})[:.](\d{2})(?:-?kor)?(?=[\s,]|$)/i, (m) => (ido ? false : ora(m[2], m[3], /^du|^délu/i.test(m[1] ?? ''))));
  if (!ido) kivesz(/\s(?:(de|du|délelőtt|délután)\s)?(\d{1,2})(?:-?kor|\s?órakor|\s?óra|h)(?=[\s,]|$)/i, (m) => ora(m[2], 0, /^du|^délu/i.test(m[1] ?? '')));
  if (!ido) kivesz(/\s(de|du|délelőtt|délután)\s(\d{1,2})(?=[\s,]|$)/i, (m) => ora(m[2], 0, /^du|^délu/i.test(m[1])));

  let nev = s.replace(/\s+/g, ' ').replace(/^[\s,–-]+|[\s,–-]+$/g, '');
  nev = nev.charAt(0).toUpperCase() + nev.slice(1);
  return { nev, datum: datum || ma, ido, bevetel };
}
