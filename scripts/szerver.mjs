// Helyi fejlesztői szerver: kiszolgálja az appot, és az /api/… alatt a webshop-árösszehasonlító két végpontját
// (ugyanaz a kód, ami a Cloudflare Workerben fut). A kulcsokat a .env.local fájlból olvassa (minta: .env.example).
//
// Használat: npm run szerver   → http://localhost:3000
//   POST /api/pdf-tetelek          (multipart, „pdf” mező, max. 10 MB)
//   POST /api/ar-osszehasonlitas   (JSON: { items })

import { build } from 'esbuild';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const gyoker = new URL('..', import.meta.url).pathname;
const MAX_TOROZS = 11 * 1024 * 1024; // a 10 MB-os PDF + a multipart keret

// .env.local (és ha van, .env) beolvasása; a valódi környezeti változók elsőbbséget élveznek.
function envFajl(nev) {
  const ut = join(gyoker, nev);
  if (!existsSync(ut)) return {};
  const ki = {};
  for (const sor of readFileSync(ut, 'utf8').split(/\r?\n/)) {
    const m = sor.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    let ertek = m[2];
    if (/^(["']).*\1$/.test(ertek)) ertek = ertek.slice(1, -1);
    else ertek = ertek.replace(/\s+#.*$/, '');
    ki[m[1]] = ertek;
  }
  return ki;
}
const KULCSOK = ['ANTHROPIC_API_KEY', 'SERPER_API_KEY', 'ANTHROPIC_MODEL', 'APP_JELSZO'];
const fajlbol = { ...envFajl('.env'), ...envFajl('.env.local') };
const env = Object.fromEntries(KULCSOK.map((k) => [k, process.env[k] || fajlbol[k] || '']));
for (const k of ['ANTHROPIC_API_KEY', 'SERPER_API_KEY']) {
  if (!env[k]) console.warn(`Figyelem: hiányzik a(z) ${k} a .env.local fájlból – az ehhez tartozó végpont hibát fog adni.`);
}

// A TypeScript-kezelő lefordítása (az SDK a node_modules-ból töltődik).
const kimenet = join(gyoker, 'node_modules/.cache/webshop-arak/kezelo.mjs');
await build({
  entryPoints: [join(gyoker, 'server/kezelo.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  outfile: kimenet,
  logLevel: 'warning',
});
const { kezelo } = await import(`${pathToFileURL(kimenet).href}?t=${Date.now()}`);

const TIPUSOK = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.bcmap': 'application/octet-stream',
};

async function torzs(req) {
  const darabok = [];
  let hossz = 0;
  for await (const d of req) {
    hossz += d.length;
    if (hossz > MAX_TOROZS) return null;
    darabok.push(d);
  }
  return Buffer.concat(darabok);
}

async function apiKeres(req, res, url) {
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await torzs(req);
  if (body === null) {
    res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ hiba: 'A PDF legfeljebb 10 MB lehet.' }));
    return;
  }
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
  const valasz = await kezelo(new Request(url, { method: req.method, headers, body }), env, 'helyi');
  res.writeHead(valasz.status, Object.fromEntries(valasz.headers));
  res.end(Buffer.from(await valasz.arrayBuffer()));
}

function statikus(res, url) {
  let ut = decodeURIComponent(url.pathname);
  if (ut.endsWith('/')) ut += 'index.html';
  const fajl = normalize(join(gyoker, ut));
  const tiltott = ['node_modules', '.git', '.env'].some((x) => fajl.includes(`${sep}${x}`));
  if (!fajl.startsWith(gyoker) || tiltott || !existsSync(fajl) || !statSync(fajl).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Nem található.');
    return;
  }
  res.writeHead(200, { 'Content-Type': TIPUSOK[extname(fajl).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(readFileSync(fajl));
}

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '127.0.0.1';
createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? `${host}:${port}`}`);
  try {
    if (url.pathname.startsWith('/api/')) await apiKeres(req, res, url);
    else statikus(res, url);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ hiba: 'Szerverhiba.' }));
  }
}).listen(port, host, () => console.log(`Az app fut: http://${host === '127.0.0.1' ? 'localhost' : host}:${port}`));
