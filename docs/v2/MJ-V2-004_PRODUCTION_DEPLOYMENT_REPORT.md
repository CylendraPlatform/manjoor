# MJ-V2-004 — Production Deployment Report

**Project:** MANJOOR V2 | منجور  
**Task ID:** MJ-V2-004  
**Target Supabase Project:** `ovkhxhuucxisevuvmuoz`  
**Target Site:** `https://manjoor.store` (`https://manjoor.netlify.app`)  
**Branch:** `feat/manjoor-v2-rfq-platform` (base commit `8277abe` + uncommitted V2 changes ready to commit)  
**Date:** 2026-12-22

---

## 1. النتيجة النهائية

**النتيجة:** **BLOCKED** (توقّف آمن عند بوابة النسخة الاحتياطية وأدوات النشر؛ لم يُعدّل الإنتاج ولم يُرفع الموقع).

---

## 2. فحص ما قبل النشر (Gate 1 — PASS)

- **هوية المشروع:** تم التحقق من `VITE_SUPABASE_URL="https://ovkhxhuucxisevuvmuoz.supabase.co"` وتوافق المستودع `CylendraPlatform/manjoor` والفرع `feat/manjoor-v2-rfq-platform`.
- **إصلاحات Medium المطبقة قبل النشر:**
  1. منع الكتابة المتزامنة الصامتة عبر فحص `updated_at` وإرجاع الصف المحدّث في [staff-leads.ts](file:///e:/manjoor/src/lib/staff-leads.ts).
  2. تعيين `deposit_verified_at := now()` و`deposit_verified_by := auth.uid()` دون `coalesce` عند التحقق الأول في [20261222000100_manjoor_v2_rfq_workflow.sql](file:///e:/manjoor/supabase/migrations/20261222000100_manjoor_v2_rfq_workflow.sql).
  3. اشتقاق `v_model_code` خادمياً من `products.slug` لموديلات `MJ-CAT-*` داخل `submit_quote_request`.
  4. فصل `won` القديمة عن `CONFIRMED` (تُعرض كـ `AWAITING_DEPOSIT`) في [lead-status.ts](file:///e:/manjoor/src/lib/lead-status.ts) حتى لا تبدو مؤكدة بالعربون دون تحقق.
  5. رفع حد الاستعلام في `fetchStaffLeads()` من `100` إلى `500` صف.
- **نتائج الاختبارات النهائية بعد التعديلات:**
  - `npx tsc -p tsconfig.app.json --noEmit`: **PASS** (0 أخطاء)
  - `npm run lint`: **PASS** (0 أخطاء، 0 تحذيرات)
  - `npm run test:p0`: **PASS** (7/7)
  - `npm run build`: **PASS** (3520 وحدة؛ `dist/` جاهز)
  - `npm test`: **PASS** (33 ملف اختبار / 190 اختباراً، بما فيها `v2-price-leak.test.ts` و`v2-e2e-flows.test.tsx`)

---

## 3. سبب التعطيل (Gate 2 — BLOCKED)

وفقاً لبوابة السلامة في البند (2): *«إذا تعذر إنشاء نسخة موثوقة والتحقق منها، توقف.»*

1. **عدم توفر أدوات وبيانات اعتماد النسخ الاحتياطي والترحيل لقاعدة `ovkhxhuucxisevuvmuoz`:**
   - أدوات `pg_dump` و`supabase` CLI غير مثبّتة في البيئة (`NOT_FOUND`).
   - لا توجد متغيرات `SUPABASE_ACCESS_TOKEN` أو `SUPABASE_DB_URL` أو `PGPASSWORD`؛ ملف `.env` يحتوي المفتاح العام (`VITE_SUPABASE_PUBLISHABLE_KEY`) فقط.
2. **عدم توفر أداة أو رمز النشر إلى Netlify:**
   - أداة `netlify` CLI غير مثبّتة (`NOT_FOUND`) ولا يوجد `NETLIFY_AUTH_TOKEN`.
   - النشر المعتمد حسب [DEPLOYMENT_GUIDE.md](file:///e:/manjoor/docs/launch/DEPLOYMENT_GUIDE.md) هو الرفع اليدوي لمجلد `dist/` إلى Netlify.

---

## 4. خطوات التنفيذ المطلوبة لفك الحظر (بواسطة المؤسس / المشغّل المخوّل)

1. **النسخة الاحتياطية (إجباري أولاً):** من لوحة Supabase لمشروع `ovkhxhuucxisevuvmuoz` (أو عبر `pg_dump` مع سلسلة الاتصال الإدارية)، أنشئ نسخة احتياطية كاملة وتحقق من قابليتها للاستعادة، واحفظ نسخة من `dist/` المنشور حالياً.
2. **تطبيق الترحيل SQL:** طبّق [20261222000100_manjoor_v2_rfq_workflow.sql](file:///e:/manjoor/supabase/migrations/20261222000100_manjoor_v2_rfq_workflow.sql) على `ovkhxhuucxisevuvmuoz` (ملاحظة: راجع توافق `select('*')` في `ProductForm.tsx` و`Inventory.tsx` و`Products.tsx` و`Orders.tsx` قبل استخدامها مع قفل عمود `products.price`).
3. **نشر الدالة:** انشر [notify-rfq/index.ts](file:///e:/manjoor/supabase/functions/notify-rfq/index.ts) مع أسرار `TELEGRAM_BOT_TOKEN` و`TELEGRAM_CHAT_ID`.
4. **نشر الموقع:** ارفع محتويات مجلد `dist/` المبني حديثاً يدوياً إلى Netlify (`manjoor.netlify.app` / `manjoor.store`).
5. **اختبار ما بعد النشر:** نفّذ قائمة التحقق الـ 10 في البند (6) على الموقع المنشور، ثم نظّف الطلب التجريبي.
