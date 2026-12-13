import { PdfShareError } from "@/src/features/invoices/domain/errors/invoice-pdf-share.error";
import type {
  InvoicePdfShareOptions,
  InvoicePdfSharePort,
} from "@/src/features/invoices/domain/ports/invoice-pdf-share.port";
import * as WebBrowser from "expo-web-browser";

/**
 * Fallback web: `expo-sharing` no comparte archivos locales en el navegador,
 * así que se abre el PDF remoto directamente.
 */
export class WebPdfShareService implements InvoicePdfSharePort {
  async share(
    pdfUrl: string,
    _options: InvoicePdfShareOptions,
  ): Promise<void> {
    const url = pdfUrl.trim();

    if (!url) {
      throw new PdfShareError("No se recibió la URL del PDF del CFDI.");
    }

    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      throw new PdfShareError(
        "No fue posible abrir el PDF en el navegador.",
      );
    }
  }
}
