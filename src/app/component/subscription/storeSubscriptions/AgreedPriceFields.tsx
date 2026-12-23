"use client";

import { AgreedPrice } from "@/lib/utils/customPricing";

interface AgreedPriceFieldsProps {
  value: AgreedPrice;
  onChange: (value: AgreedPrice) => void;
}

const FIELDS = [
  { key: "monthly", label: "Monthly price (৳)" },
  { key: "yearly", label: "Yearly price (৳)" },
] as const;

/** Prices agreed with one store, for plans that have no list price (Enterprise). */
export function AgreedPriceFields({ value, onChange }: AgreedPriceFieldsProps) {
  return (
    <div className="rounded-xl border border-violet-200 dark:border-violet-500/20 bg-violet-50/60 dark:bg-violet-500/[0.06] p-4">
      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Agreed price for this store</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-3">
        Only this store pays it. Fill in one or both; leave a price blank if you didn&apos;t agree one.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {FIELDS.map(({ key, label }) => (
          <label key={key} className="block">
            <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">{label}</span>
            <input
              type="number"
              min={0}
              placeholder="Not agreed"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-slate-900 dark:text-slate-100 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40 transition"
              value={value[key] ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  [key]: e.target.value === "" ? null : Math.max(0, parseFloat(e.target.value) || 0),
                })
              }
            />
          </label>
        ))}
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
        6 months and custom lengths are billed as the monthly price × months.
      </p>
    </div>
  );
}
