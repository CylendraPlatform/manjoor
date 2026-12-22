-- MANJOOR V2 — B2B Quotation & Made-to-Order Workflow Migration.
-- Additive only. Do NOT apply to production without explicit approval.
-- Target: isolated MANJOOR project (ovkhxhuucxisevuvmuoz), never Dukany.

CREATE SEQUENCE IF NOT EXISTS public.rfq_order_seq START 1;

-- 1) Protect public.products.price from both anonymous and non-admin authenticated PostgREST reads.
REVOKE SELECT ON TABLE public.products FROM anon, authenticated;
GRANT SELECT (
  id, name, slug, description, images, category_id,
  is_active, public_approved, price_public, stock,
  material, dimensions, finishes, moq, lead_time, created_at
) ON TABLE public.products TO anon, authenticated;

-- 1b) Admin-only full product rows (incl. price) for the admin screens.
-- Admins authenticate as `authenticated`, which no longer has SELECT on products.price.
-- The view runs with its owner's rights and returns rows only to profiles.role = 'admin'.
CREATE OR REPLACE VIEW public.admin_products AS
  SELECT p.*
  FROM public.products p
  WHERE EXISTS (SELECT 1 FROM public.profiles pr WHERE pr.id = auth.uid() AND pr.role = 'admin');

REVOKE ALL ON TABLE public.admin_products FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.admin_products TO authenticated;

