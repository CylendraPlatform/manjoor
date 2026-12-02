# Phase 08 — Image mapping report (Stage 1)

Each row maps one catalog product (by its exact folder ID) to its planned
published images, **primary first**. The optimized edited images are WebP under
`public/products/`; the original `.jpg` is retained as a gallery image. No
missing or ambiguous cases occurred.

- Primary selection: the single `-a` edited image, else the current image.
- Extra `-a1` edited images follow the primary; the original closes the gallery.
- Generated map: `src/content/product-images.ts` (by `scripts/import-product-images.mjs`).

| Product ID | Gallery count | Primary file | Extra `-a1` | Planned public URLs (primary first) |
|------------|---------------|--------------|-------------|--------------------------------------|
| MJ-CAT-001 | 2 | `mj-cat-001-a.webp` | 0 | /products/mj-cat-001-a.webp · /products/mj-cat-001.jpg |
| MJ-CAT-002 | 2 | `mj-cat-002-a.webp` | 0 | /products/mj-cat-002-a.webp · /products/mj-cat-002.jpg |
| MJ-CAT-003 | 2 | `mj-cat-003-a.webp` | 0 | /products/mj-cat-003-a.webp · /products/mj-cat-003.jpg |
| MJ-CAT-004 | 3 | `mj-cat-004-a.webp` | 1 | /products/mj-cat-004-a.webp · /products/mj-cat-004-a1.webp · /products/mj-cat-004.jpg |
| MJ-CAT-005 | 2 | `mj-cat-005-a.webp` | 0 | /products/mj-cat-005-a.webp · /products/mj-cat-005.jpg |
| MJ-CAT-006 | 2 | `mj-cat-006-a.webp` | 0 | /products/mj-cat-006-a.webp · /products/mj-cat-006.jpg |
| MJ-CAT-007 | 2 | `mj-cat-007-a.webp` | 0 | /products/mj-cat-007-a.webp · /products/mj-cat-007.jpg |
| MJ-CAT-008 | 2 | `mj-cat-008-a.webp` | 0 | /products/mj-cat-008-a.webp · /products/mj-cat-008.jpg |
| MJ-CAT-009 | 3 | `mj-cat-009-a.webp` | 1 | /products/mj-cat-009-a.webp · /products/mj-cat-009-a1.webp · /products/mj-cat-009.jpg |
| MJ-CAT-010 | 2 | `mj-cat-010-a.webp` | 0 | /products/mj-cat-010-a.webp · /products/mj-cat-010.jpg |
| MJ-CAT-011 | 2 | `mj-cat-011-a.webp` | 0 | /products/mj-cat-011-a.webp · /products/mj-cat-011.jpg |
| MJ-CAT-012 | 2 | `mj-cat-012-a.webp` | 0 | /products/mj-cat-012-a.webp · /products/mj-cat-012.jpg |
| MJ-CAT-013 | 3 | `mj-cat-013-a.webp` | 1 | /products/mj-cat-013-a.webp · /products/mj-cat-013-a1.webp · /products/mj-cat-013.jpg |
| MJ-CAT-014 | 3 | `mj-cat-014-a.webp` | 1 | /products/mj-cat-014-a.webp · /products/mj-cat-014-a1.webp · /products/mj-cat-014.jpg |
| MJ-CAT-015 | 2 | `mj-cat-015-a.webp` | 0 | /products/mj-cat-015-a.webp · /products/mj-cat-015.jpg |
| MJ-CAT-016 | 2 | `mj-cat-016-a.webp` | 0 | /products/mj-cat-016-a.webp · /products/mj-cat-016.jpg |
| MJ-CAT-017 | 2 | `mj-cat-017-a.webp` | 0 | /products/mj-cat-017-a.webp · /products/mj-cat-017.jpg |
| MJ-CAT-018 | 2 | `mj-cat-018-a.webp` | 0 | /products/mj-cat-018-a.webp · /products/mj-cat-018.jpg |
| MJ-CAT-019 | 2 | `mj-cat-019-a.webp` | 0 | /products/mj-cat-019-a.webp · /products/mj-cat-019.jpg |
| MJ-CAT-020 | 2 | `mj-cat-020-a.webp` | 0 | /products/mj-cat-020-a.webp · /products/mj-cat-020.jpg |
| MJ-CAT-021 | 2 | `mj-cat-021-a.webp` | 0 | /products/mj-cat-021-a.webp · /products/mj-cat-021.jpg |
| MJ-CAT-022 | 2 | `mj-cat-022-a.webp` | 0 | /products/mj-cat-022-a.webp · /products/mj-cat-022.jpg |
| MJ-CAT-023 | 2 | `mj-cat-023-a.webp` | 0 | /products/mj-cat-023-a.webp · /products/mj-cat-023.jpg |
| MJ-CAT-024 | 2 | `mj-cat-024-a.webp` | 0 | /products/mj-cat-024-a.webp · /products/mj-cat-024.jpg |
| MJ-CAT-025 | 2 | `mj-cat-025-a.webp` | 0 | /products/mj-cat-025-a.webp · /products/mj-cat-025.jpg |
| MJ-CAT-026 | 2 | `mj-cat-026-a.webp` | 0 | /products/mj-cat-026-a.webp · /products/mj-cat-026.jpg |
| MJ-CAT-027 | 2 | `mj-cat-027-a.webp` | 0 | /products/mj-cat-027-a.webp · /products/mj-cat-027.jpg |
| MJ-CAT-028 | 2 | `mj-cat-028-a.webp` | 0 | /products/mj-cat-028-a.webp · /products/mj-cat-028.jpg |
| MJ-CAT-029 | 2 | `mj-cat-029-a.webp` | 0 | /products/mj-cat-029-a.webp · /products/mj-cat-029.jpg |
| MJ-CAT-030 | 2 | `mj-cat-030-a.webp` | 0 | /products/mj-cat-030-a.webp · /products/mj-cat-030.jpg |
| MJ-CAT-031 | 2 | `mj-cat-031-a.webp` | 0 | /products/mj-cat-031-a.webp · /products/mj-cat-031.jpg |
| MJ-CAT-032 | 2 | `mj-cat-032-a.webp` | 0 | /products/mj-cat-032-a.webp · /products/mj-cat-032.jpg |
| MJ-CAT-033 | 2 | `mj-cat-033-a.webp` | 0 | /products/mj-cat-033-a.webp · /products/mj-cat-033.jpg |
| MJ-CAT-034 | 2 | `mj-cat-034-a.webp` | 0 | /products/mj-cat-034-a.webp · /products/mj-cat-034.jpg |
| MJ-CAT-035 | 1 | *(no `-a` — retained current)* | 0 | /products/mj-cat-035.jpg |
| MJ-CAT-036 | 2 | `mj-cat-036-a.webp` | 0 | /products/mj-cat-036-a.webp · /products/mj-cat-036.jpg |
| MJ-CAT-037 | 2 | `mj-cat-037-a.webp` | 0 | /products/mj-cat-037-a.webp · /products/mj-cat-037.jpg |
| MJ-CAT-038 | 2 | `mj-cat-038-a.webp` | 0 | /products/mj-cat-038-a.webp · /products/mj-cat-038.jpg |
| MJ-CAT-039 | 2 | `mj-cat-039-a.webp` | 0 | /products/mj-cat-039-a.webp · /products/mj-cat-039.jpg |
| MJ-CAT-040 | 2 | `mj-cat-040-a.webp` | 0 | /products/mj-cat-040-a.webp · /products/mj-cat-040.jpg |
| MJ-CAT-041 | 2 | `mj-cat-041-a.webp` | 0 | /products/mj-cat-041-a.webp · /products/mj-cat-041.jpg |

**Missing / ambiguous:** none. Every `-a` file is assigned to its matching
catalog ID by exact folder name. `MJ-CAT-035` intentionally retains its current
image per the no-`-a` rule.
