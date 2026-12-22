-- Phase 08 — PROPOSED product image update (NOT EXECUTED).
--
-- Owner review required. Do NOT run against production without explicit approval.
-- Scope: ONLY the images column of the 41 existing catalog products, matched by
-- their stable UUIDs. Prices, slugs, availability, and every other column are
-- untouched. The public website already shows the new images from the static
-- catalog (src/content/product-images.ts); this script only keeps the Supabase
-- products.images in sync for when/if the DB becomes the image source.
--
-- Project: isolated MANJOOR (ovkhxhuucxisevuvmuoz) ONLY. Never Dukany.
--
-- === Preflight reconciliation (run first, review output) ===
-- 1. Confirm exactly the 41 target rows exist and inspect current images:
--    SELECT id, slug, images FROM public.products
--    WHERE id IN (SELECT id FROM public.products) -- replace with the 41 UUIDs below
--    ORDER BY slug;
-- 2. Snapshot for rollback (durable backup of current values):
--    CREATE TABLE IF NOT EXISTS public._p08_products_images_backup AS
--    SELECT id, images, now() AS backed_up_at FROM public.products
--    WHERE id IN ( /* the 41 UUIDs below */ );
--
-- === Updates (image field only) ===
BEGIN;
UPDATE public.products SET images = ARRAY['/products/mj-cat-001-a.webp', '/products/mj-cat-001.jpg']::text[] WHERE id = '2cff2ae6-3e91-49db-a68f-98a9b73e4097'; -- MJ-CAT-001
UPDATE public.products SET images = ARRAY['/products/mj-cat-002-a.webp', '/products/mj-cat-002.jpg']::text[] WHERE id = 'c09cc28f-b0e2-47b6-b17d-db4d1216b705'; -- MJ-CAT-002
UPDATE public.products SET images = ARRAY['/products/mj-cat-003-a.webp', '/products/mj-cat-003.jpg']::text[] WHERE id = '3e5f7b3c-4366-4ce6-843e-6c39f106b6a3'; -- MJ-CAT-003
UPDATE public.products SET images = ARRAY['/products/mj-cat-004-a.webp', '/products/mj-cat-004-a1.webp', '/products/mj-cat-004.jpg']::text[] WHERE id = 'a18d0faa-6840-4917-b1da-3d4e9c0fb42f'; -- MJ-CAT-004
UPDATE public.products SET images = ARRAY['/products/mj-cat-005-a.webp', '/products/mj-cat-005.jpg']::text[] WHERE id = 'e3c47525-f36d-42f9-a868-41e0964d00c0'; -- MJ-CAT-005
UPDATE public.products SET images = ARRAY['/products/mj-cat-006-a.webp', '/products/mj-cat-006.jpg']::text[] WHERE id = '3eb7cf05-bbcd-4d0f-bdb4-5b8126878339'; -- MJ-CAT-006
UPDATE public.products SET images = ARRAY['/products/mj-cat-007-a.webp', '/products/mj-cat-007.jpg']::text[] WHERE id = '9fd5d538-26f7-4bb3-bf70-387d2287c845'; -- MJ-CAT-007
UPDATE public.products SET images = ARRAY['/products/mj-cat-008-a.webp', '/products/mj-cat-008.jpg']::text[] WHERE id = '2c0c5b63-eb1d-40de-aaee-a06395640900'; -- MJ-CAT-008
UPDATE public.products SET images = ARRAY['/products/mj-cat-009-a.webp', '/products/mj-cat-009-a1.webp', '/products/mj-cat-009.jpg']::text[] WHERE id = '6a763bba-a702-4294-abce-0730dee0356c'; -- MJ-CAT-009
UPDATE public.products SET images = ARRAY['/products/mj-cat-010-a.webp', '/products/mj-cat-010.jpg']::text[] WHERE id = '6de6046e-9266-46ac-aa7d-72fa421d75d0'; -- MJ-CAT-010
UPDATE public.products SET images = ARRAY['/products/mj-cat-011-a.webp', '/products/mj-cat-011.jpg']::text[] WHERE id = '7dd59047-fcca-4955-89de-b5ce5f1036c5'; -- MJ-CAT-011
UPDATE public.products SET images = ARRAY['/products/mj-cat-012-a.webp', '/products/mj-cat-012.jpg']::text[] WHERE id = '136ba0c3-dce6-4aa4-b03f-f869051aff36'; -- MJ-CAT-012
UPDATE public.products SET images = ARRAY['/products/mj-cat-013-a.webp', '/products/mj-cat-013-a1.webp', '/products/mj-cat-013.jpg']::text[] WHERE id = 'c69978cd-c332-481b-9402-6c23605186e8'; -- MJ-CAT-013
UPDATE public.products SET images = ARRAY['/products/mj-cat-014-a.webp', '/products/mj-cat-014-a1.webp', '/products/mj-cat-014.jpg']::text[] WHERE id = '96865a7c-7f86-4133-bfd6-eab57beff577'; -- MJ-CAT-014
UPDATE public.products SET images = ARRAY['/products/mj-cat-015-a.webp', '/products/mj-cat-015.jpg']::text[] WHERE id = '265c6e87-0699-4c2d-af5e-6c7460e2db68'; -- MJ-CAT-015
UPDATE public.products SET images = ARRAY['/products/mj-cat-016-a.webp', '/products/mj-cat-016.jpg']::text[] WHERE id = 'f6f288b0-5f17-4d27-b6a0-726ef42e9739'; -- MJ-CAT-016
UPDATE public.products SET images = ARRAY['/products/mj-cat-017-a.webp', '/products/mj-cat-017.jpg']::text[] WHERE id = '3f8b2da5-7247-49bd-946c-03dfa67d2e40'; -- MJ-CAT-017
UPDATE public.products SET images = ARRAY['/products/mj-cat-018-a.webp', '/products/mj-cat-018.jpg']::text[] WHERE id = 'cf15b2ba-ea2b-434a-bb82-0b4273d808ca'; -- MJ-CAT-018
UPDATE public.products SET images = ARRAY['/products/mj-cat-019-a.webp', '/products/mj-cat-019.jpg']::text[] WHERE id = 'bd63893e-2aa0-4023-bca5-907c235d23c0'; -- MJ-CAT-019
UPDATE public.products SET images = ARRAY['/products/mj-cat-020-a.webp', '/products/mj-cat-020.jpg']::text[] WHERE id = 'aa87578a-6e9a-434f-aaae-641fb20be18b'; -- MJ-CAT-020
UPDATE public.products SET images = ARRAY['/products/mj-cat-021-a.webp', '/products/mj-cat-021.jpg']::text[] WHERE id = 'f77fb73b-fe59-47d4-9ad0-c06e12906a51'; -- MJ-CAT-021
UPDATE public.products SET images = ARRAY['/products/mj-cat-022-a.webp', '/products/mj-cat-022.jpg']::text[] WHERE id = 'b9e09ae8-57c1-4578-8915-46e622d7ede3'; -- MJ-CAT-022
UPDATE public.products SET images = ARRAY['/products/mj-cat-023-a.webp', '/products/mj-cat-023.jpg']::text[] WHERE id = '38663819-d501-4d62-956d-3169649cce43'; -- MJ-CAT-023
UPDATE public.products SET images = ARRAY['/products/mj-cat-024-a.webp', '/products/mj-cat-024.jpg']::text[] WHERE id = 'f7c60423-cfaa-4ca5-b596-1f3992191232'; -- MJ-CAT-024
UPDATE public.products SET images = ARRAY['/products/mj-cat-025-a.webp', '/products/mj-cat-025.jpg']::text[] WHERE id = '9a03dd80-efea-45b2-88ca-84532888fc2a'; -- MJ-CAT-025
UPDATE public.products SET images = ARRAY['/products/mj-cat-026-a.webp', '/products/mj-cat-026.jpg']::text[] WHERE id = '3c62d7ba-3d72-45c5-9968-7a849bdc29dc'; -- MJ-CAT-026
UPDATE public.products SET images = ARRAY['/products/mj-cat-027-a.webp', '/products/mj-cat-027.jpg']::text[] WHERE id = 'cfad057a-79fa-46cf-8832-430288063f63'; -- MJ-CAT-027
UPDATE public.products SET images = ARRAY['/products/mj-cat-028-a.webp', '/products/mj-cat-028.jpg']::text[] WHERE id = '0a0dc373-cf97-4f44-9525-f411811992f8'; -- MJ-CAT-028
UPDATE public.products SET images = ARRAY['/products/mj-cat-029-a.webp', '/products/mj-cat-029.jpg']::text[] WHERE id = '2761ec84-1c8d-47c6-b824-082f79da7385'; -- MJ-CAT-029
UPDATE public.products SET images = ARRAY['/products/mj-cat-030-a.webp', '/products/mj-cat-030.jpg']::text[] WHERE id = '80980723-42dd-4efa-9bee-39aebe0de4ec'; -- MJ-CAT-030
UPDATE public.products SET images = ARRAY['/products/mj-cat-031-a.webp', '/products/mj-cat-031.jpg']::text[] WHERE id = '75af77f2-0aa2-4049-951d-d7b629144d45'; -- MJ-CAT-031
UPDATE public.products SET images = ARRAY['/products/mj-cat-032-a.webp', '/products/mj-cat-032.jpg']::text[] WHERE id = '793c9284-dfdc-4227-9165-f24927562fd3'; -- MJ-CAT-032
UPDATE public.products SET images = ARRAY['/products/mj-cat-033-a.webp', '/products/mj-cat-033.jpg']::text[] WHERE id = '051f3309-9adf-400b-af4a-3b79d796d7b4'; -- MJ-CAT-033
UPDATE public.products SET images = ARRAY['/products/mj-cat-034-a.webp', '/products/mj-cat-034.jpg']::text[] WHERE id = 'f55906f1-3eac-4586-ac67-15526f47e2f0'; -- MJ-CAT-034
UPDATE public.products SET images = ARRAY['/products/mj-cat-035.jpg']::text[] WHERE id = '3674cf3f-a098-44e1-8bf8-50e02dfc7fef'; -- MJ-CAT-035
UPDATE public.products SET images = ARRAY['/products/mj-cat-036-a.webp', '/products/mj-cat-036.jpg']::text[] WHERE id = 'c9b3b3e4-64a6-46d3-914a-dc20bd71c7c6'; -- MJ-CAT-036
UPDATE public.products SET images = ARRAY['/products/mj-cat-037-a.webp', '/products/mj-cat-037.jpg']::text[] WHERE id = 'be2175ab-afec-4a1e-9d88-8a1b9f8db037'; -- MJ-CAT-037
UPDATE public.products SET images = ARRAY['/products/mj-cat-038-a.webp', '/products/mj-cat-038.jpg']::text[] WHERE id = 'cc3a53c3-e0d6-48eb-bec9-2bcc2956d65b'; -- MJ-CAT-038
UPDATE public.products SET images = ARRAY['/products/mj-cat-039-a.webp', '/products/mj-cat-039.jpg']::text[] WHERE id = '4ee028ad-91d7-42d5-993f-db49393a669d'; -- MJ-CAT-039
UPDATE public.products SET images = ARRAY['/products/mj-cat-040-a.webp', '/products/mj-cat-040.jpg']::text[] WHERE id = '3c1ec753-64df-430c-bf10-e6dfb033e7a6'; -- MJ-CAT-040
UPDATE public.products SET images = ARRAY['/products/mj-cat-041-a.webp', '/products/mj-cat-041.jpg']::text[] WHERE id = '9799e684-d0f8-4a9e-8483-8e702af68eb7'; -- MJ-CAT-041
COMMIT;

-- === Rollback ===
-- Restore the pre-update values from the snapshot:
--   UPDATE public.products p
--   SET images = b.images
--   FROM public._p08_products_images_backup b
--   WHERE p.id = b.id;
-- Then, once verified, drop the snapshot:
--   DROP TABLE public._p08_products_images_backup;
