import { describe, expect, it, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import MarketingShell from "./MarketingShell";
import RequestQuotePage from "@/pages/marketing/RequestQuotePage";
import WholesalePage from "@/pages/marketing/WholesalePage";
import { useQuoteStore } from "@/lib/quote-store";

const THREE_ITEMS = [
  { productId: "2cff2ae6-3e91-49db-a68f-98a9b73e4097", slug: "mj-cat-001", name: "بكار خشبي — MJ-CAT-001", imageUrl: "/products/mj-cat-001.jpg", unitPriceIqd: 15000, quantity: 5 },
  { productId: "c09cc28f-b0e2-47b6-b17d-db4d1216b705", slug: "mj-cat-002", name: "بكار خشبي — MJ-CAT-002", imageUrl: "/products/mj-cat-002.jpg", unitPriceIqd: 35000, quantity: 5 },
  { productId: "3e5f7b3c-4366-4ce6-843e-6c39f106b6a3", slug: "mj-cat-003", name: "بكار خشبي — MJ-CAT-003", imageUrl: "/products/mj-cat-003.jpg", unitPriceIqd: 25000, quantity: 5 },
];

function renderApp(initialPath: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/" element={<MarketingShell><div>الصفحة الرئيسية</div></MarketingShell>} />
          <Route path="/request-quote" element={<RequestQuotePage />} />
          <Route path="/wholesale" element={<WholesalePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("header quotation CTA (P0: routes to the actual quote cart)", () => {
  beforeEach(() => {
    localStorage.clear();
    useQuoteStore.setState({ items: THREE_ITEMS });
  });

  it("shows the item count and points to /request-quote, where all items render", () => {
    renderApp("/");

    const cta = screen.getByRole("link", { name: "اطلب عرض سعر (3)" });
    expect(cta).toHaveAttribute("href", "/request-quote");

    fireEvent.click(cta);

    // The quotation cart (not the generic wholesale form) renders all 3 models.
    for (const item of THREE_ITEMS) expect(screen.getByText(item.name)).toBeInTheDocument();
    expect(screen.getByText("عدد الموديلات")).toBeInTheDocument();
    expect(screen.getByText("مجموع القطع")).toBeInTheDocument();
    expect(screen.queryByText(/المجموع التقديري:/)).not.toBeInTheDocument();
    expect(screen.getByText("لا يوجد حد أدنى للطلب — يمكنك طلب قطعة واحدة أو أكثر من أي موديل.")).toBeInTheDocument();
    // Update + remove actions exist for every line.
    expect(screen.getAllByLabelText(/كمية/)).toHaveLength(3);
    expect(screen.getAllByRole("button", { name: "حذف" })).toHaveLength(3);
  });

  it("persists the cart (refresh-safe) via the quote-store storage", () => {
    renderApp("/");
    const stored = JSON.parse(localStorage.getItem("manjoor-quote-request") ?? "{}");
    expect(stored.state.items).toHaveLength(3);
  });

  it("keeps /wholesale reachable as the general inquiry and terms page", () => {
    renderApp("/wholesale");
    expect(screen.getByText("تجهيز للجملة")).toBeInTheDocument();
    expect(screen.getByText("شروط الجملة")).toBeInTheDocument();
    expect(screen.getByLabelText(/المنتجات التي تهمّك/)).toBeInTheDocument();
  });
});
