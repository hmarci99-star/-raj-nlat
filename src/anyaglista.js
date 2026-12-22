// Anyaglista összegyűjtése a kiállás-könyvtárból és a gerincből.
// Árakat nem kezel, csak cikket és mennyiséget.

import { parseCsv } from './csv.js';
import { KIALLAS_TIPUSOK } from './munkadij.js';

function tizedes(s) {
  return Number(String(s).trim().replace(',', '.'));
}

// Kiállás neve -> [{ cikk, mennyiseg, egyseg }]
export function parseKonyvtar(text) {
  const [, ...rows] = parseCsv(text.replace(/^﻿/, ''));
  const konyvtar = new Map();
  for (const [kiallas, cikk, menny, egyseg] of rows) {
    const mennyiseg = tizedes(menny);
    if (!kiallas || !cikk || !Number.isFinite(mennyiseg)) {
      throw new Error(`Hibás sor a kiállás-könyvtárban: ${[kiallas, cikk, menny].join(', ')}`);
    }
    if (!konyvtar.has(kiallas)) konyvtar.set(kiallas, []);
    konyvtar.get(kiallas).push({ cikk, mennyiseg, egyseg });
  }
  return konyvtar;
}

// Gerinc: csőátmérő -> cső és hozzá tartozó csőhéj (a könyvtár párosítása szerint).
// A gerinc idomai (PX 25 T-idomok, falikorongok) még nincsenek szabályba öntve.
export const GERINC = {
  16: { cso: 'Rehau Rautitan Stabil cső 16,2x2,6 mm', csohej: 'Kaiflex csőhéj 4x18 mm' },
  20: { cso: 'Rehau Rautitan Stabil cső 20x2,9 mm', csohej: 'Kaiflex csőhéj 4x22 mm' },
};

// A gerinc alapanyaga 1 fm-re: a cső és a hozzá illő csőhéj.
export function gerincAlapAnyag(atmero) {
  const g = GERINC[atmero];
  return g ? [{ cikk: g.cso, mennyiseg: 1, egyseg: 'fm' }, { cikk: g.csohej, mennyiseg: 1, egyseg: 'fm' }] : [];
}

// Hüvelyszabály: idomonként hány toldóhüvely kell, átmérő szerint.
// T-idom 3, falikorong 1, könyök 2, toldóidom 2. Egy 20-16-20 T-idomhoz
// két 20-as és egy 16-os hüvely tartozik.
export function idomHuvelyei(cikk) {
  let m;
  if ((m = cikk.match(/PX ([\d-]+) T-idom/))) {
    const d = m[1].split('-').map(Number);
    return d.length === 3 ? d : [d[0], d[0], d[0]];
  }
  if ((m = cikk.match(/(\d+)-(?:os|as|es) falikorong/))) return [Number(m[1])];
  if ((m = cikk.match(/PX (\d+)(?:-(\d+))? (?:könyök|toldóidom)/))) {
    const a = Number(m[1]);
    return [a, m[2] ? Number(m[2]) : a];
  }
  return [];
}

function huvelyAtmero(cikk) {
  const m = cikk.match(/PX (\d+) toldóhüvely/);
  return m ? Number(m[1]) : null;
}

// Összeveti a sorokban szereplő hüvelyeket a szabály szerint szükségessel.
// Eredmény: [{ atmero, szukseges, megadott }] az eltérésekre.
export function huvelyEltetesek(sorok) {
  const szukseges = new Map();
  const megadott = new Map();
  const novel = (map, k, n) => map.set(k, (map.get(k) ?? 0) + n);
  for (const s of sorok) {
    for (const d of idomHuvelyei(s.cikk)) novel(szukseges, d, s.mennyiseg);
    const h = huvelyAtmero(s.cikk);
    if (h) novel(megadott, h, s.mennyiseg);
  }
  const atmerok = new Set([...szukseges.keys(), ...megadott.keys()]);
  return [...atmerok]
    .map((atmero) => ({ atmero, szukseges: szukseges.get(atmero) ?? 0, megadott: megadott.get(atmero) ?? 0 }))
    .filter((e) => e.szukseges !== e.megadott)
    .sort((a, b) => a.atmero - b.atmero);
}

