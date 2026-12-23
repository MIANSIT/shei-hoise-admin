import { SubscriptionStatus } from "@/lib/types/subscription.types";
import { isPayLaterInvoice } from "@/lib/utils/payLater";

// Same rule as the main app (its src/lib/utils/subscriptionAccess.ts): these
// statuses keep a store open until 3 days after its period ends.
const GRACE_PERIOD_MS = 3 * 24 * 60 * 60 * 1000;
const ENTITLED: readonly string[] = [
  SubscriptionStatus.ACTIVE,
  SubscriptionStatus.TRIALING,
  SubscriptionStatus.PAST_DUE,
];

interface InvoiceWithSubscription {
  id: string;
  store_subscriptions?: {
    status: string;
    trial_ends_at?: string | null;
    current_period_end: string | null;
    metadata?: Record<string, unknown> | null;
  } | null;
}

/**
 * Whether the store is entitled to its current period without this invoice, so
 * rejecting the invoice must leave the subscription alone. False for a store
 * that is locked already, or open only because this invoice was activated on credit.
 */
export function keepsAccessWithoutInvoice(invoice: InvoiceWithSubscription): boolean {
  const sub = invoice.store_subscriptions;
  if (!sub || !ENTITLED.includes(sub.status)) return false;
  if (isPayLaterInvoice(sub.metadata, invoice.id)) return false;
  const end = sub.trial_ends_at ?? sub.current_period_end;
  return !end || new Date(end).getTime() + GRACE_PERIOD_MS >= Date.now();
}
