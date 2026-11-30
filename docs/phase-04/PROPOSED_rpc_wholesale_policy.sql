-- ============================================================================
-- PROPOSAL ONLY — DO NOT APPLY.
-- ⚠ SUPERSEDED by PROPOSED_rpc_wholesale_policy_v2.sql (2026-11-30): v1 embeds
-- the provisional minimums as constants inside the RPC; v2 reads them from a
-- single-row public.wholesale_policy table so they live in one place. This
-- file is kept for reference only.
--
-- Prepared for explicit review per Phase 04 instructions. No migration has
-- been run and no production database change has been made.
--
-- Change: enforce the provisional wholesale minimums inside the existing
-- submit_quote_request RPC so eligibility cannot be forged by a crafted
-- client request. The client already enforces the same rules
-- (src/lib/wholesale-cart.ts driven by src/config/wholesale.ts); this patch
-- mirrors them server-side.
--
-- Values MUST stay in sync with src/config/wholesale.ts:
--   minQuantityPerModel = 5   (v_min_per_model)
--   minTotalQuantity    = 20  (v_min_total)
--
-- Compatibility: no table or schema changes; lead_items needs no new columns.
-- The existing 30-item cap and 1..100000 quantity bounds are unchanged.
-- Applying = CREATE OR REPLACE FUNCTION on project ovkhxhuucxisevuvmuoz only
-- (never the Dukany database), after review approval.
-- ============================================================================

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
    -- Wholesale policy — mirror src/config/wholesale.ts (keep in sync).
    v_min_per_model CONSTANT INTEGER := 5;
    v_min_total     CONSTANT INTEGER := 20;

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
    IF p_source = 'quote_request' AND (
        jsonb_typeof(p_payload->'items') IS DISTINCT FROM 'array'
        OR jsonb_array_length(p_payload->'items') < 1
        OR jsonb_array_length(p_payload->'items') > 30
    ) THEN
        RAISE EXCEPTION 'items required';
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
            -- ADDED (Phase 04): provisional wholesale per-model minimum.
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

        -- ADDED (Phase 04): provisional wholesale total minimum.
        IF p_source = 'quote_request' AND v_total_qty < v_min_total THEN
            RAISE EXCEPTION 'total quantity below wholesale minimum';
        END IF;
    END IF;

    RETURN jsonb_build_object('reference', v_ref);
END;
$$;

-- Applying this patch is safe for in-flight clients: the shipping client
-- already enforces the same rules, so no legitimate submission is rejected
-- that the current site would have accepted. Rollback = restore the function
-- from supabase/migrations/20261119200000_manjoor_public_leads.sql.
