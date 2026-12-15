// Pakolólista az elfogadott munkához: az ajánlat anyaglistája kipipálható tételekként („14 / 22 tétel megvan”).
// Tiszta függvények. A pipák az ajánlat rekordján vannak: r.pakolas = { 'cikk|egyseg': true }.
import { tetelKulcs } from './arak.js';
import { elfogadott } from './ajanlatok.js';

// Az anyaglista mentett alakja (az ajánlat pillanatképében: adat.anyagLista): csak név, egység, mennyiség.
export const anyagPillanat = (sorok) => (sorok ?? [])
  .filter((s) => s?.cikk && Number(s.mennyiseg) > 0)
  .map((s) => ({ cikk: s.cikk, egyseg: s.egyseg || 'db', mennyiseg: Number(s.mennyiseg) }));

// Pakolólista: a tételek a lista sorrendjében, megvan-e; a listán már nem szereplő tétel pipája nem számít.
export function pakoloLista(sorok, pipak = {}) {
  const tetelek = anyagPillanat(sorok).map((s) => ({ ...s, kulcs: tetelKulcs(s), megvan: Boolean(pipak?.[tetelKulcs(s)]) }));
  const db = tetelek.filter((t) => t.megvan).length;
  return { tetelek, db, osszes: tetelek.length, kesz: tetelek.length > 0 && db === tetelek.length };
}

// Egy tétel pipája (ertek nélkül vált). Mindig új objektumot ad.
export function pipaValtas(pipak, kulcs, ertek) {
  const uj = { ...(pipak ?? {}) };
  if (ertek ?? !uj[kulcs]) uj[kulcs] = true; else delete uj[kulcs];
  return uj;
}

// Pakolólista az elfogadott (elfogadva, kivitelezés, kész) ajánlatoknál van; a régi, beolvasott ajánlatnak nincs anyaglistája.
export const pakolasElerheto = (r) => Boolean(r) && !r.regi && elfogadott(r.allapot);

// ---- Szerszámok: ami a munkához kell (pl. létra), az ajánlat rekordján: r.szerszamok = ['Létra', …] ----
// A pipájuk a pakolás pipái között van ('szerszam|<kisbetűs név>' kulccsal), így az anyaggal együtt számít a pakolásba.
export const SZERSZAM_ALAP = ['Létra', 'Fúrógép', 'Vésőgép', 'Présgép', 'Csőfagyasztó', 'Hegesztő', 'Nyomáspróba-pumpa', 'Csőkamera', 'Porszívó', 'Hosszabbító'];
export const szerszamKulcs = (nev) => `szerszam|${String(nev ?? '').trim().toLowerCase()}`;

// Tisztított lista: levágott, legfeljebb 40 karakteres nevek, kis- és nagybetűtől függetlenül egyszer.
export function szerszamTisztit(lista) {
  const latott = new Set();
  const ki = [];
  for (const x of Array.isArray(lista) ? lista : []) {
    const nev = String(x ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!nev || latott.has(nev.toLowerCase())) continue;
    latott.add(nev.toLowerCase());
    ki.push(nev);
  }
  return ki;
}

// A munka szerszámai a pipákkal: [{ nev, kulcs, megvan }]
export const szerszamLista = (szerszamok, pipak = {}) => szerszamTisztit(szerszamok)
  .map((nev) => ({ nev, kulcs: szerszamKulcs(nev), megvan: Boolean(pipak?.[szerszamKulcs(nev)]) }));

// Az anyag (ha van lista) és a szerszámok együtt: { tetelek, szerszamok, db, osszes, kesz, hianyzoSzerszam: ['Létra'] }
export function teljesPakolas(sorok, szerszamok, pipak = {}) {
  const a = sorok ? pakoloLista(sorok, pipak) : { tetelek: [], db: 0, osszes: 0 };
  const sz = szerszamLista(szerszamok, pipak);
  const db = a.db + sz.filter((x) => x.megvan).length;
  const osszes = a.osszes + sz.length;
  return { tetelek: a.tetelek, szerszamok: sz, db, osszes, kesz: osszes > 0 && db === osszes, hianyzoSzerszam: sz.filter((x) => !x.megvan).map((x) => x.nev) };
}

// Javaslatok a választóhoz: a korábban használt szerszámok (legutóbbi elöl), aztán az alaplista – a már felvettek nélkül.
export function szerszamJavaslatok(hasznalt, mar = []) {
  const van = new Set(szerszamTisztit(mar).map((x) => x.toLowerCase()));
  return szerszamTisztit([...(hasznalt ?? []), ...SZERSZAM_ALAP]).filter((x) => !van.has(x.toLowerCase()));
}
