import { PRODUCT_IMAGES } from "./product-images";
import { wholesaleModelByProductId, wholesaleModelBySlug, type WholesaleModel } from "./wholesale-catalog";

type ImagedModel = Pick<WholesaleModel, "id" | "image">;

/**
 * Gallery images for a catalog model, PRIMARY FIRST.
 * Uses the Phase 08 edited set (`product-images.ts`, generated from the owner's
 * folders, `-a` primary first). Falls back to the model's single catalog image
 * when the model has no imported gallery (e.g. no `-a` was supplied).
 */
export function galleryImages(model: ImagedModel): string[] {
  const mapped = PRODUCT_IMAGES[model.id];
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
