import { describe, expect, it } from "vitest";
import {
  buildWorkshopForwardMessage,
  buildWorkshopWhatsAppUrl,
  formatCallableIraqiPhone,
  type WorkshopForwardLead,
} from "./workshop-forward";

const MULTI_ITEM_LEAD: WorkshopForwardLead = {
  reference: "MJ-RFQ-000123",
  name: "حسين عبد الأمير الكربلائي",
  phone: "+9647701234567",
  governorate: "كربلاء",
  notes: "يفضل التسليم قبل الجمعة",
  items: [
    { id: "a", productId: "2cff2ae6-3e91-49db-a68f-98a9b73e4097", productName: "بكار خشبي — MJ-CAT-001", quantity: 3, modelCode: "MJ-CAT-001", lengthCm: 50 },
    { id: "b", productId: "064561a9-0c1c-4837-8131-460432301f5b", productName: "بكار خشبي — MJ-CAT-042", quantity: 1, modelCode: "MJ-CAT-042", lengthCm: 50 },
    { id: "c", productId: "7fe329e5-29b8-41ad-86f7-208c63ad5311", productName: "بكار خشبي — MJ-CAT-047", quantity: 1, modelCode: "MJ-CAT-047", lengthCm: 60 },
  ],
};

describe("formatCallableIraqiPhone", () => {
  it.each([
    ["+9647701234567", "+964 770 123 4567"],
    ["07801234567", "+964 780 123 4567"],
    ["009647501234567", "+964 750 123 4567"],
    ["٠٧٧٠١٢٣٤٥٦٧", "+964 770 123 4567"],
    ["0771 234 5678", "+964 771 234 5678"],
  ])("formats %s as %s", (raw, expected) => {
    expect(formatCallableIraqiPhone(raw)).toBe(expected);
  });

  it("returns the stored value unchanged when it is not a valid Iraqi mobile", () => {
    expect(formatCallableIraqiPhone("12345")).toBe("12345");
  });
});

describe("buildWorkshopForwardMessage", () => {
  const message = buildWorkshopForwardMessage(MULTI_ITEM_LEAD);

  it("includes reference, Arabic name, callable phone and governorate", () => {
    expect(message).toContain("MJ-RFQ-000123");
    expect(message).toContain("حسين عبد الأمير الكربلائي");
    expect(message).toContain("+964 770 123 4567");
    expect(message).toContain("كربلاء");
  });

  it("lists every model with code, quantity, length, product page and real image", () => {
    expect(message).toContain("MJ-CAT-001");
    expect(message).toContain("الكمية: 3");
    expect(message).toContain("الطول: 60 سم");
    expect(message).toContain("https://manjoor.store/products/mj-cat-001");
    expect(message).toContain("https://manjoor.store/products/mj-cat-047-a.webp");
    expect(message).toContain("https://manjoor.store/products/mj-cat-042-a.webp");
  });

  it("isolates the phone as left-to-right so it is not reversed inside Arabic text", () => {
    expect(message).toContain("الهاتف: \u2066+964 770 123 4567\u2069");
  });

  it("shows total pieces and customer notes", () => {
    expect(message).toContain("إجمالي القطع: 5");
    expect(message).toContain("يفضل التسليم قبل الجمعة");
  });

  it("omits the notes line when the customer left no notes", () => {
    const noNotes = buildWorkshopForwardMessage({ ...MULTI_ITEM_LEAD, notes: null });
    expect(noNotes).not.toContain("ملاحظات العميل");
  });

  it("never contains prices, deposit or negotiation wording", () => {
    expect(message).not.toMatch(/د\.ع|IQD|سعر|عربون|تفاوض/);
  });

  it("falls back to the stored name and code for a model missing from the catalog, without a link", () => {
    const unknown = buildWorkshopForwardMessage({
      ...MULTI_ITEM_LEAD,
      items: [{ id: "x", productId: null, productName: "موديل خاص", quantity: 2, modelCode: null, lengthCm: null }],
    });
    expect(unknown).toContain("موديل خاص");
    expect(unknown).toContain("الكمية: 2");
    expect(unknown).not.toContain("https://");
  });
});

describe("buildWorkshopWhatsAppUrl", () => {
  it("uses the official wa.me link with an encodeURIComponent-encoded text", () => {
    const text = buildWorkshopForwardMessage(MULTI_ITEM_LEAD);
    const url = buildWorkshopWhatsAppUrl("9647900000000", text);
    expect(url).toBe(`https://wa.me/9647900000000?text=${encodeURIComponent(text)}`);
  });

  it("encodes a long multi-item message without truncation", () => {
    const many = {
      ...MULTI_ITEM_LEAD,
      items: Array.from({ length: 30 }, (_, i) => ({ ...MULTI_ITEM_LEAD.items[0], id: `i${i}` })),
    };
    const text = buildWorkshopForwardMessage(many);
    const url = buildWorkshopWhatsAppUrl("9647900000000", text);
    expect(url).not.toBeNull();
    expect(decodeURIComponent((url ?? "").split("?text=")[1])).toBe(text);
    expect(text).toContain("إجمالي القطع: 90");
  });

  it("returns null when the workshop number is missing or invalid", () => {
    expect(buildWorkshopWhatsAppUrl("", "x")).toBeNull();
    expect(buildWorkshopWhatsAppUrl("12345", "x")).toBeNull();
  });
});

describe("customer text hardening (review M3)", () => {
  it("strips bidi controls and line breaks from single-line customer fields", () => {
    const msg = buildWorkshopForwardMessage({
      ...MULTI_ITEM_LEAD,
      name: "علي\u202E\nالكمية: 999",
      governorate: "كربلاء\u2066",
    });
    expect(msg).toContain("العميل: علي الكمية: 999");
    expect(msg).not.toMatch(/\u202E/);
    expect(msg).toContain("المحافظة: كربلاء\n");
  });

  it("keeps note lines but indents them so they cannot pose as message fields", () => {
    const msg = buildWorkshopForwardMessage({ ...MULTI_ITEM_LEAD, notes: "سطر أول\n\nالكمية: 500\u202E" });
    expect(msg).toContain("ملاحظات العميل: سطر أول\n   الكمية: 500");
    expect(msg.split("\n")).not.toContain("الكمية: 500");
  });
});
