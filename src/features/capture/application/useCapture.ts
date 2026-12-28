import { CaptureWebSource } from "@/src/features/capture/domain/enums/capture-web-source.enum";
import { CapturedImage } from "@/src/features/capture/domain/value_objects/captured-image.value_object";
import { createCaptureService } from "@/src/features/capture/infrastructure/factories/capture-service.factory";
import { revokeCapturedImageUrls } from "@/src/features/capture/infrastructure/services/web-image-compressor";
import { CaptureImageError } from "@/src/shared/errors/CaptureImageError";
import { useCallback, useEffect, useState } from "react";

interface UseCaptureReturn {
  images: CapturedImage[];
  isCapturing: boolean;
  error: CaptureImageError | null;
  capture: (webSource?: CaptureWebSource) => Promise<CapturedImage[]>;
  hydrate: (images: CapturedImage[]) => void;
  reset: () => void;
}

export function useCapture(): UseCaptureReturn {
  const [images, setImages] = useState<CapturedImage[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState<CaptureImageError | null>(null);

  useEffect(() => {
    return () => {
      revokeCapturedImageUrls(images);
    };
  }, [images]);

  const capture = async (webSource?: CaptureWebSource) => {
    try {
      setIsCapturing(true);
      setError(null);
      const service = createCaptureService(webSource);
      const result = await service.capture();
      setImages(result);
      return result;
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Error getting images";
      const captureError = new CaptureImageError(message);
      setError(captureError);
      throw captureError;
    } finally {
      setIsCapturing(false);
    }
  };

  const hydrate = useCallback((nextImages: CapturedImage[]) => {
    setImages(nextImages);
    setError(null);
  }, []);

  const reset = () => {
    setImages([]);
    setError(null);
  };

  return { images, isCapturing, error, capture, hydrate, reset };
}
