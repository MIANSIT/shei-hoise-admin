"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireSuperAdmin } from "@/lib/auth/requireSuperAdmin";

/** Numbers shown next to the sidebar items that need attention. */
export async function getNavCounts() {
  try {
    await requireSuperAdmin();
    const [payments, requests] = await Promise.all([
      supabaseAdmin
        .from("subscription_invoices")
        .select("id", { count: "exact", head: true })
        .eq("status", "submitted"),
      supabaseAdmin
        .from("contact_us")
        .select("id", { count: "exact", head: true })
        .not("is_solved", "is", true),
    ]);
    return { payments: payments.count ?? 0, requests: requests.count ?? 0 };
  } catch (err) {
    console.error("getNavCounts failed:", err);
    return { payments: 0, requests: 0 };
  }
}
