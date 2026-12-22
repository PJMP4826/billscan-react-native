export class PaymentCanceledError extends Error {
  constructor(message = "El pago fue cancelado.") {
    super(message);
    this.name = "PaymentCanceledError";
  }
}

export interface PaymentSheetErrorDetails {
  code?: string;
  technicalMessage?: string;
}

export class PaymentSheetError extends Error {
  readonly code?: string;
  readonly technicalMessage?: string;

  constructor(message: string, details: PaymentSheetErrorDetails = {}) {
    super(message);
    this.name = "PaymentSheetError";
    this.code = details.code;
    this.technicalMessage = details.technicalMessage;
  }
}

export class CheckoutSessionError extends Error {
  constructor(
    message = "El servidor no devolvió la sesión de pago.",
  ) {
    super(message);
    this.name = "CheckoutSessionError";
  }
}

interface StripeErrorLike {
  message?: string;
  code?: string;
  declineCode?: string;
}

export const getFriendlyStripePaymentMessage = (
  error?: StripeErrorLike,
): string => {
  const message = (error?.message ?? "").toLowerCase();

  if (error?.declineCode || message.includes("insufficient")) {
    return "Tu método de pago fue rechazado. Revisa los datos o usa otra tarjeta.";
  }

  if (message.includes("expired")) {
    return "La tarjeta está vencida. Usa otra tarjeta.";
  }

  if (
    message.includes("incorrect") ||
    message.includes("invalid") ||
    message.includes("cvc")
  ) {
    return "Los datos de la tarjeta no son correctos. Revísalos e intenta de nuevo.";
  }

  if (message.includes("status 'succeeded'")) {
    return "Este pago ya fue completado.";
  }

  return "No se pudo completar el pago. Revisa tu método de pago e intenta de nuevo.";
};
