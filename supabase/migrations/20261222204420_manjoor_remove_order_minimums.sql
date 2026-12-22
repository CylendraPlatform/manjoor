-- MANJOOR — remove wholesale order minimums.
-- Owner decision 2026-12-22: "اجعل الاوردر بدون حدود دنيا يعني ممكن ان يطلب قطعة
-- واحدة ... لنغير هذا ونلغي الشروط".
--
-- Previously 5 pieces per model and 20 pieces per quote request. Setting both
-- to 1 keeps submit_quote_request's existing checks (quantity must be a
-- positive integer), so a single piece of a single model is accepted.
-- The policy table and RPC logic are unchanged; minimums can be restored by
-- updating this row.
--
-- Backup of the previous row: backup_pre_v2_20261222.wholesale_policy_pre_no_minimums
-- Rollback:
--   UPDATE public.wholesale_policy SET min_quantity_per_model = 5,
--          min_total_quantity = 20, updated_at = now() WHERE id = 1;

UPDATE public.wholesale_policy
   SET min_quantity_per_model = 1,
       min_total_quantity = 1,
       updated_at = now()
 WHERE id = 1;
