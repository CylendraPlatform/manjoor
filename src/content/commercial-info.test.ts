import { describe, expect, it } from "vitest";
import {
  COMMERCIAL_CUSTOMER_DESIGNS,
  COMMERCIAL_DELIVERY,
  COMMERCIAL_ENGRAVING,
  COMMERCIAL_LEAD_TIME,
  COMMERCIAL_MATERIAL,
  COMMERCIAL_MORE_DESIGNS,
  COMMERCIAL_NO_ONLINE_PAYMENT,
  COMMERCIAL_PAYMENT,
  COMMERCIAL_PRICES,
  COMMERCIAL_QUANTITIES,
  COMMERCIAL_WARRANTY,
  PRODUCT_COMMERCIAL_POINTS,
} from "./commercial-info";

describe("confirmed commercial statements (phase 05)", () => {
  it("includes every confirmed workshop statement", () => {
    expect(COMMERCIAL_MATERIAL).toContain("الصفصاف العراقي");
    expect(COMMERCIAL_ENGRAVING).toContain("النقش");
    expect(COMMERCIAL_CUSTOMER_DESIGNS).toContain("تصميمه ومقاساته");
    expect(COMMERCIAL_WARRANTY).toContain("سنة واحدة");
    expect(COMMERCIAL_QUANTITIES).toContain("للتفاوض");
    expect(COMMERCIAL_PAYMENT).toContain("٥٠٪");
    expect(COMMERCIAL_PAYMENT).toContain("عند التسليم");
    expect(COMMERCIAL_PAYMENT).toContain("المبلغ النهائي المتفق عليه");
    expect(COMMERCIAL_LEAD_TIME).toContain("تعتمد على نوع الطلب وكميته");
    expect(COMMERCIAL_DELIVERY).toContain("جميع المحافظات العراقية");
    expect(COMMERCIAL_MORE_DESIGNS).toContain("عند الاستفسار");
    expect(COMMERCIAL_PRICES).toContain("أولية");
    expect(COMMERCIAL_PRICES).toContain("للتفاوض");
  });

  it("states that no online payment exists", () => {
    expect(COMMERCIAL_NO_ONLINE_PAYMENT).toContain("لا يتوفر دفع إلكتروني");
  });

  it("product-page points stay concise and cover material, engraving, designs, warranty", () => {
    const joined = PRODUCT_COMMERCIAL_POINTS.join(" ");
    expect(joined).toContain("الصفصاف العراقي");
    expect(joined).toContain("النقش");
    expect(joined).toContain("تصميمه ومقاساته");
    expect(joined).toContain("سنة واحدة");
    expect(PRODUCT_COMMERCIAL_POINTS.length).toBeLessThanOrEqual(5);
  });

  it("contains no unconfirmed promises", () => {
    const all = [
      ...PRODUCT_COMMERCIAL_POINTS,
      COMMERCIAL_PAYMENT,
      COMMERCIAL_LEAD_TIME,
      COMMERCIAL_DELIVERY,
      COMMERCIAL_WARRANTY,
    ].join(" ");
    expect(all).not.toContain("مضمون");
    expect(all).not.toContain("خلال يوم");
    expect(all).not.toContain("طاقة إنتاج");
    expect(all).not.toContain("توصيل مجاني");
  });
});
