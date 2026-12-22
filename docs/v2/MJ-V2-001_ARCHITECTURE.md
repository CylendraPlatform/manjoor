# MJ-V2-001 — Architecture & Design (V2-A)

**Project:** MANJOOR | منجور  
**Task ID:** MJ-V2-001  
**Date:** 2026-12-22

---

## 1. Architectural Principles

1. **Zero Public Price Leakage:** Numeric prices (`priceIqd`) are removed from `src/content/wholesale-catalog.ts` (`WholesaleModel`) and moved to `src/content/internal-pricing.ts`.
   - `App.tsx` lazy-loads all `/admin/*` pages via `React.lazy`, ensuring Vite/Rollup places `internal-pricing.ts` exclusively in an admin-only chunk that is never downloaded on public routes.
   - `src/lib/public-catalog.ts` and `ProductPage.tsx` (including JSON-LD `Product` schema) suppress numeric prices whenever `features.showPublicPrices` is `false` (default).
   - **Reversibility:** All 47 prices remain intact in `docs/catalog/PRODUCT_CATALOG_REVIEW.json` and `src/content/internal-pricing.ts`. Setting `VITE_SHOW_PUBLIC_PRICES=true` (and restoring `price_public` in DB if applicable) re-enables price display without rebuilding the catalog dataset.
2. **Additive, Non-Destructive Database Evolution:**
   - Production DB (`ovkhxhuucxisevuvmuoz`) is **not** modified during local V2 development.
   - Additive migration `supabase/migrations/20261222000100_manjoor_v2_rfq_workflow.sql` defines:
     - `public.rfq_order_seq` for `MJ-RFQ-000001` references.
     - Extended `public.leads` columns: `agreed_price_iqd`, `deposit_amount_iqd`, `deposit_verified`, `deposit_verified_at`, `deposit_verified_by`, `agreed_delivery_date`, `agreed_terms`, `consent_given`, `consent_at`.
     - Extended `public.lead_items` columns: `model_code`, `length_cm`, `specs_snapshot`.
     - `public.rfq_status_history` audit table (`lead_id`, `from_status`, `to_status`, `changed_by`, `changed_at`, `note`).
     - Trigger `enforce_rfq_production_deposit_guard` preventing `IN_PRODUCTION` unless `deposit_verified = true` and `deposit_amount_iqd > 0` and prior status was `CONFIRMED` (or transitioning through `CONFIRMED`).
     - Updated `submit_quote_request` RPC generating `MJ-RFQ-000001`, storing item snapshots, and validating consent.
3. **10-Stage RFQ & Production Lifecycle (`src/lib/lead-status.ts`):**
   - `NEW` (طلب جديد) → `CONTACTED` (تم التواصل) → `QUOTED` (تم تقديم السعر) → `NEGOTIATING` (جاري التفاوض) → `AWAITING_DEPOSIT` (بانتظار العربون) → `CONFIRMED` (تم تأكيد الاتفاق واستلام العربون) → `IN_PRODUCTION` (قيد التصنيع) → `READY` (جاهز للتسليم) → `COMPLETED` (مكتمل) | `CANCELLED` (ملغي).
   - Backward-compatible mapping for any legacy lowercase statuses (`new`, `contacted`, `qualified`, `quoted`, `won`, `lost`).
   - Hard guard in `canTransition()` + `canEnterProduction()` + DB trigger: `IN_PRODUCTION` is blocked unless `depositVerified === true` and `depositAmountIqd > 0`.
4. **Local Testability Without Touching Production:**
   - Primary persistence uses Supabase `submit_quote_request` RPC and `public.leads` / `public.lead_items`.
   - For local/offline/acceptance testing when the V2 migration is not yet applied to `ovkhxhuucxisevuvmuoz`, a gated local-test fallback (`VITE_V2_LOCAL_TEST_STORE=true`, default `false`) or Vitest mock/integration tests allow end-to-end verification of `MJ-RFQ-000001`, admin negotiation, deposit verification, and production guards without mutating production data.
5. **Non-Blocking Notifications:**
   - `supabase/functions/notify-rfq/index.ts` formats a privacy-safe admin notification (order number `MJ-RFQ-XXXXXX`, model count, total pieces, governorate — no customer phone/name in logs). Notification failure is caught and never rolls back or loses a saved order.
