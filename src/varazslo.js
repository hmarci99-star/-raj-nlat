// Az „Új ajánlat” 1. lépésének (Projekt) kérdés-felelet varázslója: a válaszokból összerakott tételek.
//
// A varázsló nem számol árat: csak a Projekt űrlap meglévő mezőinek (pl. „kiallasok.mosdo”,
// „szerelvenyek.mosdo_sima”, „extra.radiator_csere_kotestav”) mennyiségét adja meg, így a munkadíj
// (src/munkadij.js), az anyaglista és a mentés változatlanul működik.
//
// Automatikus és kézi tételek: a varázsló megjegyzi, mennyit tett az egyes mezőkbe (auto). Ha a válaszok
// változnak, csak a saját részét cseréli: új érték = (jelenlegi − régi auto) + új auto. Ami ezen felül van
// (kézzel, a keresőből vagy sablonból hozzáadva), az megmarad.

export const JELLEGEK = [
  { kod: 'felujitas', nev: 'Felújítás', fazisok: ['bontas', 'alap', 'szerelv'] },
  { kod: 'csere', nev: 'Csere / javítás', fazisok: ['bontas', 'szerelv', 'kiszallas'] },
  { kod: 'uj', nev: 'Új építés', fazisok: ['alap', 'szerelv'] },
];

export const FAZISOK = [
  { kod: 'bontas', nev: 'Bontás' },
  { kod: 'alap', nev: 'Alapszerelés' },
  { kod: 'szerelv', nev: 'Szerelvényezés' },
  { kod: 'kiszallas', nev: 'Kiszállás' },
];

// Szerelvények: alap = az alapszerelés (kiállás) mezői, szerelv = a szerelvényezés mezői, darabonként.
export const SZERELVENYEK = [
  { kod: 'kad', nev: 'Kád', ikon: 'kad', alap: { 'kiallasok.kad': 1 }, szerelv: { 'szerelvenyek.kad_hagyomanyos': 1, 'szerelvenyek.csaptelep': 1 } },
  { kod: 'zuhany', nev: 'Zuhanyzó', ikon: 'zuhany', alap: { 'kiallasok.zuhanyzo': 1 }, szerelv: { 'extra.zuhanytalca_beepites': 1, 'szerelvenyek.csaptelep': 1 } },
  { kod: 'mosdo', nev: 'Mosdó', ikon: 'mosdo', alap: { 'kiallasok.mosdo': 1 }, szerelv: { 'szerelvenyek.mosdo_sima': 1 } },
  { kod: 'wc_beepitett', nev: 'Beépített WC', ikon: 'wc', alap: { 'kiallasok.wc_tartaly': 1, 'extra.wc_tartaly_falsik': 1 }, szerelv: { 'extra.wc_fali_csesze': 1 } },
  { kod: 'wc_allo', nev: 'Álló WC', ikon: 'wc', alap: { 'kiallasok.wc_tartaly': 1 }, szerelv: { 'extra.wc_monoblokkos': 1 } },
  { kod: 'mosogep', nev: 'Mosógép', ikon: 'mosogep', alap: { 'kiallasok.mosogep': 1 }, szerelv: { 'szerelvenyek.mosogep_bekotes': 1 } },
  { kod: 'torolkozo', nev: 'Törölközőszárító', ikon: 'radiator', alap: { radiatorKiallas: 1 }, szerelv: { radiatorFelszereles: 1 } },
  { kod: 'konyha', nev: 'Mosogató / konyha', ikon: 'konyha', alap: { 'kiallasok.konyha': 1 }, szerelv: { 'extra.mosogato_talca': 1 } },
];

// Fűtés és kazánház (a fázisoktól független), darabonként / körönként.
export const FUTES = [
  { kod: 'radiator_csere', nev: 'Radiátor csere', ikon: 'radiator', egyseg: 'db', mezok: { 'extra.radiator_csere_kotestav': 1 } },
  { kod: 'radiator_bekotes', nev: 'Radiátor bekötés', ikon: 'radiator', egyseg: 'db', mezok: { radiatorFelszereles: 1 } },
  { kod: 'padlofutes', nev: 'Padlófűtés', ikon: 'padlofutes', egyseg: 'kör', mezok: { padlofutesKor: 1 } },
  { kod: 'kazan', nev: 'Kazán csere / bekötés', ikon: 'kazan', egyseg: 'db', mezok: { 'extra.fali_kazan_hidraulika': 1 } },
  { kod: 'hmv', nev: 'HMV tároló', ikon: 'bojler', egyseg: 'db', mezok: { 'szerelvenyek.bojler_futesrol': 1 } },
];

