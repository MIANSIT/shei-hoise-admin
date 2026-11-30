// A store can be activated before its invoice is paid. The invoice stays unpaid
// (so it keeps showing as due) and its id is remembered in the subscription's
// `metadata` jsonb column. Marking that invoice paid later must keep the period
// the store has already been using instead of stacking a second one after it.

const KEY = "pay_later_invoice_id";

export function isPayLaterInvoice(
  metadata: Record<string, unknown> | null | undefined,
  invoiceId: string
): boolean {
  return metadata?.[KEY] === invoiceId;
}

export function withPayLaterInvoice(
  metadata: Record<string, unknown> | null | undefined,
  invoiceId: string
): Record<string, unknown> {
  return { ...(metadata ?? {}), [KEY]: invoiceId };
}

export function withoutPayLaterInvoice(
  metadata: Record<string, unknown> | null | undefined
): Record<string, unknown> {
  const rest = { ...(metadata ?? {}) };
  delete rest[KEY];
  return rest;
}
