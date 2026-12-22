import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import {
  PaymentElement,
  Elements,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Modal, Pressable, View } from "react-native";
import {
  cancelWebPayment,
  completeWebPayment,
  getWebPaymentSession,
  subscribeWebPaymentSession,
  type WebPaymentSession,
} from "@/src/features/pricing/infrastructure/services/web-payment-session.store";
import { ENV } from "@/src/shared/constants/env";

const stripePromises = new Map<string, Promise<Stripe | null>>();

const getStripePromise = (publishableKey: string) => {
  let promise = stripePromises.get(publishableKey);
  if (!promise) {
    promise = loadStripe(publishableKey);
    stripePromises.set(publishableKey, promise);
  }
  return promise;
};

export function WebPaymentElementModal() {
  const session = useSyncExternalStore(
    subscribeWebPaymentSession,
    getWebPaymentSession,
    getWebPaymentSession,
  );

  if (!session) return null;

  return <WebPaymentElementContent key={session.id} session={session} />;
}

function WebPaymentElementContent({
  session,
}: {
  session: WebPaymentSession;
}) {
  const stripePromise = useMemo(
    () => getStripePromise(ENV.STRIPE_PUBLISHABLE_KEY),
    [],
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={cancelWebPayment}>
      <View className="flex-1 items-center justify-center bg-black/50 p-4">
        <View className="w-full max-w-md rounded-2xl bg-white p-5 shadow-lg">
          <View className="mb-4 flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Heading className="text-lg font-bold text-slate-900">
                Completar pago
              </Heading>
              <Text className="mt-1 text-sm text-slate-600">
                {session.planName}
                {session.amountLabel ? ` · ${session.amountLabel}` : ""}
              </Text>
            </View>
            <Pressable
              onPress={cancelWebPayment}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Cerrar">
              <Ionicons name="close" size={22} color="#64748B" />
            </Pressable>
          </View>

          <Elements
            stripe={stripePromise}
            options={{
              clientSecret: session.clientSecret,
              appearance: {
                variables: {
                  colorPrimary: "#1E40AF",
                },
              },
            }}>
            <PaymentForm onError={setErrorMessage} />
          </Elements>

          {errorMessage ? (
            <Text className="mt-3 text-sm text-rose-600">{errorMessage}</Text>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function PaymentForm({ onError }: { onError: (message: string | null) => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!stripe || !elements || isSubmitting) return;

    setIsSubmitting(true);
    onError(null);

    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: window.location.href,
        },
        redirect: "if_required",
      });

      if (result.error) {
        onError(result.error.message ?? "No se pudo completar el pago.");
        setIsSubmitting(false);
        return;
      }

      const status = result.paymentIntent?.status;
      if (status === "succeeded" || status === "processing") {
        completeWebPayment();
        return;
      }

      onError("El pago no se completó. Intenta de nuevo.");
      setIsSubmitting(false);
    } catch (error) {
      onError(
        error instanceof Error
          ? error.message
          : "No se pudo completar el pago.",
      );
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <PaymentElement />

      <View className="mt-5 flex-row gap-3">
        <Button
          variant="outline"
          onPress={cancelWebPayment}
          isDisabled={isSubmitting}
          className="h-10 flex-1 rounded-lg border-slate-300 bg-white">
          <ButtonText className="text-xs font-semibold text-slate-700">
            Cancelar
          </ButtonText>
        </Button>
        <Button
          onPress={() => void handleSubmit()}
          isDisabled={!stripe || !elements || isSubmitting}
          className="h-10 flex-1 rounded-lg bg-[#1E40AF]">
          <ButtonText className="text-xs font-semibold text-white">
            {isSubmitting ? "Procesando..." : "Pagar"}
          </ButtonText>
        </Button>
      </View>
    </>
  );
}
