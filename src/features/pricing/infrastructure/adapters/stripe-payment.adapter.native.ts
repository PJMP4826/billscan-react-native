import {
  initPaymentSheet,
  PaymentIntent,
  presentPaymentSheet,
  retrievePaymentIntent,
} from "@stripe/stripe-react-native";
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
  STRIPE_MERCHANT_DISPLAY_NAME,
  STRIPE_RETURN_URL,
} from "@/src/features/pricing/infrastructure/constants/stripe.constants";
import { ENV } from "@/src/shared/constants/env";

export class StripePaymentAdapter implements StripePaymentPort {
  async presentPayment({
    clientSecret,
  }: StripePaymentParams): Promise<StripePaymentOutcome> {
    if (!ENV.STRIPE_PUBLISHABLE_KEY) {
      throw new PaymentSheetError(
        "Falta configurar EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY.",
      );
    }

    const { paymentIntent, error: retrieveError } =
      await retrievePaymentIntent(clientSecret);

    if (retrieveError) {
      throw new PaymentSheetError(
        getFriendlyStripePaymentMessage({
          message: retrieveError.message,
          code: retrieveError.code,
        }),
        {
          code: retrieveError.code,
          technicalMessage: retrieveError.message,
        },
      );
    }

    if (paymentIntent) {
      if (paymentIntent.status === PaymentIntent.Status.Succeeded) {
        return "completed";
      }

      if (paymentIntent.status === PaymentIntent.Status.Processing) {
        return "processing";
      }

      if (paymentIntent.status === PaymentIntent.Status.Canceled) {
        throw new PaymentSheetError(
          "El intento de pago fue cancelado. Intenta de nuevo.",
        );
      }
    }

    const { error: initError } = await initPaymentSheet({
      merchantDisplayName: STRIPE_MERCHANT_DISPLAY_NAME,
      paymentIntentClientSecret: clientSecret,
      returnURL: STRIPE_RETURN_URL,
      allowsDelayedPaymentMethods: false,
    });

    if (initError) {
      if (initError.message.toLowerCase().includes("status 'succeeded'")) {
        return "completed";
      }

      throw new PaymentSheetError(
        getFriendlyStripePaymentMessage({
          message: initError.message,
          code: initError.code,
          declineCode: initError.declineCode,
        }),
        {
          code: initError.code,
          technicalMessage: initError.message,
        },
      );
    }

    const { error: presentError } = await presentPaymentSheet();

    if (presentError) {
      if (presentError.code === "Canceled") {
        throw new PaymentCanceledError();
      }

      if (presentError.message.toLowerCase().includes("status 'succeeded'")) {
        return "completed";
      }

      throw new PaymentSheetError(
        getFriendlyStripePaymentMessage({
          message: presentError.message,
          code: presentError.code,
          declineCode: presentError.declineCode,
        }),
        {
          code: presentError.code,
          technicalMessage: presentError.message,
        },
      );
    }

    return "completed";
  }
}
