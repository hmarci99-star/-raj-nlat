// Kereső a Kezdőlapon: ajánlatok és saját feladatok egyszerre, név, cím, telefonszám, e-mail vagy megjegyzés szerint.
// Ékezet- és kisbetű-független; a telefonszámnál csak a számjegyek számítanak (pl. „30 123” megtalálja a +36 30 123…-at).
// Tiszta függvény.

const norm = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const szamjegyek = (x) => String(x ?? '').replace(/\D/g, '');

// ajanlatok: a mentett ajánlatok; feladatok: a saját feladatok. Visszaad: [{ tipus: 'ajanlat'|'feladat', id, elem, talalat }]
export function globalKereses(ajanlatok, feladatok, szoveg, max = 8) {
  const szavak = norm(szoveg).trim().split(/\s+/).filter(Boolean);
  if (!szavak.length || norm(szoveg).trim().length < 2) return [];
  const jegyek = szamjegyek(szoveg);
  const telKeres = jegyek.length >= 3 && /^[\d\s+()/-]+$/.test(String(szoveg).trim());
  const egyezik = (szoveg2, tel) => (telKeres
    ? szamjegyek(tel).includes(jegyek) || szamjegyek(tel).replace(/^36/, '06').includes(jegyek)
    : szavak.every((w) => szoveg2.includes(w)));
  const ki = [];
  for (const a of ajanlatok ?? []) {
    const u = a.adat?.adatok?.ugyfel ?? {};
    const szov = norm([a.ugyfel, a.cim, a.szam, u.nev, u.cim, u.munkaHelye, u.email, u.telefon].join(' '));
    if (egyezik(szov, u.telefon)) ki.push({ tipus: 'ajanlat', id: a.id, elem: a, ido: a.modositva || a.letrehozva || '' });
  }
  for (const f of feladatok ?? []) {
    const szov = norm(`${f.nev} ${f.megjegyzes ?? ''}`);
    if (egyezik(szov, f.megjegyzes)) ki.push({ tipus: 'feladat', id: f.id, elem: f, ido: f.datum || '' });
  }
  // a nyitott feladatok és a frissebb ajánlatok elöl
  return ki.sort((a, b) => Number(Boolean(a.elem.kesz)) - Number(Boolean(b.elem.kesz)) || String(b.ido).localeCompare(String(a.ido))).slice(0, max);
}

// A Folytatás csempére: a legutóbb módosított, még élő ajánlatok (elutasítottak és lezártak nélkül).
export const legutobbiAjanlatok = (ajanlatok, kiveve = null, db = 3) => (ajanlatok ?? [])
  .filter((a) => a.id !== kiveve && !['elutasitva', 'kesz'].includes(a.allapot) && !a.regi)
  .sort((a, b) => String(b.modositva || b.letrehozva || '').localeCompare(String(a.modositva || a.letrehozva || '')))
  .slice(0, db);
