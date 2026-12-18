export class ReceiptImageShareError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReceiptImageShareError";
  }
}

export class ReceiptImageShareUnavailableError extends Error {
  constructor(
    message = "Compartir archivos no está disponible en este dispositivo.",
  ) {
    super(message);
    this.name = "ReceiptImageShareUnavailableError";
  }
}

export class ReceiptImageShareDownloadError extends Error {
  constructor(message = "No fue posible descargar la imagen del ticket.") {
    super(message);
    this.name = "ReceiptImageShareDownloadError";
  }
}
