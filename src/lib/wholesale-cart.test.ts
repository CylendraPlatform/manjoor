import { describe, it, expect } from "vitest";
import {
  assessWholesaleCart,
  estimatedSubtotalLine,
  remainingToTotalLine,
  wholesaleIssueLine,
  wholesaleMinimumsLine,
  NO_MINIMUM_ORDER_LINE,
  WHOLESALE_PRICE_DISCLAIMER,
  type WholesaleCartLine,
} from "./wholesale-cart";
import { wholesalePolicy, type WholesalePolicy } from "@/config/wholesale";

const line = (modelId: string, quantity: number, unitPriceIqd: number | null = null): WholesaleCartLine => ({
  modelId,
  name: `موديل ${modelId}`,
  quantity,
  unitPriceIqd,
});

const altPolicy: WholesalePolicy = { minQuantityPerModel: 2, minTotalQuantity: 10 };
// The former 5-per-model / 20-per-request policy. Minimums are no longer the
// default, but the engine still supports them if the policy row is raised.
const legacyPolicy: WholesalePolicy = { minQuantityPerModel: 5, minTotalQuantity: 20 };

describe("assessWholesaleCart — eligibility", () => {
  it("empty cart is not eligible and reports empty-cart", () => {
    const a = assessWholesaleCart([]);
    expect(a.isEligible).toBe(false);
    expect(a.issues).toEqual([{ kind: "empty-cart" }]);
    expect(a.totalQuantity).toBe(0);
  });

  it("rejects non-positive or fractional quantities (0, -3, 2.5)", () => {
    for (const qty of [0, -3, 2.5]) {
      const a = assessWholesaleCart([line("a", qty), line("b", 20)]);
      expect(a.isEligible).toBe(false);
      expect(a.issues.some((i) => i.kind === "invalid-quantity" && i.modelId === "a")).toBe(true);
    }
  });

  it("boundary 4: below per-model minimum (4 < 5)", () => {
    const a = assessWholesaleCart([line("a", 4), line("b", 20)], legacyPolicy);
    expect(a.isEligible).toBe(false);
    expect(a.issues).toEqual([
      { kind: "below-model-minimum", modelId: "a", name: "موديل a", quantity: 4, minimum: 5 },
    ]);
    expect(a.meetsModelMinimums).toBe(false);
    expect(a.meetsTotalMinimum).toBe(true);
  });

  it("boundary 5: meets the per-model minimum, but a single model at 5 is below the total", () => {
    const a = assessWholesaleCart([line("a", 5)], legacyPolicy);
    expect(a.meetsModelMinimums).toBe(true);
    expect(a.meetsTotalMinimum).toBe(false);
    expect(a.remainingToTotalMinimum).toBe(15);
    expect(a.isEligible).toBe(false);
  });

  it("A=5,B=5,C=5,D=5 is valid (total exactly 20)", () => {
    const a = assessWholesaleCart([line("a", 5), line("b", 5), line("c", 5), line("d", 5)], legacyPolicy);
    expect(a.totalQuantity).toBe(20);
    expect(a.isEligible).toBe(true);
    expect(a.remainingToTotalMinimum).toBe(0);
  });

  it("A=8,B=12 is valid", () => {
    expect(assessWholesaleCart([line("a", 8), line("b", 12)], legacyPolicy).isEligible).toBe(true);
  });

  it("A=15 alone is invalid (model ok, total 15 < 20)", () => {
    const a = assessWholesaleCart([line("a", 15)], legacyPolicy);
    expect(a.meetsModelMinimums).toBe(true);
    expect(a.meetsTotalMinimum).toBe(false);
    expect(a.remainingToTotalMinimum).toBe(5);
    expect(a.isEligible).toBe(false);
  });

  it("A=3,B=17 is invalid (A below per-model minimum)", () => {
    const a = assessWholesaleCart([line("a", 3), line("b", 17)], legacyPolicy);
    expect(a.isEligible).toBe(false);
    expect(a.issues.some((i) => i.kind === "below-model-minimum" && i.modelId === "a")).toBe(true);
    expect(a.meetsTotalMinimum).toBe(true);
  });

  it("boundary 19: total 19 < 20 fails with 1 remaining", () => {
    const a = assessWholesaleCart([line("a", 19)], legacyPolicy);
    expect(a.isEligible).toBe(false);
    expect(a.remainingToTotalMinimum).toBe(1);
  });

  it("boundary 20: A=20 alone is valid", () => {
    const a = assessWholesaleCart([line("a", 20)], legacyPolicy);
    expect(a.isEligible).toBe(true);
    expect(a.meetsTotalMinimum).toBe(true);
    expect(a.remainingToTotalMinimum).toBe(0);
  });

  it("applies a centrally changed policy when passed explicitly", () => {
    const twoAndTen = assessWholesaleCart([line("a", 2), line("b", 8)], altPolicy);
    expect(twoAndTen.isEligible).toBe(true);
    expect(twoAndTen.remainingToTotalMinimum).toBe(0);
    const under = assessWholesaleCart([line("a", 1), line("b", 9)], altPolicy);
    expect(under.isEligible).toBe(false);
    expect(under.remainingToTotalMinimum).toBe(0); // total 10 ok, model minimum is the failure
    expect(under.issues[0].kind).toBe("below-model-minimum");
  });

  it("default policy has no minimums: a single piece of one model is eligible", () => {
    expect(wholesalePolicy.minQuantityPerModel).toBe(1);
    expect(wholesalePolicy.minTotalQuantity).toBe(1);
    const a = assessWholesaleCart([line("a", 1)]);
    expect(a.isEligible).toBe(true);
    expect(a.issues).toEqual([]);
    expect(a.remainingToTotalMinimum).toBe(0);
  });

  it("default policy still rejects zero, negative and fractional quantities", () => {
    for (const qty of [0, -1, 0.5]) {
      expect(assessWholesaleCart([line("a", qty)]).isEligible).toBe(false);
    }
  });
});

