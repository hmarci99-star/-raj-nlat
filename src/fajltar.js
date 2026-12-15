// Csatolt fájlok (pl. a tartozásokhoz feltöltött anyag-PDF-ek) a böngésző IndexedDB-jében, ezen a készüléken.
// A localStorage kicsi lenne hozzájuk; itt a fájl maga (Blob) tárolódik, azonosító szerint.

const DB_NEV = 'arajanlat-fajlok';
const TAR = 'fajlok';
let nyitas = null;

function db() {
  if (!nyitas) {
    nyitas = new Promise((ok, hiba) => {
      const k = indexedDB.open(DB_NEV, 1);
      k.onupgradeneeded = () => k.result.createObjectStore(TAR);
      k.onsuccess = () => ok(k.result);
      k.onerror = () => { nyitas = null; hiba(k.error); };
    });
  }
  return nyitas;
}

async function muvelet(mod, fn) {
  const d = await db();
  return new Promise((ok, hiba) => {
    const tx = d.transaction(TAR, mod);
    const k = fn(tx.objectStore(TAR));
    tx.oncomplete = () => ok(k?.result);
    tx.onerror = () => hiba(tx.error);
    tx.onabort = () => hiba(tx.error ?? new Error('A fájl mentése nem sikerült (kevés a tárhely?).'));
  });
}

export const fajlMentes = (id, blob) => muvelet('readwrite', (s) => s.put(blob, id));
export const fajlBetoltes = (id) => muvelet('readonly', (s) => s.get(id));
export const fajlTorles = (id) => muvelet('readwrite', (s) => s.delete(id));
