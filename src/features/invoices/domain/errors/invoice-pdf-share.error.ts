export class PdfShareError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PdfShareError";
  }
}

export class PdfShareUnavailableError extends Error {
  constructor(
    message = "Compartir archivos no está disponible en este dispositivo.",
  ) {
    super(message);
    this.name = "PdfShareUnavailableError";
  }
}

export class PdfShareDownloadError extends Error {
  constructor(message = "No fue posible descargar el PDF del CFDI.") {
    super(message);
    this.name = "PdfShareDownloadError";
  }
}
