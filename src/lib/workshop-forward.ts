import { primaryImage } from "@/content/product-gallery";
import { wholesaleModelByProductId, wholesaleModelBySlug } from "@/content/wholesale-catalog";
import { normalizeBusinessWhatsApp } from "@/lib/whatsapp";
import type { StaffLead } from "@/lib/staff-leads";

/**
 * MJ-V2-009 — manual forwarding of an RFQ to the workshop master (الأسطة عدي).
 *
 * Builds the message from the lead as stored in Supabase. The admin reviews it,
 * then opens WhatsApp themselves. Nothing is sent automatically, nothing is
 * tracked, and prices / deposit / negotiation fields are never included.
 */

/** Public site whose product pages and images are linked in the message. */
export const PUBLIC_SITE_ORIGIN = "https://manjoor.store";

export type WorkshopForwardLead = Pick<StaffLead, "reference" | "name" | "phone" | "governorate" | "notes" | "items">;

const ARABIC_INDIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function toAsciiDigits(raw: string): string {
  return raw.replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC_DIGITS.indexOf(d)));
}

/** Bidi embedding/override/isolate controls and zero-width marks a customer could use to reorder text. */
const BIDI_CONTROLS = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/** Customer-supplied single-line field: no bidi controls, no line breaks (cannot fake extra message lines). */
export function cleanSingleLine(raw: string): string {
  return raw.replace(BIDI_CONTROLS, "").replace(/\s*[\r\n]+\s*/g, " ").trim();
}

/** Customer notes: keep line breaks, drop bidi controls, indent continuation lines so they cannot pose as message fields. */
export function cleanNotes(raw: string): string {
  return raw
    .replace(BIDI_CONTROLS, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join("\n   ");
}

/** wa.me links longer than this are unreliable in browsers and WhatsApp; the copy button is the fallback. */
export const WHATSAPP_URL_SAFE_LENGTH = 4000;

/** "+964 770 123 4567" for a valid Iraqi mobile; otherwise the stored value as-is. */
export function formatCallableIraqiPhone(raw: string): string {
  const digits = normalizeBusinessWhatsApp(toAsciiDigits(raw));
  if (!digits) return raw.trim();
  const local = digits.slice(3);
  return `+964 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}

interface ResolvedLine {
  title: string;
  code: string | null;
  quantity: number;
  lengthCm: number | null;
  pageUrl: string | null;
  imageUrl: string | null;
}

function resolveLine(item: WorkshopForwardLead["items"][number]): ResolvedLine {
  const model =
    (item.productId ? wholesaleModelByProductId(item.productId) : undefined) ??
    (item.modelCode ? wholesaleModelBySlug(item.modelCode.toLowerCase()) : undefined);
  return {
    title: cleanSingleLine(item.productName),
    code: model?.id ?? item.modelCode,
    quantity: item.quantity,
    lengthCm: model?.lengthCm ?? item.lengthCm,
    pageUrl: model ? `${PUBLIC_SITE_ORIGIN}/products/${model.slug}` : null,
    imageUrl: model ? `${PUBLIC_SITE_ORIGIN}${primaryImage(model)}` : null,
  };
}

export function buildWorkshopForwardMessage(lead: WorkshopForwardLead): string {
  const lines = lead.items.map(resolveLine);
  const totalPieces = lines.reduce((sum, line) => sum + line.quantity, 0);

  const out: string[] = [
    `طلب جديد — ${lead.reference}`,
    "الأسطة عدي، هاي تفاصيل الطلب من موقع منجور:",
    "",
    `العميل: ${cleanSingleLine(lead.name)}`,
    // LRI … PDI keeps "+964 7XX XXX XXXX" in order inside right-to-left text.
    `الهاتف: \u2066${formatCallableIraqiPhone(lead.phone)}\u2069`,
    `المحافظة: ${lead.governorate ? cleanSingleLine(lead.governorate) : "—"}`,
    "",
    "الموديلات:",
  ];

  lines.forEach((line, index) => {
    out.push(`${index + 1}) ${line.title}`);
    if (line.code) out.push(`   الكود: ${line.code}`);
    out.push(`   الكمية: ${line.quantity}`);
    if (line.lengthCm) out.push(`   الطول: ${line.lengthCm} سم`);
    if (line.pageUrl) out.push(`   الصفحة: ${line.pageUrl}`);
    if (line.imageUrl) out.push(`   الصورة: ${line.imageUrl}`);
  });

  out.push("", `إجمالي القطع: ${totalPieces}`);
  const notes = lead.notes ? cleanNotes(lead.notes) : "";
  if (notes.length > 0) {
    out.push(`ملاحظات العميل: ${notes}`);
  }
  return out.join("\n");
}

/** Official click-to-chat link; null when the workshop number is not a valid Iraqi mobile. */
export function buildWorkshopWhatsAppUrl(workshopNumber: string, message: string): string | null {
  const digits = normalizeBusinessWhatsApp(toAsciiDigits(workshopNumber));
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
