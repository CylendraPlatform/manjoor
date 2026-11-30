# MANJOOR Phase 04 — Controlled Production Release Report

**Date:** 2026-11-30 (Asia/Baghdad)
**Release:** 41-product B2B wholesale catalog + server-side wholesale policy
**Approved head:** `017149ccec183948b7c1fb351d331c8c36d1498a` (merged via PR #8)
**Production merge SHA (main):** `9183b0e9410952ee293aef6d5949adfd141ef8fd`
**Supabase project:** `ovkhxhuucxisevuvmuoz` (MANJOOR, eu-west-1, ACTIVE_HEALTHY)
**Live site:** https://manjoor.netlify.app/ (also served at https://manjoor.store)

---

## 1. Backup / recovery evidence — **PASS**

Backup package created BEFORE any production write, stored OUTSIDE the public
repository at `C:\Users\derma\manjoor-backups\2026-11-30-phase04-release\`
(contains lead phone numbers and an admin email — never copy into Git):

| File | Content | Verified |
|---|---|---|
| `02_baseline_schema_and_rpc.sql` | Canonical schema + baseline RPC (from `supabase/migrations/20261119200000_manjoor_public_leads.sql`) | readable, contains `submit_quote_request` |
| `03_live_rpc_definition.sql` | Live `pg_get_functiondef()` capture of the pre-release RPC | readable, baseline markers present (30-item cap) |
| `04_grants_and_policies.json` | EXECUTE grants, table-grant summary, all 7 RLS policies | parses |
| `05_data_snapshot.json` | Pre-release data: 9 leads (all labeled technical tests), 1 admin profile, empty products/categories/lead_items | parses; 9 leads + 1 profile captured |
| `README.md` | Restore procedure | — |

Live pre-release baseline was verified against the Git migration semantics
(30-item cap, quantity bounds 1..100000, no wholesale minimums) before any write.

## 2. Database preflight (fresh, read-only) — **PASS**

| Check | Result |
|---|---|
| `public.products` / `public.categories` rows | 0 / 0 |
| `public.leads` / `public.lead_items` / `public.profiles` | 9 / 0 / 1 |
| `products` columns vs migration | identical (17 columns) |
| `public.wholesale_policy` | did not exist (patch not applied — expected) |
| Live RPC | matched baseline exactly |

## 3. Product import — **PASS**

`docs/phase-04/import_products.sql` executed as a single transaction against
`ovkhxhuucxisevuvmuoz` only. In-transaction reconciliation completed without
raising → committed.

- **Inserted count:** 41 products + 1 category (بكارات خشبية).
- All rows: `is_active=true`, `public_approved=true`, `price_public=true`,
  exact per-piece IQD prices, `dimensions` = `الطول: NN سم`,
  `images = {/products/mj-cat-0NN.jpg}`, category-linked (41/41).
- No UPDATE/DELETE of any pre-existing row; the 9 pre-existing leads untouched.
- Idempotency retained (`ON CONFLICT DO NOTHING` + reconciliation).

## 4. Product reconciliation (independent post-import verification) — **PASS**

Read-only query comparing live rows against the approved 41-row dataset:

| Metric | Result |
|---|---|
| Live products / expected | 41 / 41 |
| Visible (active + approved + price_public) | 41 |
| Price mismatches | **0** |
| Length mismatches | **0** |
| Image-path mismatches | **0** |
| Missing records | **0** |
| Unexpected records | **0** |
| Duplicate slugs | **0** |
| Category linkage | 41/41 |
| MJ-CAT-022 / MJ-CAT-023 (owner-approved values) | 40 سم / ١٠٬٠٠٠ د.ع and 40 سم / ١٥٬٠٠٠ د.ع — exact |

## 5. Wholesale policy SQL execution — **PASS**

`docs/phase-04/PROPOSED_rpc_wholesale_policy_v2.sql` applied after baseline match:

- `public.wholesale_policy` created; single row `(id=1, per-model=5, total=20)`.
- RLS enabled, read-only policy for `anon`/`authenticated`; no public write.
- RPC replaced with `CREATE OR REPLACE` (signature unchanged:
  `(p_source text, p_payload jsonb, p_attribution jsonb)`); **EXECUTE grants for
  anon + authenticated preserved and re-verified (2/2)**.
- Policy enforcement gated to `quote_request` only; item cap raised 30 → 50;
  rate limit (5/hour), 24 h duplicate protection, contact validation, product
  approval and regulated-name checks unchanged (verified in function body and
  by the tests below).

## 6. Server-side test results — **PASS**

All submissions executed directly against the live RPC with clearly labeled
test data («اختبار تقني منجور — إصدار Phase 04», notes mark each scenario).
No existing records were modified or deleted.

| # | Scenario | Expected | Result |
|---|---|---|---|
| A1 | 4 models × 5 (total 20) | accept | **PASS** — ref `MJ-261130-D41856` |
| A2 | 8 + 12 (total 20) | accept | **PASS** — ref `MJ-261130-4B4820` |
| A3 | 20 × one model | accept | **PASS** — ref `MJ-261130-E0477C` |
| R1 | 4 of one model | reject per-model minimum | **PASS** — `quantity below per-model minimum` |
| R2 | 15 of one model | reject total minimum | **PASS** — `total quantity below wholesale minimum` |
| R3 | 3 + 17 | reject (model below 5) | **PASS** — `quantity below per-model minimum` |
| R4 | fractional 2.5 | reject | **PASS** — invalid integer syntax |
| R5 | −1 | reject | **PASS** — `invalid quantity` |
| R6 | 51 distinct lines | reject (>50 cap) | **PASS** — `items required` |
| R7 | unapproved product UUID | reject | **PASS** — `product not approved` |
| C1 | contact inquiry | accept (unaffected) | **PASS** — ref `MJ-261130-C549A4` |
| C2 | custom manufacturing inquiry | accept (unaffected) | **PASS** — ref `MJ-261130-8B8361` |
| C3 | wholesale inquiry (no items, qty 2) | accept (unaffected) | **PASS** — ref `MJ-261130-C1F167` |
| RL | 6 same-phone contacts in 1 h | 5 accept, 6th reject | **PASS** — 5 refs issued, 6th: `rate limit exceeded` (53400) |
| DUP | exact resubmission of A1 | reject duplicate | **PASS** — `duplicate submission` |

Lead-item integrity: 7 items across A1–A3, 7/7 linked to imported products;
A1 total quantity = 20. Post-test state: 20 leads (9 pre-existing + 11 new,
all test-labeled), lead_items 7.

## 7. Git merge — **PASS**

- PR #8 head matched the approved `017149ccec18…`; mergeable; no uncommitted
  changes at merge time (only untracked `incoming-products/`, untouched).
- Pre-merge gates (fresh): `tsc --noEmit` clean · `eslint` clean ·
  `vitest` 102/102 (19 files) · `test:p0` 7/7 · production build OK with all
  41 product images in `dist/`.
- Merge commit: **`9183b0e9410952ee293aef6d5949adfd141ef8fd`** (merge commit,
  no force-push). No subsequent commits on main.
- No Netlify–GitHub connection created; site build settings remain without a
  linked repository.

## 8. Production build verification — **PASS**

- Built `dist/` from the exact approved tree (`git diff 017149c 9183b0e` empty).
- Build-time env verified: Supabase URL = `ovkhxhuucxisevuvmuoz.supabase.co`;
  `VITE_ENABLE_PUBLIC_SITE=true`; `VITE_ENABLE_LEAD_SUBMISSION=true`;
  `VITE_ENABLE_PUBLIC_SALES=false`; `VITE_BUSINESS_WHATSAPP=9647871857930`;
  `VITE_ALLOW_INDEXING=false`.
- `dist/products/` contains all 41 product images.

## 9. Netlify deployment — **PASS**

- **Method:** manual CLI upload to the EXISTING site (no new site, no GitHub
  connection, no auto-deploy). Site: `manjoor`
  (`2d35d81d-373d-449d-b954-65ae4a31ef3b`), account ROIC.
- **New deploy ID:** `6b0dd5bc58ac921ba0150f88`
  (https://6b0dd5bc58ac921ba0150f88--manjoor.netlify.app)
- **Production URL:** https://manjoor.netlify.app/ (live, HTTP 200 verified)
- Previous published deploy (rollback point): `6afffae6733aca064aba7b8e` (2026-11-20).

## 10. Production smoke tests (live site) — **PASS**

| Check | Result |
|---|---|
| Homepage + 3 approved Hero slides (production/craft/custom) | PASS |
| 41-product catalog at `/products` | PASS (41 unique models, real photos) |
| Model page `/products/mj-cat-022` | PASS (photo, «الطول: 40 سم», ١٠٬٠٠٠ د.ع, disclaimer, add-to-quote, WhatsApp CTA) |
| Search by model («MJ-CAT-022» → 1 card) | PASS |
| Length filter (40 سم → 9 correct models with exact prices) | PASS |
| Price sort (ascending → 010/022/024 first) | PASS |
| Multi-product cart (4 models × 5) | PASS |
| Minimum validation live (qty 3 → per-model message, remaining-pieces line, submit disabled) | PASS |
| Estimated subtotal (٥٠٠٬٠٠٠ د.ع) + pricing disclaimer | PASS |
| Live submission → real reference | **PASS — `MJ-261130-9BAFBA`**, verified in DB: `quote_request`, phone normalized `+9647700000120`, 4 items (mj-cat-001…004 × 5) linked to products |
| WhatsApp follow-up | PASS — `wa.me/9647871857930` with the reference in the message |
| Admin lead visibility (data level) | PASS — lead + items present under unchanged admin RLS policy |
| Mobile (390×844) | PASS — 41 cards, no horizontal overflow |
| Checkout lockdown (`/cart`) | PASS — «الشراء المباشر غير مفعّل» |
| Search indexing | PASS — `robots.txt` Disallow: / and `noindex,nofollow` meta |

Commercial-information note (per instructions, unimplemented items are not
claimed): statements about Iraqi willow wood, custom designs/engraving,
one-year warranty, 50% advance / 50% on delivery, and delivery across
governorates are **NOT present** in this release (NOT IMPLEMENTED — content
task, not a release blocker). Text about production/execution time depending
on the order is present.

## 11. Rollback reference

- **Website:** republish Netlify deploy `6afffae6733aca064aba7b8e`, or upload
  the verified recovery build at `E:\manjoor-main-recovery\dist` (built from
  main `07d85b1` during this release, build log verified).
- **RPC:** restore definition from
  `C:\Users\derma\manjoor-backups\2026-11-30-phase04-release\03_live_rpc_definition.sql`
  (or the Git migration) and `DROP TABLE IF EXISTS public.wholesale_policy;`.
- **Products (pre-orders):** `docs/phase-04/rollback_products.sql`.
- **Products (post-orders):** `docs/phase-04/rollback_products_safe.sql`
  (unpublish only — never deletes inquiries).
- Backup package README documents the full restore procedure.

## 12. Remaining blockers — **NONE**

No failed gates. No destructive operations performed. Test submissions are
labeled «اختبار» and safe to ignore/filter in the admin panel.

---

**Definition of Done: MET.** The existing public website displays all 41
verified products, accepts compliant B2B wholesale quotation requests,
enforces the active minimum-order policy server-side (5/model, 20/order,
≤50 lines from the authoritative `public.wholesale_policy` row), and preserves
all previous lead-capture functionality (rate limiting, duplicate protection,
contact/custom/wholesale sources). No new hosting infrastructure or
Git-connected deployment was introduced.
