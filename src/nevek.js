// Hasonló tételnevek keresése, hogy ugyanaz a tétel ne kerüljön kétféle néven a listára
// ("20-as Rehau cső" ≈ "Rehau Rautitan Stabil cső 20x2,9 mm").
// A számoknak (méretek) mind egyezniük kell; a szavaknál elég a többség, a sorrend mindegy,
// és a ragozott / rövidített alak is egyezik ("csövet" ≈ "cső", "Rehau" ≈ "rehau").

const ekezetNelkul = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const TOLTELEK = new Set(['as', 'os', 'es', 'ös', 'mm', 'col', 'db', 'fm', 'cm', 'm', 'a', 'az', 'es', 'és']);

// Méretek: "20-as" -> 20, "16,2" -> 16.2, "1/2" -> 1/2. Az összetartozó méretsor egyben, sorrendhelyesen marad:
// "20x2,9" -> 20x2.9 (cső: átmérő x fal), "20-16-20" -> 20-16-20 (idom: a három csatlakozás sorrendben).
const SZAM = '\\d+(?:[.,]\\d+)?';
const egyszam = (x) => String(Number(x.replace(',', '.')));
function szamok(s) {
  const minta = new RegExp(`\\d+\\/\\d+|${SZAM}(?:\\s*[-x×]\\s*${SZAM})+|${SZAM}`, 'g');
  return [...String(s).matchAll(minta)].map((m) => {
    const t = m[0];
    if (t.includes('/')) return t;
    const reszek = t.split(/\s*([-x×])\s*/);
    if (reszek.length === 1) return egyszam(t);
    // "20-as" típusú ragozást a minta nem fogja meg (betű jön a kötőjel után), így itt valódi méretsor van.
    return reszek.map((r) => (/^[-x×]$/.test(r) ? (r === '-' ? '-' : 'x') : egyszam(r))).join('');
  });
}

function szavak(s) {
  return ekezetNelkul(s.toLowerCase())
    .replace(/\d+\/\d+|\d+(?:[.,]\d+)?/g, ' ')
    .split(/[^a-z+]+/)
    .filter((w) => w.length > 1 && !TOLTELEK.has(w));
}

// Két szó egyezik, ha azonos, vagy az egyik a másik eleje (min. 3 betű): "cso" ~ "csovet", "rautitan" ~ "rautit".
const szoEgyezik = (a, b) => a === b || (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a)));

// Egy méret: "20" = "20"; "16" ≈ "16.2" (a 16-os cső valójában 16,2 mm); "20" ≈ "20x2.9" (cső átmérője).
// A kötőjeles méretsor (idom, pl. "20-16-20") csak pontosan önmagával egyezik.
function szamEgyezik(n, j) {
  if (n === j) return true;
  if (!/^\d+$/.test(n)) return false;
  const elso = j.includes('-') ? null : j.split('x')[0];
  return elso !== null && (elso === n || elso.split('.')[0] === n);
}

export function nevKulcs(nev) {
  return [...szavak(nev)].sort().join(' ') + '|' + [...szamok(nev)].sort().join(' ');
}

// A beírt névhez hasonló ismert nevek, a legjobb elöl. Pontosan azonos (kis-nagybetűtől
// eltekintve) név esetén üres lista: nincs mit javasolni.
export function hasonloNevek(nev, ismertek, max = 3) {
  const beirt = String(nev ?? '').trim();
  if (beirt.length < 3) return [];
  const kisbetus = beirt.toLowerCase();
  if (ismertek.some((x) => x.toLowerCase() === kisbetus)) return [];
  const bSzam = szamok(beirt);
  const bSzo = szavak(beirt);
  if (!bSzo.length) return [];
  const bKiszereles = [...beirt.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:m|db|tek|tekercs|cs|csomag|doboz|szál|pár|kg|l)(?![a-záéíóöőúüű])/gi)]
    .map((m) => String(Number(m[1].replace(',', '.'))));
  const talalatok = [];
  for (const jelolt of new Set(ismertek)) {
    const jSzam = szamok(jelolt);
    const jSzo = szavak(jelolt);
    // a) a beírt név a rövidebb: minden mérete és szavai többsége megvan a jelöltben ("Rehau 20-as cső");
    // b) a beírt név a hosszabb (pl. bolti név kiszereléssel: "Rehau Rautitan Stabil PEXa/Al/PEHD ötrétegű cső,
    //    20x2.9mm, 100m/tek"): a jelölt minden mérete és szinte minden szava megvan a beírtban.
    let arany = 0;
    if (bSzam.every((n) => jSzam.some((j) => szamEgyezik(n, j)))) {
      const egyezo = bSzo.filter((w) => jSzo.some((j) => szoEgyezik(w, j))).length;
      if (egyezo) arany = egyezo / bSzo.length;
      // Rövid névnél minden szónak egyeznie kell ("kombinált sarokszelep" ≠ "sarokszelep", "PX 16 T-idom" ≠ "PX 16 toldóhüvely"),
      // hosszabbnál (5+ szó) ötszavanként egy eltérés megengedett.
      if (bSzo.length - egyezo > Math.floor(bSzo.length / 5)) arany = 0;
    }
    // A beírt név többletszámai csak kiszerelések lehetnek ("100m/tek", "200 db/doboz"), méretek nem (20-16-20).
    const tobblet = bSzam.filter((n) => !jSzam.some((j) => szamEgyezik(j, n) || szamEgyezik(n, j)));
    if (arany < 0.6 && jSzam.length && jSzo.length >= 2 && tobblet.every((n) => bKiszereles.includes(n))
      && jSzam.every((n) => bSzam.some((j) => szamEgyezik(n, j)))) {
      const egyezo = jSzo.filter((w) => bSzo.some((j) => szoEgyezik(w, j))).length;
      if (egyezo / jSzo.length >= 0.8) arany = Math.max(arany, (egyezo / jSzo.length) - 0.05);
    }
    if (arany < 0.6) continue;
    const egyezo = bSzo.filter((w) => jSzo.some((j) => szoEgyezik(w, j))).length;
    // Ha a beírtban nincs méret, a jelöltben pedig van, kevésbé biztos (pl. "Rehau cső" -> 16-os vagy 20-as?).
    const pont = arany - (bSzam.length === 0 && jSzam.length ? 0.1 : 0) - 0.01 * Math.max(0, jSzo.length - egyezo);
    talalatok.push({ nev: jelolt, pont });
  }
  return talalatok.sort((a, b) => b.pont - a.pont || a.nev.length - b.nev.length).slice(0, max).map((t) => t.nev);
}
