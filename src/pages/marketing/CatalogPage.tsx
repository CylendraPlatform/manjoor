import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Seo from "@/components/Seo";
import MarketingShell from "@/components/marketing/MarketingShell";
import PlaceholderVisual from "@/components/marketing/PlaceholderVisual";
import QuoteButton from "@/components/QuoteButton";
import { primaryImage } from "@/content/product-gallery";
import { OFFERING_DIRECTIONS } from "@/content/offerings";
import {
  WHOLESALE_MODELS,
  WHOLESALE_LENGTHS,
  filterWholesaleModels,
  type WholesaleSort,
} from "@/content/wholesale-catalog";
import { formatPrice } from "@/lib/format";
import { features } from "@/config/features";
import {
  WHOLESALE_ORDERABILITY_LABEL,
  WHOLESALE_PRICE_BY_QUANTITY_LABEL,
  WHOLESALE_PRICE_DISCLAIMER,
  wholesaleMinimumsLine,
} from "@/lib/wholesale-cart";
import { filterCatalog, loadPublicCatalog } from "@/lib/public-catalog";
import { RFQ_HOW_IT_WORKS } from "@/lib/leads";

const SORT_OPTIONS: Array<{ value: WholesaleSort; label: string }> = [
  { value: "id", label: "رقم الموديل" },
  { value: "length-asc", label: "الطول: من الأقصر إلى الأطول" },
  { value: "length-desc", label: "الطول: من الأطول إلى الأقصر" },
];

