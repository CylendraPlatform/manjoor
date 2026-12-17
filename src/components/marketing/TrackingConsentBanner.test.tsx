import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import TrackingConsentBanner, { TrackingChoiceControls } from "./TrackingConsentBanner";
import { CONSENT_KEY, _resetMetaPixelForTests, sendToMetaPixel } from "@/lib/meta-pixel";

type FbqWindow = Window & { fbq?: ((...args: unknown[]) => void) & { queue?: unknown[][] } };
const PIXEL_ID = "123456789012345";

function renderBanner(pixelId: string | null) {
  return render(
    <MemoryRouter initialEntries={["/products"]}>
      <TrackingConsentBanner pixelId={pixelId} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  _resetMetaPixelForTests();
  delete (window as FbqWindow).fbq;
  document.querySelectorAll("script[data-meta-pixel]").forEach((s) => s.remove());
});

describe("TrackingConsentBanner", () => {
  it("renders nothing when no pixel is configured", () => {
    const { container } = renderBanner(null);
    expect(container).toBeEmptyDOMElement();
  });

  it("asks for a choice before anything loads", () => {
    renderBanner(PIXEL_ID);
    expect(screen.getByRole("region", { name: "اختيار التتبع" })).toBeInTheDocument();
    expect(document.querySelector("script[data-meta-pixel]")).toBeNull();
  });

  it("on accept stores the choice, loads the pixel and sends the current PageView", () => {
    renderBanner(PIXEL_ID);
    fireEvent.click(screen.getByRole("button", { name: "أوافق" }));
    expect(localStorage.getItem(CONSENT_KEY)).toBe("granted");
    expect(document.querySelectorAll("script[data-meta-pixel]")).toHaveLength(1);
    const tracks = ((window as FbqWindow).fbq?.queue ?? []).filter((c) => c[0] === "track");
    expect(tracks).toEqual([["track", "PageView", {}]]);
    expect(screen.queryByRole("region", { name: "اختيار التتبع" })).toBeNull();
  });

  it("direct entry to a product page: nothing before consent, then one PageView and one ViewContent on accept", () => {
    window.history.pushState({}, "", "/products/mj-cat-001");
    // ProductPage fires product_view while the visitor has not decided yet.
    sendToMetaPixel("product_view", { product_id: "mj-cat-001" }, PIXEL_ID);
    // An unrelated pre-consent interaction that must never be replayed.
    sendToMetaPixel("whatsapp_click", { topic: "product" }, PIXEL_ID);
    render(
      <MemoryRouter initialEntries={["/products/mj-cat-001"]}>
        <TrackingConsentBanner pixelId={PIXEL_ID} />
      </MemoryRouter>,
    );
    expect((window as FbqWindow).fbq).toBeUndefined();
    expect(document.querySelector("script[data-meta-pixel]")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "أوافق" }));
    const tracks = ((window as FbqWindow).fbq?.queue ?? []).filter((c) => c[0] === "track");
    expect(tracks).toEqual([
      ["track", "PageView", {}],
      ["track", "ViewContent", { content_ids: ["mj-cat-001"], content_type: "product" }],
    ]);
    window.history.pushState({}, "", "/");
  });

  it("does not send a product view captured on another page", () => {
    window.history.pushState({}, "", "/products/mj-cat-001");
    sendToMetaPixel("product_view", { product_id: "mj-cat-001" }, PIXEL_ID);
    window.history.pushState({}, "", "/about");
    render(
      <MemoryRouter initialEntries={["/about"]}>
        <TrackingConsentBanner pixelId={PIXEL_ID} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: "أوافق" }));
    const tracks = ((window as FbqWindow).fbq?.queue ?? []).filter((c) => c[0] === "track");
    expect(tracks.map((c) => c[1])).toEqual(["PageView"]);
    window.history.pushState({}, "", "/");
  });

  it("on refusal stores the choice and loads nothing", () => {
    renderBanner(PIXEL_ID);
    fireEvent.click(screen.getByRole("button", { name: "لا أوافق" }));
    expect(localStorage.getItem(CONSENT_KEY)).toBe("denied");
    expect(document.querySelector("script[data-meta-pixel]")).toBeNull();
    expect(screen.queryByRole("region", { name: "اختيار التتبع" })).toBeNull();
  });

  it("stays hidden once the visitor has decided", () => {
    localStorage.setItem(CONSENT_KEY, "denied");
    const { container } = renderBanner(PIXEL_ID);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("TrackingChoiceControls", () => {
  it("lets the visitor withdraw a previous acceptance", () => {
    localStorage.setItem(CONSENT_KEY, "granted");
    render(<TrackingChoiceControls pixelId={PIXEL_ID} />);
    expect(screen.getByText(/موافق حالياً/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "إيقاف التتبع" }));
    expect(localStorage.getItem(CONSENT_KEY)).toBe("denied");
    expect(screen.getByText(/غير موافق/)).toBeInTheDocument();
  });

  it("says plainly when no tracking is installed", () => {
    render(<TrackingChoiceControls pixelId={null} />);
    expect(screen.getByText(/لا تعمل على الموقع حالياً/)).toBeInTheDocument();
  });
});
