/**
 * MANJOOR Phase 04 — Stage A product extraction (audit tool).
 *
 * Reproducible extractor for the 41-product wholesale catalog intake.
 * Inputs (untracked, stay out of Git):
 *   - incoming-products/chat.md        WhatsApp export (placeholders for images)
 *   - incoming-products/*.jfif         downloaded product photographs
 * Outputs:
 *   - docs/catalog/PRODUCT_CATALOG_REVIEW.json
 *   - docs/catalog/PRODUCT_CATALOG_REVIEW.csv
 *
 * Method (documented in PRODUCT_MATCHING_REPORT.md):
 *   1. Parse chat.md into an ordered event stream (image slots + captions).
 *   2. Deduplicate image files by MD5 (byte-identical re-downloads get " (1)").
 *   3. Order unique files by filesystem mtime (sequential download).
 *   4. Map file seq <-> chat image slot seq 1:1 in order.
 *   5. Pair each image with its following caption, with one documented
 *      resolution for the 4:42 PM anomaly (two captions in a row, then two
 *      images, then one caption). Slots in that window are NEEDS_REVIEW.
 *   6. Parse Arabic-Indic numerals: length_cm = first number (cm),
 *      price_iqd = second number * 1000 (captions state prices in thousands;
 *      "الف" may be omitted, mistyped "الغ", and "قيلس" is a typo of "قياس").
 *
 * No prices or dimensions are inferred from image content.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const INTAKE = join(ROOT, "incoming-products");
const OUT = join(ROOT, "docs", "catalog");

const AR_DIGITS = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };
const toWestern = (s) => s.replace(/[٠-٩]/g, (d) => AR_DIGITS[d]).replace(/٫/g, ".");

/* ---------- 1. Parse the WhatsApp export into an event stream ---------- */
const chatRaw = readFileSync(join(INTAKE, "chat.md"), "utf8");
const events = [];
const lineRe = /^\[(.+?)\]\s+\*\*[^:]+:\*\*\s*(.*)$/;
for (const line of chatRaw.split(/\r?\n/)) {
  const m = line.match(lineRe);
  if (!m) continue;
  const body = m[2].trim();
  if (body.length === 0) continue;
  const isImage = /\[Forwarded\]\s*\[Image\]/.test(body);
  events.push({ time: m[1], type: isImage ? "image" : "caption", raw: body });
}
const imageSlots = events.filter((e) => e.type === "image");
const captions = events.filter((e) => e.type === "caption");
if (imageSlots.length !== 41) throw new Error(`expected 41 chat images, got ${imageSlots.length}`);
if (captions.length !== 41) throw new Error(`expected 41 captions, got ${captions.length}`);

/* ---------- 2+3. Hash, dedupe, and order image files ---------- */
const files = readdirSync(INTAKE)
  .filter((f) => f.toLowerCase().endsWith(".jfif"))
  .map((name) => {
    const buf = readFileSync(join(INTAKE, name));
    return {
      name,
      md5: createHash("md5").update(buf).digest("hex"),
      bytes: buf.byteLength,
      mtimeMs: statSync(join(INTAKE, name)).mtimeMs,
    };
  })
  .sort((a, b) => a.mtimeMs - b.mtimeMs);

const byHash = new Map();
const duplicates = [];
const uniqueFiles = [];
for (const f of files) {
  const seen = byHash.get(f.md5);
  if (seen) {
    duplicates.push({ name: f.name, duplicateOf: seen.name, md5: f.md5, bytes: f.bytes, status: "DUPLICATE" });
  } else {
    byHash.set(f.md5, f);
    uniqueFiles.push(f);
  }
}
if (uniqueFiles.length !== 41) throw new Error(`expected 41 unique photos, got ${uniqueFiles.length}`);

/* ---------- 4. Pair captions to image slots ----------
 * Rule: a caption attaches to the image that precedes it. The 4:42 PM window
 * breaks strict alternation (caption, caption, image, image, caption), so a
 * queued caption is attached to the next image instead. Slots touched by this
 * resolution are flagged NEEDS_REVIEW. */
const slotCaption = new Array(imageSlots.length).fill(null);
let cursor = 0; // index into events
let pendingCaption = null;
for (let slot = 0; slot < imageSlots.length; slot++) {
  // consume events up to and including this image
  while (cursor < events.length && events[cursor] !== imageSlots[slot]) {
    const ev = events[cursor];
    if (ev.type === "caption" && pendingCaption === null) pendingCaption = ev;
    cursor++;
  }
  cursor++; // skip the image event itself
  // find the caption that belongs to this image
  if (pendingCaption) {
    slotCaption[slot] = { caption: pendingCaption, usedPending: true };
    pendingCaption = null;
  } else if (cursor < events.length && events[cursor].type === "caption") {
    slotCaption[slot] = { caption: events[cursor], usedPending: false };
    cursor++;
  } else {
    slotCaption[slot] = { caption: null, usedPending: false };
  }
}
/* The window that needed the pending-caption resolution spans the slot that
 * consumed the queued caption and the following image slot: under the
 * alternative reading both images share the later caption, so both are
 * uncertain and must be reviewed by the owner. */
const pendingSlot = slotCaption.findIndex((s) => s.usedPending);
const ANOMALY_SLOTS = pendingSlot >= 0 ? [pendingSlot + 1, pendingSlot + 2].filter((s) => s <= imageSlots.length) : [];