export default function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const [sort, setSort] = useState<WholesaleSort>("id");
  const [lengthCm, setLengthCm] = useState<number | null>(null);
  const search = params.get("search") ?? "";
  const category = params.get("category") ?? "";
  const catalog = useQuery({ queryKey: ["public-catalog"], queryFn: loadPublicCatalog });

  const products = useMemo(
    () => filterCatalog(catalog.data?.products ?? [], { search, category, sort: "name" }),
    [catalog.data, search, category],
  );

  const models = useMemo(
    () => filterWholesaleModels(WHOLESALE_MODELS, { search, lengthCm, sort }),
    [search, lengthCm, sort],
  );

  return (
    <MarketingShell>
      <Seo
        title="كتالوج الجملة"
        description="كتالوج بكّارات منجور الخشبية للجملة: 47 موديلاً موثقاً للتصنيع حسب الطلب. سعر الجملة يحدد حسب الكمية."
        path="/products"
      />
      <div className="container py-10">
        <h1 className="text-3xl font-extrabold text-manjoor-walnut">كتالوج الجملة — بكّارات منجور</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7">
          نماذج موثقة من إنتاج معمل منجور في كربلاء، بصور حقيقية وأطوال معتمدة للتصنيع حسب الطلب.
        </p>
        <p className="mt-2 max-w-2xl text-sm font-medium leading-7 text-manjoor-charcoal/80">{WHOLESALE_PRICE_DISCLAIMER}</p>
        <p className="mt-1 max-w-2xl text-xs leading-6 text-manjoor-charcoal/60">{wholesaleMinimumsLine()}</p>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-manjoor-charcoal/80">{RFQ_HOW_IT_WORKS}</p>

        <form className="mt-6 flex flex-col gap-3 sm:flex-row" onSubmit={(event) => event.preventDefault()}>
          <label className="flex-1 text-sm">
            بحث برقم الموديل
            <input
              className="mt-1 h-12 w-full rounded-xl border border-manjoor-sand px-3"
              placeholder="MJ-CAT-001"
              value={search}
              onChange={(event) => {
                const next = new URLSearchParams(params);
                if (event.target.value) next.set("search", event.target.value);
                else next.delete("search");
                setParams(next);
              }}
            />
          </label>
          <label className="text-sm">
            الطول
            <select
              className="mt-1 h-12 w-full rounded-xl border border-manjoor-sand px-3 sm:w-auto"
              value={lengthCm == null ? "" : String(lengthCm)}
              onChange={(event) => setLengthCm(event.target.value === "" ? null : Number(event.target.value))}
            >
              <option value="">كل الأطوال</option>
              {WHOLESALE_LENGTHS.map((length) => (
                <option key={length} value={String(length)}>{length} سم</option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            الترتيب
            <select
              className="mt-1 h-12 w-full rounded-xl border border-manjoor-sand px-3 sm:w-auto"
              value={sort}
              onChange={(event) => setSort(event.target.value as WholesaleSort)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        </form>

        {models.length === 0 && <p className="mt-8 text-sm">لا توجد موديلات مطابقة للبحث أو التصفية الحالية.</p>}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {models.map((model) => (
            <article key={model.id} className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm">
              <Link to={`/products/${model.slug}`}>
                <img src={primaryImage(model)} alt={model.title} loading="lazy" className="aspect-[4/5] w-full object-cover" />
                <div className="px-4 pt-4">
                  <span className="inline-block rounded-full bg-manjoor-sand/40 px-2.5 py-0.5 text-xs font-bold text-manjoor-walnut">
                    {model.id}
                  </span>
                  <h2 className="mt-1 font-bold">{model.title}</h2>
                </div>
              </Link>
              <p className="px-4 pt-1 text-sm text-manjoor-charcoal/75">الطول: {model.lengthCm} سم</p>
              <p className="px-4 pt-1 text-xs text-manjoor-charcoal/70">{WHOLESALE_ORDERABILITY_LABEL}</p>
              <p className="px-4 pt-2 text-sm font-bold text-manjoor-walnut">{WHOLESALE_PRICE_BY_QUANTITY_LABEL}</p>
              <div className="m-4 mt-auto">
                <QuoteButton
                  showQuantity
                  product={{
                    productId: model.productId,
                    slug: model.slug,
                    name: model.title,
                    imageUrl: primaryImage(model),
                  }}
                />
              </div>
            </article>
          ))}
        </div>

        <h2 className="mt-14 text-xl font-extrabold text-manjoor-walnut">منتجات معتمدة أخرى</h2>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
          <button type="button" className={`shrink-0 rounded-full px-4 py-2 text-sm ${category === "" ? "bg-manjoor-walnut text-manjoor-sand" : "bg-white"}`} onClick={() => {
            const next = new URLSearchParams(params);
            next.delete("category");
            setParams(next);
          }}>الكل</button>
          {OFFERING_DIRECTIONS.filter((item) => item.slug !== "custom").map((item) => (
            <button key={item.slug} type="button" className={`shrink-0 rounded-full px-4 py-2 text-sm ${category === item.slug ? "bg-manjoor-walnut text-manjoor-sand" : "bg-white"}`} onClick={() => {
              const next = new URLSearchParams(params);
              next.set("category", item.slug);
              setParams(next);
            }}>{item.title}</button>
          ))}
        </div>
        {catalog.isLoading && <p className="mt-8">جارٍ التحميل…</p>}
        {catalog.data?.state === "unavailable" && <p className="mt-8" role="alert">الكتالوج الإضافي غير متاح حالياً: {catalog.data.message}</p>}
        {catalog.data && catalog.data.state !== "unavailable" && products.length === 0 && (
          <p className="mt-6 text-sm leading-7">لا توجد منتجات إضافية معتمدة من قاعدة البيانات بعد.</p>
        )}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <article key={product.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <Link to={`/products/${product.slug}`}>
                {product.images[0]
                  ? <img src={product.images[0]} alt="" className="h-48 w-full rounded-xl object-cover" />
                  : <PlaceholderVisual label="بانتظار صورة معتمدة" className="h-48 rounded-xl" />}
                <h2 className="mt-3 font-bold">{product.name}</h2>
              </Link>
              <p className="text-sm text-manjoor-charcoal/70">{product.material ?? "الخامة تُؤكد مع العرض"}</p>
              <p className="text-sm font-bold text-manjoor-walnut">
                {features.showPublicPrices && product.pricePublic && product.price != null
                  ? formatPrice(product.price)
                  : WHOLESALE_PRICE_BY_QUANTITY_LABEL}
              </p>
              <div className="mt-3">
                <QuoteButton
                  product={{
                    productId: product.id,
                    slug: product.slug,
                    name: product.name,
                    imageUrl: product.images[0] ?? null,
                  }}
                  showQuantity
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </MarketingShell>
  );
}
