import Seo from "@/components/Seo";
import MarketingShell from "@/components/marketing/MarketingShell";
import WhatsAppCta from "@/components/WhatsAppCta";
import { wholesaleMinimumsLine } from "@/lib/wholesale-cart";
import { useWholesalePolicy } from "@/lib/wholesale-policy";
import {
  COMMERCIAL_CUSTOMER_DESIGNS,
  COMMERCIAL_DELIVERY,
  COMMERCIAL_ENGRAVING,
  COMMERCIAL_LEAD_TIME,
  COMMERCIAL_MATERIAL,
  COMMERCIAL_MORE_DESIGNS,
  COMMERCIAL_NO_ONLINE_PAYMENT,
  COMMERCIAL_PAYMENT,
  COMMERCIAL_PRICES,
  COMMERCIAL_QUANTITIES,
  COMMERCIAL_WARRANTY,
} from "@/content/commercial-info";

interface FaqItem {
  readonly q: string;
  readonly a: string;
}

/**
 * Arabic FAQ built exclusively from the workshop's confirmed statements
 * (see src/content/commercial-info.ts). No invented coverage, dates or
 * capacity promises.
 */
const STATIC_FAQ_ITEMS: readonly FaqItem[] = [
  {
    q: "ما خامة منتجات منجور؟",
    a: `الخامة: ${COMMERCIAL_MATERIAL}`,
  },
  {
    q: "هل الأسعار المعروضة نهائية؟",
    a: `${COMMERCIAL_PRICES} ${COMMERCIAL_QUANTITIES}`,
  },
  {
    q: "ما شروط الدفع؟",
    a: `${COMMERCIAL_PAYMENT} ${COMMERCIAL_NO_ONLINE_PAYMENT}`,
  },
  {
    q: "هل يمكن تقديم تصميم أو مقاسات خاصة؟",
    a: `${COMMERCIAL_CUSTOMER_DESIGNS} ${COMMERCIAL_ENGRAVING}`,
  },
  {
    q: "ما مدة التصنيع؟",
    a: COMMERCIAL_LEAD_TIME,
  },
  {
    q: "هل يتوفر التوصيل لمحافظتي؟",
    a: COMMERCIAL_DELIVERY,
  },
  {
    q: "ما الضمان المقدَّم؟",
    a: COMMERCIAL_WARRANTY,
  },
  {
    q: "هل توجد تصاميم غير المعروضة في الكتالوج؟",
    a: COMMERCIAL_MORE_DESIGNS,
  },
];

export default function FaqPage() {
  // Same authoritative runtime policy as the quotation cart: database values
  // when readable, mirrored config fallback otherwise (never blocks render).
  const { policy } = useWholesalePolicy();

  const faqItems: readonly FaqItem[] = [
    ...STATIC_FAQ_ITEMS,
    {
      q: "ما الحد الأدنى لطلب الجملة؟",
      a: `${wholesaleMinimumsLine(policy)} هذه هي سياسة الطلب الحالية المعتمدة في الموقع.`,
    },
  ];

  return (
    <MarketingShell>
      <Seo title="الأسئلة الشائعة" description="إجابات عن خامة المنتجات والأسعار والدفع والتصنيع الخاص والتوصيل والضمان لدى منجور." path="/faq" />
      <div className="container max-w-3xl py-10">
        <h1 className="text-3xl font-extrabold text-manjoor-walnut">الأسئلة الشائعة</h1>
        <p className="mt-3 leading-8">
          معلومات تجارية مؤكدة من الورشة. الأسعار والتسليم والتفاصيل النهائية تُثبَّت بعد مراجعة الطلب.
        </p>
        <div className="mt-8 space-y-3">
          {faqItems.map((item) => (
            <details key={item.q} className="group rounded-2xl bg-white p-4 open:pb-5">
              <summary className="cursor-pointer list-none font-bold text-manjoor-walnut marker:hidden">
                <span className="inline-block transition-transform group-open:rotate-45">＋</span> {item.q}
              </summary>
              <p className="mt-3 text-sm leading-7 text-manjoor-charcoal/80">{item.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-8">
          <WhatsAppCta topic="general" label="سؤال آخر؟ تواصل عبر واتساب" />
        </div>
      </div>
    </MarketingShell>
  );
}