-- 2) Admin-only internal reference pricing table (never readable by anon or non-admin).
CREATE TABLE IF NOT EXISTS public.internal_model_prices (
  model_code TEXT PRIMARY KEY,
  product_id UUID UNIQUE,
  reference_price_iqd INTEGER NOT NULL CHECK (reference_price_iqd > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.internal_model_prices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.internal_model_prices FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.internal_model_prices TO authenticated;

DROP POLICY IF EXISTS "admin read internal model prices" ON public.internal_model_prices;
CREATE POLICY "admin read internal model prices" ON public.internal_model_prices
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "admin write internal model prices" ON public.internal_model_prices;
CREATE POLICY "admin write internal model prices" ON public.internal_model_prices
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

INSERT INTO public.internal_model_prices (model_code, product_id, reference_price_iqd) VALUES
  ('MJ-CAT-001', '2cff2ae6-3e91-49db-a68f-98a9b73e4097', 15000),
  ('MJ-CAT-002', 'c09cc28f-b0e2-47b6-b17d-db4d1216b705', 35000),
  ('MJ-CAT-003', '3e5f7b3c-4366-4ce6-843e-6c39f106b6a3', 25000),
  ('MJ-CAT-004', 'a18d0faa-6840-4917-b1da-3d4e9c0fb42f', 25000),
  ('MJ-CAT-005', 'e3c47525-f36d-42f9-a868-41e0964d00c0', 20000),
  ('MJ-CAT-006', '3eb7cf05-bbcd-4d0f-bdb4-5b8126878339', 15000),
  ('MJ-CAT-007', '9fd5d538-26f7-4bb3-bf70-387d2287c845', 15000),
  ('MJ-CAT-008', '2c0c5b63-eb1d-40de-aaee-a06395640900', 15000),
  ('MJ-CAT-009', '6a763bba-a702-4294-abce-0730dee0356c', 20000),
  ('MJ-CAT-010', '6de6046e-9266-46ac-aa7d-72fa421d75d0', 10000),
  ('MJ-CAT-011', '7dd59047-fcca-4955-89de-b5ce5f1036c5', 20000),
  ('MJ-CAT-012', '136ba0c3-dce6-4aa4-b03f-f869051aff36', 20000),
  ('MJ-CAT-013', 'c69978cd-c332-481b-9402-6c23605186e8', 15000),
  ('MJ-CAT-014', '96865a7c-7f86-4133-bfd6-eab57beff577', 15000),
  ('MJ-CAT-015', '265c6e87-0699-4c2d-af5e-6c7460e2db68', 15000),
  ('MJ-CAT-016', 'f6f288b0-5f17-4d27-b6a0-726ef42e9739', 20000),
  ('MJ-CAT-017', '3f8b2da5-7247-49bd-946c-03dfa67d2e40', 15000),
  ('MJ-CAT-018', 'cf15b2ba-ea2b-434a-bb82-0b4273d808ca', 15000),
  ('MJ-CAT-019', 'bd63893e-2aa0-4023-bca5-907c235d23c0', 20000),
  ('MJ-CAT-020', 'aa87578a-6e9a-434f-aaae-641fb20be18b', 15000),
  ('MJ-CAT-021', 'f77fb73b-fe59-47d4-9ad0-c06e12906a51', 12000),
  ('MJ-CAT-022', 'b9e09ae8-57c1-4578-8915-46e622d7ede3', 10000),
  ('MJ-CAT-023', '38663819-d501-4d62-956d-3169649cce43', 15000),
  ('MJ-CAT-024', 'f7c60423-cfaa-4ca5-b596-1f3992191232', 10000),
  ('MJ-CAT-025', '9a03dd80-efea-45b2-88ca-84532888fc2a', 15000),
  ('MJ-CAT-026', '3c62d7ba-3d72-45c5-9968-7a849bdc29dc', 10000),
  ('MJ-CAT-027', 'cfad057a-79fa-46cf-8832-430288063f63', 10000),
  ('MJ-CAT-028', '0a0dc373-cf97-4f44-9525-f411811992f8', 15000),
  ('MJ-CAT-029', '2761ec84-1c8d-47c6-b824-082f79da7385', 15000),
  ('MJ-CAT-030', '80980723-42dd-4efa-9bee-39aebe0de4ec', 15000),
  ('MJ-CAT-031', '75af77f2-0aa2-4049-951d-d7b629144d45', 12000),
  ('MJ-CAT-032', '793c9284-dfdc-4227-9165-f24927562fd3', 20000),
  ('MJ-CAT-033', '051f3309-9adf-400b-af4a-3b79d796d7b4', 10000),
  ('MJ-CAT-034', 'f55906f1-3eac-4586-ac67-15526f47e2f0', 15000),
  ('MJ-CAT-035', '3674cf3f-a098-44e1-8bf8-50e02dfc7fef', 15000),
  ('MJ-CAT-036', 'c9b3b3e4-64a6-46d3-914a-dc20bd71c7c6', 20000),
  ('MJ-CAT-037', 'be2175ab-afec-4a1e-9d88-8a1b9f8db037', 10000),
  ('MJ-CAT-038', 'cc3a53c3-e0d6-48eb-bec9-2bcc2956d65b', 15000),
  ('MJ-CAT-039', '4ee028ad-91d7-42d5-993f-db49393a669d', 15000),
  ('MJ-CAT-040', '3c1ec753-64df-430c-bf10-e6dfb033e7a6', 15000),
  ('MJ-CAT-041', '9799e684-d0f8-4a9e-8483-8e702af68eb7', 15000),
  ('MJ-CAT-042', '064561a9-0c1c-4837-8131-460432301f5b', 20000),
  ('MJ-CAT-043', '6ecdcbab-2e8e-4a22-9f7a-71d41589f239', 25000),
  ('MJ-CAT-044', 'da5f20ae-0401-44ea-a445-214e9af8babc', 25000),
  ('MJ-CAT-045', '85af6947-0183-4658-bd07-ec3393836fe0', 20000),
  ('MJ-CAT-046', '2dd40a52-6c02-4ce6-b7e8-9faadaa37d11', 15000),
  ('MJ-CAT-047', '7fe329e5-29b8-41ad-86f7-208c63ad5311', 35000)
ON CONFLICT (model_code) DO NOTHING;

-- 3) Extend public.leads for V2 RFQ negotiation, deposit, consent, and 10-stage workflow.
ALTER TABLE public.leads
  DROP CONSTRAINT IF EXISTS leads_status_check;

ALTER TABLE public.leads
  ADD CONSTRAINT leads_status_check CHECK (
    status IN (
      'new','contacted','qualified','quoted','won','lost','spam','invalid',
      'NEW','CONTACTED','QUOTED','NEGOTIATING','AWAITING_DEPOSIT',
      'CONFIRMED','IN_PRODUCTION','READY','COMPLETED','CANCELLED'
    )
  );

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS consent_given BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS consent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS quoted_price_iqd INTEGER CHECK (quoted_price_iqd IS NULL OR quoted_price_iqd >= 0),
  ADD COLUMN IF NOT EXISTS agreed_price_iqd INTEGER CHECK (agreed_price_iqd IS NULL OR agreed_price_iqd >= 0),
  ADD COLUMN IF NOT EXISTS deposit_amount_iqd INTEGER CHECK (deposit_amount_iqd IS NULL OR deposit_amount_iqd >= 0),
  ADD COLUMN IF NOT EXISTS deposit_verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deposit_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deposit_verified_by UUID REFERENCES public.profiles(id),
  ADD COLUMN IF NOT EXISTS agreed_delivery_date DATE,
  ADD COLUMN IF NOT EXISTS agreed_terms TEXT;

-- 4) Extend public.lead_items to snapshot model code & specs at order time.
ALTER TABLE public.lead_items
  ADD COLUMN IF NOT EXISTS model_code TEXT,
  ADD COLUMN IF NOT EXISTS length_cm INTEGER,
  ADD COLUMN IF NOT EXISTS specs_snapshot JSONB;

