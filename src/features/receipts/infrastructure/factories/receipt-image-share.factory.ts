import type { ReceiptImageSharePort } from "@/src/features/receipts/domain/ports/receipt-image-share.port";
import { ExpoReceiptImageShareService } from "@/src/features/receipts/infrastructure/services/receipt-image-share.service";
import { WebReceiptImageShareService } from "@/src/features/receipts/infrastructure/services/web-receipt-image-share.service";
import { Platform } from "react-native";

/**
 * En web se dispara la autodescarga de la imagen.
 * En nativo se descarga a la caché y se comparte con `expo-sharing`.
 */
export function createReceiptImageShareService(): ReceiptImageSharePort {
  if (Platform.OS === "web") {
    return new WebReceiptImageShareService();
  }

  return new ExpoReceiptImageShareService();
}
