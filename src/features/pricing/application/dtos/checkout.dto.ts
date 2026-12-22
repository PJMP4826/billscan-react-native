export interface CheckoutDto {
  paymentId: number;
  planCode: string;
  amountCentavos: number;
  currency: string;
  status: string;
  providerPaymentId: string | null;
  checkoutToken: string | null;
}
