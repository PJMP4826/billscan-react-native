import { PaymentSheetError } from "@/src/features/pricing/domain/errors/payment-checkout.error";
import type { StripePaymentParams } from "@/src/features/pricing/domain/ports/stripe-payment.port";

export type WebPaymentResult = "completed" | "canceled";

export interface WebPaymentSession extends StripePaymentParams {
  id: number;
  resolve: (result: WebPaymentResult) => void;
}

type Listener = (session: WebPaymentSession | null) => void;

let currentSession: WebPaymentSession | null = null;
let nextId = 1;
const listeners = new Set<Listener>();

const emit = () => {
  for (const listener of listeners) {
    listener(currentSession);
  }
};

export const getWebPaymentSession = (): WebPaymentSession | null =>
  currentSession;

export const subscribeWebPaymentSession = (listener: Listener) => {
  listeners.add(listener);
  listener(currentSession);

  return () => {
    listeners.delete(listener);
  };
};

export const presentWebPayment = (
  params: StripePaymentParams,
): Promise<WebPaymentResult> => {
  if (currentSession) {
    return Promise.reject(
      new PaymentSheetError("Ya hay un pago en proceso."),
    );
  }

  return new Promise<WebPaymentResult>((resolve) => {
    currentSession = {
      ...params,
      id: nextId++,
      resolve,
    };
    emit();
  });
};

export const completeWebPayment = () => {
  const session = currentSession;
  if (!session) return;

  currentSession = null;
  emit();
  session.resolve("completed");
};

export const cancelWebPayment = () => {
  const session = currentSession;
  if (!session) return;

  currentSession = null;
  emit();
  session.resolve("canceled");
};
