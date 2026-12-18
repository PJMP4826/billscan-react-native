import { createReceiptImageShareService } from "@/src/features/receipts/infrastructure/factories/receipt-image-share.factory";
import { getApiErrorMessage } from "@/src/shared/infrastructure/adapters/http-client";
import { useState } from "react";

const DEFAULT_ERROR_MESSAGE =
  "No fue posible descargar la imagen del ticket.";

export interface ShareReceiptImageResult {
  success: boolean;
  error?: string;
}

/**
 * En web dispara la autodescarga de la imagen del ticket; en nativo la
 * descarga y abre el menú nativo de compartición. Expone el estado de la
 * operación; el feedback visual (toast) queda en el contenedor de la pantalla.
 */
export function useShareReceiptImage() {
  const [isSharing, setIsSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const share = async (
    imageUrl: string | null | undefined,
    receiptUuid: string,
  ): Promise<ShareReceiptImageResult> => {
    if (!imageUrl?.trim()) {
      const error = "El ticket no tiene una imagen disponible.";
      setShareError(error);
      return { success: false, error };
    }

    try {
      setIsSharing(true);
      setShareError(null);

      await createReceiptImageShareService().share(imageUrl, { receiptUuid });

      return { success: true };
    } catch (error) {
      const message = getApiErrorMessage(error, DEFAULT_ERROR_MESSAGE);
      setShareError(message);
      return { success: false, error: message };
    } finally {
      setIsSharing(false);
    }
  };

  return {
    isSharing,
    shareError,
    share,
  };
}
