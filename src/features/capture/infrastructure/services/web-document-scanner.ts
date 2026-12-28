import type {
  WebCornerEditorHandle,
  WebCornerEditorOptions,
  WebDocumentDetection,
  WebDocumentExtraction,
} from "./web-document-scanner.types";

export async function warmUpWebDocumentScanner(): Promise<void> {}

export async function detectDocumentInVideo(
  _video: HTMLVideoElement,
): Promise<WebDocumentDetection> {
  return {
    success: false,
    corners: null,
    confidence: null,
    isValid: null,
    message: "El escáner web no está disponible en esta plataforma",
  };
}

export async function extractDocumentFromCanvas(
  _source: HTMLCanvasElement,
  _corners: WebCornerEditorOptions["corners"],
  _maxDimension?: number,
): Promise<HTMLCanvasElement | null> {
  return null;
}

export async function extractDocumentWithMl(
  _source: HTMLCanvasElement,
  _maxDimension?: number,
): Promise<WebDocumentExtraction | null> {
  return null;
}

export async function createWebCornerEditor(
  _options: WebCornerEditorOptions,
): Promise<WebCornerEditorHandle | null> {
  return null;
}

export function videoFrameToCanvas(
  _video: HTMLVideoElement,
  _maxDimension?: number,
): HTMLCanvasElement | null {
  return null;
}

export function constrainCanvasToMaxDimension(
  canvas: HTMLCanvasElement,
  _maxDimension?: number,
): HTMLCanvasElement {
  return canvas;
}

export function releaseCanvas(canvas: HTMLCanvasElement | null | undefined): void {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

export async function canvasToJpegBlob(
  _canvas: HTMLCanvasElement,
): Promise<Blob | null> {
  return null;
}
