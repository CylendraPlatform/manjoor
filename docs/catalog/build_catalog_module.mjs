/**
 * Generates src/content/wholesale-catalog.ts from the verified review dataset
 * (docs/catalog/PRODUCT_CATALOG_REVIEW.json) and the stable UUID map
 * (docs/catalog/uuid-map.json). The UUIDs are the same ones the database
 * import will use, so cart lines and lead items resolve before AND after the
 * import. Re-run after any dataset change.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const review = JSON.parse(readFileSync(join(ROOT, "docs/catalog/PRODUCT_CATALOG_REVIEW.json"), "utf8"));
const uuidMap = JSON.parse(readFileSync(join(ROOT, "docs/catalog/uuid-map.json"), "utf8"));

const slug = (id) => "mj-cat-" + id.split("-")[2].toLowerCase();

const rows = review.products.map((p) => ({
  productId: uuidMap[p.catalogId],
  id: p.catalogId,
  slug: slug(p.catalogId),
  title: `بكار خشبي — ${p.catalogId}`,
  lengthCm: p.lengthCm,
  priceIqd: p.priceIqd,
  image: `/products/${slug(p.catalogId)}.jpg`,
  sourceFile: p.sourceFile,
}));

const body = rows.map((r) =>
  `  { productId: "${r.productId}", id: "${r.id}", slug: "${r.slug}", title: ${JSON.stringify(r.title)}, lengthCm: ${r.lengthCm}, priceIqd: ${r.priceIqd}, image: "${r.image}", sourceFile: ${JSON.stringify(r.sourceFile)} },`,
).join("\n");

const ts = `/**
 * MANJOOR wholesale catalog — the 41 verified workshop models (Phase 04).
 *
 * Generated from docs/catalog/PRODUCT_CATALOG_REVIEW.json (all rows VERIFIED;
 * MJ-CAT-022/023 owner-confirmed 2026-11-30). Do not edit by hand — update the
 * dataset and re-run docs/catalog/build_catalog_module.mjs.
 *
 * \`productId\` values are the stable UUIDs the database import will insert, so
 * wholesale-request lines resolve now (static catalog) and after the import
 * (public.products). Prices are per-piece IQD, preliminary and negotiable.
 */
export interface WholesaleModel {
  /** Stable UUID — matches public.products.id after the import. */
  productId: string;
  /** Catalog identifier, e.g. MJ-CAT-001. */
  id: string;
  slug: string;
  title: string;
  lengthCm: number;
  priceIqd: number;
  image: string;
  /** Original WhatsApp media file — audit reference, never rendered. */
  sourceFile: string;
}

export const WHOLESALE_LENGTHS = [30, 35, 40, 45, 50, 60] as const;

export type WholesaleSort = "id" | "price-asc" | "price-desc" | "length-asc" | "length-desc";

export const WHOLESALE_MODELS: WholesaleModel[] = [
${body}
];

export function wholesaleModelBySlug(slug: string): WholesaleModel | undefined {
  return WHOLESALE_MODELS.find((m) => m.slug === slug);
}

export function wholesaleModelByProductId(productId: string): WholesaleModel | undefined {
  return WHOLESALE_MODELS.find((m) => m.productId === productId);
}

const AR_DIGITS: Record<string, string> = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };

export interface WholesaleFilter {
  search?: string;
  lengthCm?: number | null;
  sort?: WholesaleSort;
}

/** Search matches the model identifier (MJ-CAT-001 / 001 / ٠٠١); filter and sort use verified attributes only. */
export function filterWholesaleModels(models: WholesaleModel[], options: WholesaleFilter): WholesaleModel[] {
  const query = (options.search ?? "").trim().toLowerCase().replace(/[٠-٩]/g, (d) => AR_DIGITS[d] ?? d);
  const next = models.filter((m) => {
    if (options.lengthCm != null && m.lengthCm !== options.lengthCm) return false;
    if (!query) return true;
    return m.id.toLowerCase().includes(query) || m.slug.includes(query);
  });
  const byId = (a: WholesaleModel, b: WholesaleModel) => a.id.localeCompare(b.id);
  return [...next].sort((a, b) => {
    switch (options.sort) {
      case "price-asc": return a.priceIqd - b.priceIqd || byId(a, b);
      case "price-desc": return b.priceIqd - a.priceIqd || byId(a, b);
      case "length-asc": return a.lengthCm - b.lengthCm || byId(a, b);
      case "length-desc": return b.lengthCm - a.lengthCm || byId(a, b);
      default: return byId(a, b);
    }
  });
}
`;

writeFileSync(join(ROOT, "src/content/wholesale-catalog.ts"), ts);
console.log(`wholesale-catalog.ts written (${rows.length} models)`);