describe("assessWholesaleCart — estimated subtotal", () => {
  it("sums unitPrice × quantity in integer IQD", () => {
    const a = assessWholesaleCart([line("a", 5, 10000), line("b", 5, 15000)]);
    expect(a.estimatedSubtotalIqd).toBe(125000);
  });

  it("computes the documented example A=8,B=12 with catalog prices", () => {
    const a = assessWholesaleCart([line("a", 8, 15000), line("b", 12, 20000)]);
    expect(a.estimatedSubtotalIqd).toBe(8 * 15000 + 12 * 20000);
  });

  it("returns null when any line is unpriced", () => {
    const a = assessWholesaleCart([line("a", 5, 10000), line("b", 5, null)]);
    expect(a.estimatedSubtotalIqd).toBeNull();
  });

  it("returns null for an empty cart", () => {
    expect(assessWholesaleCart([]).estimatedSubtotalIqd).toBeNull();
  });
});

describe("wholesale cart Arabic messaging", () => {
  it("states that there is no minimum order under the default policy", () => {
    expect(wholesaleMinimumsLine()).toBe(NO_MINIMUM_ORDER_LINE);
    expect(NO_MINIMUM_ORDER_LINE).toContain("قطعة واحدة");
  });

  it("states both minimums when a policy with minimums is passed", () => {
    const text = wholesaleMinimumsLine(legacyPolicy);
    expect(text).toContain("٥");
    expect(text).toContain("٢٠");
    expect(text).toContain("قطع");
    expect(text).toContain("إجمالاً");
  });

  it("reflects a centrally changed policy in the minimums line", () => {
    const text = wholesaleMinimumsLine(altPolicy);
    expect(text).toContain("٢");
    expect(text).toContain("١٠");
  });

  it("reports remaining pieces to the total minimum", () => {
    expect(remainingToTotalLine(5)).toContain("٥");
    expect(remainingToTotalLine(0)).toBe("");
    expect(remainingToTotalLine(-1)).toBe("");
  });

  it("explains below-model-minimum and invalid-quantity issues", () => {
    const below = wholesaleIssueLine({ kind: "below-model-minimum", modelId: "a", name: "موديل a", quantity: 3, minimum: 5 });
    expect(below).toContain("موديل a");
    expect(below).toContain("٣");
    expect(below).toContain("٥");
    const invalid = wholesaleIssueLine({ kind: "invalid-quantity", modelId: "a", name: "موديل a", quantity: 0 });
    expect(invalid).toContain("عدداً صحيحاً");
  });

  it("formats the estimated subtotal with the required label", () => {
    expect(estimatedSubtotalLine(125000)).toContain("المجموع التقديري");
    expect(estimatedSubtotalLine(125000)).toContain("د.ع");
  });

  it("keeps the required disclaimer text", () => {
    expect(WHOLESALE_PRICE_DISCLAIMER).toContain("سعر الجملة يحدد حسب الكمية");
    expect(WHOLESALE_PRICE_DISCLAIMER).toContain("العربون");
  });
});
