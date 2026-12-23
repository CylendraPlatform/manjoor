import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchInternalModelPrices,
  fetchStaffLeads,
  updateStaffLead,
  type StaffLead,
  type StaffLeadsResult,
} from "@/lib/staff-leads";
import {
  calculateRemainingBalance,
  canTransition,
  LEAD_STATUS_LABELS,
  nextStatuses,
  summarizeLeads,
  type LeadStatus,
} from "@/lib/lead-status";
import { wholesaleModelByProductId } from "@/content/wholesale-catalog";
import { formatPrice } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import WorkshopForwardPanel from "@/components/admin/WorkshopForwardPanel";

const SOURCE_LABEL: Record<string, string> = {
  quote_request: "عرض سعر",
  wholesale: "جملة",
  custom_order: "حسب الطلب",
  contact: "تواصل",
};

const toIntOrNull = (raw: string): number | null => {
  const n = Number(raw);
  return raw.trim() !== "" && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
};

export default function AdminLeads() {
  const queryClient = useQueryClient();
  const leads = useQuery({ queryKey: ["staff-leads"], queryFn: fetchStaffLeads });
  const internalPrices = useQuery({ queryKey: ["internal-model-prices"], queryFn: fetchInternalModelPrices });
  const [selected, setSelected] = useState<string | null>(null);
  // updated_at of the row the form values were copied from. Used for the
  // optimistic-concurrency check so a background refetch can never pair
  // another admin's newer timestamp with this form's stale values.
  const [snapshotUpdatedAt, setSnapshotUpdatedAt] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [quotedPrice, setQuotedPrice] = useState("");
  const [agreedPrice, setAgreedPrice] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [depositVerified, setDepositVerified] = useState(false);
  const [deliveryDate, setDeliveryDate] = useState("");
  const [agreedTerms, setAgreedTerms] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);

  const result = leads.data;
  const rows: StaffLead[] = result?.ok ? result.leads : [];
  const summary = summarizeLeads(rows.map((lead) => ({
    status: lead.status,
    source: lead.source,
    governorate: lead.governorate,
  })));
  const current = rows.find((lead) => lead.id === selected) ?? null;

  const selectLead = (lead: StaffLead) => {
    setSelected(lead.id);
    setSnapshotUpdatedAt(lead.updatedAt);
    setNote(lead.followUpNotes ?? "");
    setQuotedPrice(lead.quotedPriceIqd != null ? String(lead.quotedPriceIqd) : "");
    setAgreedPrice(lead.agreedPriceIqd != null ? String(lead.agreedPriceIqd) : "");
    setDepositAmount(lead.depositAmountIqd != null ? String(lead.depositAmountIqd) : "");
    setDepositVerified(lead.depositVerified);
    setDeliveryDate(lead.agreedDeliveryDate ?? "");
    setAgreedTerms(lead.agreedTerms ?? "");
    setActionError("");
  };

  const isStale = current !== null && snapshotUpdatedAt !== current.updatedAt;

  const parsedQuoted = toIntOrNull(quotedPrice);
  const parsedAgreed = toIntOrNull(agreedPrice);
  const parsedDeposit = toIntOrNull(depositAmount);
  const remainingBalance = calculateRemainingBalance(parsedAgreed, parsedDeposit);

  const saveOrMove = async (nextStatus: LeadStatus) => {
    if (!current || isStale) return;
    if (
      nextStatus !== current.status &&
      !canTransition(current.status, nextStatus, {
        depositVerified,
        depositAmountIqd: parsedDeposit,
        agreedPriceIqd: parsedAgreed,
      })
    ) {
      setActionError(
        nextStatus === "IN_PRODUCTION"
          ? "لا يمكن بدء التصنيع قبل تأكيد الاتفاق والتحقق من استلام العربون."
          : "يجب إدخال السعر المتفق عليه ومبلغ العربون وتأكيد استلامه أولاً.",
      );
      return;
    }
    setActionError("");
    setSaving(true);
    try {
      await updateStaffLead(current.id, {
        currentStatus: current.status,
        nextStatus,
        expectedUpdatedAt: snapshotUpdatedAt,
        followUpNotes: note,
        quotedPriceIqd: parsedQuoted,
        agreedPriceIqd: parsedAgreed,
        depositAmountIqd: parsedDeposit,
        depositVerified,
        agreedDeliveryDate: deliveryDate || null,
        agreedTerms: agreedTerms || null,
      });
      await queryClient.invalidateQueries({ queryKey: ["staff-leads"] });
      // Re-sync the form to the row we just saved so our own save is not
      // reported as a conflict.
      const refreshed = queryClient.getQueryData<StaffLeadsResult>(["staff-leads"]);
      const saved = refreshed?.ok ? refreshed.leads.find((lead) => lead.id === current.id) : undefined;
      if (saved) selectLead(saved);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">طلبات عروض الأسعار والتصنيع (V2)</h2>
        <p className="text-sm text-muted-foreground">
          الأسعار المرجعية وأرقام الواتساب سرية للإدارة فقط. لا يبدأ التصنيع إلا بعد تأكيد الاتفاق واستلام العربون.
        </p>
      </div>

      {leads.isLoading && <p>جارٍ التحميل…</p>}
      {result && result.ok === false && (
        <p role="alert" className="rounded-xl border border-dashed p-4 leading-7">
          تعذّر قراءة الطلبات: {result.message}.
        </p>
      )}

      {result?.ok && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="طلبات جديدة" value={summary.uncontacted} />
            <Stat label="قيد التفاوض والتسعير" value={summary.pendingQuote} />
            <Stat label="مؤكدة بالعربون" value={summary.confirmedDeposit} />
            <Stat label="تصنيع / مكتمل" value={summary.inProduction + summary.completed} />
          </div>

          {rows.length === 0 && <p>لا توجد طلبات عروض أسعار محفوظة.</p>}

          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-right">
                  <th className="p-3">رقم الطلب</th>
                  <th className="p-3">العميل</th>
                  <th className="p-3">المحافظة</th>
                  <th className="p-3">المصدر</th>
                  <th className="p-3">الحالة</th>
                  <th className="p-3">العربون</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((lead) => (
                  <tr
                    key={lead.id}
                    className={`cursor-pointer border-b hover:bg-muted/40 ${selected === lead.id ? "bg-muted/60" : ""}`}
                    onClick={() => selectLead(lead)}
                  >
                    <td className="p-3 font-mono text-xs">{lead.reference}</td>
                    <td className="p-3">{lead.name}</td>
                    <td className="p-3">{lead.governorate ?? "—"}</td>
                    <td className="p-3">{SOURCE_LABEL[lead.source] ?? lead.source}</td>
                    <td className="p-3">{LEAD_STATUS_LABELS[lead.status]}</td>
                    <td className="p-3">{lead.depositVerified ? "مؤكد" : "غير مؤكد"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {current && (
            <section className="space-y-4 rounded-xl border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <div>
                  <h3 className="text-lg font-bold">{current.reference} — {current.name}</h3>
                  <p className="text-xs text-muted-foreground">
                    تاريخ الإرسال: {new Date(current.createdAt).toLocaleString("ar-IQ")} · الحالة: {LEAD_STATUS_LABELS[current.status]}
                  </p>
                </div>
                <span className="rounded-full border px-3 py-1 text-xs font-medium">
                  موافقة واتساب: {current.consentGiven ? "نعم" : "غير مسجلة"}
                </span>
              </div>

              <div className="grid gap-2 text-sm sm:grid-cols-3">
                <p><strong>واتساب:</strong> <span dir="ltr">{current.phone}</span></p>
                <p><strong>المحافظة:</strong> {current.governorate ?? "—"}</p>
                <p><strong>النشاط:</strong> {current.businessName ?? "—"}</p>
                {current.productInterest && <p><strong>الاهتمام:</strong> {current.productInterest}</p>}
                {current.expectedQuantity && <p><strong>الكمية المتوقعة:</strong> {current.expectedQuantity}</p>}
              </div>
              {current.notes && <p className="rounded-lg bg-muted/40 p-3 text-sm"><strong>ملاحظة العميل:</strong> {current.notes}</p>}

              <WorkshopForwardPanel key={current.id} lead={current} />

              {current.items.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-sm">المنتجات والأسعار المرجعية الداخلية (للإدارة فقط)</h4>
                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b bg-muted/30 text-right">
                          <th className="p-2">الموديل</th>
                          <th className="p-2">الطول</th>
                          <th className="p-2">الكمية</th>
                          <th className="p-2">السعر المرجعي (قطعة)</th>
                          <th className="p-2">المرجعي الإجمالي</th>
                        </tr>
                      </thead>
                      <tbody>
                        {current.items.map((item) => {
                          const model = item.productId ? wholesaleModelByProductId(item.productId) : undefined;
                          const code = model?.id ?? item.modelCode ?? "—";
                          const len = model?.lengthCm ?? item.lengthCm ?? null;
                          const refPrice = code !== "—" ? (internalPrices.data?.[code] ?? null) : null;
                          return (
                            <tr key={item.id} className="border-b">
                              <td className="p-2 font-medium">{item.productName} ({code})</td>
                              <td className="p-2">{len ? `${len} سم` : "—"}</td>
                              <td className="p-2 font-bold">{item.quantity}</td>
                              <td className="p-2">{refPrice != null ? formatPrice(refPrice) : "—"}</td>
                              <td className="p-2">{refPrice != null ? formatPrice(refPrice * item.quantity) : "—"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-medium">
                  السعر المعروض بعد التفاوض (د.ع)
                  <input type="number" min={0} className="mt-1 h-10 w-full rounded-lg border px-2 text-sm" value={quotedPrice} onChange={(e) => setQuotedPrice(e.target.value)} />
                </label>
                <label className="text-xs font-medium">
                  السعر النهائي المتفق عليه (د.ع)
                  <input type="number" min={0} className="mt-1 h-10 w-full rounded-lg border px-2 text-sm" value={agreedPrice} onChange={(e) => setAgreedPrice(e.target.value)} />
                </label>
                <label className="text-xs font-medium">
                  مبلغ العربون المتفق عليه (د.ع)
                  <input type="number" min={0} className="mt-1 h-10 w-full rounded-lg border px-2 text-sm" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} />
                </label>
                <label className="text-xs font-medium">
                  موعد التجهيز المتفق عليه
                  <input type="date" className="mt-1 h-10 w-full rounded-lg border px-2 text-sm" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
                </label>
                <div className="rounded-lg bg-muted/40 p-2 text-xs">
                  <span className="block text-muted-foreground">الرصيد المتبقي</span>
                  <strong className="text-sm">{remainingBalance != null ? formatPrice(remainingBalance) : "—"}</strong>
                </div>
                <label className="flex items-center gap-2 rounded-lg border p-2 text-xs font-medium">
                  <input type="checkbox" checked={depositVerified} onChange={(e) => setDepositVerified(e.target.checked)} />
                  <span>تم التحقق من استلام العربون يدوياً</span>
                </label>
              </div>

              <label className="block text-xs font-medium">
                شروط التجهيز والتسليم والإلغاء المتفق عليها
                <textarea className="mt-1 w-full rounded-lg border p-2 text-sm" rows={2} value={agreedTerms} onChange={(e) => setAgreedTerms(e.target.value)} />
              </label>

              <label className="block text-xs font-medium">
                ملاحظات الإدارة
                <textarea className="mt-1 w-full rounded-lg border p-2 text-sm" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
              </label>

              {isStale && (
                <div role="alert" className="space-y-2 rounded-lg border border-destructive p-3 text-sm">
                  <p className="font-bold text-destructive">
                    تم تعديل هذا الطلب من جلسة أخرى. حمّل أحدث نسخة قبل الحفظ؛ ستُستبدل القيم غير المحفوظة في النموذج.
                  </p>
                  <button
                    type="button"
                    className="rounded-full border px-3 py-1 text-xs font-medium"
                    onClick={() => selectLead(current)}
                  >
                    تحميل أحدث نسخة
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving || isStale}
                  className="rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
                  onClick={() => saveOrMove(current.status)}
                >
                  حفظ التعديلات
                </button>
                {nextStatuses(current.status).map((next) => {
                  const allowed = canTransition(current.status, next, {
                    depositVerified,
                    depositAmountIqd: parsedDeposit,
                    agreedPriceIqd: parsedAgreed,
                  });
                  return (
                    <button
                      key={next}
                      type="button"
                      disabled={saving || isStale || !allowed}
                      title={!allowed ? "يتطلب تأكيد الاتفاق واستلام العربون أولاً" : undefined}
                      className="rounded-full border px-3 py-2 text-xs font-medium disabled:opacity-40"
                      onClick={() => saveOrMove(next)}
                    >
                      نقل إلى: {LEAD_STATUS_LABELS[next]}
                    </button>
                  );
                })}
              </div>

              {actionError && <p role="alert" className="text-sm font-bold text-destructive">{actionError}</p>}

              {current.statusHistory.length > 0 && (
                <div className="border-t pt-3">
                  <h4 className="text-xs font-bold text-muted-foreground">سجل تغييرات الحالة</h4>
                  <ul className="mt-2 space-y-1 text-xs">
                    {current.statusHistory.map((h) => (
                      <li key={h.id}>
                        {new Date(h.createdAt).toLocaleString("ar-IQ")} — {h.fromStatus ? `${h.fromStatus} ← ` : ""}{h.toStatus} ({h.changedByLabel ?? "system"})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
