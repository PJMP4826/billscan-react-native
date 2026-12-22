import { queryKeys } from "@/src/features/pricing/infrastructure/constants/queryKeys";
import { createPlansReadModel } from "@/src/features/pricing/infrastructure/factories/plans-read-model.factory";
import { useQuery } from "@tanstack/react-query";

export const usePlansQuery = () =>
  useQuery({
    queryKey: queryKeys.plans.list(),
    queryFn: () => createPlansReadModel().getPlans(),
    staleTime: 1000 * 60 * 5,
    retry: false,
  });
