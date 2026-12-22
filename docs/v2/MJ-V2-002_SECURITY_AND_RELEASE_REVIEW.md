# MJ-V2-002 — Security & Release Readiness Review

**Project:** MANJOOR | منجور  
**Branch Reviewed:** `feat/manjoor-v2-rfq-platform`  
**Date:** 2026-12-22  
**Deployment:** NOT AUTHORIZED (no production deploy, no merge to `main`, no live DB migration)

---

## 1. المشكلات المؤكدة بالأدلة (Evidence-Based Findings)

### الأولوية الأولى — تسريب الأسعار المرجعية في الحزمة الثابتة (تم إثباته وإصلاحه)
- **المشكلة المؤكدة:** قبل الإصلاح، احتوى الملف المبني `dist/assets/Leads-DUMWACif.js` (الناتج عن فصل الحزم `React.lazy`) على خريطة الأسعار الـ 47 كاملةً بصيغة مصغّرة:
  `const me={"MJ-CAT-001":15e3,"MJ-CAT-002":35e3,"MJ-CAT-003":25e3,...}`
  وبما أن ملفات `/assets/*.js` تُقدّم كملفات ثابتة لأي زائر غير مسجل، فإن فصل الحزم لا يمنع تنزيل الأسعار.
- **مشكلة إضافية مكتشفة في المراجعة المستقلة (High):** الترحيل الأولي قيّد `SELECT` لعمود `products.price` عن دور `anon` فقط، بينما احتفظ المستخدم المسجل العادي (`authenticated` غير المدير) بصلاحية قراءة `products.price` من سياسة `public read approved products`.

### الأولوية الثانية — فجوات قاعدة البيانات والإشعارات (تم إصلاحها)
- **High — بقاء متطلبات العربون بعد التأكيد/التصنيع:** كان الـ Trigger يفحص الشروط عند *الدخول* إلى `CONFIRMED` أو `IN_PRODUCTION` فقط، ما يسمح بتفريغ `deposit_verified = false` في تعديل لاحق دون تغيير الحالة.
- **High/Medium — دالة `notify-rfq/index.ts`:** كانت تفتقر إلى معالجة `OPTIONS` (CORS preflight) وفحص حالة استجابة Telegram (`tgRes.ok`)، كما كان استدعاؤها بـ `await` يؤخر شاشة النجاح للزبون إذا تأخرت الشبكة.
- **Medium — سجل الحالات وحفظ تاريخ التحقق:** استبدال الإدراج من الواجهة بـ Trigger خادمي `trg_log_rfq_status_change` مع سحب `INSERT/UPDATE/DELETE` من جميع الأدوار على `rfq_status_history`، والحفاظ على `deposit_verified_at` عند التعديلات الروتينية.
- **Medium — واجهة الإدارة:** استعادة عرض `productInterest` و`expectedQuantity` للطلبات غير المرتبطة بسلة، وتفضيل `wholesaleModelByProductId` على `modelCode` المرسل من العميل عند مطابقة السعر المرجعي.

---

## 2. الإصلاحات المنفذة

1. **إزالة الأسعار من الواجهة نهائياً:** حذف `src/content/internal-pricing.ts` ونقل الأسعار الـ 47 إلى جدول خادمي `public.internal_model_prices` محمي بـ RLS للمدير فقط (`profiles.role = 'admin'`)، مع جلبها عبر `fetchInternalModelPrices()` في `src/lib/staff-leads.ts`.
2. **قفل `public.products.price`:** في `supabase/migrations/20261222000100_manjoor_v2_rfq_workflow.sql` تم سحب `SELECT` عن `anon` و`authenticated` ومنح الأعمدة غير السعرية فقط.
3. **تشديد قيود الترحيل SQL:**
   - فرض `deposit_verified = true` و`deposit_amount_iqd > 0` و`agreed_price_iqd > 0` في كل `INSERT/UPDATE` لـ `CONFIRMED`, `IN_PRODUCTION`, `READY`, `COMPLETED`.
   - فرض تسلسل `CONFIRMED -> IN_PRODUCTION -> READY -> COMPLETED`.
   - منع العبث بـ `rfq_status_history` عبر قصره على `SELECT` للمدير والكتابة الحصرية عبر `trg_log_rfq_status_change`.
4. **تحسين `notify-rfq/index.ts` و`leads.ts`:** إضافة CORS preflight، التحقق من `tgRes.ok`، هروب أحرف Markdown، واستدعاء الإشعار دون حجب (`void notifyRfqAdminSafe(...)`).

---

## 3. الاختبارات قبل الإصلاح وبعده

