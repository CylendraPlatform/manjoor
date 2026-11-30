# MANJOOR — Product import audit (Phase 04, Stage A)

Date: 2026-11-30 · Scope: verify the 41-product B2B intake before any website or database change.

## Sources located

| Source | Path | Status |
|---|---|---|
| WhatsApp export (images as placeholders + captions) | `incoming-products/chat.md` | Found; byte-identical to `review/chat_original.md` |
| Original archive (43 photos + export) | `incoming-products/incoming-products.zip` | Found; all 43 image MD5s match the working files exactly |
| Downloaded photographs | `incoming-products/*.jfif` | 43 files, 41 unique (2 byte-identical duplicate pairs) |
| Owner review package | `incoming-products/review/` | Found: `catalog_review.csv`, `contact_sheet.jpg`, `README_REVIEW.md`, `chat_original.md`, `photos_numbered/MJ-CAT-001..041.jpg` |
| Prior CSV matches | — | None exist (only `docs/06-OPERATIONS/BASELINE_DATA_TEMPLATE.csv`, unrelated) |
| `photo/` directory | `photo/` (36 files) | OLD hookah-stem set, gitignored, not part of this intake; do not mix |

`add_product.sql` at repo root is a leftover from the Dukany foundation (door-sealing strip). Unrelated to this intake; left untouched.

## Counts

- Chat: 41 image events, 41 caption events (4:30–4:47 PM, one sender).
- Files: 43 on disk = 41 unique photos + 2 re-downloaded duplicates.
  - Duplicates (excluded from the catalog, kept on disk): `613619e9-…(1).jfif`, `4f638015-…(1).jfif` — byte-identical (MD5) to their originals.
- Products extracted: **41** (`MJ-CAT-001` … `MJ-CAT-041`), each with stable ID, original filename, MD5, chat time, raw caption, length, price (IQD), status.

## Independent cross-validation (5 checks, all passed)

1. **Owner CSV vs this extraction** — all 41 rows agree on ID ↔ original file ↔ measurement ↔ price ↔ raw caption. Two independent derivations produced an identical dataset.
2. **ZIP archive vs working files** — all 43 image MD5s match.
3. **`chat_original.md` vs `chat.md`** — identical.
4. **Numbered photos vs originals** — all 41 `photos_numbered/MJ-CAT-XXX.jpg` match the claimed original's pixel dimensions (re-encoded, not byte-identical).
5. **Visual spot-check** — anomaly-zone pairs MJ-CAT-022/023 verified content-identical to originals `4d2a18cd`/`c0899c55`; contact sheet shows all 41 as turned-wood bakarat consistent with the workshop set.

## Statuses

| Status | Count | Meaning |
|---|---|---|
| `VERIFIED` | 39 | Image + exactly one caption in strict alternation; order-mapped; values parsed |
| `NEEDS_REVIEW` | 2 | MJ-CAT-022, MJ-CAT-023 — 4:42 PM anomaly window (two captions then two images then one caption); alternate pairing exists |
| `MISSING_DATA` | 0 | Every product has length + price |
| `DUPLICATE` | 2 files | Not products; excluded from catalog rows |

Owner's `README_REVIEW.md` additionally recommends spot-confirming models 21–25 against the WhatsApp app; the structural flags (022/023) sit inside that range.

## Distributions (as extracted)

- Length (cm, per approved rule interpreting «قياس» as length): 50 ×23 · 40 ×9 · 45 ×4 · 30 ×2 · 35 ×2 · 60 ×1
- Price (IQD): 15,000 ×21 · 20,000 ×8 · 10,000 ×7 · 12,000 ×2 · 25,000 ×2 · 35,000 ×1

## Normalizations applied (documented, not silent)

- Prices stated without «ألف» (e.g. «ب٢٥», «ب١٥») are read as thousands of IQD, consistent with the explicit «الف» captions.
- Caption typos preserved in `caption_raw`; interpreted values in `length_cm`/`price_iqd`: «الغ»→«الف» (MJ-CAT-010, MJ-CAT-024), «قيلس»→«قياس» (MJ-CAT-016), «سعره.» phrasing (MJ-CAT-001).
- No price/dimension was inferred from image appearance.

## Open items requiring owner confirmation (blocking publish)

1. **Units**: chat says «قياس» with no explicit unit; Phase 04 rules approve interpreting it as **length in centimeters** («الطول: XX سم»). Confirm.
2. **Price nature**: confirm the supplied prices are per-unit wholesale list prices and approved for public display (Phase 04 rule: exact prices, preliminary, negotiable by quantity, IQD).
3. **MJ-CAT-022/023** caption assignment in the 4:42 PM window.
4. **Spot-check MJ-CAT-020–025** in the WhatsApp app (owner README recommendation).
5. **Photo treatment for public use**: MJ-CAT-023 shows a seated person (privacy crop needed); several photos show workshop clutter/glass bases; MJ-CAT-002/003/004/021/032 are batch shots — fine for B2B, label honestly, do not imply per-set pricing.
6. **Naming for the regulated-goods filter**: product names must not contain hookah/tobacco terms rejected by `submit_quote_request` and `public-catalog.ts` (current site uses «بكار خشبي»).

## Artifacts

- `PRODUCT_CATALOG_REVIEW.csv` / `.json` — machine-readable dataset (this audit; identical values to the owner CSV).
- `contact-sheet.html` — interactive numbered sheet over the original files; owner's `review/contact_sheet.jpg` is the same 41 items pre-rendered.
- `extract_products.mjs`, `build_contact_sheet.mjs` — reproducible generators.
- `PRODUCT_MATCHING_REPORT.md` — matching methodology and the 4:42 PM anomaly analysis.
- `FINAL_REVIEW_REPORT.md` — readiness summary and implementation proposal.

Nothing was imported into Supabase; the website and database are unchanged.
