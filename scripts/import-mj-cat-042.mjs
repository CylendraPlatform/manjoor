// Phase 08 — dedicated import for the NEW product MJ-CAT-042.
//
// Owner override: the files inside the MJ-CAT-042 folder are named with the
// `MJ-CAT-041` stem but belong to MJ-CAT-042. The generic importer derives
// output names from the source stem, which would collide with the real
// MJ-CAT-041 assets — so this product is imported on its own, writing
// MJ-CAT-042-named outputs. It never touches MJ-CAT-041 or the source files.
//
// Same optimization conventions as scripts/import-product-images.mjs
// (WebP, max width 1600, quality 82, no crop → shapes/colors/finishes unchanged).
// Run: `node scripts/import-mj-cat-042.mjs`.
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "incoming-products", "review", "photos_numbered", "products", "MJ-CAT-042");
const OUT = join(ROOT, "public", "products");

const MAX_WIDTH = 1600;
const WEBP_QUALITY = 82;

// Owner-confirmed source → output mapping (source stem says 041, product is 042).
const JOBS = [
  { src: "MJ-CAT-041-a.png", out: "mj-cat-042-a.webp", role: "primary (edited)" },
  { src: "MJ-CAT-041.jpg", out: "mj-cat-042.webp", role: "secondary (original)" },
];

async function optimize(srcPath, outPath) {
  await sharp(srcPath)
    .rotate()
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toFile(outPath);
}

async function run() {
  if (!existsSync(SRC)) throw new Error(`Source directory missing: ${SRC}`);
  for (const job of JOBS) {
    const srcPath = join(SRC, job.src);
    if (!existsSync(srcPath)) throw new Error(`Missing source image: ${srcPath}`);
    const outPath = join(OUT, job.out);
    await optimize(srcPath, outPath);
    console.log(`${job.role}: ${job.src} -> public/products/${job.out}`);
  }
  console.log("MJ-CAT-042 assets written. Source files untouched.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
