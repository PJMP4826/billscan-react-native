import type { PlanPeriodicity } from "@/src/features/pricing/application/dtos/plan.dto";

export interface SubscriptionPlanDto {
  code: string;
  name: string;
  periodicity: PlanPeriodicity;
}

export interface SubscriptionUsageDto {
  limit: number;
  used: number;
  remaining: number;
}

export interface SubscriptionDto {
  plan: SubscriptionPlanDto | null;
  status: string;
  planCode: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  invoicesPerPeriod: SubscriptionUsageDto | null;
}

export const isActivePaidPlan = (
  subscription: SubscriptionDto | null | undefined,
): boolean =>
  Boolean(
    subscription &&
      subscription.status.toUpperCase() === "ACTIVE" &&
      subscription.plan &&
      subscription.plan.code.toLowerCase() !== "free",
  );
