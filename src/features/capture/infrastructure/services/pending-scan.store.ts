import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

export const SCAN_CACHE_DIR = "document-scanner";
export const PENDING_SCAN_RESULT_FILE = "pending-result.json";
const PENDING_SCAN_MARKER_FILE = "pending.json";

export const SCAN_RECOVERY_TIMEOUT_MS = 10_000;
const SCAN_RECOVERY_POLL_INTERVAL_MS = 250;

export type PendingScanFlow = "capture" | "csf";

export interface PendingScanMarker {
  flow: PendingScanFlow;
  startedAt: number;
}

export interface PendingScanImage {
  uri: string;
  fileName?: string;
  type?: string;
  width?: number;
  height?: number;
  fileSize?: number;
  base64?: string;
  exif?: Record<string, unknown>;
}

export interface PendingScanPdf {
  uri: string;
  pageCount?: number;
  fileSize?: number;
  fileName?: string;
  type?: string;
}

export interface PendingScanResult {
  createdAt?: number;
  images?: PendingScanImage[];
  pdf?: PendingScanPdf;
  error?: boolean;
  errorMessage?: string;
}

let scanSession = 0;

export function getScanSession(): number {
  return scanSession;
}

function scanDirectory(): Directory {
  return new Directory(Paths.cache, SCAN_CACHE_DIR);
}

function markerFile(): File {
  return new File(scanDirectory(), PENDING_SCAN_MARKER_FILE);
}

function resultFile(): File {
  return new File(scanDirectory(), PENDING_SCAN_RESULT_FILE);
}

function ensureScanDirectory(): Directory {
  const directory = scanDirectory();
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  return directory;
}

function deleteIfExists(file: File): void {
  try {
    if (file.exists) {
      file.delete();
    }
  } catch {
    return;
  }
}

export function markScanPending(flow: PendingScanFlow): void {
  scanSession += 1;

  if (Platform.OS !== "android") return;

  try {
    ensureScanDirectory();
    const marker: PendingScanMarker = { flow, startedAt: Date.now() };
    markerFile().write(JSON.stringify(marker));
  } catch (error) {
    console.warn("[pending-scan] No se pudo guardar el marcador", error);
  }
}

export function readPendingScanMarker(): PendingScanMarker | null {
  if (Platform.OS !== "android") return null;

  try {
    const file = markerFile();
    if (!file.exists) return null;
    const parsed = JSON.parse(file.textSync()) as Partial<PendingScanMarker>;
    if (parsed.flow !== "capture" && parsed.flow !== "csf") return null;
    return {
      flow: parsed.flow,
      startedAt:
        typeof parsed.startedAt === "number" ? parsed.startedAt : 0,
    };
  } catch {
    return null;
  }
}

export function readPendingScanResult(): PendingScanResult | null {
  if (Platform.OS !== "android") return null;

  try {
    const file = resultFile();
    if (!file.exists) return null;
    return JSON.parse(file.textSync()) as PendingScanResult;
  } catch {
    return null;
  }
}

export function clearPendingScanMarker(): void {
  if (Platform.OS !== "android") return;
  deleteIfExists(markerFile());
}

export function clearPendingScanResult(): void {
  if (Platform.OS !== "android") return;
  deleteIfExists(resultFile());
}

export function clearPendingScan(): void {
  if (Platform.OS !== "android") return;
  deleteIfExists(markerFile());
  deleteIfExists(resultFile());
}

export async function waitForPendingScanResult(
  timeoutMs: number,
  shouldContinue: () => boolean,
): Promise<PendingScanResult | null> {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (!shouldContinue()) return null;
    const result = readPendingScanResult();
    if (result) return result;
    await new Promise<void>((resolve) => {
      setTimeout(resolve, SCAN_RECOVERY_POLL_INTERVAL_MS);
    });
  }

  return shouldContinue() ? readPendingScanResult() : null;
}
