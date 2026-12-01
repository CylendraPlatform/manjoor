import { describe, expect, it } from "vitest";
import { resolveProductView, productViewTrackingId } from "./product-view";
import type { PublicProduct } from "@/lib/public-catalog";
import type { WholesaleModel } from "@/content/wholesale-catalog";
import type { StemModel } from "@/content/stems";

const model: WholesaleModel = {
  productId: "b9e09ae8-57c1-4578-8915-46e622d7ede3",
  id: "MJ-CAT-022",
  slug: "mj-cat-022",
  title: "بكار خشبي — MJ-CAT-022",
  lengthCm: 40,
  priceIqd: 10000,
  image: "/products/mj-cat-022.jpg",
  sourceFile: "incoming-products/photos_numbered/MJ-CAT-022.jpg",
};

const product: PublicProduct = {
  id: "b9e09ae8-57c1-4578-8915-46e622d7ede3",
  slug: "mj-cat-022",
  name: "بكار خشبي — MJ-CAT-022",
  description: null,
  images: ["/products/mj-cat-022.jpg"],
  price: 10000,
  pricePublic: true,
  stock: null,
  material: null,
  dimensions: "الطول: 40 سم",
  finishes: null,
  moq: null,
  leadTime: null,
  categoryName: "بكارات خشبية",
  categorySlug: "bakarat-khashabiya",
  createdAt: null,
};

const stem: StemModel = {
  slug: "mustrunk-single",
  title: "جذع مصباح خشبي",
  descriptor: "وصف تجريبي",
  image: "/concepts/example.webp",
  sourceFile: "concepts/example.webp",
};

describe("resolveProductView (P0 duplicate-detail fix)", () => {
  it("prefers the local wholesale model when both sources resolve the same slug", () => {
    const view = resolveProductView({ model, product, stem: null });
    expect(view).toEqual({ kind: "model", model });
  });

  it("keeps the stable Supabase UUID for quotation when the model wins", () => {
    const view = resolveProductView({ model, product, stem: null });
    expect(view && productViewTrackingId(view)).toBe(product.id);
    if (view?.kind === "model") expect(view.model.productId).toBe(product.id);
  });

  it("falls back to the Supabase product when no local model exists", () => {
    const view = resolveProductView({ model: null, product, stem: null });
    expect(view).toEqual({ kind: "database", product });
  });

  it("preserves legacy stem products", () => {
    const view = resolveProductView({ model: null, product: null, stem });
    expect(view).toEqual({ kind: "stem", stem });
  });

  it("never returns more than one branch", () => {
    for (const sources of [
      { model, product, stem },
      { model, product, stem: null },
      { model: null, product, stem },
      { model, product: null, stem },
    ]) {
      const view = resolveProductView(sources);
      expect(view).not.toBeNull();
      expect(Object.keys(view ?? {}).sort()).toEqual(["kind", view?.kind === "model" ? "model" : view?.kind === "database" ? "product" : "stem"].sort());
    }
  });

  it("returns null when nothing resolves", () => {
    expect(resolveProductView({ model: null, product: null, stem: null })).toBeNull();
    expect(resolveProductView({})).toBeNull();
  });
});
