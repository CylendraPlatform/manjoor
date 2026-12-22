import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AdminLeads from "./Leads";
import * as staffLeads from "@/lib/staff-leads";

const SAMPLE_LEAD: staffLeads.StaffLead = {
  id: "lead-1",
  reference: "MJ-RFQ-000001",
  name: "علي كربلاء",
  phone: "+9647701234567",
  businessName: null,
  governorate: "كربلاء",
  source: "quote_request",
  status: "AWAITING_DEPOSIT",
  productInterest: null,
  expectedQuantity: null,
  notes: "طلب تجريبي",
  followUpNotes: "",
  createdAt: "2026-12-22T10:00:00Z",
  updatedAt: "2026-12-22T10:00:00Z",
  consentGiven: true,
  quotedPriceIqd: 300000,
  agreedPriceIqd: 280000,
  depositAmountIqd: 100000,
  depositVerified: false,
  depositVerifiedAt: null,
  agreedDeliveryDate: null,
  agreedTerms: null,
  items: [
    {
      id: "item-1",
      productId: "2cff2ae6-3e91-49db-a68f-98a9b73e4097",
      productName: "بكار خشبي — MJ-CAT-001",
      quantity: 20,
      modelCode: "MJ-CAT-001",
      lengthCm: 50,
    },
  ],
  statusHistory: [],
};

function renderAdminLeads() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const view = render(
    <QueryClientProvider client={client}>
      <AdminLeads />
    </QueryClientProvider>,
  );
  return { ...view, client };
}

describe("AdminLeads V2 negotiation & deposit guard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows internal reference price to admin, computes remaining balance, and blocks CONFIRMED until deposit is verified", async () => {
    vi.spyOn(staffLeads, "fetchStaffLeads").mockResolvedValue({ ok: true, leads: [SAMPLE_LEAD] });
    vi.spyOn(staffLeads, "fetchInternalModelPrices").mockResolvedValue({ "MJ-CAT-001": 15000 });
    const updateSpy = vi.spyOn(staffLeads, "updateStaffLead").mockResolvedValue();

    renderAdminLeads();
    const row = await screen.findByText("MJ-RFQ-000001");
    fireEvent.click(row);

    // Internal reference price for MJ-CAT-001 is 15,000 IQD; 20 pcs = 300,000 IQD
    expect(screen.getByText(/الأسعار المرجعية الداخلية/)).toBeInTheDocument();
    expect(screen.getByText(/١٥٬٠٠٠ د.ع/)).toBeInTheDocument();
    // Remaining balance: 280,000 - 100,000 = 180,000 IQD
    expect(screen.getByText(/١٨٠٬٠٠٠ د.ع/)).toBeInTheDocument();

    const confirmBtn = screen.getByRole("button", { name: /نقل إلى: تم تأكيد الاتفاق واستلام العربون/ });
    expect(confirmBtn).toBeDisabled();

    // Verify deposit checkbox enables CONFIRMED
    fireEvent.click(screen.getByLabelText("تم التحقق من استلام العربون يدوياً"));
    expect(confirmBtn).not.toBeDisabled();

    fireEvent.click(confirmBtn);
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        "lead-1",
        expect.objectContaining({
          nextStatus: "CONFIRMED",
          depositVerified: true,
          agreedPriceIqd: 280000,
          depositAmountIqd: 100000,
        }),
      );
    });
  });

  it("blocks IN_PRODUCTION when deposit is not verified even if status is CONFIRMED", async () => {
    vi.spyOn(staffLeads, "fetchStaffLeads").mockResolvedValue({
      ok: true,
      leads: [{ ...SAMPLE_LEAD, status: "CONFIRMED", depositVerified: false }],
    });
    vi.spyOn(staffLeads, "fetchInternalModelPrices").mockResolvedValue({ "MJ-CAT-001": 15000 });
    renderAdminLeads();
    fireEvent.click(await screen.findByText("MJ-RFQ-000001"));

    const prodBtn = screen.getByRole("button", { name: /نقل إلى: قيد التصنيع/ });
    expect(prodBtn).toBeDisabled();
  });
});

