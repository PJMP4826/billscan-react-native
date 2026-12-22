import type { PlanPeriodicity } from "@/src/features/pricing/application/dtos/plan.dto";
import type {
  SubscriptionDto,
  SubscriptionUsageDto,
} from "@/src/features/pricing/application/dtos/subscription.dto";

export interface SubscriptionApiPlan {
  code: string;
  name: string;
  periodicity: PlanPeriodicity;
}

export interface SubscriptionApiUsage {
  limit: number;
  used: number;
  remaining: number;
}

export interface SubscriptionResponse {
  status: number;
  data: {
    plan: SubscriptionApiPlan | null;
    subscription: {
      status: string;
      plan_code: string | null;
      current_period_start: string | null;
      current_period_end: string | null;
    };
    limits: {
      invoices_per_period?: SubscriptionApiUsage | null;
    } | null;
  };
}

const mapUsage = (
  usage: SubscriptionApiUsage | null | undefined,
): SubscriptionUsageDto | null =>
  usage
    ? {
        limit: usage.limit,
        used: usage.used,
        remaining: usage.remaining,
      }
    : null;

export const mapSubscriptionResponseToDto = (
  response: SubscriptionResponse,
): SubscriptionDto => ({
  plan: response.data.plan
    ? {
        code: response.data.plan.code,
        name: response.data.plan.name,
        periodicity: response.data.plan.periodicity,
      }
    : null,
  status: response.data.subscription.status,
  planCode: response.data.subscription.plan_code ?? null,
  currentPeriodStart: response.data.subscription.current_period_start ?? null,
  currentPeriodEnd: response.data.subscription.current_period_end ?? null,
  invoicesPerPeriod: mapUsage(
    response.data.limits?.invoices_per_period,
  ),
});
