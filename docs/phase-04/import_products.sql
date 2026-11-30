-- MANJOOR Phase 04 — import of the 41 verified wholesale products.
-- REVIEW ONLY — do NOT apply without explicit owner approval.
-- Target project: ovkhxhuucxisevuvmuoz. Fresh read-only preflight 2026-11-30:
-- public.products = 0 rows, public.categories = 0 rows (public.leads has 9
-- pre-existing rows which this script never touches); 17 products columns
-- match supabase/migrations/20261119200000_manjoor_public_leads.sql exactly.
-- Idempotent: re-running performs no changes (ON CONFLICT DO NOTHING) and the
-- reconciliation below still passes because it compares live rows against the
-- approved source records.
-- Source dataset: docs/catalog/PRODUCT_CATALOG_REVIEW.json (all rows VERIFIED;
-- MJ-CAT-022/023 owner-confirmed via WhatsApp screenshot 2026-11-30).
-- Prices are per-piece IQD, preliminary and negotiable by quantity. Only factual
-- attributes are written (name, slug, price, length); description/material/finishes/
-- moq/stock/lead_time stay NULL — nothing is invented.
--
-- The expected dataset is staged in a temp table and reused for both the INSERT
-- and the reconciliation, so the two can never drift apart.

BEGIN;

-- 0) Stage the approved dataset (ids from docs/catalog/uuid-map.json so the
--    frontend static catalog resolves the same productId before and after).
CREATE TEMP TABLE _manjoor_expected_products (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    price NUMERIC NOT NULL,
    images TEXT[] NOT NULL,
    dimensions TEXT NOT NULL
) ON COMMIT DROP;

