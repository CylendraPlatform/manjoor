-- Phase 08 — PROPOSED insert for the NEW product MJ-CAT-044 (NOT EXECUTED).
--
-- Owner review + approval required. Do NOT run against production until approved.
--
-- Commercial data CONFIRMED by the owner: length 50 cm, unit price 25,000 IQD
-- (preliminary, per-piece, negotiable by quantity). Single edited image, no
-- secondary. Length lives in the static catalog (no products column); the price
-- and image are set below.
--
-- Project: isolated MANJOOR (ovkhxhuucxisevuvmuoz) ONLY. Never Dukany.
-- Scope: inserts exactly one new row. Never updates/overwrites existing products,
-- and never touches leads, lead_items, the wholesale policy, the quote RPC, RLS,
-- or the schema.

-- === Preflight (run first; expect 0 rows for both) ===
-- SELECT id, slug, name FROM public.products
--   WHERE id = 'da5f20ae-0401-44ea-a445-214e9af8babc' OR slug = 'mj-cat-044';

BEGIN;

INSERT INTO public.products (id, slug, name, images, price, is_active)
VALUES (
  'da5f20ae-0401-44ea-a445-214e9af8babc',
  'mj-cat-044',
  'بكار خشبي — MJ-CAT-044',
  ARRAY['/products/mj-cat-044-a.webp']::text[],
  25000,             -- owner-confirmed per-piece IQD price
  true               -- owner approved for release
)
ON CONFLICT (id) DO NOTHING;  -- idempotent: never overwrites an existing product

COMMIT;

-- === Rollback (only this new row) ===
-- DELETE FROM public.products WHERE id = 'da5f20ae-0401-44ea-a445-214e9af8babc';
