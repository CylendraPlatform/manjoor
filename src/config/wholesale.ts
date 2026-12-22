/**
 * Wholesale ordering policy — the frontend (display) source of truth for B2B
 * minimums and request limits.
 *
 * No minimum order (owner decision 2026-12-22): a buyer may request a single
 * piece of a single model, so both values are 1. They were 5 per model and 20
 * per request before. Import `wholesalePolicy` everywhere the minimums are
 * needed (validation, UI, tests via overrides); never hardcode numbers in
 * components.
 *
 * Server side: submit_quote_request reads the minimums from the single-row
 * `public.wholesale_policy` table (enforcement source of truth), set to 1/1 by
 * supabase/migrations/20261222204420_manjoor_remove_order_minimums.sql.
 * `src/lib/wholesale-policy.ts` fetches that row at runtime so the UI validates
 * with the effective (database) values and falls back to this config when the
 * table is unavailable; scripts/p0-smoke.mjs fails if the two drift apart.
 *
 * `maxItemsPerRequest` is a structural cap on distinct models per quotation
 * (not a provisional business number): the catalog ships 41 models and a buyer
 * must be able to request every distinct model in one quotation, so the cap is
 * 50 (41 + headroom; a 41-line payload is ~4–5 KB, well under the RPC 16 KB
 * limit). It is mirrored in the proposed RPC patch and kept honest by the same
 * P0 drift guard.
 */
export interface WholesalePolicy {
  /** Minimum pieces of each model in a wholesale request. */
  readonly minQuantityPerModel: number;
  /** Minimum total pieces across all models in a wholesale request. */
  readonly minTotalQuantity: number;
}

export interface WholesaleLimits {
  /** Maximum distinct models in a single quotation request. */
  readonly maxItemsPerRequest: number;
}

export const wholesalePolicy: WholesalePolicy = {
  minQuantityPerModel: 1,
  minTotalQuantity: 1,
} as const;

export const wholesaleLimits: WholesaleLimits = {
  maxItemsPerRequest: 50,
} as const;
