"use client";

import { useEffect } from "react";
import { Select } from "antd";
import { getSubscriptionPlans } from "@/lib/queries/subscription/plans/getPlans";
import { BillingCycle, SubscriptionPlan } from "@/lib/types/subscription.types";
import { calcCycleAmount } from "@/lib/utils/billingCycle";
import { money } from "@/app/component/ui/panel";
import { useState } from "react";

export interface PlanAssignmentValue {
  plan: SubscriptionPlan | null;
  billing_cycle: BillingCycle;
}

export const NO_PLAN: PlanAssignmentValue = { plan: null, billing_cycle: BillingCycle.MONTHLY };

const CYCLES = [
  { value: BillingCycle.MONTHLY, label: "Monthly" },
  { value: BillingCycle.HALF_YEARLY, label: "6 months" },
  { value: BillingCycle.YEARLY, label: "Yearly" },
];

/** Optional "give this store a plan right away" block for the last step. */
export default function PlanAssignment({
  value,
  onChange,
}: {
  value: PlanAssignmentValue;
  onChange: (v: PlanAssignmentValue) => void;
}) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSubscriptionPlans().then((res) => {
      setPlans(res.data.filter((p) => p.is_active));
      setLoading(false);
    });
  }, []);

  const amount = value.plan ? calcCycleAmount(value.plan, value.billing_cycle) : null;

  return (
    <div className="mb-6 rounded-2xl border border-border bg-muted/40 p-4">
      <h3 className="m-0 text-sm font-bold text-foreground">Subscription plan</h3>
      <p className="m-0 mb-3 text-xs text-muted-foreground">
        Optional. Leave it empty to start the store on the free trial and assign a plan later.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold">
          Plan
          <Select
            size="large"
            allowClear
            loading={loading}
            placeholder="No plan — free trial only"
            value={value.plan?.id}
            onChange={(id) => onChange({ ...value, plan: plans.find((p) => p.id === id) ?? null })}
            options={plans.map((p) => ({ value: p.id, label: `${p.name} — ${money(p.price_monthly)}/month` }))}
          />
        </label>
        <label className="grid gap-1 text-xs font-semibold">
          Billing cycle
          <Select
            size="large"
            disabled={!value.plan}
            value={value.billing_cycle}
            onChange={(c) => onChange({ ...value, billing_cycle: c })}
            options={CYCLES}
          />
        </label>
      </div>
      {amount !== null && (
        <p className="m-0 mt-3 text-xs text-muted-foreground">
          An unpaid invoice of <b className="text-foreground">{money(amount)}</b> will be created. The plan becomes
          active when you confirm the payment.
        </p>
      )}
    </div>
  );
}
