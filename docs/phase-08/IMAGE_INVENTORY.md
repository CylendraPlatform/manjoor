# Phase 08 — Image inventory (Stage 1 audit)

Source (kept out of Git, see `.gitignore`):
`incoming-products/review/photos_numbered/products/`

Scanned read-only on 2026-12-02 by `scripts/import-product-images.mjs`. Product
IDs were taken from the exact parent folder name only — never inferred from
image appearance or order.

## Summary

| Metric | Value |
|--------|-------|
| Product folders scanned | 41 (`MJ-CAT-001` … `MJ-CAT-041`) |
| Folders with exactly one `-a` primary | 40 |
| Folders with no `-a` (retain current image) | 1 (`MJ-CAT-035`) |
| Folders with multiple `-a` primaries (ambiguous) | 0 |
| Extra edited images (`-a1`) | 4 (`MJ-CAT-004`, `009`, `013`, `014`) |
| Original photos present (`.jpg`) | 41 (all retained, none overwritten) |
| Gallery images total (primary + extras + original) | 85 |

## File-shape observations

- Every folder contains the original `MJ-CAT-0XX.jpg`.
- 40 folders add one edited primary `MJ-CAT-0XX-a.png`.
- `MJ-CAT-004/009/013/014` additionally contain `MJ-CAT-0XX-a1.png` — a second
  *edited extra*, not a second primary (the primary is strictly the file ending
  `-a` before the extension). These are treated as additional gallery images, so
  no folder is ambiguous.
- `MJ-CAT-035` contains only the original `.jpg` (no `-a`), so it keeps its
  current published primary.

## Rules applied

- Exactly one `-a` → selected as primary.
- No `-a` → retain the current published image.
- More than one `-a` → would be flagged for review (none occurred).
- Originals are never overwritten; edited images are optimized into **new**
  files under `public/products/`.

See `IMAGE_MAPPING_REPORT.md` for the per-product mapping and planned URLs.
