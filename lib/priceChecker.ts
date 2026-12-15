// Webshop-árak keresése a bolti anyaglista tételeire (Google Shopping, Serper.dev).
// Csak szerveroldalon fut (Cloudflare Worker / helyi szerver): a SERPER_API_KEY nem kerülhet a böngészőbe.

export interface MaterialItem {
  name: string;           // Pl. "Rehau Rautitan Stabil 16x2,6 cső"
  sku?: string;           // Gyártói cikkszám (ha van, sokkal pontosabb a találat)
  quantity: number;       // Mennyiség (pl. 50)
  unit: string;           // Egység (pl. "m", "db")
  rawUnitPrice?: number;  // A PDF-ből kiolvasott eredeti (nettó vagy bruttó) egységár
  shopUnitPrice: number;  // A bolti ajánlat bruttó egységára (Ft) az összehasonlításhoz
}

export interface PriceOffer {
  title: string;
  source: string;         // Webshop neve
  price: number;          // Bruttó ár Ft-ban
  link: string;
}

export interface ComparisonResult {
  item: MaterialItem;
  cheapestOffer: PriceOffer | null;
  topOffers: PriceOffer[];
  unitDifference: number;   // Pozitív = olcsóbb a neten, negatív = a bolt olcsóbb
  totalSavings: number;     // Megtakarítás a teljes mennyiségre (Ft)
  status: "cheaper_online" | "shop_is_best" | "not_found";
}

/**
 * Magyar árformátumok tisztítása számmá (pl. "12 450 Ft", "12.450,00 Ft" -> 12450)
 */
export function parseHufPrice(priceStr?: string): number | null {
  if (!priceStr) return null;
  let cleaned = priceStr.replace(/[^\d.,]/g, "");
  if (!cleaned) return null;

  if (cleaned.includes(",") && cleaned.includes(".")) {
    cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (cleaned.includes(",")) {
    const parts = cleaned.split(",");
    cleaned =
      parts[parts.length - 1].length <= 2
        ? cleaned.replace(",", ".")
        : cleaned.replace(/,/g, "");
  } else if (cleaned.includes(".")) {
    const parts = cleaned.split(".");
    if (parts[parts.length - 1].length === 3) {
      cleaned = cleaned.replace(/\./g, "");
    }
  }

  const num = parseFloat(cleaned);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : null;
}

/**
 * Keresési kulcsszó összeállítása: cikkszám + márkanév adja a legjobb találatot
 */
export function buildSearchQuery(item: MaterialItem): string {
  if (item.sku && item.sku.trim().length >= 4) {
    const brandWord = item.name.trim().split(/\s+/)[0] ?? "";
    return `${brandWord} ${item.sku.trim()}`.trim();
  }
  return item.name.trim();
}

/**
 * Egyetlen tétel árainak lekérdezése Google Shoppingon keresztül (Serper.dev)
 */
export async function checkItemPrice(
  item: MaterialItem,
  apiKey: string
): Promise<ComparisonResult> {
  const query = buildSearchQuery(item);

  const response = await fetch("https://google.serper.dev/shopping", {
    method: "POST",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      q: query,
      gl: "hu",
      hl: "hu",
      num: 10,
    }),
  });

  if (!response.ok) {
    throw new Error(`Serper API hiba (${response.status}): ${await response.text()}`);
  }

  const data = (await response.json()) as {
    shopping?: Array<{
      title?: string;
      source?: string;
      price?: string;
      link?: string;
    }>;
  };

  const rawOffers: PriceOffer[] = (data.shopping ?? [])
    .map((entry) => {
      const price = parseHufPrice(entry.price);
      if (!price || !entry.source || !entry.link) return null;
      return {
        title: entry.title ?? "",
        source: entry.source,
        price,
        link: entry.link,
      };
    })
    .filter((offer): offer is PriceOffer => offer !== null);

  // Irreális találatok kiszűrése (kiszerelés-eltérés / kiegészítő alkatrész ellen):
  // Csak azokat tartjuk meg, amelyek a bolti ár 35%-a és 250%-a között vannak.
  const minRealistic = item.shopUnitPrice * 0.35;
  const maxRealistic = item.shopUnitPrice * 2.5;

  const validOffers = rawOffers
    .filter((o) =>
      item.shopUnitPrice > 0
        ? o.price >= minRealistic && o.price <= maxRealistic
        : true
    )
    .sort((a, b) => a.price - b.price);

  const cheapestOffer = validOffers[0] ?? null;

  if (!cheapestOffer) {
    return {
      item,
      cheapestOffer: null,
      topOffers: [],
      unitDifference: 0,
      totalSavings: 0,
      status: "not_found",
    };
  }

  const unitDifference = item.shopUnitPrice - cheapestOffer.price;
  const totalSavings = Math.max(0, unitDifference * item.quantity);

  return {
    item,
    cheapestOffer,
    topOffers: validOffers.slice(0, 3), // Top 3 legolcsóbb bolt
    unitDifference,
    totalSavings,
    status: unitDifference > 0 ? "cheaper_online" : "shop_is_best",
  };
}

/**
 * Teljes anyaglista végignézése kíméletes késleltetéssel
 */
export async function compareMaterialList(
  items: MaterialItem[],
  apiKey: string,
  delayMs = 250
): Promise<{ results: ComparisonResult[]; grandTotalSavings: number }> {
  const results: ComparisonResult[] = [];

  for (const [i, item] of items.entries()) {
    const result = await checkItemPrice(item, apiKey);
    results.push(result);
    // 250 ms szünet, hogy ne fussunk rate-limitbe (az utolsó tétel után már nem kell várni)
    if (delayMs > 0 && i < items.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  const grandTotalSavings = results.reduce((sum, r) => sum + r.totalSavings, 0);
  return { results, grandTotalSavings };
}
