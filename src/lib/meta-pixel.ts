import type { AnalyticsEvent } from "@/lib/analytics";

/**
 * Meta Pixel sink for the internal analytics events.
 *
 * Rules (MJ-ADS-001-R1):
 * - Inert unless VITE_META_PIXEL_ID is a valid numeric id.
 * - Nothing loads and nothing is sent until the visitor explicitly accepts
 *   (stored choice "granted"). No default or implied consent.
 * - The Meta script is injected once; automatic event detection is disabled so
 *   the only events sent are the mapped ones below (prevents double counting).
 * - No personal data: event parameters are built from an allow-list, never
 *   copied from the caller's props.
 * - Lead only for submissions the server actually saved. No Purchase event:
 *   sales are agreed by phone/WhatsApp off-site and the pixel cannot see them.
 */

export type TrackingConsent = "granted" | "denied";

export const CONSENT_KEY = "manjoor-tracking-consent";
export const CONSENT_EVENT = "manjoor:tracking-consent";

const SCRIPT_SRC = "https://connect.facebook.net/en_US/fbevents.js";
const PAGEVIEW_DEDUPE_MS = 1000;
const PIXEL_ID_PATTERN = /^\d{10,20}$/;
const MAX_CONTENT_ID_LENGTH = 64;

type MetaEventName = "PageView" | "ViewContent" | "Contact" | "Lead";
type MetaParams = Record<string, string | string[]>;

export interface MetaEvent {
  name: MetaEventName;
  params: MetaParams;
}

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
  /** Stops fbevents.js from firing its own PageView on history.pushState (we send our own per route). */
  disablePushState?: boolean;
};

type FbqWindow = Window & { fbq?: Fbq; _fbq?: Fbq };

let initializedId: string | null = null;
let lastPageView: { path: string; at: number } | null = null;
let lastViewContentId: string | null = null;
/**
 * The product view of the page the visitor is on while still undecided. Only
 * this one event is kept (in memory, never sent) so accepting on a product
 * page can count that view. Interactions (Contact, Lead) are never kept.
 */
let pendingProductView: { path: string; params: Record<string, string | number> } | null = null;

export function normalizePixelId(raw: string | undefined | null): string | null {
  const value = (raw ?? "").trim();
  return PIXEL_ID_PATTERN.test(value) ? value : null;
}

export function configuredPixelId(): string | null {
  return normalizePixelId(import.meta.env.VITE_META_PIXEL_ID);
}

export function getConsent(): TrackingConsent | null {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function setConsent(choice: TrackingConsent): void {
  try {
    localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    /* storage unavailable: the choice lasts for this page only */
  }
  if (choice === "denied") pendingProductView = null;
  const w = window as FbqWindow;
  if (initializedId && w.fbq) w.fbq("consent", choice === "denied" ? "revoke" : "grant");
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: choice }));
}

function productIdFrom(props: Record<string, string | number>): string | null {
  const id = props.product_id;
  return typeof id === "string" && id.length > 0 && id.length <= MAX_CONTENT_ID_LENGTH ? id : null;
}

/** Maps an internal event to a Meta standard event; null when it has no Meta equivalent. */
export function mapToMetaEvent(event: AnalyticsEvent, props: Record<string, string | number>): MetaEvent | null {
  switch (event) {
    case "page_view":
      return { name: "PageView", params: {} };
    case "product_view": {
      const id = productIdFrom(props);
      return {
        name: "ViewContent",
        params: id ? { content_ids: [id], content_type: "product" } : { content_type: "product" },
      };
    }
    case "whatsapp_click":
    case "product_inquiry_click":
      return { name: "Contact", params: {} };
    case "quote_submission_success":
    case "wholesale_form_success":
    case "custom_order_request":
      return { name: "Lead", params: {} };
    default:
      return null;
  }
}

function installStub(w: FbqWindow): Fbq {
  if (w.fbq) return w.fbq;
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  fbq.disablePushState = true;
  w.fbq = fbq;
  if (!w._fbq) w._fbq = fbq;
  return fbq;
}

function ensureLoaded(pixelId: string): Fbq {
  const fbq = installStub(window as FbqWindow);
  if (!document.querySelector("script[data-meta-pixel]")) {
    const script = document.createElement("script");
    script.async = true;
    script.src = SCRIPT_SRC;
    script.dataset.metaPixel = "true";
    document.head.appendChild(script);
  }
  if (initializedId !== pixelId) {
    fbq("consent", "grant");
    fbq("set", "autoConfig", false, pixelId);
    fbq("init", pixelId);
    initializedId = pixelId;
  }
  return fbq;
}

function isDuplicatePageView(path: string): boolean {
  const now = Date.now();
  const duplicate = lastPageView !== null && lastPageView.path === path && now - lastPageView.at < PAGEVIEW_DEDUPE_MS;
  lastPageView = { path, at: now };
  return duplicate;
}

export function sendToMetaPixel(
  event: AnalyticsEvent,
  props: Record<string, string | number>,
  pixelId: string | null = configuredPixelId(),
): void {
  if (typeof window === "undefined" || !pixelId) return;
  const consent = getConsent();
  if (consent !== "granted") {
    if (consent === null && event === "product_view") {
      pendingProductView = { path: window.location.pathname, params: props };
    }
    return;
  }
  const mapped = mapToMetaEvent(event, props);
  if (!mapped) return;
  if (mapped.name === "PageView") {
    const path = typeof props.path === "string" ? props.path : window.location.pathname;
    if (isDuplicatePageView(path)) return;
    lastViewContentId = null;
  }
  if (mapped.name === "ViewContent") {
    const id = productIdFrom(props) ?? "";
    // Re-renders of the same product page must not count as new views.
    if (lastViewContentId === id) return;
    lastViewContentId = id;
  }
  const fbq = ensureLoaded(pixelId);
  fbq("track", mapped.name, mapped.params);
}

/**
 * Called right after the visitor accepts: sends the PageView for the current
 * page and, if the visitor is still on the product page whose view was held
 * while undecided, that one ViewContent. Nothing else is replayed.
 */
export function grantAndFlush(path: string, pixelId: string | null = configuredPixelId()): void {
  const pending = pendingProductView;
  pendingProductView = null;
  sendToMetaPixel("page_view", { path }, pixelId);
  if (pending && pending.path === window.location.pathname) {
    sendToMetaPixel("product_view", pending.params, pixelId);
  }
}

/** Test helper: forget the module's load and dedupe state. */
export function _resetMetaPixelForTests(): void {
  initializedId = null;
  lastPageView = null;
  lastViewContentId = null;
  pendingProductView = null;
}
