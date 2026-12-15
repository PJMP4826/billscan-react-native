import { ImageCapturePort } from "@/src/features/capture/domain/ports/image-capture.port";
import { CapturedImage } from "@/src/features/capture/domain/value_objects/captured-image.value_object";

import {
  ImageObject,
  launchScanner,
} from "@dariyd/react-native-document-scanner";

import {
  clearPendingScan,
  markScanPending,
  type PendingScanImage,
} from "@/src/features/capture/infrastructure/services/pending-scan.store";

const MAX_IMAGE_DIMENSION = 2048;

type ScannerImage = ImageObject | PendingScanImage;

export function toCapturedImages(
  images: ScannerImage[] | undefined,
): CapturedImage[] {
  return (images ?? [])
    .filter((image) => Boolean(image?.uri))
    .map((image) => ({
      uri: image.uri,
      width: image.width ?? 0,
      height: image.height ?? 0,
      mimeType: image.type ?? "image/jpeg",
      fileName: image.fileName ?? "scan.jpg",
      fileSize: image.fileSize,
      base64: image.base64,
      exif: image.exif,
    }));
}

export class NativeScannerService implements ImageCapturePort {
  async capture(): Promise<CapturedImage[]> {
    markScanPending("capture");

    try {
      const result = await launchScanner({
        quality: 0.8,
        includeBase64: false,
        includeExif: true,
        galleryImportAllowed: true,
        scannerMode: "base",
        maxWidth: MAX_IMAGE_DIMENSION,
        maxHeight: MAX_IMAGE_DIMENSION,
      });

      if (result?.error) {
        throw new Error(
          result.errorMessage ?? "No se pudo escanear el documento.",
        );
      }

      if (result?.didCancel) return [];

      return toCapturedImages(result?.images);
    } finally {
      clearPendingScan();
    }
  }
}
