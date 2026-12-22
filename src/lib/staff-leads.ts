import { db } from "@/integrations/supabase/db";
import { getErrorMessage } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import {
  canTransition,
  normalizeLeadStatus,
  type LeadStatus,
} from "@/lib/lead-status";

export interface StaffLeadItem {
  id: string;
  productId: string | null;
  productName: string;
  quantity: number;
  modelCode: string | null;
  lengthCm: number | null;
}

export interface StaffLeadHistoryEntry {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  changedByLabel: string | null;
  note: string | null;
  createdAt: string;
}

export interface StaffLead {
  id: string;
  reference: string;
  name: string;
  phone: string;
  businessName: string | null;
  governorate: string | null;
  source: string;
  status: LeadStatus;
  productInterest: string | null;
  expectedQuantity: string | null;
  notes: string | null;
  followUpNotes: string | null;
  createdAt: string;
  updatedAt: string | null;
  consentGiven: boolean;
  quotedPriceIqd: number | null;
  agreedPriceIqd: number | null;
  depositAmountIqd: number | null;
  depositVerified: boolean;
  depositVerifiedAt: string | null;
  agreedDeliveryDate: string | null;
  agreedTerms: string | null;
  items: StaffLeadItem[];
  statusHistory: StaffLeadHistoryEntry[];
}

export type StaffLeadsResult =
  | { ok: true; leads: StaffLead[] }
  | { ok: false; message: string };

const numOrNull = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

const strOrNull = (v: unknown): string | null =>
  typeof v === "string" && v.length > 0 ? v : null;

function parseItems(raw: unknown): StaffLeadItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const r = entry as Record<string, unknown>;
    if (typeof r.product_name !== "string" || typeof r.quantity !== "number") return [];
    return [{
      id: typeof r.id === "string" ? r.id : r.product_name,
      productId: strOrNull(r.product_id),
      productName: r.product_name,
      quantity: r.quantity,
      modelCode: strOrNull(r.model_code),
      lengthCm: numOrNull(r.length_cm),
    }];
  });
}

function parseHistory(raw: unknown): StaffLeadHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const r = entry as Record<string, unknown>;
    if (typeof r.to_status !== "string" || typeof r.created_at !== "string") return [];
    return [{
      id: typeof r.id === "string" ? r.id : r.created_at,
      fromStatus: strOrNull(r.from_status),
      toStatus: r.to_status,
      changedByLabel: strOrNull(r.changed_by_label),
      note: strOrNull(r.note),
      createdAt: r.created_at,
    }];
  });
}

function parseLead(row: unknown): StaffLead | null {
  if (!row || typeof row !== "object") return null;
  const record = row as Record<string, unknown>;
  if (typeof record.id !== "string" || typeof record.reference !== "string") return null;
  if (typeof record.name !== "string" || typeof record.phone !== "string") return null;
  if (typeof record.status !== "string") return null;
  const status = normalizeLeadStatus(record.status);
  if (!status) return null;
  if (typeof record.created_at !== "string") return null;

  return {
    id: record.id,
    reference: record.reference,
    name: record.name,
    phone: record.phone,
    businessName: strOrNull(record.business_name),
    governorate: strOrNull(record.governorate),
    source: typeof record.source === "string" ? record.source : "unknown",
    status,
    productInterest: strOrNull(record.product_interest),
    expectedQuantity: strOrNull(record.expected_quantity),
    notes: strOrNull(record.notes),
    followUpNotes: strOrNull(record.follow_up_notes),
    createdAt: record.created_at,
    updatedAt: strOrNull(record.updated_at),
    consentGiven: record.consent_given === true,
    quotedPriceIqd: numOrNull(record.quoted_price_iqd),
    agreedPriceIqd: numOrNull(record.agreed_price_iqd),
    depositAmountIqd: numOrNull(record.deposit_amount_iqd),
    depositVerified: record.deposit_verified === true,
    depositVerifiedAt: strOrNull(record.deposit_verified_at),
    agreedDeliveryDate: strOrNull(record.agreed_delivery_date),
    agreedTerms: strOrNull(record.agreed_terms),
    items: parseItems(record.lead_items),
    statusHistory: parseHistory(record.rfq_status_history),
  };
}

const V2_SELECT =
  "id,reference,name,phone,business_name,governorate,source,status,product_interest,expected_quantity,notes,follow_up_notes,created_at,updated_at,consent_given,quoted_price_iqd,agreed_price_iqd,deposit_amount_iqd,deposit_verified,deposit_verified_at,agreed_delivery_date,agreed_terms,lead_items(id,product_id,product_name,quantity,model_code,length_cm),rfq_status_history(id,from_status,to_status,changed_by_label,note,created_at)";

