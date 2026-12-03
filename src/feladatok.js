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

// A Kezdőlapra: a nem kész feladatok közül a lejártak, a maiak és a holnapiak, időrendben.
// Visszaad: [{ ...feladat, mikor: 'lejart' | 'ma' | 'holnap' }]
export function kozeliFeladatok(feladatok, ma) {
  const holnap = kovNap(ma);
  return feladatok
    .filter((f) => !f.kesz && f.datum && f.datum <= holnap)
    .map((f) => ({ ...f, mikor: f.datum < ma ? 'lejart' : f.datum === ma ? 'ma' : 'holnap' }))
    .sort((a, b) => a.datum.localeCompare(b.datum) || String(a.ido || '99').localeCompare(String(b.ido || '99')));
}
