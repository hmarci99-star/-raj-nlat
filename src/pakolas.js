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
