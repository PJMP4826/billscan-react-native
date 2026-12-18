import {
  ReceiptImageShareDownloadError,
  ReceiptImageShareError,
  ReceiptImageShareUnavailableError,
} from "@/src/features/receipts/domain/errors/receipt-image-share.error";
import type {
  ReceiptImageShareOptions,
  ReceiptImageSharePort,
} from "@/src/features/receipts/domain/ports/receipt-image-share.port";
import {
  buildReceiptImageFileName,
  getReceiptImageShareType,
} from "@/src/features/receipts/infrastructure/services/receipt-image-share.utils";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

/**
 * Descarga la imagen del ticket a la caché local y abre el menú nativo de
 * compartición. `expo-sharing` solo acepta URIs locales, por eso la descarga
 * es un paso obligatorio antes de compartir.
 */
export class ExpoReceiptImageShareService implements ReceiptImageSharePort {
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

    if (!(await Sharing.isAvailableAsync())) {
      throw new ReceiptImageShareUnavailableError();
    }

    const fileName = buildReceiptImageFileName(
      options.receiptUuid,
      url,
      options.fileName,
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

      throw new ReceiptImageShareDownloadError();
    }

    const shareType = getReceiptImageShareType(fileName);

    try {
      await Sharing.shareAsync(file.uri, {
        mimeType: shareType.mimeType,
        UTI: shareType.UTI,
        dialogTitle: "Compartir ticket",
      });
    } catch {
      throw new ReceiptImageShareError(
        "No fue posible abrir el menú para compartir la imagen del ticket.",
      );
    }
  }
}
