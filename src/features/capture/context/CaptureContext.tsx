import { useCapture } from "@/src/features/capture/application/useCapture";
import { CaptureWebSource } from "@/src/features/capture/domain/enums/capture-web-source.enum";
import {
  ReceiptUploadError,
  mapReceiptUploadError,
} from "@/src/features/capture/domain/errors/receipt-upload.error";
import { type ReceiptUploadResponse } from "@/src/features/capture/domain/records/receipt-upload-response.record";
import { CapturedImage } from "@/src/features/capture/domain/value_objects/captured-image.value_object";
import { useReceiptSubmit } from "@/src/features/capture/infrastructure/hooks/useReceiptSubmit";
import { InvoiceUse } from "@/src/features/fiscal-info/domain/enums/invoice-use.enum";
import { TaxRegime } from "@/src/features/fiscal-info/domain/enums/tax-regime.enum";
import {
  useFiscalInfoQuery,
  useFiscalRegimensQuery,
} from "@/src/features/fiscal-info/infrastructure/repositories/fiscal-info.repository";
import {
  clearPendingScan,
  getScanSession,
  readPendingScanMarker,
  SCAN_RECOVERY_TIMEOUT_MS,
  waitForPendingScanResult,
} from "@/src/features/capture/infrastructure/services/pending-scan.store";
import { toCapturedImages } from "@/src/features/capture/infrastructure/services/native-scanner.service";
import { useAppToast } from "@/src/shared/components/AppToast";
import { CaptureImageError } from "@/src/shared/errors/CaptureImageError";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Platform } from "react-native";

interface BillingSelection {
  usoCfdi: InvoiceUse;
  regimen: TaxRegime;
}

interface ReceiptSubmission {
  images: CapturedImage[];
  autoBilling: boolean;
  usoCfdi: InvoiceUse;
  regimen: TaxRegime;
}

interface CaptureContextValue {
  images: CapturedImage[];
  isCapturing: boolean;
  isSubmitting: boolean;
  error: CaptureImageError | null;
  webModalVisible: boolean;
  webScannerVisible: boolean;
  billingModalVisible: boolean;
  billingSheetVisible: boolean;
  responseModalVisible: boolean;
  errorModalVisible: boolean;
  submissionResponse: ReceiptUploadResponse | null;
  submissionError: ReceiptUploadError | null;
  triggerCapture: () => Promise<void>;
  captureFromWeb: (source: CaptureWebSource) => Promise<void>;
  setWebModalVisible: (v: boolean) => void;
  closeWebScanner: () => void;
  captureWebFallback: () => Promise<void>;
  completeWebCapture: (image: CapturedImage) => void;
  setBillingModalVisible: (v: boolean) => void;
  setBillingSheetVisible: (v: boolean) => void;
  closeResponseModal: () => void;
  closeErrorModal: () => void;
  retrySubmission: () => Promise<void>;
  recapture: () => Promise<void>;
  reset: () => void;
  openBillingOptions: () => void;
  submit: (autoBilling: boolean, selection?: BillingSelection) => Promise<void>;
}
const CaptureContext = createContext<CaptureContextValue | null>(null);

