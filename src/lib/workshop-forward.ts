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

function toAsciiDigits(raw: string): string {
  return raw.replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC_DIGITS.indexOf(d)));
}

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
    title: item.productName,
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
    `العميل: ${lead.name}`,
    `الهاتف: ${formatCallableIraqiPhone(lead.phone)}`,
    `المحافظة: ${lead.governorate ?? "—"}`,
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
  if (lead.notes && lead.notes.trim().length > 0) {
    out.push(`ملاحظات العميل: ${lead.notes.trim()}`);
  }
  return out.join("\n");
}

/** Official click-to-chat link; null when the workshop number is not a valid Iraqi mobile. */
export function buildWorkshopWhatsAppUrl(workshopNumber: string, message: string): string | null {
  const digits = normalizeBusinessWhatsApp(toAsciiDigits(workshopNumber));
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
