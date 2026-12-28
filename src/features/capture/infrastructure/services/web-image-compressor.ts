export const WEB_MAX_IMAGE_DIMENSION = 2048;
export const WEB_IMAGE_QUALITY = 0.8;

export interface CompressedWebImage {
  blob: Blob;
  width: number;
  height: number;
  mimeType: string;
  fileName: string;
}

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  dispose: () => void;
}

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      let bitmap: ImageBitmap;
      try {
        bitmap = await createImageBitmap(file, {
          imageOrientation: "from-image",
        });
      } catch {
        bitmap = await createImageBitmap(file);
      }

      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        dispose: () => bitmap.close(),
      };
    } catch {
      // Fallback a HTMLImageElement si el navegador no puede decodificar el bitmap.
    }
  }

  const objectUrl = URL.createObjectURL(file);
  let image: HTMLImageElement;

  try {
    image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("No se pudo decodificar la imagen"));
      element.src = objectUrl;
    });
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }

  return {
    source: image,
    width: image.naturalWidth || image.width,
    height: image.naturalHeight || image.height,
    dispose: () => {
      image.src = "";
      URL.revokeObjectURL(objectUrl);
    },
  };
}

function toJpegFileName(name: string | null | undefined): string {
  if (!name) return "image.jpg";
  const base = name.replace(/\.[^.]+$/, "");
  return `${base || "image"}.jpg`;
}

export async function compressImageFile(
  file: File,
): Promise<CompressedWebImage | null> {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    return null;
  }

  let decoded: DecodedImage | null = null;
  let canvas: HTMLCanvasElement | null = null;

  try {
    decoded = await decodeImage(file);

    if (!decoded.width || !decoded.height) return null;

    const scale = Math.min(
      1,
      WEB_MAX_IMAGE_DIMENSION / Math.max(decoded.width, decoded.height),
    );
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return null;

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(decoded.source, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas?.toBlob(resolve, "image/jpeg", WEB_IMAGE_QUALITY);
    });

    if (!blob) return null;

    return {
      blob,
      width,
      height,
      mimeType: "image/jpeg",
      fileName: toJpegFileName(file.name),
    };
  } catch (error) {
    console.warn("[capture] No se pudo comprimir la imagen en web", error);
    return null;
  } finally {
    decoded?.dispose();
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}

export function revokeCapturedImageUrls(
  images: ReadonlyArray<{ uri: string }>,
): void {
  if (
    typeof URL === "undefined" ||
    typeof URL.revokeObjectURL !== "function"
  ) {
    return;
  }

  for (const image of images) {
    if (image.uri?.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(image.uri);
      } catch {
        // Ignorar URLs ya revocadas o inválidas.
      }
    }
  }
}
