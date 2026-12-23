"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireSuperAdmin } from "@/lib/auth/requireSuperAdmin";
import { StoreSubscription } from "@/lib/types/subscription.types";

export async function getStoreSubscriptions() {
  try {
    await requireSuperAdmin();
    const { data, error } = await supabaseAdmin
      .from("store_subscriptions")
      .select(
        `
        *,
        stores:store_id (
          id,
          store_name,
          store_slug,
          owner:owner_id (id, email, first_name, last_name, phone)
        ),
        subscription_plans:plan_id (id, name, slug, price_monthly, price_half_yearly, price_yearly, features),
        subscription_invoices (
          id, invoice_number, status, amount, currency, plan_name, billing_cycle,
          period_start, period_end, due_date, paid_at, created_at
        )
      `
      )
      .order("created_at", { ascending: false })
      .order("created_at", { ascending: false, foreignTable: "subscription_invoices" });

    if (error) throw error;
    return { success: true, data: data as StoreSubscription[] };
  } catch (err) {
    console.error("getStoreSubscriptions failed:", err);
    return { success: false, error: err, data: [] as StoreSubscription[] };
  }
}
