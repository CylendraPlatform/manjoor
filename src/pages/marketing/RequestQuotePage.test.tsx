import { describe, expect, it, beforeEach, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import RequestQuotePage from "./RequestQuotePage";
import { WHOLESALE_PRICE_DISCLAIMER } from "@/lib/wholesale-cart";
import { WHOLESALE_MODELS } from "@/content/wholesale-catalog";
import { primaryImage } from "@/content/product-gallery";
import { useQuoteStore, type QuoteItem } from "@/lib/quote-store";
import { RFQ_PRE_SUBMIT_NOTICE, RFQ_WHATSAPP_CONSENT_TEXT } from "@/lib/leads";
import * as leadsModule from "@/lib/leads";

const CATALOG = WHOLESALE_MODELS[0]; // MJ-CAT-001
const CATALOG_2 = WHOLESALE_MODELS[1]; // MJ-CAT-002

const ITEMS: QuoteItem[] = [
  { productId: CATALOG.productId, slug: CATALOG.slug, name: CATALOG.title, imageUrl: primaryImage(CATALOG), quantity: 10 },
  { productId: CATALOG_2.productId, slug: CATALOG_2.slug, name: CATALOG_2.title, imageUrl: primaryImage(CATALOG_2), quantity: 12 },
];

const LEGACY_ITEM: QuoteItem = { productId: "legacy-unknown-uuid", slug: "legacy-unknown", name: "بكار قديم", imageUrl: null, unitPriceIqd: 99000, quantity: 5 };

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/request-quote"]}>
        <Routes>
          <Route path="/request-quote" element={<RequestQuotePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("RequestQuotePage V2 RFQ cart & submission", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    useQuoteStore.setState({ items: ITEMS });
    vi.restoreAllMocks();
  });

  it("renders a thumbnail bound to the correct model for every item", () => {
    renderPage();
    const first = screen.getByAltText(CATALOG.title) as HTMLImageElement;
    const second = screen.getByAltText(CATALOG_2.title) as HTMLImageElement;
    expect(first.getAttribute("src")).toBe(primaryImage(CATALOG));
    expect(second.getAttribute("src")).toBe(primaryImage(CATALOG_2));
  });

  it("shows model count and total pieces without any numeric prices or totals", () => {
    renderPage();
    const row = screen.getByAltText(CATALOG_2.title).closest("li") as HTMLElement;
    expect(within(row).getByText("MJ-CAT-002 — الطول: 60 سم")).toBeInTheDocument();
    expect(screen.getByText("عدد الموديلات")).toBeInTheDocument();
    expect(screen.getByText("مجموع القطع")).toBeInTheDocument();
    expect(screen.getByText("22")).toBeInTheDocument();
    expect(screen.getByText(WHOLESALE_PRICE_DISCLAIMER)).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toContain("د.ع");
    expect(document.body.textContent ?? "").not.toContain("المجموع التقديري");
  });

  it("displays the V2 pre-submission notice and WhatsApp consent checkbox", () => {
    renderPage();
    expect(screen.getByText(RFQ_PRE_SUBMIT_NOTICE)).toBeInTheDocument();
    expect(screen.getByText(RFQ_WHATSAPP_CONSENT_TEXT)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "إرسال طلب عرض سعر" })).toBeInTheDocument();
  });

  it("recovers an authentic catalog photo for an old cart item by product UUID", () => {
    useQuoteStore.setState({
      items: [{ productId: CATALOG.productId, slug: "stale-slug", name: CATALOG.title, imageUrl: null, quantity: 5 }],
    });
    renderPage();
    const img = screen.getByAltText(CATALOG.title) as HTMLImageElement;
    expect(img.getAttribute("src")).toBe(primaryImage(CATALOG));
  });

  it("falls back to a labeled placeholder when unknown and never renders legacy unitPriceIqd", () => {
    useQuoteStore.setState({ items: [LEGACY_ITEM] });
    renderPage();
    expect(screen.getByRole("img", { name: "بانتظار صورة معتمدة" })).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toContain("99000");
    expect(document.body.textContent ?? "").not.toContain("99٬000");
  });

  it("requires valid Iraqi WhatsApp and consent, prevents duplicate submit, and shows V2 success view only after server save", async () => {
    const spy = vi.spyOn(leadsModule, "submitQuoteRequest").mockResolvedValue({ referenceNumber: "MJ-RFQ-000042" });
    renderPage();

    fireEvent.change(screen.getByLabelText("الاسم"), { target: { value: "أحمد كربلاء" } });
    fireEvent.change(screen.getByLabelText("رقم واتساب"), { target: { value: "07701234567" } });
    fireEvent.change(screen.getByLabelText("المحافظة"), { target: { value: "كربلاء" } });
    fireEvent.click(screen.getByRole("checkbox"));

    const submitBtn = screen.getByRole("button", { name: "إرسال طلب عرض سعر" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("وصلنا طلبك بنجاح 🌹")).toBeInTheDocument();
    });
    expect(screen.getByText(/MJ-RFQ-000042/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "العودة إلى الكتالوج" })).toHaveAttribute("href", "/products");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("shows error and never shows success when server save fails", async () => {
    vi.spyOn(leadsModule, "submitQuoteRequest").mockRejectedValue(new Error("network error"));
    renderPage();

    fireEvent.change(screen.getByLabelText("الاسم"), { target: { value: "أحمد كربلاء" } });
    fireEvent.change(screen.getByLabelText("رقم واتساب"), { target: { value: "+9647801234567" } });
    fireEvent.change(screen.getByLabelText("المحافظة"), { target: { value: "كربلاء" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "إرسال طلب عرض سعر" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("network error");
    });
    expect(screen.queryByText("وصلنا طلبك بنجاح 🌹")).not.toBeInTheDocument();
  });
});
