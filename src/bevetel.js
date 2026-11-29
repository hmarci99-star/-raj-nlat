// Bevételszámláló: az elfogadott ajánlatok végösszege + kézi tételek (pl. ajánlat nélküli munka,
// készpénzes javítás, korrekció; negatív összeggel levonás is). Tiszta függvények.

import { elfogadott, ajanlatEve } from './ajanlatok.js';

const honapja = (datum) => String(datum || '').slice(0, 7); // 'ÉÉÉÉ-HH'

// kezi: [{ id, datum: 'ÉÉÉÉ-HH-NN', nev, osszeg }]; ev: '2026' vagy 'mind'; ma: 'ÉÉÉÉ-HH-NN'
export function bevetelOsszesites(ajanlatok, kezi, ev = 'mind', ma = new Date().toISOString().slice(0, 10)) {
  const elf = ajanlatok.filter((a) => elfogadott(a.allapot));
  const evben = (d) => ev === 'mind' || String(d).slice(0, 4) === ev;
  const ajanlatDatum = (a) => a.datum || a.letrehozva || '';
  const ajanlatokbol = elf.filter((a) => ev === 'mind' || ajanlatEve(a) === ev).reduce((t, a) => t + (a.osszeg?.vegosszeg || 0), 0);
  const keziEvben = kezi.filter((k) => evben(k.datum));
  const keziOssz = keziEvben.reduce((t, k) => t + (Number(k.osszeg) || 0), 0);
  const ho = honapja(ma);
  const honapban = elf.filter((a) => honapja(ajanlatDatum(a)) === ho).reduce((t, a) => t + (a.osszeg?.vegosszeg || 0), 0)
    + kezi.filter((k) => honapja(k.datum) === ho).reduce((t, k) => t + (Number(k.osszeg) || 0), 0);
  return { ajanlatokbol, kezi: keziOssz, osszes: ajanlatokbol + keziOssz, honapban, keziTetelek: [...keziEvben].sort((a, b) => String(b.datum).localeCompare(String(a.datum))) };
}
