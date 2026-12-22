import type { SubscriptionReadModelPort } from "@/src/features/pricing/domain/ports/subscription-read-model.port";
import { HttpSubscriptionReadModel } from "@/src/features/pricing/infrastructure/adapters/http-subscription-read-model";

export function createSubscriptionReadModel(): SubscriptionReadModelPort {
  return new HttpSubscriptionReadModel();
}
