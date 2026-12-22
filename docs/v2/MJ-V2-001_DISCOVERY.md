# MJ-V2-001 — Discovery & Audit Report (V2-A)

**Project:** MANJOOR | منجور  
**Task ID:** MJ-V2-001  
**Date:** 2026-12-22  
**Repository:** `CylendraPlatform/manjoor`  
**Base Branch Inspected:** `feat/manjoor-meta-pixel-consent` (`8277abe`, ahead of `main` `07d1005`)  
**Working Branch:** `feat/manjoor-v2-rfq-platform`  
**Deployment:** NOT AUTHORIZED (local verification only)

---

## 1. Executive Summary

MANJOOR already has a solid B2B quotation foundation built in Phases 01–09 (React 18 + Vite 5 + TypeScript + Tailwind + shadcn/ui + Zustand + TanStack Query + Supabase). However, the current public experience still behaves like a **fixed-price / preliminary-price wholesale storefront** in several critical places:
1. All 47 verified model prices (`priceIqd`) are hardcoded in the public client bundle (`src/content/wholesale-catalog.ts`) and rendered on product cards, product detail pages, quote cart lines, estimated subtotals, and Schema.org JSON-LD.
2. The quote cart (`RequestQuotePage.tsx`) computes and displays estimated line totals and an estimated grand total (`estimatedSubtotalLine`).
3. The customer form (`ContactFields.tsx`) lacks the explicit WhatsApp follow-up consent checkbox and the required V2 pre-submission confirmation banner («إرسال الطلب مجاني وما يلزمك بالشراء...»).
4. The order/lead reference format is `MJ-YYMMDD-XXXXXX` rather than `MJ-RFQ-000001`, and `lead_items` stores only `(product_id, product_name, quantity)` without a snapshot of model code/length specs at order time.
5. The admin panel (`AdminLeads.tsx` + `lead-status.ts`) uses generic CRM statuses (`new`, `contacted`, `qualified`, `quoted`, `won`, `lost`, `spam`, `invalid`) and lacks V2 B2B negotiation, deposit verification, remaining balance, agreed terms, status audit history, and the hard guard blocking `IN_PRODUCTION` before deposit confirmation.

---

## 2. Detailed Current-State Audit

| Area | Current Implementation | Gap / Risk vs V2 Requirements | Action (Reuse vs Develop) |
|---|---|---|---|
| **Product Catalog & IDs** | 47 verified models (`MJ-CAT-001`..`MJ-CAT-047`) in `src/content/wholesale-catalog.ts`, generated from `docs/catalog/PRODUCT_CATALOG_REVIEW.json` | Contains `priceIqd` directly in public TypeScript module; `CatalogPage.tsx` has `price-asc` / `price-desc` sort | **Reuse** all 47 IDs, UUIDs, slugs, titles, `lengthCm`, images. **Refactor** to remove `priceIqd` from public `WHOLESALE_MODELS` |
| **Product Images** | `public/products/mj-cat-XXX.jpg` & `.webp` mapped via `src/content/product-gallery.ts` & `product-images.ts` | None — authentic workshop photos | **Reuse** untouched |
| **Price Storage & Exposure** | `priceIqd` in `wholesale-catalog.ts`; `price` + `pricePublic` in `public-catalog.ts` (`public.products`); `offers.price` in JSON-LD (`ProductPage.tsx`) | Public JS bundle ships all 47 prices; JSON-LD & UI expose numeric prices | **Develop** separation: move reference prices to admin-only `src/content/internal-pricing.ts` (lazy-loaded in admin chunk only) + gate DB price display behind `VITE_SHOW_PUBLIC_PRICES=false` |
| **Quote Cart** | `useQuoteStore` (`src/lib/quote-store.ts`), `QuoteButton.tsx`, `wholesale-cart.ts`, `RequestQuotePage.tsx` | Stores `unitPriceIqd`, displays estimated line/grand totals; CTA says «أرسل طلب العرض» | **Reuse** Zustand store + wholesale minimums/limits. **Modify** to strip public price/total display, show model count + total pieces + model specs, and update CTA to «إرسال طلب عرض سعر» |
| **Customer Form** | `ContactFields.tsx` + `src/lib/leads.ts` (`iraqiPhoneSchema`, `toIraqiE164`, `IRAQI_GOVERNORATES`) | Missing explicit WhatsApp consent checkbox; missing V2 pre-submit confirmation notice; extra optional fields (`businessName`, `city`, `preferredContact`) | **Reuse** Iraqi phone validation (`07XXXXXXXXX`, `+9647XXXXXXXXX`, `009647XXXXXXXXX`) & governorate list. **Develop** simplified core fields + mandatory consent checkbox + V2 pre-submit notice |
| **Order Persistence** | `submit_quote_request` RPC in `supabase/migrations/20261119200000_manjoor_public_leads.sql` inserts into `public.leads` & `public.lead_items`; `submission-guard.ts` prevents double-submit | Generates `MJ-YYMMDD-XXXXXX` instead of `MJ-RFQ-000001`; no spec snapshot in `lead_items`; no consent flag | **Reuse** `submit_quote_request` RPC pattern, rate-limit (5/hr), duplicate hash check, `submission-guard.ts`. **Develop** additive V2 migration for `MJ-RFQ-000001` sequence, spec snapshot, consent, and resilient error handling |
| **Success State** | Inline `<p role="status">تم الحفظ. المرجع: ...</p>` in `RequestQuotePage.tsx` | Does not match exact V2 Arabic success copy & dedicated view | **Develop** exact V2 success view («وصلنا طلبك بنجاح 🌹», order number, WhatsApp follow-up message, return-to-catalog button) |
| **Admin & Auth** | Supabase Auth + `profiles.role = 'admin'` (`AdminLayout.tsx`, `Login.tsx`); `AdminLeads.tsx` + `staff-leads.ts` | Missing V2 10-stage workflow, negotiated price, deposit amount, deposit verification, remaining balance, delivery date/terms, status history, and `IN_PRODUCTION` deposit guard | **Reuse** Auth/AdminLayout. **Develop** V2 RFQ Admin panel, internal reference price lookup, deposit/negotiation controls, and workflow guard |
| **Notifications** | `supabase/functions/notify-order/index.ts` (Telegram bot webhook for legacy `orders` table) | Expects legacy `orders` schema (`order_number`, `total`); not wired to `leads` RFQ | **Develop** safe `notify-rfq` Edge Function / client-safe non-blocking hook summary (order ref, model count, total pieces, governorate — no PII in public logs); failure never blocks/loses saved order |
| **Analytics** | `src/lib/analytics.ts` + `src/lib/meta-pixel.ts` (consent-gated, no PII) | Missing explicit `rfq_form_start` and V2 admin funnel events (`rfq_contacted`, `rfq_quoted`, `rfq_deposit_confirmed`, `rfq_completed`) | **Reuse** consent-gated pipeline. **Extend** with V2 privacy-safe conversion events |
| **Branches & PRs** | `main` (`07d1005`), `feat/manjoor-meta-pixel-consent` (`8277abe`) + 17 older feature branches | `feat/manjoor-meta-pixel-consent` has Phase 08/09 (47 products) & Meta Pixel consent not yet on `main` | Branched `feat/manjoor-v2-rfq-platform` from `feat/manjoor-meta-pixel-consent` so all 47 products & pixel consent are preserved |