-- 5) Tamper-proof status change audit log (admin SELECT only; written exclusively by trigger).
CREATE TABLE IF NOT EXISTS public.rfq_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by UUID REFERENCES public.profiles(id),
  changed_by_label TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS rfq_status_history_lead_idx
  ON public.rfq_status_history (lead_id, created_at DESC);

ALTER TABLE public.rfq_status_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.rfq_status_history FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.rfq_status_history TO authenticated;

DROP POLICY IF EXISTS "admin read rfq status history" ON public.rfq_status_history;
CREATE POLICY "admin read rfq status history" ON public.rfq_status_history
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

-- 6) Enforce deposit verification and valid lifecycle transitions on every INSERT and UPDATE.
CREATE OR REPLACE FUNCTION public.enforce_rfq_production_deposit_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status IN ('CONFIRMED', 'IN_PRODUCTION', 'READY', 'COMPLETED') THEN
      RAISE EXCEPTION 'new lead cannot start in % status', NEW.status;
    END IF;
    RETURN NEW;
  END IF;

  -- Enforce valid forward transitions for sensitive production/completion states
  IF NEW.status = 'IN_PRODUCTION' AND OLD.status IS DISTINCT FROM 'IN_PRODUCTION' THEN
    IF OLD.status IS DISTINCT FROM 'CONFIRMED' THEN
      RAISE EXCEPTION 'order must be CONFIRMED before IN_PRODUCTION';
    END IF;
  END IF;
  IF NEW.status = 'READY' AND OLD.status IS DISTINCT FROM 'READY' THEN
    IF OLD.status IS DISTINCT FROM 'IN_PRODUCTION' THEN
      RAISE EXCEPTION 'order must be IN_PRODUCTION before READY';
    END IF;
  END IF;
  IF NEW.status = 'COMPLETED' AND OLD.status IS DISTINCT FROM 'COMPLETED' THEN
    IF OLD.status IS DISTINCT FROM 'READY' THEN
      RAISE EXCEPTION 'order must be READY before COMPLETED';
    END IF;
  END IF;

  -- Preserve deposit invariants on EVERY edit while in confirmed/production/ready/completed states
  IF NEW.status IN ('CONFIRMED', 'IN_PRODUCTION', 'READY', 'COMPLETED') THEN
    IF NEW.deposit_verified IS DISTINCT FROM true
       OR coalesce(NEW.deposit_amount_iqd, 0) <= 0
       OR coalesce(NEW.agreed_price_iqd, 0) <= 0 THEN
      IF NEW.status = 'IN_PRODUCTION' THEN
        RAISE EXCEPTION 'deposit must be verified before IN_PRODUCTION';
      END IF;
      RAISE EXCEPTION 'agreed price and verified deposit required for %', NEW.status;
    END IF;
  END IF;

  -- Preserve original deposit verification timestamp & actor on routine edits
  IF NEW.deposit_verified = true AND OLD.deposit_verified IS DISTINCT FROM true THEN
    NEW.deposit_verified_at := now();
    NEW.deposit_verified_by := auth.uid();
  ELSIF NEW.deposit_verified = true AND OLD.deposit_verified = true THEN
    NEW.deposit_verified_at := OLD.deposit_verified_at;
    NEW.deposit_verified_by := OLD.deposit_verified_by;
  ELSE
    NEW.deposit_verified_at := NULL;
    NEW.deposit_verified_by := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_rfq_production_deposit_guard ON public.leads;
