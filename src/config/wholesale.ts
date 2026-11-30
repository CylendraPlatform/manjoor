/**
 * Wholesale ordering policy — the frontend (display) source of truth for B2B
 * minimums and request limits.
 *
 * The minimum values are PROVISIONAL (Phase 04) and will be confirmed with the
 * workshop later. Import `wholesalePolicy` everywhere the minimums are needed
 * (validation, UI, tests via overrides); never hardcode 5 / 20 in components.
 *
 * Server side: the proposed v2 RPC patch reads the minimums from a single-row
 * `public.wholesale_policy` table seeded with the same values (enforcement
 * source of truth) — see docs/phase-04/PROPOSED_rpc_wholesale_policy_v2.sql
 * (review only, not applied). `src/lib/wholesale-policy.ts` fetches that row
 * at runtime so the UI validates with the effective (database) values and
 * falls back to this config when the table is unavailable; scripts/p0-smoke.mjs
 * fails if the two seeds drift apart.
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
  minQuantityPerModel: 5,
  minTotalQuantity: 20,
} as const;

export const wholesaleLimits: WholesaleLimits = {
  maxItemsPerRequest: 50,
} as const;
