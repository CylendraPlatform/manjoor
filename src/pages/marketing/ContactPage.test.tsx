import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ContactPage from "./ContactPage";

// A real, normalizable Iraqi business number so isWhatsAppConfigured() is true.
const BUSINESS = "9647871857930";

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/contact"]}>
        <ContactPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("ContactPage mobile WhatsApp card (Phase 07 refinement)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubEnv("VITE_BUSINESS_WHATSAPP", BUSINESS);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("shows the WhatsApp card, separator and a CTA pointing at the business number", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "تواصل مباشرة عبر واتساب" })).toBeInTheDocument();
    expect(screen.getByText("للاستفسارات وطلبات الجملة والتصنيع الخاص")).toBeInTheDocument();
    expect(screen.getByText("أو أرسل استفسارك من الموقع")).toBeInTheDocument();

    const cta = screen.getByRole("link", { name: "افتح محادثة واتساب" });
    expect(cta.getAttribute("href")).toContain(`wa.me/${BUSINESS}`);
  });

  it("keeps the existing contact form intact", () => {
    renderPage();
    // Message textarea + submit button remain, unchanged Supabase-backed form.
    expect(screen.getByText("الرسالة")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "أرسل الرسالة" })).toBeInTheDocument();
  });

  it("omits the card when no business number is configured", () => {
    vi.stubEnv("VITE_BUSINESS_WHATSAPP", "");
    renderPage();
    expect(screen.queryByRole("heading", { name: "تواصل مباشرة عبر واتساب" })).not.toBeInTheDocument();
    // Form still present so the page degrades safely.
    expect(screen.getByRole("button", { name: "أرسل الرسالة" })).toBeInTheDocument();
  });
});
