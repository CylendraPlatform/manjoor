-- MJ-V2-009 — Manual WhatsApp forwarding to الأسطة عدي.
-- Protected, admin-editable workshop contact. Additive only: no existing table
-- or row is changed. The WhatsApp number is NOT seeded; an admin enters it
-- from the leads panel.
--
-- Rollback (no customer data lives here):
--   DROP TABLE IF EXISTS public.workshop_contacts;
--   DROP FUNCTION IF EXISTS public.workshop_contacts_stamp();

CREATE TABLE IF NOT EXISTS public.workshop_contacts (
  key        TEXT PRIMARY KEY CHECK (key ~ '^[a-z_]{3,40}$'),
  label      TEXT NOT NULL,
  whatsapp   TEXT CHECK (whatsapp IS NULL OR whatsapp ~ '^9647[0-9]{9}$'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID
);

ALTER TABLE public.workshop_contacts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.workshop_contacts FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON public.workshop_contacts TO authenticated;

DROP POLICY IF EXISTS "admin read workshop contacts" ON public.workshop_contacts;
CREATE POLICY "admin read workshop contacts" ON public.workshop_contacts
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "admin update workshop contacts" ON public.workshop_contacts;
CREATE POLICY "admin update workshop contacts" ON public.workshop_contacts
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

-- Who changed the number and when, set server-side.
CREATE OR REPLACE FUNCTION public.workshop_contacts_stamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS workshop_contacts_stamp ON public.workshop_contacts;
CREATE TRIGGER workshop_contacts_stamp
  BEFORE INSERT OR UPDATE ON public.workshop_contacts
  FOR EACH ROW EXECUTE FUNCTION public.workshop_contacts_stamp();

INSERT INTO public.workshop_contacts (key, label, whatsapp)
VALUES ('workshop_master', 'الأسطة عدي', NULL)
ON CONFLICT (key) DO NOTHING;
