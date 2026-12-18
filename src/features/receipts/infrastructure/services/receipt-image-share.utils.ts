import { sanitizeFileName } from "@/src/utils/file-name";

interface ReceiptImageShareType {
  mimeType: string;
  UTI: string;
}

const IMAGE_TYPE_BY_EXTENSION: Record<string, ReceiptImageShareType> = {
  jpg: { mimeType: "image/jpeg", UTI: "public.jpeg" },
  jpeg: { mimeType: "image/jpeg", UTI: "public.jpeg" },
  png: { mimeType: "image/png", UTI: "public.png" },
  webp: { mimeType: "image/webp", UTI: "org.webmproject.webp" },
  gif: { mimeType: "image/gif", UTI: "com.compuserve.gif" },
  heic: { mimeType: "image/heic", UTI: "public.heic" },
  heif: { mimeType: "image/heif", UTI: "public.heif" },
};

const DEFAULT_IMAGE_EXTENSION = "jpg";

export const inferReceiptImageExtension = (imageUrl: string): string => {
  const pathWithoutQuery = imageUrl.split(/[?#]/, 1)[0] ?? "";
  const match = pathWithoutQuery.match(/\.([A-Za-z0-9]+)$/);
  const extension = match?.[1]?.toLowerCase();

  if (extension && extension in IMAGE_TYPE_BY_EXTENSION) {
    return extension === "jpeg" ? "jpg" : extension;
  }

  return DEFAULT_IMAGE_EXTENSION;
};

const ensureImageExtension = (fileName: string, fallbackExtension: string) => {
  const lowerCaseName = fileName.toLowerCase();
  const hasImageExtension = Object.keys(IMAGE_TYPE_BY_EXTENSION).some((ext) =>
    lowerCaseName.endsWith(`.${ext}`),
  );

  return hasImageExtension ? fileName : `${fileName}.${fallbackExtension}`;
};

export const buildReceiptImageFileName = (
  receiptUuid: string,
  imageUrl: string,
  explicitFileName?: string,
): string => {
  const extension = inferReceiptImageExtension(imageUrl);

  if (explicitFileName?.trim()) {
    return ensureImageExtension(sanitizeFileName(explicitFileName), extension);
  }

  return `ticket-${sanitizeFileName(receiptUuid)}.${extension}`;
};

export const getReceiptImageShareType = (
  fileName: string,
): ReceiptImageShareType => {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";

  return (
    IMAGE_TYPE_BY_EXTENSION[extension] ??
    IMAGE_TYPE_BY_EXTENSION[DEFAULT_IMAGE_EXTENSION]
  );
};
