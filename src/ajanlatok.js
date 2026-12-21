// Mentett ajánlatok: állapotok, összesítés (elfogadott ajánlatok profitja), szűrés.
// Tiszta logika, a tárolás és a felület az app.js-ben van.

import { MENTES_TIPUS, SEMA_VERZIO, mentesEllenorzes } from './sema.js';

// Az ajánlat útja a felméréstől a kész munkáig (az eredeti terv szerint).
export const ALLAPOTOK = [
  { kod: 'felmeres', nev: 'Felmérés', csoport: 'folyamatban' },
  { kod: 'anyag-elkuldve', nev: 'Anyaglista elküldve', csoport: 'folyamatban' },
  { kod: 'arak-megjottek', nev: 'Árak megérkeztek', csoport: 'folyamatban' },
  { kod: 'elkuldve', nev: 'Ajánlat elküldve', csoport: 'elkuldve' },
  { kod: 'elfogadva', nev: 'Elfogadva', csoport: 'elfogadva' },
  { kod: 'kivitelezes', nev: 'Kivitelezés', csoport: 'elfogadva' },
  { kod: 'kesz', nev: 'Kész', csoport: 'elfogadva' },
  { kod: 'elutasitva', nev: 'Elutasítva', csoport: 'elutasitva' },
];

export const allapotAdat = (kod) => ALLAPOTOK.find((a) => a.kod === kod) ?? ALLAPOTOK[0];
export const elfogadott = (kod) => allapotAdat(kod).csoport === 'elfogadva';

export const SZUROK = [
  { kod: 'mind', nev: 'Mind' },
  { kod: 'folyamatban', nev: 'Folyamatban' },
  { kod: 'elkuldve', nev: 'Elküldve' },
  { kod: 'elfogadva', nev: 'Elfogadott' },
  { kod: 'elutasitva', nev: 'Elutasított' },
];

// Az ajánlat profitja: a munkadíj és az anyagon maradó haszon (bolti − kedvezményes ár) együtt,
// utókalkulációnál az egyéb költségekkel (fuvar, segítő…) csökkentve.
export const profit = (o) => (o?.munkadij ?? 0) + (o?.anyagHaszon ?? 0) - (o?.egyebKoltseg ?? 0);
// A profitból a munkán maradó rész (munkadíj − egyéb költség).
export const munkaProfit = (o) => (o?.munkadij ?? 0) - (o?.egyebKoltseg ?? 0);
// A profitból az anyagon maradó rész (bolti ár − beszerzés) – külön is kimutatva.
export const anyagProfit = (o) => o?.anyagHaszon ?? 0;
// Régi név (a korábbi „Széf”), visszafelé kompatibilitás miatt.
export const szef = anyagProfit;

// Az ajánlat éve: a kelte (ha van), különben a létrehozás dátuma.
export const ajanlatEve = (a) => String(a.datum || a.letrehozva || '').slice(0, 4);

// ev: '2026' vagy 'mind'
export function osszesites(lista, ev = 'mind') {
  const evben = lista.filter((a) => ev === 'mind' || ajanlatEve(a) === ev);
  const elf = evben.filter((a) => elfogadott(a.allapot));
  const fuggo = evben.filter((a) => allapotAdat(a.allapot).csoport === 'elkuldve');
  const sum = (l, f) => l.reduce((t, a) => t + (f(a) || 0), 0);
  return {
    elfogadottDb: elf.length,
    bevetel: sum(elf, (a) => valosOsszeg(a).vegosszeg),
    profit: sum(elf, (a) => profit(valosOsszeg(a))),
    munkadij: sum(elf, (a) => valosOsszeg(a).munkadij),
    anyagHaszon: sum(elf, (a) => valosOsszeg(a).anyagHaszon),
    fuggoDb: fuggo.length,
    fuggoErtek: sum(fuggo, (a) => a.osszeg?.vegosszeg),
    osszesDb: evben.length,
    // Elfogadási arány a lezárt (elfogadott vagy elutasított) ajánlatokból.
    elfogadasiArany: (() => {
      const lezart = evben.filter((a) => ['elfogadva', 'elutasitva'].includes(allapotAdat(a.allapot).csoport)).length;
      return lezart ? elf.length / lezart : null;
    })(),
  };
}

