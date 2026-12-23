"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createUserSchema,
  CreateUserType,
} from "@/lib/schema/onboarding/user.schema";
import StoreCreateForm from "@/app/component/onboarding/form/StoreCreateForm";
import { createUser } from "@/lib/queries/onboarding/createUser";
import { useSheiNotification } from "@/lib/hooks/useSheiNotification";

import { DomainErrorCode } from "@/lib/errors/domainErrors";
import { PlanAssignmentValue } from "@/app/component/onboarding/createStore/PlanAssignment";
import { createStoreSubscription } from "@/lib/queries/subscription/storeSubscriptions/createStoreSubscription";
import { createInvoice } from "@/lib/queries/subscription/invoices/createInvoice";
import { SubscriptionStatus } from "@/lib/types/subscription.types";
import { StoreStatus } from "@/lib/types/enums";
import { addBillingCycle, calcCycleAmount } from "@/lib/utils/billingCycle";
import { sendOwnerWelcomeEmail } from "@/lib/queries/onboarding/sendOwnerWelcomeEmail";
import { PAYMENT_DETAILS } from "@/lib/constants/paymentDetails";

export default function StoreCreatePage() {
  const [loading, setLoading] = useState(false);
  const notify = useSheiNotification();
  const router = useRouter();

  const handleCreateStore = async (
    values: CreateUserType,
    resetForm: () => void,
    assignment: PlanAssignmentValue,
  ) => {
    setLoading(true);
    try {
      const payload = createUserSchema.parse(values);
      // A store that is given a plan up front is a paying customer, not a trial.
      if (assignment.plan) payload.store.status = StoreStatus.APPROVED;
      const created = await createUser(payload);
      notify.success("Store owner created successfully!");

      // Login details + a link to choose their own password. A bounce here is
      // the early sign that the email address was mistyped.
      if (created.storeId) {
        const mail = await sendOwnerWelcomeEmail(created.storeId);
        if (mail.success) notify.success(`Welcome email sent to ${mail.to}`);
        else notify.error(`Store created, but the welcome email was not sent: ${mail.error}`);
      }

      // Same as "Assign plan": a subscription plus an unpaid invoice that is
      // confirmed from Payments once the owner has paid.
      const { plan, billing_cycle } = assignment;
      if (plan && created.storeId) {
        const start = new Date();
        const end = addBillingCycle(start, billing_cycle);
        const subRes = await createStoreSubscription({
          store_id: created.storeId,
          user_id: created.userId,
          plan_id: plan.id,
          status: SubscriptionStatus.INCOMPLETE,
          billing_cycle,
          started_at: start.toISOString(),
          current_period_start: start.toISOString(),
          current_period_end: end.toISOString(),
          expires_at: end.toISOString(),
        });
        const sub = subRes.data as { id: string } | undefined;
        const invRes = sub
          ? await createInvoice({
              subscription_id: sub.id,
              store_id: created.storeId,
              user_id: created.userId,
              plan_id: plan.id,
              plan_name: plan.name,
              amount: calcCycleAmount(plan, billing_cycle),
              currency: plan.currency,
              billing_cycle,
              period_start: start.toISOString(),
              period_end: end.toISOString(),
              due_date: new Date(Date.now() + PAYMENT_DETAILS.invoiceDueDays * 86_400_000).toISOString(),
            })
          : null;
        if (invRes?.success) notify.success(`${plan.name} plan assigned and invoice created`);
        else
          notify.error(
            "Store created, but the plan could not be assigned. Assign it from Subscriptions.",
          );
      }

      resetForm();
      router.push("/dashboard/store");
    } catch (err: unknown) {
      console.error(err);

      if (
        err instanceof Error &&
        err.message === DomainErrorCode.EMAIL_EXISTS
      ) {
        notify.error("Email already registered");
      } else {
        notify.error("Failed to create store owner");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Main: fills remaining height, prevents full-page scroll */}
      <main className="flex-1 flex justify-center overflow-hidden ">
        <StoreCreateForm onSubmit={handleCreateStore} loading={loading} />
      </main>
    </div>
  );
}
