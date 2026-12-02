// Google Naptár összekötés (Google Identity Services + Calendar API v3), csak a böngészőből.
// Az app egy OAuth kliensazonosítóval (Beállítások) kér hozzáférési tokent a felhasználó saját fiókjához;
// a token csak memóriában és a munkamenetben (sessionStorage) él, kb. 1 óráig. Szerver nincs a kettő között.

export const NAPTAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const API = 'https://www.googleapis.com/calendar/v3';
const GIS = 'https://accounts.google.com/gsi/client';
const TOKEN_KULCS = 'arajanlat.gnaptar-token'; // sessionStorage: { token, lejar }

// ---- Tiszta segédfüggvények (tesztelhetők) ----

// Egy esemény kezdete és vége ezredmásodpercben; az egész napos eseménynél a helyi éjfélek (a vége kizárólagos).
export function esemenyIdo(e) {
  const t = (x) => (x?.dateTime ? Date.parse(x.dateTime) : x?.date ? Date.parse(`${x.date}T00:00:00`) : NaN);
  return { kezd: t(e?.start), vege: t(e?.end), egesznapos: Boolean(e?.start?.date) };
}

// Az események napokra bontva a [tol, tol + napok) időszakban (a több napos esemény minden napján megjelenik).
// Visszaad: [{ nap: 'ÉÉÉÉ-HH-NN', esemenyek: [...] }] csak a nem üres napokkal, időrendben.
export function napokraBontas(esemenyek, tol, napok = 7) {
  const k = (n) => String(n).padStart(2, '0');
  const helyiNap = (d) => `${d.getFullYear()}-${k(d.getMonth() + 1)}-${k(d.getDate())}`;
  const elso = new Date(`${tol}T00:00:00`);
  const eredmeny = [];
  for (let i = 0; i < napok; i += 1) {
    const kezd = new Date(elso.getFullYear(), elso.getMonth(), elso.getDate() + i);
    const vege = new Date(elso.getFullYear(), elso.getMonth(), elso.getDate() + i + 1);
    const ezen = esemenyek.filter((e) => {
      const { kezd: a, vege: b } = esemenyIdo(e);
      return a < vege.getTime() && (b > kezd.getTime() || (b === a && a >= kezd.getTime()));
    }).sort((x, y) => esemenyIdo(y).egesznapos - esemenyIdo(x).egesznapos || esemenyIdo(x).kezd - esemenyIdo(y).kezd);
    if (ezen.length) eredmeny.push({ nap: helyiNap(kezd), esemenyek: ezen });
  }
  return eredmeny;
}

// Az új/módosított eseménnyel átfedő események (a saját, már felvitt esemény kivételével).
export function utkozesek(uj, esemenyek, sajatId = '') {
  const { kezd, vege } = esemenyIdo(uj);
  if (!Number.isFinite(kezd) || !Number.isFinite(vege)) return [];
  return esemenyek.filter((e) => {
    if (sajatId && e.id === sajatId) return false;
    if (e.status === 'cancelled' || e.transparency === 'transparent') return false;
    const x = esemenyIdo(e);
    return x.kezd < vege && x.vege > kezd;
  });
}

// ---- Böngészős rész ----

let tokenKliens = null;
let tokenKliensId = '';
let token = null;
let lejar = 0;
let gisBetoltes = null;

try {
  const t = JSON.parse(sessionStorage.getItem(TOKEN_KULCS) ?? 'null');
  if (t?.token && t.lejar > Date.now() + 60000) { token = t.token; lejar = t.lejar; }
} catch { /* nincs */ }

export const vanToken = () => Boolean(token) && lejar > Date.now() + 30000;

export function gisElotoltes() {
  if (!gisBetoltes) {
    gisBetoltes = new Promise((kesz, hiba) => {
      if (window.google?.accounts?.oauth2) { kesz(); return; }
      const s = document.createElement('script');
      s.src = GIS;
      s.async = true;
      s.onload = () => kesz();
      s.onerror = () => { gisBetoltes = null; hiba(new Error('A Google bejelentkezés nem töltődött be (nincs internet?).')); };
      document.head.append(s);
    });
  }
  return gisBetoltes;
}

// Belépés / token kérése. Gombnyomásból hívd (felugró ablakot nyithat). prompt: '' = ha már engedélyezted, csendben.
export async function csatlakozas(clientId, { prompt = '' } = {}) {
  if (!clientId) throw new Error('Nincs megadva az OAuth kliensazonosító (Beállítások → Google Naptár).');
  await gisElotoltes();
  return new Promise((kesz, hiba) => {
    if (!tokenKliens || tokenKliensId !== clientId) {
      tokenKliensId = clientId;
      tokenKliens = window.google.accounts.oauth2.initTokenClient({ client_id: clientId, scope: NAPTAR_SCOPE, callback: () => {} });
    }
    tokenKliens.callback = (v) => {
      if (v?.error || !v?.access_token) { hiba(new Error(v?.error_description || v?.error || 'A belépés nem sikerült.')); return; }
      token = v.access_token;
      lejar = Date.now() + (Number(v.expires_in) || 3600) * 1000;
      try { sessionStorage.setItem(TOKEN_KULCS, JSON.stringify({ token, lejar })); } catch { /* nem kötelező */ }
      kesz(token);
    };
    tokenKliens.error_callback = (e) => hiba(new Error(e?.type === 'popup_closed' ? 'A belépés ablakát bezártad.' : 'A belépés nem sikerült (felugró ablak letiltva?).'));
    tokenKliens.requestAccessToken({ prompt });
  });
}

export function kijelentkezes() {
  if (token) window.google?.accounts?.oauth2?.revoke?.(token, () => {});
  token = null;
  lejar = 0;
  try { sessionStorage.removeItem(TOKEN_KULCS); } catch { /* nincs */ }
}

export class BelepesKell extends Error {
  constructor() { super('Lépj be újra a Google Naptárba.'); this.name = 'BelepesKell'; }
}

async function api(ut, { method = 'GET', body, query } = {}) {
  if (!vanToken()) throw new BelepesKell();
  const url = `${API}${ut}${query ? `?${new URLSearchParams(query)}` : ''}`;
  const v = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (v.status === 401) { token = null; lejar = 0; throw new BelepesKell(); }
  if (v.status === 204) return null;
  const adat = await v.json().catch(() => ({}));
  if (!v.ok) {
    if (v.status === 404 || v.status === 410) { const e = new Error('Az esemény már nincs meg a naptárban.'); e.nincsMeg = true; throw e; }
    throw new Error(adat?.error?.message || `Google Naptár hiba (HTTP ${v.status}).`);
  }
  return adat;
}

const naptarUt = (naptarId) => `/calendars/${encodeURIComponent(naptarId || 'primary')}`;

export async function esemenyekLista(naptarId, tolISO, igISO) {
  const adat = await api(`${naptarUt(naptarId)}/events`, {
    query: { timeMin: tolISO, timeMax: igISO, singleEvents: 'true', orderBy: 'startTime', maxResults: '250' },
  });
  return (adat?.items ?? []).filter((e) => e.status !== 'cancelled');
}

export const esemenyLetrehoz = (naptarId, esemeny) => api(`${naptarUt(naptarId)}/events`, { method: 'POST', body: esemeny });
export const esemenyFrissit = (naptarId, id, esemeny) => api(`${naptarUt(naptarId)}/events/${encodeURIComponent(id)}`, { method: 'PATCH', body: esemeny });
export const esemenyTorol = (naptarId, id) => api(`${naptarUt(naptarId)}/events/${encodeURIComponent(id)}`, { method: 'DELETE' });
