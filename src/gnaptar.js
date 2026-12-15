// Google Naptár összekötés (Google Identity Services + Calendar API v3), csak a böngészőből.
// Az app egy OAuth kliensazonosítóval (Beállítások) kér hozzáférési tokent a felhasználó saját fiókjához;
// a token memóriában és a localStorage-ban él, amíg érvényes (kb. 1 óra) – így az app bezárása után sem kell újra belépni.
// Lejárat után az első koppintásra csendben (beleegyező ablak nélkül) új tokent kér. Szerver nincs a kettő között.

export const NAPTAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
// a Drive-hoz csak az app saját fájljai (a biztonsági mentések) – a Drive többi részét nem látja
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const SCOPE = `${NAPTAR_SCOPE} ${DRIVE_SCOPE}`;
const DRIVE = 'https://www.googleapis.com/drive/v3';
const FELTOLTES = 'https://www.googleapis.com/upload/drive/v3';
export const MENTES_MAPPA = 'Árajánlat mentések';
export const MENTES_MEGTART = 30; // ennyi napi mentés marad meg a Drive-on
const API = 'https://www.googleapis.com/calendar/v3';
const GIS = 'https://accounts.google.com/gsi/client';
const TOKEN_KULCS = 'arajanlat.gnaptar-token'; // localStorage: { token, lejar, drive }
const VOLT_KULCS = 'arajanlat.gnaptar-volt'; // localStorage: '1', ha már csatlakozott (és nem lépett ki)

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
let driveEngedely = true; // a belépéskor megadta-e a Drive-hozzáférést
export const vanDriveEngedely = () => driveEngedely;

try {
  const t = JSON.parse(localStorage.getItem(TOKEN_KULCS) ?? sessionStorage.getItem(TOKEN_KULCS) ?? 'null');
  if (t?.token && t.lejar > Date.now() + 60000) { token = t.token; lejar = t.lejar; driveEngedely = t.drive !== false; }
} catch { /* nincs */ }

// Csatlakozott már ezen az eszközön (és nem lépett ki)? Ilyenkor lejárt token esetén csendben újra lehet kérni.
export const voltCsatlakozva = () => { try { return localStorage.getItem(VOLT_KULCS) === '1'; } catch { return false; } };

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
      tokenKliens = window.google.accounts.oauth2.initTokenClient({ client_id: clientId, scope: SCOPE, callback: () => {} });
    }
    tokenKliens.callback = (v) => {
      if (v?.error || !v?.access_token) { hiba(new Error(v?.error_description || v?.error || 'A belépés nem sikerült.')); return; }
      token = v.access_token;
      driveEngedely = window.google.accounts.oauth2.hasGrantedAllScopes?.(v, DRIVE_SCOPE) ?? String(v.scope ?? '').includes(DRIVE_SCOPE);
      lejar = Date.now() + (Number(v.expires_in) || 3600) * 1000;
      try {
        localStorage.setItem(TOKEN_KULCS, JSON.stringify({ token, lejar, drive: driveEngedely }));
        localStorage.setItem(VOLT_KULCS, '1');
      } catch { /* nem kötelező */ }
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
  try { localStorage.removeItem(TOKEN_KULCS); localStorage.removeItem(VOLT_KULCS); sessionStorage.removeItem(TOKEN_KULCS); } catch { /* nincs */ }
}

export class BelepesKell extends Error {
  constructor() { super('Lépj be újra a Google Naptárba.'); this.name = 'BelepesKell'; }
}

async function api(ut, { method = 'GET', body, query, alap = API, nyers = false, fejlec = {}, szoveg = false } = {}) {
  if (!vanToken()) throw new BelepesKell();
  const url = `${alap}${ut}${query ? `?${new URLSearchParams(query)}` : ''}`;
  const v = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body && !nyers ? { 'Content-Type': 'application/json' } : {}), ...fejlec },
    body: body ? (nyers ? body : JSON.stringify(body)) : undefined,
  });
  if (v.status === 403 && alap !== API) { const e = new Error('A Google Drive-hoz nincs engedély: csatlakozz újra, és engedélyezd a Drive-hozzáférést (és a Google Cloud-ban a Google Drive API legyen bekapcsolva).'); e.driveEngedely = true; throw e; }
  if (szoveg && v.ok) return v.text();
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

// ---- Google Drive: biztonsági mentés ----

// Többrészes feltöltés törzse (metaadat + tartalom) – tiszta függvény.
export function multipartTorzs(meta, tartalom, hatar) {
  return `--${hatar}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n`
    + `--${hatar}\r\nContent-Type: application/json\r\n\r\n${tartalom}\r\n--${hatar}--`;
}
export const mentesFajlnev = (nap) => `arajanlat-mentes-${nap}.json`;

async function mentesMappa(ismert) {
  if (ismert) {
    try { const f = await api(`/files/${ismert}`, { alap: DRIVE, query: { fields: 'id,trashed' } }); if (f && !f.trashed) return ismert; } catch (err) { if (!err.nincsMeg) throw err; }
  }
  const talalt = await api('/files', { alap: DRIVE, query: { q: `name='${MENTES_MAPPA}' and mimeType='application/vnd.google-apps.folder' and trashed=false`, fields: 'files(id)' } });
  if (talalt?.files?.length) return talalt.files[0].id;
  const uj = await api('/files', { alap: DRIVE, method: 'POST', body: { name: MENTES_MAPPA, mimeType: 'application/vnd.google-apps.folder' } });
  return uj.id;
}

export async function driveMentesek(mappaId) {
  const id = await mentesMappa(mappaId);
  const v = await api('/files', { alap: DRIVE, query: { q: `'${id}' in parents and trashed=false`, orderBy: 'name desc', fields: 'files(id,name,modifiedTime,size)', pageSize: '100' } });
  return { mappaId: id, fajlok: v?.files ?? [] };
}

// A mai napi mentés (ha már van mai, felülírja), és a régiek közül csak a legutóbbi MENTES_MEGTART marad.
export async function driveMentes(tartalom, nap, mappaId) {
  const { mappaId: mappa, fajlok } = await driveMentesek(mappaId);
  const nev = mentesFajlnev(nap);
  const mai = fajlok.find((f) => f.name === nev);
  let fajl;
  if (mai) {
    fajl = await api(`/files/${mai.id}`, { alap: FELTOLTES, method: 'PATCH', query: { uploadType: 'media', fields: 'id,name,modifiedTime' }, body: tartalom, nyers: true, fejlec: { 'Content-Type': 'application/json' } });
  } else {
    const hatar = `arajanlat${Date.now().toString(36)}`;
    fajl = await api('/files', { alap: FELTOLTES, method: 'POST', query: { uploadType: 'multipart', fields: 'id,name,modifiedTime' },
      body: multipartTorzs({ name: nev, parents: [mappa], mimeType: 'application/json' }, tartalom, hatar), nyers: true, fejlec: { 'Content-Type': `multipart/related; boundary=${hatar}` } });
  }
  const regiek = [...fajlok.filter((f) => f.name !== nev && /^arajanlat-mentes-\d{4}-\d{2}-\d{2}\.json$/.test(f.name))].sort((a, b) => b.name.localeCompare(a.name)).slice(MENTES_MEGTART - 1);
  for (const f of regiek) await api(`/files/${f.id}`, { alap: DRIVE, method: 'DELETE' }).catch(() => {});
  return { mappaId: mappa, fajl };
}

export const driveLetoltes = (id) => api(`/files/${id}`, { alap: DRIVE, query: { alt: 'media' }, szoveg: true });
