"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getInvoices } from "@/lib/queries/subscription/invoices/getInvoices";
import { getStoreSubscriptions } from "@/lib/queries/subscription/storeSubscriptions/getStoreSubscriptions";
import { viewStoreOwners } from "@/lib/queries/users/viewUser";
import { getAllRequest } from "@/lib/queries/userRequest/getAllRequest";
import { UserWithRelationsType } from "@/lib/schema/user.types";
import { SubscriptionInvoice } from "@/lib/types/invoice.types";
import { StoreSubscription, SubscriptionStatus } from "@/lib/types/subscription.types";
import { StoreWithTrial } from "@/lib/types/store/storeOwner.types";
import { getTrialCountdown, isActiveTrial } from "@/lib/types/store/trialUtils";
import { Avatar, Card, PageBody, Pill, Skeleton, Stat, Stats, money } from "@/app/component/ui/panel";

const DAY_MS = 86_400_000;
const monthKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;

interface Data {
  invoices: SubscriptionInvoice[];
  subs: StoreSubscription[];
  stores: StoreWithTrial[];
  openRequests: number;
  failed: boolean;
}

export default function DashboardPage() {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    (async () => {
      const [invoices, subs, owners, requests] = await Promise.all([
        getInvoices(),
        getStoreSubscriptions(),
        viewStoreOwners(),
        getAllRequest(),
      ]);
      const users = (owners.success ? owners.data : []) as UserWithRelationsType[];
      setData({
        invoices: invoices.data,
        subs: subs.data,
        stores: users.flatMap((u) => (u.stores ?? []) as StoreWithTrial[]),
        openRequests: requests.filter((r) => !r.is_solved).length,
        failed: !invoices.success || !subs.success || !owners.success,
      });
    })();
  }, []);

  if (!data) return <PageBody><Skeleton /></PageBody>;

  const { invoices, subs, stores, openRequests, failed } = data;
  const now = new Date();

  const waiting = invoices.filter((i) => i.status === "submitted");
  const waitingTotal = waiting.reduce((s, i) => s + i.amount, 0);
  const expiring = subs.filter((s) => {
    if (s.status !== SubscriptionStatus.ACTIVE && s.status !== SubscriptionStatus.TRIALING) return false;
    const end = s.current_period_end ?? s.expires_at;
    if (!end) return false;
    const left = new Date(end).getTime() - now.getTime();
    return left >= 0 && left <= 7 * DAY_MS;
  });
  const todo = [
    { n: waiting.length, label: "payments to approve", href: "/dashboard/subscription/invoices" },
    { n: openRequests, label: "requests to answer", href: "/dashboard/user-requests" },
    { n: expiring.length, label: "subscriptions ending this week", href: "/dashboard/subscription/store-subscriptions" },
  ];
  const todoCount = todo.reduce((s, t) => s + t.n, 0);

  // Money collected per month, oldest first
  const paidByMonth = new Map<string, number>();
  for (const i of invoices) {
    if (i.status !== "paid" || !i.paid_at) continue;
    const key = monthKey(new Date(i.paid_at));
    paidByMonth.set(key, (paidByMonth.get(key) ?? 0) + i.amount);
  }
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    return {
      label: d.toLocaleDateString("en-GB", { month: "short" }),
      total: paidByMonth.get(monthKey(d)) ?? 0,
    };
  });
  const max = Math.max(1, ...months.map((m) => m.total));
  const thisMonth = months[11].total;
  const lastMonth = months[10].total;
  const change = lastMonth ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : null;

  const joined = stores.filter((s) => s.created_at && monthKey(new Date(s.created_at)) === monthKey(now)).length;
  const trials = stores.filter((s) => isActiveTrial(s.status, s.created_at));
  const trialsEnding = trials.filter((s) => {
    const c = getTrialCountdown(s.created_at);
    return c && c.phase !== "healthy" && c.phase !== "overdue";
  }).length;
  const canceled = subs.filter((s) => s.canceled_at && monthKey(new Date(s.canceled_at)) === monthKey(now)).length;

  const byPlan = new Map<string, number>();
  for (const s of subs) {
    if (s.status !== SubscriptionStatus.ACTIVE) continue;
    const name = s.subscription_plans?.name ?? "Unknown";
    byPlan.set(name, (byPlan.get(name) ?? 0) + 1);
  }
  const plans = [...byPlan].sort((a, b) => b[1] - a[1]);

  const newest = [...stores]
    .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
    .slice(0, 4);

  return (
    <PageBody>
      {failed && (
        <div className="sh-card px-5 py-3 text-sm text-rose-600">
          Some data could not be loaded, so the numbers below may be incomplete. Reload to try again.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-[radial-gradient(circle_at_90%_0,#ec4899aa,transparent_40%),linear-gradient(120deg,#2a2168,#6d5df6)] p-6 text-white">
        <div>
          <small className="opacity-85">
            {now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
          </small>
          <h2 className="m-0 text-[27px] font-bold leading-tight tracking-tight text-white">
            {todoCount === 0 ? "You're all caught up" : `${todoCount} thing${todoCount > 1 ? "s" : ""} need you today`}
          </h2>
          <p className="m-0 opacity-85">
            {waiting.length ? `Payments waiting for approval hold ${money(waitingTotal)}.` : "No payments are waiting for approval."}
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          {todo.map((t) => (
            <Link
              key={t.label}
              href={t.href}
              className="min-w-[90px] flex-1 rounded-2xl border border-white/20 bg-white/10 p-3.5 !text-white !no-underline transition hover:-translate-y-0.5 hover:bg-white/20 sm:w-40 sm:flex-none"
            >
              <strong className="block text-[28px] leading-tight">{t.n}</strong>
              <span className="block min-h-[38px] text-[12.5px]">{t.label}</span>
              <em className="text-xs font-bold not-italic">Open →</em>
            </Link>
          ))}
        </div>
      </div>

      <Stats>
        <Stat
          label="Money this month"
          value={money(thisMonth)}
          hint={change === null ? "No payments last month" : `${change >= 0 ? "▲" : "▼"} ${Math.abs(change)}% vs last month`}
        />
        <Stat color="blue" label="Active stores" value={stores.filter((s) => s.is_active).length} hint={`${joined} joined this month`} />
        <Stat color="amber" label="On free trial" value={trials.length} hint={`${trialsEnding} ending soon`} />
        <Stat color="rose" label="Cancelled this month" value={canceled} hint={canceled ? "Call them to ask why" : "Nobody left"} />
      </Stats>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-[18px] xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Subscription money, last 12 months" subtitle="Point at a bar to see the month">
          <div className="mt-8 flex h-56 gap-0.5 pb-6 sm:gap-1.5">
            {months.map((m, i) => (
              <div
                key={m.label}
                tabIndex={0}
                aria-label={`${m.label}: ${money(m.total)}`}
                className="group relative flex flex-1 items-end justify-center border-b border-border"
              >
                <i
                  className="w-full max-w-6 rounded-t bg-violet-600 group-hover:bg-violet-700"
                  style={{ height: `${(m.total / max) * 100}%` }}
                />
                <span className="absolute -bottom-5 text-[9px] text-muted-foreground sm:text-[11px]">{m.label}</span>
                <span
                  className={`pointer-events-none absolute z-10 hidden whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11.5px] text-white group-hover:block group-focus:block ${
                    i < 2 ? "left-0" : i > 9 ? "right-0" : ""
                  }`}
                  style={{ bottom: `calc(${(m.total / max) * 100}% + 4px)` }}
                >
                  {m.label}: {money(m.total)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Stores by plan" subtitle="Active subscriptions">
          {plans.length === 0 && <p className="text-muted-foreground">No active subscriptions yet.</p>}
          {plans.map(([name, count]) => (
            <div key={name} className="py-2.5">
              <div className="mb-1 flex justify-between">
                <span>{name}</span>
                <b>{count}</b>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-violet-600" style={{ width: `${(count / plans[0][1]) * 100}%` }} />
              </div>
            </div>
          ))}
        </Card>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-[18px] xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Payments waiting" subtitle="Check the transaction ID before approving">
          {waiting.length === 0 && <p className="text-muted-foreground">Nothing to approve.</p>}
          {waiting.slice(0, 5).map((i) => (
            <div key={i.id} className="flex flex-wrap items-center gap-3 border-t border-border py-3">
              <Avatar name={i.stores?.store_name ?? "?"} />
              <div className="min-w-36 flex-1">
                <b className="block">{i.stores?.store_name ?? "—"}</b>
                <small className="text-muted-foreground">
                  <span className="capitalize">{i.payment_method ?? "—"}</span> · {i.payment_reference ?? "no reference"}
                </small>
              </div>
              <b>{money(i.amount)}</b>
              <Link className="sh-btn sh-btn-ok !text-white !no-underline" href={`/dashboard/subscription/invoices?search=${encodeURIComponent(i.invoice_number)}`}>
                Review
              </Link>
            </div>
          ))}
        </Card>

        <Card title="Newest stores">
          {newest.length === 0 && <p className="text-muted-foreground">No stores yet.</p>}
          {newest.map((s) => (
            <div key={s.id} className="flex items-center gap-3 border-t border-border py-3">
              <Avatar name={s.store_name ?? "?"} />
              <div className="min-w-0 flex-1">
                <b className="block truncate">{s.store_name}</b>
                <small className="text-muted-foreground">/{s.store_slug}</small>
              </div>
              {isActiveTrial(s.status, s.created_at) ? (
                <Pill color="amber">Trial</Pill>
              ) : (
                <Pill color={s.is_active ? "green" : "rose"}>{s.is_active ? "Active" : "Off"}</Pill>
              )}
            </div>
          ))}
        </Card>
      </div>
    </PageBody>
  );
}
