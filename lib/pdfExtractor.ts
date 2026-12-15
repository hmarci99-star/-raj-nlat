// Bolti / nagykereskedői PDF-árajánlat tételeinek kinyerése Claude-dal.
// Csak szerveroldalon fut (Cloudflare Worker / helyi szerver): az ANTHROPIC_API_KEY nem kerülhet a böngészőbe.

import Anthropic from "@anthropic-ai/sdk";
import type { Buffer } from "node:buffer";
import type { MaterialItem } from "./priceChecker.ts";

export interface RawExtractedItem {
  name: string;
  sku?: string | null;
  quantity: number;
  unit: string;
  unitPrice: number; // A PDF-ben szereplő tényleges (kedvezményes) egységár
}

export interface ExtractedPdfQuote {
  supplierName: string | null;
  pricesAreNet: boolean;
  items: MaterialItem[];
}

export const DEFAULT_MODEL = "claude-haiku-4-5";

const EXTRACTION_PROMPT = `
Elemezd a mellékelt bolti/nagykereskedői anyaglista vagy árajánlat PDF-et, és nyerd ki belőle kizárólag a megvásárolható termékeket JSON formátumban!

Szabályok:
1. CSAK valódi termékeket vegyél fel. Hagyd ki az összesítő sorokat (Összesen, ÁFA alap, Fizetendő), szállítási/csomagolási díjakat, fejléceket és megjegyzéseket.
2. Ha a PDF-ben van "Listaár" ÉS "Kedvezményes egységár" (vagy nettó egységár kedvezmény után), MINDIG a tényleges, kedvezményes egységárat add meg a unitPrice mezőben.
3. Ha a tételnél van gyártói vagy cikkszám, mindenképp tedd külön a "sku" mezőbe, ne csak a névbe.
4. A "pricesAreNet" értéke legyen true, ha a kiolvasott unitPrice értékek nettó árak (ÁFA nélkül), és false, ha bruttó árak.
5. Kizárólag érvényes JSON-t adj vissza, mindenféle magyarázat és markdown jelölés nélkül, pontosan ebben a struktúrában:

{
  "supplierName": "Bolt neve vagy null",
  "pricesAreNet": true,
  "items": [
    {
      "name": "Pontos terméknév mérettel",
      "sku": "Cikkszám vagy null",
      "quantity": 10,
      "unit": "db",
      "unitPrice": 4500
    }
  ]
}
`;

// A Workerben a `process` nem mindig létezik, ezért óvatosan olvassuk.
const envModel = (): string | undefined =>
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.ANTHROPIC_MODEL;

export async function extractMaterialsFromPdf(
  pdfBuffer: Buffer,
  apiKey: string,
  model?: string
): Promise<ExtractedPdfQuote> {
  const client = new Anthropic({ apiKey });
  const base64Pdf = pdfBuffer.toString("base64");

  const message = await client.messages.create({
    // Ha nagyon kusza vagy szkennelt a PDF, állíts be erősebb modellt az ANTHROPIC_MODEL változóval.
    model: model || envModel() || DEFAULT_MODEL,
    max_tokens: 16000,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "document",
            source: {
              type: "base64",
              media_type: "application/pdf",
              data: base64Pdf,
            },
          },
          {
            type: "text",
            text: EXTRACTION_PROMPT,
          },
        ],
      },
    ],
  });

  if (message.stop_reason === "refusal") {
    throw new Error("Az AI nem dolgozta fel ezt a PDF-et.");
  }
  if (message.stop_reason === "max_tokens") {
    throw new Error("A PDF túl sok tételt tartalmaz egy feldolgozáshoz. Bontsd kisebb részekre.");
  }

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Nem érkezett szöveges válasz a PDF feldolgozásakor.");
  }

  // Esetleges ```json ... ``` keret eltávolítása
  const cleanedJson = textBlock.text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: {
    supplierName?: string | null;
    pricesAreNet?: boolean;
    items?: RawExtractedItem[];
  };
  try {
    parsed = JSON.parse(cleanedJson);
  } catch {
    throw new Error("Az AI válasza nem értelmezhető JSON. Próbáld újra, vagy válts erősebb modellre.");
  }

  const pricesAreNet = Boolean(parsed.pricesAreNet);
  const vatMultiplier = pricesAreNet ? 1.27 : 1;

  const items: MaterialItem[] = (parsed.items ?? [])
    .filter((i) => i.name && Number(i.quantity) > 0 && Number(i.unitPrice) > 0)
    .map((i) => {
      const rawUnitPrice = Number(i.unitPrice);
      return {
        name: String(i.name).trim(),
        sku: i.sku ? String(i.sku).trim() : undefined,
        quantity: Number(i.quantity),
        unit: String(i.unit || "db").trim(),
        rawUnitPrice,
        // A webshop-összehasonlításhoz mindig bruttó egységárra hozzuk
        shopUnitPrice: Math.round(rawUnitPrice * vatMultiplier),
      };
    });

  return {
    supplierName: parsed.supplierName ?? null,
    pricesAreNet,
    items,
  };
}
