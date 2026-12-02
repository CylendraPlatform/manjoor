-- Phase 09 — PROPOSED catalog expansion (NOT EXECUTED).
--
-- Owner review + approval required. Do NOT run against production until approved.
--
-- Project: isolated MANJOOR (ovkhxhuucxisevuvmuoz) ONLY. Never Dukany.
-- Scope:
--   * INSERT three NEW products (MJ-CAT-045/046/047) — approved length/price.
--   * UPDATE only the primary-image field of four EXISTING products
--     (MJ-CAT-002/006/011/035) — scoped by exact UUID. Commercial data (name,
--     price, length) is NOT touched.
--   * Never touches leads, lead_items, the wholesale policy, the quote RPC, RLS,
--     or the schema.
--
-- Length lives in the static catalog (no products column); price + images are
-- the only product columns set here.

-- === Preflight ===
-- New rows should NOT exist yet (expect 0):
-- SELECT id, slug FROM public.products
--   WHERE id IN ('85af6947-0183-4658-bd07-ec3393836fe0',
--                '2dd40a52-6c02-4ce6-b7e8-9faadaa37d11',
--                '7fe329e5-29b8-41ad-86f7-208c63ad5311');
-- Existing rows to be re-imaged should EXIST (expect 4). Record their current
-- images[] first so the rollback below is exact:
-- SELECT id, slug, name, price, images FROM public.products
--   WHERE id IN ('c09cc28f-b0e2-47b6-b17d-db4d1216b705',
--                '3eb7cf05-bbcd-4d0f-bdb4-5b8126878339',
--                '7dd59047-fcca-4955-89de-b5ce5f1036c5',
--                '3674cf3f-a098-44e1-8bf8-50e02dfc7fef');

BEGIN;

-- --- New products (idempotent: never overwrite an existing product) ---
INSERT INTO public.products (id, slug, name, images, price, is_active) VALUES
  ('85af6947-0183-4658-bd07-ec3393836fe0', 'mj-cat-045', 'بكار خشبي — MJ-CAT-045',
     ARRAY['/products/mj-cat-045-a.webp']::text[], 20000, true),
  ('2dd40a52-6c02-4ce6-b7e8-9faadaa37d11', 'mj-cat-046', 'بكار خشبي — MJ-CAT-046',
     ARRAY['/products/mj-cat-046-a.webp']::text[], 15000, true),
  ('7fe329e5-29b8-41ad-86f7-208c63ad5311', 'mj-cat-047', 'بكار خشبي — MJ-CAT-047',
     ARRAY['/products/mj-cat-047-a.webp']::text[], 35000, true)
ON CONFLICT (id) DO NOTHING;

-- --- Primary-image replacements (images only; price/name/length untouched) ---
-- New primary first, original photo retained as secondary.
UPDATE public.products SET images = ARRAY['/products/mj-cat-002-a.webp','/products/mj-cat-002.jpg']::text[]
  WHERE id = 'c09cc28f-b0e2-47b6-b17d-db4d1216b705';
UPDATE public.products SET images = ARRAY['/products/mj-cat-006-a.webp','/products/mj-cat-006.jpg']::text[]
  WHERE id = '3eb7cf05-bbcd-4d0f-bdb4-5b8126878339';
UPDATE public.products SET images = ARRAY['/products/mj-cat-011-a.webp','/products/mj-cat-011.jpg']::text[]
  WHERE id = '7dd59047-fcca-4955-89de-b5ce5f1036c5';
UPDATE public.products SET images = ARRAY['/products/mj-cat-035-a.webp','/products/mj-cat-035.jpg']::text[]
  WHERE id = '3674cf3f-a098-44e1-8bf8-50e02dfc7fef';

COMMIT;

-- === Rollback ===
-- New rows:
-- DELETE FROM public.products
--   WHERE id IN ('85af6947-0183-4658-bd07-ec3393836fe0',
--                '2dd40a52-6c02-4ce6-b7e8-9faadaa37d11',
--                '7fe329e5-29b8-41ad-86f7-208c63ad5311');
-- Primary-image replacements — restore each row's PRE-UPDATE images[] captured
-- in the preflight SELECT above (do not assume; use the recorded values).
-- Leads and lead_items are never modified by this script.
