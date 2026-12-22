import type { Tables } from "@/integrations/supabase/types";

/**
 * V2 locks `public.products.price` away from the `anon` and `authenticated`
 * roles at the column level. Admins sign in as `authenticated`, so admin
 * screens read full product rows through the admin-only `admin_products`
 * view (filtered server-side to `profiles.role = 'admin'`). Writes still go
 * to `public.products` under its existing admin RLS policies.
 */
export const ADMIN_PRODUCTS_VIEW = "admin_products";

export type AdminProductRow = Tables<"products">;
export type AdminProductWithCategory = AdminProductRow & {
  categories: { name: string } | null;
};
