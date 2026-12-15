// Ellenőrzés a „PDF és küldés” előtt: mi hiányzik még az ajánlatból (tiszta függvény).
// Visszaad: [{ kod, szoveg, ugras, sulyos }] – ugras: hová vigyen a javításhoz ('ugyfel.nev', 'ugyfel.telefon', 'bolt-pdf', 'egysegarak');
// sulyos: hiányzó adat (piros), különben csak figyelmeztetés.

export function kuldesElottiHianyok({ ugyfel = {}, anyagTetelek = 0, anyagKoltseg = 0, becsultArak = 0 } = {}) {
  const ki = [];
  const van = (x) => String(x ?? '').trim() !== '';
  if (!van(ugyfel.nev)) ki.push({ kod: 'nev', szoveg: 'Nincs megadva az ügyfél neve.', ugras: 'ugyfel.nev', sulyos: true });
  if (!van(ugyfel.telefon) && !van(ugyfel.email)) {
    ki.push({ kod: 'elerhetoseg', szoveg: 'Nincs telefonszám és e-mail cím sem.', ugras: 'ugyfel.telefon', sulyos: true });
  }
  if (anyagTetelek > 0 && !(Number(anyagKoltseg) > 0)) {
    ki.push({ kod: 'anyag', szoveg: `Az anyagköltség 0 Ft, pedig ${anyagTetelek} tétel van az anyaglistán.`, ugras: 'bolt-pdf', sulyos: true });
  } else if (becsultArak > 0) {
    ki.push({ kod: 'becsult', szoveg: `${becsultArak} tétel ára becsült (korábbi bolti ár, nem friss).`, ugras: 'egysegarak', sulyos: false });
  }
  return ki;
}
