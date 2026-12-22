export class PaymentCanceledError extends Error {
  constructor(message = "El pago fue cancelado.") {
    super(message);
    this.name = "PaymentCanceledError";
  }
}

export class PaymentSheetError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "PaymentSheetError";
    this.code = code;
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
