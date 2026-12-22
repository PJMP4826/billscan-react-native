import { isActivePaidPlan } from "@/src/features/pricing/application/dtos/subscription.dto";
import { useSubscriptionQuery } from "@/src/features/pricing/infrastructure/repositories/subscription.repository";

export const useSubscription = () => {
  const query = useSubscriptionQuery();
  const subscription = query.data ?? null;

  return {
    subscription,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    hasActivePaidPlan: isActivePaidPlan(subscription),
  };
};
