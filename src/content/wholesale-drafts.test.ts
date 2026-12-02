import { describe, expect, it } from "vitest";
import { WHOLESALE_MODELS } from "./wholesale-catalog";
import { DRAFT_WHOLESALE_MODELS, draftBySlug } from "./wholesale-drafts";

describe("MJ-CAT-042 draft registration", () => {
  it("keeps the published catalog at the original 41 models (001–041 unchanged)", () => {
    expect(WHOLESALE_MODELS).toHaveLength(41);
    expect(WHOLESALE_MODELS.some((m) => m.id === "MJ-CAT-042")).toBe(false);
    expect(WHOLESALE_MODELS.some((m) => m.id === "MJ-CAT-041")).toBe(true);
  });

  it("registers MJ-CAT-042 as a draft without duplicating MJ-CAT-041", () => {
    const draft = draftBySlug("mj-cat-042");
    expect(draft).toBeDefined();
    expect(draft!.id).toBe("MJ-CAT-042");
    expect(draft!.title).toBe("بكار خشبي — MJ-CAT-042");
    // Distinct identity — not a clone of 041.
    const mj041 = WHOLESALE_MODELS.find((m) => m.id === "MJ-CAT-041")!;
    expect(draft!.productId).not.toBe(mj041.productId);
    expect(draft!.slug).not.toBe(mj041.slug);
  });

  it("marks missing commercial data instead of inventing or copying it", () => {
    const draft = draftBySlug("mj-cat-042")!;
    expect(draft.status).toBe("needs-data");
    expect(draft.priceIqd).toBeNull();
    expect(draft.lengthCm).toBeNull();
    expect(draft.material).toBe("خشب الصفصاف العراقي");
  });

  it("lists the professional (edited) image first, original second", () => {
    const draft = draftBySlug("mj-cat-042")!;
    expect(draft.images[0]).toBe("/products/mj-cat-042-a.webp");
    expect(draft.images[1]).toBe("/products/mj-cat-042.webp");
    expect(new Set(draft.images).size).toBe(draft.images.length); // no duplicates
  });

  it("counts 42 distinct registered product ids across published + draft", () => {
    const ids = new Set([...WHOLESALE_MODELS.map((m) => m.id), ...DRAFT_WHOLESALE_MODELS.map((d) => d.id)]);
    expect(ids.size).toBe(42);
  });
});
