// Phase 08 — dedicated import for the NEW product MJ-CAT-043.
//
// The MJ-CAT-043 folder's files are correctly named for 043 (the task's "042"
// warning did not match reality — discovered actual filenames first):
//   MJ-CAT-043-a.png  (edited, primary)
//   MJ-CAT-043.jpeg   (original, secondary)
// A dedicated importer keeps 043 isolated from the generic importer (which would
// reference a non-existent /products/mj-cat-043.jpg original). It never touches
// other products or the source files.
//
// Same optimization conventions as scripts/import-product-images.mjs
// (WebP, max width 1600, quality 82, no crop → shapes/colors/finishes unchanged).
// Run: `node scripts/import-mj-cat-043.mjs`.
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "incoming-products", "review", "photos_numbered", "products", "MJ-CAT-043");
const OUT = join(ROOT, "public", "products");

const MAX_WIDTH = 1600;
const WEBP_QUALITY = 82;

const JOBS = [
  { src: "MJ-CAT-043-a.png", out: "mj-cat-043-a.webp", role: "primary (edited)" },
  { src: "MJ-CAT-043.jpeg", out: "mj-cat-043.webp", role: "secondary (original)" },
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
  console.log("MJ-CAT-043 assets written. Source files untouched.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
