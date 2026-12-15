// Elfogadott ajánlatok automatikus szinkronja a Google Naptárral (gombnyomás nélkül).
// Tiszta függvények: eldöntik, mi a teendő egy ajánlattal.

// Az esemény lényege: ha ez változik, frissíteni kell (időpont, cím, helyszín, leírás).
export const esemenyKulcs = (e) => JSON.stringify([e.start, e.end, e.summary ?? '', e.location ?? '', e.description ?? '']);

// elfogadva: az ajánlat elfogadott (Elfogadva / Kivitelezés / Kész); esemeny: a naptarEsemeny() eredménye (vagy null,
// ha nincs időpont); esemenyId: a Google-esemény azonosítója (ha már felkerült); utolsoKulcs: amit legutóbb szinkronizáltunk.
// Visszaad: null | { tipus: 'letrehoz' | 'frissit', kulcs } | { tipus: 'torol' }
export function szinkronTeendo({ elfogadva, esemeny, esemenyId, utolsoKulcs }) {
  if (!elfogadva || !esemeny) {
    // csak azt töröljük, amit mi vittünk fel automatikusan (a kézzel felvitt eseményhez nem nyúlunk)
    return esemenyId && utolsoKulcs ? { tipus: 'torol' } : null;
  }
  const kulcs = esemenyKulcs(esemeny);
  if (!esemenyId) return { tipus: 'letrehoz', kulcs };
  if (kulcs !== utolsoKulcs) return { tipus: 'frissit', kulcs };
  return null;
}
