# MJ-V2-001 — Release Readiness & Rollback Plan (V2-F)

**Project:** MANJOOR | منجور  
**Task ID:** MJ-V2-001  
**Branch:** `feat/manjoor-v2-rfq-platform`  
**Deployment Status:** NOT AUTHORIZED (local verification complete; `main` and live site untouched)

---

## 1. Readiness Summary

- **Frontend V2 (Catalog, RFQ Cart, Checkout, Admin V2 Panel):** Ready for local review (`npm run dev` / `npm run preview`).
- **Database Migration (`supabase/migrations/20261222000100_manjoor_v2_rfq_workflow.sql`):** Authored and statically verified; **NOT applied** to `ovkhxhuucxisevuvmuoz` per non-negotiable guardrail #4.
- **Notification Edge Function (`supabase/functions/notify-rfq/index.ts`):** Authored and wired non-blockingly; requires `supabase functions deploy notify-rfq` and `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` secrets when approved.
- **Public Price Protection:** Verified that `dist/assets/*.js` contains zero internal pricing data; all 47 reference prices are stored server-side in `public.internal_model_prices` under Admin-only RLS (never shipped in static JS assets).

---

## 2. Pre-Production Approval Checklist

1. Review and approve `feat/manjoor-v2-rfq-platform` PR before merging to `main`.
2. Explicitly approve and apply `supabase/migrations/20261222000100_manjoor_v2_rfq_workflow.sql` on the isolated MANJOOR Supabase project `ovkhxhuucxisevuvmuoz` (never Dukany).
3. Test live RLS from `anon` and `admin` sessions on `ovkhxhuucxisevuvmuoz` (verify `leads`, `lead_items`, `rfq_status_history`, and `trg_enforce_rfq_production_deposit_guard`).
4. Deploy `notify-rfq` Edge Function if Telegram admin alerts are desired.
5. Keep `VITE_ENABLE_PUBLIC_SALES=false` and `VITE_SHOW_PUBLIC_PRICES=false` in production `.env`.

---

## 3. Rollback Plan

- **UI Pricing Reversal (without rebuilding catalog):** Set `VITE_SHOW_PUBLIC_PRICES=true` in `.env` (all 47 prices remain intact in `src/content/internal-pricing.ts` and `docs/catalog/PRODUCT_CATALOG_REVIEW.json`).
- **Full Branch Rollback:** Keep `main` (`07d1005`) / `manjoor.store` untouched or revert the merge commit on `main`.
- **Database Rollback:** Migration `20261222000100_manjoor_v2_rfq_workflow.sql` is purely additive (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, `CREATE SEQUENCE IF NOT EXISTS`); legacy statuses remain valid in `leads_status_check`.
