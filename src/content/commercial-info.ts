/**
 * Phase 05 — confirmed workshop commercial statements (single source).
 *
 * Every string here is taken verbatim from the owner's confirmed information.
 * Pages (product details, wholesale, custom orders, FAQ) import from this file
 * so the wording can never drift between pages.
 *
 * Deliberately ABSENT (not confirmed by the workshop — do not add):
 * - unlimited manufacturing capacity;
 * - guaranteed delivery dates;
 * - specific warranty coverage/exclusions or remedies;
 * - online payment or deposit collection.
 */

export const COMMERCIAL_MATERIAL = "خشب الصفصاف العراقي.";

export const COMMERCIAL_PRICES =
  "الأسعار المعروضة أولية وبالقطعة وبعملة الدينار العراقي، وقابلة للتفاوض حسب الكميات المطلوبة.";

export const COMMERCIAL_QUANTITIES = "الكميات قابلة للتفاوض حسب حاجة الزبون.";

export const COMMERCIAL_PAYMENT =
  "الدفع: دفعة أولى ٥٠٪ والباقي ٥٠٪ عند التسليم، وتحسب الدفعات من المبلغ النهائي المتفق عليه بعد مراجعة الطلب.";

export const COMMERCIAL_NO_ONLINE_PAYMENT = "لا يتوفر دفع إلكتروني ولا تُحصَل أي مبالغ عبر الموقع.";

export const COMMERCIAL_LEAD_TIME =
  "مدة التصنيع تعتمد على نوع الطلب وكميته، وتُحدد عند مراجعة الطلب.";

export const COMMERCIAL_DELIVERY =
  "التوصيل متاح لجميع المحافظات العراقية حسب التنسيق مع شركة التوصيل.";

export const COMMERCIAL_ENGRAVING = "تتوفر خدمة النقش حسب الطلب.";

export const COMMERCIAL_CUSTOMER_DESIGNS =
  "يمكن للزبون تقديم تصميمه ومقاساته الخاصة لدراستها كطلب تصنيع.";

export const COMMERCIAL_WARRANTY =
  "تقدم الورشة ضماناً لمدة سنة واحدة؛ تفاصيل التغطية والاستثناءات تُوضح لاحقاً.";

export const COMMERCIAL_MORE_DESIGNS = "تصاميم إضافية متوفرة عند الاستفسار.";

/** Short bullet list for product detail pages (concise on purpose). */
export const PRODUCT_COMMERCIAL_POINTS: readonly string[] = [
  `الخامة: ${COMMERCIAL_MATERIAL}`,
  COMMERCIAL_ENGRAVING,
  COMMERCIAL_CUSTOMER_DESIGNS,
  COMMERCIAL_WARRANTY,
  COMMERCIAL_MORE_DESIGNS,
];
