import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  CONSENT_KEY,
  getConsent,
  setConsent,
  mapToMetaEvent,
  normalizePixelId,
  sendToMetaPixel,
  _resetMetaPixelForTests,
  grantAndFlush,
} from "./meta-pixel";

type FbqWindow = Window & { fbq?: ((...args: unknown[]) => void) & { queue?: unknown[][] } };

const PIXEL_ID = "123456789012345";

function fbqCalls(): unknown[][] {
  const w = window as FbqWindow;
  return (w.fbq?.queue ?? []) as unknown[][];
}

function trackCalls(): unknown[][] {
  return fbqCalls().filter((c) => c[0] === "track");
}

beforeEach(() => {
  localStorage.clear();
  _resetMetaPixelForTests();
  delete (window as FbqWindow).fbq;
  document.querySelectorAll("script[data-meta-pixel]").forEach((s) => s.remove());
  vi.useRealTimers();
});

describe("normalizePixelId", () => {
  it("accepts a numeric id and rejects anything else", () => {
    expect(normalizePixelId(PIXEL_ID)).toBe(PIXEL_ID);
    expect(normalizePixelId(" 123456789012345 ")).toBe(PIXEL_ID);
    expect(normalizePixelId(undefined)).toBeNull();
    expect(normalizePixelId("")).toBeNull();
    expect(normalizePixelId("abc123")).toBeNull();
    expect(normalizePixelId("123")).toBeNull();
  });
});

describe("consent storage", () => {
  it("defaults to no decision and stores an explicit choice", () => {
    expect(getConsent()).toBeNull();
    setConsent("granted");
    expect(getConsent()).toBe("granted");
    expect(localStorage.getItem(CONSENT_KEY)).toBe("granted");
    setConsent("denied");
    expect(getConsent()).toBe("denied");
  });

  it("ignores unknown stored values", () => {
    localStorage.setItem(CONSENT_KEY, "yes");
    expect(getConsent()).toBeNull();
  });
});

describe("mapToMetaEvent", () => {
  it("maps page views, product views and contact intent", () => {
    expect(mapToMetaEvent("page_view", { path: "/" })).toEqual({ name: "PageView", params: {} });
    expect(mapToMetaEvent("product_view", { product_id: "mj-cat-001" })).toEqual({
      name: "ViewContent",
      params: { content_ids: ["mj-cat-001"], content_type: "product" },
    });
    expect(mapToMetaEvent("whatsapp_click", { topic: "product" })?.name).toBe("Contact");
    expect(mapToMetaEvent("product_inquiry_click", {})?.name).toBe("Contact");
  });

  it("maps only confirmed, server-saved submissions to Lead, with no value", () => {
    for (const event of ["quote_submission_success", "wholesale_form_success", "custom_order_request"] as const) {
      expect(mapToMetaEvent(event, { lines: 2 })).toEqual({ name: "Lead", params: {} });
    }
  });

  it("never produces Purchase and drops events with no Meta meaning", () => {
    for (const event of ["lead_won", "lead_qualified", "add_to_quote", "hero_cta_click", "concept_gallery_view"] as const) {
      expect(mapToMetaEvent(event, {})).toBeNull();
    }
  });

  it("never forwards personal data even if a caller passes it", () => {
    const mapped = mapToMetaEvent("whatsapp_click", { phone: "07700000000", name: "x" });
    expect(mapped?.params).toEqual({});
    expect(JSON.stringify(mapped)).not.toMatch(/0770|phone/);
  });
});

