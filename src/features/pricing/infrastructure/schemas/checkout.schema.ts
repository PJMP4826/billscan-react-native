import type { CheckoutDto } from "@/src/features/pricing/application/dtos/checkout.dto";

export interface CheckoutApiData {
  payment_id: number;
  plan_code: string;
  amount_centavos: number;
  currency: string;
  status: string;
  provider_payment_id: string | null;
  checkout_token: string | null;
}

export interface CheckoutResponse {
  status: number;
  data: CheckoutApiData;
}

export const mapCheckoutResponseToDto = (
  response: CheckoutResponse,
): CheckoutDto => ({
  paymentId: response.data.payment_id,
  planCode: response.data.plan_code,
  amountCentavos: response.data.amount_centavos,
  currency: response.data.currency,
  status: response.data.status,
  providerPaymentId: response.data.provider_payment_id,
  checkoutToken: response.data.checkout_token,
});
