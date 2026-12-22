# MJ-V2-003 — Staging Integration & Acceptance Report

**Project:** MANJOOR V2 | منجور  
**Branch:** `feat/manjoor-v2-rfq-platform`  
**Date:** 2026-12-22  
**Status:** Stopped before live DB migration (non-independent Supabase project)

---

## 1. المهمة الأولى — تدقيق ما بعد الإصلاح والمراجعة المستقلة النهائية

- نُفذت مراجعة مستقلة نهائية عبر `codex exec -s read-only` على أحدث حالة للفرع `feat/manjoor-v2-rfq-platform`.
- **النتيجة:** **لا توجد أي ملاحظات Critical أو High مفتوحة.**
  - عولج عيب `204` مع body في `notify-rfq/index.ts` وأُعيد التحقق منه (`Response(null, { status: 204 })`).
  - جميع أصول `dist/assets/*.js` (30 ملفاً) خالية تماماً من خريطة الأسعار المرجعية الـ 47.
  - عمود `products.price` مسحوب من `anon` و`authenticated` غير المدير، والأسعار المرجعية محمية بـ RLS في `public.internal_model_prices`.
- **ملاحظات Medium المتبقية (7 ملاحظات مسجلة للمعالجة قبل الإنتاج):**
  1. سحب `SELECT` عن `products.price` من `authenticated` يكسر استعلامات `select('*')` في صفحات الإدارة القديمة (`ProductForm.tsx`, `Inventory.tsx`, `Products.tsx`, `Orders.tsx`).
  2. دالة `notify-rfq` ما زالت تستقبل ملخص الطلب من المتصفح دون تحقق خادمي من وجود الطلب أو منع التكرار.
  3. غياب قفل التزامن التفاؤلي (Optimistic Concurrency) ومنع التراجع العكسي للحالات خادمياً في `staff-leads.ts` / `leads`.
  4. ربط حالة `won` القديمة بـ `CONFIRMED` في `lead-status.ts` دون سجل تحقق عربون.
  5. الاعتماد على `modelCode` المرسل في `submit_quote_request` وتفضيل الكتالوج الحالي على اللقطة المحفوظة في `Leads.tsx`.
  6. إمكانية تمرير `deposit_verified_at` / `deposit_verified_by` عبر `coalesce` في الترحيل SQL.
  7. حد الـ 100 صف في `fetchStaffLeads()` دون ترقيم صفحات (Pagination).
- **ملاحظات Low:** إخفاء أخطاء V2 في fallback بـ `staff-leads.ts`، واختيار الصف بالماوس فقط في `Leads.tsx`.

---

## 2. المهمة الثانية — التحقق من بيئة Supabase (`ovkhxhuucxisevuvmuoz`)

