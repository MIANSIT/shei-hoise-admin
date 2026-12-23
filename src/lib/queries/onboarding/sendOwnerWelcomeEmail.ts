"use server";

import crypto from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireSuperAdmin } from "@/lib/auth/requireSuperAdmin";
import { sendEmail, EmailNotConfiguredError } from "@/lib/email/sendEmail";
import {
  ownerWelcomeHtml,
  ownerWelcomeSubject,
  ownerWelcomeText,
} from "@/lib/email/ownerWelcomeTemplate";

const LINK_VALID_DAYS = 7;
// Where store owners and their customers go. Override per environment.
const SITE_URL = (process.env.STOREFRONT_URL || "https://sheihoise.com").replace(/\/+$/, "");

type Owner = { email: string; first_name: string };
type StoreRow = { store_name: string; store_slug: string; owner?: Owner | Owner[] | null };
const one = <T>(v: T | T[] | null | undefined): T | undefined =>
  Array.isArray(v) ? v[0] : (v ?? undefined);

/**
 * Emails a new store owner their login details and a one-time link to choose
 * their own password. The link uses the storefront's own reset-token flow
 * (/auth/reset-password), so only a SHA-256 hash of the token is stored.
 * Everything in the email is re-read from the database, not the browser.
 */
export async function sendOwnerWelcomeEmail(storeId: string) {
  try {
    await requireSuperAdmin();

    const { data, error } = await supabaseAdmin
      .from("stores")
      .select("store_name, store_slug, owner_id, owner:owner_id (email, first_name)")
      .eq("id", storeId)
      .single();
    if (error || !data) throw error ?? new Error("Store not found");

    const store = data as unknown as StoreRow & { owner_id: string };
    const owner = one(store.owner);
    if (!owner?.email) {
      return { success: false as const, error: "This store owner has no email address." };
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

    // One live link at a time per owner.
    await supabaseAdmin
      .from("password_reset_tokens")
      .delete()
      .eq("user_id", store.owner_id)
      .is("used_at", null);

    const { error: tokenError } = await supabaseAdmin.from("password_reset_tokens").insert({
      user_id: store.owner_id,
      token_hash: tokenHash,
      redirect_type: "admin",
      store_slug: null,
      expires_at: new Date(Date.now() + LINK_VALID_DAYS * 86_400_000).toISOString(),
    });
    if (tokenError) throw tokenError;

    const mail = {
      ownerFirstName: owner.first_name,
      storeName: store.store_name,
      storeUrl: `${SITE_URL}/${store.store_slug}`,
      loginUrl: `${SITE_URL}/admin-login`,
      loginEmail: owner.email,
      setPasswordUrl: `${SITE_URL}/auth/reset-password?token=${rawToken}`,
      linkValidDays: LINK_VALID_DAYS,
    };

    await sendEmail({
      to: owner.email,
      subject: ownerWelcomeSubject(mail),
      html: ownerWelcomeHtml(mail),
      text: ownerWelcomeText(mail),
    });

    return { success: true as const, to: owner.email };
  } catch (err) {
    console.error("sendOwnerWelcomeEmail failed:", err);
    return {
      success: false as const,
      error:
        err instanceof EmailNotConfiguredError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not send the welcome email.",
    };
  }
}