describe("AdminLeads concurrent edit protection (Codex P2 regression)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const OTHER_ADMIN_VERSION: staffLeads.StaffLead = {
    ...SAMPLE_LEAD,
    updatedAt: "2026-12-22T11:00:00Z",
    followUpNotes: "ملاحظة من مدير آخر",
    agreedPriceIqd: 290000,
  };

  it("never saves stale form values with another admin's newer updatedAt after a background refetch", async () => {
    const fetchSpy = vi
      .spyOn(staffLeads, "fetchStaffLeads")
      .mockResolvedValueOnce({ ok: true, leads: [SAMPLE_LEAD] })
      .mockResolvedValue({ ok: true, leads: [OTHER_ADMIN_VERSION] });
    vi.spyOn(staffLeads, "fetchInternalModelPrices").mockResolvedValue({ "MJ-CAT-001": 15000 });
    const updateSpy = vi.spyOn(staffLeads, "updateStaffLead").mockResolvedValue();

    const { client } = renderAdminLeads();
    fireEvent.click(await screen.findByText("MJ-RFQ-000001"));

    // Admin A edits the form from the 10:00 snapshot.
    fireEvent.change(screen.getByLabelText("ملاحظات الإدارة"), { target: { value: "ملاحظتي القديمة" } });

    // Admin B saved meanwhile; a window-focus refetch brings the 11:00 row.
    await client.invalidateQueries({ queryKey: ["staff-leads"] });
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(2));

    expect(await screen.findByRole("alert")).toHaveTextContent(/تم تعديل هذا الطلب من جلسة أخرى/);
    const saveBtn = screen.getByRole("button", { name: "حفظ التعديلات" });
    expect(saveBtn).toBeDisabled();
    fireEvent.click(saveBtn);
    expect(updateSpy).not.toHaveBeenCalled();

    // Loading the newer version replaces the form with admin B's values; saving then uses 11:00.
    fireEvent.click(screen.getByRole("button", { name: "تحميل أحدث نسخة" }));
    expect(screen.getByLabelText("ملاحظات الإدارة")).toHaveValue("ملاحظة من مدير آخر");
    fireEvent.click(screen.getByRole("button", { name: "حفظ التعديلات" }));
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        "lead-1",
        expect.objectContaining({
          expectedUpdatedAt: "2026-12-22T11:00:00Z",
          followUpNotes: "ملاحظة من مدير آخر",
          agreedPriceIqd: 290000,
        }),
      );
    });
  });

  it("sends the snapshot timestamp it was edited from, and does not flag its own save as a conflict", async () => {
    const SAVED_VERSION: staffLeads.StaffLead = { ...SAMPLE_LEAD, updatedAt: "2026-12-22T12:00:00Z", followUpNotes: "تم الحفظ" };
    vi.spyOn(staffLeads, "fetchStaffLeads")
      .mockResolvedValueOnce({ ok: true, leads: [SAMPLE_LEAD] })
      .mockResolvedValue({ ok: true, leads: [SAVED_VERSION] });
    vi.spyOn(staffLeads, "fetchInternalModelPrices").mockResolvedValue({ "MJ-CAT-001": 15000 });
    const updateSpy = vi.spyOn(staffLeads, "updateStaffLead").mockResolvedValue();

    renderAdminLeads();
    fireEvent.click(await screen.findByText("MJ-RFQ-000001"));
    fireEvent.change(screen.getByLabelText("ملاحظات الإدارة"), { target: { value: "تم الحفظ" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ التعديلات" }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        "lead-1",
        expect.objectContaining({ expectedUpdatedAt: "2026-12-22T10:00:00Z", followUpNotes: "تم الحفظ" }),
      );
    });
    // After the post-save refetch the form re-syncs to 12:00: no conflict banner, saving stays enabled.
    await waitFor(() => expect(screen.getByRole("button", { name: "حفظ التعديلات" })).not.toBeDisabled());
    expect(screen.queryByText(/تم تعديل هذا الطلب من جلسة أخرى/)).not.toBeInTheDocument();
  });
});
