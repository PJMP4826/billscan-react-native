import { ReceiptUploadResponse } from "@/src/features/capture/domain/records/receipt-upload-response.record";
import { CapturedImage } from "@/src/features/capture/domain/value_objects/captured-image.value_object";
import { InvoiceUse } from "@/src/features/fiscal-info/domain/enums/invoice-use.enum";
import { TaxRegime } from "@/src/features/fiscal-info/domain/enums/tax-regime.enum";
import { client } from "@/src/shared/infrastructure/adapters/http-client";
import { Platform } from "react-native";

const buildFormData = async (
  images: CapturedImage[],
  auto_billing: boolean = false,
  uso_cfdi: InvoiceUse,
  regimen: TaxRegime,
): Promise<FormData> => {
  const formData = new FormData();

  for (const image of images) {
    if (Platform.OS === "web") {
      let blob: Blob | undefined = image.blob;
      if (!blob) {
        const response = await fetch(image.uri);
        blob = await response.blob();
      }
      if (!blob) {
        throw new Error("No se pudo preparar la imagen para enviar.");
      }
      formData.append("files[]", blob, image.fileName);
    } else {
      formData.append("files[]", {
        uri: image.uri,
        type: image.mimeType,
        name: image.fileName,
      } as any);
    }
  }

  formData.append("auto_billing", String(auto_billing));
  formData.append("uso_cfdi", String(uso_cfdi));
  formData.append("regimen", String(regimen));

  return formData;
};

export const receiptsApi = {
  upload: async (
    images: CapturedImage[],
    auto_billing: boolean,
    uso_cfdi: InvoiceUse,
    regimen: TaxRegime,
  ): Promise<ReceiptUploadResponse> => {
    const formData = await buildFormData(images, auto_billing, uso_cfdi, regimen);
    return client.post<ReceiptUploadResponse>("/receipts", formData);
  },
};
