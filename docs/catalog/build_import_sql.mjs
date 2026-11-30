/**
 * Phase 04 — generate the idempotent products import + rollback SQL from the
 * verified dataset (docs/catalog/PRODUCT_CATALOG_REVIEW.json) and the stable
 * UUID map (docs/catalog/uuid-map.json).
 *
 * Output:
 *   docs/phase-04/import_products.sql         — REVIEW ONLY, not applied;
 *                                               includes strict in-transaction
 *                                               reconciliation (fails before
 *                                               COMMIT on any inconsistency)
 *   docs/phase-04/rollback_products.sql       — full undo of the import
 *                                               (destructive; only BEFORE any
 *                                               wholesale request references
 *                                               the products)
 *   docs/phase-04/rollback_products_safe.sql  — non-destructive unpublish
 *                                               (AFTER requests exist; keeps
 *                                               ids, category, leads, lead_items)
 *
 * Only columns that exist on the live project (verified 2026-11-30 via a
 * read-only schema check) are used. No invented attributes: description,
 * material, finishes, moq, stock and lead_time stay NULL.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const review = JSON.parse(readFileSync(join(root, "docs/catalog/PRODUCT_CATALOG_REVIEW.json"), "utf8"));
const uuidMap = JSON.parse(readFileSync(join(root, "docs/catalog/uuid-map.json"), "utf8"));

const CATEGORY_NAME = "بكارات خشبية";
const CATEGORY_SLUG = "bakarat-khashabiya";

const products = review.products
  .filter((p) => p.status === "VERIFIED")
  .sort((a, b) => a.catalogId.localeCompare(b.catalogId));

if (products.length !== 41) throw new Error(`expected 41 VERIFIED products, got ${products.length}`);
for (const p of products) {
  if (!uuidMap[p.catalogId]) throw new Error(`missing uuid for ${p.catalogId}`);
  if (!Number.isInteger(p.lengthCm) || !Number.isInteger(p.priceIqd)) {
    throw new Error(`bad numeric data for ${p.catalogId}`);
  }
}

const slug = (id) => id.toLowerCase();
const title = (id) => `بكار خشبي — ${id}`;

const expectedRow = (p) =>
  `    ('${uuidMap[p.catalogId]}'::uuid, '${title(p.catalogId)}', '${slug(p.catalogId)}', ${p.priceIqd}, ARRAY['/products/${slug(p.catalogId)}.jpg'], 'الطول: ${p.lengthCm} سم')`;

const idList = products.map((p) => `    '${uuidMap[p.catalogId]}'`).join(",\n");

const header = `-- MANJOOR Phase 04 — import of the 41 verified wholesale products.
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
`;

const rows = products.map(expectedRow).join(",\n");

const mid = `
;

-- 1) Category (idempotent by unique slug).
INSERT INTO public.categories (name, slug)
VALUES ('${CATEGORY_NAME}', '${CATEGORY_SLUG}')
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
CROSS JOIN (SELECT id FROM public.categories WHERE slug = '${CATEGORY_SLUG}') AS c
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
`;

writeFileSync(join(root, "docs/phase-04/import_products.sql"), header + rows + mid, "utf8");

const rollback = `-- MANJOOR Phase 04 — rollback for import_products.sql (DESTRUCTIVE variant).
-- REVIEW ONLY — run only if the import must be undone, and only BEFORE any
-- wholesale request references these products (lead_items.product_id FK would
-- block deletion once requests exist). AFTER requests exist, use
-- rollback_products_safe.sql instead (unpublish, keep history).

BEGIN;

DELETE FROM public.products WHERE id IN (
${idList}
);

-- Remove the category only if no other products reference it.
DELETE FROM public.categories
WHERE slug = '${CATEGORY_SLUG}'
  AND NOT EXISTS (SELECT 1 FROM public.products WHERE category_id = public.categories.id);

COMMIT;
`;

writeFileSync(join(root, "docs/phase-04/rollback_products.sql"), rollback, "utf8");

const safeRollback = `-- MANJOOR Phase 04 — NON-DESTRUCTIVE rollback for import_products.sql.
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
${idList}
);

-- Reconciliation: none of the 41 imported products may remain active/approved.
DO $$
DECLARE
    v_remaining INTEGER;
BEGIN
    SELECT count(*) INTO v_remaining
      FROM public.products
     WHERE id IN (
${idList}
     )
       AND (is_active OR public_approved);
    IF v_remaining > 0 THEN
        RAISE EXCEPTION 'SAFE ROLLBACK INCOMPLETE: % imported products still active/approved', v_remaining;
    END IF;
END $$;

COMMIT;
`;

writeFileSync(join(root, "docs/phase-04/rollback_products_safe.sql"), safeRollback, "utf8");

console.log(`import_products.sql: ${products.length} product rows (with in-transaction reconciliation)`);
console.log("rollback_products.sql written (destructive, pre-orders)");
console.log("rollback_products_safe.sql written (non-destructive, post-orders)");
