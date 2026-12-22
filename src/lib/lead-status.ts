export const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "NEGOTIATING",
  "AWAITING_DEPOSIT",
  "CONFIRMED",
  "IN_PRODUCTION",
  "READY",
  "COMPLETED",
  "CANCELLED",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "طلب جديد",
  CONTACTED: "تم التواصل",
  QUOTED: "تم تقديم السعر",
  NEGOTIATING: "جاري التفاوض",
  AWAITING_DEPOSIT: "بانتظار العربون",
  CONFIRMED: "تم تأكيد الاتفاق واستلام العربون",
  IN_PRODUCTION: "قيد التصنيع",
  READY: "جاهز للتسليم",
  COMPLETED: "مكتمل",
  CANCELLED: "ملغي",
};

const LEGACY_STATUS_MAP: Record<string, LeadStatus> = {
  new: "NEW",
  contacted: "CONTACTED",
  qualified: "CONTACTED",
  quoted: "QUOTED",
  won: "AWAITING_DEPOSIT",
  lost: "CANCELLED",
  spam: "CANCELLED",
  invalid: "CANCELLED",
};

export function normalizeLeadStatus(raw: string): LeadStatus | null {
  if ((LEAD_STATUSES as readonly string[]).includes(raw)) return raw as LeadStatus;
  return LEGACY_STATUS_MAP[raw] ?? null;
}

export function isLeadStatus(value: string): value is LeadStatus {
  return normalizeLeadStatus(value) !== null;
}

const NEXT: Record<LeadStatus, readonly LeadStatus[]> = {
  NEW: ["CONTACTED", "CANCELLED"],
  CONTACTED: ["QUOTED", "NEGOTIATING", "CANCELLED"],
  QUOTED: ["NEGOTIATING", "AWAITING_DEPOSIT", "CANCELLED"],
  NEGOTIATING: ["QUOTED", "AWAITING_DEPOSIT", "CANCELLED"],
  AWAITING_DEPOSIT: ["CONFIRMED", "NEGOTIATING", "CANCELLED"],
  CONFIRMED: ["IN_PRODUCTION", "CANCELLED"],
  IN_PRODUCTION: ["READY", "CANCELLED"],
  READY: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export interface TransitionGuardContext {
  depositVerified?: boolean;
  depositAmountIqd?: number | null;
  agreedPriceIqd?: number | null;
}

/**
 * Checks whether a status transition is allowed.
 * Enforces the V2 rule: IN_PRODUCTION is NEVER allowed before CONFIRMED
 * and verified deposit receipt (depositVerified === true && depositAmountIqd > 0).
 */
export function canTransition(
  from: LeadStatus,
  to: LeadStatus,
  context: TransitionGuardContext = {},
): boolean {
  if (!NEXT[from].includes(to)) return false;
  if (to === "CONFIRMED") {
    return (
      context.depositVerified === true &&
      typeof context.depositAmountIqd === "number" &&
      context.depositAmountIqd > 0 &&
      typeof context.agreedPriceIqd === "number" &&
      context.agreedPriceIqd > 0
    );
  }
  if (to === "IN_PRODUCTION") {
    return (
      from === "CONFIRMED" &&
      context.depositVerified === true &&
      typeof context.depositAmountIqd === "number" &&
      context.depositAmountIqd > 0
    );
  }
  return true;
}

export function nextStatuses(from: LeadStatus): readonly LeadStatus[] {
  return NEXT[from];
}

export function calculateRemainingBalance(
  agreedPriceIqd: number | null | undefined,
  depositAmountIqd: number | null | undefined,
): number | null {
  if (typeof agreedPriceIqd !== "number" || !Number.isFinite(agreedPriceIqd)) return null;
  if (typeof depositAmountIqd !== "number" || !Number.isFinite(depositAmountIqd)) return agreedPriceIqd;
  return Math.max(0, agreedPriceIqd - depositAmountIqd);
}

export interface LeadSummaryInput {
  status: LeadStatus;
  source: string;
  governorate: string | null;
}

export interface LeadSummary {
  total: number;
  byStatus: Record<LeadStatus, number>;
  uncontacted: number;
  pendingQuote: number;
  confirmedDeposit: number;
  inProduction: number;
  completed: number;
  cancelled: number;
  bySource: Record<string, number>;
  byGovernorate: Record<string, number>;
}

export function summarizeLeads(leads: LeadSummaryInput[]): LeadSummary {
  const byStatus = Object.fromEntries(LEAD_STATUSES.map((status) => [status, 0])) as Record<LeadStatus, number>;
  const bySource: Record<string, number> = {};
  const byGovernorate: Record<string, number> = {};
  for (const lead of leads) {
    byStatus[lead.status] += 1;
    bySource[lead.source] = (bySource[lead.source] ?? 0) + 1;
    if (lead.governorate) byGovernorate[lead.governorate] = (byGovernorate[lead.governorate] ?? 0) + 1;
  }
  return {
    total: leads.length,
    byStatus,
    uncontacted: byStatus.NEW,
    pendingQuote: byStatus.CONTACTED + byStatus.QUOTED + byStatus.NEGOTIATING + byStatus.AWAITING_DEPOSIT,
    confirmedDeposit: byStatus.CONFIRMED,
    inProduction: byStatus.IN_PRODUCTION,
    completed: byStatus.COMPLETED,
    cancelled: byStatus.CANCELLED,
    bySource,
    byGovernorate,
  };
}
