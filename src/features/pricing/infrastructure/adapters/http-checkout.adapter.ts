import type { CheckoutDto } from "@/src/features/pricing/application/dtos/checkout.dto";
import type { CheckoutPort } from "@/src/features/pricing/domain/ports/checkout.port";
import { mapCheckoutResponseToDto } from "@/src/features/pricing/infrastructure/schemas/checkout.schema";
import { paymentsApi } from "@/src/features/pricing/infrastructure/services/api/payments-api";

export class HttpCheckoutAdapter implements CheckoutPort {
  async createCheckout(planCode: string): Promise<CheckoutDto> {
    const response = await paymentsApi.createCheckout(planCode);

    return mapCheckoutResponseToDto(response);
  }
}
