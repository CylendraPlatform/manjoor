import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import CatalogPage from "@/pages/marketing/CatalogPage";
import RequestQuotePage from "@/pages/marketing/RequestQuotePage";
import AdminLeads from "@/pages/admin/Leads";
import { useQuoteStore } from "@/lib/quote-store";
import * as leadsModule from "@/lib/leads";
import * as staffLeads from "@/lib/staff-leads";

describe("Priority 3 — Full Customer & Workshop Master (الأسطة عدي) E2E flows", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    useQuoteStore.setState({ items: [] });
    vi.restoreAllMocks();
  });

  it("Customer flow: browse catalog -> add models -> edit cart -> submit RFQ -> see V2 success", async () => {
    vi.spyOn(leadsModule, "submitQuoteRequest").mockResolvedValue({ referenceNumber: "MJ-RFQ-000123" });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

    const { unmount } = render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/products"]}>
          <Routes>
            <Route path="/products" element={<CatalogPage />} />
            <Route path="/request-quote" element={<RequestQuotePage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // MJ-ADS-005: catalog explains the RFQ is free, not a final sale, and needs no prepayment
    expect(screen.getByText(leadsModule.RFQ_HOW_IT_WORKS)).toBeInTheDocument();

    // Search for MJ-CAT-001 and add to quote (default qty 5 -> increase to 20 via cart)
    const searchInput = screen.getByPlaceholderText("MJ-CAT-001");
    fireEvent.change(searchInput, { target: { value: "001" } });
    const addBtns = await screen.findAllByRole("button", { name: /أضف إلى طلب عرض السعر/ });
    fireEvent.click(addBtns[0]);
    expect(useQuoteStore.getState().items).toHaveLength(1);
    unmount();

    // Open RequestQuotePage
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/request-quote"]}>
          <Routes>
            <Route path="/request-quote" element={<RequestQuotePage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const qtyInput = screen.getByLabelText(/كمية بكار خشبي — MJ-CAT-001/);
    fireEvent.change(qtyInput, { target: { value: "20" } });
    expect(screen.getByText("20")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("الاسم"), { target: { value: "تاجر النجف" } });
    fireEvent.change(screen.getByLabelText("رقم واتساب"), { target: { value: "07801234567" } });
    fireEvent.change(screen.getByLabelText("المحافظة"), { target: { value: "النجف" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "إرسال طلب عرض سعر" }));

    await waitFor(() => {
      expect(screen.getByText("وصلنا طلبك بنجاح 🌹")).toBeInTheDocument();
    });
    expect(screen.getByText(/MJ-RFQ-000123/)).toBeInTheDocument();
    expect(useQuoteStore.getState().items).toHaveLength(0);
  });

  it("Workshop master flow: NEW -> CONTACTED -> QUOTED -> AWAITING_DEPOSIT -> CONFIRMED -> IN_PRODUCTION", async () => {
    let serverLead: staffLeads.StaffLead = {
      id: "lead-e2e",
      reference: "MJ-RFQ-000123",
      name: "تاجر النجف",
      phone: "+9647801234567",
      businessName: null,
      governorate: "النجف",
      source: "quote_request",
      status: "NEW",
      productInterest: null,
      expectedQuantity: null,
      notes: null,
      followUpNotes: "",
      createdAt: "2026-12-22T12:00:00Z",
      updatedAt: "2026-12-22T12:00:00Z",
      consentGiven: true,
      quotedPriceIqd: null,
      agreedPriceIqd: null,
      depositAmountIqd: null,
      depositVerified: false,
      depositVerifiedAt: null,
      agreedDeliveryDate: null,
      agreedTerms: null,
      items: [
        {
          id: "item-e2e",
          productId: "2cff2ae6-3e91-49db-a68f-98a9b73e4097",
          productName: "بكار خشبي — MJ-CAT-001",
          quantity: 20,
          modelCode: "MJ-CAT-001",
          lengthCm: 50,
        },
      ],
      statusHistory: [],
    };

    vi.spyOn(staffLeads, "fetchStaffLeads").mockImplementation(async () => ({ ok: true, leads: [serverLead] }));
    vi.spyOn(staffLeads, "fetchInternalModelPrices").mockResolvedValue({ "MJ-CAT-001": 15000 });
    vi.spyOn(staffLeads, "updateStaffLead").mockImplementation(async (_id, input) => {
      serverLead = {
        ...serverLead,
        status: input.nextStatus,
        quotedPriceIqd: input.quotedPriceIqd,
        agreedPriceIqd: input.agreedPriceIqd,
        depositAmountIqd: input.depositAmountIqd,
        depositVerified: input.depositVerified,
      };
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    render(
      <QueryClientProvider client={client}>
        <AdminLeads />
      </QueryClientProvider>,
    );

    fireEvent.click(await screen.findByText("MJ-RFQ-000123"));

    // NEW -> CONTACTED
    fireEvent.click(await screen.findByRole("button", { name: /نقل إلى: تم التواصل/ }));
    // CONTACTED -> QUOTED
    fireEvent.click(await screen.findByRole("button", { name: /نقل إلى: تم تقديم السعر/ }));
    // QUOTED -> AWAITING_DEPOSIT
    fireEvent.click(await screen.findByRole("button", { name: /نقل إلى: بانتظار العربون/ }));

    // CONFIRMED must be disabled until agreed price + deposit + manual verification
    const confirmBtn = await screen.findByRole("button", { name: /نقل إلى: تم تأكيد الاتفاق واستلام العربون/ });
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/السعر النهائي المتفق عليه/), { target: { value: "270000" } });
    fireEvent.change(screen.getByLabelText(/مبلغ العربون المتفق عليه/), { target: { value: "100000" } });
    fireEvent.click(screen.getByLabelText("تم التحقق من استلام العربون يدوياً"));
    expect(confirmBtn).not.toBeDisabled();

    fireEvent.click(confirmBtn);
    const prodBtn = await screen.findByRole("button", { name: /نقل إلى: قيد التصنيع/ });
    expect(prodBtn).not.toBeDisabled();
    fireEvent.click(prodBtn);

    await waitFor(() => {
      expect(serverLead.status).toBe("IN_PRODUCTION");
    });
  });
});