// projekt.kiallasok: { kod: darab }, projekt.gerinc: { 16: fm, 20: fm },
// projekt.felulirasok: { kiallasNev: [sorok] } – a könyvtári csomag helyett.
// sajatMunkak: [{ kod, tetel, anyag: [{ cikk, mennyiseg, egyseg }] }] – az egyéb munkákhoz rendelt anyag.
// gerincAnyag: { 16: [sorok 1 fm-re], 20: [...] } – a felületen módosított gerinc-anyag (alapból cső + csőhéj).
// sajatKiallasok: [{ kod, nev }] – a felületen felvett kiállástípusok (csomagjuk a könyvtárban, a nevükön).
export function gyujtAnyaglista(projekt, konyvtar, sajatMunkak = [], gerincAnyag = {}, sajatKiallasok = []) {
  const tetelek = new Map();
  const figyelmeztetesek = [];
  const hozzaad = (s, szorzo) => {
    const kulcs = `${s.cikk}|${s.egyseg}`;
    const t = tetelek.get(kulcs) ?? { cikk: s.cikk, egyseg: s.egyseg, mennyiseg: 0 };
    t.mennyiseg += s.mennyiseg * szorzo;
    tetelek.set(kulcs, t);
  };

  for (const { kod, nev } of [...KIALLAS_TIPUSOK, ...sajatKiallasok]) {
    const darab = Number(projekt.kiallasok?.[kod]) || 0;
    if (darab <= 0) continue;
    const csomag = projekt.felulirasok?.[nev] ?? konyvtar.get(nev);
    if (!csomag) {
      figyelmeztetesek.push(`Nincs anyagcsomag a kiálláshoz: ${nev}`);
      continue;
    }
    for (const e of huvelyEltetesek(csomag)) {
      figyelmeztetesek.push(
        `${nev}: a hüvelyszabály szerint ${e.szukseges} db ${e.atmero}-as toldóhüvely kellene, a csomagban ${e.megadott} van.`,
      );
    }
    for (const s of csomag) hozzaad(s, darab);
  }

  for (const m of sajatMunkak) {
    const db = Number(projekt.egyeb?.[m.kod]) || 0;
    if (db <= 0) continue;
    for (const a of m.anyag ?? []) {
      if (a?.cikk && Number(a.mennyiseg) > 0) hozzaad({ cikk: a.cikk, egyseg: a.egyseg || 'db', mennyiseg: Number(a.mennyiseg) }, db);
    }
  }

  for (const [atmero, { cso, csohej }] of Object.entries(GERINC)) {
    const fm = Number(projekt.gerinc?.[atmero]) || 0;
    if (fm <= 0) continue;
    const sorok = gerincAnyag?.[atmero] ?? gerincAlapAnyag(atmero);
    for (const a of sorok) hozzaad({ cikk: a.cikk, egyseg: a.egyseg || 'fm', mennyiseg: Number(a.mennyiseg) || 0 }, fm);
  }

  const sorok = [...tetelek.values()].map((t) => ({ ...t, mennyiseg: Math.round(t.mennyiseg * 100) / 100 }));
  return { sorok, figyelmeztetesek };
}

// Tételcsoportok (a képernyőn látható anyaglistához).
export const ANYAG_CSOPORTOK = [
  { nev: 'Lefolyó', minta: /lefoly|\bka[a-z]{0,2}\b|ágidom|szűkítő|folyóka|bűzzár|szifon/i },
  { nev: 'Csövek, csőhéjak', minta: /csőhéj|\bcső\b|\bcső[,\s]/i },
  { nev: 'Idomok, falikorongok', minta: /\b(px|rx\+?)\b|t-idom|toldó|falikorong|könyök|hüvely|közcsavar|fitting/i },
  { nev: 'Fűtés', minta: /radiátor|kazán|osztó|szivatty|puffer|padlófűt|tágulási|termoszt/i },
  { nev: 'Szerelvények, egyéb', minta: /./ },
];

export const anyagCsoport = (cikk) => ANYAG_CSOPORTOK.find((c) => c.minta.test(cikk)).nev;

// Márka (gyártó) a tétel nevéből: az első szó, ha nagybetűs és márkának látszik (Rehau, Pipelife, Grohe, TDM…).
// Ami nem márkával kezdődik (pl. "1/2" sarokszelep", "8-as anya"), az az "Egyéb" csoportba kerül.
const NEM_MARKA = new Set(['bojler', 'wc', 'mosdó', 'csaptelep', 'sarokszelep', 'golyóscsap', 'cső', 'csőhéj', 'idom', 'könyök',
  'tömítés', 'teflon', 'teflonszalag', 'szifon', 'dűbel', 'tipli', 'csavar', 'anya', 'bilincs', 'kád', 'zuhany', 'radiátor', 'szelep']);
