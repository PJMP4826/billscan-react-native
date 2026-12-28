import type { CapturedImage } from "@/src/features/capture/domain/value_objects/captured-image.value_object";
import {
  WEB_LIVE_DETECT_INTERVAL_MS,
  WEB_SCAN_MAX_IMAGE_DIMENSION,
} from "@/src/features/capture/infrastructure/services/web-document-scanner.constants";
import {
  canvasToJpegBlob,
  createWebCornerEditor,
  detectDocumentInVideo,
  extractDocumentFromCanvas,
  extractDocumentWithMl,
  releaseCanvas,
  videoFrameToCanvas,
  warmUpWebDocumentScanner,
} from "@/src/features/capture/infrastructure/services/web-document-scanner";
import type {
  WebCornerEditorHandle,
  WebDocumentDetection,
  WebScanCorners,
} from "@/src/features/capture/infrastructure/services/web-document-scanner.types";
import type { WebScannerModalProps } from "./web-scanner-modal.types";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ScannerPhase =
  | "initializing"
  | "live"
  | "extracting"
  | "review"
  | "adjusting"
  | "fallback"
  | "error";

interface ReviewState {
  previewUrl: string;
  blob: Blob;
  width: number;
  height: number;
  sourceCanvas: HTMLCanvasElement;
  corners: WebScanCorners | null;
  extracted: boolean;
}

function createDefaultCorners(
  width: number,
  height: number,
  insetRatio = 0.06,
): WebScanCorners {
  const inset = Math.max(8, Math.min(width, height) * insetRatio);
  return {
    topLeft: { x: inset, y: inset },
    topRight: { x: width - inset, y: inset },
    bottomRight: { x: width - inset, y: height - inset },
    bottomLeft: { x: inset, y: height - inset },
  };
}

function scaleCorners(
  corners: WebScanCorners,
  scaleX: number,
  scaleY: number,
): WebScanCorners {
  const scalePoint = (point: { x: number; y: number }) => ({
    x: point.x * scaleX,
    y: point.y * scaleY,
  });
  return {
    topLeft: scalePoint(corners.topLeft),
    topRight: scalePoint(corners.topRight),
    bottomRight: scalePoint(corners.bottomRight),
    bottomLeft: scalePoint(corners.bottomLeft),
  };
}

async function requestCameraStream(): Promise<MediaStream> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new Error(
      "Tu navegador no permite acceder a la cámara en este contexto. Puedes usar la captura del navegador.",
    );
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: "environment",
        width: { ideal: 1280 },
      },
    });
  } catch (error) {
    if (
      error instanceof DOMException &&
      (error.name === "OverconstrainedError" ||
        error.name === "ConstraintNotSatisfiedError" ||
        error.name === "TypeError")
    ) {
      return navigator.mediaDevices.getUserMedia({
        audio: false,
        video: true,
      });
    }
    throw error;
  }
}

function waitForVideoReady(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= 2 && video.videoWidth > 0) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve, reject) => {
    let timeoutId = 0;

    const cleanup = () => {
      if (timeoutId) {
        window.clearTimeout(timeoutId);
        timeoutId = 0;
      }
      video.removeEventListener("loadedmetadata", handleReady);
      video.removeEventListener("playing", handleReady);
      video.removeEventListener("canplay", handleReady);
    };

    const handleReady = () => {
      if (video.readyState >= 2 && video.videoWidth > 0) {
        cleanup();
        resolve();
      }
    };

    timeoutId = window.setTimeout(() => {
      cleanup();
      reject(new Error("La cámara tardó demasiado en iniciar. Intenta de nuevo."));
    }, 8000);

    video.addEventListener("loadedmetadata", handleReady);
    video.addEventListener("playing", handleReady);
    video.addEventListener("canplay", handleReady);
  });
}

function describeCameraError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") {
      return "No se otorgó permiso para usar la cámara. Revisa los permisos del navegador e intenta de nuevo.";
    }
    if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
      return "No encontramos una cámara disponible en este dispositivo.";
    }
    if (error.name === "NotReadableError" || error.name === "TrackStartError") {
      return "La cámara está siendo usada por otra aplicación o pestaña.";
    }
    if (error.name === "OverconstrainedError") {
      return "La cámara no soporta la configuración solicitada.";
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "No se pudo iniciar la cámara. Intenta de nuevo.";
}

