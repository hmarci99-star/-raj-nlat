// Helyszíni fotók az AI anyagjavaslathoz: kliensoldali átméretezés és JPEG-tömörítés, hogy mobilneten is
// gyorsan átmenjen és biztosan beleférjen a Worker kéréslimitjébe. A képek csak memóriában élnek.

export const MAX_KEP = 6;
export const MAX_OLDAL = 1200; // px, a hosszabbik oldal
export const JPEG_MINOSEG = 0.78;
const ELOTAG = /^data:image\/jpeg;base64,/;

// Az új méret: a hosszabbik oldal legfeljebb `max`, az arány marad; kisebb képet nem nagyít.
export function kepMeret(szel, mag, max = MAX_OLDAL) {
  const w = Math.max(1, Math.round(Number(szel) || 0));
  const h = Math.max(1, Math.round(Number(mag) || 0));
  const arany = Math.min(1, max / Math.max(w, h));
  return { szel: Math.max(1, Math.round(w * arany)), mag: Math.max(1, Math.round(h * arany)) };
}

// "data:image/jpeg;base64,AAAA" -> "AAAA" (a Worker a nyers base64-et várja)
export const base64Resz = (dataUrl) => String(dataUrl).replace(ELOTAG, '');

// A kiválasztottak közül annyi, amennyi még belefér a limitbe.
export const elferoKepek = (fajlok, meglevo, max = MAX_KEP) => [...fajlok].slice(0, Math.max(0, max - meglevo));

async function kepBetoltes(fajl) {
  // createImageBitmap a telefonos fotók elforgatását (EXIF) is kezeli; ha nincs, <img> elemmel
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(fajl, { imageOrientation: 'from-image' }); } catch { /* tovább az <img>-re */ }
  }
  const url = URL.createObjectURL(fajl);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

// Egy fájlból: { media_type: 'image/jpeg', data: '<base64>', elonezet: 'data:image/jpeg;base64,…', nev }
export async function kepTomorites(fajl, max = MAX_OLDAL) {
  const forras = await kepBetoltes(fajl);
  const { szel, mag } = kepMeret(forras.width || forras.naturalWidth, forras.height || forras.naturalHeight, max);
  const vaszon = document.createElement('canvas');
  vaszon.width = szel;
  vaszon.height = mag;
  const ctx = vaszon.getContext('2d');
  ctx.fillStyle = '#fff'; // átlátszó PNG-nél ne legyen fekete háttér
  ctx.fillRect(0, 0, szel, mag);
  ctx.drawImage(forras, 0, 0, szel, mag);
  forras.close?.();
  const dataUrl = vaszon.toDataURL('image/jpeg', JPEG_MINOSEG);
  return { media_type: 'image/jpeg', data: base64Resz(dataUrl), elonezet: dataUrl, nev: fajl.name ?? '' };
}
