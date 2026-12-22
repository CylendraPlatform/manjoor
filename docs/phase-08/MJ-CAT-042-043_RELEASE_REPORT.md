# MJ-CAT-042 & MJ-CAT-043 — consolidated release report

Both new products are prepared for release with owner-confirmed commercial data.
**Nothing merged, deployed, or written to production Supabase.** Products
MJ-CAT-001 … MJ-CAT-041 are unchanged.

## Final catalog count: 43 distinct products

`WHOLESALE_MODELS` now holds 43 entries (001–041 untouched + 042 + 043), each
with a unique id, slug and UUID.

## Verified dimensions and prices

| Product | Length | Unit price (IQD, per piece) | UUID | NEEDS_PRODUCT_DATA |
|---------|--------|------------------------------|------|--------------------|
| MJ-CAT-042 | 50 cm | 20,000 | 064561a9-0c1c-4837-8131-460432301f5b | resolved |
| MJ-CAT-043 | 50 cm | 25,000 | 6ecdcbab-2e8e-4a22-9f7a-71d41589f239 | resolved |

Prices are preliminary, per-piece wholesale, negotiable by quantity. Wholesale
minimums (5/model, 20/request) and the quote RPC are unchanged.

## Image mapping (source → optimized output; primary first)

| Product | Primary (edited) | Secondary (original) |
|---------|------------------|----------------------|
| MJ-CAT-042 | `MJ-CAT-041-a.png` → `public/products/mj-cat-042-a.webp` | `MJ-CAT-041.jpg` → `public/products/mj-cat-042.webp` |
| MJ-CAT-043 | `MJ-CAT-043-a.png` → `public/products/mj-cat-043-a.webp` | `MJ-CAT-043.jpeg` → `public/products/mj-cat-043.webp` |

- 042's source files were named with the `041` stem (owner override); 043's were
  correctly named `043` (its original is `.jpeg`). Dedicated importers
  (`scripts/import-mj-cat-042.mjs`, `scripts/import-mj-cat-043.mjs`) write
  042/043-named WebP so the real MJ-CAT-041/042 assets are never touched.
- Galleries are served by the `EXTRA_PRODUCT_IMAGES` override in
  `src/content/product-gallery.ts` (primary first, original second). Source files
  preserved; `incoming-products/` stays gitignored.

## Catalog & quotation integration

Both products flow through the existing architecture with no parallel system:
`/products` listing + search/filters/sort, `/products/mj-cat-042` and
`/products/mj-cat-043` detail with primary-first gallery, add-to-quote, cart
thumbnail (primary), quantity + minimum validation, estimated subtotal, WhatsApp
inquiry, and the Supabase quotation submission.

## Database import readiness

Prepared, **not executed**: `PROPOSED_insert_mj-cat-042.sql` (price 20,000) and
`PROPOSED_insert_mj-cat-043.sql` (price 25,000). Each is a single idempotent
`INSERT … ON CONFLICT (id) DO NOTHING` on the `products` table with preflight +
rollback, on the isolated MANJOOR project only. No schema change (existing
`images text[]`). Existing products, leads, lead_items, wholesale policy and RPC
untouched.

## Changed files (this branch, on top of the 042 branch)

- `scripts/import-mj-cat-043.mjs` — dedicated 043 importer.
- `public/products/mj-cat-043-a.webp`, `public/products/mj-cat-043.webp`.
- `src/content/wholesale-catalog.ts` — 042 + 043 published entries (50 cm; 20k/25k).
- `src/content/product-gallery.ts` — `EXTRA_PRODUCT_IMAGES` override for 042/043.
- `src/content/wholesale-catalog.test.ts`, `product-gallery.test.ts` — updated to 43 + spec/gallery assertions.
- Removed `src/content/wholesale-drafts.ts` + its test (042 is now published).
- `docs/phase-08/PROPOSED_insert_mj-cat-042.sql` (price filled), `PROPOSED_insert_mj-cat-043.sql` (new), this report.

## Quality gates

tsc 0 · ESLint 0 · Vitest 144 passed (27 files) · P0 7/7 · production build PASS.
(Exact numbers in the PR description.)

## Remaining release actions

1. Review + approve this PR (stacked on #17 Phase 08 and #18 MJ-CAT-042).
2. On approval, run the two prepared inserts (preflight first) on the isolated
   MANJOOR Supabase project.
3. Merge to `main`, build with the production environment, and deploy `dist`
   manually to the existing Netlify site (previous deploy preserved for rollback;
   GitHub not connected to Netlify).
4. Verify `/products/mj-cat-042` and `/products/mj-cat-043` on production.
