# MANJOOR — Product matching report (Phase 04, Stage A)

How each of the 41 catalog rows was matched to its WhatsApp evidence, and where the evidence is weak.

## 1. Evidence structure

`incoming-products/chat.md` (identical to `review/chat_original.md`) is an ordered event stream from one sender, 4:30–4:47 PM:

- 41 × `[Forwarded] [Image]` events (the export replaces media with placeholders — no per-image identifiers).
- 41 × caption events in Arabic, each of the form «قياس NN ب NN [الف]» (measurement + price).
- Pattern is strictly **image → caption** for the whole conversation except one window at 4:42 PM (§3).

`incoming-products.zip` preserves the original archive; every image's MD5 matches the working copy, so the files under `incoming-products/` are authentic.

## 2. File ↔ chat-slot mapping

The photographs were downloaded sequentially (filesystem mtimes 08:21:10 → 08:26:01, one session, ~6–7 s apart). Two files were downloaded twice and carry a browser-style ` (1)` suffix; they are byte-identical to their originals:

| Duplicate file | Identical to | MD5 |
|---|---|---|
| `613619e9-0165-4f2a-be1a-2d67547f97af (1).jfif` | `613619e9-… .jfif` | `3ecc70db…` |
| `4f638015-a5f9-4e7b-92c0-bbf9405bd75f (1).jfif` | `4f638015-… .jfif` | `2bba3278…` |

Rejecting the alternative reading: if the duplicate pairs were *re-sent chat photos*, the chat's 41 image events would map to at most 39 distinct photos, leaving 2 unique files unmatched — but exactly 41 unique files exist. So the pairs are re-download artifacts, and after removing them the remaining 41 files map 1:1 onto the 41 chat image slots **in download order**.

This order-based mapping is provisional evidence (the export carries no media IDs), but it is corroborated by an independent derivation: the owner's `review/catalog_review.csv` — prepared from the ZIP's own timestamps — agrees with this mapping on all 41 rows, including photo file, measurement, price, and raw caption text.

## 3. The 4:42 PM anomaly (MJ-CAT-022 / MJ-CAT-023)

Event sequence around the break (times as exported, minute resolution):

```
4:41 PM [Image]            → slot 21
4:41 PM قياس ٤٠ ب١٢ الف     → caption A
4:42 PM قياس ٤٠ ب١٠ الف     → caption B   ← second caption in a row
4:42 PM [Image]            → slot 22
4:42 PM [Image]            → slot 23      ← two images in a row
4:42 PM قياس ٤٠ ب١٥         → caption C
4:42 PM [Image]            → slot 24
4:42 PM قياس ٤٠ ب١٠ الغ     → caption D («الغ» = typo of «الف»)
```

**Primary reading (used in the dataset):** slot 21→A, slot 22→B, slot 23→C, slot 24→D. Every image keeps a 1:1 caption; caption B simply precedes its image.

**Alternative reading:** slot 22 and slot 23 share caption C («قياس ٤٠ ب١٥» — one product photographed twice), and caption B belongs to an image not present in the export. Under this reading MJ-CAT-022 would become 40 cm / 15,000 IQD and the «قياس ٤٠ ب١٠ الف» line would be unmatched.

**Evidence for the primary reading:** MJ-CAT-022 and MJ-CAT-023 are visibly different products (022: plain turned stem on a glass base; 023: tall stem with blue/white beaded decoration, seated person at frame edge). Two distinct products support two distinct captions.

**Owner resolution (2026-11-30):** the owner provided a screenshot of the original WhatsApp conversation confirming the primary reading — **MJ-CAT-022: plain turned bakara, 40 cm, 10,000 IQD; MJ-CAT-023: blue-beaded bakara, 40 cm, 15,000 IQD** (per-piece preliminary B2B prices). Both records are now `VERIFIED` with source references preserved. For MJ-CAT-023 the incidental person in the background must be cropped out before public use (done in `public/products/`, see STAGE_B2 report).

## 4. Caption parsing rules

- Arabic-Indic numerals converted to Western (`٥٠` → 50).
- First number = length (cm per approved Phase 04 rule); second number × 1000 = price in IQD.
- «الف» (thousand) may be omitted («ب٢٥» → 25,000); typos documented per row in the CSV/JSON notes; raw text preserved untouched in `caption_raw`.
- Sanity: length values ∈ {30,35,40,45,50,60}; prices ∈ {10,000 … 35,000}; no length/price pair contradicts the length→price ordering (60 cm is the most expensive at 35,000; 30–35 cm the cheapest at 10,000; same-length variants differ by turning detail, which the photos corroborate).

## 5. Residual risk statement

- Slots 1–41: **all 41 rows are now `VERIFIED`.** Slots 22–23 were confirmed by the owner on 2026-11-30 against the original WhatsApp conversation (see PRODUCT_MATCHING_REPORT.md §3); every other row carries one caption per image in strict alternation under the order-based mapping, independently reproduced by the owner CSV.
- No `MISSING_DATA`. Two duplicate download files remain excluded from the catalog.
