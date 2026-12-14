// Próba nézet (munkaközpontú Kezdőlap): a mentett ajánlatok munkákként, aszerint csoportosítva, hogy hol tartanak
// és mi a következő lépés. Tiszta logika, a felület az app.js-ben van. A régi Kezdőlaphoz nem nyúl.
import { allapotAdat, elfogadott, kivitelezesIdo, reszletAllas } from './ajanlatok.js';

// A munka útja a Próba nézetben (az adatlap tetején a csík ezt mutatja).
export const SZAKASZOK = ['Felmérés', 'Ajánlat', 'Elfogadva', 'Ütemezve', 'Kész', 'Fizetve'];

// Ki van-e fizetve: csak ha vannak részletek, és mind ki van fizetve (régi mentéseknél nincs részlet → nem tudjuk).
const kifizetve = (r) => { const f = reszletAllas(r); return f.db > 0 && f.hatra <= 0; };
// Van-e még kifizetetlen részlet (csak a részletekkel felvett munkáknál figyeljük).
const fizetesreVar = (r) => { const f = reszletAllas(r); return f.db > 0 && f.hatra > 0; };

// Hol tart a munka: a SZAKASZOK indexe (-1: elutasítva).
export function munkaAllasa(r, ma) {
  const cs = allapotAdat(r?.allapot).csoport;
  if (cs === 'elutasitva') return -1;
  if (cs === 'folyamatban') return 0;
  if (cs === 'elkuldve') return 1;
  if (kifizetve(r)) return 5;
  const ido = kivitelezesIdo(r);
  if (r.allapot === 'kesz') return 4;
  return ido ? 3 : 2;
}

// A munkák csoportjai a Próba nézethez. Visszaad: { ma: [r], csoportok: [{ kod, cim, tetelek: [r] }], lezartDb }.
// ma: ami ma zajlik (a kivitelezés egyik munkanapja ma van, és még nincs kész).
// Sorrend: lezárásra vár, ütemezésre vár, döntésre vár, fizetésre vár, következő munkák, készülő ajánlatok.
export function munkaCsoportok(ajanlatok, ma) {
  const ki = { lezaras: [], utemezes: [], dontes: [], fizetes: [], kovetkezo: [], keszul: [] };
  const maiak = [];
  let lezartDb = 0;
  for (const r of ajanlatok ?? []) {
    if (!r?.id) continue;
    const cs = allapotAdat(r.allapot).csoport;
    const ido = kivitelezesIdo(r);
    if (cs === 'folyamatban') ki.keszul.push(r);
    else if (cs === 'elkuldve') ki.dontes.push(r);
    else if (cs === 'elutasitva') lezartDb += 1;
    else if (elfogadott(r.allapot)) {
      if (r.allapot === 'kesz') { if (fizetesreVar(r)) ki.fizetes.push(r); else lezartDb += 1; }
      else if (!ido) ki.utemezes.push(r);
      else if (ido.munkanapok.includes(ma)) maiak.push(r);
      else if (ido.vege < ma) ki.lezaras.push(r);
      else if (ido.kezd > ma) ki.kovetkezo.push(r);
      else maiak.push(r); // a kezdés és a vége között, de ma nem munkanap (pl. hétvége): ez is a mostani munka
    }
  }
  const kezd = (r) => kivitelezesIdo(r)?.kezd ?? '';
  const ujabb = (a, b) => String(b.modositva ?? '').localeCompare(String(a.modositva ?? ''));
  ki.kovetkezo.sort((a, b) => kezd(a).localeCompare(kezd(b)));
  ki.lezaras.sort((a, b) => (kivitelezesIdo(a)?.vege ?? '').localeCompare(kivitelezesIdo(b)?.vege ?? ''));
  for (const k of ['utemezes', 'dontes', 'fizetes', 'keszul']) ki[k].sort(ujabb);
  maiak.sort((a, b) => (kivitelezesIdo(a)?.ido || '99:99').localeCompare(kivitelezesIdo(b)?.ido || '99:99'));
  const CIMEK = [['lezaras', 'Lezárásra vár'], ['utemezes', 'Ütemezésre vár'], ['dontes', 'Döntésre vár'],
    ['fizetes', 'Fizetésre vár'], ['kovetkezo', 'Következő munkák'], ['keszul', 'Készülő ajánlatok']];
  return {
    ma: maiak,
    csoportok: CIMEK.filter(([k]) => ki[k].length).map(([kod, cim]) => ({ kod, cim, tetelek: ki[kod] })),
    lezartDb,
  };
}

// Hányadik munkanap ma: { nap, napok } vagy null.
export function hanyadikNap(r, ma) {
  const ido = kivitelezesIdo(r);
  if (!ido) return null;
  const i = ido.munkanapok.indexOf(ma);
  return i < 0 ? null : { nap: i + 1, napok: ido.napok };
}
