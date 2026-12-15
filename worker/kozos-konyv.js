// Közös könyv – Cloudflare Worker + D1 adatbázis: a közös munkák és a közösen beírt bevételek / kiadások.
//
// Ezt a fájlt kell bemásolni egy ÚJ Cloudflare Workerbe (Workers & Pages → Create → Worker → Edit code → Deploy).
// Beállítások (Settings):
//   Bindings → D1 database: változónév DB (előtte Storage & Databases → D1 → Create: pl. „kozos-konyv”)
//   Variables and Secrets (Secret típusúak):
//     KOZOS_EN_KOD    – a te belépőkódod (mindent lát, a közös munkák listáját csak ez töltheti fel)
//     KOZOS_TARS_KOD  – a társ belépőkódja (csak a közös részt látja, csak a saját tételeit módosíthatja)
//     ENGEDETT_OLDAL  – (nem kötelező, sima változó) az app címe, alapból https://hmarci99-star.github.io
//
// A jogosultságot a szerver ellenőrzi, nem az app: a társ kódjával csak a közös adatok jönnek ki.
// Ide csak az kerül, amit az app kifejezetten feltölt: rövid megnevezés, dátum, munkadíj, a társ része,
// kész-e – ügyfélnév, cím, telefon, anyag és árak NEM. A táblák az első kéréskor maguktól létrejönnek.

const VERZIO = 1;
const MAX_KERES = 200_000;
const MAX_MUNKA = 2000;
const TIPUSOK = ['bevetel', 'kiadas', 'atadas'];

const corsFejlec = (origin) => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
});

function valasz(body, status, origin) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsFejlec(origin) } });
}

// Időzítés-független összehasonlítás a kódhoz.
function egyezik(a, b) {
  const x = new TextEncoder().encode(String(a));
  const y = new TextEncoder().encode(String(b));
  let kulonbseg = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) kulonbseg |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return kulonbseg === 0;
}

const szoveg = (x, max) => String(x ?? '').trim().slice(0, max);
const egesz = (x) => { const n = Math.round(Number(x)); return Number.isFinite(n) && Math.abs(n) < 1e10 ? n : 0; };
const datum = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x ?? '')) ? String(x) : '');
const azon = (x) => (/^[A-Za-z0-9_-]{1,64}$/.test(String(x ?? '')) ? String(x) : '');

