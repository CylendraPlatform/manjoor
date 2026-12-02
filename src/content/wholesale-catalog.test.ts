import { describe, expect, it } from "vitest";
import {
  WHOLESALE_MODELS,
  WHOLESALE_LENGTHS,
  filterWholesaleModels,
  wholesaleModelByProductId,
  wholesaleModelBySlug,
} from "./wholesale-catalog";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe("wholesale catalog dataset", () => {
  // Phase 08 additions whose `image` field is a WebP original (have a secondary).
  const WEBP_SECONDARY_IDS = new Set(["MJ-CAT-042", "MJ-CAT-043"]);
  // Single-image additions whose `image` field is the primary WebP itself.
  const WEBP_PRIMARY_ONLY = new Map([
    ["MJ-CAT-044", "/products/mj-cat-044-a.webp"],
    ["MJ-CAT-045", "/products/mj-cat-045-a.webp"],
    ["MJ-CAT-046", "/products/mj-cat-046-a.webp"],
    ["MJ-CAT-047", "/products/mj-cat-047-a.webp"],
  ]);

  it("contains exactly 47 verified models with unique stable identifiers", () => {
    expect(WHOLESALE_MODELS).toHaveLength(47);
    expect(new Set(WHOLESALE_MODELS.map((m) => m.id)).size).toBe(47);
    expect(new Set(WHOLESALE_MODELS.map((m) => m.slug)).size).toBe(47);
    expect(new Set(WHOLESALE_MODELS.map((m) => m.productId)).size).toBe(47);
    expect(new Set(WHOLESALE_MODELS.map((m) => m.sourceFile)).size).toBe(47);
  });

  it("uses well-formed identifiers, images and verified attributes only", () => {
    for (const model of WHOLESALE_MODELS) {
      expect(model.id).toMatch(/^MJ-CAT-0(0[1-9]|[1-3][0-9]|4[0-7])$/);
      expect(model.slug).toBe(model.id.toLowerCase());
      expect(model.productId).toMatch(UUID);
      if (WEBP_PRIMARY_ONLY.has(model.id)) {
        expect(model.image).toBe(WEBP_PRIMARY_ONLY.get(model.id));
      } else {
        const ext = WEBP_SECONDARY_IDS.has(model.id) ? "webp" : "jpg";
        expect(model.image).toBe(`/products/${model.slug}.${ext}`);
      }
      expect(model.title).toBe(`بكار خشبي — ${model.id}`);
      expect(WHOLESALE_LENGTHS).toContain(model.lengthCm);
      expect(Number.isInteger(model.priceIqd)).toBe(true);
      expect(model.priceIqd).toBeGreaterThan(0);
    }
  });

  it("registers MJ-CAT-042, 043 and 044 with the owner-confirmed specs", () => {
    expect(wholesaleModelBySlug("mj-cat-042")).toMatchObject({ id: "MJ-CAT-042", lengthCm: 50, priceIqd: 20000, productId: "064561a9-0c1c-4837-8131-460432301f5b" });
    expect(wholesaleModelBySlug("mj-cat-043")).toMatchObject({ id: "MJ-CAT-043", lengthCm: 50, priceIqd: 25000, productId: "6ecdcbab-2e8e-4a22-9f7a-71d41589f239" });
    expect(wholesaleModelBySlug("mj-cat-044")).toMatchObject({ id: "MJ-CAT-044", lengthCm: 50, priceIqd: 25000, productId: "da5f20ae-0401-44ea-a445-214e9af8babc" });
  });

  it("registers the Phase 09 additions MJ-CAT-045, 046 and 047 with the owner-confirmed specs", () => {
    expect(wholesaleModelBySlug("mj-cat-045")).toMatchObject({ id: "MJ-CAT-045", lengthCm: 50, priceIqd: 20000, productId: "85af6947-0183-4658-bd07-ec3393836fe0" });
    expect(wholesaleModelBySlug("mj-cat-046")).toMatchObject({ id: "MJ-CAT-046", lengthCm: 50, priceIqd: 15000, productId: "2dd40a52-6c02-4ce6-b7e8-9faadaa37d11" });
    expect(wholesaleModelBySlug("mj-cat-047")).toMatchObject({ id: "MJ-CAT-047", lengthCm: 60, priceIqd: 35000, productId: "7fe329e5-29b8-41ad-86f7-208c63ad5311" });
  });

  it("includes the owner-approved MJ-CAT-022 and MJ-CAT-023 records", () => {
    const mj22 = wholesaleModelBySlug("mj-cat-022");
    const mj23 = wholesaleModelBySlug("mj-cat-023");
    expect(mj22).toMatchObject({ id: "MJ-CAT-022", lengthCm: 40, priceIqd: 10000 });
    expect(mj23).toMatchObject({ id: "MJ-CAT-023", lengthCm: 40, priceIqd: 15000 });
  });

  it("resolves models by slug and by the database product id", () => {
    const first = WHOLESALE_MODELS[0];
    expect(wholesaleModelBySlug(first.slug)).toEqual(first);
    expect(wholesaleModelByProductId(first.productId)).toEqual(first);
    expect(wholesaleModelBySlug("bakara-01")).toBeUndefined();
    expect(wholesaleModelByProductId("not-a-uuid")).toBeUndefined();
  });
});

