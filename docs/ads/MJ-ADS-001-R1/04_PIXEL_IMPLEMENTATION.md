# MJ-ADS-001-R1 — 04 تنفيذ Meta Pixel

## الحالة

| البند | الحالة |
|---|---|
| Dataset "MANJOOR Website" في Meta | **لم يُنشأ** — نافذة الإنشاء تتطلب قبول Meta Business Tools Terms، ومعها خيار Conversions API مفعّل افتراضياً لكامل الحافظة. أُلغيت النافذة دون إنشاء شيء (عائق B3). |
| كود الموقع | **جاهز على فرع مستقل** `feat/manjoor-meta-pixel-consent`، غير منشور، وخامل تماماً بدون معرّف |
| النشر للإنتاج | **لم يتم** (عائق B10) |

## التصميم

- `src/lib/meta-pixel.ts` — مُصرِّف (sink) يربط أحداث التحليلات الداخلية الموجودة أصلاً (`trackEvent`) بأحداث Meta القياسية.
- `src/components/marketing/TrackingConsentBanner.tsx` — نافذة الموافقة + أدوات تغيير الاختيار في صفحة الخصوصية.
- `src/lib/analytics.ts` — `trackEvent` يستدعي المُصرِّف بخصائص الحدث فقط (ليس بيانات الإسناد).
- `MarketingShell.tsx` يعرض النافذة؛ `PrivacyPage.tsx` يشرح القياس ويسمح بسحب الموافقة.
- متغير بيئة جديد: `VITE_META_PIXEL_ID` (فارغ في `.env.example`).

## الضوابط

| المتطلب | التنفيذ |
|---|---|
| بدون معرّف لا شيء | `normalizePixelId` يقبل أرقاماً من 10–20 خانة فقط؛ غير ذلك ⇒ لا سكربت، لا نافذة |
| موافقة حقيقية | لا يُحمَّل `fbevents.js` ولا يُرسل حدث قبل ضغط "أوافق". "لا أوافق" يُخزَّن ولا يُحمّل شيئاً. لا موافقة افتراضية |
| سحب الموافقة | صفحة الخصوصية ← "إيقاف التتبع" ⇒ `fbq('consent','revoke')` وتوقف الإرسال فوراً |
| تحميل واحد | السكربت يُحقن مرة واحدة (`script[data-meta-pixel]`)، و`init` مرة واحدة |
| منع التكرار | `autoConfig=false` (لا أحداث نقر تلقائية)؛ `disablePushState=true` (لا PageView تلقائي من Meta عند تغيير المسار)؛ PageView لنفس المسار خلال 1 ثانية يُهمل؛ ViewContent مرة واحدة لكل منتج في كل مشاهدة صفحة |
| لا بيانات شخصية | المعاملات تُبنى من قائمة مسموحة (`content_ids`, `content_type` فقط)؛ لا اسم ولا هاتف ولا نص رسالة. الروابط لا تحمل بيانات شخصية |

## خريطة الأحداث

| الحدث الداخلي | حدث Meta | ملاحظة |
|---|---|---|
| page_view (كل مسار في الموقع العام) | PageView | |
| product_view | ViewContent | `content_ids: [معرّف المنتج]` |
| whatsapp_click, product_inquiry_click | Contact | نقرة نية فقط، **ليست عملية بيع ولا Lead** |
| quote_submission_success, wholesale_form_success, custom_order_request | Lead | تُطلق فقط بعد أن يحفظ الخادم الطلب ويعيد رقماً مرجعياً. بدون قيمة مالية |
| lead_qualified, lead_won, add_to_quote, … | — | لا تُرسل |
| — | Purchase | **غير موجود إطلاقاً.** البيع يُتفق عليه بالهاتف/واتساب خارج الموقع ولا يستطيع الـ Pixel رؤيته |

ملاحظة: إرسال الطلبات من الموقع مقفل حالياً (`VITE_ENABLE_LEAD_SUBMISSION`/الخادم)، لذلك لن يُطلق Lead حتى يُفعَّل الحفظ على الخادم.

## النشر (عندما يوافق المالك)

1. إنشاء Dataset "MANJOOR Website" في الحافظة <معرّف الحافظة — محفوظ خارج المستودع> (يتطلب قبول الشروط من المالك). عدم استخدام أي Pixel لمشروع آخر.
2. وضع المعرّف في `.env` المحلي لدى المالك: `VITE_META_PIXEL_ID=<المعرّف>`.
3. دمج الفرع بعد المراجعة ← `npm run build` ← رفع `dist` يدوياً إلى Netlify (الطريقة المعتمدة في DEPLOYMENT_GUIDE).
4. التحقق بـ Meta Events Manager ← Test Events + Meta Pixel Helper (انظر 05).

## التراجع (Rollback)

- أسرع طريقة: إعادة البناء مع `VITE_META_PIXEL_ID` فارغ ورفع `dist`. الكود يصبح خاملاً ولا يُحمَّل أي سكربت.
- كاملاً: `git revert` لدمج الفرع ثم البناء والرفع.
- الزوار الذين وافقوا يبقى اختيارهم في localStorage (`manjoor-tracking-consent`) لكنه بلا أثر بدون معرّف.
