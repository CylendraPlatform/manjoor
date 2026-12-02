-- Phase 08 — PROPOSED insert for the NEW product MJ-CAT-042 (NOT EXECUTED).
--
-- Owner review + approval required. Do NOT run against production until the
-- missing commercial data is supplied.
--
-- BLOCKER (NEEDS_PRODUCT_DATA): public.products.price is NOT NULL, and the owner
-- has not provided a unit price (or a length) for MJ-CAT-042. This template
-- therefore uses a :unit_price_iqd placeholder and inserts the row INACTIVE
-- (is_active = false) so it is never published with invented data. Replace the
-- placeholder with the owner-confirmed price before running, then flip
-- is_active = true only when the owner approves publishing.
--
-- Project: isolated MANJOOR (ovkhxhuucxisevuvmuoz) ONLY. Never Dukany.
-- Scope: inserts exactly one new row. Never updates/overwrites existing products,
-- and never touches leads, lead_items, the wholesale policy, or the quote RPC.
-- Note: length (cm) and material are catalog-level attributes; the products
-- table has no column for them, so they live in the static catalog on publish.

-- === Preflight (run first; expect 0 rows for both) ===
-- SELECT id, slug, name FROM public.products
--   WHERE id = '064561a9-0c1c-4837-8131-460432301f5b' OR slug = 'mj-cat-042';

BEGIN;

INSERT INTO public.products (id, slug, name, images, price, is_active)
VALUES (
  '064561a9-0c1c-4837-8131-460432301f5b',
  'mj-cat-042',
  'بكار خشبي — MJ-CAT-042',
  ARRAY['/products/mj-cat-042-a.webp', '/products/mj-cat-042.webp']::text[],
  :unit_price_iqd,   -- REQUIRED: owner-confirmed per-piece IQD price (do not invent)
  false              -- stays hidden until the owner approves publishing
)
ON CONFLICT (id) DO NOTHING;  -- idempotent: never overwrites an existing product

COMMIT;

-- === Rollback (only this new row) ===
-- DELETE FROM public.products WHERE id = '064561a9-0c1c-4837-8131-460432301f5b';
