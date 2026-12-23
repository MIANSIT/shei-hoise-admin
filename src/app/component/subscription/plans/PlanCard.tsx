"use client";

import { useState } from "react";
import { Switch } from "antd";
import { Check, ChevronDown, EyeOff, Gift, Globe, Pencil, Star, Trash2 } from "lucide-react";
import { SubscriptionPlan } from "@/lib/types/subscription.types";
import { featureLabel, limitLabel } from "@/lib/constants/planFeaturePresets";
import { effectiveHalfYearlyPrice } from "@/lib/utils/planComparison";
import { includedFeatureKeys, isCustomPriced } from "@/lib/utils/customPricing";
import { PlanPitchPdfButton } from "@/app/component/subscription/plans/PlanPitchPdf";
import { Pill, money } from "@/app/component/ui/panel";

export type PlanFlag = "is_active" | "is_featured" | "is_public" | "is_default_trial_plan";

// The numbers owners ask about first; everything else sits behind "Show all".
const KEY_LIMITS = ["max_products", "max_orders_per_month", "max_staff", "max_branches"];
const PREVIEW_FEATURES = 6;

const limitValue = (v: unknown) => (Number(v) === -1 ? "Unlimited" : Number(v).toLocaleString("en-US"));

export function PlanCard({
  plan,
  activeStores,
  onToggle,
  onEdit,
  onDelete,
}: {
  plan: SubscriptionPlan;
  activeStores: number;
  onToggle: (plan: SubscriptionPlan, key: PlanFlag) => void;
  onEdit: (plan: SubscriptionPlan) => void;
  onDelete: (id: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);

  const custom = isCustomPriced(plan);
  const features = includedFeatureKeys(plan);
  const limits = Object.entries(plan.limits);
  const keyLimits = [
    ...KEY_LIMITS.map((k) => limits.find(([key]) => key === k)).filter((l): l is [string, unknown] => !!l),
  ];
  const shownLimits = showAll ? limits : keyLimits.length ? keyLimits : limits.slice(0, 4);
  const shownFeatures = showAll ? features : features.slice(0, PREVIEW_FEATURES);
  const hiddenCount = limits.length - shownLimits.length + features.length - shownFeatures.length;
  const free = !custom && plan.price_monthly === 0;
  const featured = plan.is_featured;

  const icons: { key: PlanFlag; Icon: typeof Star; title: string }[] = [
    { key: "is_featured", Icon: Star, title: plan.is_featured ? "Remove featured" : "Mark as featured" },
    { key: "is_public", Icon: plan.is_public ? Globe : EyeOff, title: plan.is_public ? "Make private" : "Make public" },
    { key: "is_default_trial_plan", Icon: Gift, title: "Set as default trial plan (unsets it on all other plans)" },
  ];

  return (
    <article
      className={`sh-card flex flex-col p-6 transition-shadow hover:shadow-lg ${
        featured ? "border-violet-400 bg-gradient-to-b from-violet-50 to-card dark:from-violet-500/10" : ""
      } ${plan.is_active ? "" : "opacity-75"}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="m-0 truncate text-lg font-bold text-foreground">{plan.name}</h3>
          <small className="text-muted-foreground">/{plan.slug.replace(/^\/+/, "")}</small>
        </div>
        <div className="flex flex-wrap justify-end gap-1.5">
          {featured && <Pill color="violet">Featured</Pill>}
          {plan.is_default_trial_plan && <Pill color="amber">Default trial</Pill>}
          {!plan.is_public && <Pill color="blue">Private</Pill>}
          {!plan.is_active && <Pill color="rose">Inactive</Pill>}
        </div>
      </header>

      <div className="mt-5">
        {custom ? (
          <>
            <div className="text-3xl font-extrabold leading-none tracking-tight text-foreground">Custom price</div>
            <div className="mt-1.5 text-[13px] text-muted-foreground">Set for each store when you assign the plan</div>
          </>
        ) : (
          <>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-extrabold leading-none tracking-tight text-foreground">
                {money(plan.price_monthly)}
              </span>
              <span className="text-sm text-muted-foreground">/month</span>
            </div>
            <div className="mt-1.5 text-[13px] text-muted-foreground">
              {free
                ? "Free"
                : `${money(effectiveHalfYearlyPrice(plan))} / 6 months · ${money(plan.price_yearly)} / year`}
            </div>
          </>
        )}
      </div>

      {plan.description && <p className="m-0 mt-3 line-clamp-2 text-[13px] text-muted-foreground">{plan.description}</p>}

      <div className="mt-4 flex gap-6 rounded-xl bg-muted px-4 py-2.5 text-[13px]">
        <span>
          <b className="text-foreground">{activeStores}</b>{" "}
          <span className="text-muted-foreground">active store{activeStores === 1 ? "" : "s"}</span>
        </span>
        {plan.trial_days > 0 && (
          <span>
            <b className="text-foreground">{plan.trial_days}</b>{" "}
            <span className="text-muted-foreground">day trial</span>
          </span>
        )}
      </div>

      {shownLimits.length > 0 && (
        <dl className="m-0 mt-4 grid grid-cols-2 gap-x-5 gap-y-2.5">
          {shownLimits.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="truncate text-[11.5px] text-muted-foreground">{limitLabel(k)}</dt>
              <dd className="m-0 text-sm font-bold text-foreground">{limitValue(v)}</dd>
            </div>
          ))}
        </dl>
      )}

      {shownFeatures.length > 0 && (
        <ul className="m-0 mt-4 flex list-none flex-wrap gap-1.5 p-0">
          {shownFeatures.map((k) => (
            <li
              key={k}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
            >
              <Check className="h-3 w-3" strokeWidth={3} />
              {featureLabel(k)}
            </li>
          ))}
        </ul>
      )}

      {(hiddenCount > 0 || showAll) && (
        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          className="mt-3 inline-flex items-center gap-1 self-start text-[13px] font-semibold text-violet-700 hover:underline dark:text-violet-300"
        >
          {showAll ? "Show less" : `Show all details (+${hiddenCount})`}
          <ChevronDown className={`h-4 w-4 transition-transform ${showAll ? "rotate-180" : ""}`} />
        </button>
      )}

      <footer className="mt-auto pt-5">
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <label className="mr-auto flex items-center gap-2 text-xs font-semibold text-foreground">
            <Switch size="small" checked={plan.is_active} onChange={() => onToggle(plan, "is_active")} />
            {plan.is_active ? "Active" : "Inactive"}
          </label>
          {icons.map(({ key, Icon, title }) => (
            <button
              key={key}
              type="button"
              title={title}
              aria-label={title}
              aria-pressed={plan[key]}
              onClick={() => onToggle(plan, key)}
              className={`rounded-lg p-1.5 ${
                plan[key]
                  ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5">
          <PlanPitchPdfButton plan={plan} />
          <button type="button" onClick={() => onEdit(plan)} className="sh-btn">
            <Pencil className="h-3 w-3" /> Edit plan
          </button>
          <button
            type="button"
            onClick={() => onDelete(plan.id)}
            title="Delete plan"
            aria-label="Delete plan"
            className="sh-btn sh-btn-danger !px-2.5"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>
    </article>
  );
}
