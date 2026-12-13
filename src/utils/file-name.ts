const DEFAULT_FILE_NAME = "cfdi";

/** Deja solo caracteres seguros para nombrar un archivo. */
export const sanitizeFileName = (value: string): string => {
  const sanitized = value
    .trim()
    .replace(/[^A-Za-z0-9._-]/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[.-]+/, "")
    .replace(/[.-]+$/, "");

  return sanitized || DEFAULT_FILE_NAME;
};
