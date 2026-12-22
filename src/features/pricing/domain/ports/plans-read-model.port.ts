import type { PlansDto } from "@/src/features/pricing/application/dtos/plan.dto";

export interface PlansReadModelPort {
  getPlans(): Promise<PlansDto>;
}