INSERT INTO _manjoor_expected_products (id, name, slug, price, images, dimensions)
VALUES
    ('2cff2ae6-3e91-49db-a68f-98a9b73e4097'::uuid, 'بكار خشبي — MJ-CAT-001', 'mj-cat-001', 15000, ARRAY['/products/mj-cat-001.jpg'], 'الطول: 50 سم'),
    ('c09cc28f-b0e2-47b6-b17d-db4d1216b705'::uuid, 'بكار خشبي — MJ-CAT-002', 'mj-cat-002', 35000, ARRAY['/products/mj-cat-002.jpg'], 'الطول: 60 سم'),
    ('3e5f7b3c-4366-4ce6-843e-6c39f106b6a3'::uuid, 'بكار خشبي — MJ-CAT-003', 'mj-cat-003', 25000, ARRAY['/products/mj-cat-003.jpg'], 'الطول: 50 سم'),
    ('a18d0faa-6840-4917-b1da-3d4e9c0fb42f'::uuid, 'بكار خشبي — MJ-CAT-004', 'mj-cat-004', 25000, ARRAY['/products/mj-cat-004.jpg'], 'الطول: 50 سم'),
    ('e3c47525-f36d-42f9-a868-41e0964d00c0'::uuid, 'بكار خشبي — MJ-CAT-005', 'mj-cat-005', 20000, ARRAY['/products/mj-cat-005.jpg'], 'الطول: 50 سم'),
    ('3eb7cf05-bbcd-4d0f-bdb4-5b8126878339'::uuid, 'بكار خشبي — MJ-CAT-006', 'mj-cat-006', 15000, ARRAY['/products/mj-cat-006.jpg'], 'الطول: 50 سم'),
    ('9fd5d538-26f7-4bb3-bf70-387d2287c845'::uuid, 'بكار خشبي — MJ-CAT-007', 'mj-cat-007', 15000, ARRAY['/products/mj-cat-007.jpg'], 'الطول: 50 سم'),
    ('2c0c5b63-eb1d-40de-aaee-a06395640900'::uuid, 'بكار خشبي — MJ-CAT-008', 'mj-cat-008', 15000, ARRAY['/products/mj-cat-008.jpg'], 'الطول: 45 سم'),
    ('6a763bba-a702-4294-abce-0730dee0356c'::uuid, 'بكار خشبي — MJ-CAT-009', 'mj-cat-009', 20000, ARRAY['/products/mj-cat-009.jpg'], 'الطول: 50 سم'),
    ('6de6046e-9266-46ac-aa7d-72fa421d75d0'::uuid, 'بكار خشبي — MJ-CAT-010', 'mj-cat-010', 10000, ARRAY['/products/mj-cat-010.jpg'], 'الطول: 40 سم'),
    ('7dd59047-fcca-4955-89de-b5ce5f1036c5'::uuid, 'بكار خشبي — MJ-CAT-011', 'mj-cat-011', 20000, ARRAY['/products/mj-cat-011.jpg'], 'الطول: 50 سم'),
    ('136ba0c3-dce6-4aa4-b03f-f869051aff36'::uuid, 'بكار خشبي — MJ-CAT-012', 'mj-cat-012', 20000, ARRAY['/products/mj-cat-012.jpg'], 'الطول: 50 سم'),
    ('c69978cd-c332-481b-9402-6c23605186e8'::uuid, 'بكار خشبي — MJ-CAT-013', 'mj-cat-013', 15000, ARRAY['/products/mj-cat-013.jpg'], 'الطول: 45 سم'),
    ('96865a7c-7f86-4133-bfd6-eab57beff577'::uuid, 'بكار خشبي — MJ-CAT-014', 'mj-cat-014', 15000, ARRAY['/products/mj-cat-014.jpg'], 'الطول: 50 سم'),
    ('265c6e87-0699-4c2d-af5e-6c7460e2db68'::uuid, 'بكار خشبي — MJ-CAT-015', 'mj-cat-015', 15000, ARRAY['/products/mj-cat-015.jpg'], 'الطول: 50 سم'),
    ('f6f288b0-5f17-4d27-b6a0-726ef42e9739'::uuid, 'بكار خشبي — MJ-CAT-016', 'mj-cat-016', 20000, ARRAY['/products/mj-cat-016.jpg'], 'الطول: 50 سم'),
    ('3f8b2da5-7247-49bd-946c-03dfa67d2e40'::uuid, 'بكار خشبي — MJ-CAT-017', 'mj-cat-017', 15000, ARRAY['/products/mj-cat-017.jpg'], 'الطول: 40 سم'),
    ('cf15b2ba-ea2b-434a-bb82-0b4273d808ca'::uuid, 'بكار خشبي — MJ-CAT-018', 'mj-cat-018', 15000, ARRAY['/products/mj-cat-018.jpg'], 'الطول: 45 سم'),
    ('bd63893e-2aa0-4023-bca5-907c235d23c0'::uuid, 'بكار خشبي — MJ-CAT-019', 'mj-cat-019', 20000, ARRAY['/products/mj-cat-019.jpg'], 'الطول: 50 سم'),
    ('aa87578a-6e9a-434f-aaae-641fb20be18b'::uuid, 'بكار خشبي — MJ-CAT-020', 'mj-cat-020', 15000, ARRAY['/products/mj-cat-020.jpg'], 'الطول: 45 سم'),
    ('f77fb73b-fe59-47d4-9ad0-c06e12906a51'::uuid, 'بكار خشبي — MJ-CAT-021', 'mj-cat-021', 12000, ARRAY['/products/mj-cat-021.jpg'], 'الطول: 40 سم'),
    ('b9e09ae8-57c1-4578-8915-46e622d7ede3'::uuid, 'بكار خشبي — MJ-CAT-022', 'mj-cat-022', 10000, ARRAY['/products/mj-cat-022.jpg'], 'الطول: 40 سم'),
    ('38663819-d501-4d62-956d-3169649cce43'::uuid, 'بكار خشبي — MJ-CAT-023', 'mj-cat-023', 15000, ARRAY['/products/mj-cat-023.jpg'], 'الطول: 40 سم'),
    ('f7c60423-cfaa-4ca5-b596-1f3992191232'::uuid, 'بكار خشبي — MJ-CAT-024', 'mj-cat-024', 10000, ARRAY['/products/mj-cat-024.jpg'], 'الطول: 40 سم'),
    ('9a03dd80-efea-45b2-88ca-84532888fc2a'::uuid, 'بكار خشبي — MJ-CAT-025', 'mj-cat-025', 15000, ARRAY['/products/mj-cat-025.jpg'], 'الطول: 40 سم'),
    ('3c62d7ba-3d72-45c5-9968-7a849bdc29dc'::uuid, 'بكار خشبي — MJ-CAT-026', 'mj-cat-026', 10000, ARRAY['/products/mj-cat-026.jpg'], 'الطول: 30 سم'),
    ('cfad057a-79fa-46cf-8832-430288063f63'::uuid, 'بكار خشبي — MJ-CAT-027', 'mj-cat-027', 10000, ARRAY['/products/mj-cat-027.jpg'], 'الطول: 30 سم'),
    ('0a0dc373-cf97-4f44-9525-f411811992f8'::uuid, 'بكار خشبي — MJ-CAT-028', 'mj-cat-028', 15000, ARRAY['/products/mj-cat-028.jpg'], 'الطول: 50 سم'),
    ('2761ec84-1c8d-47c6-b824-082f79da7385'::uuid, 'بكار خشبي — MJ-CAT-029', 'mj-cat-029', 15000, ARRAY['/products/mj-cat-029.jpg'], 'الطول: 50 سم'),
    ('80980723-42dd-4efa-9bee-39aebe0de4ec'::uuid, 'بكار خشبي — MJ-CAT-030', 'mj-cat-030', 15000, ARRAY['/products/mj-cat-030.jpg'], 'الطول: 50 سم'),
    ('75af77f2-0aa2-4049-951d-d7b629144d45'::uuid, 'بكار خشبي — MJ-CAT-031', 'mj-cat-031', 12000, ARRAY['/products/mj-cat-031.jpg'], 'الطول: 40 سم'),
    ('793c9284-dfdc-4227-9165-f24927562fd3'::uuid, 'بكار خشبي — MJ-CAT-032', 'mj-cat-032', 20000, ARRAY['/products/mj-cat-032.jpg'], 'الطول: 50 سم'),
    ('051f3309-9adf-400b-af4a-3b79d796d7b4'::uuid, 'بكار خشبي — MJ-CAT-033', 'mj-cat-033', 10000, ARRAY['/products/mj-cat-033.jpg'], 'الطول: 35 سم'),
    ('f55906f1-3eac-4586-ac67-15526f47e2f0'::uuid, 'بكار خشبي — MJ-CAT-034', 'mj-cat-034', 15000, ARRAY['/products/mj-cat-034.jpg'], 'الطول: 50 سم'),
    ('3674cf3f-a098-44e1-8bf8-50e02dfc7fef'::uuid, 'بكار خشبي — MJ-CAT-035', 'mj-cat-035', 15000, ARRAY['/products/mj-cat-035.jpg'], 'الطول: 50 سم'),
    ('c9b3b3e4-64a6-46d3-914a-dc20bd71c7c6'::uuid, 'بكار خشبي — MJ-CAT-036', 'mj-cat-036', 20000, ARRAY['/products/mj-cat-036.jpg'], 'الطول: 50 سم'),
    ('be2175ab-afec-4a1e-9d88-8a1b9f8db037'::uuid, 'بكار خشبي — MJ-CAT-037', 'mj-cat-037', 10000, ARRAY['/products/mj-cat-037.jpg'], 'الطول: 35 سم'),
    ('cc3a53c3-e0d6-48eb-bec9-2bcc2956d65b'::uuid, 'بكار خشبي — MJ-CAT-038', 'mj-cat-038', 15000, ARRAY['/products/mj-cat-038.jpg'], 'الطول: 50 سم'),
    ('4ee028ad-91d7-42d5-993f-db49393a669d'::uuid, 'بكار خشبي — MJ-CAT-039', 'mj-cat-039', 15000, ARRAY['/products/mj-cat-039.jpg'], 'الطول: 50 سم'),
    ('3c1ec753-64df-430c-bf10-e6dfb033e7a6'::uuid, 'بكار خشبي — MJ-CAT-040', 'mj-cat-040', 15000, ARRAY['/products/mj-cat-040.jpg'], 'الطول: 40 سم'),
    ('9799e684-d0f8-4a9e-8483-8e702af68eb7'::uuid, 'بكار خشبي — MJ-CAT-041', 'mj-cat-041', 15000, ARRAY['/products/mj-cat-041.jpg'], 'الطول: 50 سم')
