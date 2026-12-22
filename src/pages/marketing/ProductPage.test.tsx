import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ProductPage from "./ProductPage";
import { wholesaleModelBySlug } from "@/content/wholesale-catalog";
import type { CatalogSnapshot, PublicProduct } from "@/lib/public-catalog";

const MJ22 = wholesaleModelBySlug("mj-cat-022");
if (!MJ22) throw new Error("fixture model missing");

const dbProduct: PublicProduct = {
  id: MJ22.productId,
  slug: MJ22.slug,
  name: MJ22.title,
  description: null,
  images: [MJ22.image],
  price: null,
  pricePublic: false,
  stock: null,
  material: null,
  dimensions: "الطول: 40 سم",
  finishes: null,
  moq: null,
  leadTime: null,
  categoryName: "بكارات خشبية",
  categorySlug: "bakarat-khashabiya",
  createdAt: null,
};

const dbOnlyProduct: PublicProduct = {
  ...dbProduct,
  id: "99999999-9999-4999-8999-999999999999",
  slug: "db-only-product",
  name: "منتج قاعدة بيانات فقط",
  images: ["/products/other.jpg"],
};

const loadPublicCatalog = vi.fn<() => Promise<CatalogSnapshot>>();

vi.mock("@/lib/public-catalog", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/public-catalog")>();
  return { ...original, loadPublicCatalog: () => loadPublicCatalog() };
});

function renderPage(slug: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/products/${slug}`]}>
        <Routes>
          <Route path="/products/:slug" element={<ProductPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

describe("ProductPage — P0 duplicate detail regression", () => {
  it("renders exactly one detail section when local model AND Supabase product resolve (Supabase available)", async () => {
    loadPublicCatalog.mockResolvedValue({ state: "ready", products: [dbProduct], message: "" });
    renderPage("mj-cat-022");

    const heading = await screen.findByRole("heading", { level: 1, name: MJ22.title });
    expect(heading).toBeInTheDocument();

    // One title, one primary image, one add-to-quote, one product WhatsApp CTA, and zero numeric prices.
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(document.querySelectorAll(`img[src="${MJ22.image}"]`)).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /أضف إلى طلب عرض السعر/ })).toHaveLength(1);
    const main = document.querySelector("main");
    expect(main?.querySelectorAll('a[href*="wa.me"]')).toHaveLength(1);
    expect(document.body.textContent ?? "").not.toContain("١٠٬٠٠٠ د.ع");
    expect(document.body.textContent ?? "").not.toContain("10000");
    expect(screen.getByText("سعر الجملة يحدد حسب الكمية")).toBeInTheDocument();

    // One JSON-LD script without offers.price, and one CommercialInfo section.
    const jsonLd = document.querySelectorAll("script#manjoor-product-jsonld");
    expect(jsonLd).toHaveLength(1);
    expect(jsonLd[0].textContent ?? "").not.toContain('"price"');
    expect(screen.getAllByText("معلومات تجارية")).toHaveLength(1);
  });

  it("renders exactly one detail section when Supabase is unavailable (local catalog still works)", async () => {
    loadPublicCatalog.mockResolvedValue({ state: "unavailable", products: [], message: "offline" });
    renderPage("mj-cat-022");

    await screen.findByRole("heading", { level: 1, name: MJ22.title });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(document.querySelectorAll(`img[src="${MJ22.image}"]`)).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /أضف إلى طلب عرض السعر/ })).toHaveLength(1);
    expect(document.querySelectorAll("script#manjoor-product-jsonld")).toHaveLength(1);
    // No "unavailable" warning may appear while a local model renders.
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("renders the Supabase branch once for a database-only approved product", async () => {
    loadPublicCatalog.mockResolvedValue({ state: "ready", products: [dbOnlyProduct], message: "" });
    renderPage("db-only-product");

    await screen.findByRole("heading", { level: 1, name: dbOnlyProduct.name });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /أضف إلى طلب عرض السعر/ })).toHaveLength(1);
    expect(document.querySelectorAll("script#manjoor-product-jsonld")).toHaveLength(1);
    expect(screen.getAllByText("معلومات تجارية")).toHaveLength(1);
  });
});

describe("ProductPage — Phase 08 gallery", () => {
  it("shows the -a edited image as the main image with the original as a thumbnail (mj-cat-022)", async () => {
    loadPublicCatalog.mockResolvedValue({ state: "unavailable", products: [], message: "" });
    renderPage("mj-cat-022");
    await screen.findByRole("heading", { level: 1, name: MJ22.title });

    const main = screen.getByAltText(MJ22.title) as HTMLImageElement;
    expect(main.getAttribute("src")).toBe("/products/mj-cat-022-a.webp");
    // Original jpg is retained as a selectable thumbnail.
    const thumbs = screen.getAllByRole("button", { name: /عرض صورة/ });
    expect(thumbs.length).toBeGreaterThanOrEqual(2);
  });

  it("swaps the main image when a thumbnail is tapped, with no duplicate thumbnails (mj-cat-004)", async () => {
    loadPublicCatalog.mockResolvedValue({ state: "unavailable", products: [], message: "" });
    const MJ4 = wholesaleModelBySlug("mj-cat-004")!;
    renderPage("mj-cat-004");
    await screen.findByRole("heading", { level: 1, name: MJ4.title });

    const main = () => screen.getByAltText(MJ4.title) as HTMLImageElement;
    expect(main().getAttribute("src")).toBe("/products/mj-cat-004-a.webp");

    const thumbs = screen.getAllByRole("button", { name: /عرض صورة/ });
    expect(thumbs).toHaveLength(3); // primary + -a1 + original
    fireEvent.click(thumbs[2]); // original jpg
    expect(main().getAttribute("src")).toBe("/products/mj-cat-004.jpg");

    const thumbSrcs = thumbs.map((b) => b.querySelector("img")?.getAttribute("src"));
    expect(new Set(thumbSrcs).size).toBe(thumbSrcs.length);
  });
});
