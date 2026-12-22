import type { PlansReadModelPort } from "@/src/features/pricing/domain/ports/plans-read-model.port";
import { HttpPlansReadModel } from "@/src/features/pricing/infrastructure/adapters/http-plans-read-model";
import { MockPlansReadModel } from "@/src/features/pricing/infrastructure/adapters/mock-plans-read-model";
import { ENV } from "@/src/shared/constants/env";

export function createPlansReadModel(): PlansReadModelPort {
  if (ENV.USE_MOCKS) {
    return new MockPlansReadModel();
  }

  return new HttpPlansReadModel();
}
