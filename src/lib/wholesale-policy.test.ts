import { describe, it, expect, beforeEach, vi } from "vitest";

/**
 * The wholesale-policy module caches its fetch at module level, so each test
 * resets the cache; the db chain is mocked via vi.hoisted so the factory is
 * safe under vi.mock hoisting.
 */
const mocks = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const eq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { from, select, eq, maybeSingle };
});

vi.mock("@/integrations/supabase/db", () => ({
  db: { from: mocks.from },
}));

import {
  coerceWholesalePolicy,
  loadWholesalePolicy,
  resetWholesalePolicyCache,
} from "./wholesale-policy";
import { wholesalePolicy } from "@/config/wholesale";

describe("coerceWholesalePolicy (pure row validation)", () => {
  it("accepts a valid policy row", () => {
    expect(coerceWholesalePolicy({ min_quantity_per_model: 5, min_total_quantity: 20 }))
      .toEqual({ minQuantityPerModel: 5, minTotalQuantity: 20 });
  });

  it("rejects null, non-objects and missing fields", () => {
    expect(coerceWholesalePolicy(null)).toBeNull();
    expect(coerceWholesalePolicy("5")).toBeNull();
    expect(coerceWholesalePolicy({})).toBeNull();
    expect(coerceWholesalePolicy({ min_quantity_per_model: 5 })).toBeNull();
  });

  it("rejects zero, negative and non-integer values", () => {
    expect(coerceWholesalePolicy({ min_quantity_per_model: 0, min_total_quantity: 20 })).toBeNull();
    expect(coerceWholesalePolicy({ min_quantity_per_model: 5, min_total_quantity: -1 })).toBeNull();
    expect(coerceWholesalePolicy({ min_quantity_per_model: 2.5, min_total_quantity: 20 })).toBeNull();
  });
});

describe("loadWholesalePolicy (effective values with safe fallback)", () => {
  beforeEach(() => {
    resetWholesalePolicyCache();
    vi.clearAllMocks();
    mocks.eq.mockReturnValue({ maybeSingle: mocks.maybeSingle });
    mocks.select.mockReturnValue({ eq: mocks.eq });
    mocks.from.mockReturnValue({ select: mocks.select });
  });

  it("uses the database values when the policy row is readable", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { min_quantity_per_model: 8, min_total_quantity: 30 }, error: null });
    const result = await loadWholesalePolicy();
    expect(result.source).toBe("database");
    expect(result.policy).toEqual({ minQuantityPerModel: 8, minTotalQuantity: 30 });
  });

  it("falls back to the mirrored config when the fetch errors (table not applied yet)", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: { message: "relation does not exist" } });
    const result = await loadWholesalePolicy();
    expect(result.source).toBe("default");
    expect(result.policy).toEqual(wholesalePolicy);
  });

  it("falls back when the row is missing (maybeSingle returns null)", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
    const result = await loadWholesalePolicy();
    expect(result.source).toBe("default");
    expect(result.policy).toEqual(wholesalePolicy);
  });

  it("falls back when the row is malformed", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { min_quantity_per_model: -3, min_total_quantity: 20 }, error: null });
    const result = await loadWholesalePolicy();
    expect(result.source).toBe("default");
    expect(result.policy).toEqual(wholesalePolicy);
  });

  it("caches the resolution (one fetch for repeated calls)", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { min_quantity_per_model: 5, min_total_quantity: 20 }, error: null });
    await loadWholesalePolicy();
    await loadWholesalePolicy();
    expect(mocks.from).toHaveBeenCalledTimes(1);
  });
});
