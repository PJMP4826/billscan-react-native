import { createInvoicePdfShareService } from "@/src/features/invoices/infrastructure/factories/pdf-share.factory";
import { getApiErrorMessage } from "@/src/shared/infrastructure/adapters/http-client";
import { useState } from "react";

const DEFAULT_ERROR_MESSAGE =
  "No fue posible compartir el PDF del CFDI.";

export interface ShareInvoicePdfResult {
  success: boolean;
  error?: string;
}

/**
 * Descarga el PDF del CFDI y dispara el menú nativo de compartición.
 * Expone el estado de la operación; el feedback visual (toast) queda en el
 * contenedor de la pantalla.
 */
export function useShareInvoicePdf() {
  const [isSharing, setIsSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const share = async (
    pdfUrl: string | null | undefined,
    receiptUuid: string,
  ): Promise<ShareInvoicePdfResult> => {
    if (!pdfUrl?.trim()) {
      const error = "El CFDI no tiene un PDF disponible.";
      setShareError(error);
      return { success: false, error };
    }

    try {
      setIsSharing(true);
      setShareError(null);

      await createInvoicePdfShareService().share(pdfUrl, { receiptUuid });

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