const LEGACY_SELECT =
  "id,reference,name,phone,business_name,governorate,source,status,product_interest,expected_quantity,notes,follow_up_notes,created_at,updated_at,lead_items(id,product_id,product_name,quantity)";

export async function fetchStaffLeads(): Promise<StaffLeadsResult> {
  const v2 = await db
    .from("leads")
    .select(V2_SELECT)
    .order("created_at", { ascending: false })
    .limit(500);

  let rawRows: unknown[] | null = Array.isArray(v2.data) ? v2.data : null;
  let queryError = v2.error;

  // Fallback to legacy columns if the V2 migration hasn't been applied to the connected DB yet.
  if (queryError) {
    const fallback = await db
      .from("leads")
      .select(LEGACY_SELECT)
      .order("created_at", { ascending: false })
      .limit(500);
    rawRows = Array.isArray(fallback.data) ? fallback.data : null;
    queryError = fallback.error;
  }

  if (queryError) return { ok: false, message: getErrorMessage(queryError) };
  if (!Array.isArray(rawRows)) return { ok: false, message: "استجابة غير متوقعة من الخادم" };
  return {
    ok: true,
    leads: rawRows.flatMap((row) => {
      const lead = parseLead(row);
      return lead ? [lead] : [];
    }),
  };
}

export interface StaffLeadUpdateInput {
  currentStatus: LeadStatus;
  nextStatus: LeadStatus;
  expectedUpdatedAt?: string | null;
  followUpNotes: string;
  quotedPriceIqd: number | null;
  agreedPriceIqd: number | null;
  depositAmountIqd: number | null;
  depositVerified: boolean;
  agreedDeliveryDate: string | null;
  agreedTerms: string | null;
}

export async function updateStaffLead(id: string, input: StaffLeadUpdateInput): Promise<void> {
  if (
    input.nextStatus !== input.currentStatus &&
    !canTransition(input.currentStatus, input.nextStatus, {
      depositVerified: input.depositVerified,
      depositAmountIqd: input.depositAmountIqd,
      agreedPriceIqd: input.agreedPriceIqd,
    })
  ) {
    throw new Error("لا يمكن الانتقال إلى هذه الحالة قبل استيفاء شروط الاتفاق وتأكيد استلام العربون.");
  }

  if (
    ["CONFIRMED", "IN_PRODUCTION", "READY", "COMPLETED"].includes(input.nextStatus) &&
    (!input.depositVerified || !(typeof input.depositAmountIqd === "number" && input.depositAmountIqd > 0) || !(typeof input.agreedPriceIqd === "number" && input.agreedPriceIqd > 0))
  ) {
    throw new Error("لا يمكن إزالة تأكيد العربون أو المبلغ المتفق عليه بعد تأكيد الطلب.");
  }

  const now = new Date().toISOString();
  const patch: Record<string, unknown> = {
    status: input.nextStatus,
    follow_up_notes: input.followUpNotes,
    quoted_price_iqd: input.quotedPriceIqd,
    agreed_price_iqd: input.agreedPriceIqd,
    deposit_amount_iqd: input.depositAmountIqd,
    deposit_verified: input.depositVerified,
    agreed_delivery_date: input.agreedDeliveryDate || null,
    agreed_terms: input.agreedTerms || null,
    updated_at: now,
  };

  let query = db.from("leads").update(patch).eq("id", id);
  if (input.expectedUpdatedAt) {
    query = query.eq("updated_at", input.expectedUpdatedAt);
  }
  const { data: updatedRows, error } = await query.select("id");
  if (error) throw error;
  if (input.expectedUpdatedAt && (!Array.isArray(updatedRows) || updatedRows.length === 0)) {
    throw new Error("تم تعديل هذا الطلب من جلسة أخرى. أعد تحميل الصفحة قبل الحفظ.");
  }

  if (input.nextStatus !== input.currentStatus) {
    if (input.nextStatus === "CONTACTED") trackEvent("rfq_contacted");
    if (input.nextStatus === "QUOTED") trackEvent("rfq_quoted");
    if (input.nextStatus === "CONFIRMED") trackEvent("rfq_deposit_confirmed");
    if (input.nextStatus === "COMPLETED") trackEvent("rfq_completed");
  }
}

/**
 * Fetches internal reference prices from the admin-protected database table.
 * Returns an empty map if the table is unavailable or the caller is not an admin.
 */
export async function fetchInternalModelPrices(): Promise<Readonly<Record<string, number>>> {
  const { data, error } = await db
    .from("internal_model_prices")
    .select("model_code,reference_price_iqd");
  if (error || !Array.isArray(data)) return {};
  const map: Record<string, number> = {};
  for (const row of data) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    if (typeof r.model_code === "string" && typeof r.reference_price_iqd === "number" && Number.isFinite(r.reference_price_iqd)) {
      map[r.model_code] = r.reference_price_iqd;
    }
  }
  return map;
}
