import { Link } from "react-router-dom";
import {
  COMMERCIAL_DELIVERY,
  COMMERCIAL_LEAD_TIME,
  COMMERCIAL_PAYMENT,
  PRODUCT_COMMERCIAL_POINTS,
} from "@/content/commercial-info";

/**
 * Concise commercial information section for product detail pages.
 * All statements come from the workshop's confirmed information
 * (src/content/commercial-info.ts).
 */
export default function CommercialInfo() {
  return (
    <section className="mt-10 rounded-3xl bg-white p-6" aria-label="معلومات تجارية">
      <h2 className="text-xl font-extrabold text-manjoor-walnut">معلومات تجارية</h2>
      <ul className="mt-4 grid gap-2 text-sm leading-7 md:grid-cols-2">
        {PRODUCT_COMMERCIAL_POINTS.map((point) => (
          <li key={point} className="flex gap-2">
            <span aria-hidden="true" className="text-manjoor-brass">•</span>
            <span>{point}</span>
          </li>
        ))}
        <li className="flex gap-2 md:col-span-2">
          <span aria-hidden="true" className="text-manjoor-brass">•</span>
          <span>{COMMERCIAL_PAYMENT}</span>
        </li>
        <li className="flex gap-2">
          <span aria-hidden="true" className="text-manjoor-brass">•</span>
          <span>{COMMERCIAL_LEAD_TIME}</span>
        </li>
        <li className="flex gap-2">
          <span aria-hidden="true" className="text-manjoor-brass">•</span>
          <span>{COMMERCIAL_DELIVERY}</span>
        </li>
      </ul>
      <p className="mt-4 text-xs leading-6 text-manjoor-charcoal/60">
        تفاصيل أكثر في <Link to="/faq" className="font-bold text-manjoor-walnut underline">الأسئلة الشائعة</Link>.
      </p>
    </section>
  );
}