const ISMERT_MARKAK = new Set(['rehau', 'pipelife', 'grohe', 'geberit', 'schell', 'kaiflex', 'alcaplast', 'alföldi', 'danfoss',
  'hansgrohe', 'viega', 'wavin', 'uponor', 'valsir', 'tece', 'ariston', 'vaillant', 'bosch', 'junkers', 'stiebel', 'hajdu',
  'riello', 'grundfos', 'wilo', 'ferro', 'mofém', 'tdm', 'rpp', 'hl', 'giacomini', 'caleffi', 'herz', 'oventrop', 'immergas',
  'baxi', 'saunier', 'ideal', 'kludi', 'jika', 'roca', 'villeroy', 'ravak', 'kolo', 'sanit', 'mepa', 'fischer', 'rothenberger']);
export function anyagMarka(cikk, gyakorisag = null) {
  const szavak = String(cikk).trim().split(/\s+/);
  // Kétszavas, csupa nagybetűs márka (pl. "MC ALPINE")
  if (/^\p{Lu}{2,3}$/u.test(szavak[0] ?? '') && /^\p{Lu}{3,}$/u.test(szavak[1] ?? '')) return `${szavak[0]} ${szavak[1]}`;
  const elso = szavak[0] ?? '';
  if (!/^\p{Lu}[\p{L}+-]*$/u.test(elso) || NEM_MARKA.has(elso.toLocaleLowerCase('hu'))) return null;
  // Csak egyszer előforduló, nem csupa nagybetűs szó: inkább egyedi megnevezés, mint márka (pl. "Avabilincs").
  if (ISMERT_MARKAK.has(elso.toLocaleLowerCase('hu'))) return elso;
  if (gyakorisag && (gyakorisag.get(elso) ?? 0) < 2 && elso !== elso.toLocaleUpperCase('hu')) return null;
  return elso;
}

// Márkánként csoportosítva: a legtöbb tételes márka elöl, ábécérendben; a márka nélküliek a végén.
export function markaCsoportok(sorok) {
  const rend = new Intl.Collator('hu', { numeric: true, sensitivity: 'base' });
  const gyakorisag = new Map();
  for (const s of sorok) { const e = String(s.cikk).trim().split(/\s+/)[0]; gyakorisag.set(e, (gyakorisag.get(e) ?? 0) + 1); }
  const csoportok = new Map();
  for (const s of sorok) {
    const m = anyagMarka(s.cikk, gyakorisag) ?? '';
    if (!csoportok.has(m)) csoportok.set(m, []);
    csoportok.get(m).push(s);
  }
  return [...csoportok].map(([marka, lista]) => ({ marka, sorok: lista.sort((a, b) => rend.compare(a.cikk, b.cikk)) }))
    .sort((a, b) => (a.marka === '') - (b.marka === '') || b.sorok.length - a.sorok.length || rend.compare(a.marka, b.marka));
}

export function anyaglistaSzoveg(sorok) {
  // Soronként egy tétel, márkánként egy blokkban (Rehau, Pipelife…), köztük üres sor; sorszám és címek nélkül.
  return markaCsoportok(sorok)
    .map((cs) => cs.sorok.map((s) => `${s.cikk} – ${String(s.mennyiseg).replace('.', ',')} ${s.egyseg}`).join('\n'))
    .join('\n\n');
}

// ---- Csőrendszer: Rehau (alap), TECE vagy Comap ----
// A TECE (TECElogo) ugyanúgy toldóhüvelyes préskötés, mint a Rehau: a csomagok és a toldóhüvely-szabály maradnak,
// csak a cső és az idomok neve cserélődik a TECE megfelelőjére (a toldóhüvely és a falikorong-tartó is TECE lesz).
// A Comap préselt idomaihoz nem kell toldóhüvely, és a Rehau O-tartók (falikorong-tartók) sem: ezek kimaradnak.
// A cső és az idomok a Comap megfelelőjére cserélődnek (a méret megmarad).
export const CSO_RENDSZEREK = [
  { kod: 'rehau', nev: 'Rehau', leiras: 'Rautitan Stabil cső, PX idomok toldóhüvellyel' },
  { kod: 'tece', nev: 'TECE', leiras: 'TECElogo ötrétegű cső, préselt idomok toldóhüvellyel (mint a Rehau)' },
  { kod: 'comap', nev: 'Comap', leiras: 'MultiSkin ötrétegű cső, préselt idomok – toldóhüvely és O-tartó nélkül' },
];
const TECE_CSO = { 16: '16x2,2', 20: '20x2,8', 25: '25x3,5', 26: '25x3,5', 32: '32x4,4' };

