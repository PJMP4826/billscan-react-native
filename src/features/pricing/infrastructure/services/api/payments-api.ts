import type { CheckoutResponse } from "@/src/features/pricing/infrastructure/schemas/checkout.schema";
import { client } from "@/src/shared/infrastructure/adapters/http-client";

export const paymentsApi = {
  createCheckout: (planCode: string) =>
    client.post<CheckoutResponse>("/payments/checkout", {
      plan_code: planCode,
    }),
};
