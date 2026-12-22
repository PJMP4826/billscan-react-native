import type { PlansDto } from "@/src/features/pricing/application/dtos/plan.dto";
import type { PlansReadModelPort } from "@/src/features/pricing/domain/ports/plans-read-model.port";
import { mapPlansResponseToDto } from "@/src/features/pricing/infrastructure/schemas/plans.schema";
import { plansApi } from "@/src/features/pricing/infrastructure/services/api/plans-api";

export class HttpPlansReadModel implements PlansReadModelPort {
  async getPlans(): Promise<PlansDto> {
    const response = await plansApi.get();

    return mapPlansResponseToDto(response);
  }
}
