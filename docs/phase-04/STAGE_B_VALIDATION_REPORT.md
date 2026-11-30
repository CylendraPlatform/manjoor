# MANJOOR — Phase 04 Stage B: wholesale minimums & validation (implemented)

Date: 2026-11-30 · Branch: `feat/manjoor-b2b-catalog-phase04` · No merge, no deploy, no DB writes.

## What was implemented

- **Central policy** — `src/config/wholesale.ts`: `wholesalePolicy = { minQuantityPerModel: 5, minTotalQuantity: 20 }` (provisional, one import site; no hardcoded 5/20 elsewhere).
- **Reusable rules** — `src/lib/wholesale-cart.ts`: `assessWholesaleCart(lines, policy?)` returns eligibility, per-issue list (empty cart / non-positive or fractional quantity / below per-model minimum), `totalQuantity`, `remainingToTotalMinimum`, `meetsModelMinimums`, `meetsTotalMinimum`, and `estimatedSubtotalIqd` (integer IQD, `sum(unitPrice × quantity)`, `null` when any line is unpriced — no discounts, no shipping, no maximum). Arabic messaging helpers: minimums line, per-issue lines, remaining-pieces line, «المجموع التقديري: XX د.ع», and the required disclaimer «الأسعار أولية وقابلة للتفاوض حسب الكميات، ويُحدد المبلغ النهائي بعد مراجعة الطلب.»
- **Store** — `quote-store.ts`: `QuoteItem.unitPriceIqd` (optional; persisted carts without it still work), new lines default to the configured per-model minimum.
- **Catalog & product pages** — `QuoteButton` starts the selector at the configured minimum (`min` attribute on the input) and passes `unitPriceIqd` from the public catalog so estimates can compute.
- **Request cart & submission** — `RequestQuotePage` shows the minimums line, per-line issues (`role="alert"`), remaining pieces to 20, the estimate + disclaimer, disables submission while ineligible, **re-runs the same assessment inside `submit()`** (not solely a disabled button), and offers «للاستفسار عن كميات أصغر، تواصل عبر واتساب» — a WhatsApp CTA (`topic="wholesale"`) for buyers with smaller quantities.
- **Tests** — `src/lib/wholesale-cart.test.ts` (22 tests) covers per-model and total minimums, boundaries 0/4/5/19/20, fractional/negative quantities, the documented examples (5+5+5+5 valid, 8+12 valid, 15 alone invalid, 3+17 invalid, 20 alone valid), subtotal math, unpriced lines, and a centrally changed policy via explicit override. `quote-store.test.ts` updated for the new default and price capture.

## Server-side assessment (review-only)

The existing `submit_quote_request` RPC validates contact, payload size, 1–30 items, quantity bounds 1–100000, product approval, and regulated names — but has **no per-model or total minimums**, so enforcement is client-only today. A compatible patch is prepared in `PROPOSED_rpc_wholesale_policy.sql`: it adds the same two constants inside the existing function (mirroring `src/config/wholesale.ts`), raising exceptions on per-model < 5 and total < 20 for `quote_request` only. No table/column changes; `lead_items` untouched; rollback = restore the function from `supabase/migrations/20261119200000_manjoor_public_leads.sql`. **Not applied** — awaiting explicit approval. Long-term, if the numbers change often, move the policy to a DB table both sides read.

## Preserved

Existing quote submission, reference numbers (`MJ-YYMMDD-XXXXXX`), rate limiting, duplicate protection, lead storage, WhatsApp follow-up with reference, regulated-name filter, and the Stage A gate: the 41-product import is untouched — nothing published, MJ-CAT-022/023 remain blocked.

## Verification

- `npx tsc -p tsconfig.app.json --noEmit` — clean
- `npm run lint` — clean
- `npm test` (vitest) — all suites pass (incl. 29 new/updated tests)
- `npm run build` — succeeds

## Next steps (require approval)

1. Approve/apply `PROPOSED_rpc_wholesale_policy.sql` on project `ovkhxhuucxisevuvmuoz` (or defer — client-side enforcement already ships).
2. Owner completes the Stage A confirmations → product import → catalog goes live with the cart.
