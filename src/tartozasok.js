// Tartozások: a boltnak járó (átutalásos) anyagszámlák és a nekem járó, még ki nem fizetett összegek.
// Tiszta függvények: a bolti PDF szövegéből az adatok kiolvasása és a lista csoportosítása.

const szam = (s) => Number(String(s).replace(/[\s .]/g, '').replace(',', '.'));
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export function napHozzaad(datum, nap) {
  const d = new Date(`${datum}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + nap);
  return d.toISOString().slice(0, 10);
}

export function napokKulonbseg(tol, ig) {
  return Math.round((Date.parse(`${ig}T12:00:00Z`) - Date.parse(`${tol}T12:00:00Z`)) / 86400000);
}

// A bolti ajánlat / számla PDF szövegéből: { osszeg, datum, hatarido, fizetesiNap, bolt, szam }.
// Ami nem található, az üres marad (a felhasználó pótolja).
export function pdfAdatok(szoveg) {
  const t = String(szoveg ?? '');
  const ki = { osszeg: 0, datum: '', hatarido: '', fizetesiNap: 0, bolt: '', szam: '' };
  // végösszeg: a fejléc "Bruttó érték: 781 589 Ft"-ja, különben a Fizetendő / Végösszeg / Összesen közül a legnagyobb
  const brutto = /Bruttó\s+érték\s*:\s*([\d\s .]+(?:,\d+)?)\s*Ft/i.exec(t);
  if (brutto) ki.osszeg = Math.round(szam(brutto[1]));
  else {
    const jeloltek = [...t.matchAll(/(?:Fizetendő(?:\s+összeg)?|Végösszeg|Összesen|Bruttó\s+összesen)\s*:?\s*([\d\s .]+(?:,\d+)?)\s*Ft/gi)].map((m) => szam(m[1])).filter((x) => x > 0);
    if (jeloltek.length) ki.osszeg = Math.round(Math.max(...jeloltek));
  }
  const datum = /(?:Dátum|Kelt|Számla\s+kelte|Kiállítás\s+dátuma)\s*:?\s*(\d{4})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})/i.exec(t);
  if (datum) ki.datum = iso(datum[1], datum[2], datum[3]);
  const fizHat = /(?:Fizetési\s+határidő|Esedékesség|Fizetési\s+határnap)\s*:?\s*(\d{4})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})/i.exec(t);
  const nap = /Átutalás\s*\(\s*(\d{1,3})\s*nap\s*\)/i.exec(t) ?? /(\d{1,3})\s*napos\s+átutalás/i.exec(t);
  if (nap) ki.fizetesiNap = Number(nap[1]);
  if (fizHat) ki.hatarido = iso(fizHat[1], fizHat[2], fizHat[3]);
  else if (ki.datum && ki.fizetesiNap) ki.hatarido = napHozzaad(ki.datum, ki.fizetesiNap);
  const sz = /(?:Ajánlat\s+szám|Számlaszám|Számla\s+szám|Sorszám|Bizonylat\s*szám)[ \t]*:[ \t]*([A-Z0-9][A-Z0-9/\-_.]*)/i.exec(t);
  if (sz) ki.szam = sz[1];
  // bolt: a leggyakoribb cégnév (Kft. / Zrt. / Bt.), a szoftvergyártó (Vector) nélkül
  const db = new Map();
  for (const m of t.matchAll(/(?:^|[\s\-–])([A-ZÁÉÍÓÖŐÚÜŰ][\wÁÉÍÓÖŐÚÜŰáéíóöőúüű.&-]*(?:[ \t]+[A-ZÁÉÍÓÖŐÚÜŰ][\wÁÉÍÓÖŐÚÜŰáéíóöőúüű.&-]*){0,3})[ \t]+(Kft|Zrt|Bt|Nyrt)\.?/g)) {
    const nev = `${m[1].trim()} ${m[2]}.`;
    if (/^vector/i.test(nev)) continue;
    db.set(nev, (db.get(nev) ?? 0) + 1);
  }
  if (db.size) ki.bolt = [...db.entries()].sort((a, b) => b[1] - a[1])[0][0];
  return ki;
}

// Egy tartozás állapota a mai naphoz: kifizetve | lejart | hamarosan (≤ 3 nap) | nyitott.
export function tartozasAllapot(t, ma) {
  if (t.kifizetve) return 'kifizetve';
  if (!t.hatarido) return 'nyitott';
  const n = napokKulonbseg(ma, t.hatarido);
  if (n < 0) return 'lejart';
  if (n <= 3) return 'hamarosan';
  return 'nyitott';
}

// Összesítés és sorrend: elöl a lejártak, aztán határidő szerint, a kifizetettek a végén (legutóbb fizetett elöl).
export function tartozasOsszesites(lista, ma) {
  const tetelek = (lista ?? []).map((t) => ({ ...t, allapot: tartozasAllapot(t, ma), napok: t.hatarido ? napokKulonbseg(ma, t.hatarido) : null }));
  const nyitott = tetelek.filter((t) => t.allapot !== 'kifizetve');
  const rend = { lejart: 0, hamarosan: 1, nyitott: 2 };
  nyitott.sort((a, b) => rend[a.allapot] - rend[b.allapot] || String(a.hatarido || '9999').localeCompare(String(b.hatarido || '9999')));
  const kifizetett = tetelek.filter((t) => t.allapot === 'kifizetve').sort((a, b) => String(b.kifizetveDatum ?? '').localeCompare(String(a.kifizetveDatum ?? '')));
  const osszeg = (l, irany) => l.filter((t) => (t.irany ?? 'en') === irany).reduce((s, t) => s + (Number(t.osszeg) || 0), 0);
  return {
    nyitott, kifizetett,
    enTartozom: osszeg(nyitott, 'en'),
    nekemTartoznak: osszeg(nyitott, 'nekem'),
    lejart: osszeg(nyitott.filter((t) => t.allapot === 'lejart'), 'en') + osszeg(nyitott.filter((t) => t.allapot === 'lejart'), 'nekem'),
    lejartDb: nyitott.filter((t) => t.allapot === 'lejart').length,
  };
}

// A Kezdőlapra: a ki nem fizetett tartozások, amelyek lejártak, vagy ma / holnap (napok > 1 esetén a következő napokban) esedékesek.
// mikor: 'lejart' | 'ma' | 'holnap' | 'ÉÉÉÉ-HH-NN' (a későbbi nap)
export function kozeliTartozasok(lista, ma, napok = 1) {
  const holnap = napHozzaad(ma, 1);
  const utolso = napHozzaad(ma, Math.max(1, napok));
  return (lista ?? []).filter((t) => !t.kifizetve && t.hatarido && t.hatarido <= utolso)
    .map((t) => ({ ...t, mikor: t.hatarido < ma ? 'lejart' : t.hatarido === ma ? 'ma' : t.hatarido === holnap ? 'holnap' : t.hatarido }))
    .sort((a, b) => a.hatarido.localeCompare(b.hatarido));
}