/* ---------- 5. Parse captions into length_cm / price_iqd ---------- */
function parseCaption(raw) {
  const western = toWestern(raw);
  const nums = western.match(/\d+/g) ?? [];
  if (nums.length < 2) return { lengthCm: null, priceIqd: null, normalized: western };
  const lengthCm = Number(nums[0]);
  const priceThousands = Number(nums[1]);
  return { lengthCm, priceIqd: priceThousands * 1000, normalized: western };
}

const TYPO_NOTES = [
  { re: /الغ/, note: 'caption typo: "الغ" read as "الف" (thousand)' },
  { re: /قيلس/, note: 'caption typo: "قيلس" read as "قياس" (measurement)' },
  { re: /سعره/, note: 'caption phrasing: "سعره" (its price) instead of "ب"' },
];

/* Slots the owner confirmed on 2026-11-30 from the original WhatsApp
 * conversation (screenshot): MJ-CAT-022 = plain turned bakara, 40 cm, 10,000 IQD;
 * MJ-CAT-023 = blue-beaded bakara, 40 cm, 15,000 IQD. Per-piece preliminary
 * B2B prices. These override the NEEDS_REVIEW flag from the 4:42 PM anomaly;
 * source references are preserved unchanged. */
const OWNER_VERIFIED_SLOTS = [22, 23];

const products = uniqueFiles.map((file, i) => {
  const slot = i + 1;
  const pairing = slotCaption[i];
  const parsed = pairing.caption ? parseCaption(pairing.caption.raw) : { lengthCm: null, priceIqd: null };
  const notes = [];
  for (const t of TYPO_NOTES) if (t.re.test(pairing.caption?.raw ?? "")) notes.push(t.note);
  if (!/الف/.test(pairing.caption?.raw ?? "") && parsed.priceIqd != null) notes.push('price unit "ألف" omitted in caption; value taken as thousands of IQD');
  if (ANOMALY_SLOTS.includes(slot)) notes.push("4:42 PM chat anomaly zone: image-to-caption pairing has an alternative interpretation (see PRODUCT_MATCHING_REPORT.md)");
  const missing = parsed.lengthCm == null || parsed.priceIqd == null;
  const ownerVerified = OWNER_VERIFIED_SLOTS.includes(slot);
  if (ownerVerified) notes.push("owner-verified 2026-11-30 via original WhatsApp screenshot (see PRODUCT_MATCHING_REPORT.md)");
  const status = ownerVerified ? "VERIFIED" : ANOMALY_SLOTS.includes(slot) ? "NEEDS_REVIEW" : missing ? "MISSING_DATA" : "VERIFIED";
  return {
    catalogId: `MJ-CAT-${String(slot).padStart(3, "0")}`,
    chatSlot: slot,
    sourceFile: file.name,
    md5: file.md5,
    fileBytes: file.bytes,
    chatTime: imageSlots[i].time,
    captionRaw: pairing.caption?.raw ?? "",
    captionTime: pairing.caption?.time ?? null,
    lengthCm: parsed.lengthCm,
    priceIqd: parsed.priceIqd,
    currency: "IQD",
    status,
    notes,
  };
});

/* ---------- 6. Write JSON + CSV ---------- */
const summary = {
  generatedAt: new Date().toISOString(),
  inputs: {
    chatExport: relative(ROOT, join(INTAKE, "chat.md")),
    imageDir: relative(ROOT, INTAKE),
  },
  counts: {
    chatImageSlots: imageSlots.length,
    chatCaptions: captions.length,
    filesOnDisk: files.length,
    uniquePhotos: uniqueFiles.length,
    duplicateFiles: duplicates.length,
    products: products.length,
  },
  anomalySlots: ANOMALY_SLOTS,
  statuses: products.reduce((acc, p) => ((acc[p.status] = (acc[p.status] ?? 0) + 1), acc), {}),
  lengthDistribution: products.reduce((acc, p) => ((acc[p.lengthCm] = (acc[p.lengthCm] ?? 0) + 1), acc), {}),
  priceDistribution: products.reduce((acc, p) => ((acc[p.priceIqd] = (acc[p.priceIqd] ?? 0) + 1), acc), {}),
};

writeFileSync(
  join(OUT, "PRODUCT_CATALOG_REVIEW.json"),
  JSON.stringify({ summary, products, duplicateFiles: duplicates }, null, 2) + "\n",
);

const csvEscape = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csvHeader = ["catalog_id", "chat_slot", "source_file", "md5", "file_bytes", "chat_time", "caption_raw", "length_cm", "price_iqd", "currency", "status", "notes"];
const csvRows = products.map((p) =>
  csvHeader.map((h) => csvEscape({
    catalog_id: p.catalogId, chat_slot: p.chatSlot, source_file: p.sourceFile, md5: p.md5,
    file_bytes: p.fileBytes, chat_time: p.chatTime, caption_raw: p.captionRaw,
    length_cm: p.lengthCm, price_iqd: p.priceIqd, currency: p.currency,
    status: p.status, notes: p.notes.join(" | "),
  }[h])).join(","));
writeFileSync(join(OUT, "PRODUCT_CATALOG_REVIEW.csv"), csvHeader.join(",") + "\n" + csvRows.join("\n") + "\n");

console.log(JSON.stringify(summary, null, 2));
