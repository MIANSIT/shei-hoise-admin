import { BillingCycle, SubscriptionPlan } from "@/lib/types/subscription.types";
import { calcCycleAmount } from "@/lib/utils/billingCycle";

// A plan like Enterprise has no list price: customers contact us and the price
// is agreed store by store. The plan carries a flag in its `features` jsonb, and
// each store's agreed prices live in the subscription's `metadata` jsonb, so no
// schema change is needed. The main app reads the same flag to show "Custom
// price" and to refuse self-service sign-up, so keep the key in sync.
export const CUSTOM_PRICING_FEATURE = "custom_pricing";

const MONTHLY_KEY = "agreed_price_monthly";
const YEARLY_KEY = "agreed_price_yearly";

type PlanFlags = { features?: Record<string, unknown> | null };
type Metadata = Record<string, unknown> | null | undefined;

/** null means that price was not agreed. 0 is a real price (a free deal). */
export interface AgreedPrice {
  monthly: number | null;
  yearly: number | null;
}

export const NO_AGREED_PRICE: AgreedPrice = { monthly: null, yearly: null };

export function isCustomPriced(plan: PlanFlags | null | undefined): boolean {
  return plan?.features?.[CUSTOM_PRICING_FEATURE] === true;
}

/** The features a plan includes, without the internal pricing flag. */
export function includedFeatureKeys(plan: { features: Record<string, unknown> }): string[] {
  return Object.entries(plan.features)
    .filter(([key, value]) => !!value && key !== CUSTOM_PRICING_FEATURE)
    .map(([key]) => key);
}

function readPrice(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

export function getAgreedPrice(metadata: Metadata): AgreedPrice {
  return { monthly: readPrice(metadata?.[MONTHLY_KEY]), yearly: readPrice(metadata?.[YEARLY_KEY]) };
}

export function withAgreedPrice(metadata: Metadata, price: AgreedPrice): Record<string, unknown> {
  return { ...(metadata ?? {}), [MONTHLY_KEY]: price.monthly, [YEARLY_KEY]: price.yearly };
}

/**
 * What one billing cycle costs a store. Yearly needs its own agreed price; six
 * months and custom lengths are the agreed monthly price times the months.
 * @returns null when the plan is priced per store and that price isn't agreed yet
 */
export function storeCycleAmount(
  plan: Pick<SubscriptionPlan, "price_monthly" | "price_half_yearly" | "price_yearly"> & PlanFlags,
  price: AgreedPrice,
  cycle: BillingCycle,
  customMonths?: number,
): number | null {
  if (!isCustomPriced(plan)) return calcCycleAmount(plan, cycle, customMonths);
  if (cycle === BillingCycle.YEARLY) return price.yearly;
  if (price.monthly === null) return null;
  return calcCycleAmount(
    { price_monthly: price.monthly, price_half_yearly: null, price_yearly: 0 },
    cycle,
    customMonths,
  );
}

export function planOptionLabel(plan: SubscriptionPlan): string {
  return isCustomPriced(plan)
    ? `${plan.name} — price set per store`
    : `${plan.name} — ৳${plan.price_monthly.toLocaleString()}/mo`;
}

export function missingPriceMessage(cycle: BillingCycle): string {
  return cycle === BillingCycle.YEARLY
    ? "Enter the yearly price agreed with this store."
    : "Enter the monthly price agreed with this store.";
}
