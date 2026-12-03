// Mentett ajánlatok: állapotok, összesítés (elfogadott ajánlatok profitja), szűrés.
// Tiszta logika, a tárolás és a felület az app.js-ben van.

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

// Az ajánlat profitja: a munkadíj és az anyagon maradó haszon (bolti − kedvezményes ár).
export const profit = (o) => (o?.munkadij ?? 0) + (o?.anyagHaszon ?? 0);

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
    bevetel: sum(elf, (a) => a.osszeg?.vegosszeg),
    profit: sum(elf, (a) => profit(a.osszeg)),
    munkadij: sum(elf, (a) => a.osszeg?.munkadij),
    anyagHaszon: sum(elf, (a) => a.osszeg?.anyagHaszon),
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

// A lista csoportokra bontva, hogy sok ajánlatnál is átlátható legyen. Sorrend: ami most zajlik, a következő munkák
// hónaponként (kezdés szerint), elfogadott de kezdés nélküli, döntésre vár, folyamatban, befejezett, elutasított.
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
      } else tesz('nincs-kezdes', 'Elfogadva, kezdés még nincs megadva', a);
    } else if (cs === 'elkuldve') tesz('dontes', 'Döntésre vár', a);
    else if (cs === 'elutasitva') tesz('elutasitva', 'Elutasított', a, true);
    else tesz('folyamatban', 'Folyamatban (felmérés, árajánlat készül)', a);
  }
  const kezd = (a) => kivitelezesIdo(a)?.kezd ?? '';
  const ujabb = (x, y) => String(y.modositva).localeCompare(String(x.modositva));
  for (const c of csoportok.values()) {
    c.tetelek.sort(c.kod === 'befejezett' ? (x, y) => (kezd(y) || '').localeCompare(kezd(x) || '') || ujabb(x, y)
      : c.kod === 'most' || c.kod.startsWith('ho-') ? (x, y) => kezd(x).localeCompare(kezd(y)) : ujabb);
  }
  const rend = (k) => (k === 'most' ? 0 : k.startsWith('ho-') ? 1 : k === 'nincs-kezdes' ? 2 : k === 'dontes' ? 3 : k === 'folyamatban' ? 4 : k === 'befejezett' ? 5 : 6);
  return [...csoportok.values()].sort((x, y) => rend(x.kod) - rend(y.kod) || x.kod.localeCompare(y.kod));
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
  return JSON.stringify({ tipus: 'arajanlat-mentes', verzio: 1, keszult: new Date().toISOString(), ajanlatok, beallitasok }, null, 1);
}

// A betöltött fájl ajánlatai összefésülve a meglévőkkel (azonos azonosítónál a frissebb marad).
export function importAdat(szoveg, meglevok) {
  let adat;
  try { adat = JSON.parse(szoveg); } catch { throw new Error('Ez nem az alkalmazás mentésfájlja.'); }
  if (adat?.tipus !== 'arajanlat-mentes' || !Array.isArray(adat.ajanlatok)) throw new Error('Ez nem az alkalmazás mentésfájlja.');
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
