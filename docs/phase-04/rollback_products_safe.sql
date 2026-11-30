-- MANJOOR Phase 04 — NON-DESTRUCTIVE rollback for import_products.sql.
-- Use this variant AFTER wholesale requests (lead_items) reference the products.
-- Instead of deleting rows (blocked by the lead_items.product_id FK, and lossy),
-- it unpublishes exactly the 41 imported products:
--   is_active = false       → new submit_quote_request items are rejected
--                               ('product not approved');
--   public_approved = false → hidden from any public listing.
-- Product ids, the category, and ALL leads / lead_items history are preserved —
-- no customer inquiry is deleted. Idempotent; reverses by re-setting the two
-- flags to true. REVIEW ONLY — run only with explicit owner approval.

BEGIN;

UPDATE public.products
SET is_active = false, public_approved = false
WHERE id IN (
    '2cff2ae6-3e91-49db-a68f-98a9b73e4097',
    'c09cc28f-b0e2-47b6-b17d-db4d1216b705',
    '3e5f7b3c-4366-4ce6-843e-6c39f106b6a3',
    'a18d0faa-6840-4917-b1da-3d4e9c0fb42f',
    'e3c47525-f36d-42f9-a868-41e0964d00c0',
    '3eb7cf05-bbcd-4d0f-bdb4-5b8126878339',
    '9fd5d538-26f7-4bb3-bf70-387d2287c845',
    '2c0c5b63-eb1d-40de-aaee-a06395640900',
    '6a763bba-a702-4294-abce-0730dee0356c',
    '6de6046e-9266-46ac-aa7d-72fa421d75d0',
    '7dd59047-fcca-4955-89de-b5ce5f1036c5',
    '136ba0c3-dce6-4aa4-b03f-f869051aff36',
    'c69978cd-c332-481b-9402-6c23605186e8',
    '96865a7c-7f86-4133-bfd6-eab57beff577',
    '265c6e87-0699-4c2d-af5e-6c7460e2db68',
    'f6f288b0-5f17-4d27-b6a0-726ef42e9739',
    '3f8b2da5-7247-49bd-946c-03dfa67d2e40',
    'cf15b2ba-ea2b-434a-bb82-0b4273d808ca',
    'bd63893e-2aa0-4023-bca5-907c235d23c0',
    'aa87578a-6e9a-434f-aaae-641fb20be18b',
    'f77fb73b-fe59-47d4-9ad0-c06e12906a51',
    'b9e09ae8-57c1-4578-8915-46e622d7ede3',
    '38663819-d501-4d62-956d-3169649cce43',
    'f7c60423-cfaa-4ca5-b596-1f3992191232',
    '9a03dd80-efea-45b2-88ca-84532888fc2a',
    '3c62d7ba-3d72-45c5-9968-7a849bdc29dc',
    'cfad057a-79fa-46cf-8832-430288063f63',
    '0a0dc373-cf97-4f44-9525-f411811992f8',
    '2761ec84-1c8d-47c6-b824-082f79da7385',
    '80980723-42dd-4efa-9bee-39aebe0de4ec',
    '75af77f2-0aa2-4049-951d-d7b629144d45',
    '793c9284-dfdc-4227-9165-f24927562fd3',
    '051f3309-9adf-400b-af4a-3b79d796d7b4',
    'f55906f1-3eac-4586-ac67-15526f47e2f0',
    '3674cf3f-a098-44e1-8bf8-50e02dfc7fef',
    'c9b3b3e4-64a6-46d3-914a-dc20bd71c7c6',
    'be2175ab-afec-4a1e-9d88-8a1b9f8db037',
    'cc3a53c3-e0d6-48eb-bec9-2bcc2956d65b',
    '4ee028ad-91d7-42d5-993f-db49393a669d',
    '3c1ec753-64df-430c-bf10-e6dfb033e7a6',
    '9799e684-d0f8-4a9e-8483-8e702af68eb7'
);

-- Reconciliation: none of the 41 imported products may remain active/approved.
DO $$
DECLARE
    v_remaining INTEGER;
BEGIN
    SELECT count(*) INTO v_remaining
      FROM public.products
     WHERE id IN (
    '2cff2ae6-3e91-49db-a68f-98a9b73e4097',
    'c09cc28f-b0e2-47b6-b17d-db4d1216b705',
    '3e5f7b3c-4366-4ce6-843e-6c39f106b6a3',
    'a18d0faa-6840-4917-b1da-3d4e9c0fb42f',
    'e3c47525-f36d-42f9-a868-41e0964d00c0',
    '3eb7cf05-bbcd-4d0f-bdb4-5b8126878339',
    '9fd5d538-26f7-4bb3-bf70-387d2287c845',
    '2c0c5b63-eb1d-40de-aaee-a06395640900',
    '6a763bba-a702-4294-abce-0730dee0356c',
    '6de6046e-9266-46ac-aa7d-72fa421d75d0',
    '7dd59047-fcca-4955-89de-b5ce5f1036c5',
    '136ba0c3-dce6-4aa4-b03f-f869051aff36',
    'c69978cd-c332-481b-9402-6c23605186e8',
    '96865a7c-7f86-4133-bfd6-eab57beff577',
    '265c6e87-0699-4c2d-af5e-6c7460e2db68',
    'f6f288b0-5f17-4d27-b6a0-726ef42e9739',
    '3f8b2da5-7247-49bd-946c-03dfa67d2e40',
    'cf15b2ba-ea2b-434a-bb82-0b4273d808ca',
    'bd63893e-2aa0-4023-bca5-907c235d23c0',
    'aa87578a-6e9a-434f-aaae-641fb20be18b',
    'f77fb73b-fe59-47d4-9ad0-c06e12906a51',
    'b9e09ae8-57c1-4578-8915-46e622d7ede3',
    '38663819-d501-4d62-956d-3169649cce43',
    'f7c60423-cfaa-4ca5-b596-1f3992191232',
    '9a03dd80-efea-45b2-88ca-84532888fc2a',
    '3c62d7ba-3d72-45c5-9968-7a849bdc29dc',
    'cfad057a-79fa-46cf-8832-430288063f63',
    '0a0dc373-cf97-4f44-9525-f411811992f8',
    '2761ec84-1c8d-47c6-b824-082f79da7385',
    '80980723-42dd-4efa-9bee-39aebe0de4ec',
    '75af77f2-0aa2-4049-951d-d7b629144d45',
    '793c9284-dfdc-4227-9165-f24927562fd3',
    '051f3309-9adf-400b-af4a-3b79d796d7b4',
    'f55906f1-3eac-4586-ac67-15526f47e2f0',
    '3674cf3f-a098-44e1-8bf8-50e02dfc7fef',
    'c9b3b3e4-64a6-46d3-914a-dc20bd71c7c6',
    'be2175ab-afec-4a1e-9d88-8a1b9f8db037',
    'cc3a53c3-e0d6-48eb-bec9-2bcc2956d65b',
    '4ee028ad-91d7-42d5-993f-db49393a669d',
    '3c1ec753-64df-430c-bf10-e6dfb033e7a6',
    '9799e684-d0f8-4a9e-8483-8e702af68eb7'
     )
       AND (is_active OR public_approved);
    IF v_remaining > 0 THEN
        RAISE EXCEPTION 'SAFE ROLLBACK INCOMPLETE: % imported products still active/approved', v_remaining;
    END IF;
END $$;

COMMIT;
