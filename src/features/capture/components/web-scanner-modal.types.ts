import type { CapturedImage } from "@/src/features/capture/domain/value_objects/captured-image.value_object";

export interface WebScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onFallbackToNativeCamera: () => void | Promise<void>;
  onConfirm: (image: CapturedImage) => void;
}
