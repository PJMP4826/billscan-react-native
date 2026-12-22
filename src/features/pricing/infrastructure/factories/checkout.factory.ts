import type { CheckoutPort } from "@/src/features/pricing/domain/ports/checkout.port";
import { HttpCheckoutAdapter } from "@/src/features/pricing/infrastructure/adapters/http-checkout.adapter";

export function createCheckoutPort(): CheckoutPort {
  return new HttpCheckoutAdapter();
}
