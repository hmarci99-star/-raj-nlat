// PDF-fájl készítése közvetlenül az appban (html2canvas + jsPDF), nyomtatás nélkül.
// A kezdőképernyőről indított webappban (iPhone) a window.print() nem működik, ezért kell.
// A két könyvtár csak az első PDF-nél töltődik be (vendor/pdfgen/).

const betoltott = new Map();
function scriptBetolt(src) {
  if (!betoltott.has(src)) {
    betoltott.set(src, new Promise((kesz, hiba) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = kesz;
      s.onerror = () => { betoltott.delete(src); hiba(new Error('A PDF-készítő nem töltődött be (nincs internet?).')); };
      document.head.append(s);
    }));
  }
  return betoltott.get(src);
}

// A nyomtatási (@media print) stílusok közül a nyomtatványokéi (.ny…) a PDF-tárolóra is, hogy ugyanúgy nézzen ki.
let nyomtatasiCss = null;
function nyomtatasiStilus() {
  if (nyomtatasiCss !== null) return nyomtatasiCss;
  const reszek = [];
  for (const lap of document.styleSheets) {
    let szabalyok;
    try { szabalyok = lap.cssRules; } catch { continue; }
    for (const m of szabalyok) {
      if (!(m instanceof CSSMediaRule) || !/print/.test(m.conditionText ?? m.media?.mediaText ?? '')) continue;
      for (const r of m.cssRules) {
        if (!(r instanceof CSSStyleRule) || !/\.ny/.test(r.selectorText) || /#nyomtat/.test(r.selectorText)) continue;
        reszek.push(`${r.selectorText.split(',').map((x) => `.pdf-render ${x.trim()}`).join(', ')} { ${r.style.cssText} }`);
      }
    }
  }
  nyomtatasiCss = reszek.join('\n');
  return nyomtatasiCss;
}

const A4 = { w: 210, h: 297 };
const MARGO = 12; // mm
const SZELES_PX = 760; // a tartalom szélessége a rendereléskor (CSS px)

// Hol lehet oldalt törni: a blokkok (szakaszok, pontok, sorok) alja, a tároló tetejéhez mérve.
function torespontok(tarolo) {
  const fent = tarolo.getBoundingClientRect().top;
  const elemek = tarolo.querySelectorAll('section, .ny2-utem, li, tr, p, h2, h3, dl > div, header, .ny2-osszesito > div, .ny-lap > *');
  const pontok = new Set([0]);
  for (const el of elemek) {
    // egy ajánlat-modul egyben marad: a belsejében nincs töréspont, csak előtte és utána
    const modul = el.closest('.ny2-modul');
    if (modul && modul !== el) continue;
    pontok.add(Math.round(el.getBoundingClientRect().bottom - fent));
  }
  // a modul teteje is jó töréspont (a lap alján maradó üres hely helyett az egész modul a következő lapra kerül)
  for (const el of tarolo.querySelectorAll('.ny2-modul')) pontok.add(Math.round(el.getBoundingClientRect().top - fent - 2));
  pontok.add(Math.ceil(tarolo.scrollHeight));
  return [...pontok].sort((a, b) => a - b);
}

export async function pdfKeszit(html, fajlnev) {
  await Promise.all([scriptBetolt('vendor/pdfgen/html2canvas.min.js'), scriptBetolt('vendor/pdfgen/jspdf.umd.min.js')]);
  const tarolo = document.createElement('div');
  tarolo.className = 'pdf-render';
  tarolo.style.cssText = `position:fixed; left:-12000px; top:0; width:${SZELES_PX}px; background:#fff; color:#000; padding:0; margin:0;`;
  tarolo.innerHTML = `<style>${nyomtatasiStilus()}</style>${html}`;
  document.body.append(tarolo);
  try {
    await document.fonts?.ready;
    const pontok = torespontok(tarolo);
    const lapMagPx = SZELES_PX * ((A4.h - 2 * MARGO) / (A4.w - 2 * MARGO));
    const skala = 2;
    const vaszon = await window.html2canvas(tarolo, { scale: skala, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: SZELES_PX });
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    const osszMag = vaszon.height / skala;
    let kezdet = 0;
    let elso = true;
    while (kezdet < osszMag - 2) {
      // a lap aljához legközelebbi töréspont, ami még ráfér (ha nincs, kemény vágás)
      const max = kezdet + lapMagPx;
      const jo = pontok.filter((p) => p > kezdet + 40 && p <= max);
      const veg = max >= osszMag ? osszMag : (jo.length ? jo.at(-1) : max);
      const szelet = document.createElement('canvas');
      szelet.width = vaszon.width;
      szelet.height = Math.ceil((veg - kezdet) * skala);
      const ctx = szelet.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, szelet.width, szelet.height);
      ctx.drawImage(vaszon, 0, Math.floor(kezdet * skala), vaszon.width, szelet.height, 0, 0, vaszon.width, szelet.height);
      if (!elso) doc.addPage();
      const mmPerPx = (A4.w - 2 * MARGO) / SZELES_PX;
      doc.addImage(szelet.toDataURL('image/jpeg', 0.92), 'JPEG', MARGO, MARGO, A4.w - 2 * MARGO, (veg - kezdet) * mmPerPx);
      elso = false;
      kezdet = veg;
    }
    const blob = doc.output('blob');
    return new File([blob], `${fajlnev}.pdf`, { type: 'application/pdf' });
  } finally {
    tarolo.remove();
  }
}

// A kész fájl letöltése (számítógépen) – telefonon a megosztás menü a jobb (Fájlokba mentés, e-mail).
export function pdfLetoltes(fajl) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(fajl);
  a.download = fajl.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export const pdfMegoszthato = (fajl) => Boolean(navigator.canShare?.({ files: [fajl] }));

// Előnézet az appban: ugyanaz a tároló és stílus, mint a PDF-nél (SZELES_PX széles, fehér lap).
export const ELONEZET_SZELES = SZELES_PX;
export function elonezetDoboz(html) {
  return `<div class="pdf-render" style="width:${SZELES_PX}px;background:#fff;color:#000"><style>${nyomtatasiStilus()}</style>${html}</div>`;
}