export function szur(lista, szuro = 'mind', ev = 'mind') {
  return lista
    .filter((a) => ev === 'mind' || ajanlatEve(a) === ev)
    .filter((a) => szuro === 'mind' || allapotAdat(a.allapot).csoport === szuro)
    .sort((a, b) => String(b.modositva).localeCompare(String(a.modositva)));
}

// Munkanapok: a kivitelezés napjai hétvége nélkül (szombat, vasárnap kimarad). A kezdő nap akkor is számít,
// ha hétvége, mert azt kifejezetten választottad. n munkanap a kezdéstől: ['ÉÉÉÉ-HH-NN', …].
const hetvege = (iso) => [0, 6].includes(new Date(`${iso}T12:00:00Z`).getUTCDay());
const kovNap = (iso) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
export function munkanapok(kezd, n) {
  const lista = [];
  let d = kezd;
  for (let i = 0; lista.length < Math.max(1, Math.ceil(Number(n) || 1)) && i < 3660; i += 1) {
    if (d === kezd || !hetvege(d)) lista.push(d);
    d = kovNap(d);
  }
  return lista;
}
// Hány munkanap van a két nap között (mindkettőt beleértve, a hétvége nélkül; a kezdő nap mindig számít).
export function munkanapSzam(a, b) {
  const [kezd, veg] = a <= b ? [a, b] : [b, a];
  let n = 0;
  for (let d = kezd, i = 0; d <= veg && i < 3660; d = kovNap(d), i += 1) if (d === kezd || !hetvege(d)) n += 1;
  return Math.max(1, n);
}

// A kivitelezés ideje az ajánlat adataiból: { kezd, napok (munkanap), vege (az utolsó munkanap), munkanapok } vagy null.
export function kivitelezesIdo(a) {
  const aj = a?.adat?.adatok?.ajanlat ?? {};
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(aj.idopont ?? '');
  if (aj.idopontTipus !== 'kivitelezes' || !m) return null;
  const napok = Math.max(1, Math.ceil(Number(aj.idotartam) || 1));
  const lista = munkanapok(m[1], napok);
  // a kezdés ideje (óra:perc), ha meg van adva – csak az első napra vonatkozik
  const ido = /^\d{2}:\d{2}$/.test(aj.kezdesIdo ?? '') ? aj.kezdesIdo : '';
  return { kezd: m[1], napok, vege: lista.at(-1), munkanapok: lista, ido };
}

const HONAPOK = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];

