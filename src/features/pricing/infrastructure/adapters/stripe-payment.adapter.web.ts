import type {
  StripePaymentParams,
  StripePaymentPort,
} from "@/src/features/pricing/domain/ports/stripe-payment.port";
import {
  PaymentCanceledError,
  PaymentSheetError,
} from "@/src/features/pricing/domain/errors/payment-checkout.error";
import {
  presentWebPayment,
  type WebPaymentResult,
} from "@/src/features/pricing/infrastructure/services/web-payment-session.store";
import { ENV } from "@/src/shared/constants/env";

export class StripePaymentAdapter implements StripePaymentPort {
  async presentPayment(params: StripePaymentParams): Promise<void> {
    if (!ENV.STRIPE_PUBLISHABLE_KEY) {
      throw new PaymentSheetError(
        "Falta configurar EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY.",
      );
    }

    const result: WebPaymentResult = await presentWebPayment(params);

    if (result === "canceled") {
      throw new PaymentCanceledError();
    }
  }
}
