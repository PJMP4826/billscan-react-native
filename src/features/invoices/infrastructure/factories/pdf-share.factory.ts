import type { InvoicePdfSharePort } from "@/src/features/invoices/domain/ports/invoice-pdf-share.port";
import { WebPdfShareService } from "@/src/features/invoices/infrastructure/services/web-pdf-share.service";
import { ExpoPdfShareService } from "@/src/features/invoices/infrastructure/services/pdf-share.service";
import { Platform } from "react-native";

/**
 * En web no es posible compartir archivos locales; se abre el PDF remoto.
 * En nativo se descarga a la caché y se comparte con `expo-sharing`.
 */
export function createInvoicePdfShareService(): InvoicePdfSharePort {
  if (Platform.OS === "web") {
    return new WebPdfShareService();
  }

  return new ExpoPdfShareService();
}
