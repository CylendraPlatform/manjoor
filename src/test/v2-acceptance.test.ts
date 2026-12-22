import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { WHOLESALE_MODELS } from "@/content/wholesale-catalog";
import { db } from "@/integrations/supabase/db";
import { supabase } from "@/integrations/supabase/client";
import { submitQuoteRequest } from "@/lib/leads";

describe("MJ-V2-001 acceptance & security invariants", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("Acceptance #7: saved order is never lost if admin notification fails", async () => {
    vi.spyOn(db, "rpc").mockResolvedValue({
      data: { reference: "MJ-RFQ-000099" },
      error: null,
      count: null,
      status: 200,
      statusText: "OK",
    });
    vi.spyOn(supabase.functions, "invoke").mockRejectedValue(new Error("telegram down"));

    const result = await submitQuoteRequest({
      name: "تاجر كربلاء",
      phone: "07701234567",
      governorate: "كربلاء",
      preferredContact: "whatsapp",
      consent: true,
      items: [{ productId: WHOLESALE_MODELS[0].productId, name: WHOLESALE_MODELS[0].title, quantity: 20 }],
    });

    expect(result.referenceNumber).toBe("MJ-RFQ-000099");
  });

  it("Acceptance #12 & #14: public catalog has zero prices and V2 migration stores all 47 prices under admin RLS", () => {
    const migration = readFileSync(
      join(process.cwd(), "supabase/migrations/20261222000100_manjoor_v2_rfq_workflow.sql"),
      "utf8",
    );
    for (const model of WHOLESALE_MODELS) {
      expect("priceIqd" in model).toBe(false);
      expect(migration).toContain(`'${model.id}'`);
    }

    expect(migration).toContain("ALTER TABLE public.internal_model_prices ENABLE ROW LEVEL SECURITY");
    expect(migration).toContain("REVOKE ALL ON TABLE public.internal_model_prices FROM PUBLIC, anon, authenticated");
    expect(migration).toContain("REVOKE SELECT ON TABLE public.products FROM anon");
    expect(migration).toContain("ALTER TABLE public.rfq_status_history ENABLE ROW LEVEL SECURITY");
    expect(migration).toContain("trg_enforce_rfq_production_deposit_guard");
    expect(migration).toContain("trg_log_rfq_status_change");
    expect(migration).toContain("MJ-RFQ-");
  });
});
