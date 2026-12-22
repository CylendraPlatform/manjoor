# MJ-ADS-001-R1 — 10 خطوات يدوية لصاحب المشروع

هذه خطوات تنفّذها أنت، لأنها تتطلب قبول شروط أو قراراً منك، أو لأن الأداة الآلية رُفضت أثناء التنفيذ. لا يُدخل في أي منها رقم أو معلومة غير مؤكدة.

## 1. إنشاء Dataset "MANJOOR Website" (بعد موافقتك فقط)

**أين تظهر الشروط:** Meta Business Suite ← حافظة "مَنْجور Manjoor" ← All tools ← Events Manager ← Connect data ← Web. تحت حقل الاسم يظهر النص "By continuing, you agree to the Meta Business Tools Terms".

**ما الذي توافق عليه:** شروط Meta Business Tools. بموجبها ترسل بيانات زيارات الموقع إلى Meta، وتتحمل أنت مسؤولية إبلاغ الزوار وأخذ موافقتهم. الكود الجاهز يطلب هذه الموافقة قبل أي إرسال. اقرأ الشروط من الرابط في النافذة قبل المتابعة.

**تعطيل Conversions API إن لم تكن تحتاجه:** في نافذة الإنشاء نفسها يوجد خيار ربط Conversions API **محدد افتراضياً** ويشمل الحافظة كلها. أزل التحديد قبل الضغط على Create. الموقع لا يحتاجه، فالكود يعمل من المتصفح فقط.

**الخطوات:**
1. الاسم: `MANJOOR Website`.
2. أزل تحديد Conversions API.
3. Create.
4. من إعدادات الـ Dataset انسخ **Dataset ID**. يتكون من أرقام فقط، وليس سراً، فهو يظهر في المتصفح.
5. تأكد أن الـ Dataset يتبع حافظة منجور وليس حافظة مشروع آخر: Business settings ← Data sources ← Datasets.
6. ضع المعرّف في ملف `.env` على جهازك: `VITE_META_PIXEL_ID=<المعرّف>`. لا تستخدم Pixel أي مشروع آخر.
7. بعد مراجعة الـ PR ودمجه: نفّذ `npm run build` ثم ارفع `dist` يدوياً إلى Netlify.
8. التحقق: Events Manager ← Test Events ← افتح الموقع ← اضغط "أوافق" ← يجب أن يظهر PageView واحد لكل صفحة. ثم افتح منتجاً وتحقق من ViewContent، واضغط واتساب وتحقق من Contact. ثبّت إضافة Meta Pixel Helper وتأكد من عدم تكرار PageView عند التنقل.
9. للتراجع: ابنِ الموقع مع `VITE_META_PIXEL_ID` فارغ ثم ارفعه.

## 2. تصحيح P3 في إنستغرام

تطبيق إنستغرام ← @manjoor.iq ← المنشور الذي يبدأ بـ "الشغل المعروف… وراه أسطة يعرف صنعته!" ← ⋯ ← Edit ← استبدل `[الاسم المعروف]` بـ `عدي الچراخ` فقط ← Done. بعدها افتح https://www.instagram.com/manjoor.iq/p/DhDzrF5BRlD/ وتأكد من النص.

## 3. تفعيل الرد التلقائي

تطبيق Meta Business Suite ← Inbox ← Automations ← Auto-reply:
1. القنوات: Messenger وInstagram.
2. الصق النص المعتمد من `06_LEAD_HANDLING_PLAYBOOK.md`، القسم 1.
3. فعّل المفتاح (On) ← Save Changes.
4. تحقق بإرسال رسالة من حساب آخر.

إذا رفض الحفظ مرة أخرى، فافحص Business Suite ← Settings ← Messaging access لصفحة منجور وإنستغرام.

## 4. التصنيفات والردود المحفوظة

- **التصنيفات:** Inbox ← افتح أي محادثة ← Add label ← أنشئ: NEW_LEAD، WHOLESALE، MANUFACTURER، EXISTING_CUSTOMER، QUALIFIED، REFERRED_TO_UDAI، ORDER_CONFIRMED.
- **الردود المحفوظة:** Inbox ← Saved replies ← Create ← النصوص الثلاثة في `06`، القسم 5.

## 5. التحقق من رقم الهاتف المنشور

صفحة فيسبوك تعرض علناً رقماً يختلف عن رقم واتساب المستخدم في الموقع.
1. حدّد أي رقم هو الرسمي لمنجور.
2. إن كان رقم الصفحة رقماً شخصياً للأسطة ولم يوافق على نشره، فأزله: Page ← Edit Page info ← Contact.
3. وحّد الرقم في الصفحة والموقع. تغيير رقم الموقع موجود في PR #15 (مسودة).

## 6. المصادقة الثنائية (إن وافقت)

Business settings ← Business info (أو Security Center) ← Two-factor authentication ← **Everyone**. كل من له وصول للحافظة سيُطلب منه تفعيل 2FA على حسابه.
