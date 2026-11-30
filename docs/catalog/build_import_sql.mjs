/**
 * Phase 04 — generate the idempotent products import + rollback SQL from the
 * verified dataset (docs/catalog/PRODUCT_CATALOG_REVIEW.json) and the stable
 * UUID map (docs/catalog/uuid-map.json).
 *
 * Output:
 *   docs/phase-04/import_products.sql   — REVIEW ONLY, not applied
 *   docs/phase-04/rollback_products.sql — full undo of the import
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

const header = `-- MANJOOR Phase 04 — import of the 41 verified wholesale products.
-- REVIEW ONLY — do NOT apply without explicit owner approval.
-- Target project: ovkhxhuucxisevuvmuoz (public schema, live tables verified EMPTY 2026-11-30).
-- Idempotent: re-running performs no changes (ON CONFLICT DO NOTHING on id and slug).
-- Source dataset: docs/catalog/PRODUCT_CATALOG_REVIEW.json (all rows VERIFIED;
-- MJ-CAT-022/023 owner-confirmed via WhatsApp screenshot 2026-11-30).
-- Prices are per-piece IQD, preliminary and negotiable by quantity. Only factual
-- attributes are written (name, slug, price, length); description/material/finishes/
-- moq/stock/lead_time stay NULL — nothing is invented.

BEGIN;

-- 1) Category (idempotent by unique slug).
INSERT INTO public.categories (name, slug)
VALUES ('${CATEGORY_NAME}', '${CATEGORY_SLUG}')
ON CONFLICT (slug) DO NOTHING;

-- 2) Products. Explicit ids come from docs/catalog/uuid-map.json so that the
-- frontend static catalog (src/content/wholesale-catalog.ts) resolves the same
-- productId before and after this import.
INSERT INTO public.products (
    id, name, slug, description, price, images, category_id,
    is_active, public_approved, price_public,
    stock, material, dimensions, finishes, moq, lead_time
)
SELECT
    p.id, p.name, p.slug, NULL, p.price, p.images, c.id,
    true, true, true,
    NULL, NULL, p.dimensions, NULL, NULL, NULL
FROM (VALUES
`;

const rows = products
  .map((p) => {
    const line = `    ('${uuidMap[p.catalogId]}'::uuid, '${title(p.catalogId)}', '${slug(p.catalogId)}', ${p.priceIqd}, ARRAY['/products/${slug(p.catalogId)}.jpg'], 'الطول: ${p.lengthCm} سم')`;
    return line;
  })
  .join(",\n");

const mid = `
) AS p(id, name, slug, price, images, dimensions)
CROSS JOIN (SELECT id FROM public.categories WHERE slug = '${CATEGORY_SLUG}') AS c
ON CONFLICT DO NOTHING;

COMMIT;
`;

writeFileSync(join(root, "docs/phase-04/import_products.sql"), header + rows + mid, "utf8");

const rollback = `-- MANJOOR Phase 04 — rollback for import_products.sql.
-- REVIEW ONLY — run only if the import must be undone, and only BEFORE any
-- wholesale request references these products (lead_items.product_id FK would
-- block deletion once requests exist).

BEGIN;

DELETE FROM public.products WHERE id IN (
${products.map((p) => `    '${uuidMap[p.catalogId]}'`).join(",\n")}
);

-- Remove the category only if no other products reference it.
DELETE FROM public.categories
WHERE slug = '${CATEGORY_SLUG}'
  AND NOT EXISTS (SELECT 1 FROM public.products WHERE category_id = public.categories.id);

COMMIT;
`;

writeFileSync(join(root, "docs/phase-04/rollback_products.sql"), rollback, "utf8");

console.log(`import_products.sql: ${products.length} product rows`);
console.log("rollback_products.sql written");
