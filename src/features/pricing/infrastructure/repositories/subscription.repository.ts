import { queryKeys } from "@/src/features/pricing/infrastructure/constants/queryKeys";
import { createSubscriptionReadModel } from "@/src/features/pricing/infrastructure/factories/subscription-read-model.factory";
import { useQuery } from "@tanstack/react-query";

export const useSubscriptionQuery = () =>
  useQuery({
    queryKey: queryKeys.subscription.detail(),
    queryFn: () => createSubscriptionReadModel().getSubscription(),
    staleTime: 1000 * 60 * 2,
    retry: false,
  });
