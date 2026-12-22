import { usePlansQuery } from "@/src/features/pricing/infrastructure/repositories/plans.repository";

export const usePlans = () => {
  const query = usePlansQuery();

  return {
    plans: query.data?.plans ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
