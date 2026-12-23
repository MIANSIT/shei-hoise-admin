"use client";

import { useEffect, useState } from "react";
import { Modal, Switch } from "antd";
import { Plus, Pencil, Trash2, Star, Globe, EyeOff, Gift, Check } from "lucide-react";
import { useSheiNotification } from "@/lib/hooks/useSheiNotification";
import { getSubscriptionPlans } from "@/lib/queries/subscription/plans/getPlans";
import { createSubscriptionPlan } from "@/lib/queries/subscription/plans/createPlan";
import { updateSubscriptionPlan } from "@/lib/queries/subscription/plans/updatePlan";
import { deleteSubscriptionPlan } from "@/lib/queries/subscription/plans/deletePlan";
import { PlanFormModal } from "@/app/component/subscription/plans/PlanFormModal";
import { PlanPitchPdfButton } from "@/app/component/subscription/plans/PlanPitchPdf";
import { PlanComparisonPdfButton } from "@/app/component/subscription/plans/PlanComparisonPdf";
import {
  SubscriptionPlan,
  CreatePlanInput,
} from "@/lib/types/subscription.types";
import { effectiveHalfYearlyPrice } from "@/lib/utils/planComparison";
import { includedFeatureKeys, isCustomPriced } from "@/lib/utils/customPricing";

import { getStoreSubscriptions } from "@/lib/queries/subscription/storeSubscriptions/getStoreSubscriptions";
import { featureLabel, limitLabel } from "@/lib/constants/planFeaturePresets";
import { StoreSubscription, SubscriptionStatus } from "@/lib/types/subscription.types";
import { Empty, FilterBar, HeaderActions, PageBody, SearchBox, Skeleton, money } from "@/app/component/ui/panel";

