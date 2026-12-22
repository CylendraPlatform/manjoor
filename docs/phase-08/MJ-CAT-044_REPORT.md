# MJ-CAT-044 — implementation report

Prepared for review. **Not merged, not deployed, no production SQL executed.**
Existing products MJ-CAT-001 … MJ-CAT-043 are unchanged.

## Product registration status

Registered as a published catalog entry in `src/content/wholesale-catalog.ts`
with owner-confirmed data. Single edited image (no secondary). Flows through the
existing architecture (listing, search/filter/sort, detail, add-to-quote, cart
thumbnail, quantity + minimum validation, estimated subtotal, WhatsApp inquiry,
Supabase quote RPC) — no parallel system.

| Field | Value |
|-------|-------|
| Product code / slug | MJ-CAT-044 / mj-cat-044 |
| Arabic name | بكار خشبي — MJ-CAT-044 |
| Stable UUID | da5f20ae-0401-44ea-a445-214e9af8babc |
| Length | 50 cm |
| Unit price | 25,000 IQD (preliminary, per-piece, negotiable) |
| Material | Iraqi willow wood (خشب الصفصاف العراقي) |

Wholesale minimums (5/model, 20/request) and the 50-line cap come from the
existing policy (`src/config/wholesale.ts` / `useWholesalePolicy`) — not
re-hardcoded. No stock or production deadline invented.

## Image source-to-output mapping

| Source (MJ-CAT-044/) | Role | Optimized output | Size |
|----------------------|------|------------------|------|
| `MJ-CAT-044-a.png` | primary (edited) | `public/products/mj-cat-044-a.webp` | ~55 KB |

Optimized by `scripts/import-mj-cat-044.mjs` (WebP, ≤1600px, q82, no crop). No
secondary image (none supplied). Gallery served via the `EXTRA_PRODUCT_IMAGES`
override in `product-gallery.ts` → single primary, so the detail page shows one
image with no thumbnail strip. Source file untouched; existing 001–043 assets not
overwritten; `incoming-products/` stays gitignored.

## Final catalog count: 44 distinct products

001–043 + 044, each with a unique id/slug/UUID.

## Database import status

Prepared, **not executed**: `docs/phase-08/PROPOSED_insert_mj-cat-044.sql` — a
single idempotent `INSERT … ON CONFLICT (id) DO NOTHING` (price 25,000, image
array, is_active=true) with preflight + rollback, on the isolated MANJOOR
project. No schema/RLS/policy/RPC change; existing products, leads and lead_items
untouched.

## Test & build results

tsc 0 · ESLint 0 · Vitest (see PR) · P0 7/7 · production build PASS. Catalog and
gallery tests updated to 44, including 044's single-image gallery and confirmed
specs. Verified: 5 pieces → line subtotal ١٢٥٬٠٠٠ د.ع; below 20 total stays
blocked (existing policy); price shows ٢٥٬٠٠٠ د.ع; length 50 سم.

## Blockers / remaining publication steps

No blockers — commercial data and image are complete.

1. Review + approve this PR (stacked on #17 / #18 / #19).
2. On approval, run `PROPOSED_insert_mj-cat-044.sql` (preflight first) on the
   isolated MANJOOR Supabase project.
3. Merge the stack to `main`, build with the production environment, deploy
   `dist` manually to the existing Netlify site (previous deploy preserved for
   rollback; GitHub not connected to Netlify).
4. Verify `/products/mj-cat-044` on production (manjoor.store).
