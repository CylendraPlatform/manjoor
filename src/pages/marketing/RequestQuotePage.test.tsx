import { describe, expect, it, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import RequestQuotePage from "./RequestQuotePage";
import { formatPrice } from "@/lib/format";
import { WHOLESALE_PRICE_DISCLAIMER } from "@/lib/wholesale-cart";
import { useQuoteStore, type QuoteItem } from "@/lib/quote-store";

const ITEMS: QuoteItem[] = [
  { productId: "p-001", slug: "mj-cat-001", name: "بكار خشبي — MJ-CAT-001", imageUrl: "/products/mj-cat-001.jpg", unitPriceIqd: 15000, quantity: 5 },
  { productId: "p-002", slug: "mj-cat-002", name: "بكار خشبي — MJ-CAT-002", imageUrl: "/products/mj-cat-002.jpg", unitPriceIqd: 35000, quantity: 6 },
];

// A pre-Phase-06 persisted cart may lack image/price metadata.
const LEGACY_ITEM: QuoteItem = { productId: "p-003", slug: "mj-cat-003", name: "بكار خشبي — MJ-CAT-003", imageUrl: null, unitPriceIqd: null, quantity: 5 };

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

describe("RequestQuotePage visual cart (Phase 06)", () => {
  beforeEach(() => {
    localStorage.clear();
    useQuoteStore.setState({ items: ITEMS });
  });

  it("renders a thumbnail bound to the correct model for every item", () => {
    renderPage();
    const first = screen.getByAltText("بكار خشبي — MJ-CAT-001") as HTMLImageElement;
    const second = screen.getByAltText("بكار خشبي — MJ-CAT-002") as HTMLImageElement;
    expect(first.getAttribute("src")).toBe("/products/mj-cat-001.jpg");
    expect(second.getAttribute("src")).toBe("/products/mj-cat-002.jpg");
  });

  it("shows the model identifier, per-piece price, and estimated line subtotal", () => {
    renderPage();
    const row = screen.getByAltText("بكار خشبي — MJ-CAT-002").closest("li") as HTMLElement;
    expect(within(row).getByText("mj-cat-002")).toBeInTheDocument();
    // 35000 per piece, 6 pieces => 210000 estimated line total.
    expect(row.textContent).toContain(formatPrice(35000));
    expect(row.textContent).toContain(formatPrice(35000 * 6));
  });

  it("keeps the estimated grand total and the preliminary-price disclaimer", () => {
    renderPage();
    // 15000*5 + 35000*6 = 285000
    expect(screen.getByText(new RegExp(formatPrice(15000 * 5 + 35000 * 6)))).toBeInTheDocument();
    expect(screen.getByText(WHOLESALE_PRICE_DISCLAIMER)).toBeInTheDocument();
  });

  it("falls back to a labeled placeholder for old carts missing an image", () => {
    useQuoteStore.setState({ items: [LEGACY_ITEM] });
    renderPage();
    expect(screen.getByRole("img", { name: "بانتظار صورة معتمدة" })).toBeInTheDocument();
    // No crash and no stray price lines when metadata is absent.
    expect(screen.queryByText(/المجموع التقديري للسطر/)).not.toBeInTheDocument();
  });
});
