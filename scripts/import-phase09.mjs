// Phase 09 — catalog expansion import.
//
// Two kinds of jobs, same optimization conventions as
// scripts/import-product-images.mjs (WebP, max width 1600, quality 82, no crop
// → shapes/colors/finishes unchanged; `.rotate()` applies EXIF orientation):
//
//   1. New products MJ-CAT-045/046/047 — one professionally edited image each
//      (`-a.png`), primary only, no secondary.
//   2. Primary-image replacements for existing MJ-CAT-002/006/011/035 — the
//      owner-selected `-a.png` becomes the new primary `-a.webp`. For 002/006/011
//      this overwrites the Phase 08 `-a.webp` (unmerged/undeployed — never served,
//      so no stale-cache rename is needed); 035 gains a new `-a.webp`.
//
// Source `-a.png` files are never modified. Run: `node scripts/import-phase09.mjs`.
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC_ROOT = join(ROOT, "incoming-products", "review", "photos_numbered", "products");
const OUT = join(ROOT, "public", "products");

const MAX_WIDTH = 1600;
const WEBP_QUALITY = 82;

// Each: [folder id, source png, published webp, role].
const JOBS = [
  { id: "MJ-CAT-045", src: "MJ-CAT-045-a.png", out: "mj-cat-045-a.webp", role: "new primary" },
  { id: "MJ-CAT-046", src: "MJ-CAT-046-a.png", out: "mj-cat-046-a.webp", role: "new primary" },
  { id: "MJ-CAT-047", src: "MJ-CAT-047-a.png", out: "mj-cat-047-a.webp", role: "new primary" },
  { id: "MJ-CAT-002", src: "MJ-CAT-002-a.png", out: "mj-cat-002-a.webp", role: "replacement primary" },
  { id: "MJ-CAT-006", src: "MJ-CAT-006-a.png", out: "mj-cat-006-a.webp", role: "replacement primary" },
  { id: "MJ-CAT-011", src: "MJ-CAT-011-a.png", out: "mj-cat-011-a.webp", role: "replacement primary" },
  { id: "MJ-CAT-035", src: "MJ-CAT-035-a.png", out: "mj-cat-035-a.webp", role: "replacement primary" },
];

async function optimize(srcPath, outPath) {
  await sharp(srcPath)
    .rotate()
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toFile(outPath);
}

async function run() {
  for (const job of JOBS) {
    const srcPath = join(SRC_ROOT, job.id, job.src);
    if (!existsSync(srcPath)) throw new Error(`Missing source image: ${srcPath}`);
    const outPath = join(OUT, job.out);
    await optimize(srcPath, outPath);
    console.log(`${job.id} ${job.role}: ${job.src} -> public/products/${job.out}`);
  }
  console.log("Phase 09 assets written. Source files untouched.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
