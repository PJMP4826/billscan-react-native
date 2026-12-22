import {
  initPaymentSheet,
  presentPaymentSheet,
} from "@stripe/stripe-react-native";
import {
  PaymentCanceledError,
  PaymentSheetError,
} from "@/src/features/pricing/domain/errors/payment-checkout.error";
import type {
  StripePaymentParams,
  StripePaymentPort,
} from "@/src/features/pricing/domain/ports/stripe-payment.port";
import {
  STRIPE_MERCHANT_DISPLAY_NAME,
  STRIPE_RETURN_URL,
} from "@/src/features/pricing/infrastructure/constants/stripe.constants";
import { ENV } from "@/src/shared/constants/env";

export class StripePaymentAdapter implements StripePaymentPort {
  async presentPayment({ clientSecret }: StripePaymentParams): Promise<void> {
    if (!ENV.STRIPE_PUBLISHABLE_KEY) {
      throw new PaymentSheetError(
        "Falta configurar EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY.",
      );
    }

    const { error: initError } = await initPaymentSheet({
      merchantDisplayName: STRIPE_MERCHANT_DISPLAY_NAME,
      paymentIntentClientSecret: clientSecret,
      returnURL: STRIPE_RETURN_URL,
      allowsDelayedPaymentMethods: false,
    });

    if (initError) {
      throw new PaymentSheetError(
        initError.message || "No se pudo preparar el formulario de pago.",
        initError.code,
      );
    }

    const { error: presentError } = await presentPaymentSheet();

    if (presentError) {
      if (presentError.code === "Canceled") {
        throw new PaymentCanceledError();
      }

      throw new PaymentSheetError(
        presentError.message || "No se pudo completar el pago.",
        presentError.code,
      );
    }
  }
}
