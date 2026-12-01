import { Link, useLocation } from "react-router-dom";
import { Home, LayoutGrid, ClipboardList, Hammer, MessageCircle, type LucideIcon } from "lucide-react";
import { useQuoteStore } from "@/lib/quote-store";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** When true, child routes (e.g. /products/:slug) also mark this item active. */
  matchChildren?: boolean;
}

const ITEMS: NavItem[] = [
  { href: "/", label: "الرئيسية", icon: Home },
  { href: "/products", label: "البكّارات", icon: LayoutGrid, matchChildren: true },
  { href: "/request-quote", label: "طلب السعر", icon: ClipboardList },
  { href: "/custom-orders", label: "تصنيع خاص", icon: Hammer },
  { href: "/contact", label: "تواصل", icon: MessageCircle },
];

function isActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/") return pathname === "/";
  if (item.matchChildren) return pathname === item.href || pathname.startsWith(`${item.href}/`);
  return pathname === item.href;
}

/**
 * Public marketing bottom navigation — app-style, mobile only (hidden at lg+).
 * Distinct from the legacy direct-checkout BottomNav, which stays disabled on
 * the public site. The quote badge reflects DISTINCT models in the quotation
 * cart (useQuoteStore.itemCount), never the direct-checkout cart.
 */
export default function MarketingBottomNav() {
  const { pathname } = useLocation();
  const count = useQuoteStore((state) => state.itemCount());

  return (
    <nav
      aria-label="التنقل السفلي"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-manjoor-sand bg-[#f7f1e8] shadow-[0_-4px_12px_rgba(0,0,0,0.06)] lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {ITEMS.map((item) => {
          const active = isActive(pathname, item);
          const Icon = item.icon;
          const showBadge = item.href === "/request-quote" && count > 0;
          return (
            <li key={item.href}>
              <Link
                to={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-bold ${
                  active ? "text-manjoor-walnut" : "text-manjoor-charcoal/60"
                }`}
              >
                <span className={`relative flex h-9 w-12 items-center justify-center rounded-full ${active ? "bg-manjoor-sand/70" : ""}`}>
                  <Icon size={20} strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
                  {showBadge && (
                    <span
                      className="absolute -top-1 -left-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-[#f7f1e8] bg-manjoor-walnut px-1 text-[10px] font-bold leading-none text-manjoor-sand"
                      aria-label={`${count} في طلب العرض`}
                    >
                      {count}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
