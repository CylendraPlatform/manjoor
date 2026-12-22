import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ZodError } from "zod";
import Seo from "@/components/Seo";
import WhatsAppCta from "@/components/WhatsAppCta";
import MarketingShell from "@/components/marketing/MarketingShell";
import ContactFields from "@/components/marketing/ContactFields";
import PlaceholderVisual from "@/components/marketing/PlaceholderVisual";
import { primaryImageForProductId, primaryImageForSlug } from "@/content/product-gallery";
import { wholesaleModelByProductId } from "@/content/wholesale-catalog";
import { useQuoteStore } from "@/lib/quote-store";
import { useWholesalePolicy } from "@/lib/wholesale-policy";
import {
  assessWholesaleCart,
  remainingToTotalLine,
  wholesaleIssueLine,
  wholesaleMinimumsLine,
  WHOLESALE_PRICE_DISCLAIMER,
} from "@/lib/wholesale-cart";
import {
  emptyContact,
  LeadSubmissionDisabledError,
  quoteRequestSchema,
  RFQ_PRE_SUBMIT_NOTICE,
  submitQuoteRequest,
  zodFieldErrors,
  type ContactDraft,
} from "@/lib/leads";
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
  const formStartedRef = useRef(false);
  const { policy } = useWholesalePolicy();

  const onFirstInteract = () => {
    if (formStartedRef.current) return;
    formStartedRef.current = true;
    trackEvent("rfq_form_start", { models: items.length });
  };

  const assessment = useMemo(
    () =>
      assessWholesaleCart(
        items.map((item) => ({
          modelId: item.productId,
          name: item.name,
          quantity: item.quantity,
        })),
        policy,
      ),
    [items, policy],
  );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === "sending") return;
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
      items: items.map((item) => {
        const model = wholesaleModelByProductId(item.productId);
        return {
          productId: item.productId,
          name: item.name,
          quantity: item.quantity,
          ...(model ? { modelCode: model.id, lengthCm: model.lengthCm } : {}),
        };
      }),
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
      trackEvent("quote_submission_success", { lines: parsed.data.items.length, total_qty: assessment.totalQuantity });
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

  if (status === "saved" && reference) {
    return (
      <MarketingShell>
        <Seo title="تم استلام طلب عرض السعر" description="تم حفظ طلب عرض السعر بنجاح." path="/request-quote" />
        <div className="container max-w-2xl py-12">
          <section className="space-y-4 rounded-3xl bg-white p-8 text-center shadow-sm" role="status">
            <h1 className="text-2xl font-extrabold text-manjoor-walnut sm:text-3xl">وصلنا طلبك بنجاح 🌹</h1>
            <p className="inline-block rounded-full bg-manjoor-sand/40 px-5 py-2 text-base font-bold text-manjoor-walnut">
              رقم طلبك: <span dir="ltr">{reference}</span>
            </p>
            <p className="mx-auto max-w-lg text-sm leading-7 text-manjoor-charcoal/80">
              راح يراجع المعمل الموديلات والكميات ويتواصل وياك على رقم الواتساب اللي سجلته حتى تتفقون على السعر والتجهيز.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 pt-4 sm:flex-row">
              <Link
                to="/products"
                className="inline-flex h-12 items-center justify-center rounded-full bg-manjoor-walnut px-8 font-bold text-manjoor-sand"
              >
                العودة إلى الكتالوج
              </Link>
              <WhatsAppCta topic="followup" referenceNumber={reference} label="متابعة الطلب عبر واتساب" variant="outline" />
            </div>
          </section>
        </div>
      </MarketingShell>
    );
  }

  return (
    <MarketingShell>
      <Seo title="طلب عرض سعر" description="اجمع كميات الموديلات المطلوبة وأرسل طلب عرض سعر من معمل منجور. سعر الجملة يحدد حسب الكمية." path="/request-quote" />
      <div className="container max-w-3xl py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-extrabold text-manjoor-walnut">سلة طلب عرض السعر</h1>
          <Link to="/products" className="text-sm font-bold text-manjoor-walnut underline">
            إضافة موديلات أخرى
          </Link>
        </div>
        <p className="mt-2 text-sm leading-7">اختر الموديلات والكميات المطلوبة، وسيتواصل معك المعمل بالسعر وموعد التجهيز.</p>
        <p className="mt-1 text-xs leading-6 text-manjoor-charcoal/70">{wholesaleMinimumsLine(policy)}</p>

        {items.length === 0 ? (
          <p className="mt-6 rounded-2xl bg-white p-6">
            لا توجد منتجات في طلب عرض السعر. <Link to="/products" className="font-bold text-manjoor-walnut underline">استعرض الكتالوج</Link>
          </p>
        ) : (
          <>
            <ul className="mt-6 space-y-3">
              {items.map((item) => {
                const model = wholesaleModelByProductId(item.productId);
                const resolvedImage =
                  item.imageUrl ??
                  primaryImageForProductId(item.productId) ??
                  primaryImageForSlug(item.slug) ??
                  null;
                return (
                  <li key={item.productId} className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm">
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
                      <p className="text-xs text-manjoor-charcoal/65">
                        {model ? `${model.id} — الطول: ${model.lengthCm} سم` : item.slug}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <label className="text-sm">
                          الكمية
                          <input
                            className="mr-2 h-10 w-20 rounded-lg border border-manjoor-sand px-2 text-center"
                            type="number"
                            min={policy.minQuantityPerModel}
                            value={item.quantity}
                            aria-label={`كمية ${item.name}`}
                            onChange={(event) => setQuantity(item.productId, Number(event.target.value))}
                          />
                        </label>
                        <button type="button" className="text-sm text-destructive" onClick={() => removeItem(item.productId)}>حذف</button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-manjoor-charcoal/65">عدد الموديلات</p>
                <p className="text-xl font-extrabold text-manjoor-walnut">{items.length}</p>
              </div>
              <div>
                <p className="text-xs text-manjoor-charcoal/65">مجموع القطع</p>
                <p className="text-xl font-extrabold text-manjoor-walnut">{assessment.totalQuantity}</p>
              </div>
              <p className="text-xs leading-6 text-manjoor-charcoal/70 sm:col-span-2">{WHOLESALE_PRICE_DISCLAIMER}</p>
            </div>

            {assessment.issues.map((issue, index) => (
              <p key={index} className="mt-3 text-sm font-bold text-destructive" role="alert">{wholesaleIssueLine(issue)}</p>
            ))}
            {!assessment.meetsTotalMinimum && (
              <p className="mt-2 text-sm font-bold text-manjoor-charcoal/80" role="status">
                {remainingToTotalLine(assessment.remainingToTotalMinimum, policy)}
              </p>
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
          <ContactFields
            value={draft}
            errors={errors}
            onChange={setDraft}
            mode="rfq"
            showConsent
            onFirstInteract={onFirstInteract}
          />

          <p className="rounded-2xl border border-manjoor-sand bg-manjoor-sand/20 p-4 text-sm font-medium leading-7 text-manjoor-walnut">
            {RFQ_PRE_SUBMIT_NOTICE}
          </p>

          <button
            type="submit"
            disabled={status === "sending" || items.length === 0 || !assessment.isEligible}
            className="h-12 w-full rounded-full bg-manjoor-walnut font-bold text-manjoor-sand disabled:opacity-60"
          >
            {status === "sending" ? "جارٍ إرسال الطلب…" : "إرسال طلب عرض سعر"}
          </button>

          {status === "disabled" && <p role="alert" className="text-sm text-destructive">لم يُحفظ الطلب على الخادم. الإرسال العام ما زال مغلقاً حتى اجتياز فحص الأمان، لذلك لا يوجد رقم مرجعي.</p>}
          {status === "duplicate" && <p role="alert" className="text-sm text-destructive">تم منع إرسال مكرر.</p>}
          {status === "error" && <p role="alert" className="text-sm text-destructive">{errors.form ?? "فشل الحفظ. لا تعتبر الطلب ناجحاً."}</p>}
        </form>
      </div>
    </MarketingShell>
  );
}
