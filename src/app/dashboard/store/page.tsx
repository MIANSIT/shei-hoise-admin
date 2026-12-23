"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Drawer, Modal, Switch } from "antd";
import { Plus } from "lucide-react";
import { viewStoreOwners } from "@/lib/queries/users/viewUser";
import { updateStore } from "@/lib/queries/onboarding/store/updateStore";
import { deleteStore } from "@/lib/queries/onboarding/store/deleteStore";
import { useSheiNotification } from "@/lib/hooks/useSheiNotification";
import { UserWithRelationsType } from "@/lib/schema/user.types";
import { StoreStatus } from "@/lib/types/enums";
import { FilterType, StoreWithTrial } from "@/lib/types/store/storeOwner.types";
import { isActiveTrial } from "@/lib/types/store/trialUtils";
import { StoreCard } from "@/app/component/store/viewStore/StoreCard";
import { TrialBadge } from "@/app/component/store/viewStore/TrialBadge";
import { StatusBadge } from "@/app/component/store/viewStore/StoreOwnerBadges";
import { getStoreSubscriptions } from "@/lib/queries/subscription/storeSubscriptions/getStoreSubscriptions";
import { StoreSubscription } from "@/lib/types/subscription.types";
import {
  Avatar, Empty, FilterBar, HeaderActions, PageBody, Pill, SearchBox, Skeleton, Stat, Stats, Tabs,
} from "@/app/component/ui/panel";

const isStoreActive = (val: unknown): boolean => val === true || val === "true";

