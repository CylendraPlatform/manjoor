# MJ-V2-001 — Test & Verification Report (V2-F)

**Project:** MANJOOR | منجور  
**Task ID:** MJ-V2-001  
**Branch:** `feat/manjoor-v2-rfq-platform`  
**Date:** 2026-12-22

---

## 1. Automated Verification Gates

| Command | Result | Scope / Notes |
|---|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | **PASS — 0 errors** | Full TypeScript strict check |
| `npm run lint` | **PASS — 0 errors, 0 warnings** | ESLint across all workspace files |
| `npm run test:p0` | **PASS — 7/7** | Env safety, public commerce lockdown, atomic stock RPC, leads RLS/RPC lockdown, wholesale policy & item cap sync |
| `npm test` (`vitest run`) | **PASS — 31 files / 187 tests** | Unit + React Testing Library integration tests |
| `npm run build` (`vite build`) | **PASS — 3521 modules** | Code-split production bundle; `Leads-*.js` isolated (15.83 kB), `index-*.js` contains 0 references to `INTERNAL_MODEL_PRICES_IQD` |

---

## 2. Acceptance Scenarios Coverage (§17)

| # | Scenario | Verification |
|---|---|---|
| 1–3 | Single/multiple models, independent quantities, cart edit/remove | `src/lib/quote-store.test.ts`, `src/lib/wholesale-cart.test.ts`, `src/pages/marketing/RequestQuotePage.test.tsx`, `src/components/marketing/MarketingShell.test.tsx` |
| 4 | Invalid Iraqi WhatsApp rejected | `src/lib/phone.test.ts`, `src/lib/leads.test.ts` |
| 5 | Double-click / duplicate submit prevented | `src/lib/submission-guard.test.ts`, `RequestQuotePage.tsx` (`status === "sending"` + `claimSubmission`) |
| 6 | Connection drop during submit | `src/pages/marketing/RequestQuotePage.test.tsx` (error alert shown, success view not shown) |
| 7 | Admin notification fails after order saved | `src/test/v2-acceptance.test.ts` (`notifyRfqAdminSafe` swallows notification error; saved reference returned) |
| 8–11 | Admin opens order, negotiates, closes `CANCELLED`, or confirms deposit → `IN_PRODUCTION` blocked without verified deposit | `src/lib/lead-status.test.ts`, `src/pages/admin/Leads.test.tsx`, DB trigger `trg_enforce_rfq_production_deposit_guard` |
| 12 & 14 | Unauthorized visitor / public JS bundle cannot read orders or internal prices | `scripts/p0-smoke.mjs`, `src/test/v2-acceptance.test.ts`, `dist/assets/index-*.js` chunk inspection |
| 13 | All 47 `MJ-CAT-001`..`MJ-CAT-047` IDs & authentic photos intact | `src/content/wholesale-catalog.test.ts`, `src/content/product-gallery.test.ts` |
| 15 | Arabic RTL & mobile navigation | `index.html` (`dir="rtl"`), `MarketingBottomNav.test.tsx`, responsive Tailwind classes |
| 16 | Reversibility via `VITE_SHOW_PUBLIC_PRICES` + intact `internal-pricing.ts` & `PRODUCT_CATALOG_REVIEW.json` | `src/config/features.ts`, `src/content/internal-pricing.ts` |

---

## 3. Not Executed in This Environment
- Live Playwright/device-browser visual clickthrough against a running Supabase instance with `20261222000100_manjoor_v2_rfq_workflow.sql` applied (blocked by no-production-migration rule until explicit approval).
