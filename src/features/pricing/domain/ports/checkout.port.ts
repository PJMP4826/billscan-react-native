import type { CheckoutDto } from "@/src/features/pricing/application/dtos/checkout.dto";

export interface CheckoutPort {
  createCheckout(planCode: string): Promise<CheckoutDto>;
}
