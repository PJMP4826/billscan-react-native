export interface StripePaymentParams {
  clientSecret: string;
  planName: string;
  amountLabel: string;
}

export interface StripePaymentPort {
  presentPayment(params: StripePaymentParams): Promise<void>;
}