// Egy Rehau tétel TECE megfelelője (a toldóhüvely és a tartó is megmarad, TECE névvel); a nem Rehau tétel változatlan.
export function teceTetel(cikk) {
  const c = String(cikk);
  if (!/^rehau\b/i.test(c)) return c;
  let m;
  if ((m = /(?:Rautitan|Stabil|ötrétegű)[^,]*?cső\s+(\d+)/i.exec(c))) return `TECE TECElogo ötrétegű cső ${TECE_CSO[m[1]] ?? m[1]} mm`;
  if ((m = /PX\s+(\d+)\s+toldóhüvely/i.exec(c))) return `TECE TECElogo toldóhüvely ${m[1]}`;
  if ((m = /PX\s+(\d+)-(\d+)-(\d+)\s+T-idom/i.exec(c))) return `TECE TECElogo szűkített T-idom ${m[1]}-${m[2]}-${m[3]}`;
  if ((m = /PX\s+(\d+)\s+T-idom/i.exec(c))) return `TECE TECElogo T-idom ${m[1]}`;
  if ((m = /RX\+?\s+(\d+)-(?:os|as|es)\s+falikorong/i.exec(c))) return `TECE TECElogo falikorong ${m[1]}x1/2 col`;
  if ((m = /PX\s+(\d+)(?:-(\d+))?\s+(könyök|toldóidom)/i.exec(c))) return `TECE TECElogo ${m[3]} ${m[1]}${m[2] ? `-${m[2]}` : ''}`;
  if (/^rehau\s+O\s+/i.test(c)) return c.replace(/^rehau\s+O\s+/i, 'TECE '); // falikorong-tartók
  return c.replace(/^rehau\s+(?:R?PX|RX\+?)?\s*/i, 'TECE TECElogo ');
}
const COMAP_CSO = { 16: '16x2', 20: '20x2', 25: '26x3', 26: '26x3', 32: '32x3' };

// Egy Rehau tétel Comap megfelelője; null = Comapnál nem kell (toldóhüvely, O-tartó); a nem Rehau tétel változatlan.
export function comapTetel(cikk) {
  const c = String(cikk);
  if (!/^rehau\b/i.test(c)) return c;
  if (/toldóhüvely|\bO\b.*tartó/i.test(c)) return null;
  let m;
  if ((m = /(?:Rautitan|Stabil|ötrétegű)[^,]*?cső\s+(\d+)/i.exec(c))) return `Comap MultiSkin ötrétegű cső ${COMAP_CSO[m[1]] ?? m[1]} mm`;
  if ((m = /PX\s+(\d+)-(\d+)-(\d+)\s+T-idom/i.exec(c))) return `Comap SkinPress szűkített T-idom ${m[1]}-${m[2]}-${m[3]}`;
  if ((m = /PX\s+(\d+)\s+T-idom/i.exec(c))) return `Comap SkinPress T-idom ${m[1]}`;
  if ((m = /RX\+?\s+(\d+)-(?:os|as|es)\s+falikorong\s*(\([^)]*\))?/i.exec(c))) return `Comap SkinPress falikorong ${m[1]}x1/2 col`;
  if ((m = /PX\s+(\d+)(?:-(\d+))?\s+(könyök|toldóidom)/i.exec(c))) return `Comap SkinPress ${m[3]} ${m[1]}${m[2] ? `-${m[2]}` : ''}`;
  // egyéb Rehau idom: a márka cseréje, a többi marad
  return c.replace(/^rehau\s+(?:R?PX|RX\+?)?\s*/i, 'Comap SkinPress ');
}

// Az anyaglista sorai a választott csőrendszerrel (az azonos tételek összevonva).
export function csoRendszerre(sorok, rendszer = 'rehau') {
  const csere = { comap: comapTetel, tece: teceTetel }[rendszer];
  if (!csere) return sorok;
  const ki = new Map();
  for (const s of sorok) {
    const cikk = csere(s.cikk);
    if (cikk === null) continue;
    const kulcs = `${cikk}|${s.egyseg}`;
    const m = ki.get(kulcs);
    if (m) m.mennyiseg = Math.round((m.mennyiseg + s.mennyiseg) * 1000) / 1000;
    else ki.set(kulcs, { ...s, cikk });
  }
  return [...ki.values()];
}
