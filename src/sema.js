// A mentett adatok sémaverziója, migrációja és a biztonsági mentés (JSON) ellenőrzése.
//
// schemaVersion 1: minden ajánlat-rekord kap `schemaVersion: 1`-et, a tételek `source: 'auto' | 'manual'`
// jelölést (a bolti PDF-ből jött plusz tétel (forras) 'auto', a kézi tétel 'manual'), a hiányzó mezők az alapértéket.
// A régi (verzió nélküli) adatok betöltéskor csendben kiegészülnek; a meglévő adat nem vész el.

export const SEMA_VERZIO = 1;
export const MENTES_TIPUS = 'arajanlat-mentes';

const objektum = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : null);
const tomb = (x) => (Array.isArray(x) ? x : []);

// Egész forint (a pénzösszegek tárolásához és kerekítéséhez): nem szám → 0.
export function egeszFt(x) {
  const n = Math.round(Number(x));
  return Number.isFinite(n) ? n : 0;
}

// Egy ajánlat-rekord migrálása a jelenlegi sémára. Nem módosítja a bemenetet; visszaad: { rekord, valtozott }.
export function ajanlatMigralas(r) {
  if (!objektum(r) || !r.id) return { rekord: null, valtozott: true };
  if (r.schemaVersion === SEMA_VERZIO) return { rekord: r, valtozott: false };
  const adat = objektum(r.adat) ? { ...r.adat } : {};
  adat.projekt = objektum(adat.projekt) ?? {};
  adat.plusz = tomb(adat.plusz).filter(objektum).map((t) => (t.source ? t : { ...t, source: t.forras ? 'auto' : 'manual' }));
  adat.keziMunkadij = tomb(adat.keziMunkadij).filter(objektum).map((m) => ({ ...m, osszeg: egeszFt(m.osszeg), source: m.source ?? 'manual' }));
  const adatok = objektum(adat.adatok) ?? {};
  adat.adatok = { ...adatok, ugyfel: objektum(adatok.ugyfel) ?? {}, ajanlat: objektum(adatok.ajanlat) ?? {} };
  const osszeg = objektum(r.osszeg) ? Object.fromEntries(Object.entries(r.osszeg).map(([k, v]) => [k, typeof v === 'number' ? egeszFt(v) : v])) : r.osszeg;
  return {
    rekord: { ...r, schemaVersion: SEMA_VERZIO, ugyfel: typeof r.ugyfel === 'string' ? r.ugyfel : '', allapot: r.allapot || 'felmeres', adat, ...(osszeg !== undefined && { osszeg }) },
    valtozott: true,
  };
}

// Az ajánlatlista migrálása; visszaad: { ajanlatok, valtozott }.
export function ajanlatokMigralas(lista) {
  let valtozott = !Array.isArray(lista);
  const ajanlatok = [];
  for (const r of tomb(lista)) {
    const m = ajanlatMigralas(r);
    valtozott = valtozott || m.valtozott;
    if (m.rekord) ajanlatok.push(m.rekord);
  }
  return { ajanlatok, valtozott };
}

// A biztonsági mentés fájl ellenőrzése. Hibás fájlnál magyar hibaüzenettel dob, és semmit nem ír felül.
// Visszaad: a migrált mentés { schemaVersion, ajanlatok, beallitasok, keszult }.
export function mentesEllenorzes(szoveg) {
  let adat;
  try { adat = JSON.parse(szoveg); } catch { throw new Error('A fájl nem olvasható: nem érvényes JSON. Válaszd ki az alkalmazás mentésfájlját (.json).'); }
  if (!objektum(adat)) throw new Error('A fájl szerkezete hibás: nem az alkalmazás mentésfájlja.');
  if (adat.tipus !== MENTES_TIPUS) throw new Error('Ez nem az alkalmazás mentésfájlja (hiányzik a mentés azonosítója).');
  if (!Array.isArray(adat.ajanlatok)) throw new Error('A mentésfájl sérült: hiányzik az ajánlatok listája.');
  const verzio = Number(adat.schemaVersion ?? adat.verzio ?? 1);
  if (!Number.isFinite(verzio) || verzio > SEMA_VERZIO) throw new Error('Ezt a mentést az alkalmazás újabb változata készítette. Frissítsd az alkalmazást, és próbáld újra.');
  const rossz = adat.ajanlatok.filter((r) => !objektum(r) || typeof r.id !== 'string' || !r.id).length;
  if (rossz) throw new Error(`A mentésfájl sérült: ${rossz} ajánlatnak hiányzik az azonosítója.`);
  if (adat.beallitasok !== undefined && !objektum(adat.beallitasok)) throw new Error('A mentésfájl sérült: a beállítások része hibás.');
  return { schemaVersion: SEMA_VERZIO, ajanlatok: ajanlatokMigralas(adat.ajanlatok).ajanlatok, beallitasok: adat.beallitasok ?? {}, keszult: adat.keszult ?? null };
}

// A mentésfájl neve: ajanlatok-mentes-ÉÉÉÉ-HH-NN.json
export const mentesFajlnev = (d = new Date()) => `ajanlatok-mentes-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;

const HONAP_ROVID = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
// Rövid dátum: „dec. 21.” (ÉÉÉÉ-HH-NN vagy ISO időbélyeg)
export function rovidDatum(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ''));
  if (!m) return '';
  return `${HONAP_ROVID[Number(m[2]) - 1] ?? ''} ${Number(m[3])}.`;
}

// Az utolsó mentés kijelzése: { szoveg, regi } – regi: nincs még, vagy több mint 7 napja volt.
export function utolsoMentesSzoveg(idobelyeg, most = Date.now()) {
  const t = Number(idobelyeg) || 0;
  if (!t) return { szoveg: 'Még nem készült mentés.', regi: true };
  const d = new Date(t);
  const datum = `${d.getFullYear()}. ${HONAP_ROVID[d.getMonth()]} ${d.getDate()}.`;
  return { szoveg: `Utolsó mentés: ${datum}`, regi: most - t > 7 * 86400000 };
}

// Ügyfélnév nélküli (Gyors kalkuláció) ajánlat egységes címkéje: „Névtelen kalkuláció · dec. 21.”
export function ajanlatCimke(r) {
  const nev = String(r?.ugyfel ?? '').trim();
  if (nev) return nev;
  const nap = rovidDatum(r?.datum || r?.letrehozva || r?.modositva);
  return `Névtelen kalkuláció${nap ? ` · ${nap}` : ''}`;
}
