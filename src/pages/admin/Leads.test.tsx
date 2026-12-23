import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AdminLeads from "./Leads";
import * as staffLeads from "@/lib/staff-leads";
import * as workshopSettings from "@/lib/workshop-settings";
import * as analytics from "@/lib/analytics";
import { buildWorkshopForwardMessage } from "@/lib/workshop-forward";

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

describe("MJ-V2-009 manual WhatsApp forwarding to الأسطة عدي", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(staffLeads, "fetchInternalModelPrices").mockResolvedValue({ "MJ-CAT-001": 15000 });
  });

  const MULTI_LEAD: staffLeads.StaffLead = {
    ...SAMPLE_LEAD,
    name: "حسين عبد الأمير",
    phone: "+9647801234567",
    items: [
      ...SAMPLE_LEAD.items,
      { id: "item-2", productId: "7fe329e5-29b8-41ad-86f7-208c63ad5311", productName: "بكار خشبي — MJ-CAT-047", quantity: 2, modelCode: "MJ-CAT-047", lengthCm: 60 },
    ],
  };

  async function openForwardPreview(lead: staffLeads.StaffLead) {
    vi.spyOn(staffLeads, "fetchStaffLeads").mockResolvedValue({ ok: true, leads: [lead] });
    renderAdminLeads();
    fireEvent.click(await screen.findByText(lead.reference));
    fireEvent.click(screen.getByRole("button", { name: "إرسال للأسطة عدي عبر واتساب" }));
    return screen.getByLabelText("معاينة رسالة الأسطة عدي");
  }

  it("previews stored lead data without prices, links wa.me with the encoded text, and never tracks", async () => {
    vi.spyOn(workshopSettings, "fetchWorkshopWhatsApp").mockResolvedValue({ ok: true, whatsapp: "9647900000000" });
    const trackSpy = vi.spyOn(analytics, "trackEvent");

    const preview = await openForwardPreview(MULTI_LEAD);
    expect(preview).toHaveTextContent("حسين عبد الأمير");
    expect(preview).toHaveTextContent("+964 780 123 4567");
    expect(preview).toHaveTextContent("MJ-CAT-047");
    expect(preview).toHaveTextContent("إجمالي القطع: 22");
    expect(preview.textContent ?? "").not.toMatch(/د\.ع|عربون|280000|100000/);

    const link = await screen.findByRole("link", { name: "فتح واتساب مع الرسالة" });
    const expectedText = buildWorkshopForwardMessage(MULTI_LEAD);
    expect(link).toHaveAttribute("href", `https://wa.me/9647900000000?text=${encodeURIComponent(expectedText)}`);
    expect(link).toHaveAttribute("target", "_blank");
    expect(trackSpy).not.toHaveBeenCalled();
  });

  it("copies the message as a fallback", async () => {
    vi.spyOn(workshopSettings, "fetchWorkshopWhatsApp").mockResolvedValue({ ok: true, whatsapp: null });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

    await openForwardPreview(SAMPLE_LEAD);
    fireEvent.click(screen.getByRole("button", { name: "نسخ الرسالة" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(buildWorkshopForwardMessage(SAMPLE_LEAD)));
    expect(await screen.findByText("تم نسخ الرسالة.")).toBeInTheDocument();
  });

  it("shows no WhatsApp link until an admin sets the workshop number, then saves it", async () => {
    vi.spyOn(workshopSettings, "fetchWorkshopWhatsApp").mockResolvedValue({ ok: true, whatsapp: null });
    const saveSpy = vi.spyOn(workshopSettings, "saveWorkshopWhatsApp").mockResolvedValue("9647900000000");

    await openForwardPreview(SAMPLE_LEAD);
    expect(await screen.findByText("رقم واتساب الأسطة عدي غير مضبوط بعد")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "فتح واتساب مع الرسالة" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "إضافة الرقم" }));
    fireEvent.change(screen.getByLabelText("رقم واتساب الأسطة عدي"), { target: { value: "07900000000" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ الرقم" }));
    await waitFor(() => expect(saveSpy).toHaveBeenCalledWith("07900000000"));
  });

  it("denies the number to a non-authorized session (RLS error): no link and no edit form", async () => {
    vi.spyOn(workshopSettings, "fetchWorkshopWhatsApp").mockResolvedValue({ ok: false, message: "permission denied for table workshop_contacts" });

    await openForwardPreview(SAMPLE_LEAD);
    expect(await screen.findByText("تعذر قراءة رقم الأسطة عدي")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "فتح واتساب مع الرسالة" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /إضافة الرقم|تعديل الرقم/ })).not.toBeInTheDocument();
  });

  it("warns to use copy when the WhatsApp link would be too long", async () => {
    vi.spyOn(workshopSettings, "fetchWorkshopWhatsApp").mockResolvedValue({ ok: true, whatsapp: "9647900000000" });
    const longLead = {
      ...MULTI_LEAD,
      items: Array.from({ length: 15 }, (_, i) => ({ ...MULTI_LEAD.items[0], id: `long-${i}` })),
    };
    await openForwardPreview(longLead);
    expect(await screen.findByText(/الرسالة طويلة وقد لا تظهر كاملة/)).toBeInTheDocument();
  });

  it("does not offer forwarding when the customer's contact consent is not recorded", async () => {
    vi.spyOn(workshopSettings, "fetchWorkshopWhatsApp").mockResolvedValue({ ok: true, whatsapp: "9647900000000" });
    vi.spyOn(staffLeads, "fetchStaffLeads").mockResolvedValue({ ok: true, leads: [{ ...SAMPLE_LEAD, consentGiven: false }] });
    renderAdminLeads();
    fireEvent.click(await screen.findByText("MJ-RFQ-000001"));
    expect(screen.queryByRole("button", { name: "إرسال للأسطة عدي عبر واتساب" })).not.toBeInTheDocument();
    expect(screen.getByText(/موافقة العميل على التواصل غير مسجلة/)).toBeInTheDocument();
  });
});
