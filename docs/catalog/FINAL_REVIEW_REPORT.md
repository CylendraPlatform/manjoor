# MANJOOR — Final review report: 41-product catalog readiness (Phase 04, Stage A)

Date: 2026-11-30 · Decision point: owner approval required before any import or website change.

## 1. Readiness summary

| Group | Products | State |
|---|---|---|
| Ready for approval | MJ-CAT-001…021, MJ-CAT-024…041 (39) | Image + caption strictly alternating; order-mapped; independently reproduced by the owner CSV |
| Conditional | MJ-CAT-022, MJ-CAT-023 | 4:42 PM anomaly — pairing has a documented alternative (see PRODUCT_MATCHING_REPORT.md §3) |
| Excluded | 2 files | `613619e9 (1)`, `4f638015 (1)` — byte-identical re-downloads, not products |
| Missing data | none | All 41 rows have photo, length, price, source reference, status |

The complete, inspectable dataset is in `PRODUCT_CATALOG_REVIEW.csv` / `.json`, with visual proof in `contact-sheet.html` and `incoming-products/review/contact_sheet.jpg`.

## 2. What the owner must confirm before publishing

1. **Unit** — «قياس» has no explicit unit in the chat. Phase 04 rules approve **length in centimeters** («الطول: XX سم»). Confirm this is correct for all rows.
2. **Price basis** — confirm prices are per-piece wholesale list prices, preliminary and negotiable by quantity, and approved for public display in IQD with the disclaimer «الأسعار أولية وقابلة للتفاوض حسب الكميات المطلوبة.».
3. **MJ-CAT-022/023** — confirm which caption belongs to which photo in the WhatsApp app.
4. **Spot-check MJ-CAT-020–025** — recommended by the owner README; cheap insurance for the whole order-based method.
5. **Photo treatment** — MJ-CAT-023 contains a seated person (crop before public use); several photos show workshop clutter or glass bases; MJ-CAT-002/003/004/021/032 are batch shots (label honestly; do not imply per-set pricing).
6. **Product naming** — public names must pass the regulated-goods filter (no hookah/tobacco terms). Working name: «بكار خشبي — MJ-CAT-0NN» (temporary, as on the current site).

## 3. Suggested catalog architecture (proposal — Stage B)

**Data (no schema change required).** The existing `public.products` table already holds every needed field. After approval, insert 41 rows (admin SQL, reviewed, applied to project `ovkhxhuucxisevuvmuoz` — never the Dukany DB):

- `name`: «بكار خشبي — MJ-CAT-0NN» · `slug`: `mj-cat-0nn`
- `price`: exact supplied IQD value · `price_public`: true
- `dimensions`: «الطول: NN سم» (length only — no invented attributes)
- `images`: processed copies in `public/products/` (crop/resize/contrast only, per `STEM_SELECTION.md` precedent; originals stay in the gitignored intake)
- `public_approved`: true only per-row after owner sign-off · `moq`: null (no minimum confirmed) · `stock`: null (no inventory claims)
- Category: one «بكارات خشبية» category, or keep the existing single-category structure.

**Request cart (reuses what already exists).**
- `quote-store.ts` is a persisted multi-item cart (productId, quantity, add/set/remove/clear) — the wholesale request cart.
- `submit_quote_request` RPC already accepts `items[]`, validates each product (`public_approved AND is_active`), rejects regulated names, enforces rate limit + 24 h duplicate protection, returns a real reference `MJ-YYMMDD-XXXXXX`, and writes `lead_items` with product name + quantity. **No RPC or table change is needed.**
- Estimated subtotal = Σ(price × qty), computed client-side from the approved catalog, always shown with «المجموع التقديري — السعر النهائي يُحدد بعد مراجعة الطلب والكمية.»
- WhatsApp follow-up: existing `buildWhatsAppUrl({ referenceNumber })` → configured number `9647871857930`, message includes the returned reference; nothing is auto-sent.

**UI (extends current pages, no redesign).**
- `CatalogPage`: replace the 8-item static stems list with the 41-product DB catalog; add length filter and price/length sorts inside `filterCatalog` (search by model ID already possible via `slug`/`name`).
- `ProductCard` / `ProductPage`: photo, model ID, «الطول: NN سم», price in IQD + disclaimer, accessible quantity stepper, «أضف إلى طلب الجملة», WhatsApp inquiry.
- `RequestQuotePage`: keep the existing validated contact form + submission guard; add subtotal column, IQD formatting (Arabic numerals, `د.ع`), disclaimer, and post-submit WhatsApp follow-up CTA.
- Admin: existing `/admin/products` + `/admin/leads` cover management; lead items already visible per lead.

**Gates preserved:** `VITE_ENABLE_PUBLIC_SALES` stays `false` (no checkout); publishing is data-level (`public_approved`) plus the regulated-name filters already enforced in both the RPC and `public-catalog.ts`. No Git–Netlify auto-deploy; manual `dist/` upload remains.

## 4. Risks

| Risk | Mitigation |
|---|---|
| Order-based photo↔caption mapping could still hide a swap outside the anomaly | Two independent derivations agree; owner spot-check of 020–025; contact sheet for full visual pass |
| Unit/price-basis assumptions wrong | Explicit owner confirmations (§2.1–2.2) before any import |
| Regulated-product naming | Name filter + RPC rejection already in place; keep «بكار خشبي» naming |
| Raw photo quality/privacy | Processing pipeline + crop of MJ-CAT-023; batch photos labeled honestly |
| Scope creep into checkout/payments | Out of scope by design; submission stores an inquiry only |

## 5. Next step

Owner reviews `contact-sheet.html` (or `review/contact_sheet.jpg`) + `PRODUCT_CATALOG_REVIEW.csv`, answers the six confirmations in §2, then approves Stage B (DB insert + catalog/cart implementation). Nothing has been imported or published.
