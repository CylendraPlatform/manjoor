import { wholesaleLimits, wholesalePolicy, type WholesalePolicy } from "@/config/wholesale";
import { formatPrice } from "@/lib/format";

/**
 * Reusable wholesale-request cart rules. Applied by the catalog, product
 * details, request cart, and submission flow so a request cannot become
 * eligible through any path while it violates the policy.
 *
 * Rules (WholesalePolicy):
 * - every line quantity is a positive integer;
 * - every line quantity is >= minQuantityPerModel;
 * - sum of quantities is >= minTotalQuantity.
 * There is deliberately no maximum quantity (no business requirement).
 */

export interface WholesaleCartLine {
  modelId: string;
  name: string;
  quantity: number;
  /** Per-piece price in IQD. null/undefined when the price is not confirmed. */
  unitPriceIqd?: number | null;
}

export type WholesaleCartIssue =
  | { kind: "empty-cart" }
  | { kind: "invalid-quantity"; modelId: string; name: string; quantity: number }
  | { kind: "below-model-minimum"; modelId: string; name: string; quantity: number; minimum: number };

export interface WholesaleCartAssessment {
  isEligible: boolean;
  issues: WholesaleCartIssue[];
  totalQuantity: number;
  /** Pieces still needed to reach minTotalQuantity (0 when satisfied). */
  remainingToTotalMinimum: number;
  meetsModelMinimums: boolean;
  meetsTotalMinimum: boolean;
  /** sum(unitPrice × quantity) in integer IQD; null when any line is unpriced. */
  estimatedSubtotalIqd: number | null;
}

export function assessWholesaleCart(
  lines: ReadonlyArray<WholesaleCartLine>,
  policy: WholesalePolicy = wholesalePolicy,
): WholesaleCartAssessment {
  const issues: WholesaleCartIssue[] = [];
  if (lines.length === 0) issues.push({ kind: "empty-cart" });

  let totalQuantity = 0;
  let subtotal = 0;
  let modelMinimumsOk = true;
  let allPriced = true;

  for (const line of lines) {
    const quantity = line.quantity;
    if (!Number.isInteger(quantity) || quantity < 1) {
      issues.push({ kind: "invalid-quantity", modelId: line.modelId, name: line.name, quantity });
      modelMinimumsOk = false;
      allPriced = false;
      continue;
    }
    totalQuantity += quantity;
    if (quantity < policy.minQuantityPerModel) {
      issues.push({
        kind: "below-model-minimum",
        modelId: line.modelId,
        name: line.name,
        quantity,
        minimum: policy.minQuantityPerModel,
      });
      modelMinimumsOk = false;
    }
    const price = line.unitPriceIqd;
    if (typeof price === "number" && Number.isFinite(price)) {
      subtotal += price * quantity;
    } else {
      allPriced = false;
    }
  }

  const meetsTotalMinimum = lines.length > 0 && totalQuantity >= policy.minTotalQuantity;
  return {
    isEligible: issues.length === 0 && meetsTotalMinimum,
    issues,
    totalQuantity,
    remainingToTotalMinimum: meetsTotalMinimum ? 0 : Math.max(0, policy.minTotalQuantity - totalQuantity),
    meetsModelMinimums: modelMinimumsOk,
    meetsTotalMinimum,
    estimatedSubtotalIqd: allPriced && lines.length > 0 ? Math.round(subtotal) : null,
  };
}

/* ---------- Arabic presentation (single source for cart messaging) ---------- */

const arNum = (value: number) => value.toLocaleString("ar-IQ");

export const WHOLESALE_PRICE_BY_QUANTITY_LABEL = "سعر الجملة يحدد حسب الكمية";
export const WHOLESALE_REQUEST_QUOTE_LABEL = "اطلب عرض سعر من المعمل";
export const WHOLESALE_ORDERABILITY_LABEL = "تصنيع حسب الطلب — متاح لطلب عرض سعر";

export const WHOLESALE_PRICE_DISCLAIMER =
  "سعر الجملة يحدد حسب الكمية والموديل بعد مراجعة الطلب، والتصنيع لا يبدأ إلا بعد الاتفاق ودفع العربون.";

export const NO_MINIMUM_ORDER_LINE = "لا يوجد حد أدنى للطلب — يمكنك طلب قطعة واحدة أو أكثر من أي موديل.";

export function hasOrderMinimums(policy: WholesalePolicy = wholesalePolicy): boolean {
  return policy.minQuantityPerModel > 1 || policy.minTotalQuantity > 1;
}

export function wholesaleMinimumsLine(policy: WholesalePolicy = wholesalePolicy): string {
  if (!hasOrderMinimums(policy)) return NO_MINIMUM_ORDER_LINE;
  return `الحد الأدنى للطلب بالجملة: ${arNum(policy.minQuantityPerModel)} قطع لكل موديل، و${arNum(policy.minTotalQuantity)} قطعة إجمالاً.`;
}

export function wholesaleIssueLine(issue: WholesaleCartIssue): string {
  switch (issue.kind) {
    case "empty-cart":
      return "أضف منتجاً واحداً على الأقل إلى الطلب.";
    case "invalid-quantity":
      return `${issue.name}: الكمية ${arNum(issue.quantity)} غير صالحة — يجب أن تكون عدداً صحيحاً أكبر من صفر.`;
    case "below-model-minimum":
      return `${issue.name}: الكمية ${arNum(issue.quantity)} أقل من الحد الأدنى للموديل (${arNum(issue.minimum)} قطع).`;
  }
}

/** "" when the total minimum is already met. */
export function remainingToTotalLine(remaining: number, policy: WholesalePolicy = wholesalePolicy): string {
  if (remaining <= 0) return "";
  return `تبقّى ${arNum(remaining)} قطعة للوصول إلى الحد الأدنى الإجمالي (${arNum(policy.minTotalQuantity)} قطعة).`;
}

export function estimatedSubtotalLine(subtotalIqd: number): string {
  return `المجموع التقديري: ${formatPrice(subtotalIqd)}`;
}

/** Shown when the cart already holds the maximum number of distinct models. */
export function cartItemLimitLine(limit: number = wholesaleLimits.maxItemsPerRequest): string {
  return `الحد الأقصى لعدد الموديلات في طلب واحد: ${arNum(limit)}. أرسل هذا الطلب أولاً ثم ابدأ طلباً جديداً.`;
}
