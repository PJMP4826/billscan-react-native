import {
  PdfShareDownloadError,
  PdfShareError,
  PdfShareUnavailableError,
} from "@/src/features/invoices/domain/errors/invoice-pdf-share.error";
import type {
  InvoicePdfShareOptions,
  InvoicePdfSharePort,
} from "@/src/features/invoices/domain/ports/invoice-pdf-share.port";
import { sanitizeFileName } from "@/src/utils/file-name";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

const SHARE_OPTIONS = {
  mimeType: "application/pdf",
  UTI: "com.adobe.pdf",
  dialogTitle: "Compartir PDF del CFDI",
} as const;

export const buildPdfFileName = (receiptUuid: string): string =>
  `cfdi-${sanitizeFileName(receiptUuid)}.pdf`;

const ensurePdfExtension = (fileName: string): string =>
  fileName.toLowerCase().endsWith(".pdf") ? fileName : `${fileName}.pdf`;

/**
 * Descarga el PDF del CFDI a la caché local y abre el menú nativo de
 * compartición. `expo-sharing` solo acepta URIs locales, por eso la descarga
 * es un paso obligatorio antes de compartir.
 */
export class ExpoPdfShareService implements InvoicePdfSharePort {
  async share(
    pdfUrl: string,
    options: InvoicePdfShareOptions,
  ): Promise<void> {
    const url = pdfUrl.trim();

    if (!url) {
      throw new PdfShareError("No se recibió la URL del PDF del CFDI.");
    }

    if (!(await Sharing.isAvailableAsync())) {
      throw new PdfShareUnavailableError();
    }

    const fileName = ensurePdfExtension(
      options.fileName
        ? sanitizeFileName(options.fileName)
        : buildPdfFileName(options.receiptUuid),
    );

    const destination = new File(Paths.cache, fileName);

    let file: File;

    try {
      file = await File.downloadFileAsync(url, destination, {
        idempotent: true,
      });
    } catch {
      // En Android una descarga fallida puede dejar un archivo parcial.
      try {
        if (destination.exists) {
          destination.delete();
        }
      } catch {
        // La limpieza es best-effort; no debe ocultar el error original.
      }

      throw new PdfShareDownloadError();
    }

    try {
      await Sharing.shareAsync(file.uri, SHARE_OPTIONS);
    } catch {
      throw new PdfShareError(
        "No fue posible abrir el menú para compartir el PDF del CFDI.",
      );
    }
  }
}
