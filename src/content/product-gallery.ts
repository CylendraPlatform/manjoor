import { PRODUCT_IMAGES } from "./product-images";
import { wholesaleModelByProductId, wholesaleModelBySlug, type WholesaleModel } from "./wholesale-catalog";

type ImagedModel = Pick<WholesaleModel, "id" | "image">;

/**
 * Galleries for products imported individually (owner-overridden source names,
 * WebP-only). Consulted before the generated PRODUCT_IMAGES map. Primary first.
 */
const EXTRA_PRODUCT_IMAGES: Record<string, string[]> = {
  "MJ-CAT-042": ["/products/mj-cat-042-a.webp", "/products/mj-cat-042.webp"],
  "MJ-CAT-043": ["/products/mj-cat-043-a.webp", "/products/mj-cat-043.webp"],
  "MJ-CAT-044": ["/products/mj-cat-044-a.webp"], // single edited image, no secondary
  // Phase 09 — new products, single edited image each (primary only, no secondary).
  "MJ-CAT-045": ["/products/mj-cat-045-a.webp"],
  "MJ-CAT-046": ["/products/mj-cat-046-a.webp"],
  "MJ-CAT-047": ["/products/mj-cat-047-a.webp"],
  // Phase 09 — primary-image replacement: new `-a.webp` primary, original `.jpg` kept as secondary.
  // (002/006/011 already map `-a.webp` first in PRODUCT_IMAGES; their bytes were replaced in place.)
  "MJ-CAT-035": ["/products/mj-cat-035-a.webp", "/products/mj-cat-035.jpg"],
};

/**
 * Gallery images for a catalog model, PRIMARY FIRST.
 * Uses the Phase 08 edited set (`product-images.ts`, generated from the owner's
 * folders, `-a` primary first). Falls back to the model's single catalog image
 * when the model has no imported gallery (e.g. no `-a` was supplied).
 */
export function galleryImages(model: ImagedModel): string[] {
  const mapped = EXTRA_PRODUCT_IMAGES[model.id] ?? PRODUCT_IMAGES[model.id];
  if (mapped && mapped.length > 0) return mapped;
  return [model.image];
}

/** The primary image (first gallery entry) for a catalog model. */
export function primaryImage(model: ImagedModel): string {
  return galleryImages(model)[0];
}

/** Primary image for a stored quote line, resolved by product UUID then slug. */
export function primaryImageForProductId(productId: string): string | null {
  const model = wholesaleModelByProductId(productId);
  return model ? primaryImage(model) : null;
}

export function primaryImageForSlug(slug: string): string | null {
  const model = wholesaleModelBySlug(slug);
  return model ? primaryImage(model) : null;
}