describe("filterWholesaleModels", () => {
  it("returns the default id order when no options are given", () => {
    const result = filterWholesaleModels(WHOLESALE_MODELS, {});
    expect(result).toHaveLength(47);
    expect(result.map((m) => m.id)).toEqual([...WHOLESALE_MODELS.map((m) => m.id)].sort());
  });

  it("finds a model by full id, partial digits, and Arabic-Indic digits", () => {
    for (const query of ["MJ-CAT-001", "mj-cat-001", "001", "٠٠١"]) {
      const result = filterWholesaleModels(WHOLESALE_MODELS, { search: query });
      expect(result.some((m) => m.id === "MJ-CAT-001")).toBe(true);
    }
    expect(filterWholesaleModels(WHOLESALE_MODELS, { search: "MJ-CAT-001" })).toHaveLength(1);
  });

  it("filters by length in centimetres", () => {
    const result = filterWholesaleModels(WHOLESALE_MODELS, { lengthCm: 40 });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((m) => m.lengthCm === 40)).toBe(true);
  });

  it("sorts by price and length in both directions with id tie-break", () => {
    const priceAsc = filterWholesaleModels(WHOLESALE_MODELS, { sort: "price-asc" });
    const priceDesc = filterWholesaleModels(WHOLESALE_MODELS, { sort: "price-desc" });
    const lengthAsc = filterWholesaleModels(WHOLESALE_MODELS, { sort: "length-asc" });
    const lengthDesc = filterWholesaleModels(WHOLESALE_MODELS, { sort: "length-desc" });
    for (let i = 1; i < priceAsc.length; i += 1) {
      expect(priceAsc[i].priceIqd).toBeGreaterThanOrEqual(priceAsc[i - 1].priceIqd);
      expect(priceDesc[i].priceIqd).toBeLessThanOrEqual(priceDesc[i - 1].priceIqd);
      expect(lengthAsc[i].lengthCm).toBeGreaterThanOrEqual(lengthAsc[i - 1].lengthCm);
      expect(lengthDesc[i].lengthCm).toBeLessThanOrEqual(lengthDesc[i - 1].lengthCm);
    }
    expect(priceAsc[0].priceIqd).toBe(Math.min(...WHOLESALE_MODELS.map((m) => m.priceIqd)));
    expect(lengthAsc[0].lengthCm).toBe(Math.min(...WHOLESALE_MODELS.map((m) => m.lengthCm)));
  });

  it("combines search and length filter", () => {
    const result = filterWholesaleModels(WHOLESALE_MODELS, { search: "023", lengthCm: 40 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("MJ-CAT-023");
  });
});
