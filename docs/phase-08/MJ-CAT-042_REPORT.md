> **SUPERSEDED (2026-12-02):** the owner confirmed MJ-CAT-042 = 50 cm, 20,000 IQD.
> NEEDS_PRODUCT_DATA is resolved; 042 is now a published catalog entry. This file
> is kept as the original draft record — see
> `MJ-CAT-042-043_RELEASE_REPORT.md` for the current, consolidated status.

# MJ-CAT-042 — preparation report (not published)

New product prepared for review. **Not merged, not deployed, no production SQL
executed, not published.** The existing 41 products are unchanged.

## Status: NEEDS_PRODUCT_DATA

MJ-CAT-042 is registered as a **draft** (`src/content/wholesale-drafts.ts`),
deliberately kept out of the published catalog, because required commercial data
is missing. Nothing was invented or copied from MJ-CAT-041.

| Field | Value |
|-------|-------|
| Product code | MJ-CAT-042 |
| Slug | mj-cat-042 |
| Arabic name | بكار خشبي — MJ-CAT-042 |
| Stable UUID | 064561a9-0c1c-4837-8131-460432301f5b |
| Material | خشب الصفصاف العراقي (Iraqi willow wood) |
| Currency | IQD |
| **Unit price** | **MISSING — NEEDS_PRODUCT_DATA** |
| **Length (cm)** | **MISSING — NEEDS_PRODUCT_DATA** |
| Stock / capacity / other specs | not provided (not invented) |

## Source-to-output image mapping

The `MJ-CAT-042` folder's files use the `MJ-CAT-041` stem but belong to 042
(owner-confirmed). A dedicated importer writes 042-named outputs so the real
MJ-CAT-041 assets are never touched. Source files are preserved.

| Source (in MJ-CAT-042/) | Role | Optimized output | Size |
|-------------------------|------|------------------|------|
| `MJ-CAT-041-a.png` | primary (edited) | `public/products/mj-cat-042-a.webp` | ~52 KB |
| `MJ-CAT-041.jpg` | secondary (original) | `public/products/mj-cat-042.webp` | ~139 KB |

Optimization: WebP, max width 1600, quality 82, no crop (shapes/colors/finishes
unchanged) — same conventions as `scripts/import-product-images.mjs`. Gallery
order is primary first, original second.

## Changed files

- `scripts/import-mj-cat-042.mjs` — dedicated, reproducible importer (owner override).
- `public/products/mj-cat-042-a.webp`, `public/products/mj-cat-042.webp` — new assets.
- `src/content/wholesale-drafts.ts` — draft registration (status `needs-data`, null price/length).
- `src/content/wholesale-drafts.test.ts` — regression tests.
- `docs/phase-08/PROPOSED_insert_mj-cat-042.sql` — reviewed, NOT executed.
- `docs/phase-08/MJ-CAT-042_REPORT.md` — this report.

Existing 41 catalog entries, their images, the generated `product-images.ts`,
prices, wholesale policy (5/model, 20/request), quote store and RPC: **unchanged**.
The raw `incoming-products/` source stays gitignored (no source photos committed).

## Database insertion status

Prepared only — **not executed**. `public.products.price` is `NOT NULL`, so the
insert cannot be completed without the owner's unit price. The template inserts
the row `is_active = false` (hidden), is idempotent (`ON CONFLICT (id) DO
NOTHING`), and includes preflight + rollback. No new gallery mechanism is
required: the existing `images text[]` column holds the primary-first array.

## Quality gates

| Gate | Result |
|------|--------|
| `tsc --noEmit` | 0 errors |
| ESLint | 0 problems |
| Vitest | 147 passed (28 files) |
| P0 smoke | 7/7 |
| Production build | PASS |

Verified: published catalog still 41 (001–041 unchanged, 042 absent from it);
042 registered once as a draft with a distinct UUID/slug (no duplication of 041);
professional image first; original retained second; 42 distinct registered ids.

## Exact remaining steps to publish MJ-CAT-042

1. Owner supplies the **unit price (IQD)** and **length (cm)** for MJ-CAT-042.
2. Move 042 from `wholesale-drafts.ts` into `WHOLESALE_MODELS`
   (`src/content/wholesale-catalog.ts`) with the confirmed `priceIqd` and
   `lengthCm`, the UUID `064561a9-0c1c-4837-8131-460432301f5b`, and
   `image: "/products/mj-cat-042-a.webp"`; add its gallery to the product-images
   map so the detail gallery shows both images. (Remove the draft entry.)
3. Re-run the gates (tsc, lint, vitest, p0, build); confirm 042 appears in
   `/products`, `/products/mj-cat-042`, search, and the quote cart.
4. With owner approval, fill `:unit_price_iqd` in
   `PROPOSED_insert_mj-cat-042.sql`, run the preflight, execute the insert, and
   set `is_active = true` on the isolated MANJOOR project only.
5. Merge the PR and deploy via the existing manual Netlify process.
