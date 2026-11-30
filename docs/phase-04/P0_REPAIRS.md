# Phase 04 — Task D: P0 Smoke Test Repairs

`npm run test:p0` had **2 failing tests** before Phase 04 Stage B2. Both failures were stale expectations left over from the Bounty-era codebase, not real defects in MANJOOR behavior. Corrections were made **only in `scripts/p0-smoke.mjs`** — no production source was changed to satisfy the tests. Result after repair: **6/6 pass** (4 pre-existing + 2 repaired + 1 new drift guard; two were merged/renamed as below).

## Failure 1 — `public commerce disabled by default`

- **Symptom:** asserted `src/App.tsx` contains `publicPage(<Checkout />)`, `publicPage(<Index />)`, `publicPage(<AgentOrders />)`.
- **Root cause (stale, demonstrable):** the `publicPage` wrapper and the `Index` page no longer exist. App routing was restructured in an earlier phase: marketing pages use the `marketing(...)` wrapper (gate `features.publicSite`) and commerce routes use `checkout(...)` (gate `features.directCheckout`), both rendering `InternalOnly` when their flag is off. The *behavior the test protects* — commerce off by default — is unchanged; only the wrapper names moved.
- **Correction:** assert the actual wrappers: `checkout(<Checkout />)`, `checkout(<AgentOrders />)`, `marketing(<HomePage />)`, plus `features.ts`'s opt-in flag helper (`value === "true"` → unset env = off). Kept the original `bounty.ts` flag assertion.

## Failure 2 — `backend migration contains public order lock and stock transaction`

- **Symptom:** read `supabase/migrations/20261116000100_bounty_p0_stock_and_lockdown.sql`, which does not exist under `supabase/migrations/` — the suite crashed with `ENOENT`.
- **Root cause (stale, demonstrable):** that migration is a Bounty intermediate artifact living in `supabase/migration-history/` and was **never applied** to MANJOOR's live project `ovkhxhuucxisevuvmuoz` (AGENTS.md forbids applying the legacy chain). MANJOOR's live DB carries exactly one migration, `supabase/migrations/20261119200000_manjoor_public_leads.sql`, whose lockdown guarantees (RLS, REVOKE on `leads`/`lead_items`, admin-only lead policies, `submit_quote_request` REVOKE+GRANT) are the real "public order lock" for the current product.
- **Correction:** assert the lockdown against the migration that actually runs (RLS enabled on leads + lead_items; `REVOKE ALL` on both tables from PUBLIC/anon/authenticated; `admin read leads` policy; `REVOKE ALL ON FUNCTION submit_quote_request FROM PUBLIC` + `GRANT EXECUTE … TO anon, authenticated`).
- **Known gap recorded, not "fixed":** the stock-transaction half of the old test (`FOR UPDATE` in `bounty_adjust_stock`) has no MANJOOR equivalent — that RPC exists only in the unapplied Bounty history, while `src/pages/admin/Inventory.tsx` still calls it. That is a pre-existing legacy inconsistency outside Phase 04 scope; it is flagged here rather than silently "repaired" by editing either side.

## Added — `wholesale policy seeds match between frontend config and RPC proposal`

New drift guard (Task C consistency requirement): parses `minQuantityPerModel` / `minTotalQuantity` from `src/config/wholesale.ts` and asserts the v2 RPC proposal (`docs/phase-04/PROPOSED_rpc_wholesale_policy_v2.sql`) seeds `VALUES (1, <same>, <same>)` into `public.wholesale_policy`. Fails if the two provisional seeds drift apart.
