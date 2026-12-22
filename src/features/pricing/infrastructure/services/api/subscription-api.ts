import type { SubscriptionResponse } from "@/src/features/pricing/infrastructure/schemas/subscription.schema";
import { client } from "@/src/shared/infrastructure/adapters/http-client";

export const subscriptionApi = {
  get: () => client.get<SubscriptionResponse>("/subscription"),
};
