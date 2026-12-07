// Az árak forrása az ajánlatban: „becsült” (korábbi bolti árból, magától beírva) vagy „friss” (a mostani bolti PDF-ből).
// Tiszta függvények; a jelölés külön objektumban van, az árak (allapot.arak) szerkezete nem változik.
//
// becsles: { be: true|false, tetelek: { kulcs: { bolti?: true, kedvezmenyes?: true } } }
//   be: false → nem tölt ki magától (pl. az „Árak törlése” után, vagy a régi, mentett ajánlatoknál nincs is ilyen).

export const AR_MEZOK = ['bolti', 'kedvezmenyes'];

export const ujBecsles = () => ({ be: true, tetelek: {} });

// A hiányzó árak kitöltése a korábbi árakból (ármemória). Csak az üres mezőt tölti, a meglévő árat nem írja felül.
// kulcsok: a mostani anyaglista tételeinek kulcsai. Visszaad: { arak, becsles, db } – db: hány mezőt töltött ki.
// kenyszer: akkor is kitölt, ha a becsles.be hamis (a „Korábbi árak beírása” gomb).
export function becsultKitoltes(kulcsok, arak, memoria, becsles, { kenyszer = false } = {}) {
  if (!becsles || (!becsles.be && !kenyszer)) return { arak, becsles, db: 0 };
  let ujArak = arak;
  let ujTetelek = becsles.tetelek ?? {};
  let db = 0;
  for (const k of kulcsok) {
    const m = memoria?.[k];
    if (!m) continue;
    for (const f of AR_MEZOK) {
      if (Number.isFinite(ujArak[k]?.[f]) || !Number.isFinite(m[f])) continue;
      if (ujArak === arak) ujArak = { ...arak };
      if (ujTetelek === becsles.tetelek) ujTetelek = { ...becsles.tetelek };
      ujArak[k] = { ...ujArak[k], [f]: m[f] };
      ujTetelek[k] = { ...ujTetelek[k], [f]: true };
      db += 1;
    }
  }
  return db ? { arak: ujArak, becsles: { ...becsles, tetelek: ujTetelek }, db } : { arak, becsles, db: 0 };
}

// A jelölés levétele (az ár friss lett vagy kézzel átírtad). mezok: ['bolti'] stb. Mindig új objektumot ad.
export function becslesTorles(becsles, kulcs, mezok = AR_MEZOK) {
  if (!becsles?.tetelek?.[kulcs]) return becsles;
  const t = { ...becsles.tetelek[kulcs] };
  for (const f of mezok) delete t[f];
  const tetelek = { ...becsles.tetelek };
  if (Object.keys(t).length) tetelek[kulcs] = t; else delete tetelek[kulcs];
  return { ...becsles, tetelek };
}

// Egy ár forrása: 'becsult' | 'friss' | '' (kézi vagy ismeretlen). feltoltesek: allapot.feltoltesek (a PDF-ek).
export function arForras(kulcs, mezo, becsles, feltoltesek) {
  if (becsles?.tetelek?.[kulcs]?.[mezo]) return 'becsult';
  for (const f of Object.values(feltoltesek ?? {})) {
    if (f?.arKulcsok?.includes(kulcs) && (f.mezok ?? AR_MEZOK).includes(mezo)) return 'friss';
  }
  return '';
}

// Hány tétel ára becsült a listán (bármelyik mezője). kulcsok: a mostani anyaglista kulcsai.
export function becsultDb(kulcsok, becsles) {
  return kulcsok.filter((k) => Object.keys(becsles?.tetelek?.[k] ?? {}).length).length;
}
