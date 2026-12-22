import { describe, expect, it } from "vitest";
import {
  calculateRemainingBalance,
  canTransition,
  LEAD_STATUSES,
  LEAD_STATUS_LABELS,
  nextStatuses,
  normalizeLeadStatus,
  summarizeLeads,
} from "./lead-status";

describe("V2 RFQ lead-status workflow & deposit guard", () => {
  it("defines all 10 required V2 statuses with Arabic labels", () => {
    expect(LEAD_STATUSES).toEqual([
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
    ]);
    for (const status of LEAD_STATUSES) {
      expect(LEAD_STATUS_LABELS[status]).toBeTruthy();
    }
  });

  it("normalizes legacy lowercase statuses safely", () => {
    expect(normalizeLeadStatus("new")).toBe("NEW");
    expect(normalizeLeadStatus("won")).toBe("AWAITING_DEPOSIT");
    expect(normalizeLeadStatus("lost")).toBe("CANCELLED");
    expect(normalizeLeadStatus("IN_PRODUCTION")).toBe("IN_PRODUCTION");
    expect(normalizeLeadStatus("unknown")).toBeNull();
  });

  it("blocks IN_PRODUCTION before CONFIRMED and verified deposit", () => {
    expect(canTransition("NEW", "IN_PRODUCTION", { depositVerified: true, depositAmountIqd: 100000 })).toBe(false);
    expect(canTransition("AWAITING_DEPOSIT", "IN_PRODUCTION", { depositVerified: true, depositAmountIqd: 100000 })).toBe(false);
    expect(canTransition("CONFIRMED", "IN_PRODUCTION", { depositVerified: false, depositAmountIqd: 100000 })).toBe(false);
    expect(canTransition("CONFIRMED", "IN_PRODUCTION", { depositVerified: true, depositAmountIqd: 0 })).toBe(false);
    expect(canTransition("CONFIRMED", "IN_PRODUCTION", { depositVerified: true, depositAmountIqd: 100000 })).toBe(true);
  });

  it("requires verified deposit and agreed price to enter CONFIRMED", () => {
    expect(canTransition("AWAITING_DEPOSIT", "CONFIRMED", { depositVerified: false, depositAmountIqd: 50000, agreedPriceIqd: 300000 })).toBe(false);
    expect(canTransition("AWAITING_DEPOSIT", "CONFIRMED", { depositVerified: true, depositAmountIqd: 50000, agreedPriceIqd: 300000 })).toBe(true);
  });

  it("allows closing a rejected quote as CANCELLED", () => {
    expect(nextStatuses("QUOTED")).toContain("CANCELLED");
    expect(canTransition("QUOTED", "CANCELLED")).toBe(true);
    expect(nextStatuses("CANCELLED")).toEqual([]);
  });

  it("computes remaining balance accurately", () => {
    expect(calculateRemainingBalance(500000, 150000)).toBe(350000);
    expect(calculateRemainingBalance(500000, null)).toBe(500000);
    expect(calculateRemainingBalance(null, 150000)).toBeNull();
  });

  it("summarizes deposit-confirmed orders as primary commercial metric", () => {
    const s = summarizeLeads([
      { status: "NEW", source: "quote_request", governorate: "كربلاء" },
      { status: "CONFIRMED", source: "quote_request", governorate: "بغداد" },
      { status: "COMPLETED", source: "quote_request", governorate: "بغداد" },
      { status: "CANCELLED", source: "wholesale", governorate: "البصرة" },
    ]);
    expect(s.uncontacted).toBe(1);
    expect(s.confirmedDeposit).toBe(1);
    expect(s.completed).toBe(1);
    expect(s.cancelled).toBe(1);
  });
});
