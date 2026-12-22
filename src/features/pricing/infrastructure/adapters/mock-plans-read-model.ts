import type { PlansDto } from "@/src/features/pricing/application/dtos/plan.dto";
import type { PlansReadModelPort } from "@/src/features/pricing/domain/ports/plans-read-model.port";
import { plansMockItems } from "@/src/features/pricing/infrastructure/mocks/plans.mock";
import {
  mapPlansResponseToDto,
  type PlansResponse,
} from "@/src/features/pricing/infrastructure/schemas/plans.schema";

const MOCK_LATENCY_MS = 300;

export class MockPlansReadModel implements PlansReadModelPort {
  async getPlans(): Promise<PlansDto> {
    await new Promise((resolve) => setTimeout(resolve, MOCK_LATENCY_MS));

    const response: PlansResponse = {
      status: 200,
      data: { plans: plansMockItems },
    };

    return mapPlansResponseToDto(response);
  }
}
