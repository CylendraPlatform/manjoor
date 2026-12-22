-- Phase 08 — PROPOSED insert for the NEW product MJ-CAT-043 (NOT EXECUTED).
--
-- Owner review + approval required. Do NOT run against production until approved.
--
-- Commercial data CONFIRMED by the owner: length 50 cm, unit price 25,000 IQD
-- (preliminary, per-piece, negotiable by quantity). Length lives in the static
-- catalog (no products column); the price is set below.
--
-- Project: isolated MANJOOR (ovkhxhuucxisevuvmuoz) ONLY. Never Dukany.
-- Scope: inserts exactly one new row. Never updates/overwrites existing products,
-- and never touches leads, lead_items, the wholesale policy, or the quote RPC.

-- === Preflight (run first; expect 0 rows for both) ===
-- SELECT id, slug, name FROM public.products
--   WHERE id = '6ecdcbab-2e8e-4a22-9f7a-71d41589f239' OR slug = 'mj-cat-043';

BEGIN;

INSERT INTO public.products (id, slug, name, images, price, is_active)
VALUES (
  '6ecdcbab-2e8e-4a22-9f7a-71d41589f239',
  'mj-cat-043',
  'بكار خشبي — MJ-CAT-043',
  ARRAY['/products/mj-cat-043-a.webp', '/products/mj-cat-043.webp']::text[],
  25000,             -- owner-confirmed per-piece IQD price
  true               -- owner approved for release
)
ON CONFLICT (id) DO NOTHING;  -- idempotent: never overwrites an existing product

COMMIT;

-- === Rollback (only this new row) ===
-- DELETE FROM public.products WHERE id = '6ecdcbab-2e8e-4a22-9f7a-71d41589f239';