export default function StoreOwnersPage() {
  const { success, error: notifyError } = useSheiNotification();
  const [users, setUsers] = useState<UserWithRelationsType[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [deleteTarget, setDeleteTarget] = useState<StoreWithTrial | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [subs, setSubs] = useState<StoreSubscription[]>([]);
  const [manageId, setManageId] = useState<string | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      const res = await viewStoreOwners();
      if (res.success && Array.isArray(res.data))
        setUsers(res.data as UserWithRelationsType[]);
      setLoading(false);
    };
    fetchUsers();
    getStoreSubscriptions().then((res) => setSubs(res.data));
  }, []);

  const handleStatusChange = async (storeId: string, status: StoreStatus) => {
    await updateStore({ storeId, status });
    setUsers((prev) =>
      prev.map((u) => ({
        ...u,
        stores: u.stores?.map((s) => (s.id === storeId ? { ...s, status } : s)),
      })),
    );
  };

  const handleActiveChange = async (storeId: string, isActive: boolean) => {
    await updateStore({ storeId, isActive });
    setUsers((prev) =>
      prev.map((u) => ({
        ...u,
        stores: u.stores?.map((s) =>
          s.id === storeId ? { ...s, is_active: isActive } : s,
        ),
      })),
    );
  };

  const handleDeleteStore = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteStore(deleteTarget.id);
    if (res.success) {
      setManageId(null);
      success(
        res.ownerDeleted
          ? "Store deleted along with the store admin's account"
          : "Store deleted",
      );
      setUsers((prev) =>
        res.ownerDeleted
          ? prev.filter((u) => u.id !== res.ownerId)
          : prev.map((u) => ({
              ...u,
              stores: u.stores?.filter((s) => s.id !== deleteTarget.id),
            })),
      );
    } else {
      notifyError("Failed to delete store");
    }
    setDeleting(false);
    setDeleteTarget(null);
  };

  // One row per store; owners without a store still get a row.
  const rows = users.flatMap((user) => {
    const stores = (user.stores ?? []) as StoreWithTrial[];
    return stores.length
      ? stores.map((store) => ({ user, store: store as StoreWithTrial | null }))
      : [{ user, store: null }];
  });

  const matchesFilter = (store: StoreWithTrial | null, f: FilterType) => {
    if (f === "all") return true;
    if (!store) return false;
    switch (f) {
      case "active": return isStoreActive(store.is_active);
      case "inactive": return !isStoreActive(store.is_active);
      case "pending": return store.status === StoreStatus.PENDING;
      case "approved": return store.status === StoreStatus.APPROVED;
      case "rejected": return store.status === StoreStatus.REJECTED;
      case "trial": return isActiveTrial(store.status, store.created_at);
    }
  };

  const q = search.toLowerCase();
  const searched = rows.filter(
    ({ user, store }) =>
      !q ||
      [user.first_name, user.last_name, user.email, user.phone, store?.store_name, store?.store_slug]
        .some((v) => v?.toLowerCase().includes(q)),
  );
  const filtered = searched.filter((r) => matchesFilter(r.store, filter));
  const count = (f: FilterType) => rows.filter((r) => r.store && matchesFilter(r.store, f)).length;

  // Subscriptions come newest first, so the first match is the current one.
  const subOf = (storeId: string) => subs.find((s) => s.store_id === storeId);
  const managed = rows.find((r) => r.store?.id === manageId);

  const TABS: { key: FilterType; label: string }[] = [
    { key: "all", label: "All" },
    { key: "active", label: "Online" },
    { key: "inactive", label: "Offline" },
    { key: "trial", label: "Trial" },
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved" },
    { key: "rejected", label: "Rejected" },
  ];

  return (
    <>
      <HeaderActions>
        <Link href="/dashboard/store/create-store" className="sh-btn !px-4 !py-2.5 !text-white !no-underline">
          <Plus className="h-4 w-4" /> Create store
        </Link>
      </HeaderActions>

      <PageBody>
        <Stats>
          <Stat label="Total stores" value={rows.filter((r) => r.store).length} hint={`${users.length} owners`} />
          <Stat color="blue" label="Online" value={count("active")} />
          <Stat color="amber" label="On trial" value={count("trial")} />
          <Stat color="rose" label="Pending review" value={count("pending")} />
        </Stats>

        <FilterBar>
          <SearchBox value={search} onChange={setSearch} placeholder="Search store, owner or phone" />
          <Tabs
            value={filter}
            onChange={setFilter}
            items={TABS.map((t) => ({ ...t, count: t.key === "all" ? rows.length : count(t.key) }))}
          />
        </FilterBar>

        {loading ? (
          <Skeleton />
        ) : filtered.length === 0 ? (
          <Empty>No stores match your search or filter</Empty>
        ) : (
          <div className="sh-card overflow-x-auto px-4 py-2">
            <table className="sh-table">
              <thead>
                <tr>
                  <th>Store</th><th>Owner</th><th>Plan</th><th>Ends on</th><th>Status</th><th className="text-center">Online</th><th />
                </tr>
              </thead>
              <tbody>
                {filtered.map(({ user, store }) => {
                  const sub = store ? subOf(store.id) : undefined;
                  const end = sub?.current_period_end ?? sub?.expires_at;
                  const owner = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() || "—";
                  return (
                    <tr key={store?.id ?? user.id}>
                      <td data-label="Store">
                        <div className="flex items-center gap-3 text-left">
                          <Avatar name={store?.store_name ?? owner} />
                          <div>
                            <b className="block text-[14px] text-foreground">{store?.store_name ?? "No store yet"}</b>
                            {store && <small className="text-[12px] text-violet-600 dark:text-violet-300">/{store.store_slug}</small>}
                          </div>
                        </div>
                      </td>
                      <td data-label="Owner">
                        <div className="text-[13.5px] font-semibold text-foreground">
                          {owner}
                          <small className="block text-[12px] font-normal text-muted-foreground">{user.phone ?? user.email}</small>
                        </div>
                      </td>
                      <td data-label="Plan">{sub?.subscription_plans?.name ? <Pill color="violet">{sub.subscription_plans.name}</Pill> : <span className="text-muted-foreground">—</span>}</td>
                      <td data-label="Ends on" className="whitespace-nowrap text-[13px] text-muted-foreground">{end ? new Date(end).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</td>
                      <td data-label="Status">
                        {store ? (
                          <div className="flex flex-wrap gap-1.5">
                            <StatusBadge status={store.status} />
                            <TrialBadge status={store.status} createdAt={store.created_at} />
                          </div>
                        ) : (
                          <Pill color="amber">No store</Pill>
                        )}
                      </td>
                      <td data-label="Online" className="text-center">
                        {store && (
                          <Switch
                            aria-label={`${store.store_name} online`}
                            checked={isStoreActive(store.is_active)}
                            onChange={(v) => handleActiveChange(store.id, v)}
                          />
                        )}
                      </td>
                      <td data-label="">
                        {store && (
                          <button type="button" className="sh-btn sh-btn-ghost" onClick={() => setManageId(store.id)}>
                            Manage
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </PageBody>

      <Drawer
        open={!!managed}
        onClose={() => setManageId(null)}
        title={managed?.store?.store_name}
        width="min(640px, 100vw)"
      >
        {managed?.store && (
          <div className="grid gap-4">
            <div className="sh-card p-4">
              <b className="block">{`${managed.user.first_name} ${managed.user.last_name}`}</b>
              <div className="text-sm text-muted-foreground">
                {managed.user.email} · {managed.user.phone ?? "no phone"} ·{" "}
                {managed.user.user_profiles?.[0]?.country ?? "no country"}
              </div>
              <div className="mt-2">
                <Pill color={managed.user.is_active ? "green" : "rose"}>
                  Owner account {managed.user.is_active ? "active" : "inactive"}
                </Pill>
              </div>
            </div>
            <StoreCard
              store={managed.store}
              onStatusChange={handleStatusChange}
              onActiveChange={handleActiveChange}
              onDelete={setDeleteTarget}
            />
          </div>
        )}
      </Drawer>

      {/* Delete Confirm Modal */}
      <Modal
        open={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onOk={handleDeleteStore}
        okText={deleting ? "Deleting…" : "Delete"}
        okButtonProps={{ danger: true, loading: deleting }}
        cancelText="Cancel"
        title="Delete Store"
        width={440}
      >
        <p className="text-slate-600 dark:text-slate-400 text-sm">
          Are you sure you want to delete{" "}
          <strong>{deleteTarget?.store_name}</strong>? This permanently
          removes the store, its settings, subscriptions, invoices, and
          uploaded files. If this is the owner&apos;s only store, their admin
          account and login credentials will be deleted too. This action
          cannot be undone.
        </p>
      </Modal>
    </>
  );
}
