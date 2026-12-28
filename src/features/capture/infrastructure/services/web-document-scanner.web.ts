import type { CornerPoints, Scanner } from "scanic";
import {
  WEB_SCAN_DETECTOR,
  WEB_SCAN_JPEG_QUALITY,
  WEB_SCAN_LIBRARY_URL,
  WEB_SCAN_MAX_IMAGE_DIMENSION,
  WEB_SCAN_ML_ASSET_BASE_URL,
  WEB_SCAN_ML_FETCH_TIMEOUT_MS,
  WEB_SCAN_ML_MIN_SCORE,
} from "./web-document-scanner.constants";
import type {
  WebCornerEditorHandle,
  WebCornerEditorOptions,
  WebDocumentDetection,
  WebDocumentExtraction,
  WebScanCorners,
} from "./web-document-scanner.types";

let scanicPromise: Promise<typeof import("scanic")> | null = null;
let mlScannerPromise: Promise<Scanner> | null = null;
let extractScannerPromise: Promise<Scanner> | null = null;
let scanQueue: Promise<unknown> = Promise.resolve();
let activeLiveScan: Promise<unknown> | null = null;

const ML_OPTIONS = {
  assetBaseUrl: WEB_SCAN_ML_ASSET_BASE_URL,
  modelFetchTimeoutMs: WEB_SCAN_ML_FETCH_TIMEOUT_MS,
  minScore: WEB_SCAN_ML_MIN_SCORE,
  numThreads: 1,
} as const;

async function loadScanic(): Promise<typeof import("scanic")> {
  if (!scanicPromise) {
    const baseUrl =
      typeof window !== "undefined" ? window.location.href : WEB_SCAN_LIBRARY_URL;
    const moduleUrl = new URL(WEB_SCAN_LIBRARY_URL, baseUrl).href;
    scanicPromise = (
      import(/* webpackIgnore: true */ moduleUrl) as Promise<
        typeof import("scanic")
      >
    ).catch((error) => {
      scanicPromise = null;
      throw error;
    });
  }
  return scanicPromise;
}

function runSerialized<T>(task: () => Promise<T>): Promise<T> {
  const run = scanQueue.catch(() => undefined).then(task);
  scanQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function waitForActiveLiveScan(): Promise<void> {
  const pending = activeLiveScan;
  if (!pending) return;
  await pending.catch(() => undefined);
}

async function getMlScanner(): Promise<Scanner> {
  if (!mlScannerPromise) {
    mlScannerPromise = (async () => {
      const scanic = await loadScanic();
      const scanner = new scanic.Scanner({
        detector: WEB_SCAN_DETECTOR,
        mode: "detect",
        output: "canvas",
        ml: ML_OPTIONS,
      });
      await scanner.initialize();
      return scanner;
    })().catch((error) => {
      mlScannerPromise = null;
      throw error;
    });
  }
  return mlScannerPromise;
}

async function getExtractScanner(): Promise<Scanner> {
  if (!extractScannerPromise) {
    extractScannerPromise = (async () => {
      const scanic = await loadScanic();
      const scanner = new scanic.Scanner({
        detector: "classical",
        mode: "extract",
        output: "canvas",
      });
      await scanner.initialize();
      return scanner;
    })().catch((error) => {
      extractScannerPromise = null;
      throw error;
    });
  }
  return extractScannerPromise;
}

function defaultInsetCorners(
  width: number,
  height: number,
  insetRatio = 0.06,
): CornerPoints {
  const inset = Math.max(8, Math.min(width, height) * insetRatio);
  return {
    topLeft: { x: inset, y: inset },
    topRight: { x: width - inset, y: inset },
    bottomRight: { x: width - inset, y: height - inset },
    bottomLeft: { x: inset, y: height - inset },
  };
}

function toScanCorners(corners: CornerPoints): WebScanCorners {
  return {
    topLeft: { x: corners.topLeft.x, y: corners.topLeft.y },
    topRight: { x: corners.topRight.x, y: corners.topRight.y },
    bottomRight: { x: corners.bottomRight.x, y: corners.bottomRight.y },
    bottomLeft: { x: corners.bottomLeft.x, y: corners.bottomLeft.y },
  };
}

async function verifyMlScanner(scanner: Scanner): Promise<void> {
  const probe = document.createElement("canvas");
  probe.width = 64;
  probe.height = 64;
  const context = probe.getContext("2d");
  if (!context) {
    throw new Error("No se pudo preparar el detector de documentos.");
  }
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, probe.width, probe.height);

  await runSerialized(async () => {
    await waitForActiveLiveScan();
    await scanner.scan(probe, {
      detector: WEB_SCAN_DETECTOR,
      mode: "detect",
      output: "canvas",
      ml: ML_OPTIONS,
    });
  });
}

export async function warmUpWebDocumentScanner(): Promise<void> {
  const scanner = await getMlScanner();
  try {
    await verifyMlScanner(scanner);
  } catch (error) {
    mlScannerPromise = null;
    throw error;
  }
}

