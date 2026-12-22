import type { StripePaymentPort } from "@/src/features/pricing/domain/ports/stripe-payment.port";
import { StripePaymentAdapter } from "@/src/features/pricing/infrastructure/adapters/stripe-payment.adapter";

export function createStripePaymentAdapter(): StripePaymentPort {
  return new StripePaymentAdapter();
}
