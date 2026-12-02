# Phase 09 — catalog expansion & primary-image updates

Prepared for review. **Not merged, not deployed, no production SQL executed.**
Existing commercial data (names, prices, lengths, UUIDs, quotation references)
for all prior products is unchanged.

## Baseline → final count

- Baseline: **44** distinct products (MJ-CAT-001 … 044, on the stacked branch #20).
- Added: **3** new products (MJ-CAT-045/046/047).
- Final: **47** distinct products. 001–044 verified intact; no duplicates.

## New products (owner-approved specs)

| Product | Length | Unit price (IQD) | Stable UUID | Image |
|---------|--------|------------------|-------------|-------|
| MJ-CAT-045 | 50 cm | 20,000 | 85af6947-0183-4658-bd07-ec3393836fe0 | `/products/mj-cat-045-a.webp` |
| MJ-CAT-046 | 50 cm | 15,000 | 2dd40a52-6c02-4ce6-b7e8-9faadaa37d11 | `/products/mj-cat-046-a.webp` |
| MJ-CAT-047 | 60 cm | 35,000 | 7fe329e5-29b8-41ad-86f7-208c63ad5311 | `/products/mj-cat-047-a.webp` |

Arabic name convention `بكار خشبي — MJ-CAT-0XX`; material Iraqi willow wood;
B2B wholesale; prices preliminary and negotiable by quantity. Single edited image
each (primary only, no secondary). No inventory, production dates, or extra
specs invented. Wholesale minimums and the 50-line cap come from the existing
server-side policy (`src/config/wholesale.ts`) — not re-hardcoded.

## Primary-image replacements (old → new)

Only the primary-image selection changed; UUID, name, price, length, category and
quotation references are untouched. Original `.jpg` retained as a secondary image.

| Product | Old primary | New primary | New size |
|---------|-------------|-------------|----------|
| MJ-CAT-002 | `/products/mj-cat-002-a.webp` (Phase 08) | `/products/mj-cat-002-a.webp` (replaced bytes) | 81,432 B |
| MJ-CAT-006 | `/products/mj-cat-006-a.webp` (Phase 08) | `/products/mj-cat-006-a.webp` (replaced bytes) | 53,172 B |
| MJ-CAT-011 | `/products/mj-cat-011-a.webp` (Phase 08) | `/products/mj-cat-011-a.webp` (replaced bytes) | 39,774 B |
| MJ-CAT-035 | `/products/mj-cat-035.jpg` | `/products/mj-cat-035-a.webp` (new) | 53,112 B |

**Cache note:** the Phase 08 `-a.webp` primaries for 002/006/011 live only on
unmerged branches (#17 → #20) and have never been deployed, so replacing their
bytes under the same filename carries no stale-cache risk — no versioned rename
is needed. If these files were ever served to production before this ships, swap
to a versioned filename (e.g. `-a-v2.webp`) at release instead.

## Published image paths & sizes

New products' WebP written by `scripts/import-phase09.mjs`
(WebP, ≤1600px, q82, no crop; `.rotate()` for EXIF):

| Output | Size |
|--------|------|
| `public/products/mj-cat-045-a.webp` | 33,578 B |
| `public/products/mj-cat-046-a.webp` | 70,726 B |
| `public/products/mj-cat-047-a.webp` | 43,360 B |

Source `-a.png` files untouched; `incoming-products/` stays gitignored.

## Integration

- Catalog rows added to `src/content/wholesale-catalog.ts` (now 47).
- Galleries: 045/046/047 (single) and 035 (replacement primary + original
  secondary) via `EXTRA_PRODUCT_IMAGES` in `src/content/product-gallery.ts`;
  002/006/011 keep their existing `-a.webp`-first mapping (bytes replaced).
- These feed `/products`, detail pages, search, length/price filters, price
  sort, cards, quotation cart + thumbnails, line/grand subtotal, and the
  existing Supabase quote RPC — no new code paths.

### Pricing acceptance (× 5 pieces)

- MJ-CAT-045: 5 × 20,000 = **100,000 IQD**.
- MJ-CAT-046: 5 × 15,000 = **75,000 IQD**.
- MJ-CAT-047: 5 × 35,000 = **175,000 IQD**.

Minimum total quotation quantity still governed by server-side policy.

## Database (PREPARED, NOT EXECUTED)

`docs/phase-09/PROPOSED_phase09_catalog.sql` — one reviewed transaction:
- idempotent `INSERT … ON CONFLICT (id) DO NOTHING` for 045/046/047;
- `UPDATE … WHERE id = <uuid>` setting only `images[]` for 002/006/011/035
  (new primary first, original second);
- preflight SELECTs (capture current `images[]` before the update) and a
  rollback (DELETE new rows; restore recorded `images[]`). Leads/lead_items
  untouched. No schema/RLS/policy/RPC change.

## Test & build results

- TypeScript: **0 errors** (`tsc -p tsconfig.app.json --noEmit`).
- ESLint: **0**.
- Vitest: **148 passed (27 files)** — incl. 47-count assertions, 045/046/047
  single-image galleries, and the 035 replacement-primary test.
- P0 smoke: **7/7**.
- Production build: **PASS** (`vite build`).

## Status classification

- **VERIFIED:** 7 WebP assets written (sizes above); all gates green; catalog
  count 47 with unique ids/slugs/UUIDs.
- **PREPARED (not executed):** `PROPOSED_phase09_catalog.sql` (3 inserts + 4
  image updates + rollback).
- **BLOCKED / NOT EXECUTED:** production SQL, merge, Netlify deploy — all require
  owner approval. (Netlify deploy remains blocked: no connected manjoor site in
  the authorized account.)

## Remaining steps for owner-approved release

1. Review + approve this PR (stacked on #17 → #18 → #19 → #20).
2. Run `PROPOSED_phase09_catalog.sql` (preflight first; capture current images[]).
3. Merge the stack to `main`, build with production env, deploy `dist` manually
   to the existing Netlify site (previous deploy preserved for rollback; GitHub
   not connected to Netlify).
4. Verify the seven products on production (manjoor.store): `/products/mj-cat-045`,
   `046`, `047`, and the refreshed primaries on `002`, `006`, `011`, `035`.
