import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform, type AppStateStatus } from "react-native";
import * as Updates from "expo-updates";
import type { UseAppUpdateResult } from "./useAppUpdate.types";

const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;
const FOREGROUND_RECHECK_THRESHOLD_MS = 5 * 60 * 1000;

function isUpdatesSupported() {
  return Platform.OS !== "web" && !__DEV__ && Updates.isEnabled;
}

export function useAppUpdate(): UseAppUpdateResult {
  const {
    isUpdatePending,
    isDownloading,
    downloadProgress,
    isRestarting,
  } = Updates.useUpdates();
  const supported = isUpdatesSupported();
  const inFlightRef = useRef(false);
  const applyingRef = useRef(false);
  const lastCheckAtRef = useRef(0);
  const pendingRef = useRef(isUpdatePending);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    pendingRef.current = isUpdatePending;
  }, [isUpdatePending]);

  const checkForUpdate = useCallback(async () => {
    if (!supported || inFlightRef.current || pendingRef.current) return;

    inFlightRef.current = true;
    lastCheckAtRef.current = Date.now();

    try {
      const checkResult = await Updates.checkForUpdateAsync();
      if (!checkResult.isAvailable) return;

      const fetchResult = await Updates.fetchUpdateAsync();
      if (fetchResult.isNew) {
        pendingRef.current = true;
      }
    } catch (error) {
      if (__DEV__) {
        console.warn("No se pudo comprobar la actualización.", error);
      }
    } finally {
      inFlightRef.current = false;
    }
  }, [supported]);

  const applyUpdate = useCallback(async () => {
    if (!supported || applyingRef.current) return;

    applyingRef.current = true;
    setIsApplying(true);

    try {
      await Updates.reloadAsync({
        reloadScreenOptions: {
          backgroundColor: "#275fa9",
          spinner: {
            enabled: true,
            color: "#ffffff",
            size: "large",
          },
          fade: true,
        },
      });
    } catch (error) {
      applyingRef.current = false;
      setIsApplying(false);
      if (__DEV__) {
        console.warn("No se pudo aplicar la actualización.", error);
      }
    }
  }, [supported]);

  useEffect(() => {
    if (!supported) return;

    let currentAppState = AppState.currentState;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const startInterval = () => {
      if (intervalId) return;
      intervalId = setInterval(() => {
        void checkForUpdate();
      }, UPDATE_CHECK_INTERVAL_MS);
    };

    const stopInterval = () => {
      if (!intervalId) return;
      clearInterval(intervalId);
      intervalId = null;
    };

    void checkForUpdate();

    if (currentAppState === "active") {
      startInterval();
    }

    const subscription = AppState.addEventListener(
      "change",
      (nextAppState: AppStateStatus) => {
        const wasActive = currentAppState === "active";
        currentAppState = nextAppState;

        if (nextAppState !== "active") {
          stopInterval();
          return;
        }

        startInterval();

        if (
          !wasActive &&
          Date.now() - lastCheckAtRef.current >=
            FOREGROUND_RECHECK_THRESHOLD_MS
        ) {
          void checkForUpdate();
        }
      },
    );

    return () => {
      stopInterval();
      subscription.remove();
    };
  }, [supported, checkForUpdate]);

  return {
    isUpdatePending,
    isDownloading,
    downloadProgress,
    isRestarting,
    isApplying,
    applyUpdate,
  };
}
