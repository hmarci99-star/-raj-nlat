// Két figyelő a Pénz nézethez, tiszta függvények (a "ma" kívülről jön):
// 1) Alanyi adómentesség (AAM): az éves bevétel (a teljesült munkák végösszege + a kézi bevételek) az értékhatárhoz képest.
// 2) A társ elszámolása: a teljesült munkákból neki járó rész, a rögzített kifizetések és a még fizetendő összeg.

import { elfogadott, valosOsszeg } from './ajanlatok.js';
import { teljesitesNapja, teljesult, profitOsztas } from './bevetel.js';

const nap = (iso) => String(iso || '').slice(0, 10);

// Az alanyi adómentesség éves értékhatára (Ft) – a beállításokban felülírható, mert a törvény változhat.
// 2024-ig 12 millió, 2025-ben 18 millió, 2026-tól 20 millió Ft.
export function aamHatarAlap(ev) {
  const e = Number(ev) || 0;
  if (e && e <= 2024) return 12_000_000;
  if (e === 2025) return 18_000_000;
  return 20_000_000;
}

// A munka teljesítésének napja a bevételhez: ami „Kész” lett, de a beírt utolsó napja később lenne, az a Kész napján számít.
function bevetelNapja(a, ma) {
  let d = teljesitesNapja(a);
  if (a.allapot === 'kesz' && d > ma) d = nap(a.allapotValtozas || a.modositva) || d;
  return d;
}

// Az év AAM-állása. teny: ami már teljesült (ma-ig), varhato: az elfogadott, ebben az évben teljesülő munkák és a jövőbeli kézi bevételek.
// Visszaad: { ev, hatar, teny, varhato, szazalek, maradek, szint } – szint: 'rendben' | 'figyelj' (80%) | 'kozel' (90%) | 'varhatoan' (a várhatóval túllépi) | 'tullepve'.
export function aamAllas(ajanlatok, kezi, ev, ma, hatar = aamHatarAlap(ev)) {
  const e = String(ev);
  let teny = 0; let varhato = 0;
  for (const a of ajanlatok) {
    if (!elfogadott(a.allapot)) continue;
    const d = bevetelNapja(a, ma);
    if (!d || d.slice(0, 4) !== e) continue;
    const osszeg = Math.round(valosOsszeg(a).vegosszeg || 0);
    if (teljesult(a, ma)) teny += osszeg; else varhato += osszeg;
  }
  for (const k of kezi) {
    const o = Math.round(Number(k.osszeg) || 0);
    const d = nap(k.datum);
    if (o <= 0 || d.slice(0, 4) !== e) continue; // a kiadás nem csökkenti a bevételt
    if (d <= ma) teny += o; else varhato += o;
  }
  const h = Math.max(1, Math.round(Number(hatar) || aamHatarAlap(ev)));
  const szazalek = (teny / h) * 100;
  const szint = teny > h ? 'tullepve' : teny + varhato > h ? 'varhatoan' : szazalek >= 90 ? 'kozel' : szazalek >= 80 ? 'figyelj' : 'rendben';
  return { ev: e, hatar: h, teny, varhato, szazalek, maradek: h - teny, szint };
}

// A társ elszámolása az összes teljesült munkából. kifizetesek: [{ id, datum, osszeg, ajanlatId? }].
// munkak: a teljesült munkák a társ részével és az arra rögzített kifizetéssel (a legrégebbi elöl);
// a munkához nem kötött kifizetés a régebbi, még nyitott munkákra számít (egyenleg szerint).
export function tarsElszamolas(ajanlatok, kifizetesek, tars, ma) {
  if (!tars) return null;
  const munkak = [];
  let varhato = 0;
  for (const a of ajanlatok) {
    if (!elfogadott(a.allapot)) continue;
    const resz = profitOsztas(valosOsszeg(a), tars, a.adat?.adatok?.ajanlat?.tarsArany ?? '').tars;
    if (!resz) continue;
    if (!teljesult(a, ma)) { varhato += resz; continue; }
    munkak.push({ id: a.id, datum: bevetelNapja(a, ma), resz, kifizetve: 0 });
  }
  munkak.sort((x, y) => String(x.datum).localeCompare(String(y.datum)));
  let szabad = 0;
  for (const k of kifizetesek) {
    const o = Math.round(Number(k.osszeg) || 0);
    const m = k.ajanlatId && munkak.find((x) => x.id === k.ajanlatId);
    if (m) m.kifizetve += o; else szabad += o;
  }
  // a munkához nem kötött kifizetés a legrégebbi nyitott munkákat fedezi
  for (const m of munkak) {
    if (szabad <= 0) break;
    const kell = Math.max(0, m.resz - m.kifizetve);
    const x = Math.min(kell, szabad);
    m.kifizetve += x; szabad -= x;
  }
  const jar = munkak.reduce((s, m) => s + m.resz, 0);
  const kifizetve = kifizetesek.reduce((s, k) => s + Math.round(Number(k.osszeg) || 0), 0);
  return {
    jar, kifizetve, fizetendo: jar - kifizetve, varhato,
    munkak: munkak.map((m) => ({ ...m, hatra: Math.max(0, m.resz - m.kifizetve) })),
  };
}
