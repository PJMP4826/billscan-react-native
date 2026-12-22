import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { PlanDto } from "@/src/features/pricing/application/dtos/plan.dto";
import { CheckoutSessionError } from "@/src/features/pricing/domain/errors/payment-checkout.error";
import { queryKeys } from "@/src/features/pricing/infrastructure/constants/queryKeys";
import { createCheckoutPort } from "@/src/features/pricing/infrastructure/factories/checkout.factory";
import { createStripePaymentAdapter } from "@/src/features/pricing/infrastructure/factories/stripe-payment.factory";

export const useCheckout = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (plan: PlanDto) => {
      const checkout = await createCheckoutPort().createCheckout(plan.code);

      if (!checkout.checkoutToken) {
        throw new CheckoutSessionError();
      }

      const amountLabel = plan.price
        ? `${plan.price.amount} ${plan.price.currency.toUpperCase()}`
        : "";

      const outcome = await createStripePaymentAdapter().presentPayment({
        clientSecret: checkout.checkoutToken,
        planName: plan.name,
        amountLabel,
      });

      return { checkout, outcome };
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.plans.list(),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.subscription.detail(),
        }),
      ]);
    },
  });

  return {
    checkout: mutation.mutateAsync,
    isProcessing: mutation.isPending,
    processingPlanCode: mutation.isPending
      ? (mutation.variables?.code ?? null)
      : null,
    error: mutation.error,
    reset: mutation.reset,
  };
};
