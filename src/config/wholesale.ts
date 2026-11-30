/**
 * Wholesale ordering policy — the frontend (display) source of truth for B2B
 * minimums.
 *
 * These values are PROVISIONAL (Phase 04) and will be confirmed with the
 * workshop later. Import `wholesalePolicy` everywhere the minimums are needed
 * (validation, UI, tests via overrides); never hardcode 5 / 20 in components.
 *
 * Server side: the proposed v2 RPC patch reads the minimums from a single-row
 * `public.wholesale_policy` table seeded with the same values (enforcement
 * source of truth) — see docs/phase-04/PROPOSED_rpc_wholesale_policy_v2.sql
 * (review only, not applied). scripts/p0-smoke.mjs fails if the two seeds
 * drift apart.
 */
export interface WholesalePolicy {
  /** Minimum pieces of each model in a wholesale request. */
  readonly minQuantityPerModel: number;
  /** Minimum total pieces across all models in a wholesale request. */
  readonly minTotalQuantity: number;
}

export const wholesalePolicy: WholesalePolicy = {
  minQuantityPerModel: 5,
  minTotalQuantity: 20,
} as const;
