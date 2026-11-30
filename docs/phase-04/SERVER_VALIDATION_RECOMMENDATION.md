# Phase 04 — Task C: Server-side Wholesale Minimum Enforcement

**Status:** Recommendation only. **No database change has been applied.** The proposal file is `docs/phase-04/PROPOSED_rpc_wholesale_policy_v2.sql` (supersedes the constants-based `PROPOSED_rpc_wholesale_policy.sql`).

## Problem

The wholesale minimums (5 per model, 20 total — provisional) are enforced today only in the frontend (`src/lib/wholesale-cart.ts`, driven by `src/config/wholesale.ts`). A crafted client request could bypass them because the live `submit_quote_request` RPC checks quantity bounds (`1..100000`) but not the wholesale minimums.

The constants-based v1 proposal fixed that but embedded `5` and `20` inside the RPC — a second copy of provisional numbers that must be maintained in lockstep with the frontend config. That is exactly the drift risk Task C calls out.

## Recommended design (simplest reliable)

**One enforcement source of truth in the database; one display source of truth in the frontend; a test that fails if they drift.**

1. **`public.wholesale_policy` — single-row table** (`id = 1` enforced by CHECK). Columns: `min_quantity_per_model`, `min_total_quantity`, `updated_at`. Seeded `5 / 20` with `ON CONFLICT (id) DO NOTHING` so re-applying the patch never resets owner-adjusted values.
2. **RPC reads the row** on each call (`SECURITY DEFINER`, so RLS does not block it) and applies the per-model and total minimums for `quote_request` submissions only. **Fails closed** (`wholesale policy not configured`) if the row is missing.
3. **Access:** `GRANT SELECT` to `anon, authenticated` (the values are shown on the public site anyway — not secret); RLS enabled with a read-only policy; **no public write** — changes go through the service role / dashboard, deliberately a deliberate ops action.
4. **Frontend:** `src/config/wholesale.ts` stays the display source of truth (synchronous validation everywhere). Its header documents the table as the enforcement source.
5. **Drift guard:** `scripts/p0-smoke.mjs` asserts the seed `VALUES (1, 5, 20)` in the v2 proposal matches `minQuantityPerModel` / `minTotalQuantity` in `src/config/wholesale.ts`. When the workshop confirms final numbers, update both in one commit; the test keeps them honest. (Optional later enhancement: fetch the row at runtime and cache it in the quote store — not required while the values are provisional and static.)

## Why not the alternatives

| Alternative | Verdict |
|---|---|
| Constants in the RPC (v1) | Works, but numbers live in two files — drift risk; superseded by v2. |
| Frontend-only enforcement | Forgable by crafted requests; insufficient. |
| Runtime policy fetch in the SPA | Extra async complexity for two provisional numbers; can be added later without changing the RPC design. |
| New columns on `products` / `lead_items` | Unneeded — the policy is global, not per product. |

## Compatibility & rollback

- No changes to existing tables; `lead_items` untouched. The 30-item cap, `1..100000` bounds, rate limit, and 24 h duplicate protection are unchanged.
- Behavior change for `quote_request` submissions only; `wholesale` / `custom_order` / `contact` sources are unaffected.
- Safe for in-flight clients: the shipping frontend already enforces the same rules, so no legitimate submission is rejected that the current site accepts.
- Rollback = restore the function from `supabase/migrations/20261119200000_manjoor_public_leads.sql` and drop `public.wholesale_policy`.

## Error-surface note (frontend mapping)

New RPC rejections `quantity below per-model minimum`, `total quantity below wholesale minimum`, and `wholesale policy not configured` should map to the same Arabic guidance the cart already shows (`wholesaleIssueLine` / `remainingToTotalLine`) — the frontend gate makes them unreachable in normal use, so they are defense-in-depth, not new UX.
