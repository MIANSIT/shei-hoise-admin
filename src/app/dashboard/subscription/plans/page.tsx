"use client";

import { useEffect, useState } from "react";
import { Modal } from "antd";
import { Plus } from "lucide-react";
import { useSheiNotification } from "@/lib/hooks/useSheiNotification";
import { getSubscriptionPlans } from "@/lib/queries/subscription/plans/getPlans";
import { createSubscriptionPlan } from "@/lib/queries/subscription/plans/createPlan";
import { updateSubscriptionPlan } from "@/lib/queries/subscription/plans/updatePlan";
import { deleteSubscriptionPlan } from "@/lib/queries/subscription/plans/deletePlan";
import { PlanFormModal } from "@/app/component/subscription/plans/PlanFormModal";
import { PlanCard } from "@/app/component/subscription/plans/PlanCard";
import { PlanComparisonPdfButton } from "@/app/component/subscription/plans/PlanComparisonPdf";
import {
  SubscriptionPlan,
  CreatePlanInput,
} from "@/lib/types/subscription.types";

import { getStoreSubscriptions } from "@/lib/queries/subscription/storeSubscriptions/getStoreSubscriptions";
import { StoreSubscription, SubscriptionStatus } from "@/lib/types/subscription.types";
import { Empty, FilterBar, HeaderActions, PageBody, SearchBox, Skeleton } from "@/app/component/ui/panel";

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
          <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                activeStores={subs.filter((s) => s.plan_id === plan.id && s.status === SubscriptionStatus.ACTIVE).length}
                onToggle={handleToggle}
                onEdit={(p) => { setEditing(p); setModalOpen(true); }}
                onDelete={setDeleteConfirm}
              />
            ))}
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
