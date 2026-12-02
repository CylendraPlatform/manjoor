import { describe, expect, it } from "vitest";
import { WHOLESALE_MODELS } from "./wholesale-catalog";
import { PRODUCT_IMAGES } from "./product-images";
import { galleryImages, primaryImage, primaryImageForProductId, primaryImageForSlug } from "./product-gallery";

const byId = (id: string) => WHOLESALE_MODELS.find((m) => m.id === id)!;

describe("Phase 08 product gallery mapping", () => {
  it("selects the -a edited image as primary before the original (MJ-CAT-001)", () => {
    const images = galleryImages(byId("MJ-CAT-001"));
    expect(images[0]).toBe("/products/mj-cat-001-a.webp");
    expect(images).toContain("/products/mj-cat-001.jpg"); // original retained as gallery image
    expect(primaryImage(byId("MJ-CAT-001"))).toBe("/products/mj-cat-001-a.webp");
  });

  it("maps every catalog model to a non-empty, primary-first gallery", () => {
    expect(WHOLESALE_MODELS).toHaveLength(44);
    for (const model of WHOLESALE_MODELS) {
      const images = galleryImages(model);
      expect(images.length).toBeGreaterThan(0);
      expect(images[0]).toBe(primaryImage(model));
      // Each image is a stable public URL.
      for (const src of images) expect(src.startsWith("/products/")).toBe(true);
    }
  });

  it("serves the WebP primary then original for the Phase 08 additions (042/043)", () => {
    expect(galleryImages(byId("MJ-CAT-042"))).toEqual(["/products/mj-cat-042-a.webp", "/products/mj-cat-042.webp"]);
    expect(galleryImages(byId("MJ-CAT-043"))).toEqual(["/products/mj-cat-043-a.webp", "/products/mj-cat-043.webp"]);
    expect(primaryImage(byId("MJ-CAT-043"))).toBe("/products/mj-cat-043-a.webp");
  });

  it("serves a single-image gallery for MJ-CAT-044 (primary only, no secondary)", () => {
    expect(galleryImages(byId("MJ-CAT-044"))).toEqual(["/products/mj-cat-044-a.webp"]);
    expect(primaryImage(byId("MJ-CAT-044"))).toBe("/products/mj-cat-044-a.webp");
  });

  it("retains the current image when no -a exists (MJ-CAT-035)", () => {
    expect(PRODUCT_IMAGES["MJ-CAT-035"]).toEqual(["/products/mj-cat-035.jpg"]);
    expect(primaryImage(byId("MJ-CAT-035"))).toBe("/products/mj-cat-035.jpg");
  });

  it("keeps extra edited images (-a1) as additional gallery entries after the primary (MJ-CAT-004)", () => {
    const images = galleryImages(byId("MJ-CAT-004"));
    expect(images[0]).toBe("/products/mj-cat-004-a.webp");
    expect(images).toContain("/products/mj-cat-004-a1.webp");
    expect(images).toContain("/products/mj-cat-004.jpg");
  });

  it("never renders a duplicate image within a product's gallery", () => {
    for (const model of WHOLESALE_MODELS) {
      const images = galleryImages(model);
      expect(new Set(images).size).toBe(images.length);
    }
  });

  it("falls back to the catalog image for a model id absent from the imported set", () => {
    // galleryImages uses model.image when PRODUCT_IMAGES has no entry.
    expect(galleryImages({ id: "MJ-CAT-999", image: "/products/mj-cat-999.jpg" })).toEqual([
      "/products/mj-cat-999.jpg",
    ]);
  });

  it("resolves a legacy quote line's primary image by product UUID and by slug", () => {
    const model = byId("MJ-CAT-016");
    expect(primaryImageForProductId(model.productId)).toBe(primaryImage(model));
    expect(primaryImageForSlug(model.slug)).toBe(primaryImage(model));
    expect(primaryImageForProductId("not-a-real-uuid")).toBeNull();
    expect(primaryImageForSlug("not-a-real-slug")).toBeNull();
  });

  it("assigns every available -a webp to its matching catalog id", () => {
    // Each imported primary webp path encodes its own catalog slug.
    for (const [id, images] of Object.entries(PRODUCT_IMAGES)) {
      const slug = id.toLowerCase();
      if (images[0].endsWith("-a.webp")) {
        expect(images[0]).toBe(`/products/${slug}-a.webp`);
      }
    }
  });
});
