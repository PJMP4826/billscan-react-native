import type {
  PlanDto,
  PlanPriceDto,
  PlansDto,
} from "@/src/features/pricing/application/dtos/plan.dto";

export interface PlanApiPrice {
  amount_centavos: number;
  currency: string;
  amount: string;
}

export interface PlanApiItem {
  code: string;
  name: string;
  description: string;
  periodicity: "LIFETIME" | "MONTHLY";
  price: PlanApiPrice | null;
  invoices_limit: number;
  is_purchasable: boolean;
  features: string[];
}

export interface PlansResponse {
  status: number;
  data: {
    plans: PlanApiItem[];
  };
}

const mapPrice = (price: PlanApiPrice | null): PlanPriceDto | null =>
  price
    ? {
        amountCentavos: price.amount_centavos,
        currency: price.currency,
        amount: price.amount,
      }
    : null;

export const mapPlanApiItemToDto = (item: PlanApiItem): PlanDto => ({
  code: item.code,
  name: item.name,
  description: item.description,
  periodicity: item.periodicity,
  price: mapPrice(item.price),
  invoicesLimit: item.invoices_limit,
  isPurchasable: item.is_purchasable,
  features: item.features,
});

export const mapPlansResponseToDto = (
  response: PlansResponse,
): PlansDto => ({
  plans: response.data.plans.map(mapPlanApiItemToDto),
});
