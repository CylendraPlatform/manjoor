/**
 * Phase 02 feature flags (sales-first platform).
 *
 * These are SEPARATE, independently-gated capabilities. Defaults are SAFE
 * (public submission and direct checkout off) and must stay off until the
 * backend has passed security/RLS testing on the isolated MANJOOR database.
 *
 * - publicSite:        render the public marketing website + catalog browsing.
 * - leadSubmission:    allow quote-request / wholesale lead submission to persist.
 *                      Until the lead backend (RLS + rate limiting) is verified,
 *                      keep OFF — the UI still builds and validates the request
 *                      but reports an honest "not yet active" state.
 * - directCheckout:    the P0 direct-purchase lockdown (inherited, unchanged).
 * - showPublicPrices:  V2 pricing gate (default OFF). When false, numeric prices
 *                      are hidden from all public UI, JSON-LD, and public APIs.
 *                      Set VITE_SHOW_PUBLIC_PRICES=true to revert to public pricing.
 */
const flag = (value: string | undefined) => value === "true";

export const features = {
  publicSite: flag(import.meta.env.VITE_ENABLE_PUBLIC_SITE),
  leadSubmission: flag(import.meta.env.VITE_ENABLE_LEAD_SUBMISSION),
  // Inherited P0 flag — do not change its default meaning.
  directCheckout: flag(import.meta.env.VITE_ENABLE_PUBLIC_SALES),
  // Legacy env gate. Public bakarat now live as a static workshop catalog, not this flag.
  workshopProductPromo: flag(import.meta.env.VITE_ENABLE_WORKSHOP_PRODUCT_PROMO),
  // V2 pricing gate: false by default so wholesale prices stay internal/admin-only.
  showPublicPrices: flag(import.meta.env.VITE_SHOW_PUBLIC_PRICES),
  // Local-only testing store when DB V2 migration is not yet applied to live Supabase.
  v2LocalTestStore: flag(import.meta.env.VITE_V2_LOCAL_TEST_STORE),
} as const;
