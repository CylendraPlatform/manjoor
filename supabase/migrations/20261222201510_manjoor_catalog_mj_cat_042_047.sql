-- MANJOOR — add catalog models MJ-CAT-042..047 to public.products.
-- Source: docs/phase-08/PROPOSED_insert_mj-cat-042/043/044.sql and
--         docs/phase-09/PROPOSED_phase09_catalog.sql (INSERT part only).
-- Approved by the owner on 2026-12-22 ("ابدأ بإضافة الموديلات MJ-CAT-042 إلى 047").
--
-- Inserts only. Never updates existing products. The Phase 09 primary-image
-- UPDATEs for MJ-CAT-002/006/011/035 are intentionally NOT included.
--
-- Differences from the proposed files: also set public_approved, price_public,
-- category_id and dimensions to mirror the 41 existing rows. Without
-- public_approved = true, submit_quote_request rejects these models.
-- IDs, slugs, names, images and prices are exactly as proposed and match
-- src/content/wholesale-catalog.ts and public.internal_model_prices.

INSERT INTO public.products
  (id, slug, name, images, price, is_active, public_approved, price_public, category_id, dimensions)
VALUES
  ('064561a9-0c1c-4837-8131-460432301f5b', 'mj-cat-042', 'بكار خشبي — MJ-CAT-042',
     ARRAY['/products/mj-cat-042-a.webp', '/products/mj-cat-042.webp']::text[], 20000,
     true, true, true, 'f658207b-5d51-4154-9de4-493783a12e9b', 'الطول: 50 سم'),
  ('6ecdcbab-2e8e-4a22-9f7a-71d41589f239', 'mj-cat-043', 'بكار خشبي — MJ-CAT-043',
     ARRAY['/products/mj-cat-043-a.webp', '/products/mj-cat-043.webp']::text[], 25000,
     true, true, true, 'f658207b-5d51-4154-9de4-493783a12e9b', 'الطول: 50 سم'),
  ('da5f20ae-0401-44ea-a445-214e9af8babc', 'mj-cat-044', 'بكار خشبي — MJ-CAT-044',
     ARRAY['/products/mj-cat-044-a.webp']::text[], 25000,
     true, true, true, 'f658207b-5d51-4154-9de4-493783a12e9b', 'الطول: 50 سم'),
  ('85af6947-0183-4658-bd07-ec3393836fe0', 'mj-cat-045', 'بكار خشبي — MJ-CAT-045',
     ARRAY['/products/mj-cat-045-a.webp']::text[], 20000,
     true, true, true, 'f658207b-5d51-4154-9de4-493783a12e9b', 'الطول: 50 سم'),
  ('2dd40a52-6c02-4ce6-b7e8-9faadaa37d11', 'mj-cat-046', 'بكار خشبي — MJ-CAT-046',
     ARRAY['/products/mj-cat-046-a.webp']::text[], 15000,
     true, true, true, 'f658207b-5d51-4154-9de4-493783a12e9b', 'الطول: 50 سم'),
  ('7fe329e5-29b8-41ad-86f7-208c63ad5311', 'mj-cat-047', 'بكار خشبي — MJ-CAT-047',
     ARRAY['/products/mj-cat-047-a.webp']::text[], 35000,
     true, true, true, 'f658207b-5d51-4154-9de4-493783a12e9b', 'الطول: 60 سم')
ON CONFLICT (id) DO NOTHING;

-- Rollback (only these six rows; no lead_items may reference them first):
-- DELETE FROM public.products WHERE id IN (
--   '064561a9-0c1c-4837-8131-460432301f5b','6ecdcbab-2e8e-4a22-9f7a-71d41589f239',
--   'da5f20ae-0401-44ea-a445-214e9af8babc','85af6947-0183-4658-bd07-ec3393836fe0',
--   '2dd40a52-6c02-4ce6-b7e8-9faadaa37d11','7fe329e5-29b8-41ad-86f7-208c63ad5311');