;

-- 1) Category (idempotent by unique slug).
INSERT INTO public.categories (name, slug)
VALUES ('بكارات خشبية', 'bakarat-khashabiya')
ON CONFLICT (slug) DO NOTHING;

-- 2) Products — pure INSERTs from the staged approved dataset.
INSERT INTO public.products (
    id, name, slug, description, price, images, category_id,
    is_active, public_approved, price_public,
    stock, material, dimensions, finishes, moq, lead_time
)
SELECT
    e.id, e.name, e.slug, NULL, e.price, e.images, c.id,
    true, true, true,
    NULL, NULL, e.dimensions, NULL, NULL, NULL
FROM _manjoor_expected_products e
CROSS JOIN (SELECT id FROM public.categories WHERE slug = 'bakarat-khashabiya') AS c
ON CONFLICT DO NOTHING;

-- 3) RECONCILIATION — raises before COMMIT (whole transaction rolls back)
--    unless the database now matches the approved catalog exactly:
--      a) every one of the 41 expected ids exists   (no insert silently skipped);
--      b) slug, name, price, length, images match the approved source records;
--      c) no unexpected product rows exist or were modified (verified-empty table).
DO $$
DECLARE
    v_missing  INTEGER;
    v_mismatch INTEGER;
    v_extra    INTEGER;
BEGIN
    SELECT count(*) INTO v_missing
      FROM _manjoor_expected_products e
      LEFT JOIN public.products p ON p.id = e.id
     WHERE p.id IS NULL;
    IF v_missing > 0 THEN
        RAISE EXCEPTION 'IMPORT INCOMPLETE: % expected products missing (an ON CONFLICT row was silently skipped?)', v_missing;
    END IF;

    SELECT count(*) INTO v_mismatch
      FROM _manjoor_expected_products e
      JOIN public.products p ON p.id = e.id
     WHERE p.slug IS DISTINCT FROM e.slug
        OR p.name IS DISTINCT FROM e.name
        OR p.price IS DISTINCT FROM e.price
        OR p.dimensions IS DISTINCT FROM e.dimensions
        OR p.images IS DISTINCT FROM e.images;
    IF v_mismatch > 0 THEN
        RAISE EXCEPTION 'IMPORT MISMATCH: % products differ from the approved source records (slug/name/price/length/images)', v_mismatch;
    END IF;

    SELECT count(*) INTO v_extra
      FROM public.products p
     WHERE NOT EXISTS (SELECT 1 FROM _manjoor_expected_products e WHERE e.id = p.id);
    IF v_extra > 0 THEN
        RAISE EXCEPTION 'UNEXPECTED PRODUCT ROWS: % rows exist outside the approved import set (table was verified empty)', v_extra;
    END IF;
END $$;

COMMIT;
