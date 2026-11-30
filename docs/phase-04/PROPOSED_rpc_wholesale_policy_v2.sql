-- ============================================================================
-- PROPOSAL ONLY — DO NOT APPLY. Supersedes PROPOSED_rpc_wholesale_policy.sql.
-- Prepared for explicit review per Phase 04 instructions. No migration has
-- been run and no production database change has been made.
--
-- Change: enforce the provisional wholesale minimums inside the existing
-- submit_quote_request RPC, reading them from a single-row policy table
-- instead of hardcoded constants. This avoids embedding provisional numbers
-- in two independently maintained places:
--   - enforcement source of truth = public.wholesale_policy (this table);
--   - display source of truth     = src/config/wholesale.ts (mirrors the seed).
-- A P0 smoke assertion (scripts/p0-smoke.mjs) fails if the two seeds drift.
--
-- Compatibility: one new table; lead_items needs no new columns. The item cap
-- is raised 30 → 50 so a single quotation can hold every catalog model (41),
-- matching wholesaleLimits.maxItemsPerRequest in src/config/wholesale.ts
-- (kept honest by scripts/p0-smoke.mjs). The 1..100000 quantity bounds and the
-- 16 KB payload limit are unchanged — a full 41-line payload is ~4–5 KB.
-- The RPC fails closed (rejects wholesale items) if the policy row is missing.
-- Applying = run on project ovkhxhuucxisevuvmuoz only (never the Dukany
-- database), after review approval.
-- ============================================================================

-- 1) Single-row policy table.
CREATE TABLE IF NOT EXISTS public.wholesale_policy (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    min_quantity_per_model INTEGER NOT NULL CHECK (min_quantity_per_model > 0),
    min_total_quantity INTEGER NOT NULL CHECK (min_total_quantity > 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed the provisional values. ON CONFLICT DO NOTHING so re-applying never
-- resets values the owner has since adjusted. KEEP IN SYNC with
-- src/config/wholesale.ts (checked by scripts/p0-smoke.mjs).
INSERT INTO public.wholesale_policy (id, min_quantity_per_model, min_total_quantity)
VALUES (1, 5, 20)
ON CONFLICT (id) DO NOTHING;

-- Values are public-facing (shown on the site), so read access is safe;
-- write access stays service/admin only (no public write grant).
ALTER TABLE public.wholesale_policy ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.wholesale_policy FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.wholesale_policy TO anon, authenticated;

DROP POLICY IF EXISTS "read wholesale policy" ON public.wholesale_policy;
CREATE POLICY "read wholesale policy" ON public.wholesale_policy
  FOR SELECT TO anon, authenticated
  USING (true);

-- 2) RPC reads the policy row (identical logic to the superseded v1 patch,
--    but without embedded constants).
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

    v_phone TEXT := btrim(coalesce(p_payload->>'phone',''));
    v_name  TEXT := btrim(coalesce(p_payload->>'name',''));
    v_notes TEXT := btrim(coalesce(p_payload->>'notes',''));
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
    v_total_qty INTEGER := 0;
BEGIN
    IF p_source NOT IN ('quote_request','wholesale','custom_order','contact') THEN
        RAISE EXCEPTION 'invalid source';
    END IF;
    IF length(v_name) < 2 OR length(v_name) > 120 OR v_phone !~ '^(\+964|0)7[0-9]{9}$' THEN
        RAISE EXCEPTION 'invalid contact';
    END IF;
    IF length(v_notes) > 1000 OR octet_length(coalesce(p_payload::text,'')) > 16000 THEN
        RAISE EXCEPTION 'payload too large';
    END IF;
    -- Item cap raised from 30 to 50 (Phase 04 final review): the catalog has
    -- 41 models and a buyer must be able to request all of them in one
    -- quotation. Mirrors wholesaleLimits.maxItemsPerRequest (frontend config).
    IF p_source = 'quote_request' AND (
        jsonb_typeof(p_payload->'items') IS DISTINCT FROM 'array'
        OR jsonb_array_length(p_payload->'items') < 1
        OR jsonb_array_length(p_payload->'items') > 50
    ) THEN
        RAISE EXCEPTION 'items required';
    END IF;

    -- Wholesale policy (fail closed when unconfigured).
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

    v_ref := 'MJ-' || to_char(now(),'YYMMDD') || '-' || upper(substr(encode(gen_random_bytes(3),'hex'),1,6));

    INSERT INTO public.leads (
        reference, source, name, phone, business_name, governorate, city,
        preferred_contact, product_interest, expected_quantity, notes, payload_hash,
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
            -- ADDED (Phase 04): wholesale per-model minimum from policy table.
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

            SELECT pr.name, pr.public_approved, pr.is_active
              INTO v_pname, v_approved, v_active
              FROM public.products pr WHERE pr.id = v_pid;
            IF NOT FOUND OR v_approved IS DISTINCT FROM true OR v_active IS DISTINCT FROM true THEN
                RAISE EXCEPTION 'product not approved';
            END IF;
            IF v_pname ~* '(hookah|shisha|tobacco|أركيل|اركيل|شيش|نرجيل|تبغ|معسل)' THEN
                RAISE EXCEPTION 'regulated product';
            END IF;

            INSERT INTO public.lead_items (lead_id, product_id, product_name, quantity)
            VALUES (v_lead_id, v_pid, v_pname, v_qty);
        END LOOP;

        -- ADDED (Phase 04): wholesale total minimum from policy table.
        IF p_source = 'quote_request' AND v_total_qty < v_min_total THEN
            RAISE EXCEPTION 'total quantity below wholesale minimum';
        END IF;
    END IF;

    RETURN jsonb_build_object('reference', v_ref);
END;
$$;

-- Rollback = restore the function from
-- supabase/migrations/20261119200000_manjoor_public_leads.sql and drop
-- public.wholesale_policy. In-flight clients are unaffected: the shipping
-- client already enforces the same rules.