// A lista csoportokra bontva, hogy sok ajánlatnál is átlátható legyen. Sorrend: elfogadott de kezdés nélküli,
// utánkövetendő (döntésre vár), ami most zajlik, a következő munkák hónaponként (kezdés szerint), folyamatban, befejezett, elutasított.
// Visszaad: [{ kod, cim, csukva, tetelek }] csak a nem üres csoportokkal.
export function listaCsoportok(lista, ma) {
  const csoportok = new Map();
  const tesz = (kod, cim, a, csukva = false) => {
    if (!csoportok.has(kod)) csoportok.set(kod, { kod, cim, csukva, tetelek: [] });
    csoportok.get(kod).tetelek.push(a);
  };
  const ev = ma.slice(0, 4);
  for (const a of lista) {
    const cs = allapotAdat(a.allapot).csoport;
    const ido = kivitelezesIdo(a);
    if (cs === 'elfogadva') {
      if (a.allapot === 'kesz' || (ido && ido.vege < ma)) tesz('befejezett', 'Befejezett munkák', a, true);
      else if (a.allapot === 'kivitelezes' || (ido && ido.kezd <= ma)) tesz('most', 'Most zajlik', a);
      else if (ido) {
        const [y, h] = ido.kezd.split('-');
        tesz(`ho-${y}-${h}`, `Kezdés ${y === ev ? '' : `${y}. `}${HONAPOK[Number(h) - 1]}`, a);
      } else tesz('nincs-kezdes', 'Kezdés nélkül', a);
    } else if (cs === 'elkuldve') tesz('dontes', 'Utánkövetendő', a);
    else if (cs === 'elutasitva') tesz('elutasitva', 'Elutasított', a, true);
    else tesz('folyamatban', 'Készülő ajánlatok', a);
  }
  const kezd = (a) => kivitelezesIdo(a)?.kezd ?? '';
  const ujabb = (x, y) => String(y.modositva).localeCompare(String(x.modositva));
  for (const c of csoportok.values()) {
    c.tetelek.sort(c.kod === 'befejezett' ? (x, y) => (kezd(y) || '').localeCompare(kezd(x) || '') || ujabb(x, y)
      : c.kod === 'most' || c.kod.startsWith('ho-') ? (x, y) => kezd(x).localeCompare(kezd(y)) : ujabb);
  }
  // elöl a teendőt kérők: kezdés nélküli elfogadott munkák és a rákérdezésre váró elküldött ajánlatok
  const rend = (k) => (k === 'nincs-kezdes' ? 0 : k === 'dontes' ? 1 : k === 'most' ? 2 : k.startsWith('ho-') ? 3 : k === 'folyamatban' ? 4 : k === 'befejezett' ? 5 : 6);
  return [...csoportok.values()].sort((x, y) => rend(x.kod) - rend(y.kod) || x.kod.localeCompare(y.kod));
}

// ---- Utókalkuláció: a munka után a valós számok ----
// r.utokalk: { anyag: tényleges anyagköltség (beszerzés, üres = az ajánlat szerinti), potmunka: plusz munkadíj, amit az
// ügyfél fizet, egyeb: egyéb költség (fuvar, gépbérlés, segítő), megjegyzes }. A valós összeg ugyanolyan formájú, mint
// az ajánlaté, így a bevétel, a profit, a társ része és a cél is ezzel számol.
export function valosOsszeg(r) {
  const o = r?.osszeg ?? {};
  const u = r?.utokalk;
  if (!u) return o;
  const szam = (x) => (x === '' || x === null || x === undefined || !Number.isFinite(Number(x)) ? null : Number(x));
  const anyagKoltseg = szam(u.anyag) ?? o.anyagKedvezmenyes ?? o.anyagBolti ?? 0;
  const potmunka = szam(u.potmunka) ?? 0;
  const egyeb = szam(u.egyeb) ?? 0;
  return {
    ...o,
    munkadij: (o.munkadij ?? 0) + potmunka,
    vegosszeg: (o.vegosszeg ?? 0) + potmunka,
    anyagKedvezmenyes: anyagKoltseg,
    anyagHaszon: (o.anyagBolti ?? 0) - anyagKoltseg,
    egyebKoltseg: egyeb,
    valos: true,
  };
}

// Profit egy munkanapra (a kivitelezés munkanapjaiból), vagy null, ha nincs megadva a kivitelezés ideje.
export function profitMunkanapra(r) {
  const ido = kivitelezesIdo(r);
  return ido ? Math.round(profit(valosOsszeg(r)) / ido.napok) : null;
}

// Az elvégzett (teljesült) munkák átlagos profitja munkanaponként: { munkanap, profit, atlag } vagy null.
export function atlagosNapiProfit(ajanlatok, kesz) {
  let munkanap = 0; let p = 0;
  for (const r of ajanlatok) {
    const ido = kivitelezesIdo(r);
    if (!ido || !kesz(r)) continue;
    munkanap += ido.napok;
    p += profit(valosOsszeg(r));
  }
  return munkanap ? { munkanap, profit: p, atlag: Math.round(p / munkanap) } : null;
}