CREATE TRIGGER trg_enforce_rfq_production_deposit_guard
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_rfq_production_deposit_guard();

-- 7) Automatically record immutable audit rows in rfq_status_history.
CREATE OR REPLACE FUNCTION public.log_rfq_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_actor UUID := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.rfq_status_history (lead_id, from_status, to_status, changed_by, changed_by_label, note)
    VALUES (NEW.id, NULL, NEW.status, v_actor, CASE WHEN v_actor IS NULL THEN 'system' ELSE 'admin' END, 'تم إنشاء طلب عرض السعر');
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.rfq_status_history (lead_id, from_status, to_status, changed_by, changed_by_label, note)
    VALUES (NEW.id, OLD.status, NEW.status, v_actor, CASE WHEN v_actor IS NULL THEN 'system' ELSE 'admin' END, NEW.follow_up_notes);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_rfq_status_change ON public.leads;
CREATE TRIGGER trg_log_rfq_status_change
  AFTER INSERT OR UPDATE OF status ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.log_rfq_status_change();

-- 8) Update submit_quote_request RPC for MJ-RFQ-000001 sequence, consent, and item spec snapshots.
CREATE OR REPLACE FUNCTION public.submit_quote_request(
    p_source TEXT,
    p_payload JSONB,
    p_attribution JSONB
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
    v_min_per_model INTEGER;
    v_min_total     INTEGER;
    v_total_qty     INTEGER := 0;
    v_phone TEXT := btrim(coalesce(p_payload->>'phone',''));
    v_name  TEXT := btrim(coalesce(p_payload->>'name',''));
    v_notes TEXT := btrim(coalesce(p_payload->>'notes',''));
    v_consent BOOLEAN := coalesce((p_payload->>'consent')::boolean, false);
    v_ref   TEXT;
    v_lead_id UUID;
    v_item  JSONB;
    v_recent INTEGER;
    v_dup INTEGER;
    v_hash TEXT;
    v_pid UUID;
    v_pname TEXT;
    v_approved BOOLEAN;
    v_active BOOLEAN;
    v_qty INTEGER;
    v_model_code TEXT;
    v_length_cm INTEGER;
BEGIN
    IF p_source NOT IN ('quote_request','wholesale','custom_order','contact') THEN
        RAISE EXCEPTION 'invalid source';
    END IF;
    IF length(v_name) < 2 OR length(v_name) > 120 OR v_phone !~ '^(\+964|0)7[0-9]{9}$' THEN
        RAISE EXCEPTION 'invalid contact';
    END IF;
    IF p_source = 'quote_request' AND v_consent IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'whatsapp consent required';
    END IF;
    IF length(v_notes) > 1000 OR octet_length(coalesce(p_payload::text,'')) > 16000 THEN
        RAISE EXCEPTION 'payload too large';
    END IF;
    IF p_source = 'quote_request' AND (
        jsonb_typeof(p_payload->'items') IS DISTINCT FROM 'array'
        OR jsonb_array_length(p_payload->'items') < 1
        OR jsonb_array_length(p_payload->'items') > 50
    ) THEN
        RAISE EXCEPTION 'items required';
    END IF;

    -- Keep the live wholesale minimums (per model and total) enforced server-side.
    SELECT min_quantity_per_model, min_total_quantity
      INTO v_min_per_model, v_min_total
      FROM public.wholesale_policy WHERE id = 1;
    IF p_source = 'quote_request' AND NOT FOUND THEN
        RAISE EXCEPTION 'wholesale policy not configured';
    END IF;

    v_hash := md5(v_phone || '|' || p_source || '|' || coalesce(p_payload::text, ''));

    SELECT count(*) INTO v_recent FROM public.leads
      WHERE phone = v_phone AND created_at > now() - interval '1 hour';
    IF v_recent >= 5 THEN
        RAISE EXCEPTION 'rate limit exceeded' USING ERRCODE = '53400';
    END IF;

    SELECT count(*) INTO v_dup FROM public.leads
      WHERE phone = v_phone AND payload_hash = v_hash AND created_at > now() - interval '24 hours';
    IF v_dup > 0 THEN
        RAISE EXCEPTION 'duplicate submission';
    END IF;

    v_ref := 'MJ-RFQ-' || lpad(nextval('public.rfq_order_seq')::text, 6, '0');

    INSERT INTO public.leads (
        reference, source, name, phone, business_name, governorate, city,
        preferred_contact, product_interest, expected_quantity, notes, payload_hash,
        status, consent_given, consent_at,
        utm_source, utm_medium, utm_campaign, landing_path, referrer)
    VALUES (
        v_ref, p_source, v_name, v_phone,
        nullif(btrim(coalesce(p_payload->>'businessName','')),''),
        nullif(btrim(coalesce(p_payload->>'governorate','')),''),
        nullif(btrim(coalesce(p_payload->>'city','')),''),
        CASE WHEN p_payload->>'preferredContact' = 'phone' THEN 'phone' ELSE 'whatsapp' END,
        nullif(btrim(coalesce(p_payload->>'productInterest','')),''),
        nullif(btrim(coalesce(p_payload->>'expectedQuantity','')),''),
        nullif(v_notes,''),
        v_hash,
        'NEW',
        v_consent,
        CASE WHEN v_consent THEN now() ELSE NULL END,
        left(coalesce(p_attribution->>'utm_source',''), 80),
        left(coalesce(p_attribution->>'utm_medium',''), 80),
        left(coalesce(p_attribution->>'utm_campaign',''), 120),
        left(coalesce(p_attribution->>'landing_path',''), 200),
        left(coalesce(p_attribution->>'referrer',''), 200))
    RETURNING id INTO v_lead_id;

    IF jsonb_typeof(p_payload->'items') = 'array' THEN
        FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'items') LOOP
            v_qty := coalesce((v_item->>'quantity')::int, 0);
            IF v_qty < 1 OR v_qty > 100000 THEN
                RAISE EXCEPTION 'invalid quantity';
            END IF;
            IF p_source = 'quote_request' AND v_qty < v_min_per_model THEN
                RAISE EXCEPTION 'quantity below per-model minimum';
            END IF;
            v_total_qty := v_total_qty + v_qty;
            BEGIN
                v_pid := nullif(v_item->>'productId','')::uuid;
            EXCEPTION WHEN invalid_text_representation THEN
                RAISE EXCEPTION 'invalid product';
            END;
            IF v_pid IS NULL THEN
                RAISE EXCEPTION 'invalid product';
            END IF;

            SELECT pr.name, pr.slug, pr.public_approved, pr.is_active
              INTO v_pname, v_model_code, v_approved, v_active
              FROM public.products pr WHERE pr.id = v_pid;
            IF NOT FOUND OR v_approved IS DISTINCT FROM true OR v_active IS DISTINCT FROM true THEN
                RAISE EXCEPTION 'product not approved';
            END IF;
            IF v_pname ~* '(hookah|shisha|tobacco|أركيل|اركيل|شيش|نرجيل|تبغ|معسل)' THEN
                RAISE EXCEPTION 'regulated product';
            END IF;

            IF v_model_code ~* '^mj-cat-[0-9]{3}$' THEN
                v_model_code := upper(v_model_code);
            ELSE
                v_model_code := nullif(btrim(coalesce(v_item->>'modelCode','')), '');
            END IF;
            v_length_cm := nullif((v_item->>'lengthCm')::int, 0);

            INSERT INTO public.lead_items (lead_id, product_id, product_name, quantity, model_code, length_cm, specs_snapshot)
            VALUES (
                v_lead_id, v_pid, v_pname, v_qty, v_model_code, v_length_cm,
                jsonb_build_object('modelCode', v_model_code, 'lengthCm', v_length_cm, 'name', v_pname)
            );
        END LOOP;

        IF p_source = 'quote_request' AND v_total_qty < v_min_total THEN
            RAISE EXCEPTION 'total quantity below wholesale minimum';
        END IF;
    END IF;

    RETURN jsonb_build_object('reference', v_ref, 'status', 'NEW');
END;
$$;

REVOKE ALL ON FUNCTION public.submit_quote_request(TEXT, JSONB, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_quote_request(TEXT, JSONB, JSONB) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
