import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Seo from "@/components/Seo";
import MarketingShell from "@/components/marketing/MarketingShell";
import PlaceholderVisual from "@/components/marketing/PlaceholderVisual";
import Lightbox from "@/components/marketing/Lightbox";
import QuoteButton from "@/components/QuoteButton";
import WhatsAppCta from "@/components/WhatsAppCta";
import CommercialInfo from "@/components/marketing/CommercialInfo";
import { brand } from "@/config/brand";
import { stemBySlug, stemInquiryPath } from "@/content/stems";
import { wholesaleModelBySlug } from "@/content/wholesale-catalog";
import { formatPrice } from "@/lib/format";
import { WHOLESALE_PRICE_DISCLAIMER, wholesaleMinimumsLine } from "@/lib/wholesale-cart";
import { loadPublicCatalog } from "@/lib/public-catalog";
import { resolveProductView, productViewTrackingId } from "@/lib/product-view";
import { trackEvent } from "@/lib/analytics";

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white p-3">
      <dt className="text-xs text-manjoor-charcoal/60">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

export default function ProductPage() {
  const { slug = "" } = useParams();
  const catalog = useQuery({ queryKey: ["public-catalog"], queryFn: loadPublicCatalog });
  const stem = stemBySlug(slug);
  const model = wholesaleModelBySlug(slug);
  const product = catalog.data?.products.find((item) => item.slug === slug);
  // P0 fix: exactly ONE canonical view per slug — the local verified model wins
  // over the same Supabase row; Supabase is the fallback for other approved
  // products; legacy stems are preserved. Never render two branches.
  const view = resolveProductView({ model, product, stem });
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!view) return;
    trackEvent("product_view", { product_id: productViewTrackingId(view) });
  }, [view]);

  useEffect(() => {
    if (!view) return;
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "manjoor-product-jsonld";
    const data: Record<string, unknown> = { "@context": "https://schema.org" };
    if (view.kind === "model") {
      data["@type"] = "Product";
      data.name = view.model.title;
      data.description = `${view.model.title} — الطول ${view.model.lengthCm} سم. ${WHOLESALE_PRICE_DISCLAIMER}`;
      data.brand = { "@type": "Brand", name: brand.ar };
      data.image = view.model.image;
      data.offers = {
        "@type": "Offer",
        priceCurrency: "IQD",
        price: view.model.priceIqd,
        availability: "https://schema.org/PreOrder",
      };
    } else if (view.kind === "database") {
      const p = view.product;
      data["@type"] = "Product";
      data.name = p.name;
      data.description = p.description ?? undefined;
      data.brand = { "@type": "Brand", name: brand.ar };
      if (p.images[0]) data.image = p.images[0];
      if (p.pricePublic && p.price != null) {
        data.offers = {
          "@type": "Offer",
          priceCurrency: "IQD",
          price: p.price,
          availability: "https://schema.org/PreOrder",
        };
      }
    } else {
      // Legacy stems have no Product JSON-LD (unchanged behavior).
      return;
    }
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
    return () => script.remove();
  }, [view]);

  const seoTitle = view
    ? view.kind === "model" ? view.model.title : view.kind === "database" ? view.product.name : view.stem.title
    : "المنتج";
  const seoDescription = view
    ? view.kind === "model"
      ? `${view.model.title} — الطول ${view.model.lengthCm} سم. ${WHOLESALE_PRICE_DISCLAIMER}`
      : view.kind === "database"
        ? view.product.description ?? "تفاصيل منتج خشبي من منجور."
        : view.stem.descriptor
    : "تفاصيل منتج خشبي من منجور.";

  return (
    <MarketingShell>
      <Seo title={seoTitle} description={seoDescription} path={`/products/${slug}`} />
      <div className="container py-10">
        <Link to="/products" className="text-sm text-manjoor-walnut">العودة للبكّارات</Link>
        {view?.kind === "stem" && (
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <img src={view.stem.image} alt={view.stem.title} className="h-80 w-full rounded-3xl object-cover md:h-[28rem]" />
            <div>
              <h1 className="text-3xl font-extrabold text-manjoor-walnut">{view.stem.title}</h1>
              <p className="mt-3 leading-8">{view.stem.descriptor}</p>
              <p className="mt-4 text-sm">السعر والتوفر ومدة التجهيز تُؤكد بعد مراجعة الطلب. هذا استفسار وليس شراءً.</p>
              <div className="mt-6 flex flex-col items-start gap-3">
                <Link to={stemInquiryPath(view.stem.slug)} className="inline-block rounded-full bg-manjoor-walnut px-6 py-3 font-bold text-manjoor-sand">
                  اطلب هذا الموديل
                </Link>
                <WhatsAppCta topic="product" model={view.stem.slug} label="اسأل عن هذا الموديل عبر واتساب" />
              </div>
            </div>
          </div>
        )}
        {view?.kind === "model" && (
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div>
              <button type="button" className="block w-full" onClick={() => setActive(view.model.image)}>
                <img src={view.model.image} alt={view.model.title} className="h-80 w-full rounded-3xl object-cover md:h-[28rem]" />
              </button>
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-manjoor-walnut">{view.model.title}</h1>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <Detail label="رقم الموديل" value={view.model.id} />
                <Detail label="الطول" value={`${view.model.lengthCm} سم`} />
                <Detail label="السعر الأولي للقطعة" value={formatPrice(view.model.priceIqd)} />
                <Detail label="العملة" value="دينار عراقي" />
              </dl>
              <p className="mt-4 text-sm font-medium leading-7 text-manjoor-charcoal/80">{WHOLESALE_PRICE_DISCLAIMER}</p>
              <p className="mt-2 text-xs leading-6 text-manjoor-charcoal/60">{wholesaleMinimumsLine()}</p>
              <p className="mt-2 text-xs leading-6 text-manjoor-charcoal/60">لا نعرض مخزوناً أو توفراً — تُؤكد التفاصيل بعد مراجعة الطلب.</p>
              <div className="mt-6 flex flex-col gap-3">
                <QuoteButton
                  showQuantity
                  product={{ productId: view.model.productId, slug: view.model.slug, name: view.model.title, imageUrl: view.model.image, unitPriceIqd: view.model.priceIqd }}
                />
                <WhatsAppCta topic="product" model={view.model.slug} productName={view.model.title} productRef={view.model.id} label="اسأل عن هذا الموديل عبر واتساب" />
              </div>
            </div>
          </div>
        )}
        {view?.kind === "database" && (
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div>
              <button type="button" className="block w-full" onClick={() => view.product.images[0] && setActive(view.product.images[0])}>
                {view.product.images[0]
                  ? <img src={view.product.images[0]} alt={view.product.name} className="h-80 w-full rounded-3xl object-cover" />
                  : <PlaceholderVisual label="بانتظار صور المنتج المعتمدة" className="h-80 rounded-3xl" />}
              </button>
              <div className="mt-3 flex gap-2">
                {view.product.images.slice(1).map((src) => (
                  <button key={src} type="button" onClick={() => setActive(src)}>
                    <img src={src} alt="" className="h-16 w-16 rounded-lg object-cover" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-manjoor-walnut">{view.product.name}</h1>
              {view.product.description && <p className="mt-3 leading-8">{view.product.description}</p>}
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <Detail label="الخامة" value={view.product.material ?? "تُؤكد مع العرض"} />
                <Detail label="الأبعاد" value={view.product.dimensions ?? "تُؤكد مع العرض"} />
                <Detail label="التشطيب" value={view.product.finishes ?? "يُؤكد مع العرض"} />
                <Detail label="الحد الأدنى" value={view.product.moq != null ? String(view.product.moq) : "يُؤكد مع العرض"} />
                <Detail label="السعر" value={view.product.pricePublic && view.product.price != null ? `${view.product.price.toLocaleString("ar-IQ")} د.ع` : "بعد التأكيد"} />
                <Detail label="مدة التجهيز" value={view.product.leadTime ?? "تُذكر بعد مراجعة الطلب"} />
              </dl>
              <div className="mt-6 flex flex-col gap-3">
                <QuoteButton
                  showQuantity
                  product={{ productId: view.product.id, slug: view.product.slug, name: view.product.name, imageUrl: view.product.images[0] ?? null, unitPriceIqd: view.product.pricePublic && view.product.price != null ? view.product.price : null }}
                />
                <WhatsAppCta topic="product" model={view.product.slug} productName={view.product.name} productRef={view.product.slug} label="اسأل عن هذا المنتج" />
              </div>
            </div>
          </div>
        )}
        {!view && catalog.isLoading && <p className="mt-6">جارٍ التحميل…</p>}
        {!view && catalog.data?.state === "unavailable" && <p className="mt-6" role="alert">تعذّر تحميل المنتج: {catalog.data.message}</p>}
        {!view && catalog.data && catalog.data.state !== "unavailable" && (
          <p className="mt-6 rounded-2xl bg-white p-6">هذا المنتج غير متاح للعرض العام. قد يكون غير معتمد أو غير موجود.</p>
        )}
        {view && <CommercialInfo />}
      </div>
      <Lightbox src={active} alt={view?.kind === "database" ? view.product.name : view?.kind === "model" ? view.model.title : "صورة"} onClose={() => setActive(null)} />
    </MarketingShell>
  );
}