// Bontás: szerelvényenként 1 óra általános óradíj; kiszállás: 1 alkalom (helyi, a táblázat szerinti díjjal).
export const BONTAS_MEZO = 'extra.oradij_altalanos';
export const KISZALLAS_MEZO = 'extra.kiszallas_helyi';

const db = (v) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function uresValaszok() {
  return { v: 1, jelleg: '', fazisok: [], szerelvenyek: {}, futes: {}, kesz: {}, auto: {} };
}

// A mentett (JSON) állapot beolvasása; hibás / hiányzó adatnál üres varázsló.
export function valaszokBeolvas(szoveg) {
  let o = null;
  try { o = typeof szoveg === 'string' ? (szoveg.trim() ? JSON.parse(szoveg) : null) : szoveg; } catch { o = null; }
  const u = uresValaszok();
  if (!o || typeof o !== 'object') return u;
  const szamok = (x) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).map(([k, v]) => [k, Number(v) || 0]).filter(([, v]) => v > 0));
  return {
    v: 1,
    jelleg: JELLEGEK.some((j) => j.kod === o.jelleg) ? o.jelleg : '',
    fazisok: Array.isArray(o.fazisok) ? o.fazisok.filter((f) => FAZISOK.some((x) => x.kod === f)) : [],
    szerelvenyek: szamok(o.szerelvenyek),
    futes: szamok(o.futes),
    kesz: o.kesz && typeof o.kesz === 'object' ? { ...o.kesz } : {},
    auto: szamok(o.auto),
  };
}

// A válaszokból a Projekt mezők mennyiségei (mezőnév → mennyiség).
export function varazsloTetelek(v) {
  const ki = {};
  const add = (mezo, n) => { if (n > 0) ki[mezo] = (ki[mezo] ?? 0) + n; };
  const fazis = new Set(v?.fazisok ?? []);
  let szerelvenyDb = 0;
  for (const sz of SZERELVENYEK) {
    const n = db(v?.szerelvenyek?.[sz.kod]);
    if (!n) continue;
    szerelvenyDb += n;
    if (fazis.has('alap')) for (const [m, x] of Object.entries(sz.alap)) add(m, x * n);
    if (fazis.has('szerelv')) for (const [m, x] of Object.entries(sz.szerelv)) add(m, x * n);
  }
  if (fazis.has('bontas')) add(BONTAS_MEZO, szerelvenyDb);
  if (fazis.has('kiszallas')) add(KISZALLAS_MEZO, 1);
  for (const f of FUTES) {
    const n = db(v?.futes?.[f.kod]);
    if (n) for (const [m, x] of Object.entries(f.mezok)) add(m, x * n);
  }
  return ki;
}

// Az új automatikus tételek alkalmazása a jelenlegi értékekre úgy, hogy a kézi rész megmaradjon.
// jelenlegi: mezőnév → mostani mennyiség; regiAuto / ujAuto: mezőnév → a varázsló része.
// Visszaad: mezőnév → új mennyiség (csak a változó mezők).
export function autoAlkalmaz(jelenlegi, regiAuto, ujAuto) {
  const ki = {};
  for (const m of new Set([...Object.keys(regiAuto ?? {}), ...Object.keys(ujAuto ?? {})])) {
    const most = Number(jelenlegi?.[m]) || 0;
    const kezi = Math.max(0, most - (Number(regiAuto?.[m]) || 0));
    const uj = Math.round((kezi + (Number(ujAuto?.[m]) || 0)) * 100) / 100;
    if (uj !== most) ki[m] = uj;
  }
  return ki;
}

// A kérdések egysoros összefoglalója (csukott állapotban).
export function osszegzes(v, kerdes) {
  if (kerdes === 1) return JELLEGEK.find((j) => j.kod === v.jelleg)?.nev ?? '';
  if (kerdes === 2) return FAZISOK.filter((f) => v.fazisok.includes(f.kod)).map((f) => f.nev).join(', ') || 'nincs kiválasztva';
  const lista = (tomb, forras) => tomb.filter((x) => db(forras[x.kod])).map((x) => `${db(forras[x.kod])} ${x.nev.toLowerCase()}`).join(', ');
  if (kerdes === 3) return lista(SZERELVENYEK, v.szerelvenyek) || 'nincs';
  if (kerdes === 4) return lista(FUTES, v.futes) || 'kihagyva';
  return '';
}
