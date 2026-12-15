// Bolti PDF árösszehasonlító – a felület tiszta függvényei (ÁFA-váltás, kézi javítás, küldés előtti ellenőrzés, összesítés).
// A PDF-feldolgozás és a webshop-keresés a szerveren fut (server/kezelo.ts); itt csak a böngészőben tartott lista kezelése van.
//
// Tétel (a szerver MaterialItem-je + belső azonosító):
//   { id, name, sku, quantity, unit, rawUnitPrice, shopUnitPrice }
//   rawUnitPrice: a PDF-ben álló eredeti (nettó vagy bruttó) egységár; shopUnitPrice: bruttó bolti egységár (Ft).

export const AFA_SZORZO = 1.27;
export const RESZLET_MERET = 10; // ennyi tétel megy egy összehasonlító kérésben (a haladás így látszik)

const szam = (x) => (typeof x === 'string' ? Number(x.replace(/[\s ]/g, '').replace(',', '.')) : Number(x));
const kerek2 = (x) => Math.round(x * 100) / 100;

let szamlalo = 0;
export const ujId = () => `t${Date.now().toString(36)}${(szamlalo++).toString(36)}`;

/** Bruttó egységár az eredeti PDF-árból. */
export const bruttoAr = (raw, netto) => Math.round(szam(raw) * (netto ? AFA_SZORZO : 1));

/** A szerver válaszából a szerkeszthető lista. */
export function tetelekBeolvasasa(items) {
  return (Array.isArray(items) ? items : []).map((t) => {
    const raw = szam(t?.rawUnitPrice);
    return {
      id: ujId(),
      name: String(t?.name ?? '').trim(),
      sku: String(t?.sku ?? '').trim(),
      quantity: szam(t?.quantity) > 0 ? szam(t.quantity) : 1,
      unit: String(t?.unit ?? '').trim() || 'db',
      rawUnitPrice: Number.isFinite(raw) && raw > 0 ? raw : null,
      shopUnitPrice: Math.max(0, Math.round(szam(t?.shopUnitPrice) || 0)),
    };
  });
}

/** Az „A PDF árai nettók” kapcsoló: a bruttó árat az eredeti PDF-árból számolja újra (ahol van eredeti ár). */
export function afaValtas(tetelek, netto) {
  return tetelek.map((t) => (t.rawUnitPrice > 0 ? { ...t, shopUnitPrice: bruttoAr(t.rawUnitPrice, netto) } : t));
}

/** Kézzel átírt bruttó ár: az eredeti árat is hozzáigazítja, hogy a kapcsoló átbillentése ne írja vissza a régi értéket. */
export function bruttoKezi(tetel, brutto, netto) {
  const b = Math.max(0, Math.round(szam(brutto) || 0));
  return { ...tetel, shopUnitPrice: b, rawUnitPrice: b > 0 ? kerek2(netto ? b / AFA_SZORZO : b) : null };
}

/** Küldés előtti ellenőrzés: a hibás sorok indexe és a szervernek küldhető lista (MaterialItem-ek). */
export function kuldhetoTetelek(tetelek) {
  const hibak = [];
  const items = [];
  tetelek.forEach((t, i) => {
    const q = szam(t.quantity);
    const p = szam(t.shopUnitPrice);
    if (!String(t.name ?? '').trim() || !(q > 0) || !(p > 0)) { hibak.push(i); return; }
    items.push({
      name: String(t.name).trim(),
      ...(String(t.sku ?? '').trim() ? { sku: String(t.sku).trim() } : {}),
      quantity: q,
      unit: String(t.unit ?? '').trim() || 'db',
      ...(t.rawUnitPrice > 0 ? { rawUnitPrice: t.rawUnitPrice } : {}),
      shopUnitPrice: Math.round(p),
    });
  });
  return { items, hibak };
}

/** Lista darabolása (egy kérésben legfeljebb `meret` tétel). */
export function reszletek(lista, meret = RESZLET_MERET) {
  const ki = [];
  for (let i = 0; i < lista.length; i += meret) ki.push(lista.slice(i, i + meret));
  return ki;
}

/** Az összehasonlítás eredményeinek összesítése (a részletekben kapott eredmények együtt). */
export function eredmenyOsszesites(results) {
  const r = Array.isArray(results) ? results : [];
  return {
    grandTotalSavings: r.reduce((s, x) => s + (Number(x?.totalSavings) || 0), 0),
    olcsobbDb: r.filter((x) => x?.status === 'cheaper_online').length,
    boltJobbDb: r.filter((x) => x?.status === 'shop_is_best').length,
    nincsDb: r.filter((x) => x?.status === 'not_found').length,
    osszesDb: r.length,
  };
}

/** Csak http(s) link mehet ki a felületre (a webshop-találat linkje külső adat). */
export const biztonsagosLink = (link) => {
  try {
    const u = new URL(String(link));
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
};
