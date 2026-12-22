-- MANJOOR V2 — post-apply hardening (Supabase security advisor findings).
-- Trigger functions are never called directly; pin search_path and remove API EXECUTE.
ALTER FUNCTION public.enforce_rfq_production_deposit_guard() SET search_path = public, pg_temp;
REVOKE ALL ON FUNCTION public.log_rfq_status_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_rfq_production_deposit_guard() FROM PUBLIC, anon, authenticated;
