import type { PlansResponse } from "@/src/features/pricing/infrastructure/schemas/plans.schema";
import { client } from "@/src/shared/infrastructure/adapters/http-client";

export const plansApi = {
  get: () => client.get<PlansResponse>("/plans"),
};
