import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { StaffLead } from "@/lib/staff-leads";
import {
  buildWorkshopForwardMessage,
  buildWorkshopWhatsAppUrl,
  formatCallableIraqiPhone,
  WHATSAPP_URL_SAFE_LENGTH,
} from "@/lib/workshop-forward";
import { fetchWorkshopWhatsApp, saveWorkshopWhatsApp } from "@/lib/workshop-settings";
import { getErrorMessage } from "@/lib/utils";

interface WorkshopForwardPanelProps {
  lead: StaffLead;
}

const WORKSHOP_CONTACT_QUERY_KEY = ["workshop-contact"] as const;

/**
 * MJ-V2-009 — admin-only manual forwarding of an RFQ to الأسطة عدي.
 * Shows a preview, a copy button and an official wa.me link. Opening WhatsApp
 * never marks anything as sent, and nothing here is tracked in analytics.
 */
export default function WorkshopForwardPanel({ lead }: WorkshopForwardPanelProps) {
  const queryClient = useQueryClient();
  const contact = useQuery({ queryKey: WORKSHOP_CONTACT_QUERY_KEY, queryFn: fetchWorkshopWhatsApp });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [editingNumber, setEditingNumber] = useState(false);
  const [numberInput, setNumberInput] = useState("");
  const [numberError, setNumberError] = useState<string | null>(null);
  const [savingNumber, setSavingNumber] = useState(false);

  const message = useMemo(() => buildWorkshopForwardMessage(lead), [lead]);
  const workshopNumber = contact.data?.ok ? contact.data.whatsapp : null;
  const waUrl = workshopNumber ? buildWorkshopWhatsAppUrl(workshopNumber, message) : null;
  const contactError = contact.data && !contact.data.ok ? contact.data.message : null;

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopyStatus("تم نسخ الرسالة.");
    } catch {
      setCopyStatus("تعذر النسخ التلقائي. حدّد النص من المعاينة وانسخه يدوياً.");
    }
  };

  const saveNumber = async () => {
    setNumberError(null);
    setSavingNumber(true);
    try {
      await saveWorkshopWhatsApp(numberInput);
      await queryClient.invalidateQueries({ queryKey: WORKSHOP_CONTACT_QUERY_KEY });
      setEditingNumber(false);
      setNumberInput("");
    } catch (error: unknown) {
      setNumberError(getErrorMessage(error));
    } finally {
      setSavingNumber(false);
    }
  };

  if (!lead.consentGiven) {
    return (
      <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
        موافقة العميل على التواصل غير مسجلة لهذا الطلب، لذلك لا يمكن تحويل بياناته إلى الأسطة عدي.
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border p-3">
      <button
        type="button"
        onClick={() => setPreviewOpen((open) => !open)}
        className="w-full rounded-full bg-[#1f7a4d] px-4 py-2 text-sm font-bold text-white sm:w-auto"
        aria-expanded={previewOpen}
      >
        إرسال للأسطة عدي عبر واتساب
      </button>

      {previewOpen && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            راجع بيانات العميل قبل الفتح. الرسالة لا تحتوي أسعاراً ولا عربوناً. فتح واتساب لا يعني الإرسال: اضغط إرسال داخل واتساب بنفسك.
          </p>
          <pre
            dir="rtl"
            aria-label="معاينة رسالة الأسطة عدي"
            className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted/40 p-3 font-sans text-xs leading-6"
          >
            {message}
          </pre>

          <div className="flex flex-wrap gap-2">
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[#1f7a4d] px-4 py-2 text-xs font-bold text-white"
              >
                فتح واتساب مع الرسالة
              </a>
            ) : (
              <span className="rounded-full border px-4 py-2 text-xs text-muted-foreground">
                {contactError ? "تعذر قراءة رقم الأسطة عدي" : "رقم واتساب الأسطة عدي غير مضبوط بعد"}
              </span>
            )}
            <button type="button" onClick={copyMessage} className="rounded-full border px-4 py-2 text-xs font-bold">
              نسخ الرسالة
            </button>
          </div>
          {waUrl && waUrl.length > WHATSAPP_URL_SAFE_LENGTH && (
            <p className="text-xs font-bold text-amber-700" role="status">
              الرسالة طويلة وقد لا تظهر كاملة عند فتح واتساب. استخدم «نسخ الرسالة» ثم الصقها في المحادثة.
            </p>
          )}
          {copyStatus && <p className="text-xs" role="status">{copyStatus}</p>}

          {!contactError && (
            <div className="space-y-2 border-t pt-3 text-xs">
              <p>
                رقم الأسطة عدي:{" "}
                <span dir="ltr">{workshopNumber ? formatCallableIraqiPhone(workshopNumber) : "—"}</span>
                {!editingNumber && (
                  <button type="button" onClick={() => setEditingNumber(true)} className="ms-2 underline">
                    {workshopNumber ? "تعديل الرقم" : "إضافة الرقم"}
                  </button>
                )}
              </p>
              {editingNumber && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2">
                    <span>رقم واتساب الأسطة عدي</span>
                    <input
                      dir="ltr"
                      inputMode="tel"
                      placeholder="07xxxxxxxxx"
                      value={numberInput}
                      onChange={(event) => setNumberInput(event.target.value)}
                      className="w-40 rounded-md border px-2 py-1"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={saveNumber}
                    disabled={savingNumber || numberInput.trim().length === 0}
                    className="rounded-full bg-primary px-3 py-1 font-bold text-primary-foreground disabled:opacity-50"
                  >
                    حفظ الرقم
                  </button>
                  <button type="button" onClick={() => { setEditingNumber(false); setNumberError(null); }} className="underline">
                    إلغاء
                  </button>
                </div>
              )}
              {numberError && <p className="text-destructive" role="alert">{numberError}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