async function tablak(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS munkak (id TEXT PRIMARY KEY, nev TEXT NOT NULL, datum TEXT, munkadij INTEGER NOT NULL,
      tars_resz INTEGER NOT NULL, kesz INTEGER NOT NULL, frissitve TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS tetelek (id TEXT PRIMARY KEY, tipus TEXT NOT NULL, datum TEXT NOT NULL, nev TEXT NOT NULL,
      osszeg INTEGER NOT NULL, munka_id TEXT, szerzo TEXT NOT NULL, letrehozva TEXT NOT NULL, modositva TEXT NOT NULL)`),
    db.prepare('CREATE TABLE IF NOT EXISTS beallitas (kulcs TEXT PRIMARY KEY, ertek TEXT NOT NULL)'),
  ]);
}

async function allapot(db, szerep) {
  const [m, t, b] = await db.batch([
    db.prepare('SELECT id, nev, datum, munkadij, tars_resz AS tarsResz, kesz FROM munkak ORDER BY datum DESC, nev'),
    db.prepare('SELECT id, tipus, datum, nev, osszeg, munka_id AS munkaId, szerzo, letrehozva, modositva FROM tetelek ORDER BY datum DESC, letrehozva DESC'),
    db.prepare("SELECT kulcs, ertek FROM beallitas WHERE kulcs IN ('tarsSzazalek', 'enNev', 'tarsNev', 'frissitve')"),
  ]);
  const beall = Object.fromEntries(b.results.map((x) => [x.kulcs, x.ertek]));
  return {
    verzio: VERZIO,
    szerep,
    munkak: m.results.map((x) => ({ ...x, kesz: Boolean(x.kesz) })),
    tetelek: t.results,
    tarsSzazalek: Number(beall.tarsSzazalek) || 0,
    enNev: beall.enNev || 'Én',
    tarsNev: beall.tarsNev || 'Társ',
    frissitve: beall.frissitve || '',
  };
}

function tetelAdat(k) {
  const tipus = TIPUSOK.includes(k?.tipus) ? k.tipus : '';
  const nev = szoveg(k?.nev, 80);
  const d = datum(k?.datum);
  const osszeg = Math.abs(egesz(k?.osszeg));
  if (!tipus || !nev || !d || !osszeg) return null;
  return { tipus, nev, datum: d, osszeg, munkaId: azon(k?.munkaId) || null };
}

export default {
  async fetch(request, env) {
    const engedett = (env.ENGEDETT_OLDAL || 'https://hmarci99-star.github.io').replace(/\/$/, '');
    const origin = request.headers.get('Origin') || '';
    if (origin !== engedett) return new Response('Nem engedélyezett.', { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsFejlec(origin) });
    if (!env.DB || !env.KOZOS_EN_KOD || !env.KOZOS_TARS_KOD) {
      return valasz({ hiba: 'A Workerben nincs beállítva a DB (D1) kötés, a KOZOS_EN_KOD vagy a KOZOS_TARS_KOD.' }, 500, origin);
    }
    const kod = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const szerep = kod && egyezik(kod, env.KOZOS_EN_KOD) ? 'en' : kod && egyezik(kod, env.KOZOS_TARS_KOD) ? 'tars' : '';
    if (!szerep) return valasz({ hiba: 'Hibás belépőkód.' }, 401, origin);

    const db = env.DB;
    await tablak(db);
    const ut = new URL(request.url).pathname.replace(/\/+$/, '') || '/';
    let k = {};
    if (['POST', 'PUT'].includes(request.method)) {
      const nyers = await request.text();
      if (nyers.length > MAX_KERES) return valasz({ hiba: 'Túl nagy kérés.' }, 413, origin);
      try { k = JSON.parse(nyers || '{}'); } catch { return valasz({ hiba: 'Hibás kérés.' }, 400, origin); }
    }
    const most = new Date().toISOString();

    // Az egész közös könyv (mindkét szerepnek ugyanaz: itt eleve csak közös adat van).
    if (request.method === 'GET' && ut === '/') return valasz(await allapot(db, szerep), 200, origin);

    // A közös munkák listája – csak a tulajdonos tölti fel (a teljes listát cseréli); a megosztási arány és a nevek is.
    if (request.method === 'PUT' && ut === '/munkak') {
      if (szerep !== 'en') return valasz({ hiba: 'Ehhez nincs jogosultságod.' }, 403, origin);
      const lista = Array.isArray(k.munkak) ? k.munkak.slice(0, MAX_MUNKA) : null;
      if (!lista) return valasz({ hiba: 'Hiányzik a munkák listája.' }, 400, origin);
      const sorok = lista.map((m) => ({ id: azon(m?.id), nev: szoveg(m?.nev, 60), datum: datum(m?.datum), munkadij: egesz(m?.munkadij), tarsResz: egesz(m?.tarsResz), kesz: m?.kesz ? 1 : 0 }))
        .filter((m) => m.id && m.nev);
      const lepesek = [db.prepare('DELETE FROM munkak')];
      for (const m of sorok) {
        lepesek.push(db.prepare('INSERT INTO munkak (id, nev, datum, munkadij, tars_resz, kesz, frissitve) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .bind(m.id, m.nev, m.datum, m.munkadij, m.tarsResz, m.kesz, most));
      }
      const beall = { tarsSzazalek: String(Math.max(0, Math.min(100, Number(k.tarsSzazalek) || 0))), enNev: szoveg(k.enNev, 30) || 'Én', tarsNev: szoveg(k.tarsNev, 30) || 'Társ', frissitve: most };
      for (const [kulcs, ertek] of Object.entries(beall)) lepesek.push(db.prepare('INSERT OR REPLACE INTO beallitas (kulcs, ertek) VALUES (?, ?)').bind(kulcs, ertek));
      await db.batch(lepesek);
      return valasz(await allapot(db, szerep), 200, origin);
    }

    // Új tétel (bevétel, kiadás, pénzátadás a másiknak) – a szerző a belépőkódból.
    if (request.method === 'POST' && ut === '/tetelek') {
      const t = tetelAdat(k);
      if (!t) return valasz({ hiba: 'Hiányzó vagy hibás adat (típus, megnevezés, dátum, összeg).' }, 400, origin);
      const id = azon(k.id) || crypto.randomUUID().replace(/-/g, '');
      await db.prepare('INSERT INTO tetelek (id, tipus, datum, nev, osszeg, munka_id, szerzo, letrehozva, modositva) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, t.tipus, t.datum, t.nev, t.osszeg, t.munkaId, szerep, most, most).run();
      return valasz(await allapot(db, szerep), 200, origin);
    }

    // Módosítás / törlés: a társ csak a sajátját; a tulajdonos bármelyiket.
    const tm = /^\/tetelek\/([A-Za-z0-9_-]{1,64})$/.exec(ut);
    if (tm && ['PUT', 'DELETE'].includes(request.method)) {
      const meglevo = await db.prepare('SELECT szerzo FROM tetelek WHERE id = ?').bind(tm[1]).first();
      if (!meglevo) return valasz({ hiba: 'Nincs ilyen tétel.' }, 404, origin);
      if (szerep === 'tars' && meglevo.szerzo !== 'tars') return valasz({ hiba: 'Csak a saját beírásodat módosíthatod.' }, 403, origin);
      if (request.method === 'DELETE') {
        await db.prepare('DELETE FROM tetelek WHERE id = ?').bind(tm[1]).run();
      } else {
        const t = tetelAdat(k);
        if (!t) return valasz({ hiba: 'Hiányzó vagy hibás adat.' }, 400, origin);
        await db.prepare('UPDATE tetelek SET tipus = ?, datum = ?, nev = ?, osszeg = ?, munka_id = ?, modositva = ? WHERE id = ?')
          .bind(t.tipus, t.datum, t.nev, t.osszeg, t.munkaId, most, tm[1]).run();
      }
      return valasz(await allapot(db, szerep), 200, origin);
    }

    return valasz({ hiba: 'Ismeretlen kérés.' }, 404, origin);
  },
};
