import type { UseAppUpdateResult } from "./useAppUpdate.types";

const noop = () => Promise.resolve();

export function useAppUpdate(): UseAppUpdateResult {
  return {
    isUpdatePending: false,
    isDownloading: false,
    downloadProgress: undefined,
    isRestarting: false,
    isApplying: false,
    applyUpdate: noop,
  };
}
