/**
 * MANJOOR wholesale catalog — the 41 verified workshop models (Phase 04).
 *
 * Generated from docs/catalog/PRODUCT_CATALOG_REVIEW.json (all rows VERIFIED;
 * MJ-CAT-022/023 owner-confirmed 2026-11-30). Do not edit by hand — update the
 * dataset and re-run docs/catalog/build_catalog_module.mjs.
 *
 * `productId` values are the stable UUIDs the database import will insert, so
 * wholesale-request lines resolve now (static catalog) and after the import
 * (public.products). Prices are per-piece IQD, preliminary and negotiable.
 */
export interface WholesaleModel {
  /** Stable UUID — matches public.products.id after the import. */
  productId: string;
  /** Catalog identifier, e.g. MJ-CAT-001. */
  id: string;
  slug: string;
  title: string;
  lengthCm: number;
  priceIqd: number;
  image: string;
  /** Original WhatsApp media file — audit reference, never rendered. */
  sourceFile: string;
}

export const WHOLESALE_LENGTHS = [30, 35, 40, 45, 50, 60] as const;

export type WholesaleSort = "id" | "price-asc" | "price-desc" | "length-asc" | "length-desc";

export const WHOLESALE_MODELS: WholesaleModel[] = [
  { productId: "2cff2ae6-3e91-49db-a68f-98a9b73e4097", id: "MJ-CAT-001", slug: "mj-cat-001", title: "بكار خشبي — MJ-CAT-001", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-001.jpg", sourceFile: "06c34a4c-9eb7-4778-8533-eda18ef2267b.jfif" },
  { productId: "c09cc28f-b0e2-47b6-b17d-db4d1216b705", id: "MJ-CAT-002", slug: "mj-cat-002", title: "بكار خشبي — MJ-CAT-002", lengthCm: 60, priceIqd: 35000, image: "/products/mj-cat-002.jpg", sourceFile: "1dc017cb-b642-49f3-9225-698970248116.jfif" },
  { productId: "3e5f7b3c-4366-4ce6-843e-6c39f106b6a3", id: "MJ-CAT-003", slug: "mj-cat-003", title: "بكار خشبي — MJ-CAT-003", lengthCm: 50, priceIqd: 25000, image: "/products/mj-cat-003.jpg", sourceFile: "1deb79ad-9da9-4342-8d02-5d00edb3f710.jfif" },
  { productId: "a18d0faa-6840-4917-b1da-3d4e9c0fb42f", id: "MJ-CAT-004", slug: "mj-cat-004", title: "بكار خشبي — MJ-CAT-004", lengthCm: 50, priceIqd: 25000, image: "/products/mj-cat-004.jpg", sourceFile: "84c8f148-15a9-492a-812f-a2efc8b3c2d7.jfif" },
  { productId: "e3c47525-f36d-42f9-a868-41e0964d00c0", id: "MJ-CAT-005", slug: "mj-cat-005", title: "بكار خشبي — MJ-CAT-005", lengthCm: 50, priceIqd: 20000, image: "/products/mj-cat-005.jpg", sourceFile: "fe82a6e2-925a-423d-80b4-0865890c7696.jfif" },
  { productId: "3eb7cf05-bbcd-4d0f-bdb4-5b8126878339", id: "MJ-CAT-006", slug: "mj-cat-006", title: "بكار خشبي — MJ-CAT-006", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-006.jpg", sourceFile: "c3a129c7-65c6-4dad-aab7-d4319aba6a16.jfif" },
  { productId: "9fd5d538-26f7-4bb3-bf70-387d2287c845", id: "MJ-CAT-007", slug: "mj-cat-007", title: "بكار خشبي — MJ-CAT-007", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-007.jpg", sourceFile: "f868a501-71f4-4034-a9f3-882f8cbcb2eb.jfif" },
  { productId: "2c0c5b63-eb1d-40de-aaee-a06395640900", id: "MJ-CAT-008", slug: "mj-cat-008", title: "بكار خشبي — MJ-CAT-008", lengthCm: 45, priceIqd: 15000, image: "/products/mj-cat-008.jpg", sourceFile: "747eb2f6-2934-44ca-bdbb-3878b417261e.jfif" },
  { productId: "6a763bba-a702-4294-abce-0730dee0356c", id: "MJ-CAT-009", slug: "mj-cat-009", title: "بكار خشبي — MJ-CAT-009", lengthCm: 50, priceIqd: 20000, image: "/products/mj-cat-009.jpg", sourceFile: "7a71d168-baa6-42b6-9222-58c8ebbbf26b.jfif" },
  { productId: "6de6046e-9266-46ac-aa7d-72fa421d75d0", id: "MJ-CAT-010", slug: "mj-cat-010", title: "بكار خشبي — MJ-CAT-010", lengthCm: 40, priceIqd: 10000, image: "/products/mj-cat-010.jpg", sourceFile: "08ed90db-f2ec-4487-b98c-b3ccdacc3efb.jfif" },
  { productId: "7dd59047-fcca-4955-89de-b5ce5f1036c5", id: "MJ-CAT-011", slug: "mj-cat-011", title: "بكار خشبي — MJ-CAT-011", lengthCm: 50, priceIqd: 20000, image: "/products/mj-cat-011.jpg", sourceFile: "b0d158d5-d6c1-4126-9b3f-6c345c253ab4.jfif" },
  { productId: "136ba0c3-dce6-4aa4-b03f-f869051aff36", id: "MJ-CAT-012", slug: "mj-cat-012", title: "بكار خشبي — MJ-CAT-012", lengthCm: 50, priceIqd: 20000, image: "/products/mj-cat-012.jpg", sourceFile: "29ed49c1-47f5-4233-8638-5b89f187d818.jfif" },
  { productId: "c69978cd-c332-481b-9402-6c23605186e8", id: "MJ-CAT-013", slug: "mj-cat-013", title: "بكار خشبي — MJ-CAT-013", lengthCm: 45, priceIqd: 15000, image: "/products/mj-cat-013.jpg", sourceFile: "ea85c7a9-57a8-4ff6-8ccd-465cc10cc27e.jfif" },
  { productId: "96865a7c-7f86-4133-bfd6-eab57beff577", id: "MJ-CAT-014", slug: "mj-cat-014", title: "بكار خشبي — MJ-CAT-014", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-014.jpg", sourceFile: "61cd2c30-fdec-4790-97c5-de378909aa23.jfif" },
  { productId: "265c6e87-0699-4c2d-af5e-6c7460e2db68", id: "MJ-CAT-015", slug: "mj-cat-015", title: "بكار خشبي — MJ-CAT-015", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-015.jpg", sourceFile: "75eb72bf-ab96-42c6-9cad-25225913697a.jfif" },
  { productId: "f6f288b0-5f17-4d27-b6a0-726ef42e9739", id: "MJ-CAT-016", slug: "mj-cat-016", title: "بكار خشبي — MJ-CAT-016", lengthCm: 50, priceIqd: 20000, image: "/products/mj-cat-016.jpg", sourceFile: "e9f8f052-d872-49eb-a013-a499e18446da.jfif" },
  { productId: "3f8b2da5-7247-49bd-946c-03dfa67d2e40", id: "MJ-CAT-017", slug: "mj-cat-017", title: "بكار خشبي — MJ-CAT-017", lengthCm: 40, priceIqd: 15000, image: "/products/mj-cat-017.jpg", sourceFile: "18a405a2-0e78-418b-910d-7803375b1b6c.jfif" },
  { productId: "cf15b2ba-ea2b-434a-bb82-0b4273d808ca", id: "MJ-CAT-018", slug: "mj-cat-018", title: "بكار خشبي — MJ-CAT-018", lengthCm: 45, priceIqd: 15000, image: "/products/mj-cat-018.jpg", sourceFile: "1c5b81f2-a879-48ef-a4ba-2d1bb6ba06af.jfif" },
  { productId: "bd63893e-2aa0-4023-bca5-907c235d23c0", id: "MJ-CAT-019", slug: "mj-cat-019", title: "بكار خشبي — MJ-CAT-019", lengthCm: 50, priceIqd: 20000, image: "/products/mj-cat-019.jpg", sourceFile: "6dcb11f1-f085-4c03-818d-f039e214ffaf.jfif" },
  { productId: "aa87578a-6e9a-434f-aaae-641fb20be18b", id: "MJ-CAT-020", slug: "mj-cat-020", title: "بكار خشبي — MJ-CAT-020", lengthCm: 45, priceIqd: 15000, image: "/products/mj-cat-020.jpg", sourceFile: "613619e9-0165-4f2a-be1a-2d67547f97af.jfif" },
  { productId: "f77fb73b-fe59-47d4-9ad0-c06e12906a51", id: "MJ-CAT-021", slug: "mj-cat-021", title: "بكار خشبي — MJ-CAT-021", lengthCm: 40, priceIqd: 12000, image: "/products/mj-cat-021.jpg", sourceFile: "4f638015-a5f9-4e7b-92c0-bbf9405bd75f.jfif" },
  { productId: "b9e09ae8-57c1-4578-8915-46e622d7ede3", id: "MJ-CAT-022", slug: "mj-cat-022", title: "بكار خشبي — MJ-CAT-022", lengthCm: 40, priceIqd: 10000, image: "/products/mj-cat-022.jpg", sourceFile: "4d2a18cd-ac6a-40be-8096-3ca5ab7fce87.jfif" },
  { productId: "38663819-d501-4d62-956d-3169649cce43", id: "MJ-CAT-023", slug: "mj-cat-023", title: "بكار خشبي — MJ-CAT-023", lengthCm: 40, priceIqd: 15000, image: "/products/mj-cat-023.jpg", sourceFile: "c0899c55-3780-461d-82f2-cbbee24340f0.jfif" },
  { productId: "f7c60423-cfaa-4ca5-b596-1f3992191232", id: "MJ-CAT-024", slug: "mj-cat-024", title: "بكار خشبي — MJ-CAT-024", lengthCm: 40, priceIqd: 10000, image: "/products/mj-cat-024.jpg", sourceFile: "36b96931-6727-411b-826b-f25f719cfcec.jfif" },
  { productId: "9a03dd80-efea-45b2-88ca-84532888fc2a", id: "MJ-CAT-025", slug: "mj-cat-025", title: "بكار خشبي — MJ-CAT-025", lengthCm: 40, priceIqd: 15000, image: "/products/mj-cat-025.jpg", sourceFile: "43bd85bd-31f1-4883-a0b7-8172320ab3ca.jfif" },
  { productId: "3c62d7ba-3d72-45c5-9968-7a849bdc29dc", id: "MJ-CAT-026", slug: "mj-cat-026", title: "بكار خشبي — MJ-CAT-026", lengthCm: 30, priceIqd: 10000, image: "/products/mj-cat-026.jpg", sourceFile: "4969c09a-485a-4d49-a3b6-d1c7b5b0fba9.jfif" },
  { productId: "cfad057a-79fa-46cf-8832-430288063f63", id: "MJ-CAT-027", slug: "mj-cat-027", title: "بكار خشبي — MJ-CAT-027", lengthCm: 30, priceIqd: 10000, image: "/products/mj-cat-027.jpg", sourceFile: "b39cd4be-9cca-4b3b-99ca-130d04e90d52.jfif" },
  { productId: "0a0dc373-cf97-4f44-9525-f411811992f8", id: "MJ-CAT-028", slug: "mj-cat-028", title: "بكار خشبي — MJ-CAT-028", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-028.jpg", sourceFile: "929bc534-8b51-420c-8621-9ff39c79f369.jfif" },
  { productId: "2761ec84-1c8d-47c6-b824-082f79da7385", id: "MJ-CAT-029", slug: "mj-cat-029", title: "بكار خشبي — MJ-CAT-029", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-029.jpg", sourceFile: "b405f5f8-ca43-48d9-bb5d-001ea5f1b02a.jfif" },
  { productId: "80980723-42dd-4efa-9bee-39aebe0de4ec", id: "MJ-CAT-030", slug: "mj-cat-030", title: "بكار خشبي — MJ-CAT-030", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-030.jpg", sourceFile: "005ae776-5308-4a9f-8315-02cdd1b2f99e.jfif" },
  { productId: "75af77f2-0aa2-4049-951d-d7b629144d45", id: "MJ-CAT-031", slug: "mj-cat-031", title: "بكار خشبي — MJ-CAT-031", lengthCm: 40, priceIqd: 12000, image: "/products/mj-cat-031.jpg", sourceFile: "42258551-194a-411f-9ac9-d3eebc41cd46.jfif" },
  { productId: "793c9284-dfdc-4227-9165-f24927562fd3", id: "MJ-CAT-032", slug: "mj-cat-032", title: "بكار خشبي — MJ-CAT-032", lengthCm: 50, priceIqd: 20000, image: "/products/mj-cat-032.jpg", sourceFile: "ef3b2b53-8f0f-42be-8e3a-cf2e79dd3aed.jfif" },
  { productId: "051f3309-9adf-400b-af4a-3b79d796d7b4", id: "MJ-CAT-033", slug: "mj-cat-033", title: "بكار خشبي — MJ-CAT-033", lengthCm: 35, priceIqd: 10000, image: "/products/mj-cat-033.jpg", sourceFile: "92e97f7b-751a-4292-ab22-62f3b9e8b8dd.jfif" },
  { productId: "f55906f1-3eac-4586-ac67-15526f47e2f0", id: "MJ-CAT-034", slug: "mj-cat-034", title: "بكار خشبي — MJ-CAT-034", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-034.jpg", sourceFile: "3fd9603c-e6cc-4b8a-99ac-ce6993243b20.jfif" },
  { productId: "3674cf3f-a098-44e1-8bf8-50e02dfc7fef", id: "MJ-CAT-035", slug: "mj-cat-035", title: "بكار خشبي — MJ-CAT-035", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-035.jpg", sourceFile: "8186a732-bca0-4f44-b9e0-cf8d0fafee25.jfif" },
  { productId: "c9b3b3e4-64a6-46d3-914a-dc20bd71c7c6", id: "MJ-CAT-036", slug: "mj-cat-036", title: "بكار خشبي — MJ-CAT-036", lengthCm: 50, priceIqd: 20000, image: "/products/mj-cat-036.jpg", sourceFile: "f5331ce5-4c43-45dc-beee-49d1eae1f17e.jfif" },
  { productId: "be2175ab-afec-4a1e-9d88-8a1b9f8db037", id: "MJ-CAT-037", slug: "mj-cat-037", title: "بكار خشبي — MJ-CAT-037", lengthCm: 35, priceIqd: 10000, image: "/products/mj-cat-037.jpg", sourceFile: "06bd0ece-afde-40fe-b0f6-39bc52448fd8.jfif" },
  { productId: "cc3a53c3-e0d6-48eb-bec9-2bcc2956d65b", id: "MJ-CAT-038", slug: "mj-cat-038", title: "بكار خشبي — MJ-CAT-038", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-038.jpg", sourceFile: "3c95fc77-932f-4fee-8542-06d76681eb0b.jfif" },
  { productId: "4ee028ad-91d7-42d5-993f-db49393a669d", id: "MJ-CAT-039", slug: "mj-cat-039", title: "بكار خشبي — MJ-CAT-039", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-039.jpg", sourceFile: "a5efa800-cbf1-4019-9a7d-15a83431ffda.jfif" },
  { productId: "3c1ec753-64df-430c-bf10-e6dfb033e7a6", id: "MJ-CAT-040", slug: "mj-cat-040", title: "بكار خشبي — MJ-CAT-040", lengthCm: 40, priceIqd: 15000, image: "/products/mj-cat-040.jpg", sourceFile: "e7811ada-32e9-4149-b862-b606bc91c219.jfif" },
  { productId: "9799e684-d0f8-4a9e-8483-8e702af68eb7", id: "MJ-CAT-041", slug: "mj-cat-041", title: "بكار خشبي — MJ-CAT-041", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-041.jpg", sourceFile: "149bd947-381e-44fd-8712-6ca45da0eb96.jfif" },
  // Phase 08 additions — owner-confirmed length/price. Edited `-a` images are
  // WebP; the `image` field is the secondary (original) and the primary comes
  // from the gallery override in product-gallery.ts. Source files were named for
  // the previous product id (owner override); see docs/phase-08 reports.
  { productId: "064561a9-0c1c-4837-8131-460432301f5b", id: "MJ-CAT-042", slug: "mj-cat-042", title: "بكار خشبي — MJ-CAT-042", lengthCm: 50, priceIqd: 20000, image: "/products/mj-cat-042.webp", sourceFile: "MJ-CAT-041-a.png (owner override → MJ-CAT-042)" },
  { productId: "6ecdcbab-2e8e-4a22-9f7a-71d41589f239", id: "MJ-CAT-043", slug: "mj-cat-043", title: "بكار خشبي — MJ-CAT-043", lengthCm: 50, priceIqd: 25000, image: "/products/mj-cat-043.webp", sourceFile: "MJ-CAT-043-a.png" },
  // Single edited image, no secondary — `image` is the primary WebP itself.
  { productId: "da5f20ae-0401-44ea-a445-214e9af8babc", id: "MJ-CAT-044", slug: "mj-cat-044", title: "بكار خشبي — MJ-CAT-044", lengthCm: 50, priceIqd: 25000, image: "/products/mj-cat-044-a.webp", sourceFile: "MJ-CAT-044-a.png" },
  // Phase 09 — new products, single edited image each (primary only, no secondary).
  { productId: "85af6947-0183-4658-bd07-ec3393836fe0", id: "MJ-CAT-045", slug: "mj-cat-045", title: "بكار خشبي — MJ-CAT-045", lengthCm: 50, priceIqd: 20000, image: "/products/mj-cat-045-a.webp", sourceFile: "MJ-CAT-045-a.png" },
  { productId: "2dd40a52-6c02-4ce6-b7e8-9faadaa37d11", id: "MJ-CAT-046", slug: "mj-cat-046", title: "بكار خشبي — MJ-CAT-046", lengthCm: 50, priceIqd: 15000, image: "/products/mj-cat-046-a.webp", sourceFile: "MJ-CAT-046-a.png" },
  { productId: "7fe329e5-29b8-41ad-86f7-208c63ad5311", id: "MJ-CAT-047", slug: "mj-cat-047", title: "بكار خشبي — MJ-CAT-047", lengthCm: 60, priceIqd: 35000, image: "/products/mj-cat-047-a.webp", sourceFile: "MJ-CAT-047-a.png" },
];

export function wholesaleModelBySlug(slug: string): WholesaleModel | undefined {
  return WHOLESALE_MODELS.find((m) => m.slug === slug);
}

export function wholesaleModelByProductId(productId: string): WholesaleModel | undefined {
  return WHOLESALE_MODELS.find((m) => m.productId === productId);
}

const AR_DIGITS: Record<string, string> = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };

export interface WholesaleFilter {
  search?: string;
  lengthCm?: number | null;
  sort?: WholesaleSort;
}

/** Search matches the model identifier (MJ-CAT-001 / 001 / ٠٠١); filter and sort use verified attributes only. */
export function filterWholesaleModels(models: WholesaleModel[], options: WholesaleFilter): WholesaleModel[] {
  const query = (options.search ?? "").trim().toLowerCase().replace(/[٠-٩]/g, (d) => AR_DIGITS[d] ?? d);
  const next = models.filter((m) => {
    if (options.lengthCm != null && m.lengthCm !== options.lengthCm) return false;
    if (!query) return true;
    return m.id.toLowerCase().includes(query) || m.slug.includes(query);
  });
  const byId = (a: WholesaleModel, b: WholesaleModel) => a.id.localeCompare(b.id);
  return [...next].sort((a, b) => {
    switch (options.sort) {
      case "price-asc": return a.priceIqd - b.priceIqd || byId(a, b);
      case "price-desc": return b.priceIqd - a.priceIqd || byId(a, b);
      case "length-asc": return a.lengthCm - b.lengthCm || byId(a, b);
      case "length-desc": return b.lengthCm - a.lengthCm || byId(a, b);
      default: return byId(a, b);
    }
  });
}
