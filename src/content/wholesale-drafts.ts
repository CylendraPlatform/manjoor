/**
 * Draft catalog products — registered but NOT published.
 *
 * A draft is a product whose assets exist but which is missing required
 * commercial data (price and/or length). It is intentionally kept OUT of the
 * published `WHOLESALE_MODELS` list so it never renders with invented data.
 * Publishing a draft = supply the missing fields, move it into the catalog, and
 * run its reviewed Supabase insert.
 */
export interface DraftWholesaleModel {
  productId: string;
  id: string;
  slug: string;
  title: string;
  /** Confirmed commercial material only. */
  material: string;
  /** Gallery images, PRIMARY (edited) first; originals follow. */
  images: string[];
  /** Why the product is not yet published. */
  status: "needs-data";
  /** Missing required fields — never invented or copied from another product. */
  priceIqd: number | null;
  lengthCm: number | null;
}

export const DRAFT_WHOLESALE_MODELS: DraftWholesaleModel[] = [
  {
    productId: "064561a9-0c1c-4837-8131-460432301f5b",
    id: "MJ-CAT-042",
    slug: "mj-cat-042",
    title: "بكار خشبي — MJ-CAT-042",
    material: "خشب الصفصاف العراقي",
    images: ["/products/mj-cat-042-a.webp", "/products/mj-cat-042.webp"],
    status: "needs-data",
    priceIqd: null, // NEEDS_PRODUCT_DATA — owner has not provided a unit price
    lengthCm: null, // NEEDS_PRODUCT_DATA — owner has not provided a length
  },
];

export function draftBySlug(slug: string): DraftWholesaleModel | undefined {
  return DRAFT_WHOLESALE_MODELS.find((d) => d.slug === slug);
}
