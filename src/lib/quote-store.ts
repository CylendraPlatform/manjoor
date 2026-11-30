import { create } from "zustand";
import { persist } from "zustand/middleware";
import { wholesaleLimits, wholesalePolicy } from "@/config/wholesale";

/**
 * Quotation cart — DISTINCT from the direct-purchase cart (`cart-store.ts`).
 * A quotation request captures products + desired quantities for a sales
 * inquiry. It is never a completed purchase.
 *
 * New lines start at the configured wholesale per-model minimum
 * (`wholesalePolicy.minQuantityPerModel`); the wholesale rules themselves are
 * assessed in `src/lib/wholesale-cart.ts`.
 *
 * A request holds at most `wholesaleLimits.maxItemsPerRequest` DISTINCT models
 * — 50, which covers every catalog model (41) in a single quotation. The same
 * cap is proposed for the submit_quote_request RPC (PROPOSED_rpc_wholesale_policy_v2.sql);
 * scripts/p0-smoke.mjs fails if the two drift apart.
 */
export interface QuoteItem {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  /** Per-piece price in IQD captured when the line was added (null when unconfirmed). */
  unitPriceIqd?: number | null;
  quantity: number;
}

export type AddItemResult = "added" | "updated" | "item-limit-reached";

interface QuoteStore {
  items: QuoteItem[];
  addItem: (item: Omit<QuoteItem, "quantity">, quantity?: number) => AddItemResult;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
  hasItem: (productId: string) => boolean;
  totalQuantity: () => number;
  itemCount: () => number;
}

const MIN_QTY = 1;

export const useQuoteStore = create<QuoteStore>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item, quantity = wholesalePolicy.minQuantityPerModel) => {
        const qty = Math.max(MIN_QTY, Math.floor(quantity) || wholesalePolicy.minQuantityPerModel);
        const existing = get().items.find((i) => i.productId === item.productId);
        if (existing) {
          set((state) => ({
            items: state.items.map((i) =>
              i.productId === item.productId ? { ...i, quantity: i.quantity + qty } : i,
            ),
          }));
          return "updated";
        }
        if (get().items.length >= wholesaleLimits.maxItemsPerRequest) {
          return "item-limit-reached";
        }
        set((state) => ({ items: [...state.items, { ...item, quantity: qty }] }));
        return "added";
      },
      setQuantity: (productId, quantity) => {
        const qty = Math.floor(quantity);
        if (qty < MIN_QTY) {
          get().removeItem(productId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) => (i.productId === productId ? { ...i, quantity: qty } : i)),
        }));
      },
      removeItem: (productId) =>
        set((state) => ({ items: state.items.filter((i) => i.productId !== productId) })),
      clear: () => set({ items: [] }),
      hasItem: (productId) => get().items.some((i) => i.productId === productId),
      totalQuantity: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      itemCount: () => get().items.length,
    }),
    { name: "manjoor-quote-request" },
  ),
);
