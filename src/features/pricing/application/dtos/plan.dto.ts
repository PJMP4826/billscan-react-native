export type PlanPeriodicity = "LIFETIME" | "MONTHLY";

export interface PlanPriceDto {
  amountCentavos: number;
  currency: string;
  amount: string;
}

export interface PlanDto {
  code: string;
  name: string;
  description: string;
  periodicity: PlanPeriodicity;
  price: PlanPriceDto | null;
  invoicesLimit: number;
  isPurchasable: boolean;
  features: string[];
}

export interface PlansDto {
  plans: PlanDto[];
}
