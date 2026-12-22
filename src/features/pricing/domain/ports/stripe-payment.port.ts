export interface StripePaymentParams {
  clientSecret: string;
  planName: string;
  amountLabel: string;
}

export type StripePaymentOutcome = "completed" | "processing";

export interface StripePaymentPort {
  presentPayment(params: StripePaymentParams): Promise<StripePaymentOutcome>;
}