بفحص وثائق المشروع وإعدادات البيئة:
- [README.md](file:///e:/manjoor/README.md): `Lead forms persist on the MANJOOR Supabase project ovkhxhuucxisevuvmuoz.`
- [PRODUCTION_ENVIRONMENT.md](file:///e:/manjoor/docs/launch/PRODUCTION_ENVIRONMENT.md): `VITE_SUPABASE_URL = https://ovkhxhuucxisevuvmuoz.supabase.co` — عنوانه `# Production environment` ويُستخدم في البناء المرفوع على `https://manjoor.netlify.app/`.
- [DEPLOYMENT_GUIDE.md](file:///e:/manjoor/docs/launch/DEPLOYMENT_GUIDE.md): `Stop for approval: supabase db push or schema change`.
- `.env` المحلي: `VITE_SUPABASE_URL="https://ovkhxhuucxisevuvmuoz.supabase.co"` (والمتصفح عرض 41 منتجاً معتمداً مخزنة فيه).

| السؤال | الإجابة بالأدلة |
|---|---|
| هل هو مشروع اختبار مستقل؟ | **لا** — هو مشروع الإنتاج المعتمد للموقع المنشور. |
| هل توجد فيه بيانات/منتجات حقيقية؟ | **نعم** — يحتوي المنتجات المعتمدة الـ 41 ونماذج العملاء المحتملين الفعلية. |
| هل يستخدمه الموقع المنشور؟ | **نعم** — مبني داخل `dist/` المرفوع على `manjoor.netlify.app` / `manjoor.store`. |
| هل يشترك مع الإنتاج في مفاتيح/خدمات؟ | **نعم** — هو نفسه مشروع الإنتاج. |
| هل يمكن إعادة تهيئته دون تأثير؟ | **لا** — أي ترحيل أو إعادة تهيئة ستؤثر مباشرة في قاعدة الإنتاج. |

**القرار الإجباري (المهمة الثانية):** التوقف فوراً قبل أي ترحيل أو نشر وظائف على `ovkhxhuucxisevuvmuoz`.

---

## 3. المهمة الثالثة والرابعة — إعداد Staging والاختبار التجاري الكامل

- **حالة Staging السحابي:** **معلّق (Blocked)** لعدم توفر مشروع Supabase مستقل عن الإنتاج (`ovkhxhuucxisevuvmuoz`).
- **البديل المنفّذ للتحقق:**
  - اختبار الترحيل الكامل على حاوية PostgreSQL 15 معزولة (`postgres:15-alpine`): `anon`، `authenticated` غير المدير، و`admin` مع تفعيل قيود `IN_PRODUCTION` وسجل `rfq_status_history` غير القابل للتلاعب.
  - اختبار التدفق التجاري الكامل في [v2-e2e-flows.test.tsx](file:///e:/manjoor/src/test/v2-e2e-flows.test.tsx) (الزبون + الأسطة عدي) و[RequestQuotePage.test.tsx](file:///e:/manjoor/src/pages/marketing/RequestQuotePage.test.tsx) و[Leads.test.tsx](file:///e:/manjoor/src/pages/admin/Leads.test.tsx).
  - لم تُرسل أي إشعارات أو طلبات تجريبية إلى الأسطة عدي أو أي زبون حقيقي.

---

## 4. المهمة الخامسة — فحص الهاتف وRTL (375×812)

تم تشغيل معاينة محلية (`vite preview` على `http://127.0.0.1:8080`) وفحصها بمتصفح هاتف `375×812`:
- **`/products`:** `dir="rtl"`, `lang="ar"`, بدون تمرير أفقي (`360px`)، جميع البطاقات الـ 88 (47 من الكتالوج المحلي + 41 من قاعدة البيانات) تعرض «سعر الجملة يحدد حسب الكمية» وزر «أضف إلى طلب عرض السعر» مع **0 أسعار رقمية**. إضافة `MJ-CAT-001` حدّثت شارة السلة والهيدر فوراً.
- **`/products/mj-cat-001`:** بدون تمرير أفقي، المواصفات والمعرض بالاتجاه العربي الصحيح، و0 أسعار رقمية.
- **`/request-quote`:** بدون تمرير أفقي، نموذج واتساب RTL، مربع الموافقة، ونص التأكيد قبل الإرسال ظاهرة بوضوح (لم يُرسل النموذج للخادم الحي).
- **ملاحظة شكلية طفيفة:** على عرض `375px` يلتف زر «أضف إلى طلب عرض السعر» وحقل الكمية إلى سطرين داخل البطاقة قبل الضغط (لا يؤثر في الوظيفة).
- **غير مختبر:** متصفحات Facebook وInstagram الداخلية على أجهزة هاتف حقيقية.

---

## 5. موانع الإطلاق المتبقية

1. توفير مشروع Supabase **Staging مستقل** (أو موافقة صريحة مع نسخة احتياطية كاملة) لتطبيق `20261222000100_manjoor_v2_rfq_workflow.sql` ونشر `notify-rfq`.
2. معالجة توافق `select('*')` في صفحات الإدارة القديمة (`ProductForm`, `Inventory`, `Products`, `Orders`) مع قفل عمود `products.price`.
3. ربط `notify-rfq` بحدث خادمي موثوق (Database Webhook / Outbox) بدلاً من استدعاء المتصفح.
4. إجراء اختبار هاتف فعلي داخل متصفحات Facebook وInstagram على بيئة Staging.

---

## 6. القرار النهائي

**القرار:** **NO-GO** (لا يُعتمد للانتقال إلى القبول النهائي أو النشر الآن؛ يبقى على فرع `feat/manjoor-v2-rfq-platform` حتى توفير بيئة Staging Supabase مستقلة ومعالجة الملاحظات المذكورة).
