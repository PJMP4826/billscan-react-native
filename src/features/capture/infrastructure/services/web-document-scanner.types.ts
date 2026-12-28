export interface WebScanPoint {
  x: number;
  y: number;
}

export interface WebScanCorners {
  topLeft: WebScanPoint;
  topRight: WebScanPoint;
  bottomRight: WebScanPoint;
  bottomLeft: WebScanPoint;
}

export interface WebDocumentDetection {
  success: boolean;
  corners: WebScanCorners | null;
  confidence: number | null;
  isValid: boolean | null;
  message: string;
  fatalError?: string;
}

export interface WebScanDetectOptions {
  maxProcessingDimension?: number;
  minConfidence?: number;
}

export interface WebCornerEditorOptions {
  container: HTMLElement;
  image: HTMLCanvasElement;
  corners: WebScanCorners | null;
  onConfirm: (corners: WebScanCorners) => void;
  onCancel: () => void;
}

export interface WebCornerEditorHandle {
  destroy: () => void;
}