export default function SubscriptionPlansPage() {
  const { success, error: notifyError } = useSheiNotification();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [subs, setSubs] = useState<StoreSubscription[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPlans = async () => {
    setLoading(true);
    const res = await getSubscriptionPlans();
    if (res.success) setPlans(res.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchPlans();
    getStoreSubscriptions().then((res) => setSubs(res.data));
  }, []);

  const handleSave = async (input: CreatePlanInput, id?: string) => {
    if (id) {
      const res = await updateSubscriptionPlan(id, input);
      if (res.success) {
        success("Plan updated successfully");
        setPlans((prev) =>
          prev.map((p) => (p.id === id ? { ...p, ...input } : p))
        );
        setModalOpen(false);
        setEditing(null);
      } else {
        notifyError("Failed to update plan");
      }
    } else {
      const res = await createSubscriptionPlan(input);
      if (res.success) {
        success("Plan created successfully");
        await fetchPlans();
        setModalOpen(false);
      } else {
        notifyError("Failed to create plan");
      }
    }
  };

  const handleToggle = async (
    plan: SubscriptionPlan,
    key: "is_active" | "is_featured" | "is_public" | "is_default_trial_plan"
  ) => {
    const val = !plan[key];
    const res = await updateSubscriptionPlan(plan.id, { [key]: val });
    if (res.success) {
      if (key === "is_default_trial_plan" && val) {
        // Clearing others happens server-side; mirror it in local state.
        setPlans((prev) =>
          prev.map((p) =>
            p.id === plan.id
              ? { ...p, is_default_trial_plan: true }
              : { ...p, is_default_trial_plan: false }
          )
        );
      } else {
        setPlans((prev) =>
          prev.map((p) => (p.id === plan.id ? { ...p, [key]: val } : p))
        );
      }
    } else {
      notifyError("Failed to update plan");
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    const res = await deleteSubscriptionPlan(deleteConfirm);
    if (res.success) {
      success("Plan deleted");
      setPlans((prev) => prev.filter((p) => p.id !== deleteConfirm));
    } else {
      notifyError("Failed to delete plan");
    }
    setDeleting(false);
    setDeleteConfirm(null);
  };

  const filtered = plans.filter((p) => {
    const q = search.toLowerCase();
    return (
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <HeaderActions>
        <PlanComparisonPdfButton plans={plans} />
        <button onClick={() => { setEditing(null); setModalOpen(true); }} className="sh-btn !px-4 !py-2.5">
          <Plus className="h-4 w-4" /> New plan
        </button>
      </HeaderActions>

      <PageBody>
        <FilterBar>
          <SearchBox value={search} onChange={setSearch} placeholder="Search plans by name or slug" />
          <span className="text-sm text-muted-foreground">
            {plans.length} plans · {plans.filter((p) => p.is_active).length} active ·{" "}
            {plans.filter((p) => p.is_public).length} public
          </span>
        </FilterBar>

        {loading ? (
          <Skeleton rows={3} />
        ) : filtered.length === 0 ? (
          <Empty>
            <b>{search ? "No plans match your search" : "No subscription plans yet"}</b>
            {!search && <p className="m-0 mt-1 text-sm">Click “New plan” to create one</p>}
          </Empty>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-[18px] md:grid-cols-2 2xl:grid-cols-3">
            {filtered.map((plan) => {
              const best = plan.is_featured;
              const stores = subs.filter((s) => s.plan_id === plan.id && s.status === SubscriptionStatus.ACTIVE).length;
              const soft = best ? "text-white/75" : "text-muted-foreground";
              return (
                <article
                  key={plan.id}
                  className={`flex flex-col gap-2 p-6 ${
                    best
                      ? "rounded-3xl bg-[radial-gradient(circle_at_100%_0,#ec489988,transparent_45%),linear-gradient(160deg,#2a2168,#5b49d6)] text-white shadow-[0_18px_40px_#4c3bd655]"
                      : "sh-card"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className={`m-0 mr-auto text-base font-bold ${best ? "text-white" : "text-foreground"}`}>{plan.name}</h3>
                    {best && <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-violet-700">Featured</span>}
                    {plan.is_default_trial_plan && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">Default trial</span>}
                    {!plan.is_public && <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">Private</span>}
                  </div>
                  <strong className="text-[34px] leading-tight">
                    {isCustomPriced(plan) ? "Custom price" : (
                      <>
                        {money(plan.price_monthly)}
                        <small className="text-[13px] font-normal opacity-70">/month</small>
                      </>
                    )}
                  </strong>
                  <div className={`text-[13px] ${soft}`}>
                    {isCustomPriced(plan)
                      ? "Set for each store when you assign the plan"
                      : `${money(effectiveHalfYearlyPrice(plan))} / 6 months · ${money(plan.price_yearly)} / year`}
                  </div>
                  <div className={`text-[13px] ${soft}`}>
                    {stores} active store{stores === 1 ? "" : "s"}
                    {plan.trial_days > 0 && ` · ${plan.trial_days}-day trial`} · /{plan.slug}
                  </div>
                  {plan.description && <p className={`m-0 text-[13px] ${soft}`}>{plan.description}</p>}

                  <ul className="m-0 flex-1 list-none p-0 py-2 text-[13px]">
                    {Object.entries(plan.limits).map(([k, v]) => (
                      <li key={k} className="flex justify-between gap-3 py-0.5">
                        <span className={soft}>{limitLabel(k)}</span>
                        <b>{v === -1 ? "Unlimited" : String(v)}</b>
                      </li>
                    ))}
                    {includedFeatureKeys(plan).map((k) => (
                      <li key={k} className="flex items-center gap-2 py-0.5">
                        <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={3} />
                        {featureLabel(k)}
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-2 text-foreground">
                    <label className="mr-auto flex items-center gap-2 text-xs font-semibold">
                      <Switch size="small" checked={plan.is_active} onChange={() => handleToggle(plan, "is_active")} />
                      {plan.is_active ? "Active" : "Inactive"}
                    </label>
                    {([
                      { key: "is_featured", Icon: Star, title: plan.is_featured ? "Remove featured" : "Mark as featured" },
                      { key: "is_public", Icon: plan.is_public ? Globe : EyeOff, title: plan.is_public ? "Make private" : "Make public" },
                      { key: "is_default_trial_plan", Icon: Gift, title: "Set as default trial plan (unsets it on all other plans)" },
                    ] as const).map(({ key, Icon, title }) => (
                      <button
                        key={key}
                        title={title}
                        aria-label={title}
                        aria-pressed={plan[key]}
                        onClick={() => handleToggle(plan, key)}
                        className={`rounded-lg p-1.5 ${plan[key] ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300" : "text-muted-foreground hover:bg-muted"}`}
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    ))}
                    <div className="flex w-full flex-wrap justify-end gap-1.5">
                      <PlanPitchPdfButton plan={plan} />
                      <button onClick={() => { setEditing(plan); setModalOpen(true); }} className="sh-btn sh-btn-ghost">
                        <Pencil className="h-3 w-3" /> Edit plan
                      </button>
                      <button onClick={() => setDeleteConfirm(plan.id)} className="sh-btn sh-btn-danger">
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </PageBody>

      {/* Create / Edit Modal */}
      <PlanFormModal
        open={modalOpen}
        plan={editing}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        onSave={handleSave}
      />

      {/* Delete Confirm Modal */}
      <Modal
        open={!!deleteConfirm}
        onCancel={() => setDeleteConfirm(null)}
        onOk={handleDelete}
        okText={deleting ? "Deleting…" : "Delete"}
        okButtonProps={{ danger: true, loading: deleting }}
        cancelText="Cancel"
        title="Delete Subscription Plan"
        width={400}
      >
        <p className="text-slate-600 dark:text-slate-400 text-sm">
          Are you sure you want to delete this plan? This action cannot be undone.
          Stores with an active subscription to this plan will be affected.
        </p>
      </Modal>
    </>
  );
}
