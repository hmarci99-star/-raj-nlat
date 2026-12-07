// Új verzió figyelése: a build minden változáskor új verziószámot ír az index.html-be (dist/app.js?v=…).
// Az app időnként (és amikor visszaváltasz rá) letölti a friss index.html-t, és ha másik verzió van benne,
// felajánlja a frissítést – így nem fut véletlenül a régi változat.

export const verzioKiolvas = (html) => /dist\/app\.js\?v=(\w+)/.exec(String(html ?? ''))?.[1] ?? '';

export function sajatVerzio() {
  const s = document.querySelector('script[src*="dist/app.js"]');
  return s ? verzioKiolvas(s.getAttribute('src')) : '';
}

let utolsoEllenorzes = 0;
export async function ujVerzio() {
  utolsoEllenorzes = Date.now();
  try {
    const v = await fetch(`index.html?ellenorzes=${Date.now()}`, { cache: 'no-store' });
    if (!v.ok) return '';
    const uj = verzioKiolvas(await v.text());
    const most = sajatVerzio();
    return uj && most && uj !== most ? uj : '';
  } catch {
    return ''; // nincs internet: majd később
  }
}

// mutat(ujVerzio) hívódik, ha frissebb van. Indításkor kicsit később, utána félóránként és az appra visszaváltáskor
// (legfeljebb 5 percenként) ellenőriz.
export function frissitesFigyeles(mutat) {
  const nez = async () => { const uj = await ujVerzio(); if (uj) mutat(uj); };
  setTimeout(nez, 8000);
  setInterval(nez, 30 * 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - utolsoEllenorzes > 5 * 60000) nez();
  });
}

// Frissítés: az oldal újratöltése úgy, hogy a böngésző biztosan a friss index.html-t kérje.
export function frissites(uj) {
  const url = new URL(location.href);
  url.searchParams.set('v', uj || String(Date.now()));
  location.replace(url.toString());
}
