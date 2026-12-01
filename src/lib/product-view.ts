import type { WholesaleModel } from "@/content/wholesale-catalog";
import type { PublicProduct } from "@/lib/public-catalog";
import type { StemModel } from "@/content/stems";

/**
 * Canonical single-product resolution for the product detail page.
 *
 * P0 fix (duplicate product details): the local wholesale catalog and the
 * Supabase public catalog can BOTH resolve the same slug (the 41 imported
 * products share slugs/UUIDs with the static catalog). The page must render
 * exactly ONE detail section.
 *
 * Resolution strategy (first match wins, never more than one):
 *  1. "model"   — the verified local wholesale model (its `productId` is the
 *                 stable Supabase UUID, so quotation lines stay correct).
 *  2. "database"— an approved Supabase product with no local model (fallback).
 *  3. "stem"    — legacy stem products (unchanged behavior).
 *  4. null      — nothing to show (loading / unavailable / not approved).
 */
export type ResolvedProductView =
  | { kind: "model"; model: WholesaleModel }
  | { kind: "database"; product: PublicProduct }
  | { kind: "stem"; stem: StemModel };

export interface ProductViewSources {
  readonly model?: WholesaleModel | null;
  readonly product?: PublicProduct | null;
  readonly stem?: StemModel | null;
}

export function resolveProductView({ model, product, stem }: ProductViewSources): ResolvedProductView | null {
  if (model) return { kind: "model", model };
  if (product) return { kind: "database", product };
  if (stem) return { kind: "stem", stem };
  return null;
}

/** Stable identity used for analytics — one per intended page view. */
export function productViewTrackingId(view: ResolvedProductView): string {
  switch (view.kind) {
    case "model":
      return view.model.productId;
    case "database":
      return view.product.id;
    case "stem":
      return view.stem.slug;
  }
}
