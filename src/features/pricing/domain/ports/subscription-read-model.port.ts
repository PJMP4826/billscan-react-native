import type { SubscriptionDto } from "@/src/features/pricing/application/dtos/subscription.dto";

export interface SubscriptionReadModelPort {
  getSubscription(): Promise<SubscriptionDto>;
}
