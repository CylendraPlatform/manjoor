# MJ-V2-001 — Phased Implementation Plan

**Project:** MANJOOR | منجور  
**Task ID:** MJ-V2-001  
**Branch:** `feat/manjoor-v2-rfq-platform`

## Phases

1. **V2-A — Discovery & Architecture**
   - Audit repo, catalog, pricing exposure, cart, lead persistence, admin panel, notifications, and branches.
   - Produce `MJ-V2-001_DISCOVERY.md`, `MJ-V2-001_ARCHITECTURE.md`, `MJ-V2-001_IMPLEMENTATION_PLAN.md`.
2. **V2-B — Catalog & Pricing Separation**
   - Add `features.showPublicPrices` (`VITE_SHOW_PUBLIC_PRICES`, default `false`) in `src/config/features.ts`.
   - Extract `priceIqd` from `src/content/wholesale-catalog.ts` into `src/content/internal-pricing.ts`.
   - Lazy-load admin routes in `src/App.tsx` so `internal-pricing.ts` is excluded from public JS bundles.
   - Update `CatalogPage.tsx`, `ProductPage.tsx`, `public-catalog.ts`, JSON-LD, and SEO copy to hide numeric prices and show «سعر الجملة يحدد حسب الكمية» / «اطلب عرض سعر من المعمل», removing price sort options and «متوفر فوراً» claims.
   - Update catalog & product tests + add bundle/source leak guard.
3. **V2-C — RFQ Cart & Checkout**
   - Remove `unitPriceIqd` display, line totals, and `estimatedSubtotalIqd` from `RequestQuotePage.tsx` and `QuoteButton.tsx`.
   - Show RFQ summary: model count (`عدد الموديلات`), total pieces (`مجموع القطع`), per-model specs (`lengthCm`, `id`), and quantity controls.
   - Simplify customer form (`ContactFields.tsx` & `leads.ts`): Name, Iraqi WhatsApp number, Governorate, optional details, and mandatory consent checkbox.
   - Display V2 pre-submission confirmation text («إرسال الطلب مجاني وما يلزمك بالشراء...»).
   - Update primary CTA to «إرسال طلب عرض سعر» and implement the V2 success view («وصلنا طلبك بنجاح 🌹», order number, WhatsApp follow-up copy, return to catalog).
   - Add `rfq_form_start` and privacy-safe conversion events.
4. **V2-D — Order Persistence & Admin**
   - Author additive SQL migration `supabase/migrations/20261222000100_manjoor_v2_rfq_workflow.sql` (`MJ-RFQ-000001` sequence, item specs snapshot, consent fields, negotiation/deposit columns, `rfq_status_history`, RLS, and `IN_PRODUCTION` trigger).
   - Update `src/lib/leads.ts` to submit item specs snapshot + consent and handle `MJ-RFQ-XXXXXX` references.
   - Add `supabase/functions/notify-rfq/index.ts` for safe non-blocking admin notifications.
   - Upgrade `src/lib/staff-leads.ts` and `src/pages/admin/Leads.tsx` with V2 order list, detail view, internal reference prices, and status history.
5. **V2-E — Deposit & Workflow Controls**
   - Implement V2 10-stage status machine in `src/lib/lead-status.ts`.
   - Add negotiation & deposit form in `AdminLeads.tsx`: negotiated price, agreed deposit amount, manual deposit verification checkbox + timestamp, auto-calculated remaining balance, agreed delivery date, and agreed delivery/cancellation terms (no auto non-refundable text).
   - Enforce `IN_PRODUCTION` guard in UI, domain logic, and DB trigger.
6. **V2-F — QA, Acceptance & Review**
   - Run all 16 acceptance scenarios via automated Vitest unit/integration tests + P0 smoke tests + TypeScript + ESLint + production build + bundle inspection (confirming zero public price leakage) + mobile/RTL viewport verification.
   - Produce `MJ-V2-001_TEST_REPORT.md` and `MJ-V2-001_RELEASE_READINESS.md`.