export async function detectDocumentInVideo(
  video: HTMLVideoElement,
): Promise<WebDocumentDetection> {
  try {
    const scanner = await getMlScanner();
    const scanPromise = scanner.scan(video, { mode: "detect" });
    activeLiveScan = scanPromise;
    try {
      const result = await scanPromise;
      return {
        success: Boolean(result.success && result.corners),
        corners: result.corners ? toScanCorners(result.corners) : null,
        confidence: result.confidence ?? null,
        isValid: result.isValid ?? null,
        message: result.message,
      };
    } finally {
      if (activeLiveScan === scanPromise) {
        activeLiveScan = null;
      }
    }
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo cargar el detector de documentos";
    return {
      success: false,
      corners: null,
      confidence: null,
      isValid: null,
      message,
      fatalError: message,
    };
  }
}

export function constrainCanvasToMaxDimension(
  canvas: HTMLCanvasElement,
  maxDimension = WEB_SCAN_MAX_IMAGE_DIMENSION,
): HTMLCanvasElement {
  const longestSide = Math.max(canvas.width, canvas.height);
  if (!canvas.width || !canvas.height || longestSide <= maxDimension) {
    return canvas;
  }

  const scale = maxDimension / longestSide;
  const width = Math.max(1, Math.round(canvas.width * scale));
  const height = Math.max(1, Math.round(canvas.height * scale));
  const constrained = document.createElement("canvas");
  constrained.width = width;
  constrained.height = height;

  const context = constrained.getContext("2d", { alpha: false });
  if (!context) return canvas;

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(canvas, 0, 0, width, height);
  return constrained;
}

export async function extractDocumentWithMl(
  source: HTMLCanvasElement,
  maxDimension = WEB_SCAN_MAX_IMAGE_DIMENSION,
): Promise<WebDocumentExtraction | null> {
  try {
    const scanner = await getMlScanner();
    const result = await runSerialized(async () => {
      await waitForActiveLiveScan();
      return scanner.scan(source, {
        detector: WEB_SCAN_DETECTOR,
        mode: "extract",
        output: "canvas",
        ml: ML_OPTIONS,
      });
    });

    if (
      !result.success ||
      !(result.output instanceof HTMLCanvasElement) ||
      !result.corners
    ) {
      return null;
    }

    const raw = result.output;
    const constrained = constrainCanvasToMaxDimension(raw, maxDimension);
    if (constrained !== raw) {
      releaseCanvas(raw);
    }
    return {
      canvas: constrained,
      corners: toScanCorners(result.corners),
    };
  } catch (error) {
    console.warn(
      "[capture] No se pudo extraer el documento con ML en web",
      error,
    );
    return null;
  }
}

export async function extractDocumentFromCanvas(
  source: HTMLCanvasElement,
  corners: WebScanCorners | null,
  maxDimension = WEB_SCAN_MAX_IMAGE_DIMENSION,
): Promise<HTMLCanvasElement | null> {
  if (!corners) return null;

  try {
    const scanner = await getExtractScanner();
    const result = await runSerialized(async () => {
      await waitForActiveLiveScan();
      return scanner.extract(source, corners as CornerPoints, {
        detector: "classical",
        output: "canvas",
      });
    });

    if (!result.success || !(result.output instanceof HTMLCanvasElement)) {
      return null;
    }

    const raw = result.output;
    const constrained = constrainCanvasToMaxDimension(raw, maxDimension);
    if (constrained !== raw) {
      releaseCanvas(raw);
    }
    return constrained;
  } catch (error) {
    console.warn("[capture] No se pudo extraer el documento en web", error);
    return null;
  }
}

export function videoFrameToCanvas(
  video: HTMLVideoElement,
  maxDimension = WEB_SCAN_MAX_IMAGE_DIMENSION,
): HTMLCanvasElement | null {
  if (!video.videoWidth || !video.videoHeight) return null;

  const scale = Math.min(
    1,
    maxDimension / Math.max(video.videoWidth, video.videoHeight),
  );
  const width = Math.max(1, Math.round(video.videoWidth * scale));
  const height = Math.max(1, Math.round(video.videoHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d", { alpha: false });
  if (!context) {
    releaseCanvas(canvas);
    return null;
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(video, 0, 0, width, height);
  return canvas;
}

export async function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
): Promise<Blob | null> {
  if (!canvas.width || !canvas.height) return null;

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", WEB_SCAN_JPEG_QUALITY);
  });
}

export function releaseCanvas(canvas: HTMLCanvasElement | null | undefined): void {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

export async function createWebCornerEditor(
  options: WebCornerEditorOptions,
): Promise<WebCornerEditorHandle | null> {
  try {
    const scanic = await loadScanic();
    const initialCorners =
      options.corners ??
      defaultInsetCorners(options.image.width, options.image.height);
    const editor = scanic.createCornerEditor({
      container: options.container,
      image: options.image,
      corners: initialCorners,
      magnifier: { enabled: true },
      toolbar: {
        enabled: true,
        labels: {
          reset: "Restablecer",
          cancel: "Cancelar",
          apply: "Aplicar",
        },
      },
      theme: {
        accent: "#3B82F6",
        edgeColor: "#60A5FA",
        mask: "rgba(2, 6, 23, 0.55)",
        handleColor: "#ffffff",
        handleRingColor: "#3B82F6",
        surface: "rgba(15, 23, 42, 0.92)",
        surfaceColor: "#e2e8f0",
        radius: "12px",
      },
      handleHitArea: 44,
      onConfirm: (corners) => options.onConfirm(toScanCorners(corners)),
      onCancel: options.onCancel,
    });

    return {
      destroy: () => editor.destroy(),
    };
  } catch (error) {
    console.warn("[capture] No se pudo crear el editor de bordes", error);
    return null;
  }
}
