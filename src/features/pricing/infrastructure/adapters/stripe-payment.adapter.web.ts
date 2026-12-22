import {
  getFriendlyStripePaymentMessage,
  PaymentCanceledError,
  PaymentSheetError,
} from "@/src/features/pricing/domain/errors/payment-checkout.error";
import type {
  StripePaymentOutcome,
  StripePaymentParams,
  StripePaymentPort,
} from "@/src/features/pricing/domain/ports/stripe-payment.port";
import {
  presentWebPayment,
  type WebPaymentResult,
} from "@/src/features/pricing/infrastructure/services/web-payment-session.store";
import { getStripePromise } from "@/src/features/pricing/infrastructure/services/stripe-web-client";
import { ENV } from "@/src/shared/constants/env";

export class StripePaymentAdapter implements StripePaymentPort {
  async presentPayment(
    params: StripePaymentParams,
  ): Promise<StripePaymentOutcome> {
    if (!ENV.STRIPE_PUBLISHABLE_KEY) {
      throw new PaymentSheetError(
        "Falta configurar EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY.",
      );
    }

    const stripe = await getStripePromise();

    if (!stripe) {
      throw new PaymentSheetError(
        "No se pudo inicializar Stripe en el navegador.",
      );
    }

    const { paymentIntent, error: retrieveError } =
      await stripe.retrievePaymentIntent(params.clientSecret);

    if (retrieveError) {
      throw new PaymentSheetError(
        getFriendlyStripePaymentMessage({
          message: retrieveError.message,
          code: retrieveError.code,
          declineCode: retrieveError.decline_code,
        }),
        {
          code: retrieveError.code,
          technicalMessage: retrieveError.message,
        },
      );
    }

    if (paymentIntent) {
      if (paymentIntent.status === "succeeded") {
        return "completed";
      }

      if (paymentIntent.status === "processing") {
        return "processing";
      }

      if (paymentIntent.status === "canceled") {
        throw new PaymentSheetError(
          "El intento de pago fue cancelado. Intenta de nuevo.",
        );
      }
    }

    const result: WebPaymentResult = await presentWebPayment(params);

    if (result === "canceled") {
      throw new PaymentCanceledError();
    }

    return "completed";
  }
}
