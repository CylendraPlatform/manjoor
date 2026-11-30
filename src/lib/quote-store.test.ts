import { describe, it, expect, beforeEach } from "vitest";
import { useQuoteStore } from "./quote-store";
import { wholesaleLimits, wholesalePolicy } from "@/config/wholesale";

const reset = () => useQuoteStore.setState({ items: [] });
const p = (id: string) => ({ productId: id, slug: "s-" + id, name: "P" + id, imageUrl: null });

describe("quote store (quotation cart)", () => {
  beforeEach(reset);

  it("initializes new lines at the configured wholesale minimum", () => {
    useQuoteStore.getState().addItem(p("a"));
    expect(useQuoteStore.getState().items).toHaveLength(1);
    expect(useQuoteStore.getState().items[0].quantity).toBe(wholesalePolicy.minQuantityPerModel);
  });

  it("captures the unit price (IQD) on the line", () => {
    useQuoteStore.getState().addItem({ ...p("a"), unitPriceIqd: 15000 }, 5);
    expect(useQuoteStore.getState().items[0].unitPriceIqd).toBe(15000);
  });

  it("falls back to the configured minimum when an invalid quantity is added", () => {
    useQuoteStore.getState().addItem(p("a"), 0);
    expect(useQuoteStore.getState().items[0].quantity).toBe(wholesalePolicy.minQuantityPerModel);
  });

  it("accumulates quantity when the same product is added again", () => {
    useQuoteStore.getState().addItem(p("a"), 20);
    useQuoteStore.getState().addItem(p("a"), 30);
    expect(useQuoteStore.getState().items[0].quantity).toBe(50);
  });

  it("captures multiple line items (A=20, B=50, C=100)", () => {
    const s = useQuoteStore.getState();
    s.addItem(p("a"), 20); s.addItem(p("b"), 50); s.addItem(p("c"), 100);
    expect(useQuoteStore.getState().itemCount()).toBe(3);
    expect(useQuoteStore.getState().totalQuantity()).toBe(170);
  });

  it("removes an item when quantity drops below 1", () => {
    useQuoteStore.getState().addItem(p("a"), 5);
    useQuoteStore.getState().setQuantity("a", 0);
    expect(useQuoteStore.getState().hasItem("a")).toBe(false);
  });

  it("floors fractional quantities on add", () => {
    useQuoteStore.getState().addItem(p("a"), 2.9);
    expect(useQuoteStore.getState().items[0].quantity).toBe(2);
  });

  it(`accepts up to ${wholesaleLimits.maxItemsPerRequest} distinct models`, () => {
    for (let i = 0; i < wholesaleLimits.maxItemsPerRequest; i++) {
      expect(useQuoteStore.getState().addItem(p(`m${i}`))).toBe("added");
    }
    expect(useQuoteStore.getState().itemCount()).toBe(wholesaleLimits.maxItemsPerRequest);
  });

  it("rejects a distinct model beyond the item limit without changing the cart", () => {
    for (let i = 0; i < wholesaleLimits.maxItemsPerRequest; i++) useQuoteStore.getState().addItem(p(`m${i}`));
    const before = useQuoteStore.getState().items;
    expect(useQuoteStore.getState().addItem(p("one-too-many"))).toBe("item-limit-reached");
    expect(useQuoteStore.getState().items).toBe(before);
    expect(useQuoteStore.getState().itemCount()).toBe(wholesaleLimits.maxItemsPerRequest);
  });

  it("still accumulates an existing model when the cart is at the item limit", () => {
    for (let i = 0; i < wholesaleLimits.maxItemsPerRequest; i++) useQuoteStore.getState().addItem(p(`m${i}`), 5);
    expect(useQuoteStore.getState().addItem(p("m0"), 5)).toBe("updated");
    expect(useQuoteStore.getState().itemCount()).toBe(wholesaleLimits.maxItemsPerRequest);
    expect(useQuoteStore.getState().items.find((i) => i.productId === "m0")?.quantity).toBe(10);
  });

  it("item limit covers the full 41-model catalog", () => {
    expect(wholesaleLimits.maxItemsPerRequest).toBeGreaterThanOrEqual(41);
  });
});
