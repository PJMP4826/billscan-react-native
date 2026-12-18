export interface UseAppUpdateResult {
  isUpdatePending: boolean;
  isDownloading: boolean;
  downloadProgress?: number;
  isRestarting: boolean;
  isApplying: boolean;
  applyUpdate: () => Promise<void>;
}