function WebScannerSession({
  onClose,
  onFallbackToNativeCamera,
  onConfirm,
}: WebScannerModalProps) {
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<ScannerPhase>("initializing");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannerReady, setScannerReady] = useState(false);
  const [hasDocument, setHasDocument] = useState(false);
  const [processingLabel, setProcessingLabel] = useState(
    "Procesando documento…",
  );
  const [reviewState, setReviewState] = useState<ReviewState | null>(null);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);

  const phaseRef = useRef<ScannerPhase>("initializing");
  const mountedRef = useRef(true);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onConfirmRef = useRef(onConfirm);
  onConfirmRef.current = onConfirm;
  const onFallbackRef = useRef(onFallbackToNativeCamera);
  onFallbackRef.current = onFallbackToNativeCamera;

  const stageHostRef = useRef<View>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const loopTimerRef = useRef<number | null>(null);
  const loopRunningRef = useRef(false);
  const scanInFlightRef = useRef<Promise<WebDocumentDetection> | null>(null);
  const sessionIdRef = useRef(0);
  const lastCornersRef = useRef<WebScanCorners | null>(null);
  const hasDocRef = useRef(false);
  const fallbackTriggeredRef = useRef(false);

  const reviewRef = useRef<ReviewState | null>(null);
  const editorHostRef = useRef<View>(null);
  const editorRef = useRef<WebCornerEditorHandle | null>(null);
  const applyCornersRef = useRef<(corners: WebScanCorners) => Promise<void>>(
    async () => {},
  );

  const setPhaseSafe = useCallback((next: ScannerPhase) => {
    phaseRef.current = next;
    if (mountedRef.current) {
      setPhase(next);
    }
  }, []);

  const disposeReviewResources = useCallback(() => {
    const current = reviewRef.current;
    if (!current) return;
    if (current.previewUrl) {
      try {
        URL.revokeObjectURL(current.previewUrl);
      } catch {}
    }
    releaseCanvas(current.sourceCanvas);
    reviewRef.current = null;
  }, []);

  const replaceReview = useCallback((next: ReviewState) => {
    const previous = reviewRef.current;
    if (previous) {
      if (previous.previewUrl !== next.previewUrl) {
        try {
          URL.revokeObjectURL(previous.previewUrl);
        } catch {}
      }
      if (previous.sourceCanvas !== next.sourceCanvas) {
        releaseCanvas(previous.sourceCanvas);
      }
    }
    reviewRef.current = next;
    if (mountedRef.current) {
      setReviewState(next);
    }
  }, []);

  const clearReview = useCallback(() => {
    disposeReviewResources();
    if (mountedRef.current) {
      setReviewState(null);
    }
  }, [disposeReviewResources]);

  const stopLoop = useCallback(() => {
    loopRunningRef.current = false;
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
  }, []);

  const stopCameraStream = useCallback(() => {
    const stream = streamRef.current;
    streamRef.current = null;
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {}
      }
    }
    const video = videoRef.current;
    if (video) {
      try {
        video.pause();
      } catch {}
      video.srcObject = null;
    }
  }, []);

  const triggerAutomaticFallback = useCallback(() => {
    if (fallbackTriggeredRef.current) return;
    fallbackTriggeredRef.current = true;
    sessionIdRef.current += 1;
    stopLoop();
    stopCameraStream();
    setPhaseSafe("fallback");
    void onFallbackRef.current();
  }, [setPhaseSafe, stopCameraStream, stopLoop]);

  const triggerAutomaticFallbackRef = useRef(triggerAutomaticFallback);
  triggerAutomaticFallbackRef.current = triggerAutomaticFallback;

  const drawOverlay = useCallback((corners: WebScanCorners | null) => {
    const host = stageHostRef.current as unknown as HTMLElement | null;
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!host || !video || !overlay) return;

    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bufferWidth = Math.max(1, Math.round(width * dpr));
    const bufferHeight = Math.max(1, Math.round(height * dpr));
    if (overlay.width !== bufferWidth) overlay.width = bufferWidth;
    if (overlay.height !== bufferHeight) overlay.height = bufferHeight;

    const context = overlay.getContext("2d");
    if (!context) return;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);

    if (!corners || !video.videoWidth || !video.videoHeight) return;

    const scale = Math.max(
      width / video.videoWidth,
      height / video.videoHeight,
    );
    const offsetX = (width - video.videoWidth * scale) / 2;
    const offsetY = (height - video.videoHeight * scale) / 2;
    const mapPoint = (point: { x: number; y: number }) => ({
      x: offsetX + point.x * scale,
      y: offsetY + point.y * scale,
    });
    const points = [
      mapPoint(corners.topLeft),
      mapPoint(corners.topRight),
      mapPoint(corners.bottomRight),
      mapPoint(corners.bottomLeft),
    ];

    const minSide = Math.min(
      Math.hypot(
        points[1].x - points[0].x,
        points[1].y - points[0].y,
      ),
      Math.hypot(
        points[3].x - points[0].x,
        points[3].y - points[0].y,
      ),
    );
    const arm = Math.max(14, Math.min(minSide * 0.18, 48));

    const tracePage = () => {
      context.moveTo(points[0].x, points[0].y);
      for (let index = 1; index < points.length; index += 1) {
        context.lineTo(points[index].x, points[index].y);
      }
      context.closePath();
    };

    context.save();

    context.beginPath();
    context.rect(0, 0, width, height);
    tracePage();
    context.fillStyle = "rgba(7, 8, 12, 0.42)";
    context.fill("evenodd");

    context.beginPath();
    tracePage();
    context.fillStyle = "rgba(129, 140, 248, 0.08)";
    context.fill();
    context.lineWidth = 1.25;
    context.strokeStyle = "rgba(255, 255, 255, 0.55)";
    context.stroke();

    const cornerDefs: Array<[number, number, number]> = [
      [0, 1, 3],
      [1, 0, 2],
      [2, 1, 3],
      [3, 0, 2],
    ];

    context.lineCap = "round";
    context.lineJoin = "round";

    for (const [pointIndex, firstIndex, secondIndex] of cornerDefs) {
      const point = points[pointIndex];
      const first = points[firstIndex];
      const second = points[secondIndex];
      const firstX = first.x - point.x;
      const firstY = first.y - point.y;
      const firstLength = Math.hypot(firstX, firstY) || 1;
      const secondX = second.x - point.x;
      const secondY = second.y - point.y;
      const secondLength = Math.hypot(secondX, secondY) || 1;

      const ax = point.x + (firstX / firstLength) * arm;
      const ay = point.y + (firstY / firstLength) * arm;
      const bx = point.x + (secondX / secondLength) * arm;
      const by = point.y + (secondY / secondLength) * arm;

      context.beginPath();
      context.moveTo(ax, ay);
      context.lineTo(point.x, point.y);
      context.lineTo(bx, by);
      context.lineWidth = 3.5;
      context.strokeStyle = "#ffffff";
      context.shadowColor = "rgba(129, 140, 248, 0.9)";
      context.shadowBlur = 10;
      context.stroke();
      context.shadowBlur = 0;
    }

    context.restore();
  }, []);

  const applyDetection = useCallback(
    (detection: WebDocumentDetection) => {
      if (detection.success && detection.corners) {
        lastCornersRef.current = detection.corners;
        if (!hasDocRef.current) {
          hasDocRef.current = true;
          setHasDocument(true);
        }
        drawOverlay(detection.corners);
        return;
      }

      if (hasDocRef.current) {
        hasDocRef.current = false;
        setHasDocument(false);
      }
      lastCornersRef.current = null;
      drawOverlay(null);
    },
    [drawOverlay],
  );

  const applyDetectionRef = useRef(applyDetection);
  applyDetectionRef.current = applyDetection;

  const startDetectionLoop = useCallback(
    (sessionId: number) => {
      stopLoop();
      loopRunningRef.current = true;

      const tick = async () => {
        if (
          !loopRunningRef.current ||
          sessionIdRef.current !== sessionId ||
          !mountedRef.current ||
          phaseRef.current !== "live"
        ) {
          return;
        }

        const tickStartedAt = performance.now();
        const scheduleNext = (elapsedMs = 0) => {
          if (
            !loopRunningRef.current ||
            sessionIdRef.current !== sessionId
          ) {
            return;
          }
          const hidden =
            typeof document !== "undefined" && document.hidden;
          const delay = hidden
            ? 500
            : Math.max(0, WEB_LIVE_DETECT_INTERVAL_MS - elapsedMs);
          loopTimerRef.current = window.setTimeout(
            () => {
              void tick();
            },
            delay,
          );
        };

        const video = videoRef.current;
        if (
          !video ||
          video.readyState < 2 ||
          video.videoWidth === 0 ||
          (typeof document !== "undefined" && document.hidden)
        ) {
          scheduleNext();
          return;
        }

        if (scanInFlightRef.current) {
          scheduleNext();
          return;
        }

        const scanPromise = detectDocumentInVideo(video);
        scanInFlightRef.current = scanPromise;
        try {
          const detection = await scanPromise;
          if (
            loopRunningRef.current &&
            sessionIdRef.current === sessionId &&
            mountedRef.current &&
            phaseRef.current === "live"
          ) {
            if (detection.fatalError) {
              triggerAutomaticFallbackRef.current();
              return;
            }
            applyDetectionRef.current(detection);
          }
        } catch (error) {
          console.warn("[capture] Error en la detección web", error);
          if (
            loopRunningRef.current &&
            sessionIdRef.current === sessionId &&
            mountedRef.current &&
            phaseRef.current === "live"
          ) {
            triggerAutomaticFallbackRef.current();
          }
        } finally {
          if (scanInFlightRef.current === scanPromise) {
            scanInFlightRef.current = null;
          }
          scheduleNext(performance.now() - tickStartedAt);
        }
      };

      void tick();
    },
    [stopLoop],
  );

  const startCameraSession = useCallback(async () => {
    const sessionId = ++sessionIdRef.current;
    stopLoop();
    stopCameraStream();
    fallbackTriggeredRef.current = false;
    setCameraError(null);
    setScannerReady(false);
    setHasDocument(false);
    hasDocRef.current = false;
    lastCornersRef.current = null;
    drawOverlay(null);
    setPhaseSafe("initializing");

    const video = videoRef.current;
    if (!video) {
      setCameraError("No se pudo inicializar la vista de cámara.");
      setPhaseSafe("error");
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        "Tu navegador no permite usar la cámara en este contexto. Puedes usar la captura del navegador.",
      );
      setPhaseSafe("error");
      return;
    }

    const warmupPromise = warmUpWebDocumentScanner()
      .then(() => ({ ok: true as const }))
      .catch((error: unknown) => ({ ok: false as const, error }));

    let stream: MediaStream;
    try {
      stream = await requestCameraStream();
    } catch (error) {
      if (sessionIdRef.current !== sessionId || !mountedRef.current) return;
      stopCameraStream();
      setCameraError(describeCameraError(error));
      setPhaseSafe("error");
      return;
    }

    if (sessionIdRef.current !== sessionId || !mountedRef.current) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {}
      }
      return;
    }

    streamRef.current = stream;
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "");
    video.setAttribute("autoplay", "");

    try {
      await waitForVideoReady(video);
      if (sessionIdRef.current !== sessionId || !mountedRef.current) {
        stopCameraStream();
        return;
      }
      try {
        await video.play();
      } catch {}
      if (sessionIdRef.current !== sessionId || !mountedRef.current) {
        stopCameraStream();
        return;
      }

      setPhaseSafe("live");
      drawOverlay(null);

      const warmupResult = await warmupPromise;
      if (sessionIdRef.current !== sessionId || !mountedRef.current) {
        stopCameraStream();
        return;
      }
      if (!warmupResult.ok) {
        console.warn(
          "[capture] No se pudo iniciar el detector ML",
          warmupResult.error,
        );
        triggerAutomaticFallback();
        return;
      }

      setScannerReady(true);
      startDetectionLoop(sessionId);
    } catch (error) {
      if (sessionIdRef.current !== sessionId || !mountedRef.current) {
        stopCameraStream();
        return;
      }
      stopCameraStream();
      setCameraError(describeCameraError(error));
      setPhaseSafe("error");
    }
  }, [
    drawOverlay,
    setPhaseSafe,
    startDetectionLoop,
    stopCameraStream,
    stopLoop,
    triggerAutomaticFallback,
  ]);

  const handleShutter = useCallback(() => {
    if (phaseRef.current !== "live") return;
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    sessionIdRef.current += 1;
    stopLoop();
    const pendingDetection = scanInFlightRef.current;

    const frameCanvas = videoFrameToCanvas(
      video,
      WEB_SCAN_MAX_IMAGE_DIMENSION,
    );
    if (!frameCanvas) return;

    const scaleX = frameCanvas.width / video.videoWidth;
    const scaleY = frameCanvas.height / video.videoHeight;
    const liveCorners = lastCornersRef.current;
    const fallbackCorners = liveCorners
      ? scaleCorners(liveCorners, scaleX, scaleY)
      : null;

    stopCameraStream();
    lastCornersRef.current = null;
    hasDocRef.current = false;
    setHasDocument(false);
    drawOverlay(null);
    setProcessingLabel("Procesando documento…");
    setReviewNotice(null);
    setPhaseSafe("extracting");

    void (async () => {
      try {
        if (pendingDetection) {
          await pendingDetection.catch(() => undefined);
        }
        let outputCanvas: HTMLCanvasElement | null = null;
        let finalCorners = fallbackCorners;

        try {
          const mlExtraction = await extractDocumentWithMl(
            frameCanvas,
            WEB_SCAN_MAX_IMAGE_DIMENSION,
          );
          if (mlExtraction) {
            outputCanvas = mlExtraction.canvas;
            finalCorners = mlExtraction.corners;
          }
        } catch {
          outputCanvas = null;
        }

        if (!outputCanvas && fallbackCorners) {
          try {
            outputCanvas = await extractDocumentFromCanvas(
              frameCanvas,
              fallbackCorners,
              WEB_SCAN_MAX_IMAGE_DIMENSION,
            );
          } catch {
            outputCanvas = null;
          }
        }

        let blob: Blob | null = null;
        let width = frameCanvas.width;
        let height = frameCanvas.height;
        let extracted = false;

        if (outputCanvas) {
          blob = await canvasToJpegBlob(outputCanvas);
          if (blob) {
            width = outputCanvas.width;
            height = outputCanvas.height;
            extracted = true;
          }
          releaseCanvas(outputCanvas);
        }

        if (!blob) {
          blob = await canvasToJpegBlob(frameCanvas);
        }

        if (!mountedRef.current) {
          releaseCanvas(frameCanvas);
          return;
        }

        if (!blob) {
          releaseCanvas(frameCanvas);
          setCameraError("No se pudo procesar la foto. Intenta de nuevo.");
          setPhaseSafe("error");
          return;
        }

        const previewUrl = URL.createObjectURL(blob);
        replaceReview({
          previewUrl,
          blob,
          width,
          height,
          sourceCanvas: frameCanvas,
          corners: finalCorners,
          extracted,
        });
        setReviewNotice(
          !extracted
            ? finalCorners
              ? "No se pudo recortar automáticamente. Puedes ajustar las esquinas o usar la foto completa."
              : "No detectamos el documento. Puedes ajustar las esquinas o usar la foto completa."
            : null,
        );
        setPhaseSafe("review");
      } catch (error) {
        console.warn("[capture] No se pudo procesar la captura web", error);
        if (!mountedRef.current) return;
        releaseCanvas(frameCanvas);
        setCameraError("No se pudo procesar la foto. Intenta de nuevo.");
        setPhaseSafe("error");
      }
    })();
  }, [
    drawOverlay,
    replaceReview,
    setPhaseSafe,
    stopCameraStream,
    stopLoop,
  ]);

  const handleApplyCorners = useCallback(
    async (corners: WebScanCorners) => {
      const current = reviewRef.current;
      if (!current) {
        setPhaseSafe("review");
        return;
      }

      setPhaseSafe("extracting");
      setProcessingLabel("Aplicando ajuste…");
      setReviewNotice(null);

      let outputCanvas: HTMLCanvasElement | null = null;
      try {
        outputCanvas = await extractDocumentFromCanvas(
          current.sourceCanvas,
          corners,
          WEB_SCAN_MAX_IMAGE_DIMENSION,
        );
      } catch {
        outputCanvas = null;
      }

      if (!mountedRef.current) {
        releaseCanvas(outputCanvas);
        return;
      }

      if (!outputCanvas) {
        setPhaseSafe("review");
        setReviewNotice(
          "No se pudo aplicar el ajuste. Intenta de nuevo o usa la foto actual.",
        );
        return;
      }

      const width = outputCanvas.width;
      const height = outputCanvas.height;
      const blob = await canvasToJpegBlob(outputCanvas);
      releaseCanvas(outputCanvas);

      if (!mountedRef.current) return;

      if (!blob) {
        setPhaseSafe("review");
        setReviewNotice(
          "No se pudo procesar la imagen ajustada. Intenta de nuevo.",
        );
        return;
      }

      const previewUrl = URL.createObjectURL(blob);
      replaceReview({
        previewUrl,
        blob,
        width,
        height,
        sourceCanvas: current.sourceCanvas,
        corners,
        extracted: true,
      });
      setPhaseSafe("review");
    },
    [replaceReview, setPhaseSafe],
  );

  applyCornersRef.current = handleApplyCorners;

  const handleRetake = useCallback(() => {
    clearReview();
    setReviewNotice(null);
    setProcessingLabel("Procesando documento…");
    setCameraError(null);
    void startCameraSession();
  }, [clearReview, startCameraSession]);

  const handleOpenAdjust = useCallback(() => {
    setReviewNotice(null);
    setPhaseSafe("adjusting");
  }, [setPhaseSafe]);

  const handleConfirmReview = useCallback(() => {
    const current = reviewRef.current;
    if (!current) return;
    const uri = URL.createObjectURL(current.blob);
    const image: CapturedImage = {
      uri,
      width: current.width,
      height: current.height,
      mimeType: "image/jpeg",
      fileName: `scan-${Date.now()}.jpg`,
      fileSize: current.blob.size,
      blob: current.blob,
    };
    onConfirmRef.current(image);
  }, []);

  const handleClose = useCallback(() => {
    if (
      phaseRef.current === "extracting" ||
      phaseRef.current === "fallback"
    ) {
      return;
    }
    onCloseRef.current();
  }, []);

  const handleFallback = useCallback(() => {
    fallbackTriggeredRef.current = true;
    sessionIdRef.current += 1;
    stopLoop();
    stopCameraStream();
    setPhaseSafe("fallback");
    void onFallbackRef.current();
  }, [setPhaseSafe, stopCameraStream, stopLoop]);

  useEffect(() => {
    mountedRef.current = true;
    const host = stageHostRef.current as unknown as HTMLElement | null;
    if (!host) {
      setCameraError("No se pudo inicializar la vista de cámara.");
      setPhaseSafe("error");
      return;
    }

    const video = document.createElement("video");
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "");
    video.setAttribute("autoplay", "");
    video.setAttribute("webkit-playsinline", "");
    Object.assign(video.style, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      objectFit: "cover",
      backgroundColor: "#000000",
    });

    const overlay = document.createElement("canvas");
    Object.assign(overlay.style, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      pointerEvents: "none",
    });

    host.appendChild(video);
    host.appendChild(overlay);
    videoRef.current = video;
    overlayRef.current = overlay;

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (phaseRef.current === "live") {
              drawOverlay(lastCornersRef.current);
            }
          })
        : null;
    resizeObserver?.observe(host);

    const handleVisibility = () => {
      if (document.hidden) {
        if (phaseRef.current === "live") {
          sessionIdRef.current += 1;
          stopLoop();
          stopCameraStream();
        }
        return;
      }
      if (phaseRef.current === "live" && !streamRef.current) {
        void startCameraSession();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (
        phaseRef.current === "adjusting" ||
        phaseRef.current === "extracting"
      ) {
        return;
      }
      onCloseRef.current();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("keydown", handleKeyDown);
    void startCameraSession();

    return () => {
      mountedRef.current = false;
      sessionIdRef.current += 1;
      resizeObserver?.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("keydown", handleKeyDown);
      stopLoop();
      stopCameraStream();
      editorRef.current?.destroy();
      editorRef.current = null;
      disposeReviewResources();
      if (video.parentNode) video.parentNode.removeChild(video);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (videoRef.current === video) videoRef.current = null;
      if (overlayRef.current === overlay) overlayRef.current = null;
    };
  }, [
    disposeReviewResources,
    drawOverlay,
    setPhaseSafe,
    startCameraSession,
    stopCameraStream,
    stopLoop,
  ]);

  useEffect(() => {
    if (phase !== "adjusting") return;
    const current = reviewRef.current;
    const host =
      editorHostRef.current as unknown as HTMLElement | null;
    if (!current || !host) return;

    let cancelled = false;
    const initialCorners =
      current.corners ??
      createDefaultCorners(
        current.sourceCanvas.width,
        current.sourceCanvas.height,
      );

    void createWebCornerEditor({
      container: host,
      image: current.sourceCanvas,
      corners: initialCorners,
      onConfirm: (corners) => {
        if (!cancelled) {
          void applyCornersRef.current(corners);
        }
      },
      onCancel: () => {
        if (!cancelled) {
          setPhaseSafe("review");
        }
      },
    }).then((handle) => {
      if (cancelled || !mountedRef.current) {
        handle?.destroy();
        return;
      }
      if (!handle) {
        setReviewNotice(
          "No se pudo abrir el ajuste de bordes. Puedes usar la foto actual o volver a tomar.",
        );
        setPhaseSafe("review");
        return;
      }
      editorRef.current = handle;
    });

    return () => {
      cancelled = true;
      editorRef.current?.destroy();
      editorRef.current = null;
    };
  }, [phase, setPhaseSafe]);

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={handleClose}
      statusBarTranslucent>
      <View style={styles.root}>
        <View ref={stageHostRef} style={styles.stageHost} />

        {phase === "initializing" || phase === "live" ? (
          <>
            <View
              pointerEvents="box-none"
              style={[styles.liveTop, { paddingTop: insets.top + 12 }]}>
              <Pressable
                style={styles.iconButton}
                onPress={handleClose}
                accessibilityRole="button"
                accessibilityLabel="Cerrar escáner">
                <Ionicons name="close" size={24} color="#ffffff" />
              </Pressable>
              <View style={styles.liveTitleWrap}>
                <Text style={styles.liveTitle}>Escanear recibo</Text>
              </View>
              <View style={styles.iconButtonSpacer} />
            </View>

            {phase === "initializing" ? (
              <View style={styles.centerPanel}>
                <ActivityIndicator color="#60A5FA" size="large" />
                <Text style={styles.centerText}>Iniciando cámara…</Text>
              </View>
            ) : null}

            {phase === "live" ? (
              <View
                pointerEvents="box-none"
                style={[
                  styles.liveBottom,
                  { paddingBottom: insets.bottom + 20 },
                ]}>
                <View
                  style={[
                    styles.hintPill,
                    hasDocument && styles.hintPillReady,
                  ]}>
                  <View
                    style={[
                      styles.hintDot,
                      hasDocument && styles.hintDotReady,
                    ]}
                  />
                  <Text style={styles.hintText}>
                    {!scannerReady
                      ? "Preparando escáner…"
                      : hasDocument
                        ? "Documento detectado"
                        : "Apunta al recibo y mantén los bordes visibles"}
                  </Text>
                </View>
                <Pressable
                  onPress={handleShutter}
                  style={({ pressed }) => [
                    styles.shutterOuter,
                    hasDocument && styles.shutterOuterReady,
                    pressed && styles.shutterPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Capturar foto">
                  <View style={styles.shutterInner} />
                </Pressable>
                <Text style={styles.liveCaption}>
                  {!scannerReady
                    ? "Puedes capturar y ajustar después"
                    : hasDocument
                      ? "Toca para capturar"
                      : "También puedes capturar y ajustar después"}
                </Text>
              </View>
            ) : null}
          </>
        ) : null}

        {phase === "extracting" ? (
          <View
            style={[
              styles.processingPanel,
              { paddingBottom: insets.bottom },
            ]}>
            <ActivityIndicator color="#60A5FA" size="large" />
            <Text style={styles.processingTitle}>{processingLabel}</Text>
            <Text style={styles.processingSubtitle}>
              Esto tarda solo un momento
            </Text>
          </View>
        ) : null}

        {phase === "fallback" ? (
          <View
            style={[
              styles.processingPanel,
              { paddingBottom: insets.bottom },
            ]}>
            <ActivityIndicator color="#60A5FA" size="large" />
            <Text style={styles.processingTitle}>
              Abriendo cámara del navegador…
            </Text>
            <Text style={styles.processingSubtitle}>
              No se pudo iniciar el detector de documentos
            </Text>
          </View>
        ) : null}

        {phase === "review" && reviewState ? (
          <View
            style={[
              styles.panel,
              {
                paddingTop: insets.top + 12,
                paddingBottom: insets.bottom + 16,
              },
            ]}>
            <View style={styles.headerRow}>
              <View style={styles.headerTextWrap}>
                <Text style={styles.headerTitle}>Revisa tu recibo</Text>
                <Text style={styles.headerSubtitle}>
                  {reviewState.extracted
                    ? "Recorte automático listo"
                    : "Sin recorte automático"}
                </Text>
              </View>
              <Pressable
                style={styles.darkIconButton}
                onPress={handleClose}
                accessibilityRole="button"
                accessibilityLabel="Cerrar revisión">
                <Ionicons name="close" size={22} color="#ffffff" />
              </Pressable>
            </View>

            <View style={styles.previewWrap}>
              <Image
                source={{ uri: reviewState.previewUrl }}
                style={styles.previewImage}
                resizeMode="contain"
              />
            </View>

            {reviewNotice ? (
              <Text style={styles.noticeText}>{reviewNotice}</Text>
            ) : null}

            <View style={styles.reviewButtons}>
              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={handleConfirmReview}
                accessibilityRole="button">
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color="#ffffff"
                />
                <Text style={styles.primaryButtonText}>Usar esta foto</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={handleOpenAdjust}
                accessibilityRole="button">
                <Ionicons name="crop-outline" size={20} color="#e2e8f0" />
                <Text style={styles.secondaryButtonText}>
                  Ajustar bordes
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.ghostButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={handleRetake}
                accessibilityRole="button">
                <Ionicons name="refresh-outline" size={18} color="#94a3b8" />
                <Text style={styles.ghostButtonText}>Volver a tomar</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {phase === "adjusting" ? (
          <View
            style={[
              styles.panel,
              {
                paddingTop: insets.top + 12,
                paddingBottom: insets.bottom + 12,
              },
            ]}>
            <View style={styles.headerRow}>
              <View style={styles.headerTextWrap}>
                <Text style={styles.headerTitle}>Ajusta los bordes</Text>
                <Text style={styles.headerSubtitle}>
                  Arrastra las esquinas para encuadrar el recibo
                </Text>
              </View>
              <Pressable
                style={styles.darkIconButton}
                onPress={() => setPhaseSafe("review")}
                accessibilityRole="button"
                accessibilityLabel="Cancelar ajuste">
                <Ionicons name="close" size={22} color="#ffffff" />
              </Pressable>
            </View>
            <View ref={editorHostRef} style={styles.editorHost} />
          </View>
        ) : null}

        {phase === "error" ? (
          <View
            style={[
              styles.panel,
              {
                paddingTop: insets.top + 20,
                paddingBottom: insets.bottom + 20,
              },
            ]}>
            <View style={styles.headerRow}>
              <View style={styles.headerTextWrap}>
                <Text style={styles.headerTitle}>Escanear recibo</Text>
              </View>
              <Pressable
                style={styles.darkIconButton}
                onPress={handleClose}
                accessibilityRole="button"
                accessibilityLabel="Cerrar escáner">
                <Ionicons name="close" size={22} color="#ffffff" />
              </Pressable>
            </View>
            <View style={styles.errorBody}>
              <View style={styles.errorIconCircle}>
                <Ionicons name="camera-outline" size={34} color="#60A5FA" />
              </View>
              <Text style={styles.errorTitle}>
                No pudimos acceder a la cámara
              </Text>
              <Text style={styles.errorDescription}>
                {cameraError ??
                  "Revisa los permisos de cámara de tu navegador e intenta de nuevo."}
              </Text>
            </View>
            <View style={styles.errorButtons}>
              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={() => void startCameraSession()}
                accessibilityRole="button">
                <Ionicons name="refresh-outline" size={20} color="#ffffff" />
                <Text style={styles.primaryButtonText}>Reintentar</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={handleFallback}
                accessibilityRole="button">
                <Ionicons name="image-outline" size={20} color="#e2e8f0" />
                <Text style={styles.secondaryButtonText}>
                  Usar captura del navegador
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.ghostButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={handleClose}
                accessibilityRole="button">
                <Text style={styles.ghostButtonText}>Cancelar</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

export function WebScannerModal(props: WebScannerModalProps) {
  if (!props.visible) return null;
  return <WebScannerSession {...props} />;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#05070d",
  },
  stageHost: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#000000",
  },
  liveTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15, 23, 42, 0.72)",
  },
  iconButtonSpacer: {
    width: 44,
    height: 44,
  },
  liveTitleWrap: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 12,
  },
  liveTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  centerPanel: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: "rgba(2, 6, 23, 0.5)",
  },
  centerText: {
    color: "#e2e8f0",
    fontSize: 15,
    fontWeight: "500",
  },
  liveBottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 24,
  },
  hintPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: "rgba(15, 23, 42, 0.78)",
  },
  hintPillReady: {
    backgroundColor: "rgba(22, 101, 52, 0.86)",
  },
  hintDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#94a3b8",
  },
  hintDotReady: {
    backgroundColor: "#4ade80",
  },
  hintText: {
    color: "#f8fafc",
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
  },
  shutterOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15, 23, 42, 0.2)",
  },
  shutterOuterReady: {
    borderColor: "#60A5FA",
  },
  shutterPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.96 }],
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#ffffff",
  },
  liveCaption: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
  },
  panel: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 20,
    backgroundColor: "#080b12",
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    color: "#f8fafc",
    fontSize: 20,
    fontWeight: "700",
  },
  headerSubtitle: {
    color: "#94a3b8",
    fontSize: 13,
    lineHeight: 18,
  },
  darkIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(30, 41, 59, 0.9)",
  },
  previewWrap: {
    flex: 1,
    width: "100%",
    minHeight: 0,
    marginBottom: 12,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#0f172a",
    alignItems: "center",
    justifyContent: "center",
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  noticeText: {
    color: "#fbbf24",
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  reviewButtons: {
    width: "100%",
    gap: 10,
  },
  primaryButton: {
    width: "100%",
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#1E40AF",
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryButton: {
    width: "100%",
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#334155",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#1e293b",
  },
  secondaryButtonText: {
    color: "#e2e8f0",
    fontSize: 15,
    fontWeight: "600",
  },
  ghostButton: {
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  ghostButtonText: {
    color: "#94a3b8",
    fontSize: 14,
    fontWeight: "500",
  },
  buttonPressed: {
    opacity: 0.82,
  },
  editorHost: {
    flex: 1,
    width: "100%",
    minHeight: 320,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#0b0f19",
  },
  errorBody: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 12,
  },
  errorIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(59, 130, 246, 0.14)",
  },
  errorTitle: {
    color: "#f8fafc",
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  errorDescription: {
    color: "#94a3b8",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  errorButtons: {
    width: "100%",
    gap: 10,
  },
  processingPanel: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 30,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 24,
    backgroundColor: "rgba(5, 7, 13, 0.94)",
  },
  processingTitle: {
    color: "#f8fafc",
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
  },
  processingSubtitle: {
    color: "#94a3b8",
    fontSize: 13,
    textAlign: "center",
  },
});
