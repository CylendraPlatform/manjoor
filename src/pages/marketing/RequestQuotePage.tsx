import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ZodError } from "zod";
import Seo from "@/components/Seo";
import WhatsAppCta from "@/components/WhatsAppCta";
import MarketingShell from "@/components/marketing/MarketingShell";
import ContactFields from "@/components/marketing/ContactFields";
import PlaceholderVisual from "@/components/marketing/PlaceholderVisual";
import { formatPrice } from "@/lib/format";
import { wholesaleModelByProductId, wholesaleModelBySlug } from "@/content/wholesale-catalog";
import { useQuoteStore } from "@/lib/quote-store";
import { useWholesalePolicy } from "@/lib/wholesale-policy";
import {
  assessWholesaleCart,
  estimatedSubtotalLine,
  remainingToTotalLine,
  wholesaleIssueLine,
  wholesaleMinimumsLine,
  WHOLESALE_PRICE_DISCLAIMER,
} from "@/lib/wholesale-cart";
import { emptyContact, LeadSubmissionDisabledError, quoteRequestSchema, submitQuoteRequest, zodFieldErrors, type ContactDraft } from "@/lib/leads";
import { claimSubmission, releaseSubmission, submissionKey } from "@/lib/submission-guard";
import { trackEvent } from "@/lib/analytics";
import { getErrorMessage } from "@/lib/utils";

