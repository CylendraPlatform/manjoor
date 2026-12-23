-- MJ-V2-009 review hardening (independent review M4/M5). Applied to production as 20261223065012.
-- 1) Admins may only change the WhatsApp number (key/label stay fixed; timestamps are trigger-stamped).
-- 2) Pin pg_temp in the trigger function's search_path and remove its public EXECUTE.
--
-- Rollback:
--   GRANT UPDATE ON public.workshop_contacts TO authenticated;
--   ALTER FUNCTION public.workshop_contacts_stamp() SET search_path = public;

REVOKE UPDATE ON public.workshop_contacts FROM authenticated;
GRANT UPDATE (whatsapp) ON public.workshop_contacts TO authenticated;

ALTER FUNCTION public.workshop_contacts_stamp() SET search_path = public, pg_temp;
REVOKE EXECUTE ON FUNCTION public.workshop_contacts_stamp() FROM PUBLIC, anon, authenticated;
