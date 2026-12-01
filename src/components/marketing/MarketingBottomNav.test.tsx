import { describe, expect, it, beforeEach } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import MarketingBottomNav from "./MarketingBottomNav";
import { useQuoteStore, type QuoteItem } from "@/lib/quote-store";

const EXPECTED = [
  { label: "الرئيسية", href: "/" },
  { label: "البكّارات", href: "/products" },
  { label: "طلب السعر", href: "/request-quote" },
  { label: "تصنيع خاص", href: "/custom-orders" },
  { label: "تواصل", href: "/contact" },
];

function item(id: string): QuoteItem {
  return { productId: id, slug: id, name: id, imageUrl: null, unitPriceIqd: null, quantity: 5 };
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <MarketingBottomNav />
    </MemoryRouter>,
  );
}

describe("MarketingBottomNav (Phase 07)", () => {
  beforeEach(() => {
    localStorage.clear();
    useQuoteStore.setState({ items: [] });
  });

  it("renders exactly five items with the correct labels, order and links", () => {
    renderAt("/");
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(5);
    links.forEach((link, index) => {
      expect(link).toHaveAttribute("href", EXPECTED[index].href);
      expect(link).toHaveAccessibleName(EXPECTED[index].label);
    });
  });

  it("marks the current route active with aria-current=page", () => {
    renderAt("/request-quote");
    expect(screen.getByRole("link", { name: "طلب السعر" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "الرئيسية" })).not.toHaveAttribute("aria-current");
  });

  it("highlights البكّارات on product detail routes (/products/:slug)", () => {
    renderAt("/products/mj-cat-001");
    expect(screen.getByRole("link", { name: "البكّارات" })).toHaveAttribute("aria-current", "page");
  });

  it("shows no active item on other marketing pages", () => {
    renderAt("/wholesale");
    for (const entry of EXPECTED) {
      expect(screen.getByRole("link", { name: entry.label })).not.toHaveAttribute("aria-current");
    }
  });

  it("shows the quote badge count and updates when the cart changes", () => {
    useQuoteStore.setState({ items: [item("a"), item("b")] });
    renderAt("/");
    const quote = screen.getByRole("link", { name: "طلب السعر" });
    expect(within(quote).getByText("2")).toBeInTheDocument();

    act(() => useQuoteStore.setState({ items: [item("a")] }));
    expect(within(quote).getByText("1")).toBeInTheDocument();

    act(() => useQuoteStore.setState({ items: [] }));
    expect(within(quote).queryByText(/^\d+$/)).not.toBeInTheDocument();
  });
});