export default function RequestQuotePage() {
  const items = useQuoteStore((state) => state.items);
  const setQuantity = useQuoteStore((state) => state.setQuantity);
  const removeItem = useQuoteStore((state) => state.removeItem);
  const clear = useQuoteStore((state) => state.clear);
  const [draft, setDraft] = useState<ContactDraft>(emptyContact());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "disabled" | "duplicate" | "error" | "saved">("idle");
  const [reference, setReference] = useState("");
  // Effective minimums: database policy when readable, mirrored config otherwise.
  // Validation and display always use what the RPC will enforce.
  const { policy } = useWholesalePolicy();

  const assessment = useMemo(
    () =>
      assessWholesaleCart(
        items.map((item) => ({
          modelId: item.productId,
          name: item.name,
          quantity: item.quantity,
          unitPriceIqd: item.unitPriceIqd,
        })),
        policy,
      ),
    [items, policy],
  );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    // Defense in depth: the button is disabled for ineligible carts, and the
    // same reusable rules re-check here so a crafted request cannot bypass them.
    if (!assessment.isEligible) {
      const firstIssue = assessment.issues[0];
      setErrors({
        items: firstIssue
          ? wholesaleIssueLine(firstIssue)
          : remainingToTotalLine(assessment.remainingToTotalMinimum),
      });
      setStatus("idle");
      return;
    }
    const payload = {
      ...draft,
      items: items.map((item) => ({ productId: item.productId, name: item.name, quantity: item.quantity })),
    };
    const parsed = quoteRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    const key = submissionKey(["quote", parsed.data.phone, ...parsed.data.items.map((item) => `${item.productId}:${item.quantity}`)]);
    if (claimSubmission(key) === "duplicate") {
      setStatus("duplicate");
      return;
    }
    setStatus("sending");
    try {
      const result = await submitQuoteRequest(parsed.data);
      setReference(result.referenceNumber);
      setStatus("saved");
      clear();
      trackEvent("quote_submission_success", { lines: parsed.data.items.length });
    } catch (error) {
      releaseSubmission(key);
      if (error instanceof LeadSubmissionDisabledError) setStatus("disabled");
      else if (error instanceof ZodError) setErrors(zodFieldErrors(error));
      else {
        setStatus("error");
        setErrors({ form: getErrorMessage(error) });
      }
    }
  };

  return (
    <MarketingShell>
      <Seo title="طلب عرض سعر" description="اجمع كميات المنتجات المعتمدة واطلب عرض سعر من منجور. هذا ليس شراءً مكتملاً." path="/request-quote" />
      <div className="container max-w-3xl py-10">
        <h1 className="text-3xl font-extrabold text-manjoor-walnut">طلب عرض سعر</h1>
        <p className="mt-2 text-sm leading-7">قائمة استفسار بالكميات. لا تُنشئ طلباً مدفوعاً ولا تخصم مخزوناً.</p>
        <p className="mt-2 text-sm leading-7">{wholesaleMinimumsLine(policy)}</p>
        {items.length === 0 ? (
          <p className="mt-6 rounded-2xl bg-white p-6">
            لا توجد منتجات في الطلب. <Link to="/products" className="font-bold text-manjoor-walnut underline">استعرض البكّارات</Link>
          </p>
        ) : (
          <>
            <ul className="mt-6 space-y-3">
              {items.map((item) => {
                const unitPrice = item.unitPriceIqd ?? null;
                // Older saved carts may lack imageUrl: recover the authentic
                // catalog photo by UUID, then slug, before the placeholder.
                const resolvedImage =
                  item.imageUrl ??
                  wholesaleModelByProductId(item.productId)?.image ??
                  wholesaleModelBySlug(item.slug)?.image ??
                  null;
                return (
                  <li key={item.productId} className="flex gap-4 rounded-2xl bg-white p-4">
                    <Link to={`/products/${item.slug}`} className="shrink-0" aria-label={item.name}>
                      {resolvedImage ? (
                        <img
                          src={resolvedImage}
                          alt={item.name}
                          loading="lazy"
                          className="h-20 w-20 rounded-xl object-cover sm:h-24 sm:w-24"
                        />
                      ) : (
                        <PlaceholderVisual label="بانتظار صورة معتمدة" className="h-20 w-20 rounded-xl sm:h-24 sm:w-24" />
                      )}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/products/${item.slug}`} className="block font-bold text-manjoor-walnut">{item.name}</Link>
                      <p className="text-xs text-manjoor-charcoal/60">{item.slug}</p>
                      {unitPrice != null && (
                        <p className="mt-1 text-xs text-manjoor-charcoal/70">السعر التقديري للقطعة: {formatPrice(unitPrice)}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <label className="text-sm">
                          الكمية
                          <input
                            className="mr-2 h-10 w-20 rounded-lg border px-2"
                            type="number"
                            min={policy.minQuantityPerModel}
                            value={item.quantity}
                            aria-label={`كمية ${item.name}`}
                            onChange={(event) => setQuantity(item.productId, Number(event.target.value))}
                          />
                        </label>
                        <button type="button" className="text-sm text-destructive" onClick={() => removeItem(item.productId)}>حذف</button>
                      </div>
                      {unitPrice != null && (
                        <p className="mt-2 text-sm font-bold text-manjoor-walnut">
                          المجموع التقديري للسطر: {formatPrice(unitPrice * item.quantity)}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {assessment.issues.map((issue, index) => (
              <p key={index} className="mt-3 text-sm font-bold text-destructive" role="alert">{wholesaleIssueLine(issue)}</p>
            ))}
            {!assessment.meetsTotalMinimum && (
              <p className="mt-2 text-sm font-bold text-manjoor-charcoal/80" role="status">
                {remainingToTotalLine(assessment.remainingToTotalMinimum, policy)}
              </p>
            )}
            {assessment.estimatedSubtotalIqd != null && (
              <div className="mt-4 rounded-2xl bg-white p-4">
                <p className="text-lg font-extrabold text-manjoor-walnut">{estimatedSubtotalLine(assessment.estimatedSubtotalIqd)}</p>
                <p className="mt-1 text-xs leading-6 text-manjoor-charcoal/70">{WHOLESALE_PRICE_DISCLAIMER}</p>
              </div>
            )}
            {!assessment.isEligible && (
              <div className="mt-4">
                <WhatsAppCta topic="wholesale" label="للاستفسار عن كميات أصغر، تواصل عبر واتساب" variant="outline" />
              </div>
            )}
          </>
        )}
        {errors.items && <p className="mt-3 text-sm text-destructive" role="alert">{errors.items}</p>}
        <form className="mt-8 space-y-4" onSubmit={submit} noValidate>
          <ContactFields value={draft} errors={errors} onChange={setDraft} />
          <button
            type="submit"
            disabled={status === "sending" || items.length === 0 || !assessment.isEligible}
            className="h-12 w-full rounded-full bg-manjoor-walnut font-bold text-manjoor-sand disabled:opacity-60"
          >
            أرسل طلب العرض
          </button>
          {status === "disabled" && <p role="alert">لم يُحفظ الطلب على الخادم. الإرسال العام ما زال مغلقاً حتى اجتياز فحص الأمان، لذلك لا يوجد رقم مرجعي.</p>}
          {status === "duplicate" && <p role="alert">تم منع إرسال مكرر.</p>}
          {status === "error" && <p role="alert">{errors.form ?? "فشل الحفظ. لا تعتبر الطلب ناجحاً."}</p>}
          {status === "saved" && (
            <div className="space-y-3">
              <p role="status">تم الحفظ. المرجع: {reference}. واتساب لا يرسل الطلب تلقائياً.</p>
              <WhatsAppCta topic="followup" referenceNumber={reference} label="متابعة الطلب عبر واتساب" />
            </div>
          )}
        </form>
      </div>
    </MarketingShell>
  );
}