| الاختبار | قبل الإصلاح | بعد الإصلاح |
|---|---|---|
| `src/test/v2-price-leak.test.ts` (فحص `dist/assets/*.js`) | **FAIL** — كشف تسرب الأسعار في `Leads-DUMWACif.js` | **PASS** — `0` تسرب في جميع ملفات `dist/assets/*.js` |
| `npx tsc -p tsconfig.app.json --noEmit` | PASS | **PASS** — 0 أخطاء |
| `npm run lint` | PASS | **PASS** — 0 أخطاء، 0 تحذيرات |
| `npm run test:p0` | PASS (7/7) | **PASS** — 7/7 |
| `npm run build` | PASS | **PASS** — 3520 وحدة |
| `npm test` (`vitest run`) | 31 ملف / 187 اختباراً | **PASS** — 33 ملف / 190 اختباراً (بما فيها `v2-e2e-flows.test.tsx`) |

---

## 4. نتائج فحص قاعدة البيانات المعزولة (Docker PostgreSQL 15)

تم تشغيل حاوية معزولة (`postgres:15-alpine`) وتطبيق `20261119200000_manjoor_public_leads.sql` ثم `20261222000100_manjoor_v2_rfq_workflow.sql`:
- **جلسة `anon`:** رفض قراءة `leads`, `lead_items`, `rfq_status_history`, `internal_model_prices`, و`products.price` (`permission denied`)؛ رفض الإرسال دون موافقة واتساب؛ حفظ `MJ-RFQ-000001` بنجاح؛ منع التكرار.
- **جلسة `authenticated` (غير مدير):** رفض `products.price`؛ إرجاع `0` صفوف من `leads` و`internal_model_prices` و`rfq_status_history`؛ منع تعديل الحالات.
- **جلسة `admin`:** قراءة 47 سعراً مرجعياً؛ منع القفز إلى `IN_PRODUCTION` أو `CONFIRMED` دون عربون مؤكد؛ منع مسح `deposit_verified` أثناء `IN_PRODUCTION`؛ منع تخطي `READY`؛ الحفاظ على `deposit_verified_at` عند تعديل الملاحظات؛ منع الإدراج أو الحذف المباشر في `rfq_status_history`.

---

## 5. نتيجة المراجعة المستقلة (Codex)

تم تنفيذ مراجعة مستقلة عبر `codex exec -s read-only`:
- **ما أكدته المراجعة:** خلوّ جميع أصول `dist/assets/*.js` (30 ملفاً) من الأسعار المرجعية الـ 47، ونجاح `tsc` و`eslint` و`p0-smoke` (7/7).
- **الملاحظات الحرجة/العالية المرفوعة:** 3 ملاحظات High (قراءة `authenticated` لـ `products.price`، وتفريغ العربون بعد التأكيد، وملاحظة إشعار Telegram/CORS) — **تمت معالجة جميع ملاحظات High وإعادة التحقق منها.**
- **ملاحظات Medium متبقية للمرحلة القادمة (غير مانعة للتجربة المحلية):**
  1. ربط إشعار `notify-rfq` بـ Database Webhook خادمي بدلاً من استدعاء المتصفح للتحقق من وجود الطلب ومنع التكرار.
  2. فصل حالة `won` القديمة عن `CONFIRMED` حتى تتم مطابقتها يدوياً من الإدارة.
  3. اشتقاق `model_code` و`length_cm` خادمياً داخل `submit_quote_request` بدلاً من الاعتماد على الحقول الاختيارية من المتصفح.

---

## 6. موانع الإطلاق المتبقية (Release Blockers)

1. لم يُطبّق الترحيل `20261222000100_manjoor_v2_rfq_workflow.sql` بعد على مشروع Supabase المعزول `ovkhxhuucxisevuvmuoz` (محظور دون موافقة صريحة).
2. لم تُنشر دالة `notify-rfq` على Supabase ولم يُختبر إرسال Telegram الحقيقي بأسرار البيئة الفعلية.
3. لم يُجرَ اختبار تصفح حي على هاتف فعلي (Playwright/جهاز محمول) بعد تطبيق الترحيل على بيئة Staging.

---

## 7. القرار النهائي

**القرار:** **NO-GO للإطلاق إلى الإنتاج حالياً** (و**GO للمراجعة والاختبار المحلي** على فرع `feat/manjoor-v2-rfq-platform`).

جميع ملاحظات **Critical** و**High** قد عولجت وأُثبتت بالاختبارات، ويبقى الإطلاق إلى الإنتاج مشروطاً بموافقتك على تطبيق ترحيل SQL على البيئة المعزولة وإتمام اختبار Staging الحي.
