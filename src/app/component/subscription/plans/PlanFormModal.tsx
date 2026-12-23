"use client";

import { useEffect, useState } from "react";
import { Modal, Switch } from "antd";
import { Plus, X } from "lucide-react";
import { SubscriptionPlan, CreatePlanInput } from "@/lib/types/subscription.types";
import {
  PRESET_FEATURES, PRESET_LIMITS, FEATURE_GROUPS, CORE_LIMIT_KEYS, limitLabel,
} from "@/lib/constants/planFeaturePresets";
import { CUSTOM_PRICING_FEATURE, isCustomPriced } from "@/lib/utils/customPricing";

interface PlanFormModalProps {
  open: boolean;
  plan?: SubscriptionPlan | null;
  onClose: () => void;
  onSave: (input: CreatePlanInput, id?: string) => Promise<void>;
}

type FeatureItem = { key: string; enabled: boolean };
type LimitItem = { key: string; value: number };

const BRANCH_DEFAULT_MAX = 2;
const BRAND_DEFAULT_MAX = 10;

const DEFAULT_FORM: CreatePlanInput = {
  name: "",
  slug: "",
  description: "",
  price_monthly: 0,
  price_half_yearly: null,
  price_yearly: 0,
  currency: "BDT",
  trial_days: 0,
  is_active: true,
  is_featured: false,
  is_public: true,
  is_default_trial_plan: false,
  sort_order: 0,
  features: {},
  limits: {},
};

function toFeatureItems(obj: Record<string, unknown>): FeatureItem[] {
  // The pricing flag has its own switch in the form, so it isn't listed as a feature.
  return Object.entries(obj)
    .filter(([key]) => key !== CUSTOM_PRICING_FEATURE)
    .map(([key, v]) => ({ key, enabled: !!v }));
}
function toLimitItems(obj: Record<string, unknown>): LimitItem[] {
  return Object.entries(obj).map(([key, v]) => ({ key, value: Number(v) }));
}

