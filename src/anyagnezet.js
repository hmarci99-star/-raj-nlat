// A 2. lépés (Anyag) megjelenítési segédei: kategóriás csoportosítás és a saját árrés (csak a vállalkozónak látszik).
// Az árak és összegek számítása továbbra is az arak.js ajanlat() függvényében van; ez a modul csak előkészít és összegez.
import { ANYAG_CSOPORTOK, anyagCsoport } from './anyaglista.js';
import { tetelKulcs } from './arak.js';

const egesz = (x) => Math.round(Number(x) || 0);

// Az anyaglista sorai kategóriánként (Lefolyó, Csövek, Idomok, Fűtés, Szerelvények), a képernyő sorrendjében.
// arak: { kulcs: { bolti, kedvezmenyes } } – a sor egységára a bolti (bruttó, ügyfélnek számolt) ár, a sorösszeg egész Ft.
export function anyagCsoportok(sorok, arak = {}) {
  const rend = new Intl.Collator('hu', { numeric: true, sensitivity: 'base' });
  const csoportok = new Map(ANYAG_CSOPORTOK.map((c) => [c.nev, []]));
  for (const s of sorok) {
    const ar = arak[tetelKulcs(s)]?.bolti;
    const egysegar = Number.isFinite(ar) ? ar : null;
    csoportok.get(anyagCsoport(s.cikk)).push({ ...s, egysegar, osszeg: egysegar === null ? null : egesz(egysegar * s.mennyiseg) });
  }
  return [...csoportok].filter(([, l]) => l.length).map(([nev, lista]) => ({
    nev,
    sorok: lista.sort((a, b) => rend.compare(a.cikk, b.cikk)),
    osszeg: lista.reduce((t, s) => t + (s.osszeg ?? 0), 0),
    arazatlan: lista.filter((s) => s.egysegar === null).length,
  }));
}

// A saját árrés beállítása: mod '' (nincs – a bolti listaár megy az ügyfélnek) | 'szazalek' | 'ft'.
// Visszaad: a bolti anyagösszegre jövő felár százalékban (az ajanlat() anyagKezelesSzazalek paraméteréhez).
// Fix Ft-nál az alapösszeghez (felár nélküli bolti anyagösszeg) arányosan, így tételenként oszlik el, és a tételárakban marad.
export function arresSzazalek(mod, ertek, alapOsszeg) {
  const v = Number(String(ertek ?? '').replace(',', '.'));
  if (!(v > 0)) return 0;
  if (mod === 'szazalek') return Math.min(v, 1000);
  if (mod === 'ft') return alapOsszeg > 0 ? (v / alapOsszeg) * 100 : 0;
  return 0;
}

// Saját árrés mellett a beszerzési ár: ahol nincs külön kedvezményes ár, a bolti árat fizeted (az lesz a beszerzés),
// így a felár a haszonban is megjelenik. Árrés nélkül az árak változatlanok.
export function szamolasArak(arak, aktiv) {
  if (!aktiv) return arak;
  const uj = {};
  for (const [k, ar] of Object.entries(arak)) {
    uj[k] = Number.isFinite(ar?.bolti) && !Number.isFinite(ar?.kedvezmenyes) ? { ...ar, kedvezmenyes: ar.bolti } : ar;
  }
  return uj;
}

// Az Árrés fiók összesítője egy ajanlat() eredményből: beszerzési költség, árrés (Ft, %), ügyfélnek számolt anyagösszeg.
export function arresOsszegzes(a) {
  const anyag = a?.anyag ?? [];
  const beszerzes = anyag.reduce((t, s) => t + (s.kedvOsszeg ?? (Number.isFinite(s.bolti) ? egesz(s.bolti * s.mennyiseg) : 0)), 0);
  const ugyfelnek = egesz(a?.anyagBolti);
  const arres = ugyfelnek - beszerzes;
  return { beszerzes, arres, ugyfelnek, szazalek: beszerzes > 0 ? Math.round((arres / beszerzes) * 1000) / 10 : null };
}
