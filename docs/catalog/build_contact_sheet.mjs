/**
 * Generates docs/catalog/contact-sheet.html from PRODUCT_CATALOG_REVIEW.json.
 * The sheet is a self-contained, offline-friendly RTL page that references the
 * untracked intake photos by relative path — open it directly in a browser.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const OUT = join(ROOT, "docs", "catalog");
const { summary, products, duplicateFiles } = JSON.parse(readFileSync(join(OUT, "PRODUCT_CATALOG_REVIEW.json"), "utf8"));

const fmt = new Intl.NumberFormat("ar-IQ");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const cards = products.map((p) => {
  const review = p.status === "NEEDS_REVIEW";
  return `
  <figure class="card ${review ? "review" : ""}">
    <div class="ph"><img loading="lazy" src="../../incoming-products/${encodeURIComponent(p.sourceFile)}" alt="${p.catalogId}"></div>
    <figcaption>
      <div class="row"><b class="id">${p.catalogId}</b><span class="slot">#${p.chatSlot} · ${esc(p.chatTime)}</span></div>
      <div class="spec">الطول: ${fmt.format(p.lengthCm)} سم · السعر: ${fmt.format(p.priceIqd)} د.ع</div>
      <div class="raw">${esc(p.captionRaw)}</div>
      <div class="file">${esc(p.sourceFile)}</div>
      <span class="badge ${review ? "b-review" : "b-ok"}">${review ? "يحتاج مراجعة" : "مؤكد"}</span>
    </figcaption>
  </figure>`;
}).join("\n");

const dupRows = duplicateFiles.map((d) => `<tr><td>${esc(d.name)}</td><td>${esc(d.duplicateOf)}</td><td dir="ltr">${d.md5}</td></tr>`).join("");

const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>شبكة المراجعة البصرية — كتالوج منجور بالجملة</title>
<style>
  :root { --walnut:#5B3A27; --sand:#DCC6A3; --brass:#B88946; --charcoal:#2E2B28; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: "Tajawal", "Segoe UI", Tahoma, sans-serif; background:#faf7f2; color:var(--charcoal); }
  header { background:var(--walnut); color:#fff; padding:24px 20px; }
  header h1 { margin:0 0 6px; font-size:24px; }
  header p { margin:0; opacity:.85; font-size:14px; }
  .stats { display:flex; flex-wrap:wrap; gap:10px; padding:16px 20px; }
  .stat { background:#fff; border:1px solid var(--sand); border-radius:12px; padding:10px 16px; font-size:14px; }
  .stat b { color:var(--walnut); }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:16px; padding:8px 20px 32px; }
  .card { margin:0; background:#fff; border:1px solid var(--sand); border-radius:14px; overflow:hidden; position:relative; break-inside:avoid; }
  .card.review { border:2px solid #c0392b; }
  .ph { aspect-ratio:1; background:#efe9e0; }
  .ph img { width:100%; height:100%; object-fit:cover; display:block; }
  figcaption { padding:10px 12px 12px; }
  .row { display:flex; justify-content:space-between; align-items:baseline; gap:8px; }
  .id { color:var(--walnut); font-size:16px; }
  .slot { font-size:11px; opacity:.6; }
  .spec { margin-top:6px; font-size:13px; font-weight:700; }
  .raw { margin-top:4px; font-size:12px; color:var(--brass); }
  .file { margin-top:2px; font-size:10px; opacity:.55; direction:ltr; text-align:right; word-break:break-all; }
  .badge { display:inline-block; margin-top:8px; font-size:11px; padding:2px 10px; border-radius:999px; }
  .b-ok { background:#e8f5e9; color:#1b5e20; }
  .b-review { background:#fdecea; color:#b71c1c; }
  section { padding:0 20px 40px; }
  h2 { color:var(--walnut); font-size:18px; }
  table { width:100%; border-collapse:collapse; background:#fff; font-size:12px; }
  td, th { border:1px solid var(--sand); padding:6px 8px; text-align:right; }
  .note { font-size:12px; opacity:.75; line-height:1.9; }
  @media print { header { -webkit-print-color-adjust:exact; print-color-adjust:exact; } }
</style>
</head>
<body>
<header>
  <h1>شبكة المراجعة البصرية — منتجات الجملة (٤١ نموذجاً)</h1>
  <p>منجور — كتالوج الجملة · مسودة مراجعة المالك · ${esc(summary.generatedAt.slice(0, 10))} · لا تُنشر قبل التأكيد</p>
</header>
<div class="stats">
  <div class="stat">إجمالي المنتجات: <b>${summary.counts.products}</b></div>
  <div class="stat">مؤكدة: <b>${summary.statuses.VERIFIED ?? 0}</b></div>
  <div class="stat">تحتاج مراجعة: <b>${summary.statuses.NEEDS_REVIEW ?? 0}</b></div>
  <div class="stat">بيانات ناقصة: <b>${summary.statuses.MISSING_DATA ?? 0}</b></div>
  <div class="stat">ملفات مكررة: <b>${summary.counts.duplicateFiles}</b></div>
</div>
<div class="grid">
${cards}
</div>
<section>
  <h2>الصور المكررة (ملفات، ليست منتجات)</h2>
  <table>
    <tr><th>الملف المكرر</th><th>الأصل</th><th>MD5</th></tr>
    ${dupRows}
  </table>
  <h2>المنطقة الملتبسة (يحتاج تأكيد المالك)</h2>
  <p class="note">
    السجلان <b>MJ-CAT-022</b> و <b>MJ-CAT-023</b> (الساعة 4:42 مساءً): رسالتان نصيتان متتاليتان تليهما صورتان متتاليتان ثم رسالة واحدة.
    التفسير المعتمد: كل صورة تأخذ أقرب رسالة سعر لاحقة/سابقة. التفسير البديل: الصورتان للمنتج نفسه وسعرهما الواحد «قياس ٤٠ ب١٥».
    يجب على المالك مطابقة هاتين الصورتين مع محادثة واتساب الأصلية قبل الاعتماد.
    التسلسل كاملاً مبني على ترتيب التنزيل؛ يُنصح بمراجعة عشوائية لبقية البطاقات أيضاً.
  </p>
</section>
</body>
</html>
`;

writeFileSync(join(OUT, "contact-sheet.html"), html);
console.log(`contact-sheet.html written (${products.length} cards)`);