describe("sendToMetaPixel", () => {
  it("does nothing without a pixel id", () => {
    setConsent("granted");
    sendToMetaPixel("page_view", { path: "/" }, null);
    expect((window as FbqWindow).fbq).toBeUndefined();
    expect(document.querySelector("script[data-meta-pixel]")).toBeNull();
  });

  it("does nothing before consent or after refusal", () => {
    sendToMetaPixel("page_view", { path: "/" }, PIXEL_ID);
    expect((window as FbqWindow).fbq).toBeUndefined();
    setConsent("denied");
    sendToMetaPixel("page_view", { path: "/" }, PIXEL_ID);
    expect((window as FbqWindow).fbq).toBeUndefined();
    expect(document.querySelector("script[data-meta-pixel]")).toBeNull();
  });

  it("loads the script once, disables auto events and tracks after consent", () => {
    setConsent("granted");
    sendToMetaPixel("page_view", { path: "/" }, PIXEL_ID);
    sendToMetaPixel("product_view", { product_id: "p1" }, PIXEL_ID);
    expect(document.querySelectorAll("script[data-meta-pixel]")).toHaveLength(1);
    const calls = fbqCalls();
    expect(calls.filter((c) => c[0] === "init")).toHaveLength(1);
    expect(calls).toContainEqual(["set", "autoConfig", false, PIXEL_ID]);
    expect(trackCalls().map((c) => c[1])).toEqual(["PageView", "ViewContent"]);
  });

  it("drops a duplicate PageView for the same path fired back to back", () => {
    setConsent("granted");
    sendToMetaPixel("page_view", { path: "/products" }, PIXEL_ID);
    sendToMetaPixel("page_view", { path: "/products" }, PIXEL_ID);
    sendToMetaPixel("page_view", { path: "/about" }, PIXEL_ID);
    expect(trackCalls().map((c) => c[1])).toEqual(["PageView", "PageView"]);
  });

  it("counts a later return to the same path as a new PageView", () => {
    vi.useFakeTimers();
    setConsent("granted");
    sendToMetaPixel("page_view", { path: "/" }, PIXEL_ID);
    vi.advanceTimersByTime(5000);
    sendToMetaPixel("page_view", { path: "/" }, PIXEL_ID);
    expect(trackCalls()).toHaveLength(2);
  });

  it("sends ViewContent once per product per page view, even when the page re-renders", () => {
    setConsent("granted");
    sendToMetaPixel("page_view", { path: "/products/a" }, PIXEL_ID);
    sendToMetaPixel("product_view", { product_id: "a" }, PIXEL_ID);
    sendToMetaPixel("product_view", { product_id: "a" }, PIXEL_ID);
    sendToMetaPixel("page_view", { path: "/products/b" }, PIXEL_ID);
    sendToMetaPixel("product_view", { product_id: "b" }, PIXEL_ID);
    expect(trackCalls().map((c) => c[1])).toEqual(["PageView", "ViewContent", "PageView", "ViewContent"]);
  });

  it("turns off Meta's own history-based PageView so SPA routes are not counted twice", () => {
    setConsent("granted");
    sendToMetaPixel("page_view", { path: "/" }, PIXEL_ID);
    expect((window as FbqWindow & { fbq?: { disablePushState?: boolean } }).fbq?.disablePushState).toBe(true);
  });

  it("re-grants Meta consent when the visitor accepts again after withdrawing", () => {
    setConsent("granted");
    sendToMetaPixel("page_view", { path: "/" }, PIXEL_ID);
    setConsent("denied");
    setConsent("granted");
    const consentCalls = fbqCalls().filter((c) => c[0] === "consent").map((c) => c[1]);
    expect(consentCalls).toEqual(["grant", "revoke", "grant"]);
  });

  it("forgets a pending product view when the visitor refuses", () => {
    window.history.pushState({}, "", "/products/p1");
    sendToMetaPixel("product_view", { product_id: "p1" }, PIXEL_ID);
    setConsent("denied");
    setConsent("granted");
    grantAndFlush("/products/p1", PIXEL_ID);
    expect(trackCalls().map((c) => c[1])).toEqual(["PageView"]);
    window.history.pushState({}, "", "/");
  });

  it("keeps tracking product navigation normally after a consent flush", () => {
    window.history.pushState({}, "", "/products/a");
    sendToMetaPixel("product_view", { product_id: "a" }, PIXEL_ID);
    setConsent("granted");
    grantAndFlush("/products/a", PIXEL_ID);
    sendToMetaPixel("product_view", { product_id: "a" }, PIXEL_ID); // re-render
    sendToMetaPixel("page_view", { path: "/products/b" }, PIXEL_ID);
    sendToMetaPixel("product_view", { product_id: "b" }, PIXEL_ID);
    expect(trackCalls().map((c) => c[1])).toEqual(["PageView", "ViewContent", "PageView", "ViewContent"]);
    window.history.pushState({}, "", "/");
  });

  it("revokes consent on an already-loaded pixel and stops tracking", () => {
    setConsent("granted");
    sendToMetaPixel("page_view", { path: "/" }, PIXEL_ID);
    setConsent("denied");
    expect(fbqCalls()).toContainEqual(["consent", "revoke"]);
    sendToMetaPixel("product_view", { product_id: "p1" }, PIXEL_ID);
    expect(trackCalls()).toHaveLength(1);
  });
});