export function CaptureProvider({ children }: { children: ReactNode }) {
  const { images, isCapturing, error, capture, hydrate, reset } = useCapture();
  const [webModalVisible, setWebModalVisible] = useState(false);
  const [webScannerVisible, setWebScannerVisible] = useState(false);
  const [billingModalVisible, setBillingModalVisible] = useState(false);
  const [billingSheetVisible, setBillingSheetVisible] = useState(false);
  const [responseModalVisible, setResponseModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [submissionResponse, setSubmissionResponse] =
    useState<ReceiptUploadResponse | null>(null);
  const [submissionError, setSubmissionError] =
    useState<ReceiptUploadError | null>(null);
  const [lastSubmission, setLastSubmission] =
    useState<ReceiptSubmission | null>(null);

  const { submit: uploadImages, isSubmitting } = useReceiptSubmit();
  const { data: fiscalInfo } = useFiscalInfoQuery();
  const { data: regimens } = useFiscalRegimensQuery();

  const appToast = useAppToast();
  const hydrateRef = useRef(hydrate);
  hydrateRef.current = hydrate;
  const appToastRef = useRef(appToast);
  appToastRef.current = appToast;

  useEffect(() => {
    if (Platform.OS !== "android") return;

    let cancelled = false;
    const session = getScanSession();
    const marker = readPendingScanMarker();

    if (!marker || marker.flow !== "capture") return;

    const recover = async () => {
      const result = await waitForPendingScanResult(
        SCAN_RECOVERY_TIMEOUT_MS,
        () => !cancelled && getScanSession() === session,
      );

      if (cancelled || getScanSession() !== session) return;

      clearPendingScan();

      if (result?.error) {
        appToastRef.current.showError(
          "No se pudo completar el escaneo",
          result.errorMessage ?? "Intenta de nuevo.",
        );
        return;
      }

      const recoveredImages = toCapturedImages(result?.images);

      if (recoveredImages.length === 0) {
        appToastRef.current.showWarning(
          "El escaneo no se completó",
          "Vuelve a intentarlo.",
        );
        return;
      }

      hydrateRef.current(recoveredImages);
      setBillingModalVisible(true);
      appToastRef.current.showSuccess(
        "Recuperamos tu escaneo",
        "Puedes continuar donde lo dejaste.",
      );
    };

    void recover();

    return () => {
      cancelled = true;
    };
  }, []);

  const openBillingOptions = () => {
    if (images.length === 0) return;
    setBillingModalVisible(true);
  };

  const closeResponseModal = () => {
    setResponseModalVisible(false);
    setSubmissionResponse(null);
  };

  const closeErrorModal = () => {
    setErrorModalVisible(false);
    setSubmissionError(null);
  };

  const triggerCapture = async () => {
    if (Platform.OS === "android") {
      try {
        const capturedImages = await capture();
        if (capturedImages.length > 0) {
          setBillingModalVisible(true);
        }
      } catch (err) {
        appToast.showError(
          "No se pudo escanear",
          err instanceof Error && err.message
            ? err.message
            : "Intenta de nuevo.",
        );
      }
    } else {
      setWebModalVisible(true);
    }
  };

  const captureWithImagePicker = async (
    source: CaptureWebSource,
    errorTitle: string,
  ) => {
    try {
      const capturedImages = await capture(source);
      if (capturedImages.length > 0) {
        setBillingModalVisible(true);
      }
    } catch (err) {
      appToast.showError(
        errorTitle,
        err instanceof Error && err.message
          ? err.message
          : "Intenta de nuevo.",
      );
    }
  };

  const captureFromWeb = async (source: CaptureWebSource) => {
    setWebModalVisible(false);
    if (source === CaptureWebSource.CAMERA && Platform.OS === "web") {
      setWebScannerVisible(true);
      return;
    }
    await captureWithImagePicker(source, "No se pudo capturar la imagen");
  };

  const closeWebScanner = () => {
    setWebScannerVisible(false);
  };

  const captureWebFallback = async () => {
    setWebScannerVisible(false);
    await captureWithImagePicker(
      CaptureWebSource.CAMERA,
      "No se pudo capturar la imagen",
    );
  };

  const completeWebCapture = (image: CapturedImage) => {
    setWebScannerVisible(false);
    hydrate([image]);
    setBillingModalVisible(true);
  };

  const performSubmit = async (submission: ReceiptSubmission) => {
    try {
      const response = await uploadImages(submission);
      setBillingModalVisible(false);
      setBillingSheetVisible(false);
      setSubmissionError(null);
      setSubmissionResponse(response);
      setResponseModalVisible(true);

      if (response.status === 202) {
        reset();
      }
    } catch (error) {
      setBillingModalVisible(false);
      setBillingSheetVisible(false);
      setSubmissionError(mapReceiptUploadError(error));
      setErrorModalVisible(true);
    }
  };

  const submit = async (autoBilling: boolean, selection?: BillingSelection) => {
    const usoCfdi =
      selection?.usoCfdi ?? fiscalInfo?.use_cfdi_default ?? InvoiceUse.G03;
    const regimen =
      selection?.regimen ?? regimens?.[0]?.code ?? TaxRegime.R601;

    const submission: ReceiptSubmission = {
      images,
      autoBilling,
      usoCfdi,
      regimen,
    };

    setLastSubmission(submission);
    await performSubmit(submission);
  };

  const retrySubmission = async () => {
    if (!lastSubmission) return;
    setErrorModalVisible(false);
    await performSubmit(lastSubmission);
  };

  const recapture = async () => {
    setErrorModalVisible(false);
    setSubmissionError(null);
    reset();
    await triggerCapture();
  };

  return (
    <CaptureContext.Provider
      value={{
        images,
        isCapturing,
        isSubmitting,
        error,
        webModalVisible,
        webScannerVisible,
        billingModalVisible,
        billingSheetVisible,
        responseModalVisible,
        errorModalVisible,
        submissionResponse,
        submissionError,
        triggerCapture,
        captureFromWeb,
        setWebModalVisible,
        closeWebScanner,
        captureWebFallback,
        completeWebCapture,
        setBillingModalVisible,
        setBillingSheetVisible,
        closeResponseModal,
        closeErrorModal,
        retrySubmission,
        recapture,
        reset,
        openBillingOptions,
        submit,
      }}>
      {children}
    </CaptureContext.Provider>
  );
}

export function useCaptureContext() {
  const ctx = useContext(CaptureContext);
  if (!ctx)
    throw new Error("useCaptureContext must be used within CaptureProvider");
  return ctx;
}
