import type { CsfFileCapturePort } from "@/src/features/fiscal-info/domain/ports/csf-file-capture.port";
import type { CsfFile } from "@/src/features/fiscal-info/domain/value_objects/csf-file.value_object";
import {
  clearPendingScan,
  markScanPending,
  type PendingScanImage,
} from "@/src/features/capture/infrastructure/services/pending-scan.store";
import {
  launchScanner,
  type ImageObject,
} from "@dariyd/react-native-document-scanner";

const DEFAULT_FILE_NAME = "constancia-fiscal.jpg";
const DEFAULT_MIME_TYPE = "image/jpeg";
const MAX_CSF_DIMENSION = 2400;

type ScannerImage = ImageObject | PendingScanImage | string | null | undefined;

export function toCsfFile(image: ScannerImage): CsfFile | null {
  if (!image) return null;

  if (typeof image === "string") {
    return {
      uri: image,
      fileName: DEFAULT_FILE_NAME,
      mimeType: DEFAULT_MIME_TYPE,
    };
  }

  if (!image.uri) return null;

  return {
    uri: image.uri,
    fileName: image.fileName ?? DEFAULT_FILE_NAME,
    mimeType: image.type ?? DEFAULT_MIME_TYPE,
    fileSize: image.fileSize,
  };
}

export class CsfNativeScannerService implements CsfFileCapturePort {
  async capture(): Promise<CsfFile | null> {
    markScanPending("csf");

    try {
      const result = await launchScanner({
        quality: 0.8,
        includeBase64: false,
        includeExif: false,
        maxWidth: MAX_CSF_DIMENSION,
        maxHeight: MAX_CSF_DIMENSION,
      });

      if (result?.error) {
        throw new Error(
          result.errorMessage ??
            "No fue posible escanear la constancia fiscal.",
        );
      }

      if (result?.didCancel) return null;

      return toCsfFile(result?.images?.[0]);
    } finally {
      clearPendingScan();
    }
  }
}