// Keresés névben, címben, ajánlatszámban (kis- és nagybetű, ékezet nélkül is).
export function keres(lista, szoveg) {
  const norm = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const k = norm(szoveg).trim();
  if (!k) return lista;
  return lista.filter((a) => norm(`${a.ugyfel} ${a.cim} ${a.szam}`).includes(k));
}

export const evek = (lista) => [...new Set(lista.map(ajanlatEve).filter(Boolean))].sort().reverse();

export const ujAzonosito = () => `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// Javasolt állapot a munka alapján (új mentéskor): ha már van bolti ár, "Árak megérkeztek".
export const javasoltAllapot = (vanBoltiAr) => (vanBoltiAr ? 'arak-megjottek' : 'felmeres');

// Biztonsági mentés fájlba / visszatöltés.
export function exportAdat(ajanlatok, beallitasok = {}) {
  return JSON.stringify({ tipus: MENTES_TIPUS, verzio: 1, schemaVersion: SEMA_VERZIO, keszult: new Date().toISOString(), ajanlatok, beallitasok }, null, 1);
}

// A betöltött fájl ajánlatai összefésülve a meglévőkkel (azonos azonosítónál a frissebb marad).
// A fájl szerkezetét a mentesEllenorzes() ellenőrzi (hibás fájlnál magyar hibaüzenettel dob), a régi rekordok migrálódnak.
export function importAdat(szoveg, meglevok) {
  const adat = mentesEllenorzes(szoveg);
  const terkep = new Map(meglevok.map((a) => [a.id, a]));
  let uj = 0;
  let frissitett = 0;
  for (const a of adat.ajanlatok) {
    if (!a?.id) continue;
    const m = terkep.get(a.id);
    if (!m) { terkep.set(a.id, a); uj += 1; } else if (String(a.modositva) > String(m.modositva)) { terkep.set(a.id, a); frissitett += 1; }
  }
  return { ajanlatok: [...terkep.values()], uj, frissitett, beallitasok: adat.beallitasok ?? {} };
}

// ---- Részletfizetés: nagyobb munkáknál a kifizetés több lépcsőben ----
// r.reszletek: [{ id, nev, osszeg, hatarido?, fizetve?: 'ÉÉÉÉ-HH-NN' }] – a fizetett részlet dátuma, üresen még nyitott.
// Visszaad: { osszes (a végösszeg), fizetve, hatra, arany (0–1), db, fizetettDb, kovetkezo (az első nyitott részlet), felosztva (a részletek összege) }.
export function reszletAllas(r) {
  const lista = Array.isArray(r?.reszletek) ? r.reszletek : [];
  const osszes = valosOsszeg(r).vegosszeg || 0;
  const fizetve = lista.filter((x) => x.fizetve).reduce((s, x) => s + (Number(x.osszeg) || 0), 0);
  const felosztva = lista.reduce((s, x) => s + (Number(x.osszeg) || 0), 0);
  return {
    osszes,
    fizetve,
    hatra: Math.max(0, osszes - fizetve),
    arany: osszes > 0 ? Math.min(1, fizetve / osszes) : 0,
    db: lista.length,
    fizetettDb: lista.filter((x) => x.fizetve).length,
    kovetkezo: lista.find((x) => !x.fizetve) ?? null,
    felosztva,
  };
}

// Javasolt felosztás: 'anyag-munka' – előbb az anyag (a beszerzéskor), aztán a munkadíj (átadáskor);
// 'harom' – előleg 30%, közben 40%, átadáskor 30% (ezresre kerekítve, a maradék az utolsóba).
export function reszletJavaslat(r, tipus) {
  const o = valosOsszeg(r);
  const vegosszeg = o.vegosszeg || 0;
  const kerek = (x) => Math.round(x / 1000) * 1000;
  if (tipus === 'anyag-munka') {
    const anyag = Math.min(vegosszeg, o.anyagBolti || 0);
    return [
      ...(anyag > 0 ? [{ nev: 'Anyag (a beszerzéskor)', osszeg: anyag }] : []),
      { nev: 'Munkadíj (az átadáskor)', osszeg: vegosszeg - anyag },
    ].filter((x) => x.osszeg > 0);
  }
  const elso = kerek(vegosszeg * 0.3);
  const masodik = kerek(vegosszeg * 0.4);
  return [
    { nev: 'Előleg', osszeg: elso },
    { nev: 'Részszámla (a munka közben)', osszeg: masodik },
    { nev: 'Végszámla (az átadáskor)', osszeg: vegosszeg - elso - masodik },
  ].filter((x) => x.osszeg > 0);
}

// A munka rövid neve (pl. „Fürdőszoba felújítás”): az ajánlat adataiból, régebbinél a közös munka megnevezéséből.
export const munkaNeve = (r) => String(r?.adat?.adatok?.ajanlat?.munkaNev || r?.kozos?.nev || '').trim();

// A cím település része a listához: „9700 Szombathely, Fő u. 12.” → „Szombathely”. Ha nem ismerhető fel, ''.
const UTCA = /\b(utca|u\.|út|útja|tér|tere|köz|körút|krt\.?|sor|sétány|fasor|dűlő|lakótelep|ltp\.?|liget|park|rakpart|hrsz)\b|\d/i;
export function varosResz(cim) {
  const reszek = String(cim ?? '').split(',').map((x) => x.replace(/^\s*\d{4}\s*/, '').trim()).filter(Boolean);
  return reszek.find((x) => !UTCA.test(x)) ?? '';
}

// Hány napja ment el az ajánlat (csak „Ajánlat elküldve” állapotban), vagy null.
// A küldés ideje: az elküldött változat mentése, különben az állapotváltás, végső esetben a módosítás.
export function elkuldveNapja(r, ma) {
  if (r?.allapot !== 'elkuldve') return null;
  const mikor = String(r.kuldott || r.allapotValtozas || r.modositva || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(mikor)) return null;
  return Math.max(0, Math.round((new Date(`${ma}T12:00:00Z`) - new Date(`${mikor}T12:00:00Z`)) / 86400000));
}

// A szövegesen megadott kivitelezési időből a napok száma: „4–5 munkanap” → 5 (a nagyobbik, óvatos becslés), „3 nap” → 3.
export function napokSzovegbol(s) {
  const szamok = String(s ?? '').match(/\d+(?:[.,]\d+)?/g)?.map((x) => Number(x.replace(',', '.'))).filter((x) => x > 0 && x < 1000) ?? [];
  return szamok.length ? Math.max(...szamok) : null;
}

// Az Ajánlat lépés belső számai (csak neked): munkadíj, anyagköltség (beszerzés), anyag árrés %, profit, profit/munkanap.
// o: ajanlatOsszeg() alakú ({ munkadij, anyagBolti, anyagKedvezmenyes, anyagHaszon, vegosszeg, egyebKoltseg? }); napok: becsült munkanap.
export function belsoSzamok(o, napok) {
  const anyagBolti = Number(o?.anyagBolti) || 0;
  const haszon = Number(o?.anyagHaszon) || 0;
  const p = profit(o);
  const n = Number(napok) > 0 ? Number(napok) : null;
  return {
    munkadij: Number(o?.munkadij) || 0,
    anyagKoltseg: Number(o?.anyagKedvezmenyes) || 0,
    anyagHaszon: haszon,
    arresSzazalek: anyagBolti > 0 ? Math.round((haszon / anyagBolti) * 1000) / 10 : null,
    profit: p,
    napok: n,
    profitNapra: n ? Math.round(p / n) : null,
  };
}
