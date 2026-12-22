// Gyors bevétel / kiadás a Kezdőlapról: a kézi tételek (Pénz → Célok és tételek → Kézi tételek) gyors felvétele.
// A tétel alakja ugyanaz, mint a Pénz fülön felvetté: { id, datum, nev, osszeg (kiadásnál negatív, egész Ft), kie }.

export const GYORS_KATEGORIAK = {
  bevetel: ['Készpénzes munka', 'Kisebb javítás', 'Kiszállási díj', 'Előleg'],
  kiadas: ['Üzemanyag', 'Anyag', 'Szerszám', 'Parkolás, útdíj', 'Étkezés'],
};

// Az űrlap adataiból a kézi tétel; érvénytelen (0 / üres) összegnél null.
// osszeg: szöveg vagy szám („12 500”, „12500,4”), elojel: 1 (bevétel) | -1 (kiadás).
export function gyorsTetel({ osszeg, elojel = 1, nev = '', kategoria = '', datum, kie = 'kozos' }, id) {
  const n = Math.abs(Math.round(Number(String(osszeg ?? '').replace(/[\s\u00a0]/g, '').replace(',', '.')) || 0));
  if (!n) return null;
  const e = Number(elojel) < 0 ? -1 : 1;
  const nevek = [String(kategoria).trim(), String(nev).trim()].filter(Boolean);
  return {
    id,
    datum: /^\d{4}-\d{2}-\d{2}$/.test(datum ?? '') ? datum : new Date().toISOString().slice(0, 10),
    nev: nevek.join(' – ') || (e < 0 ? 'Kiadás' : 'Bevétel'),
    osszeg: n * e,
    kie: kie || 'kozos',
  };
}

// Egy hónap (ÉÉÉÉ-HH) kézi tételei: bevétel, kiadás (pozitív számként) és darabszám.
export function haviKeziOsszeg(tetelek, honap) {
  const ho = (tetelek ?? []).filter((t) => String(t?.datum ?? '').startsWith(honap));
  const be = ho.filter((t) => t.osszeg > 0).reduce((s, t) => s + Math.round(t.osszeg), 0);
  const ki = ho.filter((t) => t.osszeg < 0).reduce((s, t) => s - Math.round(t.osszeg), 0);
  return { be, ki, db: ho.length };
}
