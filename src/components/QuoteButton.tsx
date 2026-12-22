import { useState } from "react";
import { Plus, Check } from "lucide-react";
import { useQuoteStore, type QuoteItem } from "@/lib/quote-store";
import { useWholesalePolicy } from "@/lib/wholesale-policy";
import { cartItemLimitLine } from "@/lib/wholesale-cart";
import { trackEvent } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  product: Omit<QuoteItem, "quantity">;
  defaultQuantity?: number;
  showQuantity?: boolean;
  className?: string;
}

/**
 * Adds a product to the quotation request with a chosen quantity. Does NOT
 * represent a purchase. The quantity selector starts at (and cannot go below)
 * the effective wholesale per-model minimum — read from the database policy
 * when available, else the mirrored config (see src/lib/wholesale-policy.ts).
 * Adding a new distinct model beyond the request item limit is rejected with
 * an Arabic explanation instead of being silently ignored.
 */
export default function QuoteButton({ product, defaultQuantity, showQuantity = false, className }: Props) {
  const addItem = useQuoteStore((s) => s.addItem);
  const inQuote = useQuoteStore((s) => s.hasItem(product.productId));
  const { policy } = useWholesalePolicy();
  const [qty, setQty] = useState(defaultQuantity ?? policy.minQuantityPerModel);
  const [limitNotice, setLimitNotice] = useState(false);

  const add = () => {
    const effectiveQty = Math.max(qty, policy.minQuantityPerModel);
    const result = addItem(product, effectiveQty);
    if (result === "item-limit-reached") {
      setLimitNotice(true);
      return;
    }
    setLimitNotice(false);
    trackEvent("add_to_quote", { product_id: product.productId, quantity: effectiveQty });
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {showQuantity && (
        <input
          type="number"
          min={policy.minQuantityPerModel}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          aria-label="الكمية"
          className="w-20 h-10 rounded-md border border-input bg-background px-2 text-center"
        />
      )}
      <Button onClick={add} variant={inQuote ? "secondary" : "default"} className="gap-2 rounded-full">
        {inQuote ? <><Check size={16} /> في طلب عرض السعر</> : <><Plus size={16} /> أضف إلى طلب عرض السعر</>}
      </Button>
      {limitNotice && (
        <p role="alert" className="w-full text-xs font-bold text-destructive">
          {cartItemLimitLine()}
        </p>
      )}
    </div>
  );
}
