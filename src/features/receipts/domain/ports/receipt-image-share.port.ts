export interface ReceiptImageShareOptions {
  /** UUID del ticket; se usa para nombrar el archivo descargado. */
  receiptUuid: string;
  /** Nombre de archivo explícito. Si se omite, se deriva de `receiptUuid`. */
  fileName?: string;
}

export interface ReceiptImageSharePort {
  /**
   * En nativo descarga la imagen remota a almacenamiento local y la comparte
   * con otras apps. En web dispara la autodescarga de la imagen.
   */
  share(imageUrl: string, options: ReceiptImageShareOptions): Promise<void>;
}
