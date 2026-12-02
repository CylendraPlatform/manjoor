import { describe, expect, it, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import RequestQuotePage from "./RequestQuotePage";
import { formatPrice } from "@/lib/format";
import { WHOLESALE_PRICE_DISCLAIMER } from "@/lib/wholesale-cart";
import { WHOLESALE_MODELS } from "@/content/wholesale-catalog";
import { primaryImage } from "@/content/product-gallery";
import { useQuoteStore, type QuoteItem } from "@/lib/quote-store";

const ITEMS: QuoteItem[] = [
  { productId: "p-001", slug: "mj-cat-001", name: "بكار خشبي — MJ-CAT-001", imageUrl: "/products/mj-cat-001.jpg", unitPriceIqd: 15000, quantity: 5 },
  { productId: "p-002", slug: "mj-cat-002", name: "بكار خشبي — MJ-CAT-002", imageUrl: "/products/mj-cat-002.jpg", unitPriceIqd: 35000, quantity: 6 },
];

const CATALOG = WHOLESALE_MODELS[0]; // MJ-CAT-001, a verified model with a real photo

// A pre-Phase-06 persisted cart that lacks image/price metadata AND is not in
// the catalog (unknown UUID + slug) — the only case that should placeholder.
const LEGACY_ITEM: QuoteItem = { productId: "legacy-unknown-uuid", slug: "legacy-unknown", name: "بكار قديم", imageUrl: null, unitPriceIqd: null, quantity: 5 };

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

  it("recovers an authentic catalog photo for an old cart item by product UUID", () => {
    // imageUrl missing and the slug is wrong on purpose: resolution must use the UUID.
    useQuoteStore.setState({
      items: [{ productId: CATALOG.productId, slug: "stale-slug", name: CATALOG.title, imageUrl: null, unitPriceIqd: null, quantity: 5 }],
    });
    renderPage();
    const img = screen.getByAltText(CATALOG.title) as HTMLImageElement;
    expect(img.getAttribute("src")).toBe(primaryImage(CATALOG));
  });

  it("recovers an authentic catalog photo for an old cart item by slug", () => {
    useQuoteStore.setState({
      items: [{ productId: "unknown-uuid", slug: CATALOG.slug, name: CATALOG.title, imageUrl: null, unitPriceIqd: null, quantity: 5 }],
    });
    renderPage();
    const img = screen.getByAltText(CATALOG.title) as HTMLImageElement;
    expect(img.getAttribute("src")).toBe(primaryImage(CATALOG));
  });

  it("falls back to a labeled placeholder only when the item is not in the catalog", () => {
    useQuoteStore.setState({ items: [LEGACY_ITEM] });
    renderPage();
    expect(screen.getByRole("img", { name: "بانتظار صورة معتمدة" })).toBeInTheDocument();
    // No crash and no stray price lines when metadata is absent.
    expect(screen.queryByText(/المجموع التقديري للسطر/)).not.toBeInTheDocument();
  });
});
