import type { SubscriptionDto } from "@/src/features/pricing/application/dtos/subscription.dto";
import type { SubscriptionReadModelPort } from "@/src/features/pricing/domain/ports/subscription-read-model.port";
import { mapSubscriptionResponseToDto } from "@/src/features/pricing/infrastructure/schemas/subscription.schema";
import { subscriptionApi } from "@/src/features/pricing/infrastructure/services/api/subscription-api";

export class HttpSubscriptionReadModel implements SubscriptionReadModelPort {
  async getSubscription(): Promise<SubscriptionDto> {
    const response = await subscriptionApi.get();

    return mapSubscriptionResponseToDto(response);
  }
}
