import { db } from "@/integrations/supabase/db";
import { getErrorMessage } from "@/lib/utils";
import { normalizeBusinessWhatsApp } from "@/lib/whatsapp";
import { toAsciiDigits } from "@/lib/workshop-forward";

/**
 * MJ-V2-009 — protected, editable WhatsApp number of the workshop master
 * (الأسطة عدي). Stored in `public.workshop_contacts`, readable and writable by
 * admins only (RLS). The number is entered by an admin; it is never hardcoded.
 */
export const WORKSHOP_MASTER_KEY = "workshop_master";

export type WorkshopContactResult =
  | { ok: true; whatsapp: string | null }
  | { ok: false; message: string };

export async function fetchWorkshopWhatsApp(): Promise<WorkshopContactResult> {
  try {
    const { data, error } = await db
      .from("workshop_contacts")
      .select("whatsapp")
      .eq("key", WORKSHOP_MASTER_KEY)
      .maybeSingle();
    if (error) return { ok: false, message: getErrorMessage(error) };
    const raw = data && typeof data === "object" ? (data as Record<string, unknown>).whatsapp : null;
    return { ok: true, whatsapp: typeof raw === "string" && raw.length > 0 ? raw : null };
  } catch (error: unknown) {
    return { ok: false, message: getErrorMessage(error) };
  }
}

/** Validates an Iraqi mobile and stores it as 9647XXXXXXXXX. Throws on invalid input or RLS denial. */
export async function saveWorkshopWhatsApp(raw: string): Promise<string> {
  const digits = normalizeBusinessWhatsApp(toAsciiDigits(raw));
  if (!digits) throw new Error("رقم عراقي غير صالح. اكتب رقم الموبايل مثل 07XXXXXXXXX.");
  const { data, error } = await db
    .from("workshop_contacts")
    .update({ whatsapp: digits }) // updated_at / updated_by are stamped by a DB trigger
    .eq("key", WORKSHOP_MASTER_KEY)
    .select("key");
  if (error) throw error;
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error("تعذر حفظ الرقم. تأكد أن حسابك مدير وأن إعداد الأسطة عدي موجود.");
  }
  return digits;
}
