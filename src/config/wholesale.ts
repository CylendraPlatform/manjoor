/**
 * Wholesale ordering policy — the single source of truth for B2B minimums.
 *
 * These values are PROVISIONAL (Phase 04) and will be confirmed with the
 * workshop later. Import `wholesalePolicy` everywhere the minimums are needed
 * (validation, UI, tests via overrides); never hardcode 5 / 20 in components.
 *
 * Server side: the proposed `submit_quote_request` enforcement mirrors these
 * numbers — see docs/phase-04/PROPOSED_rpc_wholesale_policy.sql (review only,
 * not applied). Keep both copies in sync until the policy moves to the DB.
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