export function PlanFormModal({ open, plan, onClose, onSave }: PlanFormModalProps) {
  const [form, setForm] = useState<CreatePlanInput>(DEFAULT_FORM);
  const [featureItems, setFeatureItems] = useState<FeatureItem[]>([]);
  const [limitItems, setLimitItems] = useState<LimitItem[]>([]);
  const [customPriced, setCustomPriced] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (plan) {
      setForm({
        name: plan.name,
        slug: plan.slug,
        description: plan.description ?? "",
        price_monthly: plan.price_monthly,
        price_half_yearly: plan.price_half_yearly ?? null,
        price_yearly: plan.price_yearly,
        currency: plan.currency,
        trial_days: plan.trial_days,
        is_active: plan.is_active,
        is_featured: plan.is_featured,
        is_public: plan.is_public,
        is_default_trial_plan: plan.is_default_trial_plan,
        sort_order: plan.sort_order,
        features: plan.features,
        limits: plan.limits,
      });
      setCustomPriced(isCustomPriced(plan));
      setFeatureItems(toFeatureItems(plan.features));
      setLimitItems(toLimitItems(plan.limits));
    } else {
      setForm(DEFAULT_FORM);
      setCustomPriced(false);
      setFeatureItems([]);
      setLimitItems([]);
    }
  }, [plan, open]);

  const set = <K extends keyof CreatePlanInput>(key: K, value: CreatePlanInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  /* ── Features helpers ── */
  const addFeature = (key: string) => {
    if (!key.trim() || featureItems.some((f) => f.key === key)) return;
    setFeatureItems((prev) => [...prev, { key: key.trim(), enabled: true }]);
  };
  const removeFeature = (key: string) =>
    setFeatureItems((prev) => prev.filter((f) => f.key !== key));
  const toggleFeature = (key: string, enabled: boolean) =>
    setFeatureItems((prev) => prev.map((f) => (f.key === key ? { ...f, enabled } : f)));
  const updateFeatureKey = (oldKey: string, newKey: string) =>
    setFeatureItems((prev) =>
      prev.map((f) => (f.key === oldKey ? { ...f, key: newKey } : f))
    );

  /* ── Limits helpers ── */
  const addLimit = (key: string) => {
    if (!key.trim() || limitItems.some((l) => l.key === key)) return;
    setLimitItems((prev) => [...prev, { key: key.trim(), value: 100 }]);
  };
  const removeLimit = (key: string) =>
    setLimitItems((prev) => prev.filter((l) => l.key !== key));
  const updateLimitValue = (key: string, value: number) =>
    setLimitItems((prev) => prev.map((l) => (l.key === key ? { ...l, value } : l)));
  const updateLimitKey = (oldKey: string, newKey: string) =>
    setLimitItems((prev) =>
      prev.map((l) => (l.key === oldKey ? { ...l, key: newKey } : l))
    );

  /** Core limit field: empty removes the key, otherwise saves the number (-1 = unlimited). */
  const setCoreLimit = (key: string, raw: string) => {
    if (raw === "") {
      setLimitItems((prev) => prev.filter((l) => l.key !== key));
      return;
    }
    const value = Math.max(-1, Math.trunc(Number(raw)));
    if (Number.isNaN(value)) return;
    setLimitItems((prev) =>
      prev.some((l) => l.key === key)
        ? prev.map((l) => (l.key === key ? { ...l, value } : l))
        : [...prev, { key, value }]
    );
  };

  /* ── Branches ── */
  const branchesOn = !!featureItems.find((f) => f.key === "multi_branch")?.enabled;
  const branchLimit = limitItems.find((l) => l.key === "max_branches");
  const maxBranches = branchLimit?.value ?? BRANCH_DEFAULT_MAX;
  const setBranchesOn = (enabled: boolean) => {
    setFeatureItems((prev) =>
      prev.some((f) => f.key === "multi_branch")
        ? prev.map((f) => (f.key === "multi_branch" ? { ...f, enabled } : f))
        : [...prev, { key: "multi_branch", enabled }]
    );
    if (enabled && !branchLimit) {
      setLimitItems((prev) => [...prev, { key: "max_branches", value: BRANCH_DEFAULT_MAX }]);
    }
  };
  const setMaxBranches = (value: number) => {
    if (branchLimit) {
      updateLimitValue("max_branches", value);
    } else {
      setLimitItems((prev) => [...prev, { key: "max_branches", value }]);
    }
  };

  /* ── Brands ── */
  const brandsOn = !!featureItems.find((f) => f.key === "brands")?.enabled;
  const brandLimit = limitItems.find((l) => l.key === "max_brands");
  const maxBrands = brandLimit?.value ?? BRAND_DEFAULT_MAX;
  const setBrandsOn = (enabled: boolean) => {
    setFeatureItems((prev) =>
      prev.some((f) => f.key === "brands")
        ? prev.map((f) => (f.key === "brands" ? { ...f, enabled } : f))
        : [...prev, { key: "brands", enabled }]
    );
    if (enabled && !brandLimit) {
      setLimitItems((prev) => [...prev, { key: "max_brands", value: BRAND_DEFAULT_MAX }]);
    }
  };
  const setMaxBrands = (value: number) => {
    if (brandLimit) {
      updateLimitValue("max_brands", value);
    } else {
      setLimitItems((prev) => [...prev, { key: "max_brands", value }]);
    }
  };

  /* ── Submit ── */
  const handleSubmit = async () => {
    const featuresObj = {
      ...Object.fromEntries(featureItems.map((f) => [f.key, f.enabled])),
      ...(customPriced ? { [CUSTOM_PRICING_FEATURE]: true } : {}),
    };
    const limitsObj = Object.fromEntries(limitItems.map((l) => [l.key, l.value]));
    setSaving(true);
    // The half-yearly column doesn't accept null; 0 means "Monthly × 6".
    const prices = customPriced
      ? { price_monthly: 0, price_half_yearly: 0, price_yearly: 0 }
      : { price_half_yearly: form.price_half_yearly ?? 0 };
    await onSave({ ...form, ...prices, features: featuresObj, limits: limitsObj }, plan?.id);
    setSaving(false);
  };

  const inputCls =
    "w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/4 text-slate-900 dark:text-slate-100 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40 transition";
  const labelCls =
    "block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide";
  const sectionCls =
    "rounded-xl border border-slate-200 dark:border-white/8 bg-slate-50 dark:bg-white/[0.02] p-4";

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      okText={saving ? "Saving…" : plan ? "Save Changes" : "Create Plan"}
      cancelText="Cancel"
      confirmLoading={saving}
      title={
        <span className="text-base font-bold text-slate-900 dark:text-slate-100">
          {plan ? "Edit Subscription Plan" : "New Subscription Plan"}
        </span>
      }
      width={640}
      styles={{ body: { padding: "8px 0" } }}
      destroyOnHidden
    >
      <div className="flex flex-col gap-4 py-2 max-h-[75vh] overflow-y-auto pr-1">

        {/* Name & Slug */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Plan Name *</label>
            <input
              className={inputCls}
              placeholder="e.g. Pro"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Slug *</label>
            <input
              className={inputCls}
              placeholder="e.g. pro"
              value={form.slug}
              onChange={(e) =>
                set("slug", e.target.value.toLowerCase().replace(/\s+/g, "-"))
              }
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className={labelCls}>Description</label>
          <textarea
            className={inputCls}
            rows={2}
            placeholder="Short description of this plan"
            value={form.description ?? ""}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>

        {/* Pricing */}
        <div className={sectionCls + " flex items-center justify-between gap-4"}>
          <div>
            <p className={labelCls + " mb-0"}>Price set per store</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Customers see &quot;Custom price&quot; and a contact button. You enter each store&apos;s monthly
              and yearly price when you assign the plan.
            </p>
          </div>
          <Switch
            size="small"
            aria-label="Price set per store"
            checked={customPriced}
            onChange={setCustomPriced}
            style={customPriced ? { backgroundColor: "#10b981" } : {}}
          />
        </div>
        {!customPriced && (<>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Monthly Price (৳)</label>
            <input
              type="number"
              min={0}
              className={inputCls}
              value={form.price_monthly}
              onChange={(e) => set("price_monthly", parseFloat(e.target.value) || 0)}
            />
          </div>
          <div>
            <label className={labelCls}>Half Yearly Price (৳)</label>
            <input
              type="number"
              min={0}
              placeholder={`Default: ${(form.price_monthly * 6).toLocaleString()}`}
              className={inputCls}
              value={form.price_half_yearly ?? ""}
              onChange={(e) =>
                set("price_half_yearly", e.target.value === "" ? null : parseFloat(e.target.value) || 0)
              }
            />
          </div>
          <div>
            <label className={labelCls}>Yearly Price (৳)</label>
            <input
              type="number"
              min={0}
              className={inputCls}
              value={form.price_yearly}
              onChange={(e) => set("price_yearly", parseFloat(e.target.value) || 0)}
            />
          </div>
          <div>
            <label className={labelCls}>Currency</label>
            <input
              className={inputCls}
              placeholder="BDT"
              maxLength={3}
              value={form.currency ?? "BDT"}
              onChange={(e) => set("currency", e.target.value.toUpperCase())}
            />
          </div>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 -mt-2">
          Leave Half Yearly Price blank to default to Monthly × 6. A custom-length subscription
          (e.g. 2 or 4 months) is priced per-store when assigning it — it isn&apos;t listed here.
        </p>
        </>)}

        {/* Trial & Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Trial Days</label>
            <input
              type="number"
              min={0}
              className={inputCls}
              value={form.trial_days ?? 0}
              onChange={(e) => set("trial_days", parseInt(e.target.value) || 0)}
            />
          </div>
          <div>
            <label className={labelCls}>Sort Order</label>
            <input
              type="number"
              min={0}
              className={inputCls}
              value={form.sort_order ?? 0}
              onChange={(e) => set("sort_order", parseInt(e.target.value) || 0)}
            />
          </div>
        </div>

        {/* Plan flags */}
        <div className="flex flex-wrap gap-5">
          {(
            [
              ["is_active", "Active"],
              ["is_featured", "Featured"],
              ["is_public", "Public"],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center gap-2 cursor-pointer select-none text-sm text-slate-700 dark:text-slate-300"
            >
              <input
                type="checkbox"
                className="w-4 h-4 rounded accent-violet-600"
                checked={!!form[key]}
                onChange={(e) => set(key, e.target.checked)}
              />
              {label}
            </label>
          ))}
          <label
            className="flex items-center gap-2 cursor-pointer select-none text-sm text-slate-700 dark:text-slate-300"
            title="Only one plan can be the default trial plan at a time. Enabling this will disable it on every other plan."
          >
            <input
              type="checkbox"
              className="w-4 h-4 rounded accent-violet-600"
              checked={!!form.is_default_trial_plan}
              onChange={(e) => set("is_default_trial_plan", e.target.checked)}
            />
            Default trial plan (auto-assigned to new stores at signup)
          </label>
        </div>


        {/* ── BRANCHES ── */}
        <div className={sectionCls}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className={labelCls + " mb-0"}>Multiple branches</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Lets the store run several outlets with separate stock, orders, cash and reports.
              </p>
            </div>
            <Switch
              size="small"
              checked={branchesOn}
              onChange={setBranchesOn}
              style={branchesOn ? { backgroundColor: "#10b981" } : {}}
            />
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className={labelCls + " mb-0"}>Max branches</span>
            {maxBranches === -1 ? (
              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 w-20 text-center">
                ∞ Unlimited
              </span>
            ) : (
              <input
                type="number"
                min={1}
                disabled={!branchesOn}
                className="w-20 px-2 py-1 text-sm text-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/4 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/40 disabled:opacity-50"
                value={maxBranches}
                onChange={(e) => setMaxBranches(Math.max(1, parseInt(e.target.value) || 1))}
              />
            )}
            <label className="flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer select-none">
              <input
                type="checkbox"
                disabled={!branchesOn}
                className="w-3.5 h-3.5 accent-emerald-600"
                checked={maxBranches === -1}
                onChange={(e) => setMaxBranches(e.target.checked ? -1 : BRANCH_DEFAULT_MAX)}
              />
              Unlimited
            </label>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3">
            Recommended with branches: enable Staff Accounts and Max Staff so each branch can have its own manager or cashier.
          </p>
        </div>

        {/* ── BRANDS ── */}
        <div className={sectionCls}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className={labelCls + " mb-0"}>Brands</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Lets the store create brands and assign them to products.
              </p>
            </div>
            <Switch
              size="small"
              checked={brandsOn}
              onChange={setBrandsOn}
              style={brandsOn ? { backgroundColor: "#10b981" } : {}}
            />
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className={labelCls + " mb-0"}>Max brands</span>
            {maxBrands === -1 ? (
              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 w-20 text-center">
                ∞ Unlimited
              </span>
            ) : (
              <input
                type="number"
                min={1}
                disabled={!brandsOn}
                className="w-20 px-2 py-1 text-sm text-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/4 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/40 disabled:opacity-50"
                value={maxBrands}
                onChange={(e) => setMaxBrands(Math.max(1, parseInt(e.target.value) || 1))}
              />
            )}
            <label className="flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer select-none">
              <input
                type="checkbox"
                disabled={!brandsOn}
                className="w-3.5 h-3.5 accent-emerald-600"
                checked={maxBrands === -1}
                onChange={(e) => setMaxBrands(e.target.checked ? -1 : BRAND_DEFAULT_MAX)}
              />
              Unlimited
            </label>
          </div>
        </div>

        {/* ── FEATURES ── */}
        <div className={sectionCls}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className={labelCls + " mb-0"}>Features</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Toggle each feature on or off for this plan
              </p>
            </div>
            <button
              type="button"
              onClick={() => addFeature(`feature_${featureItems.length + 1}`)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 text-xs font-semibold hover:bg-violet-100 transition"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>

          {/* Quick-add preset chips */}
          <div className="flex flex-col gap-2.5 mb-3">
            {FEATURE_GROUPS.map((group) => {
              const chips = PRESET_FEATURES.filter(
                (p) => p.group === group && !featureItems.some((f) => f.key === p.key)
              );
              if (chips.length === 0) return null;
              return (
                <div key={group}>
                  <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {group}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {chips.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        title={`${p.key} — ${p.desc}`}
                        onClick={() => addFeature(p.key)}
                        className="px-2.5 py-0.5 rounded-full border border-dashed border-violet-300 dark:border-violet-500/40 text-violet-600 dark:text-violet-400 text-[11px] font-medium hover:bg-violet-50 dark:hover:bg-violet-500/10 transition"
                      >
                        + {p.label}
                        <span className="ml-1 font-mono text-[9px] opacity-60">{p.key}</span>
                        {p.labelOnly && <span className="ml-1 text-amber-600">· label only</span>}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {featureItems.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-3">
              No features added yet. Use the chips above or click Add.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {featureItems.map((f) => {
                const preset = PRESET_FEATURES.find((p) => p.key === f.key);
                return (
                  <div
                    key={f.key}
                    className="flex items-center gap-3 bg-white dark:bg-white/4 border border-slate-200 dark:border-white/8 rounded-lg px-3 py-2"
                  >
                    {/* Feature name */}
                    <div className="flex-1 min-w-0">
                      {preset ? (
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {preset.label}
                          <span className="ml-1.5 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            ({f.key})
                          </span>
                          {preset.labelOnly ? (
                            <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-px text-[10px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                              label only, no effect in the app
                            </span>
                          ) : (
                            <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                              {preset.desc}
                            </span>
                          )}
                        </span>
                      ) : (
                        <input
                          className="w-full text-sm bg-transparent text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none"
                          value={f.key}
                          onChange={(e) => updateFeatureKey(f.key, e.target.value)}
                          placeholder="feature_key"
                        />
                      )}
                    </div>

                    {/* Toggle */}
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-semibold ${
                          f.enabled
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {f.enabled ? "Enabled" : "Disabled"}
                      </span>
                      <Switch
                        size="small"
                        checked={f.enabled}
                        onChange={(v) => toggleFeature(f.key, v)}
                        style={f.enabled ? { backgroundColor: "#10b981" } : {}}
                      />
                    </div>

                    {/* Remove */}
                    <button
                      type="button"
                      onClick={() => removeFeature(f.key)}
                      className="text-slate-300 dark:text-slate-600 hover:text-red-500 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── CORE LIMITS ── */}
        <div className={sectionCls}>
          <p className={labelCls + " mb-0"}>Plan limits</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
            Use -1 for unlimited. Leave a field empty to not save that limit.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {CORE_LIMIT_KEYS.map((key) => {
              const cur = limitItems.find((l) => l.key === key);
              return (
                <div key={key}>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    {limitLabel(key)}
                  </label>
                  <input
                    type="number"
                    min={-1}
                    className={inputCls}
                    placeholder="not set"
                    value={cur ? cur.value : ""}
                    onChange={(e) => setCoreLimit(key, e.target.value)}
                  />
                  {key === "max_images_per_product" && (
                    <p className="mt-1 text-[10px] text-amber-600 dark:text-amber-400">
                      The app never keeps more than 5 photos per product, so a value above 5 has no effect.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── LIMITS ── */}
        <div className={sectionCls}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className={labelCls + " mb-0"}>Limits</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Extra custom limits (the standard ones are above). Check &quot;Unlimited&quot; to remove a cap.
              </p>
            </div>
            <button
              type="button"
              onClick={() => addLimit(`limit_${limitItems.length + 1}`)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 text-xs font-semibold hover:bg-violet-100 transition"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>

          {/* Quick-add preset chips */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            {PRESET_LIMITS.filter((p) => !CORE_LIMIT_KEYS.includes(p.key) && !limitItems.some((l) => l.key === p.key)).map(
              (p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => addLimit(p.key)}
                  className="px-2.5 py-0.5 rounded-full border border-dashed border-orange-300 dark:border-orange-500/40 text-orange-600 dark:text-orange-400 text-[11px] font-medium hover:bg-orange-50 dark:hover:bg-orange-500/10 transition"
                >
                  + {p.label}
                </button>
              )
            )}
          </div>

          {limitItems.filter((l) => !CORE_LIMIT_KEYS.includes(l.key)).length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-3">
              No limits added yet. Use the chips above or click Add.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {limitItems.filter((l) => !CORE_LIMIT_KEYS.includes(l.key)).map((l) => {
                const preset = PRESET_LIMITS.find((p) => p.key === l.key);
                const isUnlimited = l.value === -1;
                return (
                  <div
                    key={l.key}
                    className="flex items-center gap-3 bg-white dark:bg-white/4 border border-slate-200 dark:border-white/8 rounded-lg px-3 py-2"
                  >
                    {/* Limit name */}
                    <div className="flex-1 min-w-0">
                      {preset ? (
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {preset.label}
                          <span className="ml-1.5 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            ({l.key})
                          </span>
                        </span>
                      ) : (
                        <input
                          className="w-full text-sm bg-transparent text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none"
                          value={l.key}
                          onChange={(e) => updateLimitKey(l.key, e.target.value)}
                          placeholder="limit_key"
                        />
                      )}
                    </div>

                    {/* Value or unlimited */}
                    <div className="flex items-center gap-2 shrink-0">
                      {isUnlimited ? (
                        <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 w-20 text-center">
                          ∞ Unlimited
                        </span>
                      ) : (
                        <input
                          type="number"
                          min={1}
                          className="w-20 px-2 py-1 text-sm text-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/4 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                          value={l.value}
                          onChange={(e) =>
                            updateLimitValue(l.key, parseInt(e.target.value) || 1)
                          }
                        />
                      )}

                      {/* Unlimited toggle */}
                      <label className="flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          className="w-3.5 h-3.5 accent-emerald-600"
                          checked={isUnlimited}
                          onChange={(e) =>
                            updateLimitValue(l.key, e.target.checked ? -1 : 100)
                          }
                        />
                        Unlimited
                      </label>
                    </div>

                    {/* Remove */}
                    <button
                      type="button"
                      onClick={() => removeLimit(l.key)}
                      className="text-slate-300 dark:text-slate-600 hover:text-red-500 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </Modal>
  );
}
