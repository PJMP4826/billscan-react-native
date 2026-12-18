import { ReceiptImageShareError } from "@/src/features/receipts/domain/errors/receipt-image-share.error";
import type {
  ReceiptImageShareOptions,
  ReceiptImageSharePort,
} from "@/src/features/receipts/domain/ports/receipt-image-share.port";
import { buildReceiptImageFileName } from "@/src/features/receipts/infrastructure/services/receipt-image-share.utils";

const triggerAnchorDownload = (href: string, fileName: string): void => {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = fileName;
  anchor.rel = "noopener";
  anchor.style.display = "none";

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
};

/**
 * Fallback web: dispara la autodescarga de la imagen.
 * Primero intenta descargarla como Blob para forzar la descarga aunque el
 * origen sea distinto; si CORS lo impide, usa un enlace con `download`.
 */
export class WebReceiptImageShareService implements ReceiptImageSharePort {
  async share(
    imageUrl: string,
    options: ReceiptImageShareOptions,
  ): Promise<void> {
    const url = imageUrl.trim();

    if (!url) {
      throw new ReceiptImageShareError(
        "No se recibió la URL de la imagen del ticket.",
      );
    }

    if (typeof document === "undefined") {
      throw new ReceiptImageShareError(
        "No fue posible descargar la imagen del ticket en este navegador.",
      );
    }

    const fileName = buildReceiptImageFileName(
      options.receiptUuid,
      url,
      options.fileName,
    );

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      try {
        triggerAnchorDownload(objectUrl, fileName);
      } finally {
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }

      return;
    } catch {
      try {
        triggerAnchorDownload(url, fileName);
      } catch {
        throw new ReceiptImageShareError(
          "No fue posible descargar la imagen del ticket.",
        );
      }
    }
  }
}
