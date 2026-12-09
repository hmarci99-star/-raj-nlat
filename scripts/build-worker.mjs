// A webshop-árösszehasonlító Worker egy fájlba csomagolása (worker/webshop-arak.js), az Anthropic SDK-val együtt,
// hogy csomagkezelő nélkül, a Cloudflare szerkesztőjébe bemásolva is fusson.
//
// Használat: npm run build:worker   (a server/, lib/ vagy worker/webshop-arak.ts módosítása után)

import { build } from 'esbuild';

const gyoker = new URL('..', import.meta.url);
const ut = (p) => new URL(p, gyoker).pathname;

const FEJ = `// Bolti PDF árösszehasonlító – Cloudflare Worker. GENERÁLT FÁJL (npm run build:worker), kézzel ne szerkeszd;
// a forrás: worker/webshop-arak.ts, server/kezelo.ts, lib/priceChecker.ts, lib/pdfExtractor.ts.
//
// Ezt a fájlt kell bemásolni egy ÚJ Cloudflare Workerbe (Workers & Pages → Create → Worker → Edit code → Deploy).
// Titkok (Settings → Variables and Secrets, Secret típussal):
//   ANTHROPIC_API_KEY – Anthropic API-kulcs (a PDF-ek feldolgozásához)
//   SERPER_API_KEY    – Serper.dev API-kulcs (a Google Shopping-kereséshez)
//   APP_JELSZO        – saját jelszó, ugyanezt kell beírni az appban
// Nem kötelező (sima változó): ENGEDETT_OLDAL (alapból https://hmarci99-star.github.io), ANTHROPIC_MODEL.
`;

await build({
  entryPoints: [ut('worker/webshop-arak.ts')],
  bundle: true,
  format: 'esm',
  platform: 'browser', // az SDK „browser” mezője cseréli a Node-os belső részeket (fájlrendszer, child_process)
  conditions: ['worker', 'browser'],
  target: ['es2022'],
  alias: { 'node:buffer': 'buffer' }, // így a Workerben nem kell a nodejs_compat kapcsoló
  minify: true,
  legalComments: 'none',
  banner: { js: FEJ },
  outfile: ut('worker/webshop-arak.js'),
  logLevel: 'warning',
});
console.log('worker/webshop-arak.js kész.');
