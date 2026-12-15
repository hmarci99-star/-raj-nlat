// Bolti PDF árösszehasonlító – a két szerveroldali végpont közös kezelője.
//
// Ugyanez a kód fut:
//   - a Cloudflare Workerben (worker/webshop-arak.ts → a lefordított worker/webshop-arak.js kerül a Cloudflare-be),
//   - és helyben, fejlesztéshez (npm run szerver → scripts/szerver.mjs, a kulcsok a .env.local fájlból).
//
// Végpontok (az útvonal végére illeszt, így a Workerben /pdf-tetelek, helyben /api/pdf-tetelek):
//   POST …/pdf-tetelek          multipart/form-data, „pdf” mező: max. 10 MB, csak application/pdf
//                               → { supplierName, pricesAreNet, items: MaterialItem[] }
//   POST …/ar-osszehasonlitas   JSON: { items: MaterialItem[] } (a felhasználó által javított lista)
//                               → { results: ComparisonResult[], grandTotalSavings }
//   GET  …                      → { verzio } (kapcsolatpróba)
//
// A kulcsok (ANTHROPIC_API_KEY, SERPER_API_KEY) csak itt, a szerveren vannak; a böngészőbe soha nem kerülnek.

import { Buffer } from "node:buffer";
import Anthropic from "@anthropic-ai/sdk";
import { extractMaterialsFromPdf } from "../lib/pdfExtractor.ts";
import { compareMaterialList, type MaterialItem } from "../lib/priceChecker.ts";

export const VERZIO = 1;
export const MAX_PDF = 10 * 1024 * 1024; // 10 MB
export const MAX_TETEL = 50; // egy összehasonlító kérésben (a Cloudflare ingyenes csomagja kérésenként 50 külső hívást enged)
const MAX_JSON = 200_000;
const MULTIPART_RAHAGYAS = 64 * 1024;

export interface Kornyezet {
  ANTHROPIC_API_KEY?: string;
  SERPER_API_KEY?: string;
  ANTHROPIC_MODEL?: string;
  APP_JELSZO?: string;
  ENGEDETT_OLDAL?: string;
}

/** „worker”: a Cloudflare Workerben (kötelező jelszó és engedett oldal); „helyi”: fejlesztői szerver (.env.local). */
export type Futtatas = "worker" | "helyi";

class KeresHiba extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const corsFejlec = (origin: string): Record<string, string> =>
  origin
    ? {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Max-Age": "86400",
        Vary: "Origin",
      }
    : {};

function valasz(body: unknown, status: number, origin: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsFejlec(origin) },
  });
}

// Időzítés-független összehasonlítás a jelszóhoz.
function egyezik(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let kulonbseg = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) kulonbseg |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return kulonbseg === 0;
}

function hianyzoKulcs(nev: string, hol: Futtatas): KeresHiba {
  const hova =
    hol === "worker"
      ? "a Cloudflare Workerben a Settings → Variables and Secrets alatt (Secret típussal)"
      : "a .env.local fájlban (minta: .env.example), majd indítsd újra a szervert";
  return new KeresHiba(500, `Hiányzik a(z) ${nev} kulcs. Add meg ${hova}.`);
}

// ---- Bemenet ellenőrzése ----

const szoveg = (x: unknown, max: number): string => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export function tetelEllenorzes(x: unknown, sorszam: number): MaterialItem {
  const t = (x ?? {}) as Record<string, unknown>;
  const hiba = (mi: string) => new KeresHiba(400, `A(z) ${sorszam}. tétel hibás: ${mi}.`);
  const name = szoveg(t.name, 200);
  if (!name) throw hiba("hiányzik a megnevezés");
  const quantity = Number(t.quantity);
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1e6) throw hiba("a mennyiség nem pozitív szám");
  const shopUnitPrice = Number(t.shopUnitPrice);
  if (!Number.isFinite(shopUnitPrice) || shopUnitPrice < 0 || shopUnitPrice > 1e9) throw hiba("az egységár nem érvényes");
  const sku = szoveg(t.sku, 60);
  const raw = Number(t.rawUnitPrice);
  return {
    name,
    ...(sku ? { sku } : {}),
    quantity,
    unit: szoveg(t.unit, 20) || "db",
    ...(Number.isFinite(raw) && raw > 0 ? { rawUnitPrice: raw } : {}),
    shopUnitPrice: Math.round(shopUnitPrice),
  };
}

// ---- Végpontok ----

async function pdfTetelek(request: Request, env: Kornyezet, hol: Futtatas) {
  if (!env.ANTHROPIC_API_KEY) throw hianyzoKulcs("ANTHROPIC_API_KEY", hol);
  if (!(request.headers.get("Content-Type") ?? "").toLowerCase().startsWith("multipart/form-data")) {
    throw new KeresHiba(400, "A PDF-et multipart/form-data kérésben, „pdf” mezőként kell küldeni.");
  }
  const hossz = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(hossz) && hossz > MAX_PDF + MULTIPART_RAHAGYAS) {
    throw new KeresHiba(413, "A PDF legfeljebb 10 MB lehet.");
  }
  let urlap: FormData;
  try {
    urlap = await request.formData();
  } catch {
    throw new KeresHiba(400, "A feltöltött fájl nem olvasható.");
  }
  const fajl = urlap.get("pdf");
  if (!fajl || typeof fajl === "string") throw new KeresHiba(400, "Nincs feltöltött PDF („pdf” mező).");
  if (fajl.type !== "application/pdf") throw new KeresHiba(415, "Csak PDF fájl tölthető fel (application/pdf).");
  if (fajl.size > MAX_PDF) throw new KeresHiba(413, "A PDF legfeljebb 10 MB lehet.");
  if (fajl.size === 0) throw new KeresHiba(400, "A feltöltött PDF üres.");
  const buffer = Buffer.from(await fajl.arrayBuffer());
  if (buffer.subarray(0, 5).toString("latin1") !== "%PDF-") throw new KeresHiba(415, "A fájl nem PDF.");
  return extractMaterialsFromPdf(buffer, env.ANTHROPIC_API_KEY, env.ANTHROPIC_MODEL);
}

async function arOsszehasonlitas(request: Request, env: Kornyezet, hol: Futtatas) {
  if (!env.SERPER_API_KEY) throw hianyzoKulcs("SERPER_API_KEY", hol);
  const nyers = await request.text();
  if (nyers.length > MAX_JSON) throw new KeresHiba(413, "Túl nagy kérés.");
  let adat: { items?: unknown };
  try {
    adat = JSON.parse(nyers);
  } catch {
    throw new KeresHiba(400, "Hibás JSON a kérésben.");
  }
  if (!Array.isArray(adat?.items) || !adat.items.length) throw new KeresHiba(400, "Nincs összehasonlítandó tétel.");
  if (adat.items.length > MAX_TETEL) {
    throw new KeresHiba(400, `Egy kérésben legfeljebb ${MAX_TETEL} tétel lehet.`);
  }
  const items = adat.items.map((t, i) => tetelEllenorzes(t, i + 1));
  return compareMaterialList(items, env.SERPER_API_KEY);
}

function hibaValasz(err: unknown): { status: number; hiba: string } {
  if (err instanceof KeresHiba) return { status: err.status, hiba: err.message };
  if (err instanceof Anthropic.AuthenticationError) return { status: 502, hiba: "Az Anthropic API-kulcs érvénytelen (ANTHROPIC_API_KEY)." };
  if (err instanceof Anthropic.RateLimitError) return { status: 429, hiba: "Az Anthropic API most túl sok kérést kapott. Próbáld újra egy perc múlva." };
  if (err instanceof Anthropic.BadRequestError) return { status: 502, hiba: `Az Anthropic API nem fogadta el a kérést: ${err.message}` };
  if (err instanceof Anthropic.APIError) return { status: 502, hiba: `Anthropic API hiba (${err.status ?? "?"}): ${err.message}` };
  const uzenet = err instanceof Error ? err.message : String(err);
  if (/^Serper API hiba \((401|403)\)/.test(uzenet)) return { status: 502, hiba: "A Serper API-kulcs érvénytelen vagy elfogyott a kerete (SERPER_API_KEY)." };
  return { status: 502, hiba: uzenet || "Ismeretlen hiba." };
}

export async function kezelo(request: Request, env: Kornyezet, hol: Futtatas): Promise<Response> {
  const origin = request.headers.get("Origin") ?? "";
  let valaszOrigin = "";
  if (hol === "worker") {
    const engedett = (env.ENGEDETT_OLDAL || "https://hmarci99-star.github.io").replace(/\/$/, "");
    if (origin !== engedett) return new Response("Nem engedélyezett.", { status: 403 });
    valaszOrigin = origin;
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsFejlec(origin) });
  }
  const ut = new URL(request.url).pathname.replace(/\/+$/, "");
  if (request.method === "GET") return valasz({ verzio: VERZIO }, 200, valaszOrigin);
  if (request.method !== "POST") return valasz({ hiba: "Csak POST." }, 405, valaszOrigin);

  // Jelszó: a Workerben kötelező; helyben csak akkor, ha a .env.local-ban van APP_JELSZO.
  if (hol === "worker" && !env.APP_JELSZO) {
    return valasz({ hiba: "A Workerben nincs beállítva az APP_JELSZO (Settings → Variables and Secrets)." }, 500, valaszOrigin);
  }
  if (env.APP_JELSZO) {
    const kapott = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!egyezik(kapott, env.APP_JELSZO)) return valasz({ hiba: "Hibás jelszó." }, 401, valaszOrigin);
  }

  try {
    if (ut.endsWith("/pdf-tetelek")) return valasz(await pdfTetelek(request, env, hol), 200, valaszOrigin);
    if (ut.endsWith("/ar-osszehasonlitas")) return valasz(await arOsszehasonlitas(request, env, hol), 200, valaszOrigin);
    return valasz({ hiba: "Ismeretlen végpont." }, 404, valaszOrigin);
  } catch (err) {
    const { status, hiba } = hibaValasz(err);
    if (status >= 500 && !(err instanceof KeresHiba)) console.error("[webshop-arak]", err);
    return valasz({ hiba }, status, valaszOrigin);
  }
}
